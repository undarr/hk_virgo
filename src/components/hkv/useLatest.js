import { useLayoutEffect, useRef } from 'react';

/** 保存最新的值／回呼到 ref（在 commit 階段更新，不在 render 中寫入 ref）。 */
export function useLatest(value) {
  const ref = useRef(value);
  useLayoutEffect(() => {
    ref.current = value;
  });
  return ref;
}
