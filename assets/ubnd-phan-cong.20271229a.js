/* Ủy ban nhân dân phường phân công phần việc cho đơn vị trực thuộc trên cùng nhiệm vụ; thẩm định cấp một. */
(() => {
  const UBND = "UBND Phường";
  const STATUS = {
    dang_thuc_hien: ["Đang thực hiện", "is-progress"],
    de_nghi_hoan_thanh: ["Chờ công nhận", "is-waiting"],
    hoan_thanh: ["Hoàn thành", "is-done"],
    tra_lai: ["Bị trả lại", "is-returned"]
  };
  let rows = [];
  const esc = value => { const span = document.createElement("span"); span.textContent = String(value ?? ""); return span.innerHTML.replaceAll('"', "&quot;"); };
  const units = () => (typeof UBND_ASSIGNABLE_UNITS !== "undefined" ? UBND_ASSIGNABLE_UNITS : []);
  const label = value => units().find(u => u.value === value)?.label || value;
  const myUnit = () => (typeof isUnitUser === "function" && isUnitUser() ? canonicalUnitValue(currentProfile?.unit_name) : "");
  const forTask = task => rows.filter(r => String(r.task_id) === String(task?.id ?? task)).sort((a, b) => label(a.don_vi).localeCompare(label(b.don_vi), "vi"));
  const isUbndLead = task => myUnit() === UBND && canonicalUnitValue(taskUnit(task)) === UBND;
  const isAssigned = task => !!myUnit() && myUnit() !== canonicalUnitValue(taskUnit(task)) && forTask(task).some(r => r.don_vi === myUnit());
  const mine = task => forTask(task).find(r => r.don_vi === myUnit());
  const pending = task => forTask(task).filter(r => r.trang_thai !== "hoan_thanh");
  const closed = task => ["Hoàn thành", "Không hoàn thành", "Tạm dừng"].includes(task?.vpduAssessment);
  const fmtDate = iso => (iso ? String(iso).slice(0, 10).split("-").reverse().join("/") : "");
  const friendly = error => {
    const text = String(error?.message || error || "");
    if (/permission|42501|row-level/i.test(text) && !/Chỉ|Không/.test(text)) return "Tài khoản không có quyền thực hiện thao tác này.";
    return text || "Chưa lưu được thay đổi.";
  };

  async function load() {
    const client = typeof getSupabaseClient === "function" ? getSupabaseClient() : null;
    if (!client || !databaseReady) return;
    const { data, error } = await client.from("ubnd_phan_cong").select("*");
    if (!error) rows = data || [];
  }
  async function reload() { await load(); try { render(); } catch (_) {} }

  if (typeof window.loadFromDatabase === "function") {
    const original = window.loadFromDatabase;
    window.loadFromDatabase = async function (...args) {
      const result = await original.apply(this, args);
      try { await load(); if (rows.length) render(); } catch (_) {}
      return result;
    };
  }
  if (window.taskProgress) {
    const originalPartner = window.taskProgress.partner;
    window.taskProgress.partner = task => originalPartner(task) || isAssigned(task);
  }

  function badge(task) {
    const list = forTask(task);
    if (!list.length) return "";
    if (isAssigned(task)) {
      const r = mine(task), [text, tone] = STATUS[r.trang_thai] || STATUS.dang_thuc_hien;
      const note = r.trang_thai === "tra_lai" && r.nhan_xet ? `<span>Nội dung cần bổ sung: ${esc(r.nhan_xet)}</span>` : "";
      return `<div class="ubnd-pc-mine ${tone}"><b>Phần việc được giao${r.thoi_han ? ` · hạn ${esc(fmtDate(r.thoi_han))}` : ""}</b><span>${esc(r.noi_dung)}</span><span class="ubnd-pc-state">${esc(text)}</span>${note}</div>`;
    }
    const waiting = list.filter(r => r.trang_thai === "de_nghi_hoan_thanh").length, done = list.filter(r => r.trang_thai === "hoan_thanh").length;
    return `<button type="button" class="ubnd-pc-badge${waiting ? " has-waiting" : ""}" onclick="openUbndPhanCong('${esc(task.id)}')">Giao ${list.length} đơn vị trực thuộc · ${done}/${list.length} hoàn thành${waiting ? ` · ${waiting} chờ công nhận` : ""}</button>`;
  }
  function unitActions(task, cls = "ubnd-pc-unit-btn") {
    if (closed(task)) return "";
    if (isUbndLead(task)) return `<button type="button" class="${cls} ubnd-pc-action" onclick="openUbndPhanCong('${esc(task.id)}')">Giao đơn vị trực thuộc</button>`;
    const r = isAssigned(task) && mine(task);
    if (r && ["dang_thuc_hien", "tra_lai"].includes(r.trang_thai)) return `<button type="button" class="${cls} ubnd-pc-action" onclick="openDonViDeNghiXong('${esc(task.id)}')">Đề nghị hoàn thành</button>`;
    return "";
  }
  function viewerActions(task) {
    if (isUbndLead(task) && !closed(task)) return `<button class="task-text-viewer-btn" type="button" onclick="closeTaskTextViewer();openUbndPhanCong('${esc(task.id)}')">Giao đơn vị trực thuộc</button>`;
    const r = isAssigned(task) && mine(task);
    if (r && !closed(task) && ["dang_thuc_hien", "tra_lai"].includes(r.trang_thai)) return `<button class="task-text-viewer-btn" type="button" onclick="closeTaskTextViewer();openDonViDeNghiXong('${esc(task.id)}')">Đề nghị hoàn thành</button>`;
    if (!isUnitUser() && forTask(task).length) return `<button class="task-text-viewer-btn" type="button" onclick="closeTaskTextViewer();openUbndPhanCong('${esc(task.id)}')">Phân công của Ủy ban nhân dân phường</button>`;
    return "";
  }
  const blocksFinish = task => isUbndLead(task) && pending(task).length > 0;

  function rowMarkup(task, r, canManage) {
    const [text, tone] = STATUS[r.trang_thai] || STATUS.dang_thuc_hien;
    const result = r.ket_qua ? `<p class="ubnd-pc-result"><b>Kết quả:</b> ${esc(r.ket_qua)}${r.van_ban_so ? ` (văn bản số ${esc(r.van_ban_so)}${r.van_ban_ngay ? ` ngày ${esc(fmtDate(r.van_ban_ngay))}` : ""})` : ""}</p>` : "";
    const note = r.nhan_xet ? `<p class="ubnd-pc-note"><b>${r.trang_thai === "tra_lai" ? "Nội dung cần bổ sung" : "Nhận xét"}:</b> ${esc(r.nhan_xet)}</p>` : "";
    const actions = !canManage ? "" : r.trang_thai === "de_nghi_hoan_thanh"
      ? `<button type="button" class="btn btn-ghost" data-pc="reject" data-unit="${esc(r.don_vi)}">Trả lại</button><button type="button" class="btn btn-primary" data-pc="approve" data-unit="${esc(r.don_vi)}">Công nhận hoàn thành</button>`
      : r.trang_thai !== "hoan_thanh" ? `<button type="button" class="btn btn-ghost" data-pc="revoke" data-unit="${esc(r.don_vi)}">Thu hồi</button>` : "";
    return `<li class="ubnd-pc-row"><div class="ubnd-pc-row-head"><b>${esc(label(r.don_vi))}</b><span class="ubnd-pc-chip ${tone}">${esc(text)}</span></div>
      <p>${esc(r.noi_dung)}${r.thoi_han ? ` · <span class="ubnd-pc-due">Hạn ${esc(fmtDate(r.thoi_han))}</span>` : ""}</p>${result}${note}${actions ? `<div class="ubnd-pc-row-actions">${actions}</div>` : ""}</li>`;
  }

  window.openUbndPhanCong = id => {
    const task = tasks.find(t => String(t.id) === String(id));
    if (!task) return;
    const canManage = isUbndLead(task) && !closed(task);
    if (!canManage && isUnitUser() && !isAssigned(task)) return;
    const list = forTask(task);
    const taken = new Set(list.map(r => r.don_vi));
    const head = `<p class="ubnd-pc-task"><b>${esc(task.doc || task.docFull || "Nhiệm vụ")}</b> · ${esc(task.conclusion || task.task || "")}</p>`;
    const listHtml = list.length ? `<ul class="ubnd-pc-list">${list.map(r => rowMarkup(task, r, canManage)).join("")}</ul>` : `<p class="ubnd-pc-empty">Chưa giao đơn vị trực thuộc.</p>`;
    const form = !canManage ? "" : `<fieldset class="ubnd-pc-form"><legend>Giao thêm đơn vị trực thuộc</legend>
      <div class="ubnd-pc-units">${units().map(u => `<label><input type="checkbox" name="don_vi" value="${esc(u.value)}"${taken.has(u.value) ? " disabled" : ""}><span>${esc(u.label)}${taken.has(u.value) ? " (đã giao)" : ""}</span></label>`).join("")}</div>
      <label>Nội dung giao<textarea name="noi_dung" class="field" rows="3" maxlength="4000" placeholder="Phần việc đơn vị trực thuộc thực hiện"></textarea></label>
      <label>Thời hạn<input name="thoi_han" type="text" inputmode="numeric" maxlength="10" placeholder="dd/mm/yyyy" class="field date-input-vi" data-inline-date></label></fieldset>`;
    const box = taskProgress.dialog(canManage ? "Phân công đơn vị trực thuộc" : "Phân công của Ủy ban nhân dân phường", head + listHtml + form, async values => {
      if (!canManage) return;
      const donVi = values.getAll("don_vi"), noiDung = String(values.get("noi_dung") || "").trim(), hanText = String(values.get("thoi_han") || "").trim();
      if (!donVi.length && !noiDung && !hanText) return;
      if (!donVi.length) throw Error("Đề nghị chọn đơn vị được giao.");
      if (!noiDung) throw Error("Đề nghị nhập nội dung giao.");
      const han = hanText ? dateInputToISO(hanText) : null;
      if (hanText && !han) throw Error("Thời hạn không hợp lệ (dd/mm/yyyy).");
      try { await taskProgress.rpc("ubnd_giao_don_vi", { p_task_id: String(task.id), p_don_vi: donVi, p_noi_dung: noiDung, p_thoi_han: han }); }
      catch (error) { throw Error(friendly(error)); }
      await reload();
      showModuleToast("Đã giao đơn vị trực thuộc", donVi.map(label).join(", "));
    }, canManage ? "Giao việc" : "Đóng");
    if (!canManage) { const cancel = box.querySelector('footer [type="button"]'); if (cancel) cancel.hidden = true; }
    box.addEventListener("click", async event => {
      const button = event.target.closest("[data-pc]");
      if (!button) return;
      const unit = button.dataset.unit, action = button.dataset.pc;
      const run = async (rpcName, args, okText) => {
        button.disabled = true;
        try { await taskProgress.rpc(rpcName, args); box.close(); await reload(); showModuleToast(okText, label(unit)); window.openUbndPhanCong(task.id); }
        catch (error) { const alert = box.querySelector('[role="alert"]'); alert.textContent = friendly(error); alert.hidden = false; button.disabled = false; }
      };
      if (action === "approve") run("ubnd_tham_dinh_don_vi", { p_task_id: String(task.id), p_don_vi: unit, p_dat: true, p_nhan_xet: null }, "Đã công nhận hoàn thành phần việc");
      if (action === "revoke") {
        if (await taskProgress.ask("Thu hồi phần việc", `Thu hồi phần việc đã giao ${label(unit)}?`, "Thu hồi")) run("ubnd_thu_hoi_don_vi", { p_task_id: String(task.id), p_don_vi: unit }, "Đã thu hồi phần việc");
      }
      if (action === "reject") {
        box.close();
        taskProgress.dialog("Trả lại phần việc", `<p>${esc(label(unit))}</p><label>Nội dung cần bổ sung<textarea name="nhan_xet" class="field" rows="3" required></textarea></label>`, async values => {
          const nhanXet = String(values.get("nhan_xet") || "").trim();
          if (!nhanXet) throw Error("Đề nghị ghi rõ nội dung cần bổ sung.");
          try { await taskProgress.rpc("ubnd_tham_dinh_don_vi", { p_task_id: String(task.id), p_don_vi: unit, p_dat: false, p_nhan_xet: nhanXet }); }
          catch (error) { throw Error(friendly(error)); }
          await reload(); showModuleToast("Đã trả lại phần việc", label(unit));
        }, "Trả lại");
      }
    });
  };

  window.openDonViDeNghiXong = id => {
    const task = tasks.find(t => String(t.id) === String(id));
    const r = task && isAssigned(task) && mine(task);
    if (!r || !["dang_thuc_hien", "tra_lai"].includes(r.trang_thai)) return;
    const returned = r.trang_thai === "tra_lai" && r.nhan_xet ? `<p class="ubnd-pc-note"><b>Nội dung cần bổ sung:</b> ${esc(r.nhan_xet)}</p>` : "";
    taskProgress.dialog("Đề nghị công nhận hoàn thành phần việc", `<p class="ubnd-pc-task"><b>Phần việc được giao:</b> ${esc(r.noi_dung)}</p>${returned}
      <label>Kết quả thực hiện<textarea name="ket_qua" class="field" rows="4" required maxlength="4000">${esc(r.trang_thai === "tra_lai" ? r.ket_qua || "" : "")}</textarea></label>
      <div class="ubnd-pc-grid"><label>Số văn bản minh chứng<input name="van_ban_so" class="field" maxlength="80" value="${esc(r.van_ban_so || "")}"></label>
      <label>Ngày văn bản<input name="van_ban_ngay" type="text" inputmode="numeric" maxlength="10" placeholder="dd/mm/yyyy" class="field date-input-vi" data-inline-date value="${esc(fmtDate(r.van_ban_ngay))}"></label></div>`, async values => {
      const ketQua = String(values.get("ket_qua") || "").trim(), ngayText = String(values.get("van_ban_ngay") || "").trim();
      if (!ketQua) throw Error("Đề nghị nhập kết quả thực hiện.");
      const ngay = ngayText ? dateInputToISO(ngayText) : null;
      if (ngayText && !ngay) throw Error("Ngày văn bản không hợp lệ (dd/mm/yyyy).");
      try { await taskProgress.rpc("don_vi_de_nghi_xong", { p_task_id: String(task.id), p_ket_qua: ketQua, p_van_ban_so: String(values.get("van_ban_so") || "").trim() || null, p_van_ban_ngay: ngay }); }
      catch (error) { throw Error(friendly(error)); }
      await reload(); showModuleToast("Đã gửi đề nghị công nhận", "Ủy ban nhân dân phường xem xét phần việc");
    }, "Gửi đề nghị");
  };

  window.ubndPhanCong = { rows: () => rows, forTask, isAssigned, isUbndLead, pending, blocksFinish, badge, unitActions, viewerActions, reload, label };
})();
