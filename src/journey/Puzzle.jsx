import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from 'react';
import FilmPuzzle from './FilmPuzzle';
import { filmFrames } from './filmFrames';
import { useReducedMotion } from '../components/hkv';
import { INITIAL_TASKS } from '../web/district';
import { HintButton, Icon } from './Instrument';
import ParkPuzzle from './ParkPuzzle';
import SketchClue from './SketchClue';
import PianoClue from './PianoClue';
import { ImageClue, SelectClue } from './Clues';
import { isSolved, puzzles, sockets } from './puzzles';
import { starStart, interval, shine, revealDelay } from './stars';
import './puzzle.css';

function Answer({id,text,change,submit}) {
  const input=useRef(null);
  const numeric=id===21;
  return <div className="answer-well">
    <Icon name="pen"/>
    <input ref={input} className="action-textbox" inputMode={numeric?'numeric':'text'}
      value={text} onChange={e=>change(e.target.value)} spellCheck={false}
      autoComplete="off" autoCapitalize={id===81?'characters':'off'} enterKeyHint="done"
      onKeyDown={e=>{
        if(e.key==='Enter' && !e.nativeEvent.isComposing){
          e.preventDefault();
          input.current.blur();
          submit();
        }
      }}
      aria-label="謎題答案" placeholder={puzzles[id].placeholder}/>
    {text && <button onClick={()=>{change('');input.current.focus();}} aria-label="清除答案"><Icon name="close"/></button>}
  </div>;
}

export default function Puzzle({id,open,play,time,cue,solved,back,draft,replayFilm,changed,onCorrect}) {
  const film=id===51;
  const [tiles,setTiles]=useState(()=>draft?.tiles ?? (film?filmFrames:sockets).map(()=>null));
  const [history,remember]=useState(()=>draft?.history ?? []);
  const [choices,choose]=useState(()=>draft?.choices ?? []);
  const [text,change]=useState(draft?.text ?? '');
  const [lines,setLines]=useState(()=>draft?.lines ?? []);
  const snapshot={tiles,history,choices,text,lines};
  const previous=useRef(snapshot);
  const persist=useEffectEvent(()=>changed(snapshot));
  useLayoutEffect(()=>{
    const old=previous.current;
    if (old.tiles===tiles && old.history===history && old.choices===choices && old.text===text && old.lines===lines) return;
    previous.current={tiles,history,choices,text,lines};
    persist();
  },[tiles,history,choices,text,lines]);
  const [message,notify]=useState('');
  const [skip,setSkip]=useState(Boolean(draft));
  const reduced=useReducedMotion();
  const {stars=0,question,answer}=puzzles[id];
  const delay=revealDelay(stars);
  const [shown,setShown]=useState(false);
  const [developing,develop]=useState(false);
  const finishFilm=useEffectEvent(()=>solved(snapshot));
  useEffect(()=>{
    if (!developing) return;
    const timer=setTimeout(()=>finishFilm(),reduced?950:1940);
    return ()=>clearTimeout(timer);
  },[developing,reduced]);
  const ready=reduced || skip || shown;
  useEffect(()=>{
    if (skip || reduced) return;
    const timer=setTimeout(()=>setShown(true),delay);
    return ()=>clearTimeout(timer);
  },[delay,skip,reduced]);
  useEffect(()=>{
    if(!message)return;
    const timer=setTimeout(()=>notify(''),2300);
    return ()=>clearTimeout(timer);
  },[message]);

  function toggle(key) {
    cue('tap');
    notify('');
    choose(prev=>prev.includes(key)?prev.filter(item=>item!==key):[...prev,key]);
  }
  function submit() {
    if(!ready || developing)return;
    cue('tap');
    if(id===11 && tiles.includes(null)) return notify('還有 '+tiles.filter(v=>!v).length+' 格未填好');
    if(film && tiles.includes(null))return notify('請先填滿四格菲林');
    if(id===91 && choices.length!==3) return notify('請在羅盤上選出三個方向');
    if(answer && !text.trim())return notify('請先輸入答案');
    if(id===71 && !choices.length)return notify('請點選與案件有關的線索');
    if(!isSolved(id,{tiles,text,choices,time}))return open(1);
    if (id!==21) onCorrect();
    if(film) {
      cue('collect');
      develop(true);
    } else solved(snapshot);
  }
  const location=INITIAL_TASKS[Math.floor(id/10)]?.label||'大角咀';
  const chapter=id===21?'上篇':id===22?'下篇':id===91?'序章':'謎題';
  return <section className="puzzle" data-puzzle={id} data-ready={ready} data-skip={skip} inert={developing} aria-label={location+'謎題'}>
    <header className="decoder-head">
      {film ? <button type="button" className="decoder-control reel-replay" aria-label="重睇影片"
        onClick={replayFilm}><Icon name="replay"/>重睇影片</button> :
      <button type="button" className="decoder-control decoder-back" aria-label="返回上一頁"
        title={id===22?'返回詩歌舞街上篇':'返回背景故事'}
        onClick={()=>{cue('close');back(snapshot);}}><Icon name="back"/></button>}
      <div className="decoder-name">
        <span>{film ? location : '回憶解碼 · '+chapter}</span>
        <h1>{film?'錯序的菲林':location}</h1>
      </div>
      <button aria-label="開啟選單" className="decoder-control decoder-menu" onClick={()=>{cue('tap');open(4);}}><Icon name="menu"/></button>
    </header>
    <div className="question">
      <p>{question}</p>
      {stars>0 && <div className="difficulty" aria-label={'難度 '+stars+' 星'}>
        難度{Array.from({length:stars},(_,i)=><i key={i} aria-hidden="true"
          style={{animationDelay:starStart+i*interval+'ms',animationDuration:shine+'ms'}}>★</i>)}
      </div>}
    </div>
    <div className="puzzle-controls" inert={!ready}>
      {film ? <FilmPuzzle tiles={tiles} history={history} remember={remember} developing={developing} cue={cue}
        change={next=>{notify('');setTiles(next);}}/> :
        id===11 ? <ParkPuzzle tiles={tiles} history={history} remember={remember}
        change={next=>{notify('');setTiles(next);}} message={message} cue={cue}/> :
        <div className="clue-area" data-notice={!!message}>
          {id===71 || id===91 ? <SelectClue id={id} choices={choices} time={time} toggle={toggle} open={open}/>
            : id===21 ? <SketchClue lines={lines} setLines={setLines}/>
            : id===81 ? <PianoClue play={play}/> : <ImageClue id={id} open={open}/>}
          {message && <div className="clue-feedback" role="status">
            <span className="answer-message">{message}</span>
          </div>}
        </div>}
      {answer && <Answer id={id} text={text} change={v=>{change(v);notify('');}} submit={submit}/>}
      <footer className="puzzle-footer">
        <HintButton cue={cue} open={open}/>
        <button className="submit-key" aria-label="提交答案" disabled={film && tiles.includes(null)} onClick={submit}><Icon name="key"/>提交答案</button>
      </footer>
      {film && message && <div className="answer-message" role="status">{message}</div>}
    </div>
    {!ready && <button className="skip-reveal" aria-label="顯示謎題" onClick={()=>setSkip(true)}/>}
  </section>;
}
