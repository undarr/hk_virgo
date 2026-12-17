// Access is scoped to this page. A lesson tap or explicit compass tap may
// request it. The same pending request survives a map change or remount.
let decision = null;
let pending;
const subscribers = new Set();
export function onHeadingAccessChange(listener) {
  subscribers.add(listener);
  return ()=>subscribers.delete(listener);
}

export function headingAccess() {
  return typeof window.DeviceOrientationEvent?.requestPermission === 'function' ? decision : true;
}

export function enableHeading() {
  if (headingAccess()===true) return Promise.resolve(true);
  if (!pending) pending=(async()=>{
    try { return await window.DeviceOrientationEvent.requestPermission(true)==='granted'; }
    catch { return false; }
  })().then(granted=>{
    decision=granted;
    pending=null;
    subscribers.forEach(notify=>notify());
    return granted;
  });
  return pending;
}
