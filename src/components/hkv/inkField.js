const DOTS = [
  { x: 0.28, y: 0.39, delay: 0.02, weight: 0.92 },
  { x: 0.70, y: 0.55, delay: 0.16, weight: 1.04 },
  { x: 0.52, y: 0.2, delay: 0.29, weight: 0.86 },
  { x: 0.48, y: 0.78, delay: 0.40, weight: 0.86 },
  { x: 0.83, y: 0.26, delay: 0.47, weight: 0.73 },
];

const limit = (x, a, b) => Math.max(a, Math.min(b, x));
const smooth = (a, b, x) => { const t = limit((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
function hashNoise(x, y, s) {
  let h = (x * 374761393 + y * 668265263 + s * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function valueNoise(x, y, step, salt) {
  const xx = x / step; const yy = y / step;
  const ix = Math.floor(xx); const iy = Math.floor(yy);
  const fx = smooth(0, 1, xx - ix); const fy = smooth(0, 1, yy - iy);
  const a = hashNoise(ix, iy, salt); const b = hashNoise(ix + 1, iy, salt);
  const c = hashNoise(ix, iy + 1, salt); const d = hashNoise(ix + 1, iy + 1, salt);
  return (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy;
}

export function makeInkField(w,h) {
  const inkT = new Float32Array(w * h);
  for (let y = 0, i = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1, i += 1) {
      const X = x / w; const Y = y / h;
      const n1 = valueNoise(x, y, 82, 1) - 0.5;
      const n2 = valueNoise(x, y, 30, 4) - 0.5;
      const n3 = valueNoise(x, y, 11, 7) - 0.5;
      const n4 = hashNoise(x, y, 12) - 0.5;
      let low = 2;
      for (const dot of DOTS) {
        const dx = X - dot.x; const dy = Y - dot.y; const a = Math.atan2(dy, dx);
        const bend = 0.035 * Math.sin(a * 7 + 2.5 * dot.x) + 0.024 * Math.sin(a * 13 + 5 * dot.y);
        const radius = Math.sqrt(dx * dx * 1.05 + dy * dy * 1.25) / dot.weight;
        low = Math.min(low, dot.delay + radius * 0.84 + bend + n1 * 0.19 + n2 * 0.087 + n3 * 0.038 + n4 * 0.006);
      }
      inkT[i] = low;
    }
  }
  return inkT;
}
