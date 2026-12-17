import test from 'node:test';
import assert from 'node:assert/strict';
import { taskPolygons, withinFence, locationStatus, trialOrder, isPointInPolygon } from '../src/web/district.js';
import { journey } from '../src/journey/flow.js';
import { puzzles } from '../src/journey/puzzles.js';

test('Trial keeps the gate puzzle, story-only chapter, movie and free choice of stops',()=>{
  assert.deepEqual([21,22,51].map(id=>puzzles[id].stars),[4,2,2]);
  assert.equal(puzzles[21].question,'根據以下圖片，找出八個數字。');
  assert.equal(journey(6).puzzle,null);
  assert.equal(journey(5).screening,57);
  assert.equal(puzzles[journey(3).puzzle].answer,'無間道');
  assert.equal(trialOrder[0],5);
  assert.equal(new Set(trialOrder).size,8);
  const c={lat:22.322,lon:114.162};
  assert.equal(locationStatus(c,true).text,'');
  assert.equal(locationStatus(c,true,{5:true}).text,'');
  assert.equal(locationStatus({lat:22.32422,lon:114.16069},true).text,'📍已到達港灣豪庭');
});

test('The translucent reach cannot grant entry, even across a narrow street',()=>{
  for (const id of trialOrder){
    const p=taskPolygons[id];
    const [y,x]=p.reduce((a,b)=>a[1]>b[1]?a:b);
    const east=111320*Math.cos(y*Math.PI/180);
    const reach=[4,8].includes(id)?32:22;
    const near=[y,x+(reach-.3)/east];
    const coords={lat:y,lon:near[1]};
    assert(!isPointInPolygon(near,p));
    assert(withinFence(near,p));
    assert(!withinFence([y,x+(reach+.3)/east],p));
    assert.equal(locationStatus(coords,false).activeTask,null);
    assert.equal(locationStatus(coords,true).activeTask,null);
    assert.notEqual(locationStatus(coords,true,{[id]:true}).activeTask?.id,id);
  }
});

test('Overlapping margins of the park and the estate do not open either station',()=>{
  for (const lat of [22.32410,22.32415]) {
    const coords={lat,lon:114.1606};
    for (const completed of [{},{1:true},{6:true},{1:true,6:true}])
      assert.equal(locationStatus(coords,true,completed).activeTask,null);
  }
});
