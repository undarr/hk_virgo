import { memo } from 'react';
import { box, engraving } from './atlas/texture';
import { nameWidth, width, height } from './atlas';

// Contours traced on the approved 941×1672 artwork. Nameplates, the player
// fix, station pins and light are separate live layers, never baked into a hit.
const cuts = {
  1:[[30,570,312,216],'32,679 45,625 69,591 114,570 151,576 176,603 176,630 192,608 205,598 221,611 212,637 239,625 276,644 286,665 326,680 340,708 316,736 286,742 271,765 234,775 134,776 104,784 54,779 33,746'],
  2:[[440,340,282,175],'441,471 465,434 490,411 498,385 516,360 541,361 551,378 596,371 610,350 641,342 665,353 679,387 668,429 686,430 713,471 718,503 669,514 636,508 536,508 498,513 448,490'],
  3:[[209,1131,389,181],'209,1275 237,1240 256,1225 323,1230 341,1195 366,1193 389,1204 395,1160 432,1132 481,1169 487,1221 534,1208 554,1217 556,1243 594,1269 596,1300 561,1311 512,1299 437,1297 428,1285 419,1273 406,1275 400,1294 351,1300 243,1309 212,1303'],
  4:[[644,524,271,201],'646,622 675,585 664,552 732,527 804,528 851,540 870,569 871,621 900,636 913,692 892,712 837,718 818,723 763,720 702,712 664,706 653,673'],
  5:[[85,832,340,221],'87,980 94,942 132,913 136,900 164,888 201,913 205,868 247,835 274,855 278,869 292,866 318,888 346,909 387,952 404,962 420,999 392,1011 384,1030 367,1020 356,1040 136,1042 98,1052 85,1020'],
  6:[[101,364,326,164],'102,509 134,499 146,445 188,465 211,483 213,433 241,414 244,396 264,396 269,373 295,366 356,403 384,441 392,477 412,481 424,506 407,523 358,523 303,519 225,521 188,527 105,526'],
  7:[[548,1009,340,174],'548,1133 565,1087 606,1051 670,1038 682,1012 702,1021 759,1010 842,1058 850,1076 881,1101 882,1146 854,1166 780,1177 709,1174 695,1178 618,1172 598,1156 567,1160'],
  8:[[449,626,230,242],'452,824 472,789 504,756 523,762 525,673 577,628 594,649 604,706 608,761 640,763 671,790 677,815 670,855 620,861 569,857 481,865 455,856'],
};
const prints = Object.fromEntries(Object.entries(cuts).map(([id,[rect,path]])=>[id,engraving(rect,path)]));
const sparks = [[11,70],[23,31],[37,15],[54,46],[66,25],[85,55],[92,82],[76,68]];

// The district is visible before the compass is solved. Mount only the
// engravings here, so there are no hidden stations to tap or tab through.
function printBox(station) {
  const {id,x,y,artWidth:w}=station;
  const [,,originalWidth,originalHeight]=cuts[id][0];
  const h=originalHeight*w/originalWidth;
  return [x-w/2,y-36-h,w,h];
}

// The replay lesson has no GPS feed. Its backdrop uses the original
// engraving positions without any station controls or simulated fixes.
const originalPrint=Object.keys(cuts).map(id=>({id}));
export const DistrictPrint=memo(function DistrictPrint({stations=originalPrint}) {
  return <div className="atlas-frontispiece" aria-hidden="true">
    {stations.map(s=>
      <i key={s.id} className="atlas-etch" style={{...box(...(stations===originalPrint ? cuts[s.id][0] : printBox(s))),...prints[s.id]}}/>)}
  </div>;
});

// Compact engraving in the street view leaves the actual streets visible.
// Keep it on the opposite side of the pin from an approaching player.
export function StreetArrival({station,dot,arriving,onPress}) {
  const {id,anchor:[x,y],label}=station;
  const [,,w,h]=cuts[id][0];
  const below=y<height*.28 || (dot[1]<y-28 && y<height*.72);
  return <button type="button" className="street-stamp" data-station-id={id} data-arriving={arriving}
      style={{left:100*x/width+'%',top:100*(y+(below?106:-106))/height+'%'}} onClick={onPress}>
    <i aria-hidden="true" className="atlas-etch" style={{...prints[id],height:Math.min(6.8,13*h/w)+'cqw',aspectRatio:w/h}}/>
    <span>{label}</span>
  </button>;
}

function Name({station,done,star}) {
  const marked=done||star;
  const w=nameWidth(station,marked);
  const rim=(k)=>'M'+(k+10)+' '+k+'H'+(w-k-10)+'l10 10V'+(53-k)+'l-10 10H'+(10+k)+'l-10-10V'+(10+k)+'Z';
  return <span className="atlas-name" style={{width:200*w/width+'cqw'}}>
    <svg viewBox={'0 0 '+w+' 63'} preserveAspectRatio="none" aria-hidden="true">
      <path d={rim(2)} fill="var(--plate)" stroke="#562808" strokeWidth="3"/>
      <path d={rim(6)} stroke="var(--trim)" fill="none" strokeWidth="2"/>
    </svg>
    {marked && <i>{done?'✓':'✦'}</i>}{station.label}
  </span>;
}

export const Landmark=memo(function Landmark({station,locked,lit,done,active,suggested,lift,choose,hover}) {
  const {id,label,x,y}=station;
  const [left,top,w,h]=printBox(station);
  const offset=(n,d)=>100*n/d+'%';
  const total=y+32-top;
  return <button type="button" className="atlas-sign" style={box(left,top,w,total)}
    data-lit={lit} data-dim={locked && !lit} data-active={active} data-done={done} data-station={id}
    tabIndex={locked?-1:0} aria-label={'預覽'+label}
    onPointerEnter={e=>{if(e.pointerType==='mouse')hover(id);}} onPointerLeave={()=>hover(null)}
    onFocus={e=>{if(e.target.matches(':focus-visible'))hover(id);}} onBlur={()=>hover(null)}
    onClick={()=>choose(station)}>
    <span className="atlas-print" aria-hidden="true" style={{height:offset(h,total)}}>
      <i className="atlas-etch" style={prints[id]}/>
      {(active||done) && <i className="atlas-etch atlas-ink" style={prints[id]}/>}
      {active && <>
        <span className="atlas-flare"/>
        <span className="atlas-flash" style={{maskImage:prints[id].maskImage}}/>
        <span className="atlas-sparks">{sparks.map(([a,b],i)=>
          <i key={i} style={{left:a+'%',top:b+'%',animationDelay:(-.31*i)+'s'}}/>)}</span>
      </>}
    </span>
    <span className="atlas-type" style={{left:offset(x-left,w),top:offset(y-top-lift,total)}}>
      <Name station={station} done={done} star={suggested}/>
    </span>
  </button>;
});
