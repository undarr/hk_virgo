import { Fragment, useState } from 'react';
import { InkArtwork } from '../alpha/HKVAlphaScene';
import { useReducedMotion } from '../components/hkv';
import { artwork } from '../web/art';

const rows = [
  [166,120,750,1090,[32,64,89]], [309,118,1990,2450,[40,67,90]],
  [447,94,3380,3830,[36,66]], [556,96,4660,5050,[40,65]],
];
const src = artwork('/1_5.png');

// Source coordinates from the approved 439 × 780 guide. Keep the same layers
// mounted when the ink settles, including when the player skips the entrance.
export default function GuideTwo({ next, back }) {
  const [skip, setSkip] = useState(false);
  const reduced = useReducedMotion();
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
    onClick={()=>setSkip(true)} style={{backgroundImage:'url('+artwork('/alpha-v4-1/intro-bg.png')+')'}}>
    {layer([100,71,245,84],250)}
    {rows.map(([y,h,delay,ink,breaks],i)=><Fragment key={y}>
      {layer([36,y,84,h],delay)}
      <InkArtwork src={src} xywh={[125,y,286,h]} crop breaks={breaks} delay={ink} duration={1850}
        lines={breaks.length+1} skipped={settled}/>
      {i<3 && layer([22,y+h+4,395,16],delay+1110)}
    </Fragment>)}
    {layer([22,9,60,55],150,'返回上一頁',back)}
    {layer([104,668,231,68],7000,'繼續遊戲',next)}
  </section>;
}
