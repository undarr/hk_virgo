import { autoGroups, pagesOf, paragraphs } from '../components/hkv/storyText';
import { STORY_LAYOUT } from './storyLayout';
import { storyArchive } from './storyArchive';

const archiveText = {fontSize:'clamp(16px, 4.93cqw, 27px)', lineHeight:1.85};
function readingLayout(archive,illustration) {
  if (archive) return {textBox:STORY_LAYOUT.textWithArchive,textStyle:archiveText};
  return {textBox:illustration ? STORY_LAYOUT.textWithImage : STORY_LAYOUT.textOnly};
}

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

export function storyPages(key, text, title) {
  const art = illustrations[key] || [];
  const groups = pageGroups[key] ?? autoGroups(text,{budget:208,firstBudget:art.length || ['before-1','before-2','before-3'].includes(key) ? 106 : 208});
  return pagesOf(text,groups).map((page,i)=>{
    const src = art[i];
    const archive = storyArchive[key]?.[i];
    return {
      heading: key==='before-9' && i===0 ? '「咀」的由來' : undefined,
      text:page, archive, ...readingLayout(archive,src),
      illustration:src && {src,alt:title+'插畫',fit:'contain',box:STORY_LAYOUT.illus},
    };
  });
}

const aerial = { src: '/harbour/aerial.webp', alt: '船塢和亞細亞火油庫的重構鳥瞰圖', fit: 'contain',
  box: { x: 133, y: 433, w: 635, h: 357 } };

export function harbourHistory(history) {
  return history.map((text, i) => {
    const archive = storyArchive['after-5'][i];
    const illustration = i === history.length-1 ? aerial : null;
    return { text, archive, illustration, ...readingLayout(archive,illustration) };
  });
}

// Replay uses only the published story pages. It never mounts a puzzle,
// the reward sequence or the original callbacks that change progress.
export function memoryPages(id,title,before,after) {
  const opening=storyPages('before-'+id,before,title);
  if (id!==5) return [...opening,...storyPages('after-'+id,after,title)];
  const [lead,...history]=paragraphs(after);
  return [...opening,{text:lead,textBox:STORY_LAYOUT.textOnly},...harbourHistory(history)];
}
