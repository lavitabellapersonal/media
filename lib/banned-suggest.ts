// 违禁词替换建议生成 · LLM 帮忙出更合规的替换词
//
// 使用场景:
//   1. agent tool detectBannedInPost 调一次拿建议
//   2. tRPC getBodyQualityHits 同样调
//
// 设计:一次 LLM 调用给所有违禁词出建议(避免 N+1)
//      失败时 fallback 到经验规则(常见词的硬编码替换)

import { chatJSON } from './llm-chat';

/** 常见违禁词的经验硬替换(LLM 失败时兜底) */
const FALLBACK_REPLACE: Record<string, string> = {
  最佳: '不错',
  最好: '挺好',
  最高: '比较高',
  最低: '比较低',
  最大: '比较大',
  最小: '比较小',
  最强: '挺强',
  最先进: '比较新',
  第一: '不错的选择',
  首个: '早期的',
  首选: '常用',
  唯一: '比较独特',
  顶级: '挺高的',
  顶尖: '挺好的',
  '100%': '基本上',
  绝对: '通常',
  万能: '多用途',
  永久: '长期',
  神级: '挺厉害',
  天花板: '上限',
  '一流': '不错',
  '无敌': '挺强',
  '全网最低': '价格不错',
  '全网最便宜': '价格不错',
  '全网最火': '挺火的',
  '全网最好': '挺好的',
  治疗: '改善',
  治愈: '调理',
  根治: '深度改善',
  特效: '挺有效',
  疗效: '效果',
  抗癌: '辅助调理',
  消炎: '舒缓',
  杀菌: '清洁',
  去除: '减少',
  彻底: '比较深入',
  包治: '调理',
  预防: '日常护理',
  药用: '日常',
  药效: '作用',
  包赚: '可能有收益',
  稳赚: '通常有收益',
  暴富: '增加收入',
  秒赚: '快速收益',
  躺赚: '被动收益',
  保本: '相对稳定',
  零风险: '风险较低',
  翻倍收益: '收益不错',
  // 2026-05-20 v9 P0.4 · AI 八股黑话(category=ai_jargon)硬替换 · LLM 失败时兜底
  赋能: '帮',
  沉淀: '攒下',
  闭环: '跑通',
  抓手: '切入口',
  心智: '认知',
  颗粒度: '细节',
  对齐: '说清楚',
  拉齐: '同步',
  复用: '反复用',
  打法: '方式',
  底层逻辑: '本质',
  方法论: '套路',
  生态位: '位置',
  链路: '流程',
  耦合: '搅一起',
  解耦: '拆开',
  纵深: '更深一步',
  // 2026-05-20 v9 P0.4 · 机械过渡词(category=transition)硬替换 · 不影响表意
  首先: '一上来',
  其次: '然后',
  再者: '接着',
  综上所述: '一句话总结',
  总而言之: '说白了',
  此外: '另外',
  值得注意的是: '提一下',
  不难看出: '能看出',
  由此可见: '所以',
  众所周知: '大家都知道',
  总的来说: '整体看',
  总之: '反正',
};

/**
 * 给一组违禁词生成替换建议
 * @param words   命中的违禁词列表(去重)
 * @param title   post 标题(给 LLM 上下文用)
 * @param body    post 正文(给 LLM 上下文用)
 * @returns { word: replacement } 映射
 */
export async function suggestBannedReplacements(
  words: string[],
  title: string,
  body: string,
): Promise<Record<string, string>> {
  if (words.length === 0) return {};

  // 去重
  const unique = Array.from(new Set(words));

  // 先 fallback 兜底,LLM 成功就覆盖
  const result: Record<string, string> = {};
  for (const w of unique) {
    if (FALLBACK_REPLACE[w]) result[w] = FALLBACK_REPLACE[w];
  }

  try {
    const llmPrompt = `你是小红书内容编辑,要把笔记里的违禁词替换成更地道、保留语义的小红书风格表达。

笔记标题: ${title.slice(0, 60)}
正文摘要: ${body.slice(0, 400)}

需要替换的违禁词列表(都是小红书广告法 / 平台规则禁用词):
${unique.map((w, i) => `${i + 1}. ${w}`).join('\n')}

输出严格 JSON(每个词给一个 2-6 字的替换):
{
  "replacements": {
    "${unique[0] ?? '示例词'}": "替换后表达",
    ...
  }
}

替换原则:
1. 保留语义(用户看了知道在说什么)
2. 口语化,像同事说话的感觉(不要"经测试效果显著"这种)
3. 短(2-6 字),避免太长破坏行文
4. 不能换成另一个违禁词(如"最好" → "最棒"也是违禁)
5. 如果某个词实在不好替换,用"挺/比较/通常/一般"等弱化副词

⚠️ 输出严格 JSON,不要 markdown 代码块包裹。`;

    const llmResult = await chatJSON<{ replacements: Record<string, string> }>({
      system: '你是小红书内容编辑,精通广告法,擅长把违禁表达改成合规口语化表达。输出严格 JSON。',
      user: llmPrompt,
      maxTokens: 1500,
    });

    if (llmResult.replacements && typeof llmResult.replacements === 'object') {
      for (const [w, r] of Object.entries(llmResult.replacements)) {
        if (typeof r === 'string' && r.trim() && r.length <= 20) {
          result[w] = r.trim();
        }
      }
    }
  } catch (e) {
    // LLM 调用失败时不抛错,保留 fallback
    // eslint-disable-next-line no-console
    console.error('[banned-suggest] LLM fallback to hardcoded replacements:', e);
  }

  // 兜底:某些没有 fallback 也没 LLM 回复的词,给个通用"较弱化"
  for (const w of unique) {
    if (!result[w]) result[w] = '挺' + (w.length === 1 ? w : '不错');
  }

  return result;
}
