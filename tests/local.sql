-- Disposable subset of Worker models plus columns referenced by raw SQL. Never migrate production with this fixture.
CREATE TABLE users(id TEXT PRIMARY KEY,username TEXT NOT NULL,email TEXT NOT NULL,password_hash TEXT NOT NULL,full_name TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'active',is_private INTEGER NOT NULL DEFAULT False,is_verified INTEGER NOT NULL DEFAULT False,verification_color TEXT NOT NULL DEFAULT 'blue',email_verified_at INTEGER,followers_count INTEGER NOT NULL DEFAULT 0,following_count INTEGER NOT NULL DEFAULT 0,posts_count INTEGER NOT NULL DEFAULT 0,deletion_requested_at INTEGER,created_at INTEGER NOT NULL,updated_at INTEGER NOT NULL,UNIQUE(username),UNIQUE(email));
CREATE TABLE user_profiles(user_id TEXT PRIMARY KEY,bio TEXT NOT NULL DEFAULT '',website TEXT NOT NULL DEFAULT '',location TEXT NOT NULL DEFAULT '',pronouns TEXT NOT NULL DEFAULT '',avatar_media_id TEXT,updated_at INTEGER NOT NULL);
CREATE TABLE user_settings(user_id TEXT PRIMARY KEY,theme TEXT NOT NULL DEFAULT 'system',story_visibility TEXT NOT NULL DEFAULT 'followers',language TEXT NOT NULL DEFAULT 'en',updated_at INTEGER NOT NULL);
CREATE TABLE notification_preferences(user_id TEXT PRIMARY KEY,notify_likes INTEGER NOT NULL DEFAULT True,notify_comments INTEGER NOT NULL DEFAULT True,notify_follows INTEGER NOT NULL DEFAULT True,notify_messages INTEGER NOT NULL DEFAULT True,notify_story_reactions INTEGER NOT NULL DEFAULT True,email_digest INTEGER NOT NULL DEFAULT False);
CREATE TABLE sessions(id TEXT PRIMARY KEY,user_id TEXT NOT NULL,token_hash TEXT NOT NULL,user_agent TEXT NOT NULL DEFAULT '',ip_hash TEXT NOT NULL DEFAULT '',created_at INTEGER NOT NULL,last_seen_at INTEGER NOT NULL,expires_at INTEGER NOT NULL,revoked_at INTEGER,UNIQUE(token_hash));
CREATE TABLE verification_requests(id TEXT PRIMARY KEY,user_id TEXT NOT NULL,reason TEXT NOT NULL,links TEXT NOT NULL DEFAULT '',status TEXT NOT NULL DEFAULT 'pending',reviewed_by TEXT,review_note TEXT,created_at INTEGER NOT NULL,updated_at INTEGER NOT NULL,UNIQUE(user_id));
CREATE TABLE password_resets(id TEXT PRIMARY KEY,user_id TEXT NOT NULL,token_hash TEXT NOT NULL,created_at INTEGER NOT NULL,expires_at INTEGER NOT NULL,used_at INTEGER,UNIQUE(token_hash));
CREATE TABLE media(id TEXT PRIMARY KEY,owner_id TEXT NOT NULL,kind TEXT NOT NULL,purpose TEXT NOT NULL,r2_key TEXT NOT NULL,thumb_key TEXT,mime_type TEXT NOT NULL,size_bytes INTEGER NOT NULL DEFAULT 0,width INTEGER,height INTEGER,duration_ms INTEGER,blurhash TEXT,status TEXT NOT NULL DEFAULT 'pending',visibility TEXT NOT NULL DEFAULT 'public',created_at INTEGER NOT NULL,UNIQUE(r2_key));
CREATE TABLE follows(follower_id TEXT NOT NULL,following_id TEXT NOT NULL,created_at INTEGER NOT NULL,PRIMARY KEY(follower_id,following_id));
CREATE TABLE follow_requests(id TEXT PRIMARY KEY,requester_id TEXT NOT NULL,target_id TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'pending',created_at INTEGER NOT NULL,responded_at INTEGER,UNIQUE(requester_id,target_id));
CREATE TABLE blocks(blocker_id TEXT NOT NULL,blocked_id TEXT NOT NULL,created_at INTEGER NOT NULL,PRIMARY KEY(blocker_id,blocked_id));
CREATE TABLE posts(id TEXT PRIMARY KEY,user_id TEXT NOT NULL,caption TEXT NOT NULL DEFAULT '',location TEXT,music_id TEXT,text_bg TEXT,text_color TEXT,visibility TEXT NOT NULL DEFAULT 'public' CHECK (visibility IN ('public','followers','private')),repost_of TEXT,circle_id TEXT,like_count INTEGER NOT NULL DEFAULT 0,comment_count INTEGER NOT NULL DEFAULT 0,is_archived INTEGER NOT NULL DEFAULT False,created_at INTEGER NOT NULL,updated_at INTEGER NOT NULL,deleted_at INTEGER);
CREATE TABLE reposts (post_id TEXT NOT NULL, user_id TEXT NOT NULL, created_at INTEGER NOT NULL, PRIMARY KEY (post_id, user_id));
CREATE TABLE post_media(id TEXT PRIMARY KEY,post_id TEXT NOT NULL,media_id TEXT NOT NULL,position INTEGER NOT NULL DEFAULT 0,alt_text TEXT,UNIQUE(post_id,media_id));
CREATE TABLE post_likes(post_id TEXT NOT NULL,user_id TEXT NOT NULL,created_at INTEGER NOT NULL,PRIMARY KEY(post_id,user_id));
CREATE TABLE comments(id TEXT PRIMARY KEY,post_id TEXT NOT NULL,user_id TEXT NOT NULL,parent_id TEXT,body TEXT NOT NULL,like_count INTEGER NOT NULL DEFAULT 0,created_at INTEGER NOT NULL,deleted_at INTEGER);
CREATE TABLE comment_likes(comment_id TEXT NOT NULL,user_id TEXT NOT NULL,created_at INTEGER NOT NULL,PRIMARY KEY(comment_id,user_id));
CREATE TABLE saved_posts(post_id TEXT NOT NULL,user_id TEXT NOT NULL,created_at INTEGER NOT NULL,PRIMARY KEY(post_id,user_id));
CREATE TABLE stories(id TEXT PRIMARY KEY,user_id TEXT NOT NULL,media_id TEXT NOT NULL,caption TEXT NOT NULL DEFAULT '',overlay TEXT,view_count INTEGER NOT NULL DEFAULT 0,created_at INTEGER NOT NULL,expires_at INTEGER NOT NULL,deleted_at INTEGER);
CREATE TABLE story_views(story_id TEXT NOT NULL,viewer_id TEXT NOT NULL,viewed_at INTEGER NOT NULL,PRIMARY KEY(story_id,viewer_id));
CREATE TABLE story_highlights(id TEXT PRIMARY KEY,user_id TEXT NOT NULL,title TEXT NOT NULL,cover_media_id TEXT,position INTEGER NOT NULL DEFAULT 0,created_at INTEGER NOT NULL);
CREATE TABLE highlight_items(id TEXT PRIMARY KEY,highlight_id TEXT NOT NULL,story_id TEXT NOT NULL,position INTEGER NOT NULL DEFAULT 0,UNIQUE(highlight_id,story_id));
CREATE TABLE reels(id TEXT PRIMARY KEY,user_id TEXT NOT NULL,media_id TEXT NOT NULL,caption TEXT NOT NULL DEFAULT '',audio_title TEXT,music_id TEXT,like_count INTEGER NOT NULL DEFAULT 0,comment_count INTEGER NOT NULL DEFAULT 0,view_count INTEGER NOT NULL DEFAULT 0,created_at INTEGER NOT NULL,deleted_at INTEGER);
CREATE TABLE reel_likes(reel_id TEXT NOT NULL,user_id TEXT NOT NULL,created_at INTEGER NOT NULL,PRIMARY KEY(reel_id,user_id));
CREATE TABLE reel_comments(id TEXT PRIMARY KEY,reel_id TEXT NOT NULL,user_id TEXT NOT NULL,body TEXT NOT NULL,created_at INTEGER NOT NULL,deleted_at INTEGER);
CREATE TABLE saved_reels(reel_id TEXT NOT NULL,user_id TEXT NOT NULL,created_at INTEGER NOT NULL,PRIMARY KEY(reel_id,user_id));
CREATE TABLE reel_views(reel_id TEXT NOT NULL,user_id TEXT NOT NULL,viewed_at INTEGER NOT NULL,PRIMARY KEY(reel_id,user_id));
CREATE TABLE conversations(id TEXT PRIMARY KEY,is_group INTEGER NOT NULL DEFAULT False,title TEXT,created_by TEXT,avatar_url TEXT,last_message_at INTEGER,created_at INTEGER NOT NULL);
CREATE TABLE conversation_participants(conversation_id TEXT NOT NULL,user_id TEXT NOT NULL,joined_at INTEGER NOT NULL,last_read_at INTEGER,unread_count INTEGER NOT NULL DEFAULT 0,is_muted INTEGER NOT NULL DEFAULT False,PRIMARY KEY(conversation_id,user_id));
CREATE TABLE messages(id TEXT PRIMARY KEY,conversation_id TEXT NOT NULL,sender_id TEXT NOT NULL,body TEXT NOT NULL DEFAULT '',story_id TEXT,client_id TEXT,created_at INTEGER NOT NULL,deleted_at INTEGER,UNIQUE(conversation_id,client_id));
CREATE TABLE message_attachments(id TEXT PRIMARY KEY,message_id TEXT NOT NULL,media_id TEXT NOT NULL);
CREATE TABLE notifications(id TEXT PRIMARY KEY,user_id TEXT NOT NULL,actor_id TEXT,type TEXT,entity_type TEXT,entity_id TEXT,preview TEXT,dedupe_key TEXT,read_at INTEGER,cleared_at INTEGER,created_at INTEGER NOT NULL,UNIQUE(user_id,dedupe_key));
CREATE TABLE reports(id TEXT PRIMARY KEY,reporter_id TEXT NOT NULL,target_type TEXT,target_id TEXT NOT NULL,reason TEXT NOT NULL,details TEXT,status TEXT NOT NULL DEFAULT 'open',created_at INTEGER NOT NULL,resolved_at INTEGER,UNIQUE(reporter_id,target_type,target_id));
CREATE TABLE audit_logs(id TEXT PRIMARY KEY,actor_id TEXT,action TEXT NOT NULL,entity_type TEXT,entity_id TEXT,ip_hash TEXT,user_agent TEXT,meta TEXT,created_at INTEGER NOT NULL);
CREATE TABLE email_outbox(id TEXT PRIMARY KEY,"to" TEXT NOT NULL,subject TEXT NOT NULL,body TEXT NOT NULL,html TEXT,template TEXT NOT NULL DEFAULT 'generic',status TEXT NOT NULL DEFAULT 'queued',error TEXT,created_at INTEGER NOT NULL,sent_at INTEGER);
CREATE TABLE jobs(id TEXT PRIMARY KEY,kind TEXT NOT NULL,payload TEXT,run_at INTEGER NOT NULL,attempts INTEGER NOT NULL DEFAULT 0,status TEXT NOT NULL DEFAULT 'pending',created_at INTEGER NOT NULL);
ALTER TABLE user_settings ADD COLUMN read_receipts INTEGER DEFAULT 1;
ALTER TABLE user_settings ADD COLUMN show_online TEXT DEFAULT 'everyone';
ALTER TABLE user_settings ADD COLUMN show_last_seen TEXT DEFAULT 'everyone';
CREATE TABLE message_receipts(message_id TEXT,user_id TEXT,delivered_at INTEGER,read_at INTEGER,PRIMARY KEY(message_id,user_id));
CREATE TABLE user_presence(user_id TEXT PRIMARY KEY,status TEXT,last_seen_at INTEGER,updated_at INTEGER);
CREATE TABLE mfa_settings(user_id TEXT PRIMARY KEY,email_enabled INTEGER DEFAULT 0,totp_enabled INTEGER DEFAULT 0,updated_at INTEGER);
CREATE TABLE chat_attachments(id TEXT PRIMARY KEY,conversation_id TEXT,message_id TEXT,user_id TEXT,kind TEXT,name TEXT,mime TEXT,size INTEGER,duration_ms INTEGER,r2_key TEXT,created_at INTEGER);

