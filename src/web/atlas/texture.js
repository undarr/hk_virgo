import { width, height } from '../atlas.js';

// One shared texture, drawn at native aspect ratio through independently
// clipped windows. Only the requested engraving is painted by each element.
export function box(x, y, w, h) {
  return {
    left:100*x/width+'%', top:100*y/height+'%',
    width:100*w/width+'%', height:100*h/height+'%',
  };
}

export function engraving([x,y,w,h], outline) {
  const style = {
    backgroundSize: (100*width/w)+'% '+(100*height/h)+'%',
    backgroundPosition: (100*x/(width-w))+'% '+(100*y/(height-h))+'%',
  };
  if (outline) {
    // Feather only the cut edge. The mask is shared across prints and
    // never recalculated for a zoom, a location fix or a pulse frame.
    const mask='<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+[x,y,w,h].join(' ')+
      '" preserveAspectRatio="none"><filter id="edge"><feGaussianBlur stdDeviation="5"/></filter>'+
      '<polygon filter="url(#edge)" fill="white" points="'+outline+'"/>'+
      '</svg>';
    style.maskImage='url("data:image/svg+xml,'+encodeURIComponent(mask)+'")';
    style.maskSize='100% 100%';
  }
  return style;
}

