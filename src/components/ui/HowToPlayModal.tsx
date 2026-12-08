"use client";
import gsap from "gsap";
import { useLayoutEffect, useRef } from "react";
import { BrutalDialog } from "./BrutalDialog";
import { DevCredit } from "./DevCredit";

interface Props {
  open: boolean;
  onClose: () => void;
}

/** 3x3 demo: S, O, S drop in along the diagonal, a strike slashes through, then the bonus stamp. */
function DemoBoard() {
  const root = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const q = gsap.utils.selector(el);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      gsap.set(q(".demo-piece, .demo-stamp"), { opacity: 1 });
      gsap.set(q(".demo-strike"), { scaleX: 1 });
      return;
    }
    const tl = gsap.timeline({ repeat: -1, repeatDelay: 0.6 });
    tl.set(q(".demo-piece, .demo-stamp"), { opacity: 0 })
      .set(q(".demo-strike"), { scaleX: 0 });
    q(".demo-piece").forEach((p, i) => {
      tl.fromTo(p, { opacity: 0, y: -22, scale: 1.4 }, { opacity: 1, y: 0, scale: 1, duration: 0.3, ease: "back.out(2)" }, 0.4 + i * 0.7);
    });
    tl.to(q(".demo-strike"), { scaleX: 1, duration: 0.3, ease: "power4.out" }, "+=0.25")
      .fromTo(q(".demo-stamp"), { opacity: 0, scale: 2, rotate: -14 }, { opacity: 1, scale: 1, rotate: -6, duration: 0.25, ease: "back.out(2)" }, "+=0.1")
      .to({}, { duration: 1.6 });
    return () => { tl.kill(); };
  }, []);

  const piece = (r: number, c: number, letter: string, who: "p1" | "p2") => (
    <span
      key={`${r}${c}`}
      className={`demo-piece absolute grid size-[30%] place-items-center font-display text-3xl ${who === "p1" ? "text-p1" : "text-p2"}`}
      style={{ top: `${r * 33.33 + 1.66}%`, left: `${c * 33.33 + 1.66}%` }}
    >
      {letter}
    </span>
  );

  return (
    <div ref={root} className="relative mx-auto aspect-square w-44 shrink-0 sm:w-48" role="img"
      aria-label="Example: S, then O, then S placed diagonally across a 3 by 3 grid. The line is struck through and the player gets a bonus turn.">
      <div className="grid size-full grid-cols-3 gap-1.5 border-[3px] border-edge bg-accent p-1.5" aria-hidden>
        {Array.from({ length: 9 }, (_, i) => <span key={i} className="border-[3px] border-edge bg-surface" />)}
      </div>
      <div aria-hidden>
        {piece(0, 0, "S", "p1")}
        {piece(1, 1, "O", "p2")}
        {piece(2, 2, "S", "p1")}
        {/* diagonal strike: centre of top-left to centre of bottom-right */}
        <span className="demo-strike absolute left-[16.5%] top-[16.5%] h-2.5 w-[95%] origin-left rotate-45 border-2 border-edge bg-p1" />
        <span className="demo-stamp brutal absolute -bottom-4 -right-6 !bg-accent px-2 py-1 font-display text-sm !text-on-accent">
          +1 bonus turn
        </span>
      </div>
    </div>
  );
}

const STEPS: [string, string][] = [
  ["Pick a letter", "Choose S or O at the bottom of the screen."],
  ["Drop it on any empty tile", "Click a tile, or move with the arrow keys and press Enter."],
  ["Spell S-O-S in a straight line", "Across, down or diagonal. Each new S-O-S scores 1 point, and one letter can complete several at once."],
  ["Score and go again", "Every time you score, you get a bonus turn. Chain them for big combos."],
  ["Fill the board", "When every tile is taken, the highest score wins."],
];

const Kbd = ({ children }: { children: React.ReactNode }) => (
  <kbd className="inline-block min-w-6 border-2 border-b-4 border-edge bg-surface px-1 text-center text-xs font-bold">{children}</kbd>
);

export function HowToPlayModal({ open, onClose }: Props) {
  return (
    <BrutalDialog open={open} onClose={onClose} title="How to play SOS" className="sm:!w-[640px]">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
        <DemoBoard />
        <ol className="flex flex-1 flex-col gap-3">
          {STEPS.map(([head, body], i) => (
            <li key={head} className="flex gap-3">
              <span className="grid size-7 shrink-0 place-items-center border-[3px] border-edge bg-accent font-display text-sm text-on-accent" aria-hidden>
                {i + 1}
              </span>
              <p className="text-sm leading-snug">
                <b className="block">{head}</b>
                {body}
              </p>
            </li>
          ))}
        </ol>
      </div>

      <section aria-labelledby="controls-h" className="mt-6 border-t-[3px] border-edge pt-4">
        <h2 id="controls-h" className="mb-3 font-display">Controls</h2>
        <dl className="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-2 text-sm">
          <dt className="flex gap-1"><Kbd>↑</Kbd><Kbd>↓</Kbd><Kbd>←</Kbd><Kbd>→</Kbd></dt>
          <dd>Move the yellow cursor (W, A, D work too)</dd>
          <dt className="flex gap-1"><Kbd>S</Kbd><Kbd>O</Kbd></dt>
          <dd>Pick a letter (Q or E switches)</dd>
          <dt className="flex gap-1"><Kbd>Enter</Kbd><Kbd>Space</Kbd></dt>
          <dd>Place the letter</dd>
          <dt className="text-xs font-bold">Mouse</dt>
          <dd>Hover to aim, click to place</dd>
        </dl>
      </section>

      <form method="dialog" className="mt-6">
        <button autoFocus className="brutal press w-full !bg-p1 py-3 font-display text-lg !text-on-p">
          Set up a game
        </button>
      </form>
      <DevCredit className="mt-4 text-center" />
    </BrutalDialog>
  );
}
