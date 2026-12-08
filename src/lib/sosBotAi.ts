import { findSos } from "./sosEngine.ts";
import type { Board, Difficulty, GameState, Letter, Move, PlayerIdx } from "./types.ts";

const LETTERS: Letter[] = ["S", "O"];
const TIME_BUDGET_MS = 90; // keeps the hard bot under ~120ms on a 10x10 board
const MAX_COMBO_EXTENSIONS = 6;

interface Scored extends Move { n: number }

function scoredMoves(board: Board, rows: number, cols: number, rand: () => number): Scored[] {
  const out: Scored[] = [];
  for (let i = 0; i < board.length; i++) {
    if (board[i] !== null) continue;
    for (const letter of LETTERS) out.push({ index: i, letter, n: findSos(board, rows, cols, i, letter).length });
  }
  // shuffle for variety among equal moves, then scoring moves first (better alpha-beta pruning + combo chaining)
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out.sort((a, b) => b.n - a.n);
}

class Timeout extends Error {}

/**
 * Easy: takes a scoring move 40% of the time, otherwise random.
 * Hard: iterative-deepening alpha-beta minimax (depth 3+ when the time budget allows, at least 2 after the first ply).
 * Scoring moves keep the turn (bonus) and don't consume depth, so combos get chained; depth >= 2 sees the
 * opponent's immediate counter-score, so trap-setting moves (S_S gaps, open S-O pairs) are penalised.
 */
export function chooseMove(state: GameState, difficulty: Difficulty, rand: () => number = Math.random): Move {
  const { rows, cols } = state;
  const board = state.board.slice();
  const moves = scoredMoves(board, rows, cols, rand);
  if (!moves.length) throw new Error("No moves left");

  if (difficulty === "easy") {
    if (moves[0].n > 0 && rand() < 0.4) return strip(moves[0]);
    return strip(moves[Math.floor(rand() * moves.length)]);
  }

  const me: PlayerIdx = state.turn;
  const base = state.scores[me] - state.scores[1 - me];
  const deadline = performance.now() + TIME_BUDGET_MS;
  let nodes = 0;
  let checkTime = false;

  const search = (depth: number, turn: PlayerIdx, diff: number, ext: number, alpha: number, beta: number): number => {
    if (checkTime && (++nodes & 127) === 0 && performance.now() > deadline) throw new Timeout();
    const list = scoredMoves(board, rows, cols, rand);
    if (!list.length) return diff + Math.sign(base + diff) * 100; // finished game: winning dominates margin
    if (depth === 0) return diff;
    const max = turn === me;
    let best = max ? -Infinity : Infinity;
    for (const m of list) {
      board[m.index] = m.letter;
      const scored = m.n > 0;
      const v = search(
        scored && ext < MAX_COMBO_EXTENSIONS ? depth : depth - 1,
        scored ? turn : ((1 - turn) as PlayerIdx),
        diff + (max ? m.n : -m.n),
        ext + (scored ? 1 : 0),
        alpha,
        beta,
      );
      board[m.index] = null;
      if (max) { best = Math.max(best, v); alpha = Math.max(alpha, v); }
      else { best = Math.min(best, v); beta = Math.min(beta, v); }
      if (beta <= alpha) break;
    }
    return best;
  };

  // Trap penalty: what the opponent could score right after a non-scoring move. Half a point, so it only
  // breaks ties between moves the deeper search rates equal and never overrides a real difference.
  const gift = moves.map((m) => {
    if (m.n > 0) return 0;
    board[m.index] = m.letter;
    let g = 0;
    for (let i = 0; i < board.length && !g; i++) {
      if (board[i] === null) g = findSos(board, rows, cols, i, "S").length || findSos(board, rows, cols, i, "O").length;
    }
    board[m.index] = null;
    return g ? 0.5 : 0;
  });

  let bestMove: Move = strip(moves.find((_, k) => !gift[k]) ?? moves[0]);
  const empties = moves.length / 2;
  for (let depth = 1; depth <= Math.min(empties, 8); depth++) {
    checkTime = depth > 1; // depth 1 always completes
    try {
      let best = -Infinity;
      let iterBest: Move = bestMove;
      moves.forEach((m, k) => {
        board[m.index] = m.letter;
        const scored = m.n > 0;
        // raw v must beat best + penalty for the adjusted score to win, so that is the alpha bound
        const v = search(scored ? depth : depth - 1, scored ? me : ((1 - me) as PlayerIdx), m.n, scored ? 1 : 0, best + gift[k], Infinity);
        board[m.index] = null;
        if (v - gift[k] > best) { best = v - gift[k]; iterBest = strip(m); }
      });
      bestMove = iterBest;
    } catch (e) {
      if (e instanceof Timeout) break;
      throw e;
    }
  }
  return bestMove;
}

const strip = ({ index, letter }: Move): Move => ({ index, letter });
