import { useRef, useState } from 'react';
import { Icon, Plate } from './Instrument';
import PosterFaces from './PosterFaces';
import CaseFile from './CaseFile';
import { area, directions, puzzles } from './puzzles';

export function SelectClue({id,choices,toggle,time,open}) {
  if (id===71) return <CaseFile choices={choices} toggle={toggle} time={time} open={open}/>;
  const {box,file}=puzzles[id];
  return <>
    <Plate box={box} file={file} className="compass" label="大角咀羅盤">
      {directions.map(([label,x,y],i)=>{
        const checked=choices.includes(i+1);
        const rect=[x,y,130,130];
        return <button className="choice" key={label} role="checkbox" aria-label={label} aria-checked={checked}
          style={area(rect,box)} onClick={()=>toggle(i+1)}>
          {checked && <i><Icon name="tick"/></i>}
        </button>;
      })}
    </Plate>
    <div className="clue-note" role="status">點選三個方向　{choices.length} / 3</div>
  </>;
}

// Keep the tap location in stage coordinates. The photograph occupies
// roughly 82% of the full-size case, including its black frame.
function posterOrigin(button,index) {
  const stage=button.closest('.puzzle').getBoundingClientRect();
  const box=button.getBoundingClientRect();
  return {
    index,
    x:((box.left+box.width/2-stage.left)/stage.width-.5)*100+'%',
    y:((box.top+box.height/2-stage.top)/stage.height-.5)*100+'%',
    scale:box.width/(stage.width*.82),
  };
}

const descriptions={
  22:'上一題的八個數字',31:'鐵閘上的交錯文字',41:'三張電影海報',
};
export function ImageClue({id,open}) {
  const zoom=useRef(null);
  const firstPoster=useRef(null);
  const [large,setLarge]=useState(false);
  const clue=puzzles[id];
  const poster=id===41;
  const inspect=()=>{
    if(poster) open(6,posterOrigin(firstPoster.current,0));
    else zoom.current.showModal();
  };
  return <>
    <Plate {...clue} label={descriptions[id]}>
      {poster && <svg aria-hidden="true" className="poster-prints" viewBox="0 0 1260 855"
        style={area([73,580,699,475],clue.box)}><PosterFaces/></svg>}
      {poster ? [0,1,2].map(i=><button key={i} className="poster" aria-label={'放大海報 '+(i+1)}
        ref={i===0?firstPoster:null} aria-haspopup="dialog"
        style={area([101+i*226,688,180,291],clue.box)} onClick={e=>open(6,posterOrigin(e.currentTarget,i))}/>) :
        <button className="inspect-clue" aria-label="查看線索大圖" onClick={inspect}/>}
    </Plate>
    <button className="clue-note" onClick={inspect}><Icon name="zoom"/>{poster?'點選海報放大查看':'輕按圖像放大查看'}</button>
    {!poster && <dialog className="enlarged" ref={zoom} aria-label={descriptions[id]}
      onClose={()=>setLarge(false)} onClick={e=>{if(e.target===zoom.current)zoom.current.close();}}>
      <div className="zoom-scroller" data-large={large}>
        <Plate {...clue} label={descriptions[id]}/>
      </div>
      <div className="zoom-tools">
        <button onClick={()=>setLarge(!large)}>{large?'還原大小':'放大兩倍'}</button>
        <button onClick={()=>zoom.current.close()} autoFocus>關閉大圖</button>
      </div>
    </dialog>}
  </>;
}
