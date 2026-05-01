'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { BannedDict, BannedMatch } from '@/lib/banned-words';
import { detectBanned } from '@/lib/banned-words';
import { trpc } from '@/lib/trpc';

// 保留给老代码兼容的 no-op（tRPC 由 react-query 管缓存）
export function resetBannedDictCache() {
  // no-op: 用 tRPC utils.bannedWords.getDict.invalidate() 代替
}

export interface BannedWordsHintProps {
  text: string;
  /** 可选：外部已有 dict 直接传，跳过 fetch */
  dict?: BannedDict | null;
  /** block 命中状态变化时回调（父组件用来禁用提交按钮）*/
  onHasBlock?: (hasBlock: boolean) => void;
  /** 紧凑模式（图标 + 数字）， 默认 false 展开显示 */
  compact?: boolean;
  className?: string;
}

export default function BannedWordsHint({
  text, dict: dictProp, onHasBlock, compact = false, className,
}: BannedWordsHintProps) {
  const dictQ = trpc.bannedWords.getDict.useQuery(undefined, {
    enabled: !dictProp,
    staleTime: 5 * 60 * 1000,
  });
  const dict: BannedDict | null = dictProp ?? dictQ.data?.dict ?? null;
  const [debounced, setDebounced] = useState(text);

  // 输入 debounce（300ms）
  useEffect(() => {
    const t = setTimeout(() => setDebounced(text), 300);
    return () => clearTimeout(t);
  }, [text]);

  const hits: BannedMatch[] = useMemo(() => {
    if (!dict || !debounced) return [];
    return detectBanned(debounced, dict);
  }, [dict, debounced]);

  const blockHits = hits.filter(h => h.severity === 'block');
  const warnHits = hits.filter(h => h.severity === 'warn');

  // 上报 block 状态（避免每次 render 调用）
  const lastReported = useRef<boolean | null>(null);
  useEffect(() => {
    const has = blockHits.length > 0;
    if (lastReported.current !== has) {
      lastReported.current = has;
      onHasBlock?.(has);
    }
  }, [blockHits.length, onHasBlock]);

  if (!dict) return null;
  if (hits.length === 0) return null;

  const categoryLabel = (id: string): string => {
    return dict.categories.find(c => c.id === id)?.label || id;
  };

  if (compact) {
    return (
      <div className={className} style={{ display: 'inline-flex', gap: 8, fontSize: 12 }}>
        {blockHits.length > 0 && (
          <span style={pillStyle('#dc2626', '#fef2f2')} title={blockHits.map(h => `${h.word} (${categoryLabel(h.category)})`).join('\n')}>
            ⛔ {blockHits.length}
          </span>
        )}
        {warnHits.length > 0 && (
          <span style={pillStyle('#ca8a04', '#fefce8')} title={warnHits.map(h => `${h.word} (${categoryLabel(h.category)})`).join('\n')}>
            ⚠️ {warnHits.length}
          </span>
        )}
      </div>
    );
  }

  return (
    <div className={className} style={{ marginTop: 6, display: 'flex', flexDirection: 'column', gap: 4 }}>
      {blockHits.length > 0 && (
        <div style={rowStyle('#fef2f2', '#fecaca', '#b91c1c')}>
          <span style={{ fontWeight: 700 }}>⛔ 违禁词（必须修改后才能生成）：</span>
          {blockHits.map(h => (
            <span key={h.word} style={chipStyle('#fff', '#fecaca', '#b91c1c')} title={categoryLabel(h.category)}>
              {h.word}
            </span>
          ))}
        </div>
      )}
      {warnHits.length > 0 && (
        <div style={rowStyle('#fefce8', '#fde68a', '#a16207')}>
          <span style={{ fontWeight: 700 }}>⚠️ 敏感词（可能限流，建议换说法）：</span>
          {warnHits.map(h => (
            <span key={h.word} style={chipStyle('#fff', '#fde68a', '#a16207')} title={categoryLabel(h.category)}>
              {h.word}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function rowStyle(bg: string, border: string, color: string): React.CSSProperties {
  return {
    display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6,
    padding: '6px 10px', borderRadius: 8,
    background: bg, border: `1px solid ${border}`, color,
    fontSize: 12, lineHeight: 1.5,
  };
}

function chipStyle(bg: string, border: string, color: string): React.CSSProperties {
  return {
    display: 'inline-block',
    padding: '1px 8px', borderRadius: 999,
    background: bg, border: `1px solid ${border}`, color,
    fontSize: 11, fontWeight: 600,
  };
}

function pillStyle(color: string, bg: string): React.CSSProperties {
  return {
    padding: '2px 8px', borderRadius: 999,
    background: bg, color, fontWeight: 700,
    cursor: 'help',
  };
}
