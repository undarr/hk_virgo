import { artwork } from '../../web/art.js';
import { useCallback, useEffect, useRef, useState } from 'react';
import { StoryNarration, useReducedMotion } from '../../components/hkv';
import { paragraphs } from '../../components/hkv/storyText';
import { STORY_LAYOUT, STORY_TEXT_STYLE } from '../storyLayout';
import './chapter.css';

// The original illustration is a transparent, full-board overlay. Animate it
// around the centre of its final slot so it lands without a second image swap.
function FragmentReward({ previous, onSeat }) {
  const reduced = useReducedMotion();
  const board = useRef(null);
  const piece = useRef(null);
  const [ready, setReady] = useState(false);
  const [seated, setSeated] = useState(false);
  useEffect(() => {
    let cancelled = false;
    const decoded = Promise.allSettled([board.current.decode(), piece.current.decode()]);
    const start = () => { if (!cancelled) setReady(true); };
    decoded.then(start);
    const fallback = setTimeout(start, 1800);
    return () => { cancelled = true; clearTimeout(fallback); };
  }, []);
  useEffect(() => {
    if (!ready) return;
    const seat = setTimeout(() => setSeated(true), reduced ? 100 : 2690);
    const finish = setTimeout(onSeat, reduced ? 900 : 3590);
    return () => { clearTimeout(seat); clearTimeout(finish); };
  }, [ready, reduced, onSeat]);
  return (
    <div className="harbour-reward" data-ready={ready} data-reduced={reduced}>
      <div className="harbour-board">
        <img ref={board} src="/harbour/collection.webp" alt="記憶碎片收藏" />
        {previous.map(id => <img key={id} src={artwork(`/puz${id}.png`)} alt="" />)}
        <span>{previous.length + Number(seated)}</span>
      </div>
      <img ref={piece} className="harbour-piece" src="/harbour/piece.webp" alt="大同新邨" />
      <p role="status">已獲得記憶碎片</p>
    </div>
  );
}

const title = { text: '大同新邨', ...STORY_LAYOUT.title };
const photo = { src: '/harbour/dock.webp', alt: '大同船塢正面的歷史重構畫面', fit: 'contain',
  box: { x: 103.5, y: 546, w: 693, h: 390 } };
const aerial = { src: '/harbour/aerial.webp', alt: '船塢和亞細亞火油庫的重構鳥瞰圖', fit: 'contain',
  box: { x: 133, y: 433, w: 635, h: 357 } };

export default function HarbourChapter({ player, story, previous, busy, onContinue }) {
  const [page, setPage] = useState('reward');
  const gate = useRef(null);
  const [lead, ...history] = paragraphs(story);
  const finishReward = useCallback(() => setPage('gate'), []);
  if (page === 'reward') {
    return <FragmentReward previous={previous} onSeat={finishReward} />;
  }

  const segments = history.map((text, i) => i === history.length - 1
    ? { text, textBox: STORY_LAYOUT.textWithImage, illustration: aerial }
    : { text, textBox: STORY_LAYOUT.textOnly });

  function screen() {
    const origin = gate.current.querySelector('.hkv-story__illustration');
    player.current.open(origin, () => setPage('history'));
  }

  return (
    <div className="harbour-page" key={page} ref={gate}>
      {page === 'gate' ? (
        <>
          <StoryNarration className="harbour-gate" title={title} busy={busy}
            segments={[{ text: lead, textBox: { x: 82, y: 426, w: 736, h: 95 }, illustration: photo }]}
            textStyle={{ ...STORY_TEXT_STYLE, fontSize: '4.15cqw', textAlign: 'center' }}
            prompt="繼續閱讀" promptBox={STORY_LAYOUT.prompt} readyGuard={0} onContinue={screen} />
          <div className="harbour-caption"><strong>大同船塢</strong>
            <span>約 1949 年　·　歷史重構影片　·　1 分鐘</span>
          </div>
        </>
      ) : (
        <StoryNarration title={title} busy={busy} segments={segments}
          textStyle={STORY_TEXT_STYLE} promptBox={STORY_LAYOUT.prompt}
          lastPrompt="返回探索地圖" onContinue={onContinue} />
      )}
    </div>
  );
}
