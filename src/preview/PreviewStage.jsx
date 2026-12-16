import { Children, useCallback, useEffect, useMemo, useRef, useState } from 'react';
// 讀取原有故事文字（內容一字不改）；同時載入 App 的全域樣式與 MyCustomFont
import { beforediv, afterdiv } from '../App.jsx';
import HarbourChapter from '../scenes/harbour/HarbourChapter.jsx';
import HarbourPlayer from '../scenes/harbour/HarbourPlayer.jsx';
import {
  EntranceLayer,
  HKVMotionContext,
  LayeredSceneEntrance,
  StoryNarration,
  VintageButton,
  stageBox,
} from '../components/hkv';
import HKVAlphaScene from '../alpha/HKVAlphaScene.jsx';
import './preview-stage.css';
import { STORY_LAYOUT, STORY_TEXT_STYLE } from '../scenes/storyLayout';
// 已選插圖：自整合 UX HTML Preview 擷取的壓縮 webp，只供預覽；正式版需設計團隊原檔
import decoderArt from './assets/story-decoder-approved.webp';
import lokkwanArt from './assets/story-lokkwan-b.webp';
import sycamoreBeforeArt from './assets/story-sycamore-before-candidate.webp';
import sycamoreAfterArt from './assets/story-sycamore-after-candidate.webp';
import guidanceText from './assets/guidance-text.webp';
import guidanceLoc from './assets/guidance-loc.webp';
import guidanceBtn from './assets/guidance-btn.webp';
import HKVLocationGuidance from '../alpha/HKVLocationGuidance.jsx';

/**
 * 嵌入式 9:16 舞台（沿用 App 的 .screen-container / .stage 版面規則）。
 * 只使用 repo 內現有素材；僅作元件驗證，不代表正式場景整合方式。
 */

/** 把原有故事 JSX（字串＋<br/>）拆成段落字串；文字一字不改。 */
function paragraphs(node) {
  return Children.toArray(node?.props?.children ?? node)
    .filter((c) => typeof c === 'string')
    .map((c) => c.trim())
    .filter(Boolean);
}
/** 依 prototype 的分頁（每頁段落數）組成頁面；段落之間保留原本的空行。 */
function pagesOf(node, groups) {
  const paras = paragraphs(node);
  const out = [];
  let i = 0;
  for (const n of groups || [paras.length]) {
    const chunk = paras.slice(i, i + n);
    i += n;
    if (chunk.length) out.push(chunk.flatMap((t, k) => (k ? [<br key={`a${k}`} />, <br key={`b${k}`} />, t] : [t])));
  }
  if (i < paras.length) out.push(paras.slice(i).flatMap((t, k) => (k ? [<br key={`a${k}`} />, <br key={`b${k}`} />, t] : [t])));
  return out;
}

const STORY_CHAIN = [
  // 解碼師開場：沿用已批准 prototype 的 5 頁分法（[2,2,2,1,2] 段）
  { id: 'opening', title: '回憶解碼師', pages: pagesOf(beforediv[0], [2, 2, 2, 1, 2]),
    illustration: { src: decoderArt, alt: '解碼師在現代工作室以回憶機觀看舊香港的藝術插圖' },
    // 建議方案「一頁一個情節」：插圖只陪第一句開場，之後純文字、文字區加大；最後一句獨立成頁
    beats: { groups: [1, 1, 1, 1, 2, 1, 1, 1], imageOnFirst: true } },
  { id: 'lokkwan-before', title: '樂群街公園', pages: pagesOf(beforediv[1]),
    illustration: { src: lokkwanArt, alt: '樂群街公園園林生活藝術插圖（藝術重構）' } },
  { id: 'lokkwan-after', title: '樂群街公園', pages: pagesOf(afterdiv[1]) },
  { id: 'sycamore-before', title: '詩歌舞街', pages: pagesOf(beforediv[2]),
    illustration: { src: sycamoreBeforeArt, alt: '詩歌舞街藝術插圖（候選，藝術重構）' } },
  { id: 'sycamore-after', title: '詩歌舞街', pages: pagesOf(afterdiv[2]),
    illustration: { src: sycamoreAfterArt, alt: '詩歌舞街藝術插圖（候選，藝術重構）' } },
];



const events = [];
window.__hkvEvents = events;
function emit(type, detail = {}) {
  const e = { t: Math.round(performance.now()), type, ...detail };
  events.push(e);
  try { window.parent?.postMessage({ source: 'hkv-preview', event: e }, '*'); } catch { /* ignore */ }
}

function DebugBox({ box, label }) {
  return <div className="pv-debug-box" style={stageBox(box)}><span>{label}</span></div>;
}

