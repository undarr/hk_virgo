import { useEffect, useEffectEvent, useImperativeHandle, useRef, useState } from 'react';
import { useReducedMotion } from '../../components/hkv';
import { filmSource } from './filmSource';
import FilmIcon from './FilmIcon';
import './player.css';

const fullscreenElement = () => document.fullscreenElement || document.webkitFullscreenElement;
const supportsFullscreen = () => document.fullscreenEnabled || document.webkitFullscreenEnabled;
const clock = seconds => `0${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

// Keep the player outside the scaled stage. A modal also isolates the map, its
// gestures and the collection overlay while preserving the current game scene.
export default function HarbourPlayer({ ref }) {
  const dialog = useRef(null);
  const surface = useRef(null);
  const video = useRef(null);
  const session = useRef(null);
  const resume = useRef(0);
  const waitTimer = useRef();
  const hideTimer = useRef();
  const seekTimer = useRef(null);
  const [mode, setMode] = useState('first');
  const [paused, setPaused] = useState(true);
  const [muted, setMuted] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [visible, setVisible] = useState(true);
  const [feedback, setFeedback] = useState('');
  const [position, setPosition] = useState(0);
  const reduced = useReducedMotion();

  function prepare() {
    const film = video.current;
    if (!film || film.hasAttribute('src')) return;
    film.playsInline = true;
    film.poster = '/harbour/dock.webp';
    film.preload = 'auto';
    film.src = filmSource();
  }
  function release(film) {
    film.removeAttribute('src');
    film.preload = 'none';
    film.load();
  }

  function reveal() {
    clearTimeout(hideTimer.current);
    setVisible(true);
    hideTimer.current = setTimeout(() => {
      if (!video.current?.paused) setVisible(false);
    }, 2900);
  }

  function waiting() {
    clearTimeout(waitTimer.current);
    waitTimer.current = setTimeout(() => {
      if (session.current && video.current.readyState < 3 && !video.current.error) {
        setFeedback('正在載入回憶…');
      }
    }, 650);
  }

  async function play() {
    const film = video.current;
    const active = session.current;
    if (!active) return;
    if (film.error) film.load();
    waiting();
    try {
      await film.play();
    } catch (error) {
      if (session.current !== active || error.name === 'AbortError') return;
      if (error.name === 'NotAllowedError' && !film.muted) {
        film.muted = true;
        return play();
      }
      clearTimeout(waitTimer.current);
      setFeedback(film.error ? '未能載入影片。輕按重試，或先返回。' : '輕按畫面播放回憶');
    }
  }

  async function enterFull() {
    const frame = surface.current;
    const film = video.current;
    try {
      if (document.fullscreenEnabled) await frame.requestFullscreen({ navigationUI: 'hide' });
      else if (document.webkitFullscreenEnabled) await frame.webkitRequestFullscreen();
      else if (film.readyState && !film.webkitDisplayingFullscreen) film.webkitEnterFullscreen?.();
      if (!session.current) await leaveFull();
    } catch {
      // The dialog already fills the viewport when fullscreen is unavailable.
    }
  }

  async function leaveFull() {
    try {
      if (fullscreenElement() === surface.current) {
        if (document.exitFullscreen) await document.exitFullscreen();
        else await document.webkitExitFullscreen?.();
      }
      if (video.current?.webkitDisplayingFullscreen) video.current.webkitExitFullscreen?.();
    } catch {
      // The OS may already have dismissed its player.
    }
  }

  async function finish(ended = false) {
    const active = session.current;
    if (!active) return;
    session.current = null;
    const film = video.current;
    resume.current = active.mode==='album' && !ended && film.currentTime<59 ? film.currentTime : 0;
    film.pause();
    clearTimeout(hideTimer.current);
    clearTimeout(waitTimer.current);
    clearTimeout(seekTimer.current);
    seekTimer.current = null;
    await leaveFull();
    if (!reduced && surface.current?.animate) {
      await surface.current.animate([{ opacity: 1 }, { opacity: 0 }], 240).finished.catch(() => {});
    }
    if (!dialog.current) return;
    dialog.current.close();
    // Stop fetching on an early exit. Keep complete buffers for collection replays.
    const buffered = film.buffered;
    if (film.error || buffered.length !== 1 || buffered.start(0) > 0.15 || buffered.end(0) < 59.85) {
      release(film);
    }
    active.onExit?.();
  }

  useImperativeHandle(ref, () => ({
    open({mode,origin,onExit}) {
      const film = video.current;
      if (dialog.current.open) return;
      clearTimeout(hideTimer.current);
      const rect = origin?.getBoundingClientRect();
      session.current = { mode, onExit };
      setMode(mode);
      const start = mode==='album' ? resume.current : 0;
      const rate = mode==='first' ? 1.5 : 1;
      setFeedback('');
      setPosition(start);
      dialog.current.showModal();
      film.defaultPlaybackRate = rate;
      prepare();
      film.playbackRate = rate;
      if (start || film.currentTime) film.currentTime = start;
      // Automatic playback stays inline in a viewport-sized dialog. Request
      // OS fullscreen only when the browser has a fresh user gesture.
      play();
      if (navigator.userActivation?.isActive && supportsFullscreen()) enterFull();
      reveal();
      if (rect && !reduced && film.parentElement.animate) {
        const box = film.parentElement.getBoundingClientRect();
        const x = rect.left + rect.width / 2 - box.left - box.width / 2;
        const y = rect.top + rect.height / 2 - box.top - box.height / 2;
        film.parentElement.animate([
          { opacity: .7, transform: `translate(${x}px,${y}px) scale(${rect.width / box.width})` },
          { opacity: 1, transform: 'none' },
        ], { duration: 460, easing: 'cubic-bezier(.21,.72,.16,1)' });
      }
    },
  }));

  const onNativeEnd = useEffectEvent(() => {
    if (!supportsFullscreen()) finish(video.current.ended);
  });

  useEffect(() => {
    const film = video.current;
    const syncFull = () => setFullscreen(fullscreenElement() === surface.current);
    const onHidden = () => { if (document.hidden) film.pause(); };
    const nativeEnd = () => onNativeEnd();
    document.addEventListener('fullscreenchange', syncFull);
    document.addEventListener('webkitfullscreenchange', syncFull);
    document.addEventListener('visibilitychange', onHidden);
    film.addEventListener('webkitendfullscreen', nativeEnd);
    return () => {
      clearTimeout(waitTimer.current);
      clearTimeout(hideTimer.current);
      clearTimeout(seekTimer.current);
      document.removeEventListener('fullscreenchange', syncFull);
      document.removeEventListener('webkitfullscreenchange', syncFull);
      document.removeEventListener('visibilitychange', onHidden);
      film.removeEventListener('webkitendfullscreen', nativeEnd);
    };
  }, []);

  function toggle() {
    if (video.current.paused) play();
    else video.current.pause();
    reveal();
  }

  function seek(event) {
    const film = video.current;
    const time = event.currentTarget.valueAsNumber;
    if (!film.readyState || !session.current) return;
    setPosition(time);
    reveal();
    // Dragging across a partially loaded clip should not issue a range request
    // at every intermediate position. The thumb still follows the finger.
    clearTimeout(seekTimer.current);
    seekTimer.current = setTimeout(() => {
      seekTimer.current = null;
      if (time >= 60) finish(true);
      else film.currentTime = time;
    }, 120);
  }

  return (
    <dialog ref={dialog} className="hkv-film" aria-label="大同船塢回憶放映"
      onCancel={e => { e.preventDefault(); finish(); }}
      onKeyDown={e => { if (e.key === 'Escape') e.stopPropagation(); reveal(); }}
      onFocus={reveal} onPointerMove={e => { if (e.pointerType === 'mouse') reveal(); }}>
      <div ref={surface} className="film-surface" data-mode={mode} data-controls={visible || paused || !!feedback}>
        <header><span>大角咀　1949</span><h2>大同船塢</h2><small>歷史情景重構</small></header>
        <div className="film-frame">
          <video ref={video} preload="none" playsInline aria-label="約 1949 年大同船塢與亞細亞火油庫，環境聲，沒有對白"
            onPlaying={() => { clearTimeout(waitTimer.current); setFeedback(''); setPaused(false); reveal(); }}
            onPause={() => setPaused(true)} onWaiting={waiting} onEnded={() => finish(true)}
            onTimeUpdate={e => {
              if (!seekTimer.current && (visible || !matchMedia('(min-aspect-ratio:3/4)').matches)) {
                setPosition(e.currentTarget.currentTime);
              }
            }}
            onVolumeChange={e => setMuted(e.currentTarget.muted)}
            onError={() => { if (session.current) setFeedback('未能載入影片。輕按重試，或先返回。'); }} />
          <button type="button" className="film-tap" aria-label={paused ? '繼續播放影片' : '暫停影片'}
            onClick={() => !visible && !paused && matchMedia('(min-aspect-ratio:3/4)').matches ? reveal() : toggle()} />
          {feedback && <div role="status">{feedback}</div>}
        </div>
        <div className="film-transport">
          <div className="film-scrub">
            <time>{clock(position)}</time>
            <input type="range" aria-label="放映進度" min="0" max="60" step="0.1" value={position} onChange={seek} />
            <time>01:00</time>
          </div>
          <div className="film-buttons">
            <button type="button" aria-label={paused ? '繼續播放' : '暫停'} onClick={toggle}>
              <FilmIcon name={paused ? 'play' : 'pause'} />
            </button>
            <button type="button" aria-label={muted ? '開啟聲音' : '靜音'}
              onClick={() => { video.current.muted = !video.current.muted; reveal(); }}>
              <FilmIcon name={muted ? 'volume-x' : 'volume-2'} />
            </button>
            <span>{mode==='first' ? '1.5 倍速　·　約 40 秒' : '原速播放'}</span>
            {supportsFullscreen() && <button type="button" aria-label={fullscreen ? '退出全螢幕' : '全螢幕'}
              onClick={() => fullscreen ? leaveFull() : enterFull()}>
              <FilmIcon name={fullscreen ? 'minimize' : 'maximize'} />
            </button>}
          </div>
        </div>
        <button type="button" className="film-leave" onClick={() => finish()}>
          {mode==='first' ? '跳過影片' : mode==='puzzle' ? '返回謎題' : '返回碎片'}<FilmIcon name="chevron-right" />
        </button>
      </div>
    </dialog>
  );
}
