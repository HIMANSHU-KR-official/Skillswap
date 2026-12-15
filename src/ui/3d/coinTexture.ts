import * as THREE from 'three';

export interface TokenPalette {
  brass: string;
  ink: string;
  paper: string;
  surface: string;
}

export function readTokenPalette(): TokenPalette {
  if (typeof document === 'undefined') {
    return {
      brass: 'CanvasText',
      ink: 'Canvas',
      paper: 'CanvasText',
      surface: 'Canvas',
    };
  }
  const styles = getComputedStyle(document.documentElement);
  const read = (name: string, fallback: string) =>
    styles.getPropertyValue(name).trim() || fallback;

  return {
    brass: read('--brass', 'CanvasText'),
    ink: read('--ink', 'Canvas'),
    paper: read('--paper', 'CanvasText'),
    surface: read('--surface', 'Canvas'),
  };
}

export interface CoinTextureSet {
  colorMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  dispose: () => void;
}

export function createClockCoinTextures(palette: TokenPalette): CoinTextureSet {
  const size = 512;
  const cx = size / 2;
  const cy = size / 2;

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = palette.brass;
    ctx.fillRect(0, 0, size, size);

    // Outer engraved ring
    ctx.strokeStyle = palette.ink;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(cx, cy, 224, 0, Math.PI * 2);
    ctx.stroke();

    // Inner dial ring
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, 184, 0, Math.PI * 2);
    ctx.stroke();

    // 60 minute ticks and 12 bold hour ticks
    for (let i = 0; i < 60; i++) {
      const angle = (i / 60) * Math.PI * 2 - Math.PI / 2;
      const isHour = i % 5 === 0;
      const innerR = isHour ? 188 : 204;
      const outerR = 216;
      ctx.lineWidth = isHour ? 7 : 2.5;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(angle) * innerR, cy + Math.sin(angle) * innerR);
      ctx.lineTo(cx + Math.cos(angle) * outerR, cy + Math.sin(angle) * outerR);
      ctx.stroke();
    }

    // Hour hand (~10 o'clock)
    const hourAngle = (-140 * Math.PI) / 180;
    ctx.lineCap = 'round';
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(hourAngle) * 108, cy + Math.sin(hourAngle) * 108);
    ctx.stroke();

    // Minute hand (~2 o'clock)
    const minAngle = (-28 * Math.PI) / 180;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(minAngle) * 150, cy + Math.sin(minAngle) * 150);
    ctx.stroke();

    // Center hub
    ctx.fillStyle = palette.ink;
    ctx.beginPath();
    ctx.arc(cx, cy, 18, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = palette.paper;
    ctx.beginPath();
    ctx.arc(cx, cy, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  if (bCtx) {
    // Neutral mid-surface bump with engraved grooves
    bCtx.fillStyle = palette.paper;
    bCtx.fillRect(0, 0, size, size);

    bCtx.strokeStyle = palette.ink;
    bCtx.lineWidth = 12;
    bCtx.beginPath();
    bCtx.arc(cx, cy, 224, 0, Math.PI * 2);
    bCtx.stroke();

    bCtx.lineWidth = 5;
    bCtx.beginPath();
    bCtx.arc(cx, cy, 184, 0, Math.PI * 2);
    bCtx.stroke();

    for (let i = 0; i < 60; i++) {
      const angle = (i / 60) * Math.PI * 2 - Math.PI / 2;
      const isHour = i % 5 === 0;
      const innerR = isHour ? 188 : 204;
      const outerR = 216;
      bCtx.lineWidth = isHour ? 8 : 3;
      bCtx.beginPath();
      bCtx.moveTo(cx + Math.cos(angle) * innerR, cy + Math.sin(angle) * innerR);
      bCtx.lineTo(cx + Math.cos(angle) * outerR, cy + Math.sin(angle) * outerR);
      bCtx.stroke();
    }

    bCtx.lineCap = 'round';
    bCtx.lineWidth = 18;
    bCtx.beginPath();
    bCtx.moveTo(cx, cy);
    bCtx.lineTo(
      cx + Math.cos((-140 * Math.PI) / 180) * 108,
      cy + Math.sin((-140 * Math.PI) / 180) * 108,
    );
    bCtx.stroke();

    bCtx.lineWidth = 12;
    bCtx.beginPath();
    bCtx.moveTo(cx, cy);
    bCtx.lineTo(
      cx + Math.cos((-28 * Math.PI) / 180) * 150,
      cy + Math.sin((-28 * Math.PI) / 180) * 150,
    );
    bCtx.stroke();
  }

  const colorMap = new THREE.CanvasTexture(colorCanvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.anisotropy = 4;

  return {
    colorMap,
    bumpMap,
    dispose: () => {
      colorMap.dispose();
      bumpMap.dispose();
    },
  };
}
