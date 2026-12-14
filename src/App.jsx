import { useState, useEffect, useRef } from 'react';
import { Geolocation } from '@capacitor/geolocation';
import './index.css';
import HarbourPlayer from './scenes/harbour/HarbourPlayer.jsx';
import FilmIcon from './scenes/harbour/FilmIcon.jsx';
import { getEnhancement } from './scenes/enhancedScenes.jsx';

const BASE_WIDTH = 900;
const BASE_HEIGHT = 1600;

// Accessibility names for artwork-only hotspots. Keep original scene coordinates and art.
const SCENE_ACTION_NAMES = {
  1: { 1: '開始遊戲' },
  2: { 1: '下一頁遊戲指南', 2: '返回首頁' },
  6: { 1: '繼續遊戲', 2: '返回上一頁指南' },
  7: { 1: '繼續遊戲', 2: '返回上一頁指南' },
  3: { 1: '進入探索地圖', 2: '返回遊戲指南' },
  5: {
    20: '開啟拼圖收藏', 30: '開啟協助選單',
  },
};

function actionName(item, sceneId, key) {
  return item.ariaLabel ||
    (typeof item.label === 'string' && item.label.trim()) ||
    SCENE_ACTION_NAMES[sceneId]?.[key] ||
    `畫面 ${sceneId} 操作 ${key}`;
}

const NOTE_OFFSETS = {
  C: 0, 'C#': 1, Db: 1,
  D: 2, 'D#': 3, Eb: 3,
  E: 4,
  F: 5, 'F#': 6, Gb: 6,
  G: 7, 'G#': 8, Ab: 8,
  A: 9, 'A#': 10, Bb: 10,
  B: 11,
};

const beforediv = {
  0: <>很多人以為死亡就像電器關機，按鈕一按，一切便歸於沉寂。<br/><br/>事實上，在人類斷氣後的三十秒內，大腦會爆發一場絕無僅有的神經風暴，其強度甚至比清醒時高出十倍。在那短暫的瞬間，時間感知會被無限拉長，大腦會傾盡最後的餘電，強制讀取一生中最珍貴的記憶。那些最刻骨銘心的畫面——初戀的青澀、與親人生離死別、或是埋藏最深的遺憾——會像幻燈片一樣，在意識熄滅前一一放映。<br/><br/>而我的工作，就是捕捉這些餘燼。我是一個「回憶解碼師」。<br/><br/>「回憶機」是這幾年才普及的尖端科技。它能像黑盒子一樣在人類經歷走馬燈之時，將大腦皮層中尚未消散的電信號提取出來，並將一生刻骨銘心的瞬間數位化。但人類的意識極其複雜，越是深重的情感，機主往往會下意識地加上一層「意願鎖」，讓別人難以窺探其記憶深處。<br/><br/>這一天，我的工作室迎來了一台沉重的委託。<br/><br/>「這是我爺爺的回憶。」年輕的委託人將一個散發著金屬冷光的精密黑盒放在桌上，與我這個凌亂破舊的工作室顯得格格不入。<br/><br/>「我還小的時候，一家就已經移民到了外國生活，但爺爺不願跟我們離開，不知在堅持著甚麼。沒有想到時間過得這麼快，轉眼就幾十年。我們得知他有病，趕回到香港之際，他已經病到說不出話來，只有捉著我手，彷彿想讓我幫助他甚麼事。但我對他的往事一無所知，也不知他有甚麼遺願，還好他同意使用回憶機，或者將回憶都解開後，我就能知道他有甚麼遺願。」<br/><br/>「我會努力嘗試，回憶的解鎖需要兩個主要步驟，先要在回憶機主人生前去過的一些重要的地點收集回憶鎖匙，收集完所有的回憶鎖匙後，再將「意願鎖」一層層解開就能夠完整地回顧回憶機主人的一生。讓我來看看該從哪裏開始⋯⋯」我戴上回憶機，所有回憶都幾乎朦朧一片，除了感受到這些回憶片段都圍繞著大角咀這個地方外，沒有甚麼其他有用的資訊。<br/><br/>看來我要動身前往大角咀去收集這些回憶鎖匙了。</>,
  1: <>樂群街公園在密集的大角咀住宅區中算得上是一處獨特的「綠洲」，最特別的是它採用了傳統的中式園林設計——園內建有亭台樓閣、小橋流水與池塘，四周被竹林與綠樹環繞。<br/><br/>對於附近的街坊來說，這裡是一天之中晨運、散步或下棋聊天的好去處；而對我這個尋找線索的人來說，這種隱身於現代與舊式住宅區之間的古典空間，本身就帶著一種探索的神秘感。看著池塘裡的錦鯉與雕樑畫棟的涼亭，在這些精心佈置的園林細節中，或許也藏著等待被發現的線索。</>,
  2: <>詩歌舞街的環境如其名，帶有一種文藝的氣息。除了學校林立以外，這裡最引人注目的，莫過於那幾棟興建於 1960 年代、樓高 6 層的公務員合作社房屋。這些建築擁有簡約的線條與寬闊的陽台，展現了當時典型的現代主義建築風格。</>,
  3: <>來到今天的利奧坊·凱岸，眼前是充滿現代感的精品住宅與時尚商圈，但在八十多年前，這片土地曾是亞細亞火油公司大角咀油庫（Asiatic Petroleum Company Depot）的所在地。在1940年代，這裡並非如今的內陸，而是緊鄰大角咀海旁的戰略重地，巨大的儲油罐整齊排列，源源不絕地為鄰近的大同船塢及九龍西區提供工業與航海命脈。</>,
  4: <>走到大角咀道與荔枝角道的交界處，很難不被路口那座宏偉優雅的「雷生春」吸引目光。這座落成於 1930 年代的一級歷史建築，憑著獨特的四層高貫通式騎樓與古典風格，成為了這區最耀眼的地標。<br/><br/>這座建築過去曾是雷氏家族的祖業，地下曾開辦跌打藥館，上層則為家族住所。經歷過歲月的洗禮與長期的閒置後，雷氏後人將其捐贈給政府。2012 年，建築完成活化，交由香港浸會大學中醫藥學院負責營運，除了提供中醫療程，地下還設有涼茶鋪與展覽區，開放給公眾參觀。<br/><br/>站在這個路口抬頭仰望，看著那些寬闊的走廊與雕花欄杆，依然能感受到濃厚的舊時代氣息。這座由大學經營並融入社區的古蹟，不僅見證了九龍近百年來的變遷，也是所有來到這裡的人絕不會錯過的風景。</>,
  5: <>我來到這個叫大同新邨的地方，這個1974年至1976年期間落成的私人屋苑，一共由15幢大廈組成，共提供超過2000個單位，主要為約200呎至400呎的一房至兩房單位，實用率近8成，勻不設窗台。在屋苑落成的時候，還有好些單位是可以看到海景的。<br/><br/>不知客戶的爺爺是不是曾經在這裏生活過呢？</>,
  6: <>港灣豪庭這個大型屋苑的樓下是一個商場，以豪華郵輪為設計概念，走進其中，隨處可見甲板、船舵與欄杆等還原郵輪細節的元素。這個獨特的航海主題並非單純的裝飾，而是為了呼應這片土地的過去——港灣豪庭的原址，前身正是創立於 1920 年代的「香港小輪大角咀船廠」。<br/><br/>在過去大半個世紀裡，這座船廠負責製造與維修無數穿梭維多利亞港的渡輪，見證了香港海上交通的發展。雖然船廠早已結業，並改建為現今的住宅與商場，但設計師將船隻的意象融入商場的角落，讓這段屬於香港渡輪歷史的記憶，以另一種形式保留在居民的日常生活中。</>,
  7: <>當我在街巷間有些失去方向時，一抬頭就看見了橫亙在半空中的大角咀道行車天橋。<br/><br/>對於大角咀的居民或常來這裡的人來說，這條天橋是個極其重要、甚至可以說是賴以認路的地標。大角咀一帶的街道密集且縱橫交錯，要辨別自己所在的位置不容易，但坊間一直有個心照不宣的認路法則——如果在附近迷失方向，只要向著這條天橋走，就一定能重新找回大角咀的核心區域。這條巨大的混凝土巨龍穿梭於高樓與唐樓之間，不僅分流了繁忙的交通，也在無形中成為了這個社區的地理坐標。<br/><br/>此時回憶機有提示彈出來，細心留意，牆角隱藏住特別訊息。</>,
  8: <>站在洋松街與菩提街的交界處，抬頭便能看到極具反差的街景景觀。<br/><br/>一邊是現代感十足的「形品·星寓」，高聳俐落的外觀展現著新一代住宅的精緻與時尚；而斜對角則是帶有歲月痕跡的「麗華商場」，這座老式社區商場走過了幾十年光景，裡面保留著老髮廊、裁縫店與雜貨鋪，默默紀錄著大角咀最真實的街坊日常。<br/><br/>一新一舊、一高一低，兩座風格截然不同的建築就這樣隔街對望，將這個社區的時代交替壓縮在同一個十字路口。站在這個奇妙的交界點，看著新舊建築在陽光下交織出的影子，也讓人迫不及待想走進其中，尋找隱藏在這些歲月縫隙裡的線索。</>,
  9: <>在前往大角咀的途中，出於職業本能，我搜尋了一些關於這裡的資料。原來香港地名中帶有「咀」字的地方很多，除了大家熟悉的「尖沙咀」和「石塘咀」，還有西貢的「大浪咀」、「白馬咀」，以及港島南部的「鶴咀」。在地理特徵上，「嘴」是指三面環海、向外延伸的陸地，後來民間為了書寫方便，才多以「咀」字代替。<br/><br/>三面環海？大角咀不是只有西面是海嗎？如何出現三面環海？</>,
}

const afterdiv = {
  1: <>看著池塘裡的流泉與假山造景，我不禁想起剛才查到的資料——這片讓大家「樂山樂水」的土地，過去其實是一片汪洋大海，全靠多年的填海工程才變成了今天的陸地與公園。如今波濤洶湧的大海早已找不到一絲蹤跡，在這種滄海桑田的時空交錯感中，我也趕緊加快步伐，前往下一個回憶地點。</>,
  2: <>詩歌舞街的英文原名 Sycamore Street，指的是無花果樹。但因華人傳統中，「無花無果」被視為不吉利，寓意沒有好結果。為了避開這個不好的意頭，當時的政府官員巧妙地取其諧音，將其翻譯成富含詩意的「詩歌舞街」。這個名字不僅消除了文化禁忌，也為街道增添了一份優雅的格調，反映了香港中西文化交融下獨有的命名智慧。 </>,
  3: <>大角咀的重建歷程堪稱香港填海史的縮影，從1912起夷平小山丘開闢福全街，1990年代西九龍填海工程，2003年奧運站落成。<br/><br/>亞細亞火油於1906年在香港成立辦事處，大角咀油庫亦為香港戰前主要油庫，位於現在福澤街及角祥街一帶，即為大同船塢的南面。 油庫建有一個大型碼頭，供運油輪停泊。亞細亞火油現為硯殼石油的亞洲公司。</>,
  4: <>走到大角咀道與荔枝角道的交界處，很難不被路口那座宏偉優雅的「雷生春」吸引目光。這座落成於 1930 年代的一級歷史建築，憑著獨特的四層高貫通式騎樓與古典風格，成為了這區最耀眼的地標。<br/><br/>這座建築過去曾是雷氏家族的祖業，地下曾開辦跌打藥館，上層則為家族住所。經歷過歲月的洗禮與長期的閒置後，雷氏後人將其捐贈給政府。2012 年，建築完成活化，交由香港浸會大學中醫藥學院負責營運，除了提供中醫療程，地下還設有涼茶鋪與展覽區，開放給公眾參觀。<br/><br/>站在這個路口抬頭仰望，看著那些寬闊的走廊與雕花欄杆，依然能感受到濃厚的舊時代氣息。這座由大學經營並融入社區的古蹟，不僅見證了九龍近百年來的變遷，也是所有來到這裡的人絕不會錯過的風景。</>,
  5: <>回憶中忽然閃過一個船塢的模樣。<br/><br/>噢，對了！大同新邨前身是和記黃埔旗下的大同船塢。這片土地的歷史可追溯至 19 世紀。1869 年蘇彝士運河開通後，香港成為歐亞貿易的重要港口，遠洋輪船的停泊與維修需求隨之大增。當時的大角咀擁有獨特的港灣，加上鄰近租界，且對出海域有堅硬海床適合下錨，被認為具備極佳的船務發展優勢。<br/><br/>1871 年，當時的政府拍賣這塊地段並指定作船塢用途，給予長達 999 年的地契年期，以刺激九龍沿岸的航運發展，並支援尖沙咀碼頭的業務。地段最終由史伯公司（W.B. Spratt & Co.）以港幣數百元投得。船塢於 1871 年底動工，1875 年建成，最初命名為「四海船塢」。直到 1880 年，船塢轉售予香港黃埔船塢公司，該區的船塢業務自此全歸於黃埔旗下。<br/><br/>大同船塢經歷了百年的航運興衰。隨著大角咀海岸不斷填海造地，加上香港造船維修業逐漸式微，船塢最終在 1972 年正式結束服務。同年由大昌集團接手，於原址重建為現今的大同新邨。</>,
  6: <>回憶中忽然閃過疑似是過往的景象。<br/><br/>img<br/><br/>這個地方曾經名為叫福全鄉，曾是九龍半島西岸一座依山傍海的古老華人聚落，村民昔日多以農耕、捕魚及晒鹽為生。鄉內最著名的地標為建於1881年的洪聖廟，當時廟宇開門見海，是水上人出海前祈求風調雨順的精神寄託。</>,
  7: <>問了舖頭的負責人，原來以上的隱藏訊息是大角咀福全共物的社區藝術創作。</>,
  8: <>站在洋松街與菩提街的交界處，抬頭便能看到極具反差的街景景觀。<br/><br/>一邊是現代感十足的「形品·星寓」，高聳俐落的外觀展現著新一代住宅的精緻與時尚；而斜對角則是帶有歲月痕跡的「麗華商場」，這座老式社區商場走過了幾十年光景，裡面保留著老髮廊、裁縫店與雜貨鋪，默默紀錄著大角咀最真實的街坊日常。<br/><br/>一新一舊、一高一低，兩座風格截然不同的建築就這樣隔街對望，將這個社區的時代交替壓縮在同一個十字路口。站在這個奇妙的交界點，看著新舊建築在陽光下交織出的影子，也讓人迫不及待想走進其中，尋找隱藏在這些歲月縫隙裡的線索。</>,
  9: <>沒錯，大角咀除了北面與深水埗接壤外，其餘三面原本都是海洋。但經過政府多年來多次的填海造地，現在的大角咀已經找不到任何原始海岸線的痕跡。如果不是這個地名被保留下來，大概沒有人會想到這裡曾經是一個三面環海的地區吧！<br/><br/>在了解這段歷史的同時，我也抵達了大角咀。地圖上顯示出幾處「回憶鎖匙」所在的地點，看來要將它們全部收集齊全，還需要花上不少時間。</>
}

