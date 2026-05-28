// 2026-05-23 v11 · 浏览器插件安装 + 使用指南页
//
// 入口:用户菜单「🔌 浏览器插件」
// 目标:让非技术用户也能 4 步装上 · 看懂怎么用 · 知道 v11 新加的数据同步

'use client';

import { useState } from 'react';
import { trpc } from '@/lib/trpc';

const SECTION = {
  background: '#fff',
  border: '1px solid #e2e8f0',
  borderRadius: 12,
  padding: 20,
  marginBottom: 16,
} as const;

const CODE = {
  background: '#f1f5f9',
  padding: '2px 6px',
  borderRadius: 4,
  fontSize: 13,
  fontFamily: 'ui-monospace, SFMono-Regular, monospace',
  color: '#0f172a',
} as const;

const STEP_NUM = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: 28,
  height: 28,
  borderRadius: '50%',
  background: '#0f172a',
  color: '#fff',
  fontSize: 13,
  fontWeight: 700,
  marginRight: 10,
  flexShrink: 0,
} as const;

const TIP = {
  background: '#fef3c7',
  border: '1px solid #fde68a',
  borderRadius: 8,
  padding: '10px 14px',
  fontSize: 13,
  color: '#78350f',
  margin: '10px 0',
} as const;

const NOTE = {
  background: '#ecfdf5',
  border: '1px solid #a7f3d0',
  borderRadius: 8,
  padding: '10px 14px',
  fontSize: 13,
  color: '#065f46',
  margin: '10px 0',
} as const;

