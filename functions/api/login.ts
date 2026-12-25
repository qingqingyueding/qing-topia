import jwt from '@tsndr/cloudflare-worker-jwt';
import { verifyPassword } from '../lib/password';

// 登录防爆破：同一 IP 15 分钟内失败 10 次后拒绝登录（原始 IP 只存哈希）
async function sha256(text) {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(hash)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function ensureAttemptsTable(db) {
  await db.prepare(
    `CREATE TABLE IF NOT EXISTS login_attempts (
       id INTEGER PRIMARY KEY AUTOINCREMENT,
       ip_hash TEXT,
       username TEXT,
       success INTEGER NOT NULL DEFAULT 0,
       created_at TEXT NOT NULL DEFAULT (datetime('now'))
     )`
  ).run();
}

export async function onRequestPost(context) {
  const { request, env } = context;

  try {
    const body = await request.json();
    const { username, password } = body;

    if (!username || !password) {
      return new Response(JSON.stringify({ error: "用户名或密码不能为空" }), { status: 400 });
    }

    const db = env.DB;
    await ensureAttemptsTable(db);
    const ip = request.headers.get('CF-Connecting-IP') || '';
    const ipHash = ip ? await sha256(ip) : '';

    if (ipHash) {
      const row = await db.prepare(
        "SELECT COUNT(*) AS c FROM login_attempts WHERE ip_hash = ? AND success = 0 AND created_at > datetime('now', '-15 minutes')"
      ).bind(ipHash).first();
      if (row && row.c >= 10) {
        return new Response(JSON.stringify({ error: "尝试次数过多，请 15 分钟后再试" }), { status: 429 });
      }
    }

    const recordAttempt = async (success) => {
      try {
        await db.prepare('INSERT INTO login_attempts (ip_hash, username, success) VALUES (?, ?, ?)')
          .bind(ipHash, String(username).slice(0, 50), success ? 1 : 0)
          .run();
        await db.prepare("DELETE FROM login_attempts WHERE created_at < datetime('now', '-1 day')").run();
      } catch {
        // 记录失败不影响登录本身
      }
    };

    const user = await db.prepare('SELECT * FROM users WHERE username = ?')
      .bind(username)
      .first();

    // 比对密码 — 优先哈希比对，兼容明文（迁移过渡期）
    const passwordOk = !!user && (user.salt
      ? await verifyPassword(password, user.password, user.salt)
      : user.password === password);

    if (!passwordOk) {
      await recordAttempt(false);
      return new Response(JSON.stringify({ error: "账号或密码错误" }), { status: 401 });
    }

    await recordAttempt(true);

    if (!env.JWT_SECRET) {
      return new Response(JSON.stringify({ error: "服务器未配置 JWT_SECRET" }), { status: 500 });
    }
    const token = await jwt.sign({
      username: user.username,
      exp: Math.floor(Date.now() / 1000) + (24 * 60 * 60)
    }, env.JWT_SECRET);

    return new Response(JSON.stringify({ success: true, token }), {
      headers: { "Content-Type": "application/json" }
    });

  } catch (error) {
    return new Response(JSON.stringify({ error: "登录失败，请稍后再试" }), { status: 500 });
  }
}
