// 4 类「演示图」prompt 模板
//
// 2026-05-11 用户反馈关键洞察:
//   v2 那套"配场景图"的方式不好用 —— agent 看正文配"白领在打电脑"这种装饰图,
//   但实际上小红书博主笔记最有效的配图是**演示性图**:展示笔记的实际内容、
//   使用前/后对比、产物效果、操作截图,而不是无关的场景。
//
// 4 类(优先级降序):
//   1. before_after     · 使用前/后对比图(最强,直观演示笔记价值)
//   2. output_showcase  · 产物效果展示(笔记教做的东西,做完长啥样)
//   3. product_demo     · 工具/界面截图风格(笔记教用某工具,看到操作)
//   4. scene            · 场景/氛围图(最弱 · 旧 v2 方式 · 仅作降级)

export type SceneType = 'before_after' | 'output_showcase' | 'product_demo' | 'scene';

export interface ScenePlanItem {
  id: string;                // 'scene-1' / 'scene-2' / ...
  type: SceneType;
  purpose: string;            // 这张图要演示什么(<= 50 字)
  prompt_zh: string;          // 给 gpt-image-2 的中文 prompt(具体内容)
  imageUrl?: string;          // 生成完回填(相对 /public,如 image2/post-49/scene-1.png)
  generatedAt?: string;       // ISO 时间戳(便于 UI 显示"新鲜度")
  ms?: number;                // 生成耗时
}

/** 类型显示标签(中文,UI 用) */
export const SCENE_TYPE_LABEL: Record<SceneType, string> = {
  before_after: '🔄 前后对比',
  output_showcase: '📦 产物效果',
  product_demo: '🖥 操作演示',
  scene: '🌅 场景图(降级)',
};

/** 类型背景色 chip(UI 区分用) */
export const SCENE_TYPE_BG: Record<SceneType, string> = {
  before_after: '#dbeafe', // 蓝
  output_showcase: '#dcfce7', // 绿
  product_demo: '#fef3c7', // 黄
  scene: '#f3f4f6', // 灰(降级)
};

/**
 * 4 类 prompt 模板说明(给 LLM 看,LLM 据此写 prompt_zh)
 *
 * LLM 在 planVisualScenes 里读笔记 brief + body,自己决定每个 scene 选哪种 type,
 * 然后根据 PROMPT_TEMPLATE_DESCRIPTION 里的模板要点写出具体 prompt_zh。
 *
 * 🆕 2026-05-13 风格强化(用户反馈"现在像卡通,要真实感"):
 *   每个模板都必须包含 REALISM_TOKEN 里的关键词,避免 gpt-image-2 出插画/3D 渲染/卡通风格
 */

/** 真实感强化 prefix · 拼在 prompt 开头(gpt-image-2 对开头 style 词最敏感)
 *  中英混合 — gpt-image-2 对英文风格 token 反应更准
 */
export const REALISM_PREFIX = `Photorealistic professional photograph (NOT illustration, NOT cartoon, NOT 3D render, NOT vector art, NOT flat design, NOT infographic).
Real-world office scene, shot on iPhone 15 Pro Max or Canon EOS R5 DSLR, natural window lighting, documentary photography style.
Hyperrealistic detail: real paper texture, screen glare, fabric, skin pores if person appears, depth of field.
真实办公场景照片,iPhone/单反实拍质感,自然光,绝对不是插画/卡通/3D 渲染/扁平矢量/信息图风格。

---

【场景内容】
`;

/** 真实感反向 suffix · 拼在 prompt 末尾 — 最后兜底强调 */
export const REALISM_SUFFIX = `

---

⚠️ STRICT STYLE (this is the hard requirement, must be enforced):
- real photograph only · NO cartoon characters · NO illustration · NO vector icons · NO flat design icons · NO anime · NO chibi · NO 3D rendered objects · NO infographic-style elements
- realistic skin texture if human appears (no smooth cartoon face)
- realistic 3D physical objects (not flat 2D icons)
- camera-shot quality: lens depth, lighting, shadows, material textures
- 真实照片质感,人物是真人(不是卡通脸),物件是真实 3D 物体(不是平面图标)`;

/** @deprecated 旧的中文 token,保留兼容 — 实际拼接已改用 prefix + suffix 包裹 */
export const REALISM_TOKEN = REALISM_SUFFIX;

