// 生成新的 post id（兼容 v0.1 post-XX 格式）
import { prisma } from '../db';

export async function nextPostId(): Promise<string> {
  // 取所有 post-NN 里 N 的最大值 + 1
  const all = await prisma.post.findMany({
    where: { id: { startsWith: 'post-' } },
    select: { id: true },
  });
  let max = 0;
  for (const { id } of all) {
    const m = id.match(/^post-(\d+)$/);
    if (m) {
      const n = parseInt(m[1], 10);
      if (!Number.isNaN(n) && n > max) max = n;
    }
  }
  return `post-${max + 1}`;
}