const hintsdiv = {
  1: {
    1: <>先找到風、水、山、月代表的意思。</>,
    2: <>請留意牌坊的位置。</>
  },
  2: {
    1: <>請觀察圖片，找出缺失的部分。（你可以截圖至手機在上面）</>,
    2: <>頭四個數字是 7637</>,
    3: <></>,
  },
  22: {
    1: <>每一個數字對應一幅壁畫。(從左至右)</>,
    2: <>請找出每幅壁畫共同擁有的元素。</>
  },
  3: {
    1: <>將手機打側，從兩個方向看畫面，找出當中的英文字。</>,
    2: <>FIND THE THREE CHARACTER MOVIE HIDDEN IN THE IRON GATE</>,
    3: <>鐵閘之間代表著不同電影。</>,
  },
  4: {
    1: <>每一張電影海報代表一個字。</>,
    2: <>X代表著字的結構。</>,
    3: <>留意著色的部分。</>,
    4: <>先從中間的海報開始會更容易。</>,
  },
  5: {
    1: <></>,
    2: <></>
  },
  6: {
    1: <></>,
    2: <></>
  },
  7: {
    1: <>請嘗試以小朋友的角度看看。</>,
    2: <>請尋找色彩繽紛的地方。</>,
    3: <>請尋找對應的小人物及零件 (時間: 尋找時鐘/ 尋找目標人物)。</>
  },
  8: {
    1: <>請找到琴鍵代表的小朋友圖案。</>,
    2: <></>,
    3: <>每一個小朋友代表一個音符。</>,
  },
  9: {
    1: <>請查看地圖，對比現今及舊時的大角咀。</>,
    2: <>答案是東面、南面及西面。</>
  },
}

// Orange boundary coordinates: [lon, lat] -> converted to [lat, lon]
const ORANGE_BOUNDARY = [
  [114.16209536142506, 22.326219373571995],
  [114.16340197828417, 22.326226871915402],
  [114.16471383698824, 22.3252124341665],
  [114.16504049448997, 22.32351640791365],
  [114.16598565758046, 22.318716000269962],
  [114.16378525104024, 22.318606886173264],
  [114.1630875611616, 22.31835889927258],
  [114.16265821354402, 22.318239865403747],
  [114.1622718006882, 22.318061314410162],
  [114.16156337711915, 22.317803407016182],
  [114.16111256212065, 22.31759509685007],
  [114.16081201878832, 22.317505820969423],
  [114.16059734497951, 22.31738678637308],
  [114.16023239950455, 22.318239865403747],
  [114.15967424760167, 22.319380602471433],
  [114.15928783474581, 22.319975765935965],
  [114.15878335129516, 22.320640362138537],
  [114.15839693843928, 22.321265278068772],
  [114.15863307962897, 22.321761241101033],
  [114.15884775343778, 22.3221282526101],
  [114.15901949248484, 22.322495263153932],
  [114.15916976415099, 22.322822596067866],
  [114.15916976415099, 22.32335823008894],
  [114.15908389462744, 22.323606208106106],
  [114.15877261760471, 22.323824428396687],
  [114.1585042753437, 22.324072405585355],
  [114.15823593308272, 22.324241029821938],
  [114.15802125927392, 22.32437989668728],
  [114.15788172129818, 22.324439411015835],
  [114.15808566141654, 22.324717144213448],
  [114.1583754710584, 22.32491552473041],
  [114.15869748177163, 22.325064309933055],
  [114.15910536200832, 22.325113904965335],
  [114.15962057914949, 22.3251337429733],
  [114.16031826902808, 22.325183337980913],
  [114.16071541557436, 22.325183337980913],
  [114.1609944915258, 22.325193256980317],
  [114.16134870331034, 22.32517341898081],
  [114.16161704557133, 22.325213094977023],
  [114.16176731723749, 22.325252770961953],
  [114.1619819910463, 22.325252770961953],
  [114.1620141921176, 22.32597685570512],
  [114.16197125735584, 22.3260958829745],
  [114.16209536142506, 22.326219373571995]
].map(([lon, lat]) => [lat, lon]);

// 8 Tasks Definition
const INITIAL_TASKS = {
  1: {
    id:1,
    label: "樂群街公園",
    shape: "polygon",
    scene: 19,
    vertices: [
      [114.15996034807675, 22.324090568926795],
      [114.1609371326603, 22.324090568926795],
      [114.16095055003095, 22.32323256609015],
      [114.1602984658172, 22.32321272781189],
      [114.16029309886896, 22.32317801081812],
      [114.1599737654474, 22.323173051246865],
      [114.15996034807675, 22.324090568926795]
    ]
  },
  2: {
    id:2,
    label: "詩歌舞街",
    shape: "polygon",
    scene: 29,
    vertices: [
      [114.16311968271641, 22.326227850968706],
      [114.16318945784441, 22.326227850968706],
      [114.16320555979702, 22.3256525521035],
      [114.16315725393919, 22.32565751158661],
      [114.16311968271641, 22.326227850968706]
    ]
  },
  3: {
    id:3,
    label: "嘉善街",
    shape: "polygon",
    scene: 39,
    vertices: [
      [114.16087514630489, 22.320071683417922],
      [114.161653395424, 22.320076643099384],
      [114.16165607904165, 22.319945211480995],
      [114.16087514630489, 22.319935292108536],
      [114.16087514630489, 22.320071683417922]
    ]
  },
  4: {
    id:4,
    label: "雷生春",
    shape: "polygon",
    scene: 49,
    vertices: [
      [114.16463017101881, 22.325197235980415],
      [114.16519104710811, 22.324770718381384],
      [114.16509712049027, 22.32463433166472],
      [114.1647428829602, 22.32457977694072],
      [114.16463017101881, 22.325197235980415]
    ]
  },
  5: {
    id:5,
    label: "大同新邨",
    shape: "polygon",
    scene: 50,
    vertices: [
      [114.160005792551, 22.321989054746762],
      [114.15995480654252, 22.321969216291684],
      [114.15996554043905, 22.321393899868113],
      [114.16001920992167, 22.321361662239713],
      [114.16139314867652, 22.321374061328434],
      [114.16138778172824, 22.321989054746762],
      [114.160005792551, 22.321989054746762]
    ]
  },
  6: {
    id:6,
    label: "港灣豪庭",
    shape: "polygon",
    scene: 69,
    vertices: [
      [114.16013177883337, 22.324254484291345],
      [114.16022570042793, 22.324162732902625],
      [114.16149766716583, 22.324152813829954],
      [114.16148424979517, 22.324261923590473],
      [114.16013177883337, 22.324254484291345]
    ]
  },
  7: {
    id:7,
    label: "福澤街轉角",
    shape: "polygon",
    scene: 79,
    vertices: [
      [114.16179292306619, 22.320339505964856],
      [114.16179292306619, 22.32029982858294],
      [114.1619163628762, 22.320304788256287],
      [114.1619163628762, 22.320428780032955],
      [114.16186806034185, 22.320423820363985],
      [114.1618626933936, 22.320364304322837],
      [114.16179292306619, 22.320339505964856]
    ]
  },
  8: {
    id:8,
    label: "形品星寓",
    shape: "polygon",
    scene: 89,
    vertices: [
      [114.16439173697295, 22.321848576636373],
      [114.16548130243321, 22.320988080190077],
      [114.1653310175421, 22.320782254605323],
      [114.16422803378802, 22.321662590822246],
      [114.16439173697295, 22.321848576636373]
    ]
  }
};

/**
 * Ray-casting algorithm to test point [lat, lon] in polygon
 */
function isPointInPolygon(point, vs) {
  const x = point[0];
  const y = point[1];
  let inside = false;
  for (let i = 0, j = vs.length - 1; i < vs.length; j = i++) {
    const xi = vs[i][0], yi = vs[i][1];
    const xj = vs[j][0], yj = vs[j][1];
    const intersect = yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/**
 * Calculates geographic center (centroid) of polygon vertices
 */
function getCentroid(coords) {
  let latSum = 0;
  let lonSum = 0;
  const count = coords.length;
  for (let i = 0; i < count; i++) {
    latSum += coords[i][0];
    lonSum += coords[i][1];
  }
  return [latSum / count, lonSum / count];
}

/**
 * OpenStreetMap Component with Tasks and Dynamic Shading
 */
function OSMMap({ coords, setcoords, taskcomplete, onMapTouch }) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markerRef = useRef(null);
  const orangePolyRef = useRef(null);
  const taskGroupRef = useRef(null); // Dedicated Leaflet LayerGroup for tasks

  const syncMapState = (map, currentCoords) => {
    if (!map || !currentCoords || !taskGroupRef.current) return;
    const userPt = [currentCoords.lat, currentCoords.lon];
    setcoords(currentCoords);

    // 1. Move User GPS Dot
    if (markerRef.current) {
      markerRef.current.setLatLng(userPt);
    }

    // 2. Check if user is inside orange boundary
    const isInsideOrange = isPointInPolygon(userPt, ORANGE_BOUNDARY);
    if (orangePolyRef.current) {
      orangePolyRef.current.setStyle({
        fillColor: (isInsideOrange && !taskcomplete[9]) ? '#ffeb3b' : '#c2185b',
        fillOpacity: (isInsideOrange && taskcomplete[9]) ? 0 : 0.35,
      });
    }

    // 3. Clear existing task layers before re-drawing
    taskGroupRef.current.clearLayers();

    // If outside orange area, do not draw tasks
    if (!isInsideOrange) {
      return;
    }

    // 4. Render all 8 tasks inside taskGroup
    if (taskcomplete[9]) {
      Object.entries(INITIAL_TASKS).forEach(([taskId, task]) => {
        const taskCoords = task.vertices.map(([lon, lat]) => [lat, lon]);
        const userInTask = isPointInPolygon(userPt, taskCoords);
        const isComplete = taskcomplete[taskId];

        let strokeColor, fillColor, badgeClass, dotClass;

        if (isComplete) {
          strokeColor = '#2e7d32';
          fillColor = '#81c784';
          badgeClass = 'green-badge-inner';
          dotClass = 'green-badge-dot';
        } else if (userInTask) {
          strokeColor = '#f57f17';
          fillColor = '#ffeb3b';
          badgeClass = 'yellow-badge-inner';
          dotClass = 'yellow-badge-dot';
        } else {
          strokeColor = '#ff6600'; 
          fillColor = '#ffa500'; 
          badgeClass = null;
        }

        // Draw task polygon
      const poly = window.L.polygon(taskCoords, {
        color: strokeColor,
        weight: 3,
        fillColor: fillColor,
        fillOpacity: 0.6,
      });

      poly.on('click', () => {
        onMapTouch?.();
        const originalWeight = 3;
        poly.setStyle({ weight: 5 });
        setTimeout(() => { if (mapInstanceRef.current) poly.setStyle({ weight: originalWeight }); }, 420);
      });
      taskGroupRef.current.addLayer(poly);
      poly.bringToFront(); // Ensure it renders above the orange boundary

      // Centroid badge if user is inside this specific task
      if (userInTask) {
        const centroid = getCentroid(taskCoords);
        const badgeHtml = `
          <div class="task-badge-wrapper">
            <div class="${badgeClass}">
              <span class="${dotClass}"></span>
              <span>${task.label}</span>
            </div>
          </div>
        `;
        /*
        <div class="${badgeClass}">
              <span class="${dotClass}"></span>
              <span>${task.label}</span>
            </div>
        */
        const badgeIcon = window.L.divIcon({
          className: 'task-yellow-badge',
          html: badgeHtml,
          iconSize: [0, 0],
        });

        const badgeMarker = window.L.marker(centroid, { icon: badgeIcon, keyboard: true });
        badgeMarker.on('click', () => {
          onMapTouch?.();
          const badgeEl = badgeMarker.getElement()?.querySelector('.task-badge-wrapper');
          if (!badgeEl) return;
          badgeEl.classList.remove('hkv-marker-touched');
          void badgeEl.offsetWidth;
          badgeEl.classList.add('hkv-marker-touched');
        });
        taskGroupRef.current.addLayer(badgeMarker);
      }
    });
    }
  };

  // Map Initialization
  useEffect(() => {
    if (!window.L || !mapContainerRef.current) return;

    const userPt = [coords.lat, coords.lon];
    const isInsideOrange = isPointInPolygon(userPt, ORANGE_BOUNDARY);

    // Zoom level 15 ensures the ~1km orange zone fits on mobile screen
    const map = window.L.map(mapContainerRef.current, {
      zoomControl: false,
      attributionControl: false,
    }).setView(userPt, 15);

    window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      minZoom: 15,
      maxZoom: 19,
    }).addTo(map);

    // 1. Base Orange Boundary
    const orangePoly = window.L.polygon(ORANGE_BOUNDARY, {
      color: '#800020',
      weight: 3,
      fillColor: '#ffeb3b', //'#c2185b', //#ffa500
      fillOpacity: isInsideOrange ? 0 : 0.35,
    }).addTo(map);
    orangePolyRef.current = orangePoly;

    // 2. Task LayerGroup (Rendered above the base map)
    const taskGroup = window.L.layerGroup().addTo(map);
    taskGroupRef.current = taskGroup;

    // 3. User GPS Marker
    const gpsIcon = window.L.divIcon({
      className: 'live-gps-marker',
      iconSize: [22, 22],
      iconAnchor: [11, 11],
    });
    const marker = window.L.marker(userPt, { icon: gpsIcon }).addTo(map);
    markerRef.current = marker;
    mapInstanceRef.current = map;

    // Force Leaflet to recalculate container bounds after flex layout stabilizes
    setTimeout(() => {
      map.invalidateSize();
      syncMapState(map, coords);
    }, 150);

    return () => {
      map.remove();
      taskGroupRef.current = null;
      mapInstanceRef.current = null;
    };
  }, []);

  // Update on GPS movement
  useEffect(() => {
    if (!mapInstanceRef.current || !coords) return;
    //mapInstanceRef.current.panTo([coords.lat, coords.lon], { animate: true, duration: 1 });
    syncMapState(mapInstanceRef.current, coords);
  }, [coords]);

  return <div ref={mapContainerRef} className="map-frame" style={{ zIndex: 0 }} />;
}

