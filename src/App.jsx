import { lazy, Suspense, useState, useEffect, useEffectEvent, useSyncExternalStore, useLayoutEffect, useRef, useCallback } from 'react';
import { preload } from 'react-dom';
import { INITIAL_TASKS, explorationState } from './web/district.js';
import { LocationNotice } from './web/WebLocation.jsx';
import { useWebLocation } from './web/useWebLocation.js';
import { artwork } from './web/art.js';
import engravings from './web/atlas/engravings.webp';
import './index.css';
import HarbourPlayer from './scenes/harbour/HarbourPlayer.jsx';
import MemoryReader from './journey/MemoryReader';
import MapGuide from './journey/MapGuide';
import RecallGuide from './journey/RecallGuide';
import Arrival from './journey/Arrival';
import { arrivalArt } from './journey/arrivalArt';
import Hint from './journey/Hint';
import { HintButton } from './journey/Instrument';
import PosterViewer from './journey/PosterViewer';
import Puzzle from './journey/Puzzle';
import MemoryIris from './journey/MemoryIris';
import Reward from './journey/Reward';
import { Collection } from './journey/Album';
import { journey, previousPuzzlePage, puzzleIds, pieceArt, collectedPieces } from './journey/flow';
import { puzzles } from './journey/puzzles';
import { filmFrames } from './journey/filmFrames';
import { openProgress, resumeScene } from './journey/progress';
import Restart from './journey/Restart';
import { useReducedMotion } from './components/hkv';
import './journey/theme.css';
import { getEnhancement } from './scenes/enhancedScenes.jsx';

const ExplorationMap = lazy(() => import('./web/ExplorationMap.jsx'));
const BASE_WIDTH = 900;
const BASE_HEIGHT = 1600;

// Accessibility names for artwork-only hotspots. Keep original scene coordinates and art.
const SCENE_ACTION_NAMES = {
  1: { 1: '開始遊戲' },
  2: { 1: '下一頁遊戲指南', 2: '返回首頁' },
  6: { 1: '繼續遊戲', 2: '返回上一頁指南' },
  7: { 1: '進入探索地圖' },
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
  0: <>很多人以為死亡就像電器關機，按鈕一按，一切便歸於沉寂。<br/><br/>事實上，在人類斷氣後的三十秒內，大腦會爆發一場絕無僅有的神經風暴，其強度甚至比清醒時高出十倍。在那短暫的瞬間，時間感知會被無限拉長，大腦會傾盡最後的餘電，強制讀取一生中最珍貴的記憶。那些最刻骨銘心的畫面——初戀的青澀、與親人生離死別、或是埋藏最深的遺憾——會像幻燈片一樣，在意識熄滅前逐幕放映。<br/><br/>而我的工作，就是捕捉這些餘燼。我是一個「回憶解碼師」。<br/><br/>「回憶機」是這幾年才普及的尖端科技。它能像黑盒子一樣在人類經歷走馬燈之時，將大腦皮層中尚未消散的電信號提取出來，並將一生刻骨銘心的瞬間數位化。但人類的意識極其複雜，越是深重的情感，機主往往會下意識地加上一層「意願鎖」，讓別人難以窺探其記憶深處。<br/><br/>這一天，我的工作室迎來了一台沉重的委託。<br/><br/>「這是我爺爺的回憶。」年輕的委託人將一個散發著金屬冷光的精密黑盒放在桌上，與我這個凌亂破舊的工作室顯得格格不入。<br/><br/>「我還小的時候，一家就已經移民到了外國生活，但爺爺不願跟我們離開，不知在堅持著甚麼。沒有想到時間過得這麼快，轉眼就幾十年。我們得知他有病，趕回到香港之際，他已經病到說不出話來，只有捉著我手，彷彿想讓我幫助他甚麼事。但我對他的往事一無所知，也不知他有甚麼遺願，還好他同意使用回憶機，或者將回憶都解開後，我就能知道他有甚麼遺願。」<br/><br/>「我會努力嘗試，回憶的解鎖需要兩個主要步驟，先要在回憶機主人生前去過的一些重要的地點收集回憶鎖匙，收集完所有的回憶鎖匙後，再將「意願鎖」一層層解開就能夠完整地回顧回憶機主人的一生。讓我來看看該從哪裏開始⋯⋯」我戴上回憶機，所有回憶都幾乎朦朧一片，除了感受到這些回憶片段都圍繞著大角咀這個地方外，沒有甚麼其他有用的資訊。<br/><br/>看來我要動身前往大角咀去收集這些回憶鎖匙了。</>,
  1: <>樂群街公園在密集的大角咀住宅區中算得上是一處獨特的「綠洲」，最特別的是它採用了傳統的中式園林設計——園內建有亭台樓閣、小橋流水與池塘，四周被竹林與綠樹環繞。<br/><br/>對於附近的街坊來說，這裡是一天之中晨運、散步或下棋聊天的好去處；而對我這個尋找線索的人來說，這種隱身於現代與舊式住宅區之間的古典空間，本身就帶著一種探索的神秘感。看著池塘裡的錦鯉與雕樑畫棟的涼亭，在這些精心佈置的園林細節中，或許也藏著等待被發現的線索。</>,
  2: <>詩歌舞街的環境如其名，帶有一種文藝的氣息。除了學校林立以外，這裡最引人注目的，莫過於那幾棟興建於 1960 年代、樓高 6 層的公務員合作社房屋。這些建築擁有簡約的線條與寬闊的陽台，展現了當時典型的現代主義建築風格。</>,
  3: <>來到今天的利奧坊·凱岸，眼前是充滿現代感的精品住宅與時尚商圈，但在八十多年前，這片土地曾是亞細亞火油公司大角咀油庫（Asiatic Petroleum Company Depot）的所在地。在1940年代，這裡並非如今的內陸，而是緊鄰大角咀海旁的戰略重地，巨大的儲油罐整齊排列，源源不絕地為鄰近的大同船塢及九龍西區提供工業與航海命脈。</>,
  4: <>走到荔枝角道與塘尾道的交界處，很難不被路口那座宏偉優雅的「雷生春」吸引目光。這座落成於 1931 年的唐樓，憑著獨特的四層高貫通式騎樓與古典風格，成為了這區最耀眼的地標。<br/><br/>這座建築過去曾是雷氏家族的祖業，地下曾開辦跌打藥館，上層則為家族住所。經歷過歲月的洗禮與長期的閒置後，雷氏後人將其捐贈給政府。2012 年，建築完成活化，交由香港浸會大學中醫藥學院負責營運，除了提供中醫療程，地下還設有涼茶鋪與展覽區，開放給公眾參觀。</>,
  5: <>我來到這個叫大同新邨的地方，這個1974年至1976年期間落成的私人屋苑，一共由15幢大廈組成，共提供超過2000個單位，主要為約200呎至400呎的一房至兩房單位，實用率近8成，勻不設窗台。在屋苑落成的時候，還有好些單位是可以看到海景的。<br/><br/>不知客戶的爺爺是不是曾經在這裏生活過呢？</>,
  6: <>港灣豪庭這個大型屋苑的樓下是一個商場，以豪華郵輪為設計概念，走進其中，隨處可見甲板、船舵與欄杆等還原郵輪細節的元素。這個獨特的航海主題並非單純的裝飾，而是為了呼應這片土地的過去——港灣豪庭的原址，前身正是創立於 1920 年代的「香港小輪大角咀船廠」。<br/><br/>在過去大半個世紀裡，這座船廠負責製造與維修無數穿梭維多利亞港的渡輪，見證了香港海上交通的發展。雖然船廠早已結業，並改建為現今的住宅與商場，但設計師將船隻的意象融入商場的角落，讓這段屬於香港渡輪歷史的記憶，以另一種形式保留在居民的日常生活中。</>,
  7: <>當我在街巷間有些失去方向時，一抬頭就看見了橫亙在半空中的大角咀道行車天橋。<br/><br/>對於大角咀的居民或常來這裡的人來說，這條天橋是個極其重要、甚至可以說是賴以認路的地標。大角咀一帶的街道密集且縱橫交錯，要辨別自己所在的位置不容易，但坊間一直有個心照不宣的認路法則——如果在附近迷失方向，只要向著這條天橋走，就一定能重新找回大角咀的核心區域。這條巨大的混凝土巨龍穿梭於高樓與唐樓之間，不僅分流了繁忙的交通，也在無形中成為了這個社區的地理坐標。<br/><br/>此時回憶機有提示彈出來，細心留意，牆角隱藏住特別訊息。</>,
  8: <>站在洋松街與菩提街的交界處，抬頭便能看到極具反差的街景景觀。<br/><br/>一邊是現代感十足的「形品·星寓」，高聳俐落的外觀展現著新一代住宅的精緻與時尚；而斜對角則是帶有歲月痕跡的「麗華商場」，這座老式社區商場走過了幾十年光景，裡面保留著老髮廊、裁縫店與雜貨鋪，默默紀錄著大角咀最真實的街坊日常。<br/><br/>一新一舊、一高一低，兩座風格截然不同的建築就這樣隔街對望，將這個社區的時代交替壓縮在同一個十字路口。站在這個奇妙的交界點，看著新舊建築在陽光下交織出的影子，也讓人迫不及待想走進其中，尋找隱藏在這些歲月縫隙裡的線索。</>,
  9: <>前往大角咀的途中，出於職業本能，我搜尋了幾張舊地圖。沿著紅線看，一角陸地向外伸出，三面環海。這就是「嘴」的地理特徵。後來人們為了書寫方便，多用「咀」字代替。<br/><br/>大家熟悉的尖沙咀、石塘咀，還有西貢的大浪咀、白馬咀和港島南部的鶴咀，都有個「咀」字。<br/><br/>三面環海？大角咀不是只有西面是海嗎？</>,
}

