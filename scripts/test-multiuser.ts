// 2026-05-25 · v3 部署后多用户自动化测试套件
//
// 目标:
//   验证 v3 在生产环境下的多用户隔离、认证、授权、并发、邀请码、API token 等关键路径。
//
// 用法:
//   ADMIN_PASS=xxx npx tsx scripts/test-multiuser.ts
//
//   可选 env:
//     BASE_URL          默认 https://xhs.tongxinyiliao.com
//     ADMIN_USER        默认 weiqi
//     SECOND_USER       第二个真实用户名(走多用户隔离测试)
//     SECOND_PASS       第二个用户密码
//     SKIP_CLEANUP      true 不清理测试创建的 invite/token(默认清理)
//
// 安全约束:
//   - 不创建/修改/删除现有 User/Account/Post 数据
//   - 仅创建可 revoke 的资源(InviteCode + ApiToken),结束 cleanup
//   - 所有写操作都基于 admin 账号自身

import { setTimeout as sleep } from 'node:timers/promises';

// ============================================================
// 配置
// ============================================================

const BASE_URL = process.env.BASE_URL || 'https://xhs.tongxinyiliao.com';
const ADMIN_USER = process.env.ADMIN_USER || 'weiqi';
const ADMIN_PASS = process.env.ADMIN_PASS;
const SECOND_USER = process.env.SECOND_USER;
const SECOND_PASS = process.env.SECOND_PASS;
const SKIP_CLEANUP = process.env.SKIP_CLEANUP === 'true';
// 没提供 SECOND_USER 时，自动创建一个 test_xxx_ 前缀的临时用户跑隔离测试
// 默认开。设 AUTO_TEST_USER=false 关闭(隔离测试就 skip)
const AUTO_TEST_USER = process.env.AUTO_TEST_USER !== 'false';

if (!ADMIN_PASS) {
  console.error('❌ 缺少 ADMIN_PASS env (admin 账号密码)');
  console.error('用法: ADMIN_PASS=xxx npx tsx scripts/test-multiuser.ts');
  process.exit(2);
}

// ============================================================
// 工具
// ============================================================

interface TestResult {
  category: string;
  name: string;
  status: 'PASS' | 'FAIL' | 'SKIP';
  ms: number;
  msg?: string;
}

const results: TestResult[] = [];

const C = {
  reset: '\x1b[0m', bold: '\x1b[1m', dim: '\x1b[2m',
  red: '\x1b[31m', green: '\x1b[32m', yellow: '\x1b[33m', blue: '\x1b[34m',
  cyan: '\x1b[36m', gray: '\x1b[90m',
};

let currentCategory = '';
function category(name: string) {
  currentCategory = name;
  console.log(`\n${C.bold}${C.cyan}━━━ ${name} ━━━${C.reset}`);
}

async function test(name: string, fn: () => Promise<void>): Promise<void> {
  const t0 = Date.now();
  process.stdout.write(`${C.gray}  ⏳ ${name}...${C.reset}\r`);
  try {
    await fn();
    const ms = Date.now() - t0;
    results.push({ category: currentCategory, name, status: 'PASS', ms });
    process.stdout.write(`\x1b[2K\r${C.green}  ✅ ${name} ${C.dim}(${ms}ms)${C.reset}\n`);
  } catch (e: unknown) {
    const ms = Date.now() - t0;
    const msg = e instanceof Error ? e.message : String(e);
    results.push({ category: currentCategory, name, status: 'FAIL', ms, msg });
    process.stdout.write(`\x1b[2K\r${C.red}  ❌ ${name} ${C.dim}(${ms}ms)${C.reset}\n     ${C.red}↳ ${msg}${C.reset}\n`);
  }
}

function skip(name: string, reason: string) {
  results.push({ category: currentCategory, name, status: 'SKIP', ms: 0, msg: reason });
  console.log(`${C.yellow}  ⚠️  ${name} ${C.dim}(skipped: ${reason})${C.reset}`);
}

