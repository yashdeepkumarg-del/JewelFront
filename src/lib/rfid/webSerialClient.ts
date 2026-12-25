import type { RfidTagRead } from "./types";

interface SerialPortLike {
  open(options: { baudRate: number }): Promise<void>;
  close(): Promise<void>;
  readable: ReadableStream<Uint8Array> | null;
}

interface NavigatorWithSerial extends Navigator {
  serial?: {
    requestPort(): Promise<SerialPortLike>;
  };
}

export function isWebSerialSupported(): boolean {
  return typeof navigator !== "undefined" && Boolean((navigator as NavigatorWithSerial).serial);
}

/**
 * Direct Chrome/Edge WebSerial client for USB-serial UHF readers emitting newline-delimited EPC frames.
 */
export class WebSerialRfidClient {
  private port: SerialPortLike | null = null;
  private reader: ReadableStreamDefaultReader<Uint8Array> | null = null;
  private active = false;

  async connect(onTag: (read: RfidTagRead) => void, baudRate = 115200): Promise<void> {
    const nav = navigator as NavigatorWithSerial;
    if (!nav.serial) {
      throw new Error("WebSerial is not supported in this browser. Use Chrome/Edge or the WebSocket bridge.");
    }

    this.port = await nav.serial.requestPort();
    await this.port.open({ baudRate });
    this.active = true;

    const stream = this.port.readable;
    if (!stream) return;

    this.reader = stream.getReader();
    const decoder = new TextDecoder();
    let lineBuf = "";

    (async () => {
      try {
        while (this.active && this.reader) {
          const { value, done } = await this.reader.read();
          if (done) break;
          lineBuf += decoder.decode(value, { stream: true });
          const lines = lineBuf.split(/\r?\n/);
          lineBuf = lines.pop() ?? "";
          for (const raw of lines) {
            const epc = raw.trim().toUpperCase();
            if (epc.length >= 8) {
              onTag({
                epc,
                source: "webserial",
                readAtIso: new Date().toISOString(),
              });
            }
          }
        }
      } catch {
        // stream closed or unplugged
      }
    })();
  }

  async disconnect(): Promise<void> {
    this.active = false;
    try {
      await this.reader?.cancel();
      this.reader?.releaseLock();
      await this.port?.close();
    } catch {
      // ignore close errors
    } finally {
      this.reader = null;
      this.port = null;
    }
  }
}
