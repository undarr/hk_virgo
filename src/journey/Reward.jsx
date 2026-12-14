import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from '../components/hkv';
import { artwork } from '../web/art';
import PuzzleSuccessScene from '../scenes/PuzzleSuccessScene';
import { slots, pieceArt } from './flow';
import './reward.css';

export function Collection({ ids }) {
  return <div className="piece-grid">
    <img src="/harbour/collection.webp" alt="記憶碎片收藏"/>
    {ids.map(id=><img key={id} className={'piece-'+id} src={artwork(pieceArt(id))} alt=""/>)}
    <span>{ids.length}</span>
  </div>;
}

export default function Reward({ id, previous, onFinish }) {
  const reduced = useReducedMotion();
  const complete = useRef(onFinish);
  const [phase,setPhase] = useState([5,6].includes(id)?'preparing':'key');
  const [landed,setLanded] = useState(false);
  useEffect(()=>{complete.current=onFinish;},[onFinish]);
  useEffect(()=>{
    let cancelled=false;
    const timers=[];
    const later=(fn,delay)=>timers.push(setTimeout(fn,delay));
    const load=src=>{const img=new Image(); img.src=src; return img.decode();};
    const keyOnly = id === 9 || id === null;
    const assets=keyOnly ? [] : ['/journey/reward.webp','/harbour/collection.webp',artwork(pieceArt(id))];
    const minTime=[5,6].includes(id) ? 320 : reduced ? 850 : 2250;
    Promise.all([new Promise(resolve=>later(resolve,minTime)),Promise.race([
      Promise.allSettled(assets.map(load)),new Promise(resolve=>later(resolve,3500))
    ])]).then(()=>{
      if(cancelled)return;
      if(keyOnly){complete.current();return;}
      setPhase('piece');
      later(()=>setLanded(true),reduced?570:2970);
      later(()=>complete.current(),reduced?1450:4140);
    });
    return ()=>{cancelled=true; timers.forEach(clearTimeout);};
  },[id,reduced]);

  if(phase==='key')return <PuzzleSuccessScene/>;
  if(phase!=='piece')return null;
  const [x,y,w,h]=slots[id];
  const centerX=(x+w/2)/942*100, centerY=(y+h/2)/1669*100;
  return <section className="piece-sequence" data-landed={landed} aria-label="已獲得記憶碎片">
    <div className="piece-award">
      <div className="piece-radiance"/>
      <h2>已獲得記憶碎片</h2><p>新的回憶已解鎖</p>
    </div>
    <Collection ids={previous}/>
    <img className={'piece-flight piece-'+id} src={artwork(pieceArt(id))} alt=""
      style={{'--dx':(50-centerX)+'%','--dy':(33-centerY)+'%',transformOrigin:centerX+'% '+centerY+'%'}} />
    <span role="status" className="piece-count">{previous.length+Number(landed)}</span>
  </section>;
}
