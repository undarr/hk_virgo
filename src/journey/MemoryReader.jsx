import { useMemo, useState } from 'react';
import { INITIAL_TASKS } from '../web/district';
import { artwork } from '../web/art';
import { STORY_LAYOUT, STORY_TEXT_STYLE } from '../scenes/storyLayout';
import { memoryPages } from '../scenes/storyPages';
import StoryNarration from '../components/hkv/StoryNarration';
import FilmIcon from '../scenes/harbour/FilmIcon';

export default function MemoryReader({id,before,after,back,player}) {
  const title=id===9?'大角咀':INITIAL_TASKS[id].label;
  const pages=useMemo(()=>memoryPages(id,title,before,after),[id,title,before,after]);
  const [index,setIndex]=useState(0);
  const paper=id===5 ? '/harbour/paper.webp' : artwork('/alpha-v4-1/intro-bg.png');
  return <section className="scene-layer memory-reader" role="dialog" aria-modal="true" aria-label={title+'故事'}
    style={{backgroundImage:'url('+paper+')'}}>
    <StoryNarration key={index} activateOnClick title={{text:title,...STORY_LAYOUT.title}}
      segments={[pages[index]]} textStyle={STORY_TEXT_STYLE} promptBox={STORY_LAYOUT.prompt}
      promptStyle={{color:'#825b34'}} lastPrompt={index===pages.length-1?'輕按返回回憶集':undefined}
      onContinue={()=>index===pages.length-1 ? back() : setIndex(index+1)}/>
    <nav aria-label="重溫故事">
      <button type="button" onClick={back}>‹ 回憶集</button>
      {id===5 && <button type="button" aria-label="重溫大同船塢回憶"
        onClick={e=>player.current.open({mode:'album',origin:e.currentTarget})}><FilmIcon name="play"/>重溫影片</button>}
    </nav>
    <div className="memory-paging">
      <button type="button" disabled={!index} onClick={()=>setIndex(index-1)} aria-label="上一頁故事">‹</button>
      <span aria-live="polite">{index+1} / {pages.length}</span>
      <button type="button" disabled={index===pages.length-1} onClick={()=>setIndex(index+1)} aria-label="下一頁故事">›</button>
    </div>
  </section>;
}
