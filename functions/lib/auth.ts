import jwt from '@tsndr/cloudflare-worker-jwt';

// 校验登录令牌：前端登录后把 /api/login 返回的 JWT 放在
// Authorization: Bearer <token> 请求头里，服务端用环境变量
// JWT_SECRET 验签（含过期时间）。未登录或令牌无效返回 false。
export async function isAuthenticated(request, env) {
  const header = request.headers.get('Authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token) return false;
  try {
    const secret = env.JWT_SECRET || 'default_secret_key';
    return await jwt.verify(token, secret);
  } catch {
    return false;
  }
}

// 校验并返回登录用户信息（令牌 payload），未登录或无效返回 null。
export async function getAuthenticatedUser(request, env) {
  const header = request.headers.get('Authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token) return null;
  try {
    const secret = env.JWT_SECRET || 'default_secret_key';
    if (!(await jwt.verify(token, secret))) return null;
    const { payload } = jwt.decode(token);
    return payload;
  } catch {
    return null;
  }
}

// 管理员判定：环境变量 ADMIN_USERNAME 指定登录用户名；未设置时，
// users 表里最早创建的账号（站长）为管理员。
export async function isAdminUser(env, username) {
  if (!username) return false;
  if (env.ADMIN_USERNAME) return username === env.ADMIN_USERNAME;
  try {
    const first = await env.DB.prepare('SELECT username FROM users ORDER BY id ASC LIMIT 1').first();
    return !!first && first.username === username;
  } catch {
    return false;
  }
}

export function unauthorizedResponse() {
  return new Response(JSON.stringify({ error: '请先登录' }), {
    status: 401,
    headers: { 'Content-Type': 'application/json' },
  });
}
