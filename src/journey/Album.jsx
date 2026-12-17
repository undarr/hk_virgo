import { useId } from 'react';
import { artwork } from '../web/art';
import { INITIAL_TASKS } from '../web/district';
import { albumOrder, pieceArt, slots } from './flow';

const frame='/harbour/collection.webp';
const board='0 0 942 1669';

// Each adjacent pair traces the same edge in opposite directions.
function outline([x,y,w,h],index) {
  const col=index%3,row=Math.floor(index/3);
  const sign=index%2 ? -1 : 1;
  let path='M'+x+' '+y;
  function side(dx,dy,tab) {
    const midX=x+dx/2,midY=y+dy/2;
    x+=dx;y+=dy;
    if(tab){
      const tx=Math.sign(dx),ty=Math.sign(dy);
      const point=(u,v)=>[midX+tx*u+ty*v*tab,midY+ty*u-tx*v*tab].join(' ');
      path+='L'+point(-21,0)+' C'+point(-38,54)+' '+point(38,54)+' '+point(21,0);
    }
    path+='L'+x+' '+y;
  }
  side(w,0,row>0 && -sign);
  side(0,h,col<2 && sign);
  side(-w,0,row<2 && -sign);
  side(0,-h,col>0 && sign);
  return path+'Z';
}
const shapes=Object.fromEntries(albumOrder.map((id,i)=>[id,outline(slots[id],i)]));
const focusX={1:492,2:480,3:519,4:397,5:474,6:471,7:512,8:473,9:471};

export function Piece({id,highlight=false}) {
  const clip=useId();
  const [x,y,w,h]=slots[id];
  const label=Number(id)===9?'大角咀':INITIAL_TASKS[id].label;
  // Use the same SVG coordinates as the outline. The name sits between
  // the side tabs and the highest point of the bottom notch.
  const nameWidth=Array.from(label).length*34+24;
  return <svg className="album-piece" data-piece={id} role="img" aria-label={label} viewBox={board}>
    <defs><clipPath id={clip}><path d={shapes[id]}/></clipPath></defs>
    <g clipPath={'url(#'+clip+')'}>
      <image href={artwork(pieceArt(id))} width="660" height="1171"
        x={x+w/2-focusX[id]*.70} y={y+h/2-362}/>
    </g>
    <path d={shapes[id]} fill="none" stroke="#451e07" strokeWidth="8" strokeLinejoin="round"/>
    <path d={shapes[id]} fill="none" stroke="#ffcf77" strokeWidth="4" strokeLinejoin="round"/>
    <g className="album-read-label" transform={`translate(${x+w/2} ${y+h/2+62})`}>
      <rect x={-nameWidth/2} y="-28" width={nameWidth} height="56" rx="7"
        stroke="#ffd88d" strokeWidth="2.4" fill="#321603" fillOpacity=".94"/>
      <text textAnchor="middle" y="11.5" fontSize="33" fontWeight="700" letterSpacing=".7" fill="#fff1c9">{label}</text>
    </g>
    {highlight && <path className="piece-outline" d={shapes[id]} fill="none" stroke="#fff0b1" strokeWidth="6"/>}
  </svg>;
}

