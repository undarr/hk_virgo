// The page codes refer to the team's 3.3.3 image list. Each group is a
// single story page, so browsing photographs never changes a checkpoint.
function collection(code, items) {
  return items.map(([alt, credit], index) => ({
    src: '/archive/' + code + '-' + (index+1) + '.webp',
    // I03 already has an approved study of the two buildings across the road.
    illustration: code === 'i03' && index === 1
      ? '/journey/cinema-study.png'
      : '/story-ink/' + code + '-' + (index+1) + '.webp',
    alt, caption: credit ? alt + '（' + credit + '）' : alt,
  }));
}

// F03 shows the annotated photographs even before zooming. Load the full
// JPEG only in the viewer, keeping the same arrows in the story preview.
function markedPhoto(id, alt, credit) {
  const path = '/archive/' + id + '-marked';
  return { src:path + '.jpg', illustration:path + '.webp', annotated:true, alt, caption:alt + '（' + credit + '）' };
}

// Coastlines follow the five 4:3 sheets. Keep the ink separate so the
// original map, its lettering and contour lines remain intact on zoom.
const headlands = [
  ['pak-ma', '白馬咀', 'M166 98 Q178 125 202 155 L196 176 210 191 222 199 249 258 243 270 246 283 Q272 279 290 302 L306 301 312 292 311 276 316 233 305 215 326 194 321 173 337 156 355 159 389 145 400 120 387 95'],
  ['tan', '短咀', 'M125 146 141 151 149 183 165 193 174 208 Q203 185 224 180 L259 182 302 166 342 174 Q347 180 320 208 L302 238 285 268 264 249 246 274 258 298 254 351'],
  ['tai-long', '大浪咀', 'M48 131 48 179 Q50 202 99 211 L112 231 152 238 167 254 Q159 319 226 316 L243 312 245 277 264 277 309 317 317 302 350 297 344 255 371 284 363 238 322 216 330 184 346 178 338 142 298 136 294 111 318 82 309 55'],
  ['tsim-sha', '尖沙咀', 'M107 36 144 92 164 193 171 232 Q174 257 205 256 L386 243 418 223 433 187 457 83 480 46'],
  ['shek-tong', '石塘咀', 'M38 331 96 322 149 316 206 263 236 201 Q247 184 296 198 L336 198 454 155 507 142'],
].map(([name,alt,coast])=>({
  src:'/archive/'+name+'-tsui.jpg', illustration:'/story-ink/'+name+'-tsui.webp',
  alt, caption:alt, coast,
}));

export const storyArchive = {
  'before-9': [headlands, collection('c03', [
    ['1924 年大角咀歷史地圖', '香港公共圖書館'],
  ])],
  'after-9': [collection('c09', [
    ['1960 至 70 年代大角咀歷史地圖', '香港公共圖書館'],
    ['1975 至 1980 年大角咀鳥瞰圖', 'HKU Library'],
  ]).reverse()], // Lead with the panorama while retaining both numbered source pairs.
  'before-5': [collection('e03', [
    ['1975 年大同新邨開售資料', '社區報《角醒》'],
    ['1975 年大同新邨開售資料', '社區報《角醒》，吳昊／老化鏡'],
  ])],
  'after-5': [null, collection('e13', [
    ['1880 年四海船塢內作業情況', '社區報《角醒》，HWD'],
    ['1965 年的大同船塢', '社區報《角醒》，HKU Library'],
  ])],
  'before-3': [[
    markedPhoto('f03-1', '1963 年航空照片', '公開空間數據 CSDI'),
    markedPhoto('f03-2', '1930 年代從京士柏俯瞰西九龍一帶，遠處海岸位置可見當年的亞細亞火油庫。', '《九龍照舊》'),
  ]],
  'before-8': [collection('h03', [
    ['麗華大廈走火路線'],
    ['麗華大廈舊式指示牌'],
  ])],
  'after-8': [
    collection('h10', [
      ['1960 年英京戲院開幕剪報', '出處不詳'],
      ['1960 年英京戲院開幕剪報，邀請了民安處處長泰利先生主持開幕', '出處不詳'],
      ['1958 年洋松街一帶', '出處不詳'],
      ['英京戲院戲票', '出處不詳'],
    ]),
    collection('h11', [
      ['洋松街小販檔一帶', '社區報《角醒》'],
      ['英京戲院舉行盛大慶典，掛起三個大花牌', '社區報《角醒》'],
      ['1975 年英京戲院海報', '出處不詳'],
    ]),
  ],
  // One Lui Seng Chun photo on each page, including the puzzle's back link.
  'before-4': collection('i30', [
    ['雷生春舊照', 'City in Time'],
    ['雷生春舊照', 'Gwulo'],
  ]).map(photo=>[photo]),
  'after-4': [[
    ...collection('i03', [
      ['1949 年好世界戲院地理位置，位於塘尾道，雷生春對面', '地政總處'],
      ['1972 年好世界戲院及雷生春', 'Gwulo'],
      ['好世界戲院', '出處不詳'],
    ]),
    ...collection('i10', [
      ['好世界戲院海報，上映外國電影及戲曲長片', '出處不詳'],
    ]),
  ]],
  'before-2': [collection('j03', [['詩歌舞街']])],
  'before-1': [collection('l03', [['樂群街公園']])],
  'after-1': [collection('l10', [
    ['樂群街公園位於 1920 年代地圖上 Fuk Tsun Heung 的位置', '出處不詳'],
  ])],
};
