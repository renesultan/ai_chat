// ws.ts — WebSocket client for real-time message updates

const WS_BASE = import.meta.env.VITE_WS_BASE || 'ws://localhost:8000';

export type WSEvent = 'message:new' | 'message:stream' | 'error';

export interface WSMessage {
  event: WSEvent;
  data: any;
}

export class WSClient {
  private ws: WebSocket | null = null;
  private callbacks: Map<WSEvent, Set<(data: any) => void>> = new Map();
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 1000;

  connect(meId: number, peerId: number): void {
    const url = `${WS_BASE}/ws?userId=${meId}&peerId=${peerId}`;

    this.ws = new WebSocket(url);

    this.ws.onopen = () => {
      console.log('[WS] Connected');
      this.reconnectAttempts = 0;
    };

    this.ws.onmessage = (event) => {
      try {
        const message: WSMessage = JSON.parse(event.data);
        const callbacks = this.callbacks.get(message.event);
        if (callbacks) {
          callbacks.forEach((cb) => cb(message.data));
        }
      } catch (error) {
        console.error('[WS] Failed to parse message:', error);
      }
    };

    this.ws.onerror = (error) => {
      console.error('[WS] Error:', error);
      const errorCallbacks = this.callbacks.get('error');
      if (errorCallbacks) {
        errorCallbacks.forEach((cb) => cb(error));
      }
    };

    this.ws.onclose = () => {
      console.log('[WS] Disconnected');
      this.ws = null;

      // Attempt to reconnect
      if (this.reconnectAttempts < this.maxReconnectAttempts) {
        this.reconnectAttempts++;
        const delay = this.reconnectDelay * this.reconnectAttempts;
        console.log(`[WS] Reconnecting in ${delay}ms... (attempt ${this.reconnectAttempts})`);
        setTimeout(() => this.connect(meId, peerId), delay);
      }
    };
  }

  onMessage(event: WSEvent, callback: (data: any) => void): void {
    if (!this.callbacks.has(event)) {
      this.callbacks.set(event, new Set());
    }
    this.callbacks.get(event)!.add(callback);
  }

  offMessage(event: WSEvent, callback: (data: any) => void): void {
    const callbacks = this.callbacks.get(event);
    if (callbacks) {
      callbacks.delete(callback);
    }
  }

  emit(event: string, payload: any): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ event, payload }));
    } else {
      console.warn('[WS] Cannot emit, socket not connected');
    }
  }

  disconnect(): void {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.callbacks.clear();
    this.reconnectAttempts = 0;
  }
}
