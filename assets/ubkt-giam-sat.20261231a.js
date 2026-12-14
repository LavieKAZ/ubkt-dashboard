/* Phân hệ riêng của Cơ quan Ủy ban Kiểm tra:
   - Trang "opinion": thông tin phản ánh theo quy định của Ban Thường vụ Thành ủy (Tổ công tác 1374).
   - Trang "conclusions": giám sát việc thực hiện kết luận thanh tra theo từng kiến nghị.
   Chỉ tài khoản Ủy ban Kiểm tra, Quản trị hệ thống mở được (máy chủ chặn bằng RLS, giao diện chặn bằng bảng quyền). */
(function(){
  "use strict";
  const $=id=>document.getElementById(id);
  const esc=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const NGUON={cu_tri:"Ý kiến cử tri",co_quan_dan_cu:"Giám sát của cơ quan dân cử, Mặt trận",bao_chi:"Báo chí",don_thu:"Đơn thư",truc_tiep:"Phản ánh trực tiếp",cap_tren_chuyen:"Cấp trên chuyển",khac:"Nguồn khác"};
  const TT_PA={tiep_nhan:["Mới tiếp nhận","is-gray"],dang_xac_minh:["Đang xác minh","is-blue"],da_co_ket_qua:["Đã có kết quả","is-green"],da_bao_cao:["Đã báo cáo Tổ công tác","is-green"],luu_theo_doi:["Lưu theo dõi","is-gray"]};
  const KET_LUAN={dung:"Đúng",dung_mot_phan:"Đúng một phần",khong_dung:"Không đúng"};
  const NHOM={kinh_te:"Xử lý về kinh tế",hanh_chinh:"Xử lý hành chính",trach_nhiem:"Kiểm điểm trách nhiệm",co_che:"Hoàn thiện cơ chế, chính sách",chuyen_co_quan:"Chuyển cơ quan điều tra",khac:"Kiến nghị khác"};
  const TT_KN={chua_thuc_hien:["Chưa thực hiện","is-gray"],dang_thuc_hien:["Đang thực hiện","is-blue"],hoan_thanh:["Hoàn thành","is-green"],khong_thuc_hien_duoc:["Không thực hiện được","is-red"]};
  const DONE_PA=["da_co_ket_qua","da_bao_cao","luu_theo_doi"];
  const DONE_KN=["hoan_thanh","khong_thuc_hien_duoc"];
  const state={pa:[],kl:[],kn:[],logs:{},loaded:false,loading:null,paFilter:"all",knFilter:"all",drawer:null,openKl:new Set()};

  const allowed=()=>typeof window.isFullOversightUser==="function"?window.isFullOversightUser():false;
  const client=()=>typeof getSupabaseClient==="function"?getSupabaseClient():null;
  const toast=(title,body)=>{if(typeof showModuleToast==="function")showModuleToast(title,body);};
  const today=()=>{const d=new Date(Date.now()+7*3600e3);return d.toISOString().slice(0,10);};
  const fmtDate=v=>{if(!v)return "";const [y,m,d]=String(v).slice(0,10).split("-");return d&&m&&y?`${d}/${m}/${y}`:"";};
  const fmtDateTime=v=>{if(!v)return "";const d=new Date(v);if(isNaN(d))return "";return new Intl.DateTimeFormat("vi-VN",{day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit",timeZone:"Asia/Ho_Chi_Minh"}).format(d);};
  function parseDate(text){
    const s=String(text||"").trim();if(!s)return null;
    const m=/^(\d{1,2})[\/.\-](\d{1,2})(?:[\/.\-](\d{2,4}))?$/.exec(s);if(!m)return undefined;
    let y=m[3]?Number(m[3]):Number(today().slice(0,4));if(y<100)y+=2000;
    const d=Number(m[1]),mo=Number(m[2]);const dt=new Date(Date.UTC(y,mo-1,d));
    if(dt.getUTCMonth()!==mo-1||dt.getUTCDate()!==d)return undefined;
    return `${y}-${String(mo).padStart(2,"0")}-${String(d).padStart(2,"0")}`;
  }
  const money=v=>v==null||v===""?"":Number(v).toLocaleString("vi-VN");
  const parseMoney=t=>{const s=String(t||"").replace(/[^\d]/g,"");return s?Number(s):null;};
  const overdue=(han,done)=>!!han&&!done&&han<today();
  const norm=s=>String(s||"").normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/đ/g,"d").replace(/Đ/g,"D").toLowerCase();
  const authorLabel=()=>{const p=window.currentProfile||(typeof currentProfile!=="undefined"?currentProfile:null);return (p&&p.position_title)||"Ủy ban Kiểm tra";};
  const pill=([label,cls])=>`<span class="gs-pill ${cls}">${esc(label)}</span>`;
  const options=(map,selected,empty)=>(empty?`<option value="">${esc(empty)}</option>`:"")+Object.entries(map).map(([k,v])=>`<option value="${k}"${k===selected?" selected":""}>${esc(Array.isArray(v)?v[0]:v)}</option>`).join("");
  const ICON={
    flag:'<path d="M3 3v18M3 4h13l-2 4 2 4H3"/>',
    doc:'<path d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z"/>',
    plus:'<path d="M12 5v14M5 12h14"/>',search:'<path d="m21 21-5.2-5.2M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0Z"/>',
    close:'<path d="M6 6l12 12M18 6 6 18"/>',chev:'<path d="m9 6 6 6-6 6"/>',edit:'<path d="m16.9 4.6 2.5 2.5M4 20l1-4L16 5l3 3L8 19l-4 1Z"/>'
  };
  const svg=name=>`<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[name]}</svg>`;

  /* ---------- Tải dữ liệu ---------- */
  async function load(force=false){
    if(!allowed())return;
    if(state.loading&&!force)return state.loading;
    const db=client();if(!db)return;
    state.loading=(async()=>{
      const [pa,kl,kn]=await Promise.all([
        db.from("gs_phan_anh").select("*").order("ngay_tiep_nhan",{ascending:false}),
        db.from("gs_tt_ket_luan").select("*").order("ngay",{ascending:false}),
        db.from("gs_tt_kien_nghi").select("*").order("thu_tu",{ascending:true})
      ]);
      const err=pa.error||kl.error||kn.error;
      if(err){toast("Chưa tải được dữ liệu","Vui lòng bấm Làm mới hoặc thử lại sau.");return;}
      const first=!state.loaded;state.pa=pa.data||[];state.kl=kl.data||[];state.kn=kn.data||[];state.loaded=true;state.logs={};
      if(first)state.kl.forEach(k=>{const p=klProgress(k);if(!p.total||p.done<p.total)state.openKl.add(k.id);});
      renderPa();renderKl();
    })();
    try{await state.loading;}finally{state.loading=null;}
  }
  async function loadLogs(kind,id){
    const db=client();if(!db)return [];
    const {data,error}=await db.from("gs_nhat_ky").select("*").eq("doi_tuong",kind).eq("doi_tuong_id",id).order("created_at",{ascending:false});
    if(error)return [];
    state.logs[kind+":"+id]=data||[];return state.logs[kind+":"+id];
  }

  /* ---------- Trang thông tin phản ánh ---------- */
  function paStats(){
    const rows=state.pa;
    return {
      all:rows.length,
      open:rows.filter(r=>["tiep_nhan","dang_xac_minh"].includes(r.tinh_trang)).length,
      late:rows.filter(r=>overdue(r.han_xu_ly,DONE_PA.includes(r.tinh_trang))).length,
      done:rows.filter(r=>["da_co_ket_qua","da_bao_cao"].includes(r.tinh_trang)).length,
      kept:rows.filter(r=>r.tinh_trang==="luu_theo_doi").length
    };
  }
  function paRows(){
    const q=norm($("gsPaSearch")?.value);const src=$("gsPaSource")?.value||"";const year=$("gsPaYear")?.value||"";
    return state.pa.filter(r=>{
      const f=state.paFilter;
      if(f==="open"&&!["tiep_nhan","dang_xac_minh"].includes(r.tinh_trang))return false;
      if(f==="late"&&!overdue(r.han_xu_ly,DONE_PA.includes(r.tinh_trang)))return false;
      if(f==="done"&&!["da_co_ket_qua","da_bao_cao"].includes(r.tinh_trang))return false;
      if(f==="kept"&&r.tinh_trang!=="luu_theo_doi")return false;
      if(src&&r.nguon!==src)return false;
      if(year&&String(r.ngay_tiep_nhan||"").slice(0,4)!==year)return false;
      if(q&&!norm([r.so_thu_tu,r.tieu_de,r.noi_dung,r.doi_tuong,r.don_vi_xac_minh,r.linh_vuc,r.nguon_chi_tiet].join(" ")).includes(q))return false;
      return true;
    });
  }
  const paCode=r=>`${r.so_thu_tu}/${String(r.ngay_tiep_nhan||"").slice(0,4)}`;
  function renderPa(){
    const root=$("gsPaRoot");if(!root)return;
    if(!root.dataset.ready){
      root.dataset.ready="1";
      root.innerHTML=`
        <div class="gs-card">
          <header class="gs-head">
            <div class="gs-title"><span class="gs-title-ico">${svg("flag")}</span><div><h3>Thông tin phản ánh</h3><span id="gsPaCount"></span></div></div>
            <div class="gs-head-actions">
              <button type="button" class="gs-btn" onclick="GS.reload()">Làm mới</button>
              <button type="button" class="gs-btn is-primary" onclick="GS.newPa()">${svg("plus")}Tiếp nhận thông tin</button>
            </div>
          </header>
          <div class="gs-kpis" id="gsPaKpis"></div>
          <div class="gs-tools">
            <label class="gs-search">${svg("search")}<input id="gsPaSearch" type="search" placeholder="Tìm số, nội dung, đơn vị" oninput="GS.renderPa()" aria-label="Tìm thông tin phản ánh"></label>
            <select id="gsPaSource" class="gs-select" onchange="GS.renderPa()" aria-label="Lọc theo nguồn">${options(NGUON,"","Tất cả nguồn")}</select>
            <select id="gsPaYear" class="gs-select" onchange="GS.renderPa()" aria-label="Lọc theo năm"><option value="">Tất cả các năm</option></select>
          </div>
          <div id="gsPaList" class="gs-list"></div>
        </div>`;
    }
    const st=paStats();
    $("gsPaCount").textContent=`${st.all} thông tin`;
    const kpi=(key,label,value,cls="")=>`<button type="button" class="gs-kpi ${cls}${state.paFilter===key?" active":""}" aria-pressed="${state.paFilter===key}" onclick="GS.paFilter('${key}')"><span>${label}</span><b>${value}</b></button>`;
    $("gsPaKpis").innerHTML=kpi("all","Tất cả",st.all)+kpi("open","Đang xác minh",st.open,"is-blue")+kpi("late","Quá hạn",st.late,"is-red")+kpi("done","Đã có kết quả",st.done,"is-green")+kpi("kept","Lưu theo dõi",st.kept);
    const years=[...new Set(state.pa.map(r=>String(r.ngay_tiep_nhan||"").slice(0,4)).filter(Boolean))].sort().reverse();
    const ysel=$("gsPaYear");const cur=ysel.value;ysel.innerHTML=`<option value="">Tất cả các năm</option>`+years.map(y=>`<option${y===cur?" selected":""}>${y}</option>`).join("");
    const rows=paRows();
    $("gsPaList").innerHTML=rows.length?`
      <div class="gs-table gs-pa-table" role="table" aria-label="Danh sách thông tin phản ánh">
        <div class="gs-row is-head" role="row"><span>Số</span><span>Tiếp nhận</span><span>Nội dung</span><span>Đơn vị xác minh</span><span>Hạn xử lý</span><span>Tình trạng</span></div>
        ${rows.map(r=>{const late=overdue(r.han_xu_ly,DONE_PA.includes(r.tinh_trang));return `
        <article class="gs-row${state.drawer?.id===r.id?" is-open":""}" role="row" tabindex="0" onclick="GS.openPa('${r.id}')" onkeydown="if(event.key==='Enter')GS.openPa('${r.id}')">
          <div class="gs-code" role="cell"><b>${esc(paCode(r))}</b></div>
          <div class="gs-sub" role="cell"><b>${fmtDate(r.ngay_tiep_nhan)}</b><span>${esc(NGUON[r.nguon]||"")}</span></div>
          <div class="gs-main" role="cell">${r.tieu_de?`<b>${esc(r.tieu_de)}</b>`:""}<p>${esc(r.noi_dung)}</p>${r.doi_tuong?`<span class="gs-meta">Đối tượng: ${esc(r.doi_tuong)}</span>`:""}</div>
          <div class="gs-sub" role="cell"><b>${esc(r.don_vi_xac_minh||"Chưa giao")}</b>${r.linh_vuc?`<span>${esc(r.linh_vuc)}</span>`:""}</div>
          <div class="gs-sub" role="cell"><b class="${late?"is-late":""}">${r.han_xu_ly?fmtDate(r.han_xu_ly):"—"}</b>${late?`<span class="is-late">Quá hạn</span>`:""}</div>
          <div role="cell">${pill(TT_PA[r.tinh_trang]||["",""])}${r.ket_luan?`<span class="gs-meta">Kết luận: ${esc(KET_LUAN[r.ket_luan])}</span>`:""}</div>
        </article>`;}).join("")}
      </div>`:`<div class="gs-empty"><b>${state.pa.length?"Không có thông tin phù hợp":"Chưa có thông tin phản ánh"}</b></div>`;
  }

  /* ---------- Trang kết luận thanh tra ---------- */
  function klProgress(kl){
    const items=state.kn.filter(n=>n.ket_luan_id===kl.id);
    const done=items.filter(n=>n.tinh_trang==="hoan_thanh").length;
    const late=items.filter(n=>overdue(n.han||kl.han_thuc_hien,DONE_KN.includes(n.tinh_trang))).length;
    const ask=items.reduce((s,n)=>s+(Number(n.so_tien_kien_nghi)||0),0),got=items.reduce((s,n)=>s+(Number(n.so_tien_da_thu)||0),0);
    return {items,done,late,ask,got,total:items.length};
  }
  function knMatches(n,kl,q){
    const f=state.knFilter;
    if(f==="doing"&&!["chua_thuc_hien","dang_thuc_hien"].includes(n.tinh_trang))return false;
    if(f==="done"&&n.tinh_trang!=="hoan_thanh")return false;
    if(f==="late"&&!overdue(n.han||kl.han_thuc_hien,DONE_KN.includes(n.tinh_trang)))return false;
    if(q&&!norm([kl.so_hieu,kl.trich_yeu,kl.don_vi_duoc_thanh_tra,kl.co_quan_ban_hanh,n.noi_dung,n.don_vi_thuc_hien].join(" ")).includes(q))return false;
    return true;
  }
  function renderKl(){
    const root=$("gsKlRoot");if(!root)return;
    if(!root.dataset.ready){
      root.dataset.ready="1";
      root.innerHTML=`
        <div class="gs-card">
          <header class="gs-head">
            <div class="gs-title"><span class="gs-title-ico">${svg("doc")}</span><div><h3>Kết luận thanh tra</h3><span id="gsKlCount"></span></div></div>
            <div class="gs-head-actions">
              <button type="button" class="gs-btn" onclick="GS.reload()">Làm mới</button>
              <button type="button" class="gs-btn is-primary" onclick="GS.newKl()">${svg("plus")}Thêm kết luận</button>
            </div>
          </header>
          <div class="gs-kpis is-5" id="gsKlKpis"></div>
          <div class="gs-tools is-single">
            <label class="gs-search">${svg("search")}<input id="gsKlSearch" type="search" placeholder="Tìm số hiệu, nội dung kiến nghị, đơn vị" oninput="GS.renderKl()" aria-label="Tìm kết luận, kiến nghị"></label>
          </div>
          <div id="gsKlList" class="gs-kl-list"></div>
        </div>`;
    }
    const kls=state.kl.filter(k=>k.dang_theo_doi!==false);
    const all=state.kn.filter(n=>kls.some(k=>k.id===n.ket_luan_id));
    const doneN=all.filter(n=>n.tinh_trang==="hoan_thanh").length;
    const lateN=all.filter(n=>{const k=kls.find(x=>x.id===n.ket_luan_id);return overdue(n.han||k?.han_thuc_hien,DONE_KN.includes(n.tinh_trang));}).length;
    const ask=all.reduce((s,n)=>s+(Number(n.so_tien_kien_nghi)||0),0),got=all.reduce((s,n)=>s+(Number(n.so_tien_da_thu)||0),0);
    $("gsKlCount").textContent=`${kls.length} kết luận · ${all.length} kiến nghị`;
    const kpi=(key,label,value,cls="")=>`<button type="button" class="gs-kpi ${cls}${state.knFilter===key?" active":""}" aria-pressed="${state.knFilter===key}" onclick="GS.knFilter('${key}')"><span>${label}</span><b>${value}</b></button>`;
    $("gsKlKpis").innerHTML=kpi("all","Tất cả kiến nghị",all.length)+kpi("doing","Đang thực hiện",all.filter(n=>["chua_thuc_hien","dang_thuc_hien"].includes(n.tinh_trang)).length,"is-blue")+kpi("late","Quá hạn",lateN,"is-red")+kpi("done","Hoàn thành",doneN,"is-green")
      +`<div class="gs-kpi is-money"><span>Thu hồi theo kiến nghị (đồng)</span><b>${money(got)}<small> / ${money(ask)}</small></b></div>`;
    const q=norm($("gsKlSearch")?.value);
    const blocks=kls.map(kl=>{
      const p=klProgress(kl);
      const items=p.items.filter(n=>knMatches(n,kl,q));
      const klHit=!q||norm([kl.so_hieu,kl.trich_yeu,kl.don_vi_duoc_thanh_tra,kl.co_quan_ban_hanh].join(" ")).includes(q);
      if(state.knFilter!=="all"&&!items.length)return "";
      if(q&&!klHit&&!items.length)return "";
      const shown=state.knFilter==="all"&&klHit&&q?p.items:items;
      const open=state.openKl.has(kl.id)||!!q||state.knFilter!=="all";
      const pct=p.total?Math.round(p.done*100/p.total):0;
      return `
        <section class="gs-kl${open?" is-open":""}">
          <header class="gs-kl-head" onclick="GS.toggleKl('${kl.id}')" role="button" tabindex="0" aria-expanded="${open}" onkeydown="if(event.key==='Enter')GS.toggleKl('${kl.id}')">
            <span class="gs-kl-chev">${svg("chev")}</span>
            <div class="gs-kl-main">
              <b>${esc(kl.trich_yeu)}</b>
              <span>${esc(kl.so_hieu)}${kl.ngay?` · ngày ${fmtDate(kl.ngay)}`:""}${kl.co_quan_ban_hanh?` · ${esc(kl.co_quan_ban_hanh)}`:""}</span>
              ${kl.don_vi_duoc_thanh_tra?`<span>Đơn vị được thanh tra: ${esc(kl.don_vi_duoc_thanh_tra)}</span>`:""}
            </div>
            <div class="gs-kl-side">
              <div class="gs-progress" title="Hoàn thành ${p.done}/${p.total} kiến nghị"><i style="width:${pct}%"></i></div>
              <span>${p.done}/${p.total} kiến nghị hoàn thành${p.late?` · <b class="is-late">${p.late} quá hạn</b>`:""}</span>
            </div>
            <button type="button" class="gs-icon-btn" onclick="event.stopPropagation();GS.editKl('${kl.id}')" aria-label="Sửa kết luận">${svg("edit")}</button>
          </header>
          <div class="gs-kl-body">
            ${shown.length?`<div class="gs-table gs-kn-table" role="table" aria-label="Kiến nghị">
              <div class="gs-row is-head" role="row"><span>TT</span><span>Nội dung kiến nghị</span><span>Đơn vị thực hiện</span><span>Hạn</span><span>Số tiền (đồng)</span><span>Tình trạng</span></div>
              ${shown.map(n=>{const late=overdue(n.han||kl.han_thuc_hien,DONE_KN.includes(n.tinh_trang));return `
              <article class="gs-row${state.drawer?.id===n.id?" is-open":""}" role="row" tabindex="0" onclick="GS.openKn('${n.id}')" onkeydown="if(event.key==='Enter')GS.openKn('${n.id}')">
                <div class="gs-code" role="cell"><b>${esc(n.thu_tu||"")}</b></div>
                <div class="gs-main" role="cell"><p>${esc(n.noi_dung)}</p><span class="gs-meta">${esc(NHOM[n.nhom]||"")}</span></div>
                <div class="gs-sub" role="cell"><b>${esc(n.don_vi_thuc_hien||"—")}</b></div>
                <div class="gs-sub" role="cell"><b class="${late?"is-late":""}">${fmtDate(n.han||kl.han_thuc_hien)||"—"}</b>${late?`<span class="is-late">Quá hạn</span>`:""}</div>
                <div class="gs-sub gs-money" role="cell">${n.so_tien_kien_nghi?`<b>${money(n.so_tien_da_thu||0)}</b><span>/ ${money(n.so_tien_kien_nghi)}</span>`:""}</div>
                <div role="cell">${pill(TT_KN[n.tinh_trang]||["",""])}</div>
              </article>`;}).join("")}
            </div>`:`<div class="gs-empty is-small">Chưa có kiến nghị</div>`}
            <div class="gs-kl-foot"><button type="button" class="gs-btn" onclick="GS.newKn('${kl.id}')">${svg("plus")}Thêm kiến nghị</button></div>
          </div>
        </section>`;
    }).filter(Boolean);
    $("gsKlList").innerHTML=blocks.length?blocks.join(""):`<div class="gs-empty"><b>${state.kl.length?"Không có kết luận phù hợp":"Chưa có kết luận thanh tra"}</b></div>`;
  }

  /* ---------- Khung chi tiết (dùng chung) ---------- */
  function ensureDrawer(){
    let el=$("gsDrawer");if(el)return el;
    el=document.createElement("div");el.id="gsDrawer";el.className="gs-drawer-wrap";el.hidden=true;
    el.innerHTML=`<div class="gs-drawer-backdrop" onclick="GS.close()"></div><aside class="gs-drawer" role="dialog" aria-modal="true" aria-labelledby="gsDrawerTitle"><header class="gs-drawer-head"><div><h3 id="gsDrawerTitle"></h3><div id="gsDrawerSub"></div></div><button type="button" class="gs-icon-btn" onclick="GS.close()" aria-label="Đóng">${svg("close")}</button></header><div class="gs-drawer-body" id="gsDrawerBody"></div><footer class="gs-drawer-foot" id="gsDrawerFoot"></footer></aside>`;
    document.body.appendChild(el);
    document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!el.hidden)close();});
    return el;
  }
  function openDrawer(title,sub,body,foot,ctx){
    const el=ensureDrawer();state.drawer=ctx;clearTimeout(state.hideTimer);
    $("gsDrawerTitle").textContent=title;$("gsDrawerSub").innerHTML=sub||"";$("gsDrawerBody").innerHTML=body;$("gsDrawerFoot").innerHTML=foot||"";
    el.hidden=false;requestAnimationFrame(()=>el.classList.add("is-open"));
    document.body.classList.add("gs-drawer-lock");
    setTimeout(()=>el.querySelector(".gs-drawer-body input:not([readonly]),.gs-drawer-body textarea")?.focus({preventScroll:true}),60);
  }
  function close(){
    const el=$("gsDrawer");if(!el||el.hidden)return;
    el.classList.remove("is-open");document.body.classList.remove("gs-drawer-lock");
    state.drawer=null;clearTimeout(state.hideTimer);state.hideTimer=setTimeout(()=>{if(!el.classList.contains("is-open"))el.hidden=true;},180);
    renderPa();renderKl();
  }
  const field=(label,html,span)=>`<label class="gs-field${span?" is-wide":""}"><span>${label}</span>${html}</label>`;
  const input=(id,value,attrs="")=>`<input id="${id}" class="gs-input" value="${esc(value??"")}" ${attrs}>`;
  const area=(id,value,rows=3,attrs="")=>`<textarea id="${id}" class="gs-input" rows="${rows}" ${attrs}>${esc(value??"")}</textarea>`;
  const select=(id,map,value,empty)=>`<select id="${id}" class="gs-input">${options(map,value,empty)}</select>`;
  function logsHtml(kind,id,statusMap){
    return `<section class="gs-log">
      <h4>Nhật ký tiến độ</h4>
      <div class="gs-log-form">
        <select id="gsLogStatus" class="gs-input" aria-label="Tình trạng">${options(statusMap,"","Giữ nguyên tình trạng")}</select>
        <textarea id="gsLogText" class="gs-input" rows="2" placeholder="Nội dung cập nhật, kết quả mới" aria-label="Nội dung cập nhật"></textarea>
        <button type="button" class="gs-btn is-primary" onclick="GS.addLog('${kind}','${id}')">Ghi nhật ký</button>
      </div>
      <ol class="gs-log-list" id="gsLogList"><li class="gs-log-empty">Đang tải…</li></ol>
    </section>`;
  }
  async function fillLogs(kind,id,statusMap){
    const list=await loadLogs(kind,id);const el=$("gsLogList");if(!el||state.drawer?.id!==id)return;
    el.innerHTML=list.length?list.map(l=>`<li><time>${fmtDateTime(l.created_at)}</time>${l.tinh_trang?pill(statusMap[l.tinh_trang]||[l.tinh_trang,"is-gray"]):""}<p>${esc(l.noi_dung)}</p><span>${esc(l.author_label||"")}</span></li>`).join(""):`<li class="gs-log-empty">Chưa có cập nhật</li>`;
  }

  /* Thông tin phản ánh */
  function paForm(r={}){
    return `<div class="gs-form">
      ${field("Số thứ tự trong năm",input("gsF_so",r.so_thu_tu,'inputmode="numeric" maxlength="12"'))}
      ${field("Ngày tiếp nhận",input("gsF_ngay",fmtDate(r.ngay_tiep_nhan||today()),'placeholder="dd/mm/yyyy" inputmode="numeric"'))}
      ${field("Nguồn thông tin",select("gsF_nguon",NGUON,r.nguon||"don_thu"))}
      ${field("Nơi chuyển, kênh tiếp nhận",input("gsF_nguonct",r.nguon_chi_tiet))}
      ${field("Tiêu đề",input("gsF_tieude",r.tieu_de),true)}
      ${field("Nội dung phản ánh",area("gsF_noidung",r.noi_dung,4),true)}
      ${field("Đối tượng bị phản ánh (tập thể, chức danh)",input("gsF_doituong",r.doi_tuong),true)}
      ${field("Lĩnh vực",input("gsF_linhvuc",r.linh_vuc))}
      ${field("Hướng xử lý",input("gsF_huong",r.huong_xu_ly))}
      ${field("Đơn vị xác minh",input("gsF_donvi",r.don_vi_xac_minh,'list="unitNameOptions"'))}
      ${field("Hạn xử lý",input("gsF_han",fmtDate(r.han_xu_ly),'placeholder="dd/mm/yyyy" inputmode="numeric"'))}
      ${r.id?`
      ${field("Tình trạng",select("gsF_tt",Object.fromEntries(Object.entries(TT_PA).map(([k,v])=>[k,v[0]])),r.tinh_trang))}
      ${field("Kết luận xác minh",select("gsF_kl",KET_LUAN,r.ket_luan,"Chưa kết luận"))}
      ${field("Kết quả xử lý",area("gsF_kq",r.ket_qua,3),true)}
      ${field("Hình thức xử lý",input("gsF_htxl",r.hinh_thuc_xu_ly))}
      ${field("Văn bản báo cáo kết quả",input("gsF_vbkq",r.van_ban_ket_qua))}`:""}
    </div>`;
  }
  function nextPaNo(year){
    const nums=state.pa.filter(r=>String(r.ngay_tiep_nhan||"").startsWith(year)).map(r=>parseInt(r.so_thu_tu,10)).filter(n=>!isNaN(n));
    return String((nums.length?Math.max(...nums):0)+1).padStart(2,"0");
  }
  function newPa(){
    if(!allowed())return;
    openDrawer("Tiếp nhận thông tin phản ánh","",paForm({so_thu_tu:nextPaNo(today().slice(0,4))}),
      `<button type="button" class="gs-btn" onclick="GS.close()">Hủy</button><button type="button" class="gs-btn is-primary" onclick="GS.savePa()">Lưu</button>`,{kind:"pa",id:null});
  }
  function openPa(id){
    const r=state.pa.find(x=>x.id===id);if(!r)return;
    openDrawer(`Thông tin phản ánh số ${paCode(r)}`,pill(TT_PA[r.tinh_trang]||["",""]),paForm(r)+logsHtml("phan_anh",r.id,TT_PA),
      `<button type="button" class="gs-btn" onclick="GS.close()">Đóng</button><button type="button" class="gs-btn is-primary" onclick="GS.savePa('${r.id}')">Lưu thay đổi</button>`,{kind:"pa",id:r.id});
    renderPa();fillLogs("phan_anh",r.id,TT_PA);
  }
  function readDate(id,label,required){
    const raw=$(id)?.value;const v=parseDate(raw);
    if(v===undefined||(required&&!v)){toast("Ngày chưa đúng",`${label}: nhập theo dạng ngày/tháng/năm.`);$(id)?.focus();return false;}
    return v;
  }
  async function savePa(id){
    const ngay=readDate("gsF_ngay","Ngày tiếp nhận",true);if(ngay===false)return;
    const han=readDate("gsF_han","Hạn xử lý",false);if(han===false)return;
    const val=x=>($(x)?.value||"").trim()||null;
    const row={so_thu_tu:val("gsF_so"),ngay_tiep_nhan:ngay,nguon:val("gsF_nguon"),nguon_chi_tiet:val("gsF_nguonct"),tieu_de:val("gsF_tieude"),noi_dung:val("gsF_noidung"),
      doi_tuong:val("gsF_doituong"),linh_vuc:val("gsF_linhvuc"),huong_xu_ly:val("gsF_huong"),don_vi_xac_minh:val("gsF_donvi"),han_xu_ly:han};
    if(!row.so_thu_tu||!row.noi_dung){toast("Chưa đủ thông tin","Nhập số thứ tự và nội dung phản ánh.");return;}
    if(state.pa.some(r=>r.id!==id&&String(r.so_thu_tu).trim().toLowerCase()===row.so_thu_tu.toLowerCase()&&String(r.ngay_tiep_nhan).slice(0,4)===ngay.slice(0,4))){
      toast("Trùng số thứ tự",`Số ${row.so_thu_tu}/${ngay.slice(0,4)} đã có trong danh sách.`);$("gsF_so")?.focus();return;}
    if(id){Object.assign(row,{tinh_trang:val("gsF_tt"),ket_luan:val("gsF_kl"),ket_qua:val("gsF_kq"),hinh_thuc_xu_ly:val("gsF_htxl"),van_ban_ket_qua:val("gsF_vbkq")});}
    const db=client();const before=id?state.pa.find(r=>r.id===id):null;
    const res=id?await db.from("gs_phan_anh").update(row).eq("id",id).select().single():await db.from("gs_phan_anh").insert(row).select().single();
    if(res.error){toast("Chưa lưu được","Vui lòng kiểm tra lại thông tin và thử lại.");return;}
    const saved=res.data;const prevStatus=before?.tinh_trang;
    if(id){Object.assign(before,saved);}else state.pa.unshift(saved);
    if(id&&prevStatus&&saved.tinh_trang!==prevStatus)await db.from("gs_nhat_ky").insert({doi_tuong:"phan_anh",doi_tuong_id:id,tinh_trang:saved.tinh_trang,noi_dung:"Cập nhật tình trạng.",author_label:authorLabel()});
    toast(id?"Đã lưu thay đổi":"Đã tiếp nhận thông tin",`Thông tin số ${paCode(saved)}.`);
    if(!id){await db.from("gs_nhat_ky").insert({doi_tuong:"phan_anh",doi_tuong_id:saved.id,tinh_trang:"tiep_nhan",noi_dung:"Tiếp nhận thông tin.",author_label:authorLabel()});}
    renderPa();openPa(saved.id);
  }

  /* Kết luận thanh tra */
  function klForm(k={}){
    return `<div class="gs-form">
      ${field("Số hiệu kết luận",input("gsF_sohieu",k.so_hieu),true)}
      ${field("Ngày ban hành",input("gsF_ngaykl",fmtDate(k.ngay),'placeholder="dd/mm/yyyy" inputmode="numeric"'))}
      ${field("Cơ quan ban hành",input("gsF_cq",k.co_quan_ban_hanh))}
      ${field("Trích yếu",area("gsF_trichyeu",k.trich_yeu,3),true)}
      ${field("Đơn vị được thanh tra",input("gsF_dvtt",k.don_vi_duoc_thanh_tra,'list="unitNameOptions"'))}
      ${field("Hạn hoàn thành chung",input("gsF_hankl",fmtDate(k.han_thuc_hien),'placeholder="dd/mm/yyyy" inputmode="numeric"'))}
      ${k.id?field("Theo dõi",`<select id="gsF_theodoi" class="gs-input"><option value="1"${k.dang_theo_doi!==false?" selected":""}>Đang theo dõi</option><option value="0"${k.dang_theo_doi===false?" selected":""}>Kết thúc theo dõi</option></select>`):""}
    </div>`;
  }
  function newKl(){
    if(!allowed())return;
    openDrawer("Thêm kết luận thanh tra","",klForm(),`<button type="button" class="gs-btn" onclick="GS.close()">Hủy</button><button type="button" class="gs-btn is-primary" onclick="GS.saveKl()">Lưu</button>`,{kind:"kl",id:null});
  }
  function editKl(id){
    const k=state.kl.find(x=>x.id===id);if(!k)return;
    openDrawer("Kết luận thanh tra",esc(k.so_hieu),klForm(k),`<button type="button" class="gs-btn" onclick="GS.close()">Đóng</button><button type="button" class="gs-btn is-primary" onclick="GS.saveKl('${k.id}')">Lưu thay đổi</button>`,{kind:"kl",id:k.id});
  }
  async function saveKl(id){
    const ngay=readDate("gsF_ngaykl","Ngày ban hành",false);if(ngay===false)return;
    const han=readDate("gsF_hankl","Hạn hoàn thành",false);if(han===false)return;
    const val=x=>($(x)?.value||"").trim()||null;
    const row={so_hieu:val("gsF_sohieu"),ngay,co_quan_ban_hanh:val("gsF_cq"),trich_yeu:val("gsF_trichyeu"),don_vi_duoc_thanh_tra:val("gsF_dvtt"),han_thuc_hien:han};
    if(id&&$("gsF_theodoi"))row.dang_theo_doi=$("gsF_theodoi").value==="1";
    if(!row.so_hieu||!row.trich_yeu){toast("Chưa đủ thông tin","Nhập số hiệu và trích yếu kết luận.");return;}
    const db=client();
    const res=id?await db.from("gs_tt_ket_luan").update(row).eq("id",id).select().single():await db.from("gs_tt_ket_luan").insert(row).select().single();
    if(res.error){toast("Chưa lưu được",/duplicate|tồn tại/i.test(res.error.message||"")?"Kết luận này đã có trong danh sách.":"Vui lòng kiểm tra lại thông tin và thử lại.");return;}
    if(id)Object.assign(state.kl.find(x=>x.id===id),res.data);else state.kl.unshift(res.data);
    state.openKl.add(res.data.id);
    toast(id?"Đã lưu kết luận":"Đã thêm kết luận",id?"":"Tiếp tục thêm các kiến nghị của kết luận.");
    close();if(!id)newKn(res.data.id);
  }

  /* Kiến nghị */
  function knForm(n,kl){
    return `<div class="gs-form">
      ${field("Thứ tự",input("gsF_tt_kn",n.thu_tu??"",'inputmode="numeric"'))}
      ${field("Nhóm kiến nghị",select("gsF_nhom",NHOM,n.nhom||"khac"))}
      ${field("Nội dung kiến nghị",area("gsF_noidungkn",n.noi_dung,4),true)}
      ${field("Đơn vị thực hiện",input("gsF_dvth",n.don_vi_thuc_hien??kl?.don_vi_duoc_thanh_tra,'list="unitNameOptions"'))}
      ${field("Hạn thực hiện",input("gsF_hankn",fmtDate(n.han),`placeholder="${kl?.han_thuc_hien?fmtDate(kl.han_thuc_hien):"dd/mm/yyyy"}" inputmode="numeric"`))}
      ${field("Số tiền kiến nghị thu hồi (đồng)",input("gsF_tienkn",money(n.so_tien_kien_nghi),'inputmode="numeric" oninput="GS.moneyInput(this)"'))}
      ${field("Số tiền đã thu hồi (đồng)",input("gsF_tienthu",money(n.so_tien_da_thu),'inputmode="numeric" oninput="GS.moneyInput(this)"'))}
      ${n.id?`${field("Tình trạng",select("gsF_ttkn",Object.fromEntries(Object.entries(TT_KN).map(([k,v])=>[k,v[0]])),n.tinh_trang))}
      ${field("Kết quả thực hiện",area("gsF_kqkn",n.ket_qua,3),true)}`:""}
    </div>`;
  }
  function newKn(klId){
    const kl=state.kl.find(x=>x.id===klId);if(!kl||!allowed())return;
    const next=Math.max(0,...state.kn.filter(n=>n.ket_luan_id===klId).map(n=>Number(n.thu_tu)||0))+1;
    openDrawer("Thêm kiến nghị",esc(kl.so_hieu),knForm({thu_tu:next},kl),
      `<button type="button" class="gs-btn" onclick="GS.close()">Hủy</button><button type="button" class="gs-btn" onclick="GS.saveKn(null,'${klId}',true)">Lưu và thêm tiếp</button><button type="button" class="gs-btn is-primary" onclick="GS.saveKn(null,'${klId}')">Lưu</button>`,{kind:"kn",id:null,kl:klId});
  }
  function openKn(id){
    const n=state.kn.find(x=>x.id===id);if(!n)return;const kl=state.kl.find(x=>x.id===n.ket_luan_id);
    openDrawer(`Kiến nghị ${n.thu_tu||""}`.trim(),`${pill(TT_KN[n.tinh_trang]||["",""])}<span class="gs-drawer-ref">${esc(kl?.so_hieu||"")}</span>`,knForm(n,kl)+logsHtml("kien_nghi",n.id,TT_KN),
      `<button type="button" class="gs-btn" onclick="GS.close()">Đóng</button><button type="button" class="gs-btn is-primary" onclick="GS.saveKn('${n.id}','${n.ket_luan_id}')">Lưu thay đổi</button>`,{kind:"kn",id:n.id,kl:n.ket_luan_id});
    renderKl();fillLogs("kien_nghi",n.id,TT_KN);
  }
  async function saveKn(id,klId,again){
    const han=readDate("gsF_hankn","Hạn thực hiện",false);if(han===false)return;
    const val=x=>($(x)?.value||"").trim()||null;
    const ask=parseMoney($("gsF_tienkn")?.value),got=parseMoney($("gsF_tienthu")?.value);
    const row={ket_luan_id:klId,thu_tu:Number(val("gsF_tt_kn"))||0,nhom:val("gsF_nhom")||"khac",noi_dung:val("gsF_noidungkn"),don_vi_thuc_hien:val("gsF_dvth"),han,so_tien_kien_nghi:ask,so_tien_da_thu:got};
    if(id)Object.assign(row,{tinh_trang:val("gsF_ttkn"),ket_qua:val("gsF_kqkn")});
    if(!row.noi_dung){toast("Chưa đủ thông tin","Nhập nội dung kiến nghị.");return;}
    if(ask!=null&&got!=null&&got>ask){toast("Số tiền chưa đúng","Số tiền đã thu hồi lớn hơn số tiền kiến nghị.");return;}
    const db=client();
    const res=id?await db.from("gs_tt_kien_nghi").update(row).eq("id",id).select().single():await db.from("gs_tt_kien_nghi").insert(row).select().single();
    if(res.error){toast("Chưa lưu được","Vui lòng kiểm tra lại thông tin và thử lại.");return;}
    const prevKn=id?state.kn.find(x=>x.id===id):null;const prevStatus=prevKn?.tinh_trang;
    if(id)Object.assign(prevKn,res.data);else state.kn.push(res.data);
    if(id&&prevStatus&&res.data.tinh_trang!==prevStatus)await db.from("gs_nhat_ky").insert({doi_tuong:"kien_nghi",doi_tuong_id:id,tinh_trang:res.data.tinh_trang,noi_dung:"Cập nhật tình trạng.",author_label:authorLabel()});
    state.openKl.add(klId);
    toast(id?"Đã lưu kiến nghị":"Đã thêm kiến nghị","");
    if(again){close();newKn(klId);}else if(id){openKn(id);}else{close();}
  }

  async function addLog(kind,id){
    const text=($("gsLogText")?.value||"").trim();const status=$("gsLogStatus")?.value||null;
    if(!text){toast("Chưa có nội dung","Nhập nội dung cập nhật trước khi ghi nhật ký.");$("gsLogText")?.focus();return;}
    const db=client();
    const res=await db.from("gs_nhat_ky").insert({doi_tuong:kind,doi_tuong_id:id,tinh_trang:status,noi_dung:text,author_label:authorLabel()}).select().single();
    if(res.error){toast("Chưa ghi được nhật ký","Vui lòng thử lại.");return;}
    if(status){
      const table=kind==="phan_anh"?"gs_phan_anh":"gs_tt_kien_nghi";
      const up=await db.from(table).update({tinh_trang:status}).eq("id",id).select().single();
      if(!up.error){const list=kind==="phan_anh"?state.pa:state.kn;Object.assign(list.find(x=>x.id===id)||{},up.data);}
    }
    toast("Đã ghi nhật ký","");
    if(kind==="phan_anh")openPa(id);else openKn(id);
  }

  function moneyInput(el){const n=parseMoney(el.value);el.value=n==null?"":money(n);}

  /* ---------- Gắn vào điều hướng ---------- */
  function onPage(page){
    if(page!=="opinion"&&page!=="conclusions")return;
    if(!allowed())return;
    if(page==="opinion")renderPa();else renderKl();
    load();
  }
  function install(){
    if(typeof window.switchPage!=="function"&&typeof switchPage!=="function")return setTimeout(install,200);
    const base=window.switchPage||switchPage;
    const wrapped=function(page,...rest){const r=base.call(this,page,...rest);const shown=document.querySelector("#appScreen section.page:not(.hidden)")?.id?.replace("page-","");onPage(shown||page);return r;};
    window.switchPage=wrapped;try{switchPage=wrapped;}catch{}
    const shown=document.querySelector("#appScreen section.page:not(.hidden)")?.id?.replace("page-","");if(shown)onPage(shown);
  }
  window.GS={reload:()=>load(true),renderPa,renderKl,paFilter:f=>{state.paFilter=f;renderPa();},knFilter:f=>{state.knFilter=f;renderKl();},
    newPa,openPa,savePa,newKl,editKl,saveKl,newKn,openKn,saveKn,addLog,close,moneyInput,
    toggleKl:id=>{state.openKl.has(id)?state.openKl.delete(id):state.openKl.add(id);renderKl();},_state:state};
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",()=>setTimeout(install,0));else setTimeout(install,0);
})();
