// Puzzle 1 reads its small tile filenames when matching an answer. Preserve them.
export function webImage(path) {
  if (/(^|\/)(1w\d+|map_bottom|cover-location)\.png$/.test(path)) return path;
  return path.replace(/\.png$/, '.webp');
}

export function artwork(path) {
  return import.meta.env.PROD ? webImage(path) : path;
}
