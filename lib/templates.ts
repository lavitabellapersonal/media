import { CardType, CardTypeDef, ThemeId } from './types';

// Brand constants
export const BRAND = {
  name: '奇哥讲AI',
  slogan: '帮普通职场人用 AI 每天省 2 小时',
  footer: '奇哥讲AI ｜ 职场人的 AI 效率笔记',
  handle: '@奇哥讲AI',
  // 二级标签：默认 hashtag 池，避开"自媒体"调性，对齐"职场人 AI 提效"
  defaultTags: ['#AI提效', '#职场AI'],
};

// Shared font stacks
export const FONT_SANS = '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif';
export const FONT_SERIF = '"Noto Serif SC", "Source Han Serif SC", Georgia, serif';

// Theme color palettes
export const THEME_COLORS = {
  'warm-minimal': {
    bg: '#efe6d7',
    paper: '#fffaf2',
    ink: '#1d1916',
    muted: '#6a6158',
    line: '#d9ccbc',
    primary: '#a34d25',    // brick
    primarySoft: '#f4ddd0',
    secondary: '#1f5b5a',  // teal
    secondarySoft: '#dbeeed',
    accent: '#ab7b2d',     // gold
    accentSoft: '#f4e8cf',
    slate: '#2e4757',
    slateSoft: '#dde8ef',
  },
  'dark-tech': {
    bg: '#1a1a2e',
    bgMid: '#16213e',
    bgDeep: '#0f3460',
    text: '#ffffff',
    yellow: '#FFD43B',
    red: '#FF4757',
    redLight: '#FF6B81',
    blue: '#1E90FF',
    blueLight: '#4FACFE',
    purple: '#6C5CE7',
    purpleLight: '#A29BFE',
    green: '#00B894',
    greenLight: '#55EFC4',
    gray: '#2D3436',
    grayLight: '#636E72',
    cardBg: '#f8f9fa',
  },
  'hand-account': {
    orange: '#F39C3E',
    orangeLight: '#FFE8C7',
    ink: '#1F1F1F',
    ink2: '#3A3A3A',
    bg: '#FFFFFF',
  },
  'ios-note': {
    bg: '#FFFFFF',
    navBar: '#D4A853',
    navBarLight: '#F5E6C8',
    tag: '#F0C75E',
    tagText: '#6B4C1E',
    ink: '#1A1A1A',
    muted: '#7A7A7A',
    line: '#E8E8E8',
    sectionBg: '#FFF9EE',
    accent: '#D4A853',
  },
  'solid-clean': {
    yellow: '#FFD93D',
    pink: '#FF6B9D',
    blue: '#4ECDC4',
    purple: '#A06CD5',
    ink: '#1A1A1A',
    white: '#FFFFFF',
    muted: '#666666',
    quoteColor: '#FF6B9D',
  },
  'study-cover': {
    bg: '#FFF3E0',
    orange: '#FF8F00',
    orangeLight: '#FFE0B2',
    ink: '#1A1A1A',
    muted: '#5D4037',
    accent: '#E65100',
    underline: '#FF6D00',
    white: '#FFFFFF',
  },
  'data-compare': {
    bg: '#F5F7FA',
    paper: '#FFFFFF',
    ink: '#1A1A1A',
    muted: '#6B7280',
    primary: '#3B82F6',
    primaryLight: '#DBEAFE',
    green: '#10B981',
    greenLight: '#D1FAE5',
    red: '#EF4444',
    redLight: '#FEE2E2',
    line: '#E5E7EB',
    header: '#1E3A5F',
  },
  'tech-guide': {
    bg: '#0F172A',
    paper: '#1E293B',
    ink: '#F8FAFC',
    muted: '#94A3B8',
    primary: '#38BDF8',
    primaryDark: '#0284C7',
    green: '#4ADE80',
    greenDark: '#166534',
    line: '#334155',
    codeBg: '#0D1117',
    codeText: '#7DD3FC',
  },
  'logic-visual': {
    bg: '#FAFBFF',
    paper: '#FFFFFF',
    ink: '#1E1E2E',
    muted: '#6C6F85',
    primary: '#7C3AED',
    primaryLight: '#EDE9FE',
    secondary: '#06B6D4',
    secondaryLight: '#CFFAFE',
    line: '#E2E8F0',
    accent: '#F59E0B',
    nodeBg: '#F8F7FF',
    nodeStroke: '#7C3AED',
  },
  'course-table': {
    bg: '#F0FDF4',
    paper: '#FFFFFF',
    ink: '#1A1A1A',
    muted: '#6B7280',
    primary: '#16A34A',
    primaryLight: '#DCFCE7',
    headerBg: '#166534',
    headerText: '#FFFFFF',
    rowEven: '#F0FDF4',
    rowOdd: '#FFFFFF',
    line: '#D1D5DB',
    accent: '#F59E0B',
  },
  'efficient-learn': {
    bg: '#FFF7ED',
    paper: '#FFFFFF',
    ink: '#1C1917',
    muted: '#78716C',
    primary: '#EA580C',
    primaryLight: '#FFEDD5',
    secondary: '#0891B2',
    secondaryLight: '#CFFAFE',
    line: '#E7E5E4',
    accent: '#D97706',
    progressBg: '#FED7AA',
    progressFill: '#EA580C',
  },
  'magazine-memo': {
    bg: '#FFFFFF',
    paper: '#FAFAFA',
    ink: '#111111',
    muted: '#888888',
    primary: '#111111',
    line: '#E0E0E0',
    accent: '#C8102E',
    accentLight: '#FFE5EA',
    serif: '"Noto Serif SC", "Source Han Serif SC", Georgia, serif',
  },
  'study-handbook': {
    bg: '#FFF8F0',
    paper: '#FFFFFF',
    ink: '#2D2D2D',
    muted: '#8B7E74',
    primary: '#FF6B35',
    primaryLight: '#FFE8DD',
    green: '#2ECC71',
    greenLight: '#E8F8F0',
    blue: '#3498DB',
    blueLight: '#EBF5FB',
    yellow: '#F39C12',
    yellowLight: '#FEF9E7',
    marker: '#FFE066',
    line: '#E8DDD0',
  },
  'red-black-rank': {
    bg: '#1A1A1A',
    paper: '#2A2A2A',
    ink: '#FFFFFF',
    muted: '#999999',
    primary: '#E53935',
    primaryLight: '#FF6659',
    gold: '#FFD700',
    goldDark: '#B8960C',
    green: '#4CAF50',
    greenLight: '#81C784',
    line: '#333333',
    cardBg: '#242424',
  },
  'gradient-punch': {
    bg: '#667eea',
    bgEnd: '#764ba2',
    ink: '#FFFFFF',
    muted: 'rgba(255,255,255,0.7)',
    primary: '#FF6B9D',
    primaryLight: '#FFB3CC',
    yellow: '#FFD93D',
    paper: 'rgba(255,255,255,0.15)',
    paperSolid: '#FFFFFF',
    line: 'rgba(255,255,255,0.2)',
    dark: '#2D1B69',
    darkMuted: '#8B7EB8',
  },
  'checklist-planner': {
    bg: '#FFF9F0',
    paper: '#FFFFFF',
    ink: '#3E2723',
    muted: '#8D6E63',
    primary: '#2196F3',
    primaryLight: '#BBDEFB',
    green: '#4CAF50',
    greenLight: '#C8E6C9',
    red: '#E53935',
    redLight: '#FFCDD2',
    yellow: '#FF9800',
    yellowLight: '#FFE0B2',
    line: '#D7CCC8',
    checkBg: '#E8F5E9',
  },
  'pastel-soft': {
    bg: '#FFF0F5',
    bgEnd: '#F0E6FF',
    paper: 'rgba(255, 255, 255, 0.75)',
    ink: '#4A1942',
    muted: '#7B5EA7',
    primary: '#FF69B4',
    primaryLight: '#FFB6C1',
    secondary: '#B388FF',
    secondaryLight: '#E1BEE7',
    mint: '#A5D6A7',
    mintLight: '#C8E6C9',
    line: 'rgba(255, 105, 180, 0.15)',
  },
  'neon-cyber': {
    bg: '#0a0a1a',
    bgMid: '#0d0d2b',
    cyan: '#00f0ff',
    magenta: '#ff00ff',
    blue: '#4d7fff',
    green: '#00ff88',
    text: '#ffffff',
    muted: 'rgba(255,255,255,0.6)',
    line: 'rgba(0,240,255,0.3)',
    primary: '#00f0ff',
  },
  'biz-report': {
    bg: '#FFFFFF',
    paper: '#F5F7FA',
    ink: '#212121',
    muted: '#546E7A',
    primary: '#1565C0',
    primaryLight: '#E3F2FD',
    line: '#E0E0E0',
    accent: '#1565C0',
  },
  'retro-film': {
    bg: '#FFF8E7',
    paper: '#F5E6D0',
    ink: '#3E2723',
    muted: '#6B705C',
    primary: '#8B4513',
    primaryLight: '#FFF3DC',
    orange: '#CC7832',
    red: '#C0392B',
  },
  'glass-morph': {
    bg: '#1a1035', bgEnd: '#0d2137',
    paper: 'rgba(255,255,255,0.12)', paperBorder: 'rgba(255,255,255,0.25)',
    ink: '#FFFFFF', muted: 'rgba(255,255,255,0.65)',
    primary: '#a78bfa', primaryLight: 'rgba(167,139,250,0.25)',
    accent: '#38bdf8', line: 'rgba(255,255,255,0.15)',
  },
  'aurora-glow': {
    bg: '#0f0720', bgEnd: '#0a0518',
    glow1: '#ff6ec7', glow2: '#7b68ee', glow3: '#00c9ff', glow4: '#48d1a0',
    paper: 'rgba(15,7,32,0.65)',
    ink: '#FFFFFF', muted: 'rgba(255,255,255,0.6)',
    primary: '#c084fc', accent: '#34d399', line: 'rgba(255,255,255,0.12)',
  },
  'terminal-code': {
    bg: '#1E1E1E', paper: '#252526', titleBar: '#323233',
    ink: '#D4D4D4', muted: '#6A9955',
    primary: '#569CD6', secondary: '#CE9178', accent: '#DCDCAA',
    purple: '#C586C0', green: '#4EC9B0', red: '#F44747',
    line: '#333333', lineNumber: '#858585',
  },
  'blueprint': {
    bg: '#0A2463', bgLight: '#1B3B7A',
    ink: '#FFFFFF', muted: 'rgba(255,255,255,0.6)',
    primary: '#4FC3F7', primaryLight: 'rgba(79,195,247,0.2)',
    accent: '#FFD54F', red: '#FF5252',
    line: 'rgba(79,195,247,0.25)', grid: 'rgba(79,195,247,0.08)',
  },
  'iso-3d': {
    bg: '#1B1F3B', bgEnd: '#12152a',
    paper: '#FFFFFF', ink: '#1B1F3B', muted: '#6B7190',
    primary: '#6C63FF', primaryLight: '#E8E6FF',
    secondary: '#FF6584', secondaryLight: '#FFE5EA',
    accent: '#43E97B', line: '#E0E0E0',
  },
  'morandi-tone': {
    bg: '#E8E0D8', paper: '#F2EDE8',
    ink: '#4A4440', muted: '#8A837C',
    primary: '#9B8B7A', primaryLight: '#D4C8BC',
    secondary: '#7D8B7A', secondaryLight: '#C5CDBF',
    accent: '#B08B8B', line: '#CFC6BC',
  },
  'newspaper-ed': {
    bg: '#F5F0E8', paper: '#FFFDF7',
    ink: '#1A1A1A', muted: '#666666',
    primary: '#1A1A1A', accent: '#C41E3A', accentLight: '#FFE5EA',
    line: '#333333', lineLight: '#D0C8B8',
  },
  'ins-clean': {
    bg: '#FAFAFA', paper: '#FFFFFF',
    ink: '#262626', muted: '#8E8E8E',
    primary: '#0095F6', primaryLight: '#E3F2FD',
    accent: '#FD1D1D', line: '#DBDBDB',
    gradient1: '#F58529', gradient2: '#DD2A7B',
  },
  'textbook': {
    bg: '#FFFEF5', paper: '#FFFFFF',
    ink: '#333333', muted: '#777777',
    primary: '#1A5276', primaryLight: '#D6EAF8',
    secondary: '#922B21', secondaryLight: '#FADBD8',
    highlight: '#FDEBD0', line: '#D5D8DC', sidebar: '#EBF5FB',
  },
  'notion-style': {
    bg: '#FFFFFF', paper: '#F7F6F3',
    ink: '#37352F', muted: '#9B9A97',
    primary: '#2EAADC', primaryLight: '#E8F4F8',
    accent: '#FF7369', green: '#4DAB9A', yellow: '#DFAB01',
    purple: '#9065B0', orange: '#D9730D',
    line: '#E3E2E0', tag: '#EDE8E3',
  },
  'sticky-memo': {
    bg: '#D4A76A', bgLight: '#DDB87A',
    yellow: '#FFF740', pink: '#FF7EB3', blue: '#7EC8E3',
    green: '#77DD77', orange: '#FFB347',
    ink: '#333333', muted: '#666666', pin: '#E53935',
  },
  'pop-bold': {
    bg: '#FFEB3B', paper: '#FFFFFF',
    ink: '#000000', primary: '#FF1744',
    secondary: '#2979FF', accent: '#00E676',
    outline: '#000000', dot: 'rgba(0,0,0,0.08)',
    pink: '#FF69B4', shadow: '#000000',
  },
  'sticker-fun': {
    bg: '#FFF9DB', paper: '#FFFFFF',
    ink: '#2D2D2D', muted: '#888888',
    primary: '#FF6B6B', primaryLight: '#FFE0E0',
    secondary: '#51CF66', secondaryLight: '#D3F9D8',
    accent: '#339AF0', accentLight: '#D0EBFF',
    purple: '#CC5DE8', yellow: '#FFD43B', line: '#FFE066',
  },
  'polaroid-col': {
    bg: '#E8DDD3', paper: '#FFFFFF',
    ink: '#2C2C2C', muted: '#7A7A7A',
    primary: '#D4543C', primaryLight: '#FDEAE6',
    accent: '#5B9BD5', shadow: 'rgba(0,0,0,0.12)',
    tape: 'rgba(255,228,181,0.7)', caption: '#555555',
  },
  'chalk-board': {
    bg: '#2D4A3E', bgLight: '#355A4C',
    ink: '#F0EDE4', muted: 'rgba(240,237,228,0.6)',
    primary: '#FFD93D', secondary: '#FF8A80',
    accent: '#80CBC4', line: 'rgba(240,237,228,0.3)',
    frame: '#8B6914',
  },
  'ink-wash': {
    bg: '#F5F0E6', paper: '#FFFEF8',
    ink: '#2C2C2C', muted: '#7A7A6E',
    primary: '#2C2C2C', accent: '#C41E3A',
    accentLight: 'rgba(196,30,58,0.1)',
    line: '#D4CCBA', light: 'rgba(44,44,44,0.08)',
  },
  'kraft-paper': {
    bg: '#C4A882', bgLight: '#D4BC9A',
    paper: '#E8D5B7', ink: '#3E2B1C', muted: '#6B5344',
    primary: '#5D4037', primaryLight: '#D7CCC8',
    accent: '#BF360C', accentLight: '#FFCCBC',
    stamp: '#2E7D32', line: 'rgba(62,43,28,0.2)', white: '#FFF8E1',
  },
  'mind-map': {
    bg: '#FAFBFE', paper: '#FFFFFF',
    ink: '#2D3748', muted: '#718096',
    branch1: '#E53E3E', branch2: '#DD6B20', branch3: '#38A169',
    branch4: '#3182CE', branch5: '#805AD5', branch6: '#D69E2E',
    line: '#E2E8F0', center: '#2B6CB0', nodeStroke: '#CBD5E0',
  },
  'infographic': {
    bg: '#F0F4F8', paper: '#FFFFFF',
    ink: '#1A202C', muted: '#718096',
    primary: '#4299E1', primaryLight: '#BEE3F8',
    green: '#48BB78', greenLight: '#C6F6D5',
    orange: '#ED8936', orangeLight: '#FEEBC8',
    red: '#FC8181', redLight: '#FED7D7',
    line: '#E2E8F0', accent: '#667EEA',
  },
  'ai-flow': {
    bg: '#F8FAFC', paper: '#FFFFFF',
    ink: '#0F172A', muted: '#64748B',
    primary: '#8B5CF6', primaryLight: '#EDE9FE',
    secondary: '#06B6D4', secondaryLight: '#CFFAFE',
    accent: '#F59E0B', accentLight: '#FEF3C7',
    green: '#22C55E', greenLight: '#DCFCE7',
    line: '#E2E8F0', inputBg: '#F1F5F9',
  },
} as const;

