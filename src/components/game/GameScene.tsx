"use client";
import { Bounds, Environment, Lightformer } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { Suspense } from "react";
import { SosBoard3D } from "./SosBoard3D";
import type { ComponentProps } from "react";

type Props = ComponentProps<typeof SosBoard3D>;

export default function GameScene(props: Props) {
  const { rows, cols } = props.state;
  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      gl={{ antialias: true, alpha: true }}
      camera={{ fov: 38, position: [0, 12, 7.5], near: 0.1, far: 200 }}
      aria-label={`SOS board, ${rows} by ${cols}`}
    >
      <ambientLight intensity={0.55} />
      <directionalLight
        position={[4, 10, 6]}
        intensity={2.2}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-8}
        shadow-camera-right={8}
        shadow-camera-top={8}
        shadow-camera-bottom={-8}
      />
      {/* Local light-formers only: no remote HDRI fetch (CSP connect-src 'self'). */}
      <Environment resolution={128}>
        <Lightformer intensity={2.5} position={[0, 6, -6]} scale={[12, 3, 1]} />
        <Lightformer intensity={1.5} position={[-6, 3, 2]} rotation-y={Math.PI / 2} scale={[8, 2, 1]} />
        <Lightformer intensity={1} position={[6, 3, 2]} rotation-y={-Math.PI / 2} scale={[8, 2, 1]} />
      </Environment>
      <Suspense fallback={null}>
        {/* Re-fit the camera whenever the grid dimensions change; observe re-fits on resize. */}
        <Bounds key={`${rows}x${cols}`} fit clip observe margin={1.04} maxDuration={0.6}>
          <SosBoard3D {...props} />
        </Bounds>
      </Suspense>
    </Canvas>
  );
}
