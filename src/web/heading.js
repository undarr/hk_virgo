const rad = Math.PI / 180;
const bearing = degrees => ((Math.round(degrees) % 360) + 360) % 360;

// Only north-referenced events can orient a north-up map. The ordinary
// deviceorientation event may also fire with a relative, arbitrary yaw.
export function headingFrom(event, screenAngle = 0) {
  const compass = event.webkitCompassHeading;
  if (compass != null) {
    // WebKit reports a compass bearing directly, clockwise from north.
    if (!Number.isFinite(compass) || compass < 0 || compass > 360 || event.webkitCompassAccuracy < 0) return null;
    return bearing(compass + screenAngle);
  }
  if (!(event.absolute || event.type === 'deviceorientationabsolute') ||
      !Number.isFinite(event.alpha) || event.alpha < 0 || event.alpha > 360) return null;
  if (!Number.isFinite(event.beta) || !Number.isFinite(event.gamma)) return bearing(screenAngle - event.alpha);

  // W3C Device Orientation, Z-X'-Y'' rotation. Project the display's top
  // edge direction onto the ground, correcting for landscape before yaw.
  const b=event.beta*rad, g=event.gamma*rad, s=screenAngle*rad;
  const x=Math.sin(s), y=Math.cos(s);
  const sb=Math.sin(b), cb=Math.cos(b), sg=Math.sin(g), cg=Math.cos(g);
  const east=x*cg, north=x*sb*sg+y*cb, up=y*sb-x*cb*sg;
  // When upright the top points into the sky. Blend towards the rear
  // camera axis as elevation passes 45°, avoiding a flip at vertical.
  const mix=Math.max(0, Math.min(1, (up-Math.SQRT1_2)/(1-Math.SQRT1_2)));
  const dx=east*(1-mix)-sg*mix;
  const dy=north*(1-mix)+sb*cg*mix;
  if (Math.hypot(dx,dy)<1e-6) return null;
  return bearing(Math.atan2(dx,dy)/rad - event.alpha);
}

export function watchHeading(view, publish) {
  const screen=view.screen.orientation;
  let sample=null;
  function update() {
    const angle=screen?.angle ?? view.orientation ?? 0;
    publish(sample ? headingFrom(sample,angle) : null);
  }
  function read(event) {
    if (view.document.hidden) return;
    // Ignore intervening relative events, but clear a rejected fix from
    // the compass itself so an invalid bearing never stays on the map.
    if (event.type!=='deviceorientationabsolute' && !event.absolute &&
        event.webkitCompassHeading == null && !(event.webkitCompassAccuracy < 0)) return;
    sample=event;
    update();
  }
  function reset() {
    sample=null;
    publish(null);
  }
  view.addEventListener('deviceorientationabsolute',read);
  view.addEventListener('deviceorientation',read);
  screen?.addEventListener?.('change',update);
  view.addEventListener('orientationchange',update);
  view.document.addEventListener('visibilitychange',reset);
  view.addEventListener('pagehide',reset);
  return ()=>{
    view.removeEventListener('deviceorientationabsolute',read);
    view.removeEventListener('deviceorientation',read);
    screen?.removeEventListener?.('change',update);
    view.removeEventListener('orientationchange',update);
    view.document.removeEventListener('visibilitychange',reset);
    view.removeEventListener('pagehide',reset);
  };
}
