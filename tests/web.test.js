import test from 'node:test';
import assert from 'node:assert/strict';
import { explorationState, locationStatus } from '../src/web/district.js';
import { webImage } from '../src/web/art.js';
import { watchLocation } from '../src/web/location.js';

const stops = [
  [1, 22.32358, 114.16034, 10],
  [2, 22.32600, 114.16316, 20],
  [3, 22.32002, 114.16119, 30],
  [4, 22.32490, 114.16474, 40],
  [5, 22.32140, 114.16028, 50],
  [6, 22.32422, 114.16069, 60],
  [7, 22.32035, 114.16185, 70],
  [8, 22.32143, 114.16476, 80],
];

for (const [id, lat, lon, scene] of stops) {
  test(`Stop ${id} opens scene ${scene} only after the district puzzle`, () => {
    const before = locationStatus({ lat, lon }, false);
    assert.equal(before.inside, true);
    assert.equal(before.activeTask, null);
    const after = locationStatus({ lat, lon }, true);
    assert.equal(after.activeTask?.id, id);
    assert.equal(after.activeTask?.scene, scene);
  });
}

test('missing fixes, out-of-district fixes and points between stops cannot open a task', () => {
  for (const coords of [null, { lat: 22.29, lon: 114.19 }, { lat: 22.322, lon: 114.162 }]) {
    assert.equal(locationStatus(coords, true).activeTask, null);
  }
});

test('location access failures never supply simulated coordinates', () => {
  const events = [];
  const change = event => events.push(event);
  watchLocation(null, change, false)();
  watchLocation(null, change, true)();
  watchLocation({ watchPosition() { throw new DOMException('Denied', 'SecurityError'); } }, change, true)();
  assert.deepEqual(events.map(e => e.reason), ['insecure', 'unsupported', 'denied']);
  assert.ok(events.every(e => !e.coords));
});

test('GPS handles recovery, permission changes, id zero and stale callbacks', () => {
  let success, error;
  const events = [], cleared = [];
  const cancel = watchLocation({
    watchPosition(ok, fail) { success = ok; error = fail; return 0; },
    clearWatch(id) { cleared.push(id); },
  }, event => events.push(event), true);
  const fix = { coords: { latitude: 22.3214, longitude: 114.16028 } };
  error({ code: 3 });
  success(fix);
  success({ coords: { latitude: NaN, longitude: 0 } });
  error({ code: 1 });
  success(fix);
  cancel();
  assert.deepEqual(events.map(e => e.reason), ['timeout', null, 'unavailable', 'denied']);
  assert.deepEqual(cleared, [0]);
  assert.equal(locationStatus(events[1].coords, true).activeTask.id, 5);
});

test('production art keeps the exact park puzzle tile identifiers', () => {
  for (let i = 1; i <= 20; i++) {
    const path = `/1w${i}.png`;
    assert.equal(webImage(path), path);
  }
  assert.equal(webImage('/10_2.png'), '/10_2.webp');
  assert.equal(webImage('/harbour/dock-540.mp4'), '/harbour/dock-540.mp4');
});

test('Live GPS offers only the compulsory compass after all three map lessons, even at a station',()=>{
  for (const [id,lat,lon] of stops) {
    const at=(guide,completed={},updating=false)=>explorationState({lat,lon},{guide,completed,updating,demo:false});
    for (const step of [0,1,2]) {
      assert.equal(at(step).entryFor(),null);
      assert.equal(at(step,{9:true}).entryFor(id),null);
    }
    assert.equal(at(3).entryFor(),9);
    assert.equal(at(3).entryFor(id),null);
    assert.equal(at(3,{},true).entryFor(),null);
    assert.equal(at(3,{9:true}).entryFor(),id);
  }
});

test('A fresh demo can walk into all eight stops after the tutorial without earning the compass', () => {
  const completed = Object.freeze({});
  for (const [id,lat,lon] of stops) {
    const at = options => explorationState({lat,lon}, { completed, demo:true, guide:3, ...options });
    assert.equal(at().entryId,id);
    assert.equal(at().activeTask.id,id);
    assert.equal(at({guide:2}).stationsOpen,false);
    assert.equal(at({guide:2}).activeTask,null);
    assert.equal(at({updating:true}).entryId,null);
    assert.equal(at({updating:true}).activeTask,null);
    assert.equal(at({demo:false}).entryId,9);
    assert.equal(at({demo:false}).activeTask,null);
    assert.equal(at({demo:false,completed:{9:true}}).entryId,id);
  }
  assert.equal(explorationState({lat:22.322,lon:114.162},{completed,demo:true,guide:3}).entryId,9);
  assert.equal(explorationState(null,{completed,demo:true,guide:3}).entryId,null);
  assert.equal(explorationState({lat:22.29,lon:114.19},{completed,demo:true,guide:3}).entryId,null);
});

test('demo previews cannot override the simulated GPS fix or unlock a remote stop', () => {
  const completed=Object.freeze({9:true});
  for (const [start,lat,lon] of [[null,22.322,114.162],...stops]) {
    const map=explorationState({lat,lon},{completed,demo:true,guide:3});
    for (const [preview] of stops) {
      assert.equal(map.entryFor(preview),preview===start?start:null);
      assert.equal(map.entryFor(),start);
      assert.equal(map.entryId,start);
    }
    assert.equal(map.entryFor(99),null);
  }
  const fresh=explorationState({lat:22.322,lon:114.162},{completed:{},demo:true,guide:3});
  assert.equal(fresh.entryFor(5),null);
  assert.equal(fresh.entryFor(),9);
});

test('preview cannot override GPS, completed stops, the tutorial or a lost location', () => {
  for (const [start,lat,lon] of stops) {
    const state=opts=>explorationState({lat,lon},{completed:{9:true},demo:false,guide:3,...opts});
    for (const [preview] of stops) {
      assert.equal(state().entryFor(preview),preview===start ? start : null);
      assert.equal(state({completed:{}}).entryFor(preview),null);
      assert.equal(state({demo:true,guide:2}).entryFor(preview),null);
      assert.equal(state({demo:true,updating:true}).entryFor(preview),null);
    }
    assert.equal(state({completed:{9:true,[start]:true}}).entryFor(start),null);
  }
  for (const coords of [null,{lat:22.29,lon:114.19}]) {
    assert.equal(explorationState(coords,{completed:{},demo:true,guide:3}).entryFor(5),null);
  }
});
