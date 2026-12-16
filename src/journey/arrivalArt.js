import { artwork } from '../web/art';
import { pieceArt } from './flow';

// Keep only the current stop decoded. The map and the arrival canvas share
// the same two images, including the in-flight request on a cold visit.
let current;
export function arrivalArt(task) {
  if (current?.task === task) return current.ready;
  const source = new Image(), paper = new Image();
  source.src = artwork(pieceArt(task));
  paper.src = artwork('/alpha-v4-1/intro-bg.png');
  const decode = img => img.decode ? img.decode() : new Promise(resolve=>{
    if (img.complete) resolve();
    else img.onload=img.onerror=resolve;
  });
  const ready = Promise.allSettled([decode(source), decode(paper)]).then(() => {
    if ((!source.naturalWidth || !paper.naturalWidth) && current?.ready === ready) current = null;
    return { source, paper };
  });
  current = {task, ready};
  return ready;
}
