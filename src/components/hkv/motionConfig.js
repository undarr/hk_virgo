// HKVIRGO 動效參數中心（Batch A）
// 所有時間單位為毫秒。各場景只覆寫需要的欄位，避免在每個場景重複硬編碼。

export const BASE_WIDTH = 900;
export const BASE_HEIGHT = 1600;

/** 把 900×1600 設計座標轉成相對 .stage 的百分比定位（與 App.jsx 現有算法一致）。 */
export function stageBox(box) {
  if (!box) return null;
  const { x = 0, y = 0, w, h } = box;
  return {
    position: 'absolute',
    left: `${(x / BASE_WIDTH) * 100}%`,
    top: `${(y / BASE_HEIGHT) * 100}%`,
    width: w != null ? `${(w / BASE_WIDTH) * 100}%` : 'auto',
    height: h != null ? `${(h / BASE_HEIGHT) * 100}%` : 'auto',
  };
}

export const HKV_MOTION = {
  /** Decoder Ink Bleed v3：Canvas 有機墨跡遮罩 */
  ink: {
    charStagger: 26,      // 相鄰字開始滲墨的間隔
    charDuration: 560,    // 單字由墨點到清晰成形
    lineOverlap: 240,     // 下一行提早開始的時間（行與行重疊）
    paragraphPause: 140,  // 空行（段落）之間的停頓
    rushDuration: 180,    // 點擊「顯示全部」時，餘下文字收墨成形的時間
    bleed: 1,             // 暈染強度 0–1.5
    settleFade: 140,      // Canvas → 真實 DOM 文字的交接時間
  },
  /** Organic Ink Image Reveal B */
  image: {
    duration: 2600,       // 時間基準；揭示於 90% 處完成（約 2.3s）
    seedStagger: 0.36,    // 墨點出現時間分佈（佔總時長比例）
    inkColor: 'rgba(58, 19, 1, 0.34)',
    tendrils: 3,
  },
  /** Vintage Button */
  button: {
    cooldown: 480,        // 防止連點重複觸發
    releaseMs: 280,       // 放手後輕微回彈
  },
  /** Story Narration */
  story: {
    readyGuard: 300,      // 文字剛完成後忽略點擊的時間，避免連點跳段
    imageToTextDelay: 420,
    prompt: '輕按畫面繼續',
    tapMoveTolerance: 10, // px，超過視為捲動而非點擊
    tapMaxDuration: 650,
  },
  /** Layered Scene Entrance 緩動 */
  entrance: {
    easing: 'cubic-bezier(.22,.7,.2,1)',
  },
};

/**
 * 場景入場預設。at = 相對入場開始的起點；層與層刻意重疊，不等前一層完成。
 * 標示 pending 的預設仍待團隊審核，不可直接整合到正式場景。
 */
export const ENTRANCE_PRESETS = {
  // Cover v4.1（已批准方向）：分層素材到位後套用
  cover: {
    status: 'approved',
    background: { at: 0, duration: 900, effect: 'settle' },
    supporting: { at: 380, duration: 1100, effect: 'develop', stagger: 140 },
    subtitle: { at: 900, speed: 1.15 },
    title: { at: 1250, speed: 0.9 },
    button: { at: 2350, duration: 650, effect: 'rise' },
  },
  // Location Intro 2.1（已批准方向）：逐行墨跡、自然重疊
  locationIntro21: {
    status: 'approved-direction',
    background: { at: 0, duration: 700, effect: 'settle' },
    text: { at: 350, speed: 1 },
    button: { at: 1600, duration: 600, effect: 'rise' },
  },
  // Location Intro 2.2（待團隊審核）：文字快 50%，全部文字完成後地圖才進場
  locationIntro22: {
    status: 'pending-review',
    background: { at: 0, duration: 700, effect: 'settle' },
    text: { at: 300, speed: 1.5 },
    map: { afterText: 120, duration: 800, effect: 'develop' },
    button: { afterText: 700, duration: 600, effect: 'rise' },
  },
  story: {
    status: 'approved',
    background: { at: 0, duration: 600, effect: 'settle' },
    text: { at: 260, speed: 1 },
  },
};
