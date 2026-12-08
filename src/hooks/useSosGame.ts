"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { applyFrom } from "@/lib/online";
import { chooseMove } from "@/lib/sosBotAi";
import { applyMove, createGame } from "@/lib/sosEngine";
import type { GameConfig, GameState, Letter, Move, PlayerIdx } from "@/lib/types";

const BOT: PlayerIdx = 1;
const BOT_DELAY = { easy: 450, hard: 380 };

export function useSosGame(config: GameConfig) {
  const [state, setState] = useState<GameState>(() => createGame(config.rows, config.cols, config.first));
  const [thinking, setThinking] = useState(false);
  /** Bumped on every new game so effects (records, animations) can key on it. */
  const [gameId, setGameId] = useState(0);
  const stateRef = useRef(state);
  stateRef.current = state;

  const newGame = useCallback((c: Pick<GameConfig, "rows" | "cols" | "first">) => {
    stateRef.current = createGame(c.rows, c.cols, c.first);
    setState(stateRef.current);
    setGameId((n) => n + 1);
  }, []);

  const botTurn = config.mode === "cpu" && state.turn === BOT && !state.over;

  const me = config.me ?? 0;
  /** Local move. Ignored when it's the bot's or the online opponent's turn, or the cell is taken. */
  const place = useCallback(
    (index: number, letter: Letter) => {
      const s = stateRef.current;
      if (s.over || s.board[index] !== null || (config.mode === "cpu" && s.turn === BOT) || (config.mode === "online" && s.turn !== me)) return false;
      stateRef.current = applyMove(s, index, letter);
      setState(stateRef.current);
      return true;
    },
    [config.mode, me],
  );

  /** Online opponent's move: applied only if it's their turn and legal. */
  const remote = useCallback((m: Move) => {
    const next = applyFrom(stateRef.current, (1 - me) as PlayerIdx, m);
    if (next) { stateRef.current = next; setState(next); }
  }, [me]);

  useEffect(() => {
    if (!botTurn) return;
    setThinking(true);
    const t = setTimeout(() => {
      const s = stateRef.current;
      const m = chooseMove(s, config.difficulty);
      setState(applyMove(s, m.index, m.letter));
      setThinking(false);
    }, BOT_DELAY[config.difficulty]);
    return () => {
      clearTimeout(t);
      setThinking(false);
    };
  }, [botTurn, state, config.difficulty]);

  return { state, place, remote, thinking, newGame, gameId };
}
