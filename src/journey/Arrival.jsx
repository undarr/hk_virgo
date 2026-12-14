import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from '../components/hkv';
import { artwork } from '../web/art';
import { nextBox, paintArrival } from './paintArrival';

export default function Arrival({ task, title, next }) {
  const ref = useRef(null);
  const reduced = useReducedMotion();
  const finished = useRef(reduced);
  const [ready,setReady] = useState(false);
  const [x,y,w,h] = nextBox(task);
  const src = task === 5 ? '/harbour/arrival.webp' : artwork('/'+task+'0_1.png');
  useEffect(()=>{
    const run = new AbortController();
    const source = new Image(), paper = new Image();
    source.src = src;
    paper.src = artwork('/alpha-v4-1/intro-bg.png');
    Promise.all([source.decode(),paper.decode()]).then(()=>{
      if (run.signal.aborted) return;
      paintArrival(ref.current,task,source,paper,run.signal,finished,()=>setReady(true));
    }).catch(()=>{
      if (run.signal.aborted) return;
      const canvas = ref.current;
      canvas.width=900;canvas.height=1600;
      if (source.naturalWidth) canvas.getContext('2d').drawImage(source,0,0,900,1600);
      setReady(true);
    });
    return ()=>run.abort();
  },[src,task]);
  return <section className="arrival" aria-label={'已成功到達'+title} onClick={()=>{finished.current=true;}}>
    <canvas ref={ref}/>
    <button aria-label={'下一步：閱讀'+title+'背景故事'} disabled={!ready} onClick={next}
      style={{left:x/366*100+'%',top:y/650*100+'%',width:w/366*100+'%',height:h/650*100+'%'}}/>
  </section>;
}
