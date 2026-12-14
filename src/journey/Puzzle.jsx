import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from '../components/hkv';
import { revealPuzzle } from './stars';
import './puzzle.css';

export default function Puzzle({id,src,children}) {
  const ref=useRef(null);
  const reduced=useReducedMotion();
  const [done,setDone]=useState(false);
  const ready=reduced||done;
  useEffect(()=>{
    if(ready)return;
    const run=new AbortController();
    const image=new Image();
    image.src=src;
    const finish=()=>{if(!run.signal.aborted)setDone(true);};
    image.decode().then(()=>{
      if(!run.signal.aborted)revealPuzzle(ref.current,id,image,finish,run.signal);
    }).catch(finish);
    return ()=>run.abort();
  },[id,src,ready]);
  return <div className="puzzle" data-ready={ready}>
    <div className="puzzle-controls" inert={!ready}>{children}</div>
    {!ready && <canvas ref={ref} className="puzzle-reveal" onClick={()=>setDone(true)}/>}
  </div>;
}
