import { artwork } from '../web/art.js';
import { useEffect, useRef } from 'react';

/**
 * PuzzleSuccessScene — 謎題答啱場景（sceneId === 9）
 *
 * 沿用原版 /cor.png 底圖，疊加定案「Vintage × 回憶解碼儀器感」動效：
 * - 三層黃銅機械對位圈＋微點刻度（以鎖匙為正中心 left: 49.5%; top: 34.6%）
 * - 居中擴散的 1.5px 黃銅脈衝鎖定環與溫潤琥珀暖光
 * - 純 GPU 合成層動畫（transform / opacity），支援 prefers-reduced-motion
 */
export default function PuzzleSuccessScene() {
  const rootRef = useRef(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    if (typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    const imgWrap = root.querySelector('.hkv-success-art');
    const aura = root.querySelector('.hkv-success-aura');
    const reticle = root.querySelector('.hkv-success-reticle');
    const outer = root.querySelector('.hkv-ring-outer');
    const inner = root.querySelector('.hkv-ring-inner');
    const ticks = root.querySelector('.hkv-ring-ticks');
    const pulse = root.querySelector('.hkv-success-pulse');

    const ease = 'cubic-bezier(.2, 0, 0, 1)';
    const anims = [
      imgWrap?.animate(
        [{ opacity: 0.28, transform: 'scale(1.018)' }, { opacity: 1, transform: 'none' }],
        { duration: 580, fill: 'both', easing: ease },
      ),
      aura?.animate(
        [{ opacity: 0, transform: 'scale(.84)' }, { opacity: 0.92, transform: 'scale(1)' }],
        { duration: 680, fill: 'both', easing: ease },
      ),
      reticle?.animate(
        [
          { opacity: 0, transform: 'translate(-50%, -50%) scale(1.12)' },
          { opacity: 0.92, transform: 'translate(-50%, -50%) scale(1)', offset: 0.45 },
          { opacity: 0.38, transform: 'translate(-50%, -50%) scale(.985)' },
        ],
        { duration: 860, fill: 'both', easing: ease },
      ),
      outer?.animate([{ transform: 'rotate(-24deg)' }, { transform: 'rotate(0deg)' }], {
        duration: 860,
        fill: 'both',
        easing: ease,
      }),
      inner?.animate([{ transform: 'rotate(28deg)' }, { transform: 'rotate(0deg)' }], {
        duration: 860,
        fill: 'both',
        easing: ease,
      }),
      ticks?.animate([{ transform: 'rotate(-14deg)' }, { transform: 'rotate(6deg)' }], {
        duration: 860,
        fill: 'both',
        easing: ease,
      }),
      pulse?.animate(
        [
          { opacity: 0, transform: 'translate(-50%, -50%) scale(.72)' },
          { opacity: 0.78, offset: 0.28 },
          { opacity: 0, transform: 'translate(-50%, -50%) scale(1.42)' },
        ],
        { duration: 780, fill: 'both', easing: 'ease-out' },
      ),
    ];

    return () => {
      anims.forEach((a) => a?.cancel?.());
    };
  }, []);

  return (
    <div ref={rootRef} className="hkv-success-scene" aria-label="答案正確，新的回憶已解鎖">
      <img className="hkv-success-art" src={artwork('/cor.png')} alt="答案正確，獲得回憶鎖匙" draggable={false} />
      <div className="hkv-success-aura" aria-hidden="true" />
      <div className="hkv-success-reticle" aria-hidden="true">
        <svg viewBox="0 0 200 200">
          <g className="hkv-ring-outer" stroke="#e2b365" strokeWidth="1.25" fill="none" opacity="0.72">
            <circle cx="100" cy="100" r="90" strokeDasharray="16 6 4 6" />
            <line x1="100" y1="2" x2="100" y2="15" />
            <line x1="100" y1="185" x2="100" y2="198" />
            <line x1="2" y1="100" x2="15" y2="100" />
            <line x1="185" y1="100" x2="198" y2="100" />
            <path d="M26 42 L34 42 M166 42 L174 42 M26 158 L34 158 M166 158 L174 158" strokeWidth="1.1" />
          </g>
          <g className="hkv-ring-inner" stroke="#f4ce84" strokeWidth="1" fill="none" opacity="0.58">
            <circle cx="100" cy="100" r="74" strokeDasharray="28 9 6 9" />
          </g>
          <g className="hkv-ring-ticks" stroke="#d49e4c" strokeWidth="0.9" fill="none" opacity="0.48">
            <circle cx="100" cy="100" r="60" strokeDasharray="2 7" />
          </g>
        </svg>
      </div>
      <div className="hkv-success-pulse" aria-hidden="true" />
    </div>
  );
}
