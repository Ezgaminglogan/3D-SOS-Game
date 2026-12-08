"use client";
import type { PlayerIdx } from "@/lib/types";
import { BrutalDialog } from "./BrutalDialog";

interface Props {
  open: boolean;
  names: [string, string];
  scores: [number, number];
  winner: PlayerIdx | null;
  onRematch: () => void;
  onNewSetup: () => void;
  onClose: () => void;
}

export function GameOverModal({ open, names, scores, winner, onRematch, onNewSetup, onClose }: Props) {
  const title = winner === null ? "Draw!" : `${names[winner]} wins!`;
  return (
    <BrutalDialog open={open} onClose={onClose} title="Game Over">
      <p className={`mb-4 font-display text-4xl uppercase ${winner === 0 ? "text-p1" : winner === 1 ? "text-p2" : ""}`}>{title}</p>
      <div className="mb-6 grid grid-cols-2 gap-3">
        {([0, 1] as PlayerIdx[]).map((i) => (
          <div key={i} className={`brutal p-3 ${winner === i ? (i === 0 ? "!bg-p1 !text-on-p" : "!bg-p2 !text-on-p") : ""}`}>
            <div className="truncate text-xs font-bold uppercase">{names[i]}</div>
            <div className="font-display text-4xl tabular-nums">{scores[i]}</div>
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-3 sm:flex-row">
        <button type="button" autoFocus onClick={onRematch} className="brutal press flex-1 !bg-accent py-3 font-display uppercase !text-on-accent">
          Rematch (swap first)
        </button>
        <button type="button" onClick={onNewSetup} className="brutal press flex-1 py-3 font-display uppercase">
          New setup
        </button>
      </div>
    </BrutalDialog>
  );
}
