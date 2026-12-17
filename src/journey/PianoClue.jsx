import { useEffect, useRef, useState } from 'react';
import { artwork } from '../web/art';
import { Plate } from './Instrument';
import { area, puzzles } from './puzzles';
import './piano.css';

const clue=puzzles[81];
const white=[110,196,282,367,458,552,644,736];
const black=[173,261,434,527,620];
const keys=[
  ['C',false,0],['C#',true,0],['D',false,1],['D#',true,1],['E',false,2],
  ['F',false,3],['F#',true,2],['G',false,4],['G#',true,3],['A',false,5],['A#',true,4],['B',false,6],
].map(([note,sharp,idx])=>{
  const rect=sharp ? [black[idx],585,48,161] : [white[idx],585,white[idx+1]-white[idx],269];
  const [x,y,w,h]=rect;
  return {note,sharp,box:area(rect,clue.box),face:{
    backgroundImage:'url('+artwork('/'+clue.file+'.png')+')',
    backgroundSize:84500/w+'% auto',backgroundPosition:x*100/(845-w)+'% '+y*100/(1502-h)+'%',
  }};
});


function PianoKey({item,play}) {
  const {note,sharp,box,face}=item;
  const [pressed,setPressed]=useState(false);
  const hold=useRef(null);
  const release=useRef(null);
  useEffect(()=>()=>clearTimeout(release.current),[]);
  function down(id) {
    if(hold.current) return;
    clearTimeout(release.current);
    hold.current={id,start:performance.now()};
    setPressed(true);
    play(note);
  }
  function up(id) {
    const current=hold.current;
    if (!current || current.id!==id) return;
    hold.current=null;
    // Give very quick taps a visible downstroke, with no delay on a long hold.
    const delay=85-(performance.now()-current.start);
    if (delay>0) release.current=setTimeout(()=>setPressed(false),delay);
    else setPressed(false);
  }
  const releasePointer=e=>up(e.pointerId);
  return <button type="button" className={sharp?'piano-key sharp':'piano-key'} style={box}
    aria-label={'琴鍵 '+note} data-sound={pressed}
    onPointerDown={e=>{
      if (e.button!==0) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      down(e.pointerId);
    }}
    onPointerUp={releasePointer} onPointerCancel={releasePointer} onLostPointerCapture={releasePointer}
    onKeyDown={e=>{
      if(e.key==='Enter'||e.key===' ') {
        e.preventDefault();
        if(!e.repeat) down('keyboard');
      }
    }}
    onKeyUp={e=>{if(e.key==='Enter'||e.key===' ') up('keyboard');}}
    onBlur={()=>up('keyboard')}
    onClick={e=>{if(e.detail===0){down('click');up('click');}}}>
    <span style={face}/>
  </button>;
}

export default function PianoClue({play}) {
  return <>
    <Plate {...clue} className="keyboard" label="琴鍵與藍裙小朋友">
      {keys.map(item=><PianoKey key={item.note} item={item} play={play}/>)}
    </Plate>
    <Plate file={clue.file} box={[211,885,570,203]} className="piano-order" label="紅裙女孩、男孩、拿書的小朋友"/>
    <div className="clue-note">輕按琴鍵試奏</div>
  </>;
}
