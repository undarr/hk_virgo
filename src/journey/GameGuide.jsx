import { useRef, useState } from 'react';
import { HKV_MOTION, InkBleedText, useReducedMotion } from '../components/hkv';
import { artwork } from '../web/art';
import './game-guide.css';

const exploration = [
  [980, '走訪八個地點', '走進地圖上的粗線框，觀察四周，\n解開謎題，收集回憶碎片。'],
  [2360, '記下沿途線索', '把重要資料截圖或抄下來，\n往後解謎時可能會用得上。'],
  [3730, '拼出完整故事', '集齊九塊碎片後，便可坐下來，\n慢慢推敲第二階段的故事謎題。'],
];
const preparation = [
  [1720, '電量與網絡', '備妥流動電源，確保網絡穩定。',
    <><rect x="2.5" y="9" width="24" height="14" rx="2"/><path d="M30 14v4m-14-6-4 5h6l-4 4"/></>],
  [2910, '衣着與天氣', '穿舒適的鞋，備好雨具或防曬用品。',
    <path key="umbrella" d="M2 15a14.1 13 0 0 1 28 0c-2-2-5-2-8 0-3-2-9-2-12 0-3-2-6-2-8 0ZM16 15v11a3 3 0 0 1-6 0M10 15Q10 6 16 2Q22 6 22 15M16 2V1"/>],
  [4100, '只用眼睛觀察', '請勿破壞設施或取走現場物品。',
    <><path d="M1.4 16Q16-4 30.6 16Q16 36 1.4 16Z"/><circle cx="16" cy="16" r="6"/><circle cx="16" cy="16" r="2" fill="#823318"/></>],
  [5290, '安全第一', '留意車輛，停在安全處才看手機。',
    <><path d="M16 2 28 7v7q0 11-12 16Q4 25 4 14V7Z"/><path d="m10 16 4 4 8-9"/></>],
];

export default function GameGuide({ second, next, back }) {
  const reduced = useReducedMotion();
  const [ready,setReady] = useState(reduced);
  const [skip,setSkip] = useState(false);
  const readyAt = useRef(0);
  const rows = useRef({});
  const entries = second ? preparation : exploration;
  function completed() {
    if (Object.values(rows.current).every(row=>row?.isComplete)) {
      readyAt.current = performance.now() + (reduced ? 0 : HKV_MOTION.story.readyGuard);
      setReady(true);
    }
  }
  function ink(text,delay,as='div') {
    return <InkBleedText ref={el=>{rows.current[delay]=el;}} as={as} delay={delay}
      className={as==='div'?'guide-body':''} startDelay={0} lineDuration={880} lineStagger={480}
      onComplete={completed}>{text}</InkBleedText>;
  }
  function advance() {
    if (!ready) {
      setSkip(true);
      Object.values(rows.current).forEach(row=>row?.complete());
    } else if (performance.now()>=readyAt.current) next();
  }
  return <section className="game-guide" data-second={second} data-skip={skip || reduced}
    aria-label={'遊戲指南 '+(second?'2':'1')+'/2'}>
    {second && <button className="back" type="button" aria-label="返回上一頁"
      style={{backgroundImage:'url('+artwork('/alpha-v4-1/intro-back.png')+')'}} onClick={back}/>}
    <header className="head">
      <div className="kicker"><span>遊戲指南<b>{second?2:1}<i>/</i>2</b></span></div>
      {ink(second?'出發前準備':'走進大角咀',160,'h1')}
    </header>
    {second ? <>
      <img className="kit" alt="" src="/journey/opening-8.webp"/>
      <div className="deadline">
        <h2><b>14</b>天內完成</h2>
        {ink('遊戲開始後便會計時，\n逾期將無法再次進入。',670)}
      </div>
    </> : <div className="panorama" role="img" aria-label="大角咀舊海岸鳥瞰圖"/>}
    <ol className="entries">
      {entries.map(([delay,title,body,icon],i)=>
        <li key={title} style={{'--show':(delay-140)+'ms'}}>
          {icon ? <svg viewBox="0 0 32 32" aria-hidden="true">{icon}</svg> :
            <div className="num"><span>0{i+1}</span></div>}
          <div>{ink(title,delay,'h2')}{ink(body,delay+480)}</div>
        </li>)}
    </ol>
    <button type="button" className="readtap" onClick={advance} aria-label={ready?'輕按畫面繼續':'顯示全部文字'}>
      <span className="hkv-story__prompt" data-visible={ready}>
        <span className="hkv-story__rule"/>輕按畫面繼續<span className="hkv-story__rule"/>
      </span>
    </button>
  </section>;
}
