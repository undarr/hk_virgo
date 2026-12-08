// 墨跡形狀工具：可重現的偽隨機數與有機輪廓路徑。
// 文字 Ink Bleed 與圖片 Organic Ink Reveal 共用，保證同一種「墨滲入紙」的語言。

/** mulberry32：以 seed 產生可重現的 0–1 隨機數 */
export function makeRng(seed = 1) {
  let a = seed >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const easeOutCubic = (t) => 1 - (1 - t) ** 3;
export const easeInOutSine = (t) => -(Math.cos(Math.PI * t) - 1) / 2;
export const easeOutQuad = (t) => 1 - (1 - t) * (1 - t);

/**
 * 預先產生一個墨點的輪廓參數（相位、抖動），之後每幀只按半徑與時間計算，
 * 避免每幀重新隨機導致邊緣閃爍。
 */
export function makeBlobShape(rng, vertices = 14, roughness = 0.3) {
  const jitter = [];
  for (let i = 0; i < vertices; i += 1) jitter.push(rng() * 2 - 1);
  return {
    vertices,
    roughness,
    jitter,
    ph1: rng() * Math.PI * 2,
    ph2: rng() * Math.PI * 2,
    rot: rng() * Math.PI * 2,
  };
}

/**
 * 把一個不規則墨點加入目前路徑（作為子路徑）。多個墨點以 nonzero 規則合併，
 * 形成自然交融的墨跡；以中點二次曲線連接，避免多邊形硬角。
 * wobble 隨時間微動，模擬墨水仍在滲開。
 */
export function addBlobPath(ctx, cx, cy, radius, shape, time = 0) {
  if (radius <= 0.2) return;
  const { vertices, roughness, jitter, ph1, ph2, rot } = shape;
  const pts = [];
  const wob = time * 0.0011;
  for (let i = 0; i < vertices; i += 1) {
    const a = rot + (i / vertices) * Math.PI * 2;
    const n =
      Math.sin(a * 3 + ph1 + wob) * 0.5 +
      Math.sin(a * 5 + ph2 - wob * 0.7) * 0.28 +
      jitter[i] * 0.42;
    const r = radius * (1 + roughness * n);
    pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  const last = pts[pts.length - 1];
  const first = pts[0];
  ctx.moveTo((last[0] + first[0]) / 2, (last[1] + first[1]) / 2);
  for (let i = 0; i < pts.length; i += 1) {
    const p = pts[i];
    const n = pts[(i + 1) % pts.length];
    ctx.quadraticCurveTo(p[0], p[1], (p[0] + n[0]) / 2, (p[1] + n[1]) / 2);
  }
  ctx.closePath();
}

/** 是否支援 Canvas 2D filter（iOS Safari 18 之前不支援；不支援時以低解析度遮罩放大取得柔邊） */
export function canvasFilterSupported() {
  try {
    const c = document.createElement('canvas').getContext('2d');
    return !!c && typeof c.filter === 'string';
  } catch {
    return false;
  }
}

export function cappedDpr(max = 2) {
  return Math.min(max, Math.max(1, window.devicePixelRatio || 1));
}
