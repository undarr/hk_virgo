import { caseGroups, caseSolution, compassSolution, directions, letters, parkSolution, puzzles } from './puzzles.js';
import { filmFrames } from './filmFrames.js';

export const gateHints = {
  1: '將手機打側，從兩個方向看畫面，找出當中的英文字。',
  2: 'FIND THE THREE CHARACTER MOVIE HIDDEN IN THE IRON GATE',
  3: '鐵閘之間代表著不同電影。',
  4: '留意藍黃綠色三個鐵閘。',
  5: puzzles[31].answer,
};

const characters = Array.from(puzzles[41].answer);
export const posterHints = {
  1: '每張電影海報代表一個字。\nX 的排列告訴你怎樣拼字。\n把圖中事物寫成字，再看橙色部分對應哪些筆畫。',
  ...Object.fromEntries(characters.map((_,i)=>[i+2,characters.slice(0,i+1).join('')])),
};

// Keep the explanation behind the same spoiler gate as its answer tile.
export const posterSteps = {
  2: {
    index:0, title:'左邊海報', method:'左右拼合',
    text:'左邊的女孩取「女」，\n右邊的男孩取「子」。\n像兩個 X 一樣並排，\n就拼成了「好」。',
  },
  3: {
    index:1, title:'中間海報', method:'取右上角',
    text:'橙色翅膀在右上方。\n寫出蝴蝶的「蝶」，\n取這個字的右上角，\n就是「世」。',
  },
  4: {
    index:2, title:'右邊海報', method:'上下拼合',
    text:'「貓」右下取「田」，\n中間的女孩取「人」，\n「蜥」右下取「丿丨」。\n由上至下拼成「界」。',
  },
  5: {
    title:'現場線索',
    text:'三張海報拼出「好世界」。\n看看雷生春對面，哪幢大廈的名字以這三個字開頭？',
  },
};

// Derive every reveal from the same keys and labels as the playable puzzle.
const parkWord = (offset,size=2) => parkSolution.slice(offset,offset+size).map(id=>letters[id-1]).join('');
export const stationHints = {
  1: {
    1: '先想想風、水、山、月分別代表甚麼。',
    2: '請留意牌坊的位置。',
    3: [
      ['左上',parkWord(0)],['右上',parkWord(2)],
      ['中間',parkWord(8,3)],
      ['左下',parkWord(4)],['右下',parkWord(6)],
    ],
  },
  2: {
    1: '請觀察圖片，\n找出缺失的部分。\n可放大圖片使用畫筆功能。',
    2: '頭四個數字是 '+puzzles[21].answer.slice(0,4),
    3: '試把空位補成「日」字。只看你畫的線，會見到甚麼數字？',
    4: puzzles[21].answer,
  },
  22: {
    1: '從左至右，每一個數字對應一幅壁畫。',
    2: '請找出每幅壁畫共同擁有的元素。',
    3: puzzles[22].answer,
  },
  3: gateHints,
  4: posterHints,
  5: {
    1: '鏡頭從海上靠岸，最後才升上半空。哪一格是在俯瞰海岸？',
    2: '鏡頭越過寫着英文字的閘門，才來到工人身旁。',
    3: filmFrames,
  },
  7: {
    1: '試試從小朋友的角度看看。',
    2: '請尋找色彩繽紛的地方。',
    3: '找出時鐘，看看指針的位置。再對照小人偶、外牆圖案和旗幟。',
    4: [
      ['案發時間',caseSolution.time],
      ...caseGroups.map(([name,options])=>[name,options.filter(([id])=>caseSolution.choices.includes(id)).map(([,label])=>label).join('、')]),
    ],
  },
  8: {
    1: '請找出小朋友圖案的位置。',
    2: {image:'8h',alt:'小朋友圖案與琴鍵的對照圖'},
    3: '每一個小朋友代表一個音符。',
    4: puzzles[81].answer,
  },
  9: {
    1: '請查看地圖，對比現今及舊時的大角咀。',
    2: compassSolution.map(id=>directions[id-1][0]).join(''),
  },
};

// The poster opts into each additional character separately, starting at two.
export function needsWarning(task,page,count,confirmed) {
  return page >= (task===4 ? 3 : count) && page>confirmed;
}
