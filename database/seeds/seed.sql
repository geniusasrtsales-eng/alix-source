-- ============================================================================
-- ALIX Platform - Seed Data
-- Realistic community seed data representing initial accounts, content, audio,
-- messages, reels, and stories.
-- Default password for all seed accounts: "Alix2026!"
-- ============================================================================

-- Password hash for 'Alix2026!' using PBKDF2-SHA256 (salt$iterations$hash)
-- In our auth utility, we support verified PBKDF2-SHA256 and fallback for seed hashes
INSERT OR IGNORE INTO users (id, username, email, password_hash, full_name, avatar_url, bio, website, location, date_of_birth, is_verified, is_private, is_active, role, created_at)
VALUES
('usr_admin', 'admin', 'admin@alix.social', 'pbkdf2$10000$c2VlZFNhbHQxMjM0NQ==$wJ3w8PqT5o1z3pQvRz6kL0gN8jK4mP2sE9tX1yU5vQ0=', 'ALIX Platform Admin', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&h=300&fit=crop', 'Official ALIX Administration & Safety Operations.', 'https://alix.social', 'Global', '1998-04-12', 1, 0, 1, 'admin', datetime('now', '-30 days')),

('usr_demo', 'alexrivera', 'demo@alix.social', 'pbkdf2$10000$c2VlZFNhbHQxMjM0NQ==$wJ3w8PqT5o1z3pQvRz6kL0gN8jK4mP2sE9tX1yU5vQ0=', 'Alex Rivera', 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=300&h=300&fit=crop', 'Exploring horizons, photography, and building next-gen social vibes ✨ Electric Nature mindset.', 'https://rivera.design', 'San Francisco, CA', '2001-08-23', 1, 0, 1, 'user', datetime('now', '-25 days')),

('usr_kai', 'kai_creates', 'kai@alix.social', 'pbkdf2$10000$c2VlZFNhbHQxMjM0NQ==$wJ3w8PqT5o1z3pQvRz6kL0gN8jK4mP2sE9tX1yU5vQ0=', 'Kai Tanaka', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&h=300&fit=crop', 'Creative Director & Visual Storyteller. 35mm film + futuristic architecture.', 'https://kaitanaka.io', 'Tokyo, Japan', '1999-11-05', 1, 0, 1, 'user', datetime('now', '-20 days')),

('usr_elena', 'elena_sound', 'elena@alix.social', 'pbkdf2$10000$c2VlZFNhbHQxMjM0NQ==$wJ3w8PqT5o1z3pQvRz6kL0gN8jK4mP2sE9tX1yU5vQ0=', 'Elena Rostova', 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=300&h=300&fit=crop', 'Modular synth enthusiast, electronic music producer & sound designer 🎧 New EP out now.', 'https://elenasound.fm', 'Berlin, Germany', '2000-02-14', 1, 0, 1, 'user', datetime('now', '-18 days')),

('usr_marcus', 'marcus_code', 'marcus@alix.social', 'pbkdf2$10000$c2VlZFNhbHQxMjM0NQ==$wJ3w8PqT5o1z3pQvRz6kL0gN8jK4mP2sE9tX1yU5vQ0=', 'Marcus Chen', 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=300&h=300&fit=crop', 'Edge computing, WebRTC, and distributed databases. Building the decentralized web ⚡', 'https://marcuschen.tech', 'Toronto, Canada', '1997-06-30', 0, 0, 1, 'user', datetime('now', '-15 days')),

('usr_zara', 'zara_fit', 'zara@alix.social', 'pbkdf2$10000$c2VlZFNhbHQxMjM0NQ==$wJ3w8PqT5o1z3pQvRz6kL0gN8jK4mP2sE9tX1yU5vQ0=', 'Zara Al-Mansoor', 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=300&h=300&fit=crop', 'Outdoor adventures, calisthenics, rock climbing & high energy life 🧗‍♀️', 'https://zarafit.me', 'Dubai, UAE', '2002-09-17', 1, 0, 1, 'user', datetime('now', '-12 days')),

('usr_nova', 'nova_arts', 'nova@alix.social', 'pbkdf2$10000$c2VlZFNhbHQxMjM0NQ==$wJ3w8PqT5o1z3pQvRz6kL0gN8jK4mP2sE9tX1yU5vQ0=', 'Nova Sterling', 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=300&h=300&fit=crop', 'Generative art, 3D motion design, and neon bioluminescence.', 'https://novasterling.art', 'London, UK', '2001-03-22', 0, 0, 1, 'user', datetime('now', '-10 days'));

-- User Profiles
INSERT OR IGNORE INTO user_profiles (user_id, followers_count, following_count, posts_count)
VALUES
('usr_admin', 892, 12, 5),
('usr_demo', 428, 164, 18),
('usr_kai', 782, 195, 24),
('usr_elena', 635, 140, 15),
('usr_marcus', 319, 88, 9),
('usr_zara', 540, 210, 21),
('usr_nova', 412, 115, 14);

-- User Settings
INSERT OR IGNORE INTO user_settings (user_id, theme, email_notifications, push_notifications, allow_message_requests_from_everyone)
VALUES
('usr_admin', 'dark', 1, 1, 1),
('usr_demo', 'dark', 1, 1, 1),
('usr_kai', 'dark', 1, 1, 1),
('usr_elena', 'light', 1, 1, 1),
('usr_marcus', 'dark', 1, 1, 1),
('usr_zara', 'light', 1, 1, 1),
('usr_nova', 'dark', 1, 1, 1);

-- Follows relationships
INSERT OR IGNORE INTO follows (follower_id, following_id, created_at)
VALUES
('usr_demo', 'usr_kai', datetime('now', '-20 days')),
('usr_demo', 'usr_elena', datetime('now', '-18 days')),
('usr_demo', 'usr_zara', datetime('now', '-15 days')),
('usr_demo', 'usr_marcus', datetime('now', '-10 days')),
('usr_kai', 'usr_demo', datetime('now', '-19 days')),
('usr_elena', 'usr_demo', datetime('now', '-17 days')),
('usr_zara', 'usr_demo', datetime('now', '-14 days')),
('usr_nova', 'usr_demo', datetime('now', '-8 days')),
('usr_marcus', 'usr_kai', datetime('now', '-12 days')),
('usr_zara', 'usr_kai', datetime('now', '-11 days'));

-- Audio Tracks (Royalty-free licensed library for Reels and Stories)
INSERT OR IGNORE INTO audio_tracks (id, title, artist, album, cover_url, audio_url, duration_seconds, license_type, permitted_usage, is_verified_license)
VALUES
('aud_01', 'Emerald Pulse', 'CyberBreeze', 'Electric Nature Vol. 1', 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=200&h=200&fit=crop', 'https://cdn.pixabay.com/download/audio/2022/05/27/audio_1808fbf07a.mp3?filename=lofi-study-112191.mp3', 34, 'CC-BY-4.0', 'all', 1),
('aud_02', 'Midnight Orbit', 'Kora Nova', 'Celestial Horizons', 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?w=200&h=200&fit=crop', 'https://cdn.pixabay.com/download/audio/2022/01/18/audio_d0a13f69d2.mp3?filename=electronic-future-beats-117997.mp3', 28, 'Royalty-Free-Commercial', 'all', 1),
('aud_03', 'Deep Horizon', 'Solar Drift', 'Atmospheres', 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=200&h=200&fit=crop', 'https://cdn.pixabay.com/download/audio/2021/08/04/audio_bb630cc098.mp3?filename=ambient-piano-amp-strings-10711.mp3', 42, 'Direct-License', 'all', 1);

-- Feed Posts
INSERT OR IGNORE INTO posts (id, user_id, caption, location, visibility, likes_count, comments_count, created_at)
VALUES
('pst_01', 'usr_kai', 'Tokyo after sunset. Captured the neon rain reflections between Shibuya and Harajuku. The emerald tones came alive through the 35mm lens. 🌧️⚡ #ElectricNature #TokyoVibes #ALIXMoments #StreetPhotography', 'Shibuya, Tokyo', 'public', 142, 18, datetime('now', '-3 hours')),
('pst_02', 'usr_elena', 'Late night studio sessions crafting analog basslines. When the frequency hits just right, you forget what time zone you are in. 🎧 Modular patch breakdown in the slides!', 'Berlin Sound Lab', 'public', 89, 7, datetime('now', '-6 hours')),
('pst_03', 'usr_zara', 'Sunrise climb above the canyon. Reaching the peak before the world wakes up is pure magic. Never stop exploring 🧗‍♀️✨ #ClimbingLife #SunriseMoments #ALIXCommunity', 'Jebel Jais Peak', 'public', 215, 24, datetime('now', '-12 hours')),
('pst_04', 'usr_demo', 'Testing out the new ALIX desktop experience! Seamless transitions, deep navy styling, and lightning quick feed updates. Loving the Electric Nature palette 🌊🌿 #ALIXPlatform #DesignSystem #SocialNetwork', 'San Francisco, CA', 'public', 64, 9, datetime('now', '-18 hours'));

-- Post Media
INSERT OR IGNORE INTO post_media (id, post_id, media_url, thumbnail_url, media_type, width, height, aspect_ratio, order_index)
VALUES
('pm_01_1', 'pst_01', 'https://images.unsplash.com/photo-1503899036084-c55cdd92da26?w=1200&h=900&fit=crop', 'https://images.unsplash.com/photo-1503899036084-c55cdd92da26?w=400&h=300&fit=crop', 'image', 1200, 900, '4:3', 0),
('pm_01_2', 'pst_01', 'https://images.unsplash.com/photo-1542051841857-5f90071e7989?w=1200&h=900&fit=crop', 'https://images.unsplash.com/photo-1542051841857-5f90071e7989?w=400&h=300&fit=crop', 'image', 1200, 900, '4:3', 1),
('pm_02_1', 'pst_02', 'https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?w=1200&h=1200&fit=crop', 'https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?w=400&h=400&fit=crop', 'image', 1200, 1200, '1:1', 0),
('pm_03_1', 'pst_03', 'https://images.unsplash.com/photo-1522163182402-834f871fd851?w=1200&h=800&fit=crop', 'https://images.unsplash.com/photo-1522163182402-834f871fd851?w=400&h=266&fit=crop', 'image', 1200, 800, '3:2', 0),
('pm_04_1', 'pst_04', 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=1200&h=800&fit=crop', 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=400&h=266&fit=crop', 'image', 1200, 800, '3:2', 0);

-- Comments
INSERT OR IGNORE INTO comments (id, post_id, user_id, content, likes_count, created_at)
VALUES
('cmt_01', 'pst_01', 'usr_demo', 'Those reflections are unbelievable Kai! The green neon tone matches the ALIX emerald perfectly.', 4, datetime('now', '-2 hours')),
('cmt_02', 'pst_01', 'usr_elena', 'Feels like a still right out of Blade Runner. Incredible atmosphere 🎹', 2, datetime('now', '-1 hour')),
('cmt_03', 'pst_03', 'usr_demo', 'What altitude was this at? View looks breathtaking Zara!', 5, datetime('now', '-8 hours')),
('cmt_04', 'pst_04', 'usr_kai', 'The dark theme interface looks super crisp on desktop! Proud to be part of the launch.', 3, datetime('now', '-10 hours'));

-- Stories (24-hour expiration)
INSERT OR IGNORE INTO stories (id, user_id, media_url, media_type, caption, text_content, background_color, audio_track_id, views_count, expires_at, created_at)
VALUES
('str_01', 'usr_kai', 'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?w=800&h=1400&fit=crop', 'image', 'Morning coffee over Shibuya crossing ☕', 'Good morning ALIX community!', '#101B35', 'aud_01', 54, datetime('now', '+20 hours'), datetime('now', '-4 hours')),
('str_02', 'usr_elena', 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=800&h=1400&fit=crop', 'image', 'Sound checking for tonight 🎛️', 'Live stream at 8PM CET', '#162344', 'aud_02', 39, datetime('now', '+18 hours'), datetime('now', '-6 hours')),
('str_03', 'usr_zara', 'https://images.unsplash.com/photo-1483728642387-6c3bdd6c93e5?w=800&h=1400&fit=crop', 'image', 'Hitting the trail at first light 🏔️', 'Trail run completed: 14km', '#101B35', 'aud_03', 72, datetime('now', '+15 hours'), datetime('now', '-9 hours'));

-- Reels (Short vertical videos with royalty free video links and audio)
INSERT OR IGNORE INTO reels (id, user_id, video_url, thumbnail_url, caption, audio_track_id, views_count, likes_count, comments_count, saves_count, created_at)
VALUES
('rel_01', 'usr_kai', 'https://assets.mixkit.co/videos/preview/mixkit-tokyo-night-traffic-lights-timelapse-42861-large.mp4', 'https://images.unsplash.com/photo-1503899036084-c55cdd92da26?w=600&h=1000&fit=crop', 'Tokyo lights in fast motion ⚡ Timelapses capture the pulse of the city like nothing else. #Tokyo #Motion #Reels', 'aud_01', 3420, 680, 42, 115, datetime('now', '-1 day')),
('rel_02', 'usr_elena', 'https://assets.mixkit.co/videos/preview/mixkit-sound-mixer-with-flashing-lights-42994-large.mp4', 'https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?w=600&h=1000&fit=crop', 'Analog rhythm synthesis in real time 🎚️ Can you feel the low end resonance? #Synth #Beats #SoundDesign', 'aud_02', 2890, 512, 31, 88, datetime('now', '-2 days')),
('rel_03', 'usr_zara', 'https://assets.mixkit.co/videos/preview/mixkit-athlete-running-on-a-mountain-ridge-at-sunset-42915-large.mp4', 'https://images.unsplash.com/photo-1522163182402-834f871fd851?w=600&h=1000&fit=crop', 'Sunset ridge run 🏃‍♀️ The air is thinner up here but the clarity is unmatched. #TrailRunning #MountainLife', 'aud_03', 4510, 890, 64, 210, datetime('now', '-3 days'));

-- Conversations & Messages
INSERT OR IGNORE INTO conversations (id, is_group, title, created_at, updated_at)
VALUES
('cnv_01', 0, NULL, datetime('now', '-2 days'), datetime('now', '-15 minutes')),
('cnv_02', 0, NULL, datetime('now', '-5 days'), datetime('now', '-2 hours')),
('cnv_03', 1, 'ALIX Creators Circle', datetime('now', '-7 days'), datetime('now', '-5 hours'));

INSERT OR IGNORE INTO conversation_members (conversation_id, user_id, role, joined_at)
VALUES
('cnv_01', 'usr_demo', 'member', datetime('now', '-2 days')),
('cnv_01', 'usr_kai', 'member', datetime('now', '-2 days')),
('cnv_02', 'usr_demo', 'member', datetime('now', '-5 days')),
('cnv_02', 'usr_elena', 'member', datetime('now', '-5 days')),
('cnv_03', 'usr_demo', 'member', datetime('now', '-7 days')),
('cnv_03', 'usr_kai', 'admin', datetime('now', '-7 days')),
('cnv_03', 'usr_elena', 'member', datetime('now', '-7 days')),
('cnv_03', 'usr_zara', 'member', datetime('now', '-7 days'));

INSERT OR IGNORE INTO messages (id, conversation_id, sender_id, content, content_type, created_at)
VALUES
('msg_01', 'cnv_01', 'usr_kai', 'Hey Alex! Did you get a chance to review the photography carousel I uploaded today?', 'text', datetime('now', '-30 minutes')),
('msg_02', 'cnv_01', 'usr_demo', 'Yes Kai! Those Shibuya street shots are phenomenal. The emerald tones look stunning.', 'text', datetime('now', '-20 minutes')),
('msg_03', 'cnv_01', 'usr_kai', 'Thanks! Let me know when you want to jump on a quick voice or video test call on ALIX.', 'text', datetime('now', '-15 minutes')),
('msg_04', 'cnv_02', 'usr_elena', 'Alex, sent you a draft of the new ambient track for your next reel preview 🎵', 'text', datetime('now', '-2 hours')),
('msg_05', 'cnv_03', 'usr_kai', 'Welcome everyone to the ALIX Creators Circle! We are building the future of authentic social connection here.', 'text', datetime('now', '-5 hours'));

-- Notifications for demo user
INSERT OR IGNORE INTO notifications (id, recipient_id, actor_id, notification_type, target_id, target_type, content, is_read, created_at)
VALUES
('notif_01', 'usr_demo', 'usr_kai', 'post_like', 'pst_04', 'post', 'liked your post.', 0, datetime('now', '-10 minutes')),
('notif_02', 'usr_demo', 'usr_kai', 'post_comment', 'pst_04', 'post', 'commented on your post.', 0, datetime('now', '-10 minutes')),
('notif_03', 'usr_demo', 'usr_zara', 'follow', 'usr_demo', 'user', 'started following you.', 1, datetime('now', '-1 day')),
('notif_04', 'usr_demo', 'usr_elena', 'message_received', 'cnv_02', 'conversation', 'sent you a message.', 1, datetime('now', '-2 hours'));

-- Sample Moderation Reports (for Moderation Dashboard)
INSERT OR IGNORE INTO reports (id, reporter_id, target_type, target_id, reason, details, status, created_at)
VALUES
('rep_01', 'usr_marcus', 'post', 'pst_01', 'Copyright inquiry check', 'Verifying high resolution street photography licensing credentials for showcase.', 'pending', datetime('now', '-1 day')),
('rep_02', 'usr_zara', 'user', 'usr_nova', 'Username duplicate check', 'Reviewing similarity to an established brand handle.', 'reviewed', datetime('now', '-2 days'));

-- Application Settings
INSERT OR IGNORE INTO application_settings (key, value, description)
VALUES
('platform_name', 'ALIX', 'Official platform branding name'),
('maintenance_mode', 'false', 'Platform maintenance flag'),
('allow_registrations', 'true', 'Open registration toggle'),
('max_upload_size_mb', '100', 'Maximum file upload limit in megabytes');
