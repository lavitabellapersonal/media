import { CardType } from './types';

// Realistic sample data for template preview thumbnails
export const SAMPLE_CARD_DATA: Record<CardType, Record<string, unknown>> = {
  cover: {
    badge: '干货合集',
    titleMain: '5个免费AI工具',
    titleAccent: '效率翻10倍',
    subtitle: '新手必看指南',
  },
  list: {
    title: '5个必装AI工具',
    items: [
      { title: 'ChatGPT', desc: '最强对话AI，写文案必备' },
      { title: 'Midjourney', desc: 'AI绘图神器，封面一键生成' },
      { title: 'Claude', desc: '长文处理王者，分析文档超强' },
      { title: 'Gamma', desc: 'AI做PPT，10分钟搞定汇报' },
    ],
  },
  content: {
    title: '为什么AI写的文案没人看？',
    paragraphs: [
      '很多人用AI写文案，发出去却0互动。问题不在AI，在于你的提示词太敷衍。',
      'AI不是你肚子里的蛔虫，你不说清楚，它就按自己的套路来。',
      '记住：好的提示词 = 角色 + 背景 + 任务 + 格式 + 示例',
    ],
  },
  comparison: {
    title: '场景 · 探店文案',
    sceneName: '探店',
    beforeLabel: 'BEFORE',
    beforeText: '姐妹们！今天发现一家超好吃的面馆！\n首先面条Q弹有嚼劲，其次汤底浓郁鲜美。',
    afterLabel: 'AFTER',
    afterText: '加班到十点，路过楼下那家面馆。\n鬼使神差点了碗牛肉面。\n汤是熬骨头的香，不是味精冲的假香。',
  },
  cta: {
    title: '下次再加班',
    subtitle: '不如让 AI 干一半',
    steps: [
      { emoji: '👆', title: '关注 @奇哥讲AI', desc: '职场人的 AI 提效笔记' },
      { emoji: '📌', title: '把这篇存着', desc: '周报前翻出来对照' },
      { emoji: '💬', title: '评论区见', desc: '你那边卡得最狠的是啥场景' },
    ],
    nextPreview: '下期：Excel + AI 提效',
  },
};
