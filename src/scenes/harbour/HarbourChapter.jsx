import { storyArchive } from '../storyArchive';
import { StoryNarration } from '../../components/hkv';
import { paragraphs } from '../../components/hkv/storyText';
import { STORY_LAYOUT, STORY_TEXT_STYLE } from '../storyLayout';
import './chapter.css';

const title = { text: '大同新邨', ...STORY_LAYOUT.title };
const photo = { src: '/harbour/dock.webp', alt: '大同船塢正面的歷史重構畫面', fit: 'contain',
  box: { x: 103.5, y: 546, w: 693, h: 390 } };
const aerial = { src: '/harbour/aerial.webp', alt: '船塢和亞細亞火油庫的重構鳥瞰圖', fit: 'contain',
  box: { x: 133, y: 433, w: 635, h: 357 } };

export default function HarbourChapter({ player, story, busy, onContinue, page, onPage }) {
  const [lead, ...history] = paragraphs(story);
  if (player) return <Screening player={player} lead={lead} busy={busy} onContinue={onContinue}/>;
  const segments = history.map((text, i) => {
    const archive = storyArchive['after-5'][i];
    const illustration = i === history.length-1 ? aerial : null;
    return { text, archive, illustration, textBox: archive || illustration ? STORY_LAYOUT.textWithImage : STORY_LAYOUT.textOnly };
  });
  return <div className="harbour-page">
    <StoryNarration title={title} busy={busy} segments={segments} initialIndex={page} onSegmentChange={onPage}
      textStyle={STORY_TEXT_STYLE} promptBox={STORY_LAYOUT.prompt}
      lastPrompt="返回探索地圖" onContinue={onContinue} />
  </div>;
}

function Screening({ player, lead, busy, onContinue }) {
  // StoryNarration guards the final tap. Open and play in that same user
  // gesture, without a timer or a video request while the reader is here.
  function screen() {
    player.current.open({mode:'first', onExit:onContinue});
  }

  return (
    <div className="harbour-page">
      <StoryNarration className="harbour-gate" activateOnClick title={title} busy={busy}
        segments={[{ text: lead, textBox: { x: 82, y: 426, w: 736, h: 95 }, illustration: photo }]}
        textStyle={{ ...STORY_TEXT_STYLE, fontSize: '4.15cqw', textAlign: 'center' }}
        promptBox={STORY_LAYOUT.prompt} onContinue={screen} />
      <div className="harbour-caption"><strong>記住鏡頭走過的路。</strong>
        <span>稍後要把四格菲林依次接好。</span>
      </div>
    </div>
  );
}
