import { forwardRef, useContext, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { HKV_MOTION } from './motionConfig';
import { HKVEntranceContext, useMotionSpeed, useReducedMotion } from './motionContext';
import { cappedDpr } from './inkShapes';
import { useLatest } from './useLatest';
import InkWorker from './inkField.worker.js?worker&inline';
import { makeInkField } from './inkField';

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
 * React 化時新增：play / delay、complete() 立即完成、減少動態、完成後保留原有畫布、資源清理。
 */

const WORK_W = 480; // prototype PCW
const limit = (x, a, b) => Math.max(a, Math.min(b, x));
const smooth = (a, b, x) => { const t = limit((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// Share the pending calculation as well as its result. A worker only lives
// for the first reveal of each size and transfers the mask without copying.
const fieldCache = new Map();
function inkField(w,h) {
  const key = w+'x'+h;
  if (!fieldCache.has(key)) {
    if (fieldCache.size >= 8) fieldCache.delete(fieldCache.keys().next().value);
    const job = new Promise((resolve,reject) => {
      const worker = new InkWorker();
      const timeout = setTimeout(() => finish(null), 2500);
      function finish(field) {
        clearTimeout(timeout);
        worker.terminate();
        if (field) resolve(field);
        else reject(new Error('Ink worker unavailable'));
      }
      worker.onmessage = e => finish(e.data);
      worker.onerror = e => { e.preventDefault(); finish(null); };
      worker.onmessageerror = () => finish(null);
      worker.postMessage([w,h]);
    }).catch(() => makeInkField(w,h));
    fieldCache.set(key,job);
  }
  return fieldCache.get(key);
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
    onProgress,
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
  const [phase, setPhase] = useState('pending'); // pending | revealing | done | native
  const cbRef = useLatest(onComplete);
  const progress = useLatest(onProgress);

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
    progress.current?.(0);
    const finish = (native = false) => {
      if (cancelled || completedRef.current) return;
      completedRef.current = true;
      if (img.naturalWidth) progress.current?.(1);
      setPhase(native ? 'native' : 'done');
      cbRef.current?.();
    };

    setPhase('pending');
    const ready = img.complete && img.naturalWidth
      ? Promise.resolve()
      : (img.decode ? img.decode() : new Promise((r) => { img.onload = r; }));
    const safety = window.setTimeout(() => { if (!completedRef.current) finish(true); }, 6000 + delay);

    ready.catch(() => null).then(async () => {
      if (cancelled || completedRef.current) return;
      if (reduced) { window.clearTimeout(safety); finish(true); return; }
      const {width:w, height:h} = root.getBoundingClientRect();
      if (!w || !h || !img.naturalWidth) { finish(true); return; }
      const dpr = cappedDpr(2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      const ctx = canvas.getContext('2d');
      // prototype 工作解析度：寬 480，高按實際比例
      const PW = WORK_W;
      const PH = Math.max(1, Math.round((WORK_W * h) / w));
      const inkT = await inkField(PW, PH);
      window.clearTimeout(safety);
      if (cancelled || completedRef.current) return;
      const mask = document.createElement('canvas');
      mask.width = PW; mask.height = PH;
      const mctx = mask.getContext('2d', { willReadFrequently: true });
      const alphaFrame = mctx.createImageData(PW, PH);
      const rgba = alphaFrame.data;
      rgba.fill(255); // Only alpha changes on successive frames.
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
        progress.current?.(p);
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        if (p > 0 && p < 1) {
          const target = p * 1.35 - 0.10;
          for (let i = 0; i < inkT.length; i += 1) {
            const v = smooth(inkT[i] - 0.065, inkT[i] + 0.04, target);
            rgba[i * 4 + 3] = Math.round(v * 255);
          }
          mctx.putImageData(alphaFrame, 0, 0);
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.drawImage(img, dx, dy, dw, dh);
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          ctx.globalCompositeOperation = 'destination-in';
          ctx.drawImage(mask, 0, 0, canvas.width, canvas.height);
          ctx.globalCompositeOperation = 'source-over';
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
    }).catch(() => finish(true));

    return () => {
      cancelled = true;
      window.clearTimeout(safety);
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
        onLoad={()=>{if(completedRef.current) progress.current?.(1);}}
        style={{ objectFit: fit, ...imgStyle }}
      />
      <canvas ref={canvasRef} className="hkv-ink-img__canvas" aria-hidden="true" />
    </div>
  );
});

export default OrganicInkImageReveal;
