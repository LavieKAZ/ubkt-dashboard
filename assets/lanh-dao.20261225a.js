// Theo dõi thực hiện văn bản lãnh đạo, chỉ đạo theo phân tầng (Trung ương -> Thành ủy -> Đảng ủy phường -> nhiệm vụ)
// và thẩm định theo kỳ quý, năm, nhiệm kỳ. Nhiệm vụ là nhiệm vụ của Tab Nhiệm vụ (nguồn "Thực hiện Nghị quyết"):
// đơn vị cập nhật tiến độ, nhật ký như nhiệm vụ thông thường; Tab này tổng hợp theo hệ thống văn bản và kỳ thẩm định.
(function lanhDaoChiDaoModule(){
  const UNITS=[
    ["Ban Xây dựng Đảng","Ban Xây dựng Đảng"],["BCHQS","Ban Chỉ huy Quân sự phường"],
    ["Đảng uỷ - BCH Công an phường","Đảng ủy Công an phường"],["HĐND","Hội đồng nhân dân phường"],
    ["MTTQ","Ủy ban Mặt trận Tổ quốc Việt Nam phường"],["UBKT","Ủy ban Kiểm tra Đảng ủy"],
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
  const LOAI_KY={quy:"Quý",nam:"Năm",nhiem_ky:"Nhiệm kỳ"};
  const KY_STATE={mo:"Đang thực hiện",tham_dinh:"Đang thẩm định",da_chot:"Đã kết thúc"};
  const REPORT_TYPES=["cap_nhat","de_nghi_ket_thuc"];
  const MAX_FILE=10*1024*1024;
  const BUCKET="ld-evidence";
  const state={vb:[],ky:[],td:[],logs:[],loaded:false,loading:false,logsAt:0,view:"tong-quan",query:"",nhom:"",filter:"",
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
    const text=fold(value).replace(/\s+/g," ").trim();if(!text)return"";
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
  const vnDay=value=>{const d=new Date(value);if(Number.isNaN(d.getTime()))return"";const v=new Date(d.getTime()+7*3600e3);return v.toISOString().slice(0,10);};
  function parseVnDate(value){
    const m=String(value||"").trim().match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/);if(!m)return"";
    const [d,mo,y]=[Number(m[1]),Number(m[2]),Number(m[3])];const date=new Date(y,mo-1,d);
    return date.getFullYear()===y&&date.getMonth()===mo-1&&date.getDate()===d?`${y}-${pad(mo)}-${pad(d)}`:"";
  }

  // ---- Nhiệm vụ: lấy từ Tab Nhiệm vụ ----
  function allTasks(){return typeof tasks!=="undefined"&&Array.isArray(tasks)?tasks:[];}
  const deleted=t=>!!t.mergedInto||t.is_deleted===true||String(t.is_deleted).toLowerCase()==="true";
  function nvList(){
    return allTasks().filter(t=>t&&t.ldVanBanId&&!deleted(t)).map(t=>({
      id:String(t.id),task:t,van_ban_id:String(t.ldVanBanId),noi_dung:String(t.conclusion||t.task||"").trim(),
      unit:canonicalUnit(t.unit),partners:(typeof taskCoUnits==="function"?taskCoUnits(t):(Array.isArray(t.coUnits)?t.coUnits:[])).map(canonicalUnit).filter(Boolean),
      han:/^\d{4}-\d{2}-\d{2}$/.test(t.deadline||"")?t.deadline:"",chiTieu:t.chiTieu&&t.chiTieu.mucTieu!=null?t.chiTieu:null,order:Number(t.order)||0
    }));
  }
  // Bộ nhớ đệm trong một lần vẽ; mỗi lần vẽ lại đọc lại danh sách nhiệm vụ hiện hành.
  let nvCache=null;
  function items(){if(!nvCache)nvCache=nvList();return nvCache;}
  const itemById=id=>items().find(n=>n.id===String(id))||null;

  // ---- Dữ liệu riêng của Tab ----
  async function load(force=false){
    const supabase=client();if(!supabase||state.loading)return;
    if(state.loaded&&!force){render();return;}
    state.loading=true;if(!state.loaded)render();
    try{
      const [vb,ky,td]=await Promise.all([
        supabase.from("ld_van_ban").select("*").order("thu_tu",{ascending:true}),
        supabase.from("ld_ky_danh_gia").select("*").order("tu_ngay",{ascending:false}),
        supabase.from("ld_tham_dinh").select("*")
      ]);
      const error=vb.error||ky.error||td.error;if(error)throw error;
      state.vb=vb.data||[];state.ky=ky.data||[];state.td=td.data||[];
      await loadLogs();
      state.loaded=true;
      if(!state.kySel||!state.ky.some(k=>k.id===state.kySel))state.kySel=(openKy("quy")||state.ky.find(k=>k.trang_thai!=="da_chot")||state.ky[0]||{}).id||"";
    }catch(error){toast("Chưa tải được dữ liệu theo dõi",error.message||"");}
    finally{state.loading=false;render();}
  }
  // Nhật ký tiến độ của các nhiệm vụ Nghị quyết (đơn vị chỉ đọc được nhật ký nhiệm vụ của mình).
  async function loadLogs(){
    const ids=items().map(n=>n.id);const supabase=client();
    if(!ids.length||!supabase){state.logs=[];state.logsAt=Date.now();return;}
    const rows=[];
    for(let i=0;i<ids.length;i+=150){
      const {data,error}=await supabase.from("task_progress_logs")
        .select("id,task_id,entry_type,content,self_assessment,created_at,author_role,author_name,van_ban_so,van_ban_ngay")
        .in("task_id",ids.slice(i,i+150)).in("entry_type",[...REPORT_TYPES,"phoi_hop"]).order("created_at",{ascending:false});
      if(error)throw error;rows.push(...(data||[]));
    }
    state.logs=rows;state.logsAt=Date.now();
  }
  // Tải lại nhật ký khi có báo cáo mới ở Tab Nhiệm vụ (thời điểm cập nhật mới hơn nhật ký đang có) hoặc sau 1 phút.
  let logsPending=false;
  function refreshLogsIfStale(){
    if(!state.loaded||state.loading||logsPending)return;
    const newest=new Map();state.logs.forEach(l=>{if(!newest.has(l.task_id)||l.created_at>newest.get(l.task_id))newest.set(l.task_id,l.created_at);});
    const changed=items().some(n=>n.task.latestProgressAt&&new Date(n.task.latestProgressAt)>new Date(newest.get(n.id)||0)&&new Date(n.task.latestProgressAt).getTime()>state.logsAt-5000);
    if(!changed&&Date.now()-state.logsAt<60000)return;
    logsPending=true;
    loadLogs().then(render).catch(()=>{}).finally(()=>{logsPending=false;});
  }
  const kyById=id=>state.ky.find(k=>k.id===id)||null;
  const openKy=(loai="quy")=>state.ky.find(k=>k.trang_thai==="mo"&&(k.loai_ky||"quy")===loai)||null;
  const currentKy=()=>openKy("quy")||state.ky.find(k=>(k.loai_ky||"quy")==="quy"&&k.trang_thai==="tham_dinh")||null;
  const vbById=id=>state.vb.find(v=>v.id===id)||null;
  const active=v=>!!v&&v.dang_theo_doi!==false;
  const activeVb=()=>state.vb.filter(v=>active(v)&&chainActive(v.id));
  const children=id=>state.vb.filter(v=>v.parent_id===id&&(active(v)||!isUnit())).sort((a,b)=>(a.thu_tu-b.thu_tu)||String(a.ngay||"").localeCompare(String(b.ngay||"")));
  const itemsOf=id=>items().filter(n=>n.van_ban_id===id).sort((a,b)=>a.order-b.order||a.id.localeCompare(b.id,"vi",{numeric:true}));
  function chain(vbId){const list=[];let cur=vbById(vbId),guard=0;while(cur&&guard++<15){list.unshift(cur);cur=vbById(cur.parent_id);}return list;}
  const chainActive=vbId=>chain(vbId).every(active);
  const activeItems=()=>items().filter(n=>vbById(n.van_ban_id)&&chainActive(n.van_ban_id));
  function descendants(vbId){const out=[];const walk=id=>children(id).forEach(c=>{out.push(c);walk(c.id);});walk(vbId);return out;}
  function subtreeItems(vbId){return [vbId,...descendants(vbId).map(v=>v.id)].flatMap(id=>itemsOf(id));}
  const builtChildren=v=>state.vb.filter(c=>c.parent_id===v.id&&c.cap==="dang_uy_phuong");
  function buildState(v){
    if(!v.don_vi_xay_dung)return"";
    if(builtChildren(v).length)return"issued";
    return v.han_xay_dung&&String(v.han_xay_dung).slice(0,10)<todayISO()?"overdue":"pending";
  }
  // Báo cáo tiến độ của đơn vị chủ trì trong khoảng ngày của kỳ.
  const reportsIn=(n,k)=>state.logs.filter(l=>l.task_id===n.id&&REPORT_TYPES.includes(l.entry_type)&&l.author_role!=="vpdu"&&l.author_role!=="ubkt"&&l.author_role!=="admin"
    &&(!k||(vnDay(l.created_at)>=String(k.tu_ngay).slice(0,10)&&vnDay(l.created_at)<=String(k.den_ngay).slice(0,10))));
  const partnerNotes=n=>{const map=new Map();state.logs.filter(l=>l.task_id===n.id&&l.entry_type==="phoi_hop").forEach(l=>{if(!map.has(l.author_name))map.set(l.author_name,l);});return [...map.values()];};
  const tdOf=(n,kyId)=>state.td.find(t=>t.nhiem_vu_id===n.id&&t.ky_id===kyId)||null;
  function lastTd(n){
    for(const k of state.ky){if(isUnit()&&k.trang_thai!=="da_chot")continue;const t=tdOf(n,k.id);if(t)return {...t,ky:k};}
    return null;
  }
  const SELF_TO_MUC={"Hoàn thành":"hoan_thanh","Đang thực hiện":"dung_tien_do","Chậm tiến độ":"cham","Cần hỗ trợ":"cham"};
  function selfMuc(n){
    const t=n.task;
    if(t.vpduAssessment==="Hoàn thành")return"hoan_thanh";
    return SELF_TO_MUC[t.selfAssessment]||"";
  }
  // Tình trạng hiện tại: thẩm định gần nhất, nếu chưa có thì tự đánh giá của đơn vị.
  function currentMuc(n){
    const t=lastTd(n);if(t)return {muc:t.muc,src:"td",ky:t.ky};
    const s=selfMuc(n);return s?{muc:s,src:"tu"}:{muc:"",src:""};
  }
  // Tình trạng một nhiệm vụ trong kỳ quý: thẩm định > đã báo cáo trong kỳ > chưa báo cáo.
  function kyStatus(n,k){
    if(!n.unit)return"unassigned";
    const t=tdOf(n,k.id);if(t)return t.muc;
    return reportsIn(n,k).length?"reported":"missing";
  }
  const latestText=n=>{const t=n.task;return String(t.latestProgressSummary||t.result||"").trim();};
  const latestAt=n=>n.task.latestProgressAt||"";
  function unitRole(n,unit=myUnit()){if(!unit)return"";if(n.unit===unit)return"chu_tri";return n.partners.includes(unit)?"phoi_hop":"";}
  // Kỳ quý nằm trong khoảng của kỳ năm, nhiệm kỳ.
  const quarterKys=k=>state.ky.filter(x=>(x.loai_ky||"quy")==="quy"&&x.tu_ngay>=k.tu_ngay&&x.den_ngay<=k.den_ngay).sort((a,b)=>String(a.tu_ngay).localeCompare(String(b.tu_ngay)));

  // ---- Thành phần giao diện ----
  const chip=(muc,label)=>`<span class="nq-chip ${MUC_CLASS[muc]||"is-idle"}">${esc(label||MUC[muc]||"Chưa đánh giá")}</span>`;
  const STATUS_CHIP={unassigned:'<span class="nq-chip is-idle">Chưa giao đơn vị</span>',missing:'<span class="nq-chip is-missing">Chưa báo cáo trong kỳ</span>',
    reported:'<span class="nq-chip is-wait">Đã báo cáo, chờ thẩm định</span>'};
  const statusChip=s=>STATUS_CHIP[s]||chip(s);
  function kpi(label,value,filter,sub="",current=state.filter,tone=""){
    const pressed=filter&&current===filter;
    const inner=`<span>${label}</span><b>${value}</b>${sub?`<small>${sub}</small>`:""}`;
    const cls=`nq-kpi${tone?" is-"+tone:""}`;
    return filter?`<button type="button" class="${cls}" data-filter="${filter}" aria-pressed="${pressed}">${inner}</button>`:`<div class="${cls}">${inner}</div>`;
  }
  const kySpan=k=>esc(`${kyShort(k)} · ${fmtISO(k.tu_ngay)}–${fmtISO(k.den_ngay)}`);
  const kyShort=k=>{const m=String(k?.ten||"").match(/quý\s+[IV]+\/\d{4}/i);return m?m[0]:(k?.ten||"");};
  const docTitle=v=>`${LOAI[v.loai]||"Văn bản"} số ${v.so_hieu}${v.ngay?` ngày ${fmtISO(v.ngay)}`:""}`;
  const docShort=v=>v?.ten_ngan||v?.trich_yeu||"";
  function evidenceLink(path,name){
    if(!path)return"";
    return `<button type="button" class="nq-link" data-action="open-file" data-path="${esc(path)}">${esc(name||"Tệp văn bản")}</button>`;
  }
  function target(n){
    if(!n.chiTieu)return"";
    const unit=n.chiTieu.donViTinh?` ${n.chiTieu.donViTinh}`:"";
    return `<div class="nq-target"><span>Chỉ tiêu: ${esc(n.chiTieu.mucTieu)}${esc(unit)}</span></div>`;
  }
  function breadcrumb(vbId){
    return `<nav class="nq-crumbs" aria-label="Văn bản cấp trên">${chain(vbId).map(v=>`<span title="${esc(v.trich_yeu)}"><i>${esc(CAP[v.cap])}</i> ${esc(v.so_hieu)}</span>`).join('<span class="nq-crumb-sep" aria-hidden="true">›</span>')}</nav>`;
  }
  function progressBlock(n){
    const text=latestText(n);if(!text)return"";
    const at=latestAt(n);
    return `<details class="nq-last"><summary>${at?`Tiến độ cập nhật gần nhất · ${esc(fmtDate(at))}`:"Kết quả thực hiện"}</summary><div class="nq-report"><p>${esc(text)}</p>
      ${n.task.vanBanKetQua?`<div class="nq-doc-ref"><b>Văn bản:</b> ${esc(n.task.vanBanKetQua)}</div>`:""}</div></details>`;
  }
  function kyBanner(){
    const open=state.ky.filter(k=>k.trang_thai!=="da_chot");
    if(!open.length){const last=state.ky[0];return `<div class="nq-ky-banner is-off"><b>Chưa mở kỳ thẩm định</b>${last?`<span>Kỳ gần nhất: ${esc(last.ten)} · ${esc(KY_STATE[last.trang_thai])}</span>`:""}</div>`;}
    return open.map(k=>{
      const late=k.han_bao_cao&&String(k.han_bao_cao).slice(0,10)<todayISO()&&k.trang_thai==="mo";
      return `<div class="nq-ky-banner ${late?"is-late":""}"><span class="nq-ky-tag">Kỳ ${esc((LOAI_KY[k.loai_ky||"quy"]||"").toLowerCase())}</span><b>${esc(k.ten)}</b>
        <span class="nq-ky-meta"><span>${esc(fmtISO(k.tu_ngay))} – ${esc(fmtISO(k.den_ngay))}</span>${k.han_bao_cao?`<span>Hạn báo cáo ${esc(fmtISO(k.han_bao_cao))}</span>`:""}${k.ngay_hoi_nghi?`<span>Hội nghị ${esc(fmtISO(k.ngay_hoi_nghi))}</span>`:""}
        <span class="nq-ky-state">${esc(KY_STATE[k.trang_thai])}</span></span></div>`;
    }).join("");
  }

  function render(){
    nvCache=null;
    const page=$("page-resolutions");if(!page)return;
    if(!state.loaded){page.innerHTML=`<div class="nq-empty">${state.loading?"Đang tải dữ liệu…":""}</div>`;return;}
    if(page.contains(document.activeElement)&&document.activeElement.matches("textarea,input,select")&&state.view==="tham-dinh"&&!isUnit()){paintBadge();return;}
    page.innerHTML=isUnit()?renderUnit():renderAdmin();
    bind(page);paintBadge();
    if(!page.closest(".hidden")&&!page.classList.contains("hidden"))refreshLogsIfStale();
  }

  // ================= VPĐU, UBKT =================
  function renderAdmin(){
    const tabs=[["tong-quan","Tổng quan"],["cay","Hệ thống văn bản"],["tham-dinh","Thẩm định kỳ"],["ky","Kỳ thẩm định"]];
    const head=`<header class="nq-hero is-admin"><div class="nq-hero-top"><div class="nq-hero-title"><span class="nq-eyebrow">Lãnh đạo, chỉ đạo của Đảng ủy phường</span>
        <h3>Theo dõi thực hiện Nghị quyết, chương trình, kế hoạch</h3></div>
      <div class="nq-actions"><button type="button" class="btn btn-ghost" data-action="open-tasks">Xem ở Tab Nhiệm vụ</button>
        <button type="button" class="btn btn-ghost" data-action="remind">Nhắc đơn vị báo cáo</button>
        <button type="button" class="btn btn-primary" data-action="new-vb">Thêm văn bản</button></div></div>
      <div class="nq-ky-row">${kyBanner()}</div>
      <div class="nq-tabs" role="tablist">${tabs.map(([key,label])=>`<button type="button" role="tab" data-view="${key}" aria-selected="${state.view===key}" tabindex="${state.view===key?0:-1}">${label}</button>`).join("")}</div></header>`;
    if(!state.vb.length&&state.view!=="ky"){
      return `${head}<div class="nq-empty"><b>Chưa có văn bản theo dõi trên hệ thống</b><p>Thêm Nghị quyết, chương trình, kế hoạch để giao nhiệm vụ cho đơn vị.</p>
        <div class="nq-empty-actions"><button type="button" class="btn btn-primary" data-action="new-vb">Thêm văn bản</button></div></div>`;
    }
    const body={"tong-quan":viewOverview,"cay":viewTree,"tham-dinh":viewReview,"ky":viewKy}[state.view]||viewOverview;
    return head+body();
  }

  // Tổng quan dạng lưới thẻ biểu đồ (cùng ngôn ngữ thiết kế Tổng quan kiểm tra, giám sát)
  const TQ=()=>window.tqx;
  const MUC_MAU={hoan_thanh:"#12B76A",dung_tien_do:"#2E90FA",cham:"#F79009",chua_thuc_hien:"#F04438","":"#98A2B3"};
  const CAP_MAU={trung_uong:"#F04438",thanh_uy:"#F79009",dang_uy_phuong:"#2E90FA"};
  const hmBand=p=>p>=90?"hm-4":p>=75?"hm-3":p>=50?"hm-2":"hm-1";
  function tdPct(list){const ok=list.filter(t=>["hoan_thanh","dung_tien_do"].includes(t.muc)).length;return {ok,n:list.length,pct:list.length?Math.round(ok/list.length*100):0};}
  function chiSo(nhan,so,phu,tone,mau,max){
    const v=parseInt(so,10)||0;
    return `<div class="nq-kpi tqx-muc"><span class="h"><span>${esc(nhan)}</span><b>${so}</b></span><span class="thanh"><i style="width:${max?Math.max(v?4:0,v/max*100):0}%;background:${mau}"></i></span><small>${esc(phu)}</small></div>`;
  }
  function viewOverview(){
    const T=TQ(),docs=activeVb(),its=activeItems(),k=currentKy();
    const lead=its.filter(n=>n.unit);
    const reported=k?lead.filter(n=>kyStatus(n,k)!=="missing").length:0;
    const late=its.filter(n=>["cham","chua_thuc_hien"].includes(currentMuc(n).muc)).length;
    const build=docs.filter(v=>["pending","overdue"].includes(buildState(v))).length;
    const unassigned=its.filter(n=>!n.unit).length;
    // Thẻ 1: văn bản theo dõi theo ba cấp
    const tiers=CAP_ORDER.map((cap,i)=>{
      const list=docs.filter(v=>v.cap===cap),own=list.flatMap(v=>itemsOf(v.id));
      const ok=own.filter(n=>["hoan_thanh","dung_tien_do"].includes(currentMuc(n).muc)).length,pct=own.length?Math.round(ok/own.length*100):0;
      const byLoai=Object.entries(list.reduce((m,v)=>{m[v.loai]=(m[v.loai]||0)+1;return m;},{})).map(([l,c])=>`${c} ${LOAI[l].toLowerCase()}`).join(", ");
      return `<button type="button" class="nq-tier" data-tier="${cap}" title="${esc(byLoai||"Chưa có văn bản")}"><span class="cap"><i style="background:${CAP_MAU[cap]}"></i>${esc(CAP[cap].toUpperCase())}</span><b>${list.length}</b><small>${esc(byLoai||"Chưa có văn bản")}</small>
        <span class="day"><i style="width:${pct}%;background:${CAP_MAU[cap]};animation-delay:${i*80}ms"></i></span><small>${own.length?`${own.length} nhiệm vụ · ${pct}%`:"Triển khai qua cấp dưới"}</small></button>`;
    }).join("");
    const the1=`<section class="tqx-the" style="--i:0"><div class="tqx-dau"><div class="nq-kpi tqx-dau-chu"><span class="tqx-dau-nhan">Văn bản theo dõi</span><div class="tqx-so"><b>${docs.length}</b><em class="tqx-chip is-deu">${docs.filter(v=>v.cap==="dang_uy_phuong").length} của Đảng ủy phường</em></div></div><div class="tqx-nut"><button type="button" class="tqx-btn" data-view="cay">Hệ thống văn bản</button></div></div><div class="tqx-cap3 nq-tiers">${tiers}</div></section>`;
    // Thẻ 2: báo cáo trong kỳ
    const missing=lead.length-reported;
    const the2=`<section class="tqx-the" style="--i:1"><div class="tqx-dau"><div class="nq-kpi tqx-dau-chu"><span class="tqx-dau-nhan">Đã báo cáo trong kỳ</span><div class="tqx-so"><b>${k?`${reported}/${lead.length}`:"—"}</b><em class="tqx-chip is-${k&&reported===lead.length?"tot":"deu"}">${k?esc(kyShort(k)):"Chưa mở kỳ quý"}</em></div></div><div class="tqx-nut"><button type="button" class="tqx-btn" data-view="tham-dinh">Thẩm định kỳ</button></div></div>`+
      (k?`<div class="tqx-vong-k">${T.vong([[reported,"#12B76A","Đã báo cáo"],[missing,"#F79009","Chưa báo cáo"]],lead.length,`${lead.length?Math.round(reported/lead.length*100):0}%`,"đã báo cáo")}<div class="tqx-ds">
        <div class="tqx-dong tqx-3"><i style="background:#12B76A"></i><span>Đã báo cáo trong kỳ</span><b>${reported}</b></div><div class="tqx-dong tqx-3"><i style="background:#F79009"></i><span>Chưa báo cáo</span><b>${missing}</b></div>
        ${k.han_bao_cao?`<div class="tqx-dong tqx-3"><i style="background:#98A2B3"></i><span>Hạn báo cáo</span><b>${esc(fmtISO(k.han_bao_cao))}</b></div>`:""}${k.ngay_hoi_nghi?`<div class="tqx-dong tqx-3"><i style="background:#98A2B3"></i><span>Hội nghị</span><b>${esc(fmtISO(k.ngay_hoi_nghi))}</b></div>`:""}</div></div>`
        :`<div class="tqx-rong">Mở kỳ quý tại Kỳ thẩm định để theo dõi báo cáo của đơn vị.</div>`)+`</section>`;
    // Thẻ 3: cần đôn đốc
    const max=Math.max(1,late,build,unassigned);
    const the3=`<section class="tqx-the" style="--i:2"><div class="tqx-dau"><div class="tqx-dau-chu"><small>Cần đôn đốc</small><div class="tqx-so"><span>${late+build+unassigned}</span><em class="tqx-chip is-${late+build+unassigned?"xau":"tot"}">${late+build+unassigned?"việc cần nhắc đơn vị":"Không có"}</em></div></div><div class="tqx-nut"><button type="button" class="tqx-btn" data-action="remind">Nhắc đơn vị báo cáo</button></div></div>
      <div class="tqx-cot3">${chiSo("Chậm, chưa thực hiện",late,late?"Cần đôn đốc":"Không có","","#F04438",max)}${chiSo("Văn bản triển khai chưa ban hành",build,build?"Đơn vị cần ban hành":"Không có","","#F79009",max)}${chiSo("Chưa giao đơn vị",unassigned,unassigned?"Giao tại Hệ thống văn bản":"Đã giao đủ","","#2E90FA",max)}</div></section>`;
    // Thẻ 4: tình hình thực hiện của đơn vị
    const units=new Map();const row=u=>units.get(u)||units.set(u,{lead:0,partner:0,reported:0,missing:0,late:0,build:0}).get(u);
    its.forEach(n=>{
      if(n.unit){const r=row(n.unit);r.lead++;if(k){kyStatus(n,k)==="missing"?r.missing++:r.reported++;}if(["cham","chua_thuc_hien"].includes(currentMuc(n).muc))r.late++;}
      n.partners.forEach(u=>row(u).partner++);
    });
    docs.forEach(v=>{if(["pending","overdue"].includes(buildState(v)))row(v.don_vi_xay_dung).build++;});
    const hd=(v,tone)=>`<td>${v?`<span class="tqx-hd ${tone}">${v}</span>`:`<span class="tqx-hd xam">0</span>`}</td>`;
    const unitRows=[...units.entries()].sort((a,b)=>a[0].localeCompare(b[0],"vi")).map(([u,r],i)=>`<tr data-unit="${esc(u)}" tabindex="0">
      <th scope="row">${esc(unitLabel(u))}<span class="ti">${r.lead&&k?`<i style="flex:${r.reported};background:#12B76A;animation-delay:${i*50}ms"></i><i style="flex:${r.missing};background:#F79009"></i>`:`<i style="flex:1;background:#EEF1F5"></i>`}</span></th>
      <td>${r.lead}</td><td>${r.partner}</td>${k?`<td><b style="color:#067647">${r.reported}</b></td>${hd(r.missing,"cam")}`:""}${hd(r.late,"do")}${hd(r.build,"do")}</tr>`).join("");
    const sum=key=>[...units.values()].reduce((t,r)=>t+r[key],0);
    const the4=unitRows?`<section class="tqx-the rong2" style="--i:3"><div class="tqx-dau"><div class="tqx-dau-chu"><small>Tình hình thực hiện của đơn vị</small><div class="tqx-so"><span>${sum("lead")}</span><em class="tqx-chip is-deu">nhiệm vụ chủ trì · ${sum("partner")} phối hợp</em></div></div><div class="tqx-nut"><button type="button" class="tqx-btn" data-action="remind">Nhắc đơn vị báo cáo</button></div></div>
      <div class="tqx-bang-k"><table class="tqx-bang nq-units"><thead><tr><th>Đơn vị</th><th>Chủ trì</th><th>Phối hợp</th>${k?'<th title="Đã báo cáo trong kỳ">Đã báo cáo</th><th>Chưa báo cáo</th>':""}<th>Chậm, chưa thực hiện</th><th title="Văn bản triển khai chưa ban hành">Chưa ban hành</th></tr></thead><tbody>${unitRows}</tbody>
      <tfoot><tr><th scope="row">Tổng cộng</th><td>${sum("lead")}</td><td>${sum("partner")}</td>${k?`<td>${sum("reported")}</td><td>${sum("missing")}</td>`:""}<td>${sum("late")}</td><td>${sum("build")}</td></tr></tfoot></table></div>
      ${k?T.chuGiai([["Đã báo cáo trong kỳ","#12B76A"],["Chưa báo cáo","#F79009"]]):""}</section>`:"";
    // Thẻ 5: nhiệm vụ, chỉ tiêu
    const mucs=["hoan_thanh","dung_tien_do","cham","chua_thuc_hien",""].map(m=>[m,its.filter(n=>currentMuc(n).muc===m).length]).filter(([,v])=>v);
    const giao=its.length-unassigned;
    const capDong=CAP_ORDER.map((cap,i)=>{const own=docs.filter(v=>v.cap===cap).flatMap(v=>itemsOf(v.id)),ok=own.filter(n=>["hoan_thanh","dung_tien_do"].includes(currentMuc(n).muc)).length;
      return `<div class="tqx-chan-dong"><div class="h"><span>${esc(CAP[cap])}</span><b>${own.length?`${ok}/${own.length} hoàn thành, đúng tiến độ`:"Triển khai qua cấp dưới"}</b></div>${T.chong(own.length?[[ok,CAP_MAU[cap],"Hoàn thành, đúng tiến độ"],[own.length-ok,"#EEF1F5","Còn lại"]]:[],i*60)}</div>`;}).join("");
    const the5=`<section class="tqx-the${unitRows?"":" rong3"}" style="--i:4"><div class="tqx-dau"><div class="nq-kpi tqx-dau-chu"><span class="tqx-dau-nhan">Nhiệm vụ, chỉ tiêu</span><div class="tqx-so"><b>${its.length}</b><em class="tqx-chip is-deu">${its.filter(n=>n.chiTieu).length} chỉ tiêu</em></div></div><div class="tqx-nut"><button type="button" class="tqx-btn" data-view="cay">Chi tiết</button></div></div>
      <div class="tqx-vong-k">${T.vong(mucs.map(([m,v])=>[v,MUC_MAU[m],MUC[m]||"Chưa đánh giá"]),its.length,its.length,"nhiệm vụ")}<div class="tqx-ds">${mucs.map(([m,v])=>`<div class="tqx-dong tqx-3"><i style="background:${MUC_MAU[m]}"></i><span>${esc(MUC[m]||"Chưa đánh giá")}</span><b>${v}</b></div>`).join("")}</div></div>
      <div class="tqx-chan"><div class="h"><span>Đã giao đơn vị</span><b>${giao}/${its.length}</b></div>${T.chong([[giao,"#2E90FA","Đã giao"],[unassigned,"#EEF1F5","Chưa giao"]])}</div>
      <div class="tqx-chan"><small>Theo cấp ban hành văn bản</small>${capDong}</div></section>`;
    return `<div class="tqx-luoi nq-luoi">${the1+the2+the3+the4+the5}${heatmap()}</div>`;
  }

  // Bảng màu đơn vị theo kỳ và xu hướng tỷ lệ đạt: tỷ lệ nhiệm vụ hoàn thành, đúng tiến độ theo kết quả thẩm định.
  function heatmap(){
    const T=TQ(),kys=state.ky.filter(k=>state.td.some(t=>t.ky_id===k.id)).slice(0,8).reverse();
    if(!kys.length)return"";
    const units=[...new Set(state.td.map(t=>t.don_vi).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"vi"));
    const cell=(u,k)=>{
      const list=state.td.filter(t=>t.ky_id===k.id&&t.don_vi===u);if(!list.length)return'<td class="hm-empty">—</td>';
      const {ok,n,pct}=tdPct(list);
      return `<td class="${hmBand(pct)}" title="${esc(unitLabel(u))} · ${esc(k.ten)}: ${ok}/${n} nhiệm vụ hoàn thành, đúng tiến độ"><b>${pct}%</b><small>${ok}/${n}</small></td>`;
    };
    const binhQuan=kys.map(k=>tdPct(state.td.filter(t=>t.ky_id===k.id)).pct);
    const cuoi=binhQuan[binhQuan.length-1],truoc=binhQuan.length>1?binhQuan[binhQuan.length-2]:null,lech=truoc==null?null:cuoi-truoc;
    const the6=`<section class="tqx-the rong2" style="--i:5"><div class="tqx-dau"><div class="tqx-dau-chu"><small>Kết quả thẩm định của đơn vị qua các kỳ</small><div class="tqx-so"><span>${kys.length}</span><em class="tqx-chip is-deu">kỳ có kết quả thẩm định</em></div></div>
      <span class="nq-legend tqx-nut"><i class="hm-1"></i>dưới 50%<i class="hm-2"></i>50–74%<i class="hm-3"></i>75–89%<i class="hm-4"></i>từ 90%</span></div>
      <div class="tqx-bang-k"><table class="nq-heat tqx-heat"><thead><tr><th>Đơn vị</th>${kys.map(k=>`<th title="${esc(k.ten)}">${esc(kyShort(k))}<small>${esc(KY_STATE[k.trang_thai])}</small></th>`).join("")}</tr></thead>
      <tbody>${units.map(u=>`<tr><th scope="row">${esc(unitLabel(u))}</th>${kys.map(k=>cell(u,k)).join("")}</tr>`).join("")}</tbody>
      <tfoot><tr><th scope="row">Bình quân</th>${binhQuan.map(p=>`<td class="${hmBand(p)}"><b>${p}%</b></td>`).join("")}</tr></tfoot></table></div></section>`;
    const dongDv=units.map(u=>{const a=state.td.filter(t=>t.ky_id===kys[kys.length-1].id&&t.don_vi===u),b=kys.length>1?state.td.filter(t=>t.ky_id===kys[kys.length-2].id&&t.don_vi===u):[];
      const pa=a.length?tdPct(a).pct:null,pb=b.length?tdPct(b).pct:null,d=pa!=null&&pb!=null?pa-pb:null;
      return `<div class="tqx-dong" style="grid-template-columns:minmax(0,1fr) auto 44px"><span>${esc(unitLabel(u))}</span><b>${pa==null?"—":pa+"%"}</b>${d==null||d===0?'<small>·</small>':d>0?`<small class="up">↑ ${d}</small>`:`<small class="dn">↓ ${-d}</small>`}</div>`;}).join("");
    const the7=`<section class="tqx-the" style="--i:6"><div class="tqx-dau"><div class="tqx-dau-chu"><small>Tỷ lệ đạt bình quân qua các kỳ</small><div class="tqx-so"><span>${cuoi}%</span>${lech==null?"":`<em class="tqx-chip is-${lech>=0?"tot":"xau"}">${lech>=0?"+":""}${lech} điểm so với kỳ trước</em>`}</div></div></div>
      ${T.duong(binhQuan,kys.map(k=>kyShort(k).replace(/\/\d{4}$/,"")),"%")}<div class="tqx-ds">${dongDv}</div></section>`;
    return the6+the7;
  }
  function viewTree(){
    const q=fold(state.query);
    const groups=[...new Set(state.vb.map(v=>v.nhom).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"vi"));
    const roots=state.vb.filter(v=>!v.parent_id||!vbById(v.parent_id)).sort((a,b)=>CAP_ORDER.indexOf(a.cap)-CAP_ORDER.indexOf(b.cap)||(a.thu_tu-b.thu_tu));
    const nodeText=v=>fold(`${v.so_hieu} ${v.trich_yeu} ${v.ten_ngan||""} ${itemsOf(v.id).map(n=>`${n.id} ${n.noi_dung} ${unitLabel(n.unit)}`).join(" ")}`);
    const matches=v=>(!state.nhom||v.nhom===state.nhom)&&(!q||nodeText(v).includes(q)||descendants(v.id).some(d=>nodeText(d).includes(q)));
    const shown=roots.filter(matches);
    const expanded=v=>state.openAll||!!q||state.open.has(v.id);
    const node=v=>{
      const kids=children(v.id),its=itemsOf(v.id),all=subtreeItems(v.id);
      const ok=all.filter(n=>["hoan_thanh","dung_tien_do"].includes(currentMuc(n).muc)).length;
      const pct=all.length?Math.round(ok/all.length*100):null;
      const open=expanded(v);const has=kids.length||its.length;
      const bs=buildState(v);
      const build=bs?`<span class="nq-build is-${bs}">${bs==="issued"?"Đã ban hành văn bản triển khai":`${esc(unitLabel(v.don_vi_xay_dung))} chủ trì xây dựng văn bản triển khai${v.han_xay_dung?` · hạn ${esc(fmtISO(v.han_xay_dung))}`:""}${bs==="overdue"?" · quá hạn":""}`}</span>`:"";
      const noUnit=all.filter(n=>!n.unit).length;
      return `<li class="nq-node cap-${v.cap} ${active(v)?"":"is-off"}" id="nq-vb-${v.id}">
        <div class="nq-node-row">
          <button type="button" class="nq-toggle" data-action="toggle" data-vb="${v.id}" aria-expanded="${open}" ${has?"":"disabled"} aria-label="${open?"Thu gọn":"Mở rộng"} ${esc(v.so_hieu)}">${has?(open?"−":"+"):"·"}</button>
          <div class="nq-node-main"><div class="nq-node-tags"><span class="nq-cap">${esc(CAP[v.cap])}</span><span class="nq-loai">${esc(docTitle(v))}</span>
            ${v.co_quan?`<span class="nq-nhom">${esc(v.co_quan)}</span>`:""}${v.nhom?`<span class="nq-nhom is-group">${esc(v.nhom)}</span>`:""}${active(v)?"":'<span class="nq-nhom">Ngừng theo dõi</span>'}</div>
            <p>${esc(docShort(v))}</p>${build}${evidenceLink(v.minh_chung_path,v.minh_chung_ten)}</div>
          <div class="nq-node-side">${pct===null?"":`<span class="nq-progress"><i style="width:${pct}%"></i></span><small>${all.length} nhiệm vụ · ${pct}%${noUnit?` · <span class="is-warn">${noUnit} chưa giao đơn vị</span>`:""}</small>`}
            <div class="nq-node-actions"><button type="button" class="nq-link" data-action="new-child" data-vb="${v.id}">Thêm văn bản triển khai</button>
            <button type="button" class="nq-link" data-action="new-nv" data-vb="${v.id}">Thêm nhiệm vụ</button>
            <button type="button" class="nq-link" data-action="edit-vb" data-vb="${v.id}">Sửa</button></div></div>
        </div>
        ${open&&has?`<ul>${its.map(itemRow).join("")}${kids.map(node).join("")}</ul>`:""}</li>`;
    };
    return `<div class="nq-toolbar"><label class="nq-search"><input type="search" id="nqSearch" placeholder="Tìm số hiệu, trích yếu, nội dung nhiệm vụ, đơn vị" aria-label="Tìm văn bản" value="${esc(state.query)}"></label>
        ${groups.length?`<select id="nqNhom" class="nq-select" aria-label="Nhóm theo dõi"><option value="">Tất cả nhóm</option>${groups.map(g=>`<option ${g===state.nhom?"selected":""}>${esc(g)}</option>`).join("")}</select>`:""}
        <button type="button" class="btn btn-ghost" data-action="toggle-all">${state.openAll?"Thu gọn tất cả":"Mở rộng tất cả"}</button></div>
      <ul class="nq-tree">${shown.map(node).join("")}</ul>
      ${shown.length?"":'<div class="nq-empty"><b>Không có văn bản phù hợp.</b></div>'}`;
  }
  function itemRow(n){
    const cm=currentMuc(n),k=currentKy();
    const ks=k&&n.unit?kyStatus(n,k):"";
    const partners=n.partners.map(unitLabel).join("; ");
    return `<li class="nq-item" id="nq-row-${esc(n.id)}"><div class="nq-item-main">
        <div class="nq-node-tags"><span class="nq-code">${esc(n.id)}</span><span class="nq-loai">${n.chiTieu?"Chỉ tiêu":"Nhiệm vụ"}</span>
          ${n.han?`<span class="nq-nhom">Hạn ${esc(fmtISO(n.han))}</span>`:'<span class="nq-nhom">Thường xuyên</span>'}
          ${cm.muc?chip(cm.muc,`${cm.src==="td"?`Thẩm định ${kyShort(cm.ky)}`:"Tự đánh giá"}: ${MUC[cm.muc]}`):""}${["missing","reported"].includes(ks)?statusChip(ks):""}</div>
        <p>${esc(n.noi_dung)}</p>${target(n)}
        <small><b class="${n.unit?"":"is-warn"}">${esc(n.unit?unitLabel(n.unit):"Chưa giao đơn vị chủ trì")}</b>${partners?` · Phối hợp: ${esc(partners)}`:""}</small>
        ${progressBlock(n)}</div>
      <div class="nq-row-actions"><button type="button" class="nq-link" data-action="edit-nv" data-nv="${esc(n.id)}">${n.unit?"Sửa, giao đơn vị":"Giao đơn vị"}</button>
        <button type="button" class="nq-link" data-action="log" data-nv="${esc(n.id)}">Nhật ký tiến độ</button>
        <button type="button" class="nq-link" data-action="history" data-nv="${esc(n.id)}">Kết quả thẩm định</button></div></li>`;
  }

  // ---------- Thẩm định kỳ ----------
  function viewReview(){
    if(!state.ky.length)return `<div class="nq-empty"><b>Chưa có kỳ thẩm định.</b><p>Mở kỳ quý theo hội nghị Ban Chấp hành, kỳ năm hoặc kỳ nhiệm kỳ.</p>
      <div class="nq-empty-actions"><button type="button" class="btn btn-primary" data-action="new-ky">Mở kỳ thẩm định</button></div></div>`;
    const k=kyById(state.kySel)||state.ky[0];const locked=k.trang_thai==="da_chot";const quy=(k.loai_ky||"quy")==="quy";
    const qk=quy?[]:quarterKys(k);
    const base=activeItems().filter(n=>n.unit);
    const status=n=>{const t=tdOf(n,k.id);if(t)return t.muc;if(quy)return kyStatus(n,k);return qk.some(x=>tdOf(n,x.id))?"reported":"missing";};
    const counts={missing:0,reported:0,hoan_thanh:0,dung_tien_do:0,cham:0,chua_thuc_hien:0};
    base.forEach(n=>{const s=status(n);counts[s]=(counts[s]||0)+1;});
    const vbOrder=new Map(state.vb.map((v,i)=>[v.id,i]));
    let list=[...base].sort((a,b)=>a.unit.localeCompare(b.unit,"vi")||(vbOrder.get(a.van_ban_id)-vbOrder.get(b.van_ban_id))||(a.order-b.order));
    if(state.tdUnit)list=list.filter(n=>n.unit===state.tdUnit);
    if(state.tdFilter)list=list.filter(n=>status(n)===state.tdFilter);
    const unitsAll=[...new Set(base.map(n=>n.unit))].sort((a,b)=>a.localeCompare(b,"vi"));
    const evidence=n=>{
      if(!quy){
        const marks=qk.map(x=>{const t=tdOf(n,x.id);return `<span class="nq-q">${esc(kyShort(x))}: ${t?chip(t.muc):'<span class="nq-chip is-idle">Chưa thẩm định</span>'}</span>`;}).join("");
        return `<div class="nq-quarters">${marks||'<span class="nq-chip is-idle">Chưa có kỳ quý trong khoảng thời gian này</span>'}</div>`;
      }
      const reps=reportsIn(n,k);const last=reps[0];
      if(!last)return `<span class="nq-chip is-missing">Chưa báo cáo trong kỳ</span>${latestText(n)?`<small class="nq-muted">Kết quả trước kỳ: ${esc(latestText(n).slice(0,180))}${latestText(n).length>180?"…":""}</small>`:""}`;
      return `<div class="nq-report">${last.self_assessment?chip(SELF_TO_MUC[last.self_assessment]||"",`Tự đánh giá: ${last.self_assessment}`):""}<p>${esc(last.content)}</p>
        <small>${reps.length} lần báo cáo trong kỳ · gần nhất ${esc(fmtDate(last.created_at))}${last.entry_type==="de_nghi_ket_thuc"?" · đề nghị kết thúc":""}</small></div>`;
    };
    const rows=list.map(n=>{
      const t=tdOf(n,k.id),d=state.drafts[n.id]||{};
      const muc=d.muc??t?.muc??"";const nx=d.nhan_xet??t?.nhan_xet??"";
      return `<tr id="nq-td-${esc(n.id)}" class="${state.drafts[n.id]?"is-dirty":""}"><td>${breadcrumb(n.van_ban_id)}<p><b class="nq-code">${esc(n.id)}</b> ${esc(n.noi_dung)}</p>${target(n)}</td>
        <td><b>${esc(unitLabel(n.unit))}</b></td>
        <td>${evidence(n)}<button type="button" class="nq-link" data-action="log" data-nv="${esc(n.id)}">Mở nhật ký tiến độ</button></td>
        <td class="nq-td-cell">${locked?(t?`${chip(t.muc)}${t.nhan_xet?`<p>${esc(t.nhan_xet)}</p>`:""}`:"—"):`
          <select class="nq-select" data-td-muc="${esc(n.id)}" aria-label="Mức thẩm định ${esc(n.id)}"><option value="">Chọn mức</option>${Object.entries(MUC).map(([key,l])=>`<option value="${key}" ${muc===key?"selected":""}>${l}</option>`).join("")}</select>
          <textarea rows="2" data-td-nx="${esc(n.id)}" placeholder="Nhận xét" aria-label="Nhận xét ${esc(n.id)}">${esc(nx)}</textarea>
          ${t?`<small>Đã lưu: ${esc(MUC[t.muc])}</small>`:""}`}</td></tr>`;
    }).join("");
    const dirty=Object.keys(state.drafts).length;
    return `<div class="nq-review-head"><label class="nq-field is-inline"><span>Kỳ thẩm định</span><select id="nqKySel" class="nq-select">${state.ky.map(x=>`<option value="${x.id}" ${x.id===k.id?"selected":""}>${esc(LOAI_KY[x.loai_ky||"quy"])} · ${esc(x.ten)} · ${esc(KY_STATE[x.trang_thai])}</option>`).join("")}</select></label>
        <div class="nq-actions">${locked?`<button type="button" class="btn btn-primary" data-action="print-ky" data-ky="${k.id}">In kết quả thẩm định</button>`:`
          <button type="button" class="btn btn-ghost" data-action="accept-self" ${counts.reported?"":"disabled"}>${quy?"Lấy mức tự đánh giá cho nhiệm vụ đã báo cáo":"Lấy mức thẩm định quý gần nhất"}</button>
          <button type="button" class="btn btn-primary" data-action="save-td" ${dirty?"":"disabled"}>Lưu thẩm định${dirty?` (${dirty})`:""}</button>
          ${k.trang_thai==="mo"?`<button type="button" class="btn btn-ghost" data-action="ky-state" data-state="tham_dinh">${quy?"Kết thúc nhận báo cáo":"Chuyển sang thẩm định"}</button>`:""}
          <button type="button" class="btn btn-ghost" data-action="ky-close">Kết thúc kỳ thẩm định</button>`}</div></div>
      ${quy?"":`<p class="nq-note-line">Thẩm định trên cơ sở kết quả thẩm định ${qk.length} kỳ quý từ ngày ${esc(fmtISO(k.tu_ngay))} đến ngày ${esc(fmtISO(k.den_ngay))}.</p>`}
      <div class="nq-kpis is-review">${kpi(quy?"Chưa báo cáo trong kỳ":"Chưa có kết quả quý",counts.missing,"missing","",state.tdFilter)}${kpi("Chờ thẩm định",counts.reported,"reported","",state.tdFilter)}
        ${Object.entries(MUC).map(([key,l])=>kpi(l,counts[key]||0,key,"",state.tdFilter)).join("")}</div>
      <div class="nq-toolbar"><select id="nqTdUnit" class="nq-select" aria-label="Lọc đơn vị"><option value="">Tất cả đơn vị</option>${unitsAll.map(u=>`<option value="${esc(u)}" ${u===state.tdUnit?"selected":""}>${esc(unitLabel(u))}</option>`).join("")}</select>
        ${state.tdFilter||state.tdUnit?'<button type="button" class="btn btn-ghost" data-action="clear-td">Bỏ lọc</button>':""}</div>
      <div class="nq-table-wrap"><table class="nq-table nq-review"><thead><tr><th>Nhiệm vụ</th><th>Đơn vị chủ trì</th><th>${quy?"Tiến độ báo cáo trong kỳ":"Kết quả thẩm định các quý"}</th><th>Thẩm định</th></tr></thead>
      <tbody>${rows||'<tr><td colspan="4" class="nq-empty-cell">Không có nhiệm vụ phù hợp.</td></tr>'}</tbody></table></div>`;
  }

  // ---------- Kỳ thẩm định ----------
  function viewKy(){
    const its=activeItems().filter(n=>n.unit);
    const rows=state.ky.map(k=>{
      const quy=(k.loai_ky||"quy")==="quy";
      const rep=quy?its.filter(n=>reportsIn(n,k).length).length:null,done=state.td.filter(t=>t.ky_id===k.id).length;
      return `<tr><th scope="row">${esc(k.ten)}</th><td>${esc(LOAI_KY[k.loai_ky||"quy"])}</td><td>${esc(fmtISO(k.tu_ngay))} – ${esc(fmtISO(k.den_ngay))}</td><td>${esc(fmtISO(k.han_bao_cao)||"—")}</td>
        <td>${esc(fmtISO(k.ngay_hoi_nghi)||"—")}</td><td><span class="nq-chip ${k.trang_thai==="da_chot"?"is-done":k.trang_thai==="mo"?"is-doing":"is-wait"}">${esc(KY_STATE[k.trang_thai])}</span></td>
        <td>${quy?`${rep}/${its.length}`:"—"}</td><td>${done}/${its.length}</td>
        <td><div class="nq-row-actions">${k.trang_thai==="da_chot"?`<button type="button" class="nq-link" data-action="print-ky" data-ky="${k.id}">In kết quả</button>`:`<button type="button" class="nq-link" data-action="edit-ky" data-ky="${k.id}">Sửa</button>`}
          <button type="button" class="nq-link" data-action="review-ky" data-ky="${k.id}">Thẩm định</button></div></td></tr>`;
    }).join("");
    return `<div class="nq-toolbar"><button type="button" class="btn btn-primary" data-action="new-ky">Mở kỳ thẩm định</button></div>
      <section class="nq-panel"><div class="nq-table-wrap"><table class="nq-units nq-ky"><thead><tr><th>Kỳ thẩm định</th><th>Loại kỳ</th><th>Thời gian</th><th>Hạn báo cáo</th><th>Ngày hội nghị</th><th>Trạng thái</th><th>Đã báo cáo trong kỳ</th><th>Đã thẩm định</th><th>Thao tác</th></tr></thead>
      <tbody>${rows||'<tr><td colspan="9" class="nq-empty-cell">Chưa có kỳ thẩm định.</td></tr>'}</tbody></table></div></section>`;
  }

  // ================= Đơn vị =================
  function unitSummary(){
    const unit=myUnit(),k=currentKy();
    const mine=activeItems().filter(n=>unitRole(n));
    const lead=mine.filter(n=>unitRole(n)==="chu_tri");
    const st=n=>unitRole(n)==="chu_tri"&&k?(reportsIn(n,k).length?"reported":"missing"):"";
    const build=activeVb().filter(v=>v.don_vi_xay_dung===unit);
    return {unit,k,mine,lead,st,build,missing:lead.filter(n=>st(n)==="missing").length,reported:lead.filter(n=>st(n)==="reported").length,
      buildPending:build.filter(v=>buildState(v)!=="issued").length};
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
    return `<header class="nq-hero"><div><span class="nq-eyebrow">${esc(unitLabel(s.unit))}</span><h3>Nghị quyết, chương trình, kế hoạch đơn vị thực hiện</h3>${kyBanner()}</div>
        <div class="nq-actions"><button type="button" class="btn btn-primary" data-action="open-tasks">Báo cáo tại Tab Nhiệm vụ</button></div></header>
      <div class="nq-kpis is-unit">${kpi("Nhiệm vụ được giao",s.mine.length,"",`${s.lead.length} chủ trì · ${s.mine.length-s.lead.length} phối hợp`)}
        ${s.k?kpi("Đã báo cáo trong kỳ",`${s.reported}/${s.lead.length}`,"reported",kySpan(s.k)):""}${s.k?kpi("Chưa báo cáo trong kỳ",s.missing,"missing",kySpan(s.k)):""}
        ${s.build.length?kpi("Văn bản phải ban hành",s.buildPending,"build"):""}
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
    const role=unitRole(n),st=s.st(n),td=lastTd(n);
    const notes=role==="chu_tri"?partnerNotes(n):[];
    return `<article class="nq-unit-item" id="nq-item-${esc(n.id)}">
      <div class="nq-unit-main"><div class="nq-node-tags"><span class="nq-code">${esc(n.id)}</span><span class="nq-role ${role==="chu_tri"?"is-lead":""}">${role==="chu_tri"?"Chủ trì":"Phối hợp"}</span>
        <span class="nq-loai">${n.chiTieu?"Chỉ tiêu":"Nhiệm vụ"}</span>${n.han?`<span class="nq-nhom">Hạn ${esc(fmtISO(n.han))}</span>`:'<span class="nq-nhom">Thường xuyên</span>'}
        ${st==="reported"?'<span class="nq-chip is-wait">Đã báo cáo trong kỳ</span>':st==="missing"?'<span class="nq-chip is-missing">Chưa báo cáo trong kỳ</span>':""}
        ${td?chip(td.muc,`Thẩm định ${kyShort(td.ky)}: ${MUC[td.muc]}`):""}</div>
      <p>${esc(n.noi_dung)}</p>${target(n)}
      ${latestText(n)?`<div class="nq-report"><p>${esc(latestText(n))}</p></div>${latestAt(n)?`<span class="nq-sent">Cập nhật ngày ${esc(fmtDate(latestAt(n)))}</span>`:""}`:'<span class="nq-sent">Chưa cập nhật tiến độ</span>'}
      ${td?.nhan_xet?`<div class="nq-partner"><b>Nhận xét thẩm định:</b> ${esc(td.nhan_xet)}</div>`:""}
      ${notes.map(r=>`<div class="nq-partner"><b>Ý kiến phối hợp – ${esc(r.author_name)}:</b> ${esc(r.content)}</div>`).join("")}</div>
      <div class="nq-unit-buttons"><button type="button" class="btn btn-primary nq-report-button" data-action="go-task" data-nv="${esc(n.id)}">${role==="chu_tri"?"Báo cáo tại Tab Nhiệm vụ":"Gửi ý kiến tại Tab Nhiệm vụ"}</button>
        <button type="button" class="btn btn-ghost nq-report-button" data-action="log" data-nv="${esc(n.id)}">Xem nhật ký tiến độ</button></div></article>`;
  }
  function paintBadge(){
    const nav=document.querySelector('.nav-item[data-page="resolutions"]');if(!nav)return;
    let badge=nav.querySelector(".nq-nav-badge");
    if(!badge){badge=document.createElement("span");badge.className="pm-nav-count nq-nav-badge";nav.append(badge);}
    let n=0;if(state.loaded&&isUnit()){const s=unitSummary();n=s.missing+s.buildPending;}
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
  const fileField=(current,label="Tệp văn bản")=>`<div class="nq-field"><span>${label}</span><label class="nq-file"><input name="tep" type="file" accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png">
    <span class="nq-file-button">Chọn tệp</span><span class="nq-file-name">${esc(current||"Chưa chọn tệp")}</span></label></div>`;
  function bindFile(form){form.elements.tep?.addEventListener("change",()=>{form.querySelector(".nq-file-name").textContent=form.elements.tep.files[0]?.name||"Chưa chọn tệp";});}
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
        if(v)await refreshTasks();
        await load(true);
      });
    bindFile(form);
  }
  // Nhiệm vụ thuộc văn bản: lưu vào Tab Nhiệm vụ qua hàm ld_luu_nhiem_vu.
  function editNv(nvId,vbId){
    const n=itemById(nvId);vbId=n?.van_ban_id||vbId;
    const partners=new Set(n?.partners||[]);
    const form=formDialog(n?`Nhiệm vụ ${n.id}`:"Thêm nhiệm vụ, chỉ tiêu",
      `<div class="nq-form-context">${breadcrumb(vbId)}</div>
      ${field("Loại",`<select name="loai"><option value="nhiem_vu" ${n?.chiTieu?"":"selected"}>Nhiệm vụ</option><option value="chi_tieu" ${n?.chiTieu?"selected":""}>Chỉ tiêu</option></select>`)}
      ${field("Nội dung",`<textarea name="noi_dung" rows="4">${esc(n?.noi_dung||"")}</textarea>`)}
      <div class="nq-grid-2 nq-target-fields">${field("Mục tiêu",`<input name="muc_tieu" inputmode="decimal" value="${esc(n?.chiTieu?.mucTieu??"")}">`)}${field("Đơn vị tính",`<input name="don_vi_tinh" value="${esc(n?.chiTieu?.donViTinh||"")}" placeholder="%, cuộc, đảng viên">`)}</div>
      <div class="nq-grid-2">${field("Hạn hoàn thành",dateInput("han",n?.han))}${field("Đơn vị chủ trì",`<select name="don_vi_chu_tri">${unitOptions(n?.unit)}</select>`)}</div>
      <fieldset class="nq-field"><legend>Đơn vị phối hợp</legend><div class="nq-checks">${UNITS.map(([key,label])=>`<label class="nq-check"><input type="checkbox" name="phoi_hop" value="${esc(key)}" ${partners.has(key)?"checked":""}> ${esc(label)}</label>`).join("")}</div></fieldset>`,
      "Lưu",async form=>{
        const loai=val(form,"loai"),lead=val(form,"don_vi_chu_tri");
        let muc=null;if(loai==="chi_tieu"){const raw=val(form,"muc_tieu").replace(",",".");muc=Number(raw);if(!raw||!Number.isFinite(muc))throw Error("Chỉ tiêu phải có mục tiêu bằng số.");}
        const payload={id:n?.id||null,van_ban_id:vbId,loai,conclusion:need(form,"noi_dung","Chưa nhập nội dung."),mucTieu:muc,donViTinh:loai==="chi_tieu"?val(form,"don_vi_tinh"):null,
          deadline:dateValue(form,"han","hạn hoàn thành",false)||"",unit:lead,coUnits:[...form.querySelectorAll("[name=phoi_hop]:checked")].map(i=>i.value).filter(x=>x!==lead)};
        const data=await must(await client().rpc("ld_luu_nhiem_vu",{p:payload}));
        mergeTask(data);
        chain(vbId).forEach(x=>state.open.add(x.id));
        toast(n?"Đã lưu nhiệm vụ":"Đã thêm nhiệm vụ",lead?`Giao ${unitLabel(lead)}`:"Chưa giao đơn vị");
        render();
      });
    const sync=()=>{form.querySelector(".nq-target-fields").hidden=form.elements.loai.value!=="chi_tieu";};
    form.elements.loai.addEventListener("change",sync);sync();
  }
  function mergeTask(data){
    if(!data||typeof tasks==="undefined"||!Array.isArray(tasks))return;
    const i=tasks.findIndex(t=>String(t.id)===String(data.id));
    if(i>=0)Object.assign(tasks[i],data);else tasks.push(data);
    nvCache=null;
    if(typeof window.render==="function")window.render();
  }
  async function refreshTasks(){
    const ids=items().map(n=>n.id);if(!ids.length)return;
    const {data}=await client().from("ubkt_tasks").select("data").in("id",ids);
    (data||[]).forEach(r=>mergeTask(r.data));
  }
  function editKy(kyId){
    const k=kyById(kyId);
    const d=vnNow();const q=Math.floor(d.getMonth()/3);const y=d.getFullYear();
    const qs=["I","II","III","IV"];const qFrom=`${y}-${pad(q*3+1)}-01`;const qEnd=new Date(y,q*3+3,0);const qTo=`${y}-${pad(qEnd.getMonth()+1)}-${pad(qEnd.getDate())}`;
    const defaults={quy:{ten:`Hội nghị Ban Chấp hành Đảng bộ phường quý ${qs[q]}/${y}`,tu:qFrom,den:qTo,han:`${qTo.slice(0,8)}20`},
      nam:{ten:`Năm ${y}`,tu:`${y}-01-01`,den:`${y}-12-31`,han:""},nhiem_ky:{ten:"Nhiệm kỳ 2025 – 2030",tu:"2025-07-01",den:"2030-06-30",han:""}};
    const loai0=k?.loai_ky||"quy";const d0=defaults[loai0];
    const form=formDialog(k?"Sửa kỳ thẩm định":"Mở kỳ thẩm định",
      `${field("Loại kỳ",`<select name="loai_ky" ${k?"disabled":""}>${Object.entries(LOAI_KY).map(([key,l])=>`<option value="${key}" ${key===loai0?"selected":""}>${l}</option>`).join("")}</select>`)}
      ${field("Tên kỳ",`<input name="ten" value="${esc(k?.ten||d0.ten)}">`)}
      <div class="nq-grid-2">${field("Từ ngày",dateInput("tu_ngay",k?.tu_ngay||d0.tu))}${field("Đến ngày",dateInput("den_ngay",k?.den_ngay||d0.den))}</div>
      <div class="nq-grid-2 nq-ky-quy">${field("Hạn đơn vị báo cáo",dateInput("han_bao_cao",k?.han_bao_cao||d0.han))}${field("Ngày hội nghị",dateInput("ngay_hoi_nghi",k?.ngay_hoi_nghi))}</div>`,
      k?"Lưu":"Mở kỳ",async form=>{
        const loai=k?.loai_ky||val(form,"loai_ky")||"quy";const quy=loai==="quy";
        const row={ten:need(form,"ten","Chưa nhập tên kỳ."),tu_ngay:dateValue(form,"tu_ngay","từ ngày",true),den_ngay:dateValue(form,"den_ngay","đến ngày",true),
          han_bao_cao:dateValue(form,"han_bao_cao","hạn báo cáo",quy),ngay_hoi_nghi:dateValue(form,"ngay_hoi_nghi","ngày hội nghị",false)};
        if(row.tu_ngay>row.den_ngay)throw Error("Từ ngày phải trước đến ngày.");
        if(k)await must(await client().from("ld_ky_danh_gia").update(row).eq("id",k.id).select());
        else{if(openKy(loai))throw Error(`Đang có kỳ ${LOAI_KY[loai].toLowerCase()} đang thực hiện, cần kết thúc kỳ đó trước.`);
          const saved=await must(await client().from("ld_ky_danh_gia").insert({...row,loai_ky:loai,trang_thai:"mo"}).select());state.kySel=saved?.[0]?.id||"";}
        toast(k?"Đã lưu kỳ thẩm định":"Đã mở kỳ thẩm định",row.ten);await load(true);
      });
    const sel=form.elements.loai_ky;
    const sync=(apply)=>{const loai=sel.value;form.querySelector(".nq-ky-quy").hidden=loai!=="quy"&&!k?.han_bao_cao;
      if(apply&&!k){const x=defaults[loai];form.elements.ten.value=x.ten;form.elements.tu_ngay.value=fmtISO(x.tu);form.elements.den_ngay.value=fmtISO(x.den);form.elements.han_bao_cao.value=fmtISO(x.han);}};
    sel.addEventListener("change",()=>sync(true));sync(false);
  }
  function setKyState(next){
    const k=kyById(state.kySel);if(!k)return;
    if(Object.keys(state.drafts).length){toast("Còn thẩm định chưa lưu","Lưu thẩm định trước khi chuyển trạng thái kỳ.");return;}
    const closing=next==="da_chot";
    const pending=activeItems().filter(n=>n.unit&&!tdOf(n,k.id)).length;
    formDialog(closing?"Kết thúc kỳ thẩm định":"Chuyển sang thẩm định",
      `<div class="nq-form-context"><b>${esc(k.ten)}</b><p>${closing?`Sau khi kết thúc kỳ, kết quả thẩm định được lưu cố định và đơn vị xem được kết quả của mình.${pending?` Còn ${pending} nhiệm vụ chưa thẩm định.`:""}`:"Văn phòng Đảng ủy, Ủy ban Kiểm tra tiến hành thẩm định; đơn vị vẫn cập nhật tiến độ bình thường ở Tab Nhiệm vụ."}</p></div>`,
      closing?"Kết thúc kỳ thẩm định":"Chuyển sang thẩm định",async()=>{
        await must(await client().from("ld_ky_danh_gia").update({trang_thai:next}).eq("id",k.id).select());
        toast(closing?"Đã kết thúc kỳ thẩm định":"Đã chuyển sang thẩm định",k.ten);await load(true);
      });
  }
  async function saveTd(){
    const k=kyById(state.kySel);
    const list=Object.entries(state.drafts).map(([id,d])=>{const t=tdOf({id},k.id);return {nhiem_vu_id:id,muc:d.muc??t?.muc??"",nhan_xet:d.nhan_xet??t?.nhan_xet??""};});
    const bad=list.find(i=>!i.muc);if(bad){toast("Chưa chọn mức thẩm định",bad.nhiem_vu_id);document.querySelector(`[data-td-muc="${CSS.escape(bad.nhiem_vu_id)}"]`)?.focus();return;}
    const noNote=list.find(i=>["cham","chua_thuc_hien"].includes(i.muc)&&!String(i.nhan_xet).trim());
    if(noNote){toast("Cần nhận xét",`${noNote.nhiem_vu_id}: mức chậm tiến độ, chưa thực hiện phải có nhận xét.`);document.querySelector(`[data-td-nx="${CSS.escape(noNote.nhiem_vu_id)}"]`)?.focus();return;}
    try{
      const n=await must(await client().rpc("ld_tham_dinh",{p_ky_id:k.id,p_items:list}));
      state.drafts={};toast("Đã lưu thẩm định",`${n} nhiệm vụ`);await load(true);
    }catch(error){toast("Chưa lưu được thẩm định",friendly(error));}
  }
  function acceptSelf(){
    const k=kyById(state.kySel);const quy=(k.loai_ky||"quy")==="quy";
    activeItems().filter(n=>n.unit&&!tdOf(n,k.id)).forEach(n=>{
      let muc="";
      if(quy){const last=reportsIn(n,k)[0];muc=last?SELF_TO_MUC[last.self_assessment]||(last.entry_type==="de_nghi_ket_thuc"?"hoan_thanh":""):"";}
      else{const t=[...quarterKys(k)].reverse().map(x=>tdOf(n,x.id)).find(Boolean);muc=t?.muc||"";}
      if(muc)state.drafts[n.id]={muc,nhan_xet:state.drafts[n.id]?.nhan_xet??""};
    });
    render();
  }

  // Đơn vị báo cáo tại Tab Nhiệm vụ: mở đúng nhiệm vụ trong nguồn "Nghị quyết".
  function goToTask(nvId){
    if(typeof window.openTaskGridView!=="function"){openLog(nvId,true);return;}
    window.openTaskGridView({source:"resolution",taskId:nvId});
    setTimeout(()=>{
      const card=document.querySelector(`[data-task-card="${CSS.escape(String(nvId))}"]`);
      if(card&&card.offsetParent){card.scrollIntoView({block:"center",behavior:"smooth"});card.classList.add("is-focus");setTimeout(()=>card.classList.remove("is-focus"),2400);}
    },200);
  }
  // Báo cáo tiến độ: dùng đúng hộp nhật ký, cập nhật của Tab Nhiệm vụ.
  function openLog(nvId,form=false){
    if(typeof window.openTaskLogModal!=="function"){toast("Chưa mở được nhật ký tiến độ","");return;}
    window.openTaskLogModal(nvId,null,form);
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
  function history(nvId){
    const n=itemById(nvId);if(!n)return;
    const tds=state.td.filter(t=>t.nhiem_vu_id===nvId).map(t=>({...t,ky:kyById(t.ky_id)})).sort((a,b)=>String(b.ky?.tu_ngay).localeCompare(String(a.ky?.tu_ngay)));
    const dialog=ensureDialog("nqHistoryDialog","nq-dialog is-form");
    dialog.innerHTML=`<div class="nq-dialog-head"><div>${breadcrumb(n.van_ban_id)}<h3>${esc(n.id)} · Kết quả thẩm định</h3><p>${esc(n.noi_dung)}</p></div>
      <button type="button" class="nq-close" aria-label="Đóng">×</button></div>
      <div class="nq-history">${tds.map(t=>`<article class="is-td"><header><b>${esc(LOAI_KY[t.ky?.loai_ky||"quy"])} · ${esc(t.ky?.ten||"")}</b><span>${esc(KY_STATE[t.ky?.trang_thai]||"")}</span></header>${chip(t.muc)}${t.nhan_xet?`<p>${esc(t.nhan_xet)}</p>`:""}</article>`).join("")||'<p class="nq-empty-cell">Chưa có kết quả thẩm định.</p>'}
        <button type="button" class="btn btn-ghost" data-action="log" data-nv="${esc(n.id)}">Mở nhật ký tiến độ</button></div>`;
    dialog.querySelector(".nq-close").onclick=()=>dialog.close();
    dialog.querySelector('[data-action="log"]').onclick=()=>{dialog.close();openLog(n.id);};
    if(!dialog.open)dialog.showModal();
  }
  async function remindAll(button){
    let rows;
    try{rows=await must(await client().rpc("nhac_bao_cao_tong_hop",{p_gui:false}));}
    catch(error){toast("Chưa tải được số liệu nhắc báo cáo",friendly(error));return;}
    rows=(rows||[]).filter(r=>r.nhiem_vu||r.nghi_quyet||r.chuong_trinh);
    if(!rows.length){toast("Các đơn vị đã báo cáo đủ","");return;}
    const cell=n=>n?`<b>${n}</b>`:"—";
    const table=`<div class="nq-table-wrap"><table class="nq-remind"><thead><tr><th>Đơn vị</th><th>Nhiệm vụ theo thông báo kết luận, ý kiến chỉ đạo chưa báo cáo tuần</th>
      <th>Nhiệm vụ thực hiện Nghị quyết chưa báo cáo tuần</th><th>Văn bản triển khai chưa ban hành</th></tr></thead>
      <tbody>${rows.map(r=>`<tr><th scope="row">${esc(unitLabel(canonicalUnit(r.don_vi)))}${r.nguoi_nhan?"":'<small>Chưa có tài khoản</small>'}</th><td>${cell(r.nhiem_vu)}</td><td>${cell(r.nghi_quyet)}</td><td>${cell(r.chuong_trinh)}</td></tr>`).join("")}</tbody></table></div>`;
    if(button)button.disabled=true;
    const form=formDialog("Nhắc đơn vị báo cáo",table,"Gửi nhắc",async()=>{
      const sent=await must(await client().rpc("nhac_bao_cao_tong_hop",{p_gui:true}));
      const ok=(sent||[]).filter(r=>(r.nhiem_vu||r.nghi_quyet||r.chuong_trinh)&&r.nguoi_nhan>0).length;
      toast(`Đã nhắc ${ok} đơn vị`,"");
    },"nq-dialog is-form is-medium");
    form.closest("dialog").addEventListener("close",()=>{if(button)button.disabled=false;},{once:true});
  }
  function openTasks(){
    if(typeof switchPage!=="function")return;
    switchPage("tasks");
    setTimeout(()=>window.setTaskGridSource?.("resolution"),60);
  }
  // Kết quả thẩm định của kỳ, in theo thể thức văn bản của Đảng.
  function printKy(kyId){
    const k=kyById(kyId);if(!k)return;
    const its=activeItems().filter(n=>n.unit);
    const byVb=new Map();its.forEach(n=>{const l=byVb.get(n.van_ban_id)||[];l.push(n);byVb.set(n.van_ban_id,l);});
    const tdK=state.td.filter(t=>t.ky_id===k.id);const count=m=>tdK.filter(t=>t.muc===m).length;
    const now=vnNow();
    const rows=[...byVb.entries()].map(([vbId,list])=>`<tr class="grp"><td colspan="4">${esc(chain(vbId).map(v=>v.so_hieu).join(" › "))} – ${esc(docShort(vbById(vbId)))}</td></tr>`+
      list.map((n,i)=>{const t=tdOf(n,k.id);return `<tr><td class="c">${i+1}</td><td>${esc(n.noi_dung)}</td><td>${esc(unitLabel(n.unit))}</td><td>${esc(t?MUC[t.muc]:"Chưa thẩm định")}${t?.nhan_xet?`<br><i>${esc(t.nhan_xet)}</i>`:""}</td></tr>`;}).join("")).join("");
    const html=`<!doctype html><html lang="vi"><head><meta charset="utf-8"><title>${esc(k.ten)}</title><style>
      @page{size:A4 landscape;margin:18mm 15mm}body{font-family:"Times New Roman",serif;font-size:13pt;color:#000}
      .head{display:flex;justify-content:space-between;text-align:center}.head div{width:46%}h1{font-size:14pt;text-align:center;margin:20px 0 4px}
      p.sub{text-align:center;margin:0 0 14px;font-style:italic}table{width:100%;border-collapse:collapse;font-size:12pt}th,td{border:1px solid #000;padding:5px 6px;vertical-align:top}
      th,.c{text-align:center}tr.grp td{font-weight:bold;background:#f2f2f2}thead{display:table-header-group}tr{page-break-inside:avoid}.sum{margin:10px 0 14px;text-align:justify}</style></head><body>
      <div class="head"><div><b>ĐẢNG BỘ PHƯỜNG TÂN MỸ</b><br>*</div><div><b><u>ĐẢNG CỘNG SẢN VIỆT NAM</u></b><br><i>Tân Mỹ, ngày ${now.getDate()} tháng ${now.getMonth()+1} năm ${now.getFullYear()}</i></div></div>
      <h1>KẾT QUẢ THẨM ĐỊNH TÌNH HÌNH THỰC HIỆN NGHỊ QUYẾT, CHƯƠNG TRÌNH, KẾ HOẠCH</h1><p class="sub">${esc(k.ten)} (từ ngày ${esc(fmtISO(k.tu_ngay))} đến ngày ${esc(fmtISO(k.den_ngay))})</p>
      <p class="sum">Tổng số ${its.length} nhiệm vụ, chỉ tiêu; đã thẩm định ${tdK.length} nhiệm vụ, trong đó: hoàn thành ${count("hoan_thanh")}, đúng tiến độ ${count("dung_tien_do")}, chậm tiến độ ${count("cham")}, chưa thực hiện ${count("chua_thuc_hien")}.</p>
      <table><thead><tr><th style="width:5%">TT</th><th>Nhiệm vụ, chỉ tiêu</th><th style="width:18%">Đơn vị chủ trì</th><th style="width:28%">Kết quả thẩm định</th></tr></thead><tbody>${rows}</tbody></table>
      <script>window.onload=()=>window.print()<\/script></body></html>`;
    const w=window.open("","_blank");if(!w){toast("Trình duyệt chặn cửa sổ in","");return;}
    w.document.open();w.document.write(html);w.document.close();
  }

  // ================= Sự kiện =================
  function handle(action,el){
    const d=el.dataset;
    const map={
      "new-vb":()=>editVb(),"new-child":()=>editVb("",d.vb),"edit-vb":()=>editVb(d.vb),"new-nv":()=>editNv("",d.vb),"edit-nv":()=>editNv(d.nv),
      "report":()=>openLog(d.nv,true),"log":()=>openLog(d.nv),"go-task":()=>goToTask(d.nv),"ban-hanh":()=>banHanhForm(d.vb),"open-tasks":()=>openTasks(),
      "history":()=>history(d.nv),"open-file":()=>openFile(d.path),"remind":()=>remindAll(el),
      "save-td":()=>saveTd(),"accept-self":()=>acceptSelf(),"ky-state":()=>setKyState(d.state),"ky-close":()=>setKyState("da_chot"),
      "new-ky":()=>editKy(),"edit-ky":()=>editKy(d.ky),"review-ky":()=>{state.kySel=d.ky;state.view="tham-dinh";state.drafts={};render();},
      "print-ky":()=>printKy(d.ky),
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

  // Ở Tab Nhiệm vụ, nguồn "Nghị quyết": thêm nhiệm vụ tại Hệ thống văn bản để gắn đúng văn bản.
  function hookIntake(){
    const base=window.openGridTaskIntake;
    if(typeof base!=="function"||base.__nghiQuyet)return;
    const wrapped=function(values){
      if(window.currentTaskSource==="resolution"&&!values&&!isUnit()&&typeof switchPage==="function"){
        state.view="cay";switchPage("resolutions");load();
        toast("Thêm nhiệm vụ thực hiện Nghị quyết","Chọn văn bản trong Hệ thống văn bản, bấm Thêm nhiệm vụ.");return;
      }
      return base.apply(this,arguments);
    };
    wrapped.__nghiQuyet=true;window.openGridTaskIntake=wrapped;
  }
  document.addEventListener("DOMContentLoaded",hookIntake);

  window.renderResolutionTracker=render;
  window.loadResolutionSnapshot=()=>load();
  window.reloadNghiQuyet=()=>load(true);
  window.nhacBaoCaoTongHop=remindAll;
  let tries=0;
  const warm=setInterval(()=>{
    tries++;hookIntake();const ready=profile()&&client()&&window.uxTasksLoaded;
    if(ready||tries>60)clearInterval(warm);
    if(ready&&isUnit()&&typeof canAccessPage==="function"&&canAccessPage("resolutions"))load();
  },1000);
})();
