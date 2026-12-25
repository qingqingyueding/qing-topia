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

// 管理员判定：
// 1. 环境变量 ADMIN_USERNAME 设置了就以它为准
// 2. 否则默认管理员是 rain（qingqing 为普通用户）
// 3. rain 账号还不存在时，暂由最早创建的账号担任管理员，避免无人能管理；
//    rain 一旦创建，管理员自动切换为 rain
const DEFAULT_ADMIN_USERNAME = 'rain';

export async function isAdminUser(env, username) {
  if (!username) return false;
  if (env.ADMIN_USERNAME) return username === env.ADMIN_USERNAME;
  try {
    const admin = await env.DB.prepare('SELECT username FROM users WHERE username = ?')
      .bind(DEFAULT_ADMIN_USERNAME)
      .first();
    if (admin) return username === DEFAULT_ADMIN_USERNAME;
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
