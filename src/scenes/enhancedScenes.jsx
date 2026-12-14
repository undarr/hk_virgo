import HKVAlphaScene from '../alpha/HKVAlphaScene.jsx';
import HKVLocationGuidance from '../alpha/HKVLocationGuidance.jsx';
import PuzzleSuccessScene from './PuzzleSuccessScene.jsx';
import StoryScene from './StoryScene.jsx';
import HarbourChapter from './harbour/HarbourChapter.jsx';
import { isStoryScene } from './storyLayout';
import { RELEASE_UI } from './releaseConfig';
// 2.2 專屬分層：暫用整合 Preview 擷取的 webp，待 Kelvin 原檔替換（版位不變）
import guidanceText from '../alpha/assets/guidance-text.webp';
import guidanceLoc from '../alpha/assets/guidance-loc.webp';
import guidanceBtn from '../alpha/assets/guidance-btn.webp';

/**
 * 正式場景的 UI 加強層（Track A）。
 *
 * 只替換「畫面」：每個加強場景都呼叫原有 SCENES 設定裡的 func（goToScene、enablelocation 等），
 * 所以場景流程、GPS、謎題驗證與完成條件完全沿用原程式。
 * 回傳 null 代表該場景維持原樣。
 *
 * ctx：{ act（= App 的 handleSceneAction）, busy（轉場中）, beforediv, afterdiv, tasks（INITIAL_TASKS） }
 */

export function getEnhancement(sceneId, scene, ctx) {
  if (!scene) return null;
  if (sceneId === 1 && RELEASE_UI.cover.enabled) {
    return {
      hideWallpaper: true,
      hideKeys: ['1'],
      node: <HKVAlphaScene sceneId={1} onPrimary={() => ctx.act(scene.divs[1]?.func)} />,
    };
  }
  if (sceneId === 2 && RELEASE_UI.gameGuide.enabled) {
    // Kit 內部以 sceneId≠1 代表「遊戲指南」版面；正式對應 App scene 2（原 1_4.png）
    return {
      hideWallpaper: true,
      hideKeys: ['1', '2'],
      node: <HKVAlphaScene sceneId={3} onPrimary={() => ctx.act(scene.divs[1]?.func)} onBack={() => ctx.act(scene.divs[2]?.func)} />,
    };
  }
  if (sceneId === 3 && RELEASE_UI.locationGuidance.enabled) {
    return {
      hideWallpaper: true,
      hideKeys: ['1', '2'],
      node: (
        <HKVLocationGuidance
          assets={{ text: guidanceText, loc: guidanceLoc, btn: guidanceBtn }}
          onContinue={() => ctx.act(scene.divs[1]?.func)}
          onBack={() => ctx.act(scene.divs[2]?.func)}
        />
      ),
    };
  }
  if (sceneId === 50) {
    return {
      hideWallpaper: true,
      node: <div className="harbour-arrival" aria-label="已到達大同新邨"><div /><div /><div /></div>,
    };
  }
  if (sceneId === 58) {
    return {
      hideWallpaper: true,
      node: <HarbourChapter player={scene.player} busy={ctx.busy} story={ctx.afterdiv[5]}
        previous={scene.previous} onContinue={() => ctx.act(scene.onContinue)} />,
    };
  }
  if (sceneId === 9 && RELEASE_UI.puzzleSuccess?.enabled) {
    return { hideWallpaper: true, hideKeys: [], node: <PuzzleSuccessScene /> };
  }
  if (RELEASE_UI.story.enabled && isStoryScene(scene)) {
    return { hideWallpaper: true, hideKeys: ['1', '2'], node: <StoryScene scene={scene} ctx={ctx} /> };
  }
  return null;
}
