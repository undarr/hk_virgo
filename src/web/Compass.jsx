import { useEffect, useRef, useState } from 'react';
import { headingFrom } from './heading';
import { width, height } from './atlas';

let permissionGranted = false;

export function Compass({dot,coords,updating,hidden,teaching}) {
  const [sensor,setSensor] = useState(null);
  const [enabled,setEnabled] = useState(()=>permissionGranted || !window.DeviceOrientationEvent?.requestPermission);
  const [message,setMessage] = useState('');
  const [simulated,simulate] = useState(0);
  const last = useRef(coords);
  const timer = useRef(null);
  const heading = import.meta.env.MODE === 'demo' ? sensor ?? simulated : sensor;
  const feedback = heading===null ? message : message && (import.meta.env.MODE === 'demo' && sensor===null?'模擬方向':'面向')+
    ['北','東北','東','東南','南','西南','西','西北'][Math.round(heading/45)%8]+' · '+heading+'°';

  useEffect(()=>{
    if (import.meta.env.MODE !== 'demo') return;
    const dy=coords.lat-last.current.lat, dx=coords.lon-last.current.lon;
    if (dx || dy) simulate((Math.round(Math.atan2(dx*Math.cos(coords.lat*Math.PI/180),dy)*180/Math.PI)+360)%360);
    last.current=coords;
  },[coords]);

  useEffect(()=>()=>clearTimeout(timer.current),[]);
  useEffect(()=>{
    if (!enabled) return;
    const read=event=>{
      if (document.hidden) return;
      const degrees=headingFrom(event,window.screen.orientation?.angle ?? window.orientation ?? 0);
      if (degrees!==null || event.webkitCompassAccuracy<0) setSensor(degrees);
    };
    const reset=()=>setSensor(null);
    window.addEventListener('deviceorientationabsolute',read);
    window.addEventListener('deviceorientation',read);
    document.addEventListener('visibilitychange',reset);
    return ()=>{
      window.removeEventListener('deviceorientationabsolute',read);
      window.removeEventListener('deviceorientation',read);
      document.removeEventListener('visibilitychange',reset);
    };
  },[enabled]);

  async function orient() {
    clearTimeout(timer.current);
    let note='暫時讀取不到方向，地圖上方為北';
    if (!enabled) {
      try {
        permissionGranted = await window.DeviceOrientationEvent.requestPermission(true)==='granted';
        if (permissionGranted) setEnabled(true);
        else note='未允許方向感應，地圖上方為北';
      } catch { note='未能啟用指南針，地圖上方為北'; }
    }
    setMessage(note);
    timer.current=setTimeout(()=>setMessage(''),3500);
  }
  if (hidden) return null;
  return <>
    {dot && <span aria-label={updating?'上次定位':'目前位置'} role="img" className="atlas-dot live-gps-marker"
      data-stale={!!updating} style={{left:100*dot[0]/width+'%',top:100*dot[1]/height+'%'}}>
      {!updating && heading!==null && <i className="heading-arrow" style={{transform:'rotate('+heading+'deg)'}}/>}
    </span>}
    {!teaching && <>
      <button type="button" aria-label="指南針" className="north-dial" onClick={orient} data-known={heading!==null}>
        <svg aria-hidden="true" viewBox="0 0 64 64" style={{transform:'rotate('+(-heading || 0)+'deg)'}}>
          <circle cx="32" cy="32" r="29" fill="none" stroke="currentColor" strokeWidth="3" pathLength="60" strokeDasharray=".4 .6"/>
          <path d="M27 15V6L37 15V6" fill="none" stroke="currentColor" strokeWidth="2.5"/>
          <path d="M32 17L39 32H25Z" fill="#992a10"/><path d="M32 54L25 32H39Z" fill="currentColor"/>
          <circle cx="32" cy="32" r="3" fill="#fcefbc" stroke="currentColor"/>
        </svg>
      </button>
      {feedback && <span className="north-note" role="status">{feedback}</span>}
    </>}
  </>;
}
