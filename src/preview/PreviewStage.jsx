import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
// 讀取原有故事文字（內容一字不改）；同時載入 App 的全域樣式與 MyCustomFont
import { beforediv, afterdiv } from '../App.jsx';
import {
  EntranceLayer,
  HKVMotionContext,
  LayeredSceneEntrance,
  StoryNarration,
  VintageButton,
  stageBox,
} from '../components/hkv';
import './preview-stage.css';

/**
 * 嵌入式 9:16 舞台（沿用 App 的 .screen-container / .stage 版面規則）。
 * 只使用 repo 內現有素材；僅作元件驗證，不代表正式場景整合方式。
 */

const STORY_CHAIN = [
  { id: 'opening', label: '回憶解碼師 開場', text: beforediv[0] },
  { id: 'lokkwan-before', label: '樂群街公園 謎題前', text: beforediv[1] },
  { id: 'lokkwan-after', label: '樂群街公園 謎題後', text: afterdiv[1] },
  { id: 'sycamore-before', label: '詩歌舞街 謎題前', text: beforediv[2] },
  { id: 'sycamore-after', label: '詩歌舞街 謎題後', text: afterdiv[2] },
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

function StoryScene({ debug }) {
  const [step, setStep] = useState(0);
  const item = STORY_CHAIN[step % STORY_CHAIN.length];
  const [bgDone, setBgDone] = useState(false);
  useEffect(() => { emit('scene', { story: item.id }); }, [item.id]);
  return (
    <LayeredSceneEntrance key={step} play onSettled={() => setBgDone(true)} settleAfter={260}>
      <EntranceLayer at={0} duration={600} effect="settle">
        <div className="scene-layer" style={{ backgroundImage: 'url(/blank.png)' }} />
      </EntranceLayer>
      <EntranceLayer at={0} duration={0} effect="none" interactiveAt={0}>
        <StoryNarration
          play={bgDone}
          textBox={{ x: 90, y: 220, w: 740, h: 1100 }}
          onEvent={(type, d) => emit(type, { ...d, story: item.id })}
          onContinue={() => { setBgDone(false); setStep((s) => s + 1); }}
        >
          {item.text}
        </StoryNarration>
      </EntranceLayer>
      {debug && <DebugBox box={{ x: 90, y: 220, w: 740, h: 1100 }} label="文字區 90,220 740×1100（同原 scene 7）" />}
    </LayeredSceneEntrance>
  );
}

function IllustratedScene({ debug }) {
  const [round, setRound] = useState(0);
  const [bgDone, setBgDone] = useState(false);
  const illus = { x: 120, y: 240, w: 660, h: 468 };
  const text = { x: 90, y: 760, w: 740, h: 600 };
  return (
    <LayeredSceneEntrance key={round} play settleAfter={240} onSettled={() => setBgDone(true)}>
      <EntranceLayer at={0} duration={600} effect="settle">
        <div className="scene-layer" style={{ backgroundImage: 'url(/blank.png)' }} />
      </EntranceLayer>
      <EntranceLayer at={0} duration={0} effect="none" interactiveAt={0}>
        <StoryNarration
          play={bgDone}
          segments={[{
            text: beforediv[2],
            textBox: text,
            // 測試素材：沿用 repo 現有提示圖 8h.png；正式故事插畫待設計團隊提供
            illustration: { src: '/8h.png', alt: '測試圖像', box: illus, fit: 'contain' },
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

function CoverScene({ debug }) {
  const [round, setRound] = useState(0);
  const btn = { x: 175, y: 1251, w: 556, h: 151 }; // 與 App.jsx scene 1 熱區相同
  return (
    <LayeredSceneEntrance key={round} play>
      <EntranceLayer at={0} duration={900} effect="settle">
        <div className="scene-layer" style={{ backgroundImage: 'url(/1_1.png)' }} />
      </EntranceLayer>
      <EntranceLayer at={0} duration={0} effect="none" interactiveAt={900}>
        <VintageButton
          variant="baked"
          box={btn}
          ariaLabel="開始遊戲"
          onPress={() => { emit('press', { button: 'cover-start' }); }}
        />
      </EntranceLayer>
      {debug && <DebugBox box={btn} label="開始熱區（原座標）" />}
      <button type="button" className="pv-replay" onClick={() => setRound((r) => r + 1)} aria-label="重播入場">↻</button>
    </LayeredSceneEntrance>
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

const SCENES = {
  story: StoryScene,
  illustrated: IllustratedScene,
  cover: CoverScene,
  guide: GuideScene,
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
          <Scene debug={debug} />
        </div>
      </div>
    </HKVMotionContext.Provider>
  );
}
