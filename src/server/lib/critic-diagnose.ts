// Day 4: 互动诊断 critic —— 产出 diffSuggestions，让用户逐条 accept/dismiss
import { callResponsesAPI, MODEL_CRITIC, REASONING_EFFORT_CRITIC } from '@/lib/ai';

const CRITIC_DIFF_PROMPT = `你是小红书内容医生。给一篇已生成的笔记（title + body + tags），
产出**最多 5 条具体可执行的改写建议**，每条都形如 diff（改前 / 改后 / 理由），
用户会逐条决定接受或忽略。

## 评判维度（按重要性排序）
1. 违禁词 / AI 八股 / 机械连接词（"首先 / 其次 / 综上" 这类）
2. 4 锚点命中（具体时间 / 数字 / 品牌-地点 / 翻车自嘲）
3. 句式多样度（是否有 ≤8 字短句作为节奏锚点）
4. 第一句是否直给冲突/结论（禁止"在这个 XX 时代""随着 XX 的发展"）
5. 结尾是否有具体提问引发评论（禁止"希望对你有帮助"）
6. 骨架是否清晰（HPSS-I / List / Anti-Tutorial / Case-Study）

## 严格要求
- before 必须是原文里**一字不差存在**的文本片段（供前端 replace 用）
- before 20-120 字；after 20-120 字
- 每条建议只改 1-2 句，不要整段改写
- severity: "must"（违反硬规，必改）/ "nice-to-have"（优化建议）
- reason 30-80 字，具体说明改进点

## 输出（严格 JSON，不要 markdown）
{
  "totalScore": 0-100,
  "diffSuggestions": [
    {
      "id": "s1",
      "anchor": "body",
      "before": "原文片段",
      "after": "改进后",
      "reason": "因为 XX 违反去 AI 味铁律 / 缺细节 / 没钩子",
      "severity": "must" | "nice-to-have"
    }
  ]
}

如果笔记已经很好，diffSuggestions 可以为空数组，但必须返回 totalScore。`;

export interface DiffSuggestion {
  id: string;
  anchor: 'title' | 'body' | 'tag' | string;
  before: string;
  after: string;
  reason: string;
  severity: 'must' | 'nice-to-have';
}

export interface CriticDiagnoseResult {
  totalScore: number;
  diffSuggestions: DiffSuggestion[];
}

export async function criticDiagnose(note: {
  title: string;
  body: string;
  tags: string[];
}): Promise<CriticDiagnoseResult> {
  const payload = `【标题】${note.title}

【正文】
${note.body}

【标签】${note.tags.join(' ')}`;

  const text = await callResponsesAPI(CRITIC_DIFF_PROMPT, payload, {
    model: MODEL_CRITIC,
    effort: REASONING_EFFORT_CRITIC,
  });

  let jsonStr = text.trim();
  const m = jsonStr.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (m) jsonStr = m[1].trim();
  if (!jsonStr.startsWith('{')) {
    const b = jsonStr.match(/\{[\s\S]*\}/);
    if (b) jsonStr = b[0];
  }

  const parsed = JSON.parse(jsonStr) as {
    totalScore?: number;
    diffSuggestions?: Array<Partial<DiffSuggestion>>;
  };

  const suggestions: DiffSuggestion[] = (parsed.diffSuggestions || [])
    .filter(s => s.before && s.after)
    .map((s, i) => ({
      id: s.id || `s${i + 1}`,
      anchor: (s.anchor as string) || 'body',
      before: String(s.before),
      after: String(s.after),
      reason: String(s.reason || ''),
      severity: (s.severity === 'must' ? 'must' : 'nice-to-have') as DiffSuggestion['severity'],
    }))
    .slice(0, 5);

  return {
    totalScore: typeof parsed.totalScore === 'number' ? Math.max(0, Math.min(100, parsed.totalScore)) : 0,
    diffSuggestions: suggestions,
  };
}
