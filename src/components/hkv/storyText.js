import { Children, createElement } from 'react';

/**
 * 故事文字工具：把原有故事 JSX（字串＋<br/>）拆成段落、再組成頁面。
 * 只重新分頁，文字內容一字不改。
 */

/** 取出段落字串（原文以 <br/><br/> 分段）。 */
export function paragraphs(node) {
  return Children.toArray(node?.props?.children ?? node)
    .filter((c) => typeof c === 'string')
    .map((c) => c.trim())
    .filter(Boolean);
}

/** 把一組段落重新組成 JSX，段落之間保留原本的空行。 */
export function joinParagraphs(paras) {
  return paras.flatMap((t, k) => (k ? [createElement('br', { key: `a${k}` }), createElement('br', { key: `b${k}` }), t] : [t]));
}

/**
 * 依每頁段落數分頁；groups 未提供時整段一頁。
 * 例：pagesOf(beforediv[0], [2,2,2,1,2])
 */
export function pagesOf(node, groups) {
  const paras = paragraphs(node);
  const out = [];
  let i = 0;
  for (const n of groups || [paras.length]) {
    const chunk = paras.slice(i, i + n);
    i += n;
    if (chunk.length) out.push(joinParagraphs(chunk));
  }
  if (i < paras.length) out.push(joinParagraphs(paras.slice(i)));
  return out;
}

/**
 * 手機分頁：依字數預算把段落貪婪地組成頁面（段落不會被切開）。
 * 預算以 1rem 原字型、文字欄約 17 字一行估算；超長單段落仍可在頁內捲動。
 * firstBudget：第一頁（有插圖時文字區較小）的預算。
 */
export function autoGroups(node, { budget = 230, firstBudget = budget } = {}) {
  const paras = paragraphs(node);
  const groups = [];
  let count = 0;
  let used = 0;
  paras.forEach((p) => {
    const limit = groups.length === 0 ? firstBudget : budget;
    // 段落之間的空行約等於 17 字
    const cost = p.length + (count ? 17 : 0);
    if (count && used + cost > limit) {
      groups.push(count);
      count = 0;
      used = 0;
    }
    used += p.length + (count ? 17 : 0);
    count += 1;
  });
  if (count) groups.push(count);
  return groups;
}
