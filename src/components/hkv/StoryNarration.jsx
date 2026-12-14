import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import InkBleedText from './InkBleedText';
import OrganicInkImageReveal from './OrganicInkImageReveal';
import { HKV_MOTION, stageBox } from './motionConfig';
import { useTapGesture } from './useTapGuard';
import { useLatest } from './useLatest';

/**
 * StoryNarration — 統一的故事頁敘事元件
 *
 * - 背景、標題、裝飾線由原有場景底圖負責；本元件只疊加文字、插畫與提示。
 * - 文字使用 InkBleedText；插畫（可選）使用 OrganicInkImageReveal，兩者時間重疊。
 * - 點擊規則：顯示中 → 第一下立即顯示餘下內容；已完成 → 下一下才前往下一段／下一場景。
 *   完成後 readyGuard 毫秒內的點擊會被忽略，連點不會跳過兩段。
 * - 拖動捲動長文不算點擊；最後一段的「繼續」只會觸發一次（直到父層以新 key 重新掛載）。
 * - 「輕按畫面繼續」提示只在可以繼續時出現；沒有額外的大型繼續按鈕。
 */

const ORIGINAL_TEXT_STYLE = {
  fontFamily: 'MyCustomFont',
  fontSize: '1rem',
  lineHeight: '1.2',
  color: '#3A1301',
};

