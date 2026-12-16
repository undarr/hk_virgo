import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { filmHeight } from '../src/scenes/harbour/filmSource.js';

const desktop = { width: 1440, height: 900 };
const phone = { width: 390, height: 844, touch: true };

test('data saving and slow networks take priority even on a large screen', () => {
  for (const connection of [
    { saveData: true, downlink: 10 },
    { effectiveType: 'slow-2g' },
    { effectiveType: '2g' },
    { effectiveType: '3g' },
    { downlink: 1.2 },
  ]) {
    assert.equal(filmHeight({ ...desktop, connection }), 360);
  }
  assert.equal(filmHeight({ ...phone, reducedData: true }), 360);
});

test('phones, tablets, small windows and mobile data stay at 540p', () => {
  assert.equal(filmHeight(phone), 540);
  assert.equal(filmHeight({ ...desktop, touch: true }), 540);
  assert.equal(filmHeight({ width: 820, height: 1180 }), 540);
  assert.equal(filmHeight({ ...desktop, connection: { type: 'cellular' } }), 540);
  assert.equal(filmHeight({ ...desktop, connection: { downlink: 2 } }), 540);
});

test('constrained clients fetch one smaller film even on a fast network', () => {
  assert.equal(filmHeight({ ...desktop, cores:4 }), 540);
  assert.equal(filmHeight({ ...desktop, cores:2 }), 360);
  assert.equal(filmHeight({ ...phone, memory:2 }), 360);
  assert.equal(filmHeight({ ...desktop, cores:8, memory:8 }), 720);
});

test('desktop playback uses 720p when bandwidth is sufficient or unknown', () => {
  assert.equal(filmHeight(desktop), 720);
  assert.equal(filmHeight({ ...desktop, connection: { downlink: 8 } }), 720);
});

for (const [height, budget] of [[360, 2_700_000], [540, 5_200_000], [720, 9_300_000]]) {
  test(`${height}p MP4 stays within the data budget and starts before downloading the whole film`, () => {
    const film = readFileSync(new URL(`../public/harbour/dock-${height}.mp4`, import.meta.url));
    assert.ok(film.length <= budget, `${film.length} bytes exceeds ${budget}`);
    assert.equal(film.toString('ascii', 4, 8), 'ftyp');
    const moov = film.indexOf('moov');
    assert.ok(moov > 0 && moov < film.indexOf('mdat'), 'MP4 requires fast start');
  });
}
