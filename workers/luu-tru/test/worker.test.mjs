// Kiểm thử chương trình kho lưu trữ với Supabase và R2 giả lập.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import worker, { archiveAuditLogs } from "../src/index.js";

const ORIGIN = "https://ubkt-dashboard.vercel.app";
const users = { "tok-admin": { id: "u-admin", admin: true, tasks: "*" }, "tok-unit": { id: "u-unit", tasks: ["t1"] } };
let audit = new Map([["2026-05", Buffer.from('{"id":"a"}\n{"id":"b"}\n')]]);
const deleted = [];
let tamper = false;

class FakeR2 {
  constructor() { this.items = new Map(); }
  async put(key, value, opt = {}) {
    if (opt.onlyIf?.etagDoesNotMatch === "*" && this.items.has(key)) return null;
    const buf = Buffer.from(value instanceof ReadableStream ? await new Response(value).arrayBuffer() : value);
    if (opt.md5 && createHash("md5").update(buf).digest("hex") !== opt.md5) throw new Error("md5 mismatch");
    if (opt.sha256 && createHash("sha256").update(buf).digest("hex") !== opt.sha256) throw new Error("sha256 mismatch");
    const md5 = createHash("md5").update(buf).digest();
    this.items.set(key, { buf, opt, checksums: { md5: md5.buffer.slice(md5.byteOffset, md5.byteOffset + 16) } });
    return { size: buf.length };
  }
  async head(key) { const i = this.items.get(key); return i ? { size: i.buf.length, checksums: i.checksums } : null; }
  async get(key, opt = {}) {
    const i = this.items.get(key); if (!i) return null;
    const buf = opt.range ? i.buf.subarray(opt.range.offset, opt.range.offset + opt.range.length) : i.buf;
    return { body: new Blob([buf]).stream(), size: i.buf.length, httpMetadata: i.opt.httpMetadata, customMetadata: i.opt.customMetadata };
  }
  async delete(key) { this.items.delete(key); }
}
const env = { SUPABASE_URL: "https://sb.test", SUPABASE_ANON_KEY: "anon", SUPABASE_SERVICE_ROLE_KEY: "svc", ALLOWED_ORIGINS: ORIGIN, KHO: new FakeR2() };

globalThis.fetch = async (url, init = {}) => {
  const u = new URL(url); const auth = (init.headers?.Authorization || "").replace("Bearer ", "");
  const body = init.body ? JSON.parse(init.body) : {};
  if (u.pathname === "/auth/v1/user") return users[auth] ? Response.json({ id: users[auth].id }) : new Response("", { status: 401 });
  const fn = u.pathname.replace("/rest/v1/rpc/", "");
  if (fn === "can_access_task_evidence") { const x = users[auth]; return Response.json(!!x && (x.tasks === "*" || x.tasks.includes(body.p_task_id))); }
  if (fn === "ktgs_la_quan_tri") return Response.json(!!users[auth]?.admin);
  assert.equal(auth, "svc", "hàm nhật ký phải gọi bằng khóa máy chủ");
  if (fn === "nhat_ky_cac_thang_can_luu") return Response.json([...audit.keys()].map(thang => ({ thang, so_dong: 2 })));
  const b = audit.get(body.p_thang);
  if (fn === "nhat_ky_thong_ke_thang") return Response.json([{ so_dong: 2, so_byte: b.length, md5: createHash("md5").update(b).digest("hex") }]);
  if (fn === "nhat_ky_xuat_thang") { assert.equal(init.headers.Accept, "application/octet-stream"); return new Response(tamper ? Buffer.concat([b, Buffer.from("x")]) : b); }
  if (fn === "nhat_ky_xoa_thang_da_luu") { deleted.push(body); audit.delete(body.p_thang); return Response.json(2); }
  throw new Error("unexpected " + url);
};

const call = (path, { method = "GET", token, headers = {}, body } = {}) => worker.fetch(new Request("https://kho.test" + path, {
  method, body, duplex: body ? "half" : undefined,
  headers: { Origin: ORIGIN, ...(token ? { Authorization: "Bearer " + token } : {}), ...headers },
}), env);
const upload = (token, task, name, data, sha = createHash("sha256").update(data).digest("hex")) => call("/minh-chung", {
  method: "POST", token, body: data,
  headers: { "X-Task-Id": task, "X-File-Name": encodeURIComponent(name), "X-Content-Sha256": sha, "Content-Length": String(data.length) },
});

