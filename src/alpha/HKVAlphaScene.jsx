import { artwork } from '../web/art.js';
import { useEffect, useRef, useState } from 'react';
import './HKVAlphaScene.css';
import VintageButton from '../components/hkv/VintageButton';
import { useReducedMotion } from '../components/hkv/motionContext';
import '../components/hkv/hkv-motion.css';

// Batch A 對齊（相對 Kit 原檔的改動，只有三處）：
// 1. ArtButton 改用共用 VintageButton（pointer 按壓狀態、防連點、無矩形高亮；數值沿用本 Kit 的 v4.1）。
// 2. 減少動態改用 useReducedMotion()，可即時跟隨系統設定及預覽開關。
// 3. 按鈕出現前的不可點狀態改由計時器設定，不在 effect 內同步 setState。
// 其餘 Artwork / InkArtwork 演算法、座標、時間全部保持 Kit 原樣。

// Source artwork: Kelvin Kwok, 1.1 Cover v2 / 2.1 Location Intro v2.
// Original PSD-export coordinates are 942 x 1670. All positions remain proportional.
const W = 942;
const H = 1670;
const asset = (id) => artwork(`/alpha-v4-1/${id}.png`);
const box = (x, y, w, h) => ({
  left: `${x / W * 100}%`, top: `${y / H * 100}%`,
  width: `${w / W * 100}%`, height: `${h / H * 100}%`,
});

export function Artwork({ id, src, xywh, delay = 0, duration = 700, float = false, alt = '', skipped = false }) {
  const style = { ...box(...xywh), '--hkv-delay': `${delay}ms`, '--hkv-duration': `${duration}ms` };
  return (
    <img draggable="false" alt={alt} src={src || asset(id)} style={style}
      className={`hkva-art ${float ? 'hkva-art--float' : ''} ${skipped ? 'hkva-skip' : ''}`} />
  );
}

