// The last flare finishes before the whole puzzle tray arrives together.
export const starStart = 390;
export const interval = 300;
export const shine = 400;
export const pause = 500;
export function revealDelay(count) {
  return count ? starStart + (count - 1) * interval + shine + pause : 420;
}
