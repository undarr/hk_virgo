import { useEffect, useRef, useState } from 'react';
import { artwork } from '../web/art';
import { needsWarning, posterSteps, stationHints } from './stationHints';
import { PosterPrint } from './PosterFaces';
import { puzzles } from './puzzles';
import { filmFrames } from './filmFrames';
import HintExample, { PianoExample } from './HintExample';
import './hint.css';

function AnswerClue({task,value,full,page}) {
  if (task===1 || task===7) return <div className="hint-copy hint-answer hint-details">
    <span>完整答案</span>
    <dl className={task===1?'park-solution':'case-solution'}>
      {value.map(([name,answer])=><div key={name}><dt>{name}</dt><dd>{answer}</dd></div>)}
    </dl>
  </div>;
  if (task===5) return <div className="hint-copy hint-answer hint-details">
    <span>完整答案 · 菲林次序</span>
    <ol className="film-solution">
      {value.map(({id,src,label},i)=><li key={id}><b>0{i+1}</b><img src={src} alt=""/>{label}</li>)}
    </ol>
  </div>;
  if (task===2) return <div className="hint-copy hint-answer hint-code">
    <span>完整答案</span>
    <img src={artwork('/2h.png')} alt="補上線條後的八個數字"/>
    <strong>{value}</strong>
  </div>;
  const letters=Array.from(value);
  const length=Array.from(full).length;
  const step=task===4 && posterSteps[page];
  return <div className="hint-copy hint-answer">
    {step ? <div className="poster-step">
      {step.index!=null && <PosterPrint index={step.index}/>}
      <div>
        <strong>{step.title}{step.method && ' · '+step.method}</strong>
        <p>{step.text}</p>
      </div>
    </div> : <span>完整答案</span>}
    <div className="hint-letters">
      {Array.from({length},(_,i)=><span key={i} data-blank={!letters[i]}
        aria-current={step && i===letters.length-1 ? 'step' : undefined}>{letters[i]}</span>)}
    </div>
    {task===8 && <span>依次彈奏，再輸入 {value}。</span>}
    {task===9 && <span>在羅盤上選取這三個方向。</span>}
  </div>;
}

// Only the second piano hint mounts the player. Its notes never light up the keys.
function PianoHint({clue,play}) {
  const [playing,setPlaying]=useState(false);
  const session=useRef(null);
  useEffect(()=>()=>{
    session.current?.();
  },[]);
  function listen() {
    session.current?.();
    const notes=Array.from(puzzles[81].answer);
    const fades=[];
    const timers=[];
    const strike=note=>fades.push(play(note));
    const cancel=()=>{
      timers.forEach(clearTimeout);
      fades.forEach(fade=>fade?.());
      document.removeEventListener('visibilitychange',hide);
    };
    function hide(){
      if(document.hidden){ cancel(); setPlaying(false); }
    }
    session.current=cancel;
    document.addEventListener('visibilitychange',hide);
    setPlaying(true);
    strike(notes[0]);
    notes.slice(1).forEach((note,i)=>timers.push(setTimeout(()=>strike(note),(i+1)*500)));
    timers.push(setTimeout(()=>setPlaying(false),notes.length*500));
  }
  return <button type="button" className="hint-melody" aria-label="播放旋律"
    data-sound={playing} onClick={listen}>
    <PianoExample src={artwork('/'+clue.image+'.png')} alt={clue.alt}/>
    <span>{playing?'正在播放旋律…':'輕按播放旋律'}</span>
  </button>;
}

export default function Hint({task,close,play}) {
  const pages=stationHints[task];
  const [page,setPage]=useState(1);
  const [confirmed,setConfirmed]=useState(0);
  const count=Object.keys(pages).length;
  const warning=needsWarning(task,page,count,confirmed);
  const answer=page===count || (task===4 && page>=2);
  const partial=task===4 && page<count;
  const revealText=partial ? '揭開第 '+(page-1)+' 個字' : '顯示完整答案';
  const clue=pages[page];
  function move(delta) {
    if (warning && delta>0) return;
    if (page+delta>=1 && page+delta<=count) {
      // Going back must not leave the next answer permanently exposed.
      if (delta<0) setConfirmed(n=>Math.min(n,page+delta));
      setPage(page+delta);
    }
  }
  return <div className="scene-layer hints"
    style={{backgroundImage:'url('+artwork('/hint.png')+')'}} onKeyDown={e=>{
      if(e.key==='ArrowLeft')move(-1);
      if(e.key==='ArrowRight')move(1);
    }}>
    <span className="lamp"/>
    <button className="hint-close" aria-label="關閉提示" autoFocus onClick={close}/>
    <div className="hint-page action-paragraph" key={page} aria-live="polite">
      {warning ? <div className="spoiler"><strong>!</strong><h3>小心劇透</h3>
        <p>{partial ? '下一步會多揭開一個字。' : '下一步會揭曉完整答案。'}<br/>想再試試，可以按左箭嘴返回。</p>
        <button onClick={()=>setConfirmed(page)}>{revealText}</button>
      </div> : answer ? <AnswerClue task={task} value={clue} full={pages[count]} page={page}/>
        : task===8 && page===2 ? <PianoHint clue={clue} play={play}/> : <div className="hint-copy">
          <HintExample task={task} page={page}/>
          {task===5 && page===2 && <img className="gate-still" src={filmFrames[1].src} alt="船頭前的塢閘"/>}
          {clue}
        </div>}
    </div>
    <button className="prev" aria-label="上一個提示" disabled={page===1} onClick={()=>move(-1)}/>
    <span className="hint-count">{page} / {count}</span>
    <button className="next" aria-label="下一個提示" disabled={warning || page===count} onClick={()=>move(1)}/>
  </div>;
}
