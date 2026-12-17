// 故事頁版位：換算自已批准 prototype（942×1670 → 900×1600 設計單位）
export const STORY_LAYOUT = {
  title: { box: { x: 144, y: 258, w: 612, h: 69 }, ornamentBox: { x: 216, y: 349, w: 468, h: 2 } },
  illus: { x: 133, y: 402, w: 635, h: 429 },
  textWithArchive: { x: 105, y: 787, w: 690, h: 526 },
  textWithImage: { x: 133, y: 864, w: 635, h: 435 },
  textOnly: { x: 133, y: 402, w: 635, h: 897 },
  textNoTitle: { x: 133, y: 300, w: 635, h: 999 },
  prompt: { x: 105, y: 1344, w: 690, h: 98 },
  marks: { x: 0, y: 1446, w: 900, h: 30 },
};

// 字級跟隨舞台寬度，維持字形原有比例。
export const STORY_TEXT_STYLE = { fontSize: 'clamp(16px, 4.35cqw, 25px)', lineHeight: 1.62 };

/** 原有故事頁的共同結構：divs[1]＝map_bottom「繼續…」按鈕，divs[2]＝故事段落。 */
export function isStoryScene(scene) {
  const d = scene?.divs;
  return d?.[1]?.type === 'button' && d[1].image === '/map_bottom.png' && d?.[2]?.type === 'paragraph';
}

