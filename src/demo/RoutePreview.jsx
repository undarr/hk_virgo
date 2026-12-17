import {useEffect, useRef, useState} from 'react';
import {stepsAlong} from './position';

// Playback only supplies positions. It cannot open or complete a station.
export default function RoutePreview({route,provider}) {
  const [playing,setPlaying]=useState(false);
  const path=useRef(null);
  useEffect(()=>{
    if (!playing) return;
    const stop=()=>setPlaying(false);
    const manual=e=>{
      if (e.target.closest?.('.demo-walk,.map-toggle,.demo-strip,.atlas-sign') ||
          e.key?.startsWith('Arrow')) stop();
    };
    const timer=setInterval(()=>{
      if (document.hidden || document.querySelector('dialog[open]')) return stop();
      const step=path.current.next();
      if (step.done) return stop();
      provider.follow(step.value);
    },120);
    document.addEventListener('visibilitychange',stop);
    window.addEventListener('keydown',manual,true);
    window.addEventListener('pointerdown',manual,true);
    return ()=>{
      clearInterval(timer);
      document.removeEventListener('visibilitychange',stop);
      window.removeEventListener('keydown',manual,true);
      window.removeEventListener('pointerdown',manual,true);
    };
  },[playing,provider]);
  function toggle() {
    if (!playing) path.current=stepsAlong(route.points);
    setPlaying(!playing);
  }
  return <button type="button" className="route-preview" onClick={toggle}>
    <svg viewBox="0 0 20 20" aria-hidden="true"><path d={playing?'M4 3H8V17H4Z M12 3H16V17H12Z':'M5 2L18 10L5 18Z'}/></svg>
    {playing?'暫停步行':'模擬步行'}
  </button>;
}
