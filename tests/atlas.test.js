import test from 'node:test';
import assert from 'node:assert/strict';
import {stations, outline, metresTo, project, atlasFrame, width, height, nameLift, overviewCentre, overviewZoom} from '../src/web/atlas.js';
import {ORANGE_BOUNDARY, locationStatus, trialOrder, taskPolygons, getCentroid} from '../src/web/district.js';
import {samples} from '../src/demo/position.js';

test('explorer and street map use the same district and station anchors',()=>{
  assert.deepEqual(stations.map(s=>s.id).sort(),[...trialOrder].sort());
  assert.equal(outline.split(' ').length,ORANGE_BOUNDARY.length);
  for (const s of stations) {
    const [lat,lon]=samples[s.id];
    assert.deepEqual(s.centre,getCentroid(taskPolygons[s.id]));
    assert.deepEqual(s.pin,project(s.centre));
    assert.equal(metresTo(s.pin,s),0);
    assert.ok(metresTo(project(samples[s.id]),s)<60);
    assert.equal(locationStatus({lat,lon},false).activeTask,null);
    assert.equal(locationStatus({lat,lon},true).activeTask.id,s.id);
  }
});
test('scaled map keeps true north, horizontal scale and visible edge pins',()=>{
  const [lat,lon]=samples[0];
  const [x,y]=project([lat,lon]);
  const [east,north]=project([lat+0.001,lon+0.001]);
  assert.ok(north<y && east>x);
  assert.ok(Math.abs((east-x)/(y-north)-Math.cos(lat*Math.PI/180))<.00001);
  for (const [a,b] of [...ORANGE_BOUNDARY,...Object.values(taskPolygons).flat()]){
    const [px,py]=project([a,b]);
    assert.ok(px>10 && px<380 && py>145 && py<550);
  }
});

// A Leaflet-compatible projection in CSS pixels. Give the street camera
// different sizes, zooms and pans, without a DOM dependency in these tests.
function camera(w,h,zoom,dx=0,dy=0) {
  const k=256*2**zoom/360;
  const north=lat=>Math.asinh(Math.tan(lat*Math.PI/180))*180/Math.PI;
  return {
    getSize:()=>({x:w,y:h}),
    latLngToContainerPoint:([lat,lon])=>({
      x:Math.round(w/2+dx+k*(lon-overviewCentre[1])),
      y:Math.round(h/2+dy+k*(north(overviewCentre[0])-north(lat))),
    }),
  };
}

test('the same projection places pins, walking fixes and every fence vertex, including after zoom and pan',()=>{
  for(const [w,h] of [[293,520],[390,693],[413,734],[468,832]]){
    for(const map of [camera(w,h,overviewZoom(w)),camera(w,h,17,34,-81),camera(w,h,19,-94,123)]){
      const {landmarks,place}=atlasFrame(map);
      const check=([x,y],point)=>{
        const street=map.latLngToContainerPoint(point);
        assert.ok(Math.abs(x*w/width-street.x)<1e-7);
        assert.ok(Math.abs(y*h/height-street.y)<1e-7);
      };
      for(const station of landmarks){
        check(station.anchor,getCentroid(taskPolygons[station.id]));
        assert.deepEqual(place(station.centre),station.anchor);
      }
      for(const p of [...Object.values(samples),...ORANGE_BOUNDARY,...Object.values(taskPolygons).flat()]){
        check(place(p),p);
      }
    }
  }
  assert.equal(atlasFrame(camera(0,0,15)),null);
});

test('the district overview fits all stops without moving real pins for their captions',()=>{
  for(const w of [293,320,390,440,468]){
    const {landmarks,place}=atlasFrame(camera(w,Math.round(w*16/9),overviewZoom(w)));
    for (const station of landmarks) {
      const fix=place(samples[station.id]);
      assert.equal(nameLift(station,fix,true),0);
      for (const d of [-50,-25,0,25,50]) {
        const lift=nameLift(station,[station.x,station.y-d],true);
        assert.equal(Math.abs(d-lift),55);
        assert.equal(Math.abs(lift),55-Math.abs(d));
      }
      assert.ok(station.x-station.artWidth/2>0 && station.x+station.artWidth/2<width);
      assert.ok(station.y>height*.22 && station.y<height*.81);
      for(const vertex of taskPolygons[station.id]){
        const [x,y]=place(vertex);
        assert.ok(x>0 && x<width && y>height*.19 && y<height*.85);
      }
    }
  }
});

test('a step north from the shipyard to the park keeps the same longitude on both maps',()=>{
  const [lat,lon]=samples[5];
  const {place}=atlasFrame(camera(390,693,overviewZoom(390)));
  let [x,y]=place([lat,lon]);
  for(let i=1;i<=23;i++){
    const [a,b]=place([lat+i*10/111320,lon]);
    assert.equal(a,x);
    assert.ok(b<y);
    y=b;
  }
  assert.equal(locationStatus({lat:lat+230/111320,lon},true).activeTask.id,1);
});

test('local street chart covers the gate, buffered stops and the demo with road names at each zoom',async()=>{
  const {default:chart}=await import('../src/web/atlas/streets.json',{with:{type:'json'}});
  const [[south,west],[north,east]]=chart.bounds;
  for (const [lat,lon] of [...ORANGE_BOUNDARY,...Object.values(taskPolygons).flat(),...Object.values(samples)]) {
    assert.ok(lat>south+.001 && lat<north-.001 && lon>west+.001 && lon<east-.001);
  }
  const [lat,lon]=samples[0];
  const pixels=256*2**19;
  assert.deepEqual(chart.origin,[
    Math.round((lon/360+.5)*pixels),
    Math.round((1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)*pixels/2),
  ]);
  for (let z=15; z<=19; z++) {
    assert.ok(chart.labels[z].some(([name])=>name==='大角咀道'));
  }
  for (const id of [2,3,7]) {
    const [lat,lon]=samples[id];
    const x=(lon/360+.5)*pixels-chart.origin[0];
    const y=(1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)*pixels/2-chart.origin[1];
    assert.ok(chart.labels[17].some(([name,,a,b])=>stations[id-1].label.startsWith(name) && Math.hypot(a-x,b-y)<550));
  }
});
