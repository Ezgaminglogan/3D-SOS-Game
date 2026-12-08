export type Letter = "S" | "O";
export type PlayerIdx = 0 | 1;
export type Mode = "pvp" | "cpu" | "online";
export type Difficulty = "easy" | "hard";
export type Theme = "light" | "dark";
export type SkinId = "graph" | "jeepney" | "hazard" | "gameboy";

/** Board is a flat row-major array: index = row * cols + col. */
export type Board = (Letter | null)[];

export interface SosLine {
  /** Three flat indices, end to end (S, O, S). */
  cells: [number, number, number];
  owner: PlayerIdx;
}

export interface Move {
  index: number;
  letter: Letter;
}

export interface GameState {
  rows: number;
  cols: number;
  board: Board;
  owners: (PlayerIdx | null)[];
  scores: [number, number];
  turn: PlayerIdx;
  lines: SosLine[];
  lastMove: (Move & { player: PlayerIdx; scored: number }) | null;
  over: boolean;
}

export interface GameConfig {
  rows: number;
  cols: number;
  mode: Mode;
  difficulty: Difficulty;
  names: [string, string];
  first: PlayerIdx;
  /** Online only: which seat this browser plays (host 0, guest 1). */
  me?: PlayerIdx;
}

export interface PlayerProfile {
  name: string;
  wins: number;
  losses: number;
  draws: number;
  sos: number;
}
