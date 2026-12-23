// Lịch năm chương trình kiểm tra, giám sát của Ban Thường vụ Đảng ủy và Ủy ban Kiểm tra Đảng ủy.
// Mỗi tháng một ô lịch liệt kê các cuộc; bấm cuộc, tháng hoặc tổ chức đảng thì thông tin hiện ở khung cố định bên phải, không có cửa sổ nổi che nội dung.
// Bên dưới là bảng tổ chức đảng trực thuộc theo khối và 12 tháng: đơn vị nhận kiểm tra, giám sát vào tháng nào, do chủ thể nào.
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
  const state={data:null,loading:false,error:"",sel:null,F:{chu:"all",loai:"all"},thang:0};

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
  const visible=c=>{const F=state.F;if(F.chu!=="all"&&c.chu_the!==F.chu)return false;if(F.loai==="all")return true;return c.loai===F.loai;};
  const visDv=x=>{const F=state.F;if(F.chu!=="all"&&F.chu!=="don_vi")return false;if(F.loai==="all")return true;return x.loaiC===F.loai;};
  const nopTxt=k=>"tháng "+k.thang+(k.dat?", đã xác nhận":", chờ xác nhận");
  const byMonth=(a,b)=>a.tu_thang-b.tu_thang||b.den_thang-a.den_thang;
  const trong=(c,m)=>c.tu_thang<=m&&c.den_thang>=m;
  const trongDv=(x,m)=>x.tu&&x.tu<=m&&(x.den||x.tu)>=m;
  const isTv=c=>c.chu_the==="ban_thuong_vu"?"is-tv":"is-ub";
  const tinhTrang=c=>c.so_tb?"Đã có thông báo kết luận":c.so_qd?"Đã có quyết định":"Chưa có quyết định";
  const thangNay=()=>{const now=new Date(new Date().toLocaleString("en-US",{timeZone:"Asia/Ho_Chi_Minh"}));return now.getFullYear()===(state.data?.nam||NAM)?now.getMonth()+1:0;};

  function render(){
    const page=$("page-chuong-trinh");if(!page)return;
    if(!page.dataset.ready){
      page.dataset.ready="1";
      page.innerHTML=`<div class="ctkg ctkg-lich">
        <div class="ctkg-top">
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
          <div id="ctkgScope" hidden>
            <strong></strong>
            <button type="button" class="btn btn-ghost" id="ctkgReset">Bỏ lọc</button>
          </div>
          <div class="ctkg-tools">
            <div class="ctkg-find"><label for="ctkgFind" class="sr-only">Tìm tổ chức đảng</label>
              <input id="ctkgFind" type="search" placeholder="Tìm tổ chức đảng" autocomplete="off"><button type="button" id="ctkgClear" aria-label="Xóa tên đơn vị" hidden>×</button><ul id="ctkgHits"></ul></div>
            <button type="button" class="btn btn-ghost ctkg-dc" id="ctkgTrung" hidden>Trùng lịch</button>
            <button type="button" class="btn btn-ghost ctkg-dc" id="ctkgThieuKp" hidden>Khu phố chưa ghi tên</button>
            <button type="button" class="btn btn-ghost ctkg-dc" id="ctkgDoiChieu">Đối chiếu Biểu thống kê</button>
            <button type="button" class="btn btn-primary" id="ctkgAdd" hidden>Thêm cuộc</button>
          </div>
        </div>
        <div id="ctkgStats" role="group" aria-label="Tổ chức đảng trực thuộc"></div>
        <div class="ctkg-state" id="ctkgState" hidden></div>
        <div class="ctkg-body" id="ctkgBody" hidden>
          <div class="ctkg-chinh">
            <section class="ctkg-khung" id="ctkgTx" hidden></section>
            <section class="ctkg-nam" aria-labelledby="ctkgNamH">
              <div class="ctkg-sec-h">
                <h2 id="ctkgNamH">Lịch năm của Ban Thường vụ và Ủy ban Kiểm tra</h2>
                <span class="ctkg-chu-giai">
                  <span><i class="cg-vach is-tv"></i>Ban Thường vụ</span><span><i class="cg-vach is-ub"></i>Ủy ban Kiểm tra</span>
                  <span><i class="cg-o is-kt"></i>Kiểm tra</span><span><i class="cg-o is-gs"></i>Giám sát</span>
                </span>
              </div>
              <div class="ctkg-lich-luoi" id="ctkgLich"></div>
            </section>
            <section class="ctkg-khung" aria-labelledby="ctkgDvH">
              <div class="ctkg-sec-h">
                <h2 id="ctkgDvH">Tổ chức đảng trực thuộc nhận kiểm tra, giám sát</h2>
                <label class="ctkg-an"><input type="checkbox" id="ctkgHide"> Ẩn đơn vị không có cuộc</label>
              </div>
              <div class="ctkg-dv-cuon"><div class="ctkg-dv" id="ctkgDv"></div></div>
              <p class="ctkg-chu-giai is-duoi"><span><i class="cg-cham is-kt"></i>Cuộc kiểm tra</span><span><i class="cg-cham is-gs"></i>Cuộc giám sát</span><span><i class="cg-cham is-dv"></i>Đơn vị tự thực hiện theo kế hoạch</span><span><i class="cg-trung"></i>Tháng nhận từ hai cuộc trở lên</span></p>
            </section>
          </div>
          <aside class="ctkg-ben" id="ctkgBen" aria-label="Thông tin chi tiết" tabindex="-1"></aside>
        </div>
      </div>`;
      bindShell(page);
    }
    const st=$("ctkgState");
    if(!state.data){st.hidden=false;st.textContent=state.error||"Đang tải chương trình…";$("ctkgBody").hidden=true;return;}
    st.hidden=!state.error;st.textContent=state.error;$("ctkgBody").hidden=false;
    const q=state.data.quyen;$("ctkgAdd").hidden=!(q.ban_thuong_vu||q.uy_ban_kiem_tra);
    if(!state.thang)state.thang=thangNay()||1;
    draw();
  }
  function showStats(units){
    const strip=$("ctkgStats");
    strip.innerHTML="<strong>Tổ chức đảng trực thuộc</strong>";
    const groups=[
      ["Đã khai đặc điểm",u=>!!u.ke_hoach],
      ["Có nội dung kế hoạch",u=>u.tu_thuc_hien?.length],
      ["Đã ban hành kế hoạch",u=>u.ke_hoach==="ban_hanh"]
    ];
    for(const [label,match] of groups){
      const list=units.filter(match),button=document.createElement("button");
      button.type="button";button.className="btn btn-ghost";
      button.textContent=label+" · "+list.length+"/"+units.length;
      button.onclick=()=>{
        const rows=list.map(u=>`<li><button type="button" data-mu="${esc(u.id)}">${esc(u.ten)}</button></li>`);
        ganMo(hop(label,rows.length?`<ul class="ctkg-ds">${rows.join("")}</ul>`:"Chưa có đơn vị."));
      };
      strip.append(button);
    }
  }
  function filterScope(){
    const labels=["loai","chu"].filter(g=>state.F[g]!=="all").map(g=>
      document.querySelector(`.ctkg-seg[data-g="${g}"] [aria-pressed=true]`).textContent);
    const scope=$("ctkgScope");
    scope.hidden=!labels.length;
    $("ctkgToggle").textContent="Bộ lọc · "+(labels.join(" · ")||"Tất cả");
    scope.querySelector("strong").textContent="Đang xem: "+labels.join(" · ");
    return labels.length>0;
  }
  function bindShell(page){
    const title=$("moduleToastTitle");
    if(title){
      const mark=()=>$("moduleToast").classList.toggle("ctkg-pending",title.textContent==="Có tài khoản chờ phê duyệt");
      mark();
      new MutationObserver(mark).observe(title,{childList:true,characterData:true,subtree:true});
    }
    const toggle=$("ctkgToggle");
    toggle.onclick=()=>toggle.setAttribute("aria-expanded",toggle.getAttribute("aria-expanded")!=="true");
    $("ctkgHide").onchange=draw;
    $("ctkgReset").onclick=()=>{resetFilters();draw();};
    page.querySelectorAll(".ctkg-seg").forEach(g=>g.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;
      state.F[g.dataset.g]=b.dataset.v;g.querySelectorAll("button").forEach(x=>x.setAttribute("aria-pressed",x===b));
      if(state.sel?.t==="c"){const c=state.data?.cuoc.find(x=>x.id===state.sel.id);if(!c||!visible(c))state.sel=null;}
      if(state.data)draw();}));
    $("ctkgAdd").addEventListener("click",()=>edit(null));
    $("ctkgDoiChieu").addEventListener("click",()=>state.data&&doiChieu());
    $("ctkgTrung").addEventListener("click",()=>state.data&&dsTrung());
    $("ctkgThieuKp").addEventListener("click",()=>state.data&&dsThieuKp());
    const q=$("ctkgFind"),hits=$("ctkgHits");
    $("ctkgClear").onclick=()=>{q.value="";hits.innerHTML="";$("ctkgClear").hidden=true;q.focus();};
    q.addEventListener("input",()=>{$("ctkgClear").hidden=!q.value;const v=fold(q.value.trim());const us=state.data?.units||[];
      hits.innerHTML=v?us.filter(u=>fold(u.ten).includes(v)).slice(0,8).map(u=>`<li><button type="button" data-u="${esc(u.id)}">${esc(u.ngan)}</button></li>`).join(""):"";});
    hits.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;hits.innerHTML="";select({t:"u",id:b.dataset.u},true);});
    q.addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();hits.querySelector("button")?.click();}if(e.key==="Escape")$("ctkgClear").click();});
    /* Mọi nút trong lịch, bảng đơn vị và khung chi tiết dùng chung một cách bấm. */
    page.querySelector(".ctkg-body").addEventListener("click",e=>{
      const t=e.target.closest("[data-c],[data-u],[data-th],[data-back],[data-edit]");if(!t)return;
      if(t.dataset.edit!==undefined){edit(state.data.cuoc.find(x=>x.id===state.sel?.id));return;}
      if(t.dataset.back!==undefined){state.sel=state.sel?.from?{t:"u",id:state.sel.from}:null;draw();focusBen();return;}
      if(t.dataset.th){state.thang=+t.dataset.th;state.sel=null;draw();focusBen(true);return;}
      if(t.dataset.c){const from=t.closest("#ctkgBen")&&state.sel?.t==="u"?state.sel.id:null;select({t:"c",id:t.dataset.c,from});return;}
      if(t.dataset.u)select({t:"u",id:t.dataset.u},!t.closest(".ctkg-dv"));
    });
  }
  /* Trên màn hình hẹp, khung chi tiết nằm dưới lịch: đưa vào tầm nhìn sau khi chọn. */
  function focusBen(chiHep){const b=$("ctkgBen");if(!b)return;
    if(matchMedia("(max-width: 1099px)").matches){b.scrollIntoView({block:"start",behavior:"smooth"});b.focus({preventScroll:true});}
    else if(!chiHep)b.scrollTop=0;}

  /* ---------- Vẽ lịch năm, bảng đơn vị, khung chi tiết ---------- */
  function draw(){
    const d=state.data;const {units,cuoc}=d;const loc=filterScope();showStats(units);const cheDv=state.F.chu==="don_vi";
    const vis=cuoc.filter(c=>visible(c)&&!cheDv);
    units.forEach(u=>{
      u.all=cuoc.filter(c=>c.loai!=="thuong_xuyen"&&c.doi_tuong.includes(u.id)).sort(byMonth);
      u.cuoc=u.all.filter(c=>visible(c)&&!cheDv);u.tuHien=u.tu.filter(visDv);
      const tr=l=>{const r=[];for(let m=1;m<=12;m++)if(l.filter(c=>trong(c,m)).length>1)r.push(m);return r;};
      u.trung=tr(u.all);u.trungHien=tr(u.cuoc);});
    if(state.sel?.t==="u"&&!d.byId[state.sel.id])state.sel=null;
    if(state.sel?.t==="c"&&!cuoc.some(c=>c.id===state.sel.id))state.sel=null;
    const sel=state.sel,selC=sel?.t==="c"?cuoc.find(c=>c.id===sel.id):null,selU=sel?.t==="u"?d.byId[sel.id]:null;
    const lienU=new Set(selC?selC.doi_tuong:[]),lienC=new Set(selU?selU.all.map(c=>c.id):[]);
    const now=thangNay();
    /* nhiệm vụ thường xuyên */
    const tx=vis.filter(c=>c.loai==="thuong_xuyen");
    const txEl=$("ctkgTx");txEl.hidden=!tx.length;
    txEl.innerHTML=tx.length?`<div class="ctkg-sec-h"><h2>Nhiệm vụ thường xuyên cả năm</h2></div><div class="ctkg-tx">${tx.map(c=>theCuoc(c,0,selC)).join("")}</div>`:"";
    /* 12 ô tháng */
    const dvAll=units.flatMap(u=>u.tuHien.filter(x=>x.tu).map(x=>({...x,u})));
    $("ctkgLich").innerHTML=Array.from({length:12},(_,i)=>{const m=i+1;
      const cs=vis.filter(c=>c.loai!=="thuong_xuyen"&&trong(c,m)).sort(byMonth);
      const tk=tongThang(cs);const dvs=dvAll.filter(x=>trongDv(x,m));
      const trungU=units.filter(u=>u.trungHien.includes(m)).length;
      const on=state.thang===m;
      const tom=cheDv?(dvs.length?dvs.length+" nội dung của "+new Set(dvs.map(x=>x.u.id)).size+" tổ chức đảng":"Chưa có nội dung")
        :(cs.length?`${cs.length} cuộc · ${tk.tc} tổ chức đảng · ${tk.thieu===cs.length?"chưa nhập số đảng viên":tk.dv+" đảng viên"}`:"Chưa có cuộc");
      const ds=cheDv?dvs.map(x=>`<button type="button" class="ctkg-the is-dv${lienU.size&&lienU.has(x.u.id)?" is-lien":""}" data-u="${esc(x.u.id)}"><b>${esc(x.u.ngan)}</b><span>${esc((TEN_DV[x.loai]||"")+(x.noi_dung?": "+x.noi_dung:""))}</span></button>`).join("")
        :cs.map(c=>theCuoc(c,m,selC,lienC)).join("");
      const dvCount=!cheDv&&state.F.chu==="all"?(()=>{const kt=dvs.filter(x=>x.loai==="kt").length,gs=dvs.length-kt;return dvs.length?`<button type="button" class="ctkg-thang-dv" data-th="${m}">Tổ chức đảng trực thuộc tự thực hiện: ${[kt?kt+" kiểm tra":"",gs?gs+" giám sát":""].filter(Boolean).join(", ")}</button>`:"";})():"";
      return `<article class="ctkg-thang${on?" is-chon":""}${m===now?" is-nay":""}" aria-label="Tháng ${m}">
        <button type="button" class="ctkg-thang-h" data-th="${m}" aria-pressed="${on}"><span class="ctkg-thang-ten">Tháng ${m}${m===now?`<em>Tháng hiện tại</em>`:""}</span><span class="ctkg-thang-tom">${esc(tom)}</span></button>
        ${trungU?`<button type="button" class="ctkg-thang-trung" data-th="${m}">Trùng lịch tại ${trungU} tổ chức đảng</button>`:""}
        <div class="ctkg-thang-ds">${ds}</div>${dvCount}</article>`;}).join("");
    /* bảng tổ chức đảng theo tháng */
    const an=$("ctkgHide").checked;
    $("ctkgDv").innerHTML=`<div class="ctkg-dv-h"><span>Tổ chức đảng</span>${Array.from({length:12},(_,i)=>`<span class="${state.thang===i+1?"is-chon":""}">${i+1}</span>`).join("")}</div>`+
      KHOI.map(([k,ten])=>{const us=units.filter(u=>u.khoi===k&&(!an||(cheDv?u.tuHien.some(x=>x.tu):u.cuoc.length)));if(!us.length)return"";
        const nhan=us.filter(u=>cheDv?u.tuHien.some(x=>x.tu):u.cuoc.length).length;
        return `<div class="ctkg-dv-khoi">${esc(ten)} <span>(${loc?nhan+"/":""}${us.length} đơn vị)</span></div>`+us.map(u=>{
          const kh=u.ke_hoach?KE_HOACH[u.ke_hoach]+(u.ke_hoach==="ban_hanh"&&u.dieu_kien?", "+u.dieu_kien.toLowerCase():""):"chưa khai";
          const so=cheDv?u.tuHien.filter(x=>x.tu).length:u.cuoc.length;
          const phu=(cheDv?(so?so+" nội dung tự thực hiện":"Chưa có nội dung"):(so?so+" cuộc":"Chưa có cuộc"))+" · Kế hoạch: "+kh.toLowerCase();
          const o=Array.from({length:12},(_,i)=>{const m=i+1;
            const cham=cheDv?u.tuHien.filter(x=>trongDv(x,m)).map(x=>`<i class="cg-cham is-dv${x.daKhai?(x.daKhai.dat?" is-dat":" is-cho"):""}"></i>`).join("")
              :u.cuoc.filter(c=>trong(c,m)).map(c=>`<i class="cg-cham ${isTv(c)} ${c.loai==="giam_sat"?"is-gs":"is-kt"}${selC&&selC.id===c.id?" is-chon":""}"></i>`).join("");
            const tr=!cheDv&&u.trungHien.includes(m);
            return `<span class="ctkg-o${tr?" is-trung":""}${state.thang===m?" is-thang":""}">${cham}</span>`;}).join("");
          const cls=(selU&&selU.id===u.id?" is-chon":"")+(lienU.has(u.id)?" is-lien":"")+(loc&&!so?" is-trong":"");
          return `<button type="button" class="ctkg-dv-hang${cls}" data-u="${esc(u.id)}" aria-label="${esc(u.ten+", nhận "+u.all.length+" cuộc")}">
            <span class="ctkg-dv-ten"><b>${esc(u.ngan)}${u.loai==="B"?`<em>Đảng bộ</em>`:""}</b><small>${esc(phu)}</small></span>${o}</button>`;}).join("");}).join("")
      +(units.length?"":`<p class="ctkg-rong">Chưa có danh sách tổ chức đảng trực thuộc.</p>`);
    /* nút đối chiếu nhanh */
    const nTrung=units.filter(u=>u.trung.length).length,nKp=cuoc.filter(c=>c.so_chua_ro>0&&c.loai!=="thuong_xuyen").length;
    const bT=$("ctkgTrung"),bK=$("ctkgThieuKp");bT.hidden=!nTrung;bT.textContent="Trùng lịch ("+nTrung+" đơn vị)";
    bK.hidden=!nKp;bK.textContent=nKp+" cuộc chưa ghi đủ tên khu phố";
    /* khung chi tiết */
    $("ctkgBen").innerHTML=selC?cuocCard(selC):selU?unitCard(selU):thangCard(state.thang,vis,dvAll,units);
  }
  function tongThang(cs){const tc=new Set();cs.forEach(c=>c.doi_tuong.forEach(id=>tc.add(id)));
    return {tc:tc.size,dv:cs.reduce((a,c)=>a+(Number(c.dv_so)||0),0),thieu:cs.filter(c=>c.dv_so==null).length};}
  function theCuoc(c,m,selC,lienC){
    const moc=m===-1?thang(c):!m||c.loai==="thuong_xuyen"?"Cả năm":c.tu_thang<m?"tiếp từ tháng "+c.tu_thang:c.den_thang>m?"đến tháng "+c.den_thang:"";
    const cls=["ctkg-the",isTv(c),"is-"+c.loai,selC&&selC.id===c.id?"is-chon":"",lienC&&lienC.has(c.id)?"is-lien":""].filter(Boolean).join(" ");
    return `<button type="button" class="${cls}" data-c="${esc(c.id)}" aria-label="${esc(LOAI[c.loai]+": "+c.ten)}">
      <b>${esc(c.ten)}</b><span>${esc([LOAI[c.loai],CHU_NGAN[c.chu_the],moc].filter(Boolean).join(" · "))}</span>${c.loai!=="thuong_xuyen"?`<span class="ctkg-tt${c.so_tb?" is-xong":c.so_qd?" is-dang":""}">${esc(tinhTrang(c))}</span>`:""}</button>`;
  }
  const vn=s=>{const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(s||"");return m?`${m[3]}/${m[2]}/${m[1]}`:"";};
  const ngaySai=s=>/^\s*\d{1,2}\/\d{1,2}\/\d{4}\s*$/.test(s)?"không tồn tại. Đề nghị kiểm tra lại.":"chưa đúng dạng dd/mm/yyyy.";
  const iso=s=>{const m=/^\s*(\d{1,2})\/(\d{1,2})\/(\d{4})\s*$/.exec(s||"");if(!m)return null;const d=new Date(+m[3],m[2]-1,+m[1]);
    return d.getDate()==+m[1]&&d.getMonth()==m[2]-1?`${m[3]}-${String(m[2]).padStart(2,"0")}-${String(m[1]).padStart(2,"0")}`:null;};
  const thang=c=>c.loai==="thuong_xuyen"?"Cả năm":"Tháng "+c.tu_thang+(c.den_thang>c.tu_thang?" đến tháng "+c.den_thang+(c.den_du_kien?" (tháng kết thúc dự kiến)":""):"");
  const o=(so,ten,phu="")=>`<div class="ctkg-o-so${/^\d+$/.test(String(so))?"":" is-chu"}"><b>${esc(so)}</b><span>${esc(ten)}</span>${phu?`<small>${esc(phu)}</small>`:""}</div>`;
  function thangCard(m,vis,dvAll,units){
    const d=state.data,cheDv=state.F.chu==="don_vi";
    const cs=vis.filter(c=>c.loai!=="thuong_xuyen"&&trong(c,m)).sort(byMonth),tk=tongThang(cs);
    const dvs=dvAll.filter(x=>trongDv(x,m)),trungU=units.filter(u=>u.trungHien.includes(m));
    const nop=units.filter(u=>u.thang_nop.some(t=>t.thang===m)).length,dat=units.filter(u=>u.thang_nop.some(t=>t.thang===m&&t.trang_thai==="dat")).length;
    const kt=cs.filter(c=>c.loai==="kiem_tra").length,gs=cs.filter(c=>c.loai==="giam_sat").length,ts=cs.filter(c=>c.loai==="kiem_soat_tai_san").length;
    return `<header class="ctkg-ben-h is-thang"><h3>Tháng ${m} năm ${d.nam}</h3><span class="ctkg-nhan">${cheDv?dvs.length+" nội dung":cs.length+" cuộc"}</span></header>
      ${cheDv?"":`<div class="ctkg-o-luoi">${o(kt,"Cuộc kiểm tra",ts?"và "+ts+" cuộc kiểm soát tài sản, thu nhập":"")}${o(gs,"Cuộc giám sát")}${o(tk.tc,"Tổ chức đảng","là đối tượng")}${o(cs.length&&tk.thieu===cs.length?"Chưa nhập":tk.dv,"Đảng viên",tk.thieu&&tk.thieu<cs.length?tk.thieu+" cuộc chưa nhập số":"là đối tượng")}</div>`}
      ${trungU.length&&!cheDv?`<div class="ctkg-canh"><b>Trùng lịch trong tháng</b>${trungU.map(u=>`<button type="button" data-u="${esc(u.id)}">${esc(u.ngan)}: ${esc(u.cuoc.filter(c=>trong(c,m)).map(c=>CHU_NGAN[c.chu_the]+" – "+c.ten).join("; "))}</button>`).join("")}</div>`:""}
      ${cheDv?"":`<h4>Các cuộc trong tháng</h4>${cs.length?`<div class="ctkg-ben-ds">${cs.map(c=>theCuoc(c,m)).join("")}</div>`:`<p class="ctkg-rong">Chưa có cuộc trong tháng này.</p>`}`}
      ${dvs.length?`<details${cheDv?" open":""}><summary>Tổ chức đảng trực thuộc tự thực hiện (${dvs.length} nội dung)</summary><ul class="ctkg-ds">${dvs.map(x=>`<li><button type="button" data-u="${esc(x.u.id)}"><b>${esc(x.u.ngan)}</b><span>${esc((TEN_DV[x.loai]||"")+": "+(x.noi_dung||"")+(x.daKhai?" · Đã nộp số liệu "+nopTxt(x.daKhai):""))}</span></button></li>`).join("")}</ul></details>`:""}
      <h4>Số liệu kiểm tra, giám sát tháng ${m}</h4>
      <p>${nop?`${nop}/${units.length} tổ chức đảng trực thuộc đã nộp, ${dat} đã được xác nhận.`:`Chưa có tổ chức đảng trực thuộc nộp số liệu tháng ${m}.`}</p>`;
  }
  function cuocCard(c){
    const d=state.data,can=d.quyen[c.chu_the];
    const buoc=c.loai==="thuong_xuyen"?[]:[["Lập kế hoạch","Có trong chương trình",true],
      ["Quyết định",c.so_qd?"Số "+c.so_qd+(c.ngay_qd?", ngày "+vn(c.ngay_qd):""):"Chưa có",!!c.so_qd],
      ["Thông báo kết luận",c.so_tb?"Số "+c.so_tb+(c.ngay_tb?", ngày "+vn(c.ngay_tb):""):"Chưa có",!!c.so_tb],
      ["Số liệu tháng",(c.da_khai||[]).length?"Đã nộp "+c.da_khai.map(nopTxt).join("; "):"Chưa có",(c.da_khai||[]).some(k=>k.dat)]];
    const lech=(c.da_khai||[]).some(k=>k.thang<c.tu_thang||k.thang>c.den_thang);
    const dv=c.dv_so==null?"Chưa nhập":c.dv_so;
    return `<header class="ctkg-ben-h"><button type="button" class="btn btn-ghost ctkg-lui" data-back>${state.sel?.from?"← Quay lại đơn vị":"← Quay lại tháng "+state.thang}</button></header>
      <p class="ctkg-nhan-ds"><span class="ctkg-nhan ${isTv(c)}">${esc(CHU_NGAN[c.chu_the])}</span><span class="ctkg-nhan is-loai">${esc(LOAI[c.loai])}</span></p>
      <h3>${esc(c.ten)}</h3>
      ${c.loai!=="thuong_xuyen"?`<div class="ctkg-o-luoi is-3">${o(c.den_thang>c.tu_thang?"Tháng "+c.tu_thang+"–"+c.den_thang:"Tháng "+c.tu_thang,"Thời gian",c.den_du_kien?"tháng kết thúc dự kiến":"")}${o(c.doi_tuong.length+(c.so_chua_ro||0),"Tổ chức đảng",c.so_chua_ro?c.so_chua_ro+" khu phố chưa ghi tên":"là đối tượng")}${o(dv,"Đảng viên","là đối tượng")}</div>`:""}
      ${buoc.length?`<h4>Tiến độ</h4><ol class="ctkg-buoc">${buoc.map(([t,p,x],i)=>`<li class="${x?"is-xong":""}${buoc[i+1]?.[2]&&x?" is-noi":""}"><span class="ctkg-buoc-so">${x?"✓":i+1}</span><b>${esc(t)}</b><small>${esc(p)}</small></li>`).join("")}</ol>
        ${lech?`<p class="ctkg-canh-dong">Số liệu tháng nộp khác tháng theo lịch (${esc(thang(c).toLowerCase())}).</p>`:""}`:""}
      ${c.loai!=="thuong_xuyen"?`<h4>Tổ chức đảng là đối tượng</h4>${c.doi_tuong.length?`<div class="ctkg-chip-ds">${c.doi_tuong.map(id=>d.byId[id]).filter(Boolean).map(u=>`<button type="button" class="ctkg-chip" data-u="${esc(u.id)}">${esc(u.ngan)}</button>`).join("")}</div>`:`<p class="ctkg-rong">Chưa chọn đối tượng.</p>`}`:""}
      <dl>
        ${c.noi_dung?`<dt>Nội dung, căn cứ</dt><dd>${esc(c.noi_dung)}</dd>`:""}
        ${c.dv_so!=null?`<dt>Đảng viên là đối tượng</dt><dd>${esc(c.dv_so+" đảng viên"+(c.dv_chuc_danh?" ("+c.dv_chuc_danh+")":""))}</dd>`:""}
        ${c.chi_dao?`<dt>Chỉ đạo</dt><dd>${esc(c.chi_dao)}</dd>`:""}${c.tham_muu?`<dt>Tham mưu</dt><dd>${esc(c.tham_muu)}</dd>`:""}
        ${c.loai!=="thuong_xuyen"?`<dt>Mục của Biểu thống kê</dt><dd>${c.ma_bieu&&d.bieu[c.ma_bieu]?esc(d.bieu[c.ma_bieu].ten):"Không thuộc Biểu thống kê"}</dd>`:""}
        ${c.can_bo_sung?`<dt>Cần bổ sung</dt><dd class="is-warn">${esc(c.can_bo_sung)}</dd>`:""}
      </dl>
      ${can?`<footer><button type="button" class="btn btn-primary" data-edit>Sửa thông tin cuộc và đối tượng</button></footer>`:""}`;
  }
  function unitCard(u){
    const kh=u.ke_hoach?KE_HOACH[u.ke_hoach]+(u.ke_hoach==="ban_hanh"&&u.dieu_kien?" · "+u.dieu_kien:""):"Chưa khai";
    return `<header class="ctkg-ben-h"><button type="button" class="btn btn-ghost ctkg-lui" data-back>← Quay lại tháng ${state.thang}</button></header>
      <p class="ctkg-nhan-ds"><span class="ctkg-nhan is-loai">${u.loai==="B"?"Đảng bộ trực thuộc":"Chi bộ trực thuộc"}</span></p>
      <h3>${esc(u.ten)}</h3>
      <div class="ctkg-o-luoi">${o(u.all.length,"Cuộc sẽ nhận","trong năm "+state.data.nam)}${o(kh,"Kế hoạch kiểm tra, giám sát","năm "+state.data.nam)}</div>
      ${u.trung.length?`<p class="ctkg-canh-dong">${esc(u.trung.map(m=>"Tháng "+m+" có "+u.all.filter(c=>trong(c,m)).length+" cuộc").join("; "))} tại đơn vị. Đề nghị đối chiếu lịch.</p>`:""}
      <h4>Thời gian và chủ thể các cuộc đơn vị sẽ nhận</h4>
      ${u.all.length?`<div class="ctkg-ben-ds">${u.all.map(c=>theCuoc(c,-1)).join("")}</div>`:`<p class="ctkg-rong">Chưa có trong chương trình của Ban Thường vụ, Ủy ban Kiểm tra.</p>`}
      <h4>Kế hoạch của đơn vị</h4>
      ${u.tu.length?`<ul class="ctkg-dvl">${u.tu.map(x=>`<li><span>${esc(x.tu?("Tháng "+x.tu+(x.den>x.tu?" đến tháng "+x.den:"")):x.loai==="tx"?"Thường xuyên":"Chưa ghi tháng")}${x.uoc&&x.thoi_gian?esc(" · "+x.thoi_gian):""} · ${esc(TEN_DV[x.loai]||"")}</span>${esc(x.noi_dung||"")}${x.doi_tuong?`<em>${esc(x.doi_tuong)}</em>`:""}${x.ma_bieu&&state.data.bieu[x.ma_bieu]?`<em>${esc(state.data.bieu[x.ma_bieu].ten)}</em>`:""}${x.loai!=="tx"?`<em class="${x.daKhai?(x.daKhai.dat?"is-ok":"is-cho"):""}">${esc(x.daKhai?"Đã nộp số liệu "+nopTxt(x.daKhai):"Chưa có trong số liệu tháng")}</em>`:""}</li>`).join("")}</ul>`:`<p class="ctkg-rong">Chưa khai nội dung kế hoạch.</p>`}
      <h4>Số liệu kiểm tra, giám sát hằng tháng</h4>
      <p>${u.thang_nop.length?esc("Đã nộp: "+u.thang_nop.map(t=>"tháng "+t.thang+(t.trang_thai==="dat"?"":t.trang_thai==="tra_lai"?" (trả lại)":" (chờ xác nhận)")).join("; ")):"Chưa nộp"}</p>
      <dl><dt>Hồ sơ địa bàn</dt><dd>${u.ho_so?esc(u.ho_so+" mục"):"Chưa có mục"}</dd>
      ${u.chi_bo.length?`<dt>Chi bộ trực thuộc</dt><dd>${esc(u.chi_bo.join("; "))}</dd>`:""}</dl>`;
  }
  function select(sel,move){
    const d=state.data;
    if(sel.t==="c"){const c=d.cuoc.find(x=>x.id===sel.id);if(c&&(!visible(c)||state.F.chu==="don_vi"))resetFilters();
      if(c&&c.loai!=="thuong_xuyen"&&!trong(c,state.thang))state.thang=c.tu_thang;}
    if(sel.t==="u"){$("ctkgFind").value=d.byId[sel.id]?.ten||"";$("ctkgClear").hidden=!$("ctkgFind").value;
      if($("ctkgHide").checked&&!d.byId[sel.id]?.cuoc.length)$("ctkgHide").checked=false;}
    state.sel=sel;draw();
    if(move&&sel.t==="u"){const r=document.querySelector(`.ctkg-dv-hang[data-u="${CSS.escape(sel.id)}"]`);if(r&&!matchMedia("(max-width: 1099px)").matches)r.scrollIntoView({block:"nearest",behavior:"smooth"});}
    focusBen();
  }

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
      <div class="ctkg-form-row ctkg-when"><label>Số đảng viên là đối tượng<input name="dv_so" type="number" min="0" max="10000" inputmode="numeric" value="${v.dv_so??""}"></label>
        <label>Chức danh đảng viên là đối tượng (không ghi họ tên)<input name="dv_chuc_danh" maxlength="300" value="${esc(v.dv_chuc_danh||"")}"></label></div>
      <div class="ctkg-pick ctkg-when"><div class="ctkg-pick-head"><b>Đối tượng</b><span data-count></span></div><div class="ctkg-picked" data-picked></div>
        <label class="sr-only" for="ctkgPickFind">Tìm đối tượng</label><input id="ctkgPickFind" type="search" placeholder="Tìm tổ chức đảng">
        <div class="ctkg-pick-list">${groups}</div>
        <label>Số khu phố chưa ghi tên<input name="so_chua_ro" type="number" min="0" max="60" value="${Number(v.so_chua_ro)||0}"></label></div>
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
      const dvs=form.dv_so.value.trim();if(dvs&&!/^\d{1,5}$/.test(dvs)){fail("Số đảng viên là đối tượng phải là số không âm.");form.dv_so.focus();return;}
      const p={nam:d.nam,chu_the:form.chu_the.value,loai,ten,noi_dung:form.noi_dung.value,tu_thang:tu,den_thang:den,den_du_kien:form.den_du_kien.checked,
        chi_dao:form.chi_dao.value,tham_muu:form.tham_muu.value,doi_tuong:[...form.querySelectorAll("[name=doi_tuong]:checked")].map(i=>i.value),
        so_chua_ro:Math.max(0,Math.min(60,+form.so_chua_ro.value||0)),can_bo_sung:form.can_bo_sung.value,
        ma_bieu:loai==="thuong_xuyen"?null:(form.ma_bieu.value||null),so_qd:form.so_qd.value,ngay_qd:iq,so_tb:form.so_tb.value,ngay_tb:it,
        dv_so:form.dv_so.value.trim(),dv_chuc_danh:form.dv_chuc_danh.value};
      if(c)p.id=c.id;
      save.disabled=true;save.textContent="Đang lưu…";
      try{const r=await call("ctkg_luu",p);if(r?.loi){fail(r.loi);return;}
        box.close();toast(c?"Đã lưu thay đổi":"Đã thêm cuộc",ten);state.sel={t:"c",id:r.id};await load(true);}
      catch(x){fail(friendly(x));}
      finally{save.disabled=false;save.textContent="Lưu";}};
    form.querySelector("[data-del]")?.addEventListener("click",()=>confirmDelete(c,box));
    box.showModal();form.ten.focus();
  }
  function confirmDelete(c,parent){
    const box=document.createElement("dialog");box.className="task-progress-dialog modal-card";box.setAttribute("aria-label","Xóa cuộc");
    box.innerHTML=`<form><h3>Xóa cuộc này?</h3><p>${esc(c.ten)}</p><p>Cuộc và các đối tượng của cuộc sẽ không còn trên lịch năm.</p><p role="alert" hidden></p>
      <footer><button type="button" class="btn btn-ghost" data-cancel>Quay lại</button><button type="submit" class="btn btn-primary ctkg-danger">Xóa cuộc</button></footer></form>`;
    document.body.append(box);const form=box.querySelector("form"),err=form.querySelector("[role=alert]");
    form.querySelector("[data-cancel]").onclick=()=>box.close();box.addEventListener("close",()=>box.remove(),{once:true});
    form.onsubmit=async e=>{e.preventDefault();try{const r=await call("ctkg_xoa",{id:c.id});if(r?.loi){err.textContent=r.loi;err.hidden=false;return;}
      box.close();parent.close();state.sel=null;toast("Đã xóa cuộc",c.ten);await load(true);}catch(x){err.textContent=friendly(x);err.hidden=false;}};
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
  const moDonVi=(box,id)=>{box.close();resetFilters();draw();select({t:"u",id},true);};
  const moCuoc=(box,id)=>{box.close();resetFilters();draw();select({t:"c",id},true);};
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
