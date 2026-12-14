const starMotion={start:390,interval:300,duration:400,pause:500};
const afterStarsFor=count=>starMotion.start+(count-1)*starMotion.interval+starMotion.duration+starMotion.pause;
const difficultyStars={
  41:{ centers:[158,183,207,231,256], y:185 },
  71:{ centers:[193,211], y:184 },
  81:{ centers:[181,202,223], y:175 },
  21:{centers:[176,194,211,229],y:170},
  22:{centers:[176,196,215,234],y:207},
  31:{centers:[183,209,232],y:171}
};
function starLayers(img,id){
  const layout=difficultyStars[id];
  if(!layout)return [];
  const xScale=img.naturalWidth/354,yScale=img.naturalHeight/630;
  const width=Math.ceil((id===41?23:18)*xScale),height=Math.ceil((id===41?23:19)*yScale);
  return layout.centers.map((center,index)=>{
    const x=center*xScale,y=layout.y*yScale;
    const sprite=document.createElement('canvas');sprite.width=width;sprite.height=height;
    const stamp=sprite.getContext('2d',{willReadFrequently:true});
    stamp.drawImage(img,Math.round(x-width/2),Math.round(y-height/2),width,height,0,0,width,height);
    const pixels=stamp.getImageData(0,0,width,height);
    for(let i=0;i<pixels.data.length;i+=4){
      // Lift the warm highlights of each original star without carrying its dark background.
      const opacity=Math.max(0,Math.min(1,(pixels.data[i+1]-78)/70));
      pixels.data[i+3]=Math.round(pixels.data[i+3]*opacity);
    }
    stamp.putImageData(pixels,0,0);
    const clean=document.createElement('canvas');
    clean.width=Math.ceil(width*1.36);clean.height=Math.ceil(height*1.2);
    const fill=clean.getContext('2d');
    fill.drawImage(img,Math.round(x-clean.width/2),Math.round(y+10*yScale),clean.width,
      Math.ceil(5*yScale),0,0,clean.width,clean.height);
    const edge=fill.createRadialGradient(clean.width/2,clean.height/2,width*.4,
      clean.width/2,clean.height/2,clean.width/2);
    edge.addColorStop(0,'#000');edge.addColorStop(.63,'#000');edge.addColorStop(1,'transparent');
    fill.globalCompositeOperation='destination-in';fill.fillStyle=edge;fill.fillRect(0,0,clean.width,clean.height);
    return {sprite,clean,x,y,width,height,delay:starMotion.start+index*starMotion.interval};
  });
}
function renderDifficultyStars(g,stars,elapsed){
  const live=[];
  for(const star of stars){
    const {clean,x,y,delay}=star;
    const progress=Math.max(0,Math.min(1,(elapsed-delay)/starMotion.duration));
    if(progress===1)continue;
    const restore=Math.max(0,(progress-.9)/.1);
    g.globalAlpha=1-restore;
    g.drawImage(clean,x-clean.width/2,y-clean.height/2);
    if(progress>0)live.push({star,progress,restore});
  }
  for(const {star:{sprite,x,y,width,height},progress,restore} of live){
    const peak=.24;
    const scale=progress<peak
      ? 1.13+.82*(1-(1-progress/peak)**3)
      : 1+.95*(1-Math.min(1,(progress-peak)/(.84-peak)))**2.4;
    const flash=Math.sin(Math.PI*Math.min(1,progress*1.13));
    const radius=width*.64*scale;
    const halo=g.createRadialGradient(x,y,0,x,y,radius);
    halo.addColorStop(0,'rgba(255,224,136,'+(.45*flash)+')');
    halo.addColorStop(1,'rgba(255,166,51,0)');
    g.globalAlpha=1-restore;g.fillStyle=halo;g.fillRect(x-radius,y-radius,radius*2,radius*2);
    g.globalAlpha=Math.min(1,progress*9)*(1-restore);
    g.drawImage(sprite,x-width*scale/2,y-height*scale/2,width*scale,height*scale);
  }
  g.globalAlpha=1;
}

// Puzzle frames are exported as single images. Reveal the prompt first,
// compositing the original gold stars on top, then fade the whole lower card.
export function revealPuzzle(canvas, id, img, ready, signal) {
  const stars = starLayers(img,id);
  const delay = stars.length ? afterStarsFor(stars.length) : 520;
  const {naturalWidth:w,naturalHeight:h} = img;
  canvas.width=w; canvas.height=h;
  const g=canvas.getContext('2d');
  const end = {11:154,21:194,22:231,31:196,41:205,71:208,81:201,91:196}[id];
  const y=Math.round(61*h/630), bottom=Math.round(end*h/630);
  const start=performance.now();
  function frame(now){
    if(signal.aborted)return;
    const elapsed=now-start;
    g.globalAlpha=1;
    g.fillStyle='#1c130b';
    g.fillRect(0,0,w,h);
    g.globalAlpha=Math.min(1,elapsed/290);
    g.drawImage(img,0,y,w,bottom-y,0,y,w,bottom-y);
    if(stars.length)renderDifficultyStars(g,stars,elapsed);
    if(elapsed>=delay){
      const p=Math.min(1,(elapsed-delay)/260);
      g.globalAlpha=p;
      g.drawImage(img,0,0);
      if(p===1){ready();return;}
    }
    requestAnimationFrame(frame);
  }
  frame(start);
}
