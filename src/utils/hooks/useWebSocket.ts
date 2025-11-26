import { useEffect, useRef, useState, useCallback } from 'react';

export type WebSocketStatus = 'connecting' | 'connected' | 'disconnected' | 'error';

interface UseWebSocketOptions {
  url: string;
  reconnect?: boolean;
  reconnectInterval?: number;
  reconnectAttempts?: number;
  onMessage?: (data: any) => void;
  onOpen?: () => void;
  onClose?: () => void;
  onError?: (error: Event) => void;
}

/**
 * Hook for managing WebSocket connections with auto-reconnect
 */
export function useWebSocket({
  url,
  reconnect = true,
  reconnectInterval = 3000,
  reconnectAttempts = 5,
  onMessage,
  onOpen,
  onClose,
  onError,
}: UseWebSocketOptions) {
  const [status, setStatus] = useState<WebSocketStatus>('connecting');
  const [lastMessage, setLastMessage] = useState<any>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectCountRef = useRef(0);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout>();

  const connect = useCallback(() => {
    try {
      setStatus('connecting');
      
      // For demo purposes, we'll simulate a WebSocket connection
      // In production, this would be: new WebSocket(url)
      const mockWs = createMockWebSocket(url);
      
      mockWs.onopen = () => {
        setStatus('connected');
        reconnectCountRef.current = 0;
        onOpen?.();
      };

      mockWs.onmessage = (event) => {
        const data = typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
        setLastMessage(data);
        onMessage?.(data);
      };

      mockWs.onclose = () => {
        setStatus('disconnected');
        onClose?.();

        // Auto-reconnect logic
        if (reconnect && reconnectCountRef.current < reconnectAttempts) {
          reconnectCountRef.current++;
          reconnectTimeoutRef.current = setTimeout(() => {
            connect();
          }, reconnectInterval);
        }
      };

      mockWs.onerror = (error) => {
        setStatus('error');
        onError?.(error);
      };

      wsRef.current = mockWs as any;
    } catch (error) {
      setStatus('error');
      console.error('WebSocket connection error:', error);
    }
  }, [url, reconnect, reconnectInterval, reconnectAttempts, onMessage, onOpen, onClose, onError]);

  const disconnect = useCallback(() => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
    }
    wsRef.current?.close();
    wsRef.current = null;
    setStatus('disconnected');
  }, []);

  const send = useCallback((data: any) => {
    if (wsRef.current && status === 'connected') {
      const message = typeof data === 'string' ? data : JSON.stringify(data);
      wsRef.current.send(message);
    }
  }, [status]);

  useEffect(() => {
    connect();

    return () => {
      disconnect();
    };
  }, [connect, disconnect]);

  return {
    status,
    lastMessage,
    send,
    disconnect,
    reconnect: connect,
  };
}

/**
 * Mock WebSocket implementation for demo purposes
 * In production, replace this with actual WebSocket connection
 */
function createMockWebSocket(url: string) {
  const handlers: any = {};
  let messageInterval: NodeJS.Timeout | null = null;

  // Simulate connection opening
  const openTimeout = setTimeout(() => {
    handlers.onopen?.({ type: 'open' });

    // Simulate periodic messages - REDUCED frequency for better performance
    messageInterval = setInterval(() => {
      const mockNotifications = [
        {
          type: 'message',
          data: {
            id: Date.now(),
            type: 'message',
            title: 'New message from Community',
            content: 'Your pod has reached a new cooperation milestone!',
            time: 'Just now',
            unread: true,
            icon: 'MessageSquare',
            color: 'cyan',
          }
        },
        {
          type: 'achievement',
          data: {
            id: Date.now(),
            type: 'alert',
            title: 'Achievement unlocked!',
            content: 'Your ecosystem has grown by 15% this week',
            time: 'Just now',
            unread: true,
            icon: 'TrendingUp',
            color: 'emerald',
          }
        },
        {
          type: 'system',
          data: {
            id: Date.now(),
            type: 'info',
            title: 'System update',
            content: 'New AI insights are available for your review',
            time: 'Just now',
            unread: true,
            icon: 'AlertCircle',
            color: 'blue',
          }
        },
        {
          type: 'invitation',
          data: {
            id: Date.now(),
            type: 'message',
            title: 'Pod invitation',
            content: 'Beaverton Pod invites you to a collaboration session',
            time: 'Just now',
            unread: true,
            icon: 'Mail',
            color: 'purple',
          }
        },
      ];

      // Send random notification every 30-60 seconds (increased from 15-30 for performance)
      const randomNotification = mockNotifications[Math.floor(Math.random() * mockNotifications.length)];
      handlers.onmessage?.({
        data: JSON.stringify(randomNotification),
        type: 'message',
      });
    }, Math.random() * 30000 + 30000); // Random between 30-60 seconds
  }, 1000);

  return {
    send: (data: string) => {
      // Echo back for demo
      setTimeout(() => {
        handlers.onmessage?.({
          data: JSON.stringify({ type: 'echo', data }),
          type: 'message',
        });
      }, 100);
    },
    close: () => {
      if (messageInterval) clearInterval(messageInterval);
      if (openTimeout) clearTimeout(openTimeout);
      handlers.onclose?.({ type: 'close' });
    },
    addEventListener: (event: string, callback: any) => {
      handlers[`on${event}`] = callback;
    },
    removeEventListener: (event: string) => {
      delete handlers[`on${event}`];
    },
    get onopen() { return handlers.onopen; },
    set onopen(fn) { handlers.onopen = fn; },
    get onmessage() { return handlers.onmessage; },
    set onmessage(fn) { handlers.onmessage = fn; },
    get onclose() { return handlers.onclose; },
    set onclose(fn) { handlers.onclose = fn; },
    get onerror() { return handlers.onerror; },
    set onerror(fn) { handlers.onerror = fn; },
  };
}