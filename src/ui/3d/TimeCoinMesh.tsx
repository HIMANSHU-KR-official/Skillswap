import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { CoinTextureSet } from './coinTexture';

export interface TimeCoinProps {
  position: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
  floatSpeed?: number;
  floatPhase?: number;
  spinSpeed?: number;
  textures: CoinTextureSet;
  brassColor: string;
  parallaxStrength?: number;
  impulse?: number;
}

export function TimeCoinMesh({
  position,
  rotation = [Math.PI / 2, 0, 0],
  scale = 1,
  floatSpeed = 0.9,
  floatPhase = 0,
  spinSpeed = 0.25,
  textures,
  brassColor,
  parallaxStrength = 0.06,
  impulse = 0,
}: TimeCoinProps) {
  const groupRef = useRef<THREE.Group>(null);
  const spinOffsetRef = useRef(0);
  const lastImpulseRef = useRef(impulse);
  const burstRef = useRef(0);

  if (impulse !== lastImpulseRef.current) {
    lastImpulseRef.current = impulse;
    burstRef.current = 1;
  }

  const materials = useMemo(() => {
    const rim = new THREE.MeshStandardMaterial({
      color: brassColor,
      metalness: 0.9,
      roughness: 0.25,
    });
    const face = new THREE.MeshStandardMaterial({
      color: brassColor,
      map: textures.colorMap,
      bumpMap: textures.bumpMap,
      bumpScale: 0.028,
      metalness: 0.76,
      roughness: 0.28,
    });
    return { rim, face, array: [rim, face, face] };
  }, [brassColor, textures]);

  useEffect(() => {
    return () => {
      materials.rim.dispose();
      materials.face.dispose();
    };
  }, [materials]);

  useFrame((state, delta) => {
    const group = groupRef.current;
    if (!group) return;

    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;

    if (burstRef.current > 0.001) {
      burstRef.current = Math.max(0, burstRef.current - dt * 2.2);
      spinOffsetRef.current += dt * 7.5 * burstRef.current;
    }

    const pointerX = state.pointer.x * parallaxStrength;
    const pointerY = state.pointer.y * parallaxStrength;

    group.position.x = position[0];
    group.position.y = position[1] + Math.sin(t * floatSpeed + floatPhase) * 0.12;
    group.position.z = position[2];

    const targetScale = scale * (1 + burstRef.current * 0.14);
    group.scale.setScalar(targetScale);

    group.rotation.x = rotation[0] + pointerY;
    group.rotation.y =
      rotation[1] + Math.sin(t * 0.45 + floatPhase) * 0.18 + pointerX;
    group.rotation.z =
      rotation[2] + t * spinSpeed + spinOffsetRef.current;
  });

  return (
    <group ref={groupRef} position={position} rotation={rotation} scale={scale}>
      <mesh material={materials.array} castShadow={false} receiveShadow={false}>
        <cylinderGeometry args={[1, 1, 0.18, 64]} />
      </mesh>
    </group>
  );
}
