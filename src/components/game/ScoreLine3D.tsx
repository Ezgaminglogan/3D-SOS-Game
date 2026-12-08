"use client";
import { useGLTF } from "@react-three/drei";
import { useLayoutEffect, useMemo, useRef } from "react";
import type { Group, Mesh } from "three";
import { slash } from "@/lib/gsapAnimations";

const URL = "/models/strike-beam.glb";

export function ScoreLine3D({ from, to, color, delay = 0 }: { from: [number, number, number]; to: [number, number, number]; color: string; delay?: number }) {
  const { scene } = useGLTF(URL, false, false);
  const geometry = useMemo(() => {
    let g: Mesh["geometry"] | undefined;
    scene.traverse((o) => { if ((o as Mesh).isMesh && !g) g = (o as Mesh).geometry; });
    return g!;
  }, [scene]);
  const ref = useRef<Group>(null);
  const dx = to[0] - from[0];
  const dz = to[2] - from[2];
  const length = Math.hypot(dx, dz) + 0.7;

  useLayoutEffect(() => {
    const tw = ref.current && slash(ref.current, length, delay);
    return () => { tw?.kill(); };
  }, [length, delay]);

  return (
    <group
      ref={ref}
      position={[(from[0] + to[0]) / 2, 0.44, (from[2] + to[2]) / 2]}
      rotation={[0, Math.atan2(-dz, dx), 0]}
      scale={[0.001, 1, 1]}
    >
      <mesh geometry={geometry} castShadow>
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.35} roughness={0.35} />
      </mesh>
    </group>
  );
}

useGLTF.preload(URL, false, false);
