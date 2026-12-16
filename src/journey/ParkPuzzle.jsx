import { useRef, useState } from 'react';
import { Icon, Plate } from './Instrument';
import { area, letters, nearestSocket, placeTile, puzzles, sockets } from './puzzles';

const slotNames = ['左上第一格','左上第二格','右上第一格','右上第二格','左下第一格','左下第二格','右下第一格','右下第二格','中間第一格','中間第二格','中間第三格'];

function Tile({value}) {
  return <img draggable="false" alt="" className="letter-art" src={'/1w'+value+'.png'}/>;
}

export default function ParkPuzzle({tiles,change,history,remember,cue,message:notice}) {
  const [selected,select]=useState(null);
  const [drag,setDrag]=useState(null);
  const [target,highlight]=useState(-1);
  const root=useRef(null);
  const ghost=useRef(null);
  const gesture=useRef(null);
  const suppress=useRef(false);
  const count=tiles.filter(Boolean).length;

  function commit(next) {
    if (next!==tiles) {
      remember(prev=>[...prev.slice(-39),tiles]);
      change(next);
      cue('clue');
    }
    select(null);
  }
  function undo() {
    change(history.at(-1));
    remember(history.slice(0,-1));
    select(null);
    cue('close');
  }
  function press(item) {
    if (selected) {
      if (item.index != null && selected.index===item.index) {
        if (item.tile) commit(tiles.map((v,i)=>i===item.index?null:v));
        else select(null);
        return;
      }
      if (selected.tile && item.index != null) return commit(placeTile(tiles,selected,item.index));
      if (selected.index != null && item.tile) return commit(placeTile(tiles,item,selected.index));
      if (selected.tile===item.tile && item.tile) return select(null);
    }
    cue('tap');
    select(item);
  }

  // Capture on the actual button. A short tap stays a native click, including
  // keyboard activation. Only the floating tile moves at pointer frequency.
  function start(e,item) {
    if (!e.isPrimary || e.button!==0 || gesture.current) return;
    suppress.current=false;
    if (!item.tile) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    gesture.current={item,id:e.pointerId,x:e.clientX,y:e.clientY};
  }
  function move(e) {
    const g=gesture.current;
    if (!g || g.id!==e.pointerId) return;
    if (!g.slots) {
      if (Math.hypot(e.clientX-g.x,e.clientY-g.y)<6) return;
      suppress.current=true;
      g.slots=Array.from(root.current.querySelectorAll('[data-slot-id]'),node=>node.getBoundingClientRect());
      g.bounds=root.current.getBoundingClientRect();
      g.lift=e.pointerType==='touch'?g.slots[0].height*1.2:0;
      select(null);
      setDrag(g.item);
      cue('tap');
    }
    const {clientX:x,clientY:y}=e;
    const under=nearestSocket(x,y,g.slots);
    g.target=under>=0?under:nearestSocket(x,y-g.lift,g.slots);
    highlight(g.target);
    const size=g.slots[0].width;
    const px=Math.max(size*.6,Math.min(x-g.bounds.left,g.bounds.width-size*.6));
    ghost.current.style.transform='translate3d('+px+'px,'+(y-g.bounds.top-g.lift)+'px,0) translate(-50%,-50%)';
  }
  function end(e,cancel=false) {
    const g=gesture.current;
    if (!g || g.id!==e.pointerId) return;
    if (g.slots && !cancel) {
      move(e);
      if (g.target>=0) commit(placeTile(tiles,g.item,g.target));
    }
    gesture.current=null;
    setDrag(null);
    highlight(-1);
  }
  const controls=item=>({
    onPointerDown:e=>start(e,item),
    onPointerMove:move,
    onPointerUp:e=>end(e),
    onPointerCancel:e=>end(e,true),
    onLostPointerCapture:e=>end(e,true),
    onClick:e=>{
      if (e.detail===0 || !suppress.current) press(item);
      suppress.current=false;
    }
  });
  let message='拖放字牌，或點字再點格';
  if (drag) message=target>=0?'放手嵌入字牌':'拖到字格上放手';
  else if (selected?.index!=null) message=selected.tile?'點另一格換位，再點原格移除':'選擇下方字牌';
  else if (selected) message='「'+letters[selected.tile-1]+'」放在哪一格？';
  else if (count===11) message='已填滿，檢查後提交';
  else if (count) message='字牌可重用，點兩下移除';

  const puzzle=puzzles[11];
  return <div className="park" ref={root} onContextMenu={e=>e.preventDefault()}
    onKeyDown={e=>{if(e.key==='Escape')select(null);}}>
    <Plate {...puzzle} className="park-scene" label="牌坊、山水與題字「風水其中，山月之間」">
      {sockets.map(([x,y],i)=>{
        const tile=tiles[i];
        const hot=i===target;
        const preview=hot ? drag?.tile : tile;
        return <button key={i} data-slot-id={i+1} className="socket"
          data-filled={!!preview} data-hover={hot} data-lift={drag?.index===i}
          aria-label={slotNames[i]+'，'+(tile?letters[tile-1]:'空格')}
          aria-pressed={selected?.index===i} style={area([x-44,y-45,88,90],puzzle.box)}
          {...controls({tile,index:i})}>
          {preview ? <Tile value={preview} key={preview}/> : <i/>}
        </button>;
      })}
    </Plate>
    <div className="tile-status">
      <span data-notice={!!notice && !selected && !drag} role="status">{!selected && !drag && notice || message}</span><b>{count}<em> / 11</em></b>
    </div>
    <div className="letter-tray" role="group" aria-label="可重複使用的字牌">
      {letters.map((letter,i)=><button key={letter} data-tile={i+1}
        aria-label={letter} aria-pressed={selected?.index==null && selected?.tile===i+1}
        {...controls({tile:i+1})}><Tile value={i+1}/></button>)}
      <button className="tile-undo" onClick={undo} disabled={!history.length} aria-label="復原上一步"><Icon name="undo"/></button>
    </div>
    <div className="tile-ghost" aria-hidden="true" ref={ghost}>{drag && <Tile value={drag.tile}/>}</div>
  </div>;
}
