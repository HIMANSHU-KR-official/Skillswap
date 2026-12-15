import { useEffect, useState } from 'react';

let cachedWebGLSupport: boolean | null = null;

export function detectWebGL(): boolean {
  if (cachedWebGLSupport !== null) {
    return cachedWebGLSupport;
  }
  if (typeof document === 'undefined') {
    cachedWebGLSupport = false;
    return false;
  }
  try {
    const canvas = document.createElement('canvas');
    const gl =
      canvas.getContext('webgl2', { failIfMajorPerformanceCaveat: true }) ??
      canvas.getContext('webgl', { failIfMajorPerformanceCaveat: true }) ??
      canvas.getContext('webgl2') ??
      canvas.getContext('webgl');
    cachedWebGLSupport = Boolean(gl);
    return cachedWebGLSupport;
  } catch {
    cachedWebGLSupport = false;
    return false;
  }
}

export function isWeakDevice(): boolean {
  if (typeof navigator === 'undefined') return true;
  const cores = navigator.hardwareConcurrency;
  if (typeof cores === 'number' && cores > 0 && cores <= 2) {
    return true;
  }
  const navWithMemory = navigator as Navigator & { deviceMemory?: number };
  if (
    typeof navWithMemory.deviceMemory === 'number' &&
    navWithMemory.deviceMemory > 0 &&
    navWithMemory.deviceMemory <= 2
  ) {
    return true;
  }
  return false;
}

export function getPrefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function useSceneEnvironment(): {
  canRender3D: boolean;
  isMobile: boolean;
  reducedMotion: boolean;
} {
  const [reducedMotion, setReducedMotion] = useState(getPrefersReducedMotion);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false,
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onMotionChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onMotionChange);

    const onResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', onResize);

    return () => {
      mq.removeEventListener('change', onMotionChange);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  const canRender3D = !reducedMotion && !isWeakDevice() && detectWebGL();

  return { canRender3D, isMobile, reducedMotion };
}
