import type { SkinId, Theme } from "./types.ts";

export interface SurfaceSpec { color: string; metalness: number; roughness: number }
export interface BoardSkin {
  id: SkinId;
  label: string;
  /** Recessed tile center (material slot "TileCenter" in board-tile.glb). */
  center: SurfaceSpec;
  /** Tile rim/frame (material slot "TileRim"). */
  rim: SurfaceSpec;
  /** Ground plate under the grid. */
  base: string;
  /** Swatch colors for the UI chip. */
  swatch: [string, string];
}

export const BOARD_SKINS: Record<SkinId, BoardSkin> = {
  graph: {
    id: "graph",
    label: "Graph Paper Classic",
    center: { color: "#F7F3E8", metalness: 0, roughness: 0.95 },
    rim: { color: "#1A1A1A", metalness: 0, roughness: 0.8 },
    base: "#FACC15",
    swatch: ["#F7F3E8", "#1A1A1A"],
  },
  jeepney: {
    id: "jeepney",
    label: "Jeepney Chrome",
    center: { color: "#D9DEE5", metalness: 0.95, roughness: 0.28 },
    rim: { color: "#E11D48", metalness: 0.6, roughness: 0.35 },
    base: "#1D4ED8",
    swatch: ["#D9DEE5", "#E11D48"],
  },
  hazard: {
    id: "hazard",
    label: "Cyber Hazard Concrete",
    center: { color: "#8A8A85", metalness: 0, roughness: 1 },
    rim: { color: "#FACC15", metalness: 0.1, roughness: 0.7 },
    base: "#111111",
    swatch: ["#8A8A85", "#FACC15"],
  },
  gameboy: {
    id: "gameboy",
    label: "Game Boy Olive",
    center: { color: "#9BBC0F", metalness: 0, roughness: 0.85 },
    rim: { color: "#306230", metalness: 0, roughness: 0.6 },
    base: "#0F380F",
    swatch: ["#9BBC0F", "#306230"],
  },
};

export const SKIN_IDS = Object.keys(BOARD_SKINS) as SkinId[];
export const isSkinId = (v: unknown): v is SkinId => typeof v === "string" && v in BOARD_SKINS;

export const THEME_COLORS: Record<Theme, { bg: string; ink: string; p: [string, string]; accent: string }> = {
  light: { bg: "#F4F1EA", ink: "#111111", p: ["#2563EB", "#EF4444"], accent: "#FACC15" },
  dark: { bg: "#0D0D0D", ink: "#FFFFFF", p: ["#00F0FF", "#FF2A85"], accent: "#FACC15" },
};
