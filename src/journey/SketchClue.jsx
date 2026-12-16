import { memo, useEffect, useRef, useState } from 'react';
import { Icon, Plate } from './Instrument';
import { puzzles } from './puzzles';
import './sketch.css';

const inks=[['朱紅','#c82e20'],['靛藍','#1957a8'],['孔雀綠','#007766']];
const clue=puzzles[21];
const [, , width,height]=clue.box;
const label='兩行點線組成的數字線索';

const Marks=memo(function Marks({lines}) {
  return lines.map(({d,color},i)=><path key={i} stroke={color} d={d}/>);
});

// Store coordinates in the illustration's space. The same strokes work on
// the thumbnail, full page, and scrolled 2× view without bitmap resampling.
function Tracing({lines,add,color,pan=false}) {
  const live=useRef(null);
  const gesture=useRef(null);
  const frame=useRef(0);
  useEffect(()=>()=>cancelAnimationFrame(frame.current),[]);
  function sample(g,e) {
    const x=Math.round((e.clientX-g.rect.left)*width/g.rect.width);
    const y=Math.round((e.clientY-g.rect.top)*height/g.rect.height);
    if (x===g.x && y===g.y) return;
    g.d+=(g.d?'L':'M')+x+' '+y;
    g.x=x;
    g.y=y;
  }
  function start(e) {
    if (!add || e.button!==0 || !e.isPrimary || gesture.current) return;
    const svg=e.currentTarget;
    const viewport=svg.closest('.tracing-view');
    const g={id:e.pointerId,pan,viewport,x:e.clientX,y:e.clientY};
    svg.setPointerCapture(e.pointerId);
    if (pan) {
      g.left=viewport.scrollLeft;
      g.top=viewport.scrollTop;
    } else {
      g.rect=svg.getBoundingClientRect();
      g.d='';
      g.x=g.y=null;
      sample(g,e);
      g.d+='h.01';
      live.current.setAttribute('d',g.d);
    }
    gesture.current=g;
  }
  function move(e) {
    const g=gesture.current;
    if (!g || e.pointerId!==g.id) return;
    if (g.pan) {
      g.viewport.scrollTo(g.left+g.x-e.clientX,g.top+g.y-e.clientY);
      return;
    }
    for (const point of e.nativeEvent.getCoalescedEvents?.() || []) sample(g,point);
    sample(g,e);
    if (!frame.current) frame.current=requestAnimationFrame(()=>{
      frame.current=0;
      live.current?.setAttribute('d',g.d);
    });
  }
  function end(e) {
    const g=gesture.current;
    if (!g || e.pointerId!==g.id) return;
    gesture.current=null;
    if (g.pan) return;
    cancelAnimationFrame(frame.current);
    frame.current=0;
    live.current.removeAttribute('d');
    if (e.type==='pointerup') {
      sample(g,e);
      add({d:g.d,color});
    }
  }
  return <svg aria-hidden="true" className="tracing-ink" data-pan={pan}
    fill="none" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"
    viewBox={'0 0 '+width+' '+height} preserveAspectRatio="none"
    onPointerDown={start} onPointerMove={move} onPointerUp={end}
    onPointerCancel={end} onLostPointerCapture={end}>
    <Marks lines={lines}/>
    {add && <path ref={live} stroke={color}/>}
  </svg>;
}

export default function SketchClue({lines,setLines}) {
  const dialog=useRef(null);
  const viewport=useRef(null);
  const [color,ink]=useState(inks[0][1]);
  const [large,zoom]=useState(false);
  const [pan,move]=useState(false);
  const [confirm,ask]=useState(false);
  function inspect() {
    if (!dialog.current.open) dialog.current.showModal();
  }
  function toggleZoom() {
    move(false);
    zoom(!large);
    viewport.current.scrollTo(0,0);
  }
  const done=()=>dialog.current.close();
  return <>
    <Plate {...clue} label={label}>
      {lines.length>0 && <Tracing lines={lines}/>}
      <button className="inspect-clue" aria-label="查看線索大圖" onClick={inspect}/>
    </Plate>
    <button className="clue-note" onClick={inspect}><Icon name="pen"/>輕按圖像放大及畫線</button>
    <dialog ref={dialog} className="sketchbook" aria-label="詩歌舞街線索手記"
      onClose={()=>{zoom(false);move(false);ask(false);}}
      onClick={e=>{if(e.target===dialog.current)done();}}>
      <div className="sketch-desk">
        <header>
          <button aria-label="關閉大圖" onClick={done}><Icon name="back"/></button>
          <h2>線索手記</h2>
          <button onClick={done}>完成</button>
        </header>
        <div className="tracing-view" data-large={large} ref={viewport}>
          <Plate {...clue} label={label}>
            <Tracing lines={lines} color={color} pan={pan} add={line=>setLines(prev=>[...prev,line])}/>
          </Plate>
        </div>
        <div className="tracing-modes">
          <button onClick={()=>move(false)} aria-pressed={!pan}><Icon name="pen"/>畫線</button>
          <button onClick={()=>{zoom(true);move(true);}} aria-pressed={pan}><Icon name="move"/>移動</button>
          <button onClick={toggleZoom} aria-label={large?'還原大小':'放大兩倍'}><Icon name={large?'minus':'zoom'}/>{large?'1×':'2×'}</button>
        </div>
        {confirm ? <div className="ink-tools clear-marks">
          <strong>清除所有筆跡？</strong>
          <button onClick={()=>ask(false)}>取消</button>
          <button onClick={()=>{setLines([]);ask(false);}}>清除</button>
        </div> : <div className="ink-tools">
          {inks.map(([name,value])=><button key={value} aria-label={name+'畫筆'} aria-pressed={color===value && !pan}
            onClick={()=>{ink(value);move(false);}}><span style={{backgroundColor:value}}/></button>)}
          <i/>
          <button disabled={!lines.length} aria-label="復原上一筆" onClick={()=>setLines(prev=>prev.slice(0,-1))}><Icon name="undo"/></button>
          <button disabled={!lines.length} aria-label="清除筆跡" onClick={()=>ask(true)}><Icon name="bin"/></button>
        </div>}
      </div>
    </dialog>
  </>;
}
