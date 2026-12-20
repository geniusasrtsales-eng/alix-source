import { z } from 'zod';

export const RegisterSchema = z.object({
  full_name: z.string().min(2, 'Full name must be at least 2 characters').max(60),
  username: z
    .string()
    .min(3, 'Username must be at least 3 characters')
    .max(30)
    .regex(/^[a-zA-Z0-9._]+$/, 'Username can only contain letters, numbers, dots, and underscores'),
  email: z.string().email('Please enter a valid email address'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[0-9]/, 'Password must contain at least one number'),
  date_of_birth: z.string().refine((val) => {
    const date = new Date(val);
    const ageDiff = Date.now() - date.getTime();
    const ageDate = new Date(ageDiff);
    const age = Math.abs(ageDate.getUTCFullYear() - 1970);
    return age >= 13;
  }, 'You must be at least 13 years old to join ALIX'),
  accept_terms: z.boolean().refine((val) => val === true, 'You must accept the Terms and Community Guidelines'),
});

export const LoginSchema = z.object({
  login: z.string().min(1, 'Email or username is required'),
  password: z.string().min(1, 'Password is required'),
});

export const ForgotPasswordSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
});

export const ResetPasswordSchema = z.object({
  token: z.string().min(1, 'Reset token is required'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[0-9]/, 'Password must contain at least one number'),
});

export const UpdateProfileSchema = z.object({
  full_name: z.string().min(2).max(60).optional(),
  username: z
    .string()
    .min(3)
    .max(30)
    .regex(/^[a-zA-Z0-9._]+$/)
    .optional(),
  bio: z.string().max(300).optional().nullable(),
  website: z.string().url('Please enter a valid URL').optional().nullable().or(z.literal('')),
  location: z.string().max(80).optional().nullable(),
  avatar_url: z.string().optional().nullable(),
  is_private: z.boolean().optional(),
});

export const PostMediaItemSchema = z.object({
  media_url: z.string().min(1),
  thumbnail_url: z.string().optional().nullable(),
  media_type: z.enum(['image', 'video']),
  width: z.number().optional().nullable(),
  height: z.number().optional().nullable(),
  aspect_ratio: z.string().optional().nullable(),
  order_index: z.number().int().default(0),
});

export const CreatePostSchema = z.object({
  caption: z.string().max(2200).optional().nullable(),
  location: z.string().max(100).optional().nullable(),
  visibility: z.enum(['public', 'followers', 'private']).default('public'),
  media: z.array(PostMediaItemSchema).min(1, 'At least one media item is required').max(10, 'Maximum 10 media items allowed'),
  tagged_user_ids: z.array(z.string()).optional(),
  hashtags: z.array(z.string()).optional(),
});

export const CreateStorySchema = z.object({
  media_url: z.string().min(1, 'Media is required for story'),
  media_type: z.enum(['image', 'video', 'text']).default('image'),
  caption: z.string().max(500).optional().nullable(),
  text_content: z.string().max(1000).optional().nullable(),
  background_color: z.string().optional().nullable(),
  stickers_json: z.string().optional().nullable(),
  audio_track_id: z.string().optional().nullable(),
});

export const CreateReelSchema = z.object({
  video_url: z.string().min(1, 'Video is required for reel'),
  thumbnail_url: z.string().min(1, 'Thumbnail is required'),
  caption: z.string().max(2200).optional().nullable(),
  audio_track_id: z.string().optional().nullable(),
  hashtags: z.array(z.string()).optional(),
});

export const CreateCommentSchema = z.object({
  content: z.string().min(1, 'Comment cannot be empty').max(1000),
  parent_id: z.string().optional().nullable(),
});

export const SendMessageSchema = z.object({
  conversation_id: z.string().optional().nullable(),
  recipient_id: z.string().optional().nullable(),
  content: z.string().max(5000).optional().default(''),
  content_type: z.enum(['text', 'image', 'video', 'audio', 'file', 'post_share']).default('text'),
  media_url: z.string().optional().nullable(),
  media_thumbnail_url: z.string().optional().nullable(),
  reply_to_message_id: z.string().optional().nullable(),
  shared_post_id: z.string().optional().nullable(),
});

export const CreateCallSchema = z.object({
  conversation_id: z.string().optional().nullable(),
  participant_ids: z.array(z.string()).min(1, 'At least one participant is required'),
  call_type: z.enum(['voice', 'video']).default('video'),
  is_group: z.boolean().default(false),
});

export const CreateReportSchema = z.object({
  target_type: z.enum(['user', 'post', 'comment', 'reel', 'story', 'message']),
  target_id: z.string().min(1),
  reason: z.string().min(3).max(100),
  details: z.string().max(1000).optional().nullable(),
});

export const UpdateSettingsSchema = z.object({
  theme: z.enum(['light', 'dark', 'system']).optional(),
  email_notifications: z.boolean().optional(),
  push_notifications: z.boolean().optional(),
  allow_message_requests_from_everyone: z.boolean().optional(),
  allow_tagging: z.enum(['everyone', 'following', 'none']).optional(),
  show_activity_status: z.boolean().optional(),
  language: z.string().optional(),
});
