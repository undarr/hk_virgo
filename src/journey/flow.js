// Keep the original scene numbers for puzzle handlers and overlay actions.
// Scene 57 screens the film before puzzle 51. Scene 58 is the history after the reward.
export function journey(id) {
  return {arrival:id*10,story:id*10+9,puzzle:id===6?null:id*10+1,
    ...(id===5 ? {screening:57,history:58} : {})};
}
export const puzzleIds = [11,21,22,31,41,51,71,81,91];
// Go back to playable content, skipping the one-time key reveal between halves.
export function previousPuzzlePage(id) {
  return id === 22 ? 21 : journey(Math.floor(id / 10)).story;
}
export function puzzleAction(id,key) {
  const first = id===81 ? 15 : id===71 ? 3 : 2;
  return ['提交答案','開啟選單','提示'][Number(key)-first];
}
// Use the matching postcard, cropped inside the jigsaw in both views.
export const pieceArt = id => Number(id)===5 ? '/harbour/arrival.webp' : '/'+id+'0_1.png';
export const albumOrder = [5,1,2,3,9,4,6,7,8];
export const slots = Object.fromEntries(albumOrder.map((id,index)=>[
  id,[105+244*(index%3),490+284*Math.floor(index/3),244,284],
]));

// Previewing a station in the demo never grants the centre fragment.
// Only the compass reward can do that.
export function collectedPieces(completed,compassEarned) {
  return albumOrder.filter(id=>id===9 ? compassEarned : completed[id]).map(String);
}
