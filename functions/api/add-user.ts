import { hashPassword } from '../lib/password';
import { getAuthenticatedUser, isAdminUser } from '../lib/auth';

// 添加用户。两种授权方式任一即可：
// 1. 管理员登录后的令牌（Authorization: Bearer <登录JWT>），站长在网页上操作走这条
// 2. 环境变量 ADMIN_SECRET（Authorization: Bearer <ADMIN_SECRET>），命令行调用走这条
export async function onRequestPost(context) {
  const { request, env } = context;

  const auth = request.headers.get('Authorization') || '';
  const bySecret = !!env.ADMIN_SECRET && auth === `Bearer ${env.ADMIN_SECRET}`;
  let byAdmin = false;
  if (!bySecret) {
    const user = await getAuthenticatedUser(request, env);
    byAdmin = !!user && (await isAdminUser(env, user.username));
  }
  if (!bySecret && !byAdmin) {
    return new Response(
      JSON.stringify({ error: 'Unauthorized：需要管理员登录，或在请求头带上正确的 ADMIN_SECRET' }),
      { status: 403, headers: { 'Content-Type': 'application/json' } }
    );
  }

  try {
    const { username, password } = await request.json();
    if (!username || !password) {
      return new Response(JSON.stringify({ error: '用户名和密码不能为空' }), { status: 400 });
    }

    const { hash, salt } = await hashPassword(password);

    const db = env.DB;
    const existing = await db.prepare('SELECT id FROM users WHERE username = ?').bind(username).first();
    if (existing) {
      return new Response(JSON.stringify({ error: '用户已存在' }), { status: 409 });
    }

    await db.prepare('INSERT INTO users (username, password, salt) VALUES (?, ?, ?)')
      .bind(username, hash, salt)
      .run();

    return new Response(JSON.stringify({ success: true, username }), {
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  }
}