CREATE TABLE calls(id TEXT PRIMARY KEY,conversation_id TEXT,caller_id TEXT NOT NULL,call_type TEXT NOT NULL,is_group INTEGER NOT NULL DEFAULT 0,status TEXT NOT NULL,created_at INTEGER NOT NULL,answered_at INTEGER,ended_at INTEGER,duration_seconds INTEGER);
CREATE TABLE call_participants(call_id TEXT NOT NULL,user_id TEXT NOT NULL,status TEXT NOT NULL,sfu_session_id TEXT,joined_at INTEGER,left_at INTEGER,PRIMARY KEY(call_id,user_id));
CREATE TABLE call_tracks(call_id TEXT NOT NULL,user_id TEXT NOT NULL,kind TEXT NOT NULL,track_name TEXT NOT NULL,session_id TEXT NOT NULL,created_at INTEGER NOT NULL,PRIMARY KEY(call_id,user_id,kind));

CREATE TABLE circle_groups ( id text PRIMARY KEY NOT NULL, owner_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE, name text NOT NULL, description text NOT NULL DEFAULT '', avatar_media_id text REFERENCES media(id) ON DELETE SET NULL, member_count integer NOT NULL DEFAULT 1, created_at integer NOT NULL, updated_at integer NOT NULL, deleted_at integer );

CREATE TABLE circle_members ( circle_id text NOT NULL REFERENCES circle_groups(id) ON DELETE CASCADE, user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE, role text NOT NULL DEFAULT 'member', joined_at integer NOT NULL, last_read_at integer, PRIMARY KEY (circle_id, user_id) );

CREATE TABLE circle_invitations ( id text PRIMARY KEY NOT NULL, circle_id text NOT NULL REFERENCES circle_groups(id) ON DELETE CASCADE, inviter_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE, invitee_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE, status text NOT NULL DEFAULT 'pending', created_at integer NOT NULL, responded_at integer );
