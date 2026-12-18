import test from 'node:test';
import assert from 'node:assert/strict';
import { storyArchive } from '../src/scenes/storyArchive.js';
import { puzzles } from '../src/journey/puzzles.js';
import { existsSync } from 'node:fs';
import { journey, puzzleIds, puzzleAction, pieceArt, slots, albumOrder, collectedPieces } from '../src/journey/flow.js';
import { nextBox } from '../src/journey/paintArrival.js';
import { INITIAL_TASKS, withinFence, isPointInPolygon, taskPolygons, locationStatus } from '../src/web/district.js';

test('Every map entry opens its arrival card before the original background story', () => {
  const starts = Object.values(INITIAL_TASKS);
  assert.equal(starts.length, 8);
  for (const { id, scene } of starts) {
    const route = journey(id);
    assert.equal(route.arrival, scene);
    assert.equal(route.story, id * 10 + 9);
    assert.equal(route.puzzle, id === 6 ? null : id * 10 + 1);
    const [x,y,w,h] = nextBox(id);
    assert.ok(x > 0 && y > 0 && x+w <= 366 && y+h <= 650);
    assert.ok(existsSync('public' + pieceArt(id)));
  }
  assert.equal(new Set(Object.values(slots).map(([x,y]) => x+','+y)).size,9);
  assert.deepEqual(journey(9), { arrival:90, story:99, puzzle:91 });
});

test('The compass flies to the centre of the nine-piece board and all eight stations fit around it', () => {
  assert.equal(pieceArt(9), '/90_1.png');
  assert.ok(existsSync('public'+pieceArt(9)));
  const [left,top,w,h] = slots[9];
  assert.equal(albumOrder[4],9);
  assert.equal(left+w/2,471);
  assert.deepEqual(Object.keys(slots),[...Object.keys(INITIAL_TASKS),'9']);
  for(const [x,y] of Object.values(slots)){
    assert.ok([left-w,left,left+w].includes(x));
    assert.ok([top-h,top,top+h].includes(y));
  }
});

test('Only earning the compass counts it. Switching demo stations never creates or drops it',()=>{
  assert.deepEqual(collectedPieces({9:true},false),[]);
  assert.deepEqual(collectedPieces({9:true},true),['9']);
  assert.deepEqual(collectedPieces({9:false,2:true},true),['2','9']);
  const all=collectedPieces(Object.fromEntries(albumOrder.map(id=>[id,true])),true);
  assert.equal(new Set(all).size,9);
  assert.equal(all.length,9);
});

test('Puzzle actions include the second Sycamore puzzle and follow the extra piano and clock controls', () => {
  assert.deepEqual(puzzleIds, [11,21,22,31,41,51,71,81,91]);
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
  assert.equal(locationStatus(coords,true).activeTask,null);
});

test('All eight opening illustrations and the historical archive photo ship with the web app', () => {
  for (const name of ['sycamore','after2','kaShan',...Array.from({length:8},(_,i)=>'opening-'+(i+1))]) {
    assert.ok(existsSync('public/journey/'+name+'.webp'),name);
  }
});

test('The 15 annotated story screens pair each illustration with its own captioned source', () => {
  const pages = Object.values(storyArchive).flat().filter(Boolean);
  assert.equal(pages.length,15);
  assert.equal(new Set(pages.flat().map(p=>p.src)).size,32);
  assert.equal(new Set(pages.flat().map(p=>p.illustration)).size,32);
  for (const {src,illustration,alt,caption} of pages.flat()) {
    assert.ok(existsSync('public'+src),src);
    if (src.endsWith('-marked.jpg')) {
      assert.equal(illustration,src.replace(/\.jpg$/,'.webp'));
    } else {
      assert.equal(illustration,src.endsWith('/i03-2.webp')
        ? '/journey/cinema-study.png' : src.replace('/archive/','/story-ink/').replace(/\.jpg$/,'.webp'));
    }
    assert.ok(existsSync('public'+illustration),illustration);
    assert.ok(alt && caption);
  }
  assert.ok(storyArchive['after-5'][1][0].src.includes('e13'));
  assert.equal(puzzles[31].stars,4);
});

test('The headland tutorial keeps the five coastlines separate from the 1924 map', () => {
  const [maps, district] = storyArchive['before-9'];
  assert.deepEqual(maps.map(m=>m.alt),['白馬咀','短咀','大浪咀','尖沙咀','石塘咀']);
  assert.equal(new Set(maps.map(m=>m.coast)).size,5);
  for (const map of maps) assert.match(map.coast,/^M\d/);
  assert.equal(district.length,1);
  assert.equal(district[0].src,'/archive/c03-1.webp');
  assert.equal(district[0].coast,undefined);
});

test('E03 keeps the sales notice first and opens the street photograph from the second ink plate', () => {
  const [notice, street] = storyArchive['before-5'][0];
  assert.match(notice.caption,/1975 年大同新邨開售資料.*角醒/);
  assert.equal(street.illustration,'/story-ink/e03-2.webp');
  assert.equal(street.src,'/archive/e03-2.webp');
  assert.equal(street.caption,'大同新邨街景');
});

test('F03 pairs the annotated aerial and panorama with the matching sources in that order', () => {
  const [aerial,panorama] = storyArchive['before-3'][0];
  assert.equal(aerial.src,'/archive/f03-1-marked.jpg');
  assert.match(aerial.caption,/航空照片.*CSDI/);
  assert.equal(panorama.src,'/archive/f03-2-marked.jpg');
  assert.match(panorama.caption,/京士柏.*亞細亞火油庫.*《九龍照舊》/);
});

test('Lui Seng Chun keeps the cinema map, study, exterior and poster until after the puzzle', () => {
  const before = storyArchive['before-4'];
  assert.deepEqual(before.map(page=>page.map(p=>p.src)), [
    ['/archive/i30-1.webp'], ['/archive/i30-2.webp'],
  ]);
  for (const photo of before.flat()) {
    assert.match(photo.caption,/雷生春/);
    assert.doesNotMatch(photo.caption,/戲院|好世界|洋樓/);
  }
  const [gallery] = storyArchive['after-4'];
  assert.deepEqual(gallery.map(p=>p.src), [
    '/archive/i03-1.webp','/archive/i03-2.webp','/archive/i03-3.webp','/archive/i10-1.webp',
  ]);
  assert.equal(gallery[1].illustration,'/journey/cinema-study.png');
});
