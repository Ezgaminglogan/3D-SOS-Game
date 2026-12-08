"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { chooseMove } from "@/lib/sosBotAi";
import { applyMove, createGame } from "@/lib/sosEngine";
import type { GameConfig, GameState, Letter, PlayerIdx } from "@/lib/types";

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
    setState(createGame(c.rows, c.cols, c.first));
    setGameId((n) => n + 1);
  }, []);

  const botTurn = config.mode === "cpu" && state.turn === BOT && !state.over;

  /** Human move. Ignored when it's the bot's turn or the cell is taken. */
  const place = useCallback(
    (index: number, letter: Letter) => {
      const s = stateRef.current;
      if (s.over || s.board[index] !== null || (config.mode === "cpu" && s.turn === BOT)) return false;
      setState(applyMove(s, index, letter));
      return true;
    },
    [config.mode],
  );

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

  return { state, place, thinking, newGame, gameId };
}