// Pixel-based, irregular ink frontier. For text PNGs, each original PNG line is
// revealed without retyping Chinese characters or shipping third-party fonts.
// Batch A：新增 src（可傳入完整 URL）與 lineHeight（預設 48 = Kit 原值）兩個可選參數，供定位提示頁重用。
export function InkArtwork({ id, src, xywh, delay, duration, crop = false, breaks, lines = 1, lineHeight = 48, skipped = false, reduced = false }) {
  const canvasRef = useRef(null);
  const rafRef = useRef(0);
  const [cx,cy,w,h] = xywh;
  useEffect(() => {
    const canvas = canvasRef.current;
    const width = crop ? w*2 : w, height = crop ? h*2 : h;
    let cancelled = false;
    const image = new Image();
    image.onload = () => {
      if (cancelled) return;
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      const full = document.createElement('canvas');
      full.width = width; full.height = height;
      const fullCtx = full.getContext('2d', { willReadFrequently: true });
      if (crop) {
        const sx = image.naturalWidth/439, sy = image.naturalHeight/780;
        fullCtx.drawImage(image,cx*sx,cy*sy,w*sx,h*sy,0,0,width,height);
        const pixels = fullCtx.getImageData(0,0,width,height);
        const d = pixels.data;
        for(let i=0;i<d.length;i+=4){
          const luma = .21*d[i]+.72*d[i+1]+.07*d[i+2];
          d[i+3] *= Math.min(1,Math.max(0,(173-luma)/53));
        }
        fullCtx.putImageData(pixels,0,0);
      } else fullCtx.drawImage(image, 0, 0, width, height);
      const pixelsFinal = fullCtx.getImageData(0, 0, width, height);
      const original = pixelsFinal.data;
      if (skipped || reduced) { ctx.drawImage(full, 0, 0); return; }
      const output = ctx.createImageData(width, height);
      // Low-frequency noise yields the soft, non-rectangular bleed edge.
      const gridW = Math.ceil(width / 19) + 2;
      const gridH = Math.ceil(height / 17) + 2;
      const grid = new Float32Array(gridW * gridH);
      let seed = (width * 131 + height * 83) | 0;
      for (let n = 0; n < grid.length; n++) {
        seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
        grid[n] = (seed >>> 0) / 4294967295;
      }
      const rowLine = Array.from({length:height}, (_,y)=>breaks?.filter(b=>y>=2*b).length);
      const noise = new Float32Array(width * height);
      for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
        const gx = x / 19, gy = y / 17;
        const ix = Math.floor(gx), iy = Math.floor(gy);
        let fx = gx - ix, fy = gy - iy;
        fx = fx * fx * (3 - 2 * fx);
        fy = fy * fy * (3 - 2 * fy);
        const a = grid[iy * gridW + ix], b = grid[iy * gridW + ix + 1];
        const c = grid[(iy + 1) * gridW + ix], d = grid[(iy + 1) * gridW + ix + 1];
        noise[y * width + x] = ((a * (1 - fx) + b * fx) * (1 - fy)) + ((c * (1 - fx) + d * fx) * fy);
      }
      let lastFrame = 0;
      const startedAt = performance.now() + delay;
      const draw = now => {
        if (cancelled) return;
        const progress = Math.max(0, Math.min(1, (now - startedAt) / duration));
        if (now >= startedAt && (now - lastFrame >= 30 || progress >= 1)) {
          lastFrame = now;
          if (progress >= 1) { ctx.putImageData(pixelsFinal, 0, 0); return; }
          const spacing = lines > 1 ? 0.52 / (lines - 1) : 0;
          for (let j = 0; j < width * height; j++) {
            const x = j % width, y = Math.floor(j / width);
            const line = breaks ? rowLine[y] : lines > 1 ? Math.min(lines - 1, Math.floor(y / lineHeight)) : 0;
            const local = lines > 1 ? (progress - line * spacing) / 0.48 : progress;
            const edge = local * 1.34 - 0.17 - x / width - (noise[j] - 0.5) * 0.24;
            const alpha = Math.max(0, Math.min(1, edge / 0.15 + 0.4));
            const o = j * 4;
            output.data[o] = original[o]; output.data[o + 1] = original[o + 1];
            output.data[o + 2] = original[o + 2];
            output.data[o + 3] = Math.round(original[o + 3] * alpha);
          }
          ctx.putImageData(output, 0, 0);
        }
        rafRef.current = requestAnimationFrame(draw);
      };
      rafRef.current = requestAnimationFrame(draw);
    };
    image.src = src || asset(id);
    return () => { cancelled = true; cancelAnimationFrame(rafRef.current); };
  }, [id, src, cx,cy,w,h, delay, duration, lines, lineHeight, skipped, reduced, crop, breaks]);
  return <canvas aria-hidden="true" ref={canvasRef} className="hkva-ink" style={crop ? box(...xywh.map((n,i)=>n*(i%2?H/780:W/439))) : box(...xywh)} />;
}

export function ArtButton({ id, src, xywh, delay, onClick, label, skipped, reduced }) {
  const [visibleKey, setVisibleKey] = useState(null);
  const key = `${id}:${delay}`;
  useEffect(() => {
    const timer = setTimeout(() => setVisibleKey(key), delay);
    return () => clearTimeout(timer);
  }, [key, delay]);
  const visible = skipped || reduced || visibleKey === key;
  return (
    <VintageButton
      variant="asset"
      src={src || asset(id)}
      ariaLabel={label}
      className={`hkva-btn-enter ${skipped || reduced ? 'hkva-skip' : ''}`}
      style={{ ...box(...xywh), '--hkv-delay': `${delay}ms`, pointerEvents: visible ? 'auto' : 'none' }}
      onPress={(event) => { event.stopPropagation(); onClick?.(); }}
    />
  );
}

