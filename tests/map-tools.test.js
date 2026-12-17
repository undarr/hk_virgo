import test from 'node:test';
import assert from 'node:assert/strict';
import { headingFrom } from '../src/web/heading.js';
import { walkingRoute } from '../src/web/walking.js';
import { samples, stepsAlong, demoPosition } from '../src/demo/position.js';
import { taskPolygons, isPointInPolygon, explorationState } from '../src/web/district.js';
import graph from '../src/web/atlas/walkways.json' with {type:'json'};

test('heading is north-referenced, never arbitrary device yaw',()=>{
  assert.equal(headingFrom({alpha:12,absolute:false}),null);
  assert.equal(headingFrom({alpha:null,absolute:true}),null);
  assert.equal(headingFrom({webkitCompassHeading:125,webkitCompassAccuracy:-1}),null);
  assert.equal(headingFrom({webkitCompassHeading:0,alpha:10}),0);
  assert.equal(headingFrom({alpha:270,type:'deviceorientationabsolute'}),90);
  assert.equal(headingFrom({alpha:0,absolute:true},-90),270);
  assert.equal(headingFrom({webkitCompassHeading:305},90),35);
});

test('walks from district start and every stop use connected paths into each solid outline',()=>{
  const edges=new Set();
  for(const [a,b,flags] of graph.edges) {
    edges.add(a+':'+b);
    if (!(flags&2)) edges.add(b+':'+a);
  }
  const index=new Map(graph.nodes.map((p,i)=>[String(p),i]));
  for (const [from,[lat,lon]] of Object.entries(samples)) {
    for (const [id,polygon] of Object.entries(taskPolygons)) {
      const fix=Object.freeze({lat,lon});
      const route=walkingRoute(fix,id);
      assert.ok(route,from+' to '+id);
      assert.equal(route.arrived,from===id);
      if (route.arrived) continue;
      assert.ok(route.metres>0);
      assert.ok(isPointInPolygon(route.points.at(-1),polygon));
      const nodes=route.points.slice(1).map(p=>index.get(String(p)));
      nodes.slice(1).forEach((v,i)=>assert.ok(edges.has(nodes[i]+':'+v)));
    }
  }
  assert.equal(walkingRoute({lat:22.4,lon:114.1},5),null);
  assert.equal(walkingRoute(null,4),null);
});

test('simulated walks only enable the target within its solid outline, just like GPS',()=>{
  const provider=demoPosition();
  let coords;
  const watch=provider.watchPosition(({coords:{latitude:lat,longitude:lon}})=>{coords={lat,lon};});
  for (const from of Object.keys(samples)) {
    for (const [id,polygon] of Object.entries(taskPolygons)) {
      if (id===from) continue;
      provider.select(from);
      const route=walkingRoute(coords,id);
      const target=Number(id);
      let entered=false;
      for (const point of stepsAlong(route.points)) {
        provider.follow(point);
        entered=isPointInPolygon(point,polygon);
        for (const demo of [true,false]) {
          const state=explorationState(coords,{guide:3,completed:{9:true},demo});
          assert.ok(state.inside,from+' to '+id);
          assert.equal(state.entryFor(target),entered ? target : null,from+' to '+id);
        }
      }
      assert.ok(entered,from+' to '+id);
    }
  }
  provider.clearWatch(watch);
});