const pdf = Buffer.from("%PDF-1.4 minh chứng");
let r = await upload("tok-unit", "t1", "Báo cáo đợt 1.pdf", pdf);
assert.equal(r.status, 200); assert.equal(r.headers.get("Access-Control-Allow-Origin"), ORIGIN);
const { path } = await r.json();
assert.match(path, /^r2:minh-chung\/t1\/u-unit\/\d+-Bao-cao-dot-1\.pdf$/);
assert.equal((await upload("tok-unit", "t2", "a.pdf", pdf)).status, 403, "đơn vị không được tải lên nhiệm vụ khác");
assert.equal((await upload(null, "t1", "a.pdf", pdf)).status, 401);
assert.equal((await upload("tok-bad", "t1", "a.pdf", pdf)).status, 401);
assert.equal((await upload("tok-unit", "t1", "a.exe", pdf)).status, 415);
const before = env.KHO.items.size;
assert.equal((await upload("tok-unit", "t1", "gia.pdf", Buffer.from("<html><script>x</script></html>"))).status, 415, "chặn tệp giả đuôi");
assert.equal(env.KHO.items.size, before, "tệp giả đuôi bị xóa khỏi kho");
assert.equal((await upload("tok-unit", "t1", "anh.png", Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).status, 200);
assert.equal((await upload("tok-unit", "t1", "../x.pdf", pdf)).status, 200, "tên tệp được làm sạch");
assert.equal((await upload("tok-unit", "t1/../t2", "a.pdf", pdf)).status, 400);
assert.equal((await upload("tok-unit", "t1", "a.pdf", pdf, "0".repeat(64))).status, 422, "R2 từ chối khi mã kiểm tra sai");
const big = await call("/minh-chung", { method: "POST", token: "tok-unit", body: "x", headers: { "X-Task-Id": "t1", "X-File-Name": "a.pdf", "X-Content-Sha256": "a".repeat(64), "Content-Length": String(26 * 1024 * 1024) } }).catch(() => null);
assert.ok(!big || big.status === 413);

r = await call("/minh-chung?path=" + encodeURIComponent(path), { token: "tok-unit" });
assert.equal(r.status, 200); assert.equal(Buffer.from(await r.arrayBuffer()).toString(), pdf.toString());
assert.match(r.headers.get("Content-Disposition"), /^inline; .*filename\*=UTF-8''B%C3%A1o%20c%C3%A1o/);
assert.equal(r.headers.get("Cache-Control"), "private, no-store");
assert.equal((await call("/minh-chung?path=" + encodeURIComponent(path), { token: "tok-admin" })).status, 200);
users["tok-other"] = { id: "u-other", tasks: ["t9"] };
assert.equal((await call("/minh-chung?path=" + encodeURIComponent(path), { token: "tok-other" })).status, 403);
assert.equal((await call("/minh-chung?path=r2:minh-chung/t1/../../nhat-ky/x", { token: "tok-admin" })).status, 400);
assert.equal((await call("/minh-chung?path=r2:nhat-ky/2026-05.ndjson", { token: "tok-admin" })).status, 400);

let pre = await worker.fetch(new Request("https://kho.test/minh-chung", { method: "OPTIONS", headers: { Origin: "https://la.example" } }), env);
assert.equal(pre.status, 403);
pre = await worker.fetch(new Request("https://kho.test/minh-chung", { method: "OPTIONS", headers: { Origin: ORIGIN } }), env);
assert.equal(pre.status, 204);

// Chuyển nhật ký: nội dung bị đổi trên đường truyền thì không xóa.
tamper = true;
await assert.rejects(() => archiveAuditLogs(env));
assert.equal(deleted.length, 0); assert.equal(await env.KHO.head("nhat-ky/2026-05.ndjson"), null);
tamper = false;
assert.equal((await call("/nhat-ky/chuyen", { method: "POST", token: "tok-unit" })).status, 403);
r = await call("/nhat-ky/chuyen", { method: "POST", token: "tok-admin" });
assert.deepEqual((await r.json()).ket_qua, [{ thang: "2026-05", so_dong: 2, r2_key: "nhat-ky/2026-05.ndjson" }]);
assert.equal(deleted[0].p_md5, createHash("md5").update('{"id":"a"}\n{"id":"b"}\n').digest("hex"));
// Tháng đó có thêm dòng sau này: không ghi đè bản cũ.
audit.set("2026-05", Buffer.from('{"id":"c"}\n'));
const again = await archiveAuditLogs(env);
assert.match(again[0].r2_key, /^nhat-ky\/2026-05\.\d+\.ndjson$/);
assert.equal(env.KHO.items.get("nhat-ky/2026-05.ndjson").buf.toString(), '{"id":"a"}\n{"id":"b"}\n');
r = await call("/nhat-ky?thang=2026-05", { token: "tok-admin" });
assert.equal(r.status, 200); assert.equal(await r.text(), '{"id":"a"}\n{"id":"b"}\n');
assert.equal((await call("/nhat-ky?thang=2026-05", { token: "tok-unit" })).status, 403);
r = await call("/khong-co", { token: "tok-admin" });
assert.equal(r.status, 404); assert.equal((await r.json()).loi, "Không tìm thấy.");
console.log("Đạt kho lưu trữ: quyền tải lên/mở minh chứng, chặn tệp lạ và đường dẫn vượt thư mục, R2 đối chiếu mã kiểm tra, chuyển nhật ký chỉ xóa khi khớp, không ghi đè bản cũ.");
