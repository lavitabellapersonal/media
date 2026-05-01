import { CardType } from './types';
import { BRAND } from './templates';

export interface FieldInfo {
  path: string;
  multiline: boolean;
  arrayKey?: string; // e.g. 'items', 'paragraphs', 'steps'
  arrayIndex?: number;
}

// Texts to exclude from matching (brand constants, numbers, etc.)
const EXCLUDED_TEXTS = new Set([
  BRAND.name, BRAND.handle, BRAND.slogan, BRAND.footer,
  `${BRAND.slogan} ⚡`,
]);

function isExcluded(text: string): boolean {
  if (EXCLUDED_TEXTS.has(text)) return true;
  // Exclude pure numbers (list indices like "1", "2", etc.)
  if (/^\d+$/.test(text.trim())) return true;
  // Exclude very short generic text
  if (text.trim().length === 0) return true;
  return false;
}

/**
 * Build a map from text content to field path for a given card type and data.
 * Returns entries ordered by field definition order (for disambiguation).
 */
export function buildFieldMap(
  cardType: CardType,
  data: Record<string, unknown>,
): FieldInfo[] {
  const entries: FieldInfo[] = [];

  const add = (text: unknown, info: FieldInfo) => {
    if (typeof text === 'string' && text.trim() && !isExcluded(text.trim())) {
      entries.push({ ...info });
    }
  };

  switch (cardType) {
    case 'cover': {
      add(data.badge, { path: 'badge', multiline: false });
      add(data.titleMain, { path: 'titleMain', multiline: false });
      add(data.titleAccent, { path: 'titleAccent', multiline: false });
      add(data.subtitle, { path: 'subtitle', multiline: false });
      break;
    }
    case 'list': {
      add(data.title, { path: 'title', multiline: false });
      const items = (data.items || []) as Array<{ title: string; desc: string }>;
      items.forEach((item, i) => {
        add(item.title, { path: `items.${i}.title`, multiline: false, arrayKey: 'items', arrayIndex: i });
        add(item.desc, { path: `items.${i}.desc`, multiline: false, arrayKey: 'items', arrayIndex: i });
      });
      break;
    }
    case 'content': {
      add(data.title, { path: 'title', multiline: false });
      const paragraphs = (data.paragraphs || []) as string[];
      paragraphs.forEach((p, i) => {
        add(p, { path: `paragraphs.${i}`, multiline: true, arrayKey: 'paragraphs', arrayIndex: i });
      });
      break;
    }
    case 'comparison': {
      add(data.title, { path: 'title', multiline: false });
      add(data.sceneName, { path: 'sceneName', multiline: false });
      add(data.beforeLabel, { path: 'beforeLabel', multiline: false });
      add(data.beforeText, { path: 'beforeText', multiline: true });
      add(data.afterLabel, { path: 'afterLabel', multiline: false });
      add(data.afterText, { path: 'afterText', multiline: true });
      break;
    }
    case 'cta': {
      add(data.title, { path: 'title', multiline: false });
      add(data.subtitle, { path: 'subtitle', multiline: false });
      const steps = (data.steps || []) as Array<{ emoji: string; title: string; desc: string }>;
      steps.forEach((step, i) => {
        add(step.emoji, { path: `steps.${i}.emoji`, multiline: false, arrayKey: 'steps', arrayIndex: i });
        add(step.title, { path: `steps.${i}.title`, multiline: false, arrayKey: 'steps', arrayIndex: i });
        add(step.desc, { path: `steps.${i}.desc`, multiline: false, arrayKey: 'steps', arrayIndex: i });
      });
      add(data.nextPreview, { path: 'nextPreview', multiline: false });
      break;
    }
  }

  return entries;
}

/**
 * Get the text value for a field info entry from card data.
 */
export function getFieldText(data: Record<string, unknown>, path: string): string {
  const parts = path.split('.');
  let current: unknown = data;
  for (const part of parts) {
    if (current == null) return '';
    if (Array.isArray(current)) {
      current = current[parseInt(part, 10)];
    } else if (typeof current === 'object') {
      current = (current as Record<string, unknown>)[part];
    } else {
      return '';
    }
  }
  return typeof current === 'string' ? current : '';
}

/**
 * Set a nested field value in card data (immutable — returns new object).
 */
export function setNestedField(
  data: Record<string, unknown>,
  path: string,
  value: unknown,
): Record<string, unknown> {
  const parts = path.split('.');
  if (parts.length === 1) {
    return { ...data, [parts[0]]: value };
  }

  const [head, ...rest] = parts;
  const child = data[head];

  if (Array.isArray(child)) {
    const idx = parseInt(rest[0], 10);
    const newArr = [...child];
    if (rest.length === 1) {
      newArr[idx] = value;
    } else {
      // nested object in array, e.g. items.0.title
      newArr[idx] = setNestedField(
        { ...(newArr[idx] as Record<string, unknown>) },
        rest.slice(1).join('.'),
        value,
      );
    }
    return { ...data, [head]: newArr };
  }

  if (typeof child === 'object' && child !== null) {
    return {
      ...data,
      [head]: setNestedField(
        { ...(child as Record<string, unknown>) },
        rest.join('.'),
        value,
      ),
    };
  }

  return { ...data, [parts[0]]: value };
}
