/**
 * Beta 版 UI 開關（Track A）
 *
 * 每項對應一個已批准／暫定的設計。需要時可單獨關閉，回到原有畫面，不影響遊戲邏輯。
 * status 只作紀錄：approved＝已批准；pending＝待團隊審核（仍納入 Beta，方便團隊在真機上審核）。
 */
export const RELEASE_UI = {
  cover: { enabled: true, status: 'approved' },              // Cover v4.1 分層入場（scene 1）
  gameGuide: { enabled: true, status: 'approved-direction' }, // Game Guide 2.1 v2（scene 2）
  locationGuidance: { enabled: true, status: 'pending' },     // Location Guidance 2.2（scene 3）
  story: { enabled: true, status: 'approved' },               // 故事頁：Ink Bleed v3＋Organic Ink Reveal B＋手機分頁
  puzzleSuccess: { enabled: true, status: 'approved' },       // 答啱意願鎖：Vintage × 科技儀器對位圈與脈衝環（scene 9）
  // 開場分頁：'beats'＝建議 8 頁（一頁一情節）；'proto'＝prototype 5 頁（插圖常駐）
  openingSplit: 'beats',
  // 只使用已選定的插圖；詩歌舞街為候選（藝術重構），未批准前不放入 Beta
  illustrations: { opening: true, lokKwan: true, sycamore: false },
};
