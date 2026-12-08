"use client";
import { useEffect, useRef, useState } from "react";
import type { Letter } from "@/lib/types";

export interface Cell { row: number; col: number }

interface Options {
  rows: number;
  cols: number;
  enabled: boolean;
  onMove: () => void;
  onToggle: () => void;
  onPlace: (cell: Cell, letter: Letter) => void;
}

const MOVES: Record<string, [number, number]> = {
  ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1],
  w: [-1, 0], a: [0, -1], d: [0, 1],
  // "s" is reserved for picking the S letter, so WASD-down is ArrowDown only.
};

const isTyping = (t: EventTarget | null) =>
  t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
const isControl = (t: EventTarget | null) => t instanceof HTMLElement && /^(BUTTON|A|SUMMARY)$/.test(t.tagName);

export function useKeyboardGridNav({ rows, cols, enabled, onMove, onToggle, onPlace }: Options) {
  const [focused, setFocused] = useState<Cell>({ row: Math.floor(rows / 2), col: Math.floor(cols / 2) });
  const [letter, setLetter] = useState<Letter>("S");
  const live = useRef({ focused, letter, rows, cols, enabled, onMove, onToggle, onPlace });
  live.current = { focused, letter, rows, cols, enabled, onMove, onToggle, onPlace };

  useEffect(() => setFocused({ row: Math.floor(rows / 2), col: Math.floor(cols / 2) }), [rows, cols]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const s = live.current;
      if (!s.enabled || e.ctrlKey || e.metaKey || e.altKey || isTyping(e.target)) return;
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      const mv = MOVES[key];
      if (mv) {
        e.preventDefault();
        setFocused({ row: (s.focused.row + mv[0] + s.rows) % s.rows, col: (s.focused.col + mv[1] + s.cols) % s.cols });
        s.onMove();
      } else if (key === "s" || key === "o") {
        setLetter(key === "s" ? "S" : "O");
        s.onToggle();
      } else if (key === "q" || key === "e") {
        setLetter((l) => (l === "S" ? "O" : "S"));
        s.onToggle();
      } else if ((key === "Enter" || key === " ") && !isControl(e.target)) {
        e.preventDefault();
        s.onPlace(s.focused, s.letter);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return { focused, setFocused, letter, setLetter };
}
