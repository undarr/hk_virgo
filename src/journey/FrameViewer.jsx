import { useLayoutEffect, useRef, useState } from 'react';
import { Icon } from './Instrument';

// This modal is outside the draggable board. A pan inside the photograph
// cannot reach the drop targets, even if it ends over a slot.
export default function FrameViewer({tray,initial,onDismiss}) {
  const dialog=useRef(null);
  const viewport=useRef(null);
  const pan=useRef(null);
  const [index,show]=useState(()=>tray.findIndex(f=>f.id===initial));
  const [large,zoom]=useState(false);
  const frame=tray[index];

  useLayoutEffect(()=>{
    if (!dialog.current.open) dialog.current.showModal();
  },[]);

  useLayoutEffect(()=>{
    const el=viewport.current;
    pan.current=null;
    el.scrollLeft=(el.scrollWidth-el.clientWidth)/2;
    el.scrollTop=(el.scrollHeight-el.clientHeight)/2;
  },[index,large]);

  function browse(direction) {
    // The shuffled tray order doesn't give away the solution.
    show(i=>(i+direction+tray.length)%tray.length);
    zoom(false);
  }

  function beginPan(e) {
    // Touch uses native scrolling. Also support dragging with a mouse.
    if (!large || e.pointerType==='touch' || e.button!==0) return;
    const el=e.currentTarget;
    el.setPointerCapture(e.pointerId);
    pan.current={id:e.pointerId,x:el.scrollLeft+e.clientX,y:el.scrollTop+e.clientY};
  }

  function movePan(e) {
    const p=pan.current;
    if (p?.id===e.pointerId) e.currentTarget.scrollTo(p.x-e.clientX,p.y-e.clientY);
  }

  function close() {
    dialog.current.close();
  }

  return <dialog className="reel-viewer" ref={dialog} aria-label="菲林大圖" onClose={onDismiss}
    onClick={e=>{if(e.target===dialog.current) close();}}
    onKeyDown={e=>{
      if (large) return;
      if (e.key==='ArrowLeft') browse(-1);
      if (e.key==='ArrowRight') browse(1);
    }}>
    <div className="reel-desk">
      <header>
        <button type="button" onClick={close} aria-label="關閉大圖"><Icon name="back"/></button>
        <h2 aria-live="polite">{frame.label}</h2>
        <button type="button" onClick={()=>zoom(!large)} aria-label={large?'還原大小':'放大兩倍'}>
          <Icon name={large?'minus':'zoom'}/>{large?'1×':'2×'}
        </button>
      </header>
      <div className="reel-mount">
        <div ref={viewport} className="reel-window" data-large={large} tabIndex={large?0:-1}
          onPointerDown={beginPan} onPointerMove={movePan} onLostPointerCapture={()=>{pan.current=null;}}>
          <div key={frame.id} className="reel-photo">
            <img src={frame.src} alt={frame.label} draggable="false"/>
            <img src={frame.detail} alt="" decoding="async" draggable="false"
              onError={e=>{e.currentTarget.hidden=true;}}/>
          </div>
        </div>
      </div>
      <footer>
        <button type="button" aria-label="上一張" onClick={()=>browse(-1)}><Icon name="arrow"/></button>
        <span className="reel-count" aria-live="polite">{index+1} / {tray.length}</span>
        <button type="button" aria-label="下一張" onClick={()=>browse(1)}><Icon name="arrow"/></button>
      </footer>
    </div>
  </dialog>;
}
