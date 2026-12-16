import { useEffect, useRef } from 'react';
import { useReducedMotion } from '../components/hkv';

const blades=Array.from({length:10},(_,i)=>i*36);
const smooth=t=>t*t*(3-2*t);

// Each leading edge is tangent to the aperture. Adjacent blades share a
// sloping seam, so the old scene is completely covered before the switch.
function shape(radius) {
  const edge=(radius*.32492).toFixed(2);
  return 'M'+radius+' '+(-edge)+'V'+edge+'l330 239.76L'+(radius+408)+' '+(-edge)+'Z';
}

export default function MemoryIris({destination,change,finish}) {
  const aperture=useRef(null);
  const bladesRef=useRef(null);
  const done=useRef(finish);
  const reduced=useReducedMotion();
  useEffect(()=>{done.current=finish;},[finish]);
  useEffect(()=>{
    const start=performance.now();
    let swapped=false,frame,finished=false;
    function swap() {
      if (swapped) return;
      swapped=true;
      change(destination);
    }
    function complete() {
      if (finished) return;
      finished=true;
      cancelAnimationFrame(frame);
      clearTimeout(fallback);
      swap();
      done.current();
    }
    function draw(now) {
      const t=reduced?900:now-start;
      if(t>=860) {complete();return;}
      const openness=smooth(Math.max(0,Math.min(1,t<380?1-t/380:(t-465)/395)));
      // Even if a long frame spans the hold, swap behind a closed aperture.
      if (t>=380 && !swapped) {
        aperture.current.setAttribute('d',shape(0));
        swap();
      } else if (openness>0) {
        aperture.current.setAttribute('d',shape(Number((209*openness).toFixed(2))));
      }
      // SVG user coordinates keep the hinge centred on the negative viewBox.
      bladesRef.current.setAttribute('transform','rotate('+(-20+t*.067)+')');
      frame=requestAnimationFrame(draw);
    }
    // A suspended rAF must not leave the next screen inert after a tab switch.
    const fallback=setTimeout(complete,1200);
    frame=requestAnimationFrame(draw);
    return ()=>{cancelAnimationFrame(frame);clearTimeout(fallback);};
  },[destination,change,reduced]);

  return <div className="memory-iris" aria-hidden="true">
    <svg viewBox="-100 -177.78 200 355.56" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="iris-metal" x1="0" y1="0" x2="110" y2="155" gradientUnits="userSpaceOnUse">
          <stop stopColor="#120d09"/><stop offset=".19" stopColor="#735131"/>
          <stop offset=".28" stopColor="#322319"/><stop offset=".6" stopColor="#231e19"/>
          <stop offset="1" stopColor="#0e0906"/>
        </linearGradient>
        <path ref={aperture} id="iris-blade" d={shape(210)} fill="url(#iris-metal)" stroke="#a2835a" strokeWidth=".34"/>
        <linearGradient id="dial-rim" x2="0.82" y2="1">
          <stop stopColor="#472915"/><stop offset=".2" stopColor="#ffd887"/>
          <stop offset=".4" stopColor="#643913"/><stop offset=".72" stopColor="#c89143"/>
          <stop offset=".94" stopColor="#f6d497"/><stop offset="1" stopColor="#462713"/>
        </linearGradient>
        <radialGradient id="iris-lamp">
          <stop stopColor="#fff4c9"/><stop offset=".08" stopColor="#ffdf95"/>
          <stop offset=".27" stopColor="#ffab30" stopOpacity=".52"/>
          <stop offset="1" stopColor="#ec7f04" stopOpacity="0"/>
        </radialGradient>
      </defs>
      <g ref={bladesRef}>
        {blades.map(a=><use key={a} href="#iris-blade" transform={'rotate('+a+')'}/>)}
      </g>
      <g className="iris-scale" fill="none" stroke="#d4a965" strokeWidth=".45">
        <circle r="73" stroke="#130f09" strokeWidth="17"/>
        <circle r="80" stroke="url(#dial-rim)" strokeWidth="2.6"/>
        <circle r="77"/><circle r="66"/>
        <circle r="64" stroke="url(#dial-rim)" strokeWidth="1.6"/>
        <circle r="72" strokeWidth="4" strokeDasharray=".42 3.35"/>
        <circle r="71" strokeWidth="7" strokeDasharray=".94 36.23"/>
        {blades.map(a=><path key={a} d="M-2 62l2-5 2 5z" fill="#f6ce83" transform={'rotate('+a+')'}/>)}
      </g>
      <g className="iris-light">
        <circle r="55" fill="url(#iris-lamp)"/>
        <ellipse rx="84" ry="2" fill="url(#iris-lamp)"/>
        <circle r="3" fill="#fffbd4"/>
      </g>
    </svg>
  </div>;
}
