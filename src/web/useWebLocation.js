import { useCallback, useEffect, useRef, useState } from 'react';
import { watchLocation } from './location.js';

const pending = { coords: null, reason: 'pending' };

export function useWebLocation(onMap, provider) {
  const [fix, setFix] = useState(pending);
  const stop = useRef(null);
  const pause = useCallback(() => {
    stop.current?.();
    stop.current = null;
    setFix(pending);
  }, []);
  const request = useCallback(() => {
    pause();
    if (!document.hidden) stop.current = watchLocation(provider, setFix);
  }, [pause, provider]);

  useEffect(() => {
    if (!onMap) return;
    // The first watch starts directly from the permission-page tap. Later
    // returns to the map request a fresh fix instead of trusting old positions.
    if (!stop.current) request();
    const resume = () => { if (!document.hidden && !stop.current) request(); };
    const changed = () => document.hidden ? pause() : resume();
    document.addEventListener('visibilitychange', changed);
    window.addEventListener('pagehide', pause);
    window.addEventListener('pageshow', resume);
    return () => {
      document.removeEventListener('visibilitychange', changed);
      window.removeEventListener('pagehide', pause);
      window.removeEventListener('pageshow', resume);
      pause();
    };
  }, [onMap, request, pause]);

  useEffect(() => () => stop.current?.(), []);
  return { ...fix, request };
}