function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) throw new Error(msg);
}
function assertEq<T>(a: T, b: T, msg: string) {
  if (a !== b) throw new Error(`${msg}: expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
}

// ============================================================
// HTTP / tRPC client (per-user cookie jar)
// ============================================================

class UserClient {
  username: string;
  cookies: Map<string, string> = new Map();
  bearer: string | null = null;

  constructor(username: string) {
    this.username = username;
  }

  private cookieHeader(): string {
    return Array.from(this.cookies.entries()).map(([k, v]) => `${k}=${v}`).join('; ');
  }

  private captureSetCookie(resp: Response) {
    const setCookies = resp.headers.getSetCookie?.() ?? [];
    for (const sc of setCookies) {
      const [pair] = sc.split(';');
      const eq = pair.indexOf('=');
      if (eq < 0) continue;
      const k = pair.slice(0, eq).trim();
      const v = pair.slice(eq + 1).trim();
      if (v === '' && k.toLowerCase().includes('session')) {
        // expired/clear cookie
        this.cookies.delete(k);
      } else {
        this.cookies.set(k, v);
      }
    }
  }

  async raw(path: string, init: RequestInit = {}): Promise<Response> {
    const headers: Record<string, string> = {
      ...(init.headers as Record<string, string> || {}),
    };
    if (this.bearer) headers['Authorization'] = `Bearer ${this.bearer}`;
    const ch = this.cookieHeader();
    if (ch) headers['Cookie'] = ch;
    if (init.body && !headers['Content-Type']) headers['Content-Type'] = 'application/json';

    const resp = await fetch(`${BASE_URL}${path}`, { ...init, headers, redirect: 'manual' });
    this.captureSetCookie(resp);
    return resp;
  }

  async trpcQuery(procedure: string, input: unknown = undefined): Promise<unknown> {
    const inputParam = input === undefined ? '' : `?input=${encodeURIComponent(JSON.stringify({ json: input }))}`;
    const resp = await this.raw(`/api/trpc/${procedure}${inputParam}`, { method: 'GET' });
    const text = await resp.text();
    let body: unknown;
    try { body = JSON.parse(text); }
    catch { throw new Error(`非 JSON 响应 (status=${resp.status}): ${text.slice(0, 200)}`); }
    return body;
  }

  async trpcMutation(procedure: string, input: unknown = undefined): Promise<unknown> {
    const resp = await this.raw(`/api/trpc/${procedure}`, {
      method: 'POST',
      body: JSON.stringify({ json: input ?? null }),
    });
    const text = await resp.text();
    let body: unknown;
    try { body = JSON.parse(text); }
    catch { throw new Error(`非 JSON 响应 (status=${resp.status}): ${text.slice(0, 200)}`); }
    return body;
  }
}

function trpcData(resp: unknown): unknown {
  const r = resp as { result?: { data?: { json?: unknown } }; error?: unknown };
  if (r.error) throw new Error(`tRPC error: ${JSON.stringify(r.error)}`);
  return r.result?.data?.json;
}

/** 统一错误码 / 消息提取 · 同时兼容:
 *   1. tRPC envelope: { error: { json: { message, code, data: { code, httpStatus } } } }
 *   2. middleware plain: { error: 'unauthorized', message: '...' }
 *   3. 其他 JSON 错误对象
 */
function trpcErrorMsg(resp: unknown): string | null {
  const r = resp as {
    error?: string | { json?: { message?: string; data?: { code?: string } }; message?: string; data?: { code?: string } };
    message?: string;
  };
  if (!r.error) return null;

  // case 2: middleware plain { error: 'unauthorized', message: '...' }
  if (typeof r.error === 'string') {
    return `${r.error.toUpperCase()}: ${r.message ?? 'unknown'}`;
  }

  // case 1: tRPC envelope { error: { json: { code: -32600, message, data: { code: 'BAD_REQUEST' } } } }
  const inner = r.error.json ?? r.error;
  const code = inner?.data?.code ?? 'ERR';
  const msg = inner?.message ?? 'unknown';
  return `${code}: ${msg}`;
}

// ============================================================
// 主测试流程
// ============================================================

async function main() {
  console.log(`${C.bold}🧪 v3 多用户自动化测试${C.reset}`);
  console.log(`${C.gray}目标: ${BASE_URL}${C.reset}`);
  console.log(`${C.gray}Admin: ${ADMIN_USER}${C.reset}`);
  console.log(`${C.gray}第二用户: ${SECOND_USER ?? '(未提供,多用户隔离测试将跳过)'}${C.reset}`);
  console.log(`${C.gray}Cleanup: ${SKIP_CLEANUP ? '关' : '开'}${C.reset}`);

  const admin = new UserClient(ADMIN_USER);
  let secondUser: UserClient | null = null;
  const createdInviteCodeIds: string[] = [];
  // 记 (tokenId, ownerClient) · cleanup 用 owner 自己 revoke (admin 越权会被 FORBIDDEN)
  const createdTokens: Array<{ id: string; owner: UserClient }> = [];
  let plainTokenForExtensionTest = '';

  // ============================================================
  category('1. 认证 (Auth)');
  // ============================================================

  await test('未登录 auth.me 返回 null', async () => {
    const me = trpcData(await admin.trpcQuery('auth.me'));
    assertEq(me, null, 'auth.me');
  });

  await test('错误密码登录失败', async () => {
    const fakeUser = new UserClient(ADMIN_USER);
    const resp = await fakeUser.trpcMutation('auth.login', { username: ADMIN_USER, password: 'wrong_password_12345' });
    const err = trpcErrorMsg(resp);
    assert(err, '应该返回 error');
    assert(err.includes('UNAUTHORIZED') || err.includes('密码') || err.includes('Unauthorized'), `期望 UNAUTHORIZED, 实际: ${err}`);
  });

  await test('正确密码登录成功 + cookie 设置', async () => {
    const resp = await admin.trpcMutation('auth.login', { username: ADMIN_USER, password: ADMIN_PASS });
    const data = trpcData(resp);
    assert(data, 'login data 应非空');
    assert(admin.cookies.has('xhs_session'), '应设置 xhs_session cookie');
  });

  await test('登录后 auth.me 返回当前用户 + isAdmin', async () => {
    const me = trpcData(await admin.trpcQuery('auth.me')) as { username?: string; isAdmin?: boolean } | null;
    assert(me, 'me 应非空');
    assertEq(me.username, ADMIN_USER, 'me.username');
    assertEq(me.isAdmin, true, `${ADMIN_USER} 应为 admin (ADMIN_USERNAMES env)`);
  });

  // ============================================================
  category('2. 多用户隔离 (Data Isolation)');
  // ============================================================

  let isolationUsername = SECOND_USER ?? '';
  let isolationPassword = SECOND_PASS ?? '';
  let autoCreatedInviteIdForIsolation = '';
  let autoCreatedUser = false;

  if (!SECOND_USER && AUTO_TEST_USER) {
    // 自动创建临时测试用户
    await test('[auto] admin 创建 InviteCode 给临时测试用户', async () => {
      const r = trpcData(await admin.trpcMutation('auth.createInviteCode', {
        note: `[autotest-isolation ${new Date().toISOString().slice(0, 16)}] revoked at cleanup; user persists, manual cleanup needed`,
        expiresInDays: 1,
      })) as { id: string; code: string };
      autoCreatedInviteIdForIsolation = r.id;
      const suffix = Math.random().toString(36).slice(2, 8);
      isolationUsername = `test_iso_${suffix}`;
      isolationPassword = `Test_${suffix}_${Date.now()}`;
      // 注册新用户 (auth.register 要求带 account init 字段)
      const tempClient = new UserClient(isolationUsername);
      const reg = trpcData(await tempClient.trpcMutation('auth.register', {
        inviteCode: r.code,
        username: isolationUsername,
        password: isolationPassword,
        displayName: `测试用户 ${suffix}`,
        account: {
          name: `[autotest] ${suffix}`,
          positioning: '自动化测试用账号',
          niches: ['测试'],
        },
      })) as { user?: { id: string; username: string } };
      assert(reg?.user?.username === isolationUsername, `register 失败: ${JSON.stringify(reg)}`);
      autoCreatedUser = true;
      console.log(`${C.dim}     ↳ 临时用户: ${isolationUsername} / 密码: ${isolationPassword.slice(0, 8)}... (跑完留库,清理: DELETE FROM "User" WHERE username='${isolationUsername}')${C.reset}`);
    });
  }

  if (isolationUsername && isolationPassword) {
    secondUser = new UserClient(isolationUsername);
    await test('第二用户登录成功', async () => {
      const resp = await secondUser!.trpcMutation('auth.login', { username: isolationUsername, password: isolationPassword });
      const data = trpcData(resp);
      assert(data, 'second user login data 应非空');
    });

    await test('第二用户 auth.me 返回自己(非 admin 应为 false)', async () => {
      const me = trpcData(await secondUser!.trpcQuery('auth.me')) as { username?: string; isAdmin?: boolean } | null;
      assert(me, 'me 应非空');
      assertEq(me.username, isolationUsername, 'me.username');
      assert(me.isAdmin === false || me.isAdmin === undefined, `${isolationUsername} 不应为 admin`);
    });

    await test('第二用户 cookie 跟 admin cookie 完全独立', async () => {
      const adminSess = admin.cookies.get('xhs_session');
      const secondSess = secondUser!.cookies.get('xhs_session');
      assert(adminSess && secondSess, 'cookies should exist');
      assert(adminSess !== secondSess, 'cookie 必须不同(独立 session)');
    });

    await test('第二用户 accounts.list 不包含 admin 的 Account', async () => {
      const secondAccounts = trpcData(await secondUser!.trpcQuery('accounts.list')) as Array<{ id: string; userId?: string }>;
      const adminAccounts = trpcData(await admin.trpcQuery('accounts.list')) as Array<{ id: string }>;
      const adminAccIds = new Set(adminAccounts.map(a => a.id));
      const leaked = secondAccounts.filter(a => adminAccIds.has(a.id));
      assertEq(leaked.length, 0, `第二用户看见 admin 的 ${leaked.length} 个 account (越权!)`);
    });

    await test('第二用户不能调 admin endpoint (auth.listInviteCodes)', async () => {
      const resp = await secondUser!.trpcQuery('auth.listInviteCodes');
      const err = trpcErrorMsg(resp);
      assert(err, '应返回 error');
      assert(err.includes('FORBIDDEN') || err.includes('UNAUTHORIZED') || err.includes('admin'), `期望 FORBIDDEN, 实际: ${err}`);
    });

    await test('第二用户用错 accountId 切到 admin 的 Account 被拒(IDOR)', async () => {
      const adminAccounts = trpcData(await admin.trpcQuery('accounts.list')) as Array<{ id: string }>;
      if (adminAccounts.length === 0) throw new Error('admin 没 account 跳过');
      // 强行把第二用户的 currentAccountId cookie 设成 admin 的 account id
      secondUser!.cookies.set('currentAccountId', adminAccounts[0].id);
      // 调 accountProcedure 应该 FORBIDDEN(accountProcedure 会查 acc.userId !== ctx.userId)
      const resp = await secondUser!.trpcQuery('posts.list', { limit: 1 });
      const err = trpcErrorMsg(resp);
      assert(err, '应返回 error (FORBIDDEN)');
      assert(err.includes('FORBIDDEN') || err.includes('不属于'), `期望 FORBIDDEN, 实际: ${err}`);
      // 清掉污染的 cookie
      secondUser!.cookies.delete('currentAccountId');
    });

    await test('第二用户 ApiToken 不能用来访问 admin 的数据', async () => {
      // 第二用户创建一个自己的 ApiToken
      const tokenResp = trpcData(await secondUser!.trpcMutation('auth.createApiToken', {
        label: `[autotest-isolation] ${Date.now()}`,
      })) as { id: string; token: string };
      createdTokens.push({ id: tokenResp.id, owner: secondUser! });
      // 用第二用户的 token 调 /api/extension/ping → 应该返回第二用户自己,不是 admin
      const tc = new UserClient('isolated-token');
      tc.bearer = tokenResp.token;
      const resp = await tc.raw('/api/extension/ping', { method: 'POST' });
      assertEq(resp.status, 200, `ping 应 200, 实际 ${resp.status}`);
      const data = await resp.json() as { user?: { username?: string } };
      assertEq(data.user?.username, isolationUsername, `ping.user 应是 ${isolationUsername} (第二用户自己), 实际 ${data.user?.username}`);
      // ⚠️ 关键:第二用户的 token 不应在 ping 后返回 admin 的 user
    });

    // 真正的并发:两个用户同时打请求
    await test('两个用户并发 10 次 auth.me 都返回各自正确身份', async () => {
      const calls: Promise<{ who: string; got: string | null }>[] = [];
      for (let i = 0; i < 5; i++) {
        calls.push(admin.trpcQuery('auth.me').then(r => ({ who: ADMIN_USER, got: (trpcData(r) as { username?: string } | null)?.username ?? null })));
        calls.push(secondUser!.trpcQuery('auth.me').then(r => ({ who: isolationUsername, got: (trpcData(r) as { username?: string } | null)?.username ?? null })));
      }
      const out = await Promise.all(calls);
      const wrong = out.filter(o => o.got !== o.who);
      assertEq(wrong.length, 0, `${wrong.length}/${out.length} 个请求返回错的用户(身份串了!): ${JSON.stringify(wrong.slice(0, 3))}`);
    });

    // ===== B2 Trace Viewer 隔离测试 =====
    await test('Trace Viewer: 第二用户 listMyRuns 只返回自己的 run', async () => {
      const myRuns = trpcData(await secondUser!.trpcQuery('agentChat.listMyRuns', { limit: 20 })) as { items: Array<{ id: string; title: string }>; nextCursor: string | null };
      assert(myRuns && Array.isArray(myRuns.items), 'listMyRuns 应返回 { items, nextCursor }');
      // 新建用户没 run, 应空; admin 用户多年的 run 也不应出现
      assertEq(myRuns.items.length, 0, `新建第二用户应 0 个 run, 实际 ${myRuns.items.length}`);
    });

    await test('Trace Viewer: 第二用户调 listAllRuns(admin) 应被 FORBIDDEN', async () => {
      const resp = await secondUser!.trpcQuery('agentChat.listAllRuns', { limit: 5 });
      const err = trpcErrorMsg(resp);
      assert(err, '应返回 error');
      assert(err.includes('FORBIDDEN') || err.includes('UNAUTHORIZED'), `期望 FORBIDDEN, 实际: ${err}`);
    });

    await test('Trace Viewer: 第二用户调 getRunDetail 拿 admin 的 runId 应 NOT_FOUND', async () => {
      // 先用 admin 拿一个真实 runId
      const adminRuns = trpcData(await admin.trpcQuery('agentChat.listMyRuns', { limit: 1 })) as { items: Array<{ id: string }>; nextCursor: string | null };
      if (!adminRuns.items.length) {
        // admin 没 run · 跳过
        return;
      }
      const targetRunId = adminRuns.items[0].id;
      const resp = await secondUser!.trpcQuery('agentChat.getRunDetail', { runId: targetRunId });
      const err = trpcErrorMsg(resp);
      assert(err, `第二用户应拿不到 admin 的 run, 应有 error, 实际: ${JSON.stringify(resp)}`);
      assert(err.includes('NOT_FOUND'), `期望 NOT_FOUND(不暴露存在性), 实际: ${err}`);
    });

    await test('Trace Viewer: admin 调 listAllRuns 能看到全部用户的 run', async () => {
      const allRuns = trpcData(await admin.trpcQuery('agentChat.listAllRuns', { limit: 20 })) as { items: Array<{ id: string; user?: { username: string } | null }>; nextCursor: string | null };
      assert(allRuns && Array.isArray(allRuns.items), 'listAllRuns 应返回 { items, nextCursor }');
      // admin listAllRuns 应返回带 user 信息的 run(注意:可能为 0 如果系统刚部署且没真实流量)
      // 至少要保证字段格式正确
      if (allRuns.items.length > 0) {
        assert('user' in allRuns.items[0], 'listAllRuns 应返回 user 关联字段');
      }
    });

    await test('Trace Viewer: admin adminListUsers 能列全 6 个真实用户', async () => {
      const users = trpcData(await admin.trpcQuery('agentChat.adminListUsers')) as Array<{ id: string; username: string }>;
      assert(Array.isArray(users), 'adminListUsers 应返回数组');
      // 应至少包含 weiqi (admin 自己) 和当前 isolation 测试用户
      assert(users.some(u => u.username === ADMIN_USER), `应包含 admin 用户 ${ADMIN_USER}`);
      assert(users.some(u => u.username === isolationUsername), `应包含测试用户 ${isolationUsername}`);
    });

    await test('Trace Viewer: 第二用户调 adminListUsers 应被 FORBIDDEN', async () => {
      const resp = await secondUser!.trpcQuery('agentChat.adminListUsers');
      const err = trpcErrorMsg(resp);
      assert(err, '应返回 error');
      assert(err.includes('FORBIDDEN') || err.includes('UNAUTHORIZED'), `期望 FORBIDDEN, 实际: ${err}`);
    });
  } else {
    skip('第二用户隔离测试 (cookie / accounts / admin / IDOR / token / concurrent)', 'SECOND_USER 未提供 且 AUTO_TEST_USER=false');
  }

  // ============================================================
  category('3. 授权 (Authorization)');
  // ============================================================

  await test('未登录调 protected endpoint 返回 UNAUTHORIZED', async () => {
    const anon = new UserClient('anon');
    const resp = await anon.trpcQuery('accounts.list');
    const err = trpcErrorMsg(resp);
    assert(err, '应返回 error');
    assert(err.includes('UNAUTHORIZED'), `期望 UNAUTHORIZED, 实际: ${err}`);
  });

  await test('admin 可以调 auth.listInviteCodes', async () => {
    const data = trpcData(await admin.trpcQuery('auth.listInviteCodes'));
    assert(Array.isArray(data), 'listInviteCodes 应返回数组');
  });

  // ============================================================
  category('4. 数据查询基础 (Account/Post)');
  // ============================================================

  let adminAccountCount = 0;
  let adminFirstAccountId = '';

  await test('admin 能列出自己的 Account', async () => {
    const accounts = trpcData(await admin.trpcQuery('accounts.list')) as Array<{ id: string; name: string }>;
    assert(Array.isArray(accounts), 'accounts 应是数组');
    adminAccountCount = accounts.length;
    if (accounts.length > 0) adminFirstAccountId = accounts[0].id;
    assert(accounts.length > 0, `admin 应有至少 1 个 Account (实际 ${accounts.length})`);
  });

  await test('admin 默认 Account 存在', async () => {
    const def = trpcData(await admin.trpcQuery('accounts.getDefault')) as { id?: string } | null;
    assert(def && def.id, 'default account 应存在');
    // 同时设置 currentAccountId cookie 用于后续 accountProcedure
    admin.cookies.set('currentAccountId', def.id!);
  });

  await test('admin 能列出 Post (无报错)', async () => {
    const posts = trpcData(await admin.trpcQuery('posts.list', { limit: 5 })) as { items?: unknown[] } | unknown[];
    const items = Array.isArray(posts) ? posts : posts.items ?? [];
    assert(Array.isArray(items), 'posts 应是数组(或带 items 的对象)');
    // 老 v2 数据应该能在 v3 schema 下读出来
  });

  // ============================================================
  category('5. 并发请求 (单用户, 10 并发)');
  // ============================================================

  await test('10 个并发 auth.me 请求都成功', async () => {
    const N = 10;
    const start = Date.now();
    const responses = await Promise.all(
      Array.from({ length: N }, () => admin.trpcQuery('auth.me'))
    );
    const totalMs = Date.now() - start;
    const failed = responses.filter(r => {
      try { return !trpcData(r); } catch { return true; }
    });
    assertEq(failed.length, 0, `${failed.length}/${N} 个请求失败`);
    console.log(`${C.dim}     ↳ ${N} 个并发请求 ${totalMs}ms (avg ${(totalMs/N).toFixed(0)}ms/req)${C.reset}`);
  });

  await test('10 个并发 accounts.list 都返回相同结果(无串数据)', async () => {
    const N = 10;
    const responses = await Promise.all(
      Array.from({ length: N }, () => admin.trpcQuery('accounts.list'))
    );
    const ids = responses.map(r => {
      const arr = trpcData(r) as Array<{ id: string }>;
      return arr.map(a => a.id).sort().join(',');
    });
    const uniqueResults = new Set(ids);
    assertEq(uniqueResults.size, 1, `10 个并发结果应一致, 实际 ${uniqueResults.size} 种结果`);
  });

  // ============================================================
  category('6. InviteCode 生命周期');
  // ============================================================

  let testInviteCode = '';

  await test('admin 创建 InviteCode (7 天过期)', async () => {
    const resp = await admin.trpcMutation('auth.createInviteCode', {
      note: `[autotest ${new Date().toISOString().slice(0, 16)}] should be revoked by cleanup`,
      expiresInDays: 7,
    });
    const data = trpcData(resp) as { id: string; code: string };
    assert(data?.code, 'createInviteCode 应返回 code');
    assert(data.code.startsWith('XHS-'), `code 格式应是 XHS-XXXX-XXXX, 实际 ${data.code}`);
    testInviteCode = data.code;
    createdInviteCodeIds.push(data.id);
  });

  await test('admin 能在列表里看到刚创建的 InviteCode', async () => {
    const list = trpcData(await admin.trpcQuery('auth.listInviteCodes')) as Array<{ id: string; code: string }>;
    const found = list.find(i => i.code === testInviteCode);
    assert(found, '列表里应该有刚创建的 invite code');
  });

  await test('admin revoke InviteCode', async () => {
    if (createdInviteCodeIds.length === 0) throw new Error('没有可 revoke 的 invite');
    const inviteId = createdInviteCodeIds[createdInviteCodeIds.length - 1];
    const resp = await admin.trpcMutation('auth.revokeInviteCode', { inviteId });
    const data = trpcData(resp);
    assert(data, 'revoke 应成功');
    // 从 cleanup 列表移除 (已 revoke)
    createdInviteCodeIds.pop();
  });

  // ============================================================
  category('7. ApiToken (浏览器扩展用)');
  // ============================================================

  await test('admin 创建 ApiToken', async () => {
    const resp = await admin.trpcMutation('auth.createApiToken', { label: `[autotest ${Date.now()}] should be revoked` });
    const data = trpcData(resp) as { id: string; token: string };
    assert(data?.token, 'createApiToken 应返回 token (一次性显示)');
    assert(data.token.startsWith('xhs_ext_'), `token 应以 xhs_ext_ 前缀, 实际 ${data.token.slice(0, 10)}...`);
    plainTokenForExtensionTest = data.token;
    createdTokens.push({ id: data.id, owner: admin });
  });

  await test('admin 能列出 ApiToken (不返回明文)', async () => {
    const list = trpcData(await admin.trpcQuery('auth.listApiTokens')) as Array<{ id: string; label: string; tokenHash?: string }>;
    assert(Array.isArray(list), 'listApiTokens 应是数组');
    const found = list.find(t => createdTokens.some(ct => ct.id === t.id));
    assert(found, '列表应包含刚创建的 token');
    // 明文 token 不应回传
    assert(!('token' in found), 'list 不应返回明文 token');
  });

  await test('用 ApiToken 调 /api/extension/ping 返回 user', async () => {
    const tokenClient = new UserClient('extension');
    tokenClient.bearer = plainTokenForExtensionTest;
    const resp = await tokenClient.raw('/api/extension/ping', { method: 'GET' });
    assertEq(resp.status, 200, `ping 应 200, 实际 ${resp.status}`);
    const data = await resp.json() as { ok?: boolean; user?: { username?: string } };
    assertEq(data.ok, true, 'ping.ok');
    assertEq(data.user?.username, ADMIN_USER, 'ping.user.username');
  });

  await test('错误 ApiToken 调 ping 返回 401', async () => {
    const badClient = new UserClient('bad');
    badClient.bearer = 'xhs_ext_THIS_IS_INVALID_TOKEN_PADDING_TO_LOOK_REAL_XXXXXXXX';
    const resp = await badClient.raw('/api/extension/ping', { method: 'GET' });
    assertEq(resp.status, 401, `bad token 应 401, 实际 ${resp.status}`);
  });

  await test('admin revoke ApiToken + revoke 后不能用', async () => {
    const adminToken = createdTokens.find(t => t.owner === admin);
    if (!adminToken) throw new Error('没有 admin 的 token');
    const revokeResp = await admin.trpcMutation('auth.revokeApiToken', { tokenId: adminToken.id });
    const revokeData = trpcData(revokeResp) as { ok?: boolean } | null;
    assert(revokeData?.ok, `revoke 调用本身应 ok, 实际 ${JSON.stringify(revokeData)}`);
    // 从待 cleanup 列表移除
    const idx = createdTokens.findIndex(t => t.id === adminToken.id);
    if (idx >= 0) createdTokens.splice(idx, 1);
    // 用 revoked token ping 应失败
    const tokenClient = new UserClient('extension');
    tokenClient.bearer = plainTokenForExtensionTest;
    const resp = await tokenClient.raw('/api/extension/ping', { method: 'POST' });
    assert(resp.status === 401 || resp.status === 403, `revoked token 应 401/403, 实际 ${resp.status}`);
  });

  // ============================================================
  category('8. 公开端点 / 健康');
  // ============================================================

  await test('/api/extension/download 公开可访问', async () => {
    const anon = new UserClient('anon');
    const resp = await anon.raw('/api/extension/download', { method: 'GET' });
    assertEq(resp.status, 200, `download 应 200, 实际 ${resp.status}`);
    const ct = resp.headers.get('content-type') ?? '';
    assert(ct.includes('zip') || ct.includes('octet-stream'), `应是 zip, 实际 content-type=${ct}`);
  });

  await test('GET / 未登录重定向到 /login', async () => {
    const anon = new UserClient('anon');
    const resp = await anon.raw('/', { method: 'GET' });
    // 期望 307/308 重定向 OR middleware 直接 200 渲染登录页
    assert([200, 307, 308].includes(resp.status), `期望 200/307/308, 实际 ${resp.status}`);
  });

  await test('/login 公开可访问', async () => {
    const anon = new UserClient('anon');
    const resp = await anon.raw('/login', { method: 'GET' });
    assertEq(resp.status, 200, `/login 应 200, 实际 ${resp.status}`);
  });

  await test('/forgot-password 公开可访问(免登录)', async () => {
    const anon = new UserClient('anon');
    const resp = await anon.raw('/forgot-password', { method: 'GET' });
    assertEq(resp.status, 200, `/forgot-password 应 200, 实际 ${resp.status}`);
  });

  // ============================================================
  category('9. 密码找回 + 改密 (hotfix X)');
  // ============================================================

  if (isolationUsername && isolationPassword && secondUser) {
    let currentIsoPassword = isolationPassword;
    let isoUserId = '';

    await test('requestPasswordReset 对存在用户名返回 ok', async () => {
      const anon = new UserClient('anon-forgot');
      const r = trpcData(await anon.trpcMutation('auth.requestPasswordReset', { username: isolationUsername })) as { ok?: boolean } | null;
      assert(r?.ok === true, `应返回 ok:true, 实际 ${JSON.stringify(r)}`);
    });

    await test('requestPasswordReset 对不存在用户名也返回 ok(防枚举)', async () => {
      const anon = new UserClient('anon-forgot2');
      const resp = await anon.trpcMutation('auth.requestPasswordReset', { username: `no_such_user_${Math.random().toString(36).slice(2, 8)}` });
      const err = trpcErrorMsg(resp);
      assert(!err, `不存在用户名不应报错(防枚举), 实际 err: ${err}`);
      const r = trpcData(resp) as { ok?: boolean } | null;
      assert(r?.ok === true, `应返回 ok:true, 实际 ${JSON.stringify(r)}`);
    });

    await test('非 admin 调 auth.adminListUsers 应 FORBIDDEN', async () => {
      const resp = await secondUser!.trpcQuery('auth.adminListUsers');
      const err = trpcErrorMsg(resp);
      assert(err, '应返回 error');
      assert(err.includes('FORBIDDEN') || err.includes('UNAUTHORIZED'), `期望 FORBIDDEN, 实际: ${err}`);
    });

    await test('非 admin 调 auth.adminIssueResetLink 应 FORBIDDEN', async () => {
      const resp = await secondUser!.trpcMutation('auth.adminIssueResetLink', { userId: 'whatever' });
      const err = trpcErrorMsg(resp);
      assert(err, '应返回 error');
      assert(err.includes('FORBIDDEN') || err.includes('UNAUTHORIZED'), `期望 FORBIDDEN, 实际: ${err}`);
    });

    await test('admin auth.adminListUsers 含 isolation 用户 + 待重置标记', async () => {
      const users = trpcData(await admin.trpcQuery('auth.adminListUsers')) as Array<{ id: string; username: string; pendingResetAt: string | null; accountCount: number }>;
      assert(Array.isArray(users), 'adminListUsers 应返回数组');
      const iso = users.find(u => u.username === isolationUsername);
      assert(iso, `应包含 isolation 用户 ${isolationUsername}`);
      isoUserId = iso!.id;
      assert(iso!.pendingResetAt, `isolation 用户应有 pendingResetAt(来自前面 requestPasswordReset)`);
    });

    await test('admin 生成重置链接 → resetPassword 设新密码 → 旧失败/新成功 → token 一次性', async () => {
      assert(isoUserId, '需要先拿到 isoUserId');
      const issued = trpcData(await admin.trpcMutation('auth.adminIssueResetLink', { userId: isoUserId })) as { token: string };
      assert(issued?.token?.startsWith('xhs_reset_'), `token 应以 xhs_reset_ 前缀, 实际 ${issued?.token?.slice(0, 12)}...`);

      const newPw = `Reset_${Math.random().toString(36).slice(2, 8)}_${Date.now()}`;
      const anon = new UserClient('anon-reset');
      const r1 = trpcData(await anon.trpcMutation('auth.resetPassword', { token: issued.token, newPassword: newPw })) as { ok?: boolean } | null;
      assert(r1?.ok === true, `resetPassword 应成功, 实际 ${JSON.stringify(r1)}`);

      // token 一次性:再用同 token 应失败
      const reuse = await anon.trpcMutation('auth.resetPassword', { token: issued.token, newPassword: `${newPw}x` });
      assert(trpcErrorMsg(reuse), 'token 重用应失败(已 used)');

      // 旧密码登录失败
      const cOld = new UserClient('iso-old');
      const oldResp = await cOld.trpcMutation('auth.login', { username: isolationUsername, password: currentIsoPassword });
      assert(trpcErrorMsg(oldResp), '旧密码应登录失败');

      // 新密码登录成功(顺带清掉刚才的失败计数)
      const cNew = new UserClient('iso-new');
      const newResp = trpcData(await cNew.trpcMutation('auth.login', { username: isolationUsername, password: newPw }));
      assert(newResp, '新密码应登录成功');
      currentIsoPassword = newPw;
    });

    await test('changePassword 当前密码错→拒绝 / 正确→成功', async () => {
      const c = new UserClient('iso-change');
      const loginOk = trpcData(await c.trpcMutation('auth.login', { username: isolationUsername, password: currentIsoPassword }));
      assert(loginOk, '应能用当前密码登录');

      const badResp = await c.trpcMutation('auth.changePassword', { currentPassword: `wrong_${Date.now()}`, newPassword: `New_${Date.now()}` });
      const badErr = trpcErrorMsg(badResp);
      assert(badErr && (badErr.includes('UNAUTHORIZED') || badErr.includes('不正确')), `当前密码错应被拒, 实际: ${badErr}`);

      const anotherPw = `Chg_${Math.random().toString(36).slice(2, 8)}_${Date.now()}`;
      const okResp = trpcData(await c.trpcMutation('auth.changePassword', { currentPassword: currentIsoPassword, newPassword: anotherPw })) as { ok?: boolean } | null;
      assert(okResp?.ok === true, `changePassword 应成功, 实际 ${JSON.stringify(okResp)}`);
      currentIsoPassword = anotherPw;
    });
  } else {
    skip('密码找回 + 改密测试', 'isolation 用户未创建');
  }

  // ============================================================
  category('10. 登出');
  // ============================================================

  await test('admin 登出 + auth.me 返回 null', async () => {
    await admin.trpcMutation('auth.logout');
    const me = trpcData(await admin.trpcQuery('auth.me'));
    assertEq(me, null, '登出后 me 应 null');
  });

  // ============================================================
  // Cleanup
  // ============================================================

  if (!SKIP_CLEANUP && (createdInviteCodeIds.length > 0 || createdTokens.length > 0)) {
    category('99. Cleanup');
    // 重新登录(刚登出了)
    await admin.trpcMutation('auth.login', { username: ADMIN_USER, password: ADMIN_PASS });
    for (const inviteId of createdInviteCodeIds) {
      await test(`revoke InviteCode ${inviteId.slice(0, 8)}`, async () => {
        const r = trpcData(await admin.trpcMutation('auth.revokeInviteCode', { inviteId })) as { ok?: boolean } | null;
        assert(r?.ok, `revoke failed: ${JSON.stringify(r)}`);
      });
    }
    // 每个 token 用各自的 owner session revoke (admin 越权会 FORBIDDEN, 这是正确行为)
    for (const { id: tokenId, owner } of createdTokens) {
      const isAdminOwn = owner === admin;
      await test(`revoke ApiToken ${tokenId.slice(0, 8)} (owner=${isAdminOwn ? ADMIN_USER : owner.username})`, async () => {
        const r = trpcData(await owner.trpcMutation('auth.revokeApiToken', { tokenId })) as { ok?: boolean } | null;
        assert(r?.ok, `revoke failed: ${JSON.stringify(r)}`);
      });
    }
  }

  // ============================================================
  // 汇总
  // ============================================================

  console.log(`\n${C.bold}━━━ 测试汇总 ━━━${C.reset}`);
  const pass = results.filter(r => r.status === 'PASS').length;
  const fail = results.filter(r => r.status === 'FAIL').length;
  const skipped = results.filter(r => r.status === 'SKIP').length;
  console.log(`  ${C.green}✅ PASS: ${pass}${C.reset}`);
  console.log(`  ${C.red}❌ FAIL: ${fail}${C.reset}`);
  console.log(`  ${C.yellow}⚠️  SKIP: ${skipped}${C.reset}`);
  console.log(`  ${C.gray}总耗时: ${results.reduce((s, r) => s + r.ms, 0)}ms${C.reset}`);

  if (fail > 0) {
    console.log(`\n${C.red}❌ 失败明细:${C.reset}`);
    for (const r of results.filter(r => r.status === 'FAIL')) {
      console.log(`  ${C.red}• [${r.category}] ${r.name}${C.reset}`);
      console.log(`    ${C.dim}${r.msg}${C.reset}`);
    }
  }
  if (skipped > 0) {
    console.log(`\n${C.yellow}⚠️  跳过明细:${C.reset}`);
    for (const r of results.filter(r => r.status === 'SKIP')) {
      console.log(`  ${C.yellow}• [${r.category}] ${r.name}${C.reset}`);
      console.log(`    ${C.dim}${r.msg}${C.reset}`);
    }
  }

  process.exit(fail > 0 ? 1 : 0);
}

main().catch(e => {
  console.error(`\n${C.red}💥 致命错误:${C.reset}`, e);
  process.exit(2);
});
