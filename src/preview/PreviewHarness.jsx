import { useEffect, useMemo, useState } from 'react';
import './preview-harness.css';

/** QA 外殼：以 iframe 模擬不同裝置視窗，讓 .stage 的 vw / dvh 計算與真機一致。 */

const SCENES = [
  { id: 'story', name: '故事頁 · Ink Bleed v3', note: '解碼師開場（5 頁）→ 樂群街前/後 → 詩歌舞街前/後。Ink Bleed 已移植 v3 演算法與時間。插圖：解碼師、樂群街 B 已選；詩歌舞街為候選（藝術重構）。顯示中第一下補完，完成後下一下繼續。' },
  { id: 'harbour', name: '大同新邨 · 回憶放映', note: '碎片歸位後輕按「繼續閱讀」進入影片。放映完畢會接回船塢原文。預覽頁讀完會循環播放，正式遊戲會返回地圖。' },
  { id: 'illustrated', name: '插畫頁 · Organic Ink Reveal B（單頁）', note: '單獨示範插圖墨跡。插圖為整合 Preview 擷取的壓縮 webp，只供預覽。' },
  { id: 'cover', name: 'Cover v4.1（已批准）', note: 'Alpha v4.1 Integration Kit：Kelvin 原版分層、副題／主標題墨跡、重疊入場；按鈕已換成共用 VintageButton。輕按畫面可略過入場。' },
  { id: 'guide21', name: '遊戲指南（2.1 v2，已批准方向）', note: 'Alpha v4.1 Kit 的 2.1 分層其實是「遊戲指南」（現 App scene 2 / 1_4.png）。Kit 誤接到 scene 3，整合時會改接 scene 2。' },
  { id: 'guidance', name: '定位提示（2.2 v2，待團隊審核）', note: '「我們需要確定您目前的位置」逐行墨跡 → 文字完成後地圖與定位標記 → 原版黃銅「繼續」。版位與時間沿用 Codex demo；2.2 專屬分層暫用 Preview 擷取的 webp。不接 GPS。' },
  { id: 'baked', name: '舊指南頁 · 背景內建按鈕', note: '1_4.png 的「下一頁」與左上返回鍵，沿用原熱區座標。按下只出現柔邊暖金光。' },
  { id: 'asset', name: '獨立按鈕 · map_bottom.png', note: '獨立 PNG：圖像本身下沉與回彈，光沿透明邊緣；連點冷卻測試。' },
];

const DEVICES = [
  { id: 'se', name: 'iPhone SE', w: 375, h: 667 },
  { id: 'ip15', name: 'iPhone 15', w: 393, h: 852 },
  { id: 's8', name: 'Galaxy S8', w: 360, h: 740 },
  { id: 'px7', name: 'Pixel 7', w: 412, h: 915 },
  { id: 'ipad', name: 'iPad 10', w: 820, h: 1180 },
];

export default function PreviewHarness() {
  const q = new URLSearchParams(window.location.search);
  const [scene, setScene] = useState(q.get('scene') || 'story');
  const [device, setDevice] = useState(q.get('device') || 'ip15');
  const [matrix, setMatrix] = useState(false);
  const [rm, setRm] = useState(false);
  const [speed, setSpeed] = useState('1');
  const [debug, setDebug] = useState(false);
  const [split, setSplit] = useState(q.get('split') || 'proto');
  const [nonce, setNonce] = useState(0);
  const [log, setLog] = useState([]);

  useEffect(() => {
    const onMsg = (e) => {
      if (e.data?.source !== 'hkv-preview') return;
      setLog((l) => [e.data.event, ...l].slice(0, 60));
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, []);

  const src = useMemo(
    () => `/preview.html?embed=1&scene=${scene}&rm=${rm ? 1 : 0}&speed=${speed}&debug=${debug ? 1 : 0}&split=${split}&n=${nonce}`,
    [scene, rm, speed, debug, split, nonce],
  );
  const current = SCENES.find((s) => s.id === scene);
  const devices = matrix ? DEVICES : DEVICES.filter((d) => d.id === device);
  const zoom = matrix ? 0.62 : 1;

  return (
    <div className="pvh">
      <header className="pvh-bar">
        <strong>HKVIRGO · Batch A 動效預覽</strong>
        <label>場景
          <select value={scene} onChange={(e) => { setScene(e.target.value); setLog([]); }}>
            {SCENES.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </label>
        <label>裝置
          <select value={device} disabled={matrix} onChange={(e) => setDevice(e.target.value)}>
            {DEVICES.map((d) => <option key={d.id} value={d.id}>{d.name} {d.w}×{d.h}</option>)}
          </select>
        </label>
        <label><input type="checkbox" checked={matrix} onChange={(e) => setMatrix(e.target.checked)} /> 多裝置並排</label>
        <label>速度
          <select value={speed} onChange={(e) => setSpeed(e.target.value)}>
            <option value="0.5">0.5×</option>
            <option value="1">1×（標準）</option>
            <option value="1.5">1.5×（2.2 待審：快 50%）</option>
            <option value="2">2×</option>
          </select>
        </label>
        {scene === 'story' && (
          <label>開場分頁
            <select value={split} onChange={(e) => setSplit(e.target.value)}>
              <option value="proto">A｜prototype 5 頁（插圖常駐）</option>
              <option value="beats">B｜建議 8 頁（一頁一情節）</option>
            </select>
          </label>
        )}
        <label><input type="checkbox" checked={rm} onChange={(e) => setRm(e.target.checked)} /> 減少動態</label>
        <label><input type="checkbox" checked={debug} onChange={(e) => setDebug(e.target.checked)} /> 顯示熱區</label>
        <button type="button" onClick={() => { setNonce((n) => n + 1); setLog([]); }}>重新載入</button>
      </header>
      <p className="pvh-note">{current?.note}</p>
      <main className="pvh-main">
        <div className="pvh-frames">
          {devices.map((d) => (
            <figure key={d.id} className="pvh-device" style={{ width: d.w * zoom, height: d.h * zoom + 22 }}>
              <figcaption>{d.name} · {d.w}×{d.h}</figcaption>
              <iframe
                allowFullScreen
                title={`${d.name} preview`}
                src={src}
                width={d.w}
                height={d.h}
                style={{ transform: `scale(${zoom})`, transformOrigin: '0 0' }}
              />
            </figure>
          ))}
        </div>
        <aside className="pvh-log">
          <h2>事件紀錄</h2>
          <ol>
            {log.map((e, i) => (
              <li key={`${e.t}-${i}`}><code>{e.t}ms</code> {e.type}{e.story ? ` · ${e.story}` : ''}{e.button ? ` · ${e.button}` : ''}{e.index != null ? ` · 段${e.index}` : ''}</li>
            ))}
          </ol>
        </aside>
      </main>
    </div>
  );
}