// Card type definitions with field schemas for the editor
export const CARD_TYPE_DEFS: CardTypeDef[] = [
  {
    type: 'cover',
    label: '封面卡',
    fields: [
      { key: 'badge', label: '标签徽章', type: 'text', placeholder: '如：干货合集、互动挑战' },
      { key: 'titleMain', label: '主标题', type: 'text', placeholder: '主标题文字', required: true },
      { key: 'titleAccent', label: '高亮标题', type: 'text', placeholder: '高亮/强调的文字' },
      { key: 'subtitle', label: '副标题', type: 'text', placeholder: '副标题或说明文字' },
      { key: 'fontSizes', label: '排版调整', type: 'fontsize' },
    ],
  },
  {
    type: 'list',
    label: '列表卡',
    fields: [
      { key: 'title', label: '卡片标题', type: 'text', placeholder: '列表标题', required: true },
      { key: 'items', label: '列表项', type: 'list', placeholder: '每项内容' },
      { key: 'fontSizes', label: '排版调整', type: 'fontsize' },
    ],
  },
  {
    type: 'content',
    label: '正文卡',
    fields: [
      { key: 'title', label: '卡片标题', type: 'text', placeholder: '标题', required: true },
      { key: 'paragraphs', label: '段落内容', type: 'list', placeholder: '段落文字' },
      { key: 'fontSizes', label: '排版调整', type: 'fontsize' },
    ],
  },
  {
    type: 'comparison',
    label: '对比卡',
    fields: [
      { key: 'title', label: '卡片标题', type: 'text', placeholder: '如：场景 01 · 探店', required: true },
      { key: 'sceneName', label: '场景名称', type: 'text', placeholder: '场景类型' },
      { key: 'beforeLabel', label: 'Before标签', type: 'text', placeholder: '如：AI 味' },
      { key: 'beforeText', label: 'Before内容', type: 'textarea', placeholder: '改写前的文案' },
      { key: 'afterLabel', label: 'After标签', type: 'text', placeholder: '如：真人感' },
      { key: 'afterText', label: 'After内容', type: 'textarea', placeholder: '改写后的文案' },
      { key: 'fontSizes', label: '排版调整', type: 'fontsize' },
    ],
  },
  {
    type: 'cta',
    label: '引导卡',
    fields: [
      { key: 'title', label: '主标题', type: 'text', placeholder: '引导标题', required: true },
      { key: 'subtitle', label: '副标题', type: 'text', placeholder: '副标题' },
      { key: 'steps', label: '行动步骤', type: 'list', placeholder: '步骤内容' },
      { key: 'nextPreview', label: '下期预告', type: 'text', placeholder: '下一篇预告内容' },
      { key: 'fontSizes', label: '排版调整', type: 'fontsize' },
    ],
  },
];

