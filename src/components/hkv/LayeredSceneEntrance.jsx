import { forwardRef, useCallback, useContext, useEffect, useImperativeHandle, useMemo, useState } from 'react';
import { HKV_MOTION } from './motionConfig';
import { HKVEntranceContext, useMotionSpeed, useReducedMotion } from './motionContext';
import { useLatest } from './useLatest';

/**
 * LayeredSceneEntrance — 分層重疊入場
 *
 * 每一層以「相對入場開始的時間 at」排程，而不是等上一層完成才開始，
 * 因此背景、照片、副題、主標題、按鈕會自然重疊成連續的流動。
 * 不依賴 animationend 判斷狀態：互動開放時間由計時器決定（interactiveAt）。
 *
 * 使用方式：
 *   <LayeredSceneEntrance play onSettled={...}>
 *     <EntranceLayer at={0} duration={900} effect="settle">背景</EntranceLayer>
 *     <EntranceLayer at={380} effect="develop">舊照片</EntranceLayer>
 *     <EntranceLayer at={900} effect="none">{({ play, delay }) => <InkBleedText play={play} delay={delay}>…</InkBleedText>}</EntranceLayer>
 *     <EntranceLayer at={2350} effect="rise" interactiveAt={2600}>按鈕</EntranceLayer>
 *   </LayeredSceneEntrance>
 *
 * effect：settle（背景沉降）、develop（舊照片顯影）、rise（輕微浮起）、
 *         drift-left / drift-right（船、城市剪影橫移）、none（交由子元件自行處理，例如墨跡）。
 * ref.skip()：所有層立即到位，墨跡子元件同步收墨完成。
 */
const LayeredSceneEntrance = forwardRef(function LayeredSceneEntrance(
  { play = true, speed = 1, settleAfter, onSettled, className = '', style, children, replayToken = 0, ...rest },
  ref,
) {
  const reduced = useReducedMotion();
  const globalSpeed = useMotionSpeed();
  const runKey = `${replayToken}:${play ? 1 : 0}`;
  const [skip, setSkip] = useState({ key: runKey, n: 0 });
  const skipToken = skip.key === runKey ? skip.n : 0;
  const settledCb = useLatest(onSettled);
  const factor = 1 / (speed * globalSpeed);

  useEffect(() => {
    if (!play || settleAfter == null) return undefined;
    const ms = reduced || skipToken ? 0 : settleAfter * factor;
    const id = window.setTimeout(() => settledCb.current?.(), ms);
    return () => window.clearTimeout(id);
  }, [play, settleAfter, factor, reduced, skipToken, runKey, settledCb]);

  const doSkip = useCallback(
    () => setSkip((s) => ({ key: runKey, n: (s.key === runKey ? s.n : 0) + 1 })),
    [runKey],
  );
  useImperativeHandle(ref, () => ({ skip: doSkip }), [doSkip]);

  const value = useMemo(
    () => ({ play, factor, reduced, skipToken, runKey }),
    [play, factor, reduced, skipToken, runKey],
  );

  return (
    <HKVEntranceContext.Provider value={value}>
      <div className={`hkv-entrance ${className}`} style={style} {...rest}>{children}</div>
    </HKVEntranceContext.Provider>
  );
});

export function EntranceLayer({
  at = 0,
  duration = 800,
  effect = 'rise',
  interactiveAt,
  className = '',
  style,
  children,
  as: Tag = 'div',
  ...rest
}) {
  const ctx = useContext(HKVEntranceContext);
  const play = ctx ? ctx.play : true;
  const factor = ctx ? ctx.factor : 1;
  const reduced = ctx ? ctx.reduced : false;
  const skipped = ctx ? ctx.skipToken > 0 : false;
  const runKey = ctx ? ctx.runKey : 'solo';
  const delay = reduced ? 0 : at * factor;
  const dur = reduced ? 0 : duration * factor;
  const openAt = interactiveAt != null ? interactiveAt * factor : delay + dur * 0.5;
  const [openedRun, setOpenedRun] = useState(null);
  const interactive = play && (reduced || skipped || openedRun === runKey);

  useEffect(() => {
    if (!play || reduced || skipped) return undefined;
    const id = window.setTimeout(() => setOpenedRun(runKey), openAt);
    return () => window.clearTimeout(id);
  }, [play, reduced, skipped, openAt, runKey]);

  const state = !play ? 'waiting' : skipped || reduced ? 'done' : 'playing';
  const content = typeof children === 'function' ? children({ play, delay, duration: dur, skipped }) : children;

  return (
    <Tag
      key={runKey}
      className={`hkv-layer hkv-layer--${effect} ${className}`}
      data-state={state}
      data-interactive={interactive ? 'true' : 'false'}
      style={{
        '--hkv-delay': `${delay}ms`,
        '--hkv-dur': `${dur}ms`,
        '--hkv-ease': HKV_MOTION.entrance.easing,
        ...style,
      }}
      {...rest}
    >
      {content}
    </Tag>
  );
}

export default LayeredSceneEntrance;
