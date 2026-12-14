import { artwork } from '../web/art.js';
import StoryNarration from '../components/hkv/StoryNarration.jsx';
import { autoGroups, pagesOf } from '../components/hkv/storyText';
import { RELEASE_UI } from './releaseConfig';
import { STORY_LAYOUT, STORY_TEXT_STYLE } from './storyLayout';
// 已選插圖（壓縮 webp，待原檔替換）
import decoderArt from './assets/story-decoder-approved.webp';
import lokkwanArt from './assets/story-lokkwan-b.webp';

/**
 * 正式故事頁：Ink Bleed v3＋Organic Ink Reveal B＋手機分頁。
 * 文字取自原有 SCENES 的段落（不改字），「繼續」呼叫原有 divs[1].func。
 */
function storyMeta(text, ctx) {
  const { beforediv, afterdiv, tasks } = ctx;
  if (text === beforediv[0]) {
    return {
      id: 'opening',
      title: '回憶解碼師',
      illustration: RELEASE_UI.illustrations.opening && { src: decoderArt, alt: '解碼師在現代工作室以回憶機觀看舊香港的藝術插圖' },
      groups: RELEASE_UI.openingSplit === 'proto' ? [2, 2, 2, 1, 2] : [1, 1, 1, 1, 2, 1, 1, 1],
      imageOnFirstOnly: RELEASE_UI.openingSplit !== 'proto',
    };
  }
  const idxBefore = Object.keys(beforediv).find((k) => beforediv[k] === text);
  const idxAfter = Object.keys(afterdiv).find((k) => afterdiv[k] === text);
  const idx = idxBefore ?? idxAfter;
  const label = idx != null ? tasks?.[idx]?.label : undefined;
  const lokKwanBefore = idxBefore === '1' && RELEASE_UI.illustrations.lokKwan;
  return {
    id: `${idxBefore != null ? 'before' : 'after'}-${idx}`,
    title: label,
    illustration: lokKwanBefore && { src: lokkwanArt, alt: '樂群街公園園林生活藝術插圖（藝術重構）' },
    imageOnFirstOnly: true,
  };
}

export default function StoryScene({ scene, ctx }) {
  const text = scene.divs[2].div?.props?.children;
  const meta = storyMeta(text, ctx);
  const hasImage = !!meta.illustration;
  const groups = meta.groups || autoGroups(text, { budget: 230, firstBudget: hasImage ? 110 : 230 });
  const pages = pagesOf(text, groups);
  const illus = hasImage ? { ...meta.illustration, box: STORY_LAYOUT.illus, fit: 'fill' } : undefined;
  const textTop = meta.title ? STORY_LAYOUT.textOnly : STORY_LAYOUT.textNoTitle;
  const segments = pages.map((p, i) => (illus && meta.imageOnFirstOnly
    ? (i === 0 ? { text: p, textBox: STORY_LAYOUT.textWithImage, illustration: illus } : { text: p, textBox: textTop })
    : { text: p, textBox: illus ? STORY_LAYOUT.textWithImage : textTop }));
  return (
    <>
      <div className="scene-layer" style={{ backgroundImage: meta.id === 'before-5' ? 'url(/harbour/paper.webp)' : `url(${artwork('/alpha-v4-1/intro-bg.png')})` }} />
      <StoryNarration
        busy={ctx.busy}
        title={meta.title ? { text: meta.title, ...STORY_LAYOUT.title } : undefined}
        illustration={illus && !meta.imageOnFirstOnly ? illus : undefined}
        segments={segments}
        textStyle={STORY_TEXT_STYLE}
        promptBox={STORY_LAYOUT.prompt}
        promptStyle={{ color: '#825b34' }}
        pageMarks={STORY_LAYOUT.marks}
        onContinue={() => ctx.act(scene.divs[1].func)}
      />
    </>
  );
}

