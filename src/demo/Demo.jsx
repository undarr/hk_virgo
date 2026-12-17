import { useEffect, useRef, useState } from 'react';
import App from '../App.jsx';
import { INITIAL_TASKS } from '../web/district.js';
import { demoPosition } from './position.js';
import RoutePreview from './RoutePreview';
import WalkControls from './WalkControls';
import { albumOrder, puzzleIds } from '../journey/flow';
import Restart from '../journey/Restart';
import './demo.css';

function StationMenu({ navigate, busy, completed, collected, scene, stationsOpen, saveStatus, reset }) {
  const sheet = useRef(null);
  const [quick,showQuick] = useState(puzzleIds.includes(scene));
  const choose = id => {
    sheet.current.close();
    navigate(id);
  };
  const stages = quick
    ? [91,11,21,22,31,41,51,71,81].map(id=>({
        id, label:id===91?'大角咀羅盤':id===21?'詩歌舞街 · 上':id===22?'詩歌舞街 · 下':INITIAL_TASKS[Math.floor(id/10)].label,
      }))
    : Object.values(INITIAL_TASKS);
  const onMap = scene === 5 && stationsOpen;
  return <>
    <header className="demo-strip">
      <span><i aria-hidden="true"/>試玩版 <small>{saveStatus==='saved'?'・模擬定位':saveStatus==='stale'?'・請重新整理':'・未能儲存'}</small></span>
      <button type="button" disabled={busy} onClick={()=>{showQuick(puzzleIds.includes(scene));sheet.current.showModal();}} aria-haspopup="dialog">
        {onMap ? '切換地點' : '選擇關卡'} <b aria-hidden="true">⌄</b>
      </button>
    </header>
    <dialog ref={sheet} className="demo-sheet" aria-labelledby="demo-title"
      onClick={e=>{if(e.target===sheet.current)sheet.current.close();}}>
      <section>
        <button className="demo-close" aria-label="關閉關卡選單" onClick={()=>sheet.current.close()}>×</button>
        <small>大角咀探索地圖　 ·　試玩版</small>
        <h2 id="demo-title">選擇關卡</h2>
        <div className="demo-mode">
          <button aria-pressed={!quick} onClick={()=>showQuick(false)}>模擬到達</button>
          <button aria-pressed={quick} onClick={()=>showQuick(true)}>直達謎題</button>
        </div>
        {quick ? <>
          <p>想先看片，請選「大同新邨 · 影片」。下方可直接試排菲林。</p>
          <div className="demo-actions">
            <button onClick={()=>choose(59)}>大同新邨 · 影片</button>
            <button onClick={()=>choose(69)}>港灣豪庭 · 故事</button>
          </div>
        </> : <>
        <p>揀一個起點，輕按另一個地標，再按「步行導航」同「模擬步行」。亦可用左下角箭嘴自行移動。</p>
        <div className="demo-actions">
          <button onClick={()=>choose(0)}>GPS 教學</button>
          <button onClick={()=>choose(9)}>大角咀 · 羅盤</button>
        </div>
        </>}
        <div className="demo-divider">{quick?'九頁謎題':'直接試玩八站'} <span>碎片　{collected.length} / {albumOrder.length}</span></div>
        <div className="demo-stops">
          {stages.map(({id,label},i)=>
            <button key={id} onClick={()=>choose(id)} aria-label={(quick?'直達':'模擬到達')+label}>
              <span>{quick ? '0'+(i+1) : completed[id] ? '✓' : '0'+id}</span>{label}
              {id===5 && <small>首站</small>}
              {id===6 && <small>研發中</small>}
              {id===51 && <small>菲林</small>}
            </button>)}
        </div>
        <footer role="status">{saveStatus==='saved' ? '進度已自動儲存。用同一部裝置、同一個瀏覽器就可以繼續。'
          : saveStatus==='stale' ? '另一分頁已重新開始。請重新整理以載入最新進度。'
          : '瀏覽器未能儲存進度。關閉或重新整理可能會失去進度。'}</footer>
        <div className="demo-options">
          <button className="demo-home" onClick={()=>choose('home')}>返回首頁</button>
          <Restart count={collected.length} reset={reset}/>
        </div>
      </section>
    </dialog>
  </>;
}

export default function Demo() {
  const params = new URLSearchParams(window.location.search);
  const id = Number(params.get('puzzle'));
  const station = puzzleIds.includes(id) ? 0 : Number(params.get('station'));
  const route=INITIAL_TASKS[station] && INITIAL_TASKS[Number(params.get('route'))];
  const [provider] = useState(demoPosition);
  useEffect(()=>{
    // A testing shortcut is a one-time destination. Refresh resumes play.
    if (!puzzleIds.includes(id) && !INITIAL_TASKS[station]) return;
    const url=new URL(window.location.href);
    url.searchParams.delete('station');
    url.searchParams.delete('route');
    url.searchParams.delete('puzzle');
    window.history.replaceState(window.history.state,'',url);
  },[id,station]);
  return <App route={route} demoPuzzle={id} demoStation={station} locationProvider={provider} DemoMenu={StationMenu} WalkControls={WalkControls} RoutePreview={RoutePreview}/>;
}