const afterdiv = {
  1: <>看著池塘裡的流泉與假山造景，我不禁想起剛才查到的資料——這片讓大家「樂山樂水」的土地，過去其實是一片汪洋大海，全靠多年的填海工程才變成了今天的陸地與公園。<br/><br/>正要離開，我又想起剛才拼出的四個字——「迎風待月」。原來「迎風」與「待月」之間，還藏著一條隧道。<br/><br/>難得來到這裡，不妨走下去，穿過隧道再回頭望望。這一回，洞口框住了怎樣的風景？</>,
  2: <>詩歌舞街的英文原名 Sycamore Street，指的是無花果樹。但因華人傳統中，「無花無果」被視為不吉利，寓意沒有好結果。為了避開這個不好的意頭，當時的政府官員巧妙地取其諧音，將其翻譯成富含詩意的「詩歌舞街」。這個名字不僅消除了文化禁忌，也為街道增添了一份優雅的格調，反映了香港中西文化交融下獨有的命名智慧。 </>,
  3: <>大角咀的重建歷程堪稱香港填海史的縮影。從 1912 年起，這裏的小山丘被夷平，開闢了福全街。到了 1990 年代，西九龍填海工程把海岸線推得更遠。1998 年，東涌綫通車，奧運站啟用。<br/><br/>亞細亞火油於1906年在香港成立辦事處，大角咀油庫亦為香港戰前主要油庫，位於現在福澤街及角祥街一帶，即為大同船塢的南面。油庫建有一個大型碼頭，供運油輪停泊。</>,
  4: <>我站在雷生春的騎樓下，望向馬路對面。回憶機裡，一塊紅色的戲院招牌亮了起來。再抬頭，那裡已經是一幢洋樓。<br/><br/>我再看了一遍那幾張海報。原來，海報拼出來的「好世界」，正是昔日戲院的名字。<br/><br/>與雷生春隔街相望的好世界戲院在 1940 年代開業，曾放映任劍輝和白雪仙主演的《紫釵記》。1972 年，戲院結業，原址重建成今天的好世界洋樓。<br/><br/>電影散場這麼多年，戲院的名字還留在樓上。</>,
  5: <>回憶中忽然閃過一個船塢的模樣。<br/><br/>噢，對了！大同新邨前身是和記黃埔旗下的大同船塢。這片土地的歷史可追溯至 19 世紀。1869 年蘇彝士運河開通後，香港成為歐亞貿易的重要港口，遠洋輪船的停泊與維修需求隨之大增。當時的大角咀擁有獨特的港灣，加上鄰近租界，且對出海域有堅硬海床適合下錨，被認為具備極佳的船務發展優勢。<br/><br/>1871 年，當時的政府拍賣這塊地段並指定作船塢用途，給予長達 999 年的地契年期，以刺激九龍沿岸的航運發展，並支援尖沙咀碼頭的業務。地段最終由史伯公司（W.B. Spratt & Co.）以港幣數百元投得。船塢於 1871 年底動工，1875 年建成，最初命名為「四海船塢」。直到 1880 年，船塢轉售予香港黃埔船塢公司，該區的船塢業務自此全歸於黃埔旗下。<br/><br/>大同船塢經歷了百年的航運興衰。隨著大角咀海岸不斷填海造地，加上香港造船維修業逐漸式微，船塢最終在 1972 年正式結束服務。同年由大昌集團接手，於原址重建為現今的大同新邨。</>,
  6: <>回憶中忽然閃過疑似是過往的景象。<br/><br/>這個地方曾名為福全鄉，曾是九龍半島西岸一座依山傍海的古老華人聚落，村民昔日多以農耕、捕魚及晒鹽為生。鄉內最著名的地標為建於1881年的洪聖廟，當時廟宇開門見海，是水上人出海前祈求風調雨順的精神寄託。</>,
  7: <>問了舖頭的負責人，原來以上的隱藏訊息是大角咀福全共物的社區藝術創作。</>,
  8: <>如今看似平實的麗華商場，它的原址其實有一段光輝的電影歲月——這裡的前身是「英京戲院」。<br/><br/>英京戲院於 1960 年 10 月 23 日正式開幕，曾是這一帶街坊極其熱鬧的娛樂聚集地。只可惜隨著時代變遷，戲院在 1977 年 9 月 1 日劃下句點，隨後原址拆卸改建成了今天的麗華大廈與商場。有趣的是，即使戲院結業了，當時熱鬧的人流與街頭氣息卻沒有立刻消失，不少小販檔依然在附近的街頭擺賣了很長一段時間，成為老街坊記憶裡獨特的風景。<br/><br/>如今盛極一時的戲院與熱鬧的小販喧囂早已不復存在，只留下改建後的麗華商場，靜靜陪伴著這條街的興衰變遷。</>,
  9: <>沒錯，大角咀除了北面與深水埗接壤外，其餘三面原本都是海洋。但經過政府多年來多次的填海造地，現在的大角咀已經找不到任何原始海岸線的痕跡。如果不是這個地名被保留下來，大概沒有人會想到這裡曾經是一個三面環海的地區吧！<br/><br/>在了解這段歷史的同時，我也抵達了大角咀。地圖上顯示出幾處「回憶鎖匙」所在的地點，看來要將它們全部收集齊全，還需要花上不少時間。</>
}

