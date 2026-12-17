import test from 'node:test';
import assert from 'node:assert/strict';
import { checkpoint, openProgress, resumeScene } from '../src/journey/progress.js';
import { albumOrder, collectedPieces } from '../src/journey/flow.js';

function browser() {
  const values=new Map([['unrelated','kept']]);
  const storage={getItem:key=>values.get(key) ?? null,setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)};
  return {values,open:(demo=true)=>openProgress(demo,()=>storage)};
}

test('Restore map tutorial and station, keeping the simulated gate separate from the earned compass',()=>{
  const {open}=browser();
  const draft={scene:5, guide:2, station:3, completed:{9:true,1:true}, coords:{lat:22,lon:114}};
  assert.equal(open().save(draft),'saved');
  const restored=open().initial;
  assert.equal(restored.scene,5);
  assert.equal(restored.guide,2);
  assert.equal(restored.station,3);
  assert.equal(restored.completed[9],true);
  assert.deepEqual(collectedPieces(restored.completed,restored.compassEarned),['1']);
  assert.equal('coords' in restored,false);
  assert.equal(open(false).initial.scene,1);
  open(false).save(draft);
  assert.equal('station' in open(false).initial,false);
});

test('A real game ignores simulated progress and cannot resume beyond a missing tutorial',()=>{
  const {open}=browser();
  const stop={scene:31,station:3,page:2,completed:{3:true,9:true},guide:3};
  open().save(stop);
  assert.equal(open(false).initial.scene,1);
  assert.equal(open().initial.scene,31);
  for (const scene of [7,90,99,91,31,57,69]) {
    const restored=checkpoint({...stop,scene,guide:0},false);
    assert.deepEqual([restored.scene,restored.page],[3,0]);
  }
  for (const scene of [8,10,21,31,49,57,58,69,81]) {
    const restored=checkpoint({...stop,scene},false);
    assert.deepEqual([restored.scene,restored.page,restored.completed],[5,0,{3:true}]);
  }
  for (const scene of [7,90,99,91]) {
    const restored=checkpoint({...stop,scene},false);
    assert.deepEqual([restored.scene,restored.page],[scene,2]);
  }
  open(false).save({...stop,compassEarned:true,drafts:{31:{text:'無'}}});
  const reloaded=open(false).initial;
  assert.deepEqual([reloaded.scene,reloaded.completed,reloaded.drafts[31].text],[31,{3:true,9:true},'無']);
  assert.equal('station' in reloaded,false);
});

test('End-of-puzzle effects resume on the next playable page, including the split puzzle and film',()=>{
  assert.equal(resumeScene(23,9),22);
  assert.equal(resumeScene(9,5),58);
  assert.equal(resumeScene(9,9),8);
  assert.equal(resumeScene(9,6),8);
  assert.equal(resumeScene(57,9),57);
  const {open}=browser();
  const completed=Object.fromEntries(albumOrder.map(id=>[id,true]));
  open().save({scene:8,page:1,after:7,completed,compassEarned:true});
  const state=open().initial;
  assert.deepEqual([state.scene,state.page,state.after],[8,1,7]);
  assert.equal(collectedPieces(state.completed,state.compassEarned).length,9);
});

test('Undo stacks, freehand strokes and partial answers survive browser relaunch',()=>{
  const {open}=browser();
  const empty=Array(11).fill(null);
  const drafts={
    11:{tiles:[10,...empty.slice(1)],history:[empty]},
    21:{text:'763',lines:[{d:'M0 10h.01L8 44',color:'#c82e20'}]},22:{text:'彩'},
    51:{tiles:[null,2,null,4],history:[[null,2,null,null]]},
    71:{choices:[1,3,6]},91:{choices:[2]},
  };
  open().save({scene:71,time:'02:00',drafts});
  const state=open().initial;
  assert.equal(state.time,'02:00');
  assert.deepEqual(state.drafts,drafts);
});

test('Damaged and unexpected fields do not break startup or grant pieces',()=>{
  const {values,open}=browser();
  open().save({scene:11});
  values.set('hkvirgo.progress.v1.demo','{invalid');
  assert.equal(open().initial.scene,1);
  const damaged=checkpoint({scene:999,guide:42,time:'23:30',page:-2,completed:{8:'no'},station:11,
    drafts:{11:{tiles:[1]},51:{tiles:[1,1,null,null]},71:{choices:[1,1,999]},21:{lines:[null,{}]}}},true);
  assert.deepEqual([damaged.scene,damaged.guide,damaged.time,damaged.page,damaged.station],[1,0,'12:00',0,0]);
  assert.deepEqual(damaged.completed,{});
  assert.deepEqual(damaged.drafts,{21:{lines:[],text:''},71:{choices:[1]}});
});

test('A second tab cannot lose earned pieces or overwrite a confirmed restart',()=>{
  const {open,values}=browser();
  const a=open(), b=open();
  a.save({scene:8,compassEarned:true,completed:{9:true}});
  b.save({scene:8,completed:{3:true}});
  const saved=open().initial;
  assert.deepEqual(collectedPieces(saved.completed,saved.compassEarned),['3','9']);
  open(false).save({scene:7,page:2,guide:3});
  assert.equal(a.reset(),true);
  assert.equal(b.save(saved),'stale');
  assert.deepEqual(open().initial,checkpoint({},true));
  assert.equal(values.get('unrelated'),'kept');
  assert.equal(open(false).initial.page,2);
});

test('Blocked storage and exceeded quota leave the game playable and report a failed save',()=>{
  const blocked=openProgress(true,()=>{throw new Error('storage denied');});
  assert.equal(blocked.initial.scene,1);
  assert.equal(blocked.save({scene:21}),'unavailable');
  assert.equal(blocked.reset(),false);
  const full=openProgress(true,()=>({getItem:()=>'{"scene":31}',setItem:()=>{throw new Error('full');}}));
  assert.equal(full.initial.scene,31);
  assert.equal(full.save({scene:5}),'unavailable');
});

test('The first compass lesson survives a reload and never replaces an existing story or grants a piece',()=>{
  const {open}=browser();
  const won={scene:resumeScene(9,9),guide:3,after:9,compassEarned:true,completed:{9:true},recallPending:true};
  open(false).save(won);
  assert.equal(open(false).initial.recallPending,true);
  open(false).save({...won,recallPending:false});
  assert.equal(open(false).initial.recallPending,undefined);
  for (const change of [{scene:5},{after:4},{compassEarned:false},{recallPending:undefined}]) {
    assert.equal(checkpoint({...won,...change},false).recallPending,undefined);
  }
});
