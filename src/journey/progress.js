import { albumOrder, journey, puzzleIds } from './flow.js';
import { letters, sockets } from './puzzles.js';
import { filmFrames } from './filmFrames.js';

const scenes = new Set([1,2,3,5,6,7,8,57,58,...puzzleIds]);
for (const id of albumOrder) {
  const {arrival,story} = journey(id);
  scenes.add(arrival);
  scenes.add(story);
}

const integer = (n,max) => Number.isInteger(n) && n>=0 && n<=max;
const array = v => Array.isArray(v) ? v : [];
const isBoard = (tiles, size, limit) => Array.isArray(tiles) && tiles.length===size &&
  tiles.every(n=>n===null || (n>0 && integer(n,limit)));

function readDraft(id, draft) {
  if (id===11) {
    const valid = tiles=>isBoard(tiles,sockets.length,letters.length);
    if (valid(draft.tiles)) return {tiles:draft.tiles,history:array(draft.history).slice(-40).filter(valid)};
  } else if (id===51) {
    const n=filmFrames.length;
    const valid=tiles=>{
      if (!isBoard(tiles,n,n)) return false;
      const placed=tiles.filter(Boolean);
      return new Set(placed).size===placed.length;
    };
    if (valid(draft.tiles)) return {tiles:draft.tiles,history:array(draft.history).slice(-24).filter(valid)};
  } else if (id===71 || id===91) {
    const keys=array(draft.choices).filter(n=>n>0 && integer(n,id===91?4:12));
    return {choices:[...new Set(keys)]};
  } else {
    const text=typeof draft.text==='string' ? draft.text.slice(0,256) : '';
    if (id!==21) return {text};
    // Bound the vector notepad, never store a bitmap or live pointer events.
    const lines=[];
    let budget=96000;
    for (const line of array(draft.lines).slice(-256).reverse()) {
      const {color,d}=line ?? {};
      if (typeof d!=='string' || d.length>budget || typeof color!=='string' || !/^#[0-9a-f]{6}$/i.test(color) ||
          !/^M[-0-9 ]+h\.01(?:L[-0-9 ]+)*$/.test(d)) continue;
      lines.push({color,d});
      budget-=d.length;
    }
    return {text,lines:lines.reverse()};
  }
}

// Explicit allowlist for both reading and writing. Never persist coordinates,
// permissions, overlays, timers, DOM objects or animation states.
export function checkpoint(data, demo) {
  const state=data ?? {};
  const completed={};
  for (const id of albumOrder) if (state.completed?.[id]===true) completed[id]=true;
  const compassEarned=state.compassEarned===true;
  const after=albumOrder.includes(state.after) ? state.after : 9;
  const guide=integer(state.guide,3) ? state.guide : 0;
  let scene=scenes.has(state.scene) ? state.scene : 1;
  if (!demo) {
    // Only a collected centre piece unlocks station bookmarks. Retain
    // existing fragments, but discard a simulator's temporary map flag.
    if (compassEarned) completed[9]=true;
    else delete completed[9];
    // Older saves placed the prologue before GPS guidance. Rejoin at
    // the permission page if a required step is missing.
    if (scene >= 7 && guide < 3) scene=3;
    else if (!compassEarned && scene >= 8 && scene < journey(9).arrival) scene=5;
  }
  const drafts={};
  for (const id of puzzleIds) {
    if (!state.drafts?.[id]) continue;
    const draft=readDraft(id,state.drafts[id]);
    if (draft) drafts[id]=draft;
  }
  return {
    scene, after, completed, compassEarned, drafts,
    ...(scene===8 && after===9 && compassEarned && state.recallPending===true && {recallPending:true}),
    page:scene===state.scene && integer(state.page,255) ? state.page : 0,
    guide,
    time:typeof state.time==='string' && /^(?:0[1-9]|1[0-2]):[0-5]\d$/.test(state.time) ? state.time : '12:00',
    ...(demo && {station:integer(state.station,8) ? state.station : 0}),
  };
}

// Checkpoint the destination as soon as the player acts, including the time
// spent developing the film or flying the piece into its slot.
export function resumeScene(scene,after) {
  if (scene===9) return journey(after).history ?? 8;
  return scene===23 ? 22 : scene;
}

export function openProgress(simulate, getStorage=()=>window.localStorage) {
  const demo=import.meta.env?.MODE !== 'production' && simulate;
  const key='hkvirgo.progress.v1.'+(demo?'demo':'web');
  function read() {
    const raw=getStorage().getItem(key);
    if (!raw) return {};
    try { return JSON.parse(raw) ?? {}; } catch { return {}; }
  }
  let data;
  try { data=read(); } catch { /* The first save also checks for unavailable storage. */ }
  // A fresh run marker prevents a background tab restoring an erased game.
  const run=Number.isSafeInteger(data?.run) ? data.run : 0;
  const initial=checkpoint(data,demo);
  function write(state) {
    try {
      const disk=read();
      if ((Number.isSafeInteger(disk.run) ? disk.run : 0)!==run) return 'stale';
      const next=checkpoint(state,demo);
      for (const id of albumOrder) {
        if (id!==9 && disk.completed?.[id]===true) next.completed[id]=true;
      }
      if (disk.compassEarned===true) next.compassEarned=true;
      getStorage().setItem(key,JSON.stringify({...next,run}));
      return 'saved';
    } catch { return 'unavailable'; }
  }
  let status='saved';
  const listeners=new Set();
  const subscribe=listener=>{
    listeners.add(listener);
    return ()=>listeners.delete(listener);
  };
  function save(state) {
    const result=write(state);
    if (result!==status) {
      status=result;
      listeners.forEach(notify=>notify());
    }
    return status;
  }
  function reset() {
    try {
      // Replace only this game's record in a single write.
      getStorage().setItem(key,JSON.stringify({run:Date.now()}));
      return true;
    } catch {
      try { getStorage().removeItem(key); return true; } catch { return false; }
    }
  }
  return {initial,save,reset,subscribe,getStatus:()=>status};
}
