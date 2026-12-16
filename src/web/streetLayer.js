import L from 'leaflet';
import chart from './atlas/streets.json';
import source from './atlas/streets.json?url';

// Local cartography in Web Mercator pixels, relative to the district at z19.
// Only the background uses this data. Leaflet projects the real GPS fix,
// the game boundary and each station separately, without rounding or snapping.
export const streetBounds = chart.bounds;
const [west,north] = chart.origin;
const tileSize = 512;
const attribution = '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a> · ' +
  '<a download="hkvirgo-streets.json" aria-label="下載街道資料（ODbL）" href="'+source+'">ODbL</a>';
const roads = [
  ['lane',4], ['street',9], ['road',12], ['main',15], ['express',17],
];

function drawSheet(ctx,{x,y,z}) {
  const scale = 2 ** (z-19);
  const left = x*tileSize - west*scale;
  const top = y*tileSize - north*scale;
  const visible = (x1,y1,x2,y2,pad) =>
    x2*scale>=left-pad && x1*scale<=left+tileSize+pad &&
    y2*scale>=top-pad && y1*scale<=top+tileSize+pad;
  const width = (n) => Math.max(1.5,n*(scale*4)**.68);
  const layers = {};
  function paint(key,fill,stroke,size) {
    if (!layers[key]) {
      const data = chart.layers[key].filter(([a,b,c,d])=>visible(a,b,c,d,32));
      layers[key] = new Path2D(data.map(row=>row[4]).join(''));
    }
    if (fill) {
      ctx.fillStyle=fill;
      ctx.fill(layers[key],key==='water' ? 'evenodd' : 'nonzero');
    }
    if (stroke) {
      ctx.lineWidth=size/scale;
      ctx.strokeStyle=stroke;
      ctx.stroke(layers[key]);
    }
  }

  ctx.save();
  ctx.translate(-left,-top);
  ctx.scale(scale,scale);
  ctx.lineCap='round';
  ctx.lineJoin='round';
  paint('water','#9cbab3','#6d8881',1.1);
  paint('block','#e7c18b','#b1824b80',.75);
  paint('park','#a7b477','#81894e',.8);
  if (z>=16) paint('building','#ce9e63','#93622d9c',.8);
  if (z>=17) {
    ctx.setLineDash([2/scale,2/scale]);
    paint('path',null,'#926333a3',1);
    ctx.setLineDash([]);
  }
  const ways=z<16 ? roads.slice(1) : roads;
  for (const [key,n] of ways) paint(key,null,'#b383488c',width(n)+1.5);
  for (const [key,n] of ways) paint(key,null,n>=15?'#ffdf96':'#fff1c7',width(n));
  paint('rail',null,'#8c6843',2);
  ctx.setLineDash([4/scale,3/scale]);
  paint('rail',null,'#f9d290',1);
  ctx.restore();
}

// Set street names above the geographic outlines but below the blue dot and
// the station badges. A name belongs to a single tile and can span its edge.
const StreetNames = L.GridLayer.extend({
  createTile({x,y,z}) {
    const el=document.createElement('div');
    el.setAttribute('aria-hidden','true');
    const scale=2**(z-19);
    for (const [name,kind,a,b,angle] of chart.labels[z]) {
      const left=(a+west)*scale-x*tileSize;
      const top=(b+north)*scale-y*tileSize;
      if (left<0 || top<0 || left>=tileSize || top>=tileSize) continue;
      const text=document.createElement('span');
      text.textContent=name;
      text.className='street-name street-name--'+kind;
      text.style.left=left+'px';
      text.style.top=top+'px';
      if (angle===90) text.style.writingMode='vertical-rl';
      else text.style.transform='translate(-50%,-50%) rotate('+angle+'deg)';
      el.appendChild(text);
    }
    return el;
  },
});

const PrintedStreets = L.GridLayer.extend({
  createTile(coords) {
    const canvas=document.createElement('canvas');
    const ratio=window.devicePixelRatio>1 ? 2 : 1;
    canvas.width=canvas.height=tileSize*ratio;
    canvas.dataset.zoom=coords.z;
    canvas.setAttribute('aria-hidden','true');
    const ctx=canvas.getContext('2d');
    ctx.scale(ratio,ratio);
    ctx.fillStyle='#f4d9a7';
    ctx.fillRect(0,0,tileSize,tileSize);
    drawSheet(ctx,coords);
    return canvas;
  },
});

export function streetLayer(map) {
  const pane=map.createPane('streetNames');
  pane.style.zIndex=450;
  pane.style.pointerEvents='none';
  const options={tileSize, minZoom:15, maxZoom:19, bounds:streetBounds, noWrap:true, keepBuffer:1};
  new PrintedStreets({...options,attribution}).addTo(map);
  new StreetNames({...options,pane:'streetNames'}).addTo(map);
}
