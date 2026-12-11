// Theo dõi thực hiện văn bản lãnh đạo, chỉ đạo theo phân tầng (Trung ương -> Thành ủy -> Đảng ủy phường -> nhiệm vụ -> đơn vị)
// và đánh giá theo kỳ hội nghị Ban Chấp hành. Dữ liệu, quyền và quy tắc nằm trên cơ sở dữ liệu (ld_* và các hàm ld_*).
(function lanhDaoChiDaoModule(){
  const UNITS=[
    ["Ban Xây dựng Đảng","Ban Xây dựng Đảng"],["BCHQS","Ban Chỉ huy Quân sự phường"],
    ["Đảng uỷ - BCH Công an phường","Đảng ủy - BCH Công an phường"],["HĐND","Hội đồng nhân dân phường"],
    ["MTTQ","Ủy ban MTTQ Việt Nam phường"],["UBKT","Ủy ban Kiểm tra Đảng ủy"],
    ["UBND Phường","Ủy ban nhân dân phường"],["VPĐU","Văn phòng Đảng ủy"]
  ];
  const CAP={trung_uong:"Trung ương",thanh_uy:"Thành ủy",dang_uy_phuong:"Đảng ủy phường"};
  const CAP_ORDER=["trung_uong","thanh_uy","dang_uy_phuong"];
  const LOAI={nghi_quyet:"Nghị quyết",ket_luan:"Kết luận",chi_thi:"Chỉ thị",quy_dinh:"Quy định",quyet_dinh:"Quyết định",
    chuong_trinh_hanh_dong:"Chương trình hành động",ke_hoach:"Kế hoạch",nghi_quyet_nam:"Nghị quyết năm",
    nghi_quyet_chuyen_de:"Nghị quyết chuyên đề",chuong_trinh_cong_tac:"Chương trình công tác năm",huong_dan:"Hướng dẫn",van_ban_khac:"Văn bản khác"};
  const LOAI_TRIEN_KHAI=["chuong_trinh_hanh_dong","ke_hoach","nghi_quyet_chuyen_de","huong_dan","van_ban_khac"];
  const MUC={hoan_thanh:"Hoàn thành",dung_tien_do:"Đúng tiến độ",cham:"Chậm tiến độ",chua_thuc_hien:"Chưa thực hiện"};
  const MUC_CLASS={hoan_thanh:"is-done",dung_tien_do:"is-doing",cham:"is-blocked",chua_thuc_hien:"is-idle"};
  const KY_STATE={mo:"Đang nhận báo cáo",tham_dinh:"Đang thẩm định",da_chot:"Đã kết thúc"};
  const MAX_FILE=10*1024*1024;
  const BUCKET="ld-evidence";
  const state={vb:[],nv:[],bc:[],ky:[],td:[],loaded:false,loading:false,view:"tong-quan",query:"",nhom:"",filter:"",
    open:new Set(),openAll:false,kySel:"",tdFilter:"",tdUnit:"",drafts:{},saving:false};

  const $=id=>document.getElementById(id);
  const esc=value=>String(value??"").replace(/[&<>'"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;","'":"&#39;",'"':"&quot;"}[c]));
  const fold=value=>String(value||"").normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/đ/g,"d").replace(/Đ/g,"D").toLowerCase();
  const client=()=>typeof getSupabaseClient==="function"?getSupabaseClient():null;
  const profile=()=>typeof currentProfile!=="undefined"?currentProfile:null;
  const isUnit=()=>typeof isUnitUser==="function"&&isUnitUser();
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
  const myUnit=()=>isUnit()?canonicalUnit(profile()?.unit_name):"";

  // ---- Ngày tháng (nhập dd/mm/yyyy, lưu yyyy-mm-dd) ----
  function vnNow(){return new Date(new Date().toLocaleString("en-US",{timeZone:"Asia/Ho_Chi_Minh"}));}
  const pad=n=>String(n).padStart(2,"0");
  const todayISO=()=>{const d=vnNow();return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;};
  const fmtISO=value=>{const m=String(value||"").match(/^(\d{4})-(\d{2})-(\d{2})/);return m?`${m[3]}/${m[2]}/${m[1]}`:"";};
  const fmtDate=value=>{if(!value)return"";const d=new Date(value);return Number.isNaN(d.getTime())?"":d.toLocaleDateString("vi-VN",{day:"2-digit",month:"2-digit",year:"numeric",timeZone:"Asia/Ho_Chi_Minh"});};
  function parseVnDate(value){
    const m=String(value||"").trim().match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/);if(!m)return"";
    const [d,mo,y]=[Number(m[1]),Number(m[2]),Number(m[3])];const date=new Date(y,mo-1,d);
    return date.getFullYear()===y&&date.getMonth()===mo-1&&date.getDate()===d?`${y}-${pad(mo)}-${pad(d)}`:"";
  }

  // ---- Dữ liệu ----
  async function load(force=false){
    const supabase=client();if(!supabase||state.loading)return;
    if(state.loaded&&!force){render();return;}
    state.loading=true;if(!state.loaded)render();
    try{
      const [vb,nv,bc,ky,td]=await Promise.all([
        supabase.from("ld_van_ban").select("*").order("thu_tu",{ascending:true}),
        supabase.from("ld_nhiem_vu").select("*").order("thu_tu",{ascending:true}),
        supabase.from("ld_bao_cao").select("*").order("created_at",{ascending:false}),
        supabase.from("ld_ky_danh_gia").select("*").order("tu_ngay",{ascending:false}),
        supabase.from("ld_tham_dinh").select("*")
      ]);
      const error=vb.error||nv.error||bc.error||ky.error||td.error;if(error)throw error;
      state.vb=vb.data||[];state.nv=nv.data||[];state.bc=bc.data||[];state.ky=ky.data||[];state.td=td.data||[];
      state.loaded=true;
      if(!state.kySel||!state.ky.some(k=>k.id===state.kySel))state.kySel=(openKy()||state.ky.find(k=>k.trang_thai==="tham_dinh")||state.ky[0]||{}).id||"";
    }catch(error){toast("Chưa tải được dữ liệu theo dõi",error.message||"");}
    finally{state.loading=false;render();}
  }
  const openKy=()=>state.ky.find(k=>k.trang_thai==="mo")||null;
  const kyById=id=>state.ky.find(k=>k.id===id)||null;
  const vbById=id=>state.vb.find(v=>v.id===id)||null;
  const active=v=>!!v&&v.dang_theo_doi!==false;
  const activeVb=()=>state.vb.filter(v=>active(v)&&chainActive(v.id));
  const children=id=>state.vb.filter(v=>v.parent_id===id&&(active(v)||!isUnit())).sort((a,b)=>(a.thu_tu-b.thu_tu)||String(a.ngay||"").localeCompare(String(b.ngay||"")));
  const itemsOf=id=>state.nv.filter(n=>n.van_ban_id===id).sort((a,b)=>a.thu_tu-b.thu_tu);
  function chain(vbId){const list=[];let cur=vbById(vbId),guard=0;while(cur&&guard++<15){list.unshift(cur);cur=vbById(cur.parent_id);}return list;}
  const chainActive=vbId=>chain(vbId).every(active);
  const activeItems=()=>state.nv.filter(n=>n.dang_theo_doi!==false&&chainActive(n.van_ban_id));
  function descendants(vbId){const out=[];const walk=id=>children(id).forEach(c=>{out.push(c);walk(c.id);});walk(vbId);return out;}
  function subtreeItems(vbId){return [vbId,...descendants(vbId).map(v=>v.id)].flatMap(id=>itemsOf(id)).filter(n=>n.dang_theo_doi!==false);}
  const builtChildren=v=>state.vb.filter(c=>c.parent_id===v.id&&c.cap==="dang_uy_phuong");
  function buildState(v){
    if(!v.don_vi_xay_dung)return"";
    if(builtChildren(v).length)return"issued";
    return v.han_xay_dung&&String(v.han_xay_dung).slice(0,10)<todayISO()?"overdue":"pending";
  }
  const leadOf=nvId=>state.nv.find(n=>n.id===nvId)?.don_vi_chu_tri||null;
  const updatesOf=(nvId,unit)=>state.bc.filter(r=>r.nhiem_vu_id===nvId&&(unit===undefined||r.don_vi===unit||(r.nguon==="google_sheets"&&unit===leadOf(nvId))));
  const latestUpdate=n=>updatesOf(n.id,n.don_vi_chu_tri).find(r=>r.vai_tro!=="phoi_hop")||null;
  const chotOf=(n,kyId)=>state.bc.find(r=>r.nhiem_vu_id===n.id&&r.ky_id===kyId&&r.chot&&r.don_vi===n.don_vi_chu_tri)||null;
  const tdOf=(n,kyId)=>state.td.find(t=>t.nhiem_vu_id===n.id&&t.ky_id===kyId)||null;
  function lastTd(n){
    for(const k of state.ky){if(isUnit()&&k.trang_thai!=="da_chot")continue;const t=tdOf(n,k.id);if(t)return {...t,ky:k};}
    return null;
  }
  // Tình trạng một nhiệm vụ trong kỳ: thẩm định > chờ thẩm định > trả lại > chưa báo cáo.
  function kyStatus(n,kyId){
    if(!n.don_vi_chu_tri)return"unassigned";
    const t=tdOf(n,kyId);if(t)return t.muc;
    const c=chotOf(n,kyId);
    if(!c)return"missing";
    return c.danh_gia==="tra_lai"?"returned":"waiting";
  }
  // Tình trạng hiện tại để tô màu cây: thẩm định gần nhất, nếu chưa có thì tự đánh giá gần nhất.
  function currentMuc(n){
    const t=lastTd(n);const u=latestUpdate(n);
    if(t&&(!u||new Date(t.tham_dinh_luc)>=new Date(u.created_at)))return {muc:t.muc,src:"td"};
    if(u)return {muc:u.tu_danh_gia,src:"tu"};
    return {muc:"",src:""};
  }
  function unitRole(n,unit=myUnit()){
    if(!unit)return"";
    if(n.don_vi_chu_tri===unit)return"chu_tri";
    return (n.don_vi_phoi_hop||[]).includes(unit)?"phoi_hop":"";
  }
  // Thông báo kết luận: lấy từ Tab Nhiệm vụ, nhóm theo số hiệu.
  function tbKetLuan(){
    const list=typeof tasks!=="undefined"&&Array.isArray(tasks)?tasks:[];
    const groups=new Map();
    list.forEach(t=>{
      if(t.mergedInto||String(t.is_deleted)==="true")return;
      const kind=fold(`${t.group||""} ${t.type||""}`);if(!kind.includes("thong bao ket luan"))return;
      const m=String(t.doc||"").match(/(?:số\s+)?([0-9]+-TB\/[A-Za-zĐđ]+)/i);const key=m?m[1]:String(t.doc||"").trim().slice(0,40);
      if(!key)return;
      const g=groups.get(key)||{so:key,doc:String(t.doc||"").trim(),total:0,done:0,overdue:0};
      g.total++;if(t.vpduAssessment==="Hoàn thành")g.done++;
      else if(typeof window.taskIsDateOverdue==="function"&&window.taskIsDateOverdue(t))g.overdue++;
      if(String(t.doc||"").length>g.doc.length)g.doc=String(t.doc).trim();
      groups.set(key,g);
    });
    return [...groups.values()].sort((a,b)=>(Number(b.so.split("-")[0])||0)-(Number(a.so.split("-")[0])||0));
  }

  // ---- Thành phần giao diện ----
  const chip=(muc,label)=>`<span class="nq-chip ${MUC_CLASS[muc]||"is-idle"}">${esc(label||MUC[muc]||"Chưa đánh giá")}</span>`;
  const STATUS_CHIP={unassigned:'<span class="nq-chip is-idle">Chưa giao đơn vị</span>',missing:'<span class="nq-chip is-missing">Chưa gửi báo cáo kỳ</span>',
    returned:'<span class="nq-chip is-returned">Trả lại</span>',waiting:'<span class="nq-chip is-wait">Chờ thẩm định</span>'};
  const statusChip=s=>STATUS_CHIP[s]||chip(s);
  function kpi(label,value,filter,sub="",current=state.filter){
    const pressed=filter&&current===filter;
    const inner=`<span>${label}</span><b>${value}</b>${sub?`<small>${sub}</small>`:""}`;
    return filter?`<button type="button" class="nq-kpi" data-filter="${filter}" aria-pressed="${pressed}">${inner}</button>`:`<div class="nq-kpi">${inner}</div>`;
  }
  const kyShort=k=>{const m=String(k?.ten||"").match(/quý\s+[IV]+\/\d{4}/i);return m?m[0].replace(/^Q/,"q"):(k?.ten||"");};
  const docTitle=v=>`${LOAI[v.loai]||"Văn bản"} số ${v.so_hieu}${v.ngay?` ngày ${fmtISO(v.ngay)}`:""}`;
  const docShort=v=>v?.ten_ngan||v?.trich_yeu||"";
  function evidenceLink(path,name){
    if(!path)return"";
    return `<button type="button" class="nq-link" data-action="open-file" data-path="${esc(path)}">${esc(name||"Tệp minh chứng")}</button>`;
  }
  function reportBlock(r,{author=true}={}){
    if(!r)return"";
    const meta=[r.nguon==="google_sheets"?"Chuyển từ Google Sheets":r.author_name,fmtDate(r.created_at),r.chot?"Báo cáo kết quả kỳ":""].filter(Boolean).join(" · ");
    return `<div class="nq-report">${chip(r.tu_danh_gia,`Tự đánh giá: ${MUC[r.tu_danh_gia]}`)}<p>${esc(r.ket_qua)}</p>
      ${r.so_lieu!==null&&r.so_lieu!==undefined?`<div class="nq-doc-ref"><b>Số liệu:</b> ${esc(r.so_lieu)}</div>`:""}
      ${r.van_ban?`<div class="nq-doc-ref"><b>Văn bản:</b> ${esc(r.van_ban)}</div>`:""}${evidenceLink(r.minh_chung_path,r.minh_chung_ten)}
      ${author&&meta?`<small>${esc(meta)}</small>`:""}
      ${r.danh_gia==="tra_lai"?`<div class="nq-return"><b>Trả lại ngày ${esc(fmtDate(r.danh_gia_luc))}:</b> ${esc(r.danh_gia_ghi_chu||"")}</div>`:""}</div>`;
  }
  function target(n,r){
    if(n.loai!=="chi_tieu")return"";
    const got=r&&r.so_lieu!==null&&r.so_lieu!==undefined?Number(r.so_lieu):null;
    const pct=got===null||!Number(n.muc_tieu)?null:Math.max(0,Math.min(100,Math.round(got/Number(n.muc_tieu)*100)));
    const unit=n.don_vi_tinh?` ${n.don_vi_tinh}`:"";
    return `<div class="nq-target"><span>Chỉ tiêu: ${esc(n.muc_tieu)}${esc(unit)}</span>
      ${pct===null?"":`<span class="nq-progress" aria-hidden="true"><i style="width:${pct}%"></i></span><b>Đạt ${esc(got)}${esc(unit)} · ${pct}%</b>`}</div>`;
  }
  function breadcrumb(vbId){
    return `<nav class="nq-crumbs" aria-label="Văn bản cấp trên">${chain(vbId).map(v=>`<span title="${esc(v.trich_yeu)}"><i>${esc(CAP[v.cap])}</i> ${esc(v.so_hieu)}</span>`).join('<span class="nq-crumb-sep" aria-hidden="true">›</span>')}</nav>`;
  }
  function kyBanner(){
    const k=openKy();
    if(!k){const last=state.ky[0];return `<div class="nq-ky-banner is-off"><b>Chưa mở kỳ đánh giá</b>${last?`<span>Kỳ gần nhất: ${esc(last.ten)} · ${esc(KY_STATE[last.trang_thai])}</span>`:""}</div>`;}
    const late=String(k.han_bao_cao).slice(0,10)<todayISO();
    return `<div class="nq-ky-banner ${late?"is-late":""}"><b>${esc(k.ten)}</b>
      <span>Từ ${esc(fmtISO(k.tu_ngay))} đến ${esc(fmtISO(k.den_ngay))}</span><span>Hạn gửi báo cáo: ${esc(fmtISO(k.han_bao_cao))}</span>
      ${k.ngay_hoi_nghi?`<span>Hội nghị: ${esc(fmtISO(k.ngay_hoi_nghi))}</span>`:""}</div>`;
  }

  function render(){
    const page=$("page-resolutions");if(!page)return;
    if(!state.loaded){page.innerHTML=`<div class="nq-empty">${state.loading?"Đang tải dữ liệu…":""}</div>`;return;}
    page.innerHTML=isUnit()?renderUnit():renderAdmin();
    bind(page);paintBadge();
  }

  // ================= VPĐU, UBKT =================
  function renderAdmin(){
    const tabs=[["tong-quan","Tổng quan"],["cay","Hệ thống văn bản"],["tham-dinh","Thẩm định kỳ"],["ky","Kỳ hội nghị"]];
    const head=`<header class="nq-hero"><div><span class="nq-eyebrow">Lãnh đạo, chỉ đạo của Đảng ủy phường</span>
        <h3>Theo dõi thực hiện Nghị quyết, chương trình, kế hoạch</h3>${kyBanner()}</div>
      <div class="nq-actions"><button type="button" class="btn btn-ghost" data-action="remind">Nhắc đơn vị báo cáo</button>
        <button type="button" class="btn btn-primary" data-action="new-vb">Thêm văn bản</button></div></header>
      <div class="nq-tabs" role="tablist">${tabs.map(([key,label])=>`<button type="button" role="tab" data-view="${key}" aria-selected="${state.view===key}" tabindex="${state.view===key?0:-1}">${label}</button>`).join("")}</div>`;
    if(!state.vb.length&&state.view!=="ky"){
      return `${head}<div class="nq-empty"><b>Chưa có văn bản theo dõi trên hệ thống</b>
        <p>Chuyển danh mục 11 Nghị quyết đang theo dõi trên Google Sheets vào hệ thống, hoặc thêm từng văn bản.</p>
        <div class="nq-empty-actions"><button type="button" class="btn btn-primary" data-action="import">Chuyển dữ liệu từ Google Sheets</button>
        <button type="button" class="btn btn-ghost" data-action="new-vb">Thêm văn bản</button></div></div>`;
    }
    const body={"tong-quan":viewOverview,"cay":viewTree,"tham-dinh":viewReview,"ky":viewKy}[state.view]||viewOverview;
    return head+body();
  }

  function viewOverview(){
    const docs=activeVb(),items=activeItems(),k=openKy(),tb=tbKetLuan();
    const lead=items.filter(n=>n.don_vi_chu_tri);
    const sent=k?lead.filter(n=>!["missing","returned","unassigned"].includes(kyStatus(n,k.id))).length:0;
    const waiting=k?lead.filter(n=>kyStatus(n,k.id)==="waiting").length:0;
    const late=items.filter(n=>["cham","chua_thuc_hien"].includes(currentMuc(n).muc)).length;
    const build=docs.filter(v=>["pending","overdue"].includes(buildState(v))).length;
    const tbOver=tb.reduce((s,g)=>s+g.overdue,0);
    const tiers=CAP_ORDER.map(cap=>{
      const list=docs.filter(v=>v.cap===cap);
      const its=list.flatMap(v=>itemsOf(v.id)).filter(n=>n.dang_theo_doi!==false);
      const ok=its.filter(n=>["hoan_thanh","dung_tien_do"].includes(currentMuc(n).muc)).length;
      const pct=its.length?Math.round(ok/its.length*100):0;
      const byLoai=Object.entries(list.reduce((m,v)=>{m[v.loai]=(m[v.loai]||0)+1;return m;},{})).map(([l,c])=>`${c} ${LOAI[l].toLowerCase()}`).join(", ");
      return `<button type="button" class="nq-tier" data-tier="${cap}"><span class="nq-tier-cap">${esc(CAP[cap])}</span><b>${list.length}</b><span>văn bản</span>
        <small>${esc(byLoai||"Chưa có văn bản")}</small>
        ${its.length?`<span class="nq-progress"><i style="width:${pct}%"></i></span><small>${its.length} nhiệm vụ · ${pct}% hoàn thành, đúng tiến độ</small>`:""}</button>`;
    }).join('<span class="nq-tier-arrow" aria-hidden="true">›</span>');
    const tbTier=tb.length?`<button type="button" class="nq-tier is-tb" data-action="tb-view"><span class="nq-tier-cap">Thông báo kết luận</span><b>${tb.length}</b><span>thông báo của Ban Thường vụ, Thường trực</span>
      <small>${tb.reduce((s,g)=>s+g.total,0)} nhiệm vụ theo dõi ở Tab Nhiệm vụ</small>${tbOver?`<small class="is-warn">${tbOver} nhiệm vụ quá hạn</small>`:""}</button>`:"";
    const units=new Map();const row=u=>units.get(u)||units.set(u,{lead:0,partner:0,sent:0,missing:0,returned:0,late:0,build:0}).get(u);
    items.forEach(n=>{
      if(n.don_vi_chu_tri){const r=row(n.don_vi_chu_tri);r.lead++;
        if(k){const s=kyStatus(n,k.id);if(s==="missing")r.missing++;else if(s==="returned")r.returned++;else r.sent++;}
        if(["cham","chua_thuc_hien"].includes(currentMuc(n).muc))r.late++;}
      (n.don_vi_phoi_hop||[]).forEach(u=>row(u).partner++);
    });
    docs.forEach(v=>{if(["pending","overdue"].includes(buildState(v)))row(v.don_vi_xay_dung).build++;});
    const unitRows=[...units.entries()].sort((a,b)=>a[0].localeCompare(b[0],"vi")).map(([u,r])=>`<tr data-unit="${esc(u)}" tabindex="0">
      <th scope="row">${esc(unitLabel(u))}</th><td>${r.lead}</td><td>${r.partner}</td>${k?`<td>${r.sent}</td><td class="${r.missing?"is-warn":""}">${r.missing}</td><td class="${r.returned?"is-warn":""}">${r.returned}</td>`:""}
      <td class="${r.late?"is-warn":""}">${r.late}</td><td class="${r.build?"is-warn":""}">${r.build}</td></tr>`).join("");
    return `<div class="nq-kpis">
        ${kpi("Văn bản theo dõi",docs.length,"",`${docs.filter(v=>v.cap==="dang_uy_phuong").length} của Đảng ủy phường`)}
        ${kpi("Nhiệm vụ, chỉ tiêu",items.length,"",`${items.filter(n=>n.loai==="chi_tieu").length} chỉ tiêu`)}
        ${kpi("Đã gửi báo cáo kỳ",k?`${sent}/${lead.length}`:"—","",k?"Kỳ đang mở":"Chưa mở kỳ")}
        ${kpi("Chờ thẩm định",waiting)}
        ${kpi("Chậm, chưa thực hiện",late)}
        ${kpi("Văn bản triển khai chưa ban hành",build)}
      </div>
      <section class="nq-panel"><header><h4>Hệ thống lãnh đạo, chỉ đạo theo các cấp</h4><button type="button" class="nq-link" data-view="cay">Xem hệ thống văn bản</button></header>
        <div class="nq-tiers">${tiers}</div>${tbTier?`<div class="nq-tiers is-tb">${tbTier}</div>`:""}</section>
      ${unitRows?`<section class="nq-panel"><header><h4>Tình hình thực hiện của đơn vị</h4></header><div class="nq-table-wrap"><table class="nq-units"><thead><tr><th>Đơn vị</th><th>Chủ trì</th><th>Phối hợp</th>
        ${k?"<th>Đã gửi báo cáo kỳ</th><th>Chưa gửi</th><th>Trả lại</th>":""}<th>Chậm, chưa thực hiện</th><th>Văn bản chưa ban hành</th></tr></thead><tbody>${unitRows}</tbody></table></div></section>`:""}
      ${heatmap()}`;
  }

  // Bảng màu đơn vị theo kỳ: tỷ lệ nhiệm vụ hoàn thành, đúng tiến độ theo kết quả thẩm định.
  function heatmap(){
    const kys=state.ky.filter(k=>state.td.some(t=>t.ky_id===k.id)).slice(0,6).reverse();
    if(!kys.length)return"";
    const units=[...new Set(state.td.map(t=>t.don_vi).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"vi"));
    const cell=(u,k)=>{
      const list=state.td.filter(t=>t.ky_id===k.id&&t.don_vi===u);if(!list.length)return'<td class="hm-empty">—</td>';
      const ok=list.filter(t=>["hoan_thanh","dung_tien_do"].includes(t.muc)).length;const pct=Math.round(ok/list.length*100);
      const band=pct>=90?"hm-4":pct>=75?"hm-3":pct>=50?"hm-2":"hm-1";
      return `<td class="${band}" title="${esc(unitLabel(u))} · ${esc(k.ten)}: ${ok}/${list.length} nhiệm vụ hoàn thành, đúng tiến độ"><b>${pct}%</b><small>${ok}/${list.length}</small></td>`;
    };
    return `<section class="nq-panel"><header><h4>Kết quả thẩm định của đơn vị qua các kỳ hội nghị</h4>
      <span class="nq-legend"><i class="hm-1"></i>dưới 50%<i class="hm-2"></i>50–74%<i class="hm-3"></i>75–89%<i class="hm-4"></i>từ 90%</span></header>
      <div class="nq-table-wrap"><table class="nq-heat"><thead><tr><th>Đơn vị</th>${kys.map(k=>`<th>${esc(k.ten)}<small>${esc(KY_STATE[k.trang_thai])}</small></th>`).join("")}</tr></thead>
      <tbody>${units.map(u=>`<tr><th scope="row">${esc(unitLabel(u))}</th>${kys.map(k=>cell(u,k)).join("")}</tr>`).join("")}</tbody></table></div></section>`;
  }

  // ---------- Hệ thống văn bản ----------
  function viewTree(){
    const q=fold(state.query);
    const groups=[...new Set(state.vb.map(v=>v.nhom).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"vi"));
    const roots=state.vb.filter(v=>!v.parent_id||!vbById(v.parent_id)).sort((a,b)=>CAP_ORDER.indexOf(a.cap)-CAP_ORDER.indexOf(b.cap)||(a.thu_tu-b.thu_tu));
    const nodeText=v=>fold(`${v.so_hieu} ${v.trich_yeu} ${v.ten_ngan||""} ${itemsOf(v.id).map(n=>`${n.id} ${n.noi_dung}`).join(" ")}`);
    const matches=v=>(!state.nhom||v.nhom===state.nhom)&&(!q||nodeText(v).includes(q)||descendants(v.id).some(d=>nodeText(d).includes(q)));
    const shown=roots.filter(matches);
    const expanded=v=>state.openAll||!!q||state.open.has(v.id);
    const node=(v,depth)=>{
      const kids=children(v.id),its=itemsOf(v.id),all=subtreeItems(v.id);
      const ok=all.filter(n=>["hoan_thanh","dung_tien_do"].includes(currentMuc(n).muc)).length;
      const pct=all.length?Math.round(ok/all.length*100):null;
      const open=expanded(v);const has=kids.length||its.length;
      const bs=buildState(v);
      const build=bs?`<span class="nq-build is-${bs}">${bs==="issued"?"Đã ban hành văn bản triển khai":`${esc(unitLabel(v.don_vi_xay_dung))} chủ trì xây dựng văn bản triển khai${v.han_xay_dung?` · hạn ${esc(fmtISO(v.han_xay_dung))}`:""}${bs==="overdue"?" · quá hạn":""}`}</span>`:"";
      return `<li class="nq-node cap-${v.cap} ${active(v)?"":"is-off"}" id="nq-vb-${v.id}">
        <div class="nq-node-row">
          <button type="button" class="nq-toggle" data-action="toggle" data-vb="${v.id}" aria-expanded="${open}" ${has?"":"disabled"} aria-label="${open?"Thu gọn":"Mở rộng"} ${esc(v.so_hieu)}">${has?(open?"−":"+"):"·"}</button>
          <div class="nq-node-main"><div class="nq-node-tags"><span class="nq-cap">${esc(CAP[v.cap])}</span><span class="nq-loai">${esc(docTitle(v))}</span>
            ${v.co_quan?`<span class="nq-nhom">${esc(v.co_quan)}</span>`:""}${v.nhom?`<span class="nq-nhom is-group">${esc(v.nhom)}</span>`:""}${active(v)?"":'<span class="nq-nhom">Ngừng theo dõi</span>'}</div>
            <p>${esc(docShort(v))}</p>${build}${evidenceLink(v.minh_chung_path,v.minh_chung_ten)}</div>
          <div class="nq-node-side">${pct===null?"":`<span class="nq-progress"><i style="width:${pct}%"></i></span><small>${all.length} nhiệm vụ · ${pct}%</small>`}
            <div class="nq-node-actions"><button type="button" class="nq-link" data-action="new-child" data-vb="${v.id}">Thêm văn bản triển khai</button>
            <button type="button" class="nq-link" data-action="new-nv" data-vb="${v.id}">Thêm nhiệm vụ</button>
            <button type="button" class="nq-link" data-action="edit-vb" data-vb="${v.id}">Sửa</button></div></div>
        </div>
        ${open&&has?`<ul>${its.map(n=>itemRow(n)).join("")}${kids.map(c=>node(c,depth+1)).join("")}</ul>`:""}</li>`;
    };
    const tb=tbKetLuan();
    const tbOpen=state.openAll||state.open.has("tb");
    const tbShown=tb.filter(g=>!q||fold(`${g.so} ${g.doc}`).includes(q));
    const tbNode=!state.nhom&&tbShown.length?`<li class="nq-node cap-tb" id="nq-vb-tb"><div class="nq-node-row">
        <button type="button" class="nq-toggle" data-action="toggle" data-vb="tb" aria-expanded="${tbOpen}" aria-label="${tbOpen?"Thu gọn":"Mở rộng"} thông báo kết luận">${tbOpen?"−":"+"}</button>
        <div class="nq-node-main"><div class="nq-node-tags"><span class="nq-cap">Đảng ủy phường</span><span class="nq-loai">Thông báo kết luận của Ban Thường vụ, Thường trực Đảng ủy</span></div>
          <p>${tb.length} thông báo, ${tb.reduce((s,g)=>s+g.total,0)} nhiệm vụ đang theo dõi ở Tab Nhiệm vụ</p></div></div>
        ${tbOpen||q?`<ul>${tbShown.map(g=>`<li class="nq-tb"><div class="nq-item-main"><b class="nq-code">${esc(g.so)}</b>${g.doc&&g.doc!==g.so?`<p>${esc(g.doc)}</p>`:""}</div>
          <div class="nq-node-side"><span class="nq-progress"><i style="width:${g.total?Math.round(g.done/g.total*100):0}%"></i></span>
          <small>${g.done}/${g.total} hoàn thành${g.overdue?` · <span class="is-warn">${g.overdue} quá hạn</span>`:""}</small>
          <button type="button" class="nq-link" data-action="open-tb" data-so="${esc(g.so)}">Xem ở Tab Nhiệm vụ</button></div></li>`).join("")}</ul>`:""}</li>`:"";
    return `<div class="nq-toolbar"><label class="nq-search"><input type="search" id="nqSearch" placeholder="Tìm số hiệu, trích yếu, nội dung nhiệm vụ" aria-label="Tìm văn bản" value="${esc(state.query)}"></label>
        ${groups.length?`<select id="nqNhom" class="nq-select" aria-label="Nhóm theo dõi"><option value="">Tất cả nhóm</option>${groups.map(g=>`<option ${g===state.nhom?"selected":""}>${esc(g)}</option>`).join("")}</select>`:""}
        <button type="button" class="btn btn-ghost" data-action="toggle-all">${state.openAll?"Thu gọn tất cả":"Mở rộng tất cả"}</button>
        <button type="button" class="btn btn-ghost" data-action="import">Chuyển lại từ Google Sheets</button></div>
      <ul class="nq-tree">${shown.map(v=>node(v,0)).join("")}${tbNode}</ul>
      ${shown.length||tbNode?"":'<div class="nq-empty"><b>Không có văn bản phù hợp.</b></div>'}`;
  }
  function itemRow(n){
    const u=latestUpdate(n),cm=currentMuc(n),k=openKy();
    const partners=(n.don_vi_phoi_hop||[]).map(unitLabel).join("; ");
    const ks=k&&n.don_vi_chu_tri?kyStatus(n,k.id):"";
    return `<li class="nq-item ${n.dang_theo_doi===false?"is-off":""}" id="nq-row-${esc(n.id)}"><div class="nq-item-main">
        <div class="nq-node-tags"><span class="nq-code">${esc(n.id)}</span><span class="nq-loai">${n.loai==="chi_tieu"?"Chỉ tiêu":"Nhiệm vụ"}</span>
          ${n.han?`<span class="nq-nhom">Hạn ${esc(fmtISO(n.han))}</span>`:'<span class="nq-nhom">Thường xuyên</span>'}
          ${cm.muc?chip(cm.muc,`${cm.src==="td"?"Thẩm định":"Tự đánh giá"}: ${MUC[cm.muc]}`):""}${["missing","returned","waiting"].includes(ks)?statusChip(ks):""}</div>
        <p>${esc(n.noi_dung)}</p>${target(n,u)}
        <small><b>${esc(n.don_vi_chu_tri?unitLabel(n.don_vi_chu_tri):"Chưa giao đơn vị chủ trì")}</b>${partners?` · Phối hợp: ${esc(partners)}`:""}</small>
        ${u?`<details class="nq-last"><summary>Kết quả cập nhật gần nhất · ${esc(fmtDate(u.created_at))}</summary>${reportBlock(u)}</details>`:""}</div>
      <div class="nq-row-actions"><button type="button" class="nq-link" data-action="edit-nv" data-nv="${esc(n.id)}">${n.don_vi_chu_tri?"Sửa, giao đơn vị":"Giao đơn vị"}</button>
        ${n.don_vi_chu_tri?`<button type="button" class="nq-link" data-action="report" data-nv="${esc(n.id)}">Nhập thay</button>`:""}
        <button type="button" class="nq-link" data-action="history" data-nv="${esc(n.id)}">Lịch sử</button></div></li>`;
  }

  // ---------- Thẩm định kỳ ----------
  function viewReview(){
    if(!state.ky.length)return `<div class="nq-empty"><b>Chưa có kỳ đánh giá.</b><p>Mở kỳ theo ngày hội nghị Ban Chấp hành để đơn vị gửi báo cáo kết quả.</p>
      <div class="nq-empty-actions"><button type="button" class="btn btn-primary" data-action="new-ky">Mở kỳ đánh giá</button></div></div>`;
    const k=kyById(state.kySel)||state.ky[0];const locked=k.trang_thai==="da_chot";
    const base=activeItems().filter(n=>n.don_vi_chu_tri);
    const counts={missing:0,returned:0,waiting:0,hoan_thanh:0,dung_tien_do:0,cham:0,chua_thuc_hien:0};
    base.forEach(n=>{const s=kyStatus(n,k.id);counts[s]=(counts[s]||0)+1;});
    const vbOrder=new Map(state.vb.map((v,i)=>[v.id,i]));
    let list=[...base].sort((a,b)=>a.don_vi_chu_tri.localeCompare(b.don_vi_chu_tri,"vi")||(vbOrder.get(a.van_ban_id)-vbOrder.get(b.van_ban_id))||(a.thu_tu-b.thu_tu));
    if(state.tdUnit)list=list.filter(n=>n.don_vi_chu_tri===state.tdUnit);
    if(state.tdFilter)list=list.filter(n=>kyStatus(n,k.id)===state.tdFilter);
    const unitsAll=[...new Set(base.map(n=>n.don_vi_chu_tri))].sort((a,b)=>a.localeCompare(b,"vi"));
    const rows=list.map(n=>{
      const c=chotOf(n,k.id),t=tdOf(n,k.id),d=state.drafts[n.id]||{};
      const muc=d.muc??t?.muc??"";const nx=d.nhan_xet??t?.nhan_xet??"";
      return `<tr id="nq-td-${esc(n.id)}" class="${state.drafts[n.id]?"is-dirty":""}"><td>${breadcrumb(n.van_ban_id)}<p><b class="nq-code">${esc(n.id)}</b> ${esc(n.noi_dung)}</p>${target(n,c)}</td>
        <td><b>${esc(unitLabel(n.don_vi_chu_tri))}</b></td>
        <td>${c?reportBlock(c):'<span class="nq-chip is-missing">Chưa gửi báo cáo kỳ</span>'}
          ${c&&!locked&&c.danh_gia!=="tra_lai"?`<button type="button" class="nq-link is-danger" data-action="return" data-bc="${c.id}">Trả lại</button>`:""}</td>
        <td class="nq-td-cell">${locked?(t?`${chip(t.muc)}${t.nhan_xet?`<p>${esc(t.nhan_xet)}</p>`:""}`:"—"):`
          <select class="nq-select" data-td-muc="${esc(n.id)}" aria-label="Mức thẩm định ${esc(n.id)}"><option value="">Chọn mức</option>${Object.entries(MUC).map(([key,l])=>`<option value="${key}" ${muc===key?"selected":""}>${l}</option>`).join("")}</select>
          <textarea rows="2" data-td-nx="${esc(n.id)}" placeholder="Nhận xét" aria-label="Nhận xét ${esc(n.id)}">${esc(nx)}</textarea>
          ${t?`<small>Đã lưu: ${esc(MUC[t.muc])}</small>`:""}`}</td></tr>`;
    }).join("");
    const dirty=Object.keys(state.drafts).length;
    return `<div class="nq-review-head"><label class="nq-field is-inline"><span>Kỳ đánh giá</span><select id="nqKySel" class="nq-select">${state.ky.map(x=>`<option value="${x.id}" ${x.id===k.id?"selected":""}>${esc(x.ten)} · ${esc(KY_STATE[x.trang_thai])}</option>`).join("")}</select></label>
        <div class="nq-actions">${locked?`<button type="button" class="btn btn-primary" data-action="print-ky" data-ky="${k.id}">In kết quả thẩm định</button>`:`
          <button type="button" class="btn btn-ghost" data-action="accept-self" ${counts.waiting?"":"disabled"}>Lấy mức tự đánh giá cho nhiệm vụ chờ thẩm định</button>
          <button type="button" class="btn btn-primary" data-action="save-td" ${dirty?"":"disabled"}>Lưu thẩm định${dirty?` (${dirty})`:""}</button>
          ${k.trang_thai==="mo"?`<button type="button" class="btn btn-ghost" data-action="ky-state" data-state="tham_dinh">Kết thúc nhận báo cáo</button>`:""}
          <button type="button" class="btn btn-ghost" data-action="ky-close">Kết thúc kỳ đánh giá</button>`}</div></div>
      <div class="nq-kpis is-review">${kpi("Chưa gửi báo cáo kỳ",counts.missing,"missing","",state.tdFilter)}${kpi("Trả lại",counts.returned,"returned","",state.tdFilter)}${kpi("Chờ thẩm định",counts.waiting,"waiting","",state.tdFilter)}
        ${Object.entries(MUC).map(([key,l])=>kpi(l,counts[key]||0,key,"",state.tdFilter)).join("")}</div>
      <div class="nq-toolbar"><select id="nqTdUnit" class="nq-select" aria-label="Lọc đơn vị"><option value="">Tất cả đơn vị</option>${unitsAll.map(u=>`<option value="${esc(u)}" ${u===state.tdUnit?"selected":""}>${esc(unitLabel(u))}</option>`).join("")}</select>
        ${state.tdFilter||state.tdUnit?'<button type="button" class="btn btn-ghost" data-action="clear-td">Bỏ lọc</button>':""}</div>
      <div class="nq-table-wrap"><table class="nq-table nq-review"><thead><tr><th>Nhiệm vụ</th><th>Đơn vị chủ trì</th><th>Báo cáo kết quả kỳ</th><th>Thẩm định</th></tr></thead>
      <tbody>${rows||'<tr><td colspan="4" class="nq-empty-cell">Không có nhiệm vụ phù hợp.</td></tr>'}</tbody></table></div>`;
  }

  // ---------- Kỳ hội nghị ----------
  function viewKy(){
    const its=activeItems().filter(n=>n.don_vi_chu_tri);
    const rows=state.ky.map(k=>{
      const sent=its.filter(n=>{const c=chotOf(n,k.id);return c&&c.danh_gia!=="tra_lai";}).length,done=state.td.filter(t=>t.ky_id===k.id).length;
      return `<tr><th scope="row">${esc(k.ten)}</th><td>${esc(fmtISO(k.tu_ngay))} – ${esc(fmtISO(k.den_ngay))}</td><td>${esc(fmtISO(k.han_bao_cao))}</td>
        <td>${esc(fmtISO(k.ngay_hoi_nghi)||"—")}</td><td><span class="nq-chip ${k.trang_thai==="da_chot"?"is-done":k.trang_thai==="mo"?"is-doing":"is-wait"}">${esc(KY_STATE[k.trang_thai])}</span></td>
        <td>${sent}/${its.length}</td><td>${done}</td>
        <td><div class="nq-row-actions">${k.trang_thai==="da_chot"?`<button type="button" class="nq-link" data-action="print-ky" data-ky="${k.id}">In kết quả</button>`:`<button type="button" class="nq-link" data-action="edit-ky" data-ky="${k.id}">Sửa</button>`}
          <button type="button" class="nq-link" data-action="review-ky" data-ky="${k.id}">Thẩm định</button></div></td></tr>`;
    }).join("");
    return `<div class="nq-toolbar"><button type="button" class="btn btn-primary" data-action="new-ky" ${openKy()?"disabled":""}>Mở kỳ đánh giá mới</button></div>
      <section class="nq-panel"><div class="nq-table-wrap"><table class="nq-units nq-ky"><thead><tr><th>Kỳ hội nghị</th><th>Thời gian</th><th>Hạn báo cáo</th><th>Ngày hội nghị</th><th>Trạng thái</th><th>Đã gửi báo cáo kỳ</th><th>Đã thẩm định</th><th>Thao tác</th></tr></thead>
      <tbody>${rows||'<tr><td colspan="8" class="nq-empty-cell">Chưa có kỳ đánh giá.</td></tr>'}</tbody></table></div></section>`;
  }

  // ================= Đơn vị =================
  function unitSummary(){
    const unit=myUnit(),k=openKy();
    const mine=activeItems().filter(n=>unitRole(n));
    const lead=mine.filter(n=>unitRole(n)==="chu_tri");
    const st=n=>{if(unitRole(n)!=="chu_tri"||!k)return"";const c=chotOf(n,k.id);return !c?"missing":c.danh_gia==="tra_lai"?"returned":"sent";};
    const build=activeVb().filter(v=>v.don_vi_xay_dung===unit);
    return {unit,k,mine,lead,st,build,missing:lead.filter(n=>st(n)==="missing").length,returned:lead.filter(n=>st(n)==="returned").length,
      sent:lead.filter(n=>st(n)==="sent").length,buildPending:build.filter(v=>buildState(v)!=="issued").length};
  }
  function renderUnit(){
    const s=unitSummary();
    const show=n=>!state.filter||(state.filter==="build"?false:state.filter==="partner"?unitRole(n)==="phoi_hop":s.st(n)===state.filter);
    const buildCards=s.build.filter(v=>!state.filter||(state.filter==="build"&&buildState(v)!=="issued")).map(v=>{
      const bs=buildState(v),done=builtChildren(v);
      return `<article class="nq-build-card is-${bs}" id="nq-build-${v.id}">${breadcrumb(v.id)}<div class="nq-build-main"><span class="nq-ctr-title">Văn bản được giao chủ trì xây dựng văn bản triển khai</span>
        <p>${esc(docShort(v))}</p>
        ${done.length?done.map(c=>`<span class="nq-ctr-line"><span class="nq-chip is-done">Đã ban hành</span>${esc(docTitle(c))}</span>${evidenceLink(c.minh_chung_path,c.minh_chung_ten)}`).join("")
          :`<span class="nq-ctr-line"><span class="nq-chip ${bs==="overdue"?"is-returned":"is-missing"}">${bs==="overdue"?"Quá hạn ban hành":"Chưa ban hành"}</span>${v.han_xay_dung?`Hạn ${esc(fmtISO(v.han_xay_dung))}`:""}</span>`}</div>
        <button type="button" class="btn ${done.length?"btn-ghost":"btn-primary"} nq-report-button" data-action="ban-hanh" data-vb="${v.id}">${done.length?"Báo cáo thêm văn bản":"Báo cáo ban hành"}</button></article>`;
    }).join("");
    const byVb=new Map();s.mine.filter(show).forEach(n=>{const l=byVb.get(n.van_ban_id)||[];l.push(n);byVb.set(n.van_ban_id,l);});
    const groups=[...byVb.entries()].map(([vbId,list])=>`<section class="nq-unit-doc"><header>${breadcrumb(vbId)}<h4>${esc(docShort(vbById(vbId)))}</h4></header>${list.map(n=>unitItem(n,s)).join("")}</section>`).join("");
    const lastClosed=state.ky.find(k=>k.trang_thai==="da_chot");
    return `<header class="nq-hero"><div><span class="nq-eyebrow">${esc(unitLabel(s.unit))}</span><h3>Nghị quyết, chương trình, kế hoạch đơn vị thực hiện</h3>${kyBanner()}</div></header>
      <div class="nq-kpis is-unit">${kpi("Nhiệm vụ được giao",s.mine.length,"",`${s.lead.length} chủ trì · ${s.mine.length-s.lead.length} phối hợp`)}
        ${s.k?kpi("Đã gửi báo cáo kỳ",`${s.sent}/${s.lead.length}`,"sent"):""}${s.k?kpi("Chưa gửi báo cáo kỳ",s.missing,"missing"):""}
        ${kpi("Bị trả lại",s.returned,"returned")}${s.build.length?kpi("Văn bản phải ban hành",s.buildPending,"build"):""}
        ${lastClosed?kpi("Kết quả thẩm định gần nhất",unitScore(s.unit,lastClosed),"",`Hoàn thành, đúng tiến độ · ${esc(kyShort(lastClosed))}`):""}</div>
      ${state.filter?`<div class="nq-toolbar"><button type="button" class="btn btn-ghost" data-action="clear-filter">Xem tất cả</button></div>`:""}
      ${buildCards?`<div class="nq-build-list">${buildCards}</div>`:""}
      ${groups||(buildCards?"":'<div class="nq-empty"><b>'+(s.mine.length?"Không có nội dung phù hợp.":"Đơn vị chưa được giao nhiệm vụ thực hiện Nghị quyết, chương trình.")+'</b></div>')}`;
  }
  function unitScore(unit,k){
    const list=state.td.filter(t=>t.ky_id===k.id&&t.don_vi===unit);if(!list.length)return"—";
    return `${Math.round(list.filter(t=>["hoan_thanh","dung_tien_do"].includes(t.muc)).length/list.length*100)}%`;
  }
  function unitItem(n,s){
    const role=unitRole(n);
    const mine=state.bc.find(r=>r.nhiem_vu_id===n.id&&(r.don_vi===s.unit||(role==="chu_tri"&&r.nguon==="google_sheets")))||null;
    const st=s.st(n),chot=s.k&&role==="chu_tri"?chotOf(n,s.k.id):null;
    const td=lastTd(n);
    const partnerNotes=role==="chu_tri"?latestPartners(n):[];
    const lead=role==="phoi_hop"?latestUpdate(n):null;
    const shown=chot&&mine&&new Date(mine.created_at)>new Date(chot.created_at)?mine:chot||mine;
    return `<article class="nq-unit-item ${st==="returned"?"is-returned":""}" id="nq-item-${esc(n.id)}">
      <div class="nq-unit-main"><div class="nq-node-tags"><span class="nq-code">${esc(n.id)}</span><span class="nq-role ${role==="chu_tri"?"is-lead":""}">${role==="chu_tri"?"Chủ trì":"Phối hợp"}</span>
        <span class="nq-loai">${n.loai==="chi_tieu"?"Chỉ tiêu":"Nhiệm vụ"}</span>${n.han?`<span class="nq-nhom">Hạn ${esc(fmtISO(n.han))}</span>`:'<span class="nq-nhom">Thường xuyên</span>'}
        ${st==="sent"?'<span class="nq-chip is-wait">Đã gửi báo cáo kỳ</span>':st==="missing"?'<span class="nq-chip is-missing">Chưa gửi báo cáo kỳ</span>':st==="returned"?'<span class="nq-chip is-returned">Báo cáo kỳ bị trả lại</span>':""}
        ${td?chip(td.muc,`Thẩm định ${kyShort(td.ky)}: ${MUC[td.muc]}`):""}</div>
      <p>${esc(n.noi_dung)}</p>${target(n,shown)}
      ${shown?reportBlock(shown,{author:false}):'<span class="nq-sent">Chưa cập nhật kết quả</span>'}
      ${shown?`<span class="nq-sent">${shown.chot?"Gửi báo cáo kỳ":"Cập nhật"} ngày ${esc(fmtDate(shown.created_at))}</span>`:""}
      ${td?.nhan_xet?`<div class="nq-partner"><b>Nhận xét thẩm định:</b> ${esc(td.nhan_xet)}</div>`:""}
      ${partnerNotes.map(r=>`<div class="nq-partner"><b>Ý kiến phối hợp – ${esc(unitLabel(r.don_vi))}:</b> ${esc(r.ket_qua)}${evidenceLink(r.minh_chung_path,r.minh_chung_ten)}</div>`).join("")}
      ${lead&&lead.nguon==="he_thong"?`<div class="nq-partner"><b>Kết quả của đơn vị chủ trì – ${esc(unitLabel(n.don_vi_chu_tri))}:</b> ${esc(lead.ket_qua)}</div>`:""}</div>
      <div class="nq-unit-buttons"><button type="button" class="btn btn-ghost nq-report-button" data-action="update" data-nv="${esc(n.id)}">${role==="chu_tri"?"Cập nhật kết quả":"Gửi ý kiến phối hợp"}</button>
        ${role==="chu_tri"&&s.k?`<button type="button" class="btn ${st==="sent"?"btn-ghost":"btn-primary"} nq-report-button" data-action="chot" data-nv="${esc(n.id)}">${st==="returned"?"Gửi lại báo cáo kỳ":st==="sent"?"Gửi báo cáo bổ sung":"Gửi báo cáo kỳ"}</button>`:""}</div></article>`;
  }
  function latestPartners(n){
    const map=new Map();
    state.bc.filter(r=>r.nhiem_vu_id===n.id&&r.vai_tro==="phoi_hop").forEach(r=>{if(!map.has(r.don_vi))map.set(r.don_vi,r);});
    return [...map.values()];
  }
  function paintBadge(){
    const nav=document.querySelector('.nav-item[data-page="resolutions"]');if(!nav)return;
    let badge=nav.querySelector(".nq-nav-badge");
    if(!badge){badge=document.createElement("span");badge.className="pm-nav-count nq-nav-badge";nav.append(badge);}
    let n=0;if(state.loaded&&isUnit()){const s=unitSummary();n=s.missing+s.returned+s.buildPending;}
    badge.textContent=String(n);badge.hidden=!n;
    nav.title=n?`Theo dõi Nghị quyết – còn ${n} việc cần báo cáo`:"Theo dõi Nghị quyết";
  }

  // ================= Hộp thoại, biểu mẫu =================
  function ensureDialog(id,cls="nq-dialog"){
    let dialog=$(id);
    if(!dialog){dialog=document.createElement("dialog");dialog.id=id;document.body.append(dialog);
      dialog.addEventListener("click",event=>{if(event.target===dialog)dialog.close();});}
    dialog.className=cls;return dialog;
  }
  function formDialog(title,fields,submitLabel,onSubmit,cls="nq-dialog is-form"){
    const dialog=ensureDialog("nqFormDialog",cls);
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
      catch(err){error.textContent=friendly(err);error.hidden=false;}
      finally{state.saving=false;button.disabled=false;button.textContent=text;}
    };
    if(!dialog.open)dialog.showModal();
    form.querySelector(".nq-form-body input:not([type=hidden]):not([readonly]):not([type=file]),.nq-form-body textarea,.nq-form-body select")?.focus();
    return form;
  }
  function friendly(err){
    const m=String(err?.message||err||"");
    if(/duplicate key|unique/i.test(m))return"Số hiệu văn bản hoặc mã đã có trong danh mục.";
    if(/row-level security|permission/i.test(m))return"Tài khoản không có quyền thực hiện thao tác này.";
    return m||"Chưa lưu được.";
  }
  const field=(label,control,cls="")=>`<label class="nq-field ${cls}"><span>${label}</span>${control}</label>`;
  const val=(form,name)=>String(form.elements[name]?.value||"").trim();
  function need(form,name,message){const value=val(form,name);if(!value){form.elements[name]?.focus();throw Error(message);}return value;}
  const dateInput=(name,value)=>`<input name="${name}" inputmode="numeric" placeholder="dd/mm/yyyy" autocomplete="off" value="${esc(fmtISO(value))}">`;
  function dateValue(form,name,label,required){
    const raw=val(form,name);
    if(!raw){if(required){form.elements[name].focus();throw Error(`Chưa nhập ${label}.`);}return null;}
    const iso=parseVnDate(raw);if(!iso){form.elements[name].focus();throw Error(`${label[0].toUpperCase()+label.slice(1)} không hợp lệ.`);}
    return iso;
  }
  async function must(result){if(result.error)throw result.error;return result.data;}
  const fileField=(current,label="Tệp minh chứng")=>`<div class="nq-field"><span>${label}</span><label class="nq-file"><input name="tep" type="file" accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png">
    <span class="nq-file-button">Chọn tệp</span><span class="nq-file-name">${esc(current||"Chưa chọn tệp")}</span></label></div>`;
  function bindFile(form){form.elements.tep?.addEventListener("change",()=>{delete form.dataset.keepFile;form.querySelector(".nq-file-name").textContent=form.elements.tep.files[0]?.name||"Chưa chọn tệp";});}
  async function uploadFile(folder,file){
    if(file.size>MAX_FILE)throw Error("Tệp vượt quá 10 MB.");
    if(!/\.(pdf|docx?|xlsx?|jpe?g|png)$/i.test(file.name))throw Error("Tệp đính kèm không hợp lệ.");
    const safe=file.name.normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/đ/g,"d").replace(/Đ/g,"D").replace(/[^a-zA-Z0-9._-]+/g,"-");
    const path=`${folder}/${profile()?.id||"tk"}/${Date.now()}-${safe}`;
    const upload=await client().storage.from(BUCKET).upload(path,file,{upsert:false});
    if(upload.error)throw upload.error;
    return path;
  }
  async function openFile(path){
    const view=window.open("","_blank");
    try{
      const {data,error}=await client().storage.from(BUCKET).createSignedUrl(path,300);
      if(error)throw error;
      if(view)view.location.href=data.signedUrl;else window.location.assign(data.signedUrl);
    }catch(error){view?.close();toast("Không mở được tệp",error.message||"");}
  }
  const unitOptions=(selected,blank="Chưa giao")=>`<option value="">${blank}</option>`+UNITS.map(([key,label])=>`<option value="${esc(key)}" ${key===selected?"selected":""}>${esc(label)}</option>`).join("");
  function parentOptions(selfId,selected){
    const banned=new Set(selfId?[selfId,...descendants(selfId).map(v=>v.id)]:[]);
    const out=[];const walk=(list,depth)=>list.forEach(v=>{if(banned.has(v.id))return;
      out.push(`<option value="${v.id}" ${v.id===selected?"selected":""}>${"— ".repeat(depth)}${esc(CAP[v.cap])} · ${esc(v.so_hieu)} · ${esc(docShort(v).slice(0,70))}</option>`);
      walk(state.vb.filter(c=>c.parent_id===v.id),depth+1);});
    walk(state.vb.filter(v=>!v.parent_id),0);
    return `<option value="">Không có (văn bản gốc)</option>${out.join("")}`;
  }

  function editVb(vbId,parentId){
    const v=vbById(vbId),parent=vbById(parentId||v?.parent_id);
    const cap=v?.cap||(parent?CAP_ORDER[Math.min(CAP_ORDER.indexOf(parent.cap)+1,2)]:"trung_uong");
    const groups=[...new Set(state.vb.map(x=>x.nhom).filter(Boolean))];
    const form=formDialog(v?"Sửa văn bản":parent?"Thêm văn bản triển khai":"Thêm văn bản",
      `${parent&&!v?`<div class="nq-form-context">${breadcrumb(parent.id)}</div>`:""}
      <div class="nq-grid-2">${field("Cấp ban hành",`<select name="cap">${CAP_ORDER.map(c=>`<option value="${c}" ${c===cap?"selected":""}>${CAP[c]}</option>`).join("")}</select>`)}
      ${field("Loại văn bản",`<select name="loai"><option value="">Chọn loại</option>${Object.entries(LOAI).map(([key,l])=>`<option value="${key}" ${v?.loai===key?"selected":""}>${l}</option>`).join("")}</select>`)}</div>
      <div class="nq-grid-2">${field("Số hiệu",`<input name="so_hieu" value="${esc(v?.so_hieu||"")}" placeholder="57-NQ/TW">`)}${field("Ngày ban hành",dateInput("ngay",v?.ngay))}</div>
      ${field("Cơ quan ban hành",`<input name="co_quan" value="${esc(v?.co_quan||"")}" placeholder="Bộ Chính trị, Ban Thường vụ Thành ủy, Ban Chấp hành Đảng bộ phường">`)}
      ${field("Trích yếu",`<textarea name="trich_yeu" rows="3">${esc(v?.trich_yeu||"")}</textarea>`)}
      <div class="nq-grid-2">${field("Tên ngắn",`<input name="ten_ngan" value="${esc(v?.ten_ngan||"")}">`)}
        ${field("Nhóm theo dõi",`<input name="nhom" list="nqNhomList" value="${esc(v?.nhom??parent?.nhom??"")}" placeholder="11 Nghị quyết, Nghị quyết năm 2027"><datalist id="nqNhomList">${groups.map(g=>`<option value="${esc(g)}">`).join("")}</datalist>`)}</div>
      ${field("Văn bản cấp trên được triển khai",`<select name="parent_id">${parentOptions(v?.id,parent?.id)}</select>`)}
      <fieldset class="nq-field nq-fieldset"><legend>Giao xây dựng văn bản triển khai của Đảng ủy phường</legend>
        <div class="nq-grid-2">${field("Đơn vị chủ trì xây dựng",`<select name="don_vi_xay_dung">${unitOptions(v?.don_vi_xay_dung,"Không giao")}</select>`)}${field("Hạn ban hành",dateInput("han_xay_dung",v?.han_xay_dung))}</div></fieldset>
      ${fileField(v?.minh_chung_ten,"Tệp văn bản")}
      <div class="nq-field-row">${field("Thứ tự",`<input name="thu_tu" type="number" min="0" value="${esc(v?.thu_tu??(state.vb.filter(x=>x.parent_id===(parent?.id||null)).length+1))}">`)}
        <label class="nq-check"><input type="checkbox" name="dang_theo_doi" ${v?.dang_theo_doi===false?"":"checked"}> Đang theo dõi</label></div>`,
      "Lưu",async form=>{
        const ngay=dateValue(form,"ngay","ngày ban hành",false);
        const row={cap:val(form,"cap"),loai:need(form,"loai","Chưa chọn loại văn bản."),so_hieu:need(form,"so_hieu","Chưa nhập số hiệu."),ngay,
          co_quan:val(form,"co_quan")||null,trich_yeu:need(form,"trich_yeu","Chưa nhập trích yếu."),ten_ngan:val(form,"ten_ngan")||null,
          nhom:val(form,"nhom")||null,nam:ngay?Number(ngay.slice(0,4)):null,parent_id:val(form,"parent_id")||null,
          don_vi_xay_dung:val(form,"don_vi_xay_dung")||null,han_xay_dung:dateValue(form,"han_xay_dung","hạn ban hành",false),
          thu_tu:Number(val(form,"thu_tu")||0),dang_theo_doi:form.elements.dang_theo_doi.checked};
        if(row.parent_id){const p=vbById(row.parent_id);if(p&&CAP_ORDER.indexOf(row.cap)<CAP_ORDER.indexOf(p.cap))throw Error("Cấp ban hành không được cao hơn văn bản cấp trên.");}
        let saved;
        if(v)saved=(await must(await client().from("ld_van_ban").update(row).eq("id",v.id).select()))[0];
        else saved=(await must(await client().from("ld_van_ban").insert(row).select()))[0];
        const file=form.elements.tep.files[0];
        if(file&&saved){const path=await uploadFile(`vb-${saved.id}`,file);await must(await client().from("ld_van_ban").update({minh_chung_path:path,minh_chung_ten:file.name}).eq("id",saved.id).select());}
        if(saved?.parent_id)chain(saved.parent_id).forEach(x=>state.open.add(x.id));
        if(!v&&saved)state.view="cay";
        toast(v?"Đã lưu văn bản":"Đã thêm văn bản",row.so_hieu);
        await load(true);
      });
    bindFile(form);
  }
  function nextItemId(vbId){
    const v=vbById(vbId);const its=itemsOf(vbId);const sample=its[0]?.id?.match(/^(.*?)-(\d+)$/);
    const prefix=sample?sample[1]:String(v?.so_hieu||"NV").replace(/[^A-Za-z0-9]+/g,"").slice(0,10)||"NV";
    let n=its.length+1;while(state.nv.some(i=>i.id===`${prefix}-${n}`))n++;
    return `${prefix}-${n}`;
  }
  function editNv(nvId,vbId){
    const n=state.nv.find(x=>x.id===nvId);vbId=n?.van_ban_id||vbId;
    const partners=new Set(n?.don_vi_phoi_hop||[]);
    const form=formDialog(n?`Nhiệm vụ ${n.id}`:"Thêm nhiệm vụ, chỉ tiêu",
      `<div class="nq-form-context">${breadcrumb(vbId)}</div>
      <div class="nq-grid-2">${field("Mã",`<input name="id" value="${esc(n?.id||nextItemId(vbId))}" ${n?"readonly":""}>`)}
        ${field("Loại",`<select name="loai"><option value="nhiem_vu" ${n?.loai!=="chi_tieu"?"selected":""}>Nhiệm vụ</option><option value="chi_tieu" ${n?.loai==="chi_tieu"?"selected":""}>Chỉ tiêu</option></select>`)}</div>
      ${field("Nội dung",`<textarea name="noi_dung" rows="4">${esc(n?.noi_dung||"")}</textarea>`)}
      <div class="nq-grid-2 nq-target-fields">${field("Mục tiêu",`<input name="muc_tieu" inputmode="decimal" value="${esc(n?.muc_tieu??"")}">`)}${field("Đơn vị tính",`<input name="don_vi_tinh" value="${esc(n?.don_vi_tinh||"")}" placeholder="%, cuộc, đảng viên">`)}</div>
      <div class="nq-grid-2">${field("Hạn hoàn thành",dateInput("han",n?.han))}${field("Đơn vị chủ trì",`<select name="don_vi_chu_tri">${unitOptions(n?.don_vi_chu_tri)}</select>`)}</div>
      <fieldset class="nq-field"><legend>Đơn vị phối hợp</legend><div class="nq-checks">${UNITS.map(([key,label])=>`<label class="nq-check"><input type="checkbox" name="phoi_hop" value="${esc(key)}" ${partners.has(key)?"checked":""}> ${esc(label)}</label>`).join("")}</div></fieldset>
      <label class="nq-check"><input type="checkbox" name="dang_theo_doi" ${n?.dang_theo_doi===false?"":"checked"}> Đang theo dõi</label>`,
      "Lưu",async form=>{
        const loai=val(form,"loai"),lead=val(form,"don_vi_chu_tri")||null;
        let muc=null;if(loai==="chi_tieu"){const raw=val(form,"muc_tieu").replace(",",".");muc=Number(raw);if(!raw||!Number.isFinite(muc))throw Error("Chỉ tiêu phải có mục tiêu bằng số.");}
        const row={loai,noi_dung:need(form,"noi_dung","Chưa nhập nội dung."),muc_tieu:muc,don_vi_tinh:loai==="chi_tieu"?(val(form,"don_vi_tinh")||null):null,
          han:dateValue(form,"han","hạn hoàn thành",false),don_vi_chu_tri:lead,
          don_vi_phoi_hop:[...form.querySelectorAll("[name=phoi_hop]:checked")].map(i=>i.value).filter(x=>x!==lead),dang_theo_doi:form.elements.dang_theo_doi.checked};
        if(n)await must(await client().from("ld_nhiem_vu").update(row).eq("id",n.id).select());
        else{
          const id=need(form,"id","Chưa nhập mã.");
          if(!/^[A-Za-z0-9._-]{1,40}$/.test(id))throw Error("Mã chỉ gồm chữ không dấu, số, dấu chấm, gạch.");
          if(state.nv.some(i=>i.id===id))throw Error("Mã nhiệm vụ đã có.");
          await must(await client().from("ld_nhiem_vu").insert({...row,id,van_ban_id:vbId,thu_tu:itemsOf(vbId).length+1}).select());
        }
        chain(vbId).forEach(x=>state.open.add(x.id));
        toast("Đã lưu nhiệm vụ",n?.id||"");await load(true);
      });
    const sync=()=>{form.querySelector(".nq-target-fields").hidden=form.elements.loai.value!=="chi_tieu";};
    form.elements.loai.addEventListener("change",sync);sync();
  }
  function editKy(kyId){
    const k=kyById(kyId);
    const d=vnNow();const q=Math.floor(d.getMonth()/3);const y=d.getFullYear();
    const qs=["I","II","III","IV"];const from=`${y}-${pad(q*3+1)}-01`;const toD=new Date(y,q*3+3,0);const to=`${y}-${pad(toD.getMonth()+1)}-${pad(toD.getDate())}`;
    formDialog(k?"Sửa kỳ đánh giá":"Mở kỳ đánh giá mới",
      `${field("Tên kỳ",`<input name="ten" value="${esc(k?.ten||`Hội nghị Ban Chấp hành Đảng bộ phường quý ${qs[q]}/${y}`)}">`)}
      <div class="nq-grid-2">${field("Từ ngày",dateInput("tu_ngay",k?.tu_ngay||from))}${field("Đến ngày",dateInput("den_ngay",k?.den_ngay||to))}</div>
      <div class="nq-grid-2">${field("Hạn đơn vị gửi báo cáo",dateInput("han_bao_cao",k?.han_bao_cao||`${to.slice(0,8)}20`))}${field("Ngày hội nghị",dateInput("ngay_hoi_nghi",k?.ngay_hoi_nghi))}</div>`,
      k?"Lưu":"Mở kỳ",async form=>{
        const row={ten:need(form,"ten","Chưa nhập tên kỳ."),tu_ngay:dateValue(form,"tu_ngay","từ ngày",true),den_ngay:dateValue(form,"den_ngay","đến ngày",true),
          han_bao_cao:dateValue(form,"han_bao_cao","hạn gửi báo cáo",true),ngay_hoi_nghi:dateValue(form,"ngay_hoi_nghi","ngày hội nghị",false)};
        if(row.tu_ngay>row.den_ngay)throw Error("Từ ngày phải trước đến ngày.");
        if(k)await must(await client().from("ld_ky_danh_gia").update(row).eq("id",k.id).select());
        else{if(openKy())throw Error("Đang có kỳ mở, cần kết thúc kỳ đang mở trước.");const saved=await must(await client().from("ld_ky_danh_gia").insert({...row,trang_thai:"mo"}).select());state.kySel=saved?.[0]?.id||"";}
        toast(k?"Đã lưu kỳ đánh giá":"Đã mở kỳ đánh giá",row.ten);await load(true);
      });
  }
  function setKyState(next){
    const k=kyById(state.kySel);if(!k)return;
    if(Object.keys(state.drafts).length){toast("Còn thẩm định chưa lưu","Lưu thẩm định trước khi chuyển trạng thái kỳ.");return;}
    const closing=next==="da_chot";
    const pending=activeItems().filter(n=>n.don_vi_chu_tri&&!tdOf(n,k.id)).length;
    formDialog(closing?"Kết thúc kỳ đánh giá":"Kết thúc nhận báo cáo",
      `<div class="nq-form-context"><b>${esc(k.ten)}</b><p>${closing?`Sau khi kết thúc kỳ, kết quả thẩm định được lưu cố định và đơn vị xem được kết quả của mình.${pending?` Còn ${pending} nhiệm vụ chưa thẩm định.`:""}`:"Đơn vị không gửi thêm báo cáo kết quả cho kỳ này; vẫn cập nhật kết quả cho kỳ sau."}</p></div>`,
      closing?"Kết thúc kỳ đánh giá":"Kết thúc nhận báo cáo",async()=>{
        await must(await client().from("ld_ky_danh_gia").update({trang_thai:next}).eq("id",k.id).select());
        toast(closing?"Đã kết thúc kỳ đánh giá":"Đã kết thúc nhận báo cáo",k.ten);await load(true);
      });
  }
  async function saveTd(){
    const k=kyById(state.kySel);
    const items=Object.entries(state.drafts).map(([id,d])=>{const t=tdOf({id},k.id);return {nhiem_vu_id:id,muc:d.muc??t?.muc??"",nhan_xet:d.nhan_xet??t?.nhan_xet??""};});
    const bad=items.find(i=>!i.muc);if(bad){toast("Chưa chọn mức thẩm định",bad.nhiem_vu_id);document.querySelector(`[data-td-muc="${CSS.escape(bad.nhiem_vu_id)}"]`)?.focus();return;}
    const noNote=items.find(i=>["cham","chua_thuc_hien"].includes(i.muc)&&!String(i.nhan_xet).trim());
    if(noNote){toast("Cần nhận xét",`${noNote.nhiem_vu_id}: mức chậm tiến độ, chưa thực hiện phải có nhận xét.`);document.querySelector(`[data-td-nx="${CSS.escape(noNote.nhiem_vu_id)}"]`)?.focus();return;}
    try{
      const n=await must(await client().rpc("ld_tham_dinh",{p_ky_id:k.id,p_items:items}));
      state.drafts={};toast("Đã lưu thẩm định",`${n} nhiệm vụ`);await load(true);
    }catch(error){toast("Chưa lưu được thẩm định",friendly(error));}
  }
  function acceptSelf(){
    const k=kyById(state.kySel);
    activeItems().filter(n=>n.don_vi_chu_tri&&kyStatus(n,k.id)==="waiting").forEach(n=>{
      state.drafts[n.id]={muc:chotOf(n,k.id).tu_danh_gia,nhan_xet:state.drafts[n.id]?.nhan_xet??""};
    });
    render();
  }

  // Đơn vị cập nhật kết quả / gửi báo cáo kết quả kỳ; VPĐU, UBKT nhập thay.
  function reportForm(nvId,chot=false){
    const n=state.nv.find(x=>x.id===nvId);if(!n)return;
    const admin=!isUnit();const role=admin?"chu_tri":unitRole(n);const k=openKy();
    const unit=admin?n.don_vi_chu_tri:myUnit();
    const latest=state.bc.find(r=>r.nhiem_vu_id===n.id&&(r.don_vi===unit||(role==="chu_tri"&&r.nguon==="google_sheets")))||null;
    const returned=chot&&k?chotOf(n,k.id):null;
    const unitChoices=admin?[n.don_vi_chu_tri,...(n.don_vi_phoi_hop||[])].filter(Boolean):[];
    const title=chot?`Báo cáo kết quả · ${k?.ten||""}`:role==="phoi_hop"?"Ý kiến phối hợp":"Cập nhật kết quả thực hiện";
    const leadRep=role==="phoi_hop"?latestUpdate(n):null;
    const form=formDialog(title,
      `<div class="nq-form-context">${breadcrumb(n.van_ban_id)}<p><b>${esc(n.id)}.</b> ${esc(n.noi_dung)}</p>
        ${n.loai==="chi_tieu"?`<p><b>Chỉ tiêu:</b> ${esc(n.muc_tieu)} ${esc(n.don_vi_tinh||"")}</p>`:""}
        ${leadRep&&leadRep.nguon==="he_thong"?`<p><b>Kết quả của đơn vị chủ trì:</b> ${esc(leadRep.ket_qua)}</p>`:""}
        ${returned?.danh_gia==="tra_lai"?`<div class="nq-return"><b>Lý do trả lại:</b> ${esc(returned.danh_gia_ghi_chu||"")}</div>`:""}</div>`+
      (admin&&unitChoices.length>1&&!chot?field("Đơn vị",`<select name="don_vi">${unitChoices.map(u=>`<option value="${esc(u)}">${esc(unitLabel(u))}</option>`).join("")}</select>`):"")+
      field(chot?"Tự đánh giá kết quả trong kỳ":"Tình hình thực hiện",`<select name="tu_danh_gia"><option value="">Chọn mức</option>${Object.entries(MUC).map(([key,l])=>`<option value="${key}">${l}</option>`).join("")}</select>`)+
      field("Kết quả thực hiện",`<textarea name="ket_qua" rows="7"></textarea>`)+
      (latest?`<button type="button" class="nq-link" data-previous>Dùng nội dung ${latest.nguon==="google_sheets"?"chuyển từ Google Sheets":`cập nhật ngày ${esc(fmtDate(latest.created_at))}`}</button>`:"")+
      (n.loai==="chi_tieu"&&role==="chu_tri"?field(`Số liệu đạt được${n.don_vi_tinh?` (${esc(n.don_vi_tinh)})`:""}`,`<input name="so_lieu" inputmode="decimal">`):"")+
      field("Văn bản (số, ngày, trích yếu)",`<input name="van_ban">`)+fileField(""),
      chot?"Gửi báo cáo":"Gửi cập nhật",async form=>{
        const tu=need(form,"tu_danh_gia",chot?"Chưa chọn mức tự đánh giá.":"Chưa chọn tình hình thực hiện.");
        const kq=need(form,"ket_qua","Chưa nhập kết quả thực hiện.");
        let so=null;if(form.elements.so_lieu){const raw=val(form,"so_lieu").replace(",",".");if(!raw)throw Error("Chưa nhập số liệu đạt được.");so=Number(raw);if(!Number.isFinite(so))throw Error("Số liệu phải là số.");}
        const file=form.elements.tep.files[0];
        const payload={nhiem_vu_id:n.id,tu_danh_gia:tu,ket_qua:kq,so_lieu:so,van_ban:val(form,"van_ban")||null,chot};
        if(file){payload.minh_chung_path=await uploadFile(n.id,file);payload.minh_chung_ten=file.name;}
        else if(form.dataset.keepFile&&latest?.minh_chung_path){payload.minh_chung_path=latest.minh_chung_path;payload.minh_chung_ten=latest.minh_chung_ten;}
        if(admin)payload.don_vi=val(form,"don_vi")||n.don_vi_chu_tri;
        const saved=await must(await client().rpc("ld_cap_nhat",{p:payload}));
        state.bc.unshift(Array.isArray(saved)?saved[0]:saved);
        toast(chot?"Đã gửi báo cáo kỳ":"Đã gửi cập nhật",n.id);render();
      });
    bindFile(form);
    form.querySelector("[data-previous]")?.addEventListener("click",()=>{
      form.elements.ket_qua.value=latest.ket_qua;form.elements.tu_danh_gia.value=latest.tu_danh_gia||"";
      form.elements.van_ban.value||=latest.van_ban||"";
      if(form.elements.so_lieu&&latest.so_lieu!==null&&latest.so_lieu!==undefined)form.elements.so_lieu.value=latest.so_lieu;
      if(latest.minh_chung_path&&!form.elements.tep.files[0]){form.dataset.keepFile="1";form.querySelector(".nq-file-name").textContent=latest.minh_chung_ten||"Tệp minh chứng";}
      form.elements.ket_qua.focus();
    });
  }
  function banHanhForm(vbId){
    const v=vbById(vbId);if(!v)return;
    const form=formDialog("Báo cáo ban hành văn bản triển khai",
      `<div class="nq-form-context">${breadcrumb(v.id)}<p>${esc(docTitle(v))} · ${esc(v.trich_yeu)}</p>${v.han_xay_dung?`<p><b>Hạn ban hành:</b> ${esc(fmtISO(v.han_xay_dung))}</p>`:""}</div>
      ${field("Loại văn bản",`<select name="loai"><option value="">Chọn loại</option>${LOAI_TRIEN_KHAI.map(key=>`<option value="${key}">${LOAI[key]}</option>`).join("")}</select>`)}
      <div class="nq-grid-2">${field("Số văn bản",`<input name="so_hieu" placeholder="12-CTr/ĐU">`)}${field("Ngày ban hành",dateInput("ngay",""))}</div>
      ${field("Trích yếu",`<textarea name="trich_yeu" rows="3"></textarea>`)}${fileField("","Tệp văn bản")}`,
      "Gửi báo cáo",async form=>{
        const payload={parent_id:v.id,loai:need(form,"loai","Chưa chọn loại văn bản."),so_hieu:need(form,"so_hieu","Chưa nhập số văn bản."),
          ngay:dateValue(form,"ngay","ngày ban hành",true),trich_yeu:need(form,"trich_yeu","Chưa nhập trích yếu.")};
        if(payload.ngay>todayISO())throw Error("Ngày ban hành không hợp lệ.");
        const file=form.elements.tep.files[0];
        if(file){payload.minh_chung_path=await uploadFile(`vb-${v.id}`,file);payload.minh_chung_ten=file.name;}
        const saved=await must(await client().rpc("ld_bao_cao_ban_hanh",{p:payload}));
        state.vb.push(Array.isArray(saved)?saved[0]:saved);
        toast("Đã gửi báo cáo ban hành",payload.so_hieu);render();
      });
    bindFile(form);
  }
  function returnReport(bcId){
    const r=state.bc.find(x=>x.id===bcId);if(!r)return;
    formDialog("Trả lại báo cáo kỳ",`<div class="nq-form-context"><b>${esc(r.nhiem_vu_id)} · ${esc(unitLabel(r.don_vi))}</b><p>${esc(r.ket_qua)}</p></div>`+field("Lý do trả lại",`<textarea name="ghi_chu" rows="4"></textarea>`),
      "Trả lại",async form=>{
        const note=need(form,"ghi_chu","Chưa nhập lý do trả lại.");
        const saved=await must(await client().rpc("ld_danh_gia_bao_cao",{p_id:bcId,p_danh_gia:"tra_lai",p_ghi_chu:note}));
        Object.assign(r,Array.isArray(saved)?saved[0]:saved);delete state.drafts[r.nhiem_vu_id];
        toast("Đã trả lại báo cáo",unitLabel(r.don_vi));render();
      });
  }
  function history(nvId){
    const n=state.nv.find(x=>x.id===nvId);if(!n)return;
    const list=state.bc.filter(r=>r.nhiem_vu_id===nvId);
    const tds=state.td.filter(t=>t.nhiem_vu_id===nvId).map(t=>({...t,ky:kyById(t.ky_id)})).sort((a,b)=>String(b.ky?.tu_ngay).localeCompare(String(a.ky?.tu_ngay)));
    const dialog=ensureDialog("nqHistoryDialog","nq-dialog is-form");
    dialog.innerHTML=`<div class="nq-dialog-head"><div>${breadcrumb(n.van_ban_id)}<h3>${esc(n.id)} · Lịch sử thực hiện</h3><p>${esc(n.noi_dung)}</p></div>
      <button type="button" class="nq-close" aria-label="Đóng">×</button></div>
      <div class="nq-history">${tds.map(t=>`<article class="is-td"><header><b>Thẩm định · ${esc(t.ky?.ten||"")}</b></header>${chip(t.muc)}${t.nhan_xet?`<p>${esc(t.nhan_xet)}</p>`:""}</article>`).join("")}
        ${list.map(r=>`<article><header><b>${esc(fmtDate(r.created_at))}${r.chot?" · Báo cáo kết quả kỳ":""}</b><span>${esc(r.don_vi?unitLabel(r.don_vi):"")}${r.vai_tro==="phoi_hop"?" · phối hợp":""}</span></header>${reportBlock(r)}</article>`).join("")||'<p class="nq-empty-cell">Chưa có báo cáo.</p>'}</div>`;
    dialog.querySelector(".nq-close").onclick=()=>dialog.close();
    bindActions(dialog);if(!dialog.open)dialog.showModal();
  }
  async function remindAll(button){
    let rows;
    try{rows=await must(await client().rpc("nhac_bao_cao_tong_hop",{p_gui:false}));}
    catch(error){toast("Chưa tải được số liệu nhắc báo cáo",friendly(error));return;}
    rows=(rows||[]).filter(r=>r.nhiem_vu||r.nghi_quyet||r.chuong_trinh);
    if(!rows.length){toast("Các đơn vị đã báo cáo đủ","");return;}
    const cell=n=>n?`<b>${n}</b>`:"—";const k=openKy();
    const table=`<div class="nq-table-wrap"><table class="nq-remind"><thead><tr><th>Đơn vị</th><th>Nhiệm vụ theo thông báo kết luận chưa báo cáo tuần</th>
      <th>${k?"Nhiệm vụ Nghị quyết, chương trình chưa gửi báo cáo kỳ":"Nhiệm vụ Nghị quyết, chương trình chưa cập nhật trong tháng"}</th><th>Văn bản triển khai chưa ban hành</th></tr></thead>
      <tbody>${rows.map(r=>`<tr><th scope="row">${esc(unitLabel(canonicalUnit(r.don_vi)))}${r.nguoi_nhan?"":'<small>Chưa có tài khoản</small>'}</th><td>${cell(r.nhiem_vu)}</td><td>${cell(r.nghi_quyet)}</td><td>${cell(r.chuong_trinh)}</td></tr>`).join("")}</tbody></table></div>`;
    if(button)button.disabled=true;
    const form=formDialog("Nhắc đơn vị báo cáo",table,"Gửi nhắc",async()=>{
      const sent=await must(await client().rpc("nhac_bao_cao_tong_hop",{p_gui:true}));
      const ok=(sent||[]).filter(r=>(r.nhiem_vu||r.nghi_quyet||r.chuong_trinh)&&r.nguoi_nhan>0).length;
      toast(`Đã nhắc ${ok} đơn vị`,"");
    },"nq-dialog is-form is-medium");
    form.closest("dialog").addEventListener("close",()=>{if(button)button.disabled=false;},{once:true});
  }
  function importSheets(){
    formDialog("Chuyển dữ liệu từ Google Sheets",`<div class="nq-form-context"><p>Lấy bản mới nhất của bảng theo dõi 11 Nghị quyết và chuyển vào hệ thống.</p></div>`,
      "Chuyển dữ liệu",async form=>{
        const button=form.querySelector("[type=submit]");
        const {data}=await client().auth.getSession();
        const token=data?.session?.access_token;if(!token)throw Error("Phiên đăng nhập đã hết hạn.");
        button.textContent="Đang đọc Google Sheets…";
        const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),90000);
        let response;
        try{response=await fetch("/api/resolutions",{method:"POST",headers:{Authorization:`Bearer ${token}`,"Content-Type":"application/json"},body:"{}",signal:ctrl.signal});}
        catch(err){throw Error(err?.name==="AbortError"?"Google Sheets phản hồi quá lâu. Đề nghị thực hiện lại sau ít phút.":"Không kết nối được máy chủ.");}
        finally{clearTimeout(timer);}
        const result=await response.json().catch(()=>({}));
        if(!response.ok)throw Error(result.error||"Không đọc được Google Sheets.");
        button.textContent="Đang chuyển vào hệ thống…";
        const summary=await must(await client().rpc("ld_nhap_google_sheets"));
        toast("Đã chuyển dữ liệu",`${summary.van_ban} văn bản, ${summary.nhiem_vu} nhiệm vụ, ${summary.bao_cao} kết quả.`);
        state.view="cay";await load(true);
      });
  }
  function openTb(so){
    if(typeof switchPage!=="function")return;
    switchPage("tasks");
    setTimeout(()=>{window.setTaskGridSource?.("conclusion");window.setTaskGridColumnFilter?.("doc",so);},60);
  }
  // Kết quả thẩm định của kỳ, in theo thể thức văn bản của Đảng.
  function printKy(kyId){
    const k=kyById(kyId);if(!k)return;
    const its=activeItems().filter(n=>n.don_vi_chu_tri);
    const byVb=new Map();its.forEach(n=>{const l=byVb.get(n.van_ban_id)||[];l.push(n);byVb.set(n.van_ban_id,l);});
    const tdK=state.td.filter(t=>t.ky_id===k.id);const count=m=>tdK.filter(t=>t.muc===m).length;
    const now=vnNow();
    const rows=[...byVb.entries()].map(([vbId,list])=>`<tr class="grp"><td colspan="5">${esc(chain(vbId).map(v=>v.so_hieu).join(" › "))} – ${esc(docShort(vbById(vbId)))}</td></tr>`+
      list.map((n,i)=>{const t=tdOf(n,k.id),c=chotOf(n,k.id);return `<tr><td class="c">${i+1}</td><td>${esc(n.noi_dung)}</td><td>${esc(unitLabel(n.don_vi_chu_tri))}</td><td>${esc(c?MUC[c.tu_danh_gia]:"Chưa báo cáo")}</td><td>${esc(t?MUC[t.muc]:"Chưa thẩm định")}${t?.nhan_xet?`<br><i>${esc(t.nhan_xet)}</i>`:""}</td></tr>`;}).join("")).join("");
    const html=`<!doctype html><html lang="vi"><head><meta charset="utf-8"><title>${esc(k.ten)}</title><style>
      @page{size:A4 landscape;margin:18mm 15mm}body{font-family:"Times New Roman",serif;font-size:13pt;color:#000}
      .head{display:flex;justify-content:space-between;text-align:center}.head div{width:46%}h1{font-size:14pt;text-align:center;margin:20px 0 4px}
      p.sub{text-align:center;margin:0 0 14px;font-style:italic}table{width:100%;border-collapse:collapse;font-size:12pt}th,td{border:1px solid #000;padding:5px 6px;vertical-align:top}
      th,.c{text-align:center}tr.grp td{font-weight:bold;background:#f2f2f2}thead{display:table-header-group}tr{page-break-inside:avoid}.sum{margin:10px 0 14px;text-align:justify}</style></head><body>
      <div class="head"><div><b>ĐẢNG BỘ PHƯỜNG TÂN MỸ</b><br>*</div><div><b><u>ĐẢNG CỘNG SẢN VIỆT NAM</u></b><br><i>Tân Mỹ, ngày ${now.getDate()} tháng ${now.getMonth()+1} năm ${now.getFullYear()}</i></div></div>
      <h1>KẾT QUẢ THẨM ĐỊNH TÌNH HÌNH THỰC HIỆN NGHỊ QUYẾT, CHƯƠNG TRÌNH, KẾ HOẠCH</h1><p class="sub">${esc(k.ten)} (từ ngày ${esc(fmtISO(k.tu_ngay))} đến ngày ${esc(fmtISO(k.den_ngay))})</p>
      <p class="sum">Tổng số ${its.length} nhiệm vụ, chỉ tiêu; đã thẩm định ${tdK.length} nhiệm vụ, trong đó: hoàn thành ${count("hoan_thanh")}, đúng tiến độ ${count("dung_tien_do")}, chậm tiến độ ${count("cham")}, chưa thực hiện ${count("chua_thuc_hien")}.</p>
      <table><thead><tr><th style="width:5%">TT</th><th>Nhiệm vụ, chỉ tiêu</th><th style="width:17%">Đơn vị chủ trì</th><th style="width:13%">Tự đánh giá</th><th style="width:24%">Kết quả thẩm định</th></tr></thead><tbody>${rows}</tbody></table>
      <script>window.onload=()=>window.print()<\/script></body></html>`;
    const w=window.open("","_blank");if(!w){toast("Trình duyệt chặn cửa sổ in","");return;}
    w.document.open();w.document.write(html);w.document.close();
  }

  // ================= Sự kiện =================
  function handle(action,el){
    const d=el.dataset;
    const map={
      "new-vb":()=>editVb(),"new-child":()=>editVb("",d.vb),"edit-vb":()=>editVb(d.vb),"new-nv":()=>editNv("",d.vb),"edit-nv":()=>editNv(d.nv),
      "report":()=>reportForm(d.nv,false),"update":()=>reportForm(d.nv,false),"chot":()=>reportForm(d.nv,true),"ban-hanh":()=>banHanhForm(d.vb),
      "history":()=>history(d.nv),"open-file":()=>openFile(d.path),"remind":()=>remindAll(el),"import":()=>importSheets(),
      "return":()=>returnReport(d.bc),"save-td":()=>saveTd(),"accept-self":()=>acceptSelf(),"ky-state":()=>setKyState(d.state),"ky-close":()=>setKyState("da_chot"),
      "new-ky":()=>editKy(),"edit-ky":()=>editKy(d.ky),"review-ky":()=>{state.kySel=d.ky;state.view="tham-dinh";state.drafts={};render();},
      "print-ky":()=>printKy(d.ky),"open-tb":()=>openTb(d.so),"tb-view":()=>{state.view="cay";state.open.add("tb");render();},
      "toggle":()=>{state.open.has(d.vb)?state.open.delete(d.vb):state.open.add(d.vb);render();document.querySelector(`[data-action="toggle"][data-vb="${d.vb}"]`)?.focus();},
      "toggle-all":()=>{state.openAll=!state.openAll;if(!state.openAll)state.open.clear();render();},
      "clear-filter":()=>{state.filter="";render();},"clear-td":()=>{state.tdFilter="";state.tdUnit="";render();}
    };
    map[action]?.();
  }
  function bindActions(root){root.querySelectorAll("[data-action]").forEach(el=>el.onclick=()=>handle(el.dataset.action,el));}
  function bind(page){
    bindActions(page);
    page.querySelectorAll("[data-view]").forEach(el=>el.onclick=()=>{
      if(state.view==="tham-dinh"&&Object.keys(state.drafts).length&&el.dataset.view!=="tham-dinh"){toast("Còn thẩm định chưa lưu","Bấm Lưu thẩm định trước khi chuyển trang.");return;}
      state.view=el.dataset.view;state.filter="";render();
    });
    const tabs=[...page.querySelectorAll(".nq-tabs [role=tab]")];
    tabs.forEach((tab,i)=>tab.onkeydown=event=>{
      if(!["ArrowLeft","ArrowRight"].includes(event.key))return;event.preventDefault();
      const next=tabs[(i+(event.key==="ArrowRight"?1:tabs.length-1))%tabs.length];next.click();page.querySelector(`.nq-tabs [data-view="${next.dataset.view}"]`)?.focus();});
    page.querySelectorAll("[data-tier]").forEach(el=>el.onclick=()=>{
      state.view="cay";const cap=el.dataset.tier;
      state.vb.filter(v=>CAP_ORDER.indexOf(v.cap)<CAP_ORDER.indexOf(cap)).forEach(v=>state.open.add(v.id));render();
      document.querySelector(`.nq-node.cap-${cap}`)?.scrollIntoView({block:"center"});
    });
    page.querySelectorAll("[data-filter]").forEach(el=>el.onclick=()=>{
      const key=el.dataset.filter;
      if(state.view==="tham-dinh"&&!isUnit())state.tdFilter=state.tdFilter===key?"":key;else state.filter=state.filter===key?"":key;
      render();
    });
    page.querySelectorAll("tr[data-unit]").forEach(el=>{
      const pick=()=>{state.view="tham-dinh";state.tdUnit=el.dataset.unit;state.tdFilter="";render();};
      el.onclick=pick;el.onkeydown=event=>{if(event.key==="Enter"||event.key===" "){event.preventDefault();pick();}};
    });
    const search=$("nqSearch");
    if(search)search.oninput=()=>{state.query=search.value;const pos=search.selectionStart;render();const next=$("nqSearch");next?.focus();next?.setSelectionRange(pos,pos);};
    const nhom=$("nqNhom");if(nhom)nhom.onchange=()=>{state.nhom=nhom.value;render();};
    const kySel=$("nqKySel");if(kySel)kySel.onchange=()=>{if(Object.keys(state.drafts).length){toast("Còn thẩm định chưa lưu","");kySel.value=state.kySel;return;}state.kySel=kySel.value;render();};
    const tdUnit=$("nqTdUnit");if(tdUnit)tdUnit.onchange=()=>{state.tdUnit=tdUnit.value;render();};
    page.querySelectorAll("[data-td-muc]").forEach(el=>el.onchange=()=>{const id=el.dataset.tdMuc;state.drafts[id]={...(state.drafts[id]||{}),muc:el.value};refreshSave(page,id);});
    page.querySelectorAll("[data-td-nx]").forEach(el=>el.oninput=()=>{const id=el.dataset.tdNx;state.drafts[id]={...(state.drafts[id]||{}),nhan_xet:el.value};refreshSave(page,id);});
  }
  function refreshSave(page,id){
    page.querySelector(`#nq-td-${CSS.escape(id)}`)?.classList.add("is-dirty");
    const b=page.querySelector('[data-action="save-td"]');if(!b)return;const n=Object.keys(state.drafts).length;
    b.disabled=!n;b.textContent=`Lưu thẩm định${n?` (${n})`:""}`;
  }

  window.renderResolutionTracker=render;
  window.loadResolutionSnapshot=()=>load();
  window.reloadNghiQuyet=()=>load(true);
  window.nhacBaoCaoTongHop=remindAll;
  let tries=0;
  const warm=setInterval(()=>{
    tries++;const ready=profile()&&client()&&window.uxTasksLoaded;
    if(ready||tries>60)clearInterval(warm);
    if(ready&&isUnit()&&typeof canAccessPage==="function"&&canAccessPage("resolutions"))load();
  },1000);
})();
