import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createECDH, randomBytes } from 'node:crypto';
import { sendWebPush } from '../worker-source/alix-web-push.mjs';

function fixture() {
  const vapid = createECDH('prime256v1'), receiver = createECDH('prime256v1');
  vapid.generateKeys(); receiver.generateKeys();
  const row = {
    endpoint:'https://fcm.googleapis.com/fcm/send/synthetic',
    p256dh:receiver.getPublicKey().toString('base64url'),
    auth:randomBytes(16).toString('base64url'),
    session_id:'synthetic-session',user_id:'synthetic-user',updated_at:1,
    messages:1,likes:1,comments:1,stories:1,mentions:1,follows:1,communities:1,announcements:1,sound:1,message_previews:0,
  };
  const deleted = [];
  const DB = {prepare(sql) {return { bind(...args) {
    return {all:async()=>({results:[row]}), run:async()=>{deleted.push({sql,args});return {meta:{changes:1}};}};
  }};}};
  const env = {DB,VAPID_PUBLIC_KEY:vapid.getPublicKey().toString('base64url'),
    VAPID_PRIVATE_KEY:vapid.getPrivateKey().toString('base64url'),VAPID_SUBJECT:'mailto:fixture@example.test'};
  return {env,row,deleted};
}

test('browser push preferences suppress categories without affecting other categories', async t => {
  const {env,row}=fixture(), sent=[];
  const prior=globalThis.fetch;
  t.after(()=>{globalThis.fetch=prior;});
  globalThis.fetch=async (url,request)=>{sent.push({url,request});return new Response(null,{status:201});};
  row.messages=0;
  await sendWebPush(env,['synthetic-user'],{kind:'message',id:'01ABCDEF000000000000000000'},'conversation');
  assert.equal(sent.length,0);
  await sendWebPush(env,['synthetic-user'],{kind:'notification',id:'01ABCDEF000000000000000001',category:'like'});
  assert.equal(sent.length,1);
  assert.equal(sent[0].request.headers['content-encoding'],'aes128gcm');
});

test('expired subscriptions are removed and explicit temporary failures retry once', async t => {
  const {env,deleted}=fixture();
  const prior=globalThis.fetch;
  t.after(()=>{globalThis.fetch=prior;});
  let calls=0;
  globalThis.fetch=async()=>{calls++;return new Response(null,{status:410});};
  await sendWebPush(env,['synthetic-user'],{kind:'notification',id:'01ABCDEF000000000000000001',category:'like'});
  assert.equal(calls,1); assert.equal(deleted.length,1);
  calls=0;
  globalThis.fetch=async()=>{calls++;return new Response(null,{status:calls===1?503:201});};
  await sendWebPush(env,['synthetic-user'],{kind:'notification',id:'01ABCDEF000000000000000001',category:'like'});
  assert.equal(calls,2);
});

test('story and repost preferences are evaluated independently', async t => {
  const {env,row}=fixture();
  const prior=globalThis.fetch;
  let calls=0;
  t.after(()=>{globalThis.fetch=prior;});
  globalThis.fetch=async()=>{calls++;return new Response(null,{status:201});};
  row.stories=0;
  await sendWebPush(env,['synthetic-user'],{kind:'notification',id:'01ABCDEF000000000000000001',category:'story_reaction'});
  assert.equal(calls,0);
  await sendWebPush(env,['synthetic-user'],{kind:'notification',id:'01ABCDEF000000000000000002',category:'like'});
  assert.equal(calls,1);
  row.likes=0;
  await sendWebPush(env,['synthetic-user'],{kind:'notification',id:'01ABCDEF000000000000000003',category:'repost'});
  assert.equal(calls,1);
});