/**
 * Radio Button Group Component
 * Identical to regular action-buttons, shaded blue when selected.
 */
function RadioGroup({ config, onInteract }) {
  const [selectedKey, setSelectedKey] = useState(config.defaultValue || null);

  return (
    <div className="radio-group" role="radiogroup" aria-label={config.ariaLabel || '選擇答案'} style={{ zIndex: config.z || 2 }}>
      {Object.entries(config.buttons || {}).map(([key, btn]) => {
        const isSelected = selectedKey === key;
        const bgImage = btn.image
          ? `url(${btn.image.startsWith('/') ? btn.image : `/${btn.image}`})`
          : undefined;

        return (
          <button
            key={`radio-${key}`}
            type="button"
            role="radio"
            aria-checked={isSelected}
            aria-label={btn.ariaLabel || btn.label || `選項 ${key}`}
            className={`action-button radio-button ${isSelected ? 'is-selected' : ''}`}
            onClick={() => {
              setSelectedKey(key);
              onInteract?.();
              if (btn.func) btn.func(key);
            }}
            style={{
              left: `${(btn.x / BASE_WIDTH) * 100}%`,
              top: `${(btn.y / BASE_HEIGHT) * 100}%`,
              width: `${(btn.w / BASE_WIDTH) * 100}%`,
              height: `${(btn.h / BASE_HEIGHT) * 100}%`,
              zIndex: btn.z || config.z || 2,
              backgroundImage: bgImage,
              backgroundSize: bgImage ? '100% 100%' : undefined,
              backgroundPosition: 'center',
              backgroundRepeat: 'no-repeat',
            }}
          >
            {btn.label}
          </button>
        );
      })}
    </div>
  );
}

/**
 * Checkboxes Group Component
 * Allows multi-select, reuses identical CSS as radio buttons (shaded blue when selected)
 */
function CheckboxesGroup({ config, onInteract }) {
  // Store selected IDs in a Set: e.g. ['1', '2']
  const [selectedKeys, setSelectedKeys] = useState(
    new Set(config.defaultValues ? config.defaultValues.map(String) : [])
  );

  const toggleKey = (key, btn) => {
    onInteract?.();
    setSelectedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      if (config.onChange) {
        config.onChange(Array.from(next));
      }
      if (btn.func) btn.func(key, next.has(key));
      return next;
    });
  };

  return (
    <div className="radio-group checkboxes-group" role="group" aria-label={config.ariaLabel || '多選答案'} style={{ zIndex: config.z || 2 }}>
      {Object.entries(config.buttons || {}).map(([key, btn]) => {
        const isSelected = selectedKeys.has(key);
        const bgImage = btn.image
          ? `url(${btn.image.startsWith('/') ? btn.image : `/${btn.image}`})`
          : undefined;

        return (
          <button
            key={`checkbox-${key}`}
            type="button"
            role="checkbox"
            aria-checked={isSelected}
            aria-label={btn.ariaLabel || btn.label || `選項 ${key}`}
            className={`action-button radio-button ${isSelected ? 'is-selected' : ''}`}
            onClick={() => toggleKey(key, btn)}
            style={{
              left: `${(btn.x / BASE_WIDTH) * 100}%`,
              top: `${(btn.y / BASE_HEIGHT) * 100}%`,
              width: `${(btn.w / BASE_WIDTH) * 100}%`,
              height: `${(btn.h / BASE_HEIGHT) * 100}%`,
              zIndex: btn.z || config.z || 2,
              backgroundImage: bgImage,
              backgroundSize: bgImage ? '100% 100%' : undefined,
              backgroundPosition: 'center',
              backgroundRepeat: 'no-repeat',
            }}
          >
            {btn.label}
          </button>
        );
      })}
    </div>
  );
}

function WheelColumn({ items, value, onChange, loop = true }) {
  const ITEM_HEIGHT = 44;
  const VISIBLE_ITEMS = 5;
  const containerRef = useRef(null);
  const scrollTimeout = useRef(null);

  // Mouse drag state/refs
  const [isDragging, setIsDragging] = useState(false);
  const isDraggingRef = useRef(false);
  const startYRef = useRef(0);
  const lastYRef = useRef(0);
  const lastTimeRef = useRef(0);
  const velocityRef = useRef(0);
  const hasDraggedRef = useRef(false);
  const momentumRafRef = useRef(null);

  const repeatedItems = loop ? [...items, ...items, ...items] : items;
  const offset = loop ? items.length : 0;

  // Set initial position
  useEffect(() => {
    if (containerRef.current) {
      const targetIndex = items.indexOf(value) + offset;
      containerRef.current.scrollTop = targetIndex * ITEM_HEIGHT;
    }
  }, []);

  // Attach global mousemove / mouseup listeners for desktop dragging
  useEffect(() => {
    const handleMouseMove = (e) => {
      if (!isDraggingRef.current || !containerRef.current) return;

      const now = performance.now();
      const dy = e.clientY - lastYRef.current;
      const dt = now - lastTimeRef.current;

      if (Math.abs(e.clientY - startYRef.current) > 4) {
        hasDraggedRef.current = true;
      }

      // Incremental scroll so infinite loop wrap-around in handleScroll isn't overwritten
      containerRef.current.scrollTop -= dy;

      if (dt > 0) {
        const instantVelocity = dy / dt;
        velocityRef.current = velocityRef.current * 0.4 + instantVelocity * 0.6;
      }

      lastYRef.current = e.clientY;
      lastTimeRef.current = now;
    };

    const handleMouseUp = () => {
      if (!isDraggingRef.current) return;
      isDraggingRef.current = false;

      // Clear drag flag after the synchronous click event has had a chance to check it
      setTimeout(() => {
        hasDraggedRef.current = false;
      }, 0);

      const el = containerRef.current;
      if (!el) {
        setIsDragging(false);
        return;
      }

      const timeSinceMove = performance.now() - lastTimeRef.current;
      const releaseVelocity = timeSinceMove < 80 ? velocityRef.current : 0;

      // Apply momentum if flicked fast enough
      if (Math.abs(releaseVelocity) > 0.15) {
        let scrollVel = -releaseVelocity; // px/ms
        let prevTime = performance.now();

        const step = (now) => {
          if (!containerRef.current || isDraggingRef.current) return;

          const dt = Math.min(now - prevTime, 32);
          prevTime = now;

          containerRef.current.scrollTop += scrollVel * dt;
          scrollVel *= Math.pow(0.92, dt / 16.67);

          const atEdge =
            !loop &&
            (containerRef.current.scrollTop <= 0 ||
              containerRef.current.scrollTop >=
                containerRef.current.scrollHeight - containerRef.current.clientHeight);

          if (Math.abs(scrollVel) > 0.05 && !atEdge) {
            momentumRafRef.current = requestAnimationFrame(step);
          } else {
            setIsDragging(false);
            const targetTop =
              Math.round(containerRef.current.scrollTop / ITEM_HEIGHT) * ITEM_HEIGHT;
            containerRef.current.scrollTo({ top: targetTop, behavior: 'smooth' });
          }
        };

        momentumRafRef.current = requestAnimationFrame(step);
      } else {
        setIsDragging(false);
        if (hasDraggedRef.current) {
          const targetTop = Math.round(el.scrollTop / ITEM_HEIGHT) * ITEM_HEIGHT;
          el.scrollTo({ top: targetTop, behavior: 'smooth' });
        }
      }
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      cancelAnimationFrame(momentumRafRef.current);
      clearTimeout(scrollTimeout.current);
    };
  }, [loop, ITEM_HEIGHT]);

  const handleMouseDown = (e) => {
    if (e.button !== 0) return; // Left click only
    cancelAnimationFrame(momentumRafRef.current);

    isDraggingRef.current = true;
    setIsDragging(true);
    startYRef.current = e.clientY;
    lastYRef.current = e.clientY;
    lastTimeRef.current = performance.now();
    velocityRef.current = 0;
    hasDraggedRef.current = false;
  };

  const handleScroll = (e) => {
    const el = e.target;
    const scrollTop = el.scrollTop;

    // Handle seamless infinite looping without jitter on mobile
    if (loop) {
      if (scrollTop <= ITEM_HEIGHT * 0.5) {
        el.scrollTop += items.length * ITEM_HEIGHT;
        return;
      }
      if (scrollTop >= (repeatedItems.length - VISIBLE_ITEMS + 0.5) * ITEM_HEIGHT) {
        el.scrollTop -= items.length * ITEM_HEIGHT;
        return;
      }
    }

    // Debounce state emission so mobile momentum doesn't spam re-renders
    clearTimeout(scrollTimeout.current);
    scrollTimeout.current = setTimeout(() => {
      const index = Math.round(el.scrollTop / ITEM_HEIGHT);
      const actualItem = repeatedItems[index % repeatedItems.length];
      if (actualItem !== undefined && actualItem !== value) {
        onChange(actualItem);
      }
    }, 60);
  };

  return (
    <div
      ref={containerRef}
      className="wheel"
      onScroll={handleScroll}
      onMouseDown={handleMouseDown}
      onDragStart={(e) => e.preventDefault()}
      style={{
        height: `${ITEM_HEIGHT * VISIBLE_ITEMS}px`,
        overflowY: 'auto',
        WebkitOverflowScrolling: 'touch',
        touchAction: 'pan-y',
        overscrollBehaviorY: 'contain',
        scrollSnapType: isDragging ? 'none' : 'y mandatory',
        cursor: isDragging ? 'grabbing' : 'grab',
        scrollbarWidth: 'none',
        msOverflowStyle: 'none',
        width: '50%',
        position: 'relative',
        zIndex: 3,
      }}
    >
      <style>{`div::-webkit-scrollbar { display: none; }`}</style>

      {/* Top buffer space */}
      <div style={{ height: `${ITEM_HEIGHT * Math.floor(VISIBLE_ITEMS / 2)}px` }} />

      {repeatedItems.map((item, idx) => {
        const isSelected = item === value;
        return (
          <div
            key={`wheel-item-${idx}-${item}`}
            style={{
              height: `${ITEM_HEIGHT}px`,
              lineHeight: `${ITEM_HEIGHT}px`,
              textAlign: 'center',
              scrollSnapAlign: 'center',
              scrollSnapStop: 'normal',
              fontSize: isSelected ? '28px' : '20px',
              fontWeight: isSelected ? '600' : '400',
              color: isSelected ? '#ffffff' : '#666666',
              transform: isSelected ? 'scale(1.1)' : 'scale(0.9)',
              transition: 'transform 0.15s ease, color 0.15s ease',
              userSelect: 'none',
              WebkitUserSelect: 'none',
            }}
            onClick={() => {
              // Prevent click-to-select from firing at the end of a drag
              if (hasDraggedRef.current) return;
              if (containerRef.current) {
                containerRef.current.scrollTo({
                  top: idx * ITEM_HEIGHT,
                  behavior: 'smooth',
                });
              }
            }}
          >
            {typeof item === 'number' ? String(item).padStart(2, '0') : item}
          </div>
        );
      })}

      {/* Bottom buffer space */}
      <div style={{ height: `${ITEM_HEIGHT * Math.floor(VISIBLE_ITEMS / 2)}px` }} />
    </div>
  );
}

