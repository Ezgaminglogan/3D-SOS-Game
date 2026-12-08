/** localStorage is user-editable: every read is parsed defensively and validated by the caller. */
export function readStore<T>(key: string, validate: (v: unknown) => T | null, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null || raw.length > 100_000) return fallback;
    return validate(JSON.parse(raw)) ?? fallback;
  } catch {
    return fallback;
  }
}

export function writeStore(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* quota or private mode: settings just don't persist */
  }
}

export const sanitizeName = (v: unknown, fallback = "") =>
  typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f<>]/g, "").trim().slice(0, 16) || fallback : fallback;
