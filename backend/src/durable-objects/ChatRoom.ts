/**
 * Cloudflare Durable Object: ChatRoom
 * Coordinates real-time WebSocket messaging, presence, and typing indicators.
 */
export class ChatRoom {
  private state: any;
  private sessions: Set<WebSocket>;

  constructor(state: any) {
    this.state = state;
    this.sessions = new Set();
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);

    // WebSocket upgrade request
    if (request.headers.get('Upgrade') === 'websocket') {
      const pair = new (globalThis as any).WebSocketPair();
      const [client, server] = [pair[0], pair[1]];

      await this.handleSession(server);
      return new Response(null, { status: 101, webSocket: client } as any);
    }

    // Internal HTTP broadcast trigger from REST API
    if (url.pathname === '/broadcast' && request.method === 'POST') {
      const data = await request.text();
      this.broadcast(data);
      return new Response(JSON.stringify({ success: true, clients: this.sessions.size }), {
        headers: { 'Content-Type': 'application/json' },
      });
    }

    return new Response('ChatRoom DO Active', { status: 200 });
  }

  private async handleSession(webSocket: WebSocket) {
    (webSocket as any).accept?.();
    this.sessions.add(webSocket);

    webSocket.addEventListener('message', async (event: any) => {
      try {
        const payload = JSON.parse(event.data);
        // Relay typing indicators and presence to other members in the room
        if (payload.type === 'typing' || payload.type === 'presence') {
          this.broadcast(JSON.stringify(payload), webSocket);
        }
      } catch (err) {
        // ignore malformed payloads
      }
    });

    const closeHandler = () => {
      this.sessions.delete(webSocket);
    };

    webSocket.addEventListener('close', closeHandler);
    webSocket.addEventListener('error', closeHandler);
  }

  private broadcast(message: string, exclude?: WebSocket) {
    for (const ws of this.sessions) {
      if (ws === exclude) continue;
      try {
        ws.send(message);
      } catch {
        this.sessions.delete(ws);
      }
    }
  }
}