function WheelTimePicker({ config, onChange }) {
  const ITEM_HEIGHT = 44; // Height of each number row in pixels
  const VISIBLE_ITEMS = 5; // How many items visible at once (must be odd)
  const [hour, setHour] = useState(config.defaultHour || 12);
  const [minute, setMinute] = useState(config.defaultMinute || 0);

  const hours = Array.from({ length: 12 }, (_, i) => i + 1); // 1 to 12
  const minutes = Array.from({ length: 60 }, (_, i) => i);   // 0 to 59

  const handleHourChange = (newHour) => {
    setHour(newHour);
    if (onChange) onChange({ hour: newHour, minute });
  };

  const handleMinuteChange = (newMinute) => {
    setMinute(newMinute);
    if (onChange) onChange({ hour, minute: newMinute });
  };

  return (
    <div
      style={{
        position: 'absolute',
        left: `${(config.x / BASE_WIDTH) * 100}%`,
        top: `${(config.y / BASE_HEIGHT) * 100}%`,
        width: `${(config.w / BASE_WIDTH) * 100}%`,
        height: `${ITEM_HEIGHT * VISIBLE_ITEMS}px`,
        zIndex: config.z || 2,
        backgroundColor: '#1c1c1e',
        borderRadius: '16px',
        overflow: 'hidden',
        display: 'flex',
        boxShadow: '0 10px 30px rgba(0,0,0,0.5)',
      }}
    >
      {/* Center Highlight Bar */}
      <div
        style={{
          position: 'absolute',
          top: `${ITEM_HEIGHT * Math.floor(VISIBLE_ITEMS / 2)}px`,
          left: '4%',
          width: '92%',
          height: `${ITEM_HEIGHT}px`,
          backgroundColor: 'rgba(255, 255, 255, 0.08)',
          borderRadius: '8px',
          pointerEvents: 'none',
          zIndex: 1,
        }}
      />

      {/* Top & Bottom Gradient Vignette (Gives the cylinder 3D fade) */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'linear-gradient(to bottom, #1c1c1e 0%, rgba(28,28,30,0) 25%, rgba(28,28,30,0) 75%, #1c1c1e 100%)',
          pointerEvents: 'none',
          zIndex: 2,
        }}
      />

      {/* Hour Column */}
      <WheelColumn
        items={hours}
        value={hour}
        onChange={handleHourChange}
      />

      {/* Minute Column */}
      <WheelColumn
        items={minutes}
        value={minute}
        onChange={handleMinuteChange}
      />
    </div>
  );
}

/**
 * Infinite Generator & Slot Drag-and-Drop Component
 * (Plus sign badge removed)
 */
function GeneratorsGroup({ config, stageRef }) {
  const [slotItems, setSlotItems] = useState({});
  const [dragState, setDragState] = useState(null);

  const startDrag = (sourceType, originSlotId, itemData, e) => {
    e.stopPropagation();
    e.target.setPointerCapture(e.pointerId);

    const stageRect = stageRef.current.getBoundingClientRect();
    const initX = sourceType === 'gen' ? itemData.x : config.slots[originSlotId].x;
    const initY = sourceType === 'gen' ? itemData.y : config.slots[originSlotId].y;

    setDragState({
      source: sourceType,
      originSlotId: originSlotId,
      image: itemData.image,
      x: initX,
      y: initY,
      initX,
      initY,
      startX: e.clientX,
      startY: e.clientY,
      stageW: stageRect.width,
      stageH: stageRect.height,
    });
  };

  const handlePointerMove = (e) => {
    if (!dragState) return;

    const deltaX = ((e.clientX - dragState.startX) / dragState.stageW) * BASE_WIDTH;
    const deltaY = ((e.clientY - dragState.startY) / dragState.stageH) * BASE_HEIGHT;

    setDragState((prev) => ({
      ...prev,
      x: prev.initX + deltaX,
      y: prev.initY + deltaY,
    }));
  };

  const handlePointerUp = (e) => {
    if (!dragState) return;
    try {
      e.target.releasePointerCapture(e.pointerId);
    } catch (_) {}

    const { source, originSlotId, image, x, y } = dragState;

    let targetSlotId = null;
    let minDistance = Infinity;

    Object.entries(config.slots).forEach(([slotId, slotCoords]) => {
      const dist = Math.hypot(slotCoords.x - x, slotCoords.y - y);
      if (dist < minDistance) {
        minDistance = dist;
        targetSlotId = Number(slotId);
      }
    });

    const SNAP_RADIUS = 125;

    setSlotItems((prev) => {
      const next = { ...prev };

      // Remove from source slot if dragged from a slot
      if (source === 'slot' && originSlotId !== null) {
        delete next[originSlotId];
      }

      // If dropped onto a slot, replace/set item
      if (targetSlotId !== null && minDistance < SNAP_RADIUS) {
        next[targetSlotId] = {
          id: Date.now(),
          image: image,
        };
      }

      return next;
    });
    setDragState(null);
  };

  return (
    <div
      className="generators-container"
      style={{ zIndex: config.z || 2 }}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
    >
      {/* 1. Target Slots */}
      {Object.entries(config.slots).map(([slotId, slot]) => (
        <div
          key={`slot-${slotId}`}
          className="slot-target"
          style={{
            left: `${(slot.x / BASE_WIDTH) * 100}%`,
            top: `${(slot.y / BASE_HEIGHT) * 100}%`,
            width: `${(config.w / BASE_WIDTH) * 100}%`,
            height: `${(config.h / BASE_HEIGHT) * 100}%`,
          }}
        />
      ))}

      {/* 2. Items currently placed in Slots */}
      {Object.entries(slotItems).map(([slotId, item]) => {
        if (dragState?.source === 'slot' && String(dragState.originSlotId) === String(slotId)) {
          return null;
        }

        const slot = config.slots[slotId];
        if (!slot) return null;

        return (
          <div
            key={`slot-item-${slotId}`}
            data-slot-id={slotId}
            className="generator-item slotted-item"
            onPointerDown={(e) => startDrag('slot', slotId, item, e)}
            style={{
              left: `${(slot.x / BASE_WIDTH) * 100}%`,
              top: `${(slot.y / BASE_HEIGHT) * 100}%`,
              width: `${(config.w / BASE_WIDTH) * 100}%`,
              height: `${(config.h / BASE_HEIGHT) * 100}%`,
              backgroundImage: `url(${item.image})`,
            }}
          />
        );
      })}

      {/* 3. The Generator Spawners (Plus sign removed) */}
      {Object.entries(config.gen || {}).map(([genId, genData]) => (
        <div
          key={`gen-${genId}`}
          className="generator-spawner"
          onPointerDown={(e) => startDrag('gen', null, genData, e)}
          style={{
            left: `${(genData.x / BASE_WIDTH) * 100}%`,
            top: `${(genData.y / BASE_HEIGHT) * 100}%`,
            width: `${(config.w / BASE_WIDTH) * 100}%`,
            height: `${(config.h / BASE_HEIGHT) * 100}%`,
            backgroundImage: `url(${genData.image})`,
          }}
        />
      ))}

      {/* 4. Active Dragging Floating Clone */}
      {dragState && (
        <div
          className="generator-item is-dragging"
          style={{
            left: `${(dragState.x / BASE_WIDTH) * 100}%`,
            top: `${(dragState.y / BASE_HEIGHT) * 100}%`,
            width: `${(config.w / BASE_WIDTH) * 100}%`,
            height: `${(config.h / BASE_HEIGHT) * 100}%`,
            backgroundImage: `url(${dragState.image})`,
          }}
        />
      )}
    </div>
  );
}

