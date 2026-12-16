import { Fragment, useRef, useState } from 'react';
import { InkArtwork } from '../alpha/HKVAlphaScene';
import { InkBleedText, useReducedMotion } from '../components/hkv';
import { artwork } from '../web/art';

const rows = [
  { y:166, h:120, delay:750, ink:1090, bodyY:206, title:'只可用眼觀察',
    text:'觀察是解謎的關鍵，但請只用眼、\n不動手。嚴禁破壞現場設施或擷取\n物品，以免影響後續玩家的體驗。' },
  { y:309, h:118, delay:1990, ink:2450, bodyY:352, title:'衣著與天氣',
    text:'實際部分需要戶外步行，\n建議穿著舒適的鞋子，\n並隨身攜帶雨具或防曬用品。' },
  { y:447, h:94, delay:3380, ink:3830, bodyY:488, title:'安全提示',
    text:'尋找線索時請留意路況與周遭車輛，\n安全永遠是遊戲的首要原則。' },
  { y:556, h:96, delay:4660, ink:5050, bodyY:599, title:'遊戲時限',
    text:'遊戲開始後，玩家有 14 天時間\n完成，逾期將無法再次進入。' },
];
const src = artwork('/1_5.png');

// Source coordinates from the approved 439 × 780 guide. Keep the same layers
// mounted when the ink settles, including when the player skips the entrance.
export default function GuideTwo({ next, back }) {
  const [skip, setSkip] = useState(false);
  const reduced = useReducedMotion();
  const paragraphs = useRef([]);
  const settled = skip || reduced;
  function layer([x,y,w,h], delay, label, action) {
    const style = {
      left:x/439*100+'%', top:y/780*100+'%', width:w/439*100+'%', height:h/780*100+'%',
      backgroundImage:'url('+src+')', backgroundSize:439/w*100+'% '+780/h*100+'%',
      backgroundPosition:x/(439-w)*100+'% '+y/(780-h)*100+'%',
      animationDelay: delay+'ms',
    };
    if (!action) return <div className="guide-layer" style={style} />;
    return <button type="button" className="guide-layer" aria-label={label} style={style}
      onClick={event => { event.stopPropagation(); action(); }} />;
  }
  return <section className="hkva-root guide-two" aria-label="遊戲指南 2/2" data-skip={settled}
    onClick={()=>{paragraphs.current.forEach(p=>p?.complete());setSkip(true);}} style={{backgroundImage:'url('+artwork('/alpha-v4-1/intro-bg.png')+')'}}>
    {layer([100,71,245,84],250)}
    {rows.map(({y,h,delay,ink,bodyY,title,text},i)=><Fragment key={y}>
      {layer([36,y,84,h],delay)}
      <InkArtwork src={src} xywh={[125,y,286,36]} crop delay={ink} duration={890} skipped={settled}/>
      <InkBleedText ref={el=>{paragraphs.current[i]=el;}} className="guide-body" role="group"
        aria-label={title} style={{top:bodyY/780*100+'%'}} delay={ink+480} lineDuration={880} lineStagger={480}>
        {text}
      </InkBleedText>
      {i<3 && layer([22,y+h+4,395,16],delay+1110)}
    </Fragment>)}
    {layer([22,9,60,55],150,'返回上一頁',back)}
    {layer([104,668,231,68],7000,'繼續遊戲',next)}
  </section>;
}
