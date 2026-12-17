// Private to the demo entry. Each sample is inside a real task polygon.
export const samples = {
  0: [22.322,114.162],
  1: [22.32358,114.16034], 2: [22.32600,114.16316],
  3: [22.32002,114.16119], 4: [22.32490,114.16474],
  5: [22.32140,114.16028], 6: [22.32422,114.16069],
  7: [22.32035,114.16185], 8: [22.32143,114.16476],
};

const steps = { ArrowUp:[1,0], ArrowRight:[0,1], ArrowDown:[-1,0], ArrowLeft:[0,-1] };
const stepMetres = 10;
const north = 111320, east = north * Math.cos(samples[0][0] * Math.PI / 180);
// Leave room to cross the district boundary and walk back on the local street map.
const reach = 650;

export function demoPosition() {
  let [latitude,longitude] = samples[0];
  let index = 0;
  const listeners = new Map();
  function notify(listener) {
    listener({coords:{latitude,longitude}});
  }
  return {
    watchPosition(listener) {
      listeners.set(++index,listener);
      notify(listener);
      return index;
    },
    clearWatch(id) { listeners.delete(id); },
    select(id) {
      [latitude,longitude] = samples[id] ?? samples[0];
      listeners.forEach(notify);
    },
    follow(point) {
      [latitude,longitude]=point;
      listeners.forEach(notify);
    },
    move(key) {
      if (!Object.hasOwn(steps,key)) return false;
      const [dy,dx] = steps[key];
      const lat = latitude + dy * stepMetres / north;
      const lon = longitude + dx * stepMetres / east;
      if (Math.abs(lat-samples[0][0])*north > reach || Math.abs(lon-samples[0][1])*east > reach) return false;
      latitude = lat;
      longitude = lon;
      listeners.forEach(notify);
      return true;
    },
  };
}

// Interpolate the plotted segments at an accelerated pace. End on the
// original coordinate so a narrow target never loses its last sample.
export function* stepsAlong(points) {
  for (let i=1;i<points.length;i++) {
    const [y,x]=points[i-1], [a,b]=points[i];
    const n=Math.ceil(Math.hypot((a-y)*north,(b-x)*east)/8);
    for (let j=1;j<n;j++) yield [y+(a-y)*j/n,x+(b-x)*j/n];
    yield points[i];
  }
}