export function getCardTypeDef(type: CardType): CardTypeDef {
  return CARD_TYPE_DEFS.find((d) => d.type === type)!;
}

export const THEME_LABELS: Record<ThemeId, string> = {
  'warm-minimal': '暖色极简',
  'dark-tech': '暗色科技',
  'hand-account': '手账气泡',
  'ios-note': '苹果备忘录',
  'solid-clean': '纯色简洁',
  'study-cover': '学霸封面',
  'data-compare': '数据对比',
  'tech-guide': '技术指南',
  'logic-visual': '逻辑可视化',
  'course-table': '课程表',
  'efficient-learn': '高效学习',
  'magazine-memo': '杂志备忘',
  'study-handbook': '学霸手账',
  'red-black-rank': '红黑榜单',
  'gradient-punch': '渐变冲击',
  'checklist-planner': '打卡计划',
  'pastel-soft': '马卡龙少女风',
  'neon-cyber': '霓虹赛博风',
  'biz-report': '商务简报风',
  'retro-film': '复古胶片风',
  'glass-morph': '玻璃拟态',
  'aurora-glow': '极光弥散',
  'terminal-code': '终端代码',
  'blueprint': '蓝图风',
  'iso-3d': '3D立体',
  'morandi-tone': '莫兰迪',
  'newspaper-ed': '报纸风',
  'ins-clean': 'INS清新',
  'textbook': '教科书',
  'notion-style': 'Notion风',
  'sticky-memo': '便签风',
  'pop-bold': '波普风',
  'sticker-fun': '贴纸风',
  'polaroid-col': '拍立得',
  'chalk-board': '黑板风',
  'ink-wash': '水墨风',
  'kraft-paper': '牛皮纸',
  'mind-map': '思维导图',
  'infographic': '信息图表',
  'ai-flow': 'AI工作流',
};

