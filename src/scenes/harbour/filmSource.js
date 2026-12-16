// Pick a single rendition for the session. Rotation must not start a new download.
export function filmHeight({ connection, reducedData, touch, width, height, cores, memory }) {
  const { saveData, effectiveType, downlink, type } = connection || {};
  if (saveData || reducedData || ['slow-2g', '2g', '3g'].includes(effectiveType)
      || (downlink > 0 && downlink < 1.35) || (memory > 0 && memory <= 2)
      || (cores > 0 && cores <= 2)) return 360;
  if (touch || type === 'cellular' || width < 1024 || height < 600
      || (downlink > 0 && downlink < 4) || (cores > 0 && cores <= 4)) return 540;
  return 720;
}

export function filmSource() {
  const height = filmHeight({
    connection: navigator.connection || navigator.mozConnection || navigator.webkitConnection,
    reducedData: matchMedia('(prefers-reduced-data: reduce)').matches,
    touch: navigator.maxTouchPoints > 0 || matchMedia('(pointer: coarse)').matches,
    cores: navigator.hardwareConcurrency,
    memory: navigator.deviceMemory,
    width: window.innerWidth,
    height: window.innerHeight,
  });
  return `${import.meta.env.BASE_URL}harbour/dock-${height}.mp4`;
}
