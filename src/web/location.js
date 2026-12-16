// Each watch belongs to one visit to the map or the piano. A late response from a cancelled
// request must never unlock a location or replace a more recent GPS fix.
export function watchLocation(provider, onChange, secure = window.isSecureContext) {
  const failure = reason => ({ coords: null, reason });
  if (!secure || !provider?.watchPosition) {
    onChange(failure(secure ? 'unsupported' : 'insecure'));
    return () => {};
  }

  let stopped = false;
  let watchId;
  const cancel = () => {
    if (stopped) return;
    stopped = true;
    if (watchId != null) provider.clearWatch(watchId);
  };
  const error = ({ code }) => {
    if (stopped) return;
    onChange(failure(code === 1 ? 'denied' : code === 3 ? 'timeout' : 'unavailable'));
    if (code === 1) cancel();
  };
  try {
    watchId = provider.watchPosition(({ coords }) => {
      if (stopped) return;
      const { latitude: lat, longitude: lon } = coords;
      if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
        error({ code: 2 });
        return;
      }
      onChange({ coords: { lat, lon }, reason: null });
    }, error, { enableHighAccuracy: true, maximumAge: 0, timeout: 18000 });
    if (stopped && watchId != null) provider.clearWatch(watchId);
  } catch (e) {
    error({ code: e.name === 'SecurityError' ? 1 : 2 });
  }
  return cancel;
}
