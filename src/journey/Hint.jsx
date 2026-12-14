import { useState } from 'react';
import { artwork } from '../web/art';
import './hint.css';

export default function Hint({task,pages,close}) {
  const [page,setPage]=useState(1);
  const [revealed,setRevealed]=useState(false);
  const count=Object.keys(pages).length;
  const warning=page===count && !revealed;
  const image=task===2 && page===3 ? '2h' : task===8 && page===2 ? '8h' : null;
  function move(delta) {
    if (page+delta>=1 && page+delta<=count) setPage(page+delta);
  }
  return <div className="scene-layer hints hkv-overlay-enter"
    style={{backgroundImage:'url('+artwork('/hint.png')+')'}} onKeyDown={e=>{
      if(e.key==='ArrowLeft')move(-1);
      if(e.key==='ArrowRight')move(1);
    }}>
    <span className="lamp"/>
    <button className="hint-close" aria-label="關閉提示" autoFocus onClick={close}/>
    <div className="hint-page action-paragraph" key={page} aria-live="polite">
      {warning ? <div className="spoiler"><strong>!</strong><h3>小心劇透</h3>
        <p>最後一個提示可能直接揭曉答案。準備好先打開。</p>
        <button onClick={()=>setRevealed(true)}>顯示最後提示</button>
      </div> : image ? <img src={artwork('/'+image+'.png')} alt={'圖像提示 '+page}/> : pages[page]}
    </div>
    <button className="prev" aria-label="上一個提示" disabled={page===1} onClick={()=>move(-1)}/>
    <span className="hint-count">{page} / {count}</span>
    <button className="next" aria-label="下一個提示" disabled={page===count} onClick={()=>move(1)}/>
  </div>;
}
