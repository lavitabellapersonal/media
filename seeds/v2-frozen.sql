--
-- PostgreSQL database dump
--

\restrict O4lZ4Uh60Jt1IskGh88NWusgtGkEXsW6PHuIew05Is2gQKCOO2aEd2LQfiLgJZP

-- Dumped from database version 18.2 (Homebrew)
-- Dumped by pg_dump version 18.2 (Homebrew)

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: PostStatus; Type: TYPE; Schema: public; Owner: weiqi
--

CREATE TYPE public."PostStatus" AS ENUM (
    'brief',
    'draft',
    'polishing',
    'ready',
    'published',
    'archived'
);


ALTER TYPE public."PostStatus" OWNER TO weiqi;

--
-- Name: Skeleton; Type: TYPE; Schema: public; Owner: weiqi
--

CREATE TYPE public."Skeleton" AS ENUM (
    'hpss-i',
    'list',
    'anti-tutorial',
    'case-study'
);


ALTER TYPE public."Skeleton" OWNER TO weiqi;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: Account; Type: TABLE; Schema: public; Owner: weiqi
--

CREATE TABLE public."Account" (
    id text NOT NULL,
    name text NOT NULL,
    slogan text NOT NULL,
    positioning text NOT NULL,
    audience text NOT NULL,
    voice text NOT NULL,
    niches text[],
    "avoidList" text[],
    goals text NOT NULL,
    "isDefault" boolean DEFAULT false NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "userId" text NOT NULL
);


ALTER TABLE public."Account" OWNER TO weiqi;

--
-- Name: BannedWordsOverride; Type: TABLE; Schema: public; Owner: weiqi
--

