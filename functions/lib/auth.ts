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

export function unauthorizedResponse() {
  return new Response(JSON.stringify({ error: '请先登录' }), {
    status: 401,
    headers: { 'Content-Type': 'application/json' },
  });
}
