"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { readStore, writeStore } from "@/lib/storage";

export const SFX = ["place-s", "place-o", "score-sos", "bonus-turn", "ui-click", "win-fanfare", "cursor-move"] as const;
export type SfxName = (typeof SFX)[number];

export function useSoundFx() {
  const ctx = useRef<AudioContext | null>(null);
  const buffers = useRef(new Map<SfxName, AudioBuffer>());
  const [muted, setMuted] = useState(false);
  const mutedRef = useRef(false);

  useEffect(() => {
    const m = readStore("sos.muted", (v) => (typeof v === "boolean" ? v : null), false);
    setMuted(m);
    mutedRef.current = m;
  }, []);

  // Browsers only allow audio after a gesture: create the context and decode buffers on the first one.
  const unlock = useCallback(() => {
    if (!ctx.current) {
      const ac = new AudioContext();
      ctx.current = ac;
      for (const name of SFX) {
        fetch(`/sfx/${name}.wav`)
          .then((r) => r.arrayBuffer())
          .then((b) => ac.decodeAudioData(b))
          .then((buf) => buffers.current.set(name, buf))
          .catch(() => {});
      }
    }
    if (ctx.current.state === "suspended") void ctx.current.resume();
  }, []);

  useEffect(() => {
    window.addEventListener("pointerdown", unlock, { once: true });
    window.addEventListener("keydown", unlock, { once: true });
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, [unlock]);

  const play = useCallback((name: SfxName, delay = 0) => {
    const ac = ctx.current;
    const buf = buffers.current.get(name);
    if (mutedRef.current || !ac || !buf) return;
    const src = ac.createBufferSource();
    src.buffer = buf;
    src.connect(ac.destination);
    src.start(ac.currentTime + delay);
  }, []);

  const toggleMute = useCallback(() => {
    mutedRef.current = !mutedRef.current;
    setMuted(mutedRef.current);
    writeStore("sos.muted", mutedRef.current);
  }, []);

  return { play, muted, toggleMute };
}
