import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { previousPuzzlePage, puzzleIds } from '../src/journey/flow.js';
import { area, isSolved, letters, nearestSocket, placeTile, puzzles, sockets } from '../src/journey/puzzles.js';
import { revealDelay, starStart, interval, shine } from '../src/journey/stars.js';

test('Back on each puzzle goes to its own story or the first Sycamore puzzle',()=>{
  assert.deepEqual(puzzleIds.map(previousPuzzlePage),[19,29,21,39,49,59,79,89,99]);
});

test('All static puzzle plates use in-bounds original artwork',()=>{
  assert.deepEqual(Object.keys(puzzles).map(Number),puzzleIds);
  for(const [id,puzzle] of Object.entries(puzzles)) {
    if (id==='51') continue; // Four V4 video stills, covered in film.test.js.
    const {file,box:[x,y,w,h]}=puzzle;
    assert.ok(existsSync('public/'+file+'.png'));
    assert.ok(x>=0 && y>=0 && w>0 && h>0 && x+w<=845 && y+h<=1502);
  }
  for (const [x,y] of sockets) {
    const rect=area([x-44,y-45,88,90],puzzles[11].box);
    assert.ok(parseFloat(rect.left)>0 && parseFloat(rect.top)>0);
    assert.ok(parseFloat(rect.left)+parseFloat(rect.width)<100);
    assert.ok(parseFloat(rect.top)+parseFloat(rect.height)<100);
  }
});

test('Park sockets map to the original answer and letters remain reusable',()=>{
  const tiles=[10,2,10,11,17,20,4,8,10,13,16];
  assert.equal(tiles.map(v=>letters[v-1]).join(''),'樂山樂水迎風待月樂群軒');
  assert.equal(isSolved(11,{tiles}),true);
  assert.equal(isSolved(11,{tiles:[...tiles.slice(0,10),null]}),false);
  const swapped=placeTile(tiles,{index:1,tile:2},0);
  assert.deepEqual(swapped.slice(0,2),[2,10]);
  assert.equal(isSolved(11,{tiles:swapped}),false);
  assert.equal(placeTile(tiles,{index:1,tile:2},-1),tiles);
  assert.equal(placeTile(tiles,{index:1,tile:2},1),tiles);
  const clear=placeTile(tiles,{tile:null},2);
  assert.deepEqual(placeTile(clear,{tile:10},2),tiles);
  assert.equal(tiles[2],10);
});

test('Touch magnets prefer the closest socket and reject off-board releases',()=>{
  const boxes=[{left:10,top:40,width:40,height:40},{left:54,top:40,width:40,height:40}];
  assert.equal(nearestSocket(51,50,boxes),0);
  assert.equal(nearestSocket(53,50,boxes),1);
  assert.equal(nearestSocket(60,34,boxes),1);
  assert.equal(nearestSocket(60,119,boxes),-1);
});

test('Answer checks retain the original two-step, compass, time and piano rules',()=>{
  for (const [id,text] of [[21,'76374760'],[22,'彩虹'],[31,'無間道'],[41,'好世界洋樓'],[81,'age']]) {
    assert.ok(isSolved(id,{text}));
    assert.ok(!isSolved(id,{text:'?'}));
  }
  assert.ok(isSolved(91,{choices:[4,3,2]}));
  assert.ok(!isSolved(91,{choices:[1,2,3,4]}));
  const choices=[3,1,10,5,6];
  assert.ok(isSolved(71,{choices,time:'02:00'}));
  assert.ok(!isSolved(71,{choices,time:'12:00'}));
  assert.ok(!isSolved(71,{choices:choices.slice(1),time:'02:00'}));
});

test('Sycamore Street part two accepts 彩虹 and case-insensitive English only for this answer',()=>{
  for (const text of ['彩虹','rainbow','RAINBOW','RaInBoW','  Rainbow  ','ｒａｉｎｂｏｗ']) {
    assert.equal(isSolved(22,{text}),true,text);
    assert.equal(isSolved(21,{text}),false,text);
  }
  for (const text of ['rain','rainbows','76374760','']) {
    assert.equal(isSolved(22,{text}),false,text);
  }
});

test('The tray appears half a second after the final star lands',()=>{
  assert.equal(puzzles[11].stars,1);
  for (const count of [1,2,3,4,5]) {
    assert.equal(revealDelay(count)-(starStart+(count-1)*interval+shine),500);
  }
});
