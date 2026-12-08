"use client";
import { useGLTF } from "@react-three/drei";
import { useLayoutEffect, useMemo, useRef } from "react";
import type { Group, Mesh } from "three";
import { slamDown } from "@/lib/gsapAnimations";
import type { Letter } from "@/lib/types";

export const PIECE_REST_Y = 0.165; // top of the tile's recessed center
const URL: Record<Letter, string> = { S: "/models/letter-s.glb", O: "/models/letter-o.glb" };

export function LetterPiece3D({ letter, position, color }: { letter: Letter; position: [number, number, number]; color: string }) {
  const { scene } = useGLTF(URL[letter], false, false);
  const geometry = useMemo(() => {
    let g: Mesh["geometry"] | undefined;
    scene.traverse((o) => { if ((o as Mesh).isMesh && !g) g = (o as Mesh).geometry; });
    return g!;
  }, [scene]);
  const ref = useRef<Group>(null);

  useLayoutEffect(() => {
    const tl = ref.current && slamDown(ref.current, PIECE_REST_Y);
    return () => { tl?.kill(); };
  }, []);

  return (
    <group ref={ref} position={[position[0], PIECE_REST_Y, position[2]]}>
      <mesh geometry={geometry} castShadow receiveShadow>
        <meshStandardMaterial color={color} roughness={0.42} metalness={0.05} />
      </mesh>
    </group>
  );
}

useGLTF.preload(URL.S, false, false);
useGLTF.preload(URL.O, false, false);
