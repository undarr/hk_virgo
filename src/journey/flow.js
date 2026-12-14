// Keep the original scene numbers for puzzle handlers and overlay actions.
// The two chapters without an answer have a reward immediately after the story.
export function journey(id) {
  return {arrival:id*10,story:id*10+9,puzzle:[5,6].includes(id)?null:id*10+1};
}
export const puzzleIds = [11,21,22,31,41,71,81,91];
export function puzzleAction(id,key) {
  const first = id===81 ? 15 : id===71 ? 3 : 2;
  return ['提交答案','開啟選單','提示'][Number(key)-first];
}
export const pieceArt = id => Number(id)===5 ? '/harbour/piece.webp' : '/puz'+id+'.png';
export const slots = {
  1:[471,498,362,226],2:[109,1165,402,224],3:[109,943,364,220],4:[437,943,396,226],
  5:[106,498,401,253],6:[471,1139,360,250],7:[109,720,408,223],8:[471,723,362,220],
};
