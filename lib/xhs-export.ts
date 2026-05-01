import { promises as fs } from 'fs';
import path from 'path';
import { PostData } from './types';
import { renderCard } from './renderer';

export async function exportPost(
  post: PostData,
  baseUrl: string,
): Promise<{ outputDir: string; fileCount: number }> {
  const xhsDir = process.env.XHS_POSTS_DIR;
  if (!xhsDir) throw new Error('XHS_POSTS_DIR not set in .env.local');

  const outputDir = path.join(xhsDir, post.id);
  await fs.mkdir(outputDir, { recursive: true });

  // Render each card
  for (let i = 0; i < post.cards.length; i++) {
    const buf = await renderCard(baseUrl, post.id, i);
    const filename = i === 0 ? 'cover.png' : `page-${i}.png`;
    await fs.writeFile(path.join(outputDir, filename), buf);
  }

  // Write text files in parallel
  const textWrites: Promise<void>[] = [];
  if (post.body) {
    textWrites.push(fs.writeFile(path.join(outputDir, 'body.txt'), post.body, 'utf-8'));
  }
  if (post.tags && post.tags.length > 0) {
    textWrites.push(fs.writeFile(path.join(outputDir, 'tags.txt'), post.tags.join(' '), 'utf-8'));
  }
  if (post.info) {
    textWrites.push(fs.writeFile(path.join(outputDir, 'info.txt'), post.info, 'utf-8'));
  }

  // AIGC 合规提醒（始终写一份发布清单到 publish-checklist.txt）
  const aigcLine = post.aigcLabeled
    ? '✅ 本稿件已勾选 AIGC 合成标识，可直接发布（发布页再次确认勾选状态）'
    : '⚠️ 本稿件尚未勾选 AIGC 合成标识 —— 发布到小红书时请务必开启「内容含 AI 生成/合成」选项，否则可能被平台降权';
  const checklistLines = [
    `发布清单（${post.id} - ${post.title}）`,
    '',
    aigcLine,
    '',
    '发布后 0-30 分钟：用主号/小号问 1-2 个真问题引出对话（不要"沙发"）',
    '发布后 0-2 小时：所有评论必须回，回评尽量带 1 个反问',
    '建议发布时段：中午 12:00-13:30 或 晚 20:00-23:00',
    '',
    post.skeleton ? `使用骨架：${post.skeleton}` : '',
    post.critic ? `去 AI 味评分：${post.critic.totalScore}/100` : '',
  ].filter(Boolean);
  textWrites.push(fs.writeFile(path.join(outputDir, 'publish-checklist.txt'), checklistLines.join('\n'), 'utf-8'));

  await Promise.all(textWrites);

  return {
    outputDir,
    fileCount: post.cards.length + textWrites.length,
  };
}