export const THEME_DESCRIPTIONS: Record<ThemeId, string> = {
  'warm-minimal': '暖色米色底，砖红/青绿强调色。适合教育内容、工具推荐、干货分享。清晰、可信、有主理人感。',
  'dark-tech': '深蓝背景，霓虹黄/红强调。适合互动测试、AI对比、科技话题。视觉冲击强，引导互动。',
  'hand-account': '白底橙色气泡框，手账列表风。适合步骤教程、提示词分享、实操指南。轻松亲切，易于跟做。',
  'ios-note': '苹果备忘录风格，金色导航栏，黄色标签。适合长文知识分享、读书笔记。简洁专注，笔记感强。',
  'solid-clean': '纯色亮彩背景，大字极简排版。适合金句分享、观点输出、引用卡片。视觉冲击，一眼抓人。',
  'study-cover': '橙黄暖色渐变，大标题加下划线。适合学习干货封面、成长记录。活力满满，激励感强。',
  'data-compare': '浅灰底白卡片，蓝色主调。适合工具评测、产品对比、数据分析。专业可信，数据感强。',
  'tech-guide': '深色终端风格，青蓝发光文字。适合技术教程、SaaS指南、编程干货。极客范十足。',
  'logic-visual': '浅紫白底，节点连线风格。适合概念解析、思维导图、逻辑梳理。结构清晰，逻辑感强。',
  'course-table': '清新绿色主题，课程表网格风。适合教程课程、学习计划、日程安排。条理分明，易于跟做。',
  'efficient-learn': '暖橙主色，进度条元素。适合学习方法论、效率工具、习惯养成。积极向上，目标感强。',
  'magazine-memo': '黑白极简杂志风，红色点缀。适合高级推文、公众号风图文。优雅大气，质感高级。',
  'study-handbook': '手账笔记风，彩色标记和贴纸。适合攻略清单、步骤教程、知识卡片。可爱亲切，笔记感满。',
  'red-black-rank': '红黑配色榜单风，大字金色强调。适合产品测评、红黑榜、好物推荐、避坑指南。视觉冲击强。',
  'gradient-punch': '紫蓝渐变大字冲击，现代感十足。适合考研冲刺、激励分享、重磅发布、大事件宣传。',
  'checklist-planner': '打卡计划表风，复选框+时间线。适合学习计划、打卡清单、日程安排、习惯养成。条理清晰。',
  'pastel-soft': '粉紫渐变马卡龙配色，圆角柔影。适合美妆、生活方式、好物分享、自我提升。甜美少女感。',
  'neon-cyber': '深色背景霓虹发光效果，青色/品红/电蓝强调。适合科技、游戏、潮流内容。赛博朋克视觉冲击。',
  'biz-report': '白底蓝色主调，简洁线条专业排版。适合职场技巧、商业分析、数据报告、职业建议。专业可信，商务感强。',
  'retro-film': '暖黄胶片底色，复古棕色调+胶片边框元素。适合摄影、旅行、艺术、文艺生活。怀旧质感，文艺范十足。',
  'glass-morph': '磨砂玻璃面板浮于紫蓝渐变背景，半透明模糊效果。适合AI产品展示、现代科技感内容。高级通透感。',
  'aurora-glow': '梦幻多色光晕暗底，粉紫青绿极光效果。适合创意AI内容、灵感分享、艺术探索。视觉惊艳。',
  'terminal-code': 'VS Code深色编辑器风格，语法高亮彩色文字。适合编程教程、Prompt工程、技术AI内容。极客必备。',
  'blueprint': '深蓝底白色线图+网格叠加，工程蓝图美学。适合系统架构、技术流程、AI管道可视化。专业工程感。',
  'iso-3d': '深色底+浮动3D面板+几何装饰，立体纵深感。适合系统设计、层级概念、技术栈展示。现代立体。',
  'morandi-tone': '灰调柔和大地色莫兰迪配色，衬线字体优雅排版。适合文化美学、读书笔记、哲理分享。高级质感。',
  'newspaper-ed': '经典报纸排版+分栏线+衬线大标题+红色点缀。适合深度分析、行业评论、AI报告。权威内容感。',
  'ins-clean': 'Instagram极简白底+细线+大留白，清爽通透。适合生活效率、美学知识分享。干净高级。',
  'textbook': '教科书页面风格+章节号+旁注+黄色高亮。适合结构化教学、概念定义、AI科普。学术权威。',
  'notion-style': 'Notion应用美学+彩色标签+清单样式。适合生产力系统、知识管理、AI工作流文档。效率工具感。',
  'sticky-memo': '彩色便签贴在软木板上，微旋转+图钉。适合快速技巧、头脑风暴、Prompt收集。轻松有趣。',
  'pop-bold': '粗黑边框+半调圆点+漫画色彩波普风格。适合AI对比、趣味知识、注意力抓取内容。活力爆棚。',
  'sticker-fun': '圆角贴纸+大emoji+涂鸦装饰，年轻活泼。适合入门AI技巧、趣味教程。Z世代最爱。',
  'polaroid-col': '拍立得照片拼贴+白框+手写标注风格。适合视觉教程、前后对比、AI工具演示。文艺记录感。',
  'chalk-board': '深绿黑板+粉笔白字+木框，课堂怀旧感。适合教育教程、学习指南、教学风AI解说。',
  'ink-wash': '宣纸底+墨色笔触+朱红印章，中国风水墨。适合传统文化+AI融合、哲理、文学内容。意境深远。',
  'kraft-paper': '棕色牛皮纸底+印章+麻绳线装饰。适合朴素知识分享、书评、手作感内容。自然温暖。',
  'mind-map': '中心节点+彩色分支+层级大小变化。适合概念梳理、知识结构、AI能力拆解。逻辑清晰。',
  'infographic': '大数据数字+进度条+图标统计可视化。适合数据内容、AI性能对比、调查结果。数据驱动。',
  'ai-flow': '流程图连线+输入输出框+模型徽章。适合AI流程教程、自动化指南、Agent架构。专业AI感。',
};

