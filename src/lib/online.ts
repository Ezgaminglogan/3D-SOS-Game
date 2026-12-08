import { applyMove, MAX_SIZE, MIN_SIZE } from "./sosEngine.ts";
import { sanitizeName } from "./storage.ts";
import type { GameState, Letter, Move, PlayerIdx } from "./types.ts";

/** No 0/1/I/O so codes read back unambiguously over chat. 32 symbols × 8 chars = 40 random bits. */
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const CHAT_MAX = 200;
const CODE_RE = /^[A-HJ-NP-Z2-9]{8}$/;

export function makeRoomCode(bytes: Uint8Array = crypto.getRandomValues(new Uint8Array(8))): string {
  return Array.from(bytes.slice(0, 8), (b) => ALPHABET[b % 32]).join("");
}

export const isRoomCode = (v: unknown): v is string => typeof v === "string" && CODE_RE.test(v);

/** Namespaced id on the public PeerJS broker. */
export const peerIdFor = (code: string) => `sos3d-${code.toLowerCase()}`;

export type Msg =
  | { t: "hello"; name: string }
  | { t: "start"; rows: number; cols: number; first: PlayerIdx; names: [string, string] }
  | { t: "move"; index: number; letter: Letter }
  | { t: "rematch" }
  | { t: "chat"; text: string }
  /** Heartbeat: a closed tab or dead phone sends no goodbye, so silence means the friend is gone. */
  | { t: "ping" };

const size = (n: unknown) => Number.isInteger(n) && (n as number) >= MIN_SIZE && (n as number) <= MAX_SIZE;
const shortStr = (v: unknown): v is string => typeof v === "string" && v.length <= 64;

/** Everything from the other browser is untrusted: validate shape, ranges and size, or drop it. */
export function parseMessage(raw: unknown): Msg | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const m = raw as Record<string, unknown>;
  switch (m.t) {
    case "hello":
      return shortStr(m.name) ? { t: "hello", name: sanitizeName(m.name, "Friend") } : null;
    case "move":
      return Number.isInteger(m.index) && (m.index as number) >= 0 && (m.index as number) < MAX_SIZE * MAX_SIZE && (m.letter === "S" || m.letter === "O")
        ? { t: "move", index: m.index as number, letter: m.letter }
        : null;
    case "rematch":
    case "ping":
      return { t: m.t };
    case "chat": {
      if (typeof m.text !== "string" || m.text.length > 1000) return null;
      // Array.from keeps emoji whole when cutting to 200 characters.
      const text = Array.from(m.text.replace(/[\x00-\x1F\x7F\u200B-\u200D\u202A-\u202E\u2066-\u2069\uFEFF]/g, "").trim()).slice(0, CHAT_MAX).join("");
      return text ? { t: "chat", text } : null;
    }
    case "start": {
      const n = m.names;
      if (!size(m.rows) || !size(m.cols) || (m.first !== 0 && m.first !== 1)) return null;
      if (!Array.isArray(n) || n.length !== 2 || !shortStr(n[0]) || !shortStr(n[1])) return null;
      return { t: "start", rows: m.rows as number, cols: m.cols as number, first: m.first, names: [sanitizeName(n[0], "Player 1"), sanitizeName(n[1], "Player 2")] };
    }
    default:
      return null;
  }
}

/** The move if `player` may make it now, else null. Both browsers run this, so neither can force an illegal move. */
export function applyFrom(state: GameState, player: PlayerIdx, move: Move): GameState | null {
  if (state.over || state.turn !== player) return null;
  try {
    return applyMove(state, move.index, move.letter);
  } catch {
    return null;
  }
}

/** Token bucket: `burst` messages at once, refilling `perSecond`. */
export class RateLimiter {
  private tokens: number;
  private last = 0;
  private burst: number;
  private perSecond: number;
  constructor(burst: number, perSecond: number) {
    this.burst = burst;
    this.perSecond = perSecond;
    this.tokens = burst;
  }
  allow(now = Date.now()): boolean {
    this.tokens = Math.min(this.burst, this.tokens + ((now - this.last) / 1000) * this.perSecond);
    this.last = now;
    if (this.tokens < 1) return false;
    this.tokens -= 1;
    return true;
  }
}
