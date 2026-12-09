import { useState } from 'react';
import { ArtButton, Artwork, InkArtwork } from './HKVAlphaScene.jsx';
import { useReducedMotion } from '../components/hkv/motionContext';
import './HKVAlphaScene.css';

/**
 * 定位提示頁（2.2 Location Intro v2｜附件1版型）— 待團隊審核
 *
 * 版位、時間沿用整合 UX Preview 的 Codex demo（942×1670 座標）：
 *   1. 底圖、返回鍵、上方裝飾線
 *   2. 「我們需要確定您目前的位置」逐行墨跡（Kit InkArtwork，lineHeight 78）
 *   3. 文字完成後，下方裝飾線 → 地圖與定位標記
 *   4. 最後出現原版黃銅「繼續」
 * 不是「前往設定」權限拒絕頁（那是 2.3 Manual Guidance Denial，另行處理）。
 *
 * assets：{ text, loc, btn } 三張 2.2 專屬分層的 URL；底圖、返回鍵、裝飾線沿用 Kit 原版 PNG。
 */
const GUIDANCE_LAYERS = [
  ['intro-bg', [0, 0, 942, 1670], 0, 650],
  ['intro-decoration', [207, 276, 529, 29], 280, 700],
  ['intro-decoration', [207, 527, 529, 29], 1840, 650],
];
const TEXT = { xywh: [198, 344, 545, 156], delay: 520, duration: 1273, lines: 2, lineHeight: 78 };
const MAP = { xywh: [157, 634, 667, 600], delay: 1950, duration: 1450 };
const BUTTON = { xywh: [176, 1293, 587, 212], delay: 3600 };

export default function HKVLocationGuidance({ assets, onContinue, onBack }) {
  const reduced = useReducedMotion();
  const [skipped, setSkipped] = useState(false);
  const skip = () => { if (!skipped) setSkipped(true); };
  return (
    <div className="hkva-root" onClick={skip} aria-label="定位提示動畫">
      {GUIDANCE_LAYERS.map(([id, xywh, delay, duration], i) => (
        <Artwork key={`${id}-${i}`} id={id} xywh={xywh} delay={delay} duration={duration} skipped={skipped || reduced} />
      ))}
      <InkArtwork id="guidance-text" src={assets.text} {...TEXT} skipped={skipped} reduced={reduced} />
      <Artwork id="guidance-loc" src={assets.loc} xywh={MAP.xywh} delay={MAP.delay} duration={MAP.duration} skipped={skipped || reduced} />
      <ArtButton id="intro-back" xywh={[21, 0, 180, 172]} delay={160} skipped={skipped} reduced={reduced}
        label="返回上一頁" onClick={() => onBack?.()} />
      <ArtButton id="guidance-btn" src={assets.btn} xywh={BUTTON.xywh} delay={BUTTON.delay} skipped={skipped} reduced={reduced}
        label="繼續" onClick={() => onContinue?.()} />
      <span className="hkva-sr-only">我們需要確定您目前的位置</span>
    </div>
  );
}