export const THEME_BG_GRADIENT: Record<ThemeId, string> = {
  'warm-minimal': `linear-gradient(135deg, ${THEME_COLORS['warm-minimal'].bg}, ${THEME_COLORS['warm-minimal'].paper})`,
  'dark-tech': `linear-gradient(135deg, ${THEME_COLORS['dark-tech'].bg}, ${THEME_COLORS['dark-tech'].bgDeep})`,
  'hand-account': `linear-gradient(135deg, #fff, ${THEME_COLORS['hand-account'].orangeLight})`,
  'ios-note': `linear-gradient(135deg, #fff, ${THEME_COLORS['ios-note'].navBarLight})`,
  'solid-clean': `linear-gradient(135deg, ${THEME_COLORS['solid-clean'].yellow}, ${THEME_COLORS['solid-clean'].pink})`,
  'study-cover': `linear-gradient(135deg, ${THEME_COLORS['study-cover'].orangeLight}, ${THEME_COLORS['study-cover'].bg})`,
  'data-compare': `linear-gradient(135deg, ${THEME_COLORS['data-compare'].bg}, ${THEME_COLORS['data-compare'].primaryLight})`,
  'tech-guide': `linear-gradient(135deg, ${THEME_COLORS['tech-guide'].bg}, ${THEME_COLORS['tech-guide'].paper})`,
  'logic-visual': `linear-gradient(135deg, ${THEME_COLORS['logic-visual'].bg}, ${THEME_COLORS['logic-visual'].primaryLight})`,
  'course-table': `linear-gradient(135deg, ${THEME_COLORS['course-table'].bg}, ${THEME_COLORS['course-table'].primaryLight})`,
  'efficient-learn': `linear-gradient(135deg, ${THEME_COLORS['efficient-learn'].bg}, ${THEME_COLORS['efficient-learn'].primaryLight})`,
  'magazine-memo': `linear-gradient(135deg, #fff, ${THEME_COLORS['magazine-memo'].paper})`,
  'study-handbook': `linear-gradient(135deg, ${THEME_COLORS['study-handbook'].bg}, ${THEME_COLORS['study-handbook'].primaryLight})`,
  'red-black-rank': `linear-gradient(135deg, ${THEME_COLORS['red-black-rank'].bg}, ${THEME_COLORS['red-black-rank'].paper})`,
  'gradient-punch': `linear-gradient(135deg, ${THEME_COLORS['gradient-punch'].bg}, ${THEME_COLORS['gradient-punch'].bgEnd})`,
  'checklist-planner': `linear-gradient(135deg, ${THEME_COLORS['checklist-planner'].bg}, ${THEME_COLORS['checklist-planner'].primaryLight})`,
  'pastel-soft': `linear-gradient(135deg, ${THEME_COLORS['pastel-soft'].bg}, ${THEME_COLORS['pastel-soft'].bgEnd})`,
  'neon-cyber': `linear-gradient(135deg, ${THEME_COLORS['neon-cyber'].bg}, ${THEME_COLORS['neon-cyber'].bgMid})`,
  'biz-report': `linear-gradient(135deg, ${THEME_COLORS['biz-report'].bg}, ${THEME_COLORS['biz-report'].primaryLight})`,
  'retro-film': `linear-gradient(135deg, ${THEME_COLORS['retro-film'].bg}, ${THEME_COLORS['retro-film'].paper})`,
  'glass-morph': `linear-gradient(135deg, ${THEME_COLORS['glass-morph'].bg}, ${THEME_COLORS['glass-morph'].bgEnd})`,
  'aurora-glow': `linear-gradient(135deg, ${THEME_COLORS['aurora-glow'].bg}, ${THEME_COLORS['aurora-glow'].bgEnd})`,
  'terminal-code': `linear-gradient(135deg, ${THEME_COLORS['terminal-code'].bg}, ${THEME_COLORS['terminal-code'].paper})`,
  'blueprint': `linear-gradient(135deg, ${THEME_COLORS['blueprint'].bg}, ${THEME_COLORS['blueprint'].bgLight})`,
  'iso-3d': `linear-gradient(135deg, ${THEME_COLORS['iso-3d'].bg}, ${THEME_COLORS['iso-3d'].bgEnd})`,
  'morandi-tone': `linear-gradient(135deg, ${THEME_COLORS['morandi-tone'].bg}, ${THEME_COLORS['morandi-tone'].paper})`,
  'newspaper-ed': `linear-gradient(135deg, ${THEME_COLORS['newspaper-ed'].bg}, ${THEME_COLORS['newspaper-ed'].paper})`,
  'ins-clean': `linear-gradient(135deg, ${THEME_COLORS['ins-clean'].bg}, ${THEME_COLORS['ins-clean'].paper})`,
  'textbook': `linear-gradient(135deg, ${THEME_COLORS['textbook'].bg}, ${THEME_COLORS['textbook'].paper})`,
  'notion-style': `linear-gradient(135deg, ${THEME_COLORS['notion-style'].bg}, ${THEME_COLORS['notion-style'].paper})`,
  'sticky-memo': `linear-gradient(135deg, ${THEME_COLORS['sticky-memo'].bg}, ${THEME_COLORS['sticky-memo'].bgLight})`,
  'pop-bold': `linear-gradient(135deg, ${THEME_COLORS['pop-bold'].bg}, ${THEME_COLORS['pop-bold'].paper})`,
  'sticker-fun': `linear-gradient(135deg, ${THEME_COLORS['sticker-fun'].bg}, ${THEME_COLORS['sticker-fun'].paper})`,
  'polaroid-col': `linear-gradient(135deg, ${THEME_COLORS['polaroid-col'].bg}, ${THEME_COLORS['polaroid-col'].paper})`,
  'chalk-board': `linear-gradient(135deg, ${THEME_COLORS['chalk-board'].bg}, ${THEME_COLORS['chalk-board'].bgLight})`,
  'ink-wash': `linear-gradient(135deg, ${THEME_COLORS['ink-wash'].bg}, ${THEME_COLORS['ink-wash'].paper})`,
  'kraft-paper': `linear-gradient(135deg, ${THEME_COLORS['kraft-paper'].bg}, ${THEME_COLORS['kraft-paper'].bgLight})`,
  'mind-map': `linear-gradient(135deg, ${THEME_COLORS['mind-map'].bg}, ${THEME_COLORS['mind-map'].paper})`,
  'infographic': `linear-gradient(135deg, ${THEME_COLORS['infographic'].bg}, ${THEME_COLORS['infographic'].paper})`,
  'ai-flow': `linear-gradient(135deg, ${THEME_COLORS['ai-flow'].bg}, ${THEME_COLORS['ai-flow'].paper})`,
};

