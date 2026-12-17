import { useState } from 'react';
import { DistrictPrint } from '../web/Landmarks';
import { Surrounds } from '../web/AtlasPrint';
import { GuidePaper, MapMenu } from './MapGuide';
import { Collection } from './Album';
import '../web/atlas.css';
import './recall-guide.css';

const lessons = {
  menu:['第一塊碎片已收藏','想重溫大角咀嘅故事？\n打開地圖右上角嘅選單，\n就會搵到「回憶集」。','請按亮起嘅選單'],
  album:['打開回憶集','每次解鎖新碎片，\n「回憶集」都會自動收藏。','請按亮起嘅「回憶集」'],
  piece:['重溫大角咀嘅故事','輕按已解鎖嘅碎片，\n就可以重溫嗰度嘅故事。','請按大角咀碎片'],
};

// Reuse the game's menu and collected pieces. Reading the centre fragment
// starts the normal post-compass story so it is only shown once.
export default function RecallGuide({ids,read}) {
  const [step,setStep]=useState('menu');
  return <section className="recall-guide" data-lesson={step} aria-label="回憶集教學">
    <div className="district-atlas" aria-hidden="true">
      <div className="atlas-paper"/>
      <Surrounds/>
      <DistrictPrint/>
    </div>
    {step==='piece' ? <Collection tutorial ids={ids} read={read}/> :
      <div className="map-guide" data-teaching="true" data-spotlight="true">
        <MapMenu teaching step={step==='menu' ? -1 : 1}
          onMenu={step==='menu' ? ()=>setStep('album') : undefined} open={()=>setStep('piece')}/>
      </div>}
    <GuidePaper key={step} step={step} lesson={lessons[step]}/>
  </section>;
}
