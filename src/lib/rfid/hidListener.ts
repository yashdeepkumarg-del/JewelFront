import type { RfidTagRead } from "./types";

/**
 * Keyboard Wedge (HID) listener for zero-install USB UHF RFID readers.
 * Buffers rapid keystrokes ending with Enter and emits clean EPC reads.
 */
export function attachHidRfidListener(
  onTag: (read: RfidTagRead) => void,
  options?: { minLength?: number; resetMs?: number; debounceMs?: number }
): () => void {
  const minLength = options?.minLength ?? 8;
  const resetMs = options?.resetMs ?? 120;
  const debounceMs = options?.debounceMs ?? 600;

  let buffer = "";
  let lastKeyAt = 0;
  const lastSeen = new Map<string, number>();

  const handler = (event: KeyboardEvent) => {
    const target = event.target as HTMLElement | null;
    if (target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) {
      return;
    }

    const now = Date.now();
    if (now - lastKeyAt > resetMs) {
      buffer = "";
    }
    lastKeyAt = now;

    if (event.key === "Enter") {
      const candidate = buffer.trim().toUpperCase();
      buffer = "";
      if (candidate.length >= minLength && /^[A-F0-9]+$/i.test(candidate)) {
        const prev = lastSeen.get(candidate) ?? 0;
        if (now - prev >= debounceMs) {
          lastSeen.set(candidate, now);
          onTag({
            epc: candidate,
            source: "hid",
            readAtIso: new Date(now).toISOString(),
          });
        }
      }
      return;
    }

    if (event.key.length === 1) {
      buffer += event.key;
    }
  };

  window.addEventListener("keydown", handler);
  return () => window.removeEventListener("keydown", handler);
}
