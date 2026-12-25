import type { RfidTagRead } from "./types";

export const SIMULATOR_SEED_EPCS = [
  "E28011700000020260000001",
  "E28011700000020260000002",
  "E28011700000020260000003",
  "E28011700000020260000005",
  "E28011700000020260000007",
  "E28011700000020260000009",
];

export function emitSimulatedBatch(epcs: string[] = SIMULATOR_SEED_EPCS.slice(0, 4)): RfidTagRead[] {
  const now = new Date().toISOString();
  return epcs.map((epc, idx) => ({
    epc,
    rssi: -38 - idx * 5,
    antenna: (idx % 2) + 1,
    source: "simulator",
    readAtIso: now,
  }));
}
