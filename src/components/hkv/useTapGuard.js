import { useCallback, useRef } from 'react';
import { HKV_MOTION } from './motionConfig';
import { useLatest } from './useLatest';

/**
 * 判斷「真正的點擊」：只追蹤主要指標；移動超過容差（捲動）或按太久（長按）都不算。
 * 回傳要綁在元素上的 pointer handlers。
 */
export function useTapGesture(onTap, {
  moveTolerance = HKV_MOTION.story.tapMoveTolerance,
  maxDuration = HKV_MOTION.story.tapMaxDuration,
  enabled = true,
  activateOnClick = false,
} = {}) {
  const startRef = useRef(null);
  const pendingClick = useRef(false);
  const cbRef = useLatest(onTap);

  const onPointerDown = useCallback((e) => {
    if (!enabled || !e.isPrimary) return;
    pendingClick.current = false;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    startRef.current = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), moved: false };
  }, [enabled]);

  const onPointerMove = useCallback((e) => {
    const s = startRef.current;
    if (!s || s.id !== e.pointerId) return;
    if (Math.hypot(e.clientX - s.x, e.clientY - s.y) > moveTolerance) s.moved = true;
  }, [moveTolerance]);

  const onPointerUp = useCallback((e) => {
    const s = startRef.current;
    startRef.current = null;
    if (!s || s.id !== e.pointerId || s.moved) return;
    if (performance.now() - s.t > maxDuration) return;
    // An instant scene change on pointerup can send the subsequent click
    // to a newly mounted puzzle control under the same finger.
    if (activateOnClick) pendingClick.current = true;
    else cbRef.current?.(e);
  }, [activateOnClick, maxDuration, cbRef]);

  const onClick = useCallback((e) => {
    const accepted = pendingClick.current || e.detail === 0;
    pendingClick.current = false;
    if (enabled && accepted) cbRef.current?.(e);
  }, [enabled, cbRef]);

  const onPointerCancel = useCallback(() => { startRef.current = null; }, []);

  return { onPointerDown, onPointerMove, onPointerUp, onPointerCancel, onClick: activateOnClick ? onClick : undefined };
}

/** 單次鎖：鎖定期間的動作一律忽略，用於「繼續」避免連點觸發兩次轉場。 */
export function useOnceLock() {
  const locked = useRef(false);
  const run = useCallback((fn) => {
    if (locked.current) return false;
    locked.current = true;
    fn?.();
    return true;
  }, []);
  const reset = useCallback(() => { locked.current = false; }, []);
  return { run, reset, get locked() { return locked.current; } };
}
