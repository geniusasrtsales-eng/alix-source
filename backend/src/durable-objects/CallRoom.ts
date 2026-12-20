/**
 * Cloudflare Durable Object: CallRoom
 * Coordinates WebRTC audio/video signaling (offers, answers, ICE candidates)
 * and participant state.
 */
export class CallRoom {
  private state: any;
  private participants: Map<string, WebSocket>;

  constructor(state: any) {
    this.state = state;
    this.participants = new Map();
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);

    if (request.headers.get('Upgrade') === 'websocket') {
      const userId = url.searchParams.get('userId') || `anon_${crypto.randomUUID().slice(0, 8)}`;
      const pair = new (globalThis as any).WebSocketPair();
      const [client, server] = [pair[0], pair[1]];

      await this.handleSignaling(server, userId);
      return new Response(null, { status: 101, webSocket: client } as any);
    }

    return new Response('CallRoom Signaling DO Active', { status: 200 });
  }

  private async handleSignaling(webSocket: WebSocket, userId: string) {
    (webSocket as any).accept?.();
    this.participants.set(userId, webSocket);

    // Notify others that a participant joined
    this.broadcast(
      JSON.stringify({
        type: 'user-joined',
        userId,
        activeParticipants: Array.from(this.participants.keys()),
      }),
      userId
    );

    webSocket.addEventListener('message', async (event: any) => {
      try {
        const signal = JSON.parse(event.data);
        // Relay WebRTC signals: offer, answer, ice-candidate
        if (signal.targetUserId && this.participants.has(signal.targetUserId)) {
          const targetWs = this.participants.get(signal.targetUserId);
          targetWs?.send(JSON.stringify({ ...signal, fromUserId: userId }));
        } else {
          // Broadcast to everyone else in room
          this.broadcast(JSON.stringify({ ...signal, fromUserId: userId }), userId);
        }
      } catch (err) {
        // ignore malformed
      }
    });

    const cleanup = () => {
      this.participants.delete(userId);
      this.broadcast(
        JSON.stringify({
          type: 'user-left',
          userId,
          activeParticipants: Array.from(this.participants.keys()),
        })
      );
    };

    webSocket.addEventListener('close', cleanup);
    webSocket.addEventListener('error', cleanup);
  }

  private broadcast(message: string, excludeUserId?: string) {
    for (const [uid, ws] of this.participants.entries()) {
      if (uid === excludeUserId) continue;
      try {
        ws.send(message);
      } catch {
        this.participants.delete(uid);
      }
    }
  }
}
