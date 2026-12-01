import { EventEmitter } from 'events';

export type RealtimeEventType = 'bid_updated' | 'product_updated' | 'notification_created';

export interface RealtimeEventPayload {
  type: RealtimeEventType;
  targetUserIds?: string[];
  productId?: string;
  timestamp: string;
}

class AgriEventBus extends EventEmitter {
  emitUpdate(payload: Omit<RealtimeEventPayload, 'timestamp'>) {
    this.emit('update', {
      ...payload,
      timestamp: new Date().toISOString(),
    } satisfies RealtimeEventPayload);
  }
}

export const eventBus = new AgriEventBus();
