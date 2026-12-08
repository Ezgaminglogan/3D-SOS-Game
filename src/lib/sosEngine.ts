import type { Board, GameState, Letter, PlayerIdx } from "./types.ts";

export const MIN_SIZE = 3;
export const MAX_SIZE = 10;

const DIRS: [number, number][] = [
  [0, 1], [1, 0], [1, 1], [1, -1],
  [0, -1], [-1, 0], [-1, -1], [-1, 1],
];

export const clampSize = (n: number) => Math.min(MAX_SIZE, Math.max(MIN_SIZE, Math.round(Number(n) || MIN_SIZE)));

export function createGame(rows: number, cols: number, first: PlayerIdx): GameState {
  rows = clampSize(rows);
  cols = clampSize(cols);
  return {
    rows,
    cols,
    board: Array(rows * cols).fill(null),
    owners: Array(rows * cols).fill(null),
    scores: [0, 0],
    turn: first,
    lines: [],
    lastMove: null,
    over: false,
  };
}

/** S-O-S lines completed by putting `letter` at `index` (board[index] itself is ignored). Cells sorted ascending. */
export function findSos(board: Board, rows: number, cols: number, index: number, letter: Letter): [number, number, number][] {
  const r = Math.floor(index / cols);
  const c = index % cols;
  const at = (rr: number, cc: number): Letter | null | undefined =>
    rr < 0 || rr >= rows || cc < 0 || cc >= cols ? undefined : board[rr * cols + cc];
  const out: [number, number, number][] = [];
  if (letter === "O") {
    for (const [dr, dc] of DIRS.slice(0, 4)) {
      if (at(r - dr, c - dc) === "S" && at(r + dr, c + dc) === "S") {
        out.push([(r - dr) * cols + c - dc, index, (r + dr) * cols + c + dc]);
      }
    }
  } else {
    for (const [dr, dc] of DIRS) {
      if (at(r + dr, c + dc) === "O" && at(r + 2 * dr, c + 2 * dc) === "S") {
        const line = [index, (r + dr) * cols + c + dc, (r + 2 * dr) * cols + c + 2 * dc].sort((a, b) => a - b);
        out.push(line as [number, number, number]);
      }
    }
  }
  return out;
}

export function applyMove(state: GameState, index: number, letter: Letter): GameState {
  if (state.over || !Number.isInteger(index) || index < 0 || index >= state.board.length || state.board[index] !== null) {
    throw new Error(`Illegal move ${index}`);
  }
  if (letter !== "S" && letter !== "O") throw new Error(`Illegal letter ${letter}`);
  const player = state.turn;
  const found = findSos(state.board, state.rows, state.cols, index, letter);
  const board = state.board.slice();
  const owners = state.owners.slice();
  board[index] = letter;
  owners[index] = player;
  const scores: [number, number] = [...state.scores];
  scores[player] += found.length;
  return {
    ...state,
    board,
    owners,
    scores,
    lines: found.length ? [...state.lines, ...found.map((cells) => ({ cells, owner: player }))] : state.lines,
    turn: found.length ? player : ((1 - player) as PlayerIdx),
    lastMove: { index, letter, player, scored: found.length },
    over: board.every((c) => c !== null),
  };
}

/** Winner index, or null for a draw. */
export const winner = (s: GameState): PlayerIdx | null =>
  s.scores[0] === s.scores[1] ? null : s.scores[0] > s.scores[1] ? 0 : 1;
