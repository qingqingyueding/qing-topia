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

export function unauthorizedResponse() {
  return new Response(JSON.stringify({ error: '请先登录' }), {
    status: 401,
    headers: { 'Content-Type': 'application/json' },
  });
}
