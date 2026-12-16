import { memo } from 'react';
import { box, engraving } from './atlas/texture';

const compass=[39,219,171,201];
const boat=[53,1224,157,155];
const sails='55,1321 77,1325 74,1289 91,1245 106,1264 116,1263 135,1238 132,1229 155,1226 161,1259 180,1278 198,1306 196,1330 207,1334 205,1351 188,1365 154,1373 126,1375 68,1357 53,1340';

export const Surrounds=memo(function Surrounds() {
  return <div className="atlas-life" aria-hidden="true">
    <div className="atlas-compass" style={box(...compass)}>
      <i className="atlas-etch" style={{...engraving(compass),clipPath:'polygon(0 3%,23% 0,31% 13%,63% 8%,80% 13%,79% 27%,100% 42%,100% 80%,78% 98%,31% 100%,0 81%)'}}/>
    </div>
    <div className="atlas-boat" style={box(...boat)}>
      <i className="atlas-etch" style={engraving(boat,sails)}/>
    </div>
    <svg className="atlas-gulls" viewBox="0 0 100 45">
      <path d="M2 23Q17 19 25 30Q32 17 47 19Q31 23 25 35Q14 24 2 23M54 10Q61 6 72 14Q79 5 91 6Q80 9 72 19Q63 11 54 10"/>
    </svg>
  </div>;
});

// Viewfinder exposure runs once per camera move, never on a GPS update.
export function Exposure() {
  return <div className="atlas-exposure" aria-hidden="true">
    <i/><b/>
  </div>;
}
