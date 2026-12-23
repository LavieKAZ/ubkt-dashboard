// Chương trình kiểm tra, giám sát năm của Ban Thường vụ Đảng ủy và Ủy ban Kiểm tra Đảng ủy.
// Hai cách xem: theo tháng (số cuộc, số tổ chức đảng, số đảng viên là đối tượng) và theo tổ chức đảng (thời gian, chủ thể).
// Thông tin cuộc, đơn vị mở ngay tại dòng, không dùng cửa sổ nổi.
(function chuongTrinhKtgs(){
  const NAM=2027;
  const CHU={ban_thuong_vu:"Ban Thường vụ Đảng ủy",uy_ban_kiem_tra:"Ủy ban Kiểm tra Đảng ủy"};
  const CHU_NGAN={ban_thuong_vu:"Ban Thường vụ",uy_ban_kiem_tra:"Ủy ban Kiểm tra"};
  const LOAI={kiem_tra:"Kiểm tra",giam_sat:"Giám sát",kiem_soat_tai_san:"Kiểm soát tài sản, thu nhập",thuong_xuyen:"Nhiệm vụ thường xuyên"};
  const KHOI=[["dang","Cơ quan Đảng, Hội đồng nhân dân, Mặt trận"],["cq","Khối chính quyền"],["llvt","Lực lượng vũ trang"],["th","Trường học"],["dn","Doanh nghiệp"],["kp","Khu phố"]];
  const MA_HOP_LE={ban_thuong_vu:{kiem_tra:["I_K30","I_KDH"],giam_sat:["I_GSCD"]},
    uy_ban_kiem_tra:{kiem_tra:["II_KNV","II_KTHKL","II_TCD","II_DP","II_KDH"],giam_sat:["II_GSCD"],kiem_soat_tai_san:["II_XMTS"]}};
  const LOAI_DV={kt:"kiem_tra",cd:"giam_sat",tx:"thuong_xuyen"};
  const TEN_DV={kt:"Kiểm tra",cd:"Giám sát chuyên đề",tx:"Giám sát thường xuyên"};
  const KE_HOACH={chua:"Chưa xây dựng",du_thao:"Đang dự thảo",ban_hanh:"Đã ban hành"};
  const state={data:null,loading:false,error:"",F:{chu:"all",loai:"all"},xem:"thang",thang:null,chiCo:false,tim:"",mo:null};

  const $=id=>document.getElementById(id);
  const esc=v=>String(v??"").replace(/[&<>'"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;","'":"&#39;",'"':"&quot;"}[c]));
  const fold=v=>String(v||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/đ/g,"d").replace(/Đ/g,"D").toLowerCase();
  const client=()=>typeof getSupabaseClient==="function"?getSupabaseClient():null;
  const toast=(t,b="")=>typeof showModuleToast==="function"&&showModuleToast(t,b);

  /* Tên đơn vị viết đầy đủ, không viết tắt */
  function fullName(t){
    return String(t||"").replace(/\bCTY CP\b|\bCty CP\b/g,"Công ty cổ phần").replace(/\bCTY TNHH TMSX\b/g,"Công ty trách nhiệm hữu hạn thương mại sản xuất")
      .replace(/\bCTY\b|\bCty\b/g,"Công ty").replace(/\bTNHH\b/g,"trách nhiệm hữu hạn").replace(/TH,THCS & THPT/g,"Tiểu học, Trung học cơ sở và Trung học phổ thông")
      .replace(/\bTHPT\b/g,"Trung học phổ thông").replace(/\bTHCS\b/g,"Trung học cơ sở").replace(/\bHĐND\b/g,"Hội đồng nhân dân").replace(/\bUBND\b/g,"Ủy ban nhân dân")
      .replace(/\bMTTQ\b/g,"Mặt trận Tổ quốc").replace(/\bCANADA\b/g,"Canada").replace(/Ủy ban kiểm tra/g,"Ủy ban Kiểm tra").replace(/Y Tế/g,"Y tế").replace(/\s+/g," ").trim();
  }
  function shortName(t){
    let s=fullName(t).replace(/^(Chi bộ cơ sở|Chi bộ Cơ sở|Chi bộ|Đảng bộ)\s+/i,"").replace(/\s+(phường Tân Mỹ|phường)$/i,"");
    s=s.replace(/^khu phố/i,"Khu phố").replace(/^phòng/i,"Phòng").replace(/^trường/i,"Trường").replace(/^Cơ sở Trạm/,"Trạm").replace(/^cơ sở /i,"");
    s=s.replace("Ban Xây dựng Đảng Đảng ủy","Ban Xây dựng Đảng").replace("Cơ quan Ủy ban Kiểm tra Đảng ủy","Cơ quan Ủy ban Kiểm tra");
    if(/^Quân sự$/i.test(s))s="Quân sự phường";if(/^Công an$/i.test(s))s="Công an phường";
    return s.charAt(0).toUpperCase()+s.slice(1);
  }
  const KHOI_ID={CB001:"dang",CB002:"dang",CB003:"dang",CB004:"dang",CB005:"dang",CB006:"dang",
    CB007:"cq",CB008B:"cq",CB009:"cq",CB010:"cq",CB011:"cq",CB012:"cq",CB013:"cq",CB040:"cq",QS:"llvt",CA:"llvt",TT009:"dn",TT010:"dn"};
  function khoiOf(u){
    if(KHOI_ID[u.id])return KHOI_ID[u.id];
    const t=fold(u.ten);
    if(/khu pho/.test(t))return"kp";
    if(/quan su|cong an/.test(t))return"llvt";
    if(/cong ty|cty/.test(t))return"dn";
    if(/truong/.test(t))return"th";
    if(/\bphong (kinh te|van hoa|noi vu|tai chinh)|trung tam (phuc vu|cung ung)|tram y te|quan ly du an|uy ban nhan dan/.test(t))return"cq";
    return"dang";
  }
  /* ---------- Tải dữ liệu ---------- */
  async function load(force){
    const page=$("page-chuong-trinh");if(!page)return;
    if(state.data&&!force){render();return;}
    if(state.loading)return;state.loading=true;state.error="";if(!state.data)render();
    try{
      const c=client();if(!c)throw Error("Chưa kết nối được hệ thống.");
      const {data,error}=await c.rpc("ctkg_xem",{p:{nam:NAM}});
      if(error)throw error;
      state.data=prepare(data);
    }catch(e){state.error="Chưa tải được chương trình. Đề nghị tải lại trang hoặc thử lại sau.";console.warn("ctkg_xem",e);}
    finally{state.loading=false;render();}
  }
  /* Ghép từng nội dung kế hoạch của đơn vị với cuộc đã khai trong số liệu tháng: cùng mục của Biểu thống kê, khai từ tháng bắt đầu trở đi. */
  function ghep(ds,sl){const dung=new Set();
    return ds.map(x=>({...x,loaiC:LOAI_DV[x.loai]||"kiem_tra"})).sort((a,b)=>(a.tu||99)-(b.tu||99)||a.stt-b.stt).map(x=>{
      if(x.ma_bieu&&x.tu){const i=sl.findIndex((m,j)=>!dung.has(j)&&m.loai===x.ma_bieu&&m.thang>=x.tu&&m.thang<=(x.den||x.tu)+1);if(i>=0){dung.add(i);x.daKhai=sl[i];}}return x;}).sort((a,b)=>a.stt-b.stt);}
  function prepare(d){
    const units=(d.don_vi||[]).map(u=>({...u,khoi:khoiOf(u),ten:fullName(u.ten),ngan:shortName(u.ten),chi_bo:(u.chi_bo||[]).map(fullName),
      tu:ghep(u.tu_thuc_hien||[],u.so_lieu||[]),thang_nop:u.thang_nop||[]}));
    const order=Object.fromEntries(KHOI.map(([k],i)=>[k,i]));
    units.sort((a,b)=>order[a.khoi]-order[b.khoi]||a.stt-b.stt);
    const byId=Object.fromEntries(units.map(u=>[u.id,u]));
    const cuoc=(d.cuoc||[]).map(c=>({...c,doi_tuong:(c.doi_tuong||[]).filter(id=>byId[id])}));
    const bieu=Object.fromEntries((d.bieu||[]).map(b=>[b.ma,{...b,ten:fullName(b.ten).replace(/\bUBKT\b/g,"Ủy ban kiểm tra")}]));
    return {nam:d.nam,quyen:d.quyen||{},units,byId,cuoc,han:d.han||{},bieu,bieuDs:(d.bieu||[]).map(b=>b.ma)};
  }


  /* ---------- Khung trang ---------- */
  const THANG=Array.from({length:12},(_,i)=>i+1);
  function render(){
    const page=$("page-chuong-trinh");if(!page)return;
    if(!page.dataset.ready){
      page.dataset.ready="1";
      page.innerHTML=`<div class="ctkg ctkg-ds2">
        <div class="ctkg-top">
          <div class="ctkg-seg ctkg-xem" role="group" aria-label="Cách xem" data-g="xem">
            <button type="button" data-v="thang" aria-pressed="true">Theo tháng</button>
            <button type="button" data-v="don_vi" aria-pressed="false">Theo tổ chức đảng</button>
          </div>
          <button id="ctkgToggle" class="btn btn-ghost" type="button" aria-expanded="false" aria-controls="ctkgFilters">Bộ lọc · Tất cả</button>
          <div class="ctkg-filters" id="ctkgFilters">
            <div class="ctkg-seg" role="group" aria-label="Lọc theo chủ thể" data-g="chu">
              <button type="button" data-v="all" aria-pressed="true">Tất cả chủ thể</button>
              <button type="button" data-v="ban_thuong_vu" aria-pressed="false"><i class="ctkg-sw is-tv"></i>Ban Thường vụ</button>
              <button type="button" data-v="uy_ban_kiem_tra" aria-pressed="false"><i class="ctkg-sw is-ub"></i>Ủy ban Kiểm tra</button>
              <button type="button" data-v="don_vi" aria-pressed="false"><i class="ctkg-sw is-dv"></i>Tổ chức đảng trực thuộc</button>
            </div>
            <div class="ctkg-seg" role="group" aria-label="Lọc theo loại cuộc" data-g="loai">
              <button type="button" data-v="all" aria-pressed="true">Tất cả loại cuộc</button>
              <button type="button" data-v="kiem_tra" aria-pressed="false">Kiểm tra</button>
              <button type="button" data-v="giam_sat" aria-pressed="false">Giám sát</button>
              <button type="button" data-v="kiem_soat_tai_san" aria-pressed="false">Kiểm soát tài sản, thu nhập</button>
            </div>
          </div>
          <div id="ctkgScope" hidden><strong></strong><button type="button" class="btn btn-ghost" id="ctkgReset">Bỏ lọc</button></div>
          <div class="ctkg-tools">
            <button type="button" class="btn btn-ghost ctkg-dc" id="ctkgTrung" hidden>Trùng lịch</button>
            <button type="button" class="btn btn-ghost ctkg-dc" id="ctkgThieuKp" hidden>Khu phố chưa ghi tên</button>
            <button type="button" class="btn btn-ghost ctkg-dc" id="ctkgDoiChieu">Đối chiếu Biểu thống kê</button>
            <button type="button" class="btn btn-primary" id="ctkgAdd" hidden>Thêm cuộc</button>
          </div>
        </div>
        <div id="ctkgStats" role="group" aria-label="Tổ chức đảng trực thuộc"></div>
        <div class="ctkg-state" id="ctkgState" hidden></div>
        <div id="ctkgView"></div>
      </div>`;
      bindShell(page);
    }
    const st=$("ctkgState");
    if(!state.data){st.hidden=false;st.textContent=state.error||"Đang tải chương trình…";$("ctkgView").innerHTML="";return;}
    st.hidden=!state.error;st.textContent=state.error;
    const q=state.data.quyen;$("ctkgAdd").hidden=!(q.ban_thuong_vu||q.uy_ban_kiem_tra);
    if(state.thang==null){const now=new Date(new Date().toLocaleString("en-US",{timeZone:"Asia/Ho_Chi_Minh"}));state.thang=now.getFullYear()===state.data.nam?now.getMonth()+1:"nam";}
    draw();
  }
  function showStats(units){
    const strip=$("ctkgStats");
    strip.innerHTML="<strong>Tổ chức đảng trực thuộc</strong>";
    const groups=[["Đã khai đặc điểm",u=>!!u.ke_hoach],["Có nội dung kế hoạch",u=>u.tu.length],["Đã ban hành kế hoạch",u=>u.ke_hoach==="ban_hanh"]];
    for(const [label,match] of groups){
      const list=units.filter(match),button=document.createElement("button");
      button.type="button";button.className="btn btn-ghost";button.textContent=label+" · "+list.length+"/"+units.length;
      button.onclick=()=>ganMo(hop(label,list.length?`<ul class="ctkg-ds">${list.map(u=>`<li><button type="button" data-mu="${esc(u.id)}">${esc(u.ten)}</button></li>`).join("")}</ul>`:"<p>Chưa có đơn vị.</p>"));
      strip.append(button);
    }
  }
  function filterScope(){
    const labels=["chu","loai"].filter(g=>state.F[g]!=="all").map(g=>document.querySelector(`.ctkg-seg[data-g="${g}"] [aria-pressed=true]`).textContent);
    const scope=$("ctkgScope");scope.hidden=!labels.length;
    $("ctkgToggle").textContent="Bộ lọc · "+(labels.join(" · ")||"Tất cả");
    scope.querySelector("strong").textContent="Đang xem: "+labels.join(" · ");
  }
  function bindShell(page){
    const title=$("moduleToastTitle");
    if(title){const mark=()=>$("moduleToast").classList.toggle("ctkg-pending",title.textContent==="Có tài khoản chờ phê duyệt");
      mark();new MutationObserver(mark).observe(title,{childList:true,characterData:true,subtree:true});}
    const toggle=$("ctkgToggle");toggle.onclick=()=>toggle.setAttribute("aria-expanded",toggle.getAttribute("aria-expanded")!=="true");
    $("ctkgReset").onclick=()=>{resetFilters();draw();};
    page.querySelectorAll(".ctkg-seg").forEach(g=>g.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;
      g.querySelectorAll("button").forEach(x=>x.setAttribute("aria-pressed",x===b));
      if(g.dataset.g==="xem")state.xem=b.dataset.v;else state.F[g.dataset.g]=b.dataset.v;
      if(state.data)draw();}));
    $("ctkgAdd").addEventListener("click",()=>edit(null));
    $("ctkgDoiChieu").addEventListener("click",()=>state.data&&doiChieu());
    $("ctkgTrung").addEventListener("click",()=>state.data&&dsTrung());
    $("ctkgThieuKp").addEventListener("click",()=>state.data&&dsThieuKp());
    const view=$("ctkgView");
    view.addEventListener("click",e=>{
      const th=e.target.closest("[data-th]");if(th){state.thang=th.dataset.th==="nam"?"nam":+th.dataset.th;draw();return;}
      const ed=e.target.closest("[data-edit]");if(ed){edit(state.data.cuoc.find(x=>x.id===ed.dataset.edit));return;}
      const oc=e.target.closest("[data-oc]");if(oc){e.preventDefault();moCuocTai(oc.dataset.oc);return;}
      const mu=e.target.closest("[data-mu2]");if(mu){e.preventDefault();moDonViTai(mu.dataset.mu2);}});
    view.addEventListener("input",e=>{if(e.target.id==="ctkgFind"){state.tim=e.target.value;locDonVi();}});
    view.addEventListener("change",e=>{if(e.target.id==="ctkgChiCo"){state.chiCo=e.target.checked;locDonVi();}});
  }

  /* ---------- Dữ liệu dùng chung ---------- */
  const visible=c=>{const F=state.F;if(F.chu==="don_vi")return false;if(F.chu!=="all"&&c.chu_the!==F.chu)return false;if(F.loai==="all")return true;return c.loai===F.loai;};
  const visDv=x=>{const F=state.F;if(F.chu!=="all"&&F.chu!=="don_vi")return false;if(F.loai==="all")return true;return x.loaiC===F.loai;};
  const nopTxt=k=>"tháng "+k.thang+(k.dat?", đã xác nhận":", chờ xác nhận");
  const byMonth=(a,b)=>a.tu_thang-b.tu_thang||b.den_thang-a.den_thang||a.thu_tu-b.thu_tu;
  const trongThang=(c,m)=>c.loai!=="thuong_xuyen"&&c.tu_thang<=m&&c.den_thang>=m;
  const dvTrongThang=(x,m)=>x.tu&&x.tu<=m&&(x.den||x.tu)>=m;
  const tgDv=x=>x.tu?("Tháng "+x.tu+((x.den||x.tu)>x.tu?" đến tháng "+x.den:"")):x.loai==="tx"?"Thường xuyên":"Chưa ghi tháng";
  const vn=s=>{const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(s||"");return m?`${m[3]}/${m[2]}/${m[1]}`:"";};
  const ngaySai=s=>/^\s*\d{1,2}\/\d{1,2}\/\d{4}\s*$/.test(s)?"không tồn tại. Đề nghị kiểm tra lại.":"chưa đúng dạng dd/mm/yyyy.";
  const iso=s=>{const m=/^\s*(\d{1,2})\/(\d{1,2})\/(\d{4})\s*$/.exec(s||"");if(!m)return null;const d=new Date(+m[3],m[2]-1,+m[1]);
    return d.getDate()==+m[1]&&d.getMonth()==m[2]-1?`${m[3]}-${String(m[2]).padStart(2,"0")}-${String(m[1]).padStart(2,"0")}`:null;};
  const thang=c=>c.loai==="thuong_xuyen"?"Cả năm":"Tháng "+c.tu_thang+(c.den_thang>c.tu_thang?" đến tháng "+c.den_thang+(c.den_du_kien?" (tháng kết thúc dự kiến)":""):"");
  const vanBan=c=>c.so_tb?`Đã có thông báo kết luận số ${c.so_tb}${c.ngay_tb?", ngày "+vn(c.ngay_tb):""}`:c.so_qd?`Đã có quyết định số ${c.so_qd}${c.ngay_qd?", ngày "+vn(c.ngay_qd):""}`:"Chưa có quyết định";
  const dvTxt=c=>c.dv_so==null?"Chưa nhập":c.dv_so+" đảng viên"+(c.dv_chuc_danh?" ("+c.dv_chuc_danh+")":"");
  /* Tổng hợp một tháng: số cuộc theo loại, số tổ chức đảng, số đảng viên là đối tượng. */
  function tongThang(m){
    const d=state.data,cs=d.cuoc.filter(c=>visible(c)&&trongThang(c,m)),tc=new Set();let kp=0,dv=0,chuaDv=0;
    cs.forEach(c=>{c.doi_tuong.forEach(id=>tc.add(id));kp+=c.so_chua_ro||0;if(c.dv_so==null)chuaDv++;else dv+=c.dv_so;});
    const ds=d.units.flatMap(u=>u.tu.filter(x=>x.loai!=="tx"&&visDv(x)&&dvTrongThang(x,m)).map(x=>({...x,u})));
    const trung=d.units.filter(u=>u.cuoc.filter(c=>trongThang(c,m)).length>1);
    return {cs,kt:cs.filter(c=>c.loai==="kiem_tra").length,gs:cs.filter(c=>c.loai==="giam_sat").length,ts:cs.filter(c=>c.loai==="kiem_soat_tai_san").length,
      tc:tc.size,kp,dv,chuaDv,ds,trung};
  }

  /* ---------- Vẽ ---------- */
  function draw(){
    const d=state.data;filterScope();
    d.units.forEach(u=>{u.all=d.cuoc.filter(c=>c.loai!=="thuong_xuyen"&&c.doi_tuong.includes(u.id)).sort(byMonth);u.cuoc=u.all.filter(visible);
      u.trung=THANG.filter(m=>u.all.filter(c=>trongThang(c,m)).length>1);});
    showStats(d.units);
    const nTrung=d.units.filter(u=>u.trung.length).length,nKp=d.cuoc.filter(c=>c.so_chua_ro>0&&c.loai!=="thuong_xuyen").length;
    const bT=$("ctkgTrung"),bK=$("ctkgThieuKp");bT.hidden=!nTrung;bT.textContent="Trùng lịch ("+nTrung+" đơn vị)";bK.hidden=!nKp;bK.textContent=nKp+" cuộc chưa ghi đủ tên khu phố";
    $("ctkgView").innerHTML=state.xem==="thang"?veThang():veDonVi();
    if(state.xem==="don_vi")locDonVi();
    const chon=$("ctkgView").querySelector(".ctkg-thang [aria-pressed=true]");if(chon){const bar=chon.parentElement;if(bar.scrollWidth>bar.clientWidth)bar.scrollLeft=chon.offsetLeft-bar.clientWidth/2+chon.offsetWidth/2;}
    if(state.mo){const el=$("ctkgView").querySelector(state.mo);state.mo=null;if(el){el.open=true;el.classList.add("is-moi");el.scrollIntoView({block:"center"});}}
  }
  function dongCuoc(c,m){
    const d=state.data,names=c.doi_tuong.map(id=>d.byId[id]?.ngan).filter(Boolean);
    const moc=m?(c.tu_thang===m?(c.den_thang>m?"Bắt đầu tháng này":"Trong tháng"):"Tiếp tục từ tháng "+c.tu_thang):"";
    return `<details class="ctkg-cuoc is-${c.chu_the==="ban_thuong_vu"?"tv":"ub"} is-${c.loai}" data-c="${esc(c.id)}">
      <summary><span class="ctkg-loai">${esc(LOAI[c.loai])}</span><b>${esc(c.ten)}</b>
        <span class="ctkg-meta">${esc(thang(c))}${moc?" · "+esc(moc):""} · ${esc(CHU_NGAN[c.chu_the])}</span>
        <span class="ctkg-meta">${c.loai==="thuong_xuyen"?"":esc((names.length?names.length+" tổ chức đảng":"Chưa chọn tổ chức đảng")+(c.so_chua_ro?" và "+c.so_chua_ro+" khu phố chưa ghi tên":"")+" · Đảng viên: "+dvTxt(c)+" · "+vanBan(c))}</span></summary>
      <div class="ctkg-ct">${chiTiet(c)}</div></details>`;
  }
  function chiTiet(c){
    const d=state.data,can=d.quyen[c.chu_the],names=c.doi_tuong.map(id=>d.byId[id]?.ngan).filter(Boolean);
    return `${c.noi_dung?`<p>${esc(c.noi_dung)}</p>`:""}<dl>
      ${c.chi_dao?`<dt>Chỉ đạo</dt><dd>${esc(c.chi_dao)}</dd>`:""}${c.tham_muu?`<dt>Tham mưu</dt><dd>${esc(c.tham_muu)}</dd>`:""}
      ${c.loai!=="thuong_xuyen"?`<dt>Tổ chức đảng là đối tượng</dt><dd>${names.length?esc(names.join("; ")):"Chưa chọn"}${c.so_chua_ro?esc(`; ${c.so_chua_ro} khu phố chưa ghi tên`):""}</dd>
        <dt>Đảng viên là đối tượng</dt><dd>${esc(dvTxt(c))}</dd>
        <dt>Mục của Biểu thống kê</dt><dd>${c.ma_bieu&&d.bieu[c.ma_bieu]?esc(d.bieu[c.ma_bieu].ten):"Không thuộc Biểu thống kê"}</dd>
        <dt>Văn bản</dt><dd>${esc(vanBan(c))}${c.so_tb&&c.so_qd?esc(`; quyết định số ${c.so_qd}${c.ngay_qd?", ngày "+vn(c.ngay_qd):""}`):""}</dd>
        <dt>Số liệu tháng</dt><dd>${(c.da_khai||[]).length?esc("Đã nộp "+c.da_khai.map(nopTxt).join("; ")):"Chưa có trong số liệu tháng"}</dd>`:""}
      ${c.can_bo_sung?`<dt>Cần bổ sung</dt><dd class="is-warn">${esc(c.can_bo_sung)}</dd>`:""}</dl>
      ${can?`<p class="ctkg-act"><button type="button" class="btn btn-primary" data-edit="${esc(c.id)}">Sửa thông tin cuộc và đối tượng</button></p>`:""}`;
  }
  function veThang(){
    const d=state.data,m=state.thang;
    const nut=`<div class="ctkg-thang" role="group" aria-label="Chọn tháng"><button type="button" data-th="nam" aria-pressed="${m==="nam"}">Cả năm</button>${THANG.map(i=>{const t=tongThang(i);const n=t.cs.length+(state.F.chu==="don_vi"?t.ds.length:0);
      return `<button type="button" data-th="${i}" aria-pressed="${m===i}">Tháng ${i}<small>${n?n+(state.F.chu==="don_vi"?" nội dung":" cuộc"):"Không có"}</small></button>`;}).join("")}</div>`;
    if(m==="nam"){
      const rows=THANG.map(i=>{const t=tongThang(i);const kt=t.ds.filter(x=>x.loai==="kt").length,gs=t.ds.filter(x=>x.loai!=="kt").length;
        return `<tr><th scope="row"><button type="button" data-th="${i}">Tháng ${i}</button></th><td>${t.kt}</td><td>${t.gs}</td><td>${t.ts}</td><td>${t.tc}${t.kp?` <small>+ ${t.kp} khu phố chưa ghi tên</small>`:""}</td><td>${t.dv}${t.chuaDv?` <small>${t.chuaDv} cuộc chưa nhập</small>`:""}</td><td>${kt+gs?`${kt} kiểm tra, ${gs} giám sát`:"0"}</td></tr>`;}).join("");
      return nut+`<div class="ctkg-bang"><table><thead><tr><th scope="col">Tháng</th><th scope="col">Cuộc kiểm tra</th><th scope="col">Cuộc giám sát</th><th scope="col">Kiểm soát tài sản, thu nhập</th><th scope="col">Tổ chức đảng là đối tượng</th><th scope="col">Đảng viên là đối tượng</th><th scope="col">Tổ chức đảng trực thuộc tự thực hiện</th></tr></thead><tbody>${rows}</tbody></table></div>`;
    }
    const t=tongThang(m);
    const o=(n,ten,phu="",k="")=>`<div class="ctkg-o${k}"><b>${n}</b><span>${esc(ten)}</span>${phu?`<small>${esc(phu)}</small>`:""}</div>`;
    let h=nut+`<div class="ctkg-tong">${state.F.chu==="don_vi"?
      o(t.ds.filter(x=>x.loai==="kt").length,"Nội dung kiểm tra của tổ chức đảng trực thuộc")+o(t.ds.filter(x=>x.loai!=="kt").length,"Nội dung giám sát của tổ chức đảng trực thuộc")+o(new Set(t.ds.map(x=>x.u.id)).size,"Tổ chức đảng thực hiện")
      :o(t.kt,"Cuộc kiểm tra")+o(t.gs,"Cuộc giám sát")+(t.ts?o(t.ts,"Kiểm soát tài sản, thu nhập"):"")+o(t.tc,"Tổ chức đảng là đối tượng",t.kp?"và "+t.kp+" khu phố chưa ghi tên":"")+o(t.dv,"Đảng viên là đối tượng",t.chuaDv?t.chuaDv+" cuộc chưa nhập số đảng viên":"")}</div>`;
    if(t.trung.length)h+=`<p class="ctkg-canh">Tháng ${m} có ${t.trung.length} tổ chức đảng nhận từ hai cuộc trở lên: ${t.trung.map(u=>`<button type="button" class="ctkg-lk" data-mu2="${esc(u.id)}">${esc(u.ngan)}</button>`).join(", ")}.</p>`;
    [["ban_thuong_vu","Ban Thường vụ Đảng ủy"],["uy_ban_kiem_tra","Ủy ban Kiểm tra Đảng ủy"]].forEach(([k,ten])=>{const cs=t.cs.filter(c=>c.chu_the===k).sort(byMonth);
      if(state.F.chu!=="all"&&state.F.chu!==k)return;
      h+=`<section class="ctkg-nhom"><h3>${esc(ten)} <small>${cs.length} cuộc</small></h3>${cs.length?cs.map(c=>dongCuoc(c,m)).join(""):`<p class="ctkg-trong">Không có cuộc trong tháng ${m}.</p>`}</section>`;});
    if(state.F.chu==="all"||state.F.chu==="don_vi"){
      h+=`<section class="ctkg-nhom"><h3>Tổ chức đảng trực thuộc tự kiểm tra, giám sát <small>${t.ds.length} nội dung</small></h3>${t.ds.length?`<ul class="ctkg-dvt">${t.ds.map(x=>`<li><button type="button" class="ctkg-lk" data-mu2="${esc(x.u.id)}">${esc(x.u.ngan)}</button><span>${esc(tgDv(x)+" · "+(TEN_DV[x.loai]||""))}</span>${esc(x.noi_dung||"")}${x.doi_tuong?`<em>Đối tượng: ${esc(x.doi_tuong)}</em>`:""}</li>`).join("")}</ul>`:`<p class="ctkg-trong">Chưa có nội dung trong tháng ${m}.</p>`}</section>`;}
    const tx=d.cuoc.filter(c=>c.loai==="thuong_xuyen"&&visible(c));
    if(tx.length)h+=`<details class="ctkg-nhom ctkg-tx"><summary>Nhiệm vụ thường xuyên (${tx.length})</summary>${tx.map(c=>dongCuoc(c,0)).join("")}</details>`;
    return h;
  }
  function veDonVi(){
    const d=state.data;
    let h=`<div class="ctkg-locdv"><label class="ctkg-find"><span class="sr-only">Tìm tổ chức đảng</span><input id="ctkgFind" type="search" placeholder="Tìm tổ chức đảng" autocomplete="off" value="${esc(state.tim)}"></label>
      <label class="ctkg-check"><input type="checkbox" id="ctkgChiCo"${state.chiCo?" checked":""}> Chỉ hiện đơn vị có cuộc</label></div>`;
    KHOI.forEach(([k,ten])=>{const us=d.units.filter(u=>u.khoi===k);if(!us.length)return;
      h+=`<section class="ctkg-khoi2" data-k="${k}"><h3>${esc(ten)} <small data-dem></small></h3>${us.map(dongDonVi).join("")}</section>`;});
    return h;
  }
  function dongDonVi(u){
    const cs=state.F.chu==="don_vi"?[]:u.cuoc,tu=u.tu.filter(visDv);
    const kh=u.ke_hoach?KE_HOACH[u.ke_hoach]+(u.ke_hoach==="ban_hanh"&&u.dieu_kien?" · "+u.dieu_kien:""):"Chưa khai";
    const co=cs.length||(state.F.chu==="don_vi"&&tu.length);
    return `<details class="ctkg-dv${co?"":" is-trong"}" data-u="${esc(u.id)}" data-ten="${esc(fold(u.ten))}" data-co="${co?1:0}">
      <summary><span class="ctkg-dv-ten"><b>${esc(u.ngan)}</b><small>${u.loai==="B"?"Đảng bộ":"Chi bộ"} · Kế hoạch năm: ${esc(kh)}</small></span>
        <span class="ctkg-dv-ds">${state.F.chu==="don_vi"?(tu.length?tu.map(x=>`<span class="ctkg-dvc is-dv"><i>${esc(tgDv(x))}</i>${esc((TEN_DV[x.loai]||"")+": "+(x.noi_dung||""))}</span>`).join(""):`<span class="ctkg-trong">Chưa có nội dung tự thực hiện</span>`)
          :(cs.length?cs.map(c=>`<span class="ctkg-dvc is-${c.chu_the==="ban_thuong_vu"?"tv":"ub"}"><i>${esc(thang(c).replace(" (tháng kết thúc dự kiến)",""))}</i>${esc(CHU_NGAN[c.chu_the]+" · "+LOAI[c.loai])}</span>`).join(""):`<span class="ctkg-trong">Chưa có trong chương trình</span>`)}</span></summary>
      <div class="ctkg-ct">
        ${u.trung.length?`<p class="is-warn">${esc(u.trung.map(m=>"Tháng "+m+" có "+u.all.filter(c=>trongThang(c,m)).length+" cuộc").join("; "))} tại đơn vị. Đề nghị đối chiếu lịch.</p>`:""}
        ${cs.length?`<h4>Các cuộc đơn vị nhận</h4>${cs.map(c=>dongCuoc(c,0)).join("")}`:""}
        <h4>Kế hoạch của đơn vị</h4>
        ${u.tu.length?`<ul class="ctkg-dvl">${u.tu.map(x=>`<li><span>${esc(tgDv(x))}${x.uoc&&x.thoi_gian?esc(" · "+x.thoi_gian):""} · ${esc(TEN_DV[x.loai]||"")}</span>${esc(x.noi_dung||"")}${x.doi_tuong?`<em>${esc(x.doi_tuong)}</em>`:""}${x.ma_bieu&&state.data.bieu[x.ma_bieu]?`<em>${esc(state.data.bieu[x.ma_bieu].ten)}</em>`:""}${x.loai!=="tx"?`<em class="${x.daKhai?(x.daKhai.dat?"is-ok":"is-cho"):""}">${esc(x.daKhai?"Đã nộp số liệu "+nopTxt(x.daKhai):"Chưa có trong số liệu tháng")}</em>`:""}</li>`).join("")}</ul>`:`<p>Chưa khai nội dung kế hoạch.</p>`}
        <dl><dt>Số liệu kiểm tra, giám sát hằng tháng</dt><dd>${u.thang_nop.length?esc("Đã nộp: "+u.thang_nop.map(t=>"tháng "+t.thang+(t.trang_thai==="dat"?"":t.trang_thai==="tra_lai"?" (trả lại)":" (chờ xác nhận)")).join("; ")):"Chưa nộp"}</dd>
        <dt>Hồ sơ địa bàn</dt><dd>${u.ho_so?esc(u.ho_so+" văn bản"):"Chưa có văn bản"}</dd>
        ${u.chi_bo.length?`<dt>Chi bộ trực thuộc</dt><dd>${esc(u.chi_bo.join("; "))}</dd>`:""}</dl>
      </div></details>`;
  }
  function locDonVi(){
    const v=fold(state.tim.trim());
    $("ctkgView").querySelectorAll(".ctkg-khoi2").forEach(s=>{let n=0,co=0;
      s.querySelectorAll(".ctkg-dv").forEach(r=>{const hien=(!v||r.dataset.ten.includes(v))&&(!state.chiCo||r.dataset.co==="1");r.hidden=!hien;if(hien){n++;if(r.dataset.co==="1")co++;}});
      s.hidden=!n;s.querySelector("[data-dem]").textContent=n+" đơn vị · "+co+" có cuộc";});
  }
  /* Mở đúng cuộc, đơn vị ngay tại chỗ */
  function moCuocTai(id){const c=state.data.cuoc.find(x=>x.id===id);if(!c)return;resetFilters();
    state.xem="thang";state.thang=c.loai==="thuong_xuyen"?(state.thang==="nam"?1:state.thang):c.tu_thang;daXem();
    state.mo=`details.ctkg-cuoc[data-c="${CSS.escape(id)}"]`;draw();if(c.loai==="thuong_xuyen")$("ctkgView").querySelector(".ctkg-tx").open=true;}
  function moDonViTai(id){resetFilters();state.xem="don_vi";state.tim="";state.chiCo=false;daXem();state.mo=`details.ctkg-dv[data-u="${CSS.escape(id)}"]`;draw();}
  function daXem(){document.querySelectorAll('.ctkg-seg[data-g="xem"] button').forEach(x=>x.setAttribute("aria-pressed",x.dataset.v===state.xem));}

  /* ---------- Thêm, sửa, xóa cuộc ---------- */
  function edit(c){
    const d=state.data;if(!d)return;const q=d.quyen;
    const chus=Object.keys(CHU).filter(k=>q[k]);if(!chus.length)return;
    const v=c||{chu_the:chus[0],loai:"kiem_tra",ten:"",noi_dung:"",tu_thang:1,den_thang:1,den_du_kien:false,chi_dao:"",tham_muu:"",doi_tuong:[],so_chua_ro:0,can_bo_sung:"",ma_bieu:null};
    const opt=(o,sel)=>Object.entries(o).map(([k,t])=>`<option value="${k}"${k===sel?" selected":""}>${esc(t)}</option>`).join("");
    const months=sel=>Array.from({length:12},(_,i)=>`<option value="${i+1}"${i+1===sel?" selected":""}>Tháng ${i+1}</option>`).join("");
    const picked=new Set(v.doi_tuong||[]);
    const groups=KHOI.map(([k,ten])=>{const us=d.units.filter(u=>u.khoi===k);if(!us.length)return"";
      return `<fieldset class="ctkg-pick-group"><legend>${esc(ten)}</legend>${us.map(u=>`<label data-name="${esc(fold(u.ten))}"><input type="checkbox" name="doi_tuong" value="${esc(u.id)}"${picked.has(u.id)?" checked":""}> ${esc(u.ngan)}</label>`).join("")}</fieldset>`;}).join("");
    const box=document.createElement("dialog");box.className="task-progress-dialog modal-card ctkg-dialog";box.setAttribute("aria-label",c?"Sửa cuộc":"Thêm cuộc");
    box.innerHTML=`<form novalidate><h3>${c?"Sửa cuộc":"Thêm cuộc"}</h3>
      <div class="ctkg-form-row"><label>Chủ thể<select name="chu_the">${opt(Object.fromEntries(chus.map(k=>[k,CHU[k]])),v.chu_the)}</select></label>
        <label>Loại<select name="loai">${opt(LOAI,v.loai)}</select></label></div>
      <label>Tên cuộc <span class="ctkg-req">*</span><input name="ten" maxlength="300" value="${esc(v.ten)}" required></label>
      <label>Nội dung, căn cứ<textarea name="noi_dung" rows="3" maxlength="3000">${esc(v.noi_dung||"")}</textarea></label>
      <div class="ctkg-form-row ctkg-when"><label>Từ tháng<select name="tu_thang">${months(v.tu_thang||1)}</select></label>
        <label>Đến tháng<select name="den_thang">${months(v.den_thang||v.tu_thang||1)}</select></label></div>
      <label class="ctkg-check ctkg-when"><input type="checkbox" name="den_du_kien"${v.den_du_kien?" checked":""}> Tháng kết thúc là dự kiến</label>
      <div class="ctkg-form-row"><label>Chỉ đạo (chức danh)<input name="chi_dao" maxlength="200" value="${esc(v.chi_dao||"")}"></label>
        <label>Tham mưu (chức danh)<input name="tham_muu" maxlength="200" value="${esc(v.tham_muu||"")}"></label></div>
      <label class="ctkg-when">Thuộc mục của Biểu thống kê<select name="ma_bieu"></select></label>
      <div class="ctkg-form-row ctkg-when"><label>Số quyết định<input name="so_qd" maxlength="100" value="${esc(v.so_qd||"")}"></label>
        <label>Ngày quyết định<input name="ngay_qd" maxlength="10" placeholder="dd/mm/yyyy" value="${esc(vn(v.ngay_qd))}"></label></div>
      <div class="ctkg-form-row ctkg-when"><label>Số thông báo kết luận<input name="so_tb" maxlength="100" value="${esc(v.so_tb||"")}"></label>
        <label>Ngày thông báo kết luận<input name="ngay_tb" maxlength="10" placeholder="dd/mm/yyyy" value="${esc(vn(v.ngay_tb))}"></label></div>
      <div class="ctkg-pick ctkg-when"><div class="ctkg-pick-head"><b>Đối tượng</b><span data-count></span></div><div class="ctkg-picked" data-picked></div>
        <label class="sr-only" for="ctkgPickFind">Tìm đối tượng</label><input id="ctkgPickFind" type="search" placeholder="Tìm tổ chức đảng">
        <div class="ctkg-pick-list">${groups}</div>
        <label>Số khu phố chưa ghi tên<input name="so_chua_ro" type="number" min="0" max="60" value="${Number(v.so_chua_ro)||0}"></label></div>
      <div class="ctkg-form-row ctkg-when"><label>Số đảng viên là đối tượng<input name="dv_so" type="number" min="0" max="10000" inputmode="numeric" value="${v.dv_so??""}"></label>
        <label>Chức danh đảng viên là đối tượng<input name="dv_chuc_danh" maxlength="300" value="${esc(v.dv_chuc_danh||"")}"></label></div>
      <label>Cần bổ sung<textarea name="can_bo_sung" rows="2" maxlength="1000">${esc(v.can_bo_sung||"")}</textarea></label>
      <p role="alert" hidden></p>
      <footer>${c?`<button type="button" class="btn btn-ghost ctkg-del" data-del>Xóa cuộc</button>`:""}<span class="ctkg-gap"></span>
        <button type="button" class="btn btn-ghost" data-cancel>Hủy</button><button type="submit" class="btn btn-primary">Lưu</button></footer></form>`;
    document.body.append(box);
    const form=box.querySelector("form"),err=form.querySelector("[role=alert]"),save=form.querySelector("[type=submit]");
    let maChon=v.ma_bieu||"";
    const syncMa=()=>{const sel=form.ma_bieu;if(sel.options.length)maChon=sel.value;const ds=MA_HOP_LE[form.chu_the.value]?.[form.loai.value]||[];
      const opts=(form.loai.value==="kiem_soat_tai_san"?[["","Không thuộc Biểu thống kê"]]:[]).concat(ds.map(m=>[m,d.bieu[m]?.ten||m]));
      sel.innerHTML=opts.map(([m,t])=>`<option value="${m}">${esc(t)}</option>`).join("");
      sel.value=opts.some(([m])=>m===maChon)?maChon:(opts[0]?.[0]??"");sel.closest("label").hidden=!opts.length;};
    const sync=()=>{const tx=form.loai.value==="thuong_xuyen";form.querySelectorAll(".ctkg-when").forEach(e=>e.hidden=tx);syncMa();
      const ck=[...form.querySelectorAll("[name=doi_tuong]:checked")],n=ck.length;form.querySelector("[data-count]").textContent=n?`Đã chọn ${n} tổ chức đảng`:"Chưa chọn";
      form.querySelector("[data-picked]").innerHTML=ck.map(i=>`<button type="button" data-bo="${esc(i.value)}" aria-label="Bỏ ${esc(d.byId[i.value]?.ngan||"")}">${esc(d.byId[i.value]?.ngan||i.value)} <span aria-hidden="true">×</span></button>`).join("");};
    form.addEventListener("change",sync);sync();
    form.querySelector("#ctkgPickFind").addEventListener("input",e=>{const t=fold(e.target.value.trim());form.querySelectorAll(".ctkg-pick-group label").forEach(l=>l.hidden=!!t&&!l.dataset.name.includes(t));
      form.querySelectorAll(".ctkg-pick-group").forEach(g=>g.hidden=![...g.querySelectorAll("label")].some(l=>!l.hidden));});
    form.querySelector("[data-picked]").addEventListener("click",e=>{const b=e.target.closest("[data-bo]");if(!b)return;const i=form.querySelector(`[name=doi_tuong][value="${CSS.escape(b.dataset.bo)}"]`);if(i){i.checked=false;sync();}});
    form.querySelector("[data-cancel]").onclick=()=>box.close();
    box.addEventListener("close",()=>box.remove(),{once:true});
    const fail=m=>{err.textContent=m;err.hidden=false;};
    form.onsubmit=async e=>{e.preventDefault();err.hidden=true;
      const ten=form.ten.value.trim(),tu=+form.tu_thang.value,den=+form.den_thang.value,loai=form.loai.value;
      if(ten.length<3){fail("Vui lòng nhập tên cuộc (ít nhất 3 ký tự).");form.ten.focus();return;}
      if(loai!=="thuong_xuyen"&&den<tu){fail("Tháng kết thúc không được trước tháng bắt đầu.");form.den_thang.focus();return;}
      const nq=form.ngay_qd.value.trim(),nt=form.ngay_tb.value.trim(),iq=iso(nq),it=iso(nt);
      if(nq&&!iq){fail("Ngày quyết định "+ngaySai(nq));form.ngay_qd.focus();return;}
      if(nt&&!it){fail("Ngày thông báo kết luận "+ngaySai(nt));form.ngay_tb.focus();return;}
      if(iq&&it&&it<iq){fail("Ngày thông báo kết luận không được trước ngày quyết định.");form.ngay_tb.focus();return;}
      const p={nam:d.nam,chu_the:form.chu_the.value,loai,ten,noi_dung:form.noi_dung.value,tu_thang:tu,den_thang:den,den_du_kien:form.den_du_kien.checked,
        chi_dao:form.chi_dao.value,tham_muu:form.tham_muu.value,doi_tuong:[...form.querySelectorAll("[name=doi_tuong]:checked")].map(i=>i.value),
        so_chua_ro:Math.max(0,Math.min(60,+form.so_chua_ro.value||0)),can_bo_sung:form.can_bo_sung.value,
        ma_bieu:loai==="thuong_xuyen"?null:(form.ma_bieu.value||null),so_qd:form.so_qd.value,ngay_qd:iq,so_tb:form.so_tb.value,ngay_tb:it,
        dv_so:form.dv_so.value===""?null:Math.max(0,Math.min(10000,Math.floor(+form.dv_so.value)||0)),dv_chuc_danh:form.dv_chuc_danh.value};
      if(c)p.id=c.id;
      save.disabled=true;save.textContent="Đang lưu…";
      try{const r=await call("ctkg_luu",p);if(r?.loi){fail(r.loi);return;}
        box.close();toast(c?"Đã lưu thay đổi":"Đã thêm cuộc",ten);await load(true);moCuocTai(r.id);}
      catch(x){fail(friendly(x));}
      finally{save.disabled=false;save.textContent="Lưu";}};
    form.querySelector("[data-del]")?.addEventListener("click",()=>confirmDelete(c,box));
    box.showModal();form.ten.focus();
  }
  function confirmDelete(c,parent){
    const box=document.createElement("dialog");box.className="task-progress-dialog modal-card";box.setAttribute("aria-label","Xóa cuộc");
    box.innerHTML=`<form><h3>Xóa cuộc này?</h3><p>${esc(c.ten)}</p><p>Cuộc và các đối tượng của cuộc sẽ không còn trong chương trình.</p><p role="alert" hidden></p>
      <footer><button type="button" class="btn btn-ghost" data-cancel>Quay lại</button><button type="submit" class="btn btn-primary ctkg-danger">Xóa cuộc</button></footer></form>`;
    document.body.append(box);const form=box.querySelector("form"),err=form.querySelector("[role=alert]");
    form.querySelector("[data-cancel]").onclick=()=>box.close();box.addEventListener("close",()=>box.remove(),{once:true});
    form.onsubmit=async e=>{e.preventDefault();try{const r=await call("ctkg_xoa",{id:c.id});if(r?.loi){err.textContent=r.loi;err.hidden=false;return;}
      box.close();parent.close();toast("Đã xóa cuộc",c.ten);await load(true);}catch(x){err.textContent=friendly(x);err.hidden=false;}};
    box.showModal();
  }
  /* ---------- Hộp thoại danh sách ---------- */
  function hop(tieuDe,noiDung,cls=""){
    const box=document.createElement("dialog");box.className="task-progress-dialog modal-card ctkg-dialog ctkg-dc-box "+cls;box.setAttribute("aria-label",tieuDe);
    box.innerHTML=`<form method="dialog"><h3>${esc(tieuDe)}</h3><div data-body>${noiDung}</div>
      <footer><span class="ctkg-gap"></span><button type="submit" class="btn btn-primary">Đóng</button></footer></form>`;
    document.body.append(box);box.addEventListener("close",()=>box.remove(),{once:true});box.showModal();return box;
  }
  function resetFilters(){
    state.F={chu:"all",loai:"all"};
    document.querySelectorAll(".ctkg-seg button").forEach(x=>x.setAttribute("aria-pressed",x.dataset.v==="all"));
  }
  const moDonVi=(box,id)=>{box.close();moDonViTai(id);};
  const moCuoc=(box,id)=>{box.close();moCuocTai(id);};
  function ganMo(box){box.querySelectorAll("[data-mu]").forEach(b=>b.addEventListener("click",()=>moDonVi(box,b.dataset.mu)));
    box.querySelectorAll("[data-mc2]").forEach(b=>b.addEventListener("click",()=>moCuoc(box,b.dataset.mc2)));}
  function dsTrung(){
    const d=state.data;const us=d.units.filter(u=>u.trung.length);
    const box=hop("Trùng lịch tại tổ chức đảng trực thuộc",`<ul class="ctkg-ds">${us.map(u=>`<li><button type="button" data-mu="${esc(u.id)}"><b>${esc(u.ngan)}</b>${u.trung.map(m=>`<span>Tháng ${m}: ${esc(u.all.filter(c=>c.tu_thang<=m&&c.den_thang>=m).map(c=>CHU_NGAN[c.chu_the]+" – "+c.ten).join("; "))}</span>`).join("")}</button></li>`).join("")}</ul>`);
    ganMo(box);
  }
  function dsThieuKp(){
    const d=state.data;const cs=d.cuoc.filter(c=>c.so_chua_ro>0&&c.loai!=="thuong_xuyen").sort((a,b)=>a.tu_thang-b.tu_thang);
    const tong=cs.reduce((a,c)=>a+c.so_chua_ro,0);
    const box=hop("Cuộc chưa ghi đủ tên khu phố",`<p>${cs.length} cuộc, tổng cộng ${tong} lượt khu phố chưa ghi tên.</p><ul class="ctkg-ds">${cs.map(c=>`<li><button type="button" data-mc2="${esc(c.id)}"><b>${esc(c.ten)}</b><span>${esc(thang(c)+" · "+CHU_NGAN[c.chu_the]+" · còn "+c.so_chua_ro+" khu phố chưa ghi tên")}</span></button></li>`).join("")}</ul>`);
    ganMo(box);
  }
  /* ---------- Đối chiếu với Biểu thống kê ---------- */
  function doiChieu(){
    const d=state.data;const now=new Date(new Date().toLocaleString("en-US",{timeZone:"Asia/Ho_Chi_Minh"}));
    let ky=now.getFullYear()===d.nam?String(now.getMonth()+1):"nam";
    const box=hop("Đối chiếu Biểu thống kê năm "+d.nam,"","ctkg-dc-lon");const body=box.querySelector("[data-body]");
    const opts=`<option value="nam">Cả năm ${d.nam}</option>`+Array.from({length:12},(_,i)=>`<option value="${i+1}">Tháng ${i+1} năm ${d.nam}</option>`).join("");
    const ve=()=>{
      const m=ky==="nam"?0:+ky;
      const ct=d.cuoc.filter(c=>c.loai!=="thuong_xuyen"&&(!m||(c.tu_thang<=m&&c.den_thang>=m)||(c.da_khai||[]).some(k=>k.thang===m)));
      const lich=c=>!m||(c.tu_thang<=m&&c.den_thang>=m);
      const khai=(c,dat)=>(c.da_khai||[]).some(k=>(!m||k.thang===m)&&k.dat===dat);
      const dv=d.units.flatMap(u=>u.tu.filter(x=>x.loai!=="tx").map(x=>({...x,u})));
      const dvLich=x=>!m||(x.tu&&x.tu<=m&&(x.den||x.tu)>=m);
      const dvKhai=(x,dat)=>x.daKhai&&(!m||x.daKhai.thang===m)&&x.daKhai.dat===dat;
      const cot=[
        ["Cuộc cấp phường theo lịch",(f)=>ct.filter(c=>f(c)&&lich(c)),"c"],
        ["Có quyết định",(f)=>ct.filter(c=>f(c)&&lich(c)&&c.so_qd),"c"],
        ["Có thông báo kết luận",(f)=>ct.filter(c=>f(c)&&lich(c)&&c.so_tb),"c"],
        ["Số liệu tháng đã xác nhận",(f)=>ct.filter(c=>f(c)&&khai(c,true)),"c"],
        ["Số liệu tháng chờ xác nhận",(f)=>ct.filter(c=>f(c)&&khai(c,false)),"c"],
        ["Kế hoạch tổ chức đảng trực thuộc theo lịch",(f)=>dv.filter(x=>f(x)&&dvLich(x)),"d"],
        ["Tổ chức đảng trực thuộc đã xác nhận số liệu",(f)=>dv.filter(x=>f(x)&&dvKhai(x,true)),"d"],
        ["Tổ chức đảng trực thuộc chờ xác nhận",(f)=>dv.filter(x=>f(x)&&dvKhai(x,false)),"d"]];
      const nhom=[];
      const dong=(ten,f)=>{const ds=cot.map(([,g,t])=>[g(f),t]);nhom.push(ds);const r=nhom.length-1;
        return `<tr><th scope="row">${esc(ten)}</th>${ds.map(([l],k)=>`<td>${l.length?`<button type="button" data-o="${r}:${k}">${l.length}</button>`:`<span>0</span>`}</td>`).join("")}</tr>`;};
      const phan=ph=>d.bieuDs.filter(ma=>d.bieu[ma].phan===ph).map(ma=>dong(d.bieu[ma].ten,x=>x.ma_bieu===ma)).join("");
      const chuaGan=x=>!x.ma_bieu&&(x.loai==="kiem_tra"||x.loai==="giam_sat"||x.loai==="kt"||x.loai==="cd");
      const khongThuoc=x=>!x.ma_bieu&&x.loai==="kiem_soat_tai_san";
      let html=`<div class="ctkg-dc-ky"><label>Kỳ đối chiếu<select data-ky>${opts}</select></label></div>
        <div class="ctkg-dc-wrap"><table class="ctkg-dc-t"><thead><tr><th scope="col">Mục của Biểu thống kê</th>${cot.map(([t])=>`<th scope="col">${esc(t)}</th>`).join("")}</tr></thead><tbody>
        <tr class="ctkg-dc-g"><th colspan="${cot.length+1}">Phần I</th></tr>${phan("I")}<tr class="ctkg-dc-g"><th colspan="${cot.length+1}">Phần II</th></tr>${phan("II")}
        <tr class="ctkg-dc-g"><th colspan="${cot.length+1}">Cần rà soát</th></tr>${dong("Chưa gắn mục của Biểu thống kê",chuaGan)}${dong("Không thuộc Biểu thống kê",khongThuoc)}
        </tbody></table></div><div class="ctkg-dc-ct" data-ct hidden></div>`;
      if(m){const st=u=>{const t=u.thang_nop.find(x=>x.thang===m);return !t?"chua":t.trang_thai==="dat"?(t.khong_phat_sinh?"kps":"dat"):t.trang_thai;};
        const g=[["dat","Đã xác nhận"],["kps","Không phát sinh, đã xác nhận"],["da_nop","Chờ xác nhận"],["tra_lai","Trả lại"],["chua","Chưa nộp"]];
        html+=`<h4 class="ctkg-dc-h">Tình hình nộp số liệu tháng ${m} của ${d.units.length} tổ chức đảng trực thuộc</h4><div class="ctkg-dc-nop">${g.map(([k,t])=>{const us=d.units.filter(u=>st(u)===k);
          return `<details${k==="chua"||k==="tra_lai"?" open":""}><summary><b>${us.length}</b> ${esc(t)}</summary>${us.length?`<ul class="ctkg-ds is-gon">${us.map(u=>`<li><button type="button" data-mu="${esc(u.id)}">${esc(u.ngan)}</button></li>`).join("")}</ul>`:""}</details>`;}).join("")}</div>`;}
      body.innerHTML=html;body.querySelector("[data-ky]").value=ky;
      body.querySelector("[data-ky]").addEventListener("change",e=>{ky=e.target.value;ve();});
      body.querySelectorAll("[data-o]").forEach(b=>b.addEventListener("click",()=>{const [r,k]=b.dataset.o.split(":").map(Number);const [l,t]=nhom[r][k];
        const ten=b.closest("tr").querySelector("th").textContent+" · "+cot[k][0];const ctEl=body.querySelector("[data-ct]");ctEl.hidden=false;
        ctEl.innerHTML=`<h4>${esc(ten)}</h4><ul class="ctkg-ds">${l.map(x=>t==="c"?`<li><button type="button" data-mc2="${esc(x.id)}"><b>${esc(x.ten)}</b><span>${esc(thang(x)+" · "+CHU_NGAN[x.chu_the]+(x.so_qd?" · Quyết định số "+x.so_qd:"")+(x.so_tb?" · Thông báo kết luận số "+x.so_tb:""))}</span></button></li>`
          :`<li><button type="button" data-mu="${esc(x.u.id)}"><b>${esc(x.u.ngan)}</b><span>${esc((x.tu?"Tháng "+x.tu+((x.den||x.tu)>x.tu?" đến tháng "+x.den:""):"Chưa ghi tháng")+" · "+(TEN_DV[x.loai]||"")+": "+(x.noi_dung||""))}</span></button></li>`).join("")}</ul>`;
        ganMo(box);ctEl.scrollIntoView({block:"nearest"});}));
      ganMo(box);};
    ve();
  }
  async function call(name,p){const c=client();if(!c)throw Error("offline");const {data,error}=await c.rpc(name,{p});if(error)throw error;return data;}
  function friendly(e){const m=String(e?.message||e||"");if(/privilege|permission|42501/i.test(m))return"Tài khoản không có quyền sửa phần này của chương trình.";return"Chưa lưu được. Đề nghị thử lại sau.";}

  window.loadChuongTrinhKtgs=()=>load();
})();
