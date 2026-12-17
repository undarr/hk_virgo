import test from 'node:test';
import assert from 'node:assert/strict';
import { headingFrom, watchHeading } from '../src/web/heading.js';

test('a stationary phone can point in all four directions with either sensor format',()=>{
  for (const heading of [0,90,180,270,359]) {
    assert.equal(headingFrom({webkitCompassHeading:heading,alpha:7}),heading);
    for (const beta of [0,30,60,89,90,91]) {
      const fix={absolute:true,alpha:360-heading,beta,gamma:0};
      assert.equal(headingFrom(fix),heading);
    }
  }
  assert.equal(headingFrom({absolute:true,alpha:0.2,beta:0,gamma:0}),0);
});

test('absolute readings follow the top of the rotated display and compensate for tilt',()=>{
  // The same north-facing phone, in either landscape direction.
  assert.equal(headingFrom({absolute:true,alpha:90,beta:0,gamma:-35},90),0);
  assert.equal(headingFrom({absolute:true,alpha:270,beta:0,gamma:85},270),0);
  assert.equal(headingFrom({absolute:true,alpha:180,beta:-35,gamma:0},180),0);
  // Simultaneous pitch and roll. At vertical use the camera axis.
  assert.equal(headingFrom({absolute:true,alpha:0,beta:90,gamma:30}),330);
  assert.equal(headingFrom({absolute:true,alpha:0,beta:30,gamma:30},90),74);
  assert.equal(headingFrom({absolute:true,alpha:0,beta:-90,gamma:0}),null);
  assert.equal(headingFrom({webkitCompassHeading:90,alpha:10,beta:50,gamma:12},270),0);
});

test('relative yaw, invalid compass fixes and GPS course are never used as a bearing',()=>{
  for (const e of [{alpha:42,beta:0,gamma:0},{coords:{heading:72}},
    {absolute:true,alpha:NaN},{type:'deviceorientationabsolute',alpha:-1},
    {webkitCompassHeading:-1},{webkitCompassHeading:180,webkitCompassAccuracy:-1}]) {
    assert.equal(headingFrom(e),null);
  }
});

test('screen rotation recalculates without motion, stale bearings clear, listeners detach',()=>{
  const view=new EventTarget();
  const screen=Object.assign(new EventTarget(),{angle:0});
  view.screen={orientation:screen};
  view.document=new EventTarget();
  const results=[];
  const stop=watchHeading(view,h=>results.push(h));
  const emit=(type,data)=>view.dispatchEvent(Object.assign(new Event(type),data));
  emit('deviceorientationabsolute',{alpha:315,beta:0,gamma:0});
  emit('deviceorientation',{alpha:82,absolute:false});
  screen.angle=90;
  screen.dispatchEvent(new Event('change'));
  emit('deviceorientationabsolute',{alpha:null});
  emit('deviceorientation',{webkitCompassHeading:300});
  emit('deviceorientation',{webkitCompassHeading:-1});
  emit('deviceorientation',{webkitCompassHeading:180});
  view.document.hidden=true;
  view.document.dispatchEvent(new Event('visibilitychange'));
  emit('deviceorientation',{webkitCompassHeading:20});
  view.document.hidden=false;
  view.document.dispatchEvent(new Event('visibilitychange'));
  emit('deviceorientation',{webkitCompassHeading:260});
  emit('pagehide');
  stop();
  emit('deviceorientationabsolute',{alpha:100});
  screen.dispatchEvent(new Event('change'));
  assert.deepEqual(results,[45,135,null,30,null,270,null,null,350,null]);
});

test('Heading permission follows the lesson gesture, coalesces requests and allows retry after denial',async t=>{
  const {enableHeading,headingAccess,onHeadingAccessChange}=await import('../src/web/headingAccess.js');
  let calls=0;
  globalThis.window={DeviceOrientationEvent:{requestPermission:async absolute=>{
    assert.equal(absolute,true);
    return ++calls===1?'denied':'granted';
  }}};
  t.after(()=>{delete globalThis.window;});
  const changes=[];
  const stop=onHeadingAccessChange(()=>changes.push(headingAccess()));
  assert.equal(headingAccess(),null);
  assert.deepEqual(await Promise.all([enableHeading(),enableHeading()]),[false,false]);
  assert.equal(await enableHeading(),true);
  assert.equal(await enableHeading(),true);
  assert.equal(calls,2);
  assert.deepEqual(changes,[false,true]);
  stop();
});
