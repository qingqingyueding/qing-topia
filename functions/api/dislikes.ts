import { getAuthenticatedUser, isAdminUser, unauthorizedResponse } from '../lib/auth';

// 不喜欢（按登录用户隔离，图片不再对该用户显示）
// - GET    /api/dislikes        当前用户不喜欢的图片列表
// - GET    /api/dislikes?all=1  管理员查看所有用户的不喜欢列表
// - POST   /api/dislikes        标记不喜欢 { public_id, version, format, width, height, created_at }
// - DELETE /api/dislikes?public_id=xxx 取消不喜欢（管理员可带 username 参数移除他人记录）

async function ensureTable(db) {
  await db.prepare(
    `CREATE TABLE IF NOT EXISTS dislikes (
       username TEXT NOT NULL,
       public_id TEXT NOT NULL,
       version INTEGER,
       format TEXT,
       width INTEGER,
       height INTEGER,
       img_created_at TEXT,
       created_at TEXT NOT NULL DEFAULT (datetime('now')),
       PRIMARY KEY (username, public_id)
     )`
  ).run();
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

export async function onRequestGet(context) {
  const { request, env } = context;
  const user = await getAuthenticatedUser(request, env);
  if (!user) return unauthorizedResponse();
  await ensureTable(env.DB);
  const all = new URL(request.url).searchParams.get('all') === '1';
  if (all) {
    if (!(await isAdminUser(env, user.username))) {
      return json({ error: '只有管理员可以查看' }, 403);
    }
    const { results } = await env.DB.prepare(
      'SELECT username, public_id, version, format, width, height, img_created_at AS img_created_at, created_at FROM dislikes ORDER BY created_at DESC LIMIT 500'
    ).all();
    return json({ items: results || [] });
  }
  const { results } = await env.DB.prepare(
    'SELECT public_id, version, format, width, height, img_created_at AS created_at FROM dislikes WHERE username = ? ORDER BY created_at DESC'
  ).bind(user.username).all();
  return json({ resources: results || [] });
}

export async function onRequestPost(context) {
  const { request, env } = context;
  const user = await getAuthenticatedUser(request, env);
  if (!user) return unauthorizedResponse();
  const body = await request.json().catch(() => ({}));
  const publicId = String(body.public_id || '').trim();
  if (!publicId || publicId.length > 300) return json({ error: '图片无效' }, 400);
  await ensureTable(env.DB);
  await env.DB.prepare(
    `INSERT OR REPLACE INTO dislikes (username, public_id, version, format, width, height, img_created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).bind(
    user.username,
    publicId,
    Number(body.version) || null,
    String(body.format || '').slice(0, 10) || null,
    Number(body.width) || null,
    Number(body.height) || null,
    String(body.created_at || '').slice(0, 40) || null
  ).run();
  // 不喜欢的同时从自己的收藏夹移除
  try {
    await env.DB.prepare('DELETE FROM favorites WHERE username = ? AND public_id = ?')
      .bind(user.username, publicId).run();
  } catch {}
  return json({ success: true });
}

export async function onRequestDelete(context) {
  const { request, env } = context;
  const user = await getAuthenticatedUser(request, env);
  if (!user) return unauthorizedResponse();
  const params = new URL(request.url).searchParams;
  const publicId = params.get('public_id') || '';
  if (!publicId) return json({ error: '图片无效' }, 400);
  await ensureTable(env.DB);
  const targetUser = params.get('username') || user.username;
  if (targetUser !== user.username && !(await isAdminUser(env, user.username))) {
    return json({ error: '只有管理员可以移除他人的记录' }, 403);
  }
  await env.DB.prepare('DELETE FROM dislikes WHERE username = ? AND public_id = ?')
    .bind(targetUser, publicId).run();
  return json({ success: true });
}
