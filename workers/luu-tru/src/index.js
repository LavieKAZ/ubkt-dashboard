// Kho lưu trữ UBKT trên Cloudflare R2.
// - /minh-chung: tải lên, mở tệp minh chứng; quyền do Supabase quyết định (can_access_task_evidence).
// - /nhat-ky: quản trị tải bản lưu nhật ký tháng; chạy chuyển nhật ký cũ ngay.
// - Lịch hằng tháng: chuyển nhật ký thao tác cũ hơn 6 tháng sang R2, chỉ xóa khi R2 xác nhận đúng md5.
// Không phân tích nội dung tệp trong chương trình: R2 tự đối chiếu sha256/md5 nên tốn rất ít thời gian xử lý.

const MAX_BYTES = 25 * 1024 * 1024;
const MIME = new Map([
  ["pdf", "application/pdf"],
  ["doc", "application/msword"],
  ["docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"],
  ["xls", "application/vnd.ms-excel"],
  ["xlsx", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"],
  ["jpg", "image/jpeg"],
  ["jpeg", "image/jpeg"],
  ["png", "image/png"],
]);
const KEEP_MONTHS = 6;
// Chữ ký đầu tệp theo loại: chặn tệp giả đuôi (ví dụ trang web đổi tên thành .pdf).
const SIGNATURES = {
  pdf: [[0x25, 0x50, 0x44, 0x46]],
  png: [[0x89, 0x50, 0x4e, 0x47]],
  jpg: [[0xff, 0xd8, 0xff]], jpeg: [[0xff, 0xd8, 0xff]],
  docx: [[0x50, 0x4b, 0x03, 0x04]], xlsx: [[0x50, 0x4b, 0x03, 0x04]],
  doc: [[0xd0, 0xcf, 0x11, 0xe0]], xls: [[0xd0, 0xcf, 0x11, 0xe0]],
};
const matchesSignature = (ext, bytes) => (SIGNATURES[ext] || []).some(sig => sig.every((b, i) => bytes[i] === b));

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

function allowedOrigin(env, request) {
  const origin = request.headers.get("Origin") || "";
  const list = String(env.ALLOWED_ORIGINS || "").split(",").map(s => s.trim()).filter(Boolean);
  return list.includes(origin) ? origin : "";
}

function withCors(env, request, response) {
  const origin = allowedOrigin(env, request);
  const headers = new Headers(response.headers);
  if (origin) {
    headers.set("Access-Control-Allow-Origin", origin);
    headers.set("Access-Control-Expose-Headers", "Content-Disposition");
  }
  headers.set("Vary", "Origin");
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Cache-Control", "private, no-store");
  return new Response(response.body, { status: response.status, headers });
}

const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { "Content-Type": "application/json; charset=utf-8" },
});

function bearer(request) {
  const value = request.headers.get("Authorization") || "";
  const match = value.match(/^Bearer\s+([A-Za-z0-9._-]+)$/);
  if (!match) throw new HttpError(401, "Phiên đăng nhập không hợp lệ.");
  return match[1];
}

