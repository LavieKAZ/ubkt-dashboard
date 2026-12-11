// Theo dõi thực hiện Nghị quyết: danh mục, nội dung, đơn vị chủ trì/phối hợp, báo cáo hằng tháng có minh chứng.
// Dữ liệu và quy tắc nằm trên cơ sở dữ liệu (nq_documents, nq_items, nq_reports và các hàm nq_*).
(function nghiQuyetModule(){
  const UNITS=[
    ["Ban Xây dựng Đảng","Ban Xây dựng Đảng"],["BCHQS","Ban Chỉ huy Quân sự phường"],
    ["Đảng uỷ - BCH Công an phường","Đảng ủy - BCH Công an phường"],["HĐND","Hội đồng nhân dân phường"],
    ["MTTQ","Ủy ban MTTQ Việt Nam phường"],["UBKT","Ủy ban Kiểm tra Đảng ủy"],
    ["UBND Phường","Ủy ban nhân dân phường"],["VPĐU","Văn phòng Đảng ủy"]
  ];
  const STATUS={chua_thuc_hien:"Chưa thực hiện",dang_thuc_hien:"Đang thực hiện",hoan_thanh:"Hoàn thành",kho_khan:"Có khó khăn, vướng mắc"};
  const MAX_FILE=10*1024*1024;
  const state={docs:[],items:[],reports:[],ky:"",loaded:false,loading:false,query:"",filter:"",unit:"",openDoc:"",saving:false};

  const $=id=>document.getElementById(id);
  const esc=value=>String(value??"").replace(/[&<>'"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;","'":"&#39;",'"':"&quot;"}[c]));
  const fold=value=>String(value||"").normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/đ/g,"d").replace(/Đ/g,"D").toLowerCase();
  const client=()=>typeof getSupabaseClient==="function"?getSupabaseClient():null;
  const profile=()=>typeof currentProfile!=="undefined"?currentProfile:null;
  const isUnit=()=>typeof isUnitUser==="function"&&isUnitUser();
  const myUnit=()=>isUnit()?canonicalUnit(profile()?.unit_name):"";
  const toast=(title,body="")=>typeof showModuleToast==="function"&&showModuleToast(title,body);
  const unitLabel=value=>(UNITS.find(([key])=>key===value)||[value,value||"—"])[1];
  function canonicalUnit(value){
    const text=fold(value).replace(/\s+/g," ").trim();
    const hit=UNITS.find(([key,label])=>fold(key)===text||fold(label)===text);
    if(hit)return hit[0];
    const rules=[[/mttq|mat tran/,"MTTQ"],[/hoi dong nhan dan|hdnd/,"HĐND"],[/cong an/,"Đảng uỷ - BCH Công an phường"],[/quan su|bchqs/,"BCHQS"],
      [/van phong dang uy|vpdu/,"VPĐU"],[/uy ban kiem tra|ubkt/,"UBKT"],[/ubnd|uy ban nhan dan/,"UBND Phường"],[/xay dung dang|xdd|xd dang/,"Ban Xây dựng Đảng"]];
    const rule=rules.find(([pattern])=>pattern.test(text));
    return rule?rule[1]:String(value||"").trim();
  }
  function vnNow(){return new Date(new Date().toLocaleString("en-US",{timeZone:"Asia/Ho_Chi_Minh"}));}
  function monthKey(date){return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}`;}
  function shiftMonth(key,delta){const [y,m]=key.split("-").map(Number);return monthKey(new Date(y,m-1+delta,1));}
  const currentKy=()=>monthKey(vnNow());
  const kyLabel=key=>{const [y,m]=String(key).split("-");return y&&m?`Tháng ${m}/${y}`:"—";};
  const fmtDate=value=>{if(!value)return"";const d=new Date(value);return Number.isNaN(d.getTime())?"":d.toLocaleDateString("vi-VN",{day:"2-digit",month:"2-digit",year:"numeric",timeZone:"Asia/Ho_Chi_Minh"});};
  function reportableKys(){
    const now=currentKy();
    return vnNow().getDate()<=10?[now,shiftMonth(now,-1)]:[now];
  }

  // ---- Dữ liệu ----
  async function load(force=false){
    const supabase=client();if(!supabase||state.loading)return;
    if(state.loaded&&!force){render();return;}
    state.loading=true;render();
    try{
      const since=shiftMonth(currentKy(),-13);
      const [docs,items,reports]=await Promise.all([
        supabase.from("nq_documents").select("*").order("thu_tu",{ascending:true}),
        supabase.from("nq_items").select("*").order("thu_tu",{ascending:true}),
        supabase.from("nq_reports").select("*").gte("ky",since).order("created_at",{ascending:false})
      ]);
      const error=docs.error||items.error||reports.error;if(error)throw error;
      state.docs=docs.data||[];state.items=items.data||[];state.reports=reports.data||[];
      state.ky||=currentKy();state.loaded=true;
    }catch(error){toast("Chưa tải được dữ liệu Nghị quyết",error.message||"");}
    finally{state.loading=false;render();}
  }
  const docItems=docId=>state.items.filter(item=>item.document_id===docId&&(item.dang_theo_doi!==false||!isUnit()));
  const activeDocs=()=>state.docs.filter(doc=>doc.dang_theo_doi!==false);
  const activeItems=()=>state.items.filter(item=>item.dang_theo_doi!==false&&activeDocs().some(doc=>doc.id===item.document_id));
  function reportsOf(itemId,ky=state.ky,unit){
    return state.reports.filter(r=>r.item_id===itemId&&r.ky===ky&&(unit===undefined||r.don_vi===unit||(unit===null&&!r.don_vi)));
  }
  // Báo cáo của đơn vị chủ trì trong kỳ (bản mới nhất). Bản lấy từ Google Sheets dùng khi chưa có báo cáo trên hệ thống.
  function leadReport(item,ky=state.ky){
    const own=state.reports.filter(r=>r.item_id===item.id&&r.ky===ky&&r.vai_tro!=="phoi_hop"&&(r.nguon==="google_sheets"||r.don_vi===item.don_vi_chu_tri));
    return own.find(r=>r.nguon==="he_thong")||own[0]||null;
  }
  function itemState(item,ky=state.ky){
    if(!item.don_vi_chu_tri)return "unassigned";
    const report=leadReport(item,ky);
    if(!report)return "missing";
    if(report.danh_gia==="tra_lai")return "returned";
    return report.trang_thai==="hoan_thanh"?"done":"reported";
  }
  function unitRole(item,unit=myUnit()){
    if(!unit)return"";
    if(item.don_vi_chu_tri===unit)return"chu_tri";
    if((item.don_vi_phoi_hop||[]).includes(unit))return"phoi_hop";
    return"";
  }
  const CTR_LOAI={chuong_trinh_hanh_dong:"Chương trình hành động",ke_hoach_thuc_hien:"Kế hoạch thực hiện"};
  const docKey=id=>String(id).replace(/[^A-Za-z0-9]+/g,"-");
  const todayISO=()=>{const d=vnNow();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;};
  // Ngày nhập theo dd/mm/yyyy (thống nhất với Tab Nhiệm vụ), lưu yyyy-mm-dd.
  function parseVnDate(value){
    const m=String(value||"").trim().match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/);if(!m)return"";
    const [d,mo,y]=[Number(m[1]),Number(m[2]),Number(m[3])];const date=new Date(y,mo-1,d);
    return date.getFullYear()===y&&date.getMonth()===mo-1&&date.getDate()===d?`${y}-${String(mo).padStart(2,"0")}-${String(d).padStart(2,"0")}`:"";
  }
  const dateInput=(name,value)=>`<input name="${name}" inputmode="numeric" placeholder="dd/mm/yyyy" autocomplete="off" value="${esc(fmtISO(value))}">`;
  function dateValue(form,name,label,required){
    const raw=val(form,name);
    if(!raw){if(required){form.elements[name].focus();throw Error(`Chưa nhập ${label}.`);}return null;}
    const iso=parseVnDate(raw);if(!iso){form.elements[name].focus();throw Error(`${label[0].toUpperCase()+label.slice(1)} không hợp lệ.`);}
    return iso;
  }
  const fmtISO=value=>{const m=String(value||"").match(/^(\d{4})-(\d{2})-(\d{2})/);return m?`${m[3]}/${m[2]}/${m[1]}`:"";};
  function ctrState(doc){
    if(doc.ctr_so_hieu)return"issued";
    if(!doc.ctr_don_vi)return"none";
    return doc.ctr_han&&String(doc.ctr_han).slice(0,10)<todayISO()?"overdue":"pending";
  }
  function ctrText(doc){
    const st=ctrState(doc);
    if(st==="issued")return `${CTR_LOAI[doc.ctr_loai]||"Văn bản"} số ${doc.ctr_so_hieu}${doc.ctr_ngay?` ngày ${fmtISO(doc.ctr_ngay)}`:""}`;
    if(st==="none")return "Chưa giao đơn vị xây dựng chương trình, kế hoạch";
    return `${unitLabel(doc.ctr_don_vi)} chủ trì xây dựng${doc.ctr_han?` · hạn ${fmtISO(doc.ctr_han)}`:""}`;
  }
  function ctrBadge(doc){
    const st=ctrState(doc);
    const cls={issued:"is-done",overdue:"is-returned",pending:"is-missing",none:"is-idle"}[st];
    const label={issued:"Đã ban hành",overdue:"Quá hạn ban hành",pending:"Chưa ban hành",none:"Chưa giao"}[st];
    return `<span class="nq-chip ${cls}">${label}</span>`;
  }
  function ctrBlock(doc,{withAction=false}={}){
    const evidence=doc.ctr_minh_chung_path?`<button type="button" class="nq-link" data-action="ctr-evidence" data-doc="${esc(doc.id)}">${esc(doc.ctr_minh_chung_ten||"Tệp văn bản")}</button>`:"";
    return `<div class="nq-ctr nq-ctr-${ctrState(doc)}"><div class="nq-ctr-main"><span class="nq-ctr-title">Chương trình hành động, kế hoạch thực hiện của Đảng ủy phường</span>
      <span class="nq-ctr-line">${ctrBadge(doc)} ${esc(ctrText(doc))}</span>
      ${doc.ctr_so_hieu&&doc.ctr_trich_yeu?`<span class="nq-ctr-sub">${esc(doc.ctr_trich_yeu)}</span>`:""}
      ${doc.ctr_so_hieu&&doc.ctr_don_vi?`<span class="nq-ctr-sub">Đơn vị chủ trì xây dựng: ${esc(unitLabel(doc.ctr_don_vi))}</span>`:""}${evidence}</div>
      ${withAction?`<button type="button" class="btn ${doc.ctr_so_hieu?"btn-ghost":"btn-primary"} nq-report-button" data-action="ctr-report" data-doc="${esc(doc.id)}">${doc.ctr_so_hieu?"Cập nhật":"Báo cáo ban hành"}</button>`:""}</div>`;
  }
  function myReport(item,ky=state.ky){return state.reports.find(r=>r.item_id===item.id&&r.ky===ky&&r.don_vi===myUnit()&&r.nguon==="he_thong")||null;}

  // ---- Giao diện chung ----
  function chip(status){
    const cls={hoan_thanh:"is-done",dang_thuc_hien:"is-doing",kho_khan:"is-blocked",chua_thuc_hien:"is-idle"}[status]||"is-idle";
    return `<span class="nq-chip ${cls}">${esc(STATUS[status]||"Chưa báo cáo")}</span>`;
  }
  const STATE_CHIP={unassigned:'<span class="nq-chip is-idle">Chưa giao đơn vị</span>',missing:'<span class="nq-chip is-missing">Chưa báo cáo</span>',returned:'<span class="nq-chip is-returned">Trả lại</span>'};
  function kySelect(id,options,selected){
    return `<select id="${id}" class="nq-select" aria-label="Kỳ báo cáo">${options.map(key=>`<option value="${key}" ${key===selected?"selected":""}>${kyLabel(key)}</option>`).join("")}</select>`;
  }
  function kyOptions(){
    const now=currentKy(),list=[];
    for(let i=0;i<13;i++)list.push(shiftMonth(now,-i));
    state.reports.forEach(r=>{if(!list.includes(r.ky))list.push(r.ky);});
    return list.sort().reverse();
  }
  function evidenceLink(report){
    if(!report?.minh_chung_path)return"";
    return `<button type="button" class="nq-link" data-report="${esc(report.id)}" data-action="evidence">${esc(report.minh_chung_ten||"Tệp minh chứng")}</button>`;
  }
  function reportBlock(report,{withAuthor=true}={}){
    if(!report)return"";
    const meta=[report.nguon==="google_sheets"?"Chuyển từ Google Sheets":report.author_name,fmtDate(report.created_at)].filter(Boolean).join(" · ");
    return `<div class="nq-report">${chip(report.trang_thai)}<p>${esc(report.ket_qua)}</p>
      ${report.van_ban?`<div class="nq-doc-ref"><b>Văn bản:</b> ${esc(report.van_ban)}</div>`:""}${evidenceLink(report)}
      ${withAuthor&&meta?`<small>${esc(meta)}</small>`:""}
      ${report.danh_gia==="tra_lai"?`<div class="nq-return"><b>Trả lại ngày ${esc(fmtDate(report.danh_gia_luc))}:</b> ${esc(report.danh_gia_ghi_chu||"")}</div>`:""}
      ${report.danh_gia==="da_xem"?'<small class="nq-seen">Đã xem</small>':""}</div>`;
  }
  function kpi(label,value,filter){
    const pressed=filter&&state.filter===filter;
    return filter?`<button type="button" class="nq-kpi" data-filter="${filter}" aria-pressed="${pressed}"><span>${label}</span><b>${value}</b></button>`
      :`<div class="nq-kpi"><span>${label}</span><b>${value}</b></div>`;
  }

  function render(){
    const page=$("page-resolutions");if(!page)return;
    if(!state.loaded){page.innerHTML=`<div class="nq-empty">${state.loading?"Đang tải dữ liệu…":""}</div>`;return;}
    page.innerHTML=isUnit()?renderUnit():renderAdmin();
    bindPage(page);paintBadge();
    if(state.openDoc&&!isUnit()&&$("nqDocDialog")?.open)renderDocDialog();
  }

  // ---- VPĐU, UBKT ----
  function renderAdmin(){
    const docs=activeDocs(),items=activeItems();
    const counts={unassigned:0,missing:0,returned:0,done:0,reported:0};
    items.forEach(item=>counts[itemState(item)]++);
    const ctrPending=docs.filter(doc=>ctrState(doc)!=="issued").length;
    if(!state.docs.length){
      return `${hero(false)}<div class="nq-empty"><b>Chưa có danh mục Nghị quyết trên hệ thống</b>
        <p>Chuyển danh mục, nội dung và kết quả đang theo dõi trên Google Sheets vào hệ thống, hoặc thêm từng Nghị quyết.</p>
        <div class="nq-empty-actions"><button type="button" class="btn btn-primary" data-action="import">Chuyển dữ liệu từ Google Sheets</button><button type="button" class="btn btn-ghost" data-action="new-doc">Thêm Nghị quyết</button></div></div>`;
    }
    const units=new Map();
    const blank=()=>({lead:0,partner:0,reported:0,missing:0,returned:0,ctr:0});
    docs.forEach(doc=>{if(doc.ctr_don_vi&&ctrState(doc)!=="issued"){const row=units.get(doc.ctr_don_vi)||blank();row.ctr++;units.set(doc.ctr_don_vi,row);}});
    items.forEach(item=>{
      if(item.don_vi_chu_tri){const row=units.get(item.don_vi_chu_tri)||blank();row.lead++;
        const s=itemState(item);if(s==="missing")row.missing++;else if(s==="returned")row.returned++;else row.reported++;units.set(item.don_vi_chu_tri,row);}
      (item.don_vi_phoi_hop||[]).forEach(unit=>{const row=units.get(unit)||blank();row.partner++;units.set(unit,row);});
    });
    const query=fold(state.query);
    const matchItem=item=>{
      const s=itemState(item);
      if(state.filter==="unassigned"&&s!=="unassigned")return false;
      if(state.filter==="missing"&&s!=="missing")return false;
      if(state.filter==="returned"&&s!=="returned")return false;
      if(state.filter==="done"&&s!=="done")return false;
      if(state.filter==="reported"&&!["reported","done"].includes(s))return false;
      if(state.unit&&item.don_vi_chu_tri!==state.unit&&!(item.don_vi_phoi_hop||[]).includes(state.unit))return false;
      return true;
    };
    const cards=docs.map(doc=>{
      const list=docItems(doc.id).filter(item=>item.dang_theo_doi!==false);
      const shown=list.filter(matchItem);
      if(state.filter==="ctr"){if(ctrState(doc)==="issued")return"";}
      else if((state.filter||state.unit)&&!shown.length&&!(state.unit&&doc.ctr_don_vi===state.unit))return"";
      if(query&&!fold(`${doc.so_hieu} ${doc.ten} ${doc.ten_ngan||""} ${doc.van_ban_trien_khai||""} ${list.map(i=>i.noi_dung).join(" ")}`).includes(query))return"";
      const reported=list.filter(item=>["reported","done"].includes(itemState(item))).length;
      const percent=list.length?Math.round(reported/list.length*100):0;
      const missing=list.filter(item=>itemState(item)==="missing").length,returned=list.filter(item=>itemState(item)==="returned").length,unassigned=list.filter(item=>!item.don_vi_chu_tri).length;
      const flags=[missing&&`${missing} chưa báo cáo`,returned&&`${returned} trả lại`,unassigned&&`${unassigned} chưa giao đơn vị`].filter(Boolean).join(" · ");
      return `<button type="button" class="nq-card" data-doc="${esc(doc.id)}">
        <span class="nq-card-code">${esc(doc.so_hieu)}</span><h4>${esc(doc.ten_ngan||doc.ten)}</h4>
        ${doc.van_ban_trien_khai?`<p class="nq-card-sub">${esc(doc.van_ban_trien_khai)}</p>`:""}
        <span class="nq-card-ctr">${ctrBadge(doc)}<span>${esc(ctrText(doc))}</span></span>
        <span class="nq-progress" aria-hidden="true"><i style="width:${percent}%"></i></span>
        <span class="nq-card-foot"><span>${reported}/${list.length} nội dung đã báo cáo</span><span class="${flags?"is-warn":""}">${esc(flags||"Đủ báo cáo")}</span></span></button>`;
    }).join("");
    const unitRows=[...units.entries()].sort((a,b)=>a[0].localeCompare(b[0],"vi")).map(([unit,row])=>`<tr class="${state.unit===unit?"is-active":""}" data-unit="${esc(unit)}" tabindex="0">
      <th scope="row">${esc(unitLabel(unit))}</th><td>${row.lead}</td><td>${row.partner}</td><td>${row.reported}</td>
      <td class="${row.missing?"is-warn":""}">${row.missing}</td><td class="${row.returned?"is-warn":""}">${row.returned}</td><td class="${row.ctr?"is-warn":""}">${row.ctr}</td></tr>`).join("");
    return `${hero(true)}
      <div class="nq-kpis">${kpi("Nghị quyết theo dõi",docs.length)}${kpi("Nội dung thực hiện",items.length)}
        ${kpi("Đã báo cáo",counts.reported+counts.done,"reported")}${kpi("Hoàn thành",counts.done,"done")}
        ${kpi("Chưa báo cáo",counts.missing,"missing")}${kpi("Trả lại",counts.returned,"returned")}${kpi("Chưa giao đơn vị",counts.unassigned,"unassigned")}${kpi("Chương trình, kế hoạch chưa ban hành",ctrPending,"ctr")}</div>
      ${unitRows?`<section class="nq-panel"><header><h4>Tình hình báo cáo của đơn vị · ${kyLabel(state.ky)}</h4>
        <button type="button" class="btn btn-ghost" data-action="remind">Nhắc đơn vị báo cáo</button></header>
        <div class="nq-table-wrap"><table class="nq-units"><thead><tr><th>Đơn vị</th><th>Chủ trì</th><th>Phối hợp</th><th>Đã báo cáo</th><th>Chưa báo cáo</th><th>Trả lại</th><th>Chương trình, kế hoạch chưa ban hành</th></tr></thead><tbody>${unitRows}</tbody></table></div></section>`:""}
      <div class="nq-toolbar"><label class="nq-search"><input type="search" id="nqSearch" placeholder="Tìm số hiệu, tên Nghị quyết hoặc nội dung" value="${esc(state.query)}"></label>
        ${state.filter||state.unit?`<button type="button" class="btn btn-ghost" data-action="clear-filter">Bỏ lọc${state.unit?": "+esc(unitLabel(state.unit)):""}</button>`:""}</div>
      <div class="nq-grid">${cards||'<div class="nq-empty"><b>Không có Nghị quyết phù hợp.</b></div>'}</div>`;
  }
  function hero(admin){
    return `<header class="nq-hero"><div><span class="nq-eyebrow">Theo dõi chương trình hành động</span>
      <h3>Theo dõi thực hiện Nghị quyết</h3></div>
      <div class="nq-actions">${kySelect("nqKy",kyOptions(),state.ky)}
      ${admin?'<button type="button" class="btn btn-ghost" data-action="import">Chuyển lại từ Google Sheets</button><button type="button" class="btn btn-primary" data-action="new-doc">Thêm Nghị quyết</button>':""}</div></header>`;
  }

  function renderDocDialog(){
    const doc=state.docs.find(d=>d.id===state.openDoc);if(!doc){closeDialog("nqDocDialog");return;}
    const items=docItems(doc.id);
    const rows=items.map(item=>{
      const s=itemState(item),lead=leadReport(item);
      const partners=state.reports.filter(r=>r.item_id===item.id&&r.ky===state.ky&&r.vai_tro==="phoi_hop");
      const latestPartner=new Map();partners.forEach(r=>{if(!latestPartner.has(r.don_vi))latestPartner.set(r.don_vi,r);});
      const actions=[
        `<button type="button" class="nq-link" data-action="edit-item" data-item="${esc(item.id)}">${item.don_vi_chu_tri?"Sửa, giao đơn vị":"Giao đơn vị"}</button>`,
        item.don_vi_chu_tri?`<button type="button" class="nq-link" data-action="report" data-item="${esc(item.id)}">Nhập thay</button>`:"",
        lead&&lead.nguon==="he_thong"&&!lead.danh_gia?`<button type="button" class="nq-link" data-action="seen" data-report="${esc(lead.id)}">Đã xem</button>`:"",
        lead&&lead.nguon==="he_thong"&&lead.danh_gia!=="tra_lai"?`<button type="button" class="nq-link is-danger" data-action="return" data-report="${esc(lead.id)}">Trả lại</button>`:"",
        `<button type="button" class="nq-link" data-action="history" data-item="${esc(item.id)}">Lịch sử</button>`
      ].join("");
      return `<tr class="${item.dang_theo_doi===false?"is-off":""}" id="nq-row-${esc(item.id)}"><td class="nq-code">${esc(item.id)}</td>
        <td>${esc(item.noi_dung)}${item.dang_theo_doi===false?'<small class="nq-seen">Ngừng theo dõi</small>':""}</td>
        <td><b>${esc(item.don_vi_chu_tri?unitLabel(item.don_vi_chu_tri):"Chưa giao")}</b>${(item.don_vi_phoi_hop||[]).length?`<small>Phối hợp: ${esc(item.don_vi_phoi_hop.map(unitLabel).join("; "))}</small>`:""}</td>
        <td>${lead?reportBlock(lead):STATE_CHIP[s]||""}
          ${[...latestPartner.values()].map(r=>`<div class="nq-partner"><b>Ý kiến phối hợp – ${esc(unitLabel(r.don_vi))}:</b> ${esc(r.ket_qua)}${evidenceLink(r)}</div>`).join("")}</td>
        <td class="nq-row-actions">${actions}</td></tr>`;
    }).join("");
    const body=`<div class="nq-dialog-head"><div><span class="nq-card-code">${esc(doc.so_hieu)}</span><h3>${esc(doc.ten)}</h3>
        ${doc.van_ban_trien_khai?`<p><b>Văn bản triển khai của cấp trên:</b> ${esc(doc.van_ban_trien_khai)}</p>`:""}</div>
        <button type="button" class="nq-close" data-action="close" aria-label="Đóng">×</button></div>
      <div class="nq-dialog-ctr">${ctrBlock(doc,{withAction:!!doc.ctr_don_vi})}</div>
      <div class="nq-dialog-tools"><button type="button" class="btn btn-ghost" data-action="edit-doc" data-doc="${esc(doc.id)}">Sửa Nghị quyết</button>
        <button type="button" class="btn btn-ghost" data-action="assign-all" data-doc="${esc(doc.id)}">Giao đơn vị cho nội dung chưa giao</button>
        <button type="button" class="btn btn-primary" data-action="new-item" data-doc="${esc(doc.id)}">Thêm nội dung</button></div>
      <div class="nq-table-wrap is-dialog"><table class="nq-table"><thead><tr><th>Mã</th><th>Nội dung thực hiện</th><th>Đơn vị</th><th>Kết quả ${esc(kyLabel(state.ky).toLowerCase())}</th><th>Thao tác</th></tr></thead>
      <tbody>${rows||'<tr><td colspan="5" class="nq-empty-cell">Chưa có nội dung.</td></tr>'}</tbody></table></div>`;
    const dialog=ensureDialog("nqDocDialog","nq-dialog is-wide");
    const scroll=dialog.querySelector(".nq-table-wrap")?.scrollTop||0;
    dialog.innerHTML=body;bindDialog(dialog);
    const wrap=dialog.querySelector(".nq-table-wrap");if(wrap)wrap.scrollTop=scroll;
    if(!dialog.open)dialog.showModal();
  }

  // ---- Đơn vị ----
  function unitSummary(ky=state.ky){
    const unit=myUnit();
    const mine=activeItems().filter(item=>unitRole(item));
    const status=item=>{const r=myReport(item,ky);return !r?"missing":r.danh_gia==="tra_lai"?"returned":"reported";};
    const ctr=activeDocs().filter(doc=>doc.ctr_don_vi&&doc.ctr_don_vi===unit);
    return {unit,mine,status,ctr,
      missing:mine.filter(i=>status(i)==="missing").length,returned:mine.filter(i=>status(i)==="returned").length,
      reported:mine.filter(i=>status(i)==="reported").length,ctrPending:ctr.filter(d=>!d.ctr_so_hieu).length};
  }
  function renderUnit(){
    const sum=unitSummary();
    const editable=reportableKys().includes(state.ky);
    const show=item=>!state.filter||(state.filter==="ctr"?false:sum.status(item)===state.filter);
    const groups=activeDocs().map(doc=>{
      const list=sum.mine.filter(item=>item.document_id===doc.id);
      const ctrMine=sum.ctr.includes(doc);
      const ctrShown=ctrMine&&(!state.filter||(state.filter==="ctr"&&!doc.ctr_so_hieu));
      const shown=list.filter(show);
      if(!shown.length&&!ctrShown)return"";
      return `<section class="nq-unit-doc"><header><span class="nq-card-code">${esc(doc.so_hieu)}</span><h4>${esc(doc.ten_ngan||doc.ten)}</h4>
        ${doc.van_ban_trien_khai?`<p>${esc(doc.van_ban_trien_khai)}</p>`:""}</header>
        ${ctrShown?ctrBlock(doc,{withAction:true}):""}
        ${shown.map(item=>{
          const role=unitRole(item),report=myReport(item),st=sum.status(item);
          const label=st==="missing"?"Báo cáo":st==="returned"?"Báo cáo lại":"Bổ sung";
          const partners=role==="chu_tri"?latestPartners(item):[];
          const lead=role==="phoi_hop"?leadReport(item):null;
          return `<article class="nq-unit-item ${st==="returned"?"is-returned":""}" id="nq-item-${esc(item.id)}">
            <div class="nq-unit-main"><div class="nq-unit-tags"><span class="nq-code">${esc(item.id)}</span><span class="nq-role ${role==="chu_tri"?"is-lead":""}">${role==="chu_tri"?"Chủ trì":"Phối hợp"}</span>
              ${report?`<span class="nq-sent">Đã gửi ${esc(fmtDate(report.created_at))}</span>`:""}</div>
            <p>${esc(item.noi_dung)}</p>${report?reportBlock(report,{withAuthor:false}):'<span class="nq-chip is-missing">Chưa báo cáo</span>'}
            ${partners.map(r=>`<div class="nq-partner"><b>Ý kiến phối hợp – ${esc(unitLabel(r.don_vi))}:</b> ${esc(r.ket_qua)}${evidenceLink(r)}</div>`).join("")}
            ${lead&&lead.nguon==="he_thong"?`<div class="nq-partner"><b>Báo cáo của đơn vị chủ trì – ${esc(unitLabel(item.don_vi_chu_tri))}:</b> ${esc(lead.ket_qua)}</div>`:""}</div>
            ${editable?`<button type="button" class="btn ${st==="reported"?"btn-ghost":"btn-primary"} nq-report-button" data-action="report" data-item="${esc(item.id)}">${label}</button>`:""}</article>`;
        }).join("")}</section>`;
    }).join("");
    const empty=sum.mine.length||sum.ctr.length?'<div class="nq-empty"><b>Không có nội dung phù hợp.</b></div>':'<div class="nq-empty"><b>Đơn vị chưa được giao nội dung Nghị quyết.</b></div>';
    return `<header class="nq-hero"><div><span class="nq-eyebrow">${esc(unitLabel(sum.unit))}</span><h3>Nghị quyết đơn vị thực hiện</h3></div>
      <div class="nq-actions">${kySelect("nqKy",kyOptions().filter(k=>k<=currentKy()),state.ky)}</div></header>
      <div class="nq-kpis is-unit">${kpi("Nội dung được giao",sum.mine.length)}${kpi("Đã báo cáo",sum.reported)}
        ${kpi("Chưa báo cáo",sum.missing,"missing")}${kpi("Bị trả lại",sum.returned,"returned")}
        ${sum.ctr.length?kpi("Chương trình, kế hoạch chưa ban hành",sum.ctrPending,"ctr"):""}</div>
      ${state.filter?`<div class="nq-toolbar"><button type="button" class="btn btn-ghost" data-action="clear-filter">Xem tất cả nội dung</button></div>`:""}
      ${groups||empty}`;
  }
  function latestPartners(item,ky=state.ky){
    const map=new Map();
    state.reports.filter(r=>r.item_id===item.id&&r.ky===ky&&r.vai_tro==="phoi_hop").forEach(r=>{if(!map.has(r.don_vi))map.set(r.don_vi,r);});
    return [...map.values()];
  }
  // Số việc đơn vị còn phải báo cáo trong tháng (hiện trên thanh điều hướng).
  function paintBadge(){
    const nav=document.querySelector('.nav-item[data-page="resolutions"]');if(!nav)return;
    let badge=nav.querySelector(".nq-nav-badge");
    if(!badge){badge=document.createElement("span");badge.className="pm-nav-count nq-nav-badge";nav.append(badge);}
    let n=0;
    if(state.loaded&&isUnit()){const sum=unitSummary(currentKy());n=sum.missing+sum.returned+sum.ctrPending;}
    badge.textContent=String(n);badge.hidden=!n;
    nav.title=n?`Theo dõi Nghị quyết – còn ${n} việc cần báo cáo`:"Theo dõi Nghị quyết";
  }

  // ---- Hộp thoại ----
  function ensureDialog(id,cls="nq-dialog"){
    let dialog=$(id);
    if(!dialog){dialog=document.createElement("dialog");dialog.id=id;dialog.className=cls;document.body.append(dialog);
      dialog.addEventListener("click",event=>{if(event.target===dialog)closeDialog(id);});
      dialog.addEventListener("close",()=>{if(id==="nqDocDialog")state.openDoc="";});}
    return dialog;
  }
  function closeDialog(id){if(id==="nqDocDialog")state.openDoc="";const dialog=$(id);if(dialog?.open)dialog.close();}
  function formDialog(id,title,fields,submitLabel,onSubmit){
    const dialog=ensureDialog(id,"nq-dialog is-form");
    dialog.innerHTML=`<form class="nq-form" novalidate><div class="nq-dialog-head"><h3>${esc(title)}</h3><button type="button" class="nq-close" data-close aria-label="Đóng">×</button></div>
      <div class="nq-form-body">${fields}</div><p class="nq-form-error" role="alert" hidden></p>
      <footer><button type="button" class="btn btn-ghost" data-close>Hủy</button><button type="submit" class="btn btn-primary">${esc(submitLabel)}</button></footer></form>`;
    const form=dialog.querySelector("form");
    dialog.querySelectorAll("[data-close]").forEach(b=>b.onclick=()=>dialog.close());
    form.onsubmit=async event=>{
      event.preventDefault();if(state.saving)return;
      const error=form.querySelector(".nq-form-error"),button=form.querySelector("[type=submit]");
      error.hidden=true;state.saving=true;button.disabled=true;const text=button.textContent;button.textContent="Đang lưu…";
      try{await onSubmit(form);dialog.close();}
      catch(err){error.textContent=err.message||"Chưa lưu được.";error.hidden=false;}
      finally{state.saving=false;button.disabled=false;button.textContent=text;}
    };
    dialog.showModal();
    form.querySelector("input:not([type=hidden]):not([readonly]),textarea,select")?.focus();
    return form;
  }
  const fileField=current=>`<div class="nq-field"><span>Tệp minh chứng</span><label class="nq-file"><input name="tep" type="file" accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png">
    <span class="nq-file-button">Chọn tệp</span><span class="nq-file-name">${esc(current||"Chưa chọn tệp")}</span></label></div>`;
  function bindFile(form){form.elements.tep?.addEventListener("change",()=>{form.querySelector(".nq-file-name").textContent=form.elements.tep.files[0]?.name||"Chưa chọn tệp";});}
  async function uploadEvidence(folder,file){
    if(file.size>MAX_FILE)throw Error("Tệp vượt quá 10 MB.");
    if(!/\.(pdf|docx?|xlsx?|jpe?g|png)$/i.test(file.name))throw Error("Tệp đính kèm không hợp lệ.");
    const safe=file.name.normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/đ/g,"d").replace(/Đ/g,"D").replace(/[^a-zA-Z0-9._-]+/g,"-");
    const path=`${folder}/${profile()?.id||"tk"}/${Date.now()}-${safe}`;
    const upload=await client().storage.from("nq-evidence").upload(path,file,{upsert:false});
    if(upload.error)throw upload.error;
    return path;
  }
  const field=(label,control,cls="")=>`<label class="nq-field ${cls}"><span>${label}</span>${control}</label>`;
  const val=(form,name)=>String(form.elements[name]?.value||"").trim();
  function need(form,name,message){const value=val(form,name);if(!value){form.elements[name]?.focus();throw Error(message);}return value;}
  async function must(result){if(result.error)throw result.error;return result.data;}

  function editDoc(docId){
    const doc=state.docs.find(d=>d.id===docId);
    formDialog("nqFormDialog",doc?"Sửa Nghị quyết":"Thêm Nghị quyết",
      field("Số hiệu",`<input name="so_hieu" value="${esc(doc?.so_hieu||"")}" placeholder="57-NQ/TW" ${doc?"readonly":""}>`)+
      field("Tên Nghị quyết",`<textarea name="ten" rows="3">${esc(doc?.ten||"")}</textarea>`)+
      field("Tên ngắn",`<input name="ten_ngan" value="${esc(doc?.ten_ngan||"")}">`)+
      field("Văn bản triển khai của cấp trên",`<textarea name="van_ban_trien_khai" rows="3" placeholder="Chương trình hành động, kế hoạch thực hiện của Ban Thường vụ">${esc(doc?.van_ban_trien_khai||"")}</textarea>`)+
      `<fieldset class="nq-field nq-fieldset"><legend>Chương trình hành động, kế hoạch thực hiện của Đảng ủy phường</legend>
        <div class="nq-grid-2">${field("Đơn vị chủ trì xây dựng",`<select name="ctr_don_vi">${unitOptions(doc?.ctr_don_vi,"Chưa giao")}</select>`)}
        ${field("Hạn ban hành",dateInput("ctr_han",doc?.ctr_han))}</div></fieldset>`+
      `<div class="nq-field-row">${field("Thứ tự",`<input name="thu_tu" type="number" min="0" value="${esc(doc?.thu_tu??state.docs.length+1)}">`)}
      <label class="nq-check"><input type="checkbox" name="dang_theo_doi" ${doc?.dang_theo_doi===false?"":"checked"}> Đang theo dõi</label></div>`,
      "Lưu",async form=>{
        const row={so_hieu:need(form,"so_hieu","Chưa nhập số hiệu."),ten:need(form,"ten","Chưa nhập tên Nghị quyết."),
          ten_ngan:val(form,"ten_ngan")||null,van_ban_trien_khai:val(form,"van_ban_trien_khai")||null,
          thu_tu:Number(val(form,"thu_tu")||0),dang_theo_doi:form.elements.dang_theo_doi.checked,
          ctr_don_vi:val(form,"ctr_don_vi")||null,ctr_han:dateValue(form,"ctr_han","hạn ban hành",false)};
        if(doc)await must(await client().from("nq_documents").update(row).eq("id",doc.id).select());
        else{
          if(state.docs.some(d=>fold(d.id)===fold(row.so_hieu)))throw Error("Số hiệu đã có trong danh mục.");
          await must(await client().from("nq_documents").insert({...row,id:row.so_hieu}).select());
        }
        toast(doc?"Đã lưu Nghị quyết":"Đã thêm Nghị quyết",row.so_hieu);
        await load(true);
        if(!doc){state.openDoc=row.so_hieu;renderDocDialog();}
      });
  }
  function unitOptions(selected,blank="Chưa giao"){return `<option value="">${blank}</option>`+UNITS.map(([key,label])=>`<option value="${esc(key)}" ${key===selected?"selected":""}>${esc(label)}</option>`).join("");}
  function nextItemId(docId){
    const items=docItems(docId);const sample=items[0]?.id?.match(/^(.*?)-(\d+)$/);
    const prefix=sample?sample[1]:String(docId).replace(/[^A-Za-z0-9]+/g,"").slice(0,8);
    let n=items.length+1;while(state.items.some(i=>i.id===`${prefix}-${n}`))n++;
    return `${prefix}-${n}`;
  }
  function editItem(itemId,docId){
    const item=state.items.find(i=>i.id===itemId);docId=item?.document_id||docId;
    const partners=new Set(item?.don_vi_phoi_hop||[]);
    formDialog("nqFormDialog",item?`Nội dung ${item.id}`:"Thêm nội dung thực hiện",
      field("Mã",`<input name="id" value="${esc(item?.id||nextItemId(docId))}" ${item?"readonly":""}>`)+
      field("Nội dung thực hiện",`<textarea name="noi_dung" rows="4">${esc(item?.noi_dung||"")}</textarea>`)+
      field("Đơn vị chủ trì",`<select name="don_vi_chu_tri">${unitOptions(item?.don_vi_chu_tri)}</select>`)+
      `<fieldset class="nq-field"><legend>Đơn vị phối hợp</legend><div class="nq-checks">${UNITS.map(([key,label])=>`<label class="nq-check"><input type="checkbox" name="phoi_hop" value="${esc(key)}" ${partners.has(key)?"checked":""}> ${esc(label)}</label>`).join("")}</div></fieldset>`+
      `<label class="nq-check"><input type="checkbox" name="dang_theo_doi" ${item?.dang_theo_doi===false?"":"checked"}> Đang theo dõi</label>`,
      "Lưu",async form=>{
        const lead=val(form,"don_vi_chu_tri")||null;
        const row={noi_dung:need(form,"noi_dung","Chưa nhập nội dung."),don_vi_chu_tri:lead,
          don_vi_phoi_hop:[...form.querySelectorAll("[name=phoi_hop]:checked")].map(i=>i.value).filter(v=>v!==lead),
          dang_theo_doi:form.elements.dang_theo_doi.checked};
        if(item)await must(await client().from("nq_items").update(row).eq("id",item.id).select());
        else{
          const id=need(form,"id","Chưa nhập mã.");
          if(state.items.some(i=>i.id===id))throw Error("Mã nội dung đã có.");
          await must(await client().from("nq_items").insert({...row,id,document_id:docId,thu_tu:docItems(docId).length+1}).select());
        }
        toast("Đã lưu nội dung",item?.id||"");
        await load(true);
      });
  }
  function assignAll(docId){
    const pending=docItems(docId).filter(i=>!i.don_vi_chu_tri);
    if(!pending.length){toast("Các nội dung đã được giao đơn vị");return;}
    formDialog("nqFormDialog",`Giao đơn vị chủ trì cho ${pending.length} nội dung`,
      field("Đơn vị chủ trì",`<select name="unit">${unitOptions("","Chọn đơn vị")}</select>`),"Giao",async form=>{
        const unit=need(form,"unit","Chưa chọn đơn vị.");
        await must(await client().from("nq_items").update({don_vi_chu_tri:unit}).in("id",pending.map(i=>i.id)).select());
        toast("Đã giao đơn vị",`${pending.length} nội dung giao ${unitLabel(unit)} chủ trì.`);
        await load(true);
      });
  }

  function reportForm(itemId){
    const item=state.items.find(i=>i.id===itemId);if(!item)return;
    const admin=!isUnit();
    const unit=admin?item.don_vi_chu_tri:myUnit();
    const role=admin?"chu_tri":unitRole(item);
    const latest=state.reports.find(r=>r.item_id===item.id&&r.don_vi===unit&&r.nguon==="he_thong"&&r.ky===state.ky)
      ||(role==="chu_tri"?leadReport(item):null);
    const previous=state.reports.find(r=>r.item_id===item.id&&(r.don_vi===unit||(role==="chu_tri"&&r.nguon==="google_sheets"))&&r.ky<state.ky);
    const doc=state.docs.find(d=>d.id===item.document_id);
    const unitChoices=admin?[item.don_vi_chu_tri,...(item.don_vi_phoi_hop||[])].filter(Boolean):[];
    const form=formDialog("nqFormDialog",`${role==="phoi_hop"?"Ý kiến phối hợp":"Báo cáo kết quả"} · ${kyLabel(state.ky)}`,
      `<div class="nq-form-context"><span class="nq-card-code">${esc(doc?.so_hieu||"")} · ${esc(item.id)}</span><p>${esc(item.noi_dung)}</p>
        ${role==="phoi_hop"&&leadReport(item)?.nguon==="he_thong"?`<p><b>Báo cáo của đơn vị chủ trì:</b> ${esc(leadReport(item).ket_qua)}</p>`:""}
        ${latest?.danh_gia==="tra_lai"?`<div class="nq-return"><b>Lý do trả lại:</b> ${esc(latest.danh_gia_ghi_chu||"")}</div>`:""}</div>`+
      (admin&&unitChoices.length>1?field("Đơn vị",`<select name="don_vi">${unitChoices.map(u=>`<option value="${esc(u)}">${esc(unitLabel(u))}</option>`).join("")}</select>`):"")+
      field("Tình trạng",`<select name="trang_thai"><option value="">Chọn tình trạng</option>${Object.entries(STATUS).map(([k,l])=>`<option value="${k}" ${latest?.trang_thai===k?"selected":""}>${l}</option>`).join("")}</select>`)+
      field("Kết quả thực hiện, số liệu",`<textarea name="ket_qua" rows="7">${esc(latest?.ket_qua||"")}</textarea>`)+
      (previous&&!latest?`<button type="button" class="nq-link" data-previous>Dùng nội dung ${esc(kyLabel(previous.ky).toLowerCase())}</button>`:"")+
      field("Văn bản (số, ngày, trích yếu)",`<input name="van_ban" value="${esc(latest?.van_ban||"")}">`)+
      fileField(latest?.nguon==="he_thong"&&latest.minh_chung_ten),
      "Gửi báo cáo",async form=>{
        const trang_thai=need(form,"trang_thai","Chưa chọn tình trạng.");
        const ket_qua=need(form,"ket_qua","Chưa nhập kết quả thực hiện.");
        const file=form.elements.tep.files[0];
        let minh_chung_path=null,minh_chung_ten=null;
        if(file){
          minh_chung_path=await uploadEvidence(item.id,file);minh_chung_ten=file.name;
        }else if(latest?.minh_chung_path&&latest.nguon==="he_thong"){minh_chung_path=latest.minh_chung_path;minh_chung_ten=latest.minh_chung_ten;}
        const payload={item_id:item.id,ky:state.ky,trang_thai,ket_qua,van_ban:val(form,"van_ban")||null,minh_chung_path,minh_chung_ten};
        if(admin)payload.don_vi=val(form,"don_vi")||item.don_vi_chu_tri;
        const saved=await must(await client().rpc("nq_bao_cao",{p:payload}));
        state.reports.unshift(Array.isArray(saved)?saved[0]:saved);
        toast("Đã gửi báo cáo",`${item.id} · ${kyLabel(state.ky)}`);
        render();
      });
    bindFile(form);
    form.querySelector("[data-previous]")?.addEventListener("click",()=>{
      form.elements.ket_qua.value=previous.ket_qua;form.elements.van_ban.value||=previous.van_ban||"";
      if(previous.trang_thai)form.elements.trang_thai.value=previous.trang_thai;form.elements.ket_qua.focus();
    });
  }
  function ctrForm(docId){
    const doc=state.docs.find(d=>d.id===docId);if(!doc)return;
    const form=formDialog("nqFormDialog","Báo cáo ban hành chương trình, kế hoạch",
      `<div class="nq-form-context"><span class="nq-card-code">${esc(doc.so_hieu)}</span><p>${esc(doc.ten)}</p>
        ${doc.ctr_han?`<p><b>Hạn ban hành:</b> ${esc(fmtISO(doc.ctr_han))}</p>`:""}</div>`+
      field("Loại văn bản",`<select name="ctr_loai"><option value="">Chọn loại văn bản</option>${Object.entries(CTR_LOAI).map(([k,l])=>`<option value="${k}" ${doc.ctr_loai===k?"selected":""}>${l}</option>`).join("")}</select>`)+
      `<div class="nq-grid-2">${field("Số văn bản",`<input name="ctr_so_hieu" value="${esc(doc.ctr_so_hieu||"")}" placeholder="12-CTr/ĐU">`)}
      ${field("Ngày ban hành",dateInput("ctr_ngay",doc.ctr_ngay))}</div>`+
      field("Trích yếu",`<textarea name="ctr_trich_yeu" rows="3">${esc(doc.ctr_trich_yeu||"")}</textarea>`)+
      fileField(doc.ctr_minh_chung_ten),
      "Gửi báo cáo",async form=>{
        const payload={document_id:doc.id,ctr_loai:need(form,"ctr_loai","Chưa chọn loại văn bản."),
          ctr_so_hieu:need(form,"ctr_so_hieu","Chưa nhập số văn bản."),ctr_ngay:dateValue(form,"ctr_ngay","ngày ban hành",true),
          ctr_trich_yeu:val(form,"ctr_trich_yeu")||null};
        if(payload.ctr_ngay>todayISO())throw Error("Ngày ban hành không hợp lệ.");
        const file=form.elements.tep.files[0];
        if(file){payload.minh_chung_path=await uploadEvidence(`ctr/${docKey(doc.id)}`,file);payload.minh_chung_ten=file.name;}
        const saved=await must(await client().rpc("nq_bao_cao_ban_hanh",{p:payload}));
        Object.assign(doc,Array.isArray(saved)?saved[0]:saved);
        toast("Đã gửi báo cáo ban hành",`${CTR_LOAI[doc.ctr_loai]} số ${doc.ctr_so_hieu}`);
        render();
      });
    bindFile(form);
  }
  async function openStorage(path){
    const view=window.open("","_blank");
    try{
      const {data,error}=await client().storage.from("nq-evidence").createSignedUrl(path,300);
      if(error)throw error;
      if(view)view.location.href=data.signedUrl;else window.location.assign(data.signedUrl);
    }catch(error){view?.close();toast("Không mở được minh chứng",error.message||"");}
  }
  // Nhắc báo cáo tổng hợp: nhiệm vụ chủ trì chưa báo cáo tuần, nội dung Nghị quyết chưa báo cáo tháng, chương trình/kế hoạch chưa ban hành.
  async function remindAll(button){
    let rows;
    try{rows=await must(await client().rpc("nhac_bao_cao_tong_hop",{p_gui:false}));}
    catch(error){toast("Chưa tải được số liệu nhắc báo cáo",error.message||"");return;}
    rows=(rows||[]).filter(r=>r.nhiem_vu||r.nghi_quyet||r.chuong_trinh);
    if(!rows.length){toast("Các đơn vị đã báo cáo đủ","");return;}
    const cell=n=>n?`<b>${n}</b>`:"—";
    const table=`<div class="nq-table-wrap"><table class="nq-remind"><thead><tr><th>Đơn vị</th><th>Nhiệm vụ chưa báo cáo tuần</th><th>Nghị quyết chưa báo cáo tháng</th><th>Chương trình, kế hoạch chưa ban hành</th></tr></thead>
      <tbody>${rows.map(r=>`<tr><th scope="row">${esc(unitLabel(r.don_vi))}${r.nguoi_nhan?"":'<small>Chưa có tài khoản</small>'}</th><td>${cell(r.nhiem_vu)}</td><td>${cell(r.nghi_quyet)}</td><td>${cell(r.chuong_trinh)}</td></tr>`).join("")}</tbody></table></div>`;
    if(button)button.disabled=true;
    formDialog("nqFormDialog","Nhắc đơn vị báo cáo",table,"Gửi nhắc",async()=>{
      const sent=await must(await client().rpc("nhac_bao_cao_tong_hop",{p_gui:true}));
      const ok=(sent||[]).filter(r=>(r.nhiem_vu||r.nghi_quyet||r.chuong_trinh)&&r.nguoi_nhan>0).length;
      toast(`Đã nhắc ${ok} đơn vị`,"");
    });
    const dialog=$("nqFormDialog");dialog.classList.add("is-medium");
    dialog.addEventListener("close",()=>{if(button)button.disabled=false;dialog.classList.remove("is-medium");},{once:true});
  }
  function review(reportId,decision){
    const report=state.reports.find(r=>r.id===reportId);if(!report)return;
    const save=async note=>{
      const saved=await must(await client().rpc("nq_danh_gia",{p_report_id:reportId,p_danh_gia:decision,p_ghi_chu:note||null}));
      Object.assign(report,Array.isArray(saved)?saved[0]:saved);
      toast(decision==="tra_lai"?"Đã trả lại báo cáo":"Đã ghi nhận",unitLabel(report.don_vi));render();
    };
    if(decision==="da_xem"){save().catch(error=>toast("Chưa ghi nhận được",error.message));return;}
    formDialog("nqFormDialog","Trả lại báo cáo",
      `<div class="nq-form-context"><span class="nq-card-code">${esc(report.item_id)} · ${esc(unitLabel(report.don_vi))}</span><p>${esc(report.ket_qua)}</p></div>`+
      field("Lý do trả lại",`<textarea name="ghi_chu" rows="4"></textarea>`),"Trả lại",async form=>save(need(form,"ghi_chu","Chưa nhập lý do trả lại.")));
  }
  function history(itemId){
    const item=state.items.find(i=>i.id===itemId);if(!item)return;
    const list=state.reports.filter(r=>r.item_id===itemId);
    const dialog=ensureDialog("nqHistoryDialog","nq-dialog is-form");
    dialog.innerHTML=`<div class="nq-dialog-head"><div><span class="nq-card-code">${esc(item.id)}</span><h3>Lịch sử báo cáo</h3><p>${esc(item.noi_dung)}</p></div>
      <button type="button" class="nq-close" aria-label="Đóng">×</button></div>
      <div class="nq-history">${list.map(r=>`<article><header><b>${esc(kyLabel(r.ky))}</b><span>${esc(r.don_vi?unitLabel(r.don_vi):"")}${r.vai_tro==="phoi_hop"?" · phối hợp":""}</span></header>${reportBlock(r)}</article>`).join("")||'<p class="nq-empty-cell">Chưa có báo cáo.</p>'}</div>`;
    dialog.querySelector(".nq-close").onclick=()=>dialog.close();
    bindDialog(dialog);dialog.showModal();
  }
  function openEvidence(reportId){
    const report=state.reports.find(r=>r.id===reportId);if(report?.minh_chung_path)openStorage(report.minh_chung_path);
  }

  function importSheets(){
    const options=[shiftMonth(currentKy(),-1),currentKy(),shiftMonth(currentKy(),-2)];
    formDialog("nqFormDialog","Chuyển dữ liệu từ Google Sheets",
      field("Ghi kết quả trên Google Sheets vào kỳ",`<select name="ky">${options.map(k=>`<option value="${k}">${kyLabel(k)}</option>`).join("")}</select>`),
      "Chuyển dữ liệu",async form=>{
        const {data}=await client().auth.getSession();
        const token=data?.session?.access_token;if(!token)throw Error("Phiên đăng nhập đã hết hạn.");
        const response=await fetch("/api/resolutions",{method:"POST",headers:{Authorization:`Bearer ${token}`,"Content-Type":"application/json"},body:"{}"});
        const result=await response.json().catch(()=>({}));
        if(!response.ok)throw Error(result.error||"Không đọc được Google Sheets.");
        const summary=await must(await client().rpc("nq_nhap_google_sheets",{p_ky:val(form,"ky")}));
        state.ky=val(form,"ky");
        toast("Đã chuyển dữ liệu",`${summary.nghi_quyet} Nghị quyết, ${summary.noi_dung} nội dung, ${summary.bao_cao} kết quả.`);
        await load(true);
      });
  }

  // ---- Sự kiện ----
  function handle(action,el){
    const d=el.dataset;
    if(action==="new-doc")editDoc();
    else if(action==="edit-doc")editDoc(d.doc);
    else if(action==="new-item")editItem("",d.doc);
    else if(action==="edit-item")editItem(d.item);
    else if(action==="assign-all")assignAll(d.doc);
    else if(action==="report")reportForm(d.item);
    else if(action==="seen")review(d.report,"da_xem");
    else if(action==="return")review(d.report,"tra_lai");
    else if(action==="history")history(d.item);
    else if(action==="evidence")openEvidence(d.report);
    else if(action==="remind")remindAll(el);
    else if(action==="ctr-report")ctrForm(d.doc);
    else if(action==="ctr-evidence"){const doc=state.docs.find(x=>x.id===d.doc);if(doc?.ctr_minh_chung_path)openStorage(doc.ctr_minh_chung_path);}
    else if(action==="import")importSheets();
    else if(action==="close")closeDialog("nqDocDialog");
    else if(action==="clear-filter"){state.filter="";state.unit="";render();}
  }
  function bindDialog(root){root.querySelectorAll("[data-action]").forEach(el=>el.onclick=()=>handle(el.dataset.action,el));}
  function bindPage(page){
    bindDialog(page);
    page.querySelectorAll("[data-doc]:not([data-action])").forEach(el=>el.onclick=()=>{state.openDoc=el.dataset.doc;renderDocDialog();});
    page.querySelectorAll("[data-filter]").forEach(el=>el.onclick=()=>{state.filter=state.filter===el.dataset.filter?"":el.dataset.filter;render();});
    page.querySelectorAll("tr[data-unit]").forEach(el=>{
      const pick=()=>{state.unit=state.unit===el.dataset.unit?"":el.dataset.unit;render();};
      el.onclick=pick;el.onkeydown=event=>{if(event.key==="Enter"||event.key===" "){event.preventDefault();pick();}};
    });
    const ky=$("nqKy");if(ky)ky.onchange=()=>{state.ky=ky.value;render();};
    const search=$("nqSearch");
    if(search)search.oninput=()=>{state.query=search.value;const pos=search.selectionStart;render();const next=$("nqSearch");next?.focus();next?.setSelectionRange(pos,pos);};
  }

  window.renderResolutionTracker=render;
  window.nhacBaoCaoTongHop=remindAll;
  // Tải sẵn để hiện số việc cần báo cáo trên thanh điều hướng của tài khoản đơn vị.
  let tries=0;
  const warm=setInterval(()=>{
    tries++;
    const ready=profile()&&client()&&window.uxTasksLoaded;
    if(ready||tries>60)clearInterval(warm);
    if(ready&&isUnit()&&typeof canAccessPage==="function"&&canAccessPage("resolutions"))load();
  },1000);
  window.loadResolutionSnapshot=()=>load();
  window.reloadNghiQuyet=()=>load(true);
})();
