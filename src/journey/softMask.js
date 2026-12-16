// Rasterise only the mask at preview resolution. WebKit can ignore the
// canvas filter property, so soften the alpha channel independently.
export function featherMask(canvas,radius) {
  const {width:w,height:h}=canvas;
  const context=canvas.getContext('2d');
  const image=context.getImageData(0,0,w,h);
  const data=image.data;
  const alpha=new Uint8ClampedArray(w*h);
  const scratch=new Uint8ClampedArray(w*h);
  for(let i=0;i<alpha.length;i++) alpha[i]=data[i*4+3];

  function pass(input,output,length,lines,stride,step,r) {
    const size=2*r+1;
    for(let line=0,base=0;line<lines;line++,base+=step) {
      let sum=0;
      for(let i=0;i<Math.min(length,r);i++)sum+=input[base+i*stride];
      for(let i=0;i<length;i++){
        if(i+r<length) sum+=input[base+(i+r)*stride];
        if(i>r) sum-=input[base+(i-r-1)*stride];
        output[base+i*stride]=sum/size;
      }
    }
  }
  for(const r of [Math.floor(radius),Math.round(radius),Math.floor(radius)]){
    if(!r) continue;
    pass(alpha,scratch,w,h,1,w,r);
    pass(scratch,alpha,h,w,w,1,r);
  }
  for(let i=0;i<alpha.length;i++)data[i*4+3]=alpha[i];
  context.putImageData(image,0,0);
}

export function shapeMask(w,h,scale,radius,trace) {
  const mask=document.createElement('canvas');
  mask.width=Math.ceil(w/scale);
  mask.height=Math.ceil(h/scale);
  const m=mask.getContext('2d',{willReadFrequently:true});
  m.scale(mask.width/w,mask.height/h);
  m.beginPath();
  trace(m);
  m.fill();
  featherMask(mask,radius);
  return mask;
}
