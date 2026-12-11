import { createContext, useContext, useEffect, useState } from 'react';

/**
 * 全域動效設定。reducedMotion: 'system' | 'reduce' | 'no-preference'
 * 預設跟隨系統 prefers-reduced-motion；預覽頁可強制切換以便 QA。
 */
export const HKVMotionContext = createContext({ reducedMotion: 'system', speed: 1 });

/** 由 LayeredSceneEntrance 提供：skipToken 改變時，子層（墨跡文字／圖片）立即完成。 */
export const HKVEntranceContext = createContext(null);

const QUERY = '(prefers-reduced-motion: reduce)';

export function useReducedMotion() {
  const { reducedMotion } = useContext(HKVMotionContext);
  const [system, setSystem] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(QUERY).matches : false,
  );
  useEffect(() => {
    if (!window.matchMedia) return undefined;
    const mq = window.matchMedia(QUERY);
    const onChange = () => setSystem(mq.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);
  if (reducedMotion === 'reduce') return true;
  if (reducedMotion === 'no-preference') return false;
  return system;
}

export function useMotionSpeed() {
  return useContext(HKVMotionContext).speed || 1;
}
