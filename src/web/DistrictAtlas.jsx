import { useCallback, useRef, useState } from 'react';
import { DistrictPrint, Landmark } from './Landmarks';
import { Exposure, Surrounds } from './AtlasPrint';
import { height, width, nameLift } from './atlas';
import { pieceArt } from '../journey/flow';
import { artwork } from './art';

export default function DistrictAtlas({dot,stations,completed,unlocked,entryId,active,focus,select,teaching,arriving}) {
  const [over,hover]=useState(null);
  const [portrait,setPortrait]=useState(null);
  const [developed,setDeveloped]=useState(false);
  const dismiss=useRef(null);
  const art=useRef(null);
  const chosen=focus?.id ?? over;
  const scale=focus ? 2.14 : 1;
  const dx=focus ? width/2-focus.x*scale : 0;
  // The portrait and the nameplate move as one centred composition.
  const labelY=.65;
  const dy=focus ? height*labelY-focus.y*scale : 0;
  const choose=useCallback(station=>{
    hover(null);
    setDeveloped(ready=>ready && portrait===station.id);
    setPortrait(station.id);
    select(station);
    requestAnimationFrame(()=>dismiss.current?.focus({preventScroll:true}));
  },[select,portrait]);
  function reset(event) {
    select(null);
    hover(null);
    if (focus && event.detail===0) requestAnimationFrame(()=>art.current?.querySelector('[data-station="'+focus.id+'"]')?.focus({preventScroll:true}));
  }
  return <div className="district-atlas" data-detail={!!focus} data-developed={!!focus && developed}
    style={{'--atlas-label-y':100*labelY+'%'}} data-arriving={arriving} data-open={!!unlocked}
    data-enter={!!entryId && (!focus || entryId===focus.id)}
    onKeyDown={e=>{if(e.key==='Escape' && focus) reset(e);}}>
    <div className="atlas-paper"/>
    <Surrounds/>
    {!unlocked ? <DistrictPrint stations={stations}/> : <div ref={art} className="atlas-camera" role="group" aria-label="大角咀八站探索圖" inert={!!focus}
      style={{transform:'translate('+100*dx/width+'%,'+100*dy/height+'%) scale('+scale+')'}}>
      <svg viewBox={'0 0 '+width+' '+height} aria-hidden="true" preserveAspectRatio="none">
        {stations.map(({id,x,y,anchor:[a,b]})=>
          <g key={id} className="atlas-leader" data-active={active===id}>
            <path d={`M${a},${b} L${x},${y-45}`} stroke="#ffe8ae" strokeWidth="8"/>
            <path d={`M${a},${b} L${x},${y-45}`} stroke="currentColor" strokeWidth="4"/>
          </g>)}
      </svg>
      {stations.map(s=>{
        const star=active===s.id;
        return <Landmark key={s.id} station={s} locked={!!focus} lit={chosen===s.id}
          active={s.id===active} done={!!completed[s.id]} suggested={star}
          lift={focus ? 0 : nameLift(s,dot,star||completed[s.id])}
          choose={choose} hover={hover}/>;
      })}
    </div>}
    {/* Fetch only the chosen postcard. The engraving remains visible if the
        connection is slow or fails. Reuse the same resource on arrival. */}
    {portrait && <img key={portrait} alt="" className="atlas-portrait" data-art={portrait} draggable={false}
      decoding="async" src={artwork(pieceArt(portrait))} onLoad={()=>setDeveloped(true)}/>}
    {focus && <>
      <h2 className="atlas-destination">{focus.label}</h2>
      <button type="button" ref={dismiss} className="atlas-dismiss" onClick={reset}
        aria-label={focus.label+'，返回探索圖'}/>
      <Exposure/>
    </>}
    {!teaching && !focus && <div className="atlas-caption">{!unlocked ? '解開羅盤，開啟八站探索'
      : over ? stations.find(s=>s.id===over)?.label : '輕按地標放大查看'}</div>}
  </div>;
}
