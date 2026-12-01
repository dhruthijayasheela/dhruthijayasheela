import { useEffect } from 'react';
import { buildApiUrl, getAuthToken } from '../services/apiClient';

interface RealtimeMessage {
  type: 'connected' | 'bid_updated' | 'product_updated' | 'notification_created';
  productId?: string;
  timestamp: string;
}

export function useRealtimeUpdates(
  enabled: boolean,
  onEvent: (event: RealtimeMessage) => void
) {
  useEffect(() => {
    if (!enabled) return;
    const token = getAuthToken();
    if (!token) return;

    const url = buildApiUrl(`/api/events/stream?token=${encodeURIComponent(token)}`);
    const source = new EventSource(url);

    source.onmessage = (evt) => {
      try {
        const parsed = JSON.parse(evt.data) as RealtimeMessage;
        if (parsed.type !== 'connected') {
          onEvent(parsed);
        }
      } catch {
        // Ignore malformed SSE keepalive frames
      }
    };

    return () => {
      source.close();
    };
  }, [enabled, onEvent]);
}
