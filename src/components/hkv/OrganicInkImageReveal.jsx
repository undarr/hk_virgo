import { forwardRef, useContext, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { HKV_MOTION } from './motionConfig';
import { HKVEntranceContext, useMotionSpeed, useReducedMotion } from './motionContext';
import {
  addBlobPath, cappedDpr, canvasFilterSupported, clamp01, easeOutCubic, easeInOutSine,
  hashString, makeBlobShape, makeRng,
} from './inkShapes';
import { useLatest } from './useLatest';

/**
 * OrganicInkImageReveal — Organic Ink Reveal B
 *
 * 多個不規則小墨點先後落下 → 向外有機擴散，伸出分枝互相交融 → 圖像透過墨跡遮罩浮現。
 * 前緣有一圈較深的濕墨，圖像緊隨其後；最後交回原生 <img>，確保畫面完全清晰穩定。
 * 遮罩以半解析度繪製再放大，加上多層半徑累積，取得柔和不生硬的邊緣（無 filter 也可用）。
 */

function buildSeeds(rng, w, h, cfg) {
  const cols = 3;
  const rows = Math.max(2, Math.round((h / w) * cols));
  const cw = w / cols;
  const ch = h / rows;
  const diag = Math.hypot(cw, ch);
  const seeds = [];
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const x = (c + 0.2 + rng() * 0.6) * cw;
      const y = (r + 0.2 + rng() * 0.6) * ch;
      // 由中心附近先落墨，越外圍越晚（帶隨機性，不形成規則同心圓）
      const dist = Math.hypot(x / w - 0.5, y / h - 0.5) / 0.71;
      const start = clamp01(dist * 0.55 + rng() * 0.45) * cfg.seedStagger;
      const tendrils = [];
      for (let k = 0; k < cfg.tendrils; k += 1) {
        tendrils.push({
          angle: rng() * Math.PI * 2,
          curve: (rng() - 0.5) * 1.2,
          length: diag * (0.55 + rng() * 0.55),
          width: diag * (0.12 + rng() * 0.08),
          shapes: [0, 1, 2, 3, 4, 5].map(() => makeBlobShape(rng, 10, 0.38)),
          delay: 0.05 + rng() * 0.2,
        });
      }
      const specks = [];
      for (let k = 0; k < 5; k += 1) {
        const a = rng() * Math.PI * 2;
        specks.push({ a, d: diag * (0.45 + rng() * 0.6), r: diag * (0.02 + rng() * 0.035), at: 0.12 + rng() * 0.35, shape: makeBlobShape(rng, 8, 0.3) });
      }
      seeds.push({ x, y, start, maxR: diag * (0.58 + rng() * 0.16), shape: makeBlobShape(rng, 18, 0.32), tendrils, specks });
    }
  }
  return seeds;
}

/** 將所有墨點（主體、分枝、墨滴）加入同一路徑。scale > 1 用於前緣濕墨。 */
function addInkPath(ctx, seeds, p, t, scale, k) {
  const grow = 0.5; // 單一墨點擴散佔總時長比例
  for (const s of seeds) {
    const sp = clamp01((p - s.start) / grow);
    if (sp <= 0) continue;
    // 前段緩慢滲開、後段加速交融（避免一開始就鋪滿、後半段停滯）
    const e = easeInOutSine(sp) * 0.6 + easeOutCubic(sp) * 0.4;
    addBlobPath(ctx, s.x * k, s.y * k, s.maxR * e * scale * k, s.shape, t);
    for (const td of s.tendrils) {
      const tp = clamp01((sp - td.delay) / (1 - td.delay));
      if (tp <= 0) continue;
      const reach = easeOutCubic(tp) * td.length;
      for (let i = 0; i < td.shapes.length; i += 1) {
        const f = (i + 1) / td.shapes.length;
        const dist = reach * f;
        const ang = td.angle + td.curve * f;
        const r = td.width * (1 - f * 0.65) * scale * Math.min(1, tp * 2.2);
        addBlobPath(ctx, (s.x + Math.cos(ang) * dist) * k, (s.y + Math.sin(ang) * dist) * k, r * k, td.shapes[i], t);
      }
    }
    for (const sk of s.specks) {
      const kp = clamp01((sp - sk.at) / 0.25);
      if (kp <= 0) continue;
      addBlobPath(ctx, (s.x + Math.cos(sk.a) * sk.d) * k, (s.y + Math.sin(sk.a) * sk.d) * k, sk.r * easeOutCubic(kp) * scale * k * 1.6, sk.shape, t);
    }
  }
}

