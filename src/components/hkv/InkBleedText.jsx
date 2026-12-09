import {
  forwardRef,
  useContext,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { HKV_MOTION } from './motionConfig';
import { HKVEntranceContext, useMotionSpeed, useReducedMotion } from './motionContext';
import { cappedDpr, clamp01, hashString, makeRng } from './inkShapes';
import { useLatest } from './useLatest';

/**
 * InkBleedText — Decoder Ink Bleed v3
 *
 * 原理：真實 DOM 文字負責排版（字型、字距、行距、換行完全沿用原樣式），
 * 動畫期間 DOM 文字透明但保留在無障礙樹中；Canvas 依每個字在 DOM 中的實際位置，
 * 以「不規則墨點遮罩 + 暈染光暈 + 細小墨滴」逐字滲出。全部成形後交回 DOM 文字，
 * 最終畫面是瀏覽器原生渲染的清晰文字。
 *
 * 每一行使用一個小 Canvas（隨內容捲動、避免長篇文字產生超大 Canvas）。
 * 計時不依賴 animationend；complete() 會在 rushDuration 內把餘下文字收墨成形。
 */

function waitFonts(el, timeoutMs = 1500) {
  if (!document.fonts) return Promise.resolve();
  const cs = getComputedStyle(el);
  const first = el.querySelector('*') || el;
  const fcs = getComputedStyle(first);
  const fonts = new Set([
    `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`,
    `${fcs.fontStyle} ${fcs.fontWeight} ${fcs.fontSize} ${fcs.fontFamily}`,
  ]);
  const sample = (el.textContent || '').slice(0, 64) || '永';
  const loads = [...fonts].map((f) => document.fonts.load(f, sample).catch(() => null));
  return Promise.race([
    Promise.all(loads).then(() => document.fonts.ready),
    new Promise((r) => setTimeout(r, timeoutMs)),
  ]);
}

function createInkEngine({ root, text, layer, opts, getScroller, onDone }) {
  const dpr = cappedDpr(3); // 行 Canvas 很小，使用裝置真實 DPR（最高 3）避免重新取樣變糊
  let lines = [];
  let raf = 0;
  let t0 = 0;
  let rushAt = -1;
  let destroyed = false;
  let finished = false;
  let rootTopInScroller = 0;
  let rootW = 1;
  let origin = { x: 0, y: 0, snap: false };
  // 把座標對齊到裝置像素格線：Canvas 若放在小數像素位置會被重新取樣（變糊、偏移）
  const snapX = (v) => (origin.snap ? Math.round((origin.x + v) * dpr) / dpr - origin.x : v);
  const snapY = (v) => (origin.snap ? Math.round((origin.y + v) * dpr) / dpr - origin.y : v);
  let lastUserScroll = -Infinity;
  const scroller = getScroller?.();
  const markUser = () => { lastUserScroll = performance.now(); };
  if (scroller) {
    scroller.addEventListener('touchstart', markUser, { passive: true });
    scroller.addEventListener('wheel', markUser, { passive: true });
    scroller.addEventListener('pointerdown', markUser, { passive: true });
  }

  const sp = opts.speed > 0 ? opts.speed : 1;
  const lineDur = opts.lineDuration / sp;
  const lineStagger = opts.lineStagger / sp;
  const pause = opts.paragraphPause / sp;
  const lead = opts.startDelay / sp;

  function measureChars() {
    const rootRect = root.getBoundingClientRect();
    const scale = root.offsetWidth ? rootRect.width / root.offsetWidth : 1;
    origin = { x: rootRect.left, y: rootRect.top, snap: Math.abs(scale - 1) < 0.001 };
    rootW = Math.max(1, root.clientWidth);
    const offX = root.scrollLeft - root.clientLeft;
    const offY = root.scrollTop - root.clientTop;
    const out = [];
    const styleCache = new Map();
    const probe = document.createElement('canvas').getContext('2d');
    const walker = document.createTreeWalker(text, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    let node = walker.nextNode();
    while (node) {
      const el = node.parentElement;
      let st = styleCache.get(el);
      if (!st) {
        const cs = getComputedStyle(el);
        st = {
          font: `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`,
          color: cs.color,
          size: parseFloat(cs.fontSize) || 16,
        };
        probe.font = st.font;
        const m = probe.measureText('永');
        st.asc = m.fontBoundingBoxAscent ?? st.size * 0.88;
        st.desc = m.fontBoundingBoxDescent ?? st.size * 0.12;
        styleCache.set(el, st);
      }
      const s = node.data;
      let i = 0;
      while (i < s.length) {
        const cp = s.codePointAt(i);
        const len = cp > 0xffff ? 2 : 1;
        const ch = s.slice(i, i + len);
        if (!/\s/.test(ch)) {
          range.setStart(node, i);
          range.setEnd(node, i + len);
          const rects = range.getClientRects();
          let r = null;
          for (let k = 0; k < rects.length; k += 1) {
            if (rects[k].width > 0 && rects[k].height > 0) { r = rects[k]; break; }
          }
          if (r) {
            const x = (r.left - rootRect.left) / scale + offX;
            const y = (r.top - rootRect.top) / scale + offY;
            const w = r.width / scale;
            const h = r.height / scale;
            out.push({ ch, st, x, y, w, h, base: y + (h + st.asc - st.desc) / 2 });
          }
        }
        i += len;
      }
      node = walker.nextNode();
    }
    if (scroller) {
      const sr = scroller.getBoundingClientRect();
      rootTopInScroller = (rootRect.top - sr.top) / scale + scroller.scrollTop;
    }
    return out;
  }

  /**
   * Decoder Ink Bleed v3（移植自已批准 prototype buildLine / render）：
   * 每行文字先點陣化一次，再以低頻 value noise（約 19×17 格）調制的閾值由左至右掃描 alpha：
   *   boundary = p·1.34 − .17；threshold = x/w + (noise − .5)·.24；alpha = clamp(Δ/.15 + .4)
   * 遮罩以 CSS 解析度計算後放大套在高 DPR 字形上，邊緣柔和、成本低。
   */
  function build() {
    layer.replaceChildren();
    const chars = measureChars();
    const grouped = [];
    let cur = null;
    for (const c of chars) {
      if (!cur || Math.abs(c.y - cur.y) > c.h * 0.5) {
        cur = { y: c.y, chars: [] };
        grouped.push(cur);
      }
      cur.chars.push(c);
    }
    lines = grouped.map((g, idx) => {
      let minX = Infinity; let maxX = -Infinity; let top = Infinity; let bottom = -Infinity; let maxSize = 0;
      for (const c of g.chars) {
        minX = Math.min(minX, c.x); maxX = Math.max(maxX, c.x + c.w);
        top = Math.min(top, c.y); bottom = Math.max(bottom, c.y + c.h);
        maxSize = Math.max(maxSize, c.st.size);
      }
      const pad = Math.ceil(maxSize * 0.3);
      const left = snapX(minX - pad);
      const ltop = snapY(top - pad);
      for (const c of g.chars) { c.base = snapY(c.base); c.x = snapX(c.x); }
      const cssW = maxX - minX + pad * 2;
      const cssH = bottom - top + pad * 2;
      const canvas = document.createElement('canvas');
      canvas.width = Math.ceil(cssW * dpr);
      canvas.height = Math.ceil(cssH * dpr);
      // CSS 尺寸 = 實際像素 / dpr，確保 1:1 對應裝置像素，不被縮放取樣
      canvas.style.cssText = `position:absolute;left:${left}px;top:${ltop}px;width:${canvas.width / dpr}px;height:${canvas.height / dpr}px;pointer-events:none;`;
      layer.appendChild(canvas);
      // 完整字形（只繪一次）
      const glyphs = document.createElement('canvas');
      glyphs.width = canvas.width; glyphs.height = canvas.height;
      const gctx = glyphs.getContext('2d');
      gctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      gctx.textBaseline = 'alphabetic';
      gctx.textAlign = 'left';
      for (const c of g.chars) {
        gctx.font = c.st.font;
        gctx.fillStyle = c.st.color;
        gctx.fillText(c.ch, c.x - left, c.base - ltop);
      }
      // 遮罩與噪聲（CSS 解析度）
      const mw = Math.max(1, Math.ceil(cssW));
      const mh = Math.max(1, Math.ceil(cssH));
      const mask = document.createElement('canvas');
      mask.width = mw; mask.height = mh;
      const mctx = mask.getContext('2d', { willReadFrequently: true });
      const frame = mctx.createImageData(mw, mh);
      const rng = makeRng((opts.seed + idx * 719 + 827) >>> 0);
      const cellX = Math.max(2, rootW / 35);           // prototype：670px 寬、19px 一格
      const cellY = Math.max(2, (bottom - top) * 0.31); // prototype：55px 高、17px 一格
      const gw = Math.ceil(mw / cellX) + 2;
      const gh = Math.ceil(mh / cellY) + 2;
      const grid = new Float32Array(gw * gh);
      for (let j = 0; j < grid.length; j += 1) grid[j] = rng();
      const threshold = new Float32Array(mw * mh);
      for (let y = 0; y < mh; y += 1) {
        const gy = y / cellY; const iy = Math.floor(gy); const fy = (gy - iy) ** 2 * (3 - 2 * (gy - iy));
        for (let x = 0; x < mw; x += 1) {
          const gx = x / cellX; const ix = Math.floor(gx); const fx = (gx - ix) ** 2 * (3 - 2 * (gx - ix));
          const k = iy * gw + ix;
          const n = (grid[k] * (1 - fx) + grid[k + 1] * fx) * (1 - fy) + (grid[k + gw] * (1 - fx) + grid[k + gw + 1] * fx) * fy;
          // x/w 以整個文字欄寬計（同 prototype 整行寬度），短行自然較早完成
          threshold[y * mw + x] = (left + x) / rootW + (n - 0.5) * opts.edgeNoise;
        }
      }
      return {
        top, bottom, canvas, ctx: canvas.getContext('2d'), glyphs, mask, mctx, frame, threshold,
        static: false, start: 0,
      };
    });
    // 時間軸（prototype：首行 240ms、每行相隔 380ms、段落多 280ms、每行 1170ms）
    let cursor = lead;
    let prev = null;
    for (const line of lines) {
      if (prev) {
        cursor += lineStagger;
        const lh = prev.bottom - prev.top;
        if (line.top - prev.bottom > lh * 0.6) cursor += pause;
      }
      line.start = cursor;
      prev = line;
    }
  }

  function renderLine(line, p) {
    const { ctx, canvas, glyphs } = line;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (p <= 0) return;
    ctx.drawImage(glyphs, 0, 0);
    if (p >= 1) return;
    const d = line.frame.data;
    const th = line.threshold;
    const boundary = p * 1.34 - 0.17;
    const soft = opts.edgeSoftness;
    for (let j = 0; j < th.length; j += 1) {
      const m = (boundary - th[j]) / soft + 0.4;
      d[j * 4 + 3] = m <= 0 ? 0 : m >= 1 ? 255 : Math.round(m * 255);
    }
    line.mctx.putImageData(line.frame, 0, 0);
    ctx.globalCompositeOperation = 'destination-in';
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(line.mask, 0, 0, canvas.width, canvas.height);
    ctx.globalCompositeOperation = 'source-over';
  }

  function prepareMasks() {
    // alpha 以外的通道固定為白色，只需設定一次
    for (const line of lines) {
      const d = line.frame.data;
      for (let j = 0; j < d.length; j += 4) { d[j] = 255; d[j + 1] = 255; d[j + 2] = 255; }
    }
  }

  function follow(t, now) {
    if (!scroller || !opts.followScroll) return;
    // 玩家點擊「顯示全部」後不再自動捲動：保持在玩家正在閱讀的位置
    if (rushAt >= 0) return;
    if (now - lastUserScroll < 1800) return;
    let frontier = null;
    for (const l of lines) { if (l.start <= t) frontier = l; else break; }
    if (!frontier) return;
    const target = rootTopInScroller + frontier.bottom;
    const limit = scroller.scrollTop + scroller.clientHeight * 0.82;
    if (target > limit) scroller.scrollTop += Math.max(1, (target - limit) * 0.12);
  }

  function frame(now) {
    if (destroyed) return;
    const t = now - t0;
    let allDone = true;
    for (const line of lines) {
      if (line.static) continue;
      let p = (t - line.start) / lineDur;
      if (rushAt >= 0) p = Math.max(p, (now - rushAt) / opts.rushDuration);
      p = clamp01(p);
      if (p <= 0) { allDone = false; continue; }
      renderLine(line, p);
      if (p >= 1) line.static = true;
      else allDone = false;
    }
    follow(t, now);
    if (allDone) {
      finished = true;
      raf = 0;
      onDone();
      return;
    }
    raf = requestAnimationFrame(frame);
  }

  return {
    start(delayMs) {
      build();
      prepareMasks();
      if (!lines.length) { finished = true; onDone(); return; }
      t0 = performance.now() + delayMs;
      raf = requestAnimationFrame(frame);
    },
    rush() {
      if (finished || destroyed) return;
      if (rushAt < 0) rushAt = performance.now();
      if (performance.now() < t0) t0 = performance.now() - 1;
    },
    relayout() {
      if (finished || destroyed) return;
      build();
      prepareMasks();
    },
    get finished() { return finished; },
    destroy() {
      destroyed = true;
      if (raf) cancelAnimationFrame(raf);
      layer.replaceChildren();
      if (scroller) {
        scroller.removeEventListener('touchstart', markUser);
        scroller.removeEventListener('wheel', markUser);
        scroller.removeEventListener('pointerdown', markUser);
      }
    },
  };
}

const InkBleedText = forwardRef(function InkBleedText(
  {
    children,
    as: Tag = 'div',
    className = '',
    style,
    play = true,
    delay = 0,
    speed = 1,
    lineDuration = HKV_MOTION.ink.lineDuration,
    lineStagger = HKV_MOTION.ink.lineStagger,
    paragraphPause = HKV_MOTION.ink.paragraphPause,
    startDelay = HKV_MOTION.ink.startDelay,
    rushDuration = HKV_MOTION.ink.rushDuration,
    edgeNoise = HKV_MOTION.ink.edgeNoise,
    edgeSoftness = HKV_MOTION.ink.edgeSoftness,
    settleFade = HKV_MOTION.ink.settleFade,
    seed,
    followScroll = false,
    scrollRef,
    replayToken = 0,
    onStart,
    onComplete,
    ...rest
  },
  ref,
) {
  const reduced = useReducedMotion();
  const globalSpeed = useMotionSpeed();
  const entrance = useContext(HKVEntranceContext);
  const rootRef = useRef(null);
  const textRef = useRef(null);
  const layerRef = useRef(null);
  const engineRef = useRef(null);
  const completedRef = useRef(false);
  const wantRushRef = useRef(false);
  const [phase, setPhase] = useState('pending'); // pending | revealing | settling | done
  const [textSig, setTextSig] = useState('');
  const cbRef = useLatest({ onStart, onComplete });

  // 文字內容改變時重新播放（不比較 JSX 物件，只比較實際文字）
  useLayoutEffect(() => {
    const sig = textRef.current?.textContent || '';
    setTextSig((prev) => (prev === sig ? prev : sig));
  }, [children]);

  const optsRef = useLatest({
    speed: speed * globalSpeed,
    lineDuration,
    lineStagger,
    paragraphPause,
    startDelay,
    rushDuration,
    edgeNoise,
    edgeSoftness,
    seed: seed ?? hashString(textSig || 'hkv'),
    followScroll,
  });

  useEffect(() => {
    completedRef.current = false;
    wantRushRef.current = false;
    if (!play) { setPhase('pending'); return undefined; }
    const root = rootRef.current;
    const text = textRef.current;
    const layer = layerRef.current;
    if (!root || !text || !layer) return undefined;

    let cancelled = false;
    let settleTimer = 0;
    const finish = (instant = false) => {
      if (completedRef.current) return;
      completedRef.current = true;
      cbRef.current.onComplete?.();
      if (instant) { setPhase('done'); engineRef.current?.destroy(); engineRef.current = null; return; }
      setPhase('settling');
      settleTimer = window.setTimeout(() => {
        if (cancelled) return;
        setPhase('done');
        engineRef.current?.destroy();
        engineRef.current = null;
      }, settleFade);
    };

    if (reduced) {
      setPhase('settling');
      const id = window.setTimeout(() => { cbRef.current.onStart?.(); finish(); }, 0);
      return () => { cancelled = true; window.clearTimeout(id); window.clearTimeout(settleTimer); };
    }

    setPhase('pending');
    // 安全網：若字型或量度異常，最多 5 秒後一定顯示文字
    const safety = window.setTimeout(() => { if (!completedRef.current) finish(true); }, 5000 + delay);
    waitFonts(text).then(() => {
      if (cancelled) return;
      window.clearTimeout(safety);
      const engine = createInkEngine({
        root,
        text,
        layer,
        opts: optsRef.current,
        getScroller: () => scrollRef?.current || root.closest('[data-hkv-scroll]'),
        onDone: () => { if (!cancelled) finish(); },
      });
      engineRef.current = engine;
      setPhase('revealing');
      window.setTimeout(() => { if (!cancelled) cbRef.current.onStart?.(); }, delay);
      engine.start(delay);
      if (wantRushRef.current) engine.rush();
    });

    return () => {
      cancelled = true;
      window.clearTimeout(safety);
      window.clearTimeout(settleTimer);
      engineRef.current?.destroy();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [play, reduced, textSig, replayToken]);

  // 版面寬度改變（旋轉、視窗縮放）時重新量度，保持字與 Canvas 對齊
  useEffect(() => {
    const root = rootRef.current;
    if (!root || typeof ResizeObserver === 'undefined') return undefined;
    let lastW = root.offsetWidth;
    let tid = 0;
    const ro = new ResizeObserver(() => {
      const w = root.offsetWidth;
      if (Math.abs(w - lastW) < 1) return;
      lastW = w;
      window.clearTimeout(tid);
      tid = window.setTimeout(() => engineRef.current?.relayout(), 60);
    });
    ro.observe(root);
    return () => { ro.disconnect(); window.clearTimeout(tid); };
  }, []);

  const complete = () => {
    if (completedRef.current) return;
    wantRushRef.current = true;
    engineRef.current?.rush();
  };

  // LayeredSceneEntrance 的「略過入場」
  const skipToken = entrance?.skipToken ?? 0;
  useEffect(() => {
    if (skipToken > 0) complete();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [skipToken]);

  useImperativeHandle(ref, () => ({
    complete,
    get isComplete() { return completedRef.current; },
    get element() { return rootRef.current; },
  }));

  return (
    <Tag
      ref={rootRef}
      className={`hkv-ink ${className}`}
      data-phase={phase}
      style={{ '--hkv-ink-settle': `${settleFade}ms`, ...style }}
      {...rest}
    >
      <div className="hkv-ink__text" ref={textRef}>{children}</div>
      <div className="hkv-ink__layer" ref={layerRef} aria-hidden="true" />
    </Tag>
  );
});

export default InkBleedText;
