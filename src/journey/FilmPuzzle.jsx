import { useRef, useState } from 'react';
import { filmFrames, placeFrame, shuffledFrames } from './filmFrames';
import { nearestSocket } from './puzzles';
import { Icon } from './Instrument';
import FrameViewer from './FrameViewer';
import './film-puzzle.css';

const frames=Object.fromEntries(filmFrames.map(frame=>[frame.id,frame]));
const number=i=>String(i+1).padStart(2,'0');

export default function FilmPuzzle({tiles,change,history,remember,cue,developing}) {
  const [tray]=useState(shuffledFrames);
  const [selected,select]=useState(null);
  const [viewing,inspect]=useState(null);
  const [drag,setDrag]=useState(null);
  const [target,highlight]=useState(-1);
  const gesture=useRef(null);
  const ignoreClick=useRef(false);
  const board=useRef(null);
  const ghost=useRef(null);
  const count=tiles.filter(Boolean).length;

  function commit(next) {
    if (next!==tiles) {
      remember(prev=>[...prev.slice(-23),tiles]);
      change(next);
      cue('clue');
    }
    select(null);
  }

  function undo() {
    if (!history.length || gesture.current) return;
    change(history.at(-1));
    remember(history.slice(0,-1));
    select(null);
    cue('close');
  }

  // Viewing a still never alters the tray. Space on a tray key selects it for keyboard placement.
  function press(frame,index) {
    if (index===undefined) {
      cue('tap');
      inspect(frame);
    } else if (selected) {
      if (tiles[index]===selected) commit(tiles.map((v,i)=>i===index?null:v));
      else commit(placeFrame(tiles,selected,index));
    } else {
      select(selected===frame?null:frame);
      cue('tap');
    }
  }

  function start(event,frame) {
    if (!event.isPrimary || event.button!==0 || gesture.current) return;
    ignoreClick.current=false;
    if (!frame) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    gesture.current={frame,id:event.pointerId,x:event.clientX,y:event.clientY,
      threshold:event.pointerType==='touch'?10:6};
  }

  function move(event) {
    const g=gesture.current;
    if (!g || g.id!==event.pointerId) return;
    const {clientX:x,clientY:y}=event;
    if (!g.slots) {
      if (Math.hypot(x-g.x,y-g.y)<g.threshold) return;
      ignoreClick.current=true;
      g.slots=Array.from(board.current.querySelectorAll('[data-film-slot]'),el=>el.getBoundingClientRect());
      g.bounds=board.current.getBoundingClientRect();
      g.lift=event.pointerType==='touch'?g.slots[0].height*.95:0;
      setDrag(g.frame);
      select(null);
      cue('tap');
    }
    // Only the finger chooses a slot. The lifted photo can overlap the strip
    // when the user releases over the footer, which must count as a cancel.
    g.target=nearestSocket(x,y,g.slots);
    highlight(g.target);
    const half=g.slots[0].width*.6;
    const px=Math.max(half,Math.min(x-g.bounds.left,g.bounds.width-half));
    ghost.current.style.transform='translate3d('+px+'px,'+(y-g.bounds.top-g.lift)+'px,0) translate(-50%,-50%)';
  }

  function end(e,cancel=false) {
    const g=gesture.current;
    if (!g || g.id!==e.pointerId) return;
    // A quick flick can deliver the first significant displacement on up.
    // Once a drag begins, returning to its origin must not open a viewer.
    if (cancel) ignoreClick.current=true;
    else {
      move(e);
      if (g.slots && g.target>=0) commit(placeFrame(tiles,g.frame,g.target));
    }
    gesture.current=null;
    setDrag(null);
    highlight(-1);
  }

  const controls=(frame,index)=>({
    onPointerDown:e=>start(e,frame),
    onPointerMove:move,
    onPointerUp:e=>end(e),
    onPointerCancel:e=>end(e,true),
    onLostPointerCapture:e=>end(e,true),
    onKeyDown:e=>{
      if (e.key===' ' && index===undefined) {
        e.preventDefault();
        if (!e.repeat) select(selected===frame ? null : frame);
      }
      if (e.key==='Enter' || e.key===' ') ignoreClick.current=false;
    },
    onClick:()=>{
      if (!ignoreClick.current && !gesture.current) press(frame,index);
      ignoreClick.current=false;
    },
  });

  let message=count===4?'四格已接好，可拖動換位':'輕按放大，拖曳排位';
  if (selected) message=tiles.includes(selected)?'點另一格換位，點原格移除':'「'+frames[selected].label+'」放在哪一格？';
  if (drag) message=target<0?'拖到下方菲林格':'放手'+(tiles[target] && tiles[target]!==drag?'換到':'放入')+'第 '+(target+1)+' 格';

  return <>
  <div className="reel-board" ref={board} data-developing={developing}
    onContextMenu={e=>e.preventDefault()} onKeyDown={e=>{if(e.key==='Escape')select(null);}}>
    <div className="reel-cards" role="group" aria-label="四張回憶畫面">
      {tray.map(({id,label,src})=>{
        const index=tiles.indexOf(id);
        return <button type="button" className="reel-shot" key={id} data-frame={id}
          aria-label={'放大查看'+label} aria-haspopup="dialog" aria-keyshortcuts="Space" aria-description="按空白鍵選擇，再按下方格子放入" aria-pressed={selected===id} data-placed={index>=0}
          data-lifted={id===drag} {...controls(id)}>
          <img alt="" draggable="false" src={src}/><span>{label}</span>
          {index>=0 && <b key={index} aria-hidden="true">{index+1}</b>}
        </button>;
      })}
    </div>
    <div className="reel-status">
      <span role="status">{!developing && !selected && !drag && count<4 && <Icon name="zoom"/>}{developing?'COSMOPOLITAN':message}</span>
      {!developing && <button type="button" aria-label="復原上一步" onClick={undo} disabled={!history.length}>
        <Icon name="undo"/>復原
      </button>}
    </div>
    <div className="reel-strip" role="group" aria-label="由左至右排列菲林">
      {tiles.map((id,i)=>{
        const hot=i===target, preview=hot?drag:id;
        return <button type="button" key={i} data-film-slot={i+1} data-hover={hot}
          aria-pressed={!!id && id===selected} data-lifted={!!id && id===drag}
          aria-label={'第 '+(i+1)+' 格，'+(id?frames[id].label:'空格')} {...controls(id,i)}>
          {preview ? <img key={preview} alt="" draggable="false" src={frames[preview].src}/> : number(i)}
          {developing && <strong style={{animationDelay:i*185+'ms'}}>{'DOCK'[i]}</strong>}
        </button>;
      })}
    </div>
    <div ref={ghost} className="reel-ghost" aria-hidden="true">
      {drag && <img src={frames[drag].src} alt="" draggable="false"/>}
    </div>
  </div>
  {viewing && <FrameViewer tray={tray} initial={viewing} onDismiss={()=>inspect(null)}/>}
  </>;
}