export const THEME_ACCENT_COLOR: Record<ThemeId, string> = {
  'warm-minimal': THEME_COLORS['warm-minimal'].primary,
  'dark-tech': THEME_COLORS['dark-tech'].yellow,
  'hand-account': THEME_COLORS['hand-account'].orange,
  'ios-note': THEME_COLORS['ios-note'].navBar,
  'solid-clean': THEME_COLORS['solid-clean'].pink,
  'study-cover': THEME_COLORS['study-cover'].orange,
  'data-compare': THEME_COLORS['data-compare'].primary,
  'tech-guide': THEME_COLORS['tech-guide'].primary,
  'logic-visual': THEME_COLORS['logic-visual'].primary,
  'course-table': THEME_COLORS['course-table'].primary,
  'efficient-learn': THEME_COLORS['efficient-learn'].primary,
  'magazine-memo': THEME_COLORS['magazine-memo'].accent,
  'study-handbook': THEME_COLORS['study-handbook'].primary,
  'red-black-rank': THEME_COLORS['red-black-rank'].primary,
  'gradient-punch': THEME_COLORS['gradient-punch'].bg,
  'checklist-planner': THEME_COLORS['checklist-planner'].primary,
  'pastel-soft': THEME_COLORS['pastel-soft'].primary,
  'neon-cyber': THEME_COLORS['neon-cyber'].cyan,
  'biz-report': THEME_COLORS['biz-report'].primary,
  'retro-film': THEME_COLORS['retro-film'].primary,
  'glass-morph': THEME_COLORS['glass-morph'].primary,
  'aurora-glow': THEME_COLORS['aurora-glow'].primary,
  'terminal-code': THEME_COLORS['terminal-code'].primary,
  'blueprint': THEME_COLORS['blueprint'].primary,
  'iso-3d': THEME_COLORS['iso-3d'].primary,
  'morandi-tone': THEME_COLORS['morandi-tone'].primary,
  'newspaper-ed': THEME_COLORS['newspaper-ed'].accent,
  'ins-clean': THEME_COLORS['ins-clean'].primary,
  'textbook': THEME_COLORS['textbook'].primary,
  'notion-style': THEME_COLORS['notion-style'].primary,
  'sticky-memo': THEME_COLORS['sticky-memo'].orange,
  'pop-bold': THEME_COLORS['pop-bold'].primary,
  'sticker-fun': THEME_COLORS['sticker-fun'].primary,
  'polaroid-col': THEME_COLORS['polaroid-col'].primary,
  'chalk-board': THEME_COLORS['chalk-board'].primary,
  'ink-wash': THEME_COLORS['ink-wash'].accent,
  'kraft-paper': THEME_COLORS['kraft-paper'].accent,
  'mind-map': THEME_COLORS['mind-map'].branch4,
  'infographic': THEME_COLORS['infographic'].primary,
  'ai-flow': THEME_COLORS['ai-flow'].primary,
};

