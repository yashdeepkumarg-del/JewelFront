export type RfidConnectionMode = "hid" | "webserial" | "websocket" | "simulator";

export interface RfidTagRead {
  epc: string;
  rssi?: number;
  antenna?: number;
  source: RfidConnectionMode;
  readAtIso: string;
}

export interface RfidReaderStatus {
  mode: RfidConnectionMode;
  connected: boolean;
  message: string;
}
