import { getAuthenticatedUser, unauthorizedResponse } from '../lib/auth';

// 收藏夹（按登录用户隔离）
// - GET    /api/favorites   当前用户收藏的图片列表
// - POST   /api/favorites   收藏一张 { public_id, version, format, width, height, created_at }
// - DELETE /api/favorites?public_id=xxx 取消收藏

async function ensureTable(db) {
  await db.prepare(
    `CREATE TABLE IF NOT EXISTS favorites (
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
  const { results } = await env.DB.prepare(
    'SELECT public_id, version, format, width, height, img_created_at AS created_at FROM favorites WHERE username = ? ORDER BY created_at DESC'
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
    `INSERT OR REPLACE INTO favorites (username, public_id, version, format, width, height, img_created_at)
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
  return json({ success: true });
}

export async function onRequestDelete(context) {
  const { request, env } = context;
  const user = await getAuthenticatedUser(request, env);
  if (!user) return unauthorizedResponse();
  const publicId = new URL(request.url).searchParams.get('public_id') || '';
  if (!publicId) return json({ error: '图片无效' }, 400);
  await ensureTable(env.DB);
  await env.DB.prepare('DELETE FROM favorites WHERE username = ? AND public_id = ?')
    .bind(user.username, publicId).run();
  return json({ success: true });
}