const COVER = [
  ['cover-bg', [0,0,942,1670], 0, 600],
  ['cover-border', [260,323,418,24], 550, 700],
  ['cover-city', [624,459,246,145], 870, 800, true],
  ['cover-ship', [142,693,280,104], 1180, 950, true],
  ['cover-location', [628,551,52,76], 1470, 700],
];
const INTRO = [
  ['intro-bg', [0,0,942,1670], 0, 550],
  ['intro-decoration', [207,157,529,29], 250, 600],
  ['intro-title', [239,205,383,86], 390, 950],
  ['intro-decoration', [207,304,529,29], 430, 600],
  ['intro-vline', [243,360,6,333], 650, 700],
  ['intro-p1-title', [280,357,364,59], 760, 780],
  ['intro-map', [79,461,147,131], 925, 880, true],
  ['intro-hline', [94,707,755,7], 1910, 650],
  ['intro-vline', [243,735,6,333], 1960, 700],
  ['intro-p2-title', [280,744,299,58], 2020, 780],
  ['intro-note', [86,846,139,129], 2160, 880, true],
  ['intro-hline', [94,1095,755,7], 3470, 650],
  ['intro-vline', [243,1115,6,248], 3530, 700],
  ['intro-p3-title', [280,1120,364,59], 3610, 780],
  ['intro-battery', [112,1185,82,133], 3760, 880, true],
];

export default function HKVAlphaScene({ sceneId, onPrimary, onBack }) {
  const isCover = sceneId === 1;
  const reduced = useReducedMotion();
  const [skipped, setSkipped] = useState(false);
  const [ready, setReady] = useState(false);
  const wait = isCover ? 3730 : 5550;
  useEffect(() => {
    setSkipped(false); setReady(false);
    const timer = setTimeout(() => setReady(true), wait);
    return () => clearTimeout(timer);
  }, [sceneId, wait]);
  const skip = () => { if (!skipped) { setSkipped(true); setReady(true); } };
  const artworks = isCover ? COVER : INTRO;
  return <div className="hkva-root" onClick={skip} aria-label={isCover ? '首頁動畫' : '遊戲指南動畫'}>
    {artworks.map(([id, xywh, delay, duration, float], i) =>
      <Artwork key={`${id}-${i}`} id={id} xywh={xywh} delay={delay} duration={duration} float={float} skipped={skipped || reduced} />)}
    {isCover ? <>
      <InkArtwork id="cover-tagline" xywh={[247,360,427,29]} delay={1320} duration={1050} skipped={skipped} reduced={reduced} />
      <InkArtwork id="cover-title" xywh={[143,417,627,390]} delay={1690} duration={1870} skipped={skipped} reduced={reduced} />
      <ArtButton id="cover-button" xywh={[160,1289,629,206]} delay={3730} skipped={skipped} reduced={reduced}
        label="進入大角咀" onClick={() => onPrimary?.()} />
    </> : <>
      <span className={'hkva-art'+(skipped || reduced?' hkva-skip':'')} aria-label="遊戲指南 1/2"
        style={{...box(644,218,104,69),font:'bold 6.3cqw/1.2 Georgia,serif',color:'#4b2309','--hkv-delay':'390ms','--hkv-duration':'950ms'}}>1/2</span>
      <InkArtwork id="intro-p1-text" xywh={[283,455,555,227]} delay={1110} duration={1850} lines={5} skipped={skipped} reduced={reduced} />
      <InkArtwork id="intro-p2-text" xywh={[283,842,555,227]} delay={2530} duration={1850} lines={5} skipped={skipped} reduced={reduced} />
      <InkArtwork id="intro-p3-text" xywh={[283,1230,555,131]} delay={3900} duration={1450} lines={3} skipped={skipped} reduced={reduced} />
      <ArtButton id="intro-back" xywh={[21,0,180,172]} delay={180} skipped={skipped} reduced={reduced}
        label="返回上一頁" onClick={() => onBack?.()} />
      <ArtButton id="intro-button" xywh={[203,1414,538,191]} delay={5550} skipped={skipped} reduced={reduced}
        label="繼續" onClick={() => onPrimary?.()} />
    </>}
    {/* Screen-reader announcement is separate from visual assets, no extra visible UI. */}
    <span className="hkva-sr-only" aria-live="polite">{ready ? '可以繼續' : '動畫播放中，輕按畫面可略過'}</span>
  </div>;
}
