// 从 AI 回复文本里解析 Brief
// 格式（由 TOPIC_STRATEGIST_PROMPT 强约束）：
//   📋 内容大纲
//   ---
//   选题：[...]
//   角度：[...]
//   要点：
//   - ...
//   受众：[...]
//   风格：[...]
//   ---

export interface ParsedBrief {
  topic: string;
  angle: string;
  points: string[];
  audience: string;
  style: string;
}

export function parseBriefFromText(text: string): ParsedBrief | null {
  const briefMatch = text.match(/📋\s*内容大纲[\s\S]*?---\s*([\s\S]*?)\s*---/);
  if (!briefMatch) return null;

  const block = briefMatch[1];
  const topicMatch = block.match(/选题[：:]\s*(.+)/);
  const angleMatch = block.match(/角度[：:]\s*(.+)/);
  const audienceMatch = block.match(/受众[：:]\s*(.+)/);
  const styleMatch = block.match(/风格[：:]\s*(.+)/);

  const pointsMatch = block.match(/要点[：:][\s\S]*?((?:\s*-\s*.+)+)/);
  const points = pointsMatch
    ? pointsMatch[1].split('\n').map(l => l.replace(/^\s*-\s*/, '').trim()).filter(Boolean)
    : [];

  if (!topicMatch) return null;

  return {
    topic: topicMatch[1].trim(),
    angle: angleMatch?.[1]?.trim() || '',
    points,
    audience: audienceMatch?.[1]?.trim() || '',
    style: styleMatch?.[1]?.trim() || '',
  };
}
