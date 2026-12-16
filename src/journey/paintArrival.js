import { shapeMask } from './softMask.js';

// Six original layers. Keep the composited canvas mounted on the last frame.
const journeys={
  9:{contours:[[[10,101],[26,88],[79,81],[164,73],[259,67],[322,78],[349,106],[360,305],[343,330],[305,339],[74,346],[29,336],[16,324]],[[20,355],[27,343],[75,343],[169,344],[238,344],[327,342],[341,351],[350,389],[349,552],[343,573],[328,583],[41,585],[25,570],[17,534]]],
    pieces:[[7,62,355,287],[16,339,337,250],[149,317,67,64],[80,385,204,32],[78,420,208,74],[78,496,212,65]]},
  1:{contours:[[[9,121],[22,102],[64,85],[139,74],[233,64],[301,70],[335,87],[351,170],[359,274],[340,301],[281,309],[213,313],[135,322],[59,325],[25,316]],[[22,343],[31,331],[72,331],[246,329],[315,334],[339,344],[345,370],[345,544],[337,568],[320,576],[39,577],[26,566],[18,543]]],
    pieces:[[6,60,355,269],[17,326,332,255],[148,309,69,61],[110,378,151,26],[83,407,204,51],[74,475,215,69]]},
  2:{contours:[[[10,108],[27,95],[80,84],[166,77],[256,71],[313,72],[338,93],[353,275],[349,306],[324,323],[261,328],[99,328],[39,323],[18,308]],[[21,342],[35,325],[97,327],[242,327],[323,327],[336,336],[344,358],[348,547],[342,573],[325,585],[43,587],[27,578],[23,548]]],
    pieces:[[7,68,351,265],[18,323,333,268],[149,306,67,63],[109,371,152,46],[50,418,266,62],[78,484,211,68]]},
  3:{contours:[[[9,107],[31,90],[123,81],[236,69],[310,68],[338,91],[357,276],[348,304],[319,319],[253,326],[68,328],[31,322],[18,305]],[[20,347],[31,327],[93,327],[243,328],[322,326],[340,339],[344,374],[346,554],[338,576],[322,586],[40,585],[26,571],[21,535]]],
    pieces:[[6,63,356,267],[17,324,332,264],[148,307,69,63],[108,368,151,44],[92,414,185,66],[77,483,212,68]]}
};

