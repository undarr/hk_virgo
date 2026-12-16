// Orange boundary coordinates: [lon, lat] -> converted to [lat, lon]
export const ORANGE_BOUNDARY = [
  [114.16209536142506, 22.326219373571995],
  [114.16340197828417, 22.326226871915402],
  [114.16471383698824, 22.3252124341665],
  [114.16504049448997, 22.32351640791365],
  [114.16598565758046, 22.318716000269962],
  [114.16378525104024, 22.318606886173264],
  [114.1630875611616, 22.31835889927258],
  [114.16265821354402, 22.318239865403747],
  [114.1622718006882, 22.318061314410162],
  [114.16156337711915, 22.317803407016182],
  [114.16111256212065, 22.31759509685007],
  [114.16081201878832, 22.317505820969423],
  [114.16059734497951, 22.31738678637308],
  [114.16023239950455, 22.318239865403747],
  [114.15967424760167, 22.319380602471433],
  [114.15928783474581, 22.319975765935965],
  [114.15878335129516, 22.320640362138537],
  [114.15839693843928, 22.321265278068772],
  [114.15863307962897, 22.321761241101033],
  [114.15884775343778, 22.3221282526101],
  [114.15901949248484, 22.322495263153932],
  [114.15916976415099, 22.322822596067866],
  [114.15916976415099, 22.32335823008894],
  [114.15908389462744, 22.323606208106106],
  [114.15877261760471, 22.323824428396687],
  [114.1585042753437, 22.324072405585355],
  [114.15823593308272, 22.324241029821938],
  [114.15802125927392, 22.32437989668728],
  [114.15788172129818, 22.324439411015835],
  [114.15808566141654, 22.324717144213448],
  [114.1583754710584, 22.32491552473041],
  [114.15869748177163, 22.325064309933055],
  [114.15910536200832, 22.325113904965335],
  [114.15962057914949, 22.3251337429733],
  [114.16031826902808, 22.325183337980913],
  [114.16071541557436, 22.325183337980913],
  [114.1609944915258, 22.325193256980317],
  [114.16134870331034, 22.32517341898081],
  [114.16161704557133, 22.325213094977023],
  [114.16176731723749, 22.325252770961953],
  [114.1619819910463, 22.325252770961953],
  [114.1620141921176, 22.32597685570512],
  [114.16197125735584, 22.3260958829745],
  [114.16209536142506, 22.326219373571995]
].map(([lon, lat]) => [lat, lon]);

// 8 Tasks Definition
export const INITIAL_TASKS = {
  1: {
    id:1,
    label: "樂群街公園",
    shape: "polygon",
    scene: 10,
    vertices: [
      [114.15996034807675, 22.324090568926795],
      [114.1609371326603, 22.324090568926795],
      [114.16095055003095, 22.32323256609015],
      [114.1602984658172, 22.32321272781189],
      [114.16029309886896, 22.32317801081812],
      [114.1599737654474, 22.323173051246865],
      [114.15996034807675, 22.324090568926795]
    ]
  },
  2: {
    id:2,
    label: "詩歌舞街",
    shape: "polygon",
    scene: 20,
    vertices: [
      [114.16311968271641, 22.326227850968706],
      [114.16318945784441, 22.326227850968706],
      [114.16320555979702, 22.3256525521035],
      [114.16315725393919, 22.32565751158661],
      [114.16311968271641, 22.326227850968706]
    ]
  },
  3: {
    id:3,
    label: "嘉善街",
    shape: "polygon",
    scene: 30,
    vertices: [
      [114.16087514630489, 22.320071683417922],
      [114.161653395424, 22.320076643099384],
      [114.16165607904165, 22.319945211480995],
      [114.16087514630489, 22.319935292108536],
      [114.16087514630489, 22.320071683417922]
    ]
  },
  4: {
    id:4,
    label: "雷生春",
    shape: "polygon",
    scene: 40,
    vertices: [
      [114.16463017101881, 22.325197235980415],
      [114.16519104710811, 22.324770718381384],
      [114.16509712049027, 22.32463433166472],
      [114.1647428829602, 22.32457977694072],
      [114.16463017101881, 22.325197235980415]
    ]
  },
  5: {
    id:5,
    label: "大同新邨",
    shape: "polygon",
    scene: 50,
    vertices: [
      [114.160005792551, 22.321989054746762],
      [114.15995480654252, 22.321969216291684],
      [114.15996554043905, 22.321393899868113],
      [114.16001920992167, 22.321361662239713],
      [114.16139314867652, 22.321374061328434],
      [114.16138778172824, 22.321989054746762],
      [114.160005792551, 22.321989054746762]
    ]
  },
  6: {
    id:6,
    label: "港灣豪庭",
    shape: "polygon",
    scene: 60,
    vertices: [
      [114.16013177883337, 22.324254484291345],
      [114.16022570042793, 22.324162732902625],
      [114.16149766716583, 22.324152813829954],
      [114.16148424979517, 22.324261923590473],
      [114.16013177883337, 22.324254484291345]
    ]
  },
  7: {
    id:7,
    label: "福澤街轉角",
    shape: "polygon",
    scene: 70,
    vertices: [
      [114.16179292306619, 22.320339505964856],
      [114.16179292306619, 22.32029982858294],
      [114.1619163628762, 22.320304788256287],
      [114.1619163628762, 22.320428780032955],
      [114.16186806034185, 22.320423820363985],
      [114.1618626933936, 22.320364304322837],
      [114.16179292306619, 22.320339505964856]
    ]
  },
  8: {
    id:8,
    label: "形品星寓",
    shape: "polygon",
    scene: 80,
    vertices: [
      [114.16439173697295, 22.321848576636373],
      [114.16548130243321, 22.320988080190077],
      [114.1653310175421, 22.320782254605323],
      [114.16422803378802, 22.321662590822246],
      [114.16439173697295, 22.321848576636373]
    ]
  }
};