function StoryScene({ debug, split }) {
  const [step, setStep] = useState(0);
  const item = STORY_CHAIN[step % STORY_CHAIN.length];
  const [bgDone, setBgDone] = useState(false);
  const useBeats = split === 'beats' && item.beats;
  const text = item.illustration && !useBeats ? STORY_LAYOUT.textWithImage : STORY_LAYOUT.textOnly;
  const segments = useBeats
    ? pagesOf(beforediv[0], item.beats.groups).map((p, i) => (i === 0
      ? { text: p, textBox: STORY_LAYOUT.textWithImage, illustration: { ...item.illustration, box: STORY_LAYOUT.illus, fit: 'fill' } }
      : { text: p, textBox: STORY_LAYOUT.textOnly }))
    : item.pages.map((p) => ({ text: p }));
  useEffect(() => { emit('scene', { story: item.id }); }, [item.id]);
  return (
    <LayeredSceneEntrance key={step} play onSettled={() => setBgDone(true)} settleAfter={260}>
      <EntranceLayer at={0} duration={600} effect="settle">
        <div className="scene-layer" style={{ backgroundImage: 'url(/alpha-v4-1/intro-bg.png)' }} />
      </EntranceLayer>
      <EntranceLayer at={0} duration={0} effect="none" interactiveAt={0}>
        <StoryNarration
          play={bgDone}
          title={{ text: item.title, ...STORY_LAYOUT.title }}
          illustration={!useBeats && item.illustration ? { ...item.illustration, box: STORY_LAYOUT.illus, fit: 'fill' } : undefined}
          segments={segments}
          textBox={text}
          textStyle={STORY_TEXT_STYLE}
          promptBox={STORY_LAYOUT.prompt}
          promptStyle={{ color: '#825b34' }}
          pageMarks={STORY_LAYOUT.marks}
          onEvent={(type, d) => emit(type, { ...d, story: item.id })}
          onContinue={() => { setBgDone(false); setStep((s) => s + 1); }}
        />
      </EntranceLayer>
      {debug && <DebugBox box={text} label="文字區" />}
      {debug && item.illustration && <DebugBox box={STORY_LAYOUT.illus} label="插圖區" />}
    </LayeredSceneEntrance>
  );
}

function IllustratedScene({ debug }) {
  const [round, setRound] = useState(0);
  const [bgDone, setBgDone] = useState(false);
  // 版位換算自 prototype（.story-archive 14.8% / 25.1% / 70.5% / 26.8%；.story-scroll 54% / 27.2%）
  const illus = { x: 133, y: 402, w: 635, h: 429 };
  const text = { x: 133, y: 864, w: 635, h: 435 };
  return (
    <LayeredSceneEntrance key={round} play settleAfter={240} onSettled={() => setBgDone(true)}>
      <EntranceLayer at={0} duration={600} effect="settle">
        <div className="scene-layer" style={{ backgroundImage: 'url(/blank.png)' }} />
      </EntranceLayer>
      <EntranceLayer at={0} duration={0} effect="none" interactiveAt={0}>
        <StoryNarration
          play={bgDone}
          segments={[{
            text: beforediv[0],
            textBox: text,
            illustration: { src: decoderArt, alt: '解碼師在現代工作室以回憶機觀看舊香港的藝術插圖', box: illus, fit: 'fill' },
          }]}
          onEvent={(type, d) => emit(type, { ...d, story: 'illustrated' })}
          onContinue={() => { setBgDone(false); setRound((r) => r + 1); }}
        />
      </EntranceLayer>
      {debug && <DebugBox box={illus} label="插畫區" />}
      {debug && <DebugBox box={text} label="文字區" />}
    </LayeredSceneEntrance>
  );
}

// Alpha v4.1（已批准）：直接使用 Integration Kit 的 HKVAlphaScene 與 Kelvin 原版分層素材
function AlphaScene({ sceneId, debug }) {
  const [round, setRound] = useState(0);
  const boxes = sceneId === 1
    ? [{ id: 'cover-button', x: 160, y: 1289, w: 629, h: 206 }]
    : [{ id: 'intro-back', x: 21, y: 0, w: 180, h: 172 }, { id: 'intro-button', x: 203, y: 1414, w: 538, h: 191 }];
  return (
    <div className="scene-layer" key={round}>
      <HKVAlphaScene
        sceneId={sceneId}
        onPrimary={() => emit('press', { button: sceneId === 1 ? 'cover-start' : 'intro-continue' })}
        onBack={() => emit('press', { button: 'intro-back' })}
      />
      {debug && boxes.map((b) => (
        <div key={b.id} className="pv-debug-box" style={{ position: 'absolute', left: `${b.x / 942 * 100}%`, top: `${b.y / 1670 * 100}%`, width: `${b.w / 942 * 100}%`, height: `${b.h / 1670 * 100}%` }}><span>{b.id}</span></div>
      ))}
      <button type="button" className="pv-replay" onClick={() => setRound((r) => r + 1)} aria-label="重播入場">↻</button>
    </div>
  );
}

