"use client";
import { HugeiconsIcon } from "@hugeicons/react";
import { BookOpen01Icon, CpuIcon, Moon02Icon, PaintBoardIcon, Sun03Icon } from "@hugeicons/core-free-icons";
import { useEffect, useRef } from "react";
import { BOARD_SKINS, SKIN_IDS } from "@/lib/boardSkins";
import { bump, popIn, stamp } from "@/lib/gsapAnimations";
import type { PlayerIdx, SkinId, Theme } from "@/lib/types";

interface Props {
  names: [string, string];
  scores: [number, number];
  turn: PlayerIdx;
  over: boolean;
  rows: number;
  cols: number;
  thinking: boolean;
  /** Replaces "CPU thinking…" (online: whose turn it is). */
  thinkingLabel?: string;
  /** Increments on each bonus turn to replay the stamp. */
  bonusKey: number;
  skin: SkinId;
  onSkin: (s: SkinId) => void;
  theme: Theme;
  onToggleTheme: () => void;
  onOpenDrawer: () => void;
}

function PlayerCard({ idx, name, score, active }: { idx: PlayerIdx; name: string; score: number; active: boolean }) {
  const scoreRef = useRef<HTMLSpanElement>(null);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    bump(scoreRef.current);
  }, [score]);
  const color = idx === 0 ? "bg-p1 text-on-p" : "bg-p2 text-on-p";
  return (
    <div
      className={`brutal flex min-w-0 items-center gap-3 px-3 py-2 transition-transform max-sm:flex-col max-sm:items-stretch max-sm:gap-0 max-sm:px-2 max-sm:py-1 ${active ? `${color} -translate-y-0.5` : ""}`}
      aria-current={active ? "true" : undefined}
    >
      <span className="flex min-w-0 flex-1 items-center gap-2">
        <span className={`size-3 shrink-0 border-2 border-edge ${idx === 0 ? "bg-p1" : "bg-p2"}`} aria-hidden />
        <span className="min-w-0 truncate text-[11px] font-bold uppercase sm:text-sm">{name}</span>
      </span>
      <span ref={scoreRef} className="inline-block font-display text-2xl tabular-nums max-sm:self-end max-sm:text-xl sm:text-3xl" aria-label={`${name} score`}>
        {score}
      </span>
    </div>
  );
}

export function ScoreboardHud(p: Props) {
  const stampRef = useRef<HTMLDivElement>(null);
  const thinkRef = useRef<HTMLDivElement>(null);
  useEffect(() => { if (p.bonusKey > 0) stamp(stampRef.current); }, [p.bonusKey]);
  useEffect(() => { if (p.thinking) popIn(thinkRef.current); }, [p.thinking]);

  const nextSkin = SKIN_IDS[(SKIN_IDS.indexOf(p.skin) + 1) % SKIN_IDS.length];
  const icon = "brutal press grid size-11 place-items-center short:size-10";

  return (
    <header className="pointer-events-none absolute inset-x-0 top-0 z-10 flex flex-col gap-2 p-3 pt-[max(0.75rem,env(safe-area-inset-top))] sm:p-4 short:inset-x-auto short:bottom-0 short:left-0 short:w-[calc(13.5rem+env(safe-area-inset-left))] short:justify-center short:p-2 short:pl-[max(0.5rem,env(safe-area-inset-left))]">
      <div className="pointer-events-auto grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-3 short:grid-cols-1 short:gap-2">
        <PlayerCard idx={0} name={p.names[0]} score={p.scores[0]} active={!p.over && p.turn === 0} />
        <div className="brutal px-2 py-1 text-center font-display text-sm sm:text-base" aria-label={`Grid ${p.rows} by ${p.cols}`}>
          {p.rows}×{p.cols}
        </div>
        <PlayerCard idx={1} name={p.names[1]} score={p.scores[1]} active={!p.over && p.turn === 1} />
      </div>

      <div className="pointer-events-auto flex items-center justify-between gap-2">
        <h1 className="brutal !bg-accent px-3 py-1 font-display text-lg uppercase !text-on-accent short:hidden">S·O·S</h1>
        <div className="flex gap-2 short:w-full short:justify-between">
          <button type="button" className={`${icon} !w-auto gap-2 px-3 text-xs font-bold uppercase`} onClick={() => p.onSkin(nextSkin)}
            aria-label={`Board skin: ${BOARD_SKINS[p.skin].label}. Switch to ${BOARD_SKINS[nextSkin].label}`}>
            <span className="flex items-center gap-2">
              <HugeiconsIcon icon={PaintBoardIcon} size={20} />
              <span className="hidden md:inline short:hidden">{BOARD_SKINS[p.skin].label}</span>
            </span>
          </button>
          <button type="button" className={icon} onClick={p.onToggleTheme} aria-label={`Switch to ${p.theme === "light" ? "dark" : "light"} theme`}>
            <HugeiconsIcon icon={p.theme === "light" ? Moon02Icon : Sun03Icon} size={22} />
          </button>
          <button type="button" className={icon} onClick={p.onOpenDrawer} aria-label="Rules and leaderboard">
            <HugeiconsIcon icon={BookOpen01Icon} size={22} />
          </button>
        </div>
      </div>

      <div className="relative flex h-12 justify-center short:h-10" aria-live="polite">
        {p.thinking && (
          <div ref={thinkRef} className="brutal flex items-center gap-2 px-3 py-1.5 text-xs font-bold uppercase">
            {p.thinkingLabel ?? <><HugeiconsIcon icon={CpuIcon} size={18} className="animate-pulse" /> CPU thinking…</>}
          </div>
        )}
        <div
          ref={stampRef}
          className="brutal absolute top-0 !bg-accent px-4 py-1.5 font-display text-xl uppercase !text-on-accent opacity-0"
          aria-hidden={p.bonusKey === 0}
        >
          Bonus Turn +1
        </div>
      </div>
    </header>
  );
}
