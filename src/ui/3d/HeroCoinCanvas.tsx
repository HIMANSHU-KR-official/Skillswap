import { Environment, Lightformer } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { createClockCoinTextures, readTokenPalette } from './coinTexture';
import { TimeCoinMesh } from './TimeCoinMesh';
import { useVisibilityPause } from './useVisibilityPause';

interface HeroCoinCanvasProps {
  isMobile: boolean;
}

interface CoinLayout {
  position: [number, number, number];
  rotation: [number, number, number];
  scale: number;
  floatSpeed: number;
  floatPhase: number;
  spinSpeed: number;
}

const DESKTOP_COINS: readonly CoinLayout[] = [
  {
    position: [1.65, 0.15, 0.4],
    rotation: [Math.PI / 2 - 0.18, -0.32, 0.15],
    scale: 1.45,
    floatSpeed: 0.75,
    floatPhase: 0,
    spinSpeed: 0.22,
  },
  {
    position: [3.25, 1.35, -1.0],
    rotation: [Math.PI / 2 + 0.22, -0.45, -0.3],
    scale: 0.88,
    floatSpeed: 0.95,
    floatPhase: 1.4,
    spinSpeed: -0.18,
  },
  {
    position: [3.4, -1.25, -0.7],
    rotation: [Math.PI / 2 - 0.25, 0.28, 0.4],
    scale: 0.96,
    floatSpeed: 0.85,
    floatPhase: 2.6,
    spinSpeed: 0.16,
  },
  {
    position: [0.25, -1.6, -1.4],
    rotation: [Math.PI / 2 + 0.12, -0.22, -0.2],
    scale: 0.72,
    floatSpeed: 1.05,
    floatPhase: 3.9,
    spinSpeed: -0.2,
  },
  {
    position: [0.5, 1.85, -1.8],
    rotation: [Math.PI / 2 - 0.15, 0.24, 0.25],
    scale: 0.65,
    floatSpeed: 0.9,
    floatPhase: 5.1,
    spinSpeed: 0.14,
  },
];

// Mobile simplifies to 2 coins max, framed cleanly outside the text column
const MOBILE_COINS: readonly CoinLayout[] = [
  {
    position: [0.95, -1.45, -0.3],
    rotation: [Math.PI / 2 - 0.16, -0.24, 0.1],
    scale: 1.0,
    floatSpeed: 0.8,
    floatPhase: 0,
    spinSpeed: 0.2,
  },
  {
    position: [1.25, 1.55, -1.1],
    rotation: [Math.PI / 2 + 0.18, -0.2, -0.15],
    scale: 0.65,
    floatSpeed: 0.95,
    floatPhase: 1.7,
    spinSpeed: -0.16,
  },
];

export default function HeroCoinCanvas({ isMobile }: HeroCoinCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const active = useVisibilityPause(containerRef);

  const palette = useMemo(() => readTokenPalette(), []);
  const textures = useMemo(() => createClockCoinTextures(palette), [palette]);

  useEffect(() => {
    return () => textures.dispose();
  }, [textures]);

  const coins = isMobile ? MOBILE_COINS : DESKTOP_COINS;

  return (
    <div ref={containerRef} className="hero-canvas-host" aria-hidden="true">
      <Canvas
        dpr={[1, 1.5]}
        frameloop={active ? 'always' : 'never'}
        camera={{ position: [0, 0, 6.2], fov: 42 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      >
        <ambientLight intensity={0.35} color={palette.paper} />
        <directionalLight
          position={[-3, 3, 4]}
          intensity={1.7}
          color={palette.brass}
        />

        <Environment resolution={128}>
          <Lightformer
            form="rect"
            intensity={2.2}
            color={palette.paper}
            position={[0, 1, 6]}
            scale={[7, 4, 1]}
          />
          <Lightformer
            form="rect"
            intensity={2.8}
            color={palette.paper}
            position={[4, 5, 4]}
            rotation={[0, -Math.PI / 4, 0]}
            scale={[6, 2, 1]}
          />
          <Lightformer
            form="rect"
            intensity={1.8}
            color={palette.brass}
            position={[-5, -2, 3]}
            rotation={[0, Math.PI / 3, 0]}
            scale={[5, 3, 1]}
          />
          <Lightformer
            form="ring"
            intensity={1.4}
            color={palette.paper}
            position={[0, 4, -4]}
            rotation={[Math.PI / 2, 0, 0]}
            scale={[6, 6, 1]}
          />
        </Environment>

        {coins.map((coin, index) => (
          <TimeCoinMesh
            key={index}
            position={coin.position}
            rotation={coin.rotation}
            scale={coin.scale}
            floatSpeed={coin.floatSpeed}
            floatPhase={coin.floatPhase}
            spinSpeed={coin.spinSpeed}
            textures={textures}
            brassColor={palette.brass}
            parallaxStrength={isMobile ? 0.03 : 0.065}
          />
        ))}
      </Canvas>
    </div>
  );
}