const TAIL_START = 0.58;
const TAIL_END = 0.9;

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
    inkColor = HKV_MOTION.image.inkColor,
    seed,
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
    const ready = img.complete && img.naturalWidth ? Promise.resolve() : (img.decode ? img.decode() : new Promise((r) => { img.onload = r; }));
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
      // 圖像緩衝與半解析度遮罩
      const imgBuf = document.createElement('canvas');
      imgBuf.width = canvas.width; imgBuf.height = canvas.height;
      const ictx = imgBuf.getContext('2d');
      // 濕墨緩衝：墨跡只落在圖像本身的不透明範圍內，不會被畫布邊界切出矩形硬邊
      const inkBuf = document.createElement('canvas');
      inkBuf.width = canvas.width; inkBuf.height = canvas.height;
      const kctx = inkBuf.getContext('2d');
      const mk = 0.5;
      const mask = document.createElement('canvas');
      mask.width = Math.max(1, Math.round(w * dpr * mk));
      mask.height = Math.max(1, Math.round(h * dpr * mk));
      const mctx = mask.getContext('2d');
      const useFilter = canvasFilterSupported();
      const rng = makeRng(seed ?? hashString(String(src)));
      const seeds = buildSeeds(rng, w, h, HKV_MOTION.image);
      const [dx, dy, dw, dh] = fitRect(fit, img.naturalWidth, img.naturalHeight, w, h);
      const total = duration / (speed * globalSpeed);
      let t0 = performance.now() + delay;

      const drawFrame = (now) => {
        if (cancelled) return;
        let p = clamp01((now - t0) / total);
        if (rushRef.current >= 0) {
          if (now < t0) t0 = now;
          p = Math.max(p, clamp01((now - rushRef.current) / 220));
        }
        const t = now - t0;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        if (p > 0) {
          // 1. 前緣濕墨（略大、略早），以圖像 alpha 裁切
          kctx.setTransform(1, 0, 0, 1, 0, 0);
          kctx.globalCompositeOperation = 'source-over';
          kctx.clearRect(0, 0, inkBuf.width, inkBuf.height);
          kctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          kctx.fillStyle = inkColor;
          kctx.beginPath();
          addInkPath(kctx, seeds, Math.min(1, p * 1.03 + 0.01), t, 1.07, 1);
          kctx.fill();
          kctx.globalCompositeOperation = 'destination-in';
          kctx.drawImage(img, dx, dy, dw, dh);
          kctx.globalCompositeOperation = 'source-over';
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          ctx.globalAlpha = clamp01((1 - p) * 2.2);
          ctx.drawImage(inkBuf, 0, 0);
          ctx.globalAlpha = 1;
          // 2. 柔邊遮罩：多層半徑累積 + 半解析度放大
          const mScale = dpr * mk;
          mctx.setTransform(1, 0, 0, 1, 0, 0);
          mctx.clearRect(0, 0, mask.width, mask.height);
          if (useFilter) mctx.filter = `blur(${Math.max(1, 2.2 * mScale)}px)`;
          mctx.fillStyle = '#000';
          [[1.0, 0.35], [0.94, 0.5], [0.88, 1]].forEach(([sc, a]) => {
            mctx.globalAlpha = a;
            mctx.beginPath();
            addInkPath(mctx, seeds, p, t, sc, mScale);
            mctx.fill();
          });
          mctx.globalAlpha = 1;
          if (useFilter) mctx.filter = 'none';
          // 3. 圖像透過遮罩浮現
          ictx.setTransform(1, 0, 0, 1, 0, 0);
          ictx.globalCompositeOperation = 'source-over';
          ictx.clearRect(0, 0, imgBuf.width, imgBuf.height);
          ictx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ictx.drawImage(img, dx, dy, dw, dh);
          ictx.setTransform(1, 0, 0, 1, 0, 0);
          ictx.globalCompositeOperation = 'destination-in';
          ictx.imageSmoothingEnabled = true;
          ictx.drawImage(mask, 0, 0, imgBuf.width, imgBuf.height);
          ictx.globalCompositeOperation = 'source-over';
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          ctx.drawImage(imgBuf, 0, 0);
          // 4. 收尾：完整圖像平滑覆蓋，確保無殘留缺口
          // 墨跡在約 60% 時已大致鋪開；之後以完整圖像平滑收尾，避免後段停滯
          const tail = clamp01((p - TAIL_START) / (TAIL_END - TAIL_START));
          if (tail > 0) {
            ctx.globalAlpha = easeInOutSine(tail);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.drawImage(img, dx, dy, dw, dh);
            ctx.globalAlpha = 1;
          }
        }
        if (p >= TAIL_END) { raf = 0; finish(); return; }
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