export default function ExtensionHelpPage() {
  const [downloadState, setDownloadState] = useState<'idle' | 'downloading' | 'done' | 'err'>('idle');

  async function downloadExtension() {
    setDownloadState('downloading');
    try {
      const res = await fetch('/api/extension/download');
      if (!res.ok) {
        throw new Error('下载失败:' + res.status);
      }
      // 从 Content-Disposition 取文件名
      const cd = res.headers.get('Content-Disposition') ?? '';
      const match = cd.match(/filename="([^"]+)"/);
      const filename = match ? match[1] : 'xhs-helper.zip';

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
      setDownloadState('done');
    } catch (err) {
      console.error(err);
      setDownloadState('err');
    }
  }

  return (
    <div
      style={{
        maxWidth: 800,
        margin: '0 auto',
        padding: '32px 20px',
        fontFamily: 'inherit',
        color: '#0f172a',
        lineHeight: 1.7,
      }}
    >
      <h1 style={{ fontSize: 24, marginBottom: 6 }}>🔌 浏览器插件 · 安装与使用</h1>
      <p style={{ color: '#64748b', fontSize: 14, marginBottom: 24 }}>
        「小红书助手」是 v3 系统配套的 Chrome 扩展 · 用来{' '}
        <strong>把生成好的笔记跨过本地直接传到小红书发布页</strong> · 同时{' '}
        <strong>抓发布后的数据自动回流系统</strong>(v11 新)。
      </p>

      {/* ============ 下载 ============ */}
      <div style={SECTION}>
        <h2 style={{ fontSize: 18, margin: '0 0 10px' }}>📦 第 1 步 · 下载插件</h2>
        <p style={{ fontSize: 14, color: '#475569', margin: '0 0 14px' }}>
          点下方按钮下载最新版 .zip · 解压后得到 <code style={CODE}>chrome-extension</code> 目录
        </p>
        <button
          onClick={downloadExtension}
          disabled={downloadState === 'downloading'}
          style={{
            padding: '10px 20px',
            background: downloadState === 'done' ? '#16a34a' : '#0f172a',
            color: '#fff',
            border: 'none',
            borderRadius: 8,
            fontSize: 14,
            fontWeight: 600,
            cursor: downloadState === 'downloading' ? 'wait' : 'pointer',
            fontFamily: 'inherit',
          }}
        >
          {downloadState === 'idle' && '⬇️ 下载小红书助手 .zip'}
          {downloadState === 'downloading' && '⏳ 打包中…'}
          {downloadState === 'done' && '✅ 已下载 · 点重新下载'}
          {downloadState === 'err' && '❌ 下载失败 · 重试'}
        </button>
        <div style={TIP}>
          💡 下载完成后:用 macOS Finder / Windows 资源管理器 <strong>双击 .zip 解压</strong>
          (建议放到稳定目录如 <code style={CODE}>~/xhs-helper/</code> · 删了插件就失效)
        </div>
      </div>

      {/* ============ 安装 (2026-05-29 v3.2.0 · 6 步 → 3 步极简) ============ */}
      <div style={SECTION}>
        <h2 style={{ fontSize: 18, margin: '0 0 14px' }}>🧩 第 2 步 · 装到 Chrome</h2>
        <Step n={1}>
          <strong>解压</strong>下载的 zip 到任意目录（如{' '}
          <code style={CODE}>~/xhs-helper/</code>，目录别删，删了插件就失效）
        </Step>
        <Step n={2}>
          <strong>打开扩展管理页</strong>：Chrome 地址栏粘贴{' '}
          <code style={CODE}>chrome://extensions</code> 回车
        </Step>
        <Step n={3}>
          <strong>右上角打开「开发者模式」</strong> →{' '}
          <strong>点「加载已解压的扩展程序」</strong>，选刚解压的{' '}
          <code style={CODE}>chrome-extension</code> 目录
        </Step>
        <Step n={4}>
          <strong>钉到工具栏</strong>：Chrome 右上角拼图图标 🧩 → 找「小红书助手」→ 📌
          钉住（方便随时点）
        </Step>
        <div style={NOTE}>
          ✅ 装好后工具栏出现 🤖 图标，点开看到「小红书助手 v3.2.0」面板
        </div>
        <div style={TIP}>
          💡 Edge / 360 / QQ 浏览器同样步骤，入口可能叫「扩展程序」/「插件管理」
        </div>
      </div>

      {/* ============ OAuth 一键连接 (2026-05-29 v3.2.0 替代原 6 步) ============ */}
      <div style={SECTION}>
        <h2 style={{ fontSize: 18, margin: '0 0 14px' }}>🚀 第 3 步 · 一键连接账号</h2>
        <p style={{ fontSize: 14, color: '#475569', margin: '0 0 14px' }}>
          v3.2.0 起<strong>无需填后端地址、无需复制 Token</strong>，完全自动：
        </p>
        <Step n={1}>点 Chrome 工具栏上 🤖 小红书助手图标</Step>
        <Step n={2}>
          弹窗里点 <strong>「🔗 连接账号」</strong> 蓝色按钮
        </Step>
        <Step n={3}>
          浏览器自动跳转到 <code style={CODE}>xhs.tongxinyiliao.com</code> 完成授权：
          <ul style={{ margin: '6px 0', paddingLeft: 20, fontSize: 14, color: '#475569' }}>
            <li><strong>已登录</strong>：1 秒自动跳回，扩展显示「✓ 已连接 @你的用户名」</li>
            <li><strong>未登录</strong>：先在 xhs.tongxinyiliao.com 完成登录，登录后自动继续</li>
          </ul>
        </Step>
        <div style={NOTE}>
          ✅ Token 自动生成 + 自动存储 · 你完全不接触 token 字符串 · 跨设备 Chrome 同步
        </div>
        <div style={TIP}>
          💡 之后要换账号/重连，点扩展弹窗右上角 ⚙️ → 「🔌 断开连接」+「🔗 连接账号」
        </div>
      </div>

      {/* ============ 即将上架 Chrome Web Store ============ */}
      <div style={{ ...SECTION, background: '#eff6ff', borderColor: '#bfdbfe' }}>
        <h2 style={{ fontSize: 16, margin: '0 0 8px', color: '#1e40af' }}>
          🚀 即将上架 Chrome Web Store
        </h2>
        <p style={{ fontSize: 13, color: '#1e40af', margin: 0 }}>
          预计 2-3 周完成审核 · 届时从 Chrome 商店「点装」即可，
          <strong>跳过上面第 2 步的「开发者模式」</strong>。
        </p>
      </div>

      {/* ============ 发布流程 ============ */}
      <div style={SECTION}>
        <h2 style={{ fontSize: 18, margin: '0 0 14px' }}>📤 用法 A · 一键发布笔记</h2>
        <p style={{ fontSize: 14, color: '#475569', margin: '0 0 12px' }}>
          适用:生成好的笔记要发到小红书
        </p>
        <Step n={1}>
          在 v3 系统跟 agent 把 post 做到 <code style={CODE}>status=draft</code> 或更后(标题
          + 正文 + 图卡 / 视频 / 封面齐全)
        </Step>
        <Step n={2}>点 Chrome 工具栏的 🤖 插件图标</Step>
        <Step n={3}>
          上半部分:<strong>选要发的 post</strong> → 点
          <strong>「准备发布材料 + 跳转小红书」</strong>
        </Step>
        <Step n={4}>
          自动:打包 zip + 打开 Finder 显示文件 + 跳转小红书发布页 +
          浏览器右下角弹「多步向导」
        </Step>
        <Step n={5}>
          跟着向导走(视频 7 步 / 图文 6 步 / 长文 4 步):
          <ul style={{ margin: '6px 0', paddingLeft: 20, fontSize: 14, color: '#475569' }}>
            <li>每步点[✅ 下一步] · 标题 / 正文自动写到剪贴板 · ⌘V 粘贴</li>
            <li>图片 / 视频从 Finder 拖到浏览器</li>
            <li>最后一步你 <strong>自己点小红书的「发布」</strong>(我们不会代点)</li>
          </ul>
        </Step>
        <Step n={6}>
          回 v3 跟 agent 说「<strong>已发布</strong>」 → markPublished
        </Step>
        <div style={NOTE}>
          ✅ 单条发布:从 5-10 分钟 → 1-2 分钟 · 比手动发省 80% 时间
        </div>
        <div style={TIP}>
          🛡 风控注意:单账号 · 日发 ≤ 3 条 · 不要多账号轮发(Canvas 指纹一锅端)
        </div>
      </div>

      {/* ============ 数据同步 v11 ============ */}
      <div style={SECTION}>
        <h2 style={{ fontSize: 18, margin: '0 0 14px' }}>
          📊 用法 B · 同步小红书数据(v11 新)
        </h2>
        <p style={{ fontSize: 14, color: '#475569', margin: '0 0 12px' }}>
          适用:发布过的笔记 · 把后台数据(曝光 / 评论 / 收藏 / 涨粉)回流到 v3 ·
          系统会自动跑 <strong>7 种数据死法识别</strong> · 把表现好的笔记
          <strong>自动入样本库反哺下一篇生成</strong>。
        </p>
        <Step n={1}>
          点插件图标 · 滑到下半部分「📊 数据同步(v11)」
        </Step>
        <Step n={2}>
          从下拉里选要同步的已发布笔记(列表显示「标题 · CES · 上次同步时间」)
        </Step>
        <Step n={3}>
          两种方式:
          <ul style={{ margin: '6px 0', paddingLeft: 20, fontSize: 14, color: '#475569' }}>
            <li>
              <strong>📊 抓取当前笔记数据</strong>(MVP 阶段开发中)
            </li>
            <li>
              <strong>✏️ 手填数据</strong>:从小红书后台
              <a
                href="https://creator.xiaohongshu.com/statistics/data-analysis"
                target="_blank"
                rel="noopener"
                style={{ color: '#3b82f6', marginLeft: 4 }}
              >
                数据分析
              </a>{' '}
              复制 12 项指标 · 一项项粘进 prompt
            </li>
          </ul>
        </Step>
        <Step n={4}>
          系统自动:
          <ul style={{ margin: '6px 0', paddingLeft: 20, fontSize: 14, color: '#475569' }}>
            <li>写入 PostMetrics · 算 CES 综合分(普通/优质/小爆款/大爆款 4 级)</li>
            <li>跑 7 死法识别(标签错配 / 钩子失败 / 评论断崖 / 不涨粉 / 跳出严重 ...)</li>
            <li>
              <strong>CES &gt; 30 自动入样本库</strong> · 反哺下次 generatePost 学这种成功模式
            </li>
          </ul>
        </Step>
        <div style={NOTE}>
          ✅ 闭环效果:发越多笔记 + 同步越多数据 → 系统学得越像你的「成功风格」→
          后面笔记越准
        </div>
      </div>

      {/* ============ 给别人分发 (2026-05-29 v3.2.0 · 公网部署后极简) ============ */}
      <div style={SECTION}>
        <h2 style={{ fontSize: 18, margin: '0 0 14px' }}>👥 给团队/朋友用</h2>
        <p style={{ fontSize: 14, color: '#475569', margin: '0 0 12px' }}>
          v3.2.0 起<strong>无需对方装 v3 系统</strong>，3 步搞定：
        </p>
        <Step n={1}>
          让对方先在{' '}
          <a
            href="https://xhs.tongxinyiliao.com"
            target="_blank"
            rel="noopener"
            style={{ color: '#3b82f6' }}
          >
            xhs.tongxinyiliao.com
          </a>{' '}
          注册账号（凭你给的邀请码）
        </Step>
        <Step n={2}>
          登录后访问<strong>用户菜单 → 🔌 浏览器插件</strong>（本页）· 点上面的
          「下载 .zip」按钮
        </Step>
        <Step n={3}>跟着本页第 2/3 步装上 + 点「🔗 连接账号」· 完成</Step>
        <div style={NOTE}>
          ✅ Chrome Web Store 上架后改成「商店搜【小红书助手】点装」更简单
        </div>
      </div>

      {/* ============ 故障排查 ============ */}
      <div style={SECTION}>
        <h2 style={{ fontSize: 18, margin: '0 0 14px' }}>🛠 故障排查</h2>
        <TroubleshootRow
          q="点「连接账号」后浏览器弹窗一直转圈不跳回"
          a="检查 1) xhs.tongxinyiliao.com 是否能正常打开（公网阻断？） 2) Chrome 是否阻止扩展弹窗（chrome://settings → 通知 → 允许） 3) 重试一次（Chrome.identity 偶发卡 OAuth flow）"
        />
        <TroubleshootRow
          q="插件状态显示「❌ 未连接 / Token 已撤销」"
          a="点弹窗的「🔗 重新连接账号」按钮即可。常见原因：你在 v3 设置页撤销了这个 token，或换 Chrome profile 没同步到 token。"
        />
        <TroubleshootRow
          q="点「准备发布材料」后没跳转 / 没弹向导"
          a="按 F12 看 Console · 找「[小红书助手] payload 就绪」· 没看到 = 选 post 出错 · 在插件弹窗 重新选一遍"
        />
        <TroubleshootRow
          q="⌘V 粘贴后没东西"
          a="macOS 权限问题 · System Settings → Privacy & Security → Accessibility / Automation · 给 Chrome 完整权限 · 重启 Chrome"
        />
        <TroubleshootRow
          q="向导面板被刷新冲掉了"
          a="当前 step 自动存在 chrome.storage · 刷新会恢复 · 想完全重置 · 面板右上角点 ↻"
        />
        <TroubleshootRow
          q="装了新版插件但行为没变"
          a="chrome://extensions 找「小红书助手」· 点 🔄 重新加载 · MV3 后台脚本会刷新"
        />
      </div>

      {/* ============ 版本 + 反馈 ============ */}
      <div style={{ ...SECTION, background: '#f8fafc' }}>
        <h2 style={{ fontSize: 18, margin: '0 0 10px' }}>📌 版本与反馈</h2>
        <p style={{ fontSize: 14, color: '#475569', margin: '0 0 6px' }}>
          当前插件:<strong>v3.2.0</strong> · 设计哲学「不点小红书 DOM」(更稳更不易封号)
        </p>
        <p style={{ fontSize: 14, color: '#475569', margin: 0 }}>
          系统问题 / 想要新功能:在 v3 系统跟 agent 说 · 或在 GitHub issues 反馈
        </p>
      </div>
    </div>
  );
}

