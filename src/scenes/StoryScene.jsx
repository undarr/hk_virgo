import { artwork } from '../web/art.js';
import StoryNarration from '../components/hkv/StoryNarration.jsx';
import { autoGroups, pagesOf } from '../components/hkv/storyText';
import { STORY_LAYOUT, STORY_TEXT_STYLE } from './storyLayout';
import { storyArchive } from './storyArchive';

const illustrations = {
  'before-0': Array.from({length:8}, (_, i) => '/journey/opening-' + (i+1) + '.webp'),
  'after-2': ['/journey/after2.webp'],
};

// Keep established page breaks when adding an archive to an existing story.
const pageGroups = {
  'before-0': [1,1,1,1,2,1,1,1],
  'before-9': [1,2],
  'before-4': [1,1],
  'after-4': [4],
  'after-8': [2,1],
};

export default function StoryScene({ scene, ctx }) {
  const text = scene.story || scene.divs[2].div.props.children;
  const before = Object.keys(ctx.beforediv).find(k => ctx.beforediv[k] === text);
  const id = before ?? Object.keys(ctx.afterdiv).find(k => ctx.afterdiv[k] === text);
  const key = (before === undefined ? 'after-' : 'before-') + id;
  const title = id === '0' ? '回憶解碼師' : id === '9' ? '大角咀' : ctx.tasks[id]?.label;
  const art = illustrations[key] || [];
  const storyOnly = key==='before-6';
  const groups = pageGroups[key] ?? autoGroups(text,{budget:208,firstBudget:art.length || ['before-1','before-2','before-3'].includes(key) ? 106 : 208});
  const segments = pagesOf(text,groups).map((page,i)=>{
    const src = art[i];
    const archive = storyArchive[key]?.[i];
    return {
      heading: key==='before-9' && i===0 ? '「咀」的由來' : undefined,
      text:page, archive,
      textBox: src || archive ? STORY_LAYOUT.textWithImage : STORY_LAYOUT.textOnly,
      illustration:src && {src,alt:title+'插畫',fit:'contain',box:STORY_LAYOUT.illus},
    };
  });
  const paper = key === 'before-5' ? '/harbour/paper.webp' : artwork('/alpha-v4-1/intro-bg.png');
  return <>
    <div className="scene-layer" style={{backgroundImage:'url('+paper+')'}} />
    <StoryNarration busy={ctx.busy} deferText={ctx.irisOpening} title={{text:title,...STORY_LAYOUT.title}}
      activateOnClick
      initialIndex={ctx.page ?? (scene.resumePuzzle ? segments.length-1 : 0)}
      onSegmentChange={ctx.onPage}
      lastPrompt={storyOnly ? '輕按領取記憶碎片' : scene.resumePuzzle ? '輕按返回謎題' : undefined}
      segments={segments} textStyle={STORY_TEXT_STYLE} promptBox={STORY_LAYOUT.prompt}
      promptStyle={{color:'#825b34'}} pageMarks={STORY_LAYOUT.marks}
      onContinue={()=>ctx.act(scene.next || scene.divs[1].func)} />
  </>;
}
