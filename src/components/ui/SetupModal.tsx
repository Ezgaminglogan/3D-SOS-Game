"use client";
import { HugeiconsIcon } from "@hugeicons/react";
import { Add01Icon, MinusSignIcon } from "@hugeicons/core-free-icons";
import { useState } from "react";
import { BOARD_SKINS, SKIN_IDS } from "@/lib/boardSkins";
import { isRoomCode } from "@/lib/online";
import { clampSize, MAX_SIZE, MIN_SIZE } from "@/lib/sosEngine";
import { sanitizeName } from "@/lib/storage";
import type { Difficulty, GameConfig, Mode, PlayerProfile, SkinId } from "@/lib/types";
import { isCpuName } from "@/hooks/usePlayerStorage";
import { BrutalDialog } from "./BrutalDialog";

const PRESETS = [3, 5, 7, 8];
export const cpuName = (d: Difficulty) => `CPU (${d.toUpperCase()})`;

interface Props {
  open: boolean;
  initial: GameConfig;
  profiles: PlayerProfile[];
  skin: SkinId;
  onSkin: (s: SkinId) => void;
  onStart: (c: GameConfig) => void;
  onClose: () => void;
  onHowTo: () => void;
  /** Online: join a friend's game by code. */
  onJoin: (code: string, name: string) => void;
  click: () => void;
}

const chip = (active: boolean) =>
  `brutal press px-3 py-1.5 text-sm font-bold uppercase ${active ? "!bg-accent !text-on-accent" : ""}`;

function Stepper({ label, value, onChange, click }: { label: string; value: number; onChange: (n: number) => void; click: () => void }) {
  return (
    <div className="flex items-center gap-2">
      <span className="w-12 text-xs font-bold uppercase">{label}</span>
      <button type="button" aria-label={`Fewer ${label}`} className="brutal press p-1" disabled={value <= MIN_SIZE} onClick={() => { click(); onChange(clampSize(value - 1)); }}>
        <HugeiconsIcon icon={MinusSignIcon} size={18} />
      </button>
      <output className="w-8 text-center font-display text-xl" aria-live="polite">{value}</output>
      <button type="button" aria-label={`More ${label}`} className="brutal press p-1" disabled={value >= MAX_SIZE} onClick={() => { click(); onChange(clampSize(value + 1)); }}>
        <HugeiconsIcon icon={Add01Icon} size={18} />
      </button>
    </div>
  );
}

