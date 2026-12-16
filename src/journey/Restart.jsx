import { useRef, useState } from 'react';
import './restart.css';

export default function Restart({count,reset}) {
  const dialog=useRef(null);
  const [failed,setFailed]=useState(false);
  function ask() {
    setFailed(false);
    dialog.current.showModal();
  }
  return <>
    <button type="button" className="restart-open" aria-haspopup="dialog" onClick={ask}>重新開始</button>
    <dialog ref={dialog} className="restart-confirm" aria-labelledby="restart-title" aria-describedby="restart-note"
      onClick={e=>{if (e.target===dialog.current) dialog.current.close();}}>
      <article>
        <div className="restart-ornament" aria-hidden="true">◇</div>
        <h2 id="restart-title">重新開始遊戲？</h2>
        <p id="restart-note">將會清除呢個瀏覽器嘅遊戲進度{count>0 && <>，包括已獲得嘅 <strong>{count}</strong> 塊記憶碎片</>}。清除後無法復原。</p>
        {failed && <p role="alert">未能清除存檔，請檢查瀏覽器嘅儲存設定。</p>}
        <div className="restart-actions">
          <button type="button" onClick={()=>dialog.current.close()}>保留進度</button>
          <button type="button" onClick={()=>{if (!reset()) setFailed(true);}}>確認重新開始</button>
        </div>
      </article>
    </dialog>
  </>;
}
