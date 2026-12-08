"use client";
import { useCallback, useEffect, useState } from "react";
import { readStore, sanitizeName, writeStore } from "@/lib/storage";
import type { PlayerIdx, PlayerProfile } from "@/lib/types";

const KEY = "sos.players";
const MAX_PROFILES = 50;
const count = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0);

function validate(v: unknown): PlayerProfile[] | null {
  if (!Array.isArray(v)) return null;
  return v
    .slice(0, MAX_PROFILES)
    .map((p) => ({
      name: sanitizeName(p?.name),
      wins: count(p?.wins),
      losses: count(p?.losses),
      draws: count(p?.draws),
      sos: count(p?.sos),
    }))
    .filter((p) => p.name);
}

export const isCpuName = (n: string) => n.startsWith("CPU (");

export function usePlayerStorage() {
  const [profiles, setProfiles] = useState<PlayerProfile[]>([]);

  useEffect(() => setProfiles(readStore(KEY, validate, [])), []);

  /** Records a finished game for both human players (CPU is not saved). */
  const recordGame = useCallback((names: [string, string], scores: [number, number], winner: PlayerIdx | null) => {
    setProfiles((prev) => {
      const next = prev.map((p) => ({ ...p }));
      names.forEach((raw, i) => {
        const name = sanitizeName(raw);
        if (!name || isCpuName(name)) return;
        let p = next.find((x) => x.name.toLowerCase() === name.toLowerCase());
        if (!p) {
          p = { name, wins: 0, losses: 0, draws: 0, sos: 0 };
          next.push(p);
        }
        if (winner === null) p.draws++;
        else if (winner === i) p.wins++;
        else p.losses++;
        p.sos += scores[i];
      });
      next.sort((a, b) => b.wins - a.wins || b.sos - a.sos);
      const trimmed = next.slice(0, MAX_PROFILES);
      writeStore(KEY, trimmed);
      return trimmed;
    });
  }, []);

  const removeProfile = useCallback((name: string) => {
    setProfiles((prev) => {
      const next = prev.filter((p) => p.name !== name);
      writeStore(KEY, next);
      return next;
    });
  }, []);

  return { profiles, recordGame, removeProfile };
}
