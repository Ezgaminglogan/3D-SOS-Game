import { test } from "node:test";
import assert from "node:assert/strict";
import { applyMove, createGame, findSos, winner } from "./sosEngine.ts";
import { chooseMove } from "./sosBotAi.ts";
import type { Board, GameState } from "./types.ts";

const play = (g: GameState, moves: [number, "S" | "O"][]) => moves.reduce((s, [i, l]) => applyMove(s, i, l), g);

test("O between two S scores once horizontally", () => {
  const b: Board = ["S", null, "S", null, null, null, null, null, null];
  assert.equal(findSos(b, 3, 3, 1, "O").length, 1);
});

test("S scores in all 8 directions and diagonals; multiple lines at once", () => {
  // 5x5: centre S at 12 completes 4 lines (up, down, left, right via O neighbours + S ends)
  const b: Board = Array(25).fill(null);
  for (const i of [2, 22, 10, 14]) b[i] = "S";
  for (const i of [7, 17, 11, 13]) b[i] = "O";
  assert.equal(findSos(b, 5, 5, 12, "S").length, 4);
  // diagonal from corner
  const d: Board = Array(9).fill(null);
  d[4] = "O"; d[8] = "S";
  assert.deepEqual(findSos(d, 3, 3, 0, "S")[0], [0, 4, 8]);
});

test("no wrap-around across row edges", () => {
  // 3x3 row-major: index 2 (end of row 0), 3 (start of row 1), 4: must not form a line
  const b: Board = [null, null, "S", "O", "S", null, null, null, null];
  assert.equal(findSos(b, 3, 3, 2, "S").length, 0);
});

test("scoring gives bonus turn, non-scoring passes turn, full board ends game", () => {
  let g = createGame(3, 3, 0);
  g = play(g, [[0, "S"]]);
  assert.equal(g.turn, 1);
  g = play(g, [[2, "S"]]);
  assert.equal(g.turn, 0);
  g = play(g, [[1, "O"]]);
  assert.deepEqual(g.scores, [1, 0]);
  assert.equal(g.turn, 0, "bonus turn keeps player 0");
  assert.equal(g.lines.length, 1);
  g = play(g, [[3, "O"], [4, "O"], [5, "O"], [6, "O"], [7, "O"], [8, "O"]]);
  assert.equal(g.over, true);
  assert.equal(winner(g), 0);
  assert.throws(() => applyMove(g, 0, "S"));
});

test("bot takes an available scoring move (hard)", () => {
  let g = createGame(5, 5, 0);
  g = play(g, [[0, "S"], [2, "S"]]); // now player 0 to move, O at 1 scores
  const m = chooseMove(g, "hard");
  const after = applyMove(g, m.index, m.letter);
  assert.equal(after.scores[0], 1);
});

test("hard bot chains bonus combos", () => {
  // two separate scoring gaps on a 5x5: bot should take both in a row
  let g = createGame(5, 5, 1);
  g = play(g, [[0, "S"], [20, "S"], [2, "S"], [22, "S"]]); // turn back to 1
  let s = g;
  for (let k = 0; k < 2; k++) { const m = chooseMove(s, "hard"); s = applyMove(s, m.index, m.letter); }
  assert.equal(s.scores[1], 2);
});

test("hard bot avoids gifting the opponent a score when a safe move exists", () => {
  for (let seed = 0; seed < 5; seed++) {
    let g = createGame(4, 4, 0);
    g = play(g, [[5, "S"], [10, "S"]]); // player 0 to move
    const m = chooseMove(g, "hard");
    const after = applyMove(g, m.index, m.letter);
    if (after.turn === 0) continue; // it scored, fine
    const oppCan = after.board.some((c, i) => c === null && (findSos(after.board, 4, 4, i, "S").length || findSos(after.board, 4, 4, i, "O").length));
    assert.equal(oppCan, false, `move ${m.index}${m.letter} sets a trap`);
  }
});

test("hard bot is fast on a 10x10 board", () => {
  const g = createGame(10, 10, 0);
  const t = performance.now();
  chooseMove(applyMove(g, 45, "S"), "hard");
  assert.ok(performance.now() - t < 160, `took ${performance.now() - t}ms`);
});

test("easy bot returns a legal move", () => {
  const g = play(createGame(3, 3, 0), [[0, "S"]]);
  const m = chooseMove(g, "easy");
  assert.equal(g.board[m.index], null);
});
