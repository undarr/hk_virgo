import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { journey, puzzleIds, puzzleAction, pieceArt, slots } from '../src/journey/flow.js';
import { nextBox } from '../src/journey/paintArrival.js';
import { INITIAL_TASKS, withinFence, isPointInPolygon, taskPolygons, locationStatus } from '../src/web/district.js';

test('Every map entry opens its arrival card before the original background story', () => {
  const starts = Object.values(INITIAL_TASKS);
  assert.equal(starts.length, 8);
  for (const { id, scene } of starts) {
    const route = journey(id);
    assert.equal(route.arrival, scene);
    assert.equal(route.story, id * 10 + 9);
    assert.equal(route.puzzle, [5, 6].includes(id) ? null : id * 10 + 1);
    const [x,y,w,h] = nextBox(id);
    assert.ok(x > 0 && y > 0 && x+w <= 366 && y+h <= 650);
    assert.ok(existsSync('public' + pieceArt(id)));
  }
  assert.equal(new Set(Object.values(slots).map(([x,y]) => x+','+y)).size,8);
  assert.deepEqual(journey(9), { arrival:90, story:99, puzzle:91 });
  assert.equal(slots[9], undefined);
});

test('Puzzle actions include the second Sycamore puzzle and follow the extra piano and clock controls', () => {
  assert.deepEqual(puzzleIds, [11,21,22,31,41,71,81,91]);
  for (const scene of puzzleIds) {
    const start = scene === 81 ? 15 : scene === 71 ? 3 : 2;
    assert.deepEqual([0,1,2].map(i => puzzleAction(scene, String(start+i))), ['提交答案','開啟選單','提示']);
  }
});

test('Polygon allowance equals 20% of the same-area circle radius', () => {
  const square = [[0,0],[0,.001],[.001,.001],[.001,0],[0,0]];
  const edge = .001 * .2 / Math.sqrt(Math.PI);
  assert.equal(withinFence([.0005,-edge*.999], square),true);
  assert.equal(withinFence([.0005,-edge*1.001], square),false);
  assert.equal(withinFence([.0005,.0005], square),true);
});

test('A buffered park position never bypasses Task 9', () => {
  const coords = {lat:22.32370,lon:114.15992};
  assert.equal(isPointInPolygon([coords.lat,coords.lon],taskPolygons[1]),false);
  assert.equal(locationStatus(coords,false).activeTask,null);
  assert.equal(locationStatus(coords,true).activeTask?.id,1);
});

test('All eight opening illustrations and the historical archive photo ship with the web app', () => {
  for (const name of ['sycamore','after2','kaShan',...Array.from({length:8},(_,i)=>'opening-'+(i+1))]) {
    assert.ok(existsSync('public/journey/'+name+'.webp'),name);
  }
});
