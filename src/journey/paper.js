import { shapeMask } from './softMask.js';

export function paintPaper(art,canvas,{showLocation=true}={}){
    const w=art.naturalWidth,h=art.naturalHeight;
    if(!w||!h)return;
    canvas.width=w;canvas.height=h;
    // Follow the torn edges of the source paper, including both leather
    // corners. Everything outside this outline shows the actual live map.
    const sx=w/426,sy=h/640,ctx=canvas.getContext('2d');
    const outline=[[16,172],[19,158],[28,152],[85,150],[90,155],[122,153],
      [143,156],[175,154],[199,154],[224,149],[245,152],[274,154],[309,159],
      [353,153],[392,154],[405,154],[410,163],[406,178],[409,198],[405,216],
      [406,244],[407,261],[401,289],[406,310],[403,329],[405,359],[411,360],
      [411,410],[406,425],[396,429],[330,429],[325,426],[269,424],[246,428],
      [219,434],[211,435],[193,430],[161,428],[130,426],[102,429],[75,422],
      [54,427],[26,430],[17,424],[18,405],[16,395],[20,375],[17,353],
      [20,319],[19,303],[25,296],[21,285],[23,263],[18,250],[22,219],[16,217]];
    ctx.beginPath();
    outline.forEach(([x,y])=>ctx.lineTo(x*sx,y*sy));
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(art,0,0);
    function featheredPatch(box,sample,shape,feather=4){
      const [x,y,width,height]=box,[u,v,sw,sh]=sample;
      const patch=document.createElement('canvas');patch.width=Math.ceil(width*sx);patch.height=Math.ceil(height*sy);
      const g=patch.getContext('2d');
      g.drawImage(art,u*sx,v*sy,sw*sx,sh*sy,0,0,patch.width,patch.height);
      const mask=shapeMask(patch.width,patch.height,sx,feather,m=>shape(m,sx,sy));
      g.globalCompositeOperation='destination-in';
      g.drawImage(mask,0,0,patch.width,patch.height);
      ctx.drawImage(patch,x*sx,y*sy);
      mask.width=patch.width=0;
    }
    featheredPatch([265,148,133,94],[239,251,126,90],(g,x,y)=>{
      [[8,43],[26,22],[62,10],[107,7],[122,15],[124,53],[121,75],[99,88],[45,86],[11,75]].forEach(([px,py],i)=>{
        if(i===0)g.moveTo(px*x,py*y);else g.lineTo(px*x,py*y);
      });g.closePath();
    });
    featheredPatch([48,162,66,59],[84,200,63,53],(g,x,y)=>{
      g.ellipse(38*x,26*y,20*x,22*y,0,0,Math.PI*2);
      g.moveTo(64*x,42*y);g.ellipse(31*x,42*y,30*x,8*y,0,0,Math.PI*2);
    });
    // Only the first card explains the blue dot. Continue the paper grain
    // across the entire halo and its rays on both button instructions.
    if(!showLocation){
      featheredPatch([25,245,118,128],[125,245,118,128],(g,x,y)=>{
        g.ellipse(59*x,64*y,45*x,52*y,0,0,Math.PI*2);
      },6);
    }
    // Match the worn lower edge beneath the prompt with a nearby fold.
    featheredPatch([184,389,58,55],[130,388,58,46],(g,x,y)=>{
      g.ellipse(29*x,33*y,20*x,24*y,0,0,Math.PI*2);
    });
  }
