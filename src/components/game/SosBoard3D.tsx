"use client";
import { useGLTF } from "@react-three/drei";
import type { ThreeEvent } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { MeshStandardMaterial, type BufferGeometry, type Group, type Material, type Mesh } from "three";
import { BOARD_SKINS } from "@/lib/boardSkins";
import { hoverPulse, shake } from "@/lib/gsapAnimations";
import type { GameState, SkinId } from "@/lib/types";
import type { Cell } from "@/hooks/useKeyboardGridNav";
import { LetterPiece3D } from "./LetterPiece3D";
import { ScoreLine3D } from "./ScoreLine3D";

const TILE_URL = "/models/board-tile.glb";
export const SPACING = 1.08;

export const cellPos = (index: number, rows: number, cols: number): [number, number, number] => {
  const r = Math.floor(index / cols);
  const c = index % cols;
  return [(c - (cols - 1) / 2) * SPACING, 0, (r - (rows - 1) / 2) * SPACING];
};

interface Props {
  state: GameState;
  skin: SkinId;
  playerColors: [string, string];
  accent: string;
  focused: Cell;
  onHover: (cell: Cell) => void;
  onCellClick: (index: number) => void;
}

function CursorFrame({ position, color }: { position: [number, number, number]; color: string }) {
  const inner = useRef<Group>(null);
  useLayoutEffect(() => {
    const tw = inner.current && hoverPulse(inner.current);
    return () => { tw?.kill(); };
  }, []);
  const bar = (p: [number, number, number], s: [number, number, number], k: string) => (
    <mesh key={k} position={p}>
      <boxGeometry args={s} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.8} toneMapped={false} />
    </mesh>
  );
  const h = SPACING / 2;
  return (
    <group position={[position[0], 0.24, position[2]]}>
      <group ref={inner}>
        {bar([0, 0, -h], [SPACING + 0.08, 0.06, 0.08], "n")}
        {bar([0, 0, h], [SPACING + 0.08, 0.06, 0.08], "s")}
        {bar([-h, 0, 0], [0.08, 0.06, SPACING], "w")}
        {bar([h, 0, 0], [0.08, 0.06, SPACING], "e")}
      </group>
    </group>
  );
}

export function SosBoard3D({ state, skin, playerColors, accent, focused, onHover, onCellClick }: Props) {
  const { scene } = useGLTF(TILE_URL, false, false);
  const { rows, cols } = state;
  const spec = BOARD_SKINS[skin];

  // board-tile.glb has two material slots: TileCenter and TileRim, each exported as its own primitive.
  const parts = useMemo(() => {
    const out: { geometry: BufferGeometry; slot: "center" | "rim" }[] = [];
    scene.traverse((o) => {
      const m = o as Mesh;
      if (m.isMesh) out.push({ geometry: m.geometry, slot: (m.material as Material).name === "TileCenter" ? "center" : "rim" });
    });
    return out;
  }, [scene]);

  const mats = useMemo(
    () => ({
      center: new MeshStandardMaterial({ color: spec.center.color, metalness: spec.center.metalness, roughness: spec.center.roughness }),
      rim: new MeshStandardMaterial({ color: spec.rim.color, metalness: spec.rim.metalness, roughness: spec.rim.roughness }),
    }),
    [spec],
  );
  useEffect(() => () => { mats.center.dispose(); mats.rim.dispose(); }, [mats]);

  // Punch the board on multi-SOS combos.
  const boardRef = useRef<Group>(null);
  const last = state.lastMove;
  useEffect(() => {
    if (last && last.scored >= 2 && boardRef.current) shake(boardRef.current, 0.06 + 0.04 * last.scored);
  }, [last]);

  const focusIndex = focused.row * cols + focused.col;
  const newLineStart = state.lines.length - (last?.scored ?? 0);

  return (
    <group ref={boardRef}>
      <mesh position={[0, -0.08, 0]} receiveShadow>
        <boxGeometry args={[cols * SPACING + 0.4, 0.16, rows * SPACING + 0.4]} />
        <meshStandardMaterial color={spec.base} roughness={0.8} />
      </mesh>

      {state.board.map((letter, i) => {
        const pos = cellPos(i, rows, cols);
        return (
          <group
            key={i}
            position={pos}
            onPointerOver={(e: ThreeEvent<PointerEvent>) => {
              e.stopPropagation();
              onHover({ row: Math.floor(i / cols), col: i % cols });
            }}
            onClick={(e: ThreeEvent<MouseEvent>) => {
              e.stopPropagation();
              onCellClick(i);
            }}
          >
            {parts.map((p, k) => (
              <mesh key={k} geometry={p.geometry} material={mats[p.slot]} receiveShadow />
            ))}
          </group>
        );
      })}

      {state.board.map((letter, i) =>
        letter ? (
          <LetterPiece3D key={`p${i}`} letter={letter} position={cellPos(i, rows, cols)} color={playerColors[state.owners[i] ?? 0]} />
        ) : null,
      )}

      {state.lines.map((line, k) => (
        <ScoreLine3D
          key={line.cells.join("-")}
          from={cellPos(line.cells[0], rows, cols)}
          to={cellPos(line.cells[2], rows, cols)}
          color={playerColors[line.owner]}
          delay={k >= newLineStart ? 0.18 + (k - newLineStart) * 0.1 : 0}
        />
      ))}

      {!state.over && <CursorFrame position={cellPos(focusIndex, rows, cols)} color={accent} />}
    </group>
  );
}

useGLTF.preload(TILE_URL, false, false);
