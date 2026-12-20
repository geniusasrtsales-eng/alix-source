import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useAuthStore } from '../stores/authStore.js';
import { api } from '../services/api.js';
import { enablePushNotifications } from '../services/push.js';

export type ConnectionStatus = 'connecting' | 'connected' | 'reconnecting' | 'offline' | 'unauthorized';

export interface RealtimeEvent {
  id?: string;
  type: string;
  at?: number;
  [key: string]: any;
}

export interface TypingUser {
  at: number;
}

export interface PresenceState {
  online: boolean;
  last_seen_at: string | null;
}

type Handler = (event: RealtimeEvent) => void;

interface RealtimeContextValue {
  status: ConnectionStatus;
  send: (event: Record<string, unknown>) => boolean;
  subscribe: (type: string, handler: Handler) => () => void;
  typing: Record<string, Record<string, TypingUser>>;
  presence: Record<string, PresenceState>;
  requestPresence: (userIds: string[]) => void;
  feedUpdateCount: number;
  clearFeedUpdates: () => void;
  unread: Record<string, number>;
  clearConversationUnread: (conversationId: string) => void;
  totalUnread: number;
}

const RealtimeContext = createContext<RealtimeContextValue | null>(null);

const TYPING_TIMEOUT_MS = 4_000;
const HEARTBEAT_MS = 25_000;
const PONG_TIMEOUT_MS = 45_000;

function deviceId(): string {
  const key = 'alix_device_id';
  let id = localStorage.getItem(key);
  if (!id) {
    id = `dev_${crypto.randomUUID().slice(0, 12)}`;
    localStorage.setItem(key, id);
  }
  return id;
}

function socketUrl(token: string): string {
  const dev = Boolean((import.meta as any).env?.DEV);
  const path = dev ? '/ws' : '/api/realtime';
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${protocol}//${window.location.host}${path}?token=${encodeURIComponent(token)}&device=${deviceId()}`;
}

/**
 * Owns the single authenticated WebSocket for the app. Reconnects with
 * exponential backoff + jitter, heartbeats, replays missed server events,
 * de-duplicates by event id, and exposes typed subscriptions to pages.
 */