// Additional arrival cards reuse the same paper and seal, with their own
// registration marks. Bounds are in preview units (366 x 650).
for (const task of [4,5,6,7,8]) {
  const pieces = journeys[3].pieces.slice();
  pieces[4] = [60,412,246,65];
  if (task === 4) {
    pieces[2] = [148,315,69,63];
    pieces[3] = [106,376,154,43];
    pieces[4] = [80,425,206,61];
    pieces[5] = [77,491,212,68];
  }
  journeys[task] = {contours:journeys[3].contours, pieces};
}
export const nextBox = id => journeys[id].pieces[5];
export function paintArrival(canvas,task,source,paper,signal,finished,onReady){
  const item = journeys[task] || journeys[3];
  const width=source.naturalWidth,height=source.naturalHeight;
  canvas.width=width;canvas.height=height;canvas.className='arrival-base';
  const ctx=canvas.getContext('2d');

  const sx=width/366,sy=height/650;
  const pixelBox=([x,y,w,h])=>[Math.round(x*sx),Math.round(y*sy),Math.round(w*sx),Math.round(h*sy)];
  const artBoxes=item.pieces.map(pixelBox);
  // Leave room for the live button even when restoring the last postcard frame.
  const [ctaX,ctaY,ctaW,ctaH]=artBoxes[5];
  function restoreCard(){
    ctx.save();
    ctx.beginPath();
    ctx.rect(0,0,width,height);
    // Leave the torn paper visible through the transparent corners.
    ctx.roundRect(ctaX+.027*ctaW,ctaY+.065*ctaH,.946*ctaW,.809*ctaH,.14*ctaH);
    ctx.clip('evenodd');
    ctx.drawImage(source,0,0);
    ctx.restore();
  }
  if (finished.current) {
    ctx.drawImage(paper,paper.naturalWidth*.33,paper.naturalHeight*.62,
      paper.naturalWidth*.34,paper.naturalHeight*.09,ctaX,ctaY,ctaW,ctaH);
    restoreCard();
    onReady();
    return;
  }

  // Free the offscreen bitmaps immediately on iOS, including interrupted visits.
  const surfaces=[];
  function dispose(){
    signal.removeEventListener('abort',dispose);
    for (const c of surfaces) c.width=0;
    surfaces.length=0;
  }
  signal.addEventListener('abort',dispose,{once:true});
  function surface(w,h){
    const c=document.createElement('canvas');c.width=w;c.height=h;surfaces.push(c);return c;
  }
  function artwork(box,readback=false){
    const [x,y,w,h]=box,c=surface(w,h);
    c.getContext('2d',{willReadFrequently:readback}).drawImage(source,x,y,w,h,0,0,w,h);
    return c;
  }
  function applyShape(c,shape,radius=1.5) {
    const g=c.getContext('2d');
    const mask=shapeMask(c.width,c.height,sx,radius,shape);
    g.save();
    g.globalCompositeOperation='destination-in';
    g.drawImage(mask,0,0,c.width,c.height);
    g.restore();
    mask.width=0;
  }
  function cardEdge(card,index) {
    const [x,y]=artBoxes[index];
    applyShape(card,m=>{
      item.contours[index].forEach(([px,py])=>m.lineTo(px*sx-x,py*sy-y));
      m.closePath();
    });
  }
  const [badgeX,badgeY,badgeW,badgeH]=artBoxes[2];
  const badge=(g,x,y)=>g.ellipse(badgeX+badgeW/2-x,badgeY+badgeH/2-y,badgeW*.46,badgeH*.46,0,0,Math.PI*2);
  const postcard=artwork(artBoxes[0]);
  const [postX,postY]=artBoxes[0];
  const cleanEdge=surface(badgeW,badgeH);
  cleanEdge.getContext('2d').drawImage(source,badgeX+badgeW+5*sx,badgeY,badgeW,badgeH,0,0,badgeW,badgeH);
  applyShape(cleanEdge,g=>g.ellipse(badgeW/2,badgeH/2,badgeW*.51,badgeH*.51,0,0,Math.PI*2));
  postcard.getContext('2d').drawImage(cleanEdge,badgeX-postX,badgeY-postY);
  cardEdge(postcard,0);
  const note=artwork(artBoxes[1]);
  const [nx,ny]=artBoxes[1];
  const noteContext=note.getContext('2d');
  const patch=[24,294,318,294];
  const [px,py,pw,ph]=pixelBox(patch);
  const blank=surface(pw,ph);
  const blankContext=blank.getContext('2d');
  blankContext.drawImage(paper,paper.naturalWidth*.21,paper.naturalHeight*.34,
    paper.naturalWidth*.58,paper.naturalHeight*.40,0,0,pw,ph);
  blankContext.fillStyle='#a65e2240';blankContext.fillRect(0,0,pw,ph);
  const [statusX,statusY,statusW]=artBoxes[3];
  const [titleX,,titleW]=artBoxes[4];
  // Use one continuous vellum wash until the ink and button appear.
  // Separate label-shaped patches leave seams where the masks meet.
  applyShape(blank,m=>{
    m.roundRect(Math.min(statusX,titleX,ctaX)-px-12*sx,statusY-py-19*sy,
      Math.max(statusX+statusW,titleX+titleW,ctaX+ctaW)-Math.min(statusX,titleX,ctaX)+24*sx,
      ctaY+ctaH-statusY+31*sy,24*sx);
    m.moveTo(badgeX+badgeW*1.18-px,badgeY+badgeH/2-py);
    m.ellipse(badgeX+badgeW/2-px,badgeY+badgeH/2-py,badgeW*.68,badgeH*.68,0,0,Math.PI*2);
  },6);
  noteContext.drawImage(blank,px-nx,py-ny);
  cardEdge(note,1);
  const seal=artwork(artBoxes[2]);
  applyShape(seal,g=>badge(g,badgeX,badgeY));
  function extractInk(box){
    const c=artwork(box,true),g=c.getContext('2d');
    const ink=g.getImageData(0,0,c.width,c.height);
    for(let p=0;p<ink.data.length;p+=4){
      const v=.67*ink.data[p]+.33*ink.data[p+1];
      const alpha=Math.max(0,Math.min(1,(205-v)/75));
      ink.data[p+3]=Math.round(ink.data[p+3]*alpha);
    }
    g.putImageData(ink,0,0);
    return c;
  }
  const status=extractInk(artBoxes[3]),title=extractInk(artBoxes[4]);
  const wood=artwork(pixelBox([98,27,154,38]));
  const mirror=surface(2*wood.width,2*wood.height);
  const mirrorContext=mirror.getContext('2d');
  for(let v=0;v<2;v++)for(let h=0;h<2;h++){
    mirrorContext.save();mirrorContext.translate((h?2:0)*wood.width,(v?2:0)*wood.height);
    mirrorContext.scale(h?-1:1,v?-1:1);mirrorContext.drawImage(wood,0,0);mirrorContext.restore();
  }
  const backdrop=surface(width,height),back=backdrop.getContext('2d');
  back.fillStyle=back.createPattern(mirror,'repeat');back.fillRect(0,0,width,height);
  const shading=back.createRadialGradient(width*.46,height*.30,width*.08,width*.5,height*.5,height*.72);
  shading.addColorStop(0,'#160b0430');shading.addColorStop(1,'#160b04cc');back.fillStyle=shading;back.fillRect(0,0,width,height);
  const hardware=artwork([0,0,width,height]),hardwareContext=hardware.getContext('2d');
  const ends=hardwareContext.createLinearGradient(0,0,0,height);
  ends.addColorStop(0,'#000');ends.addColorStop(.06,'#000');ends.addColorStop(.108,'transparent');
  ends.addColorStop(.914,'transparent');ends.addColorStop(.951,'#000');ends.addColorStop(1,'#000');
  hardwareContext.globalCompositeOperation='destination-in';hardwareContext.fillStyle=ends;hardwareContext.fillRect(0,0,width,height);
  back.drawImage(hardware,0,0);
  const layers=[
    [postcard,120,620,13,.98],
    [note,480,560,11,.985],
    [seal,755,510,17,.79],
    [status,945,670,0,1],
    [title,1170,760,0,1],
  ];
  const duration=2170; // Keep the final paper reveal in sync with the button.
  const start=performance.now();
  const ease=t=>1-(1-t)**3;
  const clamp=t=>Math.max(0,Math.min(1,t));
  function inkReveal(piece){
    const {width:w,height:h}=piece;
    const original=piece.getContext('2d').getImageData(0,0,w,h).data;
    const output=surface(w,h),ink=output.getContext('2d');
    const frame=ink.createImageData(w,h);
    frame.data.set(original);
    const frontier=new Float32Array(w*h);
    for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){
      frontier[i]=x/w+.055*Math.sin(y*.062+x*.036)+.026*Math.cos(y*.27-x*.05)+.095*y/h;
    }
    return progress=>{
      if(progress>=1)return piece;
      for(let i=0;i<frontier.length;i++){
        const p=i*4+3;
        frame.data[p]=Math.round(original[p]*clamp((progress*1.47-.14-frontier[i])/.13));
      }
      ink.putImageData(frame,0,0);
      return output;
    };
  }
  const revealStatus=inkReveal(status),revealTitle=inkReveal(title);
  function stampGlow(elapsed,x,y,w,h){
    const t=clamp((elapsed-1100)/530);
    if(t===0||t===1)return;
    const strength=Math.sin(Math.PI*t);
    const cx=x+w/2,cy=y+h/2,r=w*(.56+t*.12);
    const glow=ctx.createRadialGradient(cx,cy,w*.15,cx,cy,r);
    glow.addColorStop(0,'rgba(255,222,145,'+(.36*strength)+')');
    glow.addColorStop(.57,'rgba(255,180,66,'+(.20*strength)+')');
    glow.addColorStop(1,'rgba(255,180,66,0)');
    ctx.fillStyle=glow;ctx.fillRect(cx-r,cy-r,r*2,r*2);
  }
  function frame(now){
    if(signal.aborted)return;
    const done=finished.current||now-start>=duration;
    const elapsed=done?duration:now-start;
    ctx.drawImage(backdrop,0,0);
    layers.forEach(([piece,delay,length,offset,initial],i)=>{
      if (!piece) return;
      const progress=clamp((elapsed-delay)/length);
      if(progress===0)return;
      const t=ease(progress);
      const [x,y,w,h]=artBoxes[i];
      if(i===3||i===4){
        ctx.drawImage((i===3?revealStatus:revealTitle)(progress),x,y);
        return;
      }
      const scale=initial+(1-initial)*t;
      const slide=offset*sy*(1-t);
      if(i===2)stampGlow(elapsed,x,y+slide,w,h);
      ctx.globalAlpha=t;
      ctx.drawImage(piece,x+w*(1-scale)/2,y+h*(1-scale)/2+slide,w*scale,h*scale);
      ctx.globalAlpha=1;
    });
    // The last part of the brass glint also restores the original grain.
    // Both layers are registered at 1:1 here, including the torn edges.
    const settle=clamp((elapsed-1780)/(duration-1780));
    if(settle>0){
      ctx.globalAlpha=settle*settle*(3-2*settle);
      restoreCard();
      ctx.globalAlpha=1;
    }
    if(done){dispose();onReady();return;}
    requestAnimationFrame(frame);
  }
  frame(start);
}
