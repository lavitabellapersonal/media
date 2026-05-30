// 验证 rev1.2 激进降本(generatePost LLM 调用 ~14→~4)后,正文质量是否仍达标。
// 跑几篇真稿 · 打印 critic 分 + retries + 正文,人肉判断质量没掉。
//
// 用法:
//   npx tsx -r dotenv/config scripts/verify-generate-quality.ts
//
// 说明:
//   - generateFromTopic 是 agent 写稿真正走的入口(write.ts 也用它)· getBannedDict 不依赖 DB
//   - 会真打 GigaCoder gpt-5.5(每篇 ~主生成1 + critic 1,触发重写则更多)· 偶发 503 重跑即可
import { generateFromTopic } from '../lib/ai';
import type { ThemeId } from '../lib/types';

const CASES: Array<{ topic: string; theme: ThemeId }> = [
  { topic: '普通人用 AI 一周省下 10 小时的 3 个方法', theme: 'ins-clean' as ThemeId },
  { topic: 'Excel 配合 AI 偷懒的 5 个骚操作', theme: 'kraft-paper' as ThemeId },
];

async function main() {
  console.log('🔬 降本后正文质量抽查 · 期望:critic 分达标(≥80 过线)· 正文不空洞/无明显 AI 味\n');
  for (const { topic, theme } of CASES) {
    const t0 = Date.now();
    console.log('='.repeat(64));
    console.log(`📝 ${topic}\n   theme=${theme}`);
    try {
      const r = await generateFromTopic(topic, theme, 5);
      const secs = ((Date.now() - t0) / 1000).toFixed(1);
      console.log(`⏱ ${secs}s · retries=${r.retries}`);
      if (r.critic) {
        console.log('📊 critic:', JSON.stringify(r.critic).slice(0, 500));
      } else {
        console.log('📊 critic: (未启用)');
      }
      // 不依赖字段名 · 直接 dump 结果前段供人眼判断正文质量
      console.log('📄 结果(前 700 字):');
      console.log(JSON.stringify(r).slice(0, 700));
    } catch (e) {
      console.error('❌ 生成失败:', (e as Error).message);
    }
    console.log('');
  }
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
