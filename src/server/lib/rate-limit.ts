// 2026-05-24 v13 P0.4 · 简单内存级限流(防爆破)
//
// 用途:登录失败次数限制 · 防爆破密码
// 设计:
//   - 纯内存 Map · 重启清零(5-20 人小团队足够 · 不引 redis)
//   - key 用 IP+username 组合(防 IP 攻击多个账号)
//   - 失败 5 次 → 锁 15 分钟 · 锁期内继续失败不延长
//   - 锁期到后重置计数
//   - 每 5 分钟扫一次清理过期 entry · 防内存泄漏

interface AttemptRecord {
  failCount: number;
  firstFailAt: number;
  lockedUntil: number; // 0 = 未锁
}

const ATTEMPTS = new Map<string, AttemptRecord>();
const MAX_FAILS = 5;
const LOCK_DURATION_MS = 15 * 60 * 1000; // 15 分钟
const WINDOW_MS = 15 * 60 * 1000; // 失败计数窗口

// 启动时注册定时清理
let _swept = false;
function ensureSweeper() {
  if (_swept) return;
  _swept = true;
  setInterval(() => {
    const now = Date.now();
    for (const [key, rec] of ATTEMPTS) {
      // 清理:已解锁 + 窗口外
      if (now - rec.firstFailAt > WINDOW_MS && now > rec.lockedUntil) {
        ATTEMPTS.delete(key);
      }
    }
  }, 5 * 60 * 1000); // 每 5 分钟
}

export interface RateLimitCheckResult {
  ok: boolean;
  /** 还能失败几次(达到 0 时下次会锁) */
  remaining: number;
  /** 锁解封时间戳(ms)· ok=false 时填 */
  lockedUntil?: number;
  /** 锁还剩多少秒(便于 UI 显示) */
  retryAfterSec?: number;
}

/** 检查是否被锁(不增计数) */
export function checkLogin(key: string): RateLimitCheckResult {
  ensureSweeper();
  const rec = ATTEMPTS.get(key);
  const now = Date.now();
  if (!rec) return { ok: true, remaining: MAX_FAILS };
  if (now < rec.lockedUntil) {
    return {
      ok: false,
      remaining: 0,
      lockedUntil: rec.lockedUntil,
      retryAfterSec: Math.ceil((rec.lockedUntil - now) / 1000),
    };
  }
  // 窗口外的旧记录清掉
  if (now - rec.firstFailAt > WINDOW_MS) {
    ATTEMPTS.delete(key);
    return { ok: true, remaining: MAX_FAILS };
  }
  return { ok: true, remaining: Math.max(0, MAX_FAILS - rec.failCount) };
}

/** 登录失败时调:增加失败计数 · 达到 5 次触发锁 */
export function recordLoginFail(key: string): RateLimitCheckResult {
  ensureSweeper();
  const now = Date.now();
  const rec = ATTEMPTS.get(key);
  if (!rec || now - rec.firstFailAt > WINDOW_MS) {
    ATTEMPTS.set(key, { failCount: 1, firstFailAt: now, lockedUntil: 0 });
    return { ok: true, remaining: MAX_FAILS - 1 };
  }
  // 已锁期间又来 · 不延长
  if (now < rec.lockedUntil) {
    return {
      ok: false,
      remaining: 0,
      lockedUntil: rec.lockedUntil,
      retryAfterSec: Math.ceil((rec.lockedUntil - now) / 1000),
    };
  }
  rec.failCount += 1;
  if (rec.failCount >= MAX_FAILS) {
    rec.lockedUntil = now + LOCK_DURATION_MS;
    return {
      ok: false,
      remaining: 0,
      lockedUntil: rec.lockedUntil,
      retryAfterSec: Math.ceil(LOCK_DURATION_MS / 1000),
    };
  }
  return { ok: true, remaining: MAX_FAILS - rec.failCount };
}

/** 登录成功时调:清掉该 key 的失败记录 */
export function clearLoginFails(key: string): void {
  ATTEMPTS.delete(key);
}

/** 给 login 路由构造 rate limit key · IP + username */
export function buildLoginKey(ip: string | undefined, username: string): string {
  return `${ip ?? '?'}::${username.toLowerCase()}`;
}
