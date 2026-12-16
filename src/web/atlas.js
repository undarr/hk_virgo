import { getCentroid, ORANGE_BOUNDARY, taskPolygons, INITIAL_TASKS } from './district.js';

// North-up, uniform local metric plane. Only use this plane for distances.
// The game and Leaflet continue to use the original latitude/longitude.
const origin = [22.321808, 114.161934];
const unit = 41180;
const east = unit * Math.cos(origin[0] * Math.PI / 180);
export const project = ([lat,lon]) => [195+(lon-origin[1])*east,353-(lat-origin[0])*unit];
export const outline = ORANGE_BOUNDARY.map(point => project(point).map(n=>n.toFixed(2)).join(',')).join(' ');
export function metresTo(point,station) {
  return Math.round(Math.hypot(point[0]-station.pin[0],point[1]-station.pin[1])*111320/unit);
}

// Only the size and the offset of an engraved caption are decorative.
// The pin, walking dot and trigger polygons all use the same Leaflet pixels.
export const width = 941;
export const height = 1672;
const art = {
  1: [-155,105,220,'穿過牌坊，找出山水畫中缺少的字。'],
  2: [-143,116,218,'休憩處的壁畫裏，藏着一串數字。'],
  3: [54,252,267,'細看沿街的鐵閘，找回一段電影回憶。'],
  4: [42,-66,193,'抬頭看看雷生春沿街角伸展的騎樓。'],
  5: [-156,176,242,'回到昔日的船塢，重組散落的菲林。'],
  6: [-154,-82,243,'走到港灣豪庭，翻開這一站的故事。'],
  7: [269,187,286,'街角的幾面牆，留下了一宗案件的線索。'],
  8: [-95,-104,199,'按孩子們的次序，彈出一段旋律。'],
};
export const stations = Object.values(INITIAL_TASKS).map(({id,label})=>{
  const [dx,dy,artWidth,story]=art[id];
  const centre=getCentroid(taskPolygons[id]);
  return {id,label,dx,dy,artWidth,story,centre,pin:project(centre)};
});

export const overviewCentre=[22.3222,114.162];
export function overviewZoom(pixels) {
  // One kilometre wide regardless of the phone's width or device pixel ratio.
  return Math.max(15,Math.log2(156543.034*Math.cos(overviewCentre[0]*Math.PI/180)*pixels/1000));
}

export function atlasFrame(map) {
  const size=map.getSize();
  if (!size.x || !size.y) return null;
  const place=latlng=>{
    const {x,y}=map.latLngToContainerPoint(latlng);
    return [x*width/size.x,y*height/size.y];
  };
  const landmarks=stations.map(station=>{
    const anchor=place(station.centre);
    const x=anchor[0]+station.dx, y=anchor[1]+station.dy;
    return {...station,anchor,x,y};
  });
  return {place,landmarks};
}

// The fix has priority over lettering. Move the caption just far enough
// when needed, without moving the pin or the touch surface.
export const nameWidth=(station,marked)=>station.label.length*35+(marked?40:0)+57;
export function nameLift(station, dot, marked) {
  if (!dot) return 0;
  const dx=Math.abs(station.x-dot[0]);
  const dy=station.y-dot[1];
  const half=nameWidth(station,marked)/2;
  if (dx>=half+22 || Math.abs(dy)>=55) return 0;
  return dy<0 ? dy+55 : dy-55;
}
