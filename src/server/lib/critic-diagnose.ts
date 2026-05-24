// Day 4: 互动诊断 critic —— 产出 diffSuggestions，让用户逐条 accept/dismiss
import { callResponsesAPI, MODEL_CRITIC, REASONING_EFFORT_CRITIC } from '@/lib/ai';

const CRITIC_DIFF_PROMPT = `你是小红书内容医生。给一篇已生成的笔记（title + body + tags），
产出**最多 6 条具体可执行的改写建议**，每条都形如 diff（改前 / 改后 / 理由），
用户会逐条决定接受或忽略。

## 评判维度（按重要性排序）
1. 违禁词 / AI 八股 / 机械连接词（"首先 / 其次 / 综上" 这类）
2. 真实感细节命中(具体时间 / 数字 / 品牌-地点 / 翻车自嘲 / 口语化语气词 · 有 3 个以上即可,不强求 5 个全有)
3. 句长波动(应有 ≤8 字短句做节奏锚点 · 也允许长句)
4. 第一句是否直给冲突/结论（禁止"在这个 XX 时代""随着 XX 的发展"）
5. 结尾自然互动感(禁止"希望对你有帮助" · 多样化:问题/转发/连载/收藏/自然收尾 都可以)
6. 骨架是否清晰（HPSS-I / List / Anti-Tutorial / Case-Study）

## 🆕 2026-05-20 v10 · AI 味 6 大症状专项检测(命中 = severity='must' diff · 同症状最多 1 条)

1. **句式模板化**
   命中:连续两段以上用「试了 N 次,第 X 版才...」「这里有 3 个坑」「反着来」「我现在反着来」固定三段式
   diff 方向:用不规则节奏改写 · 不要套路化

2. **场景锚点固定**
   命中:出现「上周二/上周三 + 公司工位 + 联想笔记本 + 午饭前后」v9 高频组合
   下方会给你「最近 5 篇开头摘要」对比 · 同组合 ≥ 2 篇命中
   diff 方向:换具体时间 OR 地点 OR 工具(任一改掉即可)

3. **开头单一**
   命中:本篇 + 最近 3 篇都用「反差吐槽」或「痛点疑问」模式
   diff 方向:换其他模式(数字钩子 / 直接动作 / 共鸣金句 / 场景叙事)

4. **列表过度形式化**
   命中:出现「3 件事」「4 栏」「5 步」工整切分 · 每条字数差异 < 30%
   diff 方向:打散成不等长清单 · 或合并成叙事段

5. **结尾钩子单一**
   命中:「你那边...?评论区聊」或「你那种感觉懂吗?」这类 v9 高频模板
   diff 方向:换转发型/收藏型/关注型钩子 · 或自然收尾

6. **Prompt 硬塞**
   命中:正文里突然出现引号包裹的完整 Prompt 文案(看起来像粘贴进来)
   diff 方向:把 Prompt 拆成口语化解释 + 提核心 1-2 句

## 严格要求
- before 必须是原文里**一字不差存在**的文本片段（供前端 replace 用）
- before 20-120 字；after 20-120 字
- 每条建议只改 1-2 句，不要整段改写
- severity: "must"（违反硬规 / 命中 6 大症状,必改）/ "nice-to-have"（优化建议）
- reason 30-80 字 · 命中 6 大症状之一时,reason 必须明确标「症状 N: XXX」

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
  /// 2026-05-16 v1:近 5 篇 published 的 body 前 150 字
  /// LLM 用它评判第 7 维度「跟历史多样性」
  recentOpenings?: string[];
}): Promise<CriticDiagnoseResult> {
  const recentSection = note.recentOpenings && note.recentOpenings.length > 0
    ? `\n\n【账号历史已发开头 ${note.recentOpenings.length} 篇 · 评第 7 维度多样性时参考】\n${note.recentOpenings.map((s, i) => `${i + 1}. ${s.slice(0, 100)}${s.length > 100 ? '…' : ''}`).join('\n')}`
    : '';

  const payload = `【标题】${note.title}

【正文】
${note.body}

【标签】${note.tags.join(' ')}${recentSection}`;

  const text = await callResponsesAPI(CRITIC_DIFF_PROMPT, payload, {
    model: MODEL_CRITIC,
    effort: REASONING_EFFORT_CRITIC,
    temperature: 0.3,  // 2026-05-16:critic 输出要稳,不跟主生成 0.85 同温度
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