const StoryNarration = forwardRef(function StoryNarration(
  {
    segments,
    children,
    play = true,
    activateOnClick = false, // Delay opening the player until the browser has dispatched the tap’s click.
    busy = false,           // 場景轉場中：忽略點擊（避免「繼續」被轉場吃掉後鎖死）
    startDelay = 0,
    textBox = { x: 90, y: 220, w: 740, h: 1100 },
    textStyle,
    illustrationBox = { x: 120, y: 230, w: 660, h: 440 },
    illustration,           // 整段劇情共用的插圖：只在第一頁揭示一次，翻頁時保持不動
    title,                  // { text, box, ornamentBox }：沿用 prototype 的標題＋裝飾線
    pageMarks = false,      // 以細小墨點提示「還有下一頁」（不顯示頁數）
    prompt = HKV_MOTION.story.prompt,
    lastPrompt,
    promptBox = { x: 0, y: 1436, w: 900, h: 70 },
    promptStyle,
    ink,
    readyGuard = HKV_MOTION.story.readyGuard,
    onContinue,
    onSegmentChange,
    onEvent,
    className = '',
    style,
  },
  ref,
) {
  const list = segments && segments.length ? segments : [{ text: children }];
  const [index, setIndex] = useState(0);
  const [textDone, setTextDone] = useState(false);
  const [imageDone, setImageDone] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [needsScroll, setNeedsScroll] = useState(false);
  const readyAtRef = useRef(Infinity);
  const leavingRef = useRef(false);
  const inkRef = useRef(null);
  const imgRef = useRef(null);
  const scrollRef = useRef(null);
  const evRef = useLatest(onEvent);
  const log = (type, detail) => evRef.current?.(type, { index, ...detail });

  const seg = list[Math.min(index, list.length - 1)];
  const sharedImage = !!illustration?.src;
  const segImage = !sharedImage && !!seg.illustration?.src;
  const hasImage = sharedImage || segImage;
  const segDone = textDone && (!hasImage || imageDone);

  const updateScrollPrompt = useCallback(() => {
    const el = scrollRef.current;
    if (!el || !segDone) {
      setNeedsScroll(false);
      return;
    }
    const remaining = el.scrollHeight - el.clientHeight - el.scrollTop;
    setNeedsScroll(el.scrollHeight > el.clientHeight + 6 && remaining > 8);
  }, [segDone]);

  useEffect(() => {
    setTextDone(false);
    setNeedsScroll(false);
    if (!sharedImage) setImageDone(false);
    readyAtRef.current = Infinity;
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
    onSegmentChange?.(index);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  useEffect(() => {
    if (segDone) {
      readyAtRef.current = performance.now();
      log('segment-ready');
      requestAnimationFrame(updateScrollPrompt);
    } else {
      setNeedsScroll(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [segDone, updateScrollPrompt]);

  const handleTap = useCallback(() => {
    if (!play || leavingRef.current) { log('tap-ignored-locked'); return; }
    if (busy) { log('tap-ignored-busy'); return; }
    if (!segDone) {
      inkRef.current?.complete();
      imgRef.current?.complete();
      log('complete-request');
      return;
    }
    if (performance.now() - readyAtRef.current < readyGuard) {
      log('tap-ignored-guard');
      return;
    }
    if (needsScroll && scrollRef.current) {
      const el = scrollRef.current;
      const reduced = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
      el.scrollBy({
        top: Math.max(88, el.clientHeight * 0.72),
        behavior: reduced ? 'auto' : 'smooth',
      });
      log('scroll-advance');
      return;
    }
    if (index < list.length - 1) {
      readyAtRef.current = Infinity;
      setTextDone(false);
      if (!sharedImage) setImageDone(false);
      setIndex((i) => i + 1);
      log('next-segment');
      return;
    }
    leavingRef.current = true;
    setLeaving(true);
    log('continue');
    onContinue?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [play, busy, segDone, needsScroll, index, list.length, readyGuard, onContinue, sharedImage]);

  const tap = useTapGesture(handleTap, { enabled: play });

  const onKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleTap();
    }
  };

  useImperativeHandle(ref, () => ({ tap: handleTap, get ready() { return segDone; }, get index() { return index; } }));

  // 插圖揭示中才需要讓文字稍後開始；共用插圖翻頁後已在畫面上，文字立即開始
  const imageRevealing = segImage || (sharedImage && index === 0);
  const textDelay = startDelay + (imageRevealing ? HKV_MOTION.story.imageToTextDelay : 0);
  const showPrompt = play && segDone && !leaving;
  const promptText = needsScroll ? '向下滑動 ▾' : (lastPrompt && index === list.length - 1 ? lastPrompt : prompt);

  return (
    <div
      className={`hkv-story ${className}`}
      data-state={leaving ? 'leaving' : segDone ? 'ready' : 'revealing'}
      style={style}
      {...(activateOnClick ? { onClick: handleTap } : tap)}
    >
      <div
        className="hkv-story__tap"
        role="button"
        tabIndex={0}
        aria-label={segDone ? (promptText === HKV_MOTION.story.prompt ? '繼續' : promptText || '繼續') : '顯示全部文字'}
        onKeyDown={onKeyDown}
      />
      {title?.text && (
        <>
          <h1 className="hkv-story__title" style={stageBox(title.box)}>{title.text}</h1>
          <div className="hkv-story__ornament" aria-hidden="true" style={stageBox(title.ornamentBox)} />
        </>
      )}
      {sharedImage && (
        <OrganicInkImageReveal
          key="img-shared"
          ref={imgRef}
          className="hkv-story__illustration"
          src={illustration.src}
          alt={illustration.alt || ''}
          fit={illustration.fit || 'contain'}
          style={stageBox(illustration.box || illustrationBox)}
          play={play}
          delay={startDelay}
          onComplete={() => { setImageDone(true); log('image-complete'); }}
        />
      )}
      {segImage && (
        <OrganicInkImageReveal
          key={`img-${index}`}
          ref={imgRef}
          className="hkv-story__illustration"
          src={seg.illustration.src}
          alt={seg.illustration.alt || ''}
          fit={seg.illustration.fit || 'contain'}
          style={stageBox(seg.illustration.box || illustrationBox)}
          play={play}
          delay={startDelay}
          onComplete={() => { setImageDone(true); log('image-complete'); }}
        />
      )}
      {seg.caption && <div className="archive-caption">{seg.caption}</div>}
      <div
        ref={scrollRef}
        className={`hkv-story__scroll action-paragraph${needsScroll ? ' is-scrollable' : ''}`}
        data-hkv-scroll=""
        onScroll={updateScrollPrompt}
        style={stageBox(seg.textBox || textBox)}
      >
        <InkBleedText
          key={`text-${index}`}
          ref={inkRef}
          className="hkv-story__text"
          style={{ ...ORIGINAL_TEXT_STYLE, ...textStyle }}
          play={play}
          delay={textDelay}
          followScroll
          scrollRef={scrollRef}
          {...ink}
          onComplete={() => { setTextDone(true); log('text-complete'); }}
        >
          {seg.text}
        </InkBleedText>
      </div>
      {prompt && (
        <div
          className="hkv-story__prompt"
          data-visible={showPrompt ? 'true' : 'false'}
          data-scroll={needsScroll ? 'true' : 'false'}
          aria-hidden="true"
          style={{ ...stageBox(promptBox), color: (textStyle && textStyle.color) || ORIGINAL_TEXT_STYLE.color, ...promptStyle }}
        >
          <span className="hkv-story__rule" />
          <span className="hkv-story__prompt-text">{promptText}</span>
          <span className="hkv-story__rule" />
        </div>
      )}
      {pageMarks && list.length > 1 && (
        <div className="hkv-story__marks" aria-hidden="true" style={stageBox(pageMarks === true ? { x: 0, y: 1395, w: 900, h: 30 } : pageMarks)}>
          {list.map((_, i) => <span key={i} data-state={i < index ? 'read' : i === index ? 'current' : 'unread'} />)}
        </div>
      )}
    </div>
  );
});

export default StoryNarration;
