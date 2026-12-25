import type { RfidTagRead } from "./types";

/**
 * WebSocket client for local JewelFront.RfidBridge (TCP/IP fixed counter pads).
 */
export class WsBridgeRfidClient {
  private socket: WebSocket | null = null;
  private lastSeen = new Map<string, number>();

  connect(
    url: string,
    onTag: (read: RfidTagRead) => void,
    onStatus?: (connected: boolean, message: string) => void,
    debounceMs = 600
  ): void {
    this.disconnect();
    const ws = new WebSocket(url);
    this.socket = ws;

    ws.onopen = () => onStatus?.(true, `Connected to ${url}`);
    ws.onerror = () => onStatus?.(false, `Unable to connect to bridge at ${url}`);
    ws.onclose = () => onStatus?.(false, "Bridge disconnected");

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(String(event.data)) as {
          epc?: string;
          rssi?: number;
          antenna?: number;
          readAtUtc?: string;
        };
        if (!msg.epc) return;
        const epc = msg.epc.trim().toUpperCase();
        const now = Date.now();
        const prev = this.lastSeen.get(epc) ?? 0;
        if (now - prev < debounceMs) return;
        this.lastSeen.set(epc, now);

        onTag({
          epc,
          rssi: msg.rssi,
          antenna: msg.antenna,
          source: "websocket",
          readAtIso: msg.readAtUtc ?? new Date(now).toISOString(),
        });
      } catch {
        // ignore malformed frames
      }
    };
  }

  disconnect(): void {
    if (this.socket) {
      this.socket.close();
      this.socket = null;
    }
  }
}
