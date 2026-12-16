import './location.css';

const messages = {
  outside: ['請先到達形品星寓', '到達地圖上的範圍後，就可以試奏琴鍵和答題。'],
  updating: ['正在更新定位', '重新確認你在形品星寓附近後，就可以繼續解謎。'],
  pending: ['正在確認位置', '請在瀏覽器提示中允許定位。取得位置後，探索地圖會自動打開。'],
  denied: ['請允許定位存取', '請在瀏覽器的網站設定中允許本頁使用位置，並確認手機已開啟定位服務。'],
  insecure: ['請使用安全連線', '請以 HTTPS 網址開啟遊戲，讓瀏覽器可以確認你的位置。'],
  unsupported: ['未能使用定位', '請使用手機的 Safari 或 Chrome 開啟遊戲，並允許使用位置。'],
  timeout: ['仍未取得位置', '請移到天空較開揚的位置，再試一次。'],
  unavailable: ['暫時未能定位', '請檢查手機的定位服務，或移到室外再試一次。'],
};

export function LocationNotice({ reason, onRetry, onBack, piano }) {
  const [title, body] = messages[reason] || messages.pending;
  return (
    <section className="web-location" aria-labelledby="location-heading">
      <div className="web-location__seal" aria-hidden="true">{reason === 'pending' ? '◎' : '!'}</div>
      <div role="status">
        <h1 id="location-heading">{title}</h1>
        <p>{piano && reason==='pending' ? '取得形品星寓附近的定位後，就可以試奏琴鍵。' : body}</p>
      </div>
      {reason !== 'pending' && <button type="button" onClick={onRetry}>重新定位</button>}
      <button type="button" className="web-location__back" onClick={onBack}>{piano ? '返回地圖' : '返回定位指引'}</button>
    </section>
  );
}
