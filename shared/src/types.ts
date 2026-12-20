/**
 * ALIX Shared Types
 * Covers all identity, content, messaging, calling, moderation, and system entities.
 */

export type UserRole = 'user' | 'moderator' | 'admin';

export interface User {
  id: string;
  username: string;
  email: string;
  full_name: string;
  avatar_url?: string | null;
  bio?: string | null;
  website?: string | null;
  location?: string | null;
  date_of_birth?: string | null;
  is_verified: boolean;
  is_private: boolean;
  is_active: boolean;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

export interface UserProfile extends User {
  followers_count: number;
  following_count: number;
  posts_count: number;
  is_following?: boolean;
  is_followed_by?: boolean;
  has_pending_follow_request?: boolean;
  is_blocked?: boolean;
  is_muted?: boolean;
  has_active_story?: boolean;
}

export interface UserSettings {
  user_id: string;
  theme: 'light' | 'dark' | 'system';
  email_notifications: boolean;
  push_notifications: boolean;
  allow_message_requests_from_everyone: boolean;
  allow_tagging: 'everyone' | 'following' | 'none';
  show_activity_status: boolean;
  language: string;
  created_at: string;
  updated_at: string;
}

export interface UserSession {
  id: string;
  user_id: string;
  token: string;
  user_agent?: string;
  ip_address?: string;
  expires_at: string;
  created_at: string;
}

export interface FollowRelationship {
  follower_id: string;
  following_id: string;
  created_at: string;
}

export interface FollowRequest {
  id: string;
  requester_id: string;
  target_id: string;
  status: 'pending' | 'accepted' | 'rejected';
  created_at: string;
  requester?: User;
}

export type MediaType = 'image' | 'video';

export interface PostMedia {
  id: string;
  post_id: string;
  media_url: string;
  thumbnail_url?: string | null;
  media_type: MediaType;
  width?: number | null;
  height?: number | null;
  aspect_ratio?: string | null;
  order_index: number;
  created_at: string;
}

export interface Post {
  id: string;
  user_id: string;
  caption?: string | null;
  location?: string | null;
  visibility: 'public' | 'followers' | 'private';
  likes_count: number;
  comments_count: number;
  is_liked?: boolean;
  is_saved?: boolean;
  created_at: string;
  updated_at: string;
  user?: User;
  media?: PostMedia[];
  hashtags?: string[];
  tagged_users?: User[];
}

export interface Comment {
  id: string;
  post_id: string;
  user_id: string;
  parent_id?: string | null;
  content: string;
  likes_count: number;
  is_liked?: boolean;
  created_at: string;
  updated_at: string;
  user?: User;
  replies?: Comment[];
}

export interface StoryMedia {
  id: string;
  story_id: string;
  media_url: string;
  media_type: 'image' | 'video' | 'text';
  text_content?: string | null;
  background_color?: string | null;
  stickers_json?: string | null;
  created_at: string;
}

export interface Story {
  id: string;
  user_id: string;
  media_url: string;
  media_type: 'image' | 'video' | 'text';
  caption?: string | null;
  text_content?: string | null;
  background_color?: string | null;
  stickers_json?: string | null;
  audio_track_id?: string | null;
  views_count: number;
  is_viewed?: boolean;
  expires_at: string;
  created_at: string;
  user?: User;
  audio_track?: AudioTrack | null;
}

export interface StoryView {
  id: string;
  story_id: string;
  viewer_id: string;
  created_at: string;
  viewer?: User;
}

export interface StoryReaction {
  id: string;
  story_id: string;
  user_id: string;
  reaction_type: string; // e.g., '🔥', '❤️', '👏', '😂'
  created_at: string;
}

export interface AudioTrack {
  id: string;
  title: string;
  artist: string;
  album?: string | null;
  cover_url?: string | null;
  audio_url: string;
  duration_seconds: number;
  license_type: string;
  permitted_usage: string;
  is_verified_license: boolean;
  created_at: string;
}

export interface Reel {
  id: string;
  user_id: string;
  video_url: string;
  thumbnail_url: string;
  caption?: string | null;
  audio_track_id?: string | null;
  views_count: number;
  likes_count: number;
  comments_count: number;
  saves_count: number;
  is_liked?: boolean;
  is_saved?: boolean;
  created_at: string;
  updated_at: string;
  user?: User;
  audio_track?: AudioTrack | null;
  hashtags?: string[];
}

export interface ReelComment {
  id: string;
  reel_id: string;
  user_id: string;
  content: string;
  created_at: string;
  user?: User;
}

export interface Conversation {
  id: string;
  is_group: boolean;
  title?: string | null;
  avatar_url?: string | null;
  created_at: string;
  updated_at: string;
  members: User[];
  last_message?: Message | null;
  unread_count?: number;
}

export interface ConversationMember {
  conversation_id: string;
  user_id: string;
  role: 'member' | 'admin';
  joined_at: string;
  last_read_message_id?: string | null;
  last_read_at?: string | null;
}

export type MessageContentType = 'text' | 'image' | 'video' | 'audio' | 'file' | 'post_share';

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  content_type: MessageContentType;
  media_url?: string | null;
  /** Poster frame for image/video attachments. */
  media_thumbnail_url?: string | null;
  /** Duration of an audio attachment in milliseconds. */
  media_duration_ms?: number | null;
  reply_to_message_id?: string | null;
  shared_post_id?: string | null;
  is_edited: boolean;
  is_deleted: boolean;
  created_at: string;
  updated_at: string;
  sender?: User;
  reply_to?: Message | null;
  reactions?: MessageReaction[];
  read_by?: string[];
  /** Optimistic-send tracking fields used by the chat UI only. */
  client_id?: string;
  status?: 'sending' | 'sent' | 'delivered' | 'read' | 'failed';
}

