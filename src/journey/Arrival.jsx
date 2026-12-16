import { useLayoutEffect, useRef, useState } from 'react';
import { useReducedMotion } from '../components/hkv';
import { nextBox, paintArrival } from './paintArrival';

export default function Arrival({ task, title, next, art }) {
  const ref = useRef(null);
  const reduced = useReducedMotion();
  const finished = useRef(reduced);
  const [ready,setReady] = useState(false);
  const [x,y,w,h] = nextBox(task);
  useLayoutEffect(()=>{
    if (!art?.source.naturalWidth) return;
    const run = new AbortController();
    const {source,paper}=art;
    try {
      if (!paper.naturalWidth) throw new Error('Missing paper');
      paintArrival(ref.current,task,source,paper,run.signal,finished,()=>setReady(true));
    } catch {
      const canvas = ref.current;
      canvas.width=source.naturalWidth;canvas.height=source.naturalHeight;
      canvas.getContext('2d').drawImage(source,0,0);
      requestAnimationFrame(()=>{if (!run.signal.aborted) setReady(true);});
    }
    return ()=>run.abort();
  },[art,task]);
  if (!art?.source.naturalWidth) return <section className="arrival arrival-fallback">
    <p>已成功到達目的地</p><h2>{title}</h2>
    <button aria-label={'下一步：閱讀'+title+'背景故事'} onClick={next}>下一步 →</button>
  </section>;
  return <section className="arrival" aria-label={'已成功到達'+title} onClick={()=>{finished.current=true;}}>
    <canvas ref={ref}/>
    <button aria-label={'下一步：閱讀'+title+'背景故事'} disabled={!ready} onClick={next}
      style={{left:x/366*100+'%',top:y/650*100+'%',width:w/366*100+'%',height:h/650*100+'%'}}/>
  </section>;
}
