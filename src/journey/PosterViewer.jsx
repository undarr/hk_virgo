import { useEffect, useState } from 'react';
import { artwork } from '../web/art';
import './poster.css';

const posters=[1,2,3].map(i=>artwork('/40_mag'+i+'.png'));

export default function PosterViewer({origin,close,cue}) {
  const [request,show]=useState({index:origin.index,direction:0});
  const [display,setDisplay]=useState(null);
  const [failed,setFailed]=useState(false);
  const src=posters[request.index];

  useEffect(()=>{
    let active=true;
    const image=new Image();
    image.src=src;
    // Keep the last artwork on screen through a slow connection. Only
    // animate the new one when the browser has pixels to paint.
    image.decode().then(()=>{
      if (active) setDisplay(request);
    }).catch(()=>{if(active) setFailed(true);});
    return ()=>{active=false;};
  },[src,request]);

  function move(direction) {
    if (display!==request) return;
    cue('tap');
    show({index:(request.index+direction+posters.length)%posters.length,direction});
  }

  return <div className="poster-viewer" role="dialog" aria-modal="true" aria-label="電影海報"
    onKeyDown={event=>{
      if(event.key==='ArrowRight') move(1);
      if(event.key==='ArrowLeft') move(-1);
    }}>
    {display && <div key={display.index} className="poster-case" data-opening={display.direction===0}
      style={{'--from-x':origin.x,'--from-y':origin.y,'--from-scale':origin.scale,'--slide':display.direction*4+'%'}}>
      <img src={posters[display.index]} alt={'電影海報 '+(display.index+1)} draggable="false"/>
    </div>}
    {(!display || failed) && <div className="poster-status" role="status">
      {failed?'未能載入海報，請關閉再試。':'正在放大海報…'}
    </div>}
    <button type="button" className="poster-close" autoFocus aria-label="關閉海報" onClick={close}>
      {!display && '×'}
    </button>
    <button type="button" className="poster-prev" aria-label="上一張海報" aria-disabled={display!==request} onClick={()=>move(-1)}/>
    <button type="button" className="poster-next" aria-label="下一張海報" aria-disabled={display!==request} onClick={()=>move(1)}/>
  </div>;
}