async function supabaseUser(env, token) {
  const res = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, {
    headers: { apikey: env.SUPABASE_ANON_KEY, Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new HttpError(401, "Phiên đăng nhập đã hết hạn.");
  const user = await res.json();
  if (!user?.id) throw new HttpError(401, "Phiên đăng nhập đã hết hạn.");
  return user;
}

async function rpcAsUser(env, token, name, args) {
  const res = await fetch(`${env.SUPABASE_URL}/rest/v1/rpc/${name}`, {
    method: "POST",
    headers: {
      apikey: env.SUPABASE_ANON_KEY,
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(args),
  });
  if (!res.ok) throw new HttpError(403, "Tài khoản không có quyền với nội dung này.");
  return res.json();
}

function serviceHeaders(env, extra = {}) {
  if (!env.SUPABASE_SERVICE_ROLE_KEY) throw new Error("Thiếu khóa máy chủ Supabase.");
  return {
    apikey: env.SUPABASE_SERVICE_ROLE_KEY,
    Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
    "Content-Type": "application/json",
    ...extra,
  };
}

async function rpcService(env, name, args, accept) {
  const res = await fetch(`${env.SUPABASE_URL}/rest/v1/rpc/${name}`, {
    method: "POST",
    headers: serviceHeaders(env, accept ? { Accept: accept } : {}),
    body: JSON.stringify(args),
  });
  if (!res.ok) throw new Error(`${name}: ${res.status} ${await res.text()}`);
  return accept === "application/octet-stream" ? res.arrayBuffer() : res.json();
}

const extOf = name => (String(name).toLowerCase().match(/\.([a-z0-9]+)$/) || [])[1] || "";

function safeName(name) {
  const base = String(name).normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d").replace(/Đ/g, "D").replace(/[^a-zA-Z0-9._-]+/g, "-").replace(/^-+|-+$/g, "");
  return base.slice(-120) || "tep";
}

const TASK_ID = /^[A-Za-z0-9._:-]{1,120}$/;
const HEX64 = /^[0-9a-f]{64}$/;

async function uploadEvidence(request, env) {
  const token = bearer(request);
  const taskId = request.headers.get("X-Task-Id") || "";
  let fileName = "";
  try { fileName = decodeURIComponent(request.headers.get("X-File-Name") || ""); } catch { /* giữ rỗng */ }
  const sha256 = String(request.headers.get("X-Content-Sha256") || "").toLowerCase();
  const size = Number(request.headers.get("Content-Length") || 0);
  const mime = MIME.get(extOf(fileName));
  if (!TASK_ID.test(taskId) || !fileName) throw new HttpError(400, "Thiếu thông tin tệp.");
  if (!mime) throw new HttpError(415, "Chỉ nhận tệp PDF, Word, bảng tính, JPG hoặc PNG.");
  if (!size || size > MAX_BYTES) throw new HttpError(413, "Tệp vượt quá 25 MB.");
  if (!HEX64.test(sha256)) throw new HttpError(400, "Thiếu mã kiểm tra tệp.");
  if (!request.body) throw new HttpError(400, "Tệp rỗng.");
  const user = await supabaseUser(env, token);
  if (await rpcAsUser(env, token, "can_access_task_evidence", { p_task_id: taskId }) !== true) {
    throw new HttpError(403, "Tài khoản không có quyền với nhiệm vụ này.");
  }
  const key = `minh-chung/${taskId}/${user.id}/${Date.now()}-${safeName(fileName)}`;
  let stored;
  try {
    stored = await env.KHO.put(key, request.body, {
      sha256,
      onlyIf: { etagDoesNotMatch: "*" },
      httpMetadata: { contentType: mime },
      customMetadata: { owner: user.id, task: taskId, name: encodeURIComponent(fileName), sha256 },
    });
  } catch (error) {
    console.error(error);
    throw new HttpError(422, "Tệp bị lỗi trong lúc gửi, vui lòng gửi lại.");
  }
  if (!stored) throw new HttpError(409, "Tệp đã tồn tại.");
  const head = await env.KHO.get(key, { range: { offset: 0, length: 8 } });
  const bytes = head ? new Uint8Array(await new Response(head.body).arrayBuffer()) : new Uint8Array();
  if (!matchesSignature(extOf(fileName), bytes)) {
    await env.KHO.delete(key);
    throw new HttpError(415, "Nội dung tệp không đúng loại tệp đã chọn.");
  }
  return json({ path: `r2:${key}`, size: stored.size, sha256 });
}

async function readEvidence(request, env, url) {
  const token = bearer(request);
  const path = url.searchParams.get("path") || "";
  const key = path.startsWith("r2:") ? path.slice(3) : "";
  const parts = key.split("/");
  if (parts[0] !== "minh-chung" || parts.length < 4 || !TASK_ID.test(parts[1]) || parts.some(p => !p || p === "." || p === "..")) {
    throw new HttpError(400, "Đường dẫn tệp không hợp lệ.");
  }
  await supabaseUser(env, token);
  if (await rpcAsUser(env, token, "can_access_task_evidence", { p_task_id: parts[1] }) !== true) {
    throw new HttpError(403, "Tài khoản không có quyền mở tệp này.");
  }
  const object = await env.KHO.get(key);
  if (!object) throw new HttpError(404, "Không tìm thấy tệp.");
  let name = parts[parts.length - 1];
  try { name = decodeURIComponent(object.customMetadata?.name || name); } catch { /* giữ tên lưu */ }
  const inline = /^(application\/pdf|image\/(jpeg|png))$/.test(object.httpMetadata?.contentType || "");
  return new Response(object.body, {
    headers: {
      "Content-Type": object.httpMetadata?.contentType || "application/octet-stream",
      "Content-Length": String(object.size),
      "Content-Disposition": `${inline ? "inline" : "attachment"}; filename="${safeName(name)}"; filename*=UTF-8''${encodeURIComponent(name)}`,
    },
  });
}

async function requireAdmin(request, env) {
  const token = bearer(request);
  await supabaseUser(env, token);
  if (await rpcAsUser(env, token, "ktgs_la_quan_tri", {}) !== true) throw new HttpError(403, "Chỉ tài khoản quản trị được dùng chức năng này.");
}

async function readAuditArchive(request, env, url) {
  await requireAdmin(request, env);
  const month = url.searchParams.get("thang") || "";
  if (!/^\d{4}-\d{2}$/.test(month)) throw new HttpError(400, "Tháng không hợp lệ.");
  const object = await env.KHO.get(`nhat-ky/${month}.ndjson`);
  if (!object) throw new HttpError(404, "Chưa có bản lưu của tháng này.");
  return new Response(object.body, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Content-Length": String(object.size),
      "Content-Disposition": `attachment; filename="nhat-ky-thao-tac-${month}.ndjson"`,
    },
  });
}

// Chuyển từng tháng: xuất từ cơ sở dữ liệu, R2 đối chiếu md5 khi ghi, rồi mới xóa (hàm xóa tự đối chiếu lại).
export async function archiveAuditLogs(env) {
  const months = await rpcService(env, "nhat_ky_cac_thang_can_luu", { p_giu_thang: KEEP_MONTHS });
  const results = [];
  for (const { thang } of months) {
    const stats = (await rpcService(env, "nhat_ky_thong_ke_thang", { p_thang: thang }))[0];
    if (!stats || !stats.so_dong) continue;
    const key = `nhat-ky/${thang}.ndjson`;
    const bytes = await rpcService(env, "nhat_ky_xuat_thang", { p_thang: thang }, "application/octet-stream");
    if (bytes.byteLength !== Number(stats.so_byte)) throw new Error(`Tháng ${thang}: dung lượng xuất không khớp.`);
    const existing = await env.KHO.head(key);
    const sameCopy = existing?.checksums?.md5 && hex(existing.checksums.md5) === stats.md5;
    if (existing && !sameCopy) {
      // Đã có bản cũ khác nội dung (ví dụ lần trước xóa dở): giữ bản cũ, ghi bản bổ sung riêng.
      const extraKey = `nhat-ky/${thang}.${Date.now()}.ndjson`;
      await env.KHO.put(extraKey, bytes, { md5: stats.md5, httpMetadata: { contentType: "application/x-ndjson" } });
      const deleted = await rpcService(env, "nhat_ky_xoa_thang_da_luu", { p_thang: thang, p_so_dong: stats.so_dong, p_md5: stats.md5, p_r2_key: extraKey });
      results.push({ thang, so_dong: deleted, r2_key: extraKey });
      continue;
    }
    await env.KHO.put(key, bytes, {
      md5: stats.md5,
      httpMetadata: { contentType: "application/x-ndjson" },
      customMetadata: { so_dong: String(stats.so_dong) },
    });
    const deleted = await rpcService(env, "nhat_ky_xoa_thang_da_luu", { p_thang: thang, p_so_dong: stats.so_dong, p_md5: stats.md5, p_r2_key: key });
    results.push({ thang, so_dong: deleted, r2_key: key });
  }
  return results;
}

function hex(buffer) {
  return [...new Uint8Array(buffer)].map(b => b.toString(16).padStart(2, "0")).join("");
}

async function route(request, env) {
  const url = new URL(request.url);
  if (url.pathname === "/minh-chung" && request.method === "POST") return uploadEvidence(request, env);
  if (url.pathname === "/minh-chung" && request.method === "GET") return readEvidence(request, env, url);
  if (url.pathname === "/nhat-ky" && request.method === "GET") return readAuditArchive(request, env, url);
  if (url.pathname === "/nhat-ky/chuyen" && request.method === "POST") {
    await requireAdmin(request, env);
    return json({ ket_qua: await archiveAuditLogs(env) });
  }
  if (url.pathname === "/" && request.method === "GET") return json({ trang_thai: "hoat_dong" });
  throw new HttpError(404, "Không tìm thấy.");
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      const origin = allowedOrigin(env, request);
      return new Response(null, {
        status: origin ? 204 : 403,
        headers: origin ? {
          "Access-Control-Allow-Origin": origin,
          "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
          "Access-Control-Allow-Headers": "Authorization, Content-Type, X-Task-Id, X-File-Name, X-Content-Sha256",
          "Access-Control-Max-Age": "600",
          Vary: "Origin",
        } : { Vary: "Origin" },
      });
    }
    try {
      return withCors(env, request, await route(request, env));
    } catch (error) {
      const status = error instanceof HttpError ? error.status : 500;
      if (status === 500) console.error(error);
      const message = status === 500 ? "Kho lưu trữ đang bận, vui lòng thử lại." : error.message;
      return withCors(env, request, json({ loi: message }, status));
    }
  },
  async scheduled(event, env, ctx) {
    ctx.waitUntil(archiveAuditLogs(env).then(r => console.log("Chuyển nhật ký:", JSON.stringify(r))));
  },
};
