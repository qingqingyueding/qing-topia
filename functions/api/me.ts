import { getAuthenticatedUser, isAdminUser, unauthorizedResponse } from '../lib/auth';

// 当前登录用户信息，前端用它判断是否显示管理员功能（如添加用户）
export async function onRequestGet(context) {
  const { request, env } = context;
  const user = await getAuthenticatedUser(request, env);
  if (!user) return unauthorizedResponse();
  return new Response(
    JSON.stringify({ username: user.username, isAdmin: await isAdminUser(env, user.username) }),
    { headers: { 'Content-Type': 'application/json' } }
  );
}