export interface MessageReaction {
  id: string;
  message_id: string;
  user_id: string;
  reaction: string;
  created_at: string;
}

export type CallType = 'voice' | 'video';
export type CallStatus = 'calling' | 'ringing' | 'connecting' | 'connected' | 'reconnecting' | 'declined' | 'missed' | 'ended';

export interface Call {
  id: string;
  conversation_id?: string | null;
  caller_id: string;
  call_type: CallType;
  is_group: boolean;
  status: CallStatus;
  started_at: string;
  ended_at?: string | null;
  duration_seconds?: number | null;
  caller?: User;
  participants: CallParticipant[];
}

export interface CallParticipant {
  id: string;
  call_id: string;
  user_id: string;
  status: 'invited' | 'joined' | 'declined' | 'left' | 'missed';
  joined_at?: string | null;
  left_at?: string | null;
  user?: User;
}

export interface WebRTCSignalData {
  type: 'offer' | 'answer' | 'ice-candidate' | 'call-ended' | 'call-declined' | 'user-joined' | 'user-left';
  call_id: string;
  from_user_id: string;
  to_user_id?: string;
  payload: any;
}

export type NotificationType =
  | 'follow'
  | 'follow_request'
  | 'follow_accept'
  | 'post_like'
  | 'post_comment'
  | 'comment_reply'
  | 'post_mention'
  | 'story_reaction'
  | 'message_received'
  | 'call_missed';

export interface Notification {
  id: string;
  recipient_id: string;
  actor_id: string;
  notification_type: NotificationType;
  target_id?: string | null;
  target_type?: 'post' | 'comment' | 'story' | 'reel' | 'user' | 'call' | null;
  content?: string | null;
  is_read: boolean;
  created_at: string;
  actor?: User;
}

export interface Report {
  id: string;
  reporter_id: string;
  target_type: 'user' | 'post' | 'comment' | 'reel' | 'story' | 'message';
  target_id: string;
  reason: string;
  details?: string | null;
  status: 'pending' | 'reviewed' | 'action_taken' | 'dismissed';
  reviewer_id?: string | null;
  resolution_notes?: string | null;
  created_at: string;
  resolved_at?: string | null;
  reporter?: User;
  target_user?: User;
  target_details?: any;
}

export interface AdminStats {
  total_users: number;
  active_users: number;
  new_registrations_today: number;
  total_posts: number;
  total_reels: number;
  total_stories: number;
  messages_sent_today: number;
  pending_reports: number;
  suspended_accounts: number;
}

export interface CursorPaginationParams {
  cursor?: string;
  limit?: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  next_cursor?: string | null;
  has_more: boolean;
  total_count?: number;
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}
