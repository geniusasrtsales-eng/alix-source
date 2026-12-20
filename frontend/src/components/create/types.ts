export type CreateMode = 'post' | 'reel' | 'story' | 'text';
export type Visibility = 'public' | 'followers' | 'private';

export interface StudioMedia {
  id: string;
  file: File;
  preview: string;
  kind: 'image' | 'video';
  altText: string;
  width?: number;
  height?: number;
  status: 'ready' | 'uploading' | 'done' | 'error';
  progress: number;
  uploadedUrl?: string;
  uploadedMediaId?: string;
  error?: string;
}

export interface TaggedUser {
  id: string;
  username: string;
  full_name: string;
  avatar_url?: string | null;
  is_verified?: boolean;
}