/**
 * Ray-casting algorithm to test point [lat, lon] in polygon
 */
export function isPointInPolygon(point, vs) {
  const x = point[0];
  const y = point[1];
  let inside = false;
  for (let i = 0, j = vs.length - 1; i < vs.length; j = i++) {
    const xi = vs[i][0], yi = vs[i][1];
    const xj = vs[j][0], yj = vs[j][1];
    const intersect = yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/**
 * Calculates geographic center (centroid) of polygon vertices
 */
export function getCentroid(coords) {
  let latSum = 0;
  let lonSum = 0;
  const count = coords.length;
  for (let i = 0; i < count; i++) {
    latSum += coords[i][0];
    lonSum += coords[i][1];
  }
  return [latSum / count, lonSum / count];
}


// The preview measures a 20% buffer against the radius of a circle with
// the polygon's area. Keep the original vertices for drawing and direct hits.
export const taskPolygons = Object.fromEntries(Object.entries(INITIAL_TASKS)
  .map(([id,t])=>[id,t.vertices.map(([lon,lat])=>[lat,lon])]));

const metrics = new WeakMap();
// The 20% area rule alone gave narrow street-fronts just a few metres.
const minimums = new Map(Object.entries(taskPolygons).map(([id,poly]) =>
  [poly, id==='4' || id==='8' ? 32 : 22]));
export function fenceMetrics(polygon) {
  let fence = metrics.get(polygon);
  if (!fence) {
    const [lat,lon] = polygon[0];
    const east = 111320 * Math.cos(lat * Math.PI/180);
    const local = ([y,x]) => [(x-lon)*east,(y-lat)*111320];
    const vertices = polygon.map(local);
    const twiceArea = vertices.reduce((sum,[x,y],i)=>{
      const [u,v] = vertices[(i+1)%vertices.length];
      return sum + x*v - y*u;
    },0);
    fence = { vertices,local,buffer:Math.max(minimums.get(polygon) ?? 0,.2*Math.sqrt(Math.abs(twiceArea)/(2*Math.PI))) };
    metrics.set(polygon,fence);
  }
  return fence;
}

function edgeDistance(point, polygon) {
  if (isPointInPolygon(point,polygon)) return 0;
  const {vertices,local}=fenceMetrics(polygon);
  const [x,y] = local(point);
  let distance=Infinity;
  vertices.forEach(([ax,ay],i)=>{
    const [bx,by]=vertices[(i+1)%vertices.length];
    const dx=bx-ax, dy=by-ay;
    const t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1)));
    distance=Math.min(distance,Math.hypot(x-ax-dx*t,y-ay-dy*t));
  });
  return distance;
}
export function withinFence(point, polygon) {
  return edgeDistance(point,polygon)<=fenceMetrics(polygon).buffer;
}

export const trialOrder=[5,3,7,8,4,2,6,1];

export function locationStatus(coords, unlocked, completed={}) {
  const pt = coords && [coords.lat,coords.lon];
  const matches=pt ? Object.values(INITIAL_TASKS).map(task=>{
    const polygon=taskPolygons[task.id];
    return {task,d:edgeDistance(pt,polygon),max:fenceMetrics(polygon).buffer};
  }).filter(({d,max})=>d<=max).sort((a,b)=>a.d-b.d) : [];
  // A street across from a boundary station can extend beyond the district.
  if (!pt || (!matches.length && !withinFence(pt,ORANGE_BOUNDARY))) {
    return {text:'💡前往大角咀',activeTask:null,inside:false};
  }
  if (!unlocked) return {text:'📍已到達大角咀',activeTask:null,inside:true};
  const activeTask=matches.find(({task})=>!completed[task.id])?.task ?? null;
  const next=trialOrder.find(id=>!completed[id]);
  const suggestion=next===5 ? '建議首站 · 大同新邨（大同船塢舊址）'
    : next ? '建議下一站 · '+INITIAL_TASKS[next].label : '九塊記憶碎片已集齊';
  return {text:activeTask ? '📍已到達'+activeTask.label : suggestion,activeTask,inside:true};
}

// Only the simulator can visit a station before earning the compass.
// The map, walk controls and entry button all use this one location fix.
export function explorationState(coords, options) {
  const {guide, completed, updating}=options;
  // Vite drops the preview override from the live GPS build. Node tests cover both modes.
  const demo = import.meta.env?.MODE !== 'production' && options.demo;
  const stationsOpen = guide === 3 && (demo || !!completed[9]);
  const { inside, activeTask, text } = locationStatus(coords, stationsOpen, demo ? {} : completed);
  const entryId = guide !== 3 || !inside || updating ? null : activeTask?.id ?? (completed[9] ? null : 9);
  const status = updating ? '正在更新定位 · 暫停入關'
    : demo && stationsOpen && inside && !activeTask ? '移至金色範圍，探索八個地點' : text;
  // Browsing a landmark never changes the location fix. Only the demo can
  // use a preview as the destination instead of the player's current stop.
  function entryFor(previewId) {
    if (!previewId || previewId===entryId) return entryId;
    if (!demo || !stationsOpen || !inside || updating) return null;
    return INITIAL_TASKS[previewId]?.id ?? null;
  }
  return { stationsOpen, inside, activeTask: updating ? null : activeTask, entryId, entryFor, status };
}