export const RealtimeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, token } = useAuthStore();
  const [status, setStatus] = useState<ConnectionStatus>('offline');
  const [typing, setTyping] = useState<Record<string, Record<string, TypingUser>>>({});
  const [presence, setPresence] = useState<Record<string, PresenceState>>({});
  const [feedUpdateCount, setFeedUpdateCount] = useState(0);
  const [unread, setUnread] = useState<Record<string, number>>({});

  const socketRef = useRef<WebSocket | null>(null);
  const handlersRef = useRef(new Map<string, Set<Handler>>());
  const lastEventAtRef = useRef<string | null>(null);
  const seenIdsRef = useRef(new Set<string>());
  const retryRef = useRef(0);
  const pongRef = useRef(Date.now());
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const typingTimersRef = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const presenceIdsRef = useRef<Set<string>>(new Set());
  const userRef = useRef(user);
  userRef.current = user;

  const emit = useCallback((event: RealtimeEvent) => {
    const handlers = handlersRef.current.get(event.type);
    handlers?.forEach((handler) => {
      try {
        handler(event);
      } catch (err) {
        console.error('Realtime handler failed', err);
      }
    });
    handlersRef.current.get('*')?.forEach((handler) => {
      try {
        handler(event);
      } catch (err) {
        console.error('Realtime handler failed', err);
      }
    });
  }, []);

  const send = useCallback((event: Record<string, unknown>): boolean => {
    if (socketRef.current?.readyState === WebSocket.OPEN) {
      socketRef.current.send(JSON.stringify(event));
      return true;
    }
    return false;
  }, []);

  const subscribe = useCallback((type: string, handler: Handler) => {
    const set = handlersRef.current.get(type) ?? new Set<Handler>();
    set.add(handler);
    handlersRef.current.set(type, set);
    return () => {
      set.delete(handler);
    };
  }, []);

  const requestPresence = useCallback(async (userIds: string[]) => {
    const ids = userIds.filter(Boolean);
    if (ids.length === 0) return;
    ids.forEach((id) => presenceIdsRef.current.add(id));
    try {
      const data = await api.getPresence(ids);
      setPresence((prev) => ({ ...prev, ...data }));
    } catch {
      /* presence is best-effort */
    }
  }, []);

  const clearConversationUnread = useCallback((conversationId: string) => {
    setUnread((prev) => {
      if (!prev[conversationId]) return prev;
      const next = { ...prev };
      delete next[conversationId];
      return next;
    });
  }, []);

  const clearFeedUpdates = useCallback(() => setFeedUpdateCount(0), []);

  // Keep the latest token in a ref for reconnects without re-running effects.
  const tokenRef = useRef(token);
  tokenRef.current = token;

  useEffect(() => {
    if (!user || !token) {
      setStatus('offline');
      socketRef.current?.close();
      socketRef.current = null;
      return;
    }

    let disposed = false;

    const scheduleReconnect = () => {
      if (disposed) return;
      const attempt = Math.min(retryRef.current++, 6);
      const base = Math.min(30_000, 1_000 * 2 ** attempt);
      const jitter = Math.random() * base * 0.4;
      setStatus('reconnecting');
      reconnectTimerRef.current = setTimeout(connect, base + jitter);
    };

    const connect = () => {
      if (disposed) return;
      const currentToken = tokenRef.current;
      if (!currentToken) return;

      setStatus((prev) => (prev === 'connected' ? 'reconnecting' : prev === 'reconnecting' ? 'reconnecting' : 'connecting'));
      let socket: WebSocket;
      try {
        socket = new WebSocket(socketUrl(currentToken));
      } catch {
        scheduleReconnect();
        return;
      }
      socketRef.current = socket;
      pongRef.current = Date.now();

      socket.onopen = async () => {
        if (disposed) {
          socket.close();
          return;
        }
        retryRef.current = 0;
        setStatus('connected');

        // Replay anything that happened while this device was offline.
        try {
          const missed = await api.syncEvents(lastEventAtRef.current || undefined);
          const ackIds: string[] = [];
          for (const event of missed) {
            if (event?.id && seenIdsRef.current.has(event.id)) continue;
            if (event?.id) {
              seenIdsRef.current.add(event.id);
              ackIds.push(event.id);
              if (seenIdsRef.current.size > 800) {
                const first = seenIdsRef.current.values().next().value;
                if (first) seenIdsRef.current.delete(first);
              }
            }
            emit(event as RealtimeEvent);
            if (event?.at) lastEventAtRef.current = new Date(event.at).toISOString();
          }
          if (ackIds.length > 0) void api.ackEvents(ackIds);
        } catch {
          /* sync is retried on the next reconnect */
        }

        // Restore presence subscriptions after reconnection.
        if (presenceIdsRef.current.size > 0) {
          void requestPresence([...presenceIdsRef.current]);
        }

        void api.heartbeatPresence().catch(() => {});
      };

      socket.onmessage = (message) => {
        let event: RealtimeEvent;
        try {
          event = JSON.parse(message.data as string) as RealtimeEvent;
        } catch {
          return;
        }
        if (!event?.type) return;
        pongRef.current = Date.now();

        if (event.type === 'pong') return;

        if (event.id) {
          if (seenIdsRef.current.has(event.id)) return;
          seenIdsRef.current.add(event.id);
          if (seenIdsRef.current.size > 800) {
            const first = seenIdsRef.current.values().next().value;
            if (first) seenIdsRef.current.delete(first);
          }
          lastEventAtRef.current = new Date(event.at ?? Date.now()).toISOString();
        }

        if (event.type === 'presence' && event.userId) {
          setPresence((prev) => ({
            ...prev,
            [event.userId]: {
              online: Boolean(event.online),
              last_seen_at: event.lastSeenAt ?? prev[event.userId]?.last_seen_at ?? null,
            },
          }));
        } else if (event.type === 'typing' && event.conversationId && event.userId) {
          const key = `${event.conversationId}:${event.userId}`;
          const existing = typingTimersRef.current.get(key);
          if (existing) clearTimeout(existing);
          if (event.typing) {
            setTyping((prev) => ({
              ...prev,
              [event.conversationId]: {
                ...(prev[event.conversationId] ?? {}),
                [event.userId]: { at: Date.now() },
              },
            }));
            typingTimersRef.current.set(
              key,
              setTimeout(() => {
                typingTimersRef.current.delete(key);
                setTyping((prev) => {
                  const conversation = { ...(prev[event.conversationId] ?? {}) };
                  delete conversation[event.userId];
                  return { ...prev, [event.conversationId]: conversation };
                });
              }, TYPING_TIMEOUT_MS)
            );
          } else {
            setTyping((prev) => {
              const conversation = { ...(prev[event.conversationId] ?? {}) };
              delete conversation[event.userId];
              return { ...prev, [event.conversationId]: conversation };
            });
          }
        } else if (event.type === 'feed:new') {
          setFeedUpdateCount((count) => count + 1);
        } else if (event.type === 'message' && event.message) {
          const senderId = event.message.sender_id;
          if (senderId !== userRef.current?.id) {
            setUnread((prev) => ({
              ...prev,
              [event.conversationId]: (prev[event.conversationId] ?? 0) + 1,
            }));
            // Confirm delivery to this device, never merely server acceptance.
            send({
              type: 'message:delivered',
              conversationId: event.conversationId,
              messageId: event.message.id,
            });
            if (event.id) void api.ackEvents([event.id], 'delivered');
          }
        }

        emit(event);
      };

      socket.onclose = (closeEvent) => {
        socketRef.current = null;
        if (disposed) return;
        if (closeEvent.code === 4401) {
          setStatus('unauthorized');
          return;
        }
        scheduleReconnect();
      };

      socket.onerror = () => {
        try {
          socket.close();
        } catch {
          /* noop */
        }
      };
    };

    connect();

    const heartbeat = setInterval(() => {
      if (socketRef.current?.readyState === WebSocket.OPEN) {
        send({ type: 'ping' });
        if (Date.now() - pongRef.current > PONG_TIMEOUT_MS) {
          try {
            socketRef.current.close(4000, 'heartbeat timeout');
          } catch {
            /* noop */
          }
        }
      }
    }, HEARTBEAT_MS);

    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        if (!socketRef.current || socketRef.current.readyState > WebSocket.OPEN) {
          if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
          connect();
        }
        void api.heartbeatPresence().catch(() => {});
      }
    };
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      disposed = true;
      clearInterval(heartbeat);
      document.removeEventListener('visibilitychange', onVisible);
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
      socketRef.current?.close();
      socketRef.current = null;
      for (const timer of typingTimersRef.current.values()) clearTimeout(timer);
      typingTimersRef.current.clear();
    };
    // Presence requests are stable callbacks; user/token drive the lifecycle.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, token, emit, send, requestPresence]);

  // A rotated push subscription is repaired by the app, which can send the
  // Authorization header the worker cannot access.
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.data?.type === 'push:resubscribe' && userRef.current) {
        void enablePushNotifications().catch(() => {});
      }
    };
    navigator.serviceWorker?.addEventListener('message', onMessage);
    return () => navigator.serviceWorker?.removeEventListener('message', onMessage);
  }, []);

  const totalUnread = useMemo(() => Object.values(unread).reduce((sum, count) => sum + count, 0), [unread]);

  const value = useMemo<RealtimeContextValue>(
    () => ({
      status,
      send,
      subscribe,
      typing,
      presence,
      requestPresence,
      feedUpdateCount,
      clearFeedUpdates,
      unread,
      clearConversationUnread,
      totalUnread,
    }),
    [
      status,
      send,
      subscribe,
      typing,
      presence,
      requestPresence,
      feedUpdateCount,
      clearFeedUpdates,
      unread,
      clearConversationUnread,
      totalUnread,
    ]
  );

  return <RealtimeContext.Provider value={value}>{children}</RealtimeContext.Provider>;
};

export function useRealtime(): RealtimeContextValue {
  const context = useContext(RealtimeContext);
  if (!context) throw new Error('useRealtime must be used inside RealtimeProvider');
  return context;
}
