import StoryArchive from './StoryArchive';
import { forwardRef, useCallback, useEffect, useLayoutEffect, useImperativeHandle, useRef, useState } from 'react';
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
    initialIndex = 0,
    deferText = false,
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
  const [index, setIndex] = useState(Math.min(initialIndex,list.length-1));
  const [enteredThroughIris] = useState(deferText);
  const [textDone, setTextDone] = useState(false);
  const [imageDone, setImageDone] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [needsScroll, setNeedsScroll] = useState(false);
  const [hasOverflow, setHasOverflow] = useState(false);
  const readyAtRef = useRef(Infinity);
  const leavingRef = useRef(false);
  const inkRef = useRef(null);
  const imgRef = useRef(null);
  const scrollRef = useRef(null);
  const trackRef = useRef(null);
  const thumbRef = useRef(null);
  const evRef = useLatest(onEvent);
  const log = (type, detail) => evRef.current?.(type, { index, ...detail });

  const seg = list[Math.min(index, list.length - 1)];
  const sharedImage = !!illustration?.src;
  const segImage = !sharedImage && !!seg.illustration?.src;
  const hasImage = sharedImage || segImage || !!seg.archive;
  const segDone = textDone && (!hasImage || imageDone);

  const updateScrollPrompt = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const max = el.scrollHeight - el.clientHeight;
    setHasOverflow(max > 1);
    setNeedsScroll(max - Math.max(0, el.scrollTop) > 1);
    if (trackRef.current && thumbRef.current && max > 1) {
      const ratio = Math.max(0, Math.min(1, el.scrollTop / max));
      const travel = Math.max(0, trackRef.current.clientHeight - thumbRef.current.offsetHeight);
      thumbRef.current.style.transform = `translate(-50%, ${ratio * travel}px) rotate(45deg)`;
    }
  }, []);

  // Resolve overflow before the first paint. Ink completion must never
  // change text width, scroll position or the bottom mask.
  useLayoutEffect(() => {
    const el = scrollRef.current;
    updateScrollPrompt();
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(updateScrollPrompt);
    observer.observe(el);
    if (el.firstElementChild) observer.observe(el.firstElementChild);
    return () => observer.disconnect();
  }, [index, deferText, updateScrollPrompt]);

  useLayoutEffect(() => {
    setTextDone(false);
    if (!sharedImage) setImageDone(false);
    readyAtRef.current = Infinity;
    onSegmentChange?.(index);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  useEffect(() => {
    if (segDone) {
      readyAtRef.current = performance.now();
      log('segment-ready');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [segDone]);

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
    const reader = scrollRef.current;
    if (needsScroll || (reader && reader.scrollHeight - reader.clientHeight - reader.scrollTop > 1)) return;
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

  const tap = useTapGesture(handleTap, { enabled: play, activateOnClick });

  const onKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleTap();
    }
  };

  useImperativeHandle(ref, () => ({ tap: handleTap, get ready() { return segDone; }, get index() { return index; } }));

  // 插圖揭示中才需要讓文字稍後開始；共用插圖翻頁後已在畫面上，文字立即開始
  const imageRevealing = seg.archive || segImage || (sharedImage && index === 0);
  // The opening iris already covers the image lead-in. Defer glyph layout
  // until the blades stop, without adding another pause to the first page.
  const leadInElapsed = enteredThroughIris && index===initialIndex;
  const textDelay = startDelay + (imageRevealing && !leadInElapsed ? HKV_MOTION.story.imageToTextDelay : 0);
  const showPrompt = play && segDone && !leaving;
  const promptText = needsScroll ? '向下捲動閱讀 ▾' : (lastPrompt && index === list.length - 1 ? lastPrompt : prompt);

  return (
    <div
      className={`hkv-story ${className}`}
      data-state={leaving ? 'leaving' : segDone ? 'ready' : 'revealing'}
      style={style}
      {...tap}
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
          <h1 className="hkv-story__title" style={stageBox(title.box)}>{seg.heading ?? title.text}</h1>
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
        <figure className="story-figure" key={`figure-${index}`}>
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
        </figure>
      )}
      {seg.archive && <StoryArchive key={`archive-${index}`} photos={seg.archive} imageRef={imgRef}
        play={play} delay={startDelay} ready={imageDone && !deferText}
        onComplete={()=>{setImageDone(true);log('image-complete');}}/>}
      {!deferText && <div
        key={index}
        ref={scrollRef}
        tabIndex={needsScroll ? 0 : undefined}
        role={needsScroll ? 'region' : undefined}
        aria-label={needsScroll ? '故事下方還有內容，請捲動閱讀' : undefined}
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
          {...ink}
          onComplete={() => { setTextDone(true); log('text-complete'); }}
        >
          {Array.isArray(seg.text) ? seg.text.map((part,i)=>typeof part==='string' && part.includes('——')
            ? part.split(/(——)/).map((run,j)=>run==='——' ? <span className="hkv-dash" key={i+'-'+j}>{run}</span> : run)
            : part) : seg.text}
        </InkBleedText>
      </div>}
      {!deferText && (
        <div
          className="hkv-story__track"
          aria-hidden="true"
          data-visible={hasOverflow && textDone ? 'true' : 'false'}
          style={stageBox(seg.textBox || textBox)}
        >
          <span ref={trackRef} className="hkv-story__track-rail">
            <span ref={thumbRef} className="hkv-story__track-thumb" />
          </span>
        </div>
      )}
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
