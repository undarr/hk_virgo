import { useCallback, useEffect, useRef, useState } from 'react';
import { watchLocation } from './location.js';

const pending = { coords: null, reason: 'pending' };
const graceMs = 20000;

export function useWebLocation(enabled, provider) {
  const [fix, setFix] = useState(pending);
  const stop = useRef(null);
  const last = useRef(null);
  const expiry = useRef(null);
  const pause = useCallback(() => {
    stop.current?.();
    stop.current = null;
    clearTimeout(expiry.current);
    expiry.current = null;
    // Keep the last dot only for display. Never use it to authorise a task.
    setFix(last.current ? {coords:last.current,reason:'updating'} : pending);
  }, []);
  const request = useCallback(() => {
    pause();
    if (document.hidden) return;
    function update(next) {
      if (last.current && ['timeout','unavailable','updating'].includes(next.reason)) {
        setFix({coords:last.current,reason:'updating'});
        // Multiple errors must not extend the deadline indefinitely.
        expiry.current ??= setTimeout(()=>{
          expiry.current=null;
          last.current=null;
          setFix({coords:null,reason:'timeout'});
        },graceMs);
        return;
      }
      clearTimeout(expiry.current);
      expiry.current=null;
      last.current=next.coords;
      setFix(next);
    }
    if (last.current) update({reason:'updating'});
    stop.current = watchLocation(provider, update);
  }, [pause, provider]);

  useEffect(() => {
    if (!enabled) return;
    // The initial watch may already have been started by the permission tap.
    const resume = () => { if (!document.hidden && !stop.current) request(); };
    const changed = () => document.hidden ? pause() : resume();
    resume();
    document.addEventListener('visibilitychange', changed);
    window.addEventListener('pagehide', pause);
    window.addEventListener('pageshow', resume);
    return () => {
      document.removeEventListener('visibilitychange', changed);
      window.removeEventListener('pagehide', pause);
      window.removeEventListener('pageshow', resume);
      pause();
    };
  }, [enabled, request, pause]);

  useEffect(() => () => {
    clearTimeout(expiry.current);
    stop.current?.();
  }, []);
  return { ...fix, request };
}
