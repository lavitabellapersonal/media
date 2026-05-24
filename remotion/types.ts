// 共享给 server-side(render-manager, video router)和 client-side(Player, 编辑页)
// 不能 import 'remotion' / 'react' —— 任何 remotion 运行时引用都会让这个文件
// 在 Next.js RSC 上下文里炸（remotion 调 React.createContext，RSC 里 React.createContext 是 undefined）

export type Caption = { text: string; start: number; end: number };

export type CoverData = {
  audioSrc: string;
  durationInSeconds: number;
  captions: Caption[];
};

export type Tool = {
  name: string;
  tagline: string;
  scene: string;
  audioSrc: string;
  durationInSeconds: number;
  captions: Caption[];
};

export type VideoProps = {
  brand: string;
  title: string;
  subtitle: string;
  bgm: string;
  cover: CoverData;
  tools: Tool[];
  /** 2026-05-19 v8 · 冗余字段 · 跟 post.videoType='tools_list' 一致(给前端类型 narrow 用)
   *  Remotion Composition 不读这个字段,所以加 optional 不影响渲染 */
  videoType?: 'tools_list';
};

export const DEFAULT_VIDEO_PROPS: VideoProps = {
  brand: '我的小红书',
  title: '3 个让你效率翻倍的工具',
  subtitle: '亲测有效 · 职场必备',
  bgm: '',
  cover: {
    audioSrc: '',
    durationInSeconds: 3,
    captions: [
      { text: '今天分享 3 个', start: 0, end: 1.2 },
      { text: '让你效率翻倍的工具', start: 1.2, end: 3 },
    ],
  },
  tools: [
    {
      name: '工具一',
      tagline: '一句话亮点',
      scene: '使用场景描述',
      audioSrc: '',
      durationInSeconds: 4,
      captions: [{ text: '第一个工具', start: 0, end: 4 }],
    },
    {
      name: '工具二',
      tagline: '一句话亮点',
      scene: '使用场景描述',
      audioSrc: '',
      durationInSeconds: 4,
      captions: [{ text: '第二个工具', start: 0, end: 4 }],
    },
    {
      name: '工具三',
      tagline: '一句话亮点',
      scene: '使用场景描述',
      audioSrc: '',
      durationInSeconds: 4,
      captions: [{ text: '第三个工具', start: 0, end: 4 }],
    },
  ],
};

export function calcDurationInFrames(props: VideoProps, fps = 30): number {
  const total =
    props.cover.durationInSeconds +
    props.tools.reduce((s, t) => s + t.durationInSeconds, 0);
  return Math.max(1, Math.ceil(total * fps));
}