export const THEME_ORDER = Object.keys(THEME_LABELS) as ThemeId[];

// Precomputed card type label lookup
export const CARD_TYPE_LABEL_MAP: Record<CardType, string> = Object.fromEntries(
  CARD_TYPE_DEFS.map(d => [d.type, d.label])
) as Record<CardType, string>;

export function getDefaultCardData(type: CardType): Record<string, unknown> {
  switch (type) {
    case 'cover':
      return { badge: '', titleMain: '', titleAccent: '', subtitle: '', fontSizes: {} };
    case 'list':
      return { title: '', items: [{ title: '', desc: '' }], fontSizes: {} };
    case 'content':
      return { title: '', paragraphs: [''], fontSizes: {} };
    case 'comparison':
      return {
        title: '', sceneName: '',
        beforeLabel: 'BEFORE', beforeText: '',
        afterLabel: 'AFTER', afterText: '',
        fontSizes: {},
      };
    case 'cta':
      return { title: '', subtitle: '', steps: [{ emoji: '👆', title: '', desc: '' }], nextPreview: '', fontSizes: {} };
  }
}

// ============== 视频背景颜色派生(2026-05-16 短视频升级 v1)==============
//
// 用途:让短视频(Hyperframes) / 长视频(Remotion) 跟图卡共享 THEME_COLORS 库,
// 不再硬写「大红 #FF2442」。
//
// 算法:
//   - 从 THEME_COLORS[themeId] 拿 bg + ink + accent(部分主题字段名不一致)
//   - 主背景没设 → 用 bg
//   - 文字色没设 → 根据 bg 明度算(浅背景→深字 / 深背景→浅字)

