import { artwork } from '../web/art';

const paths = {
  menu:'M4 6h16M4 12h16M4 18h16',
  undo:'M9 4 3 10l6 6M4 10h10a6 6 0 0 1 0 12h-2',
  replay:'M3 4v6h6M3.5 9a9 9 0 1 1 .4 7M10 8.5v7l5.5-3.5z',
  lamp:'M9 18h6m-5 3h4M9 15c0-3-3-3-3-7a6 6 0 0 1 12 0c0 4-3 4-3 7zM3 3l1 1m16 0 1-1M1 9h2m18 0h2',
  key:'M10 13a5.25 5.25 0 1 1 3-3l9 9-3 3-2-2 1-1-2-2-1 1-2-2 1-1-2-2zM7 7l1 1',
  pen:'m4 14-2 8 8-2 8-9-5-5zM15 4l2-2 5 5-2 2M3 21l5-5',
  close:'m6 6 12 12M6 18 18 6',
  zoom:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0zM15 15l6 6M7 10h6m-3-3v6',
  minus:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0zM15 15l6 6M7 10h6',
  move:'M2 12h20M12 2v20M5 9l-3 3 3 3M19 9l3 3-3 3M9 5l3-3 3 3M9 19l3 3 3-3',
  bin:'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7',
  audio:'M3 9h4l5-5v16l-5-5H3zM16 9q3 3 0 6M19 5q6 7 0 14',
  tick:'m4 12 5 5L20 6',
  back:'M20 12H4m7-7-7 7 7 7',
  arrow:'m10 5 7 7-7 7',
};
export function Icon({name}) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]}/></svg>;
}

export function HintButton({cue,open}) {
  return <button type="button" className="request-hint" aria-label="提示" onClick={()=>{cue('clue');open(5);}}>
    <Icon name="lamp"/>提示
  </button>;
}

// Crop the old UI away in CSS. The complete source illustration stays intact.
export function Plate({file,box,label,children,className=''}) {
  const [x,y,w,h]=box;
  return <div className={'clue-plate '+className} style={{aspectRatio:w+'/'+h}}>
    <div className="clue-window">
      <img draggable="false" alt={label} src={artwork('/'+file+'.png')}
        style={{left:-100*x/w+'%',top:-100*y/h+'%',width:84500/w+'%'}} />
    </div>
    {children}
  </div>;
}
