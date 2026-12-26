import { isAuthenticated, unauthorizedResponse } from '../lib/auth';

const FOLDER_MAP = {
  aurora: "A Rendezvous with the Aurora",
  cosplay: "cosplay",
  celestial: "Mirror of the Sky",
  cat: "Ragdoll cat photo",
  sakura: "Sakura_Photography",
  selfie: "selfie",
  dali: "yunnandali",
};

async function sha1(data) {
  const hash = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(data));
  return Array.from(new Uint8Array(hash)).map(b => b.toString(16).padStart(2, "0")).join("");
}

async function uploadToCloudinary(env, file, name, tags) {
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = env;
  const timestamp = Math.round(Date.now() / 1000);

  // tags 可为 "分类,daily"：文件夹按分类走，同时打上 daily 标签进每日更新
  const primaryTag = String(tags || "").split(",").find(t => t && t !== "daily") || "";
  const folder = FOLDER_MAP[primaryTag] || "";

  // overwrite=false：同名图片不覆盖已有照片
  const params = { timestamp: String(timestamp), overwrite: "false" };
  if (name) params.public_id = name;
  if (folder) params.folder = folder;
  if (tags) params.tags = tags;

  const sorted = Object.keys(params).sort().map(k => `${k}=${params[k]}`).join("&");
  const signature = await sha1(sorted + CLOUDINARY_API_SECRET);

  const formData = new FormData();
  formData.append("file", file);
  formData.append("api_key", CLOUDINARY_API_KEY);
  formData.append("timestamp", String(timestamp));
  formData.append("signature", signature);
  formData.append("overwrite", "false");
  if (name) formData.append("public_id", name);
  if (folder) formData.append("folder", folder);
  if (tags) formData.append("tags", tags);

  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`,
    { method: "POST", body: formData }
  );

  return res.json();
}

export async function onRequestPost(context) {
  const { request, env } = context;

  // 登录用户可上传；每日生成任务用专用密钥 DAILY_UPLOAD_SECRET 上传
  const authHeader = request.headers.get("Authorization") || "";
  const isDailyTask = !!env.DAILY_UPLOAD_SECRET &&
    authHeader === `Bearer ${env.DAILY_UPLOAD_SECRET}`;
  if (!isDailyTask && !(await isAuthenticated(request, env))) {
    return unauthorizedResponse();
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    // 文件名去掉路径分隔符等危险字符，防止覆盖/穿越到其他文件夹
    const name = String(formData.get("name") || "").replace(/[\\/:*?"<>|]/g, "").slice(0, 100);
    const tags = String(formData.get("tags") || "");

    if (!file || !(file instanceof File)) {
      return new Response(JSON.stringify({ error: "请选择一张图片" }), {
        status: 400,
        headers: { "Content-Type": "application/json" }
      });
    }

    if (!file.type.startsWith("image/")) {
      return new Response(JSON.stringify({ error: "只能上传图片文件" }), {
        status: 400,
        headers: { "Content-Type": "application/json" }
      });
    }
    if (file.size > 15 * 1024 * 1024) {
      return new Response(JSON.stringify({ error: "图片不能超过 15MB" }), {
        status: 400,
        headers: { "Content-Type": "application/json" }
      });
    }
    const tagList = tags ? tags.split(",").map(t => t.trim()).filter(Boolean) : [];
    if (tagList.some(t => t !== "daily" && !(t in FOLDER_MAP))) {
      return new Response(JSON.stringify({ error: "无效的图片分类" }), {
        status: 400,
        headers: { "Content-Type": "application/json" }
      });
    }

    const result = await uploadToCloudinary(env, file, name, tags);

    if (result.error) {
      return new Response(JSON.stringify({ error: result.error.message }), {
        status: 400,
        headers: { "Content-Type": "application/json" }
      });
    }

    return new Response(JSON.stringify({ success: true, resource: result }), {
      headers: { "Content-Type": "application/json" }
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: "上传失败，请稍后再试" }), {
      status: 500,
      headers: { "Content-Type": "application/json" }
    });
  }
}
