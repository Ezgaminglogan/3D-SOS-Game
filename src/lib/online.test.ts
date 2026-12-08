import { test } from "node:test";
import assert from "node:assert/strict";
import { applyFrom, isRoomCode, makeRoomCode, parseMessage, peerIdFor, RateLimiter } from "./online.ts";
import { createGame } from "./sosEngine.ts";

test("room codes are 8 chars from an unambiguous alphabet and round-trip through isRoomCode", () => {
  const code = makeRoomCode(new Uint8Array([0, 1, 2, 31, 32, 255, 100, 7]));
  assert.equal(code.length, 8);
  assert.ok(isRoomCode(code));
  assert.ok(!/[01IO]/.test(code));
});

test("isRoomCode rejects junk, wrong length and lowercase injection", () => {
  for (const bad of ["", "ABC", "ABCDEFGHJ", "ABCD/EFG", "abcdefgh", "<script>", 42, null]) assert.equal(isRoomCode(bad), false, String(bad));
});

test("peer ids are namespaced so codes can't collide with other apps on the broker", () => {
  assert.equal(peerIdFor("ABCDEFGH"), "sos3d-abcdefgh");
});

test("parseMessage accepts the three valid shapes", () => {
  assert.deepEqual(parseMessage({ t: "hello", name: "Ana" }), { t: "hello", name: "Ana" });
  assert.deepEqual(parseMessage({ t: "move", index: 4, letter: "O" }), { t: "move", index: 4, letter: "O" });
  assert.deepEqual(parseMessage({ t: "rematch" }), { t: "rematch" });
  assert.deepEqual(parseMessage({ t: "ping" }), { t: "ping" });
  assert.deepEqual(
    parseMessage({ t: "start", rows: 5, cols: 6, first: 1, names: ["a", "b"] }),
    { t: "start", rows: 5, cols: 6, first: 1, names: ["a", "b"] },
  );
});

test("parseMessage rejects anything malformed, oversized or out of range", () => {
  const bad: unknown[] = [
    null, "move", 5, [], {}, { t: "nope" },
    { t: "move", index: -1, letter: "S" }, { t: "move", index: 1.5, letter: "S" }, { t: "move", index: 100, letter: "S" },
    { t: "move", index: 3, letter: "X" },
    { t: "start", rows: 99, cols: 5, first: 0, names: ["a", "b"] },
    { t: "start", rows: 5, cols: 5, first: 2, names: ["a", "b"] },
    { t: "start", rows: 5, cols: 5, first: 0, names: ["a"] },
    { t: "hello", name: 7 },
    { t: "hello", name: "x".repeat(5000) },
  ];
  for (const b of bad) assert.equal(parseMessage(b), null, JSON.stringify(b));
});

test("parseMessage strips markup from names", () => {
  assert.deepEqual(parseMessage({ t: "hello", name: "<img onerror=x>" }), { t: "hello", name: "img onerror=x" });
});

test("applyFrom only lets the player whose turn it is move, and only legally", () => {
  const s = createGame(3, 3, 0);
  assert.equal(applyFrom(s, 1, { index: 0, letter: "S" }), null, "not your turn");
  const s2 = applyFrom(s, 0, { index: 0, letter: "S" });
  assert.ok(s2);
  assert.equal(s2.board[0], "S");
  assert.equal(applyFrom(s2, 1, { index: 0, letter: "O" }), null, "cell taken");
});

test("RateLimiter allows a burst then refills over time", () => {
  const rl = new RateLimiter(3, 1); // burst 3, 1 per second
  assert.deepEqual([rl.allow(0), rl.allow(0), rl.allow(0), rl.allow(0)], [true, true, true, false]);
  assert.equal(rl.allow(1000), true);
  assert.equal(rl.allow(1000), false);
});

test("chat messages are trimmed, stripped of control characters and capped at 200 chars", () => {
  assert.deepEqual(parseMessage({ t: "chat", text: "  hi <b>there</b>\u0007 " }), { t: "chat", text: "hi <b>there</b>" });
  assert.equal((parseMessage({ t: "chat", text: "a".repeat(300) }) as { text: string }).text.length, 200);
});

test("chat rejects empty, non-string and huge messages", () => {
  for (const bad of [{ t: "chat", text: "   " }, { t: "chat", text: 5 }, { t: "chat" }, { t: "chat", text: "a".repeat(1001) }]) {
    assert.equal(parseMessage(bad), null, JSON.stringify(bad));
  }
});

test("chat strips invisible direction and zero-width characters", () => {
  assert.deepEqual(parseMessage({ t: "chat", text: "a‮b​c﻿" }), { t: "chat", text: "abc" });
});
