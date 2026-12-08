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
import { addBlobPath, cappedDpr, clamp01, easeOutCubic, hashString, makeBlobShape, makeRng } from './inkShapes';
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
  const work = document.createElement('canvas');
  const wctx = work.getContext('2d');
  let lines = [];
  let raf = 0;
  let t0 = 0;
  let rushAt = -1;
  let destroyed = false;
  let finished = false;
  let rootTopInScroller = 0;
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
  const stagger = opts.charStagger / sp;
  const dur = opts.charDuration / sp;
  const overlap = opts.lineOverlap / sp;
  const pause = opts.paragraphPause / sp;

  function measureChars() {
    const rootRect = root.getBoundingClientRect();
    const scale = root.offsetWidth ? rootRect.width / root.offsetWidth : 1;
    origin = { x: rootRect.left, y: rootRect.top, snap: Math.abs(scale - 1) < 0.001 };
    const offX = root.scrollLeft - root.clientLeft;
    const offY = root.scrollTop - root.clientTop;
    const out = [];
    const styleCache = new Map();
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
        wctx.font = st.font;
        const m = wctx.measureText('永');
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

  function build() {
    layer.replaceChildren();
    const chars = measureChars();
    const rng = makeRng(opts.seed);
    // 依 DOM 閱讀順序分行
    const grouped = [];
    let cur = null;
    for (const c of chars) {
      if (!cur || Math.abs(c.y - cur.y) > c.h * 0.5) {
        cur = { y: c.y, chars: [] };
        grouped.push(cur);
      }
      cur.chars.push(c);
    }
    lines = grouped.map((g) => {
      let minX = Infinity; let maxX = -Infinity; let top = Infinity; let bottom = -Infinity; let maxSize = 0;
      for (const c of g.chars) {
        minX = Math.min(minX, c.x); maxX = Math.max(maxX, c.x + c.w);
        top = Math.min(top, c.y); bottom = Math.max(bottom, c.y + c.h);
        maxSize = Math.max(maxSize, c.st.size);
        // 每字 3 個墨點（位置、延遲、輪廓預先決定），少數字帶細小墨滴
        c.seeds = [0, 1, 2].map((k) => ({
          dx: 0.2 + rng() * 0.6,
          dy: 0.25 + rng() * 0.5,
          delay: k === 0 ? 0 : 0.06 + rng() * 0.22,
          maxR: 0.5 + rng() * 0.32,
          shape: makeBlobShape(rng, 12, 0.34),
        }));
        c.specks = rng() < 0.42
          ? [0, 1].map(() => ({ dx: (rng() - 0.5) * 1.5, dy: (rng() - 0.5) * 1.3, r: 0.025 + rng() * 0.04 }))
          : [];
      }
      const pad = maxSize * 0.75;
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
      return { chars: g.chars, left, top: ltop, textTop: top, textBottom: bottom, canvas, ctx: canvas.getContext('2d'), static: false, start: 0 };
    });
    // 時間軸：行與行重疊、段落間短暫停頓
    let prev = null;
    for (const line of lines) {
      let start = 0;
      if (prev) {
        const lh = prev.textBottom - prev.textTop;
        const gap = line.textTop - prev.textBottom;
        start = Math.max(prev.start + stagger * 2, prev.start + prev.chars.length * stagger - overlap);
        if (gap > lh * 0.6) start += pause;
      }
      line.start = start;
      line.chars.forEach((c, j) => { c.start = start + j * stagger; });
      prev = line;
    }
  }

  function ensureWork(wCss, hCss) {
    const w = Math.ceil(wCss * dpr);
    const h = Math.ceil(hCss * dpr);
    if (work.width < w) work.width = w;
    if (work.height < h) work.height = h;
  }

  function drawChar(line, c, p, t) {
    const ctx = line.ctx;
    const lx = c.x - line.left;
    if (p >= 1) {
      ctx.globalAlpha = 1;
      ctx.font = c.st.font;
      ctx.fillStyle = c.st.color;
      ctx.fillText(c.ch, lx, c.base - line.top);
      return;
    }
    if (p <= 0) return;
    const size = c.st.size;
    const pad = size * 0.6;
    const cw = c.w + pad * 2;
    const chh = c.h + pad * 2;
    ensureWork(cw, chh);
    const e = easeOutCubic(p);
    const gx = pad;
    const gy = pad + (c.base - c.y);
    wctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    wctx.globalCompositeOperation = 'source-over';
    wctx.clearRect(0, 0, cw + 1, chh + 1);
    wctx.font = c.st.font;
    wctx.fillStyle = c.st.color;
    // 1. 暈染：墨水剛落紙時向外滲開，逐漸收斂
    const haloA = opts.bleed * 0.6 * (1 - p) ** 1.25;
    if (haloA > 0.01) {
      wctx.save();
      wctx.shadowColor = c.st.color;
      wctx.shadowBlur = size * (0.1 + 0.45 * (1 - e)) * dpr;
      wctx.globalAlpha = haloA;
      wctx.fillText(c.ch, gx, gy);
      wctx.restore();
    }
    // 2. 字身：由淡墨逐漸飽和
    wctx.globalAlpha = clamp01(0.3 + 0.8 * e);
    wctx.fillText(c.ch, gx, gy);
    // 3. 不規則墨點遮罩（多個子路徑合併，一次 destination-in）
    wctx.globalAlpha = 1;
    wctx.globalCompositeOperation = 'destination-in';
    wctx.beginPath();
    const grow = 1 + 0.7 * clamp01((p - 0.55) / 0.35);
    const cell = Math.max(c.w, c.h);
    for (const s of c.seeds) {
      const sp2 = clamp01((p - s.delay) / (1 - s.delay));
      const r = easeOutCubic(sp2) * s.maxR * cell * grow;
      addBlobPath(wctx, pad + s.dx * c.w, pad + s.dy * c.h, r, s.shape, t);
    }
    wctx.fill();
    wctx.globalCompositeOperation = 'source-over';
    // 4. 細小墨滴（只在前半段出現，之後淡去）
    if (p < 0.55 && c.specks.length) {
      const a = 0.32 * opts.bleed * (1 - p / 0.55) * clamp01(p / 0.12);
      if (a > 0.01) {
        wctx.globalAlpha = a;
        for (const s of c.specks) {
          wctx.beginPath();
          wctx.arc(pad + c.w / 2 + s.dx * c.w, pad + c.h / 2 + s.dy * c.h, Math.max(0.6, s.r * size), 0, Math.PI * 2);
          wctx.fill();
        }
      }
    }
    wctx.globalAlpha = 1;
    ctx.globalAlpha = 1;
    ctx.drawImage(work, 0, 0, Math.ceil(cw * dpr), Math.ceil(chh * dpr), lx - pad, c.y - line.top - pad, Math.ceil(cw * dpr) / dpr, Math.ceil(chh * dpr) / dpr);
  }

  function follow(t, now) {
    if (!scroller || !opts.followScroll) return;
    // 玩家點擊「顯示全部」後不再自動捲動：保持在玩家正在閱讀的位置
    if (rushAt >= 0) return;
    if (now - lastUserScroll < 1800) return;
    let frontier = null;
    for (const l of lines) { if (l.start <= t) frontier = l; else break; }
    if (!frontier) return;
    const target = rootTopInScroller + frontier.textBottom;
    const limit = scroller.scrollTop + scroller.clientHeight * 0.82;
    if (target > limit) scroller.scrollTop += Math.max(1, (target - limit) * 0.12);
  }

  function frame(now) {
    if (destroyed) return;
    const t = now - t0;
    let allDone = true;
    for (const line of lines) {
      if (line.static) continue;
      if (t < line.start && rushAt < 0) { allDone = false; continue; }
      const ctx = line.ctx;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, line.canvas.width, line.canvas.height);
      ctx.textBaseline = 'alphabetic';
      ctx.textAlign = 'left';
      let lineDone = true;
      for (const c of line.chars) {
        let p = (t - c.start) / dur;
        if (rushAt >= 0) p = Math.max(p, (now - rushAt) / opts.rushDuration);
        p = clamp01(p);
        if (p < 1) lineDone = false;
        drawChar(line, c, p, t);
      }
      if (lineDone) line.static = true;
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
      if (!lines.length) { finished = true; onDone(); return; }
      t0 = performance.now() + delayMs;
      raf = requestAnimationFrame(frame);
    },
    rush() {
      if (finished || destroyed) return;
      if (rushAt < 0) rushAt = performance.now();
      // 尚在 delay 中：直接以 rush 計時，讓文字立即開始收墨
      if (performance.now() < t0) t0 = performance.now() - 1;
    },
    relayout() {
      if (finished || destroyed) return;
      build();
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
    charStagger = HKV_MOTION.ink.charStagger,
    charDuration = HKV_MOTION.ink.charDuration,
    lineOverlap = HKV_MOTION.ink.lineOverlap,
    paragraphPause = HKV_MOTION.ink.paragraphPause,
    rushDuration = HKV_MOTION.ink.rushDuration,
    bleed = HKV_MOTION.ink.bleed,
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
    charStagger,
    charDuration,
    lineOverlap,
    paragraphPause,
    rushDuration,
    bleed,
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
