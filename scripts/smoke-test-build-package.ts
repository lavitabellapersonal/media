// 烟雾测试 · buildPackage 验证 publish.md / body-with-tags.txt 生成
// 用法:npx tsx scripts/smoke-test-build-package.ts [postId]
import { buildPackage } from '../lib/publish/build-package';
import { PrismaClient } from '@prisma/client';

async function main() {
  const prisma = new PrismaClient();
  const postId = process.argv[2] || 'post-44';
  const post = await prisma.post.findUnique({ where: { id: postId } });
  if (!post) {
    console.error(`post=${postId} 不存在`);
    process.exit(1);
  }
  const r = await buildPackage({
    id: post.id,
    contentForm: post.contentForm,
    title: post.title,
    body: post.body,
    tags: post.tags,
    cards: post.cards,
    imageUrls: post.imageUrls,
    scenePlan: post.scenePlan,
    videoUrl: post.videoUrl,
    coverImageUrl: post.coverImageUrl,
    info: post.info,
    skeleton: post.skeleton,
    critic: post.critic,
    aigcLabeled: post.aigcLabeled,
  });

  console.log('postId        :', post.id);
  console.log('contentForm   :', post.contentForm);
  console.log('outputDir     :', r.outputDir);
  console.log('files         :', r.files.join(', '));
  console.log('imageFiles    :', r.imageFiles.join(', '));
  console.log('videoFile     :', r.videoFile);
  console.log('coverImageUrl :', post.coverImageUrl ?? '(无)');
  await prisma.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