export interface VideoColorScheme {
  bgColor: string;       // 主背景色(#FAFAFA / #FFFFFF / #F5F0E8 ...)
  textColor: string;     // 主文字色(根据 bg 明度自适应)
  accentColor: string;   // 强调色(数字 / 关键词)
}

/// 估算颜色 brightness(0=最暗 / 255=最亮)
function colorBrightness(hex: string): number {
  const h = hex.replace('#', '');
  if (h.length !== 6) return 128;
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  // YIQ 亮度公式
  return (r * 299 + g * 587 + b * 114) / 1000;
}

/// 给一个 themeId,出视频用的 3 个颜色
/// 没找到 theme(用户没设)→ fallback ins-clean(浅灰)
export function getVideoBackgroundByTheme(themeId?: string | null): VideoColorScheme {
  const id = (themeId ?? 'ins-clean') as keyof typeof THEME_COLORS;
  const palette = (THEME_COLORS as Record<string, Record<string, string>>)[id] ?? THEME_COLORS['ins-clean'];

  // bg 字段名约定:bg / paper / 没设 → 用 ins-clean 兜底
  const bgColor = palette.bg ?? palette.paper ?? '#FAFAFA';

  // 文字色:优先用 theme 的 ink,如果太接近 bg(对比度差)就用 brightness 反色
  let textColor = palette.ink ?? palette.primary ?? '#262626';
  const bgBright = colorBrightness(bgColor);
  const textBright = colorBrightness(textColor);
  // 对比度太差(差值 < 80) → 强制反色
  if (Math.abs(bgBright - textBright) < 80) {
    textColor = bgBright > 128 ? '#262626' : '#FAFAFA';
  }

  // accent 色:用 theme 的 accent / primary,作为数字 / 关键词高亮
  const accentColor =
    palette.accent ?? palette.primary ?? palette.secondary ?? '#FF6B9D';

  return { bgColor, textColor, accentColor };
}