// 定位提示頁（2.2｜附件1版型，待團隊審核）：只在預覽中示範，不接 GPS
function GuidanceScene() {
  const [round, setRound] = useState(0);
  return (
    <div className="scene-layer" key={round}>
      <HKVLocationGuidance
        assets={{ text: guidanceText, loc: guidanceLoc, btn: guidanceBtn }}
        onContinue={() => emit('press', { button: 'guidance-continue' })}
        onBack={() => emit('press', { button: 'guidance-back' })}
      />
      <button type="button" className="pv-replay" onClick={() => setRound((r) => r + 1)} aria-label="重播入場">↻</button>
    </div>
  );
}

function GuideScene({ debug }) {
  const next = { x: 213, y: 1374, w: 474, h: 138 };
  const back = { x: 43, y: 14, w: 122, h: 119 };
  return (
    <div className="scene-layer" style={{ backgroundImage: 'url(/1_4.png)' }}>
      <VintageButton variant="baked" box={next} ariaLabel="下一頁遊戲指南" onPress={() => emit('press', { button: 'guide-next' })} />
      <VintageButton variant="baked" glowShape="circle" box={back} ariaLabel="返回首頁" onPress={() => emit('press', { button: 'guide-back' })} />
      {debug && <DebugBox box={next} label="下一頁" />}
      {debug && <DebugBox box={back} label="返回" />}
    </div>
  );
}

function AssetButtonScene({ debug }) {
  const box = { x: 191, y: 1348, w: 524, h: 170 }; // 與 App.jsx scene 7 map_bottom.png 相同
  const [count, setCount] = useState(0);
  return (
    <div className="scene-layer" style={{ backgroundImage: 'url(/blank.png)' }}>
      <div className="pv-counter" style={stageBox({ x: 90, y: 600, w: 720, h: 200 })}>
        已觸發 {count} 次
        <small>（連點測試：冷卻期內的重複點擊會被忽略）</small>
      </div>
      <VintageButton
        variant="asset"
        src="/map_bottom.png"
        box={box}
        label="繼續…"
        labelStyle={{ fontFamily: 'MyCustomFont', fontSize: '1.5rem', lineHeight: '1.2', color: '#3A1301' }}
        onPress={() => { setCount((c) => c + 1); emit('press', { button: 'asset-continue' }); }}
      />
      {debug && <DebugBox box={box} label="熱區 = 圖像框" />}
    </div>
  );
}

function HarbourPreview() {
  const player = useRef(null);
  const [round, setRound] = useState(0);
  return (
    <>
      <HarbourChapter key={round} player={round%2===0?player:null} story={afterdiv[5]}
        onContinue={() => { emit('continue', { story: 'harbour' }); setRound(n => n + 1); }} />
      <HarbourPlayer ref={player} />
    </>
  );
}

const SCENES = {
  harbour: HarbourPreview,
  story: StoryScene,
  illustrated: IllustratedScene,
  cover: (p) => <AlphaScene sceneId={1} {...p} />,
  guide21: (p) => <AlphaScene sceneId={3} {...p} />,
  guidance: GuidanceScene,
  baked: GuideScene,
  asset: AssetButtonScene,
};

export default function PreviewStage({ params }) {
  const sceneId = params.get('scene') || 'story';
  const reduced = params.get('rm') === '1';
  const speed = parseFloat(params.get('speed') || '1') || 1;
  const debug = params.get('debug') === '1';
  const Scene = SCENES[sceneId] || StoryScene;
  const motion = useMemo(() => ({ reducedMotion: reduced ? 'reduce' : 'system', speed }), [reduced, speed]);
  const stageRef = useRef(null);
  const onReady = useCallback(() => emit('stage-ready', { scene: sceneId }), [sceneId]);
  useEffect(onReady, [onReady]);

  return (
    <HKVMotionContext.Provider value={motion}>
      <div className={`screen-container ${reduced ? 'hkv-force-reduced' : ''}`}>
        <div className="stage" ref={stageRef} data-testid="stage">
          <Scene debug={debug} split={params.get('split') || 'proto'} />
        </div>
      </div>
    </HKVMotionContext.Provider>
  );
}
