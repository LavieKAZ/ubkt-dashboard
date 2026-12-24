(() => {
  "use strict";
  if (!["localhost", "127.0.0.1", "[::1]"].includes(location.hostname)) return;
  const demo = new URLSearchParams(location.search).get("demo") || "vpdu";
  const nativeFetch = window.fetch.bind(window);
  const fixtureUrl = new URL("/tools/demo/fixture.json", location.origin);
  // p39 dùng PostgreSQL trong bộ nhớ qua cầu nối của trình chạy thử.
  if (window.ktgsLocal) {
    window.planDemo = async (name, p) => {
      const { keHoachNam } = await ready;
      if (p.nam !== keHoachNam.nam) throw Error("Sai năm thử nghiệm");
      return window.ktgsLocal({ name: name.slice(4), p, role: demo });
    };
  }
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
    "van_ban_ngay","van_ban_trich_yeu","author_role","author_position","author_unit","corrects_log_id","ky_bao_cao"] };
  const pauseWrite = () => new Promise(resolve => setTimeout(resolve, 250));
  const ok = data => ({ data: structuredClone(data), error: null });
  const failure = error => ({ data: null, error: { message: error.message } });
  let active = !["login", "register"].includes(demo);
  if (demo === "register") window.addEventListener("load", () => window.openRegisterModal());
  let role = demo === "ubkt" ? "ubkt" : demo === "admin" ? "admin" : demo.startsWith("unit:") ? "unit" : "vpdu";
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
    if (role === "admin") return { ...fixture.profile, id: "demo-admin", email: "quantri.demo@example.test", full_name: "Quản trị hệ thống", unit_name: null, role };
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
    if (table.startsWith("gs_") && !fixture.tables[table]) seedGs(fixture);
    if (table === "ubnd_phan_cong" && !fixture.tables[table]) fixture.tables[table] = [
      { id: "pc-1", task_id: "demo-ubnd-3", don_vi: "Phòng Nội vụ", noi_dung: "Rà soát hồ sơ cán bộ liên quan, báo cáo kết quả khắc phục.", thoi_han: "2026-12-20",
        trang_thai: "de_nghi_hoan_thanh", ket_qua: "Đã rà soát 12 hồ sơ, hoàn thiện danh sách khắc phục.", van_ban_so: "45/BC-NV", van_ban_ngay: "2026-12-12",
        nhan_xet: null, giao_luc: "2026-12-05T08:00:00+07:00", updated_at: "2026-12-12T08:00:00+07:00" },
      { id: "pc-2", task_id: "demo-ubnd-3", don_vi: "Trạm Y tế", noi_dung: "Cung cấp số liệu kiểm tra an toàn thực phẩm quý IV.", thoi_han: "2026-12-20",
        trang_thai: "dang_thuc_hien", ket_qua: null, van_ban_so: null, van_ban_ngay: null, nhan_xet: null, giao_luc: "2026-12-05T08:00:00+07:00", updated_at: "2026-12-05T08:00:00+07:00" }
    ];
    return fixture.tables[table] ??= [];
  }
  function seedGs(fixture) {
    const d = days => new Date(epoch - days * 86400000).toISOString().slice(0, 10);
    const t = days => new Date(epoch - days * 86400000).toISOString();
    fixture.tables.gs_phan_anh = [
      { id: "pa-1", so_thu_tu: "01", ngay_tiep_nhan: d(40), nguon: "don_thu", nguon_chi_tiet: "Đơn gửi Đảng ủy phường", tieu_de: "Phản ánh xây dựng không phép tại khu phố 5", noi_dung: "Công trình xây dựng không phép, cán bộ phụ trách địa bàn chậm xử lý.", doi_tuong: "Cán bộ phụ trách trật tự đô thị khu phố 5", linh_vuc: "Trật tự xây dựng", huong_xu_ly: "Giao xác minh", don_vi_xac_minh: "UBND phường", han_xu_ly: d(5), tinh_trang: "dang_xac_minh", created_at: t(40) },
      { id: "pa-2", so_thu_tu: "02", ngay_tiep_nhan: d(25), nguon: "bao_chi", nguon_chi_tiet: "Báo điện tử", tieu_de: "Thái độ phục vụ tại bộ phận một cửa", noi_dung: "Báo phản ánh người dân chờ lâu, thiếu hướng dẫn khi làm thủ tục.", doi_tuong: "Bộ phận một cửa", linh_vuc: "Cải cách hành chính", don_vi_xac_minh: "UBND phường", han_xu_ly: d(-10), tinh_trang: "tiep_nhan", created_at: t(25) },
      { id: "pa-3", so_thu_tu: "03", ngay_tiep_nhan: d(60), nguon: "cu_tri", nguon_chi_tiet: "Tiếp xúc cử tri", tieu_de: "Thu chi quỹ khu phố chưa công khai", noi_dung: "Cử tri phản ánh việc thu chi quỹ khu phố chưa được công khai đầy đủ.", doi_tuong: "Ban điều hành khu phố 3", linh_vuc: "Tài chính", don_vi_xac_minh: "Ủy ban MTTQ phường", han_xu_ly: d(20), tinh_trang: "da_co_ket_qua", ket_luan: "dung_mot_phan", ket_qua: "Đã yêu cầu công khai thu chi; nhắc nhở Trưởng ban.", hinh_thuc_xu_ly: "Nhắc nhở", created_at: t(60) }
    ];
    fixture.tables.gs_tt_ket_luan = [
      { id: "kl-1", so_hieu: "83/KL-TTTP", ngay: d(360), co_quan_ban_hanh: "Thanh tra Thành phố", don_vi_duoc_thanh_tra: "UBND phường", trich_yeu: "Kết luận thanh tra công tác quản lý đất đai, trật tự xây dựng", han_thuc_hien: d(-30), dang_theo_doi: true, created_at: t(360) },
      { id: "kl-2", so_hieu: "12/KL-TTQ", ngay: d(500), co_quan_ban_hanh: "Thanh tra Quận 7", don_vi_duoc_thanh_tra: "UBND phường", trich_yeu: "Kết luận thanh tra việc quản lý, sử dụng kinh phí chi thường xuyên", han_thuc_hien: d(10), dang_theo_doi: true, created_at: t(500) }
    ];
    fixture.tables.gs_tt_kien_nghi = [
      { id: "kn-1", ket_luan_id: "kl-1", thu_tu: 1, noi_dung: "Tổ chức cưỡng chế các công trình xây dựng vi phạm theo danh sách kèm kết luận.", nhom: "hanh_chinh", don_vi_thuc_hien: "UBND phường", han: d(30), tinh_trang: "dang_thuc_hien", ket_qua: "Đã cưỡng chế 41/42 công trình.", created_at: t(360) },
      { id: "kn-2", ket_luan_id: "kl-1", thu_tu: 2, noi_dung: "Kiểm điểm trách nhiệm tập thể, cá nhân có liên quan.", nhom: "trach_nhiem", don_vi_thuc_hien: "UBND phường", han: d(100), tinh_trang: "hoan_thanh", ket_qua: "Đã kiểm điểm 21 trường hợp.", created_at: t(360) },
      { id: "kn-3", ket_luan_id: "kl-2", thu_tu: 1, noi_dung: "Thu hồi khoản chi sai chế độ nộp ngân sách.", nhom: "kinh_te", so_tien_kien_nghi: 125000000, so_tien_da_thu: 80000000, don_vi_thuc_hien: "UBND phường", han: d(-25), tinh_trang: "dang_thuc_hien", created_at: t(500) }
    ];
    fixture.tables.gs_nhat_ky = [
      { id: "nk-1", doi_tuong: "phan_anh", doi_tuong_id: "pa-1", tinh_trang: "tiep_nhan", noi_dung: "Tiếp nhận thông tin.", author_label: "Ủy ban Kiểm tra", created_at: t(40) },
      { id: "nk-2", doi_tuong: "phan_anh", doi_tuong_id: "pa-1", tinh_trang: "dang_xac_minh", noi_dung: "Giao UBND phường xác minh, báo cáo kết quả.", author_label: "Ủy ban Kiểm tra", created_at: t(38) },
      { id: "nk-3", doi_tuong: "kien_nghi", doi_tuong_id: "kn-3", tinh_trang: "dang_thuc_hien", noi_dung: "Đã nộp 80 triệu đồng vào ngân sách.", author_label: "Ủy ban Kiểm tra", created_at: t(20) }
    ];
  }
  let demoAccountRows = null;
  function demoAccounts(fixture) {
    if (demoAccountRows) return demoAccountRows;
    const d = days => new Date(epoch - days * 86400000).toISOString();
    const base = { phone: null, position_title: null, review_note: null, last_sign_in_at: null, banned_until: null, auth_providers: ["email"] };
    demoAccountRows = [
      { ...profile(fixture), ...base, created_at: d(200), reviewed_at: d(199), approval_status: "approved", is_active: true, email_confirmed_at: d(199), last_sign_in_at: d(0) },
      { ...base, id: "acc-p1", email: "donvi.mttq@example.test", full_name: "Văn thư Ủy ban MTTQ", phone: "0900 000 001", position_title: "Chuyên viên", role: "unit", requested_unit: "Ủy ban MTTQ phường", unit_name: null, approval_status: "pending", is_active: false, created_at: d(1), reviewed_at: null, email_confirmed_at: null },
      { ...base, id: "acc-p2", email: "chibo.kp3@example.test", full_name: "Chi bộ Khu phố 3", phone: "0900 000 002", position_title: "Bí thư Chi bộ", role: "unit", requested_unit: "Chi bộ Khu phố 3", unit_name: null, approval_status: "pending", is_active: false, created_at: d(2), reviewed_at: null, email_confirmed_at: d(2), auth_providers: ["google"] },
      { ...base, id: "acc-p3", email: "chuyenvien.vpdu@example.test", full_name: "Chuyên viên Văn phòng", phone: "0900 000 003", position_title: "Chuyên viên", role: "unit", requested_unit: "VPĐU", unit_name: null, approval_status: "pending", is_active: false, created_at: d(0), reviewed_at: null, email_confirmed_at: null },
      { ...base, id: "acc-a1", email: "vpdu@example.test", full_name: "Văn phòng Đảng ủy", role: "vpdu", requested_unit: "Văn phòng Đảng ủy", unit_name: null, approval_status: "approved", is_active: true, created_at: d(150), reviewed_at: d(149), email_confirmed_at: d(149), last_sign_in_at: d(1), auth_providers: ["email", "google"] },
      { ...base, id: "acc-a2", email: "ubndphuong@example.test", full_name: "Văn phòng UBND phường", position_title: "Chuyên viên", role: "unit", requested_unit: "UBND phường", unit_name: "UBND phường", approval_status: "approved", is_active: true, created_at: d(120), reviewed_at: d(119), email_confirmed_at: d(119), last_sign_in_at: d(3) },
      { ...base, id: "acc-a3", email: "congan@example.test", full_name: "Đảng ủy Công an phường", role: "unit", requested_unit: "Đảng ủy Công an phường", unit_name: "Đảng ủy Công an phường", approval_status: "approved", is_active: true, created_at: d(90), reviewed_at: d(89), email_confirmed_at: null },
      { ...base, id: "acc-q1", email: "quantri@example.test", full_name: "Quản trị hệ thống", role: "admin", requested_unit: null, unit_name: null, approval_status: "approved", is_active: true, created_at: d(220), reviewed_at: d(220), email_confirmed_at: d(220), last_sign_in_at: d(5) },
      { ...base, id: "acc-s1", email: "doanphuong@example.test", full_name: "Đoàn phường", role: "unit", requested_unit: "Đoàn Thanh niên phường", unit_name: "Đoàn Thanh niên phường", approval_status: "suspended", is_active: false, review_note: "Đơn vị đề nghị cấp lại tài khoản mới.", created_at: d(60), reviewed_at: d(10), email_confirmed_at: d(59) },
      { ...base, id: "acc-r1", email: "canhan@example.test", full_name: "Tài khoản cá nhân", role: "unit", requested_unit: "Không rõ", unit_name: null, approval_status: "rejected", is_active: false, review_note: "Không thuộc cơ quan, đơn vị sử dụng hệ thống.", created_at: d(30), reviewed_at: d(29), email_confirmed_at: null }
    ];
    return demoAccountRows;
  }
  function canSeeTask(fixture, task) {
    if (role !== "unit") return true;
    const unit = canonical(profile(fixture).unit_name);
    if (source(fixture, "ubnd_phan_cong").some(row => row.task_id === task?.id && canonical(row.don_vi) === unit)) return true;
    return [task?.data?.unit, ...(Array.isArray(task?.data?.coUnits)?task.data.coUnits:String(task?.data?.coUnit||"").split(/[;,]/))].some(value => canonical(value) === unit);
  }
  const ldTask = (fixture, id) => source(fixture, "ubkt_tasks").find(item => item.id === id && item.data.ldVanBanId);
  function canRead(fixture, table, row) {
    if (!active) return false;
    if (table === "ubkt_tasks") return canSeeTask(fixture, row);
    if (table.startsWith("gs_")) return ["ubkt", "admin"].includes(role);
    if (table === "ubnd_phan_cong") { if (role !== "unit") return true; const unit = canonical(profile(fixture).unit_name); return unit === "ubnd phường" || canonical(row.don_vi) === unit; }
    if (table === "system_notifications" && row.unit_name) return role === "unit" && canonical(row.unit_name) === canonical(profile(fixture).unit_name);
    if (role === "unit" && ["task_progress_logs","task_change_logs"].includes(table)) {
      return canSeeTask(fixture, fixture.tables.ubkt_tasks.find(task => task.id === row.task_id));
    }
    if (role === "unit" && table === "task_update_requests") return canonical(row.unit_name) === canonical(profile(fixture).unit_name);
    if (role === "unit" && table === "ld_tham_dinh") return canSeeTask(fixture, ldTask(fixture, row.nhiem_vu_id)) && source(fixture, "ld_ky_danh_gia").find(k => k.id === row.ky_id)?.trang_thai === "da_chot";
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
          if (table.startsWith("gs_") && !["ubkt", "admin"].includes(role)) throw Error("new row violates row-level security policy");
          if (table.startsWith("ld_") && (role === "unit" || table === "ld_tham_dinh")) throw Error("new row violates row-level security policy");
          if (table === "ld_ky_danh_gia" && operation !== "insert" && rows.some(row => matching(row) && row.trang_thai === "da_chot")) throw Error("Kỳ đánh giá đã kết thúc, không sửa được.");
          if (table === "ld_ky_danh_gia" && operation === "insert" && rows.some(row => row.trang_thai === "mo" && (row.loai_ky || "quy") === ((Array.isArray(payload) ? payload[0] : payload).loai_ky || "quy"))) throw Error("duplicate key value violates unique constraint");
          if (operation === "insert" || operation === "upsert") {
            result = (Array.isArray(payload) ? payload : [payload]).map(value => {
              const input = { ...structuredClone(value) };
              input.id ??= demoId();
              if (table === "task_progress_logs") {
                const actor = profile(fixture);
                Object.assign(input, { author_id: actor.id, author_role: actor.role, author_position: actor.position_title || null,
                  author_unit: actor.unit_name || actor.requested_unit || null, author_name: actor.full_name || actor.unit_name || "Tài khoản" });
              }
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

  function weeklyMissing(fixture, nghiQuyet = null) {
    const tasks = source(fixture, "ubkt_tasks");
    const now = new NativeDate(liveNow()), vn = new NativeDate(now.getTime() + 7 * 3600e3);
    const start = new NativeDate(NativeDate.UTC(vn.getUTCFullYear(), vn.getUTCMonth(), vn.getUTCDate() - (vn.getUTCDay() + 6) % 7) - 7 * 3600e3).toISOString();
    const logs = source(fixture, "task_progress_logs"), units = new Map();
    for (const item of tasks) {
      const d = item.data;
      if (d.mergedInto || String(d.is_deleted) === "true" || !d.unit) continue;
      if (nghiQuyet !== null && !!d.ldVanBanId !== nghiQuyet) continue;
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
      // Chương trình kiểm tra, giám sát: p40 nối tới PostgreSQL trong bộ nhớ chạy đúng các hàm thật.
      // Theo dõi qua các năm: p41 nối tới PostgreSQL trong bộ nhớ chạy đúng các hàm tdn_* thật.
      if (name.startsWith("tdn_")) {
        if (!window.tdnLocal) return { data: null, error: { message: "Chưa có dữ liệu theo dõi trong bản trình diễn." } };
        return await window.tdnLocal({ name, p: args.p, role, unit: role === "unit" ? profile(fixture).unit_name : null });
      }
      if (name.startsWith("ctkg_")) {
        if (!window.ctkgLocal) return { data: null, error: { message: "Chưa có dữ liệu chương trình trong bản trình diễn." } };
        return await window.ctkgLocal({ name, p: args.p, role });
      }
      if (name === "list_task_update_requests") return ok(source(fixture, "task_update_requests").filter(row => canRead(fixture, "task_update_requests", row)));
      if (name === "admin_list_user_accounts") return ok(demoAccounts(fixture));
      if (name === "xuat_nhiem_vu_luu_tru") {
        if (!["admin", "vpdu", "ubkt"].includes(role)) throw Error("Không có quyền xem dữ liệu lưu trữ.");
        return ok([
          { nguon: "Thông báo kết luận", van_ban: "Thông báo số 117-TB/VPĐU ngày 25/6/2026", noi_dung: "Rà soát, đề xuất nhân sự Bí thư Chi đoàn các khu phố sau sắp xếp.", don_vi_chu_tri: "Đoàn phường", don_vi_phoi_hop: "", thoi_han: "2026-10-30", ket_qua: "Đã đề xuất.", tinh_trang: "hoàn thành", tham_dinh: "Hoàn thành", ngay_tao: "2026-06-26T02:00:00Z", thu_tu: 1, dot_luu_tru: "Lưu trữ ngày 15/12/2026" },
          { nguon: "Ý kiến chỉ đạo của TTĐU", van_ban: "Công văn đến số 15", noi_dung: "Tham mưu báo cáo.", don_vi_chu_tri: "UBND phường", don_vi_phoi_hop: "MTTQ", thoi_han: "", ket_qua: "", tinh_trang: "đang thực hiện", tham_dinh: "Đang xử lý", ngay_tao: "2026-12-01T02:00:00Z", thu_tu: 2, dot_luu_tru: "Lưu trữ ngày 15/12/2026" }
        ]);
      }
      if (name === "set_user_account_access") {
        const list = demoAccounts(fixture); const row = list.find(item => item.id === args.p_user_id);
        if (!row) throw Error("Không tìm thấy tài khoản.");
        Object.assign(row, { role: args.p_role, approval_status: args.p_decision, is_active: args.p_decision === "approved",
          unit_name: args.p_role === "unit" ? args.p_unit_name : null, review_note: args.p_note, reviewed_at: new Date(epoch).toISOString(),
          email_confirmed_at: args.p_decision === "approved" ? (row.email_confirmed_at || new Date(epoch).toISOString()) : row.email_confirmed_at });
        return ok(row);
      }
      await pauseWrite();
      const tasks = source(fixture, "ubkt_tasks");
      if (["ubnd_giao_don_vi","ubnd_thu_hoi_don_vi","don_vi_de_nghi_xong","ubnd_tham_dinh_don_vi"].includes(name)) {
        const pc = source(fixture, "ubnd_phan_cong"), me = canonical(profile(fixture).unit_name), task = tasks.find(t => t.id === args.p_task_id);
        const log = content => source(fixture, "task_progress_logs").unshift({ id: demoId(), task_id: args.p_task_id, author_id: profile(fixture).id, author_name: profile(fixture).full_name,
          author_role: "unit", author_position: profile(fixture).position_title, author_unit: profile(fixture).unit_name, entry_type: name === "don_vi_de_nghi_xong" ? "de_nghi_xong_phan_viec" : name === "ubnd_tham_dinh_don_vi" ? "tham_dinh_cap_mot" : "phan_cong", content, created_at: iso() });
        const lead = role === "unit" && me === "ubnd phường" && canonical(task?.data?.unit) === "ubnd phường";
        if (name === "don_vi_de_nghi_xong") {
          const row = pc.find(r => r.task_id === args.p_task_id && canonical(r.don_vi) === me && ["dang_thuc_hien","tra_lai"].includes(r.trang_thai));
          if (!row) throw Error("Không có phần việc đang thực hiện để đề nghị hoàn thành");
          Object.assign(row, { trang_thai: "de_nghi_hoan_thanh", ket_qua: args.p_ket_qua, van_ban_so: args.p_van_ban_so, van_ban_ngay: args.p_van_ban_ngay, updated_at: iso() });
          log(profile(fixture).unit_name + " đề nghị công nhận hoàn thành phần việc: " + args.p_ket_qua); return ok(row);
        }
        if (!lead) throw Error("Chỉ Ủy ban nhân dân phường phân công nhiệm vụ do mình chủ trì");
        if (name === "ubnd_giao_don_vi") {
          args.p_don_vi.forEach(dv => { const old = pc.find(r => r.task_id === args.p_task_id && r.don_vi === dv);
            if (old) Object.assign(old, { noi_dung: args.p_noi_dung, thoi_han: args.p_thoi_han }); else pc.push({ id: demoId(), task_id: args.p_task_id, don_vi: dv, noi_dung: args.p_noi_dung, thoi_han: args.p_thoi_han, trang_thai: "dang_thuc_hien", giao_luc: iso(), updated_at: iso() }); });
          log("Giao " + args.p_don_vi.join(", ") + ": " + args.p_noi_dung); return ok(pc.filter(r => r.task_id === args.p_task_id));
        }
        const row = pc.find(r => r.task_id === args.p_task_id && r.don_vi === args.p_don_vi);
        if (name === "ubnd_thu_hoi_don_vi") { if (!row || row.trang_thai === "hoan_thanh") throw Error("Không thu hồi được phần việc"); pc.splice(pc.indexOf(row), 1); log("Thu hồi phần việc đã giao " + args.p_don_vi); return ok(null); }
        if (!row || row.trang_thai !== "de_nghi_hoan_thanh") throw Error("Phần việc chưa có đề nghị công nhận");
        Object.assign(row, { trang_thai: args.p_dat ? "hoan_thanh" : "tra_lai", nhan_xet: args.p_nhan_xet, updated_at: iso() });
        log((args.p_dat ? "Công nhận hoàn thành phần việc của " : "Trả lại phần việc của ") + args.p_don_vi + (args.p_nhan_xet ? ": " + args.p_nhan_xet : "")); return ok(row);
      }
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
      if (name === "ld_luu_nhiem_vu") {
        if (role === "unit") throw Error("Chỉ VPĐU, UBKT được giao nhiệm vụ.");
        const p = args.p || {}, old = p.id ? ldTask(fixture, p.id) : null;
        const vb = source(fixture, "ld_van_ban").find(v => v.id === (p.van_ban_id || old?.data.ldVanBanId));
        if (!vb) throw Error("Không tìm thấy văn bản.");
        if (!String(p.conclusion || "").trim()) throw Error("Chưa nhập nội dung nhiệm vụ.");
        const id = old?.id || `NQ-${vb.id.replace(/[^A-Za-z0-9]/g, "").slice(0, 6).toUpperCase()}-${tasks.filter(t => t.data.ldVanBanId === vb.id).length + 1}`;
        const LOAI = { nghi_quyet: "Nghị quyết", ke_hoach: "Kế hoạch", chuong_trinh_hanh_dong: "Chương trình hành động" };
        const doc = [`${LOAI[vb.loai] || "Văn bản"} số ${vb.so_hieu}`, vb.ngay ? `ngày ${vb.ngay.slice(8, 10)}/${vb.ngay.slice(5, 7)}/${vb.ngay.slice(0, 4)}` : "", vb.co_quan ? `của ${vb.co_quan}` : ""].filter(Boolean).join(" ");
        const co = (p.coUnits || []).filter(u => u && u !== p.unit);
        const data = { ...(old?.data || { id, group: "Thực hiện Nghị quyết", type: "nghị quyết", status: "chưa thực hiện", tinhTrangThucHien: "chua_trien_khai", result: "", order: 99, vpduAssessment: "Chưa thẩm định" }),
          ldVanBanId: vb.id, doc, trichYeu: vb.ten_ngan || vb.trich_yeu, conclusion: p.conclusion.trim(), task: p.conclusion.trim(), unit: p.unit || "", coUnits: co, coUnit: co.join("; "),
          deadline: p.deadline || "", loaiNhiemVu: p.deadline ? "co_thoi_han" : "thuong_xuyen", updatedAt: iso() };
        if (p.loai === "chi_tieu") data.chiTieu = { mucTieu: Number(p.mucTieu), donViTinh: p.donViTinh || null }; else delete data.chiTieu;
        if (old) old.data = data; else tasks.push({ id, data, created_at: iso(), updated_at: iso() });
        return ok(data);
      }
      if (name === "ld_tham_dinh") {
        if (role === "unit") throw Error("Chỉ VPĐU, UBKT được thẩm định.");
        const k = source(fixture, "ld_ky_danh_gia").find(x => x.id === args.p_ky_id);
        if (!k || k.trang_thai === "da_chot") throw Error("Kỳ đánh giá đã kết thúc, không thẩm định lại được.");
        const list = source(fixture, "ld_tham_dinh");
        for (const item of args.p_items || []) {
          if (["cham","chua_thuc_hien"].includes(item.muc) && !String(item.nhan_xet || "").trim()) throw Error(`Mức chậm tiến độ, chưa thực hiện phải có nhận xét (${item.nhiem_vu_id}).`);
          const prev = list.find(t => t.ky_id === k.id && t.nhiem_vu_id === item.nhiem_vu_id);
          const row = { ky_id: k.id, nhiem_vu_id: item.nhiem_vu_id, muc: item.muc, nhan_xet: item.nhan_xet || null, don_vi: ldTask(fixture, item.nhiem_vu_id)?.data.unit, tham_dinh_luc: iso() };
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
        for (const row of weeklyMissing(fixture, false)) get(row.unit_name).nhiem_vu = row.missing;
        for (const row of weeklyMissing(fixture, true)) get(row.unit_name).nghi_quyet = row.missing;
        const vb = source(fixture, "ld_van_ban");
        for (const v of vb) if (v.don_vi_xay_dung && v.dang_theo_doi !== false && !vb.some(c => c.parent_id === v.id && c.cap === "dang_uy_phuong")) get(v.don_vi_xay_dung).chuong_trinh++;
        return ok([...rows.values()].sort((a, b) => a.don_vi.localeCompare(b.don_vi, "vi")));
      }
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
          author_role: actor.role, author_position: actor.position_title, author_unit: actor.unit_name || actor.requested_unit || null, created_at };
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
