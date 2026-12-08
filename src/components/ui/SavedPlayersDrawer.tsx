"use client";
import { HugeiconsIcon } from "@hugeicons/react";
import { Cancel01Icon } from "@hugeicons/core-free-icons";
import type { PlayerProfile } from "@/lib/types";
import { BrutalDialog } from "./BrutalDialog";
import { DevCredit } from "./DevCredit";

interface Props {
  open: boolean;
  profiles: PlayerProfile[];
  onRemove: (name: string) => void;
  onHowTo: () => void;
  onClose: () => void;
}

export function SavedPlayersDrawer({ open, profiles, onRemove, onHowTo, onClose }: Props) {
  return (
    <BrutalDialog open={open} onClose={onClose} closedBy="any" title="Rules & Leaderboard"
      className="!mr-0 !h-dvh !max-h-dvh sm:!w-[420px]">
      <section aria-labelledby="rules-h" className="mb-6">
        <h2 id="rules-h" className="mb-2 font-display uppercase">How to play</h2>
        <ol className="list-decimal space-y-1 pl-5 text-sm">
          <li>Take turns dropping an <b>S</b> or an <b>O</b> on any empty tile.</li>
          <li>Spell <b>S-O-S</b> in a straight line (across, down or diagonal) to score +1 per line.</li>
          <li>Scoring earns a <b>bonus turn</b>: go again right away.</li>
          <li>When the grid is full, the highest score wins.</li>
        </ol>
        <button type="button" onClick={onHowTo} className="brutal press mt-3 px-3 py-1.5 text-sm font-bold">
          Watch the tutorial
        </button>
      </section>

      <section aria-labelledby="lb-h">
        <h2 id="lb-h" className="mb-2 font-display uppercase">Leaderboard</h2>
        {profiles.length === 0 ? (
          <p className="text-sm opacity-70">No saved players yet. Finish a game to get on the board.</p>
        ) : (
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b-[3px] border-edge text-left text-xs uppercase">
                <th className="py-1">Player</th>
                <th className="text-right">W</th>
                <th className="text-right">L</th>
                <th className="text-right">D</th>
                <th className="text-right">SOS</th>
                <th><span className="sr-only">Remove</span></th>
              </tr>
            </thead>
            <tbody>
              {profiles.map((p) => (
                <tr key={p.name} className="border-b-2 border-edge/30">
                  <td className="max-w-32 truncate py-1.5 font-bold uppercase">{p.name}</td>
                  <td className="text-right tabular-nums">{p.wins}</td>
                  <td className="text-right tabular-nums">{p.losses}</td>
                  <td className="text-right tabular-nums">{p.draws}</td>
                  <td className="text-right tabular-nums">{p.sos}</td>
                  <td className="text-right">
                    <button type="button" className="press p-1" aria-label={`Remove ${p.name}`} onClick={() => onRemove(p.name)}>
                      <HugeiconsIcon icon={Cancel01Icon} size={16} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <form method="dialog" className="mt-6">
        <button className="brutal press w-full py-2 font-display uppercase">Close</button>
      </form>
      <DevCredit className="mt-4 text-center" />
    </BrutalDialog>
  );
}
