import { useId, useLayoutEffect, useRef, useState } from 'react';
import OrganicInkImageReveal from './OrganicInkImageReveal';
import { artwork } from '../../web/art.js';

function Arrow({next, turn}) {
  return <button type="button" className="archive-turn" aria-label={next?'下一張相片':'上一張相片'}
    onClick={()=>turn(next?1:-1)}>
    <svg aria-hidden="true" viewBox="0 0 24 24">
      <path d={next?'M9 5l7 7-7 7':'M15 5l-7 7 7 7'} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"/>
    </svg>
  </button>;
}

const stop = event => event.stopPropagation();

function HeadlandMap({image,ready,children}) {
  const [loaded,setLoaded] = useState(false);
  return <div className="headland-map" data-ready={ready}>
    <div className="headland-name" aria-hidden="true">
      {image.alt.slice(0,-1)}<span>咀</span>
    </div>
    <div className="headland-sheet" onLoad={()=>setLoaded(true)}>
      {children}
      {ready && loaded && <svg viewBox="0 0 545 409" aria-hidden="true">
        <path d={image.coast} pathLength="1" stroke="#fff0bc" strokeWidth="11"/>
        <path d={image.coast} pathLength="1" stroke="#9d301b" strokeWidth="6"/>
      </svg>}
    </div>
  </div>;
}

export default function StoryArchive({photos, imageRef, play, delay, ready, onComplete}) {
  const [index,setIndex] = useState(0);
  const [large,zoom] = useState(false);
  const [viewing,setViewing] = useState(false);
  const [browsing,setBrowsing] = useState(false);
  const dialog = useRef(null);
  const viewport = useRef(null);
  const drag = useRef(null);
  const zoomId = useId();
  const swipe = useRef(null);
  useLayoutEffect(()=>{
    drag.current=null;
    if (!large) return;
    const el=viewport.current;
    el.scrollLeft=(el.scrollWidth-el.clientWidth)/2;
    el.scrollTop=(el.scrollHeight-el.clientHeight)/2;
  },[large,index]);
  const caption = useRef(null);
  const many = photos.length>1;
  const image = photos[index];
  const plate = artwork(image.illustration);
  const count = many && <span className="archive-count">{index+1} / {photos.length}</span>;
  function turn(delta) {
    setBrowsing(true);
    zoom(false);
    setIndex(i=>(i+delta+photos.length)%photos.length);
  }
  function onKey(event) {
    event.stopPropagation();
    if (!many || large) return;
    if (event.key==='ArrowLeft') turn(-1);
    if (event.key==='ArrowRight') turn(1);
  }
  function startSwipe(event) {
    swipe.current = event.isPrimary ? {x:event.clientX, y:event.clientY} : null;
    if (event.isPrimary) event.currentTarget.setPointerCapture(event.pointerId);
  }
  function endSwipe(event) {
    const start = swipe.current;
    if (!start || !event.isPrimary) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    start.moved = Math.hypot(dx,dy) > 10;
    if (many && Math.abs(dx) >= 32 && Math.abs(dx) > Math.abs(dy)*1.5) {
      turn(dx < 0 ? 1 : -1);
    }
  }
  function openOriginal(event) {
    // A swipe can also dispatch a click. Label and keyboard clicks have detail 0.
    if (event.detail && swipe.current?.moved) return;
    setViewing(true);
    dialog.current.showModal();
  }

  const preview = browsing ? <img key={plate} className="archive-still" src={plate} alt={image.alt}/> :
    <OrganicInkImageReveal ref={imageRef} className="archive-still" src={plate} alt={image.alt}
      fit="contain" play={play} delay={delay} onComplete={onComplete}
      onProgress={progress=>{
        if (caption.current) caption.current.style.opacity=Math.min(1,Math.max(0,(progress-.12)/.63));
      }}/>;

  // Keep the reader's paragraph and scroll offset mounted through every photograph.
  return <figure className="story-archive" data-headlands={!!image.coast}
    onPointerDown={stop} onPointerUp={stop} onClick={stop} onKeyDown={onKey}>
    <div className="archive-row" data-annotated={image.annotated}>
      {image.coast ? <HeadlandMap key={plate} image={image} ready={ready}>{preview}</HeadlandMap> : preview}
      {ready && <button type="button" id={zoomId} className="archive-zoom" aria-label="放大故事圖片"
        aria-haspopup="dialog" onClick={openOriginal}
        onPointerDown={startSwipe} onPointerUp={endSwipe} onPointerCancel={()=>{swipe.current=null;}}/>}
    </div>
    <figcaption className="archive-meta" ref={caption} data-ready={ready}>
      <div className="archive-line" data-many={many}>
        {ready && many && <Arrow turn={turn}/>}
        <div className={image.coast?'hkva-sr-only':'archive-captions'} aria-live="polite" aria-atomic="true">
          {many && <span className="hkva-sr-only">第 {index+1} 張，共 {photos.length} 張。</span>}
          {/* Share one grid cell so the longest caption sets the height for the whole group. */}
          {photos.map((photo,i)=>
            <span key={photo.src} className="archive-caption" aria-hidden={i!==index}>
              {photo.alt}<span className="archive-credit">{photo.caption.slice(photo.alt.length)}</span>
            </span>
          )}
        </div>
        {ready && many && <Arrow next turn={turn}/>}
      </div>
      <label className="archive-prompt" htmlFor={zoomId}>
        {many && <span className="archive-dots" aria-hidden="true">
          {photos.map((photo,i)=><span key={photo.src} data-active={i===index}/>)}
        </span>}
        {image.coast?'輕按地圖查看原圖':'輕按圖片查看原圖'}
      </label>
    </figcaption>
    <dialog className="enlarged archive-detail" aria-label={image.alt} ref={dialog}
      onClose={()=>{zoom(false);setViewing(false);}} onClick={e=>{if(e.target===dialog.current)dialog.current.close();}}>
      <div key={image.src} ref={viewport} className="zoom-scroller" data-large={large}
        onPointerDown={event=>{
          if (!large || event.pointerType!=='mouse' || event.button!==0) return;
          const el=event.currentTarget;
          el.setPointerCapture(event.pointerId);
          drag.current={x:el.scrollLeft+event.clientX,y:el.scrollTop+event.clientY};
        }}
        onPointerMove={event=>{
          const p=drag.current;
          if (p) event.currentTarget.scrollTo(p.x-event.clientX,p.y-event.clientY);
        }}
        onLostPointerCapture={()=>{drag.current=null;}}>
        {viewing && <img src={image.src} alt={image.alt} draggable="false"/>}
      </div>
      <p aria-live="polite">{count}{image.caption}</p>
      <div className="zoom-tools">
        {many && <Arrow turn={turn}/>}
        <button type="button" onClick={()=>zoom(!large)}>{large?'1×':'2×'}</button>
        <button type="button" onClick={()=>dialog.current.close()}>關閉大圖</button>
        {many && <Arrow turn={turn} next/>}
      </div>
    </dialog>
  </figure>;
}