// ---- 小组件 ----

function Step({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', margin: '12px 0', fontSize: 14, color: '#334155' }}>
      <span style={STEP_NUM}>{n}</span>
      <div style={{ flex: 1, paddingTop: 3 }}>{children}</div>
    </div>
  );
}

function TroubleshootRow({ q, a }: { q: string; a: string }) {
  return (
    <details style={{ margin: '8px 0', fontSize: 13 }}>
      <summary style={{ cursor: 'pointer', fontWeight: 600, color: '#0f172a' }}>{q}</summary>
      <p style={{ margin: '6px 0 0 18px', color: '#475569' }}>{a}</p>
    </details>
  );
}

// ============================================================
// 2026-05-23 v11 P2 · API Token 管理 UI
// ============================================================

function ApiTokenManager() {
  const tokensQ = trpc.auth.listApiTokens.useQuery();
  const createM = trpc.auth.createApiToken.useMutation({
    onSuccess: () => tokensQ.refetch(),
  });
  const revokeM = trpc.auth.revokeApiToken.useMutation({
    onSuccess: () => tokensQ.refetch(),
  });
  const [label, setLabel] = useState('');
  const [newToken, setNewToken] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  function copy(text: string) {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  async function handleCreate() {
    if (!label.trim()) {
      alert('请填 token 标签(如「我的 Mac Chrome」)');
      return;
    }
    try {
      const r = await createM.mutateAsync({ label: label.trim() });
      setNewToken(r.token);
      setLabel('');
    } catch (err) {
      alert('创建失败:' + (err as Error).message);
    }
  }

  async function handleRevoke(id: string, lbl: string) {
    if (!confirm(`确认撤销 token「${lbl}」?\n撤销后用这个 token 的插件会立刻失效 · 不可恢复`)) return;
    await revokeM.mutateAsync({ tokenId: id });
  }

  const tokens = tokensQ.data ?? [];
  const activeTokens = tokens.filter((t) => !t.revoked);
  const revokedTokens = tokens.filter((t) => t.revoked);

  return (
    <div style={SECTION}>
      <h2 style={{ fontSize: 18, margin: '0 0 14px' }}>🔑 我的 API Tokens</h2>
      <p style={{ fontSize: 13, color: '#64748b', margin: '0 0 14px' }}>
        给浏览器扩展认证用 · token 等于密码 · 别贴到聊天/邮件/截图。最多 10 个 active token。
      </p>

      {/* 新 token 展示框 · 只在创建后显示一次 */}
      {newToken && (
        <div
          style={{
            background: '#ecfdf5',
            border: '1px solid #6ee7b7',
            borderRadius: 8,
            padding: 14,
            marginBottom: 14,
          }}
        >
          <div style={{ fontWeight: 700, color: '#065f46', marginBottom: 6, fontSize: 14 }}>
            ✅ token 已生成 · 只显示这一次 · 立刻复制!
          </div>
          <div
            style={{
              display: 'flex',
              gap: 8,
              alignItems: 'center',
              fontFamily: 'ui-monospace, monospace',
              fontSize: 12,
              wordBreak: 'break-all',
              background: '#fff',
              border: '1px solid #d1fae5',
              padding: 8,
              borderRadius: 6,
            }}
          >
            <code style={{ flex: 1, color: '#065f46' }}>{newToken}</code>
            <button
              onClick={() => copy(newToken)}
              style={{
                padding: '4px 12px',
                background: '#0f172a',
                color: '#fff',
                border: 'none',
                borderRadius: 5,
                fontSize: 12,
                cursor: 'pointer',
                fontFamily: 'inherit',
                whiteSpace: 'nowrap',
              }}
            >
              {copied ? '✓ 已复制' : '📋 复制'}
            </button>
          </div>
          <div style={{ fontSize: 12, color: '#065f46', marginTop: 8 }}>
            💡 把它粘贴到 Chrome 扩展 → ⚙️ 设置页 → API Token 框 · 关闭本页就再也看不到
          </div>
          <button
            onClick={() => setNewToken(null)}
            style={{
              marginTop: 10,
              padding: '4px 12px',
              background: '#fff',
              color: '#065f46',
              border: '1px solid #6ee7b7',
              borderRadius: 5,
              fontSize: 12,
              cursor: 'pointer',
              fontFamily: 'inherit',
            }}
          >
            我已保存 · 关闭
          </button>
        </div>
      )}

      {/* 创建表单 */}
      {!newToken && (
        <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
          <input
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="给 token 起个标签(如「我的 Mac Chrome」)"
            maxLength={60}
            style={{
              flex: 1,
              padding: '8px 12px',
              border: '1px solid #cbd5e1',
              borderRadius: 6,
              fontSize: 13,
              fontFamily: 'inherit',
            }}
          />
          <button
            onClick={handleCreate}
            disabled={createM.isPending || !label.trim()}
            style={{
              padding: '8px 16px',
              background: '#0f172a',
              color: '#fff',
              border: 'none',
              borderRadius: 6,
              fontSize: 13,
              fontWeight: 600,
              cursor: createM.isPending ? 'wait' : 'pointer',
              fontFamily: 'inherit',
              opacity: createM.isPending || !label.trim() ? 0.5 : 1,
            }}
          >
            {createM.isPending ? '⏳ 生成中…' : '+ 生成新 token'}
          </button>
        </div>
      )}

      {/* token 列表 */}
      {tokensQ.isLoading ? (
        <div style={{ color: '#94a3b8', fontSize: 13 }}>加载中…</div>
      ) : activeTokens.length === 0 && revokedTokens.length === 0 ? (
        <div style={{ color: '#94a3b8', fontSize: 13, padding: '12px 0' }}>
          还没有 token · 点上面「+ 生成新 token」开始
        </div>
      ) : (
        <div>
          {activeTokens.length > 0 && (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #e2e8f0' }}>
                  <th style={{ textAlign: 'left', padding: '8px 0', color: '#64748b', fontWeight: 600 }}>
                    标签
                  </th>
                  <th style={{ textAlign: 'left', padding: '8px 0', color: '#64748b', fontWeight: 600 }}>
                    创建
                  </th>
                  <th style={{ textAlign: 'left', padding: '8px 0', color: '#64748b', fontWeight: 600 }}>
                    上次用
                  </th>
                  <th style={{ textAlign: 'right', padding: '8px 0', color: '#64748b', fontWeight: 600 }}>
                    操作
                  </th>
                </tr>
              </thead>
              <tbody>
                {activeTokens.map((t) => (
                  <tr key={t.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '10px 0', color: '#0f172a', fontWeight: 600 }}>{t.label}</td>
                    <td style={{ padding: '10px 0', color: '#64748b' }}>
                      {new Date(t.createdAt).toLocaleDateString('zh-CN')}
                    </td>
                    <td style={{ padding: '10px 0', color: '#64748b' }}>
                      {t.lastUsedAt
                        ? new Date(t.lastUsedAt).toLocaleDateString('zh-CN')
                        : '— 从未'}
                    </td>
                    <td style={{ padding: '10px 0', textAlign: 'right' }}>
                      <button
                        onClick={() => handleRevoke(t.id, t.label)}
                        disabled={revokeM.isPending}
                        style={{
                          padding: '3px 10px',
                          background: '#fff',
                          color: '#b91c1c',
                          border: '1px solid #fecaca',
                          borderRadius: 5,
                          fontSize: 11,
                          cursor: revokeM.isPending ? 'wait' : 'pointer',
                          fontFamily: 'inherit',
                        }}
                      >
                        撤销
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {revokedTokens.length > 0 && (
            <details style={{ marginTop: 14, fontSize: 12 }}>
              <summary style={{ cursor: 'pointer', color: '#94a3b8' }}>
                显示已撤销的 {revokedTokens.length} 个
              </summary>
              <table style={{ width: '100%', marginTop: 6, fontSize: 12, color: '#94a3b8' }}>
                {revokedTokens.map((t) => (
                  <tr key={t.id}>
                    <td style={{ textDecoration: 'line-through', padding: 4 }}>{t.label}</td>
                    <td style={{ padding: 4 }}>
                      {new Date(t.createdAt).toLocaleDateString('zh-CN')}
                    </td>
                  </tr>
                ))}
              </table>
            </details>
          )}
        </div>
      )}
    </div>
  );
}
