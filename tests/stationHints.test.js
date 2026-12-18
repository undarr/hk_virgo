import test from 'node:test';
import assert from 'node:assert/strict';
import { gateHints, posterHints, posterSteps, needsWarning, stationHints } from '../src/journey/stationHints.js';
import { caseGroups, directions, isSolved, letters, puzzles } from '../src/journey/puzzles.js';
import { puzzleIds } from '../src/journey/flow.js';

test('Every playable puzzle ends with a protected answer and has a safe first clue',()=>{
  for (const id of puzzleIds) {
    const task=id===22 ? 22 : Math.floor(id/10);
    const pages=stationHints[task];
    const count=Object.keys(pages).length;
    assert.ok(count>=2);
    assert.equal(needsWarning(task,1,count,0),false);
    assert.equal(needsWarning(task,count,count,count-1),true);
    assert.equal(needsWarning(task,count,count,count),false);
    if (puzzles[id].answer) {
      assert.ok(isSolved(id,{text:pages[count]}));
      for (let i=1;i<count;i++) assert.ok(!String(pages[i]).includes(pages[count]));
    }
  }
});

test('The illustrated solutions can be played back into each non-text puzzle',()=>{
  const last=task=>Object.values(stationHints[task]).at(-1);
  const park=Object.fromEntries(last(1));
  const words=['左上','右上','左下','右下','中間'].map(key=>park[key]).join('');
  assert.ok(isSolved(11,{tiles:Array.from(words,c=>letters.indexOf(c)+1)}));
  assert.ok(isSolved(51,{tiles:last(5).map(frame=>frame.id)}));
  const report=Object.fromEntries(last(7));
  const choices=caseGroups.flatMap(([group,options])=>report[group].split('、').map(
    name=>options.find(([,label])=>label===name)[0]
  ));
  assert.ok(isSolved(71,{time:report['案發時間'],choices}));
  assert.ok(isSolved(91,{choices:Array.from(last(9),c=>directions.findIndex(([name])=>name===c)+1)}));
});

test('Sycamore part one gives the brush tip and four digits before the worked example and spoiler',()=>{
  const pages=Object.values(stationHints[2]);
  assert.equal(pages.length,4);
  assert.equal(pages[0].replaceAll('\n',''),'請觀察圖片，找出缺失的部分。可放大圖片使用畫筆功能。');
  assert.equal(pages[1],'頭四個數字是 7637');
  assert.match(pages[2],/補成「日」字/);
  assert.equal(pages[3],puzzles[21].answer);
  assert.deepEqual(pages.map((_,i)=>needsWarning(2,i+1,pages.length,0)),[false,false,false,true]);
});

test('Ka Shan gives four clues before the protected film title',()=>{
  const pages=Object.values(gateHints);
  assert.equal(pages.length,5);
  assert.equal(pages[2],'鐵閘之間代表著不同電影。');
  assert.match(pages[3],/留意藍黃綠色三個鐵閘/);
  assert.equal(pages[4],puzzles[31].answer);
  assert.deepEqual(pages.map((_,i)=>needsWarning(3,i+1,5,0)),[false,false,false,false,true]);
  assert.equal(needsWarning(3,5,5,5),false);
});

test('The first piano hint points to the children before the second shows the keys',()=>{
  assert.equal(stationHints[8][1],'請找出小朋友圖案的位置。');
  assert.equal(stationHints[8][2].image,'8h');
});

test('The first poster clue combines the three clues, then adds only one character at a time',()=>{
  const [intro,...steps]=Object.values(posterHints);
  assert.match(intro,/海報代表一個字.*X 的排列.*橙色/s);
  assert.deepEqual(steps,['好','好世','好世界','好世界洋','好世界洋樓']);
  assert.equal(steps.at(-1),puzzles[41].answer);
});

test('Each poster explains its own character in order without revealing later tiles',()=>{
  for (const [i,pattern] of [/女.*子.*好/s,/蝶.*右上角.*世/s,/貓.*田.*人.*蜥.*丿丨.*界/s].entries()) {
    const {index,text}=posterSteps[i+2];
    assert.equal(index,i);
    assert.match(text,pattern);
    for(const later of puzzles[41].answer.slice(i+1)) assert.ok(!text.includes(later));
  }
  assert.ok(!posterSteps[5].text.includes(puzzles[41].answer));
});

test('Only explicit reveals unlock the next character. Other stations keep their final warning',()=>{
  assert.equal(needsWarning(4,1,6,0),false);
  assert.equal(needsWarning(4,2,6,0),false);
  for (let page=3;page<=6;page++) {
    assert.equal(needsWarning(4,page,6,page-1),true);
    assert.equal(needsWarning(4,page,6,page),false);
    assert.equal(needsWarning(4,page-1,6,page),false);
  }
  for (const task of [1,2,22,5,7,8,9]) {
    const count=Object.keys(stationHints[task]).length;
    assert.equal(needsWarning(task,count-1,count,0),false);
    assert.equal(needsWarning(task,count,count,0),true);
    assert.equal(needsWarning(task,count,count,count),false);
  }
});
