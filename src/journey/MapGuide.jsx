import { useEffect, useRef, useState } from 'react';
import { InkBleedText, useReducedMotion } from '../components/hkv';
import { paintPaper } from './paper.js';
import { INITIAL_TASKS } from '../web/district.js';
import './map.css';

const notes = [
  ['你喺地圖上嘅位置','藍點代表你嘅位置。探索時，輕按左上角指南針，開啟方向感應。藍點旁嘅箭嘴會顯示你面向邊一方。','輕按畫面繼續'],
  ['回憶碎片',<>打開右上角選單，按「謎題進度」<br/>就可以睇到已收集嘅記憶碎片。</>,'請按亮起嘅「謎題進度」'],
  ['遇到困難點算？',<>喺右上角選單按「遊戲協助」，<br/>了解點樣使用提示。</>,'請按亮起嘅「遊戲協助」'],
  ['行到邊度先算到？',<>請行入粗線框內，再開始搵線索。<br/>外圍半透明區只用嚟輔助定位，<br/>如果提早收到到達提示，請繼續行入框內。</>,'輕按畫面繼續'],
];

function GuidePaper({ step, next }) {
  const canTurn=step===0 || step===3;
  const ink = useRef(null);
  const ref = useRef(null);
  const reduced = useReducedMotion();
  const [done,setDone] = useState(reduced);
  const [title,body,prompt] = notes[step];
  useEffect(()=>{
    const image = new Image();
    image.onload = ()=>paintPaper(image,ref.current,{showLocation:step===0});
    image.src='/journey/guide.webp';
    return ()=>{ image.onload=null; };
  },[step]);
  function turn() {
    if (done) next();
    else ink.current?.complete();
  }
  return <>
    <div className="guide-paper" data-step={step}>
      <canvas ref={ref} aria-hidden="true" />
      <div className="guide-copy">
        <h2>{step===3 && <i className="range-sample" aria-hidden="true"/>}{title}</h2>
        <InkBleedText ref={ink} onComplete={()=>setDone(true)}>{body}</InkBleedText>
        <div className="guide-foot" data-ready={done} data-continue={canTurn}>{prompt}</div>
      </div>
    </div>
    {canTurn && <button className="guide-next" aria-label={done ? prompt : '顯示全部文字'} onClick={turn}/>}
  </>;
}

const stops=Object.values(INITIAL_TASKS);

function MapMenu({step,teaching,open,controls,records,completed}) {
  const [panel,show]=useState(null);
  const unlocked=[{id:9,label:'大角咀'},...stops].filter(({id})=>completed[id]);
  const toggle=useRef(null);
  const spotlight=step===1 || step===2;
  const expanded=spotlight || !!panel;
  useEffect(()=>{
    if (!panel) return;
    const close=e=>{
      if (e.key==='Escape') {show(null);toggle.current?.focus({preventScroll:true});}
    };
    document.addEventListener('keydown',close);
    return ()=>document.removeEventListener('keydown',close);
  },[panel]);
  function launch(id) {
    show(null);
    open(id);
  }
  return <>
    {panel && <button className="map-cover" aria-label="收起選單" onClick={()=>show(null)}/>}
    <button ref={toggle} className="map-toggle" aria-label="地圖選單" disabled={teaching}
      aria-expanded={expanded} onClick={()=>show(panel?null:'menu')}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6H20M4 12H20M4 18H20"/></svg>
    </button>
    {expanded && <div className="map-menu" data-panel={panel || 'menu'}>
      {panel==='walk' ? <>
        <h3>步行路線</h3>
        <div className="walk-choices">
          {stops.map(station=><button key={station.id} aria-label={'步行前往'+station.label} onClick={()=>{controls.walk(station);show(null);}}>
            {station.label}
          </button>)}
        </div>
        <p>路線只供參考，請依照現場路牌及過路設施行走。</p>
        <a href={controls.walkwaySource} download="walkways.json">© OpenStreetMap contributors · ODbL</a>
      </> : panel==='records' ? <>
        <h3>對話紀錄</h3>
        {!unlocked.length && <p>完成關卡後，可以喺呢度重溫故事。</p>}
        {unlocked.map(({id,label})=>
          <details key={id}><summary>{label}</summary><p>{records[id]}</p></details>)}
      </> : <>
        <button aria-label="查看記憶碎片" data-lit={step===1} className="map-pieces" disabled={teaching && step!==1} onClick={()=>launch(2)}>謎題進度</button>
        {!teaching && <button className="map-records" onClick={()=>show('records')}>對話紀錄</button>}
        {!teaching && controls.walk && <button onClick={()=>show('walk')}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 1L23 12 12 23 1 12Z"/><path fill="#ffe5b8" d="M7 16V10H13V7L18 11 13 15V12H9V16Z"/></svg>
          步行路線</button>}
        <button aria-label="開啟協助選單" data-lit={step===2} className="map-assist" disabled={teaching && step!==2} onClick={()=>launch(4)}>遊戲協助</button>
      </>}
    </div>}
  </>;
}

function WalkSummary({controls,status}) {
  const {route,goal,cancel}=controls;
  const info=!route ? status || '未搵到附近步道' : route.arrived ? '已進入粗線框' :
    '約 '+Math.max(5,Math.round(route.metres/5)*5)+' 米 · '+Math.max(1,Math.ceil(route.metres/70))+' 分鐘'+(route.stairs?' · 有樓梯':'');
  return <div className="walk-summary">
    <div><b>{goal.label}</b><span>{info}</span>
      {route?.gap>18 && <small>請先前往附近步道</small>}</div>
    <button aria-label="結束步行路線" onClick={cancel}>×</button>
  </div>;
}

export default function MapGuide({ status, destination, enter, step, next, open, loading, controls, records, completed }) {
  const [range,showRange]=useState(false);
  const teaching=step<3;
  const page=step===0 && range ? 3 : step;
  const entryLabel = loading ? '正在開啟回憶…' : '進入'+destination;
  return <div className="map-guide" data-teaching={teaching} data-spotlight={step===1 || step===2}>
    {teaching && <GuidePaper key={page} step={page} next={page===0 ? ()=>showRange(true) : next} />}
    <MapMenu step={step} teaching={teaching} open={open} controls={controls} completed={completed} records={records}/>
    {!teaching && <>
      {controls.goal ? <WalkSummary controls={controls} status={status}/> : status && <div role="status" className="map-label" data-wide={status.length>14}>{status.replace(/^(📍|💡)/u,'')}</div>}
      {(destination || loading) && <button className="map-enter" disabled={loading} onClick={enter} aria-label={entryLabel}>
        {!loading
          ? <span>進入<span className="entry-place">{destination}</span></span>
          : entryLabel}
      </button>}
    </>}
  </div>;
}