function WheelColumn({ items, value, onChange, label, loop = true }) {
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

  // Align before the panel is painted. A live value change must not restart a flick.
  const [initialTop] = useState(() => (items.indexOf(value) + offset) * ITEM_HEIGHT);
  useLayoutEffect(() => {
    containerRef.current.scrollTop = initialTop;
  }, [initialTop]);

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
      className="wheel" role="spinbutton" tabIndex={0} aria-label={label}
      aria-valuemin={items[0]} aria-valuemax={items.at(-1)} aria-valuenow={value}
      onKeyDown={e=>{
        if (e.key==='ArrowUp' || e.key==='ArrowDown') {
          e.preventDefault();
          e.currentTarget.scrollBy({top:(e.key==='ArrowUp'?-1:1)*ITEM_HEIGHT});
        }
      }}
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
              color: isSelected ? '#ffe6ac' : '#cfad79',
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
  const {hour, minute} = config;

  const hours = Array.from({ length: 12 }, (_, i) => i + 1); // 1 to 12
  const minutes = Array.from({ length: 60 }, (_, i) => i);   // 0 to 59

  return (
    <div className="time-wheels"
      style={{
        position: 'absolute',
        left: `${(config.x / BASE_WIDTH) * 100}%`,
        top: `${(config.y / BASE_HEIGHT) * 100}%`,
        width: `${(config.w / BASE_WIDTH) * 100}%`,
        height: `${ITEM_HEIGHT * VISIBLE_ITEMS}px`,
        zIndex: config.z || 2,
        background: 'linear-gradient(#241508, #502c13 50%, #241508)',
        outline: '2px solid #af772e',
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
          backgroundColor: '#b47a333d',
          boxShadow: 'inset 0 0 0 1px #d6a154',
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
            'linear-gradient(to bottom,#231106bb,transparent 32%,transparent 68%,#231106bb)',
          pointerEvents: 'none',
          zIndex: 2,
        }}
      />

      <span className="clock-colon" aria-hidden="true">∶</span>
      {/* Hour Column */}
      <WheelColumn
        items={hours} label="小時"
        value={hour}
        onChange={hour=>onChange({hour})}
      />

      {/* Minute Column */}
      <WheelColumn
        items={minutes} label="分鐘"
        value={minute}
        onChange={minute=>onChange({minute})}
      />
    </div>
  );
}

function App(props) {
  const [run,newGame]=useState(0);
  // Unmount the whole run, including open dialogs, timers and puzzle drafts.
  return <Game key={run} {...props} fresh={run>0} restart={()=>newGame(n=>n+1)}/>;
}

const districtIntro = {id:9,label:'大角咀',scene:journey(9).arrival};

