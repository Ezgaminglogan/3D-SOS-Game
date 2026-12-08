"use client";
import { useCallback, useEffect, useState } from "react";
import { isSkinId } from "@/lib/boardSkins";
import { readStore, writeStore } from "@/lib/storage";
import type { SkinId, Theme } from "@/lib/types";

const isTheme = (v: unknown): Theme | null => (v === "light" || v === "dark" ? v : null);

export function useBrutalistTheme() {
  const [theme, setTheme] = useState<Theme>("light");
  const [skin, setSkinState] = useState<SkinId>("graph");

  useEffect(() => {
    setTheme(readStore("sos.theme", isTheme, document.documentElement.dataset.theme === "dark" ? "dark" : "light"));
    setSkinState(readStore("sos.skin", (v) => (isSkinId(v) ? v : null), "graph"));
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((t) => {
      const next = t === "light" ? "dark" : "light";
      writeStore("sos.theme", next);
      return next;
    });
  }, []);

  const setSkin = useCallback((s: SkinId) => {
    setSkinState(s);
    writeStore("sos.skin", s);
  }, []);

  return { theme, toggleTheme, skin, setSkin };
}
