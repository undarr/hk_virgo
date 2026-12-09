// 墨跡共用工具：可重現的偽隨機數、雜湊、DPR 上限。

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
export function cappedDpr(max = 2) {
  return Math.min(max, Math.max(1, window.devicePixelRatio || 1));
}
