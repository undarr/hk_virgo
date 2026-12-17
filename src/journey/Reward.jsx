import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from '../components/hkv';
import { artwork } from '../web/art';
import PuzzleSuccessScene from '../scenes/PuzzleSuccessScene';
import { slots, pieceArt } from './flow';
import { Collection, Piece } from './Album';
import './reward.css';

export default function Reward({ id, previous, onFinish }) {
  const reduced = useReducedMotion();
  const complete = useRef(onFinish);
  const ended=useRef(false);
  function finish() {
    if(ended.current)return;
    ended.current=true;
    complete.current();
  }
  const storyOnly = id===6;
  const intro = id===9;
  const [phase,setPhase] = useState(storyOnly?'piece':'key');
  const [landed,setLanded] = useState(false);
  useEffect(()=>{complete.current=onFinish;},[onFinish]);
  useEffect(()=>{
    let cancelled=false;
    const timers=[];
    const later=(fn,delay)=>timers.push(setTimeout(fn,delay));
    const load=src=>{const img=new Image(); img.src=src; return img.decode();};
    const keyOnly = id === null;
    function fly() {
      setPhase('piece');
      later(()=>setLanded(true),reduced?570:2970);
      later(finish,reduced?1800:4350);
    }
    if (storyOnly) {
      fly();
      return ()=>timers.forEach(clearTimeout);
    }
    const assets=keyOnly ? [] : ['/journey/reward.webp','/harbour/collection.webp',artwork(pieceArt(id))];
    const minTime=reduced ? 1050 : 2250;
    Promise.all([new Promise(resolve=>later(resolve,minTime)),Promise.race([
      Promise.allSettled(assets.map(load)),new Promise(resolve=>later(resolve,3500))
    ])]).then(()=>{
      if(cancelled)return;
      if(keyOnly){finish();return;}
      fly();
    });
    return ()=>{cancelled=true; timers.forEach(clearTimeout);};
  },[id,reduced,storyOnly]);

  if(phase==='key')return <PuzzleSuccessScene/>;
  const [x,y,w,h]=slots[id];
  const centerX=(x+w/2)/942*100, centerY=(y+h/2)/1669*100;
  const title = '已獲得記憶碎片';
  return <section className="piece-sequence" data-landed={landed} aria-label={title}>
    <div className="piece-award">
      <div className="piece-radiance"/>
      <h2>{title}</h2><p>{intro ? '八個回憶地點已開啟' : '新的回憶已解鎖'}</p>
    </div>
    <Collection ids={previous} count={previous.length+Number(landed)}/>
    <p className="album-replay-tip" data-visible={landed}>可於地圖右上角選單「回憶集」重溫故事</p>
    <div className="piece-flight" style={{'--dx':(50-centerX)+'%','--dy':(29-centerY)+'%',
      '--size':1.65,transformOrigin:centerX+'% '+centerY+'%'}}>
      <Piece id={id}/>
    </div>
    {landed && <button type="button" className="album-finish" aria-label="關閉記憶碎片" onClick={finish}/>}
  </section>;
}
