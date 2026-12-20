import type {
  User,
  UserProfile,
  Post,
  Story,
  Reel,
  Conversation,
  Message,
  Notification,
  AudioTrack,
  AdminStats,
  Report,
} from '@alix/shared';

const API_BASE = '/api';

class ApiClient {
  /**
   * Legacy (cookie-session) auth mode used by the standalone Create Studio entry
   * (src/create-main.tsx). In this mode no bearer token is attached; the browser
   * sends the same-origin session cookie instead.
   */
  private legacyMode = false;

  enableLegacyMode() {
    this.legacyMode = true;
  }

  private getHeaders(): HeadersInit {
    const token = this.legacyMode ? null : localStorage.getItem('alix_token');
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
    };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    return headers;
  }

  private async handleResponse<T>(res: Response): Promise<T> {
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.success === false) {
      throw new Error(data.error || data.message || `Request failed with status ${res.status}`);
    }
    return data.data !== undefined ? data.data : data;
  }

  // Auth
  async register(payload: any) {
    const res = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return this.handleResponse<{ token: string; user: User }>(res);
  }

  async login(payload: any) {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return this.handleResponse<{ token: string; user: User }>(res);
  }

  async logout() {
    return fetch(`${API_BASE}/auth/logout`, {
      method: 'POST',
      headers: this.getHeaders(),
    });
  }

  async getMe() {
    const res = await fetch(`${API_BASE}/auth/me`, {
      headers: this.getHeaders(),
    });
    return this.handleResponse<{ user: UserProfile; settings: any }>(res);
  }

  async forgotPassword(email: string) {
    const res = await fetch(`${API_BASE}/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    return this.handleResponse<any>(res);
  }

  async resetPassword(token: string, password: string) {
    const res = await fetch(`${API_BASE}/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, password }),
    });
    return this.handleResponse<any>(res);
  }

  // Users & Profiles
  async getProfile(username: string) {
    const res = await fetch(`${API_BASE}/users/${username}`, {
      headers: this.getHeaders(),
    });
    return this.handleResponse<UserProfile>(res);
  }

  async updateProfile(updates: any) {
    const res = await fetch(`${API_BASE}/users/me`, {
      method: 'PATCH',
      headers: this.getHeaders(),
      body: JSON.stringify(updates),
    });
    return this.handleResponse<User>(res);
  }

  async getFollowers(username: string) {
    const res = await fetch(`${API_BASE}/users/${username}/followers`, {
      headers: this.getHeaders(),
    });
    return this.handleResponse<any[]>(res);
  }

  async getFollowing(username: string) {
    const res = await fetch(`${API_BASE}/users/${username}/following`, {
      headers: this.getHeaders(),
    });
    return this.handleResponse<any[]>(res);
  }

  async getSuggestedUsers() {
    const res = await fetch(`${API_BASE}/users/suggestions/list`, {
      headers: this.getHeaders(),
    });
    return this.handleResponse<any[]>(res);
  }

  // Social
  async followUser(userId: string) {
    const res = await fetch(`${API_BASE}/follow/${userId}`, {
      method: 'POST',
      headers: this.getHeaders(),
    });
    return this.handleResponse<any>(res);
  }

  async unfollowUser(userId: string) {
    const res = await fetch(`${API_BASE}/follow/${userId}`, {
      method: 'DELETE',
      headers: this.getHeaders(),
    });
    return this.handleResponse<any>(res);
  }

  async approveFollowRequest(userId: string) {
    const res = await fetch(`${API_BASE}/follow-requests/${userId}/approve`, {
      method: 'POST',
      headers: this.getHeaders(),
    });
    return this.handleResponse<any>(res);
  }

  async blockUser(userId: string) {
    const res = await fetch(`${API_BASE}/users/${userId}/block`, {
      method: 'POST',
      headers: this.getHeaders(),
    });
    return this.handleResponse<any>(res);
  }

  async muteUser(userId: string) {
    const res = await fetch(`${API_BASE}/users/${userId}/mute`, {
      method: 'POST',
      headers: this.getHeaders(),
    });
    return this.handleResponse<any>(res);
  }

  // Feed & Posts
  async getFeed(cursor?: string, mode: 'personalized' | 'chronological' = 'personalized') {
    const params = new URLSearchParams({ mode });
    if (cursor) params.set('cursor', cursor);
    const res = await fetch(`${API_BASE}/posts/feed?${params.toString()}`, {
      headers: this.getHeaders(),
    });
    return this.handleResponse<Post[]>(res);
  }

  async recordInteraction(postId: string, type: string, durationMs?: number) {
    const res = await fetch(`${API_BASE}/posts/${postId}/interactions`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ type, duration_ms: durationMs }),
    });
    return this.handleResponse<any>(res);
  }

  async markNotInterested(postId: string) {
    const res = await fetch(`${API_BASE}/posts/${postId}/not-interested`, {
      method: 'POST',
      headers: this.getHeaders(),
    });
    return this.handleResponse<any>(res);
  }

  async sendImpressions(impressions: Array<{ post_id: string; dwell_ms?: number; skipped?: boolean; surface?: string }>) {
    const res = await fetch(`${API_BASE}/posts/impressions`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ impressions }),
    });
    return this.handleResponse<any>(res);
  }

  async createPost(payload: any) {
    const res = await fetch(`${API_BASE}/posts`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify(payload),
    });
    return this.handleResponse<{ id: string }>(res);
  }

  async getPost(postId: string) {
    const res = await fetch(`${API_BASE}/posts/${postId}`, {
      headers: this.getHeaders(),
    });
    return this.handleResponse<Post>(res);
  }

  async deletePost(postId: string) {
    const res = await fetch(`${API_BASE}/posts/${postId}`, {
      method: 'DELETE',
      headers: this.getHeaders(),
    });
    return this.handleResponse<any>(res);
  }

  async likePost(postId: string) {
    const res = await fetch(`${API_BASE}/posts/${postId}/like`, {
      method: 'POST',
      headers: this.getHeaders(),
    });
    return this.handleResponse<any>(res);
  }

  async unlikePost(postId: string) {
    const res = await fetch(`${API_BASE}/posts/${postId}/like`, {
      method: 'DELETE',
      headers: this.getHeaders(),
    });
    return this.handleResponse<any>(res);
  }

  async getComments(postId: string) {
    const res = await fetch(`${API_BASE}/posts/${postId}/comments`, {
      headers: this.getHeaders(),
    });
    return this.handleResponse<any[]>(res);
  }

  async addComment(postId: string, content: string, parentId?: string) {
    const res = await fetch(`${API_BASE}/posts/${postId}/comments`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ content, parent_id: parentId }),
    });
    return this.handleResponse<any>(res);
  }

  async savePost(postId: string) {
    const res = await fetch(`${API_BASE}/posts/${postId}/save`, {
      method: 'POST',
      headers: this.getHeaders(),
    });
    return this.handleResponse<any>(res);
  }

  async getSavedPosts() {
    const res = await fetch(`${API_BASE}/posts/collection/saved`, {
      headers: this.getHeaders(),
    });
    return this.handleResponse<Post[]>(res);
  }

  // Stories
  async getStories() {
    const res = await fetch(`${API_BASE}/stories`, {
      headers: this.getHeaders(),
    });
    return this.handleResponse<any[]>(res);
  }

  async createStory(payload: any) {
    const res = await fetch(`${API_BASE}/stories`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify(payload),
    });
    return this.handleResponse<any>(res);
  }

  async viewStory(storyId: string) {
    return fetch(`${API_BASE}/stories/${storyId}/view`, {
      method: 'POST',
      headers: this.getHeaders(),
    });
  }

  async reactToStory(storyId: string, reactionType: string) {
    const res = await fetch(`${API_BASE}/stories/${storyId}/react`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ reaction_type: reactionType }),
    });
    return this.handleResponse<any>(res);
  }

  async deleteStory(storyId: string) {
    const res = await fetch(`${API_BASE}/stories/${storyId}`, {
      method: 'DELETE',
      headers: this.getHeaders(),
    });
    return this.handleResponse<any>(res);
  }

  // Reels
  async getReels(cursor?: string) {
    const url = cursor ? `${API_BASE}/reels?cursor=${encodeURIComponent(cursor)}` : `${API_BASE}/reels`;
    const res = await fetch(url, {
      headers: this.getHeaders(),
    });
    return this.handleResponse<Reel[]>(res);
  }

  async createReel(payload: any) {
    const res = await fetch(`${API_BASE}/reels`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify(payload),
    });
    return this.handleResponse<any>(res);
  }

  async likeReel(reelId: string) {
    const res = await fetch(`${API_BASE}/reels/${reelId}/like`, {
      method: 'POST',
      headers: this.getHeaders(),
    });
    return this.handleResponse<any>(res);
  }

  async saveReel(reelId: string) {
    const res = await fetch(`${API_BASE}/reels/${reelId}/save`, {
      method: 'POST',
      headers: this.getHeaders(),
    });
    return this.handleResponse<any>(res);
  }

  async getReelComments(reelId: string) {
    const res = await fetch(`${API_BASE}/reels/${reelId}/comments`, {
      headers: this.getHeaders(),
    });
    return this.handleResponse<any[]>(res);
  }

  async addReelComment(reelId: string, content: string) {
    const res = await fetch(`${API_BASE}/reels/${reelId}/comments`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ content }),
    });
    return this.handleResponse<any>(res);
  }

  // Messaging
  async getConversations() {
    const res = await fetch(`${API_BASE}/conversations`, {
      headers: this.getHeaders(),
    });
    return this.handleResponse<Conversation[]>(res);
  }

  async startConversation(recipientId: string, isGroup = false, title?: string) {
    const res = await fetch(`${API_BASE}/conversations`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ recipient_id: recipientId, is_group: isGroup, title }),
    });
    return this.handleResponse<{ id: string }>(res);
  }

  async getMessages(conversationId: string, cursor?: string) {
    const url = cursor
      ? `${API_BASE}/conversations/${conversationId}/messages?cursor=${encodeURIComponent(cursor)}`
      : `${API_BASE}/conversations/${conversationId}/messages`;
    const res = await fetch(url, {
      headers: this.getHeaders(),
    });
    return this.handleResponse<Message[]>(res);
  }

  async sendMessage(conversationId: string, payload: any) {
    const res = await fetch(`${API_BASE}/conversations/${conversationId}/messages`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify(payload),
    });
    return this.handleResponse<Message>(res);
  }

  async editMessage(conversationId: string, messageId: string, content: string) {
    const res = await fetch(`${API_BASE}/conversations/${conversationId}/messages/${messageId}`, {
      method: 'PATCH',
      headers: this.getHeaders(),
      body: JSON.stringify({ content }),
    });
    return this.handleResponse<Message>(res);
  }

  async deleteMessage(conversationId: string, messageId: string) {
    const res = await fetch(`${API_BASE}/conversations/${conversationId}/messages/${messageId}`, {
      method: 'DELETE',
      headers: this.getHeaders(),
    });
    return this.handleResponse<any>(res);
  }

  async reactToMessage(conversationId: string, messageId: string, reaction: string) {
    const res = await fetch(`${API_BASE}/conversations/${conversationId}/messages/${messageId}/reactions`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ reaction }),
    });
    return this.handleResponse<any>(res);
  }

  async removeMessageReaction(conversationId: string, messageId: string) {
    const res = await fetch(`${API_BASE}/conversations/${conversationId}/messages/${messageId}/reactions`, {
      method: 'DELETE',
      headers: this.getHeaders(),
    });
    return this.handleResponse<any>(res);
  }

  async markMessageDelivered(conversationId: string, messageId: string) {
    const res = await fetch(`${API_BASE}/conversations/${conversationId}/messages/${messageId}/delivered`, {
      method: 'POST',
      headers: this.getHeaders(),
    });
    return this.handleResponse<any>(res);
  }

  async markConversationRead(conversationId: string) {
    const res = await fetch(`${API_BASE}/conversations/${conversationId}/read`, {
      method: 'POST',
      headers: this.getHeaders(),
    });
    return this.handleResponse<{ read_at: string; messageIds: string[] }>(res);
  }

  async getConversation(conversationId: string) {
    const res = await fetch(`${API_BASE}/conversations/${conversationId}`, {
      headers: this.getHeaders(),
    });
    return this.handleResponse<any>(res);
  }

  async getThread(conversationId: string) {
    // The thread view is the chronological message list for this conversation.
    const res = await fetch(`${API_BASE}/conversations/${conversationId}/messages`, {
      headers: this.getHeaders(),
    });
    return this.handleResponse<Message[]>(res);
  }

  async getThreadPreferences(conversationId: string) {
    const res = await fetch(`${API_BASE}/conversations/${conversationId}/preferences`, {
      headers: this.getHeaders(),
    });
    return this.handleResponse<{
      theme: { id: string };
      paletteCustom: any;
      wallpaperId: string | null;
      wallpaperType: string;
      wallpaperUrl: string | null;
      wallpaperBlur: number;
      wallpaperBrightness: number;
      isEnabled: number;
    }>(res);
  }

  async saveThreadPreferences(conversationId: string, prefs: any) {
    const res = await fetch(`${API_BASE}/conversations/${conversationId}/preferences`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify(prefs),
    });
    return this.handleResponse<any>(res);
  }

  async clearConversation(conversationId: string) {
    const res = await fetch(`${API_BASE}/conversations/${conversationId}/clear`, {
      method: 'POST',
      headers: this.getHeaders(),
    });
    return this.handleResponse<any>(res);
  }

  async sendTyping(conversationId: string, typing: boolean) {
    const res = await fetch(`${API_BASE}/conversations/${conversationId}/typing`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ typing }),
    });
    return this.handleResponse<any>(res);
  }

  // Realtime helpers
  async getPresence(userIds: string[]) {
    const url = `${API_BASE}/realtime/presence?user_ids=${encodeURIComponent(userIds.join(','))}`;
    const res = await fetch(url, { headers: this.getHeaders() });
    return this.handleResponse<Record<string, { online: boolean; last_seen_at: string | null }>>(res);
  }

  async syncEvents(after?: string) {
    const url = after
      ? `${API_BASE}/realtime/events?after=${encodeURIComponent(after)}`
      : `${API_BASE}/realtime/events`;
    const res = await fetch(url, { headers: this.getHeaders() });
    return this.handleResponse<any[]>(res);
  }

  async ackEvents(ids: string[], status: 'delivered' | 'read' = 'delivered') {
    const res = await fetch(`${API_BASE}/realtime/events/ack`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ ids, status }),
    });
    return this.handleResponse<any>(res);
  }

  async heartbeatPresence() {
    return fetch(`${API_BASE}/realtime/heartbeat`, {
      method: 'POST',
      headers: this.getHeaders(),
    });
  }

  async getPushPublicKey() {
    const res = await fetch(`${API_BASE}/realtime/push/public-key`, { headers: this.getHeaders() });
    return this.handleResponse<{ publicKey: string | null }>(res);
  }

  async subscribePush(subscription: PushSubscriptionJSON) {
    const res = await fetch(`${API_BASE}/realtime/push/subscribe`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ subscription }),
    });
    return this.handleResponse<any>(res);
  }

  async unsubscribePush(endpoint: string) {
    const res = await fetch(`${API_BASE}/realtime/push/unsubscribe`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ endpoint }),
    });
    return this.handleResponse<any>(res);
  }

  // Calls
  async createCall(participantIds: string[], callType: 'voice' | 'video' = 'video', conversationId?: string) {
    const res = await fetch(`${API_BASE}/calls`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({
        participant_ids: participantIds,
        call_type: callType,
        conversation_id: conversationId,
      }),
    });
    return this.handleResponse<any>(res);
  }

  async getCall(callId: string) {
    const res = await fetch(`${API_BASE}/calls/${callId}`, {
      headers: this.getHeaders(),
    });
    return this.handleResponse<any>(res);
  }

  async joinCall(callId: string) {
    const res = await fetch(`${API_BASE}/calls/${callId}/join`, {
      method: 'POST',
      headers: this.getHeaders(),
    });
    return this.handleResponse<any>(res);
  }

  async leaveCall(callId: string) {
    const res = await fetch(`${API_BASE}/calls/${callId}/leave`, {
      method: 'POST',
      headers: this.getHeaders(),
    });
    return this.handleResponse<any>(res);
  }

  async endCall(callId: string) {
    const res = await fetch(`${API_BASE}/calls/${callId}/end`, {
      method: 'POST',
      headers: this.getHeaders(),
    });
    return this.handleResponse<any>(res);
  }

  // Notifications
  async getNotifications() {
    const res = await fetch(`${API_BASE}/notifications`, {
      headers: this.getHeaders(),
    });
    return this.handleResponse<Notification[]>(res);
  }

  async getUnreadCount() {
    const res = await fetch(`${API_BASE}/notifications/unread-count`, {
      headers: this.getHeaders(),
    });
    return this.handleResponse<{ count: number }>(res);
  }

  async markNotificationRead(id: string) {
    return fetch(`${API_BASE}/notifications/${id}/read`, {
      method: 'PATCH',
      headers: this.getHeaders(),
    });
  }

  async markAllNotificationsRead() {
    const res = await fetch(`${API_BASE}/notifications/read-all`, {
      method: 'POST',
      headers: this.getHeaders(),
    });
    return this.handleResponse<any>(res);
  }

  // Search & Explore
  async search(query: string) {
    const res = await fetch(`${API_BASE}/search?q=${encodeURIComponent(query)}`, {
      headers: this.getHeaders(),
    });
    return this.handleResponse<any>(res);
  }

  async getExplore() {
    const res = await fetch(`${API_BASE}/search/explore`, {
      headers: this.getHeaders(),
    });
    return this.handleResponse<any>(res);
  }

  // Audio catalog
  async getAudioTracks(query?: string) {
    const url = query ? `${API_BASE}/audio?q=${encodeURIComponent(query)}` : `${API_BASE}/audio`;
    const res = await fetch(url, {
      headers: this.getHeaders(),
    });
    return this.handleResponse<AudioTrack[]>(res);
  }

  // Media upload
  async uploadMedia(file: File) {
    const token = localStorage.getItem('alix_token');
    const formData = new FormData();
    formData.append('file', file);

    const headers: HeadersInit = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await fetch(`${API_BASE}/media/upload`, {
      method: 'POST',
      headers,
      body: formData,
    });
    return this.handleResponse<{ url: string; key: string }>(res);
  }

  async uploadMediaWithProgress(file: File, onProgress?: (percent: number) => void) {
    const token = localStorage.getItem('alix_token');
    return new Promise<{ url: string; key: string }>((resolve, reject) => {
      const formData = new FormData();
      formData.append('file', file);
      const xhr = new XMLHttpRequest();
      xhr.open('POST', `${API_BASE}/media/upload`);
      if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);
      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable && onProgress) {
          onProgress(Math.round((event.loaded / event.total) * 100));
        }
      };
      xhr.onload = () => {
        try {
          const data = JSON.parse(xhr.responseText || '{}');
          if (xhr.status >= 200 && xhr.status < 300 && data.success !== false) {
            resolve(data.data !== undefined ? data.data : data);
          } else {
            reject(new Error(data.error || `Upload failed (${xhr.status})`));
          }
        } catch {
          reject(new Error('Upload failed'));
        }
      };
      xhr.onerror = () => reject(new Error('Upload failed'));
      xhr.send(formData);
    });
  }

  // Moderation & Admin
  async submitReport(payload: any) {
    const res = await fetch(`${API_BASE}/moderation/reports`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify(payload),
    });
    return this.handleResponse<any>(res);
  }

  async getReports(status = 'pending') {
    const res = await fetch(`${API_BASE}/moderation/reports?status=${status}`, {
      headers: this.getHeaders(),
    });
    return this.handleResponse<Report[]>(res);
  }

  async resolveReport(reportId: string, action: string, notes?: string) {
    const res = await fetch(`${API_BASE}/moderation/reports/${reportId}/resolve`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ action, resolution_notes: notes }),
    });
    return this.handleResponse<any>(res);
  }

  async getAdminStats() {
    const res = await fetch(`${API_BASE}/admin/stats`, {
      headers: this.getHeaders(),
    });
    return this.handleResponse<AdminStats>(res);
  }

  async getAdminUsers(search?: string) {
    const url = search ? `${API_BASE}/admin/users?q=${encodeURIComponent(search)}` : `${API_BASE}/admin/users`;
    const res = await fetch(url, {
      headers: this.getHeaders(),
    });
    return this.handleResponse<any[]>(res);
  }

  async toggleUserVerify(userId: string) {
    const res = await fetch(`${API_BASE}/admin/users/${userId}/verify`, {
      method: 'PATCH',
      headers: this.getHeaders(),
    });
    return this.handleResponse<any>(res);
  }

  async toggleUserStatus(userId: string) {
    const res = await fetch(`${API_BASE}/admin/users/${userId}/status`, {
      method: 'PATCH',
      headers: this.getHeaders(),
    });
    return this.handleResponse<any>(res);
  }
}

export const api = new ApiClient();
