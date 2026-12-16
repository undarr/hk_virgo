import test from 'node:test';
import assert from 'node:assert/strict';
import { statSync } from 'node:fs';
import sharp from 'sharp';
import { journey } from '../src/journey/flow.js';
import { filmFrames, shuffledFrames, placeFrame } from '../src/journey/filmFrames.js';
import { isSolved } from '../src/journey/puzzles.js';

test('Tai Tung has a screening, a separate answer gate and a post-reward story',()=>{
  assert.deepEqual(journey(5),{arrival:50,story:59,screening:57,puzzle:51,history:58});
  assert.deepEqual(filmFrames.map(f=>f.src),[10,24,30,45].map(t=>'/harbour/frame-'+t+'.webp'));
  const sizes=filmFrames.map(f=>statSync('public'+f.src).size);
  assert.ok(sizes.every(bytes=>bytes>0) && sizes.reduce((a,b)=>a+b,0)<150*1024);
});

test('Each thumbnail has a matching 16:9 detail image for inspection',async()=>{
  for (const {src,detail} of filmFrames) {
    assert.equal(detail,src.replace('.webp','-detail.webp'));
    const small=await sharp('public'+src).metadata();
    const large=await sharp('public'+detail).metadata();
    assert.equal(large.width*9,large.height*16);
    assert.equal(large.width,small.width*3);
    assert.equal(large.height,small.height*3);
    assert.ok(statSync('public'+detail).size<220*1024);
  }
});

test('The tray is shuffled without changing the V4 timeline',()=>{
  for(let i=0;i<32;i++){
    const tray=shuffledFrames().map(f=>f.id);
    assert.notDeepEqual(tray,[1,2,3,4]);
    assert.deepEqual(tray.sort(),[1,2,3,4]);
  }
  assert.deepEqual(filmFrames.map(f=>f.id),[1,2,3,4]);
});

test('Exactly one of 24 arrangements passes, and no missing or duplicate frame can pass',()=>{
  function orders(list) {
    return list.length ? list.flatMap(id=>orders(list.filter(n=>n!==id)).map(rest=>[id,...rest])) : [[]];
  }
  const passes=tiles=>isSolved(51,{tiles});
  const all=orders([1,2,3,4]);
  assert.equal(all.length,24);
  assert.deepEqual(all.filter(passes),[[1,2,3,4]]);
  for (const tiles of [undefined,[],[1,2,3,null],[1,2,3,3],[1,2,3,4,4]]) assert.equal(passes(tiles),false);
});

test('Dragging targets a specific slot, moves or swaps without copying, and preserves undo snapshots',()=>{
  const start=Object.freeze([null,null,null,null]);
  const fourth=placeFrame(start,4,3);
  assert.deepEqual(fourth,[null,null,null,4]);
  assert.equal(placeFrame(fourth,4,3),fourth);
  assert.equal(placeFrame(fourth,4,-1),fourth);
  assert.equal(placeFrame(fourth,4,4),fourth);
  assert.equal(placeFrame(fourth,99,2),fourth);
  const moved=placeFrame(fourth,4,1);
  assert.deepEqual(moved,[null,4,null,null]);
  const two=placeFrame(moved,2,3);
  assert.deepEqual(placeFrame(two,2,1),[null,2,null,4]);
  assert.deepEqual(placeFrame(two,1,1),[null,1,null,2]);
  assert.deepEqual(two,[null,4,null,2]);
});
