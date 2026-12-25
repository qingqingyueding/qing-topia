import { getAuthenticatedUser, unauthorizedResponse } from '../lib/auth';

// 悄悄话留言板
// - POST   /api/whispers        任何人可留言；记录 IP 所在城市（Cloudflare request.cf），
//                                原始 IP 不落库，只存哈希用于防刷限流
// - GET    /api/whispers        登录后可查看全部留言
// - DELETE /api/whispers?id=123 只有管理员可删除
// 管理员判定：环境变量 ADMIN_USERNAME 指定登录用户名；未设置时，
// users 表里最早创建的账号（站长）为管理员。

async function ensureTable(db) {
  await db.prepare(
    `CREATE TABLE IF NOT EXISTS whispers (
       id INTEGER PRIMARY KEY AUTOINCREMENT,
       name TEXT NOT NULL DEFAULT '匿名',
       content TEXT NOT NULL,
       city TEXT,
       region TEXT,
       country TEXT,
       ip_hash TEXT,
       created_at TEXT NOT NULL DEFAULT (datetime('now'))
     )`
  ).run();
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

async function sha256(text) {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(hash)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function isAdmin(env, username) {
  if (!username) return false;
  if (env.ADMIN_USERNAME) return username === env.ADMIN_USERNAME;
  try {
    const first = await env.DB.prepare('SELECT username FROM users ORDER BY id ASC LIMIT 1').first();
    return !!first && first.username === username;
  } catch {
    return false;
  }
}

export async function onRequestPost(context) {
  const { request, env } = context;
  try {
    const body = await request.json().catch(() => ({}));
    const content = String(body.content || '').trim();
    const name = String(body.name || '').trim().slice(0, 20) || '匿名';

    if (!content) return json({ error: '悄悄话不能为空' }, 400);
    if (content.length > 500) return json({ error: '悄悄话最多 500 字' }, 400);
    // 蜜罐字段：正常访客不会填，机器人填了直接拒绝
    if (body.website) return json({ error: '提交失败' }, 400);

    const db = env.DB;
    await ensureTable(db);

    const ip = request.headers.get('CF-Connecting-IP') || '';
    const ipHash = ip ? await sha256(ip) : '';

    // 防刷：同一 IP 一小时最多 5 条
    if (ipHash) {
      const row = await db.prepare(
        "SELECT COUNT(*) AS c FROM whispers WHERE ip_hash = ? AND created_at > datetime('now', '-1 hour')"
      ).bind(ipHash).first();
      if (row && row.c >= 5) return json({ error: '说得太快啦，休息一会儿再来' }, 429);
    }

    // Cloudflare 提供的 IP 定位，精确到城市
    const cf = request.cf || {};
    const city = cf.city || null;
    const region = cf.region || null;
    const country = cf.country || null;

    await db.prepare(
      'INSERT INTO whispers (name, content, city, region, country, ip_hash) VALUES (?, ?, ?, ?, ?, ?)'
    ).bind(name, content, city, region, country, ipHash).run();

    return json({ success: true });
  } catch (error) {
    return json({ error: error.message }, 500);
  }
}

export async function onRequestGet(context) {
  const { request, env } = context;
  const user = await getAuthenticatedUser(request, env);
  if (!user) return unauthorizedResponse();

  try {
    const db = env.DB;
    await ensureTable(db);
    const { results } = await db.prepare(
      'SELECT id, name, content, city, region, country, created_at FROM whispers ORDER BY id DESC LIMIT 200'
    ).all();
    return json({
      whispers: results || [],
      canDelete: await isAdmin(env, user.username),
    });
  } catch (error) {
    return json({ error: error.message }, 500);
  }
}

export async function onRequestDelete(context) {
  const { request, env } = context;
  const user = await getAuthenticatedUser(request, env);
  if (!user) return unauthorizedResponse();
  if (!(await isAdmin(env, user.username))) {
    return json({ error: '只有管理员可以删除悄悄话' }, 403);
  }

  const id = new URL(request.url).searchParams.get('id');
  if (!id || !/^\d+$/.test(id)) return json({ error: '缺少留言 id' }, 400);

  try {
    const db = env.DB;
    await ensureTable(db);
    await db.prepare('DELETE FROM whispers WHERE id = ?').bind(Number(id)).run();
    return json({ success: true });
  } catch (error) {
    return json({ error: error.message }, 500);
  }
}
