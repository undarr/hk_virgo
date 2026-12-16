import { useEffect, useLayoutEffect, useRef } from 'react';

const arrows = { ArrowUp:'上', ArrowRight:'右', ArrowDown:'下', ArrowLeft:'左' };

export default function WalkControls({move,activeId}) {
  const pad = useRef(null);
  // Don't skip through narrow stops while holding an arrow. A fresh press
  // continues walking, including when leaving a stop for another one.
  const stopWalking=useRef(null);
  useLayoutEffect(()=>{
    if (activeId) stopWalking.current?.();
  },[activeId]);
  useEffect(() => {
    const root = pad.current;
    let held, timer;
    const available = () => !document.hidden && !document.querySelector('dialog[open]') &&
      !root.closest('[inert]') && root.getClientRects().length > 0;
    function stop() {
      clearTimeout(timer);
      if (held) delete held.button.dataset.held;
      held = null;
    }
    stopWalking.current=stop;
    function start(button, source) {
      stop();
      const key = button.dataset.key;
      held = { button, source };
      button.dataset.held = 'true';
      function repeat() {
        if (!available() || !move(key)) return stop();
        timer = setTimeout(repeat, 125);
      }
      if (move(key)) timer = setTimeout(repeat, 320);
      else stop();
    }
    function down(event) {
      const button = event.target.closest('button');
      if (!button || event.button !== 0 || !event.isPrimary || !available()) return;
      event.preventDefault();
      button.setPointerCapture(event.pointerId);
      start(button, event.pointerId);
    }
    function up(event) {
      if (held?.source === event.pointerId) stop();
    }
    function keyDown(event) {
      if (!Object.hasOwn(arrows,event.key) || event.altKey || event.metaKey || event.ctrlKey || event.shiftKey ||
          event.target.isContentEditable || event.target.matches?.('input,textarea,select') || !available()) return;
      // Capture before Leaflet handles the same key as a camera pan.
      event.preventDefault();
      event.stopPropagation();
      if (!event.repeat) start(root.querySelector('[data-key="'+event.key+'"]'), event.key);
    }
    function keyUp(event) {
      if (held?.source === event.key) stop();
    }
    const listeners = new AbortController();
    const options = {signal:listeners.signal, capture:true};
    root.addEventListener('pointerdown', down, options);
    for (const type of ['pointerup','pointercancel','lostpointercapture']) root.addEventListener(type, up, options);
    window.addEventListener('keydown', keyDown, options);
    window.addEventListener('keyup', keyUp, options);
    window.addEventListener('blur', stop, options);
    document.addEventListener('visibilitychange', stop, options);
    document.addEventListener('pointerdown', event => {
      if (!root.contains(event.target)) stop();
    }, options);
    return () => { listeners.abort(); stop(); stopWalking.current=null; };
  }, [move]);

  return <div ref={pad} className="demo-walk" role="group" aria-label="模擬步行，輕按約十米，長按連續移動，到站自動停低"
    onContextMenu={event=>event.preventDefault()}>
    {Object.entries(arrows).map(([key,name])=>
      <button type="button" key={key} data-key={key} aria-keyshortcuts={key} aria-label={'向'+name+'移動'}
        title={'向'+name+'行約 10 米，長按連續移動，到站自動停低'}
        onClick={event=>{if (event.detail===0) move(key);}}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12 12 5 19 12M12 5V20"/></svg>
      </button>)}
  </div>;
}
