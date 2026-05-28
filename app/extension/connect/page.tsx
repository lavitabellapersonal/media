'use client';

// 2026-05-29 v3.2.0 hotfix W · Chrome 扩展 OAuth-like 连接页
//
// 用户从扩展 popup 点「连接账号」→ chrome.identity.launchWebAuthFlow 打开:
//   https://xhs.tongxinyiliao.com/extension/connect?ext_id=<chrome-ext-id>
//
// 这个页面:
//   1. 取 ext_id query 参数(校验 32 个小写字母,Chrome 扩展 ID 格式)
//   2. 检查用户 cookie 是否已登录:
//      - middleware 会自动 redirect 到 /login?from=/extension/connect?ext_id=xxx
//      - 登录后回到这里继续
//   3. 调 trpc.auth.createApiToken 生成新 token
//   4. window.location.href = `https://<ext_id>.chromiumapp.org/oauth?token=xxx&username=yyy`
//   5. Chrome 自动 intercept redirect → 把 URL 传回扩展 → 扩展存 token + 关闭弹窗

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { trpc } from '@/lib/trpc';

const EXT_ID_RE = /^[a-z]{32}$/;

// 2026-05-29 v3.2.0 · Next.js 16 严格模式要求 useSearchParams 包 Suspense
// 否则 prerender 失败 · 把主体逻辑搬到内部 component
export default function ExtensionConnectPage() {
  return (
    <Suspense
      fallback={
        <div
          style={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: '#fafafa',
            fontFamily: '-apple-system, "PingFang SC", sans-serif',
            color: '#64748b',
            fontSize: 14,
          }}
        >
          加载中...
        </div>
      }
    >
      <ExtensionConnectInner />
    </Suspense>
  );
}

function ExtensionConnectInner() {
  const params = useSearchParams();
  const extId = params?.get('ext_id') ?? '';

  const meQ = trpc.auth.me.useQuery();
  const createTokenM = trpc.auth.createApiToken.useMutation();

  const [status, setStatus] = useState<
    'idle' | 'invalid_ext_id' | 'creating' | 'done' | 'error'
  >('idle');
  const [errMsg, setErrMsg] = useState('');
  const [username, setUsername] = useState('');

  useEffect(() => {
    if (!EXT_ID_RE.test(extId)) {
      setStatus('invalid_ext_id');
      return;
    }
    if (meQ.isLoading) return;
    if (!meQ.data) {
      // middleware 应该已经把未登录的请求 redirect 到 /login
      // 走到这里说明 me 返回 null 但 middleware 放行了(可能边缘情况)
      window.location.href =
        '/login?from=' +
        encodeURIComponent(`/extension/connect?ext_id=${extId}`);
      return;
    }
    if (status !== 'idle') return; // 防止重跑

    setStatus('creating');
    const label = `Chrome ${extId.slice(0, 8)} · ${new Date().toLocaleDateString('zh-CN')}`;
    createTokenM
      .mutateAsync({ label })
      .then((res) => {
        const u = meQ.data?.username ?? '';
        setUsername(u);
        setStatus('done');
        const redirectUrl =
          `https://${extId}.chromiumapp.org/oauth` +
          `?token=${encodeURIComponent(res.token)}` +
          `&username=${encodeURIComponent(u)}`;
        // 给用户 0.5s 看到"连接成功"再 redirect
        setTimeout(() => {
          window.location.href = redirectUrl;
        }, 500);
      })
      .catch((err: unknown) => {
        setStatus('error');
        setErrMsg(err instanceof Error ? err.message : String(err));
      });
    // 只在 meQ.data 第一次出来时跑,后续不重跑
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [extId, meQ.data, meQ.isLoading]);

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#fafafa',
        fontFamily:
          '-apple-system, "PingFang SC", "Microsoft YaHei", sans-serif',
      }}
    >
      <div
        style={{
          maxWidth: 460,
          padding: '36px 32px',
          background: '#fff',
          border: '1px solid #e2e8f0',
          borderRadius: 14,
          boxShadow: '0 2px 12px rgba(15,23,42,0.06)',
          textAlign: 'center',
        }}
      >
        <h1 style={{ fontSize: 22, margin: '0 0 12px', color: '#0f172a' }}>
          🔗 连接 Chrome 扩展
        </h1>
        {status === 'idle' && (
          <p style={{ color: '#64748b', fontSize: 14 }}>
            正在检查你的登录状态...
          </p>
        )}
        {status === 'invalid_ext_id' && (
          <>
            <p style={{ color: '#dc2626', fontSize: 14, marginBottom: 10 }}>
              ❌ 扩展 ID 格式错误
            </p>
            <p style={{ color: '#94a3b8', fontSize: 12 }}>
              请从扩展 popup 点「🔗 连接账号」按钮进入，不要手动打开此页。
            </p>
          </>
        )}
        {status === 'creating' && (
          <>
            <p style={{ color: '#64748b', fontSize: 14 }}>
              ⏳ 正在生成 API Token...
            </p>
            <p style={{ color: '#94a3b8', fontSize: 12, marginTop: 8 }}>
              <code
                style={{
                  background: '#f1f5f9',
                  padding: '2px 8px',
                  borderRadius: 4,
                  fontSize: 11,
                }}
              >
                ext_id: {extId.slice(0, 8)}...
              </code>
            </p>
          </>
        )}
        {status === 'done' && (
          <>
            <p
              style={{
                color: '#047857',
                fontSize: 16,
                fontWeight: 600,
                marginBottom: 8,
              }}
            >
              ✓ 连接成功 · 已绑定 @{username}
            </p>
            <p style={{ color: '#64748b', fontSize: 13 }}>
              正在跳回扩展，扩展会自动收到 token 并保存...
            </p>
          </>
        )}
        {status === 'error' && (
          <>
            <p style={{ color: '#dc2626', fontSize: 14, marginBottom: 10 }}>
              ❌ 生成 Token 失败
            </p>
            <p
              style={{
                color: '#94a3b8',
                fontSize: 12,
                fontFamily: 'ui-monospace, monospace',
                background: '#fef2f2',
                padding: '8px 12px',
                borderRadius: 6,
              }}
            >
              {errMsg}
            </p>
            <button
              onClick={() => {
                setStatus('idle');
                setErrMsg('');
              }}
              style={{
                marginTop: 16,
                padding: '8px 16px',
                fontSize: 13,
                fontWeight: 600,
                background: '#0f172a',
                color: '#fff',
                border: 'none',
                borderRadius: 6,
                cursor: 'pointer',
              }}
            >
              🔁 重试
            </button>
          </>
        )}
      </div>
    </div>
  );
}
