"use client";
import { HugeiconsIcon } from "@hugeicons/react";
import { BubbleChatIcon, RefreshIcon, Settings02Icon, VolumeHighIcon, VolumeMute01Icon } from "@hugeicons/core-free-icons";
import type { Letter } from "@/lib/types";

interface Props {
  letter: Letter;
  onLetter: (l: Letter) => void;
  muted: boolean;
  onToggleMute: () => void;
  onRestart: () => void;
  onSetup: () => void;
  disabled: boolean;
  /** Online only: opens chat; unread count shows as a badge. */
  onChat?: () => void;
  unread?: number;
}

export function LetterSelector({ letter, onLetter, muted, onToggleMute, onRestart, onSetup, disabled, onChat, unread = 0 }: Props) {
  const icon = "brutal press grid size-11 place-items-center short:size-10";
  return (
    <nav aria-label="Game controls" className="absolute inset-x-0 bottom-0 z-10 flex flex-col items-center gap-2 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:p-4 short:inset-x-auto short:top-0 short:right-0 short:justify-center short:p-2 short:pr-[max(0.5rem,env(safe-area-inset-right))]">
      <div className="brutal flex items-center gap-2 p-2 sm:gap-3 short:flex-col short:gap-2 short:p-1.5">
        <div role="radiogroup" aria-label="Letter to place" className="flex gap-2 short:flex-col">
          {(["S", "O"] as Letter[]).map((l) => (
            <button
              key={l}
              type="button"
              role="radio"
              aria-checked={letter === l}
              disabled={disabled}
              onClick={() => onLetter(l)}
              className={`brutal press size-14 font-display text-3xl sm:size-16 sm:text-4xl short:!size-12 short:!text-3xl ${letter === l ? "!bg-accent !text-on-accent" : ""}`}
            >
              {l}
            </button>
          ))}
        </div>
        <span className="mx-1 h-10 w-[3px] bg-edge short:mx-0 short:h-[3px] short:w-10" aria-hidden />
        {onChat && (
          <button type="button" className={`${icon} relative`} onClick={onChat} aria-label={unread ? `Chat, ${unread} new` : "Chat"}>
            <HugeiconsIcon icon={BubbleChatIcon} size={22} />
            {unread > 0 && (
              <span aria-hidden className="absolute -top-2 -right-2 grid min-w-5 place-items-center border-2 border-edge bg-p2 px-1 text-[11px] font-bold text-on-p">
                {unread > 9 ? "9+" : unread}
              </span>
            )}
          </button>
        )}
        <button type="button" className={icon} onClick={onToggleMute} aria-label={muted ? "Unmute sound" : "Mute sound"} aria-pressed={muted}>
          <HugeiconsIcon icon={muted ? VolumeMute01Icon : VolumeHighIcon} size={22} />
        </button>
        <button type="button" className={icon} onClick={onRestart} aria-label="Restart game">
          <HugeiconsIcon icon={RefreshIcon} size={22} />
        </button>
        <button type="button" className={icon} onClick={onSetup} aria-label="New game setup">
          <HugeiconsIcon icon={Settings02Icon} size={22} />
        </button>
      </div>
      <p className="hidden bg-paper px-2 text-[11px] font-bold uppercase tracking-wider opacity-70 sm:block short:!hidden">
        Arrows/WAD: move • S/O or Q/E: letter • Enter/Space: place
      </p>
    </nav>
  );
}
