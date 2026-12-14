import { useEffect, useRef, useState } from 'react';
import { InkBleedText, useReducedMotion } from '../components/hkv';
import { paintPaper } from './paper.js';
import './map.css';

const notes = [
  ['你喺地圖上嘅位置','藍色圓點代表你目前嘅 GPS 位置。留意地圖提示，就可以開始尋找回憶鎖匙。','輕按畫面繼續'],
  ['回憶碎片','請按右上角亮起嘅拼圖按鈕，打開記憶碎片收藏頁。','請按亮起的拼圖按鈕'],
  ['遇到困難點算？','請按右上角亮起嘅協助按鈕，打開協助頁了解提示功能。','請按亮起的協助按鈕'],
];

function GuidePaper({ step, next }) {
  const ink = useRef(null);
  const ref = useRef(null);
  const reduced = useReducedMotion();
  const [done,setDone] = useState(reduced);
  const [title,body,prompt] = notes[step];
  useEffect(()=>{
    const image = new Image();
    image.onload = ()=>paintPaper(image,ref.current);
    image.src='/journey/guide.webp';
    return ()=>{ image.onload=null; };
  },[]);
  function turn() {
    if (done) next();
    else { ink.current?.complete(); setDone(true); }
  }
  return <>
    <div className="guide-paper">
    <canvas ref={ref} aria-hidden="true" />
    <div className="guide-copy">
      <h2>{title}</h2>
      <InkBleedText ref={ink} onComplete={()=>setDone(true)}>{body}</InkBleedText>
      <div className="guide-foot" data-ready={done}>{prompt}</div>
    </div>
    </div>
    {step===0 && <button className="guide-next" aria-label={done ? prompt : '顯示全部文字'} onClick={turn}/>}
  </>;
}

export default function MapGuide({ status, destination, enter, step, next, open }) {
  const teaching = step < notes.length;
  return <div className="map-guide" data-teaching={teaching}>
    {teaching && <GuidePaper key={step} step={step} next={next} />}
    <div className="map-banner">
      {teaching ? <span>大角咀探索地圖</span> : <img src="/journey/logo.webp" alt="大角咀探索地圖"/>}
      {['查看記憶碎片','開啟協助選單'].map((label,i)=>
        <button key={label} disabled={teaching && step!==i+1} data-lit={step===i+1}
          aria-label={label} onClick={()=>open(i===0?2:4)}>
          <img src={i===0?'/journey/album.webp':'/journey/help.webp'} alt=""/>
        </button>)}
    </div>
    {!teaching && <>
      <div role="status" className="map-label">{status.replace(/^(📍|💡)/u,'')}</div>
      {destination && <button className="map-enter" onClick={enter}>進入{destination}</button>}
    </>}
  </div>;
}
