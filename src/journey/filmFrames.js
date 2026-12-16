// These are frames from the approved V4 cut, in film order. The tray can
// shuffle without changing the answer or the identity of a placed frame.
export const filmFrames = [
  {id:1, label:'雙頂廠房', second:10},
  {id:2, label:'船塢閘門', second:24},
  {id:3, label:'船邊工人', second:30},
  {id:4, label:'海旁油罐', second:45},
].map(({id,label,second})=>({
  id,label,src:'/harbour/frame-'+second+'.webp',detail:'/harbour/frame-'+second+'-detail.webp',
}));

export function shuffledFrames() {
  const tray=filmFrames.slice();
  for (let i=tray.length-1;i>0;i--) {
    const j=Math.floor(Math.random()*(i+1));
    [tray[i],tray[j]]=[tray[j],tray[i]];
  }
  if (tray.every((frame,i)=>frame===filmFrames[i])) tray.push(tray.shift());
  return tray;
}

// Each still can occur only once. Dragging a placed photo swaps positions;
// a displaced unplaced photo always remains available in the tray.
export function placeFrame(slots, frame, destination) {
  if (!filmFrames.some(f=>f.id===frame) || !Number.isInteger(destination) ||
      destination<0 || destination>=slots.length) return slots;
  const origin=slots.indexOf(frame);
  if (origin===destination) return slots;
  const next=slots.slice();
  if (origin!==-1) next[origin]=slots[destination];
  next[destination]=frame;
  return next;
}

export function filmComplete(slots) {
  return slots?.length===filmFrames.length && filmFrames.every(({id},i)=>slots[i]===id);
}