export function SetupModal({ open, initial, profiles, skin, onSkin, onStart, onClose, onHowTo, onJoin, click }: Props) {
  const [c, setC] = useState<GameConfig>(initial);
  const [joinCode, setJoinCode] = useState("");
  const online = c.mode === "online";
  const codeOk = isRoomCode(joinCode);
  const set = (patch: Partial<GameConfig>) => { click(); setC((p) => ({ ...p, ...patch })); };
  const saved = profiles.filter((p) => !isCpuName(p.name)).slice(0, 8);

  const nameField = (i: 0 | 1) => {
    const isCpu = i === 1 && c.mode === "cpu";
    const id = `p${i + 1}-name`;
    return (
      <div className="flex flex-col gap-1.5">
        <label htmlFor={id} className={`text-xs font-bold uppercase ${i === 0 ? "text-p1" : "text-p2"}`}>
          {i === 0 ? (online ? "Your name" : "Player 1") : isCpu ? "CPU Bot" : "Player 2"}
        </label>
        <input
          id={id}
          className="brutal px-3 py-2 font-bold uppercase disabled:opacity-60"
          maxLength={16}
          autoComplete="off"
          value={isCpu ? cpuName(c.difficulty) : c.names[i]}
          disabled={isCpu}
          onChange={(e) => {
            const names = [...c.names] as [string, string];
            names[i] = e.target.value.slice(0, 16);
            setC({ ...c, names });
          }}
        />
        {!isCpu && saved.length > 0 && (
          <div className="flex flex-wrap gap-1.5" aria-label={`Saved players for ${i === 0 ? "player 1" : "player 2"}`}>
            {saved.map((p) => (
              <button key={p.name} type="button" className="border-2 border-edge px-1.5 text-[11px] font-bold uppercase press" onClick={() => {
                const names = [...c.names] as [string, string];
                names[i] = p.name;
                set({ names });
              }}>
                {p.name}
              </button>
            ))}
          </div>
        )}
      </div>
    );
  };

  const start = () => {
    const n1 = sanitizeName(c.names[0], "Player 1");
    const n2 = c.mode === "cpu" ? cpuName(c.difficulty) : online ? "Friend" : sanitizeName(c.names[1], "Player 2");
    onStart({ ...c, rows: clampSize(c.rows), cols: clampSize(c.cols), names: [n1, n2] });
  };

  return (
    <BrutalDialog open={open} onClose={onClose} title="New Game Setup">
      <form className="flex flex-col gap-5" onSubmit={(e) => { e.preventDefault(); start(); }}>
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-xs font-bold uppercase">Mode</legend>
          <div className="flex flex-wrap gap-2">
            {(["pvp", "cpu", "online"] as Mode[]).map((m) => (
              <button key={m} type="button" aria-pressed={c.mode === m} className={chip(c.mode === m)} onClick={() => set({ mode: m })}>
                {m === "pvp" ? "P1 vs P2" : m === "cpu" ? "P1 vs CPU" : "Online friend"}
              </button>
            ))}
            {c.mode === "cpu" && (["easy", "hard"] as Difficulty[]).map((d) => (
              <button key={d} type="button" aria-pressed={c.difficulty === d} className={chip(c.difficulty === d)} onClick={() => set({ difficulty: d })}>
                {d}
              </button>
            ))}
          </div>
        </fieldset>

        <div className="grid gap-4 sm:grid-cols-2">{nameField(0)}{!online && nameField(1)}</div>
        {online && (
          <p className="-mt-2 text-sm">
            Create a link and send it to your friend in any chat app. When they open it, you play on the same board from your own devices.
          </p>
        )}

        <fieldset className="flex flex-col gap-3">
          <legend className="mb-2 text-xs font-bold uppercase">Grid size</legend>
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((n) => (
              <button key={n} type="button" aria-pressed={c.rows === n && c.cols === n} className={chip(c.rows === n && c.cols === n)} onClick={() => set({ rows: n, cols: n })}>
                {n}×{n}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-4">
            <Stepper label="Rows" value={c.rows} click={click} onChange={(rows) => setC((p) => ({ ...p, rows }))} />
            <Stepper label="Cols" value={c.cols} click={click} onChange={(cols) => setC((p) => ({ ...p, cols }))} />
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-2 text-xs font-bold uppercase">Board skin</legend>
          <div className="grid grid-cols-2 gap-2">
            {SKIN_IDS.map((id) => (
              <button key={id} type="button" aria-pressed={skin === id} className={`${chip(skin === id)} flex items-center gap-2 text-left !text-xs`} onClick={() => { click(); onSkin(id); }}>
                <span aria-hidden className="flex border-2 border-edge">
                  {BOARD_SKINS[id].swatch.map((s) => <span key={s} className="size-4" style={{ background: s }} />)}
                </span>
                {BOARD_SKINS[id].label}
              </button>
            ))}
          </div>
        </fieldset>

        <button type="submit" autoFocus className="brutal press !bg-p1 py-3 font-display text-lg uppercase !text-on-p">
          {online ? "Create invite link" : "Start Game"}
        </button>
        {online && (
          <div className="flex flex-col gap-1.5 border-t-2 border-dashed border-edge pt-4">
            <label htmlFor="join-code" className="text-xs font-bold uppercase">Got a code from a friend?</label>
            <div className="flex gap-2">
              <input
                id="join-code"
                className="brutal min-w-0 flex-1 px-3 py-2 font-mono font-bold uppercase tracking-widest"
                placeholder="ABCD2345"
                maxLength={8}
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))}
              />
              <button type="button" disabled={!codeOk} className="brutal press px-4 font-display uppercase disabled:opacity-50"
                onClick={() => { click(); onJoin(joinCode, sanitizeName(c.names[0], "Player 2")); }}>
                Join
              </button>
            </div>
          </div>
        )}
        <button type="button" onClick={onHowTo} className="-mt-2 self-center text-sm font-bold underline underline-offset-4 press">
          New to SOS? See how to play
        </button>
      </form>
    </BrutalDialog>
  );
}