function Board({ids,gridOnly}) {
  const leather=useId(),gold=useId(),frameId=useId(),shade=useId(),lock=useId();
  const edge=useId(),cover=useId();
  return <svg className="album-board" viewBox={board} aria-hidden="true">
    <defs>
      <image id={frameId} href={frame} width="942" height="1669"/>
      <clipPath id={lock}>
        <rect x="252" y="597" width="73" height="65" rx="8"/>
        <path d="M263 600V588a26 26 0 0 1 52 0v12h-13v-12a13 13 0 0 0-26 0v12Z"/>
      </clipPath>
      <pattern id={leather} width="103" height="112" patternUnits="userSpaceOnUse">
        <use href={'#'+frameId} x="-134" y="-565"/>
      </pattern>
      <linearGradient id={gold} x2="0" y2="1">
        <stop stopColor="#ffde8c"/><stop offset=".3" stopColor="#d88837"/>
        <stop offset=".6" stopColor="#f6bc62"/><stop offset="1" stopColor="#b26b24"/>
      </linearGradient>
      <radialGradient id={shade}><stop stopColor="#150900" stopOpacity=".22"/>
        <stop offset="1" stopColor="#150700" stopOpacity=".69"/></radialGradient>
      <linearGradient id={edge}>
        <stop stopColor="#fff" stopOpacity="0"/><stop offset=".052" stopColor="#fff"/>
        <stop offset=".948" stopColor="#fff"/><stop offset="1" stopColor="#fff" stopOpacity="0"/>
      </linearGradient>
      <mask id={cover}>
        <rect x="53" y="294" width="836" height="118" fill={'url(#'+edge+')'}/>
        <rect x="53" y="468" width="836" height="1075" fill={'url(#'+edge+')'}/>
      </mask>
    </defs>
    {!gridOnly && <use href={'#'+frameId}/>}
    {!gridOnly && <g mask={'url(#'+cover+')'}>
      <rect x="53" y="294" width="836" height="1249" fill={'url(#'+leather+')'}/>
      <rect x="53" y="294" width="836" height="1249" fill="#100402" opacity=".28"/>
    </g>}
    <rect x="99" y="484" width="744" height="864" rx="12" stroke="#160800" strokeWidth="13" fill="#2e1403"/>
    {albumOrder.map(id=>{
      const [x,y,w,h]=slots[id];
      return <g key={id} data-slot={id}>
        <path d={shapes[id]} fill={'url(#'+leather+')'}/>
        <path d={shapes[id]} fill={'url(#'+shade+')'} stroke="#170a01" strokeWidth="9"/>
        <path d={shapes[id]} fill="none" stroke={'url(#'+gold+')'} strokeWidth="5"/>
        {!ids.includes(String(id)) && <svg x={x+(w-110)/2} y={y+(h-133)/2} width="110" height="133" viewBox="234 545 110 133">
          <g clipPath={'url(#'+lock+')'}><use href={'#'+frameId}/></g>
        </svg>}
      </g>;
    })}
    <rect x="103" y="488" width="736" height="856" rx="4" fill="none" stroke={'url(#'+gold+')'} strokeWidth="6"/>
  </svg>;
}

// The clickable outline follows each jigsaw tab instead of the full-page SVG.
function MemoryButton({id,read}) {
  const clip=useId();
  const [x,y,w,h]=slots[id];
  const label=id===9?'大角咀':INITIAL_TASKS[id].label;
  const left=x-42,top=y-42,width=w+84,height=h+84;
  return <>
    <svg width="0" height="0" aria-hidden="true" style={{position:'absolute'}}>
      <clipPath clipPathUnits="objectBoundingBox" id={clip}>
        <path transform={'scale('+1/width+' '+1/height+') translate('+(-left)+' '+(-top)+')'} d={shapes[id]}/>
      </clipPath>
    </svg>
    <button className="album-read" aria-label={'重溫'+label+'故事'} type="button"
      style={{left:left/942*100+'%',top:top/1669*100+'%',width:width/942*100+'%',height:height/1669*100+'%',
        clipPath:'url(#'+clip+')'}} onClick={()=>read(id)}/>
  </>;
}

export function Collection({ids,count=ids.length,read,tutorial=false}) {
  return <div className="piece-grid" data-mode={tutorial?'tutorial':read?'album':'award'}>
    {read ? <h2>回憶集</h2> : <div className="album-caption">從大角咀出發，走訪八個地點，<br/>集齊九塊記憶碎片。</div>}
    <div className="piece-layout">
      <Board ids={ids} gridOnly={!!read}/>
      {ids.map(id=><Piece key={id} id={id} highlight={tutorial && id==='9'}/>)}
      {read && ids.filter(id=>!tutorial || id==='9').map(id=>
        <MemoryButton key={'read-'+id} id={Number(id)} read={read}/>)}
    </div>
    {!tutorial && <div className="album-progress" role="status">已解鎖 <span className="piece-count">{count}</span> / {albumOrder.length}</div>}
  </div>;
}
