import { forwardRef, useEffect, useRef, useState } from 'react';
import { HKV_MOTION, stageBox } from './motionConfig';
import { useReducedMotion } from './motionContext';

/**
 * VintageButton — 黃銅暖金按壓回饋
 *
 * variant="baked"：按鈕已畫在背景圖上。只放透明熱區，絕不移動或縮放任何東西，
 *   按下時在熱區內亮起柔邊暖金光（橢圓羽化；若提供 glowMaskSrc，光會被裁成實際按鈕形狀）。
 * variant="asset"：按鈕是獨立 PNG 圖層。動畫作用在「圖像本身」：輕微下沉、暖金光沿透明邊緣
 *   （drop-shadow 跟隨 alpha，不會出現矩形）、放手時細小回彈。熱區即圖像框，兩者永遠同步。
 *
 * 防連點：cooldown 期間的重複點擊會被忽略；busy=true 時（例如場景轉場中）完全不觸發。
 * 鍵盤：保留原生 <button> 的 Enter / Space；focus-visible 以同一道暖金光提示，不畫矩形框。
 */
const VintageButton = forwardRef(function VintageButton(
  {
    variant = 'baked',
    box,
    src,
    label,
    ariaLabel,
    onPress,
    onTactile,
    busy = false,
    disabled = false,
    cooldown = HKV_MOTION.button.cooldown,
    glowMaskSrc,
    glowShape = 'ellipse',
    glowInset,
    className = '',
    style,
    labelStyle,
    children,
    ...rest
  },
  ref,
) {
  const reduced = useReducedMotion();
  const [pressed, setPressed] = useState(false);
  const [released, setReleased] = useState(false);
  const lastFireRef = useRef(-Infinity);
  const releaseTimer = useRef(0);
  const pointerIdRef = useRef(null);

  useEffect(() => () => window.clearTimeout(releaseTimer.current), []);

  const release = () => {
    setPressed(false);
    if (reduced) return;
    setReleased(true);
    window.clearTimeout(releaseTimer.current);
    releaseTimer.current = window.setTimeout(() => setReleased(false), HKV_MOTION.button.releaseMs);
  };

  const onPointerDown = (e) => {
    if (disabled || busy) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    pointerIdRef.current = e.pointerId;
    setReleased(false);
    setPressed(true);
  };
  const onPointerUp = (e) => {
    if (pointerIdRef.current !== e.pointerId) return;
    pointerIdRef.current = null;
    release();
  };
  const onPointerCancel = () => {
    pointerIdRef.current = null;
    setPressed(false);
  };

  const onClick = (e) => {
    if (disabled || busy) { e.preventDefault(); return; }
    const now = performance.now();
    if (now - lastFireRef.current < cooldown) return;
    lastFireRef.current = now;
    // 鍵盤觸發時沒有 pointer 事件，也給一次光與回彈
    if (e.detail === 0) {
      setPressed(true);
      window.setTimeout(release, 120);
    }
    onTactile?.();
    onPress?.(e);
  };

  const positioned = box ? stageBox(box) : null;
  const maskStyle = glowMaskSrc
    ? {
      WebkitMaskImage: `url(${glowMaskSrc})`,
      maskImage: `url(${glowMaskSrc})`,
      WebkitMaskSize: '100% 100%',
      maskSize: '100% 100%',
      WebkitMaskRepeat: 'no-repeat',
      maskRepeat: 'no-repeat',
    }
    : null;

  return (
    <button
      ref={ref}
      type="button"
      className={[
        'hkv-vbtn',
        `hkv-vbtn--${variant}`,
        pressed ? 'is-pressed' : '',
        released ? 'is-released' : '',
        busy ? 'is-busy' : '',
        className,
      ].join(' ')}
      aria-label={ariaLabel || (typeof label === 'string' ? label : undefined)}
      aria-disabled={disabled || busy || undefined}
      disabled={disabled}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      onPointerLeave={onPointerCancel}
      onClick={onClick}
      onContextMenu={(e) => e.preventDefault()}
      style={{ ...positioned, ...style }}
      {...rest}
    >
      {variant === 'asset' ? (
        <span className="hkv-vbtn__face">
          {src && <img className="hkv-vbtn__art" src={src} alt="" draggable={false} />}
          {src && (
            <span
              className="hkv-vbtn__sheen"
              aria-hidden="true"
              style={{
                WebkitMaskImage: `url(${src})`,
                maskImage: `url(${src})`,
                WebkitMaskSize: '100% 100%',
                maskSize: '100% 100%',
                WebkitMaskRepeat: 'no-repeat',
                maskRepeat: 'no-repeat',
              }}
            />
          )}
          {label != null && <span className="hkv-vbtn__label" style={labelStyle}>{label}</span>}
          {children}
        </span>
      ) : (
        <>
          <span
            className={`hkv-vbtn__glow hkv-vbtn__glow--${glowMaskSrc ? 'mask' : glowShape}`}
            aria-hidden="true"
            style={{ ...(glowInset ? { inset: glowInset } : null), ...maskStyle }}
          />
          {children}
        </>
      )}
    </button>
  );
});

export default VintageButton;
