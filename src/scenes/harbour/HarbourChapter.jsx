import { useRef, useState } from 'react';
import { StoryNarration } from '../../components/hkv';
import { paragraphs } from '../../components/hkv/storyText';
import { STORY_LAYOUT, STORY_TEXT_STYLE } from '../storyLayout';
import './chapter.css';

const title = { text: '大同新邨', ...STORY_LAYOUT.title };
const photo = { src: '/harbour/dock.webp', alt: '大同船塢正面的歷史重構畫面', fit: 'contain',
  box: { x: 103.5, y: 546, w: 693, h: 390 } };
const aerial = { src: '/harbour/aerial.webp', alt: '船塢和亞細亞火油庫的重構鳥瞰圖', fit: 'contain',
  box: { x: 133, y: 433, w: 635, h: 357 } };

export default function HarbourChapter({ player, story, busy, onContinue }) {
  const [page, setPage] = useState('gate');
  const gate = useRef(null);
  const [lead, ...history] = paragraphs(story);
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
          <StoryNarration className="harbour-gate" activateOnClick title={title} busy={busy}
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
