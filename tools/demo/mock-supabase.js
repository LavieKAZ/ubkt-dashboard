(() => {
  "use strict";
  if (!["localhost", "127.0.0.1", "[::1]"].includes(location.hostname)) return;
  const demo = new URLSearchParams(location.search).get("demo") || "vpdu";
  const nativeFetch = window.fetch.bind(window);
  const fixtureUrl = new URL("/tools/demo/fixture.json", location.origin);
  const proofUrl = new URL("/tools/demo/minh-chung-mau.pdf", location.origin);
  const ready = nativeFetch(fixtureUrl).then(response => {
    if (!response.ok) throw Error("Chưa tải được bộ dữ liệu trình diễn.");
    return response.json();
  });
  const NativeDate = window.Date;
  const epoch = NativeDate.parse("2026-12-15T09:00:00+07:00");
  let previousNow = epoch - 1;
  const start = performance.now();
  const liveNow = () => (previousNow = Math.max(previousNow + 1, epoch + Math.floor(performance.now() - start)));
  window.Date = new Proxy(NativeDate, {
    apply: () => new NativeDate(epoch).toString(),
    construct: (target, args) => new target(...(args.length ? args : [epoch])),
    get: (target, key, receiver) => key === "now" ? liveNow : Reflect.get(target, key, receiver)
  });
  let seed = 23;
  Math.random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  window.fetch = (resource, init) => {
    const url = new URL(typeof resource === "string" || resource instanceof URL ? resource : resource.url, location.href);
    // Kiểm thử kho lưu trữ dùng địa chỉ giả kho.test, do Playwright trả lời.
    if (url.origin === "https://kho.test") return nativeFetch(resource, init);
    if (url.origin !== location.origin) return Promise.reject(Error("Demo chỉ truy cập máy cục bộ."));
    if (url.pathname === "/api/resolutions") {
      return Promise.resolve(new Response(JSON.stringify({ items: [] }), { headers: { "Content-Type": "application/json" } }));
    }
    return nativeFetch(resource, init);
  };

  function stabilizeFrame() {
    if (!document.head) return;
    const style = document.createElement("style");
    style.textContent = `
      *,*::before,*::after{animation:none!important;transition:none!important;scroll-behavior:auto!important}
      #dbStatusBadge,#taskGridSyncState,#dovUpdated,.module-toast-progress{visibility:hidden!important}
    `;
    document.head.append(style);
  }
  if (document.head) stabilizeFrame();
  else document.addEventListener("DOMContentLoaded", stabilizeFrame, { once: true });

  // Cột thật của bảng trên CSDL: chặn truy vấn cột không tồn tại như PostgREST.
  const KNOWN_COLUMNS = { task_progress_logs: ["id","task_id","author_id","author_name","content","self_assessment","assessment_note",
    "reporting_period","evidence_url","evidence_path","evidence_name","created_at","entry_type","han_che","kien_nghi","van_ban_so",
    "van_ban_ngay","van_ban_trich_yeu","author_role","author_position","corrects_log_id","ky_bao_cao"] };
  const pauseWrite = () => new Promise(resolve => setTimeout(resolve, 250));
  const ok = data => ({ data: structuredClone(data), error: null });
  const failure = error => ({ data: null, error: { message: error.message } });
  let active = !["login", "register"].includes(demo);
  if (demo === "register") window.addEventListener("load", () => window.openRegisterModal());
  let role = demo === "ubkt" ? "ubkt" : demo.startsWith("unit:") ? "unit" : "vpdu";
  if (active) {
    sessionStorage.setItem("ubkt.session.tab", JSON.stringify({ id: "demo-" + role, last: liveNow(), remember: false }));
  } else {
    const record = sessionStorage.getItem("ubkt.session.tab");
    if (record?.includes('"demo-')) sessionStorage.removeItem("ubkt.session.tab");
  }
  const watchers = new Set();
  const entries = new Map();
  let serial = 0;
  const demoId = () => "demo-row-" + (++serial);
  const today = () => "2026-12-15";
  const iso = () => new NativeDate(liveNow()).toISOString();
  const normalize = value => String(value ?? "").trim().toLocaleLowerCase("vi");
  const canonical = value => ({
    "vpđu": "văn phòng đảng ủy",
    "ubkt": "ủy ban kiểm tra",
    "mt tq": "ủy ban mttq phường",
    "mttq": "ủy ban mttq phường",
    "hđnd": "hội đồng nhân dân phường"
  }[normalize(value)] || normalize(value));

  function profile(fixture) {
    if (role === "vpdu") return fixture.profile;
    if (role === "ubkt") return { ...fixture.profile, id: "demo-ubkt", email: "ubkt@example.test", full_name: "Ủy ban Kiểm tra", unit_name: "Ủy ban Kiểm tra", role };
    const requestedUnit = demo.slice(5);
    const unit = fixture.units.find(name => canonical(name) === canonical(requestedUnit)) || fixture.units[0];
    return { ...fixture.profile, id: "demo-unit", email: "donvi@example.test", full_name: unit, unit_name: unit, role };
  }
  function session(fixture) {
    if (!active) return null;
    const actor = profile(fixture);
    return {
      access_token: "demo-local-only", token_type: "bearer", expires_at: epoch / 1000 + 86400,
      user: { id: actor.id, email: actor.email, user_metadata: {} }
    };
  }
  function notifyAuth(event, value) {
    for (const watcher of watchers) queueMicrotask(() => watcher(event, value));
  }

  function source(fixture, table) {
    if (table === "user_profiles") return active ? [profile(fixture)] : [];
    return fixture.tables[table] ??= [];
  }
  function canSeeTask(fixture, task) {
    if (role !== "unit") return true;
    const unit = canonical(profile(fixture).unit_name);
    return [task?.data?.unit, ...(Array.isArray(task?.data?.coUnits)?task.data.coUnits:String(task?.data?.coUnit||"").split(/[;,]/))].some(value => canonical(value) === unit);
  }
  function ldRole(fixture, item) {
    const unit = canonical(profile(fixture).unit_name);
    if (!item || item.dang_theo_doi === false) return "";
    if (canonical(item.don_vi_chu_tri) === unit) return "chu_tri";
    return (item.don_vi_phoi_hop || []).some(value => canonical(value) === unit) ? "phoi_hop" : "";
  }
  const ldItem = (fixture, id) => source(fixture, "ld_nhiem_vu").find(item => item.id === id);
  function canRead(fixture, table, row) {
    if (!active) return false;
    if (table === "ubkt_tasks") return canSeeTask(fixture, row);
    if (table === "system_notifications" && row.unit_name) return role === "unit" && canonical(row.unit_name) === canonical(profile(fixture).unit_name);
    if (role === "unit" && ["task_progress_logs","task_change_logs"].includes(table)) {
      return canSeeTask(fixture, fixture.tables.ubkt_tasks.find(task => task.id === row.task_id));
    }
    if (role === "unit" && table === "task_update_requests") return canonical(row.unit_name) === canonical(profile(fixture).unit_name);
    if (role === "unit" && table === "ld_nhiem_vu") return ldRole(fixture, row) !== "";
    if (role === "unit" && table === "ld_bao_cao") return ldRole(fixture, ldItem(fixture, row.nhiem_vu_id)) !== "";
    if (role === "unit" && table === "ld_tham_dinh") return ldRole(fixture, ldItem(fixture, row.nhiem_vu_id)) !== "" && source(fixture, "ld_ky_danh_gia").find(k => k.id === row.ky_id)?.trang_thai === "da_chot";
    return true;
  }

  function query(table) {
    const predicates = [], sort = [];
    let operation = "select", payload, selected, returnRows = false, queryOptions = {}, interval, mode;
    let conflict = "id", resultPromise;
    const matching = row => predicates.every(test => test(row));
    function project(row) {
      if (!selected || selected === "*") return row;
      return Object.fromEntries(selected.split(",").map(key => key.trim()).filter(Boolean).map(key => [key, row[key]]));
    }
    let columnError = null;
    async function execute() {
      try {
        if (columnError) throw columnError;
        const fixture = await ready;
        const rows = source(fixture, table);
        let result;
        if (operation === "select") result = rows.filter(row => canRead(fixture, table, row) && matching(row));
        else {
          await pauseWrite();
          if (!active) throw Error("Chưa đăng nhập.");
          if (table === "ubkt_tasks" && role === "unit") throw Error("Không có quyền ghi nhiệm vụ.");
          if (table.startsWith("ld_") && (role === "unit" || ["ld_bao_cao","ld_tham_dinh"].includes(table))) throw Error("new row violates row-level security policy");
          if (table === "ld_ky_danh_gia" && operation !== "insert" && rows.some(row => matching(row) && row.trang_thai === "da_chot")) throw Error("Kỳ đánh giá đã kết thúc, không sửa được.");
          if (table === "ld_ky_danh_gia" && operation === "insert" && rows.some(row => row.trang_thai === "mo")) throw Error("duplicate key value violates unique constraint");
          if (operation === "insert" || operation === "upsert") {
            result = (Array.isArray(payload) ? payload : [payload]).map(value => {
              const input = { ...structuredClone(value) };
              input.id ??= demoId();
              const previous = rows.find(row => row[conflict] === input[conflict]);
              if (previous) {
                if (operation === "insert") throw Error("Bản ghi đã tồn tại.");
                Object.assign(previous, input);
                return previous;
              }
              input.created_at ??= iso();
              rows.push(input);
              return input;
            });
          } else {
            result = rows.filter(row => canRead(fixture, table, row) && matching(row));
            if (operation === "update") result.forEach(row => {
              const next=structuredClone(payload);
              if(table==="ubkt_tasks"&&next.data){
                const core=["doc","conclusion","summary","task","unit","coUnits","coUnit","loaiNhiemVu","deadline","date","group","giaoSongSong","mergedInto"];
                const reason=next.data._changeReason,changedAt=iso();
                delete next.data._changeReason;
                for(const field of core){
                  if(JSON.stringify(row.data[field])===JSON.stringify(next.data[field]))continue;
                  source(fixture,"task_change_logs").push({id:demoId(),task_id:row.id,changed_role:role,changed_at:changedAt,field,
                    old_value:row.data[field]??null,new_value:next.data[field]??null,reason:reason??null});
                }
              }
              Object.assign(row,next);
            });
            else for (const row of result) rows.splice(rows.indexOf(row), 1);
          }
          if (!returnRows) return ok(null);
        }
        const count = result.length;
        result.sort((a, b) => {
          for (const [key, ascending] of sort) {
            if (a[key] === b[key]) continue;
            return (String(a[key] ?? "") < String(b[key] ?? "") ? -1 : 1) * (ascending ? 1 : -1);
          }
          return 0;
        });
        if (interval) result = result.slice(interval[0], interval[1] + 1);
        if (mode && (result.length > 1 || (mode === "single" && !result.length))) throw Error("Số bản ghi không phù hợp.");
        return {
          ...ok(queryOptions.head ? null : mode ? (result.length ? project(result[0]) : null) : result.map(project)),
          ...(queryOptions.count ? { count } : {})
        };
      } catch (error) {
        return failure(error);
      }
    }
    const chain = {
      select(columns = "*", options = {}) {
        const known = KNOWN_COLUMNS[table];
        const unknown = known && columns !== "*" ? String(columns).split(",").map(item => item.trim()).filter(item => item && !known.includes(item)) : [];
        if (unknown.length) columnError = Error(`column ${table}.${unknown[0]} does not exist`);
        selected = columns; queryOptions = options; returnRows = true; return this;
      },
      insert(value) { operation = "insert"; payload = value; return this; },
      update(value) { operation = "update"; payload = value; return this; },
      upsert(value, options = {}) { operation = "upsert"; payload = value; conflict = options.onConflict || "id"; return this; },
      delete() { operation = "delete"; return this; },
      eq(key, value) { predicates.push(row => String(row[key]) === String(value)); return this; },
      gte(key, value) { predicates.push(row => String(row[key] ?? "") >= String(value)); return this; },
      in(key, values) { predicates.push(row => values.some(value => String(row[key]) === String(value))); return this; },
      like(key, value) {
        const pattern = [...value].map(char => char === "%" ? ".*" : char === "_" ? "." : char.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("");
        const rule = new RegExp("^" + pattern + "$");
        predicates.push(row => rule.test(String(row[key] ?? "")));
        return this;
      },
      order(key, { ascending = true } = {}) { sort.push([key, ascending]); return this; },
      range(from, to) { interval = [from, to]; return this; },
      limit(size) { return this.range(0, size - 1); },
      single() { mode = "single"; return this; },
      maybeSingle() { mode = "maybeSingle"; return this; },
      then(resolve, reject) { return (resultPromise ??= execute()).then(resolve, reject); }
    };
    return chain;
  }

  function weeklyMissing(fixture) {
    const tasks = source(fixture, "ubkt_tasks");
    const now = new NativeDate(liveNow()), vn = new NativeDate(now.getTime() + 7 * 3600e3);
    const start = new NativeDate(NativeDate.UTC(vn.getUTCFullYear(), vn.getUTCMonth(), vn.getUTCDate() - (vn.getUTCDay() + 6) % 7) - 7 * 3600e3).toISOString();
    const logs = source(fixture, "task_progress_logs"), units = new Map();
    for (const item of tasks) {
      const d = item.data;
      if (d.mergedInto || String(d.is_deleted) === "true" || !d.unit) continue;
      if (["Hoàn thành","Tạm dừng","Không hoàn thành"].includes(d.vpduAssessment) || d.tinhTrangThucHien === "de_nghi_ket_thuc") continue;
      if (logs.some(log => log.task_id === item.id && log.author_role === "unit" && ["cap_nhat","de_nghi_ket_thuc"].includes(log.entry_type) && log.created_at >= start)) continue;
      const key = canonical(d.unit); units.set(key, { unit_name: d.unit, missing: (units.get(key)?.missing || 0) + 1, recipients: 1 });
    }
    return [...units.values()];
  }
  async function rpc(name, args = {}) {
    try {
      const fixture = await ready;
      if (!active) throw Error("Chưa đăng nhập.");
      if (name === "list_task_update_requests") return ok(source(fixture, "task_update_requests").filter(row => canRead(fixture, "task_update_requests", row)));
      if (name === "admin_list_user_accounts") return ok(source(fixture, "user_profiles"));
      await pauseWrite();
      const tasks = source(fixture, "ubkt_tasks");
      if(name==="resolve_task_lead_duplicates"){
        if(role!=="ubkt")throw Error("Chỉ Quản trị và UBKT được rà soát trùng chủ trì.");
        const selected=tasks.filter(item=>args.p_ids.includes(item.id));
        const lead=selected.find(item=>item.id===args.p_lead);
        if(lead){
          const extras=selected.filter(item=>item!==lead);
          const units=extras.flatMap(item=>[item.data.unit,...(item.data.coUnits||[])]);
          lead.data.coUnits=[...new Set([...(lead.data.coUnits||[]),...units])].filter(unit=>unit!==lead.data.unit);
          lead.data.coUnit=lead.data.coUnits.join("; ");
          extras.forEach(item=>{item.data.mergedInto=lead.id;});
        }else{
          const id=demoId();selected.forEach(item=>{item.data.giaoSongSong=id;});
        }
        return ok(selected);
      }
      if (name === "ld_cap_nhat") {
        const p = args.p || {}, n = ldItem(fixture, p.nhiem_vu_id), k = source(fixture, "ld_ky_danh_gia").find(x => x.trang_thai === "mo");
        if (!n) throw Error("Không tìm thấy nhiệm vụ.");
        let unit, vaiTro;
        if (role === "unit") { vaiTro = ldRole(fixture, n); if (!vaiTro) throw Error("Đơn vị không được giao nhiệm vụ này."); unit = vaiTro === "chu_tri" ? n.don_vi_chu_tri : n.don_vi_phoi_hop.find(v => canonical(v) === canonical(profile(fixture).unit_name)); }
        else { unit = p.don_vi || n.don_vi_chu_tri; vaiTro = unit === n.don_vi_chu_tri ? "chu_tri" : "phoi_hop"; }
        if (p.chot && !k) throw Error("Chưa mở kỳ đánh giá.");
        if (p.chot && vaiTro !== "chu_tri") throw Error("Báo cáo kết quả kỳ do đơn vị chủ trì gửi.");
        if (!String(p.ket_qua || "").trim()) throw Error("Chưa nhập kết quả thực hiện.");
        if (n.loai === "chi_tieu" && vaiTro === "chu_tri" && (p.so_lieu === null || p.so_lieu === undefined)) throw Error("Chưa nhập số liệu đạt được.");
        const row = { id: demoId(), nhiem_vu_id: n.id, ky_id: k?.id || null, don_vi: unit, vai_tro: vaiTro, tu_danh_gia: p.tu_danh_gia, ket_qua: String(p.ket_qua).trim(), so_lieu: p.so_lieu ?? null,
          van_ban: p.van_ban || null, minh_chung_path: p.minh_chung_path || null, minh_chung_ten: p.minh_chung_ten || null, chot: !!p.chot, nguon: "he_thong",
          author_id: profile(fixture).id, author_name: profile(fixture).full_name, danh_gia: null, created_at: iso() };
        source(fixture, "ld_bao_cao").unshift(row);
        return ok(row);
      }
      if (name === "ld_danh_gia_bao_cao") {
        if (role === "unit") throw Error("Chỉ VPĐU, UBKT được đánh giá báo cáo.");
        if (args.p_danh_gia === "tra_lai" && !String(args.p_ghi_chu || "").trim()) throw Error("Chưa nhập lý do trả lại.");
        const row = source(fixture, "ld_bao_cao").find(r => r.id === args.p_id && r.nguon === "he_thong");
        if (!row) throw Error("Không tìm thấy báo cáo.");
        Object.assign(row, { danh_gia: args.p_danh_gia, danh_gia_ghi_chu: args.p_ghi_chu || null, danh_gia_luc: iso() });
        return ok(row);
      }
      if (name === "ld_tham_dinh") {
        if (role === "unit") throw Error("Chỉ VPĐU, UBKT được thẩm định.");
        const k = source(fixture, "ld_ky_danh_gia").find(x => x.id === args.p_ky_id);
        if (!k || k.trang_thai === "da_chot") throw Error("Kỳ đánh giá đã kết thúc, không thẩm định lại được.");
        const list = source(fixture, "ld_tham_dinh");
        for (const item of args.p_items || []) {
          if (["cham","chua_thuc_hien"].includes(item.muc) && !String(item.nhan_xet || "").trim()) throw Error(`Mức chậm tiến độ, chưa thực hiện phải có nhận xét (${item.nhiem_vu_id}).`);
          const prev = list.find(t => t.ky_id === k.id && t.nhiem_vu_id === item.nhiem_vu_id);
          const row = { ky_id: k.id, nhiem_vu_id: item.nhiem_vu_id, muc: item.muc, nhan_xet: item.nhan_xet || null, don_vi: ldItem(fixture, item.nhiem_vu_id)?.don_vi_chu_tri, tham_dinh_luc: iso() };
          if (prev) Object.assign(prev, row); else list.push(row);
        }
        return ok((args.p_items || []).length);
      }
      if (name === "ld_bao_cao_ban_hanh") {
        const p = args.p || {}, parent = source(fixture, "ld_van_ban").find(v => v.id === p.parent_id);
        if (!parent) throw Error("Không tìm thấy văn bản cấp trên.");
        if (role === "unit" && canonical(parent.don_vi_xay_dung) !== canonical(profile(fixture).unit_name)) throw Error("Đơn vị không được giao xây dựng văn bản triển khai của văn bản này.");
        const row = { id: demoId(), parent_id: parent.id, cap: "dang_uy_phuong", loai: p.loai, so_hieu: p.so_hieu, ngay: p.ngay, co_quan: "Ban Thường vụ Đảng ủy phường", trich_yeu: p.trich_yeu,
          nhom: parent.nhom || null, minh_chung_path: p.minh_chung_path || null, minh_chung_ten: p.minh_chung_ten || null, thu_tu: 99, dang_theo_doi: true };
        source(fixture, "ld_van_ban").push(row);
        return ok(row);
      }
      if (name === "nhac_bao_cao_tong_hop") {
        if (role === "unit") throw Error("Chỉ VPĐU, UBKT hoặc Quản trị được nhắc đơn vị báo cáo");
        const rows = new Map(), get = unit => rows.get(canonical(unit)) || rows.set(canonical(unit), { don_vi: unit, nhiem_vu: 0, nghi_quyet: 0, chuong_trinh: 0, nguoi_nhan: 1 }).get(canonical(unit));
        for (const row of weeklyMissing(fixture)) get(row.unit_name).nhiem_vu = row.missing;
        const k = source(fixture, "ld_ky_danh_gia").find(x => x.trang_thai === "mo");
        for (const n of source(fixture, "ld_nhiem_vu")) {
          if (!n.don_vi_chu_tri || n.dang_theo_doi === false) continue;
          const latest = source(fixture, "ld_bao_cao").filter(r => r.nhiem_vu_id === n.id && r.don_vi === n.don_vi_chu_tri && r.nguon === "he_thong" && (k ? r.ky_id === k.id && r.chot : true)).sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
          if (latest && latest.danh_gia !== "tra_lai") continue;
          get(n.don_vi_chu_tri).nghi_quyet++;
        }
        const vb = source(fixture, "ld_van_ban");
        for (const v of vb) if (v.don_vi_xay_dung && v.dang_theo_doi !== false && !vb.some(c => c.parent_id === v.id && c.cap === "dang_uy_phuong")) get(v.don_vi_xay_dung).chuong_trinh++;
        return ok([...rows.values()].sort((a, b) => a.don_vi.localeCompare(b.don_vi, "vi")));
      }
      if (name === "ld_nhap_google_sheets") return ok({ van_ban: source(fixture, "ld_van_ban").length, nhiem_vu: source(fixture, "ld_nhiem_vu").length, bao_cao: 0 });
      if (name === "remind_weekly_reports") {
        if (!["vpdu","ubkt"].includes(role)) throw Error("Chỉ VPĐU, UBKT hoặc Quản trị được nhắc đơn vị báo cáo");
        return ok(weeklyMissing(fixture));
      }
      const row = tasks.find(item => item.id === String(args.p_task_id ?? args.p_entry?.task_id));
      if (name === "review_task_types") {
        const reviewed = tasks.filter(item => args.p_ids.includes(item.id) && item.data.canRaSoatLoai);
        reviewed.forEach(item => { item.data.canRaSoatLoai = false; item.updated_at = iso(); });
        return ok(reviewed.length);
      }
      if (!row || !canSeeTask(fixture, row)) throw Error("Không tìm thấy nhiệm vụ.");
      const task = row.data;
      const actor = profile(fixture);
      const logs = source(fixture, "task_progress_logs");
      function addLog(entry) {
        const created_at = iso(), id = demoId();
        const log = { ...entry, task_id: row.id, id, author_id: actor.id, author_name: actor.full_name,
          author_role: actor.role, author_position: actor.position_title, created_at };
        logs.unshift(log);
        return log;
      }
      row.updated_at = iso();
      if (name === "unit_set_task_deadline") {
        if (role !== "unit" || canonical(task.unit) !== canonical(actor.unit_name) || task.deadline) throw Error("Không thể đặt thời hạn.");
        task.deadline = args.p_deadline;
        return ok({deadline:task.deadline});
      }
      if (name === "vpdu_set_task_assessment") {
        if (role !== "vpdu") throw Error("Tài khoản không có quyền thẩm định.");
        task.vpduAssessment = args.p_assessment;
        task.updatedAt = today();
        return ok({ id: row.id, vpduAssessment: task.vpduAssessment, updatedAt: task.updatedAt });
      }
      if (name === "assess_task_period") {
        if (role !== "vpdu" || task.loaiNhiemVu !== "thuong_xuyen") throw Error("Không thể thẩm định nhiệm vụ theo tháng.");
        (task.danhGiaKy ??= {})[args.p_ky] = args.p_value;
        addLog({ entry_type: "tham_dinh", content: args.p_value, ky_bao_cao: args.p_ky });
        return ok(task);
      }
      if (name === "report_task_progress") {
        const entry = args.p_entry;
        if (entry.entry_type === "de_nghi_ket_thuc" && (!entry.van_ban_so || !entry.van_ban_ngay)) throw Error("Chưa nhập văn bản minh chứng.");
        const log = addLog(entry);
        if (args.p_status) task.tinhTrangThucHien = args.p_status;
        if (entry.entry_type === "cap_nhat") {
          Object.assign(task, { latestProgressSummary: log.content, latestProgressAt: log.created_at,
            latestProgressAuthor: actor.full_name, latestProgressUnit: actor.unit_name, lastReportedPeriod: log.ky_bao_cao });
          (task.kyDaBaoCao ??= {})[log.ky_bao_cao] = true;
        }
        if (entry.entry_type === "tam_dung") task.vpduAssessment = "Tạm dừng";
        return ok(log);
      }
      if (name === "review_task_completion") {
        if (!["vpdu","ubkt"].includes(role)) throw Error("Chỉ VPĐU, UBKT hoặc Quản trị được thẩm định đề nghị kết thúc");
        if (task.tinhTrangThucHien !== "de_nghi_ket_thuc" || ["Hoàn thành","Trễ hạn","Tạm dừng","Không hoàn thành"].includes(task.vpduAssessment)) throw Error("Nhiệm vụ không còn đề nghị kết thúc để thẩm định");
        const note = String(args.p_note || "").trim();
        if (args.p_decision === "rejected") {
          if (!note) throw Error("Đề nghị nhập lý do trả lại");
          task.tinhTrangThucHien = "dang_thuc_hien";
          addLog({ entry_type: "tra_lai", content: note, ky_bao_cao: today().slice(0,7) });
          task.soLanTraLai = logs.filter(item => item.task_id === row.id && item.entry_type === "tra_lai").length;
        } else {
          task.vpduAssessment = "Hoàn thành";
          addLog({ entry_type: "tham_dinh", content: "Công nhận hoàn thành" + (note ? ": " + note : ""), ky_bao_cao: today().slice(0,7) });
        }
        return ok({ id: row.id, decision: args.p_decision, vpduAssessment: task.vpduAssessment || "Chưa thẩm định", tinhTrangThucHien: task.tinhTrangThucHien });
      }
      throw Error("RPC chưa có trong bộ trình diễn: " + name);
    } catch (error) {
      return failure(error);
    }
  }

  const client = {
    from: query, rpc,
    auth: {
      async getSession() { const fixture = await ready; return ok({ session: session(fixture) }); },
      async getUser() { const fixture = await ready; return ok({ user: session(fixture)?.user || null }); },
      onAuthStateChange(callback) {
        watchers.add(callback);
        ready.then(fixture => { if (watchers.has(callback)) callback("INITIAL_SESSION", session(fixture)); });
        return { data: { subscription: { unsubscribe: () => watchers.delete(callback) } } };
      },
      async signInWithPassword() {
        const fixture = await ready;
        await pauseWrite();
        if (demo === "login") role = "vpdu";
        active = true;
        const current = session(fixture);
        notifyAuth("SIGNED_IN", current);
        return ok({ session: current, user: current.user });
      },
      async signOut() { await pauseWrite(); active = false; notifyAuth("SIGNED_OUT", null); return { error: null }; }
    },
    storage: {
      from(bucket) {
        return {
          async upload(path, file) {
            await pauseWrite();
            if (!["task-evidence","ld-evidence"].includes(bucket) || !active) return failure(Error("Không thể lưu tệp."));
            entries.set(path, file);
            return ok({ path });
          },
          async createSignedUrl() {
            return ["task-evidence","ld-evidence"].includes(bucket) && active ? ok({ signedUrl: proofUrl.href }) : failure(Error("Không thể mở tệp."));
          }
        };
      }
    },
    channel() { return { on() { return this; }, subscribe() { return this; } }; },
    async removeChannel() { return "ok"; }
  };

  for (const [key, value] of Object.entries({
    supabase: { createClient: () => client },
    UBKT_SUPABASE_URL: location.origin,
    UBKT_SUPABASE_ANON_KEY: "demo-local-only",
    UBKT_AUTH_MODE: "supabase"
  })) {
    Object.defineProperty(window, key, { configurable: false, get: () => value, set: () => {} });
  }
})();
