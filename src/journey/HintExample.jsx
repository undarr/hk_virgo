import PosterFaces from './PosterFaces';
import { artwork } from '../web/art';

// A practice "2" uses the same missing-strokes rule as the street puzzle.
// The two dark edges are given. The remaining five form the sample digit.
export default function HintExample({task,page}) {
  if (task===2 && page===1) return <svg className="hint-example" viewBox="0 0 320 106"
    role="img" aria-label="例子：保留深色點線，在空白處補上紅線，可看見數字二">
    <rect x="2" y="2" width="316" height="102" rx="10" fill="#f4d9a3" stroke="#b77b36" strokeWidth="3"/>
    <g fill="none" strokeWidth="5" strokeLinecap="round">
      {[60,216].map(x=><g key={x} transform={'translate('+x+' 13)'}>
        <path stroke="#693913" strokeDasharray="0.7 7" d="M0 0V39 M43 41V80"/>
        <path stroke={x===216?'#ac3115':'#bc9259'} strokeDasharray={x===216?'none':'0.7 7'} d="M0 0H43V40H0V80H43"/>
      </g>)}
      <path stroke="#8d5117" strokeWidth="3.5" d="M136 53H182 M170 42L182 53 170 64"/>
    </g>
  </svg>;
  if (task===4 && page===1) return <svg className="hint-example" viewBox="0 0 215 146"
    role="img" aria-label="圈出首張海報的兩個人物和左右並列的兩個 X">
    <image href={artwork('/40_2mag.png')} x="0" y="0" width="215" height="146" preserveAspectRatio="xMidYMid meet"/>
    <svg width="215" height="146" viewBox="0 0 1260 855"><PosterFaces/></svg>
    <g fill="none" stroke="#ffbc64" strokeWidth="1.8" transform="rotate(-5 38 75)">
      <ellipse cx="38" cy="74" rx="28" ry="41"/>
      <path d="M22 106Q39 110 56 106"/>
    </g>
  </svg>;
  return null;
}

export function PianoExample({src,alt}) {
  return <svg className="hint-piano" viewBox="0 0 337 239" role="img" aria-label={alt+'。圈出穿紅裙的小朋友和相應琴鍵。'}>
    <image href={src} width="337" height="239"/>
    <rect className="melody-ring" x="34" y="168" width="42" height="42" rx="10"/>
    <g fill="none" stroke="#aa3814" strokeWidth="3" strokeLinecap="round">
      <ellipse cx="242" cy="108" rx="20" ry="30" transform="rotate(6 242 108)"/>
      <ellipse cx="112" cy="191" rx="22" ry="35" transform="rotate(-7 112 191)"/>
      <path d="M133 170Q165 140 221 134" strokeDasharray="5 6"/>
      <path d="M211 128L222 134 215 143"/>
    </g>
  </svg>;
}