function Game({ fresh, restart, ...options }) {
  const audioCtxRef = useRef(null);
  useEffect(() => {
    return () => {
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        audioCtxRef.current.close();
      }
    };
  }, []);

  // Prepare on a real button press so first-time audio setup doesn't overlap
  // the first iris frame. Touch browsers may require a further resume on click.
  const prepareAudio = () => {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      const ctx = audioCtxRef.current ??= new Ctx();
      if (ctx.state === 'suspended' || ctx.state === 'interrupted') void ctx.resume().catch(()=>{});
      return ctx;
    } catch { return null; }
  };
  const playUiCue = (kind = 'tap') => {
    try {
      const ctx = prepareAudio();
      if (!ctx) return;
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
    } catch { /* Browser audio is optional. */ }
  };
  const tactileCue = (kind = 'tap') => {
    playUiCue(kind);
    // Tiny haptic on devices that implement vibration; browsers may ignore it.
    if (kind !== 'close' && navigator.vibrate) {
      try { navigator.vibrate(kind === 'collect' ? 16 : 9); } catch { /* optional */ }
    }
  };
  const handleSceneAction = (callback, kind = 'tap') => {
    tactileCue(kind);
    callback?.();
  };
  const reduced = useReducedMotion();
  const demo = import.meta.env.MODE === 'demo' && Boolean(options.DemoMenu);
  const locationProvider = demo ? options.locationProvider : navigator.geolocation;
  const [progress]=useState(()=>openProgress(demo));
  const [initial]=useState(()=>{
    const saved=progress.initial;
    if (!demo || fresh) return saved;
    const {demoPuzzle,demoStation}=options;
    const direct=puzzleIds.includes(demoPuzzle);
    if (!direct && !INITIAL_TASKS[demoStation]) return saved;
    const stop=direct ? Math.floor(demoPuzzle/10) : demoStation;
    return {...saved,scene:5,station:stop===9 ? 0 : stop,shortcut:direct ? demoPuzzle : null,
      completed:{...saved.completed,9:stop!==9},page:0,guide:3};
  });
  const [station,setStation]=useState(initial.station);
  const [shortcutScene,setShortcutScene]=useState(initial.shortcut);
  const [initialRoute,setInitialRoute]=useState(demo && !fresh ? options.route : null);
  useLayoutEffect(()=>{
    if (demo) locationProvider.select(station);
  },[demo,station,locationProvider]);
  const [currentSceneId, setCurrentSceneId] = useState(initial.scene);
  const [bookmark,setBookmark]=useState({scene:initial.scene,page:initial.page});
  useEffect(() => {
    // Only fetch the next puzzle while reading its story, never the full set.
    const chapter = journey(Math.floor(currentSceneId/10));
    // Start the shared image before the lazy map renderer and street sheet.
    if (currentSceneId===5) preload(engravings,{as:'image',fetchPriority:'high'});
    // Start loading the second page's artwork while reading the first.
    if (currentSceneId===2) preload('/journey/opening-8.webp',{as:'image',fetchPriority:'low'});
    if (puzzleIds.includes(currentSceneId)) preload(artwork('/cor.png'),{as:'image'});
    if ((currentSceneId===chapter.story && !chapter.puzzle) ||
        (puzzleIds.includes(currentSceneId) && currentSceneId!==21)) {
      for (const src of ['/journey/reward.webp','/harbour/collection.webp',artwork(pieceArt(Math.floor(currentSceneId/10)))]) {
        preload(src,{as:'image',fetchPriority:'low'});
      }
    }
    const next = currentSceneId===23 ? 22 : currentSceneId===chapter.story ? chapter.puzzle : null;
    if (currentSceneId===59) preload('/harbour/dock.webp',{as:'image',fetchPriority:'low'});
    if (puzzles[next]?.file) {
      const image = new Image();
      image.fetchPriority = 'low';
      image.decoding = 'async';
      image.src = artwork('/'+puzzles[next].file+'.png');
    }
  },[currentSceneId]);
  const taskId = currentSceneId===22 ? 22 : Math.floor(currentSceneId/10);
  const [guide, setGuide] = useState(initial.guide);
  // An intentional return from the compass must not bounce back into it.
  const [autoEnter,setAutoEnter] = useState(true);
  const [iris, setIris] = useState(null);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const { coords: userCoords, reason, request } = useWebLocation(currentSceneId === 5 || (!demo && currentSceneId === 81), locationProvider);

  const [timeText, setTimeText] = useState(initial.time);
  const [drafts, setDrafts] = useState(initial.drafts);
  const saveDraft = (id, draft) => setDrafts(prev => ({ ...prev, [id]: draft }));
  const [afterdivid, setafterdivid] = useState(initial.after);

  const harbourPlayer = useRef(null);

  const [completed, setCompleted] = useState(initial.completed);
  // In the demo a station can be visited without having solved the compass.
  const [compassEarned,setCompassEarned] = useState(initial.compassEarned);
  const [recallPending,setRecallPending] = useState(!!initial.recallPending);
  const saveStatus=useSyncExternalStore(progress.subscribe,progress.getStatus);
  // Save on committed changes, without depending on a mobile unload event.
  useLayoutEffect(()=>{
    progress.save({scene:resumeScene(bookmark.scene,afterdivid), page:bookmark.page,
      after:afterdivid, completed, compassEarned, recallPending, drafts, time:timeText, guide, station});
  },[progress,bookmark,afterdivid,completed,compassEarned,recallPending,drafts,timeText,guide,station]);
  const resetGame=()=>{
    if (!progress.reset() && saveStatus!=='unavailable') return false;
    restart();
    return true;
  };
  const earnPiece=id=>{
    setafterdivid(id);
    setRecallPending(id===9 && !compassEarned);
    if (id===9) setCompassEarned(true);
    setCompleted(prev=>prev[id] ? prev : {...prev,[id]:true});
    setDrafts({});
    setBookmark({scene:9});
  };
  const [activeOverlay, setActiveOverlay] = useState(null);
  const currentOverlayId=activeOverlay?.id ?? null;

  const [helpTip, setHelpTip] = useState('');
  const teachingMap = currentSceneId === 5 && guide < 3;
  const openOverlay = (id,origin) => {
    setHelpTip('');
    setActiveOverlay({id,origin});
  };
  const reading=activeOverlay?.piece;
  const closeOverlay = useCallback(() => {
    if (reading) {
      setActiveOverlay({id:2});
      return;
    }
    if (currentSceneId === 5 && ((guide === 1 && currentOverlayId === 2) || (guide === 2 && currentOverlayId === 4))) {
      setGuide(guide + 1);
      // Finish GPS guidance and bookmark the prologue together. Its final
      // page returns to the live map for the district check and compass.
      if (guide === 2 && !demo && !compassEarned) {
        setBookmark({scene:7});
        setCurrentSceneId(7);
      }
    }
    playUiCue('close');
    setActiveOverlay(null);
  }, [currentSceneId, guide, currentOverlayId, demo, compassEarned, reading]);

  // Let keyboard / assistive-technology users dismiss the existing overlay.
  useEffect(() => {
    if (currentOverlayId === null) return;
    const onKeyDown = (event) => {
      if (event.key === 'Escape' && !event.target.closest?.('dialog')) {
        event.preventDefault();
        closeOverlay();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [currentOverlayId, closeOverlay]);


  const [blackFade, setBlackFade] = useState({ opacity: 1, duration: 0 });
  const [crossfade, setCrossfade] = useState(null);

  const { status, activeTask, inside, entryId, entryFor, stationsOpen } = explorationState(userCoords, {
    guide, completed, updating: !!reason, ...(demo && {demo}),
  });
  const pianoLocked = !demo && currentSceneId===81 && crossfade?.toId!==9 && activeTask?.id!==8;
  const entryTarget = useRef(null);
  useLayoutEffect(()=>{
    entryTarget.current = entryId;
  },[entryId]);
  // Discard an open hint on loss of GPS before the next paint.
  if (pianoLocked && currentOverlayId) setActiveOverlay(null);

  const goToScene = (sceneId, transition = 'default', time = 600) => {
    if (reduced) transition = 'default';
    if (isTransitioning) return;
    if (demo && initialRoute && sceneId!==5) setInitialRoute(null);
    if (sceneId===5 && currentSceneId===91) setAutoEnter(false);
    setBookmark({scene:sceneId});
    // Request the four stills under the shutter after the movie, so they
    // never compete with playback or load on a visit to the map alone.
    if (sceneId===51) {
      for (const {src} of filmFrames) preload(src,{as:'image'});
    }
    if (SCENES[sceneId]?.story && sceneId!==59) preload(artwork('/alpha-v4-1/intro-bg.png'),{as:'image'});
    const useLens = SCENES[sceneId]?.arrival || (SCENES[currentSceneId]?.arrival && sceneId === currentSceneId + 9) ||
      (puzzleIds.includes(currentSceneId) && sceneId === previousPuzzlePage(currentSceneId)) ||
      puzzleIds.includes(sceneId) || sceneId===57 || (currentSceneId === 9 && (sceneId === 8 || sceneId === 58)) ||
      (sceneId===9 && SCENES[currentSceneId]?.story);
    if (transition === 'fade' && useLens) {
      setIsTransitioning(true);
      setIris(sceneId);
      return;
    }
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
    if (!demo && (document.hidden || entryTarget.current!==8)) return;
    const audioCtx = prepareAudio();
    if (!audioCtx) return;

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
    // Leave headroom for simultaneous notes and overlapping decays.
    gain.gain.exponentialRampToValueAtTime(0.21, now + 0.012);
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
    // A hint can be closed, replayed or interrupted by a lost GPS fix.
    return () => {
      const time = audioCtx.currentTime;
      gain.gain.cancelScheduledValues(time);
      gain.gain.setTargetAtTime(0, time, 0.008);
    };
  };

  // Game scenes
  const collected = collectedPieces(completed,compassEarned);

  const [entryArt,setEntryArt] = useState();
  useEffect(()=>{
    if (currentSceneId%10!==0 || entryArt!==undefined) return;
    let active=true;
    arrivalArt(currentSceneId/10).then(art=>{ if (active) setEntryArt(art); });
    return ()=>{ active=false; };
  },[currentSceneId,entryArt]);
  const [loadingEntry,setLoadingEntry] = useState(false);
  const upcoming = currentSceneId === 5 && guide === 3 && !loadingEntry && entryId;
  useEffect(()=>{
    if (!upcoming) return;
    const timer=setTimeout(()=>arrivalArt(upcoming),180);
    return ()=>clearTimeout(timer);
  },[upcoming]);
  const previewStop = demo && (id => {
    if (isTransitioning || currentOverlayId || loadingEntry) return;
    setRecallPending(false);
    // Choosing the current station again recentres a simulated walk, too.
    const place = next => next === station ? locationProvider.select(next) : setStation(next);
    const shortcut = puzzleIds.includes(id) || id===59 || id===69;
    if (shortcut && id===currentSceneId) return;
    setShortcutScene(shortcut ? id : null);
    setInitialRoute(null);
    setDrafts({});
    if (id === 'home') {
      goToScene(1, 'fade', 420);
      return;
    }
    if (shortcut) {
      place(id===91 ? 0 : Math.floor(id/10));
      setTimeText('12:00');
      setGuide(3);
      setAutoEnter(false);
      setCompleted(prev => ({ ...prev, 9: id!==91 }));
      if (currentSceneId!==5) goToScene(5,'fade');
      return;
    }
    const stop = id >= 1 && id <= 8;
    place(stop ? id : 0);
    setAutoEnter(id===0);
    setGuide(id === 0 ? 0 : 3);
    setCompleted(prev => ({ ...prev, 9: stop }));
    if (currentSceneId !== 5) goToScene(5, 'fade', 420);
  });
  // Even an explicit simulator shortcut must first receive its in-zone fix.
  const launchShortcut = useEffectEvent(()=>{
    if (entryTarget.current!==Math.floor(shortcutScene/10)) return;
    setShortcutScene(null);
    goToScene(shortcutScene,'fade');
  });
  useEffect(()=>{
    if (!demo || !shortcutScene || currentSceneId!==5 || isTransitioning ||
        currentOverlayId || loadingEntry || entryId!==Math.floor(shortcutScene/10)) return;
    const frame=requestAnimationFrame(()=>launchShortcut());
    return ()=>cancelAnimationFrame(frame);
  },[demo,shortcutScene,currentSceneId,isTransitioning,currentOverlayId,loadingEntry,entryId]);
  const enter = async destination => {
    if (!destination || destination.id!==entryId || guide < 3 || isTransitioning || loadingEntry) return;
    setLoadingEntry(true);
    let timer;
    const art = await Promise.race([arrivalArt(destination.id),
      new Promise(resolve=>{timer=setTimeout(()=>resolve(null),7000);})]);
    clearTimeout(timer);
    setLoadingEntry(false);
    if (document.hidden || entryTarget.current!==destination.id) return;
    setEntryArt(art);
    setDrafts({});
    setTimeText('12:00');
    goToScene(destination.scene,'fade',700);
  };
  // The normal entry path rechecks the current fix after loading the art.
  const openingDistrict = autoEnter && !shortcutScene && currentSceneId===5 && guide===3 &&
    entryId===9 && !currentOverlayId && !completed[9];
  const enterDistrict = useEffectEvent(()=>enter(districtIntro));
  useEffect(()=>{
    if (!openingDistrict || isTransitioning || loadingEntry) return;
    const frame=requestAnimationFrame(()=>{ if (!document.hidden) enterDistrict(); });
    return ()=>cancelAnimationFrame(frame);
  },[openingDistrict,isTransitioning,loadingEntry]);
  const chapter = id => {
    const {arrival,story,puzzle,screening,history} = journey(id);
    return {
      [arrival]: { arrival:id, next:()=>goToScene(story,'fade',800) },
      [story]: { story:beforediv[id], resumePuzzle:Boolean(drafts[puzzle]), next:()=>{
        if (puzzle) goToScene(screening ?? puzzle,'fade',560);
        else {
          earnPiece(id);
          goToScene(9,'fade',500);
        }
      } },
      ...(screening && {
        [screening]: {player:harbourPlayer, onContinue:()=>goToScene(puzzle,'fade')},
        [history]: {onContinue:()=>goToScene(5,'fade',800)},
      }),
    };
  };
  const SCENES = {
    ...Object.assign({}, ...[1,2,3,4,5,6,7,8,9].map(chapter)),
    23: { /* first Sycamore answer, key only */ },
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
          func: () => goToScene(demo ? 7 : 3, 'fade', 1000),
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
            func: () => goToScene(demo ? 3 : 5, 'fade', 1000),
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
          func: () => {
            if (isTransitioning) return;
            request();
            goToScene(5, 'fade', 800);
          },
        },
        2: {
          type: 'button',
          x: 21, y: 36, w: 113, h: 113,
          func: () => goToScene(6, 'fade', 1000),
        }
      },
    },
    5: { isMap:true },
    8: {
      wallpaper: '/blank.png',
      divs: {
        1: { 
            type: 'button',
            image: '/map_bottom.png',
            label: `繼續…`,
            x: 191, y: 1348, w: 524, h: 170, z: 2,
            func: () => {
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
    ...Object.fromEntries(puzzleIds.map(id=>[id,{}])),
  };

  const OVERLAY = {
    1: {
      wallpaper: '/wrong.png',
      divs: {
        1: {
          type: 'button',
          ariaLabel:'再試一次', x: 203, y: 950, w: 493, h: 125, z: 2,
          label: '',
          func: () => closeOverlay(),
        },
      },
    },
    2: {
      wallpaper: null,
      divs: {
        1: {
          type: 'button',
          ariaLabel:'關閉記憶碎片', x: 756, y: 105, w: 97, h: 100, z: 3,
          label: '',
          func: () => closeOverlay(),
        },
      },
    },
    3: {
      wallpaper: '/cser.png',
      divs: {
        1: {
          type: 'button',
          ariaLabel:'關閉聯絡我們', x: 693, y: 457, w: 79, h: 78, z: 2,
          label: '',
          func: () => closeOverlay(),
        },
      },
    },
    4: {
      wallpaper: currentSceneId === 5 ? '/journey/helpPanel.webp' : '/pop.png',
      divs: {
        1: {
          type: 'button',
          ariaLabel:'關閉協助選單', x: 699, y: 382, w: 144, h: 139, z: 2,
          label: '',
          func: () => closeOverlay(),
        },
        2: {
          type: 'button',
          ariaLabel:'聯絡我們', x: 87, y: 563, w: 741, h: 164, z: 2,
          label: '',
          func: () => openOverlay(3),
        },
        3: {
          type: 'button',
          ariaLabel:'打開拼圖', x: 87, y: 727, w: 741, h: 191, z: 2,
          label: '',
          func: () => openOverlay(2),
        },
        4: {
          type: 'button',
          ariaLabel:currentSceneId === 5 ? '返回主頁' : '返回探索地圖', x: 87, y: 918, w: 741, h: 179, z: 2,
          label: '',
          func: () => {
            closeOverlay();
            goToScene(currentSceneId === 5 ? 1 : 5, 'fade', 800);
          },
        },
      },
    },
    5: { wallpaper:null },
    9: {
      divs: {
        1: {
          type: 'button',
          ariaLabel:'關閉時間選擇', x: 0, y: 0, w: 900, h: 1600, z: 1,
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
        e.target.closest('dialog') ||
        e.target.closest('.hkv-film') ||
        e.target.closest('.action-paragraph,.hkv-story__scroll,.map-menu') ||
        e.target.closest('.wheel') ||
        e.target.closest('.map-frame') ||
        e.target.closest('.action-textbox') ||
        e.target.closest('.puzzle')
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
    const quiz = puzzleIds.includes(sceneId);
    // Track A：已批准的 UI 加強層（只換畫面，按鈕仍呼叫原有 func）；null＝維持原樣
    const enhancement = getEnhancement(sceneId, scene, {
      act: handleSceneAction, busy: isTransitioning, irisOpening: iris===sceneId, beforediv, afterdiv, tasks: INITIAL_TASKS,
      page:bookmark.scene===sceneId ? bookmark.page : undefined,
      onPage:page=>setBookmark(prev=>prev.scene!==sceneId || prev.page===page ? prev : {scene:sceneId,page}),
    });

    const renderItems = () => (Object.entries(elements).filter(([key]) => !enhancement?.hideKeys?.includes(key)).map(([key, item]) => {
          // Positioned text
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

          // Standard artwork and buttons
          const bgImage = item.image
            ? `url(${artwork(item.image.startsWith('/') ? item.image : `/${item.image}`)})`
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

          if (item.type === 'paragraph') {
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
                  overscrollBehavior: 'contain',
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
        }));
    return (
      <div
        data-scene={sceneId}
        inert={!!currentOverlayId || isTransitioning || loadingEntry}
        key={sceneId}
        className={`scene-layer hkv-scene-art ${[9,23].includes(sceneId) ? 'puzzle-success-layer' : ''}`}
        style={{
          backgroundImage: !scene.wallpaper || enhancement?.hideWallpaper || sceneId===9 ? 'none' : `url(${artwork(scene.wallpaper)})`,
          opacity,
          transition: duration > 0 ? `opacity ${duration}ms ease-in-out` : 'none',
          zIndex,
        }}
      >
        {sceneId===8 && recallPending && afterdivid===9 ?
          <RecallGuide ids={collected} read={()=>handleSceneAction(()=>setRecallPending(false),'collect')}/> :
          enhancement?.node}
        {scene.isMap && openingDistrict && <div role="status" className="web-location">正在進入大角咀…</div>}
        {scene.isMap && !openingDistrict && (userCoords ? (
          <Suspense fallback={<div role="status" className="web-location">正在打開探索地圖…</div>}>
            <ExplorationMap key={demo ? station : 0} teaching={guide<3} coords={userCoords} initialRoute={initialRoute}
              stationsOpen={stationsOpen} inside={inside} active={activeTask?.id} entryFor={entryFor}
              updating={!!reason} taskcomplete={completed} onMapTouch={() => tactileCue('tap')}>
              {(selectedId, previewing, controls) => {
                const destination = selectedId===9 ? districtIntro : INITIAL_TASKS[selectedId];
                return <MapGuide step={guide} next={()=>setGuide(1)} controls={controls}
                  simulate={demo && controls.goal && controls.route?.points.length>0 && !currentOverlayId && !loadingEntry &&
                    <options.RoutePreview key={controls.goal.id} route={controls.route} provider={locationProvider}/>}
                  status={!reason && (previewing || entryId) ? null : status} loading={loadingEntry}
                  destination={destination?.label} open={openOverlay} enter={()=>enter(destination)} />;
              }}
            </ExplorationMap>
            {demo && options.WalkControls && !teachingMap && !currentOverlayId && !isTransitioning && !loadingEntry && !reason &&
              <options.WalkControls move={locationProvider.move} activeId={activeTask?.id}/>}
          </Suspense>
        ) : (
          <LocationNotice reason={reason} onRetry={request} onBack={() => goToScene(3, 'fade', 800)} />
        ))}

        {scene.arrival && entryArt===undefined && <div className="web-location" role="status">正在載入目的地…</div>}
        {scene.arrival && entryArt!==undefined && <Arrival task={scene.arrival} art={entryArt} title={INITIAL_TASKS[scene.arrival]?.label || '大角咀'}
          next={()=>handleSceneAction(scene.next)}/>}
        {sceneId===23 && <Reward id={null} onFinish={()=>goToScene(22,'fade',460)}/>}
        {sceneId===9 && <Reward id={afterdivid} previous={collected.filter(n=>Number(n)!==afterdivid)} onFinish={()=>{
          goToScene(journey(afterdivid).history ?? 8,'fade',700);
        }}/>}
        {sceneId===81 && pianoLocked ?
          <LocationNotice piano reason={reason || 'outside'} onRetry={request} onBack={()=>goToScene(5,'fade')}/> :
          quiz ? <Puzzle id={sceneId} open={openOverlay} time={timeText} play={playpiano}
          changed={draft=>saveDraft(sceneId,draft)} onCorrect={()=>earnPiece(Math.floor(sceneId/10))}
          replayFilm={()=>harbourPlayer.current.open({mode:'puzzle'})}
          cue={tactileCue} draft={drafts[sceneId]} back={draft=>{
            saveDraft(sceneId,draft);
            goToScene(previousPuzzlePage(sceneId),'fade');
          }} solved={draft=>{
            if (sceneId===21) {
              saveDraft(21,draft);
              if (drafts[22]) goToScene(22,'fade');
              else goToScene(23,'crossfade',800);
            } else {
              goToScene(9,'crossfade',800);
            }
          }}/> : renderItems()}
      </div>
    );
  };

  const renderOverlay = () => {
    if (reading) return <MemoryReader id={reading} before={beforediv[reading]} after={afterdiv[reading]}
      back={closeOverlay} player={harbourPlayer}/>;
    if (currentOverlayId===6) return <PosterViewer origin={activeOverlay.origin} close={closeOverlay} cue={tactileCue}/>;
    if (!currentOverlayId || !OVERLAY[currentOverlayId]) return null;
    const overlay = OVERLAY[currentOverlayId];
    const panel = currentOverlayId === 2 || currentOverlayId === 4;

    return (
      <>
        {/* 1. Semi-transparent black backdrop between the scene and overlay */}
        <div
          className="overlay-backdrop" data-panel={panel}
          onClick={closeOverlay} // Tapping dimmed background closes the overlay
          style={{
            position: 'absolute',
            inset: 0,
            backgroundColor: (panel || currentOverlayId===9) ? 'rgba(12, 7, 3, .72)' : 'rgba(0, 0, 0, .55)',
            zIndex: 999, // Sits above scene, behind overlay content
          }}
        />

        {/* 2. The 9:16 Overlay Content */}
        <div
          key={currentOverlayId}
          data-panel={panel}
          className={`scene-layer overlay-layer ${currentOverlayId === 5 ? '' : 'hkv-overlay-enter'} ${currentOverlayId === 1 ? 'puzzle-wrong-layer' : ''}`}
          role="dialog"
          aria-modal="true"
          aria-label={({1:'答案不正確',2:'回憶集',3:'聯絡我們',4:'協助選單',9:'設定時間'})[currentOverlayId] || '遊戲提示'}
          aria-describedby={currentOverlayId===1 ? 'wrong-advice' : undefined}
          style={{
            zIndex: 1000,
            backgroundImage: overlay.wallpaper ? `url(${artwork(overlay.wallpaper)})` : 'none',
          }}
        >
          {currentOverlayId === 4 && teachingMap && helpTip &&
            <div className="map-help-tip" role="status">{helpTip}</div>}
          {currentOverlayId===4 && !demo && !teachingMap &&
            <Restart count={collected.length} reset={resetGame}/>}
          {currentOverlayId === 1 && <>
            <span className="wrong-flare" aria-hidden="true"/>
            <div className="wrong-advice" id="wrong-advice">
              如有需要，可按左下角睇<HintButton cue={tactileCue} open={openOverlay}/>。
            </div>
          </>}
          {currentOverlayId === 9 && <button className="clock-confirm" aria-label="確認時間" onClick={closeOverlay}>確定時間　{timeText}</button>}
          {currentOverlayId === 5 && <Hint task={taskId} close={closeOverlay} play={playpiano}/>}
          {currentOverlayId === 2 && <Collection ids={collected}
            read={piece=>setActiveOverlay({id:2,piece})}/>}
          {overlay.divs &&
            Object.entries(overlay.divs).map(([key, item]) => {
              const bgImage = item.image
                ? `url(${artwork(item.image.startsWith('/') ? item.image : `/${item.image}`)})`
                : undefined;

              const itemStyle = {
                position: 'absolute',
                left: `${(item.x / BASE_WIDTH) * 100}%`,
                top: `${(item.y / BASE_HEIGHT) * 100}%`,
                width: `${(item.w / BASE_WIDTH) * 100}%`,
                height: `${(item.h / BASE_HEIGHT) * 100}%`,
                zIndex: item.z || 2,
                backgroundImage: bgImage,
                backgroundSize: bgImage ? '100% 100%' : undefined,
                backgroundPosition: 'center',
                backgroundRepeat: 'no-repeat',
                cursor: item.func ? 'pointer' : 'default',
              };

              if (item.type === 'button') {
                return (
                  <button
                    key={`overlay-btn-${key}`}
                    data-guide-close={teachingMap && [2,4].includes(currentOverlayId) && key === '1'}
                    type="button"
                    aria-label={item.ariaLabel || item.label || (key === '1' ? '關閉提示' : `提示操作 ${key}`)}
                    className={`action-button ${item.noeffect? 'vintage-button--asset' : 'vintage-button--baked'}`}
                    onClick={() => {
                      if (teachingMap && currentOverlayId === 4 && key !== '1') {
                        setHelpTip({
                          2:'探索期間遇到困難，可以喺呢度聯絡我哋。',
                          3:'完成地點任務後，可以喺拼圖頁查看記憶碎片。',
                          4:'教學完結後，可以喺呢度返回主頁。',
                        }[key]);
                        return;
                      }
                      handleSceneAction(item.func);
                    }}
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
                return(<WheelTimePicker key={key}
                  config={{
                    x: 200,
                    y: 380,
                    w: 500,
                    z: 5,
                    hour: timeText.split(':').map(Number)[0],
                    minute: timeText.split(':').map(Number)[1],
                  }}
                  onChange={({ hour, minute }) => {
                    setTimeText(prev => {
                      const [h,m]=prev.split(':');
                      return String(hour ?? h).padStart(2,'0')+':'+String(minute ?? m).padStart(2,'0');
                    });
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
                      overscrollBehavior: 'contain',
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
      {demo && <options.DemoMenu navigate={previewStop} scene={currentSceneId} stationsOpen={stationsOpen}
        saveStatus={saveStatus} reset={resetGame}
        busy={loadingEntry || isTransitioning || !!currentOverlayId || [9,23].includes(currentSceneId) || bookmark.scene===9}
        completed={completed} collected={collected} />}
      <div
        className="stage"
        onPointerDownCapture={e=>{
          if (!audioCtxRef.current && e.button===0 && e.target.closest('button')) prepareAudio();
        }}
        onClickCapture={()=>{
          if (audioCtxRef.current?.state==='suspended') prepareAudio();
        }}
        style={{
          pointerEvents: isTransitioning || loadingEntry ? 'none' : 'auto',
        }}
      >
        {/* 以陣列＋場景 key 渲染：crossfade 結束時目標場景不會被重新掛載（入場動畫不會重播） */}
        {crossfade
          ? [
            renderSceneLayer(crossfade.fromId, 1, 0, 1),
            renderSceneLayer(crossfade.toId, crossfade.topOpacity, crossfade.duration, 2),
          ]
          : [renderSceneLayer(currentSceneId, blackFade.opacity, blackFade.duration, 1)]}
        {iris!==null && <MemoryIris destination={iris} change={setCurrentSceneId}
          finish={()=>{setIris(null);setIsTransitioning(false);}}/>}
        {renderOverlay()}
      </div>
      <HarbourPlayer ref={harbourPlayer} />
    </div>
  );
}

export default App;
// Batch A：僅供動效預覽頁讀取原有故事文字（不改動任何內容或遊戲流程）。
export { beforediv, afterdiv };
