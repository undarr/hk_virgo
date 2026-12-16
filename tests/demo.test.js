import test from 'node:test';
import assert from 'node:assert/strict';
import { demoPosition } from '../src/demo/position.js';
import { INITIAL_TASKS, locationStatus } from '../src/web/district.js';
import { watchLocation } from '../src/web/location.js';

test('Demo starts inside the district, with no station selected, and keeps the compass gate', () => {
  const position = demoPosition();
  const fixes = [];
  const cancel = watchLocation(position, fix => fixes.push(fix.coords), true);
  assert.equal(locationStatus(fixes[0], false).inside, true);
  assert.equal(locationStatus(fixes[0], true).activeTask, null);
  for (const {id} of Object.values(INITIAL_TASKS)) {
    position.select(id);
    assert.equal(locationStatus(fixes.at(-1), false).activeTask, null);
    assert.equal(locationStatus(fixes.at(-1), true).activeTask.id, id);
  }
  cancel();
  position.select(0);
  assert.equal(fixes.length, 9);
});

test('The demo hands a fresh location to returning players, isolated from other games', () => {
  const first = demoPosition(), second = demoPosition();
  first.select(5);
  const fixes = [];
  for (const provider of [first,second]) {
    const cancel = watchLocation(provider, event => fixes.push(locationStatus(event.coords,true).activeTask?.id),true);
    cancel();
  }
  assert.deepEqual(fixes,[5,undefined]);
});

test('Walking reports location changes through the ordinary watcher and respects both gates', () => {
  const position = demoPosition();
  position.select(5);
  const fixes = [];
  const cancel = watchLocation(position, fix => fixes.push(fix.coords),true);
  const latest = () => fixes.at(-1);
  const at = () => locationStatus(latest(), true).activeTask?.id;
  const walk = (key,n) => { for (let i=0;i<n;i++) assert.ok(position.move(key)); };
  walk('ArrowDown',3);
  assert.equal(at(),undefined);
  assert.equal(locationStatus(latest(),true).inside,true);
  walk('ArrowUp',3);
  assert.equal(at(),5);
  walk('ArrowRight',46);
  assert.equal(at(),8);
  assert.equal(locationStatus(latest(),false).activeTask,null);
  assert.equal(locationStatus(latest(),true,{8:true}).activeTask,null);
  walk('ArrowLeft',46);
  assert.deepEqual(latest(),fixes[0]);
  walk('ArrowUp',23);
  assert.equal(at(),1);
  position.select(5);
  assert.deepEqual(latest(),fixes[0]);
  const count = fixes.length;
  cancel();
  position.move('ArrowLeft');
  assert.equal(fixes.length,count);
});

test('Walking can leave and re-enter the district but cannot run off the local map', () => {
  for (const [direction,back] of [['ArrowLeft','ArrowRight'],['ArrowDown','ArrowUp'],
       ['ArrowUp','ArrowDown'],['ArrowRight','ArrowLeft']]) {
    const position = demoPosition();
    let last, steps = 0;
    const cancel = watchLocation(position, fix=>{ last=fix.coords; },true);
    const start=last;
    while (position.move(direction)) assert.ok(++steps<70);
    assert.equal(locationStatus(last,true).inside,false);
    assert.equal(position.move('Enter'),false);
    for (let i=0;i<steps;i++) assert.ok(position.move(back));
    assert.deepEqual(last,start);
    cancel();
  }
});
