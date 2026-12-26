import { matchesUploadHeader, scanUpload, scanUploadError, uploadHeader } from "./alix-upload-policy.mjs";

const categories = {
  account: "Account and login", profile: "Profile and settings", feed: "Feed and content",
  stories: "Stories and reactions", messaging: "Messaging and inbox", groups: "Groups and Circles",
  notifications: "Notifications", privacy: "Privacy and security", abuse: "Report abuse",
  technical: "Technical problems and bugs", other: "Other enquiries"
};
const statuses = ["submitted","open","under_review","awaiting_user","in_progress","resolved","closed"];
const priorities = ["normal","high","urgent"];
const pageSize = 25;
const maxFile = 5 * 1024 * 1024;
const validId = /^[0-9A-Z]{26}$/;
const fileKey = id => "private-support/" + id;
const clean = value => typeof value === "string" ? value.trim() : "";
const entries = raw => [...new Set((raw || "").split(",").map(v => v.trim().toLowerCase()).filter(Boolean))].slice(0, 35);

export function registerSupport(app, { requireAuth, currentUser, isAdminUser, rateLimit, nextId, badRequest, forbidden, notFound, conflict, uploadUnavailable, notify, audit, queueEmail }) {
  const root = "/api/support";
  const query = (c, sql, ...args) => c.env.DB.prepare(sql).bind(...args);
  const role = async (c, u) => isAdminUser(c.env, u) ? "admin" :
    await query(c,"SELECT 1 FROM support_agents WHERE user_id=?",u.id).first() ? "agent" : "user";
  const limited = rateLimit({ bucket:"support-write", limit:30, windowMs:60000, key:c => currentUser(c).id });
  const createLimited = rateLimit({ bucket:"support-create", limit:6, windowMs:3600000, key:c => currentUser(c).id });
  const searchLimited = rateLimit({ bucket:"support-read", limit:120, windowMs:60000, key:c => currentUser(c).id });
  app.use(root + "/*", requireAuth);
  app.use(root + "/*", async (c,next) => {
    c.header("Cache-Control","private, no-store");
    await next();
  });
  async function staff(c, adminOnly = false) {
    const user = currentUser(c), access = await role(c,user);
    if (access === "user" || (adminOnly && access !== "admin")) throw forbidden("Support access is required");
    return {user,access};
  }
  async function ticket(c, view) {
    const user = currentUser(c);
    const id = c.req.param("id");
    if (!validId.test(id)) throw notFound("Ticket not found");
    const access = view ? (await staff(c)).access : "user";
    const row = await query(c,`SELECT t.*,u.username,u.full_name,a.username AS assignee
      FROM support_tickets t JOIN users u ON u.id=t.owner_id LEFT JOIN users a ON a.id=t.assignee_id
      WHERE t.id=? AND ${access === "admin" ? "1=1" : access === "agent" ? "t.assignee_id=?" : "t.owner_id=?"}`,
      ...[id,...(access === "admin" ? [] : [user.id])]).first();
    if (!row) throw notFound("Ticket not found");
    return {row,user,access};
  }
  async function adminRoster(c) {
    const names = entries(c.env.ADMIN_USERNAMES), emails = entries(c.env.ADMIN_EMAILS);
    return (await query(c,`SELECT id,username,full_name FROM users WHERE status='active' AND
      (LOWER(username) IN (${names.map(()=>"?").join(",") || "NULL"}) OR LOWER(email) IN (${emails.map(()=>"?").join(",") || "NULL"})) ORDER BY username`,
      ...names,...emails).all()).results;
  }
  const agentRoster = async c => (await query(c,`SELECT u.id,u.username,u.full_name FROM support_agents a JOIN users u ON u.id=a.user_id
    WHERE u.status='active' ORDER BY u.username`).all()).results;
  const contactAvailable = (c,emailVerified) => Boolean(c.env.RESEND_API_KEY && c.env.EMAIL_FROM && emailVerified);
  async function alert(c,userId,row,preview,staffNotice=false) {
    await notify(c,{userId,type:"support",entityType:staffNotice?"support_staff":"support",entityId:row.id,preview});
  }
  async function alertStaff(c,row,preview,excludeId) {
    const recipient = row.assignee_id && await query(c,`SELECT id,username,email FROM users WHERE id=? AND status='active'`,row.assignee_id).first();
    const assigned = recipient && await role(c,recipient) !== "user";
    const recipients = row.escalated || !assigned ? await adminRoster(c) : [recipient];
    await Promise.all(recipients.filter(r=>r.id!==excludeId).map(r=>alert(c,r.id,row,preview,true)));
  }
  async function alertOwner(c,row,preview) {
    await alert(c,row.owner_id,row,preview);
    if (row.contact !== "email") return;
    const user = await query(c,"SELECT email,email_verified_at FROM users WHERE id=? AND status='active'",row.owner_id).first();
    if (user && contactAvailable(c,user.email_verified_at)) {
      const link = new URL("/support/?ticket="+row.id,c.env.APP_ORIGIN);
      await queueEmail(c,{to:user.email,subject:"Update to your ALIX support request",body:preview+"\n\nOpen your request: "+link});
    }
  }
  function publicTicket(row,staffView) {
    const { owner_id,assignee_id,assignee,username,full_name,escalated,...rest } = row;
    return staffView ? {...rest,owner_id,assignee_id,assignee,username,full_name,escalated} : rest;
  }
  async function parseForm(c) {
    // An early length check plus a streaming cap also covers chunked requests.
    const limit = maxFile + 64 * 1024;
    if (Number(c.req.header("content-length")) > limit) throw badRequest("Attachment exceeds 5 MB");
    const body = c.req.raw.body;
    if (!body) throw badRequest("A form is required");
    const reader = body.getReader();
    const chunks = [];
    let total=0;
    try {
      while (true) {
        const {value,done} = await reader.read();
        if (done) break;
        total+=value.byteLength;
        if(total>limit) { await reader.cancel(); throw badRequest("Attachment exceeds 5 MB"); }
        chunks.push(value);
      }
    } finally { reader.releaseLock(); }
    let form;
    try {
      form=await new Response(new Blob(chunks),{headers:{"Content-Type":c.req.header("content-type") || "application/octet-stream"}}).formData();
    } catch { throw badRequest("A valid form is required"); }
    const file = form.get("attachment");
    if (typeof file === "string" && file) throw badRequest("Invalid attachment");
    return {form,file:file && typeof file !== "string" && (file.size || file.name) ? file : null};
  }
  async function attachment(c,file,id) {
    if (!file) return [null,null,null];
    if (file.size > maxFile || !file.size) throw badRequest("Attachment must be between 1 byte and 5 MB");
    const type = file.type;
    const extension = new Map([["image/png","png"],["image/jpeg","jpg"],["image/webp","webp"],["application/pdf","pdf"]]).get(type);
    if (!extension || !matchesUploadHeader(await uploadHeader(file), type)) throw badRequest("Attach a PNG, JPEG, WebP or PDF with a matching file type");
    const scan = await scanUpload(c.env, c.env.UPLOAD_SCANNER ? file.stream() : null, type, type === "application/pdf");
    if (scan === 422) throw badRequest(scanUploadError(scan));
    if (scan !== 204) throw uploadUnavailable(scanUploadError(scan));
    const name = file.name.replace(/\.[^.]*$/,"").replace(/[^a-zA-Z0-9 _.-]/g,"_").trim().slice(0,90) || "attachment";
    await c.env.MEDIA.put(fileKey(id),file.stream(),{httpMetadata:{contentType:"application/octet-stream"}});
    return [name+"."+extension,type,file.size];
  }
  async function commit(c, statements, messageId, hasFile, checkIndex = 0) {
    let result;
    try { result = await c.env.DB.batch(statements); }
    catch (error) {
      if (hasFile) await c.env.MEDIA.delete(fileKey(messageId)).catch(()=>{});
      throw error;
    }
    if (!result[checkIndex].meta.changes) {
      if (hasFile) await c.env.MEDIA.delete(fileKey(messageId)).catch(()=>{});
      throw conflict("This ticket changed. Refresh it and try again.");
    }
  }
  function auditStatement(c,row,user,when,action,details) {
    return query(c,`INSERT INTO support_audit(id,ticket_id,actor_id,action,details,created_at)
      SELECT ?,id,?,?,?,? FROM support_tickets WHERE id=? AND version=?`,
      nextId(),user.id,action,JSON.stringify(details),when,row.id,row.version);
  }

  app.get(root+"/session", async c=>{
    const user=currentUser(c);
    const record=await query(c,"SELECT email_verified_at FROM users WHERE id=?",user.id).first();
    return c.json({role:await role(c,user),categories,statuses,priorities,emailAvailable:contactAvailable(c,record?.email_verified_at)});
  });
  app.get(root+"/tickets",searchLimited,async c=>{
    const user=currentUser(c), view=c.req.query("view")==="staff";
    const access=view?(await staff(c)).access:"user";
    const page=Math.min(10000,Math.max(0,parseInt(c.req.query("page"),10)||0));
    const where=[],args=[];
    const condition=(clause,value)=>{where.push(clause);args.push(value);};
    if(access==="user") condition("t.owner_id=?",user.id);
    if(access==="agent") condition("t.assignee_id=?",user.id);
    if(view) {
      const q=clean(c.req.query("q")).slice(0,100);
      if(q) { where.push("(instr(lower(t.subject),?)>0 OR instr(lower(u.username),?)>0 OR instr(lower(t.id),?)>0)"); args.push(q.toLowerCase(),q.toLowerCase(),q.toLowerCase().replace(/^alx-/,"")); }
      for(const [key,choices] of [["status",statuses],["category",Object.keys(categories)],["priority",priorities]]) {
        const v=c.req.query(key); if(choices.includes(v))condition("t."+key+"=?",v);
      }
    }
    const sort=c.req.query("sort");
    const order=view ? sort==="priority" ? "CASE t.priority WHEN 'urgent' THEN 0 WHEN 'high' THEN 1 ELSE 2 END,t.created_at DESC" :
      sort==="oldest" ? "t.created_at ASC" : "t.created_at DESC" : "t.updated_at DESC";
    const rows=(await query(c,`SELECT t.*,u.username,u.full_name,a.username AS assignee,
      (SELECT substr(m.body,1,180) FROM support_messages m WHERE m.ticket_id=t.id AND m.kind='staff' ORDER BY m.created_at DESC,m.id DESC LIMIT 1) AS latest_reply
      FROM support_tickets t JOIN users u ON u.id=t.owner_id LEFT JOIN users a ON a.id=t.assignee_id
      ${where.length?"WHERE "+where.join(" AND "):""} ORDER BY ${order},t.id DESC LIMIT ? OFFSET ?`,
      ...args,pageSize+1,page*pageSize).all()).results;
    return c.json({tickets:rows.slice(0,pageSize).map(r=>publicTicket(r,view)),more:rows.length>pageSize});
  });
  app.get(root+"/overview", searchLimited,async c=>{
    const {user,access}=await staff(c);
    const rows=(await query(c,`SELECT status,priority,count(*) AS total FROM support_tickets
       ${access==="agent"?"WHERE assignee_id=?":""} GROUP BY status,priority`,...(access==="agent"?[user.id]:[])).all()).results;
    const stats={total:0,urgent:0,...Object.fromEntries(statuses.map(s=>[s,0]))};
    for(const row of rows){stats.total+=row.total;stats[row.status]+=row.total;if(row.priority==="urgent"&&!["closed","resolved"].includes(row.status))stats.urgent+=row.total;}
    return c.json({stats,agents:access==="admin"?[...new Map([...(await adminRoster(c)),...(await agentRoster(c))].map(x=>[x.id,x])).values()]:[]});
  });
  app.post(root+"/tickets", createLimited, async c=>{
    const user=currentUser(c);
    const {form,file}=await parseForm(c);
    const subject=clean(form.get("subject")), body=clean(form.get("description"));
    const category=clean(form.get("category")), priority=clean(form.get("priority")), contact=clean(form.get("contact"));
    if (subject.length<3 || subject.length>140 || body.length<10 || body.length>8000 ||
        !Object.hasOwn(categories,category) || !priorities.includes(priority) || !["in_app","email"].includes(contact))
      throw badRequest("Enter a subject (3–140 characters), description (10–8,000), category and priority");
    if(contact==="email"){
      const record=await query(c,"SELECT email_verified_at FROM users WHERE id=?",user.id).first();
      if(!contactAvailable(c,record?.email_verified_at))throw badRequest("Email updates are unavailable for this account");
    }
    const row={id:nextId(),owner_id:user.id};
    const message=nextId(),when=Date.now(), details=await attachment(c,file,message);
    await commit(c,[
      query(c,`INSERT INTO support_tickets(id,owner_id,subject,category,priority,contact,status,created_at,updated_at)
        VALUES(?,?,?,?,?,?,'submitted',?,?)`,row.id,user.id,subject,category,priority,contact,when,when),
      query(c,`INSERT INTO support_messages(id,ticket_id,author_id,kind,body,file_name,file_type,file_size,created_at)
        VALUES(?,?,?,'user',?,?,?,?,?)`,message,row.id,user.id,body,...details,when)
    ],message,!!file);
    await Promise.all([alert(c,user.id,row,"We received your support request."),alertStaff(c,row,"A new support request was submitted.",user.id)]);
    return c.json({id:row.id,reference:"ALX-"+row.id},201);
  });
  app.get(root+"/tickets/:id",searchLimited,async c=>{
    const view=c.req.query("view")==="staff";
    const {row}=await ticket(c,view);
    const before=clean(c.req.query("before"));
    if(before&&!validId.test(before))throw badRequest("Invalid message cursor");
    const data=await query(c,`SELECT m.id,m.kind,m.body,m.file_name,m.file_size,m.created_at,
      ${view?"u.username":"CASE WHEN m.kind='user' THEN u.username ELSE NULL END"} AS author
      FROM support_messages m LEFT JOIN users u ON u.id=m.author_id WHERE m.ticket_id=?
      ${view?"":"AND m.kind<>'internal'"} ${before?"AND m.id<?":""}
      ORDER BY m.id DESC LIMIT 51`,row.id,...(before?[before]:[])).all();
    const messages=data.results.slice(0,50);
    const history=view&&!before?(await query(c,"SELECT a.action,a.details,a.created_at,u.username AS actor FROM support_audit a LEFT JOIN users u ON u.id=a.actor_id WHERE a.ticket_id=? ORDER BY a.id DESC LIMIT 50",row.id).all()).results:[];
    return c.json({ticket:publicTicket(row,view),messages:messages.reverse(),before:data.results.length>50?messages[0].id:null,history});
  });
  app.get(root+"/tickets/:id/attachments/:message",searchLimited,async c=>{
    const view=c.req.query("view")==="staff";
    const {row}=await ticket(c,view);
    const msg=c.req.param("message");
    if(!validId.test(msg))throw notFound("Attachment not found");
    const file=await query(c,`SELECT file_name,file_size FROM support_messages WHERE ticket_id=? AND id=? AND file_name IS NOT NULL ${view?"":"AND kind<>'internal'"}`,row.id,msg).first();
    if(!file)throw notFound("Attachment not found");
    const object=await c.env.MEDIA.get(fileKey(msg));
    if(!object)throw notFound("Attachment not found");
    return new Response(object.body,{headers:{"Content-Type":"application/octet-stream","X-Content-Type-Options":"nosniff","Content-Security-Policy":"sandbox",
      "Cache-Control":"private, no-store","Content-Disposition":'attachment; filename="'+file.file_name+'"',"Content-Length":String(file.file_size)}});
  });
  app.post(root+"/tickets/:id/messages",limited,async c=>{
    const view=c.req.query("view")==="staff";
    const {row,user}=await ticket(c,view);
    const {form,file}=await parseForm(c);
    const body=clean(form.get("body"));
    if ((!body&&!file)||body.length>8000)throw badRequest("Enter a reply or attach a file");
    if(row.status==="closed"||(!view&&row.status==="resolved"))throw conflict("Reopen a resolved ticket before replying");
    const internal=view&&form.get("internal")==="true";
    const kind=internal?"internal":view?"staff":"user";
    const move=clean(form.get("status"));
    if(move&&(!view||internal||!["awaiting_user","in_progress","resolved"].includes(move)))throw badRequest("Invalid reply status");
    const status=move||(!view&&row.status==="awaiting_user"?"open":view&&!internal&&row.status==="submitted"?"open":row.status);
    const message=nextId(),when=Date.now(),details=await attachment(c,file,message);
    const changes=[query(c,`INSERT INTO support_messages(id,ticket_id,author_id,kind,body,file_name,file_type,file_size,created_at)
      SELECT ?,id,?,?,?,?,?,?,? FROM support_tickets WHERE id=? AND version=?`,message,user.id,kind,body,...details,when,row.id,row.version)];
    if(view||status!==row.status)changes.push(auditStatement(c,row,user,when,internal?"internal_note":"reply",{from:row.status,to:status}));
    changes.push(query(c,"UPDATE support_tickets SET status=?,updated_at=?,version=version+1 WHERE id=? AND version=?",status,internal?row.updated_at:when,row.id,row.version));
    await commit(c,changes,message,!!file);
    if(!internal) {
      if(view)await alertOwner(c,row,status==="resolved"?"Your support request was resolved. Confirm or reopen it.":"Support replied to your request.");
      else await alertStaff(c,row,"A user replied to a support request.",user.id);
    }
    return c.json({id:message},201);
  });
  app.patch(root+"/tickets/:id",limited,async c=>{
    const view=c.req.query("view")==="staff";
    const {row,user,access}=await ticket(c,view);
    const input=await c.req.json().catch(()=>null);
    if(!input || input.version!==row.version)throw conflict("This ticket changed. Refresh it and try again.");
    const status=input.status??row.status,priority=input.priority??row.priority,assignee=input.assigneeId===undefined?row.assignee_id:input.assigneeId;
    const escalated=input.escalated===undefined?row.escalated:Number(input.escalated);
    if (!statuses.includes(status)||!priorities.includes(priority)||(input.escalated!==undefined&&typeof input.escalated!=="boolean"))throw badRequest("Invalid ticket update");
    if(!view && (row.status!=="resolved" || !["open","closed"].includes(status) || priority!==row.priority || assignee!==row.assignee_id || escalated!==row.escalated))
      throw forbidden("Only a resolved ticket can be reopened or confirmed");
    if(access!=="admin"&&assignee!==row.assignee_id)throw forbidden("Only administrators can assign tickets");
    if(assignee!==row.assignee_id&&assignee!==null) {
      const target=await query(c,"SELECT id,username,email FROM users WHERE id=? AND status='active'",assignee).first();
      if(!target||await role(c,target)==="user")throw badRequest("Assign the ticket to an authorised team member");
    }
    const when=Date.now();
    await commit(c,[
      auditStatement(c,row,user,when,view?"updated":status==="closed"?"confirmed":"reopened",{from:row.status,to:status,priority,assignee,escalated:!!escalated}),
      query(c,`UPDATE support_tickets SET status=?,priority=?,assignee_id=?,escalated=?,updated_at=?,version=version+1
        WHERE id=? AND version=?`,status,priority,assignee,escalated,when,row.id,row.version)
    ]);
    if(status!==row.status&&view)await alertOwner(c,row,status==="resolved"?"Your support request was resolved. Confirm or reopen it.":"Your support request status changed.");
    const revised={...row,assignee_id:assignee,escalated};
    if(!view||escalated&&!row.escalated)await alertStaff(c,revised,view?"A support request was escalated.":"A user updated a resolved request.",user.id);
    if(view&&assignee&&assignee!==row.assignee_id&&assignee!==user.id)await alert(c,assignee,row,"A support request was assigned to you.",true);
    return c.body(null,204);
  });
  app.get(root+"/articles",searchLimited,async c=>{
    const search=clean(c.req.query("q")).toLowerCase().slice(0,100);
    const rows=await query(c,`SELECT * FROM support_articles WHERE instr(lower(title||' '||body||' '||topic),?)>0 OR ?=''
      ORDER BY topic,title LIMIT 100`,search,search).all();
    return c.json({articles:rows.results});
  });
  app.post(root+"/articles",limited,async c=>{
    const {user}=await staff(c,true);
    const input=await c.req.json().catch(()=>null);
    const id=input?.id||nextId(),title=clean(input?.title),topic=clean(input?.topic),body=clean(input?.body);
    if(!/^[a-zA-Z0-9_-]{1,40}$/.test(id)||title.length<3||title.length>140||!topic||topic.length>80||body.length<10||body.length>10000)
      throw badRequest("Enter a topic, title and article text");
    await query(c,`INSERT INTO support_articles(id,title,topic,body,updated_at) VALUES(?,?,?,?,?)
       ON CONFLICT(id) DO UPDATE SET title=excluded.title,topic=excluded.topic,body=excluded.body,updated_at=excluded.updated_at`,
       id,title,topic,body,Date.now()).run();
    await audit(c,{actorId:user.id,action:"support.article_saved",entityType:"support_article",entityId:id});
    return c.json({id});
  });
  app.delete(root+"/articles/:id",limited,async c=>{
    const {user}=await staff(c,true),id=c.req.param("id");
    await query(c,"DELETE FROM support_articles WHERE id=?",id).run();
    await audit(c,{actorId:user.id,action:"support.article_removed",entityType:"support_article",entityId:id});
    return c.body(null,204);
  });
  app.get(root+"/agents",searchLimited,async c=>{await staff(c,true);return c.json({agents:await agentRoster(c)});});
  app.post(root+"/agents",limited,async c=>{
    const {user}=await staff(c,true);
    const input=await c.req.json().catch(()=>null);
    const username=clean(input?.username).replace(/^@/,"").toLowerCase();
    if (!username||typeof input.enabled!=="boolean")throw badRequest("Choose a username and an action");
    const target=await query(c,"SELECT id FROM users WHERE lower(username)=? AND status='active'",username).first();
    if(!target)throw notFound("Active account not found");
    if(input.enabled)await query(c,"INSERT OR IGNORE INTO support_agents(user_id,granted_by,created_at) VALUES(?,?,?)",target.id,user.id,Date.now()).run();
    else await query(c,"DELETE FROM support_agents WHERE user_id=?",target.id).run();
    await audit(c,{actorId:user.id,action:input.enabled?"support.agent_granted":"support.agent_revoked",entityType:"user",entityId:target.id});
    return c.body(null,204);
  });
}
