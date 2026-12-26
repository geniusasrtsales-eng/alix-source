const reasons = ["spam","harassment","hate","sexual","violence","misinformation","impersonation","copyright","other"];
const queueStates = ["PUBLISHED","UNDER_REVIEW","RESTORED","REMOVED"];

export function registerModeration(app, {
  requireAuth, currentUser, isAdminUser, values, nextId, badRequest, forbidden, notFound,
  conflict, rateLimited, jsonBody, alixPublish, sendWebPush, clientIp, sha256Hex
}) {
  const staff = async (c,next) => {
    if (!isAdminUser(c.env,currentUser(c))) throw forbidden("Administrator access required");
    await next();
  };
  const root = "/api/moderation";
  app.use(root+"/*",requireAuth,async (c,next) => {
    await next();
    c.header("Cache-Control","private, no-store");
  });

  // Only the batch that owns this revision may write its audit and alerts.
  // Persist inbox entries in the same transaction; push is best effort.
  function adminBindings(env) {
    return [env.ADMIN_USERNAMES,env.ADMIN_EMAILS].map(raw=>JSON.stringify([...values(raw)]));
  }
  const adminMatch = `(lower(u.username) IN (SELECT value FROM json_each(?))
    OR lower(u.email) IN (SELECT value FROM json_each(?)))`;
  function transition(c, revision, actor, announceStaff) {
    const db = c.env.DB;
    const statements = [
      db.prepare(`INSERT INTO moderation_decisions(id,kind,target_id,actor_id,state,reason,created_at)
        SELECT revision,kind,target_id,?,state,reason,updated_at FROM moderation_cases
        WHERE revision=? AND state<>'PUBLISHED'`).bind(actor,revision),
      db.prepare(`INSERT INTO notifications(id,user_id,type,entity_type,entity_id,preview,dedupe_key,created_at)
        SELECT ?,creator_id,'moderation','moderation',kind||':'||target_id,
          'Your '||kind||CASE state
          WHEN 'UNDER_REVIEW' THEN ' is under review and temporarily hidden. View moderation status.'
          WHEN 'RESTORED' THEN ' was approved and restored.'
          ELSE ' was removed for violating community guidelines. View the decision.' END,
          'moderation:'||revision,updated_at FROM moderation_cases WHERE revision=?
          AND state<>'PUBLISHED' AND (state<>'UNDER_REVIEW' OR NOT EXISTS (
            SELECT 1 FROM moderation_decisions prior WHERE prior.kind=moderation_cases.kind
            AND prior.target_id=moderation_cases.target_id AND prior.id<>moderation_cases.revision
            AND prior.created_at>=moderation_cases.flagged_at AND prior.state='UNDER_REVIEW'))
        RETURNING id,user_id`).bind(nextId(),revision)
    ];
    if (announceStaff) statements.push(db.prepare(`INSERT INTO notifications(id,user_id,type,entity_type,entity_id,preview,dedupe_key,created_at)
      SELECT lower(hex(randomblob(16))),u.id,'moderation','moderation_staff',m.kind||':'||m.target_id,
        'Four community reports. Review this '||m.kind||'.','moderation-staff:'||m.revision,m.updated_at
      FROM moderation_cases m JOIN users u ON u.status='active'
      WHERE m.revision=? AND m.state='UNDER_REVIEW' AND
        ${adminMatch}
      RETURNING id,user_id`).bind(revision,...adminBindings(c.env)));
    return statements;
  }
  function broadcast(c, results) {
    // Queue invalidations do not generate additional inbox notifications.
    c.executionCtx.waitUntil(c.env.DB.prepare(`SELECT u.id FROM users u WHERE u.status='active' AND ${adminMatch}`)
      .bind(...adminBindings(c.env)).all().then(({results})=>
        alixPublish(c.env,results.map(row=>row.id),{type:"moderation_queue"})));
    for (const {results: rows} of results) for (const row of rows) {
      c.executionCtx.waitUntil(Promise.all([
        alixPublish(c.env,[row.user_id],{type:"notification",notificationId:row.id}),
        sendWebPush(c.env,[row.user_id],{kind:"notification",id:row.id})
      ]));
    }
  }

  // Called after the shared discovery handler has validated the audience and ID.
  async function report(c, body) {
    const {kind,id,reason="other",details=""} = body;
    if (!reasons.includes(reason) || typeof details!=="string" || details.length>1000)
      throw badRequest("Choose a reason and use up to 1,000 characters.");
    const user = currentUser(c), db = c.env.DB, now = Date.now(), revision = nextId();
    // Bound bursts across accounts and user agents without storing raw addresses.
    const network = await sha256Hex(clientIp(c));
    const limiter = c.env.RATE_LIMITER;
    const burst = await limiter.get(limiter.idFromName("reports:"+network)).take("default",30,60000);
    if (!burst.ok) throw rateLimited();
    const target = await db.prepare("SELECT user_id FROM moderation_content WHERE kind=? AND id=? AND deleted_at IS NULL").bind(kind,id).first();
    if (!target || target.user_id===user.id) throw forbidden("You cannot report your own content.");
    const [insert,change,,...alerts] = await db.batch([
      db.prepare(`INSERT INTO reports(id,reporter_id,target_type,target_id,reason,details,status,created_at)
        SELECT ?,?,?,?,?,?,'open',?
        WHERE EXISTS(SELECT 1 FROM users WHERE id=? AND status='active')
        AND EXISTS(SELECT 1 FROM moderation_content WHERE kind=? AND id=? AND deleted_at IS NULL AND user_id=?)
        AND (SELECT count(*) FROM reports WHERE reporter_id=? AND created_at>?)<20
        AND NOT EXISTS(SELECT 1 FROM moderation_cases WHERE kind=? AND target_id=? AND state IN ('UNDER_REVIEW','REMOVED'))
        ON CONFLICT(reporter_id,target_type,target_id) DO NOTHING`)
        .bind(revision,user.id,kind,id,reason,details.trim(),now,user.id,kind,id,target.user_id,user.id,now-86400000,kind,id),
      db.prepare(`INSERT INTO moderation_cases(kind,target_id,creator_id,state,flagged_at,updated_at,revision)
        SELECT ?,?,?,CASE WHEN n>=4 THEN 'UNDER_REVIEW' ELSE 'PUBLISHED' END,
          CASE WHEN n>=4 THEN ? END,?,? FROM (
            SELECT count(DISTINCT r.reporter_id) n FROM reports r JOIN users u ON u.id=r.reporter_id
            WHERE r.target_type=? AND r.target_id=? AND r.status='open' AND u.status='active' AND u.id<>?
          ) WHERE EXISTS(SELECT 1 FROM reports WHERE id=?)
        ON CONFLICT(kind,target_id) DO UPDATE SET state=excluded.state,flagged_at=excluded.flagged_at,
          updated_at=excluded.updated_at,revision=excluded.revision,reason=NULL`)
        .bind(kind,id,target.user_id,now,now,revision,kind,id,target.user_id,revision),
      ...transition(c,revision,null,true)
    ]);
    if (!insert.meta.changes || !change.meta.changes) {
      if (await db.prepare("SELECT 1 FROM reports WHERE reporter_id=? AND target_type=? AND target_id=?").bind(user.id,kind,id).first())
        throw conflict("You have already reported this item.");
      throw rateLimited("This item is unavailable or you reached today's reporting limit.");
    }
    broadcast(c,alerts);
    return c.json({ok:true});
  }

  app.get(root+"/queue",staff,async c => {
    const state = c.req.query("state") || "PUBLISHED";
    if (![...queueStates,"history"].includes(state)) throw badRequest("Unknown queue");
    const offset = Number(c.req.query("offset")||0);
    if (!Number.isSafeInteger(offset)||offset<0) throw badRequest("Invalid offset");
    const db = c.env.DB;
    const counts = await db.prepare("SELECT state,count(*) n FROM moderation_cases GROUP BY state").all();
    const totals = Object.fromEntries(counts.results.map(row=>[row.state,row.n]));
    if (c.req.query("counts")) return c.json({totals});
    const rows = await db.prepare(`SELECT m.kind,m.target_id,m.state,m.updated_at,u.username,c.caption,
      (SELECT count(*) FROM reports WHERE target_type=m.kind AND target_id=m.target_id) reports
      FROM moderation_cases m JOIN users u ON u.id=m.creator_id
      JOIN moderation_content c ON c.kind=m.kind AND c.id=m.target_id
      WHERE (?='history' OR m.state=?) ORDER BY m.updated_at DESC,m.revision DESC LIMIT 21 OFFSET ?`).bind(state,state,offset).all();
    return c.json({totals,items:rows.results.slice(0,20),more:rows.results.length>20});
  });

  app.get(root+"/media/:id",staff,async c => {
    const media = await c.env.DB.prepare(`SELECT r2_key,mime_type FROM media WHERE id=? AND status='ready'
      AND EXISTS(SELECT 1 FROM moderation_media a JOIN moderation_cases m USING(kind,target_id) WHERE a.media_id=media.id)`)
      .bind(c.req.param("id")).first();
    if (!media) throw notFound("Preview unavailable");
    const obj = await c.env.MEDIA.get(media.r2_key,{range:c.req.raw.headers});
    if (!obj) throw notFound("Preview unavailable");
    const headers = new Headers({"Content-Type":media.mime_type,"X-Content-Type-Options":"nosniff","Content-Security-Policy":"sandbox","Accept-Ranges":"bytes"});
    if (c.req.header("range") && obj.range && obj.range.offset!=null) {
      headers.set("Content-Range",`bytes ${obj.range.offset}-${obj.range.offset+obj.range.length-1}/${obj.size}`);
      return new Response(obj.body,{status:206,headers});
    }
    return new Response(obj.body,{headers});
  });

  app.get(root+"/:kind/:id",async c => {
    const {kind,id}=c.req.param(), db=c.env.DB, user=currentUser(c);
    const admin=c.req.query("staff")==="1" && isAdminUser(c.env,user);
    const item=await db.prepare(`SELECT m.*,u.username,c.caption,c.like_count,c.comment_count,c.view_count,c.deleted_at
      FROM moderation_cases m JOIN users u ON u.id=m.creator_id JOIN moderation_content c ON c.kind=m.kind AND c.id=m.target_id
      WHERE m.kind=? AND m.target_id=?`).bind(kind,id).first();
    if (!item || (!admin && item.creator_id!==user.id)) throw notFound("Review unavailable");
    if (!admin && item.state==="PUBLISHED") {
      // A new report after approval must not disclose a pending investigation.
      const last=await db.prepare(`SELECT state,created_at FROM moderation_decisions WHERE kind=? AND target_id=?
        AND state='RESTORED' ORDER BY created_at DESC LIMIT 1`).bind(kind,id).first();
      if (!last) throw notFound("Review unavailable");
      item.state=last.state;
      item.updated_at=last.created_at;
    }
    if (!admin) return c.json({kind,id,caption:item.caption,state:item.state,flagged_at:item.flagged_at,
      updated_at:item.updated_at,reason:item.state==="REMOVED"?item.reason:null});
    const [reports,history,media]=await db.batch([
      db.prepare("SELECT reason,details,status,created_at FROM reports WHERE target_type=? AND target_id=? ORDER BY created_at DESC").bind(kind,id),
      db.prepare(`SELECT d.created_at,d.state,d.reason,u.username FROM moderation_decisions d LEFT JOIN users u ON u.id=d.actor_id
        WHERE d.kind=? AND d.target_id=? ORDER BY d.created_at DESC`).bind(kind,id),
      db.prepare("SELECT a.media_id,m.kind FROM moderation_media a JOIN media m ON m.id=a.media_id WHERE a.kind=? AND a.target_id=? ORDER BY a.position").bind(kind,id)
    ]);
    return c.json({...item,reports:reports.results,history:history.results,media:media.results});
  });

  app.post(root+"/:kind/:id",staff,async c => {
    const {kind,id}=c.req.param(), db=c.env.DB, actor=currentUser(c);
    const {state,revision,reason="",confirm}=await jsonBody(c)||{};
    if (!["RESTORED","REMOVED","UNDER_REVIEW"].includes(state) || typeof revision!=="string" ||
        typeof reason!=="string" || reason.length>500 || (state==="REMOVED" && confirm!==true))
      throw badRequest("Invalid decision or missing deletion confirmation");
    const token=nextId(), now=Date.now();
    const [change,,, ...alerts]=await db.batch([
      db.prepare(`UPDATE moderation_cases SET state=?,reason=?,revision=?,updated_at=?,flagged_at=coalesce(flagged_at,?)
        WHERE kind=? AND target_id=? AND revision=? AND state IN ('PUBLISHED','UNDER_REVIEW')`)
        .bind(state,reason.trim(),token,now,now,kind,id,revision),
      db.prepare(`UPDATE reports SET status=?,resolved_at=? WHERE target_type=? AND target_id=? AND status IN ('open','reviewing')
        AND EXISTS(SELECT 1 FROM moderation_cases WHERE revision=?)`)
        .bind(state==="REMOVED"?"actioned":state==="RESTORED"?"dismissed":"reviewing",state==="UNDER_REVIEW"?null:now,kind,id,token),
      ...transition(c,token,actor.id,false)
    ]);
    if (!change.meta.changes) throw conflict("Review changed. Reopen it before deciding.");
    broadcast(c,alerts);
    return c.json({ok:true});
  });
  return report;
}
