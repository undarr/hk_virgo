// Pick only once per playback. The URL isn't assigned until the story's page turn.
export function filmHeight({ connection, reducedData, touch, width, height }) {
  const { saveData, effectiveType, downlink, type } = connection || {};
  if (saveData || reducedData || ['slow-2g', '2g', '3g'].includes(effectiveType)
      || (downlink > 0 && downlink < 1.35)) return 360;
  if (touch || type === 'cellular' || width < 1024 || height < 600
      || (downlink > 0 && downlink < 4)) return 540;
  return 720;
}

export function filmSource() {
  const height = filmHeight({
    connection: navigator.connection || navigator.mozConnection || navigator.webkitConnection,
    reducedData: matchMedia('(prefers-reduced-data: reduce)').matches,
    touch: navigator.maxTouchPoints > 0 || matchMedia('(pointer: coarse)').matches,
    width: window.innerWidth,
    height: window.innerHeight,
  });
  return `${import.meta.env.BASE_URL}harbour/dock-${height}.mp4`;
}