CREATE TABLE public."BannedWordsOverride" (
    id text NOT NULL,
    "accountId" text,
    "disabledWords" text[],
    "severityOverrides" jsonb NOT NULL,
    "customWords" jsonb NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


ALTER TABLE public."BannedWordsOverride" OWNER TO weiqi;

--
-- Name: DailyInsight; Type: TABLE; Schema: public; Owner: weiqi
--

CREATE TABLE public."DailyInsight" (
    id text NOT NULL,
    date text NOT NULL,
    "accountId" text NOT NULL,
    summary text NOT NULL,
    "topPerformers" text[],
    suggestions jsonb NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public."DailyInsight" OWNER TO weiqi;

--
-- Name: MetricsSnapshot; Type: TABLE; Schema: public; Owner: weiqi
--

CREATE TABLE public."MetricsSnapshot" (
    id text NOT NULL,
    "accountId" text NOT NULL,
    date text NOT NULL,
    rows jsonb NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public."MetricsSnapshot" OWNER TO weiqi;

--
-- Name: Post; Type: TABLE; Schema: public; Owner: weiqi
--

CREATE TABLE public."Post" (
    id text NOT NULL,
    "accountId" text NOT NULL,
    title text NOT NULL,
    theme text NOT NULL,
    body text NOT NULL,
    tags text[],
    info text,
    status public."PostStatus" DEFAULT 'draft'::public."PostStatus" NOT NULL,
    skeleton public."Skeleton",
    "publishedAt" timestamp(3) without time zone,
    "postNotes" text,
    "buildsOn" text,
    "aigcLabeled" boolean DEFAULT false NOT NULL,
    cards jsonb NOT NULL,
    brief jsonb,
    "selfCheck" jsonb,
    critic jsonb,
    "screenshotExt" text,
    "screenshotUpdatedAt" timestamp(3) without time zone,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


ALTER TABLE public."Post" OWNER TO weiqi;

--
-- Name: PostMetrics; Type: TABLE; Schema: public; Owner: weiqi
--

CREATE TABLE public."PostMetrics" (
    "postId" text NOT NULL,
    impressions integer,
    views integer,
    "coverCtr" double precision,
    likes integer,
    comments integer,
    saves integer,
    follows integer,
    shares integer,
    "avgWatchSeconds" double precision,
    source text,
    "recordedAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public."PostMetrics" OWNER TO weiqi;

--
-- Name: User; Type: TABLE; Schema: public; Owner: weiqi
--

CREATE TABLE public."User" (
    id text NOT NULL,
    username text NOT NULL,
    "passwordHash" text NOT NULL,
    "displayName" text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


ALTER TABLE public."User" OWNER TO weiqi;

--
-- Name: _prisma_migrations; Type: TABLE; Schema: public; Owner: weiqi
--

CREATE TABLE public._prisma_migrations (
    id character varying(36) NOT NULL,
    checksum character varying(64) NOT NULL,
    finished_at timestamp with time zone,
    migration_name character varying(255) NOT NULL,
    logs text,
    rolled_back_at timestamp with time zone,
    started_at timestamp with time zone DEFAULT now() NOT NULL,
    applied_steps_count integer DEFAULT 0 NOT NULL
);


ALTER TABLE public._prisma_migrations OWNER TO weiqi;

--
-- Data for Name: Account; Type: TABLE DATA; Schema: public; Owner: weiqi
--

COPY public."Account" (id, name, slogan, positioning, audience, voice, niches, "avoidList", goals, "isDefault", "createdAt", "updatedAt", "userId") FROM stdin;
cmo5k82jv0000jf6cdjspdzpc	奇哥讲AI	帮普通职场人用 AI 每天省 2 小时	教普通职场人用 AI 提升个人效率，应对 AI 大潮带来的职场变化	25-40 岁普通职场人（非技术岗为主）：市场 / 运营 / 产品 / HR / 行政 / 财务 / 销售 —— 被 AI 浪潮裹挟但不会写代码，焦虑又想抓住机会	同事感 + 口语化 + 重实操，不讲原理只给可直接抄走的动作；每篇必含具体数字和翻车细节，态度是「我替你踩过坑了」	{"AI 提效模板（邮件 / 周报 / PPT / 开会纪要）","Excel + AI 偷懒法","日常文书的 AI 写法","用 AI 整理信息 / 做决策","职场人 AI 必修技（从不会到会用）","AI 替代风险与转型思考"}	{"纯技术深挖（API / 开发 / 代码）",冷启动自媒体建议,"玄学 / 鸡汤 / 情绪价值","极限词 / 夸大宣传","非职场场景的 AI 娱乐（绘画 / 猫咪 / 虚拟女友）",讲大道理不给模板}	通过「可直接抄走的提效模板」起号；让普通职场人看懂 AI 且会用，不被时代落下	t	2026-04-19 09:24:45.931	2026-04-20 04:07:11.499	cmo6obip00000lpkhjc3c74t5
\.


--
-- Data for Name: BannedWordsOverride; Type: TABLE DATA; Schema: public; Owner: weiqi
--

COPY public."BannedWordsOverride" (id, "accountId", "disabledWords", "severityOverrides", "customWords", "createdAt", "updatedAt") FROM stdin;
cmo5k82ld0002jf6ctgsxzuce	\N	{}	{}	[]	2026-04-19 09:24:45.985	2026-04-19 12:59:00.197
\.


--
-- Data for Name: DailyInsight; Type: TABLE DATA; Schema: public; Owner: weiqi
--

COPY public."DailyInsight" (id, date, "accountId", summary, "topPerformers", suggestions, "createdAt") FROM stdin;
cmo5psb8h0001jf8yss8uv5qq	2026-04-19	cmo5k82jv0000jf6cdjspdzpc	近5篇笔记整体互动很弱，最高 CES 仅 5，且 3 篇为 0；内容明显集中在“AI写小红书文案/标题/封面”，与账号“职场人提效模板”主定位偏离，导致高曝光也难转化互动。	{post-24,post-25,post-28}	{"do": ["下期回到职场提效，做“AI写周报/邮件”可抄模板", "沿用“3分钟完成XX”钩子，但场景换成办公刚需任务", "用对比型结构写“不用AI vs 用AI”展示效率差异"], "avoid": ["少写小红书运营向题材，和目标职场人需求不够匹配", "不要只给抽象提示词，需配输入示例与成稿结果", "避免“爆款标题、去AI味”泛话题，价值感和保存率偏低"], "tryNew": ["试试“Excel报表清洗+AI总结”这类强需求场景", "可做“会议纪要转待办清单”一步步案例型笔记", "加入“AI替代风险下，普通岗位怎么补位”转型内容"]}	2026-04-19 12:00:28.38
cmo6ig4c80001lplgy9me6s1n	2026-04-20	cmo5k82jv0000jf6cdjspdzpc	近7篇里仅3篇有正向反馈，CES从32到5再到1，头部与尾部断层明显。表现最好的是“具体职场任务+明确压缩时长/结果”的提效题，纯提示词和偏自媒体场景内容连续3篇CES为0。	{post-33,post-24,post-25}	{"do": ["下期继续写周报、PRD、纪要这类高频职场任务", "沿用“原来多久→现在多久”强结果对比标题", "优先用Case-Study或HPSS骨架，给可直接抄走模板"], "avoid": ["不再主写爆款标题、去AI味这类泛提示词题材", "少做小红书封面、自媒体文案等偏博主场景内容", "避免只抛结论不落到具体岗位流程与输入输出"], "tryNew": ["试试Excel对账、周数据汇总的AI偷懒实战场景", "做“会议录音→纪要→待办清单”一条龙模板笔记", "补发HR招人、销售跟进、财务报表等岗位化案例"]}	2026-04-20 01:22:48.439
\.


--
-- Data for Name: MetricsSnapshot; Type: TABLE DATA; Schema: public; Owner: weiqi
--

COPY public."MetricsSnapshot" (id, "accountId", date, rows, "createdAt") FROM stdin;
cmo6m280g0001lp8s9t3gr5dr	cmo5k82jv0000jf6cdjspdzpc	2026-04-20	[{"ces": 32, "likes": 4, "saves": 8, "title": "我用AI把周报从1小时压到8分钟 💡", "views": 92, "postId": "post-33", "shares": 1, "follows": 2, "comments": 0, "coverCtr": 9.9, "impressions": 848, "avgWatchSeconds": 19}, {"ces": 0, "likes": 0, "saves": 0, "title": "3分钟做出专业级小红书封面", "views": 6, "postId": "post-28", "shares": 0, "follows": 0, "comments": 0, "coverCtr": 7.5, "impressions": 67, "avgWatchSeconds": 28}, {"ces": 0, "likes": 0, "saves": 0, "title": "1段提示词，批量出爆款标题", "views": 3, "postId": "post-27", "shares": 0, "follows": 0, "comments": 0, "coverCtr": 17.6, "impressions": 17, "avgWatchSeconds": 9}, {"ces": 0, "likes": 0, "saves": 0, "title": "一段提示词，去掉AI味", "views": 19, "postId": "post-26", "shares": 0, "follows": 0, "comments": 0, "coverCtr": 8.9, "impressions": 213, "avgWatchSeconds": 4}, {"ces": 1, "likes": 1, "saves": 0, "title": "AI写的文案vs人写的，你能分清吗？", "views": 91, "postId": "post-25", "shares": 0, "follows": 0, "comments": 0, "coverCtr": 8.1, "impressions": 416, "avgWatchSeconds": 6}, {"ces": 5, "likes": 1, "saves": 0, "title": "AI写小红书文案，3分钟从空白到成稿", "views": 27, "postId": "post-24", "shares": 0, "follows": 0, "comments": 1, "coverCtr": 39.4, "impressions": 68, "avgWatchSeconds": 27}]	2026-04-20 03:03:58.479
\.


--
-- Data for Name: Post; Type: TABLE DATA; Schema: public; Owner: weiqi
--

COPY public."Post" (id, "accountId", title, theme, body, tags, info, status, skeleton, "publishedAt", "postNotes", "buildsOn", "aigcLabeled", cards, brief, "selfCheck", critic, "screenshotExt", "screenshotUpdatedAt", "createdAt", "updatedAt") FROM stdin;
post-16	cmo5k82jv0000jf6cdjspdzpc	去AI味写作法	efficient-learn	很多人让AI写文案，问题不是不会写，是真人感太弱😅 一眼就能看出“这像AI写的”。\n\n我把这篇内容拆成最好用的一套：先从具体场景开头，再把长句拆短，段尾别急着总结，顺手补1-2个真实细节，味道马上就不一样了。\n\n你会发现，去AI味的关键，不是堆辞藻，而是像人一样说话：有时间、有地点、有动作，还有一点没说完的感觉。\n\n我还放了探店和工具测评两个改写例子，直接照着套就行。想要完整版5个场景提示词，评论区扣1，或者私信我“提示词”📩\n\n关注@奇哥讲AI，一起把内容效率拉满。	{#AI写作,#提示词,#文案改写,#小红书运营,#奇哥讲AI,#10倍速自媒体}	\N	draft	\N	\N	\N	\N	f	[{"id": "czbwh7v", "data": {"badge": "抄走就用", "subtitle": "7条规则让文案更自然", "titleMain": "去AI味", "titleAccent": "像真人在写"}, "type": "cover"}, {"id": "cz2f7r2", "data": {"items": [{"desc": "先写动作场景", "title": "场景开头"}, {"desc": "每句尽量18字内", "title": "短句表达"}, {"desc": "别急着下总结", "title": "结尾留钩"}, {"desc": "时间地点对话", "title": "加真细节"}, {"desc": "禁用AI味词", "title": "少用套话"}, {"desc": "", "title": ""}, {"desc": "", "title": ""}], "title": "7条硬规则", "fontSizes": {"itemGap": 30, "verticalAlign": "top"}}, "type": "list"}, {"id": "cdbtrg5", "data": {"items": [{"desc": "总是姐妹家人们", "title": "开头太假"}, {"desc": "一句话啰嗦到底", "title": "句子过长"}, {"desc": "段尾都在上价值", "title": "总爱总结"}, {"desc": "只有空泛形容词", "title": "没有细节"}, {"desc": "总是快去试试吧", "title": "结尾太硬"}], "title": "AI味破绽"}, "type": "list"}, {"id": "c54qmxx", "data": {"title": "场景01 探店", "afterText": "上周三加完班快十点，我路过楼下牛肉面店，随手点了一碗。汤是熬出来的香，不是味精味。", "sceneName": "探店改写", "afterLabel": "AFTER", "beforeText": "姐妹们！今天发现一家超好吃牛肉面！首先汤底浓郁，其次量大，价格也实惠，快去打卡～", "beforeLabel": "BEFORE"}, "type": "comparison"}, {"id": "c2k2pvc", "data": {"title": "场景02 测评", "afterText": "用之前我每天写文案2小时。用了一周，这周只花40分钟。最值的不是变快，是老板没再改语气。", "sceneName": "工具测评", "afterLabel": "AFTER", "beforeText": "家人们冲！今天安利一款超好用AI工具！界面简洁，功能强大，绝绝子，快去下载～", "beforeLabel": "BEFORE"}, "type": "comparison"}, {"id": "cts7ro1", "data": {"title": "3步直接用", "paragraphs": ["先保存这套提示词，后面反复能用。", "把你的原稿粘进去，再让AI按规则改。", "ChatGPT、Kimi、豆包都能跑。", "还不够像人，就补一句更口语化。"]}, "type": "content"}, {"id": "cytvg2c", "data": {"steps": [{"desc": "让我知道你想要", "emoji": "1️⃣", "title": "评论区扣1"}, {"desc": "我看到就发你", "emoji": "📩", "title": "私信提示词"}, {"desc": "AI爆款标题模板", "emoji": "🚀", "title": "下期预告"}], "title": "完整版领走", "subtitle": "5个场景提示词免费送", "nextPreview": "下期讲AI爆款标题提示词"}, "type": "cta"}]	null	null	null	\N	\N	2026-04-19 09:24:46.055	2026-04-19 16:30:06.626
post-19	cmo5k82jv0000jf6cdjspdzpc	1段提示词写爆款标题	warm-minimal	为什么有些笔记内容不差，还是没人点？🤔\n很多时候，问题真不在内容，而在标题。\n\n我把1000+爆款笔记标题拆了一遍，发现高点击标题基本都绕不开5种公式：数字、悬念、反差、痛点、身份代入。直接手写很费时间，但把公式塞进提示词里，AI就能帮你批量生成。⚡\n\n实操也很简单：复制提示词→补上你的主题→丢给ChatGPT/Kimi/豆包/DeepSeek，30秒就能出10个标题。\n\n如果你也经常卡在“内容写完了，但标题不会起”这一步，这套方法真的能省很多时间。📌\n评论区扣「标题」，送你50个爆款标题模板！	{#小红书标题,#AI写作,#爆款标题,#自媒体运营,#奇哥讲AI,#10倍速自媒体}	\N	draft	\N	\N	\N	\N	f	[{"id": "cmo9xq6", "data": {"badge": "标题干货", "subtitle": "30秒让AI帮你写10个标题", "titleMain": "1段提示词", "titleAccent": "批量出爆款标题"}, "type": "cover"}, {"id": "cu17mit", "data": {"title": "爆款标题提示词全文", "paragraphs": ["角色：研究了1000+篇小红书爆款的标题专家。根据我给的主题，用5个公式各生成2个标题（共10个）。", "① 数字冲击法：[数字]+[结果/变化]  ② 悬念钩子法：[反常识/疑问]+留白  ③ 对比反差法：[旧状态]vs[新状态]  ④ 痛点扎心法：[具体痛点]+[暗示解法]  ⑤ 身份代入法：[身份标签]+[共鸣场景]", "硬规则：每个标题不超过22字 · 必须有emoji但不超过2个 · 不用\\"建议/推荐/分享\\"弱动词 · 不要问号结尾 · 0.5秒内让人判断\\"跟我有关\\"", "我的主题是：____（在这里填你要写的内容）"]}, "type": "content"}, {"id": "ckpriaa", "data": {"items": [{"desc": "用数字放大结果感", "title": "数字冲击法"}, {"desc": "留悬念让人想点开", "title": "悬念钩子法"}, {"desc": "突出前后变化感", "title": "对比反差法"}, {"desc": "直接戳中用户困扰", "title": "痛点扎心法"}, {"desc": "让读者代入自己", "title": "身份代入法"}], "title": "5个标题公式"}, "type": "list"}, {"id": "c6g79p6", "data": {"title": "怎么用最省事", "paragraphs": ["先复制这套标题提示词，再把你的主题补在最后。", "丢给ChatGPT、Kimi、豆包或DeepSeek都能直接用。", "通常30秒左右，AI就能一次给你10个标题版本。", "不用自己死磕，先批量生成，再挑最顺眼的优化。"]}, "type": "content"}, {"id": "cp3re28", "data": {"title": "标题改写对比", "afterText": "写文案从2小时到20分钟，就靠这个免费工具 ✨\\n用了30天才发现，它最强的功能不是写文案\\n藏在巷子里8年的面馆，本地人都不想让你知道 🤫\\n15块一碗的牛肉面，肉比38块的还多", "sceneName": "AI改标题", "afterLabel": "AFTER  用公式改写", "beforeText": "推荐一款非常好用的AI写作工具\\n这款AI工具功能强大值得推荐\\n今天发现一家很好吃的面馆推荐给大家\\n分享一家我觉得很不错的宝藏小店", "beforeLabel": "BEFORE  AI原标题"}, "type": "comparison"}, {"id": "c4z0cer", "data": {"title": "为什么更容易爆", "paragraphs": ["爆款标题不是靠灵感，是靠公式先把点击欲拉起来。", "数字、反差、悬念、痛点、身份，都是高频有效元素。", "把这5种结构塞进提示词里，AI输出会稳定很多。", "你只要负责选题，标题生成这步直接交给AI。"]}, "type": "content"}, {"id": "ctn0yr7", "data": {"steps": [{"desc": "我会优先看到你", "emoji": "💬", "title": "评论扣标题"}, {"desc": "自动回复领取方式", "emoji": "📩", "title": "私信发标题"}, {"desc": "送你50个标题模板", "emoji": "📄", "title": "领取模板包"}, {"desc": "持续更新AI提效干货", "emoji": "⭐", "title": "顺手点关注"}], "title": "领模板用起来", "subtitle": "评论区扣标题，我私信发你", "nextPreview": "下期：3分钟用AI做专业封面"}, "type": "cta"}]	null	null	null	\N	\N	2026-04-19 09:24:46.068	2026-04-19 12:59:00.435
post-13	cmo5k82jv0000jf6cdjspdzpc	5个AI工具，效率直接拉满	ios-note	还在靠手动整理、反复搜索、熬夜改PPT？😵‍💫 这5个AI工具，真的能把效率拉高一大截。\n\n我建议你别贪多，先记住一个原则：一个工具解决一个高频场景。✍️\n\n比如写方案用ChatGPT，查资料用Perplexity，整理笔记用Notion AI，做汇报用Gamma，开会记录用Otter.ai。这样最容易快速上手，也最容易看到效果。⚡\n\n很多人觉得AI没用，本质上不是工具不行，而是没放到合适流程里。把重复、耗时、低创造性的工作交给AI，你才能把精力留给真正重要的思考。🧠\n\n先收藏，再挑一个今天就试。用对了，效率提升真的不是一点点。🚀	{#AI工具推荐,#效率提升,#办公效率,#自媒体干货,#职场效率,#奇哥讲AI,#10倍速自媒体}	\N	draft	\N	\N	\N	\N	f	[{"id": "co9jiba", "data": {"badge": "效率工具", "subtitle": "苹果备忘录风｜会用真的能省下大把时间", "titleMain": "5个提高效率的", "titleAccent": "AI工具推荐"}, "type": "cover"}, {"id": "c4okzbq", "data": {"items": [{"desc": "写方案、列提纲、做总结，一站式通用助手。", "title": "ChatGPT"}, {"desc": "会议纪要、知识整理、文档润色特别高效。", "title": "Notion AI"}, {"desc": "带来源检索答案，查资料比传统搜索更省时间。", "title": "Perplexity"}, {"desc": "输入主题自动生成PPT和文档，适合快速汇报。", "title": "Gamma"}, {"desc": "实时录音转文字，适合会议、访谈和课程整理。", "title": "Otter.ai"}], "title": "先收藏，这5个最值得上手"}, "type": "list"}, {"id": "ci5v6s9", "data": {"title": "每个工具怎么用，才真正提效", "paragraphs": ["ChatGPT最适合当全能助手。把任务、目标、限制条件一次性说清楚，它输出的内容会比随便问一句更可用。", "Notion AI适合做信息整理。开会后把零散笔记丢进去，让它帮你提炼待办、决策点和后续行动，省掉大量手动归纳时间。", "Perplexity适合查新信息。做选题、找案例、看行业动态时，直接看带引用来源的答案，能明显降低信息筛选成本。"]}, "type": "content"}, {"id": "cw3jpy7", "data": {"title": "同样是做周报，AI改写差距有多大", "afterText": "本周完成3项核心推进：1. 输出新版方案并完成第一次评审；2. 跟进项目排期，明确2个风险点；3. 协调跨部门会议并确认下周执行计划。下周重点聚焦方案优化与节点落地。", "sceneName": "周报整理", "afterLabel": "AFTER", "beforeText": "这周做了很多事，开了会、改了方案、跟进了项目，整体推进还可以，下周继续努力。", "beforeLabel": "BEFORE"}, "type": "comparison"}, {"id": "cxy6v85", "data": {"steps": [{"desc": "从写作、查资料、做汇报、记会议里选一个最常见任务。", "emoji": "1️⃣", "title": "先选场景"}, {"desc": "写作选ChatGPT，整理选Notion AI，检索选Perplexity。", "emoji": "2️⃣", "title": "再选工具"}, {"desc": "连续用3天，你会明显感受到时间和脑力被省下来。", "emoji": "3️⃣", "title": "马上实操"}], "title": "别只收藏，今天就开始用", "subtitle": "选1个工具，先解决你最耗时的那个任务", "nextPreview": "下期预告：普通人也能直接套用的5个AI高效提示词"}, "type": "cta"}]	null	null	null	\N	\N	2026-04-19 09:24:46.019	2026-04-19 12:59:00.28
post-14	cmo5k82jv0000jf6cdjspdzpc	1段提示词，去掉AI味	warm-minimal	是不是也遇到过这种情况：AI写得挺顺，但别人一看就说“这像AI写的”😅 其实问题不在内容本身，而在“AI味”太重。\n\n我这次专门拆了最容易暴露的 7 个特征，比如模板开头、句子太长、空话太多、细节太少、结尾太像完成任务。然后把这些反向写进一段提示词里，让 AI 改写时强制避开。\n\n结果很明显：文案更像真人分享，口语感更强，探店、测评、生活碎片都能直接套用✨ 如果你也总觉得 AI 文案“不自然”，这套真的建议试试。\n\n想要我整理好的完整版提示词包，评论区扣“1” or 私信我“提示词”📩	{#AI文案,#提示词,#小红书运营,#AI写作,#自媒体干货,#奇哥讲AI,#10倍速自媒体}	\N	draft	\N	\N	\N	\N	f	[{"id": "cml5u1b", "data": {"badge": "干货提示词", "subtitle": "看穿AI味的7个破绽，一次性改掉", "titleMain": "1段提示词", "titleAccent": "让AI文案像真人写"}, "type": "cover"}, {"id": "ct11wzi", "data": {"items": [{"desc": "", "title": "第一句必须是具体场景/动作，不要姐妹们开头"}, {"desc": "", "title": "每句话不超过 18 字，长句必须拆开"}, {"desc": "", "title": "每段结尾留钩子或转折，不要总结句"}, {"desc": "", "title": "必须加 1-2 个真实细节（时间/地点/对话"}, {"desc": "", "title": "emoji 不超过 3 个，只出现在转折处"}, {"desc": "", "title": "禁用：首先/其次/相信/希望/绝绝子"}, {"desc": "", "title": "结尾用半截话或问号，不要快去试试吧"}], "title": "AI文案最容易露馅的 7 个点", "fontSizes": {"bodyFontSize": 40}}, "type": "list"}, {"id": "cji5hc1", "data": {"title": "我怎么发现这个问题的？", "fontSizes": {"bodyFontSize": 44}, "paragraphs": ["上周我把一段 AI 写的探店文案发到群里，结果被同事秒认出来：这是不是 AI 写的？当场有点破防。", "后来我花了两周专门拆“AI味”到底从哪来，发现问题其实很集中，不是AI不会写，而是太容易写成模板腔。", "我就把这些问题反着写进提示词里，变成 AI 改写时必须遵守的规则。效果很直接，文案立马顺眼很多。"]}, "type": "content"}, {"id": "cr2hh4x", "data": {"title": "核心思路：不是重写，是避开破绽", "fontSizes": {"bodyFontSize": 44, "titleFontSize": 50}, "paragraphs": ["想让 AI 文案更像真人，不是让它写得更华丽，而是先把那些一眼假的习惯用法全部删掉。", "比如别用固定开场，别堆空泛形容词，别每段都做总结，尽量多给具体场景和生活化表达。", "你会发现，只要把这 7 条限制加进去，AI 生成的内容会自然很多，像真实用户在分享，而不是机器在输出。"]}, "type": "content"}, {"id": "cmwff2k", "data": {"title": "改写前后，对比最明显", "afterText": "周六下午路过这家咖啡店，门头不大，但里面挺安静。我点了杯桂花拿铁，第一口有点惊喜，不甜腻，适合坐一会儿发呆。", "fontSizes": {"bodyFontSize": 38}, "sceneName": "探店文案", "afterLabel": "AFTER", "beforeText": "家人们，今天一定要给大家分享一家绝绝子的宝藏咖啡店！环境非常高级，饮品也特别好喝，相信你们一定会喜欢，快去试试吧～", "beforeLabel": "BEFORE"}, "type": "comparison"}, {"id": "c2o83jk", "data": {"items": [{"desc": "把去AI味规则整段保存，后面改文案直接套。", "title": "第一步：复制提示词"}, {"desc": "把你现有内容放到“原文”位置，让 AI 按规则改。", "title": "第二步：贴入原文初稿"}, {"desc": "如果还不够自然，就加一句“再口语化一点”。", "title": "第三步：继续补一句"}, {"desc": "探店、工具测评、生活碎片、职场分享都能用。", "title": "适用场景很多"}, {"desc": "我现在大多数文案，平均改写一轮就能发。", "title": "通常一次就够用"}], "title": "这套提示词，直接这样用"}, "type": "list"}, {"id": "cwm1t0c", "data": {"steps": [{"desc": "让我知道你也想要这份去AI味提示词包。", "emoji": "💬", "title": "评论区扣“1”"}, {"desc": "我看到后会把整理好的版本发你。", "emoji": "📩", "title": "私信回复“提示词”"}, {"desc": "可以直接使用", "emoji": "👉", "title": "我看到就发你，免费领取"}], "title": "完整版提示词包，留言领", "subtitle": "含万能模板 + 5个场景示例 + 改写前后对照", "fontSizes": {"verticalAlign": "center"}, "nextPreview": "让AI写出爆款标题的1段提示词"}, "type": "cta"}]	null	null	null	\N	\N	2026-04-19 09:24:46.025	2026-04-19 12:59:00.294
post-15	cmo5k82jv0000jf6cdjspdzpc	让AI文案像真人在写	warm-minimal	AI 写文案最尴尬的，不是写不出来，是真有一股“机器味”😅\n很多人不是不会用 AI，而是不会让 AI 说人话。\n\n这篇我把核心思路整理成了小红书能直接套的版本：\n开头先写场景，句子尽量短，段尾别急着总结，再塞一点真实细节，真人感马上就出来了✨\n\n尤其是探店、测评、种草这几类内容，改掉“姐妹们”“首先其次”“快去试试吧”之后，观感真的差很多。\n\n你可以先收藏，下一次把自己的初稿贴进去试一遍。\n如果你想要我整理好的完整版提示词和更多场景模板，评论区扣个 1，或者私信我“提示词”📩	{#AI写作,#提示词,#小红书文案,#自媒体运营,#AI工具,#奇哥讲AI,#10倍速自媒体}	\N	draft	\N	\N	\N	\N	f	[{"id": "cymtgtu", "data": {"badge": "抄走就能用", "subtitle": "复制→粘贴→AI 就开始说人话", "fontSizes": {}, "titleMain": "让 AI 文案", "titleAccent": "没人看出是 AI 写的"}, "type": "cover"}, {"id": "csskp54", "data": {"items": [{"desc": "第一句直接上动作或画面，别再“姐妹们”开场", "title": "开头先写场景"}, {"desc": "每句尽量控制在 18 字内，长句必须拆开", "title": "一句别太长"}, {"desc": "段尾别急着总结，留转折、悬念更像真人", "title": "结尾留个钩子"}, {"desc": "补 1-2 个时间、地点、对话，文案立马有生活感", "title": "塞进真实细节"}, {"desc": "最多放 3 个，只在转折处点一下就够了", "title": "emoji 少一点"}, {"desc": "禁用首先、其次、相信、希望、绝绝子这类词", "title": "避开 AI 口头禅"}, {"desc": "", "title": "结尾用半截话或问号，不要快去试试吧"}], "title": "去 AI 味的 7 条硬规则", "fontSizes": {"verticalAlign": "spread"}}, "type": "list"}, {"id": "clm06k5", "data": {"items": [{"desc": "不是姐妹们，就是家人们，一看就很模板", "title": "开头永远像群发"}, {"desc": "动不动 30 多字，读起来没呼吸感", "title": "一句话太啰嗦"}, {"desc": "不是相信你会喜欢，就是希望对你有帮助", "title": "段尾总在总结"}, {"desc": "全是高级形容词，却没有真实时间地点", "title": "只有大词没细节"}, {"desc": "一句塞三四个表情，反而更假", "title": "emoji 乱飞"}, {"desc": "“快去试试吧”这类句子，AI 味最重", "title": "结尾像统一话术"}, {"desc": "", "title": "结尾必是 快去试试吧～"}], "title": "AI 文案最容易露馅的 7 个破绽"}, "type": "list"}, {"id": "cbtwfya", "data": {"title": "场景 01｜探店文案怎么改", "afterText": "上周三加完班，快十点了。路过楼下那家牛肉面，鬼使神差点了一碗。汤是熬骨头的香，不是味精冲的假香。从那天起，我回购了三次…", "fontSizes": {"verticalAlign": "center"}, "sceneName": "探店", "afterLabel": "AFTER", "beforeText": "姐妹们！今天发现一家超级无敌好吃的牛肉面！首先汤底巨浓郁，其次量大，最后价格超实惠。相信你也会爱上，快去打卡～", "beforeLabel": "BEFORE"}, "type": "comparison"}, {"id": "cdcfls0", "data": {"title": "场景 02｜工具测评怎么改", "afterText": "用之前我每天写文案 2 小时。用了一周，这周只花 40 分钟。省下的时间够我追完一部剧。最值的不是快——老板没再让我改语气…", "sceneName": "工具测评", "afterLabel": "AFTER", "beforeText": "家人们冲呀！今天安利一款超好用的 AI 工具！首先界面超级简洁，其次功能非常强大。绝绝子，yyds！快去下载～", "beforeLabel": "BEFORE"}, "type": "comparison"}, {"id": "che750q", "data": {"title": "3 步直接上手", "fontSizes": {"bodyFontSize": 50}, "paragraphs": ["第 1 步，先保存这套提示词。你可以直接照着抄，也可以截图留着备用。", "第 2 步，把你的原文贴在提示词后面。别重写，直接丢初稿就行。", "第 3 步，交给 AI 改写。ChatGPT、Kimi、豆包、DeepSeek 都能用。", "如果改完还不够像真人，再补一句：再口语化一点，像真实博主在说话。"]}, "type": "content"}, {"id": "c80pftz", "data": {"steps": [{"desc": "让我知道你想要这套去 AI 味提示词", "emoji": "1️⃣", "title": "评论区扣 1"}, {"desc": "我看到后会把完整版发你", "emoji": "💬", "title": "私信回复“提示词”"}, {"desc": "以后写探店、测评、种草都能直接套用", "emoji": "📌", "title": "先收藏这篇"}], "title": "完整版提示词，免费送", "subtitle": "Word 版＋5 个场景模板，评论区私信都能领", "nextPreview": "下期预告：AI 爆款标题提示词"}, "type": "cta"}]	null	null	null	\N	\N	2026-04-19 09:24:46.032	2026-04-19 12:59:00.308
post-17	cmo5k82jv0000jf6cdjspdzpc	AI文案去味术	hand-account	AI写出来的文案，为什么总有一股“机器味”？😅 其实问题不在AI，而在你给它的规则不够像真人。\n\n这次我把“去AI味”的核心方法，压成了能直接套用的卡片版：开头先写场景，句子要短，段尾别急着总结，还要塞进一点真实细节。这样改完，文案会立刻像人写的。\n\n我还放了2个最常见场景：探店、工具测评。你一对比就能看出来，真人感不是靠堆形容词，而是靠具体时间、动作、语气转折✨\n\n想要完整版提示词，评论区扣1，或者私信我“提示词”～\n我把5个场景版本一起发你，拿去直接用！	{#AI写作,#提示词,#小红书文案,#自媒体运营,#奇哥讲AI,#10倍速自媒体}	\N	draft	\N	\N	\N	\N	f	[{"id": "cibm54q", "data": {"badge": "抄走就用", "subtitle": "复制粘贴就能去AI味", "titleMain": "AI文案", "titleAccent": "像真人在写"}, "type": "cover"}, {"id": "cq3ht4t", "data": {"items": [{"desc": "首句写动作别喊人", "title": "场景开头"}, {"desc": "每句别超18字", "title": "短句表达"}, {"desc": "别用总结收尾", "title": "段尾留钩"}, {"desc": "加时间地点对话", "title": "真实细节"}, {"desc": "禁用首先绝绝子", "title": "少用套话"}, {"desc": "", "title": ""}], "title": "7条硬规则"}, "type": "list"}, {"id": "cbce78u", "data": {"items": [{"desc": "总是姐妹家人们", "title": "喊人开头"}, {"desc": "一句话啰嗦到底", "title": "句子太长"}, {"desc": "总写相信希望", "title": "结尾总结"}, {"desc": "全是空泛大词", "title": "没有细节"}, {"desc": "总叫人快去试试", "title": "结尾太满"}], "title": "7个破绽"}, "type": "list"}, {"id": "ccc2v2l", "data": {"title": "场景01 探店", "afterText": "上周三加完班，快十点了。路过楼下那家牛肉面，就进去点了一碗。汤是骨头香，不是味精味。后来我又回购了三次…", "fontSizes": {"verticalAlign": "spread"}, "sceneName": "探店改写", "afterLabel": "AFTER", "beforeText": "姐妹们！今天发现一家牛肉面。首先汤底浓，其次量大，价格也实惠。相信你会爱上，快去打卡～", "beforeLabel": "BEFORE"}, "type": "comparison"}, {"id": "cjiedml", "data": {"title": "场景02 测评", "afterText": "用之前我每天写文案2小时。用了一周，这周只花40分钟。最值的不是更快，是老板没再让我改语气…", "sceneName": "工具测评", "afterLabel": "AFTER", "beforeText": "家人们冲呀！今天安利一款AI工具。首先界面简洁，其次功能强大。绝绝子，快去下载～", "beforeLabel": "BEFORE"}, "type": "comparison"}, {"id": "cmxg39z", "data": {"title": "3步就能用", "paragraphs": ["先保存这套提示词，直接抄。", "把你的原文贴在提示词后面。", "丢给ChatGPT或Kimi改写。", "还不够像人，就补一句再口语化。"]}, "type": "content"}, {"id": "c1gyyno", "data": {"steps": [{"desc": "评论区留言就行", "emoji": "👆", "title": "评论扣1"}, {"desc": "发我提示词三个字", "emoji": "📩", "title": "私信回复"}, {"desc": "Word版免费领", "emoji": "🎁", "title": "看到就发"}], "title": "完整版免费送", "subtitle": "5个场景提示词", "nextPreview": "下期：AI爆款标题提示词"}, "type": "cta"}]	null	null	null	\N	\N	2026-04-19 09:24:46.06	2026-04-19 12:59:00.381
post-26	cmo5k82jv0000jf6cdjspdzpc	一段提示词，去掉AI味	warm-minimal		{}	（补录的老笔记，无卡片数据）	published	\N	2026-04-12 04:00:00	\N	\N	f	[]	null	null	null	\N	\N	2026-04-19 09:24:46.116	2026-04-19 12:59:00.547
post-32	cmo5k82jv0000jf6cdjspdzpc	新笔记	logic-visual		{#奇哥讲AI,#10倍速自媒体}	\N	draft	\N	\N	\N	\N	f	[{"id": "c1", "data": {"badge": "", "subtitle": "", "fontSizes": {}, "titleMain": "", "titleAccent": ""}, "type": "cover"}, {"id": "c2", "data": {"steps": [{"desc": "", "emoji": "👆", "title": ""}], "title": "", "subtitle": "", "fontSizes": {}, "nextPreview": ""}, "type": "cta"}]	null	null	null	\N	\N	2026-04-19 12:58:48.087	2026-04-19 12:59:00.658
post-21	cmo5k82jv0000jf6cdjspdzpc	3分钟做AI封面	solid-clean	做小红书最容易卡住的一步，其实就是封面。很多人内容不错，但封面太普通，直接影响点击率😅\n\n这次我把最实用的方法压缩成一套：1段万能提示词 + 4类封面公式 + 3步操作法。不会设计、不会PS，也能快速做出像样的封面。\n\n重点就几个：一定做竖版3:4、上方留标题区、配色偏明亮温暖、并且提醒AI不要生成文字。教程、种草、探店、日常这4类都能直接套。\n\n如果你也想把封面效率拉满，先收藏这篇🔖 下次发笔记前直接翻。想要我整理好的封面提示词模板，评论区或私信我“封面”就行～	{#小红书封面,#AI绘图,#小红书运营,#AI提示词,#奇哥讲AI,#10倍速自媒体}	\N	draft	\N	\N	\N	\N	f	[{"id": "c59o89g", "data": {"badge": "抄走就用", "subtitle": "0基础也能做，不用PS", "titleMain": "3分钟做出", "titleAccent": "专业级封面"}, "type": "cover"}, {"id": "ckapo36", "data": {"title": "万能提示词", "paragraphs": ["先设定角色：你是专业封面设计师。", "让AI按小红书竖版3:4出图。", "画面要干净，上方1/3留标题区。", "配色明亮温暖，符合小红书审美。", "风格可选插画、实拍感或3D卡通。", "重点加一句：画面里不要出现文字。", "最后补上你的主题和内容类型。"]}, "type": "content"}, {"id": "cktajw0", "data": {"items": [{"desc": "纯色底+大标题+图标", "title": "教程干货"}, {"desc": "产品实拍+柔光+小物", "title": "种草推荐"}, {"desc": "近景特写+暖色+光影", "title": "探店美食"}, {"desc": "插画或3D+生活场景", "title": "日常分享"}], "title": "4类封面公式"}, "type": "list"}, {"id": "c4jvgkf", "data": {"title": "教程类对比", "afterText": "紫粉渐变底+立体图标，标题更醒目，整体像专业设计，点击欲直接上来。", "sceneName": "教程干货", "afterLabel": "AFTER", "beforeText": "白底黑字，像文档截图。排版没层次，划过去就想跳过。", "beforeLabel": "BEFORE"}, "type": "comparison"}, {"id": "cg7htv7", "data": {"title": "种草类对比", "afterText": "AI做出柔光实拍风，背景干净高级，产品更突出，一眼就想点进去看。", "sceneName": "好物种草", "afterLabel": "AFTER", "beforeText": "手机随手拍，光线暗又杂。产品不突出，没有氛围感，很容易被淹没。", "beforeLabel": "BEFORE"}, "type": "comparison"}, {"id": "csfhgkr", "data": {"items": [{"desc": "套模板，填主题类型", "title": "复制提示词"}, {"desc": "选竖版3:4，多生成几张", "title": "丢给AI出图"}, {"desc": "醒图黄油Canva都能做", "title": "再加标题字"}, {"desc": "补一句更高级或更温暖", "title": "不满意重出"}], "title": "3步做封面"}, "type": "list"}, {"id": "cd8ewkh", "data": {"steps": [{"desc": "评论区扣封面", "emoji": "💬", "title": "评论封面"}, {"desc": "发我关键词封面", "emoji": "📩", "title": "私信封面"}, {"desc": "我看到就发你资料包", "emoji": "🎁", "title": "免费领取"}], "title": "封面包免费送", "subtitle": "评论或私信领模板", "nextPreview": "下期教你用AI做图文排版"}, "type": "cta"}]	null	null	null	\N	\N	2026-04-19 09:24:46.078	2026-04-19 12:59:00.479
post-23	cmo5k82jv0000jf6cdjspdzpc	3分钟做AI封面	hand-account	不会PS，也能把小红书封面做得像专业设计✨ 这次我把最实用的方法压缩成一套：1段万能提示词 + 4类封面公式 + 3步出图法，真的很适合0基础直接上手。核心就一句：先让AI出干净底图，再自己加标题字，效率会高很多📌 教程类、种草类、探店类、日常类都能套用。尤其记得一个重点：提示词里一定写“不要生成任何文字”，不然后期很难救。想做出更像爆款的封面，直接照着这篇抄就行～ 手账气泡风也很适合现在的小红书审美，收藏起来，下次发笔记前翻一遍就够了💡	{#AI做封面,#小红书封面,#AI绘图提示词,#自媒体干货,#奇哥讲AI,#10倍速自媒体}	\N	draft	\N	\N	\N	\N	f	[{"id": "cvb8kz3", "data": {"badge": "干货合集", "subtitle": "0基础不用PS，直接抄", "titleMain": "3分钟做", "titleAccent": "专业级封面"}, "type": "cover"}, {"id": "c0obt9i", "data": {"title": "万能提示词", "fontSizes": {"bodyFontSize": 44}, "paragraphs": ["先让AI当你的小红书封面设计师。", "尺寸设3:4竖版，适配小红书。", "画面要干净，上方1/3留白放标题。", "配色选明亮暖色，更符合平台审美。", "风格可选插画、实拍感或3D卡通。", "重点：不要生成任何文字。", "最后补上你的主题和内容类型。"]}, "type": "content"}, {"id": "cx51oy6", "data": {"items": [{"desc": "渐变底+大标题+图标元素", "title": "教程干货类"}, {"desc": "产品实拍+柔光+氛围小物", "title": "种草推荐类"}, {"desc": "近景特写+暖色+光影感", "title": "探店美食类"}, {"desc": "插画或3D+生活场景", "title": "日常分享类"}], "title": "4类封面公式", "fontSizes": {"bodyFontSize": 44}}, "type": "list"}, {"id": "cjojzld", "data": {"title": "教程类对比", "afterText": "紫粉渐变底+立体图标，标题更醒目，配色更舒服。整体像专业设计，点击欲明显提升。", "fontSizes": {"bodyFontSize": 40}, "sceneName": "教程干货", "afterLabel": "AFTER", "beforeText": "白底黑字，像文档截图。字体单一，排版没层次，划过去几乎没有点击欲。", "beforeLabel": "BEFORE"}, "type": "comparison"}, {"id": "cuxqlqa", "data": {"title": "种草类对比", "afterText": "AI做出实拍风，柔光质感更高级。产品居中，周围有氛围小物，一眼就想点进去看。", "fontSizes": {"bodyFontSize": 42}, "sceneName": "好物种草", "afterLabel": "AFTER", "beforeText": "手机随手拍，光线暗、背景乱，产品不突出。像朋友圈随拍，很难让人停下来。", "beforeLabel": "BEFORE"}, "type": "comparison"}, {"id": "cz07yms", "data": {"items": [{"desc": "填上主题和内容类型", "title": "复制提示词"}, {"desc": "选3:4竖版，多生成几张", "title": "丢给AI出图"}, {"desc": "文字放上方1/3更顺眼", "title": "再加标题字"}, {"desc": "补一句更高级或更温暖", "title": "不满意就重调"}], "title": "3步出图法", "fontSizes": {"bodyFontSize": 44}}, "type": "list"}, {"id": "cpadyup", "data": {"steps": [{"desc": "扣个封面", "emoji": "💬", "title": "评论区留言"}, {"desc": "回复封面", "emoji": "📩", "title": "私信我"}, {"desc": "我看到就发你", "emoji": "🎁", "title": "免费领取"}, {"desc": "下次做封面直接翻", "emoji": "🔖", "title": "先收藏"}], "title": "封面模板送你", "subtitle": "评论或私信关键词领取", "fontSizes": {"bodyFontSize": 40}, "nextPreview": "下期：AI一键做图文排版"}, "type": "cta"}]	null	null	null	\N	\N	2026-04-19 09:24:46.082	2026-04-19 12:59:00.493
post-24	cmo5k82jv0000jf6cdjspdzpc	AI写小红书文案，3分钟从空白到成稿	warm-minimal		{}	（补录的老笔记，无卡片数据）	published	\N	2026-04-02 04:00:00	\N	\N	f	[]	null	null	null	\N	\N	2026-04-19 09:24:46.086	2026-04-19 12:59:00.507
post-25	cmo5k82jv0000jf6cdjspdzpc	AI写的文案vs人写的，你能分清吗？	warm-minimal		{}	（补录的老笔记，无卡片数据）	published	\N	2026-04-06 04:00:00	\N	\N	f	[]	null	null	null	\N	\N	2026-04-19 09:24:46.112	2026-04-19 12:59:00.536
post-27	cmo5k82jv0000jf6cdjspdzpc	1段提示词，批量出爆款标题	warm-minimal		{}	（补录的老笔记，无卡片数据）	published	\N	2026-04-13 04:00:00	\N	\N	f	[]	null	null	null	\N	\N	2026-04-19 09:24:46.12	2026-04-19 12:59:00.577
post-28	cmo5k82jv0000jf6cdjspdzpc	3分钟做出专业级小红书封面	warm-minimal		{}	（补录的老笔记，无卡片数据）	published	\N	2026-04-14 04:00:00	\N	\N	f	[]	null	null	null	\N	\N	2026-04-19 09:24:46.123	2026-04-19 12:59:00.592
post-30	cmo5k82jv0000jf6cdjspdzpc	AI封面逆袭	warm-minimal	同一篇笔记，内容一字没改，为什么点击率能从3%到40%？答案可能不是你内容不行，而是封面太吃亏了😅\n\n这次我把做封面的核心方法拆成了几张卡：怎么写万能提示词、不同内容该选哪种封面风格、以及我自己踩过的3个坑。真的很适合想提升小红书点击率的人直接照抄。\n\n重点记住3件事：竖版3:4、上方1/3留白、不要生成文字。剩下的交给AI，效率会快非常多✨\n\n如果你也总在封面上卡半天，这篇先收藏。下次发笔记前，先把封面升级一遍，说不定数据就不一样了🔥	{#AI做封面,#小红书运营,#提示词,#AI绘图,#奇哥讲AI,#10倍速自媒体}	\N	draft	\N	\N	\N	\N	f	[{"id": "cpyej97", "data": {"badge": "封面改造", "subtitle": "", "titleMain": "左边是我做的封面，右边是AI做的", "titleAccent": "差距大到离谱"}, "type": "cover"}, {"id": "cck8vxw", "data": {"title": "封面对比", "afterText": "AI做的封面：暖色渐变、画面干净、有视觉重点，同一篇内容点击率冲到40%。", "fontSizes": {"bodyFontSize": 40, "titleFontSize": 46}, "sceneName": "同篇笔记", "afterLabel": "AFTER", "beforeText": "自己做的封面：白底黑字，像Word截图，设计感很弱，点击率只有3%。", "beforeLabel": "BEFORE"}, "type": "comparison"}, {"id": "cuqi89a", "data": {"title": "万能提示词", "fontSizes": {"bodyFontSize": 42}, "paragraphs": ["先给AI一个明确身份：你是小红书封面设计师。", "比例直接写竖版3:4，不然后期很容易被裁坏。", "要求画面干净，上方1/3留白，方便后面加标题。", "配色建议写明亮温暖，更适合小红书点击感。", "一定补一句：不要生成任何文字，避免乱码翻车。", "最后再填两个变量：我的主题、内容类型。"]}, "type": "content"}, {"id": "ckx706m", "data": {"items": [{"desc": "渐变底+大标题+图标", "title": "教程干货"}, {"desc": "实拍质感+柔光+小物件", "title": "种草推荐"}, {"desc": "近景特写+暖色氛围", "title": "探店美食"}, {"desc": "3D卡通+生活场景", "title": "日常分享"}], "title": "4类封面公式", "fontSizes": {"bodyFontSize": 46}}, "type": "list"}, {"id": "c785g62", "data": {"items": [{"desc": "填主题和内容类型", "title": "第1步 写提示词"}, {"desc": "选竖版3:4，不满意重来", "title": "第2步 AI出图"}, {"desc": "文字放上方1/3最稳", "title": "第3步 加标题"}, {"desc": "从30分钟缩到2分钟", "title": "效率变化"}], "title": "2分钟3步法", "fontSizes": {"bodyFontSize": 50}}, "type": "list"}, {"id": "cx65bdn", "data": {"items": [{"desc": "不写会生成乱码字", "title": "别忘禁文字"}, {"desc": "小红书发图易裁坏", "title": "别用横版图"}, {"desc": "不给标题留位置", "title": "别把画面塞满"}], "title": "3个避坑点", "fontSizes": {"bodyFontSize": 50}}, "type": "list"}, {"id": "cam226g", "data": {"steps": [{"desc": "你平时用什么做封面", "emoji": "💬", "title": "评论区聊聊"}, {"desc": "下次做封面直接照着用", "emoji": "🔖", "title": "先收藏这篇"}, {"desc": "继续学AI提效方法", "emoji": "👀", "title": "关注奇哥"}], "title": "封面别硬做", "subtitle": "先把点击率救回来", "fontSizes": {"bodyFontSize": 46}, "nextPreview": "下期：AI做整套图文排版"}, "type": "cta"}]	null	null	null	\N	\N	2026-04-19 09:24:46.132	2026-04-19 12:59:00.634
post-20	cmo5k82jv0000jf6cdjspdzpc	3分钟做AI封面	solid-clean	不会PS，也能做出像设计师做的小红书封面✨这篇我把最实用的方法压缩成了几个步骤：先用万能提示词，让AI按小红书封面逻辑出图；再根据内容类型，直接套4类高频公式；最后用醒图、黄油相机或Canva加标题就行。真的很适合0基础新手📌重点记住：3:4竖版、上方留白、暖色干净、别让AI生成文字。你只要会填主题，基本就能稳定出图。建议先收藏，做封面时直接照着抄，效率真的能提升一大截🚀	{#AI做封面,#小红书运营,#AI绘图,#小红书干货,#奇哥讲AI,#10倍速自媒体}	\N	draft	\N	\N	\N	\N	f	[{"id": "ch3oric", "data": {"badge": "干货合集", "subtitle": "0基础也能直接套用", "titleMain": "3分钟做", "titleAccent": "专业级封面"}, "type": "cover"}, {"id": "czxsd7g", "data": {"title": "万能提示词", "paragraphs": ["先让AI扮演小红书封面设计师。", "尺寸设为3:4竖版，适配小红书。", "画面要干净，上方1/3留白放标题。", "配色选明亮暖色，更符合平台审美。", "风格可选插画、实拍质感或3D卡通。", "重点：不要生成任何文字。", "最后补上你的主题和内容类型。"]}, "type": "content"}, {"id": "ctmcsdy", "data": {"items": [{"desc": "纯色渐变底+大标题+图标", "title": "教程干货"}, {"desc": "产品实拍风+柔光+小物", "title": "种草推荐"}, {"desc": "近景特写+暖色+氛围光", "title": "探店美食"}, {"desc": "插画或3D+生活场景", "title": "日常分享"}], "title": "4类封面公式"}, "type": "list"}, {"id": "cz516at", "data": {"title": "教程类对比", "afterText": "渐变背景加3D图标，标题更醒目，配色舒服又专业，一眼就像精心设计过。", "sceneName": "教程干货", "afterLabel": "AFTER", "beforeText": "白底黑字，像文档截图。排版没层次，设计感弱，滑过去根本不想点。", "beforeLabel": "BEFORE"}, "type": "comparison"}, {"id": "corssw2", "data": {"title": "种草类对比", "afterText": "AI做出柔光实拍风，背景干净高级，产品更聚焦，一眼就有点进去的冲动。", "sceneName": "好物种草", "afterLabel": "AFTER", "beforeText": "手机随手拍，光线暗背景乱，产品不突出，像朋友圈记录，很难被记住。", "beforeLabel": "BEFORE"}, "type": "comparison"}, {"id": "csy57mv", "data": {"items": [{"desc": "填入主题和内容类型", "title": "复制提示词"}, {"desc": "选3:4竖版，多生成几张", "title": "丢给AI出图"}, {"desc": "文字放上方1/3更清爽", "title": "后期加标题"}, {"desc": "补一句更高级或更温暖", "title": "不满意重来"}], "title": "3步出图法"}, "type": "list"}, {"id": "csbrfyf", "data": {"steps": [{"desc": "评论区扣个封面", "emoji": "💬", "title": "评论封面"}, {"desc": "私信回复封面", "emoji": "📩", "title": "私信封面"}, {"desc": "我看到就发你素材包", "emoji": "🎁", "title": "免费领取"}], "title": "封面模板送你", "subtitle": "评论或私信领免费素材", "nextPreview": "下期讲AI一键做图文排版"}, "type": "cta"}]	null	null	null	\N	\N	2026-04-19 09:24:46.072	2026-04-19 12:59:00.452
post-34	cmo5k82jv0000jf6cdjspdzpc	周报1小时压到8分钟	warm-minimal	我直接说结论。周报这事，运营岗真没必要每周硬耗 1 小时。\n\n你大概率也经历过：周五傍晚翻群聊、翻表格、翻会议纪要，脑子里明明有东西，一打开文档还是卡住。写短了像没干活，写长了主管又懒得看。很烦。\n\n上周三晚上 9 点，我在公司茶水间拿着 13 寸 MacBook 改周报，突然发现自己前 35 分钟都花在“找素材”上，不是在“写内容”。我就把动作拆了。先别硬写。\n\n第一步，把群聊整理。我会把本周相关群里的消息捞出来，只留 3 类：已经完成的结果、推进中的动作、卡住的事项。像“已上线活动页，CTR 到 3.8%”“跟设计确认过 2 版 banner”“渠道投放还差法务确认”。这一步我试了 7 次，发现群聊原样丢给 AI 没用，信息太脏。\n\n我一开始傻乎乎地把 200 多条群聊整段丢进去，结果它把同事吐槽和表情包语气也写进周报，尴尬了半小时。后来我学乖了，先手动删闲聊，再按项目分段贴进去。干净很多。\n\n第二步，列 3 块内容。别贪多，就写：本周结果、关键动作、下周计划。结果写数据，动作写推进，计划写时间点。短一点。运营和产品都适合，因为这两个岗的周报，核心不是抒情，是让别人 30 秒扫到进展和风险。\n\n第三步，直接套提示词模板："你是我的直属主管，请帮我把下面信息整理成周报，分为本周结果、关键动作、下周计划三块；语气简洁，像真实职场汇报；保留数字，不编造数据；每块 3 条内，每条不超过 30 字；如果信息重复，帮我合并。原始信息如下：……" 我现在基本 8 分钟能出一版，后面只手改风险提醒和一句结论。\n\n这套东西不花哨。它省下来的，不只是写字时间，还有你每周那种“我这周到底干了啥”的内耗。你那边写周报，卡在整理材料，还是卡在下笔这一步？	{#奇哥讲AI,#AI提效,#职场AI,#AI办公,#运营提效,#职场人}	\N	draft	hpss-i	\N	\N	\N	f	[{"id": "cmscqmb", "data": {"badge": "运营实操", "subtitle": "运营和产品都能直接抄", "titleMain": "周报1小时", "titleAccent": "压到8分钟"}, "type": "cover"}, {"id": "cl72wpe", "data": {"title": "我咋做的", "paragraphs": ["别再对着空白文档硬憋周报。", "我把群聊先整理，再让AI归纳。", "核心就3步，运营岗很适合。", "一开始我也踩坑，写出一堆废话。", "改完模板后，速度才稳下来。"]}, "type": "content"}, {"id": "c00ifzn", "data": {"items": [{"desc": "按项目捞进展、问题、结论", "title": "先清群聊"}, {"desc": "结果、动作、下周计划", "title": "分成3块"}, {"desc": "限定口吻、字数、输出格式", "title": "套提示词"}, {"desc": "把风险和阻塞手动改清楚", "title": "补人话"}, {"desc": "关键数据别让AI乱编", "title": "留证据"}], "title": "3步压时间"}, "type": "list"}, {"id": "c3y7lky", "data": {"title": "周报前后对比", "afterText": "群聊先分桶，AI按结果/动作/计划输出初稿，我只改风险和数字，8分钟能交一版，主管也更容易扫完。", "sceneName": "运营周报", "afterLabel": "AFTER", "beforeText": "翻群聊20分钟，开文档发呆15分钟，东拼西凑写25分钟，常把过程写太多，结果没人愿意看。", "beforeLabel": "BEFORE"}, "type": "comparison"}, {"id": "cb03onp", "data": {"steps": [{"desc": "只留本周有效信息", "emoji": "👆", "title": "捞群聊"}, {"desc": "结果动作下周计划", "emoji": "📝", "title": "分3块"}, {"desc": "让AI先出一版", "emoji": "🤖", "title": "喂模板"}], "title": "拿走就用", "subtitle": "照着这套先跑一周", "nextPreview": "下期我把周报提示词拆开讲"}, "type": "cta"}]	{"angle": "运营岗实操", "style": "同事语气", "topic": "我用 AI 把周报 1 小时压到 8 分钟", "points": ["第一步：把群聊整理", "第二步：列 3 块内容", "第三步：提示词模板"], "audience": "运营/产品同学", "insights": []}	{"selfMock": "我一开始傻乎乎地把 200 多条群聊整段丢进去，结果它把同事吐槽和表情包语气也写进周报，尴尬了半小时。", "timeAnchor": "上周三晚上 9 点", "brandAnchor": "13 寸 MacBook", "numberAnchor": "我现在基本 8 分钟能出一版", "skeletonUsed": "hpss-i"}	{"scores": {"hook": 8, "risk": 10, "detail": 10, "emotion": 7, "variety": 10, "structure": 9, "interaction": 10}, "totalScore": 91, "rulesFailed": [], "rulesPassed": ["句式多样：句长标准差 24.5 (目标≥15) · 短句(≤8字)占比 28% (目标≥25%)", "细节锚点：锚点 4/4 (时间:✓ 数字:✓ 品牌/地点:✓ 翻车:✓)", "违禁词风险：block 0 · warn 0", "互动设计：结尾问号:✓ 套话收尾:✓"], "highRiskWords": [], "rewriteSuggestions": ["开头加翻车细节，情绪再猛一点", "前30字加入“35分钟都在找素材”", "结尾补一句反问或吐槽增强互动"]}	\N	\N	2026-04-19 11:52:45.367	2026-04-19 11:53:42.389
post-29	cmo5k82jv0000jf6cdjspdzpc	封面一换点击暴涨	warm-minimal	同一篇笔记，内容一个字没改，只换了封面，点击率能从3%到40%🔥 这不是玄学，核心就是：封面先决定别人会不会点。\\n\\n我把自己踩过的坑和能直接抄的思路，整理成这套卡片了：万能提示词、4类封面公式、2分钟出图流程、还有最容易翻车的3个坑。\\n\\n如果你也经常遇到“内容写了很久，结果没人点开”的情况，先别急着怀疑内容，很可能问题就出在封面。📌\\n\\n收藏这一篇，下次做小红书封面直接照着用。想要我继续拆更多AI做图实操，记得关注 @奇哥讲AI ✨	{#小红书封面,#AI做图,#小红书运营,#提示词,#奇哥讲AI,#10倍速自媒体}	\N	draft	\N	\N	\N	\N	f	[{"id": "c6dktt9", "data": {"badge": "封面改造", "subtitle": "只换封面 点击率从3%到40%", "titleMain": "左我右AI", "titleAccent": "差距太离谱"}, "type": "cover"}, {"id": "c2nuhfg", "data": {"title": "万能提示词", "paragraphs": ["你是专业的小红书封面设计师。", "根据我的需求，生成AI绘图prompt。", "要求：竖版3:4，画面干净。", "上方1/3留白，配色明亮温暖。", "重点加一句：不要生成任何文字。", "我的主题是：____ 内容类型：____"]}, "type": "content"}, {"id": "cq855sa", "data": {"title": "真实案例对比", "afterText": "换成AI封面后，渐变背景、3D图标、柔光质感都上来了。同样内容没改字，教程点击率到40%，日常图也更想点开。", "sceneName": "同篇笔记", "afterLabel": "AFTER", "beforeText": "白底黑字、像Word截图。教程笔记曝光60，点击率只有3%。日常分享用随手拍，光线暗，用户直接划走。", "beforeLabel": "BEFORE"}, "type": "comparison"}, {"id": "cibghs5", "data": {"items": [{"desc": "渐变底+大标题+图标", "title": "教程干货"}, {"desc": "实拍质感+柔光+小物", "title": "种草推荐"}, {"desc": "近景特写+暖色氛围", "title": "探店美食"}, {"desc": "3D卡通+生活场景", "title": "日常分享"}], "title": "4类封面公式"}, "type": "list"}, {"id": "cw9g3w6", "data": {"items": [{"desc": "套模板，填主题和类型", "title": "1.写提示词"}, {"desc": "选竖版3:4，不满意重来", "title": "2.AI出图"}, {"desc": "用醒图，字放上方1/3", "title": "3.加标题字"}, {"desc": "以前30分钟，现在2分钟", "title": "效率对比"}], "title": "2分钟3步出图"}, "type": "list"}, {"id": "c22r75k", "data": {"items": [{"desc": "不然AI会生成乱码", "title": "别忘禁文字"}, {"desc": "横版发出会被裁坏", "title": "一定竖版3:4"}, {"desc": "不然后期没地方放标题", "title": "上方留白"}], "title": "避坑3件事"}, "type": "list"}, {"id": "cmb70cd", "data": {"steps": [{"desc": "你平时用什么做封面", "emoji": "💬", "title": "评论区聊聊"}, {"desc": "下次做封面直接翻这篇", "emoji": "🔖", "title": "先收藏"}, {"desc": "继续学AI提效做内容", "emoji": "👀", "title": "关注奇哥"}], "title": "封面别硬做", "subtitle": "同样内容 换封面命运就不同", "nextPreview": "下期：AI 10分钟搞定整套排版"}, "type": "cta"}]	null	null	null	\N	\N	2026-04-19 09:24:46.128	2026-04-19 12:59:00.61
post-31	cmo5k82jv0000jf6cdjspdzpc	封面一换点击暴涨	warm-minimal	很多人笔记没流量，不一定是内容差，可能只是封面太普通了。😅\n我这次复盘发现：同一篇内容，正文一字没改，只把封面从“白底黑字”换成AI生成的暖色感封面，点击率直接从3%拉到40%。\n\n核心就3件事：\n1️⃣ 先用对比思路做封面\n2️⃣ 提示词里写清竖版3:4、上方留白、暖色、不要生成文字\n3️⃣ 按内容类型选风格，不要乱出图\n\n最重要的一句提醒：一定要写“不要生成任何文字”，不然很容易翻车。🙃\n\n如果你也总在封面上卡半天，这套方法真的能省时间。先收藏，做下一篇时直接套用。#奇哥讲AI	{#AI封面,#小红书运营,#提示词,#AI作图,#奇哥讲AI,#10倍速自媒体}	\N	draft	\N	\N	\N	\N	f	[{"id": "c901tct", "data": {"badge": "封面改造", "subtitle": "只换封面 CTR从3%到40%", "titleMain": "左我右AI", "titleAccent": "点击差太大"}, "type": "cover"}, {"id": "c21dcwb", "data": {"title": "同内容换封面", "afterText": "渐变背景+3D图标+大标题，更像专业设计。内容没改，点击率到40%。", "sceneName": "封面对比", "afterLabel": "AFTER", "beforeText": "白底黑字，像Word截图。字体单一、没设计感，点击率只有3%。", "beforeLabel": "BEFORE"}, "type": "comparison"}, {"id": "crxgc09", "data": {"title": "万能提示词", "fontSizes": {"bodyFontSize": 52}, "paragraphs": ["让AI当你的小红书封面设计师。", "先写清：竖版3:4，画面干净。", "上方1/3留白，方便后期加标题。", "配色选明亮温暖，更适合小红书。", "一定加一句：不要生成任何文字。", "再补主题和内容类型，直接出图。"]}, "type": "content"}, {"id": "caafd5x", "data": {"items": [{"desc": "渐变底+大标题+图标", "title": "教程干货"}, {"desc": "实拍质感+柔光+小物件", "title": "种草推荐"}, {"desc": "近景特写+暖色氛围", "title": "探店美食"}, {"desc": "3D卡通+生活场景", "title": "日常分享"}], "title": "4类封面公式"}, "type": "list"}, {"id": "cdtvm5c", "data": {"items": [{"desc": "填主题和类型后丢给AI", "title": "1.写提示词"}, {"desc": "选竖版3:4，不满意重来", "title": "2.AI出图"}, {"desc": "文字放上方1/3更稳", "title": "3.加标题字"}, {"desc": "即梦可灵+醒图黄油", "title": "常用工具"}], "title": "2分钟3步"}, "type": "list"}, {"id": "cu7f1ph", "data": {"items": [{"desc": "不写会出乱码外星文", "title": "别忘禁文字"}, {"desc": "小红书裁切后会很丑", "title": "别用横版图"}, {"desc": "留白不然后期没法排字", "title": "别塞太满"}], "title": "3个避坑点"}, "type": "list"}, {"id": "c6mssdr", "data": {"steps": [{"desc": "你现在都用什么做封面", "emoji": "💬", "title": "评论告诉我"}, {"desc": "下次做封面直接翻出来", "emoji": "🔖", "title": "先收藏"}, {"desc": "继续看AI提效实战", "emoji": "👀", "title": "关注奇哥"}], "title": "封面别硬做", "subtitle": "同样内容 先把点击率救回来", "nextPreview": "下期：AI 10分钟搞定整套排版"}, "type": "cta"}]	null	null	null	\N	\N	2026-04-19 12:58:48.061	2026-04-19 12:59:00.645
post-11	cmo5k82jv0000jf6cdjspdzpc	AI 写文案的 7 个禁忌	warm-minimal	AI 写文案总是一股 AI 味？\n\n今天奇哥分享 7 个最常见的坑，\n以及一个万能提示词模板。\n\n收藏这篇，下次写文案前翻出来对照。\n\n关注 @奇哥讲AI，每天一个 AI 实战技巧。	{#AI写文案,#奇哥讲AI,#10倍速自媒体,#AI工具,#小红书运营}	标题：AI 写文案的 7 个禁忌\n笔记编号：post-11\n配图数量：4张（1080×1440px 竖版卡片）\n发布时间：工作日 20:00-21:00\n内容系列：AI写作系列	draft	\N	\N	\N	\N	f	[{"id": "c1", "data": {"badge": "干货合集", "subtitle": "避开这些，效率翻10倍", "titleMain": "AI 写文案", "titleAccent": "7 个禁忌"}, "type": "cover"}, {"id": "c2", "data": {"items": [{"desc": "AI 不知道自己是谁，写出来的东西像说明书", "title": "不给角色设定"}, {"desc": "又要标题又要正文又要标签，AI 全都做不好", "title": "一次塞太多需求"}, {"desc": "你不给例子，AI 就按自己的套路来", "title": "没给参考示例"}, {"desc": "AI 默认写长文，不告诉它就一直输出", "title": "不限制字数和格式"}, {"desc": "AI 第一稿永远最 AI 味，至少改两轮", "title": "直接用第一版"}], "title": "这 7 个坑，你踩了几个？"}, "type": "list"}, {"id": "c3", "data": {"title": "场景 · 探店文案", "afterText": "加班到十点，路过楼下那家面馆。\\n鬼使神差点了碗牛肉面。\\n端上来才发现——\\n汤是熬骨头的香，不是味精冲的假香。\\n从那天起回购了三次…", "sceneName": "探店", "afterLabel": "AFTER", "beforeText": "姐妹们！今天发现一家超好吃的面馆！\\n首先面条Q弹有嚼劲，其次汤底浓郁鲜美。\\n相信你也会爱上，快去打卡吧～", "beforeLabel": "BEFORE"}, "type": "comparison"}, {"id": "c4", "data": {"steps": [{"desc": "每天一个 AI 实战技巧", "emoji": "👆", "title": "关注 @奇哥讲AI"}, {"desc": "领取完整版提示词模板", "emoji": "💬", "title": "评论区扣「1」"}, {"desc": "下次写文案前翻出来对照", "emoji": "📌", "title": "收藏这篇笔记"}], "title": "想让 AI 文案", "subtitle": "完全看不出 AI 味？✨", "nextPreview": "AI 爆款标题生成器"}, "type": "cta"}]	null	null	null	\N	\N	2026-04-19 09:24:46.01	2026-04-19 12:59:00.23
post-18	cmo5k82jv0000jf6cdjspdzpc	AI去味提示词	warm-minimal	你是不是也遇到过这种情况：AI写得很顺，但一眼就能看出“机器味”🤖\n\n这套方法，核心不是让AI写得更华丽，而是更像真人在说话。\n\n重点就几件事：\n1️⃣ 开头别再“姐妹们”“家人们”\n2️⃣ 句子要短，别一口气写太满\n3️⃣ 多加真实细节，比如时间、地点、对话\n4️⃣ 结尾别总结，留一点钩子更像真人\n\n我把原文里的规则和场景案例，都整理成了能直接套用的卡片。探店、测评这类内容，特别适合拿去改。\n\n如果你平时也在用 ChatGPT、Kimi、豆包、DeepSeek 写文案，这篇建议先存下来📌\n\n想要完整版 Word 提示词，评论区扣“1”或私信我“提示词”就行～	{#AI写作,#提示词,#文案改写,#小红书运营,#奇哥讲AI,#10倍速自媒体}	\N	draft	\N	\N	\N	\N	f	[{"id": "crnvoe3", "data": {"badge": "抄走能用", "subtitle": "复制粘贴就能去AI味", "titleMain": "让AI文案", "titleAccent": "像真人在写"}, "type": "cover"}, {"id": "cp06epq", "data": {"items": [{"desc": "先写动作场景", "title": "场景开头"}, {"desc": "每句别超过18字", "title": "短句表达"}, {"desc": "别急着总结", "title": "结尾留钩"}, {"desc": "时间地点对话", "title": "加真细节"}, {"desc": "先其次绝绝子禁用", "title": "少用套话"}], "title": "去AI味7条"}, "type": "list"}, {"id": "cbmegtj", "data": {"items": [{"desc": "总是姐妹家人们", "title": "开头套路"}, {"desc": "一口气说太多", "title": "句子太长"}, {"desc": "段尾都像收尾", "title": "总结腔重"}, {"desc": "全是空泛大词", "title": "没有细节"}, {"desc": "总叫人快去试", "title": "结尾太满"}], "title": "AI味破绽"}, "type": "list"}, {"id": "c7qh3mc", "data": {"title": "场景01 探店", "afterText": "上周三加完班，快十点了。路过楼下牛肉面店，顺手点了一碗。那口汤是真熬出来的香，我后来又去了三次…", "sceneName": "探店文案", "afterLabel": "AFTER", "beforeText": "姐妹们！今天发现一家超好吃的牛肉面！首先汤底浓，其次量大，最后价格实惠，快去打卡～", "beforeLabel": "BEFORE"}, "type": "comparison"}, {"id": "ckh40uj", "data": {"title": "场景02 测评", "afterText": "用之前，我每天写文案2小时。用了一周，这周只花40分钟。最值的不是变快，是老板没再让我改语气…", "sceneName": "工具测评", "afterLabel": "AFTER", "beforeText": "家人们冲呀！今天安利一款超好用AI工具！首先界面简洁，其次功能强大，绝绝子，快去下载～", "beforeLabel": "BEFORE"}, "type": "comparison"}, {"id": "c820bn0", "data": {"title": "3步直接用", "paragraphs": ["先保存第2张，直接抄提示词。", "把你的原文贴在提示词后面。", "丢给ChatGPT或Kimi改写。", "还不够像人？补一句再口语化点。"]}, "type": "content"}, {"id": "crrou5s", "data": {"steps": [{"desc": "扣个1", "emoji": "①", "title": "评论区"}, {"desc": "回复提示词", "emoji": "②", "title": "私信我"}, {"desc": "免费领取", "emoji": "③", "title": "看到就发"}], "title": "完整版送你", "subtitle": "5个场景提示词免费领", "fontSizes": {"verticalAlign": "top"}, "nextPreview": "下期：AI爆款标题提示词"}, "type": "cta"}]	null	null	null	\N	\N	2026-04-19 09:24:46.064	2026-04-19 12:59:00.397
post-35	cmo5k82jv0000jf6cdjspdzpc	同一个PRD初稿，我从48分钟压到8分钟	warm-minimal	我直接说结论：同一个需求，不用AI我写PRD初稿花了48分钟，用AI整理输入后8分钟拿到第一版。差了40分钟。上周三晚上9点半，我在会议室抱着13寸MacBook Air补文档，业务临时塞来一个需求：新增优惠券到期提醒。\n\n这个场景你肯定熟。白天开会，晚上补稿，产品、运营、项目经理都可能被点名。更烦的是，需求不算复杂，却很碎。你真自己从零写，背景、目标、流程、页面状态、异常分支一路补下来，时间就没了。\n\n我一开始也想偷懒，直接丢一句“帮我写优惠券到期提醒PRD”。结果翻车了。AI给我的版本看着很完整，实际三段都发虚：需求背景只写“提升体验”；功能边界没区分已使用券、已失效券、手动关闭提醒的人；验收标准只写“消息正常发送”。这种稿子不能直接给研发，不然开评审时你会被追着问。\n\n后来我换了喂法，只给原始输入，不让它瞎补。我的输入很短：业务目标是提升到期前核销率；触发规则是到期前3天上午10点提醒1次；对象范围是站内有未使用且未过期优惠券的用户；限制条件是每天每人只发1次，关闭提醒后不再触达，文案不超过32字。很快。AI先给我搭出背景、流程、字段、页面说明四块，这版就有70分了。\n\n接着我只做人该做的事：补边界、补验收、补风险。比如背景我改成“近30天有12.7%的优惠券自然过期，客服每周会收到十几条相关咨询”；边界我写清楚“已使用券不提醒、已失效券不提醒、多个券按最近到期时间聚合提醒”；验收我补成“到期前3天10:00生成任务，失败重试1次，消息中心和Push口径一致”。这才像能评审的PRD。\n\n我现在的习惯是，别让AI代写整份文档，只让它先搭骨架。你省下的是从0到1那段最磨人的时间，不是把脑子外包。真的好用。你那边写PRD时，哪一段最容易卡住？	{#奇哥讲AI,#AI提效,#职场AI,#AI办公,#职场提效,#打工人}	\N	published	case-study	2026-04-19 17:15:04.463	\N	\N	t	[{"id": "clccwqc", "data": {"badge": "复盘实操", "subtitle": "AI先搭70分，我再补细节", "titleMain": "PRD初稿快40分钟", "titleAccent": "48分→8分"}, "type": "cover"}, {"id": "ctdmk1g", "data": {"title": "真实场景", "paragraphs": ["需求是新增优惠券到期提醒。", "上周三晚上9点半，我临时被拉去补PRD。", "不用AI，我写初稿花了48分钟。", "整理输入喂给AI，8分钟出第一版。", "但我一开始偷懒，差点把空文档发研发。"]}, "type": "content"}, {"id": "cjq2vwi", "data": {"title": "同一需求对比", "afterText": "我先把原始输入整理成业务目标、触发规则、对象范围、文案限制四块，丢给AI生成结构化PRD，8分钟拿到70分底稿，再手动补边界、验收、风险。", "sceneName": "优惠券到期提醒", "afterLabel": "用AI", "beforeText": "我自己从背景、目标、流程、页面状态一路写，边翻聊天记录边补条件，48分钟才有能看的初稿，还漏了已过期券和关闭提醒场景。", "beforeLabel": "不用AI"}, "type": "comparison"}, {"id": "cdr10n7", "data": {"items": [{"desc": "只会写提升体验，没写业务原因", "title": "背景写太空"}, {"desc": "没区分已使用券和已失效券", "title": "边界漏条件"}, {"desc": "没写触达时点和失败处理", "title": "验收太虚"}, {"desc": "给AI四块输入：目标、规则、对象、限制", "title": "原始输入法"}, {"desc": "我只补边界、异常、数据口径", "title": "二改重点"}], "title": "我踩的3个坑"}, "type": "list"}, {"id": "c78cty0", "data": {"steps": [{"desc": "目标、规则、对象、限制", "emoji": "👆", "title": "先列原始输入"}, {"desc": "先要70分初稿", "emoji": "📝", "title": "让AI搭框架"}, {"desc": "边界、验收、风险", "emoji": "🔍", "title": "人工补三段"}], "title": "拿走流程", "subtitle": "临时补PRD时很省事", "nextPreview": "下期我把这套PRD提示词拆开讲"}, "type": "cta"}]	{"angle": "用一个真实需求案例，演示“不用AI写PRD vs 用AI写PRD”的时间差；重点不是让AI代写整份文档，而是先帮产品经理快速搭出70分初稿，再人工补齐边界、验收和风险，突出“我替你踩过坑了”的实操感。", "style": "口语化、像同事复盘；建议用 Case-Study 复盘骨架，按“场景-原始输入-AI初稿-翻车点-修正版-可直接套用模板”展开；一定带具体数字、输入示例和修改前后对比", "topic": "3分钟写完PRD初稿", "points": ["先做时间对比：不用AI我写需求初稿花了48分钟，用AI整理输入后8分钟出第一版，适合拿来做封面和开头钩子", "直接展示案例流程：给出一个真实需求场景（如“新增优惠券到期提醒”），放出我喂给AI的原始输入、AI生成的PRD初稿片段、以及我二次修改后的版本", "明确翻车细节：AI最容易写废的3段是需求背景、功能边界、验收标准；文中要写清我第一次直接让AI生成时哪里太空、哪里漏条件、为什么不能直接发研发"], "audience": "1-5年产品经理、兼做需求文档的运营/项目经理、经常被临时要求补PRD初稿的职场人", "insights": [], "skeleton": "case-study"}	{"selfMock": "我一开始也想偷懒，直接丢一句“帮我写优惠券到期提醒PRD”。结果翻车了。", "timeAnchor": "上周三晚上9点半", "brandAnchor": "13寸MacBook Air", "numberAnchor": "不用AI我写PRD初稿花了48分钟，用AI整理输入后8分钟拿到第一版", "skeletonUsed": "case-study"}	{"scores": {"hook": 9, "risk": 10, "detail": 10, "emotion": 7, "variety": 9, "structure": 8, "interaction": 10}, "totalScore": 91, "rulesFailed": [], "rulesPassed": ["句式多样：句长标准差 30.2 (目标≥15) · 短句(≤8字)占比 23% (目标≥25%)", "细节锚点：锚点 4/4 (时间:✓ 数字:✓ 品牌/地点:✓ 翻车:✓)", "违禁词风险：block 0 · warn 0", "互动设计：结尾问号:✓ 套话收尾:✓"], "highRiskWords": [], "rewriteSuggestions": ["标题改成“我用AI写PRD，48分钟压到8分钟”", "开头再加一句翻车细节，情绪更抓人", "结尾补成3步模板，骨架会更明显"]}	\N	\N	2026-04-19 17:07:41.712	2026-04-19 17:24:59.641
post-33	cmo5k82jv0000jf6cdjspdzpc	我把周报1小时压到8分钟	ios-note	我把周报从1小时压到8分钟，靠的不是打字快，是先让AI学会我的口气。上周三晚上6点，我在公司楼下咖啡店拿着13寸MacBook又试了一遍，8分钟交稿。真省事。\n\n你卡住，多半不是不会写，是每周都在空白页前重新搭结构。周五5点，老板突然催，你就开始东拼西凑，删两句，加一句，再改标题，半小时就没了。很折磨。\n\n我一开始也挺傻，直接丢一句“帮我写周报”，结果AI吐给我一版像年终汇报的空话，800多字，连我自己都看不下去，还白白折腾了7次。老板回我一句：写人话。脸都热了。\n\n后来我把动作拆成3步，周报才稳定。先喂周一到周五的日报，只让它按“进展 / 问题 / 下周计划”出3段；每段最多3条，动词开头，数字优先。别贪多。\n\n第2步，喂它过去3篇你自己写的周报，让它先学段落长度、常用开头、语气，再重写本周内容。少于3篇，味道就容易飘。我试过只给1篇，结果它学得像客服回复，尴尬。\n\n第3步，让它扮演会追问的老板，先问我3个问题，再提醒我要补什么数据。这个动作很值钱。现在我开周会前会多看一眼，通常能比以前快10分钟进入状态。\n\n你那边的周报更像日报堆叠、OKR汇报，还是KPI播报？你卡在哪一段，我按这个格式再给你拆一版。	{#职场AI,#AI办公,#打工人,#奇哥讲AI,#AI提效}	\N	published	hpss-i	2026-04-19 05:19:49	\N	\N	f	[{"id": "cnu1hx2", "data": {"badge": "周报提效", "subtitle": "苹果备忘录风 直接照抄", "titleMain": "周报1小时到8分钟", "titleAccent": "3个提示词"}, "type": "cover"}, {"id": "cfx9dtl", "data": {"title": "卡住真因", "fontSizes": {"bodyFontSize": 60}, "paragraphs": ["不是你写得慢", "是你每周都在重搭结构", "周五5点盯着空白文档", "改了又删 删了又改", "老板一催 人更慌"]}, "type": "content"}, {"id": "c0jdypl", "data": {"title": "我先翻车", "fontSizes": {"bodyFontSize": 56}, "paragraphs": ["我一开始只丢一句", "帮我写周报", "结果出来像年终汇报", "800多字 全是空话", "老板回我 写人话"]}, "type": "content"}, {"id": "c7g5itl", "data": {"items": [{"desc": "5天日报压成3段", "title": "日报合并"}, {"desc": "喂3篇旧周报学你语气", "title": "口气校准"}, {"desc": "先问3个老板会追的问题", "title": "追问预演"}], "title": "3步做完", "fontSizes": {"bodyFontSize": 48, "titleFontSize": 62}}, "type": "list"}, {"id": "cahefyf", "data": {"title": "改前改后", "afterText": "精简到200字上下，动词开头，数字优先，口气贴近你自己，会上能更快接住追问。", "fontSizes": {"bodyFontSize": 48}, "sceneName": "周报输出", "afterLabel": "AFTER", "beforeText": "一开口就是套话，字数常常飘到800多，像模板，不像你，开会时还容易被追着问。", "beforeLabel": "BEFORE"}, "type": "comparison"}, {"id": "co8fz1f", "data": {"steps": [{"desc": "每天记一点 周报难收口", "emoji": "🅰️", "title": "日报堆叠型"}, {"desc": "目标和进展总是分不开", "emoji": "🅱️", "title": "OKR汇报型"}, {"desc": "数据很多 话却不好写", "emoji": "🅲", "title": "KPI播报型"}, {"desc": "评论区说说你的版本", "emoji": "💬", "title": "另类格式"}], "title": "你是哪种", "subtitle": "我按场景再拆一版", "fontSizes": {"bodyFontSize": 40}, "nextPreview": "OKR版周报模板"}, "type": "cta"}]	null	{"selfMock": "我一开始也挺傻，直接丢一句“帮我写周报”", "timeAnchor": "上周三晚上6点", "brandAnchor": "13寸MacBook", "numberAnchor": "白白折腾了7次", "skeletonUsed": "hpss-i"}	{"scores": {"hook": 9, "risk": 10, "detail": 10, "emotion": 8, "variety": 10, "structure": 8, "interaction": 10}, "totalScore": 93, "rulesFailed": [], "rulesPassed": ["句式多样：句长标准差 17.6 (目标≥15) · 短句(≤8字)占比 25% (目标≥25%)", "细节锚点：锚点 4/4 (时间:✓ 数字:✓ 品牌/地点:✓ 翻车:✓)", "违禁词风险：block 0 · warn 0", "互动设计：结尾问号:✓ 套话收尾:✓"], "highRiskWords": [], "rewriteSuggestions": ["开头再加一次翻车对比，冲突更猛", "结尾补一句真实吐槽，情绪更立住", "3步可加小标题，骨架会更明显"]}	\N	\N	2026-04-19 12:58:48.097	2026-04-20 03:03:58.377
\.


--
-- Data for Name: PostMetrics; Type: TABLE DATA; Schema: public; Owner: weiqi
--

COPY public."PostMetrics" ("postId", impressions, views, "coverCtr", likes, comments, saves, follows, shares, "avgWatchSeconds", source, "recordedAt") FROM stdin;
post-33	848	92	9.9	4	0	8	2	1	19	excel	2026-04-20 03:24:03.176
post-28	67	6	7.5	0	0	0	0	0	28	excel	2026-04-20 03:24:03.193
post-27	17	3	17.6	0	0	0	0	0	9	excel	2026-04-20 03:24:03.197
post-26	213	19	8.9	0	0	0	0	0	4	excel	2026-04-20 03:24:03.2
post-25	416	91	8.1	1	0	0	0	0	6	excel	2026-04-20 03:24:03.203
post-24	68	27	39.4	1	1	0	0	0	27	excel	2026-04-20 03:24:03.21
\.


--
-- Data for Name: User; Type: TABLE DATA; Schema: public; Owner: weiqi
--

COPY public."User" (id, username, "passwordHash", "displayName", "createdAt", "updatedAt") FROM stdin;
cmo6obip00000lpkhjc3c74t5	weiqi	$2b$10$xfARecxa/AHiMTSh9kpdzePwnY9wi1mbdSReaYqwa7u7Klm04pVm.	魏奇	2026-04-20 04:07:11.46	2026-04-20 04:07:11.46
\.


--
-- Data for Name: _prisma_migrations; Type: TABLE DATA; Schema: public; Owner: weiqi
--

COPY public._prisma_migrations (id, checksum, finished_at, migration_name, logs, rolled_back_at, started_at, applied_steps_count) FROM stdin;
45f54f4d-8738-4561-b227-562b7a7fe35a	a1f60454a265d867119f5ec8747f540468c3a216d8874b344a88b8ef9a0db229	2026-04-19 17:06:25.81187+08	20260419090625_init	\N	\N	2026-04-19 17:06:25.694719+08	1
2e206866-13d3-435f-b51d-ee981f6749fb	eedf2891e57b5459cb5d5bd6715f2ca522b6265bd405c68823cfaf06f134c4bc	2026-04-20 08:49:04.044254+08	20260420004903_add_metrics_snapshot	\N	\N	2026-04-20 08:49:04.014603+08	1
42c9e0c1-4a92-4194-8b6b-455d5bf8c3b4	373f22c8e5f0e63b8d79649a9aa6f8714ed1012e5b527fc3ebcfec4b0d1c81f1	2026-04-20 11:57:02.237729+08	20260420035702_add_user_nullable	\N	\N	2026-04-20 11:57:02.090533+08	1
bc140a0c-e31d-48f5-b691-acaf941f79fe	e119acde7b65bccc8093914deda3c5455022af634fbeb0bab7ace05f431b9481	2026-04-20 12:08:44.64816+08	20260420040844_tighten_account_userid	\N	\N	2026-04-20 12:08:44.641604+08	1
\.


--
-- Name: Account Account_pkey; Type: CONSTRAINT; Schema: public; Owner: weiqi
--

ALTER TABLE ONLY public."Account"
    ADD CONSTRAINT "Account_pkey" PRIMARY KEY (id);


--
-- Name: BannedWordsOverride BannedWordsOverride_pkey; Type: CONSTRAINT; Schema: public; Owner: weiqi
--

ALTER TABLE ONLY public."BannedWordsOverride"
    ADD CONSTRAINT "BannedWordsOverride_pkey" PRIMARY KEY (id);


--
-- Name: DailyInsight DailyInsight_pkey; Type: CONSTRAINT; Schema: public; Owner: weiqi
--

ALTER TABLE ONLY public."DailyInsight"
    ADD CONSTRAINT "DailyInsight_pkey" PRIMARY KEY (id);


--
-- Name: MetricsSnapshot MetricsSnapshot_pkey; Type: CONSTRAINT; Schema: public; Owner: weiqi
--

ALTER TABLE ONLY public."MetricsSnapshot"
    ADD CONSTRAINT "MetricsSnapshot_pkey" PRIMARY KEY (id);


--
-- Name: PostMetrics PostMetrics_pkey; Type: CONSTRAINT; Schema: public; Owner: weiqi
--

ALTER TABLE ONLY public."PostMetrics"
    ADD CONSTRAINT "PostMetrics_pkey" PRIMARY KEY ("postId");


--
-- Name: Post Post_pkey; Type: CONSTRAINT; Schema: public; Owner: weiqi
--

ALTER TABLE ONLY public."Post"
    ADD CONSTRAINT "Post_pkey" PRIMARY KEY (id);


--
-- Name: User User_pkey; Type: CONSTRAINT; Schema: public; Owner: weiqi
--

ALTER TABLE ONLY public."User"
    ADD CONSTRAINT "User_pkey" PRIMARY KEY (id);


--
-- Name: _prisma_migrations _prisma_migrations_pkey; Type: CONSTRAINT; Schema: public; Owner: weiqi
--

ALTER TABLE ONLY public._prisma_migrations
    ADD CONSTRAINT _prisma_migrations_pkey PRIMARY KEY (id);


--
-- Name: Account_isDefault_idx; Type: INDEX; Schema: public; Owner: weiqi
--

CREATE INDEX "Account_isDefault_idx" ON public."Account" USING btree ("isDefault");


--
-- Name: Account_userId_idx; Type: INDEX; Schema: public; Owner: weiqi
--

CREATE INDEX "Account_userId_idx" ON public."Account" USING btree ("userId");


--
-- Name: Account_userId_isDefault_idx; Type: INDEX; Schema: public; Owner: weiqi
--

CREATE INDEX "Account_userId_isDefault_idx" ON public."Account" USING btree ("userId", "isDefault");


--
-- Name: BannedWordsOverride_accountId_key; Type: INDEX; Schema: public; Owner: weiqi
--

CREATE UNIQUE INDEX "BannedWordsOverride_accountId_key" ON public."BannedWordsOverride" USING btree ("accountId");


--
-- Name: DailyInsight_accountId_createdAt_idx; Type: INDEX; Schema: public; Owner: weiqi
--

CREATE INDEX "DailyInsight_accountId_createdAt_idx" ON public."DailyInsight" USING btree ("accountId", "createdAt");


--
-- Name: DailyInsight_date_accountId_key; Type: INDEX; Schema: public; Owner: weiqi
--

CREATE UNIQUE INDEX "DailyInsight_date_accountId_key" ON public."DailyInsight" USING btree (date, "accountId");


--
-- Name: MetricsSnapshot_accountId_createdAt_idx; Type: INDEX; Schema: public; Owner: weiqi
--

CREATE INDEX "MetricsSnapshot_accountId_createdAt_idx" ON public."MetricsSnapshot" USING btree ("accountId", "createdAt");


--
-- Name: MetricsSnapshot_accountId_date_key; Type: INDEX; Schema: public; Owner: weiqi
--

CREATE UNIQUE INDEX "MetricsSnapshot_accountId_date_key" ON public."MetricsSnapshot" USING btree ("accountId", date);


--
-- Name: Post_accountId_publishedAt_idx; Type: INDEX; Schema: public; Owner: weiqi
--

CREATE INDEX "Post_accountId_publishedAt_idx" ON public."Post" USING btree ("accountId", "publishedAt");


--
-- Name: Post_accountId_status_idx; Type: INDEX; Schema: public; Owner: weiqi
--

CREATE INDEX "Post_accountId_status_idx" ON public."Post" USING btree ("accountId", status);


--
-- Name: User_username_idx; Type: INDEX; Schema: public; Owner: weiqi
--

CREATE INDEX "User_username_idx" ON public."User" USING btree (username);


--
-- Name: User_username_key; Type: INDEX; Schema: public; Owner: weiqi
--

CREATE UNIQUE INDEX "User_username_key" ON public."User" USING btree (username);


--
-- Name: Account Account_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: weiqi
--

ALTER TABLE ONLY public."Account"
    ADD CONSTRAINT "Account_userId_fkey" FOREIGN KEY ("userId") REFERENCES public."User"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: BannedWordsOverride BannedWordsOverride_accountId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: weiqi
--

ALTER TABLE ONLY public."BannedWordsOverride"
    ADD CONSTRAINT "BannedWordsOverride_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES public."Account"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: DailyInsight DailyInsight_accountId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: weiqi
--

ALTER TABLE ONLY public."DailyInsight"
    ADD CONSTRAINT "DailyInsight_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES public."Account"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: MetricsSnapshot MetricsSnapshot_accountId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: weiqi
--

ALTER TABLE ONLY public."MetricsSnapshot"
    ADD CONSTRAINT "MetricsSnapshot_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES public."Account"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: PostMetrics PostMetrics_postId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: weiqi
--

ALTER TABLE ONLY public."PostMetrics"
    ADD CONSTRAINT "PostMetrics_postId_fkey" FOREIGN KEY ("postId") REFERENCES public."Post"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: Post Post_accountId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: weiqi
--

ALTER TABLE ONLY public."Post"
    ADD CONSTRAINT "Post_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES public."Account"(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--

\unrestrict O4lZ4Uh60Jt1IskGh88NWusgtGkEXsW6PHuIew05Is2gQKCOO2aEd2LQfiLgJZP