export const PROMPT_TEMPLATE_DESCRIPTION: Record<SceneType, string> = {
  before_after: `🔄 前/后对比图 — 直观演示笔记价值
    格式: "左右对比图(或上下对比图)。左侧:[具体不好的状态]。右侧:[具体好的状态]。1:1 比例,清晰看到两侧细节。"
    示例:
      笔记是"AI 改简历" → "左右对比图。左:**桌面上摊开**的粗糙简历照片(字体杂乱、排版混乱、咖啡渍)。右:**同样桌面**改后的简历照片(整洁三栏布局、标题清晰、A4 白纸)。1:1,俯视角,日光,iPhone 实拍质感。"
      笔记是"Excel 透视表 5 分钟教会新人" → "左右对比图。左:**MacBook 屏幕**显示 1000 行原始 Excel 表格(无格式,办公桌环境)。右:**同屏幕**做完透视表的简洁汇总(3 列汇总、行列分明)。1:1,真实屏幕截图质感(轻微反光、办公桌一角)。"
    🆕 关键调整:**用真实物件承载**(桌面、屏幕、纸张),不要悬浮抽象图。背景要"日常感"(办公桌、咖啡、阳光)。
    要求:左/右必须是**具体的状态描述**(不能是抽象概念如"乱"和"好"),让 gpt-image-2 能精确生成。
    末尾必须接 REALISM_TOKEN,否则会出卡通图。`,

  output_showcase: `📦 产物效果展示 — 笔记教做的东西做完长啥样
    格式: "[具体产物]的完整效果图,放在**真实场景里**。[排版/材质/格式细节]。[环境/背景细节]。"
    示例:
      笔记是"AI 生成简历模板" → "完整简历**打印出来摊在书桌上**,A4 白纸的真实纸质感(轻微反光、纸面纹理),黑白印刷,Helvetica 字体,左侧侧栏放个人信息+技能,右侧主栏放工作经历+项目。书桌一角有马克杯和钢笔,iPhone 俯拍。"
      笔记是"AI 生成会议纪要模板" → "**iPad 屏幕显示**完整会议纪要文档,半页 A4 视图,标题+议程+决议+待办四块,黄色荧光笔标记重点。iPad 放在木质会议桌上,旁边咖啡杯,自然窗光,真人办公场景。"
    🆕 关键调整:**产物放在真实物体上**(纸/屏幕/桌面),不是悬浮抽象效果图。
    要求:产物必须**具体可视**(简历/PPT 页/纪要文档/海报),不要写概念图。
    末尾必须接 REALISM_TOKEN。`,

  product_demo: `🖥 操作演示 — 笔记教用某工具看到的画面(屏幕实拍风,不是软件 mockup)
    格式: "**真实显示器/手机屏幕**显示 [具体工具/界面]的画面,[要标注的具体操作:红框/箭头/数字标签]。屏幕有轻微反光/灰尘,办公桌环境。"
    示例:
      笔记是"Excel VLOOKUP 公式" → "**MacBook 屏幕**显示 Excel 软件,一张表格,B 列被**红色矩形框**框住,旁边一个**红色箭头**指向公式栏 '=VLOOKUP(A2,Sheet2!A:B,2,0)'。屏幕轻微反光,木质办公桌,自然光,iPhone 实拍。"
      笔记是"通用 AI 助手改 prompt 工程化" → "**笔记本屏幕**显示一个通用 AI 对话网页(避免具体厂商 logo / 模型名,只显示通用聊天界面),输入框里有一段长 prompt,关键词如 'persona' / 'context' / 'task' 被**黄色高亮**标注。"
    🆕 重要风控:**不要画出具体厂商 logo / 产品名**(ChatGPT/Claude/Notion/...),用通用 UI(避免小红书风控)。
    🆕 关键调整:屏幕**作为真实物件**出现在场景里,不是单独的 UI 截图(否则像 mockup 设计图)。
    末尾必须接 REALISM_TOKEN。`,

  scene: `🌅 场景图(降级模式 · 优先级最低) — 极少用,只在前 3 类完全不适用时
    格式: 真实办公场景 + 真实物件 + 自然光
    示例: "职场女性侧脸,在窗边对着 MacBook 屏幕思考,温暖斜阳光线,木桌咖啡杯,iPhone 实拍质感,不要卡通"
    ⚠️ 警告: 用户明确说过装饰场景图效果不好,**默认不要用**;只有真的没有可演示内容时降级。
    末尾必须接 REALISM_TOKEN。`,
};

/** 🚨 LLM 写 prompt_zh 时**严禁**用的词(会触发 gpt-image-2 出 infographic/插画风格) */
export const FORBIDDEN_INFOGRAPHIC_TRIGGERS = [
  '分屏对比', '分屏画面', '左右分栏标题', '上下分栏标题',
  '气泡', '对话气泡', '思考气泡',
  '红色警示符号', '感叹号符号', '绿色对勾', '红色叉号',
  '图标', '矢量图标', '插画', '卡通',
  '流程箭头', '清晰流程箭头',
  '任务卡片', '4 个卡片', '步骤卡片',
  'icon', 'infographic', 'illustration', 'cartoon', 'flat design',
];

/** 整合给 LLM 看的"如何选 type"指引 */
export const SCENE_SELECTION_GUIDE = `
选 type 优先级(从高到低):
  1. **before_after** — 笔记主题是"使用 X 解决某问题" / "我做了 X 改进" / "学会 X 之前/之后" → 选这个
  2. **output_showcase** — 笔记主题是"教你做出 X(简历/PPT/纪要/...)" → 选这个,展示成品
  3. **product_demo** — 笔记主题是"教你用 X 工具/操作" → 选这个,截图风格
  4. **scene** — 上面 3 类都不适用,真的只能配装饰图时降级(默认不要用)

每个 scene 必须:
  - id 唯一(scene-1, scene-2, ...)
  - type 是 4 类之一
  - purpose 一句话说明这张图要演示什么(<= 50 字)
  - prompt_zh 严格按照 type 对应的模板写,具体内容,不能抽象

🚨🚨🚨 严禁词列表(用了 = gpt-image-2 出卡通/信息图 = 失败):
  ❌ "分屏对比" "分屏画面" "左右分栏标题" "上下分栏标题"
  ❌ "气泡" "对话气泡" "思考气泡"
  ❌ "红色警示符号" "感叹号符号" "绿色对勾" "红色叉号"
  ❌ "图标" "矢量图标" "插画" "卡通"
  ❌ "流程箭头" "清晰流程箭头"
  ❌ "任务卡片" "4 个卡片" "步骤卡片"
  ❌ icon / infographic / illustration / cartoon / flat design

✅ 改成真实物理对比:**两台并排放在桌上的笔记本电脑**屏幕显示不同界面 / **一张纸放在另一张纸上**对比 /
   **同一屏幕分两个窗口**(macOS 分屏)显示两个 app。
✅ 警示标记用**真实物件**承载:一张红色 sticky note 便利贴贴在电脑边上写 "依据是什么?"
✅ 流程用**真实场景里多张并排放的物件**(几本书摆在桌上 / 几张打印好的文档摞在一起)
` as const;
