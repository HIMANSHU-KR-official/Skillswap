import { Environment, Lightformer } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { createClockCoinTextures, readTokenPalette } from './coinTexture';
import { TimeCoinMesh } from './TimeCoinMesh';
import { useVisibilityPause } from './useVisibilityPause';

interface WalletCoinCanvasProps {
  balance: number;
}

export default function WalletCoinCanvas({ balance }: WalletCoinCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const active = useVisibilityPause(containerRef);

  const palette = useMemo(() => readTokenPalette(), []);
  const textures = useMemo(() => createClockCoinTextures(palette), [palette]);

  useEffect(() => {
    return () => textures.dispose();
  }, [textures]);

  return (
    <div ref={containerRef} className="wallet-coin-canvas" aria-hidden="true">
      <Canvas
        dpr={[1, 1.5]}
        frameloop={active ? 'always' : 'never'}
        camera={{ position: [0, 0, 3.4], fov: 40 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      >
        <ambientLight intensity={0.42} color={palette.paper} />
        <directionalLight
          position={[-2, 3, 4]}
          intensity={1.8}
          color={palette.brass}
        />

        <Environment resolution={128}>
          <Lightformer
            form="rect"
            intensity={2.4}
            color={palette.paper}
            position={[0, 1, 5]}
            scale={[6, 4, 1]}
          />
          <Lightformer
            form="rect"
            intensity={2.6}
            color={palette.paper}
            position={[3, 4, 4]}
            rotation={[0, -Math.PI / 4, 0]}
            scale={[5, 2, 1]}
          />
          <Lightformer
            form="rect"
            intensity={1.5}
            color={palette.brass}
            position={[-4, -2, 2]}
            rotation={[0, Math.PI / 3, 0]}
            scale={[4, 2.5, 1]}
          />
        </Environment>

        <TimeCoinMesh
          position={[0, 0, 0]}
          rotation={[Math.PI / 2 - 0.14, -0.2, 0.1]}
          scale={1.08}
          floatSpeed={1.1}
          floatPhase={0.3}
          spinSpeed={0.3}
          textures={textures}
          brassColor={palette.brass}
          parallaxStrength={0.05}
          impulse={balance}
        />
      </Canvas>
    </div>
  );
}
