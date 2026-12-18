import { filmComplete } from './filmFrames.js';

// Crops use the original 845 × 1502 design space. The browser scales the
// illustration and its interactive areas together at every viewport size.
export const puzzles = {
  11: { file:'10_2', box:[29,374,787,606], stars:1, question:'對照眼前的園景，填好圖中的詞語。' },
  21: { file:'20_2', box:[24,493,797,617], stars:4, question:'根據以下圖片，找出八個數字。', placeholder:'輸入八個數字', answer:'76374760' },
  22: { file:'20_3', box:[30,585,785,436], stars:2, question:'對照壁畫，解讀這八個數字的意思。', placeholder:'輸入你的答案', answer:'彩虹', aliases:['RAINBOW'] },
  31: { file:'30_2', box:[17,492,811,615], stars:4, question:'對照下圖與現場環境，找出答案。', placeholder:'輸入你的答案', answer:'無間道' },
  41: { file:'40_2', box:[24,538,797,557], stars:5, question:'從圖中找出線索，推敲這個地點的現時名稱。', placeholder:'輸入地點名稱', answer:'好世界洋樓' },
  51: { stars:2, question:'按鏡頭出現的先後次序，\n把四張畫面拖到下方的菲林格。' },
  71: { file:'70_2', box:[0,515,845,759], stars:2, question:'附近似乎曾發生一宗禁錮案。請確認案發時間、人物及地點。' },
  81: { file:'80_2', box:[14,527,817,348], stars:3, question:'按圖中小朋友的次序，找出對應的音符。', placeholder:'輸入英文字母', answer:'AGE' },
  91: { file:'90_2', box:[61,506,723,714], question:'昔日大角咀三面環海，分別是哪三面？' }
};

export const letters = [...'亮山合待心快日月望樂水美群花行軒迎境青風'];
// Indices follow the game's original slot IDs (corners, then centre).
export const parkSolution = [10,2,10,11,17,20,4,8,10,13,16];
export const sockets = [
  [99,441],[197,441],[655,441],[752,441],
  [95,913],[193,913],[650,913],[747,913],
  [323,654],[423,654],[522,654],
];

// IDs are shared with the original validator. Preserve the actual wall emblems
// and flags — those are visual references to compare with the street.
export const caseGroups=[
  ['涉案人物',[
    [1,'戴頭盔的人'],[2,'長髮女性'],[3,'白髮老人'],[4,'爆炸頭'],
  ]],
  ['外牆圖案',[
    [5,'黑色菱形',337,970],[6,'藍色方格',471,969],[7,'黃色花朵',608,970],[8,'紅色花紋',749,969],
  ]],
  ['牆外旗幟',[
    [9,'阿根廷',337,1159],[10,'日本',472,1159],[11,'意大利',609,1159],[12,'泰國',749,1159],
  ]],
];

export const directions = [['北',358,555],['西',75,800],['東',637,800],['南',358,1054]];
export const compassSolution = [3,4,2];
export const caseSolution = {time:'02:00', choices:[1,3,5,6,10]};

export function isSolved(id, { tiles, text, choices, time }) {
  if (id===51) return filmComplete(tiles);
  if (id === 11) return parkSolution.every((tile,index) => tiles[index] === tile);
  if (id === 91 || id === 71) {
    const match = id === 91 ? compassSolution : caseSolution.choices;
    return (id !== 71 || time === caseSolution.time) && choices.length === match.length &&
      match.every(key => choices.includes(key));
  }
  const input = text.trim().normalize('NFKC').toUpperCase();
  const { answer, aliases = [] } = puzzles[id];
  return input === answer || aliases.includes(input);
}

// A letter from the tray is reusable. Moving an existing tile swaps the
// two sockets, so an occupied destination never destroys the old letter.
export function placeTile(tiles, source, destination) {
  if (destination < 0 || destination >= sockets.length || source.index === destination) return tiles;
  const next = tiles.slice();
  if (source.index != null) next[source.index] = tiles[destination];
  next[destination] = source.tile;
  return next.every((v,i)=>v===tiles[i]) ? tiles : next;
}

export function nearestSocket(x,y,rects) {
  let best = -1;
  let distance = Infinity;
  rects.forEach(({left,top,width,height},i) => {
    const dx = Math.abs((x-left)/width - .5);
    const dy = Math.abs((y-top)/height - .5);
    const d = dx*dx + dy*dy;
    if (dx <= .74 && dy <= .74 && d < distance) { best = i; distance = d; }
  });
  return best;
}

export function area([x,y,w,h], [left,top,width,height]) {
  return {left:(x-left)*100/width+'%',top:(y-top)*100/height+'%',width:w*100/width+'%',height:h*100/height+'%'};
}
