// Footways are display data only. Never snap the live fix or change a fence.
import graph from './atlas/walkways.json' with { type: 'json' };
import { isPointInPolygon, taskPolygons } from './district.js';

const { nodes, edges } = graph;
const east = 111320 * Math.cos(22.322 * Math.PI / 180);
const project = ([lat,lon]) => [(lon-114.162)*east,(lat-22.322)*111320];
const distance = ([x,y],[a,b]) => Math.hypot(x-a,y-b);
const points = nodes.map(project);
const incoming = nodes.map(()=>[]);
for (const [a,b,flags] of edges) {
  const length = distance(points[a],points[b]);
  incoming[b].push([a,length,flags]);
  if (!(flags & 2)) incoming[a].push([b,length,flags]);
}

// Build once per selected destination, from all footpath nodes inside the
// solid outline. Subsequent location fixes need only find the nearest path.
const trees = new Map();
function approaches(id) {
  if (trees.has(id)) return trees.get(id);
  const lengths = new Float64Array(nodes.length).fill(Infinity);
  const next = new Int32Array(nodes.length).fill(-1);
  const steps = new Uint8Array(nodes.length);
  const queued = new Uint8Array(nodes.length);
  const queue = [];
  nodes.forEach((node,i)=>{
    if (!isPointInPolygon(node,taskPolygons[id])) return;
    lengths[i]=0;
    queued[i]=1;
    queue.push(i);
  });
  for (let i=0;i<queue.length;i++) {
    const b=queue[i];
    queued[b]=0;
    for (const [a,length,flags] of incoming[b]) {
      const total=lengths[b]+length;
      if (total>=lengths[a]) continue;
      lengths[a]=total;
      next[a]=b;
      steps[a]=steps[b] || (flags & 1);
      if (!queued[a]) { queue.push(a); queued[a]=1; }
    }
  }
  const tree={lengths,next,steps};
  trees.set(id,tree);
  return tree;
}

export function walkingRoute(coords,id) {
  if (!coords || !taskPolygons[id]) return null;
  const fix=[coords.lat,coords.lon];
  if (isPointInPolygon(fix,taskPolygons[id])) return {arrived:true,points:[],metres:0};
  const [x,y]=project(fix);
  const {lengths,next,steps}=approaches(id);
  let gap=55, start, via, metres, stairs;
  for (const [a,b,flags] of edges) {
    const [ax,ay]=points[a], [bx,by]=points[b];
    const dx=bx-ax,dy=by-ay;
    const t=Math.min(1,Math.max(0,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy)||0));
    const offset=Math.hypot(x-ax-t*dx,y-ay-t*dy);
    if (offset>gap) continue;
    const length=Math.hypot(dx,dy);
    const toA=flags & 2 ? Infinity : t*length+lengths[a];
    const toB=(1-t)*length+lengths[b];
    const remaining=Math.min(toA,toB);
    if (!Number.isFinite(remaining) || (offset===gap && remaining>=metres)) continue;
    gap=offset;
    start=nodes[a].map((v,k)=>v+t*(nodes[b][k]-v));
    via=toA<toB ? a : b;
    metres=remaining;
    stairs=!!(steps[via] || (flags & 1));
  }
  // Do not draw a fictional connection across the gap from the actual GPS fix.
  if (!start) return null;
  const path=[start];
  for (let n=via;n!==-1;n=next[n]) path.push(nodes[n]);
  return {points:path,metres:Math.round(metres),gap:Math.round(gap),stairs,arrived:false};
}