function App() {
  const audioCtxRef = useRef(null);
  useEffect(() => {
    return () => {
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        audioCtxRef.current.close();
      }
    };
  }, []);

  // Round 5: optional, quiet game feedback (no new artwork or screen controls).
  // AudioContext is created only after an actual user gesture; unsupported devices fall back silently.
  const playUiCue = (kind = 'tap') => {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!audioCtxRef.current) audioCtxRef.current = new Ctx();
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') void ctx.resume();
      const now = ctx.currentTime;
      const frequency = kind === 'collect' ? 660 : kind === 'clue' ? 510 : kind === 'close' ? 330 : 420;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(frequency, now);
      if (kind === 'collect') osc.frequency.exponentialRampToValueAtTime(880, now + .16);
      gain.gain.setValueAtTime(.0001, now);
      gain.gain.exponentialRampToValueAtTime(.045, now + .013);
      gain.gain.exponentialRampToValueAtTime(.0001, now + (kind === 'collect' ? .22 : .105));
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(now); osc.stop(now + (kind === 'collect' ? .23 : .12));
      osc.onended = () => { osc.disconnect(); gain.disconnect(); };
    } catch (_) { /* Browser audio is optional. */ }
  };
  const tactileCue = (kind = 'tap') => {
    playUiCue(kind);
    // Tiny haptic on devices that implement vibration; browsers may ignore it.
    if (kind !== 'close' && navigator.vibrate) {
      try { navigator.vibrate(kind === 'collect' ? 16 : 9); } catch (_) { /* optional */ }
    }
  };
  const handleSceneAction = (callback, kind = 'tap') => {
    tactileCue(kind);
    callback?.();
  };
  const [blankText, setBlankText] = useState("");
  const [tutorialStep, setTutorialStep] = useState(1);
  const [currentSceneId, setCurrentSceneId] = useState(1);
  const [taskId, setTaskId] = useState(9);
  const [hintId, setHintId] = useState(1);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [userCoords, setUserCoords] = useState({ lat: 0, lon: 0 });

  const [textboxValue, setTextboxValue] = useState('');
  const [timeText, setTimeText] = useState('12:00');
  const [selectedModes, setSelectedModes] = useState([]);
  const [afterdivid, setafterdivid] = useState(9);

  const stageRef = useRef(null);
  const harbourPlayer = useRef(null);
  const watchIdRef = useRef(null);

  const taskcompleteRef = useRef({1:false, 2:false, 3:false, 4:false, 5:false, 6:false, 7:false, 8:false, 9:false});
  const [currentOverlayId, setCurrentOverlayId] = useState(null);

  const openOverlay = (id) => setCurrentOverlayId(id);
  const closeOverlay = () => {
    playUiCue('close');
    setCurrentOverlayId(null);
  };

  // Let keyboard / assistive-technology users dismiss the existing overlay.
  useEffect(() => {
    if (currentOverlayId === null) return;
    const onKeyDown = (event) => {
      if (event.key === 'Escape' && !event.target.closest?.('.hkv-film')) {
        event.preventDefault();
        setCurrentOverlayId(null);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [currentOverlayId]);


  const [blackFade, setBlackFade] = useState({ opacity: 1, duration: 0 });
  const [crossfade, setCrossfade] = useState(null);

  const enablelocation = async () => {
    setUserCoords({ lat: 22.32040329, lon: 114.161784 });
    goToScene(5, 'fade', 800);
    /*
    try {

      const permissionStatus = await Geolocation.requestPermissions();
      if (permissionStatus.location !== 'granted') {
        goToScene(4, 'fade', 800);
        return;
      }

      let isFirstFix = true;
      const id = await Geolocation.watchPosition(
        { enableHighAccuracy: true, maximumAge: 1000, timeout: 10000 },
        (position, err) => {
          if (err) {
            if (isFirstFix) goToScene(4, 'fade', 800);
            return;
          }
          if (position?.coords) {
            const { latitude, longitude } = position.coords;
            setUserCoords({ lat: latitude, lon: longitude });
            if (isFirstFix) {
              isFirstFix = false;
              goToScene(5, 'fade', 800);
            }
          }
        }
      );
      watchIdRef.current = id;
    } catch (_) {
      goToScene(4, 'fade', 800);
    }
    */
  };

  const getUserLocationStatus = () => {
    if (!userCoords) return { text: "💡前往大角咀", activeTask: null };

    const userPt = [userCoords.lat, userCoords.lon];
    const inOrange = isPointInPolygon(userPt, ORANGE_BOUNDARY);

    if (!inOrange) {
      return { text: "💡前往大角咀", activeTask: null };
    }

    if (!taskcompleteRef.current[9]) {
      return { text: "📍已到達大角咀", activeTask: null };
    }

    for (const task of Object.values(INITIAL_TASKS)) {
      const taskCoords = task.vertices.map(([lon, lat]) => [lat, lon]);
      if (isPointInPolygon(userPt, taskCoords)) {
        return { text: `📍已到達${task.label}`, activeTask: task };
      }
    }

    return { text: "💡前往謎題區域", activeTask: null };
  };

  const { text: statusText, activeTask } = getUserLocationStatus();

  useEffect(() => {
    return () => {
      if (watchIdRef.current !== null) {
        Geolocation.clearWatch({ id: watchIdRef.current });
      }
    };
  }, []);

  const goToScene = (sceneId, transition = 'default', time = 600) => {
    if (sceneId==9) {setTimeout(() => goToScene(8, 'fade', 800), 3500);}
    if (isTransitioning) return;
    const durationMs = time <= 20 ? time * 1000 : time;

    if (transition === 'fade') {
      const halfTime = durationMs / 2;
      setIsTransitioning(true);
      setBlackFade({ opacity: 0, duration: halfTime });

      setTimeout(() => {
        setCurrentSceneId(sceneId);
        setBlackFade({ opacity: 1, duration: halfTime });

        setTimeout(() => {
          setIsTransitioning(false);
          setBlackFade({ opacity: 1, duration: 0 });
        }, halfTime);
      }, halfTime);
    } else if (transition === 'crossfade') {
      setIsTransitioning(true);
      setCrossfade({
        fromId: currentSceneId,
        toId: sceneId,
        topOpacity: 0,
        duration: durationMs,
      });

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setCrossfade((prev) => (prev ? { ...prev, topOpacity: 1 } : null));
        });
      });

      setTimeout(() => {
        setCurrentSceneId(sceneId);
        setCrossfade(null);
        setIsTransitioning(false);
      }, durationMs);
    } else {
      setCurrentSceneId(sceneId);
    }
  };

  const playpiano = (note) => {
    // 3. Lazy initialize AudioContext on the first user interaction
    if (!audioCtxRef.current) {
      audioCtxRef.current = new (window.AudioContext || window.webkitAudioContext)();
    }

    const audioCtx = audioCtxRef.current;

    // Resume context if browser put it in 'suspended' state
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }

    // Parse note pitch and octave (defaults to octave 4 if omitted)
    const match = String(note).trim().match(/^([A-Ga-g][#b]?)([4-5])?$/);
    if (!match) {
      console.warn(`Invalid note format: "${note}". Use e.g. "C", "C#", "F#4", "A5".`);
      return;
    }

    const pitch = match[1].toUpperCase();
    const octave = match[2] ? parseInt(match[2], 10) : 4;

    const semitoneOffset = NOTE_OFFSETS[pitch];
    if (semitoneOffset === undefined) return;

    // Calculate frequency: f = 440 * 2^((midi - 69) / 12)
    const midiNumber = (octave + 1) * 12 + semitoneOffset;
    const frequency = 440 * Math.pow(2, (midiNumber - 69) / 12);

    const now = audioCtx.currentTime;

    // 1. Harmonics
    const osc1 = audioCtx.createOscillator();
    const osc2 = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(frequency, now);

    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(frequency * 2, now); // 2nd harmonic overtone

    // 2. Piano envelope
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.7, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.8);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(audioCtx.destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 1.8);
    osc2.stop(now + 1.8);

    // 3. Garbage collection: disconnect nodes to prevent memory leak when spammed
    osc1.onended = () => {
      osc1.disconnect();
      osc2.disconnect();
      gain.disconnect();
    };
  };

  // Demo Scenes Configuration
  // Task 9 opens the district. Only the eight location tasks have pieces.
  const collected = Object.entries(taskcompleteRef.current)
    .filter(([id, done]) => done && id !== '9')
    .map(([id]) => id);

  const SCENES = {
    1: {
      wallpaper: '/1_1.png',
      divs: {
        1: {
          type: 'button',
          x: 175, y: 1251, w: 556, h: 151, z: 2,
          func: () => goToScene(2, 'crossfade', 1000),
        },
      },
    },
    2: {
      wallpaper: '/1_4.png',
      divs: {
        1: {
          type: 'button',
          x: 213, y: 1374, w: 474, h: 138,
          func: () => goToScene(6, 'fade', 1000),
        },
        2: {
          type: 'button',
          x: 43, y: 14, w: 122, h: 119,
          func: () => goToScene(1, 'fade', 1000),
        }
      },
    },
    6: {
      wallpaper: '/1_5.png',
      divs: {
        1: {
          type: 'button',
          x: 213, y: 1374, w: 474, h: 138,
          func: () => goToScene(7, 'fade', 1000),
        },
        2: {
          type: 'button',
          x: 43, y: 14, w: 122, h: 119,
          func: () => goToScene(2, 'fade', 1000),
        }
      },
    },
    7: {
      wallpaper: '/blank.png',
      divs: {
        1: { 
            type: 'button',
            image: '/map_bottom.png',
            label: `繼續…`,
            x: 191, y: 1348, w: 524, h: 170, z: 2,
            func: () => goToScene(3, 'fade', 1000),
          },
        2: {
            type: 'paragraph',
            div: <div style={{  
              fontFamily: 'MyCustomFont',
              fontSize: '1rem',
              lineHeight: '1.2',
              color: '#3A1301',//'#503414',
            }}>{beforediv[0]}</div>,
            x: 90, y: 220, w: 740, h: 1100, z: 1,
          }
      },
    },
    3: {
      wallpaper: '/2_1.png',
      divs: {
        1: {
          type: 'button',
          x: 194, y: 1254, w: 515, h: 161, z: 1,
          func: () => enablelocation(),
        },
        2: {
          type: 'button',
          x: 21, y: 36, w: 113, h: 113,
          func: () => goToScene(6, 'fade', 1000),
        }
      },
    },
    4: {
      wallpaper: '/2_3.png',
      divs: {},
    },
    5: {
      isMap: true,
      divs: {
        30: { 
          type: 'button',
          x: 706, y: 80, w: 122, h: 110, z: 199,
          func: () => openOverlay(3),
        },
        1: { 
          type: 'div',
          x: 49, y: 48, w: 807, h: 176, z: 199, 
          image: '/3_1.png'
        },
        2: { 
          type: 'button',
          x: 600, y: 500, w: 50, h: 50, z: 199,
          noeffect: true,
          func: () => setUserCoords(prev => ({ ...prev, lat: prev.lat + 0.00005 }))
        },
        3: { 
          type: 'button',
          x: 550, y: 550, w: 50, h: 50, z: 199,
          noeffect: true,
          func: () => setUserCoords(prev => ({ ...prev, lon: prev.lon - 0.00005 }))
        },
        4: { 
          type: 'button',
          x: 600, y: 600, w: 50, h: 50, z: 199,
          noeffect: true,
          func: () => setUserCoords(prev => ({ ...prev, lat: prev.lat - 0.00005 }))
        },
        5: { 
          type: 'button',
          x: 650, y: 550, w: 50, h: 50, z: 199,
          noeffect: true,
          func: () => setUserCoords(prev => ({ ...prev, lon: prev.lon + 0.00005 }))
        },
        6: { 
          type: 'button',
          x: 600, y: 750, w: 100, h: 100, z: 199,
          noeffect: true,
          func: () => setUserCoords(prev => ({ ...prev, lat: prev.lat + 0.0005 }))
        },
        7: { 
          type: 'button',
          x: 500, y: 850, w: 100, h: 100, z: 199,
          noeffect: true,
          func: () => setUserCoords(prev => ({ ...prev, lon: prev.lon - 0.0005 }))
        },
        8: { 
          type: 'button',
          x: 600, y: 950, w: 100, h: 100, z: 199,
          noeffect: true,
          func: () => setUserCoords(prev => ({ ...prev, lat: prev.lat - 0.0005 }))
        },
        9: { 
          type: 'button',
          x: 700, y: 850, w: 100, h: 100, z: 199,
          noeffect: true,
          func: () => setUserCoords(prev => ({ ...prev, lon: prev.lon + 0.0005 }))
        },
        10: { 
          type: 'text',
          text: statusText,
          color: "000000",
          fontSize: 20,
          x: 93, y: 89, w: 465, h: 98, z: 199,
        },
        ...(activeTask && !taskcompleteRef.current[activeTask.id] && {
          11: { 
            type: 'button',
            image: '/map_bottom.png',
            label: `進入${activeTask.label}`,
            x: 191, y: 1248, w: 524, h: 170, z: 1,
            func: () => {
              setTextboxValue("");
              setTaskId(activeTask.id);
              setHintId(1);
              goToScene(activeTask.scene, 'fade', 800);
            },
          },
        }),
        ...(tutorialStep<=4 && {
          12: { 
            type: 'button',
            image: `/t${tutorialStep}.png`,
            x: 0, y: 0, w: 900, h: 1600, z: 10,
            noeffect: true,
            func: () => {setTutorialStep(n => n+1);},
          },
        }),
        /*
        ...(tutorialStep==5 && !isPointInPolygon([userCoords.lat, userCoords.lon], ORANGE_BOUNDARY) && {
          13: { 
            type: 'button',
            image: `/t5.png`,
            x: 0, y: 0, w: 900, h: 1600, z: 10,
            noeffect: true,
            func: () => {setTutorialStep(6);},
          },
        }),
        ...([5,6].includes(tutorialStep) && isPointInPolygon([userCoords.lat, userCoords.lon], ORANGE_BOUNDARY) && {
          14: { 
            type: 'button',
            image: `/t6.png`,
            x: 0, y: 0, w: 900, h: 1600, z: 10,
            noeffect: true,
            func: () => {setTutorialStep(7);},
          },
        }),
        */
       ...([5,6].includes(tutorialStep) && {
          14: { 
            type: 'button',
            image: `/t6.png`,
            x: 0, y: 0, w: 900, h: 1600, z: 10,
            noeffect: true,
            func: () => {setTutorialStep(7);},
          },
        }),
        ...(tutorialStep>4 && !taskcompleteRef.current[9] && isPointInPolygon([userCoords.lat, userCoords.lon], ORANGE_BOUNDARY) && {
          15: { 
            type: 'button',
            image: '/map_bottom.png',
            label: `進入大角咀`,
            x: 191, y: 1248, w: 524, h: 170, z: 11,
            func: () => {
              setTextboxValue("");
              goToScene(99, 'fade', 800);
            },
          },
        }),
        ...(taskcompleteRef.current[9] && [12,13].includes(tutorialStep) && {
          16: { 
            type: 'button',
            image: `/t${tutorialStep}.png`,
            x: 0, y: 0, w: 900, h: 1600, z: 10,
            noeffect: true,
            func: () => {setTutorialStep(n => n+1);},
          },
        }),
        ...(taskcompleteRef.current[9] && {20: { 
            type: 'button',
            x: 580, y: 80, w: 119, h: 107, z: 199,
            func: () => openOverlay(2),
          },
        })
      },
    },
    8: {
      wallpaper: '/blank.png',
      divs: {
        1: { 
            type: 'button',
            image: '/map_bottom.png',
            label: `繼續…`,
            x: 191, y: 1348, w: 524, h: 170, z: 2,
            func: () => {
              setTextboxValue("");
              goToScene(5, 'fade', 800);
            },
          },
        2: {
            type: 'paragraph',
            div: <div style={{  
              fontFamily: 'MyCustomFont',
              fontSize: '1rem',
              lineHeight: '1.2',
              color: '#3A1301',//'#503414',
            }}>{afterdiv[afterdivid]}</div>,
            x: 90, y: 220, w: 740, h: 1100, z: 1,
          }
      },
    },
    9: {
      wallpaper: '/cor.png',
      divs: {},
    },
    10: {
      wallpaper: '/10_1.png',
      divs: {
        1: { 
            type: 'button',
            x: 187, y: 1176, w: 519, h: 151, z: 1,
            func: () => goToScene(11, 'fade', 800),
          },
      },
    },
    11: {
      wallpaper: '/10_2.png',
      divs: {
        1: {
          type: 'generators',
          w: 80, h: 80, z: 3,
          slots: {
            1: { x: 65, y: 431 },
            2: { x: 170, y: 431 },
            3: { x: 655, y: 431 },
            4: { x: 760, y: 431 },
            5: { x: 60, y: 935 },
            6: { x: 165, y: 935 },
            7: { x: 650, y: 935 },
            8: { x: 755, y: 935 },
            9: { x: 305, y: 658 },
            10: { x: 410, y: 658 },
            11: { x: 515, y: 658 },
          },
          gen: {
            1: { image: '/1w1.png', x: 30, y: 1150 },
            2: { image: '/1w2.png', x: 115, y: 1150 },
            3: { image: '/1w3.png', x: 200, y: 1150 },
            4: { image: '/1w4.png', x: 285, y: 1150 },
            5: { image: '/1w5.png', x: 370, y: 1150 },
            6: { image: '/1w6.png', x: 455, y: 1150 },
            7: { image: '/1w7.png', x: 540, y: 1150 },
            8: { image: '/1w8.png', x: 625, y: 1150 },
            9: { image: '/1w9.png', x: 710, y: 1150 },
            10: { image: '/1w10.png', x: 795, y: 1150 },
            11: { image: '/1w11.png', x: 30, y: 1250 },
            12: { image: '/1w12.png', x: 115, y: 1250 },
            13: { image: '/1w13.png', x: 200, y: 1250 },
            14: { image: '/1w14.png', x: 285, y: 1250 },
            15: { image: '/1w15.png', x: 370, y: 1250 },
            16: { image: '/1w16.png', x: 455, y: 1250 },
            17: { image: '/1w17.png', x: 540, y: 1250 },
            18: { image: '/1w18.png', x: 625, y: 1250 },
            19: { image: '/1w19.png', x: 710, y: 1250 },
            20: { image: '/1w20.png', x: 795, y: 1250 },
          },
        },
        2: { 
          type: 'button',
          x: 278, y: 1383, w: 534, h: 160, z: 1,
          func: () => {
            const cor = document.querySelector('[data-slot-id="1"]')?.style.backgroundImage.includes('/1w10.png') &&
              document.querySelector('[data-slot-id="2"]')?.style.backgroundImage.includes('/1w2.png') &&
              document.querySelector('[data-slot-id="3"]')?.style.backgroundImage.includes('/1w10.png') &&
              document.querySelector('[data-slot-id="4"]')?.style.backgroundImage.includes('/1w11.png') &&
              document.querySelector('[data-slot-id="9"]')?.style.backgroundImage.includes('/1w10.png') &&
              document.querySelector('[data-slot-id="10"]')?.style.backgroundImage.includes('/1w13.png') &&
              document.querySelector('[data-slot-id="11"]')?.style.backgroundImage.includes('/1w16.png') &&
              document.querySelector('[data-slot-id="5"]')?.style.backgroundImage.includes('/1w17.png') &&
              document.querySelector('[data-slot-id="6"]')?.style.backgroundImage.includes('/1w20.png') &&
              document.querySelector('[data-slot-id="7"]')?.style.backgroundImage.includes('/1w4.png') &&
              document.querySelector('[data-slot-id="8"]')?.style.backgroundImage.includes('/1w8.png');
            if (cor) {
              taskcompleteRef.current[1]=true;
              setafterdivid(1);
              goToScene(9, 'crossfade', 800);
            }
            else {
              openOverlay(1);
            }
          },
        },
        3: { 
          type: 'button',
          x: 775, y: 61, w: 94, h: 88, z: 1,
          func: () => {
            openOverlay(4);
          },
        },
        4: { 
          type: 'button',
          x: 77, y: 1389, w: 154, h: 139, z: 1,
          func: () => {
            openOverlay(5);
          },
        },
      },
    },
    19: {
      wallpaper: '/blank.png',
      divs: {
        1: { 
            type: 'button',
            image: '/map_bottom.png',
            label: `繼續…`,
            x: 191, y: 1348, w: 524, h: 170, z: 2,
            func: () => {
              setTextboxValue("");
              goToScene(10, 'fade', 800);
            },
          },
        2: {
            type: 'paragraph',
            div: <div style={{  
              fontFamily: 'MyCustomFont',
              fontSize: '1rem',
              lineHeight: '1.2',
              color: '#3A1301',//'#503414',
            }}>{beforediv[1]}</div>,
            x: 90, y: 220, w: 740, h: 1100, z: 1,
          }
      },
    },
    20: {
      wallpaper: '/20_1.png',
      divs: {
        1: { 
            type: 'button',
            label: '',
            x: 200, y: 1198, w: 499, h: 151, z: 1,
            func: () => goToScene(21, 'fade', 800),
          },
      },
    },
    21: {
      wallpaper: '/20_2.png',
      divs: {
        1: {
          type: 'textbox',
          x: 65, y: 1220, w: 765, h: 116, z: 3,
          placeholder: '請在此輸入答案…',
          value: textboxValue,
          onChange: (e) => setTextboxValue(e.target.value),
        },
        2: { 
          type: 'button',
          x: 278, y: 1383, w: 534, h: 160, z: 1,
          func: () => {
            if (textboxValue=="76374760") {
              setTextboxValue("");
              setTaskId(22);
              setHintId(1);
              goToScene(22, 'crossfade', 800);
            }
            else {
              openOverlay(1);
            }
          },
        },
        3: { 
          type: 'button',
          x: 775, y: 61, w: 94, h: 88, z: 1,
          func: () => {
            openOverlay(4);
          },
        },
        4: { 
          type: 'button',
          x: 77, y: 1389, w: 154, h: 139, z: 1,
          func: () => {
            openOverlay(5);
          },
        },
      },
    },
    22: {
      wallpaper: '/20_3.png',
      divs: {
        1: {
          type: 'textbox',
          x: 65, y: 1175, w: 765, h: 116, z: 3,
          placeholder: '請在此輸入答案…',
          value: textboxValue,
          onChange: (e) => setTextboxValue(e.target.value),
        },
        2: { 
          type: 'button',
          x: 278, y: 1383, w: 534, h: 160, z: 1,
          func: () => {
            if (textboxValue=="彩虹") {
              taskcompleteRef.current[2]=true;
              setafterdivid(2);
              goToScene(9, 'crossfade', 800);
            }
            else {
              openOverlay(1);
            }
          },
        },
        3: { 
          type: 'button',
          x: 775, y: 61, w: 94, h: 88, z: 1,
          func: () => {
            openOverlay(4);
          },
        },
        4: { 
          type: 'button',
          x: 77, y: 1389, w: 154, h: 139, z: 1,
          func: () => {
            openOverlay(5);
          },
        },
      },
    },
    29: {
      wallpaper: '/blank.png',
      divs: {
        1: { 
            type: 'button',
            image: '/map_bottom.png',
            label: `繼續…`,
            x: 191, y: 1348, w: 524, h: 170, z: 2,
            func: () => {
              setTextboxValue("");
              goToScene(20, 'fade', 800);
            },
          },
        2: {
            type: 'paragraph',
            div: <div style={{  
              fontFamily: 'MyCustomFont',
              fontSize: '1rem',
              lineHeight: '1.2',
              color: '#3A1301',//'#503414',
            }}>{beforediv[2]}</div>,
            x: 90, y: 220, w: 740, h: 1100, z: 1,
          }
      },
    },
    30: {
      wallpaper: '/30_1.png',
      divs: {
        1: { 
            type: 'button',
            x: 200, y: 1198, w: 496, h: 147, z: 1,
            func: () => goToScene(31, 'fade', 800),
          },
      },
    },
    31: {
      wallpaper: '/30_2.png',
      divs: {
        1: {
          type: 'textbox',
          x: 65, y: 1220, w: 762, h: 116, z: 3,
          placeholder: '請在此輸入答案…',
          value: textboxValue,
          onChange: (e) => setTextboxValue(e.target.value),
        },
        2: { 
          type: 'button',
          x: 278, y: 1383, w: 534, h: 160, z: 1,
          func: () => {
            if (textboxValue=="無間道") {
              taskcompleteRef.current[3]=true;
              setafterdivid(3);
              goToScene(9, 'crossfade', 800);
            }
            else {
              openOverlay(1);
            }
          },
        },
        3: { 
          type: 'button',
          x: 775, y: 61, w: 94, h: 88, z: 1,
          func: () => {
            openOverlay(4);
          },
        },
        4: { 
          type: 'button',
          x: 77, y: 1389, w: 154, h: 139, z: 1,
          func: () => {
            openOverlay(5);
          },
        },
      },
    },
    39: {
      wallpaper: '/blank.png',
      divs: {
        1: { 
            type: 'button',
            image: '/map_bottom.png',
            label: `繼續…`,
            x: 191, y: 1348, w: 524, h: 170, z: 2,
            func: () => {
              setTextboxValue("");
              goToScene(30, 'fade', 800);
            },
          },
        2: {
            type: 'paragraph',
            div: <div style={{  
              fontFamily: 'MyCustomFont',
              fontSize: '1rem',
              lineHeight: '1.2',
              color: '#3A1301',//'#503414',
            }}>{beforediv[3]}</div>,
            x: 90, y: 220, w: 740, h: 1100, z: 1,
          }
      },
    },
    40: {
      wallpaper: '/40_1.png',
      divs: {
        1: { 
            type: 'button',
            x: 203, y: 1223, w: 490, h: 135, z: 1,
            func: () => goToScene(41, 'fade', 800),
          },
      },
    },
    41: {
      wallpaper: '/40_2.png',
      divs: {
        1: {
          type: 'textbox',
          x: 62, y: 1220, w: 770, h: 116, z: 3,
          placeholder: '請在此輸入答案…',
          value: textboxValue,
          onChange: (e) => setTextboxValue(e.target.value),
        },
        2: { 
          type: 'button',
          x: 278, y: 1383, w: 534, h: 160, z: 1,
          func: () => {
            if (textboxValue=="好世界洋樓") {
              taskcompleteRef.current[4]=true;
              setafterdivid(4);
              goToScene(9, 'crossfade', 800);
            }
            else {
              openOverlay(1);
            }
          },
        },
        3: { 
          type: 'button',
          x: 775, y: 61, w: 94, h: 88, z: 1, z: 1,
          func: () => {
            openOverlay(4);
          },
        },
        4: { 
          type: 'button',
          x: 77, y: 1389, w: 154, h: 139, z: 1,
          func: () => {
            openOverlay(5);
          },
        },
        5: { 
          type: 'button',
          x: 112, y: 736, w: 188, h: 308, z: 1,
          func: () => {
            openOverlay(6);
          },
        },
        6: { 
          type: 'button',
          x: 354, y: 739, w: 188, h: 292, z: 1,
          func: () => {
            openOverlay(7);
          },
        },
        7: { 
          type: 'button',
          x: 593, y: 736, w: 191, h: 292, z: 1,
          func: () => {
            openOverlay(8);
          },
        },
      },
    },
    49: {
      wallpaper: '/blank.png',
      divs: {
        1: { 
            type: 'button',
            image: '/map_bottom.png',
            label: `繼續…`,
            x: 191, y: 1348, w: 524, h: 170, z: 2,
            func: () => {
              setTextboxValue("");
              goToScene(40, 'fade', 800);
            },
          },
        2: {
            type: 'paragraph',
            div: <div style={{  
              fontFamily: 'MyCustomFont',
              fontSize: '1rem',
              lineHeight: '1.2',
              color: '#3A1301',//'#503414',
            }}>{beforediv[4]}</div>,
            x: 90, y: 220, w: 740, h: 1100, z: 1,
          }
      },
    },
    50: {
      wallpaper: '/harbour/arrival.webp',
      divs: {
        1: {
          type: 'button',
          ariaLabel: '下一步：閱讀大同新邨背景故事',
          x: 200, y: 1201, w: 496, h: 141, z: 1,
          func: () => goToScene(59, 'fade', 800),
        },
      },
    },
    // Task 5 has no separate answer screen. Its chapter returns directly to the map.
    58: {
      player: harbourPlayer,
      previous: collected.filter(id => id !== '5'),
      onContinue: () => goToScene(5, 'fade', 800),
    },
    59: {
      wallpaper: '/blank.png',
      divs: {
        1: { 
            type: 'button',
            image: '/map_bottom.png',
            label: `繼續…`,
            x: 191, y: 1348, w: 524, h: 170, z: 2,
            func: () => {
              setTextboxValue("");
              if (isTransitioning || taskcompleteRef.current[5]) return;
              taskcompleteRef.current[5] = true;
              goToScene(58, 'fade', 800);
            },
          },
        2: {
            type: 'paragraph',
            div: <div style={{  
              fontFamily: 'MyCustomFont',
              fontSize: '1rem',
              lineHeight: '1.2',
              color: '#3A1301',//'#503414',
            }}>{beforediv[5]}</div>,
            x: 90, y: 220, w: 740, h: 1100, z: 1,
          }
      },
    },
    60: {
      wallpaper: '/60_1.png',
      divs: {
        1: { 
            type: 'button',
            x: 203, y: 1201, w: 490, h: 144, z: 1,
            func: () => goToScene(9, 'crossfade', 800), //goToScene(60, 'fade', 800),
          },
        2: { 
            type: 'button',
            x: 278, y: 1383, w: 534, h: 160, z: 1,
            func: () => {
              taskcompleteRef.current[6]=true;
              setafterdivid(6);
              goToScene(9, 'crossfade', 800);
            }
          },
      },
    },
    69: {
      wallpaper: '/blank.png',
      divs: {
        1: { 
            type: 'button',
            image: '/map_bottom.png',
            label: `繼續…`,
            x: 191, y: 1348, w: 524, h: 170, z: 2,
            func: () => {
              setTextboxValue("");
              goToScene(60, 'fade', 800);
            },
          },
        2: {
            type: 'paragraph',
            div: <div style={{  
              fontFamily: 'MyCustomFont',
              fontSize: '1rem',
              lineHeight: '1.2',
              color: '#3A1301',//'#503414',
            }}>{beforediv[6]}</div>,
            x: 90, y: 220, w: 740, h: 1100, z: 1,
          }
      },
    },
    70: {
      wallpaper: '/70_1.png',
      divs: {
        1: { 
            type: 'button',
            x: 200, y: 1198, w: 496, h: 144, z: 1,
            func: () => goToScene(71, 'fade', 800),
          },
      },
    },
    71: {
      wallpaper: '/70_2.png',
      divs: {
        1: {
          type: 'button',
          x: 209, y: 598, w: 478, h: 113, z: 3,
          func: () => {openOverlay(9);},
        },
        2: {
          type: 'checkboxes',
          onChange: (keys) => {setSelectedModes(keys);},
          buttons: {
            1: { x: 209, y: 755, w: 161, h: 145, z: 2},
            2: { x: 376, y: 755, w: 161, h: 145, z: 2},
            3: { x: 545, y: 755, w: 161, h: 145, z: 2},
            4: { x: 712, y: 755, w: 161, h: 145, z: 2},
            5: { x: 288, y: 965, w: 138, h: 135, z: 2},
            6: { x: 436, y: 965, w: 138, h: 135, z: 2},
            7: { x: 577, y: 965, w: 138, h: 135, z: 2},
            8: { x: 728, y: 965, w: 138, h: 135, z: 2},
            9: { x: 288, y: 1170, w: 138, h: 128, z: 2},
            10: { x: 432, y: 1170, w: 138, h: 128, z: 2},
            11: { x: 580, y: 1170, w: 138, h: 128, z: 2},
            12: { x: 722, y: 1170, w: 138, h: 128, z: 2},
          },
        },
        3: {
          type: "button",
          x: 278, y: 1383, w: 534, h: 160,
          func: () => {
            if (timeText=="02:00" && JSON.stringify(selectedModes.sort())==JSON.stringify(['1','10','3','5','6'])) {
              taskcompleteRef.current[7]=true;
              setafterdivid(7);
              goToScene(9, 'crossfade', 800);
            }
            else {
              openOverlay(1);
            }
          },
        },
        4: { 
          type: 'button',
          x: 775, y: 61, w: 94, h: 88, z: 1,
          func: () => {
            openOverlay(4);
          },
        },
        5: { 
          type: 'button',
          x: 77, y: 1389, w: 154, h: 139, z: 1,
          func: () => {
            openOverlay(5);
          },
        },
        6: { 
          type: 'text',
          text: timeText,
          color: "000000",
          fontSize: 20,
          x: 329, y: 607, w: 301, h: 88, z: 1,
        },
      },
    },
    79: {
      wallpaper: '/blank.png',
      divs: {
        1: { 
            type: 'button',
            image: '/map_bottom.png',
            label: `繼續…`,
            x: 191, y: 1348, w: 524, h: 170, z: 2,
            func: () => {
              setTextboxValue("");
              goToScene(70, 'fade', 800);
            },
          },
        2: {
            type: 'paragraph',
            div: <div style={{  
              fontFamily: 'MyCustomFont',
              fontSize: '1rem',
              lineHeight: '1.2',
              color: '#3A1301',//'#503414',
            }}>{beforediv[7]}</div>,
            x: 90, y: 220, w: 740, h: 1100, z: 1,
          }
      },
    },
    80: {
      wallpaper: '/80_1.png',
      divs: {
        1: { 
            type: 'button',
            label: '',
            x: 200, y: 1204, w: 502, h: 148, z: 1,
            func: () => goToScene(81, 'fade', 800),
          },
      },
    },
    81: {
      wallpaper: '/80_2.png',
      divs: {
        1: { 
            type: 'button',
            x: 118, y: 625, w: 91, h: 282, z: 1,
            func: () => {playpiano("C");}
          },
        2: { 
            type: 'button',
            x: 209, y: 625, w: 91, h: 282, z: 1,
            func: () => {playpiano("D");}
          },
        3: { 
            type: 'button',
            x: 300, y: 625, w: 91, h: 282, z: 1,
            func: () => {playpiano("E");}
          },
        4: { 
            type: 'button',
            x: 394, y: 625, w: 94, h: 282, z: 1,
            func: () => {playpiano("F");}
          },
        5: { 
            type: 'button',
            x: 487, y: 625, w: 100, h: 282, z: 1,
            func: () => {playpiano("G");}
          },
        6: { 
            type: 'button',
            x: 586, y: 625, w: 94, h: 282, z: 1,
            func: () => {playpiano("A");}
          },
        7: { 
            type: 'button',
            x: 684, y: 625, w: 94, h: 282, z: 1,
            func: () => {playpiano("B");}
          },
        8: { 
            type: 'button',
            x: 184, y: 625, w: 54, h: 170, z: 2,
            func: () => {playpiano("C#");}
          },
        9: { 
            type: 'button',
            x: 278, y: 625, w: 51, h: 170, z: 2,
            func: () => {playpiano("D#");}
          },
        10: { 
            type: 'button',
            x: 462, y: 625, w: 50, h: 170, z: 2,
            func: () => {playpiano("F#");}
          },
        11: { 
            type: 'button',
            x: 558, y: 625, w: 57, h: 170, z: 2,
            func: () => {playpiano("G#");}
          },
        12: { 
            type: 'button',
            x: 655, y: 625, w: 57, h: 170, z: 2,
            func: () => {playpiano("A#");}
          },
        13: { 
            type: 'button',
            x: 90, y: 994, w: 113, h: 113, z: 2,
            func: () => {
              setTimeout(() => playpiano("A"), 500);
              setTimeout(() => playpiano("G"), 1000);
              setTimeout(() => playpiano("E"), 1500);
            }
          },
        14: {
          type: 'textbox',
          x: 62, y: 1217, w: 766, h: 119, z: 3,
          placeholder: '請在此輸入答案…',
          value: textboxValue,
          onChange: (e) => setTextboxValue(e.target.value),
        },
        15: { 
          type: 'button',
          x: 278, y: 1383, w: 534, h: 160, z: 1,
          func: () => {
            if (textboxValue.toUpperCase()=="AGE") {
              taskcompleteRef.current[8]=true;
              setafterdivid(8);
              goToScene(9, 'crossfade', 800);
            }
            else {
              openOverlay(1);
            }
          },
        },
        16: { 
          type: 'button',
          x: 775, y: 61, w: 94, h: 88, z: 1,
          func: () => {
            openOverlay(4);
          },
        },
        17: { 
          type: 'button',
          x: 77, y: 1389, w: 154, h: 139, z: 1,
          func: () => {
            openOverlay(5);
          },
        },
      },
    },
    89: {
      wallpaper: '/blank.png',
      divs: {
        1: { 
            type: 'button',
            image: '/map_bottom.png',
            label: `繼續…`,
            x: 191, y: 1348, w: 524, h: 170, z: 2,
            func: () => {
              setTextboxValue("");
              goToScene(80, 'fade', 800);
            },
          },
        2: {
            type: 'paragraph',
            div: <div style={{  
              fontFamily: 'MyCustomFont',
              fontSize: '1rem',
              lineHeight: '1.2',
              color: '#3A1301',//'#503414',
            }}>{beforediv[8]}</div>,
            x: 90, y: 220, w: 740, h: 1100, z: 1,
          }
      },
    },
    90: {
      wallpaper: '/90_1.png',
      divs: {
        1: { 
            type: 'button',
            x: 200, y: 1226, w: 496, h: 141, z: 1,
            func: () => goToScene(91, 'fade', 800),
          },
      },
    },
    91: {
      wallpaper: '/90_2.png',
      divs: {
        1: {
          type: 'checkboxes',
          onChange: (keys) => {setSelectedModes(keys);},
          buttons: {
            1: { x: 376, y: 585, w: 144, h: 145, z: 2},
            2: { x: 74, y: 846, w: 148, h: 148, z: 2},
            3: { x: 674, y: 846, w: 148, h: 148, z: 2},
            4: { x: 376, y: 1116, w: 147, h: 151, z: 2}
          },
        },
        2: { 
          type: 'button',
          x: 278, y: 1383, w: 534, h: 160, z: 1,
          func: () => {
            if (JSON.stringify(selectedModes.sort())==JSON.stringify(['2','3','4'])) {
              taskcompleteRef.current[9]=true;
              setafterdivid(9);
              goToScene(9, 'crossfade', 800);
            }
            else {
              openOverlay(1);
            }
          },
        },
        3: { 
          type: 'button',
          x: 775, y: 61, w: 94, h: 88, z: 1,
          func: () => {
            openOverlay(4);
          },
        },
        4: { 
          type: 'button',
          x: 77, y: 1389, w: 154, h: 139, z: 1,
          func: () => {
            openOverlay(5);
          },
        },
        ...([8,9,10,11].includes(tutorialStep) && {
          8: { 
            type: 'button',
            image: `/t${tutorialStep}.png`,
            noeffect: true,
            x: 0, y: 0, w: 900, h: 1600, z: 10,
            func: () => {setTutorialStep(n => n+1);},
          },
        }),
      },
    },
    99: {
      wallpaper: '/blank.png',
      divs: {
        1: { 
            type: 'button',
            image: '/map_bottom.png',
            label: `繼續…`,
            x: 191, y: 1348, w: 524, h: 170, z: 2,
            func: () => {
              setTextboxValue("");
              setTaskId(9);
              setHintId(1);
              goToScene(90, 'fade', 800);
            },
          },
        2: {
            type: 'paragraph',
            div: <div style={{  
              fontFamily: 'MyCustomFont',
              fontSize: '1rem',
              lineHeight: '1.2',
              color: '#3A1301',//'#503414',
            }}>{beforediv[9]}</div>,
            x: 90, y: 220, w: 740, h: 1100, z: 1,
          },
        ...([5,6,7].includes(tutorialStep) && {
          3: { 
            type: 'button',
            image: `/t7.png`,
            x: 0, y: 0, w: 900, h: 1600, z: 10,
            func: () => {setTutorialStep(9);},
          },
        }),
      },
    },
  };

  const puzzleElements = collected.reduce((acc, id) => {
    acc[3 + Number(id)] = {
      type: 'div',
      x: 0, y: 0, w: 900, h: 1600, z: 2,
      image: id === '5' ? '/harbour/piece.webp' : `/puz${id}.png`,
    };
    return acc;
  }, {});

  const OVERLAY = {
    1: {
      wallpaper: '/wrong.png',
      divs: {
        1: {
          type: 'button',
          x: 203, y: 950, w: 493, h: 125, z: 2,
          label: '',
          func: () => closeOverlay(),
        },
      },
    },
    2: {
      wallpaper: '/harbour/collection.webp',
      divs: {
        1: {
          type: 'button',
          x: 762, y: 117, w: 85, h: 82, z: 3,
          label: '',
          func: () => closeOverlay(),
        },
        2: { 
          type: 'text',
          text: String(collected.length),
          color: "#f2ce6d",
          fontSize: 30,
          x: 469, y: 1365, w: 50, h: 69, z: 2,
        },
        ...puzzleElements
      },
    },
    3: {
      wallpaper: '/cser.png',
      divs: {
        1: {
          type: 'button',
          x: 693, y: 457, w: 79, h: 78, z: 2,
          label: '',
          func: () => closeOverlay(),
        },
      },
    },
    4: {
      wallpaper: '/pop.png',
      divs: {
        1: {
          type: 'button',
          x: 690, y: 375, w: 160, h: 150, z: 2,
          label: '',
          func: () => closeOverlay(),
        },
        2: {
          type: 'button',
          x: 87, y: 563, w: 741, h: 164, z: 2,
          label: '',
          func: () => openOverlay(3),
        },
        3: {
          type: 'button',
          x: 87, y: 727, w: 741, h: 191, z: 2,
          label: '',
          func: () => openOverlay(2),
        },
        4: {
          type: 'button',
          x: 87, y: 918, w: 741, h: 179, z: 2,
          label: '',
          func: () => {
            closeOverlay();
            goToScene(5, 'fade', 800);
          },
        },
      },
    },
    5: {
      wallpaper: '/hint.png',
      divs: {
        1: {
          type: 'button',
          x: 709, y: 388, w: 69, h: 75, z: 2,
          label: '',
          func: () => closeOverlay(),
        },
        2: {
          type: 'button',
          x: 150, y: 1094, w: 100, h: 98, z: 2,
          label: '',
          func: () => {
            if (hintId!==1) {setHintId(n => n-1);}
          },
        },
        3: {
          type: 'button',
          x: 655, y: 1100, w: 91, h: 92, z: 2,
          label: '',
          func: () => {
            if (hintId!==Object.keys(hintsdiv[Math.floor(taskId)]).length) {setHintId(n => n+1);}
          },
        },
        4: {
          type: 'paragraph',
          div: <div style={{  
              fontFamily: 'MyCustomFont',
              fontSize: '2rem',
              lineHeight: '1.2',
              color: '#f2ce6d',//'#503414',
            }}>{hintsdiv[taskId][hintId]}</div>,
          x: 143, y: 582, w: 619, h: 487, z: 3
        },
        ... (taskId==2 && hintId==3 && {
          5: {
            type: 'div',
            image: '2h.png',
            x: 143, y: 582, w: 619, h: 487, z: 3
          },
        }),
        ... (taskId==8 && hintId==2 && {
          6: {
            type: 'div',
            image: '8h.png',
            x: 143, y: 582, w: 619, h: 487, z: 3
          },
        })
      },
    },
    6: {
      wallpaper: '/40_mag1.png',
      divs: {
        1: {
          type: 'button',
          x: 756, y: 146, w: 91, h: 91, z: 2,
          label: '',
          func: () => closeOverlay(),
        },
        2: {
          type: 'button',
          x: 291, y: 1345, w: 110, h: 110, z: 2,
          label: '',
          func: () => openOverlay(8),
        },
        3: {
          type: 'button',
          x: 495, y: 1345, w: 110, h: 110, z: 2,
          label: '',
          func: () => openOverlay(7),
        },
      },
    },
    7: {
      wallpaper: '/40_mag2.png',
      divs: {
        1: {
          type: 'button',
          x: 756, y: 146, w: 91, h: 91, z: 2,
          label: '',
          func: () => closeOverlay(),
        },
        2: {
          type: 'button',
          x: 291, y: 1345, w: 110, h: 110, z: 2,
          label: '',
          func: () => openOverlay(6),
        },
        3: {
          type: 'button',
          x: 495, y: 1345, w: 110, h: 110, z: 2,
          label: '',
          func: () => openOverlay(8),
        },
      },
    },
    8: {
      wallpaper: '/40_mag3.png',
      divs: {
        1: {
          type: 'button',
          x: 756, y: 146, w: 91, h: 91, z: 2,
          label: '',
          func: () => closeOverlay(),
        },
        2: {
          type: 'button',
          x: 291, y: 1345, w: 110, h: 110, z: 2,
          label: '',
          func: () => openOverlay(7),
        },
        3: {
          type: 'button',
          x: 495, y: 1345, w: 110, h: 110, z: 2,
          label: '',
          func: () => openOverlay(6),
        },
      },
    },
    9: {
      divs: {
        1: {
          type: 'button',
          x: 0, y: 0, w: 900, h: 1600, z: 1,
          label: '',
          func: () => closeOverlay(),
        },
        2: {
          type: 'clock'
        },
      },
    }
  }

  // Prevent mobile gesture scrolling, allow interactions on all interactive widgets
  useEffect(() => {
    const preventDefault = (e) => {
      if (
        e.target.closest('.hkv-film') ||
        e.target.closest('.action-paragraph') ||
        e.target.closest('.wheel') ||
        e.target.closest('.map-frame') ||
        e.target.closest('.action-textbox') ||
        e.target.closest('.generator-item') ||
        e.target.closest('.generator-spawner') ||
        e.target.closest('.draggable-item')
      ) {
        return;
      }
      e.preventDefault();
    };
    document.addEventListener('touchmove', preventDefault, { passive: false });
    return () => document.removeEventListener('touchmove', preventDefault);
  }, []);

  const renderSceneLayer = (sceneId, opacity = 1, duration = 0, zIndex = 1) => {
    const scene = SCENES[sceneId];
    if (!scene) return null;

    const elements = scene.divs || {};
    // Track A：已批准的 UI 加強層（只換畫面，按鈕仍呼叫原有 func）；null＝維持原樣
    const enhancement = getEnhancement(sceneId, scene, {
      act: handleSceneAction, busy: isTransitioning, beforediv, afterdiv, tasks: INITIAL_TASKS,
    });

    return (
      <div
        key={sceneId}
        className={`scene-layer hkv-scene-art ${sceneId === 9 ? 'puzzle-success-layer' : ''}`}
        style={{
          backgroundImage: scene.isMap || enhancement?.hideWallpaper ? 'none' : `url(${scene.wallpaper})`,
          opacity,
          transition: duration > 0 ? `opacity ${duration}ms ease-in-out` : 'none',
          zIndex,
        }}
      >
        {enhancement?.node}
        {scene.isMap && userCoords && <OSMMap coords={userCoords} setcoords={setUserCoords} taskcomplete={taskcompleteRef.current} onMapTouch={() => tactileCue('tap')} />}

        {Object.entries(elements).filter(([key]) => !enhancement?.hideKeys?.includes(key)).map(([key, item]) => {
          // 1. Radio Group
          if (item.type === 'radio') {
            return <RadioGroup key={key} config={item} onInteract={() => tactileCue('tap')} />;
          }

          if (item.type === 'checkboxes') {
            return <CheckboxesGroup key={key} config={item} onInteract={() => tactileCue('tap')} />;
          }

          // 2. Generators & Slots
          if (item.type === 'generators') {
            return (
              <GeneratorsGroup
                key={key}
                config={item}
                stageRef={stageRef}
              />
            );
          }

          // 3. Text
          if (item.type === 'text') {
            const hex = item.color ? (item.color.startsWith('#') ? item.color : `#${item.color}`) : '#ffffff';
            return (
              <div
                key={key}
                className="action-text"
                style={{
                  position: 'absolute',
                  left: `${(item.x / BASE_WIDTH) * 100}%`,
                  top: `${(item.y / BASE_HEIGHT) * 100}%`,
                  width: item.w ? `${(item.w / BASE_WIDTH) * 100}%` : 'auto',
                  height: item.h ? `${(item.h / BASE_HEIGHT) * 100}%` : 'auto',
                  zIndex: item.z || 1,
                  fontFamily: 'MyCustomFont',
                  fontSize: item.fontSize || '16px',
                  color: hex,
                }}
              >
                {item.text}
              </div>
            );
          }

          // Standard items: image, button, div, textbox
          const bgImage = item.image
            ? `url(${item.image.startsWith('/') ? item.image : `/${item.image}`})`
            : undefined;

          const itemStyle = {
            position: 'absolute',
            left: `${(item.x / BASE_WIDTH) * 100}%`,
            top: `${(item.y / BASE_HEIGHT) * 100}%`,
            width: `${(item.w / BASE_WIDTH) * 100}%`,
            height: `${(item.h / BASE_HEIGHT) * 100}%`,
            zIndex: item.z || 1,
            backgroundImage: bgImage,
            backgroundSize: bgImage ? '100% 100%' : undefined,
            backgroundPosition: 'center',
            backgroundRepeat: 'no-repeat',
            cursor: item.func ? 'pointer' : 'default',
          };

          if (item.type === 'textbox') {
            return (
              <input
                key={key}
                type="text"
                className="action-textbox"
                style={itemStyle}
                aria-label={item.ariaLabel || item.placeholder || `謎題答案輸入 ${key}`}
                autoComplete="off"
                spellCheck={false}
                placeholder={item.placeholder || ''}
                value={item.value !== undefined ? item.value : undefined}
                onChange={item.onChange}
              />
            );
          }

          if (item.type === 'paragraph') {
            const hex = item.color ? (item.color.startsWith('#') ? item.color : `#${item.color}`) : '#ffffff';
            return (
              <div
                key={key}
                className="action-paragraph"
                style={{
                  position: 'absolute',
                  left: `${(item.x / BASE_WIDTH) * 100}%`,
                  top: `${(item.y / BASE_HEIGHT) * 100}%`,
                  width: item.w ? `${(item.w / BASE_WIDTH) * 100}%` : 'auto',
                  height: item.h ? `${(item.h / BASE_HEIGHT) * 100}%` : 'auto',
                  zIndex: item.z || 1,
                  overflowY: 'auto',
                  overflowX: 'hidden',
                  whiteSpace: 'pre-wrap',
                  overflowWrap: 'break-word',
                }}
              >
                {item.div}
              </div>
            );
          }

          if (item.type === 'div') {
            return (
              item.func ? (
                <button
                  key={key}
                  type="button"
                  className={`action-div action-interactive ${item.noeffect? 'vintage-button--asset' : 'vintage-button--baked'}`}
                  onClick={() => handleSceneAction(item.func)}
                  aria-label={actionName(item, sceneId, key)}
                  style={itemStyle}
                >
                  {item.label}
                </button>
              ) : (
                <div key={key} className="action-div" style={itemStyle}>{item.label}</div>
              )
            );
          }

          return (
            <button key={key} type="button" 
            className={`action-button ${item.noeffect? 'vintage-button--asset' : 'vintage-button--baked'}`} 
            aria-label={actionName(item, sceneId, key)} 
            onClick={() => handleSceneAction(item.func, sceneId === 5 && String(key) === '20' ? 'collect' : 'tap')} 
            style={
            {...itemStyle,
              fontFamily: 'MyCustomFont',
              fontSize: '1.5rem',
              lineHeight: '1.2',
              color: '#3A1301',
            }}>
              {item.label}
            </button>
          );
        })}
      </div>
    );
  };

  const renderOverlay = () => {
    if (!currentOverlayId || !OVERLAY[currentOverlayId]) return null;
    const overlay = OVERLAY[currentOverlayId];

    return (
      <>
        {/* 1. Semi-transparent black backdrop between the scene and overlay */}
        <div
          className="overlay-backdrop"
          onClick={closeOverlay} // Tapping dimmed background closes the overlay
          style={{
            position: 'absolute',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.55)', // Adjust dim darkness here
            zIndex: 999, // Sits above scene, behind overlay content
          }}
        />

        {/* 2. The 9:16 Overlay Content */}
        <div
          className={`scene-layer overlay-layer hkv-overlay-enter ${currentOverlayId === 1 ? 'puzzle-wrong-layer' : ''} ${[6, 7, 8].includes(currentOverlayId) ? 'hkv-clue-overlay' : ''}`}
          role="dialog"
          aria-modal="true"
          aria-label={currentOverlayId === 2 ? '記憶碎片' : currentOverlayId === 1 ? '答案未正確，請再試一次' : '遊戲提示'}
          style={{
            zIndex: 1000,
            backgroundImage: overlay.wallpaper ? `url(${overlay.wallpaper})` : 'none',
          }}
        >
          {currentOverlayId === 2 && collected.includes('5') && (
            <button type="button" className="harbour-replay" aria-label="重溫大同船塢回憶"
              onClick={e => harbourPlayer.current.open(e.currentTarget)}>
              <span><FilmIcon name="play" />重溫</span>
            </button>
          )}
          {overlay.divs &&
            Object.entries(overlay.divs).map(([key, item]) => {
              const bgImage = item.image
                ? `url(${item.image.startsWith('/') ? item.image : `/${item.image}`})`
                : undefined;

              const itemStyle = {
                position: 'absolute',
                left: `${(item.x / BASE_WIDTH) * 100}%`,
                top: `${(item.y / BASE_HEIGHT) * 100}%`,
                width: `${(item.w / BASE_WIDTH) * 100}%`,
                height: `${(item.h / BASE_HEIGHT) * 100}%`,
                zIndex: item.z || 2,
                backgroundImage: bgImage,
                clipPath: item.image === '/harbour/piece.webp' ? 'inset(29.8% 45.8% 54.7% 11.2%)' : undefined,
                backgroundSize: bgImage ? '100% 100%' : undefined,
                backgroundPosition: 'center',
                backgroundRepeat: 'no-repeat',
                cursor: item.func ? 'pointer' : 'default',
              };

              if (item.type === 'button') {
                return (
                  <button
                    key={`overlay-btn-${key}`}
                    type="button"
                    aria-label={item.ariaLabel || item.label || (key === '1' ? '關閉提示' : `提示操作 ${key}`)}
                    className={`action-button ${item.noeffect? 'vintage-button--asset' : 'vintage-button--baked'}`}
                    onClick={() => handleSceneAction(item.func)}
                    style={
                    {...itemStyle,
                      fontFamily: 'MyCustomFont',
                      fontSize: '1.5rem',
                      lineHeight: '1.2',
                      color: '#3A1301',
                    }}
                  >
                    {item.label}
                  </button>
                );
              }

              if (item.type === 'clock') {
                return(<WheelTimePicker
                  config={{
                    x: 200,
                    y: 380,
                    w: 500,
                    z: 5,
                    defaultHour: timeText.split(':').map(Number)[0],
                    defaultMinute: timeText.split(':').map(Number)[1],
                  }}
                  onChange={({ hour, minute }) => {
                    setTimeText(`${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`)
                  }}
                />)
              }

              if (item.type === 'text') {
                const hex = item.color ? (item.color.startsWith('#') ? item.color : `#${item.color}`) : '#ffffff';
                return (
                  <div
                    key={key}
                    className="action-text"
                    style={{
                      position: 'absolute',
                      left: `${(item.x / BASE_WIDTH) * 100}%`,
                      top: `${(item.y / BASE_HEIGHT) * 100}%`,
                      width: item.w ? `${(item.w / BASE_WIDTH) * 100}%` : 'auto',
                      height: item.h ? `${(item.h / BASE_HEIGHT) * 100}%` : 'auto',
                      zIndex: item.z || 1,
                      fontFamily: 'MyCustomFont',
                      fontSize: item.fontSize || '16px',
                      color: hex,
                    }}
                  >
                    {item.text}
                  </div>
                );
              }

              if (item.type === 'paragraph') {
                const hex = item.color ? (item.color.startsWith('#') ? item.color : `#${item.color}`) : '#ffffff';
                return (
                  <div
                    key={key}
                    className="action-paragraph"
                    style={{
                      position: 'absolute',
                      left: `${(item.x / BASE_WIDTH) * 100}%`,
                      top: `${(item.y / BASE_HEIGHT) * 100}%`,
                      width: item.w ? `${(item.w / BASE_WIDTH) * 100}%` : 'auto',
                      height: item.h ? `${(item.h / BASE_HEIGHT) * 100}%` : 'auto',
                      zIndex: item.z || 1,
                      overflowY: 'auto',
                      overflowX: 'hidden',
                      whiteSpace: 'pre-wrap',
                      overflowWrap: 'break-word',
                    }}
                  >
                    {item.div}
                  </div>
                );
              }

              return item.func ? (
                <button
                  key={`overlay-div-${key}`}
                  type="button"
                  className={`action-div action-interactive ${item.noeffect? 'vintage-button--asset' : 'vintage-button--baked'}`}
                  aria-label={item.ariaLabel || item.label || `提示操作 ${key}`}
                  onClick={() => handleSceneAction(item.func)}
                  style={itemStyle}
                >
                  {item.label}
                </button>
              ) : (
                <div key={`overlay-div-${key}`} className={`action-div ${currentOverlayId === 2 && item.image ? 'hkv-collected-piece' : ''}`} style={{...itemStyle, animationDelay: currentOverlayId === 2 ? `${Number(key) * 65}ms` : '0ms'}}>
                  {item.label}
                </div>
              );
            })}
        </div>
      </>
    );
  };

  return (
    <div className="screen-container">
      <div
        ref={stageRef}
        className="stage"
        style={{
          pointerEvents: isTransitioning ? 'none' : 'auto',
        }}
      >
        {/* 以陣列＋場景 key 渲染：crossfade 結束時目標場景不會被重新掛載（入場動畫不會重播） */}
        {crossfade
          ? [
            renderSceneLayer(crossfade.fromId, 1, 0, 1),
            renderSceneLayer(crossfade.toId, crossfade.topOpacity, crossfade.duration, 2),
          ]
          : [renderSceneLayer(currentSceneId, blackFade.opacity, blackFade.duration, 1)]}
        {renderOverlay()}
      </div>
      <HarbourPlayer ref={harbourPlayer} />
    </div>
  );
}

export default App;
// Batch A：僅供動效預覽頁讀取原有故事文字（不改動任何內容或遊戲流程）。
export { beforediv, afterdiv };