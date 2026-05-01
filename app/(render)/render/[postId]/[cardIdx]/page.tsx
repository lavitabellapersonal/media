// Puppeteer 截图目标页：1080×1440 渲染单张卡片，不含任何装饰
// 直接走 Prisma（server component），不经过 tRPC
import { prisma } from '@/src/server/db';
import type { CardData, ThemeId } from '@/lib/types';
import CardRenderer from '@/components/templates/CardRenderer';

export const dynamic = 'force-dynamic';

export default async function RenderCardPage({
  params,
}: {
  params: Promise<{ postId: string; cardIdx: string }>;
}) {
  const { postId, cardIdx } = await params;
  const idx = parseInt(cardIdx, 10);
  const post = await prisma.post.findUnique({ where: { id: postId } });
  if (!post) return <div style={{ padding: 20, color: '#dc2626' }}>post 不存在</div>;

  const cards = Array.isArray(post.cards) ? (post.cards as unknown as CardData[]) : [];
  const card = cards[idx];
  if (!card) return <div style={{ padding: 20, color: '#dc2626' }}>card index 越界</div>;

  return (
    <div style={{ margin: 0, padding: 0 }}>
      <CardRenderer card={card} theme={post.theme as ThemeId} />
    </div>
  );
}
