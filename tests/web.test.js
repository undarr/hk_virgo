import test from 'node:test';
import assert from 'node:assert/strict';
import { locationStatus } from '../src/web/district.js';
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
