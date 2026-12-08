import { forwardRef, useContext, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { HKV_MOTION } from './motionConfig';
import { HKVEntranceContext, useMotionSpeed, useReducedMotion } from './motionContext';
import { cappedDpr } from './inkShapes';
import { useLatest } from './useLatest';

/**
 * OrganicInkImageReveal — Organic Ink Reveal B
 *
 * 演算法移植自已批准的 HTML prototype（解碼師開場／樂群街／詩歌舞街劇情頁的
 * 「Organic ink-growth field reused from the user-approved HKVIRGO B reveal」），
 * 墨點座標、權重、噪聲尺度、閾值與 smoothstep 視窗全部沿用原值：
 *   - 5 個墨點 {x,y,delay,weight}，加上角度彎曲（7 / 13 倍頻）與 82 / 30 / 11 px 三層 value noise，
 *     預先算出每個像素「墨水到達時間」閾值場 inkT。
 *   - 每幀遮罩 alpha = smoothstep(inkT − .065, inkT + .04, p·1.35 − .10)。
 *   - 遮罩在 480px 寬的工作解析度計算後放大（與 prototype 相同），圖像本身以裝置 DPR 繪製。
 * React 化時新增：play / delay、complete() 立即完成、減少動態、完成後交回原生 <img>、資源清理。
 */

const WORK_W = 480; // prototype PCW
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

/** 閾值場只與工作尺寸有關，按尺寸快取（同一頁多次重播不必重算）。 */
const fieldCache = new Map();
function inkField(w, h) {
  const key = `${w}x${h}`;
  if (fieldCache.has(key)) return fieldCache.get(key);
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
  if (fieldCache.size > 8) fieldCache.clear();
  fieldCache.set(key, inkT);
  return inkT;
}

function fitRect(fit, iw, ih, w, h) {
  if (fit === 'fill' || !iw || !ih) return [0, 0, w, h];
  const s = fit === 'cover' ? Math.max(w / iw, h / ih) : Math.min(w / iw, h / ih);
  const dw = iw * s;
  const dh = ih * s;
  return [(w - dw) / 2, (h - dh) / 2, dw, dh];
}

const OrganicInkImageReveal = forwardRef(function OrganicInkImageReveal(
  {
    src,
    alt = '',
    className = '',
    style,
    imgStyle,
    fit = 'fill',
    play = true,
    delay = 0,
    duration = HKV_MOTION.image.duration,
    speed = 1,
    replayToken = 0,
    onComplete,
    ...rest
  },
  ref,
) {
  const reduced = useReducedMotion();
  const globalSpeed = useMotionSpeed();
  const entrance = useContext(HKVEntranceContext);
  const rootRef = useRef(null);
  const imgRef = useRef(null);
  const canvasRef = useRef(null);
  const rushRef = useRef(-1);
  const completedRef = useRef(false);
  const [phase, setPhase] = useState('pending'); // pending | revealing | settling | done
  const cbRef = useLatest(onComplete);

  useEffect(() => {
    completedRef.current = false;
    rushRef.current = -1;
    if (!play) { setPhase('pending'); return undefined; }
    const root = rootRef.current;
    const img = imgRef.current;
    const canvas = canvasRef.current;
    if (!root || !img || !canvas) return undefined;
    let cancelled = false;
    let raf = 0;
    let settleTimer = 0;

    const finish = () => {
      if (completedRef.current) return;
      completedRef.current = true;
      cbRef.current?.();
      setPhase('settling');
      settleTimer = window.setTimeout(() => { if (!cancelled) setPhase('done'); }, 160);
    };

    if (reduced) {
      setPhase('settling');
      const id = window.setTimeout(finish, 0);
      return () => { cancelled = true; window.clearTimeout(id); window.clearTimeout(settleTimer); };
    }

    setPhase('pending');
    const ready = img.complete && img.naturalWidth
      ? Promise.resolve()
      : (img.decode ? img.decode() : new Promise((r) => { img.onload = r; }));
    const safety = window.setTimeout(() => { if (!completedRef.current) finish(); }, 6000 + delay);

    ready.catch(() => null).then(() => {
      if (cancelled) return;
      window.clearTimeout(safety);
      const w = root.clientWidth;
      const h = root.clientHeight;
      if (!w || !h || !img.naturalWidth) { finish(); return; }
      const dpr = cappedDpr(2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      const ctx = canvas.getContext('2d');
      // prototype 工作解析度：寬 480，高按實際比例
      const PW = WORK_W;
      const PH = Math.max(1, Math.round((WORK_W * h) / w));
      const inkT = inkField(PW, PH);
      const mask = document.createElement('canvas');
      mask.width = PW; mask.height = PH;
      const mctx = mask.getContext('2d', { willReadFrequently: true });
      const alphaFrame = mctx.createImageData(PW, PH);
      const rgba = alphaFrame.data;
      const compos = document.createElement('canvas');
      compos.width = canvas.width; compos.height = canvas.height;
      const cctx = compos.getContext('2d');
      const [dx, dy, dw, dh] = fitRect(fit, img.naturalWidth, img.naturalHeight, w, h);
      const total = duration / (speed * globalSpeed);
      let t0 = performance.now() + delay;

      const drawFrame = (now) => {
        if (cancelled) return;
        let p = limit((now - t0) / total, 0, 1);
        if (rushRef.current >= 0) {
          if (now < t0) t0 = now;
          p = Math.max(p, limit((now - rushRef.current) / 200, 0, 1));
        }
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        if (p > 0 && p < 1) {
          const target = p * 1.35 - 0.10;
          for (let i = 0; i < inkT.length; i += 1) {
            const v = smooth(inkT[i] - 0.065, inkT[i] + 0.04, target);
            const j = i * 4;
            rgba[j] = 255; rgba[j + 1] = 255; rgba[j + 2] = 255; rgba[j + 3] = Math.round(v * 255);
          }
          mctx.putImageData(alphaFrame, 0, 0);
          cctx.setTransform(1, 0, 0, 1, 0, 0);
          cctx.globalCompositeOperation = 'source-over';
          cctx.clearRect(0, 0, compos.width, compos.height);
          cctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          cctx.drawImage(img, dx, dy, dw, dh);
          cctx.setTransform(1, 0, 0, 1, 0, 0);
          cctx.globalCompositeOperation = 'destination-in';
          cctx.imageSmoothingEnabled = true;
          cctx.drawImage(mask, 0, 0, compos.width, compos.height);
          cctx.globalCompositeOperation = 'source-over';
          ctx.drawImage(compos, 0, 0);
        } else if (p >= 1) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.drawImage(img, dx, dy, dw, dh);
          raf = 0;
          finish();
          return;
        }
        raf = requestAnimationFrame(drawFrame);
      };
      setPhase('revealing');
      raf = requestAnimationFrame(drawFrame);
    });

    return () => {
      cancelled = true;
      window.clearTimeout(safety);
      window.clearTimeout(settleTimer);
      if (raf) cancelAnimationFrame(raf);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [play, reduced, src, replayToken]);

  const complete = () => {
    if (completedRef.current) return;
    if (rushRef.current < 0) rushRef.current = performance.now();
  };

  const skipToken = entrance?.skipToken ?? 0;
  useEffect(() => {
    if (skipToken > 0) complete();
  }, [skipToken]);

  useImperativeHandle(ref, () => ({
    complete,
    get isComplete() { return completedRef.current; },
  }));

  return (
    <div ref={rootRef} className={`hkv-ink-img ${className}`} data-phase={phase} style={style} {...rest}>
      <img
        ref={imgRef}
        className="hkv-ink-img__final"
        src={src}
        alt={alt}
        draggable={false}
        style={{ objectFit: fit, ...imgStyle }}
      />
      <canvas ref={canvasRef} className="hkv-ink-img__canvas" aria-hidden="true" />
    </div>
  );
});

export default OrganicInkImageReveal;
