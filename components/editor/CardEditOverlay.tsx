'use client';

import { useRef, useState, useCallback, useEffect } from 'react';
import { CardData, ThemeId } from '@/lib/types';
import { buildFieldMap, getFieldText, FieldInfo } from '@/lib/field-map';
import CardRenderer from '@/components/templates/CardRenderer';

interface EditState {
  fieldInfo: FieldInfo;
  value: string;
  rect: { top: number; left: number; width: number; height: number };
}

interface Props {
  card: CardData;
  theme: ThemeId;
  onFieldChange: (path: string, value: string) => void;
  onAddItem: (arrayKey: string, index: number) => void;
  onRemoveItem: (arrayKey: string, index: number) => void;
}

// Scale factor for the card preview (1080 → 360)
const SCALE = 1 / 3;

export default function CardEditOverlay({
  card,
  theme,
  onFieldChange,
  onAddItem,
  onRemoveItem,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [editing, setEditing] = useState<EditState | null>(null);
  const [hoverArrayKey, setHoverArrayKey] = useState<string | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | HTMLInputElement>(null);

  // Focus input when editing starts
  useEffect(() => {
    if (editing && inputRef.current) {
      inputRef.current.focus();
      // Select all text
      inputRef.current.select();
    }
  }, [editing]);

  // Find which field was clicked by matching text content
  const findFieldAtClick = useCallback(
    (target: HTMLElement): { fieldInfo: FieldInfo; element: HTMLElement } | null => {
      const fieldMap = buildFieldMap(card.type, card.data as Record<string, unknown>);
      if (fieldMap.length === 0) return null;

      // Walk up from click target to find a text-containing element
      let el: HTMLElement | null = target;
      const cardContainer = containerRef.current?.querySelector('[data-card-root]');
      if (!cardContainer) return null;

      while (el && el !== cardContainer) {
        const text = el.textContent?.trim();
        if (text) {
          // Try to match against field map entries
          // First try exact match
          for (const info of fieldMap) {
            const fieldText = getFieldText(
              card.data as Record<string, unknown>,
              info.path,
            );
            if (fieldText && text === fieldText.trim()) {
              return { fieldInfo: info, element: el };
            }
          }
          // Try "contains" match — the element text might include child texts
          // Use innerText of the direct element (not children) to be more precise
          const directText = getDirectTextContent(el);
          if (directText) {
            for (const info of fieldMap) {
              const fieldText = getFieldText(
                card.data as Record<string, unknown>,
                info.path,
              );
              if (fieldText && directText.trim() === fieldText.trim()) {
                return { fieldInfo: info, element: el };
              }
            }
          }
        }
        el = el.parentElement;
      }

      // Fallback: find the closest field by checking if the text starts with or contains field value
      el = target;
      while (el && el !== cardContainer) {
        const text = el.textContent?.trim();
        if (text && text.length > 1) {
          for (const info of fieldMap) {
            const fieldText = getFieldText(
              card.data as Record<string, unknown>,
              info.path,
            );
            if (fieldText && fieldText.length > 1 && text.includes(fieldText.trim())) {
              return { fieldInfo: info, element: el };
            }
          }
        }
        el = el.parentElement;
      }

      return null;
    },
    [card],
  );

  const handleClick = useCallback(
    (e: React.MouseEvent) => {
      // Don't handle clicks on control buttons
      if ((e.target as HTMLElement).closest('[data-overlay-control]')) return;
      // If already editing, don't process (let blur handler finish)
      if (editing) return;

      const target = e.target as HTMLElement;
      const result = findFieldAtClick(target);
      if (!result) return;

      const { fieldInfo, element } = result;
      const containerRect = containerRef.current!.getBoundingClientRect();
      const elRect = element.getBoundingClientRect();

      // Calculate position relative to the container (already scaled)
      const rect = {
        top: elRect.top - containerRect.top,
        left: elRect.left - containerRect.left,
        width: elRect.width,
        height: elRect.height,
      };

      const currentValue = getFieldText(
        card.data as Record<string, unknown>,
        fieldInfo.path,
      );

      setEditing({ fieldInfo, value: currentValue, rect });
    },
    [card, editing, findFieldAtClick],
  );

  const handleEditDone = useCallback(() => {
    if (!editing) return;
    const trimmed = editing.value;
    const currentValue = getFieldText(
      card.data as Record<string, unknown>,
      editing.fieldInfo.path,
    );
    if (trimmed !== currentValue) {
      onFieldChange(editing.fieldInfo.path, trimmed);
    }
    setEditing(null);
  }, [editing, card, onFieldChange]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Escape') {
        setEditing(null);
        return;
      }
      if (e.key === 'Enter' && !editing?.fieldInfo.multiline) {
        e.preventDefault();
        handleEditDone();
      }
    },
    [editing, handleEditDone],
  );

  // Determine which array keys exist in this card
  const arrayKeys = getArrayKeys(card.type);

  return (
    <div
      ref={containerRef}
      style={{
        position: 'relative',
        width: 360,
        height: 480,
        cursor: 'text',
      }}
      onClick={handleClick}
    >
      {/* Card rendering at scale */}
      <div
        data-card-root
        style={{
          width: 1080,
          height: 1440,
          transform: `scale(${SCALE})`,
          transformOrigin: 'top left',
          pointerEvents: 'auto',
        }}
      >
        <CardRenderer card={card} theme={theme} />
      </div>

      {/* Floating editor */}
      {editing && (
        <div
          style={{
            position: 'absolute',
            top: Math.max(0, Math.min(editing.rect.top - 2, 480 - 40)),
            left: Math.max(0, editing.rect.left - 2),
            width: Math.min(Math.max(editing.rect.width + 4, 120), 360 - Math.max(0, editing.rect.left - 2)),
            zIndex: 100,
          }}
        >
          {editing.fieldInfo.multiline ? (
            <textarea
              ref={inputRef as React.RefObject<HTMLTextAreaElement>}
              value={editing.value}
              onChange={(e) =>
                setEditing((prev) => (prev ? { ...prev, value: e.target.value } : null))
              }
              onBlur={handleEditDone}
              onKeyDown={handleKeyDown}
              style={{
                width: '100%',
                minHeight: Math.max(editing.rect.height + 4, 60),
                maxHeight: 200,
                padding: '4px 6px',
                fontSize: 12,
                fontFamily: '"PingFang SC", sans-serif',
                border: '2px solid #a34d25',
                borderRadius: 4,
                outline: 'none',
                background: '#fff',
                color: '#1d1916',
                resize: 'vertical',
                boxShadow: '0 2px 12px rgba(0,0,0,0.15)',
                lineHeight: 1.5,
              }}
            />
          ) : (
            <input
              ref={inputRef as React.RefObject<HTMLInputElement>}
              value={editing.value}
              onChange={(e) =>
                setEditing((prev) => (prev ? { ...prev, value: e.target.value } : null))
              }
              onBlur={handleEditDone}
              onKeyDown={handleKeyDown}
              style={{
                width: '100%',
                height: Math.max(editing.rect.height + 4, 28),
                padding: '2px 6px',
                fontSize: 12,
                fontFamily: '"PingFang SC", sans-serif',
                border: '2px solid #a34d25',
                borderRadius: 4,
                outline: 'none',
                background: '#fff',
                color: '#1d1916',
                boxShadow: '0 2px 12px rgba(0,0,0,0.15)',
              }}
            />
          )}
        </div>
      )}

      {/* Add/remove item controls — shown when not editing */}
      {!editing && arrayKeys.map((key) => {
        const arr = (card.data as Record<string, unknown>)[key];
        if (!Array.isArray(arr) || arr.length === 0) return null;

        return (
          <div
            key={key}
            data-overlay-control
            style={{
              position: 'absolute',
              bottom: 4,
              right: 4,
              display: 'flex',
              gap: 4,
              zIndex: 50,
            }}
          >
            <button
              onClick={(e) => {
                e.stopPropagation();
                onAddItem(key, arr.length);
              }}
              style={{
                width: 24,
                height: 24,
                borderRadius: '50%',
                border: '1px solid #ccc',
                background: '#fff',
                cursor: 'pointer',
                fontSize: 14,
                fontWeight: 700,
                color: '#a34d25',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 1px 4px rgba(0,0,0,0.1)',
              }}
              title={`添加${key === 'items' ? '列表项' : key === 'paragraphs' ? '段落' : '步骤'}`}
            >
              +
            </button>
            {arr.length > 1 && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onRemoveItem(key, arr.length - 1);
                }}
                style={{
                  width: 24,
                  height: 24,
                  borderRadius: '50%',
                  border: '1px solid #ccc',
                  background: '#fff',
                  cursor: 'pointer',
                  fontSize: 14,
                  fontWeight: 700,
                  color: '#dc2626',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 1px 4px rgba(0,0,0,0.1)',
                }}
                title={`删除最后一个${key === 'items' ? '列表项' : key === 'paragraphs' ? '段落' : '步骤'}`}
              >
                −
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}

/** Get the direct text content of an element, excluding child elements. */
function getDirectTextContent(el: HTMLElement): string {
  let text = '';
  for (const node of el.childNodes) {
    if (node.nodeType === Node.TEXT_NODE) {
      text += node.textContent || '';
    }
  }
  return text.trim();
}

/** Get array field keys for a card type. */
function getArrayKeys(cardType: string): string[] {
  switch (cardType) {
    case 'list':
      return ['items'];
    case 'content':
      return ['paragraphs'];
    case 'cta':
      return ['steps'];
    default:
      return [];
  }
}
