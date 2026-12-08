"use client";
import { HugeiconsIcon } from "@hugeicons/react";
import { Cancel01Icon, SentIcon } from "@hugeicons/core-free-icons";
import { useEffect, useRef, useState } from "react";
import { CHAT_MAX } from "@/lib/online";
import type { PlayerIdx } from "@/lib/types";

export interface ChatLine { id: number; from: PlayerIdx; text: string }

interface Props {
  open: boolean;
  lines: ChatLine[];
  me: PlayerIdx;
  names: [string, string];
  /** Newest message from the friend while the panel is closed. */
  toast: ChatLine | null;
  onSend: (text: string) => boolean;
  onOpen: () => void;
  onClose: () => void;
}

// Sits above the dock (or left of it in phone landscape), never covering the HUD.
const place =
  "absolute right-3 bottom-[calc(7.5rem+env(safe-area-inset-bottom))] z-20 w-[min(22rem,calc(100vw-1.5rem))] sm:bottom-32 short:bottom-2 short:right-[calc(5.5rem+env(safe-area-inset-right))]";

export function ChatPanel({ open, lines, me, names, toast, onSend, onOpen, onClose }: Props) {
  const [text, setText] = useState("");
  const [slow, setSlow] = useState(false);
  const listRef = useRef<HTMLOListElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const l = listRef.current;
    if (l) l.scrollTop = l.scrollHeight;
  }, [lines, open]);
  useEffect(() => { if (open) inputRef.current?.focus({ preventScroll: true }); }, [open]);

  if (!open) {
    if (!toast) return null;
    return (
      <button type="button" onClick={onOpen} className={`${place} brutal press flex gap-2 p-3 text-left text-sm`} aria-label={`New message from ${names[toast.from]}. Open chat`}>
        <b className={`shrink-0 uppercase ${toast.from === 0 ? "text-p1" : "text-p2"}`}>{names[toast.from]}:</b>
        <span className="line-clamp-2 break-words">{toast.text}</span>
      </button>
    );
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    if (onSend(text)) { setText(""); setSlow(false); } else setSlow(true);
  };

  return (
    <section aria-label="Chat" className={`${place} brutal flex max-h-[50dvh] flex-col short:max-h-[calc(100dvh-1rem)]`}>
      <header className="flex items-center justify-between border-b-[3px] border-edge bg-accent px-3 py-1.5 text-on-accent">
        <h2 className="font-display text-sm uppercase">Chat</h2>
        <button type="button" onClick={onClose} aria-label="Close chat" className="press p-1">
          <HugeiconsIcon icon={Cancel01Icon} size={18} />
        </button>
      </header>
      <ol ref={listRef} aria-live="polite" className="flex min-h-24 flex-1 flex-col gap-1.5 overflow-y-auto overscroll-contain p-3 text-sm">
        {lines.length === 0 && <li className="opacity-60">Say hi! Messages go straight to your friend.</li>}
        {lines.map((l) => (
          <li key={l.id} className={`max-w-[85%] break-words border-2 border-edge px-2 py-1 ${l.from === me ? "self-end bg-paper" : "self-start"}`}>
            <b className={`mr-1 uppercase ${l.from === 0 ? "text-p1" : "text-p2"}`}>{l.from === me ? "You" : names[l.from]}:</b>
            {l.text}
          </li>
        ))}
      </ol>
      {slow && <p role="status" className="px-3 text-xs font-bold">Slow down a little, then send again.</p>}
      <form onSubmit={submit} className="flex gap-2 border-t-[3px] border-edge p-2">
        {/* 16px text stops iPhone Safari from zooming in on focus. */}
        <input
          ref={inputRef}
          aria-label="Message"
          className="brutal min-w-0 flex-1 px-2 py-1.5 text-base"
          maxLength={CHAT_MAX}
          enterKeyHint="send"
          autoComplete="off"
          placeholder="Type a message…"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <button type="submit" aria-label="Send" className="brutal press grid size-10 shrink-0 place-items-center !bg-p1 !text-on-p">
          <HugeiconsIcon icon={SentIcon} size={18} />
        </button>
      </form>
    </section>
  );
}
