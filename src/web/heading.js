// North-up map. Ignore relative yaw, which can start at any arbitrary angle.
export function headingFrom(event, screenAngle = 0) {
  const compass = event.webkitCompassHeading;
  let degrees;
  if (Number.isFinite(compass) && compass >= 0 && compass <= 360 && !(event.webkitCompassAccuracy < 0)) {
    degrees = compass;
  } else if ((event.absolute || event.type === 'deviceorientationabsolute') && Number.isFinite(event.alpha)) {
    degrees = 360 - event.alpha;
  } else return null;
  return (Math.round(degrees + screenAngle) + 360) % 360;
}
