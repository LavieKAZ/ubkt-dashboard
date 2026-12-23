// Sơ đồ chương trình kiểm tra, giám sát năm của Ban Thường vụ Đảng ủy và Ủy ban Kiểm tra Đảng ủy.
// Hàng trên: 12 tháng và các cuộc theo làn chủ thể. Bên dưới: tổ chức đảng trực thuộc theo khối, mỗi hàng có các cuộc đơn vị sẽ nhận.
// Kéo, cuộn để di chuyển; giữ Ctrl khi cuộn hoặc chụm hai ngón để phóng to, thu nhỏ. Bấm cuộc hoặc đơn vị để xem, sửa.
(function chuongTrinhKtgs(){
  const NAM=2027;
  const NS="http://www.w3.org/2000/svg";
  const CHU={ban_thuong_vu:"Ban Thường vụ Đảng ủy",uy_ban_kiem_tra:"Ủy ban Kiểm tra Đảng ủy"};
  const CHU_NGAN={ban_thuong_vu:"Ban Thường vụ",uy_ban_kiem_tra:"Ủy ban Kiểm tra"};
  const LOAI={kiem_tra:"Kiểm tra",giam_sat:"Giám sát",kiem_soat_tai_san:"Kiểm soát tài sản, thu nhập",thuong_xuyen:"Nhiệm vụ thường xuyên"};
  const KHOI=[["dang","Cơ quan Đảng, Hội đồng nhân dân, Mặt trận"],["cq","Khối chính quyền"],["llvt","Lực lượng vũ trang"],["th","Trường học"],["dn","Doanh nghiệp"],["kp","Khu phố"]];
  const MA_HOP_LE={ban_thuong_vu:{kiem_tra:["I_K30","I_KDH"],giam_sat:["I_GSCD"]},
    uy_ban_kiem_tra:{kiem_tra:["II_KNV","II_KTHKL","II_TCD","II_DP","II_KDH"],giam_sat:["II_GSCD"],kiem_soat_tai_san:["II_XMTS"]}};
  const LOAI_DV={kt:"kiem_tra",cd:"giam_sat",tx:"thuong_xuyen"};
  const TEN_DV={kt:"Kiểm tra",cd:"Giám sát chuyên đề",tx:"Giám sát thường xuyên"};
  const KE_HOACH={chua:"Chưa xây dựng",du_thao:"Đang dự thảo",ban_hanh:"Đã ban hành"};
  const state={data:null,loading:false,error:"",sel:null,F:{chu:"all",loai:"all"},T:null,fitted:false};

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
  function render(){
    const page=$("page-chuong-trinh");if(!page)return;
    if(!page.dataset.ready){
      page.dataset.ready="1";
      page.innerHTML=`<div class="ctkg">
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
              <button type="button" data-v="kiem_tra" aria-pressed="false"><i class="ctkg-sw is-kt"></i>Kiểm tra</button>
              <button type="button" data-v="giam_sat" aria-pressed="false"><i class="ctkg-sw is-gs"></i>Giám sát</button>
              <button type="button" data-v="kiem_soat_tai_san" aria-pressed="false"><i class="ctkg-sw is-ts"></i>Kiểm soát tài sản, thu nhập</button>
            </div>
          </div>
          <div id="ctkgScope" hidden>
            <strong></strong>
            <button type="button" class="btn btn-ghost" id="ctkgReset">Bỏ lọc</button>
            <label><input type="checkbox" id="ctkgHide"> Ẩn đơn vị không có cuộc</label>
          </div>
          <div class="ctkg-tools">
            <select aria-label="Đến tháng" id="ctkgMonth"><option value="">Đến tháng</option>
              ${Array.from({length:12},(_,i)=>`<option value="${i+1}">Tháng ${i+1}</option>`).join("")}
            </select>
            <div class="ctkg-find"><label for="ctkgFind" class="sr-only">Tìm tổ chức đảng</label>
              <input id="ctkgFind" type="search" placeholder="Tìm tổ chức đảng" autocomplete="off"><button type="button" id="ctkgClear" aria-label="Xóa tên đơn vị" hidden>×</button><ul id="ctkgHits"></ul></div>
            <button type="button" class="btn btn-ghost ctkg-dc" id="ctkgTrung" hidden>Trùng lịch</button>
            <button type="button" class="btn btn-ghost ctkg-dc" id="ctkgThieuKp" hidden>Khu phố chưa ghi tên</button>
            <button type="button" class="btn btn-ghost ctkg-dc" id="ctkgDoiChieu">Đối chiếu Biểu thống kê</button>
            <button type="button" class="btn btn-primary" id="ctkgAdd" hidden>Thêm cuộc</button>
          </div>
        </div>
        <div id="ctkgStats" role="group" aria-label="Tổ chức đảng trực thuộc"></div>
        <div class="ctkg-stage" id="ctkgStage">
          <svg id="ctkgSvg" role="application" aria-label="Sơ đồ chương trình kiểm tra, giám sát năm ${NAM}. Kéo hoặc cuộn để di chuyển; giữ Ctrl khi cuộn, hoặc chụm hai ngón để phóng to, thu nhỏ."><g id="ctkgWorld"></g></svg>
          <div class="ctkg-card" id="ctkgCard" hidden></div>
          <div class="ctkg-state" id="ctkgState" hidden></div>
          <nav class="ctkg-zoom" aria-label="Phóng to, thu nhỏ">
            <button type="button" data-z="in" aria-label="Phóng to">+</button>
            <button type="button" data-z="out" aria-label="Thu nhỏ">−</button>
            <button type="button" data-z="fit" class="is-fit">Toàn cảnh</button>
            <button type="button" data-z="back" class="is-fit" hidden>Về đơn vị đang xem</button>
            <button type="button" data-z="ky" class="is-fit" aria-expanded="false" aria-controls="ctkgKy">Ký hiệu</button>
          </nav>
          <div class="ctkg-ky" id="ctkgKy" hidden>
            <h4>Ký hiệu trên sơ đồ</h4>
            <ul>
              <li><i class="k-bar is-tv"></i>Cuộc kiểm tra của Ban Thường vụ (nền đậm)</li>
              <li><i class="k-bar is-ub"></i>Cuộc kiểm tra của Ủy ban Kiểm tra (nền đậm)</li>
              <li><i class="k-bar is-gs"></i>Cuộc giám sát (nền nhạt, vạch màu ở đầu)</li>
              <li><i class="k-bar is-ts"></i>Kiểm soát tài sản, thu nhập</li>
              <li><i class="k-tt is-dang"></i>Đã có quyết định</li>
              <li><i class="k-tt is-xong"></i>Đã có thông báo kết luận</li>
              <li><i class="k-trung"></i>Tháng đơn vị nhận từ hai cuộc trở lên</li>
              <li><i class="k-dv"></i>Nội dung tổ chức đảng tự thực hiện</li>
              <li><i class="k-dv is-dat"></i>Đã có số liệu tháng được xác nhận</li>
              <li><i class="k-dv is-cho"></i>Đã nộp số liệu tháng, chờ xác nhận</li>
              <li><i class="k-kh"></i>Kế hoạch năm: chưa khai</li>
              <li><i class="k-kh is-du_thao"></i>Kế hoạch năm: đang dự thảo</li>
              <li><i class="k-kh is-dat"></i>Kế hoạch năm: đã ban hành, đạt</li>
              <li><i class="k-kh is-chua-dat"></i>Kế hoạch năm: đã ban hành, cần bổ sung</li>
            </ul>
          </div>
        </div>
      </div>`;
      bindShell(page);
    }
    const st=$("ctkgState");
    if(!state.data){st.hidden=false;st.textContent=state.error||"Đang tải chương trình…";return;}
    st.hidden=!state.error;st.textContent=state.error;
    const q=state.data.quyen;$("ctkgAdd").hidden=!(q.ban_thuong_vu||q.uy_ban_kiem_tra);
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
    if(scope.hidden)$("ctkgHide").checked=false;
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
    $("ctkgMonth").onchange=e=>{if(e.target.value)goMonth(+e.target.value);e.target.value="";};
    page.querySelectorAll(".ctkg-seg").forEach(g=>g.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;
      state.F[g.dataset.g]=b.dataset.v;g.querySelectorAll("button").forEach(x=>x.setAttribute("aria-pressed",x===b));
      if(state.sel?.t==="c"){const c=state.data?.cuoc.find(x=>x.id===state.sel.id);if(!c||!visible(c))state.sel=null;}
      if(state.data)draw();}));
    $("ctkgAdd").addEventListener("click",()=>edit(null));
    $("ctkgDoiChieu").addEventListener("click",()=>state.data&&doiChieu());
    $("ctkgTrung").addEventListener("click",()=>state.data&&dsTrung());
    $("ctkgThieuKp").addEventListener("click",()=>state.data&&dsThieuKp());
    page.querySelector(".ctkg-zoom").addEventListener("click",e=>{const z=e.target.closest("button")?.dataset.z;if(!z)return;const [w,h]=size();
      if(z==="ky"){const k=$("ctkgKy"),b=e.target.closest("button");k.hidden=!k.hidden;b.setAttribute("aria-expanded",!k.hidden);return;}
      if(!state.T)return;
      if(z==="back"&&state.sel)select(state.sel.from?{t:"u",id:state.sel.from}:state.sel,true);
      else if(z==="fit")fly(fitT());
      else zoomAt(z==="in"?1.35:1/1.35,w/2,h/2);});
    const q=$("ctkgFind"),hits=$("ctkgHits");
    $("ctkgClear").onclick=()=>{q.value="";hits.innerHTML="";$("ctkgClear").hidden=true;q.focus();};
    q.addEventListener("input",()=>{$("ctkgClear").hidden=!q.value;const v=fold(q.value.trim());const us=state.data?.units||[];
      hits.innerHTML=v?us.filter(u=>fold(u.ten).includes(v)).slice(0,8).map(u=>`<li><button type="button" data-u="${esc(u.id)}">${esc(u.ngan)}</button></li>`).join(""):"";});
    hits.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;hits.innerHTML="";select({t:"u",id:b.dataset.u},true);});
    q.addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();hits.querySelector("button")?.click();}if(e.key==="Escape")$("ctkgClear").click();});
    bindCanvas();
  }

  /* ---------- Sơ đồ ---------- */
  const XL=16,X0=430,MW=110,X1=X0+12*MW,XE=X1+16,HH=40;
  const BH=30,BG=6,RH=34,KH=42;
  const mx=m=>X0+(m-1)*MW;
  const col=c=>c==="ban_thuong_vu"?"var(--ctkg-tv)":"var(--ctkg-ub)";
  const tint=c=>c==="ban_thuong_vu"?"var(--ctkg-tv-t)":"var(--ctkg-ub-t)";
  const fillOf=c=>c.loai==="kiem_soat_tai_san"?"var(--ctkg-ts)":c.loai==="giam_sat"?tint(c.chu_the):col(c.chu_the);
  const isTv=c=>c.chu_the==="ban_thuong_vu"?"is-tv":"is-ub";
  let CS=[],world=null,H=0,L={};
  function el(t,a={},p=world){const e=document.createElementNS(NS,t);let st="";for(const k in a){const v=a[k];if(v==null)continue;if((k==="fill"||k==="stroke")&&String(v).includes("var("))st+=k+":"+v+";";else e.setAttribute(k,v);}if(st)e.setAttribute("style",st);p.appendChild(e);return e;}
  const txt=(p,x,y,s,a={})=>{const e=el("text",{x,y,...a},p);e.textContent=s;return e;};
  const clip=(s,w,px)=>{const n=Math.floor(w/px);return s.length>n?s.slice(0,Math.max(0,n-1)).trimEnd()+"…":s;};
  const keep=(e,x,y,minPx,base)=>{CS.push([e,x,y,minPx/base]);return e;};
  const visible=c=>{const F=state.F;if(F.chu!=="all"&&c.chu_the!==F.chu)return false;if(F.loai==="all")return true;return c.loai===F.loai;};
  const visDv=x=>{const F=state.F;if(F.chu!=="all"&&F.chu!=="don_vi")return false;if(F.loai==="all")return true;return x.loaiC===F.loai;};
  const tinhTrang=c=>c.so_tb?"xong":c.so_qd?"dang":"";
  const nopTxt=k=>"tháng "+k.thang+(k.dat?", đã xác nhận":", chờ xác nhận");
  const byMonth=(a,b)=>a.tu_thang-b.tu_thang||b.den_thang-a.den_thang;

  function draw(){
    const d=state.data;world=$("ctkgWorld");world.textContent="";CS=[];
    const {units,cuoc}=d;const loc=filterScope();showStats(units);const cheDv=state.F.chu==="don_vi";
    cuoc.forEach(c=>{c.g=null;});
    const vis=cuoc.filter(visible);
    units.forEach(u=>{u.g=u.n=null;
      u.all=cuoc.filter(c=>c.loai!=="thuong_xuyen"&&c.doi_tuong.includes(u.id)).sort(byMonth);
      u.cuoc=u.all.filter(visible);u.tuHien=u.tu.filter(visDv);
      const tr=l=>{const r=[];for(let m=1;m<=12;m++)if(l.filter(c=>c.tu_thang<=m&&c.den_thang>=m).length>1)r.push(m);return r;};
      u.trung=tr(u.all);u.trungHien=tr(u.cuoc);});
    const now=new Date(new Date().toLocaleString("en-US",{timeZone:"Asia/Ho_Chi_Minh"}));const thisMonth=now.getFullYear()===d.nam?now.getMonth()+1:0;
    const defs=el("defs");
    const pat=el("pattern",{id:"ctkgHatch",width:8,height:8,patternUnits:"userSpaceOnUse",patternTransform:"rotate(45)"},defs);el("rect",{width:3,height:8,class:"ctkg-hatch"},pat);
    const gGrid=el("g",{class:"ctkg-grid"}),gLane=el("g"),gRow=el("g"),gBar=el("g"),gMoc=el("g",{class:"ctkg-moc"});
    el("g",{id:"ctkgLinks"});
    const gNames=el("g",{class:"ctkg-names"}),gHead=el("g",{class:"ctkg-head"}),gCorner=el("g",{class:"ctkg-corner"});
    L={gNames,gHead,gCorner};
    const nameBg=el("rect",{x:XL-600,y:0,width:X0-4-XL+600,height:10,class:"ctkg-names-bg"},gNames);
    let y=HH+8;
    /* làn chủ thể */
    ["ban_thuong_vu","uy_ban_kiem_tra"].forEach(chu=>{
      if(state.F.chu!=="all"&&state.F.chu!==chu)return;
      const cs=vis.filter(c=>c.chu_the===chu&&c.loai!=="thuong_xuyen").sort(byMonth);const rows=[];
      cs.forEach(c=>{let r=rows.findIndex(end=>end<c.tu_thang);if(r<0){r=rows.length;rows.push(0);}rows[r]=c.den_thang;c.row=r;});
      const h=Math.max(1,rows.length)*(BH+BG)+BG+14,top=y,cls="ctkg-lane "+(chu==="ban_thuong_vu"?"is-tv":"is-ub");
      el("rect",{x:XL,y:top,width:XE-XL,height:h,class:cls,rx:10},gLane);
      el("rect",{x:XL,y:top,width:X0-4-XL,height:h,class:cls,rx:10},gNames);
      el("rect",{x:XL,y:top,width:5,height:h,rx:2.5,fill:col(chu)},gNames);
      keep(txt(gNames,XL+18,top+26,CHU[chu],{class:"ctkg-lane-h","font-size":15}),XL+18,top+26,12,15);
      txt(gNames,XL+18,top+46,cs.length+" cuộc",{class:"ctkg-lane-n ctkg-lod1","font-size":13});
      if(!cs.length)txt(gLane,X0+12,top+28,"Không có cuộc nào theo bộ lọc đang chọn.",{class:"ctkg-lane-n","font-size":13});
      cs.forEach(c=>{c.x=mx(c.tu_thang)+4;c.w=(c.den_thang-c.tu_thang+1)*MW-8;c.y=top+BG+7+c.row*(BH+BG);
        const g=el("g",{class:"ctkg-bar is-"+c.loai+" "+isTv(c),"data-c":c.id,tabindex:0,role:"button","aria-label":LOAI[c.loai]+": "+c.ten+", tháng "+c.tu_thang+(c.den_thang>c.tu_thang?" đến tháng "+c.den_thang:"")},gBar);
        el("rect",{x:c.x,y:c.y,width:c.w,height:BH,rx:6,fill:fillOf(c),class:"ctkg-bar-r"},g);
        if(c.loai==="giam_sat")el("rect",{x:c.x,y:c.y,width:5,height:BH,rx:2.5,fill:col(chu)},g);
        const tt=tinhTrang(c);
        if(tt){const cx=c.x+c.w-13,cy=c.y+BH/2;el("circle",{cx,cy,r:6.5,class:"ctkg-tt is-"+tt},g);
          if(tt==="xong")el("path",{d:`M${cx-3.2},${cy+.2}l2.2,2.3l4.2,-4.6`,class:"ctkg-tt-v"},g);}
        txt(g,c.x+(c.loai==="giam_sat"?13:10),c.y+20,clip(c.ten,c.w-(tt?34:18),7.4));c.g=g;});
      y=top+h+10;});
    const tx=vis.filter(c=>c.loai==="thuong_xuyen");
    if(tx.length){const top=y,h=tx.length*30+14;
      el("rect",{x:XL,y:top,width:XE-XL,height:h,class:"ctkg-lane is-tx",rx:10},gLane);
      el("rect",{x:XL,y:top,width:X0-4-XL,height:h,class:"ctkg-lane is-tx",rx:10},gNames);
      keep(txt(gNames,XL+18,top+26,"Nhiệm vụ thường xuyên",{class:"ctkg-lane-h","font-size":15}),XL+18,top+26,12,15);
      tx.forEach((c,i)=>{c.x=X0+4;c.w=12*MW-8;c.y=top+8+i*30;
        const g=el("g",{class:"ctkg-bar is-thuong_xuyen","data-c":c.id,tabindex:0,role:"button","aria-label":"Nhiệm vụ thường xuyên: "+c.ten},gBar);
        el("rect",{x:c.x,y:c.y,width:c.w,height:24,rx:6,class:"ctkg-bar-r"},g);txt(g,c.x+10,c.y+17,clip(c.ten,c.w-16,7));c.g=g;});
      y=top+h+10;}
    /* tổ chức đảng trực thuộc tự kiểm tra, giám sát theo kế hoạch đã khai */
    if(state.F.chu==="all"||cheDv){const ds=units.flatMap(u=>u.tuHien.filter(x=>x.tu));const top=y,h=76;
      el("rect",{x:XL,y:top,width:XE-XL,height:h,class:"ctkg-lane is-dv",rx:10},gLane);
      el("rect",{x:XL,y:top,width:X0-4-XL,height:h,class:"ctkg-lane is-dv",rx:10},gNames);
      el("rect",{x:XL,y:top,width:5,height:h,rx:2.5,class:"ctkg-dv-acc"},gNames);
      keep(txt(gNames,XL+18,top+26,"Tổ chức đảng trực thuộc",{class:"ctkg-lane-h","font-size":15}),XL+18,top+26,12,15);
      txt(gNames,XL+18,top+48,units.filter(u=>u.thang_nop.length).length+"/"+units.length+" đơn vị đã nộp số liệu tháng",{class:"ctkg-lane-n ctkg-lod1","font-size":13});
      for(let m=1;m<=12;m++){const o=ds.filter(x=>x.tu<=m&&(x.den||x.tu)>=m);const kt=o.filter(x=>x.loai==="kt").length,gs=o.filter(x=>x.loai!=="kt").length;
        if(!kt&&!gs)continue;const x0=mx(m)+8;
        if(kt){const b=el("g",{class:"ctkg-dem is-kt"},gLane);el("rect",{x:x0,y:top+12,width:MW-16,height:22,rx:6},b);txt(b,x0+(MW-16)/2,top+27,kt+" kiểm tra",{"text-anchor":"middle"});}
        if(gs){const b=el("g",{class:"ctkg-dem is-gs"},gLane);el("rect",{x:x0,y:top+40,width:MW-16,height:22,rx:6},b);txt(b,x0+(MW-16)/2,top+55,gs+" giám sát",{"text-anchor":"middle"});}}
      y=top+h+10;}
    const laneEnd=y;
    y+=14;
    /* tổ chức đảng trực thuộc theo khối */
    KHOI.forEach(([k,ten])=>{const us=units.filter(u=>u.khoi===k&&(!$("ctkgHide").checked||u.cuoc.length||u.tuHien.length));if(!us.length)return;const top=y;
      el("rect",{x:XL,y:top,width:XE-XL,height:KH-6,rx:8,class:"ctkg-khoi"},gRow);
      el("rect",{x:XL,y:top,width:X0-4-XL,height:KH-6,rx:8,class:"ctkg-khoi"},gNames);
      const nhan=us.filter(u=>cheDv?u.tuHien.some(x=>x.tu):u.cuoc.length).length;
      keep(txt(gNames,XL+16,top+23,ten+" ("+(loc?nhan+"/":"")+us.length+" đơn vị)",{"font-size":15,class:"ctkg-khoi-h"}),XL+16,top+23,13,15);

      y+=KH;
      us.forEach((u,i)=>{const h=RH;u.y=y;u.h=h;
        const g=el("g",{class:"ctkg-row"+(i%2?" is-alt":""),"data-u":u.id},gRow);
        el("rect",{x:XL,y,width:XE-XL,height:h,class:"ctkg-row-bg"},g);
        el("line",{x1:XL,y1:y+h,x2:XE,y2:y+h,class:"ctkg-row-line"},g);
        u.trungHien.forEach(m=>{const r=el("rect",{x:mx(m)+1,y:y+1,width:MW-2,height:h-2,class:"ctkg-trung"},g);el("title",{},r).textContent="Trùng tháng "+m+": cần cân đối lịch";});
        u.cuoc.forEach((c,j)=>{const two=u.cuoc.length>1&&u.cuoc.some(o=>o!==c&&o.tu_thang<=c.den_thang&&o.den_thang>=c.tu_thang);
          el("rect",{x:mx(c.tu_thang)+8,y:two?y+5+(j%2)*13:y+h/2-6,width:(c.den_thang-c.tu_thang+1)*MW-16,height:two?11:12,rx:4,class:"ctkg-mini "+isTv(c)+" is-"+c.loai,"data-mc":c.id,
          fill:fillOf(c),stroke:c.loai==="giam_sat"?col(c.chu_the):null},g);});
        const tuHien=u.tuHien.filter(x=>x.tu);
        tuHien.forEach((x,j)=>{const w=((x.den||x.tu)-x.tu+1)*MW-16;
          const xong=x.daKhai?(x.daKhai.dat?" is-xong":" is-cho"):"";
          if(cheDv)el("rect",{x:mx(x.tu)+8,y:tuHien.length>1&&tuHien.some(o=>o!==x&&o.tu<=(x.den||x.tu)&&(o.den||o.tu)>=x.tu)?y+5+(j%2)*13:y+h/2-6,width:w,height:11,rx:4,class:"ctkg-mini-dv is-"+x.loai+xong},g);
          else el("rect",{x:mx(x.tu)+8,y:y+h-7,width:w,height:4,rx:2,class:"ctkg-mini-dv is-thin is-"+x.loai+xong},g);});
        const n=el("g",{class:"ctkg-nmrow"+(i%2?" is-alt":"")+(loc&&!(cheDv?tuHien.length:u.cuoc.length)?" is-empty":""),"data-u":u.id,tabindex:0,role:"button","aria-label":u.ten+", nhận "+u.all.length+" cuộc"},gNames);
        el("rect",{x:XL,y,width:X0-4-XL,height:h,class:"ctkg-row-bg"},n);
        el("line",{x1:XL,y1:y+h,x2:X0-4,y2:y+h,class:"ctkg-row-line"},n);
        el("circle",{cx:XL+20,cy:y+h/2,r:5.5,class:"ctkg-kh is-"+(u.ke_hoach==="ban_hanh"?(u.dieu_kien==="Đạt"?"dat":"chua-dat"):u.ke_hoach||"none")},n);
        if(u.loai==="B"){el("rect",{x:X0-78,y:y+h/2-9,width:62,height:18,rx:9,class:"ctkg-db-bg"},n);txt(n,X0-47,y+h/2+4,"Đảng bộ",{class:"ctkg-db","text-anchor":"middle"});}
        txt(n,XL+36,y+h/2+5,clip(u.ngan,X0-XL-36-(u.loai==="B"?92:20),7.4),{class:"ctkg-nm"});
        u.g=g;u.n=n;y+=h;});
      y+=10;});
    if(!units.length)txt(gNames,XL+16,y+20,"Chưa có danh sách tổ chức đảng trực thuộc.",{class:"ctkg-lane-n","font-size":13});
    H=y;nameBg.setAttribute("height",H+600);
    /* lưới tháng */
    for(let m=1;m<=12;m++)if(m%2===0)el("rect",{x:mx(m),y:HH,width:MW,height:H-HH,class:"ctkg-col-alt"},gGrid);
    if(thisMonth)el("rect",{x:mx(thisMonth),y:HH,width:MW,height:H-HH,class:"ctkg-col-now"},gGrid);
    for(let m=1;m<=13;m++)el("line",{x1:mx(m),y1:HH,x2:mx(m),y2:H,class:"ctkg-col-line"},gGrid);
    el("line",{x1:X0-4,y1:0,x2:X0-4,y2:H+600,class:"ctkg-names-edge"},gNames);
    /* hạn ban hành kế hoạch của tổ chức đảng trực thuộc */
    [["B","Hạn đảng bộ trực thuộc ban hành kế hoạch"],["A","Hạn chi bộ trực thuộc ban hành kế hoạch"]].forEach(([b,ten])=>{const h=d.han?.[b];if(!h)return;const dt=new Date(h+"T00:00:00");
      if(dt.getFullYear()!==d.nam)return;const x=mx(dt.getMonth()+1)+MW*(dt.getDate()-.5)/31;
      el("line",{x1:x,y1:HH,x2:x,y2:laneEnd-6},gMoc);const p=el("path",{d:`M${x},${HH-2}l6,6l-6,6l-6,-6z`},gMoc);el("title",{},p).textContent=ten+": "+dt.toLocaleDateString("vi-VN");});
    /* hàng tháng luôn ở trên, cột tên luôn ở trái */
    el("rect",{x:XL-600,y:-600,width:XE-XL+1200,height:HH+600,class:"ctkg-head-bg"},gHead);
    el("line",{x1:XL-600,y1:HH,x2:XE+600,y2:HH,class:"ctkg-head-line"},gHead);
    for(let m=1;m<=12;m++){const c="ctkg-mon"+(m===thisMonth?" is-now":"");
      keep(txt(gHead,mx(m)+MW/2,26,"Tháng "+m,{"data-month":m,class:c+" ctkg-mon-l","text-anchor":"middle","font-size":14}),mx(m)+MW/2,26,12,14);
      keep(txt(gHead,mx(m)+MW/2,26,String(m),{"data-month":m,class:c+" ctkg-mon-s","text-anchor":"middle","font-size":14}),mx(m)+MW/2,26,12,14);}
    el("rect",{x:XL-600,y:-600,width:X0-4-XL+600,height:HH+600,class:"ctkg-head-bg"},gCorner);
    el("line",{x1:XL-600,y1:HH,x2:X0-4,y2:HH,class:"ctkg-head-line"},gCorner);
    el("line",{x1:X0-4,y1:-600,x2:X0-4,y2:HH,class:"ctkg-names-edge"},gCorner);
    keep(txt(gCorner,X0-16,26,"Tháng",{class:"ctkg-mon","text-anchor":"end","font-size":14}),X0-16,26,12,14);
    const nTrung=units.filter(u=>u.trung.length).length,nKp=cuoc.filter(c=>c.so_chua_ro>0&&c.loai!=="thuong_xuyen").length;
    const bT=$("ctkgTrung"),bK=$("ctkgThieuKp");bT.hidden=!nTrung;bT.textContent="Trùng lịch ("+nTrung+" đơn vị)";
    bK.hidden=!nKp;bK.textContent=nKp+" cuộc chưa ghi đủ tên khu phố";
    if(state.sel?.t==="u"&&!d.byId[state.sel.id]?.g)state.sel=null;
    if(!state.T||!state.fitted){state.T=fitT();state.fitted=true;}
    apply();applySel();
  }

  /* ---------- Chọn cuộc, đơn vị ---------- */
  function applySel(){
    const d=state.data;if(!d||!world)return;const svg=$("ctkgSvg");
    world.querySelectorAll(".is-hot").forEach(e=>e.classList.remove("is-hot"));
    const links=$("ctkgLinks");if(links)links.textContent="";
    const card=$("ctkgCard");card.hidden=true;card.innerHTML="";
    const sel=state.sel;
    document.querySelector('[data-z="back"]').hidden=!sel;
    svg.classList.toggle("is-focus",!!sel);
    if(!sel)return;
    const hot=u=>{u.g?.classList.add("is-hot");u.n?.classList.add("is-hot");};
    if(sel.t==="c"){const c=d.cuoc.find(x=>x.id===sel.id);if(!c){state.sel=null;applySel();return;}
      c.g?.classList.add("is-hot");const cx=c.x+c.w/2;
      if(c.g)c.doi_tuong.forEach(id=>{const u=d.byId[id];if(!u?.g)return;hot(u);el("line",{x1:cx,y1:c.y+BH,x2:cx,y2:u.y+u.h/2,class:"ctkg-link",stroke:col(c.chu_the)},links);});
      card.innerHTML=cuocCard(c);
      if(sel.from){
        const back=document.createElement("button");
        back.type="button";back.className="btn btn-ghost";back.textContent="Quay lại đơn vị";
        back.onclick=()=>select({t:"u",id:sel.from},true);
        card.querySelector("header").after(back);
      }
    }else{const u=d.byId[sel.id];if(!u){state.sel=null;applySel();return;}
      hot(u);u.cuoc.forEach(c=>{if(!c.g)return;c.g.classList.add("is-hot");const cx=c.x+c.w/2;el("line",{x1:cx,y1:c.y+BH,x2:cx,y2:u.y+u.h/2,class:"ctkg-link",stroke:col(c.chu_the)},links);});
      card.innerHTML=unitCard(u);
    }
    card.hidden=false;card.scrollTop=0;placeCard();
    card.querySelector("[data-edit]")?.addEventListener("click",()=>edit(d.cuoc.find(x=>x.id===sel.id)));
    card.querySelector("[data-close]")?.addEventListener("click",()=>{state.sel=null;applySel();});
    card.querySelectorAll("[data-open]").forEach(b=>b.addEventListener("click",()=>{const c=d.cuoc.find(x=>x.id===b.dataset.open);
      if(c&&!visible(c)){resetFilters();state.sel={t:"c",id:c.id};draw();}
      select({t:"c",id:b.dataset.open,from:sel.id},true);}));
  }
  const vn=s=>{const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(s||"");return m?`${m[3]}/${m[2]}/${m[1]}`:"";};
  const ngaySai=s=>/^\s*\d{1,2}\/\d{1,2}\/\d{4}\s*$/.test(s)?"không tồn tại. Đề nghị kiểm tra lại.":"chưa đúng dạng dd/mm/yyyy.";
  const iso=s=>{const m=/^\s*(\d{1,2})\/(\d{1,2})\/(\d{4})\s*$/.exec(s||"");if(!m)return null;const d=new Date(+m[3],m[2]-1,+m[1]);
    return d.getDate()==+m[1]&&d.getMonth()==m[2]-1?`${m[3]}-${String(m[2]).padStart(2,"0")}-${String(m[1]).padStart(2,"0")}`:null;};
  const thang=c=>c.loai==="thuong_xuyen"?"Cả năm":"Tháng "+c.tu_thang+(c.den_thang>c.tu_thang?" đến tháng "+c.den_thang+(c.den_du_kien?" (tháng kết thúc dự kiến)":""):"");
  function cuocCard(c){
    const d=state.data,can=d.quyen[c.chu_the];
    const names=c.doi_tuong.map(id=>d.byId[id]?.ngan).filter(Boolean);
    return `<header><div><b>${esc(LOAI[c.loai])} · ${esc(CHU_NGAN[c.chu_the])}</b><h3>${esc(c.ten)}</h3></div><button type="button" class="ctkg-x" data-close aria-label="Đóng">×</button></header>
      ${c.noi_dung?`<p>${esc(c.noi_dung)}</p>`:""}
      <dl><dt>Thời gian</dt><dd>${esc(thang(c))}</dd>
      ${c.chi_dao?`<dt>Chỉ đạo</dt><dd>${esc(c.chi_dao)}</dd>`:""}${c.tham_muu?`<dt>Tham mưu</dt><dd>${esc(c.tham_muu)}</dd>`:""}
      ${c.loai!=="thuong_xuyen"?`<dt>Đối tượng</dt><dd>${names.length?esc(names.join("; ")):"Chưa chọn đối tượng"}${c.so_chua_ro?esc(`; ${c.so_chua_ro} khu phố chưa ghi tên`):""}</dd>`:""}
      ${c.loai!=="thuong_xuyen"?`<dt>Mục của Biểu thống kê</dt><dd>${c.ma_bieu&&d.bieu[c.ma_bieu]?esc(d.bieu[c.ma_bieu].ten):"Không thuộc Biểu thống kê"}</dd>
        <dt>Tình trạng thực hiện</dt><dd>${esc(c.so_tb?`Đã có thông báo kết luận số ${c.so_tb}${c.ngay_tb?", ngày "+vn(c.ngay_tb):""}`:c.so_qd?`Đã có quyết định số ${c.so_qd}${c.ngay_qd?", ngày "+vn(c.ngay_qd):""}`:"Chưa có quyết định")}</dd>
        ${c.so_tb&&c.so_qd?`<dd>${esc(`Quyết định số ${c.so_qd}${c.ngay_qd?", ngày "+vn(c.ngay_qd):""}`)}</dd>`:""}
        <dt>Số liệu tháng</dt><dd>${(c.da_khai||[]).length?esc("Đã nộp "+c.da_khai.map(nopTxt).join("; ")+(c.da_khai.some(k=>k.thang<c.tu_thang||k.thang>c.den_thang)?" (khác tháng theo lịch: "+thang(c).toLowerCase()+")":"")):"Chưa có trong số liệu tháng"}</dd>`:""}
      ${c.can_bo_sung?`<dt>Cần bổ sung</dt><dd class="is-warn">${esc(c.can_bo_sung)}</dd>`:""}</dl>
      ${can?`<footer><button type="button" class="btn btn-primary" data-edit>Sửa thông tin cuộc và đối tượng</button></footer>`:""}`;
  }
  function unitCard(u){
    const kh=u.ke_hoach?KE_HOACH[u.ke_hoach]+(u.ke_hoach==="ban_hanh"&&u.dieu_kien?" · "+u.dieu_kien:""):"Chưa khai";
    return `<header><div><b>${u.loai==="B"?"Đảng bộ trực thuộc":"Chi bộ trực thuộc"}</b><h3>${esc(u.ten)}</h3></div><button type="button" class="ctkg-x" data-close aria-label="Đóng">×</button></header>
      <dl><dt>Kế hoạch kiểm tra, giám sát năm ${state.data.nam}</dt><dd>${esc(kh)}</dd>
      <dt>Hồ sơ địa bàn</dt><dd>${u.ho_so?esc(u.ho_so+" mục"):"Chưa có mục"}</dd>
      ${u.chi_bo.length?`<dt>Chi bộ trực thuộc</dt><dd>${esc(u.chi_bo.join("; "))}</dd>`:""}</dl>
      <h4>Các cuộc đơn vị sẽ nhận</h4>
      ${u.all.length?`<ul>${u.all.map(c=>`<li><button type="button" data-open="${esc(c.id)}"><span>${esc(thang(c))}</span>${esc(CHU_NGAN[c.chu_the])} ${esc(LOAI[c.loai].toLowerCase())}: ${esc(c.ten)}</button></li>`).join("")}</ul>`:`<p>Chưa có trong chương trình của Ban Thường vụ, Ủy ban Kiểm tra.</p>`}
      <h4>Kế hoạch của đơn vị</h4>
      ${u.tu.length?`<ul class="ctkg-dvl">${u.tu.map(x=>`<li><span>${esc(x.tu?("Tháng "+x.tu+(x.den>x.tu?" đến tháng "+x.den:"")):x.loai==="tx"?"Thường xuyên":"Chưa ghi tháng")}${x.uoc&&x.thoi_gian?esc(" · "+x.thoi_gian):""} · ${esc(TEN_DV[x.loai]||"")}</span>${esc(x.noi_dung||"")}${x.doi_tuong?`<em>${esc(x.doi_tuong)}</em>`:""}${x.ma_bieu&&state.data.bieu[x.ma_bieu]?`<em>${esc(state.data.bieu[x.ma_bieu].ten)}</em>`:""}${x.loai!=="tx"?`<em class="${x.daKhai?(x.daKhai.dat?"is-ok":"is-cho"):""}">${esc(x.daKhai?"Đã nộp số liệu "+nopTxt(x.daKhai):"Chưa có trong số liệu tháng")}</em>`:""}</li>`).join("")}</ul>`:`<p>Chưa khai nội dung kế hoạch.</p>`}
      <h4>Số liệu kiểm tra, giám sát hằng tháng</h4>
      <p>${u.thang_nop.length?esc("Đã nộp: "+u.thang_nop.map(t=>"tháng "+t.thang+(t.trang_thai==="dat"?"":t.trang_thai==="tra_lai"?" (trả lại)":" (chờ xác nhận)")).join("; ")):"Chưa nộp"}</p>
      ${u.trung.length?`<p class="is-warn">${esc(u.trung.map(m=>"Tháng "+m+" có "+u.all.filter(c=>c.tu_thang<=m&&c.den_thang>=m).length+" cuộc").join("; "))} tại đơn vị. Đề nghị đối chiếu lịch.</p>`:""}`;
  }
  function select(sel,move){
    if(sel.t==="u"&&!state.data.byId[sel.id].g){resetFilters();draw();}
    $("ctkgFind").value=state.data.byId[sel.t==="u"?sel.id:sel.from]?.ten||"";
    $("ctkgClear").hidden=!$("ctkgFind").value;
    state.sel=sel;applySel();if(!move)return;const d=state.data;const [w,h]=size();const k=Math.max(state.T.k,.9);
    let x,y;if(sel.t==="c"){const c=d.cuoc.find(x=>x.id===sel.id);x=c.x+c.w/2;y=c.y+BH/2;}else{const u=d.byId[sel.id];x=Math.min(X0+260,w/(2*k));y=u.y;}
    fly({k,x:w/2-x*k,y:h/2-y*k});
  }
  function placeCard(){
    const card=$("ctkgCard");if(card.hidden||!state.sel)return;const d=state.data,T=state.T;const [w,h]=size();
    let ax,ay;if(state.sel.t==="c"){const c=d.cuoc.find(x=>x.id===state.sel.id);if(!c)return;ax=(c.x+c.w)*T.k+T.x+12;ay=c.y*T.k+T.y;}
    else{const u=d.byId[state.sel.id];ax=Math.max(X0*T.k+T.x,(X0-XL)*T.k);ay=(u.y+u.h)*T.k+T.y+6;}
    const cw=card.offsetWidth,ch=card.offsetHeight;
    if(ax+cw>w-68)ax=Math.max(8,w-cw-68);if(ay+ch>h-8)ay=Math.max(8,h-ch-8);if(ay<8)ay=8;
    card.style.transform=`translate(${Math.round(ax)}px,${Math.round(ay)}px)`;
  }

  /* ---------- Di chuyển, phóng to ---------- */
  let anim=0;const reduce=matchMedia("(prefers-reduced-motion: reduce)");
  const size=()=>{const r=$("ctkgSvg").getBoundingClientRect();return[r.width,r.height];};
  function goMonth(month){
    if(!state.T)return;
    const [w]=size(),k=Math.min(3,Math.max(state.T.k,1,w/(8*MW)));
    fly({k,x:w/2-(mx(month)+MW/2)*k,y:state.T.y});
    $("ctkgStage").scrollIntoView({block:"nearest"});
  }
  function fitT(){const [w]=size();const k=Math.max(w<700?.5:0,Math.min(1.1,(w-24)/(XE-XL+10)));return clampT({k,x:Math.max(12,(w-(XE-XL)*k)/2)-XL*k,y:12});}
  function clampT(T){const [w,h]=size();const k=T.k,cw=(XE-XL)*k,ch=(H+16)*k;
    const left=cw<=w-24?(w-cw)/2-XL*k:12-XL*k;
    const right=cw<=w-24?left:w-12-XE*k;
    T.x=Math.min(Math.max(left,w/2-(X0+MW/2)*k),Math.max(Math.min(right,w/2-(X1-MW/2)*k),T.x));
    T.y=ch<=h-24?12:Math.min(12,Math.max(h-12-H*k-16*k,T.y));return T;}
  function place(e,x,y,s){e.setAttribute("transform",`translate(${x} ${y}) scale(${s}) translate(${-x} ${-y})`);}
  let raf=0;
  function transform(){if(!raf)raf=requestAnimationFrame(()=>{raf=0;apply();});}
  function apply(){const svg=$("ctkgSvg");if(!svg||!world||!state.T)return;const T=clampT(state.T),k=T.k;
    world.setAttribute("transform",`translate(${T.x},${T.y}) scale(${k})`);
    const dx=X0*k>size()[0]*.45?0:Math.max(0,-T.x/k),dy=Math.max(0,-T.y/k);
    L.gNames?.setAttribute("transform",`translate(${dx} 0)`);L.gHead?.setAttribute("transform",`translate(0 ${dy})`);L.gCorner?.setAttribute("transform",`translate(${dx} ${dy})`);
    CS.forEach(([e,x,y,r])=>place(e,x,y,Math.max(1,r/k)));
    svg.classList.toggle("is-narrow",k<.85);svg.classList.toggle("is-z1",k>=.55);svg.classList.toggle("is-stuck",dx>0);svg.classList.toggle("is-stuck-y",dy>0);placeCard();}
  function fly(to){cancelAnimationFrame(anim);to=clampT({...to});if(reduce.matches){state.T=to;apply();return;}const f={...state.T},t0=performance.now();
    const st=t=>{const p=Math.min(1,(t-t0)/380),e=p<.5?2*p*p:1-(-2*p+2)**2/2;state.T={k:f.k+(to.k-f.k)*e,x:f.x+(to.x-f.x)*e,y:f.y+(to.y-f.y)*e};apply();if(p<1)anim=requestAnimationFrame(st);};anim=requestAnimationFrame(st);}
  function zoomAt(f,px,py){cancelAnimationFrame(anim);const T=state.T;if(!T)return;const k=Math.max(.25,Math.min(3,T.k*f));state.T={k,x:px-(px-T.x)*k/T.k,y:py-(py-T.y)*k/T.k};transform();}
  function bindCanvas(){
    const svg=$("ctkgSvg");
    svg.addEventListener("wheel",e=>{if(!state.T)return;e.preventDefault();cancelAnimationFrame(anim);const r=svg.getBoundingClientRect();
      const unit=e.deltaMode===1?16:e.deltaMode===2?r.height:1;
      if(e.ctrlKey||e.metaKey)zoomAt(Math.exp(-e.deltaY*unit*.004),e.clientX-r.left,e.clientY-r.top);
      else{state.T.x-=(e.shiftKey?e.deltaY:e.deltaX)*unit;state.T.y-=(e.shiftKey?0:e.deltaY)*unit;transform();}},{passive:false});
    svg.addEventListener("touchmove",e=>{
      if(e.touches.length>=2&&e.cancelable)e.preventDefault();
    },{passive:false});
    const P=new Map();let moved=0,last=null,downT=null;
    svg.addEventListener("pointerdown",e=>{if(!state.T||e.button>0)return;if(!P.size)downT=e.target;P.set(e.pointerId,[e.clientX,e.clientY]);moved=0;cancelAnimationFrame(anim);
      if(P.size===2){
        const [a,b]=[...P.values()];
        last={d:Math.hypot(a[0]-b[0],a[1]-b[1]),m:[(a[0]+b[0])/2,(a[1]+b[1])/2]};
        moved=99;
      }});
    svg.addEventListener("pointermove",e=>{if(!P.has(e.pointerId)){hover(e.target);return;}const pv=P.get(e.pointerId);P.set(e.pointerId,[e.clientX,e.clientY]);
      if(P.size===1){const dx=e.clientX-pv[0],dy=e.clientY-pv[1];moved+=Math.abs(dx)+Math.abs(dy);
        if(moved>4){if(!svg.classList.contains("is-drag")){svg.classList.add("is-drag");try{svg.setPointerCapture(e.pointerId);}catch(_){}}state.T.x+=dx;state.T.y+=dy;transform();}}
      else if(P.size===2){const [a,b]=[...P.values()];const dd=Math.hypot(a[0]-b[0],a[1]-b[1]),m=[(a[0]+b[0])/2,(a[1]+b[1])/2],r=svg.getBoundingClientRect();
        if(last?.d){zoomAt(dd/last.d,last.m[0]-r.left,last.m[1]-r.top);state.T.x+=m[0]-last.m[0];state.T.y+=m[1]-last.m[1];transform();}last={d:dd,m};moved=99;}});
    const up=e=>{P.delete(e.pointerId);if(P.size<2)last=null;if(!P.size)svg.classList.remove("is-drag");};
    svg.addEventListener("pointerup",e=>{const click=moved<5&&P.size===1;up(e);if(click)pick(downT);});
    svg.addEventListener("pointercancel",up);svg.addEventListener("pointerleave",()=>hover(null));
    svg.addEventListener("dblclick",e=>{const r=svg.getBoundingClientRect();zoomAt(1.6,e.clientX-r.left,e.clientY-r.top);});
    svg.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();pick(e.target);}if(e.key==="Escape"){state.sel=null;applySel();}});
    let lw=0;new ResizeObserver(()=>{const [w]=size();if(!w||!state.data)return;if(!lw||Math.abs(w-lw)>40){lw=w;if(!state.sel)state.T=fitT();}apply();}).observe(svg);
  }
  let hoverId=null;
  function hover(t){const id=t?.closest?.("[data-u]")?.dataset.u||null;if(id===hoverId)return;hoverId=id;
    world?.querySelectorAll(".is-hover").forEach(e=>e.classList.remove("is-hover"));
    if(id){const u=state.data?.byId[id];u?.g?.classList.add("is-hover");u?.n?.classList.add("is-hover");}}
  function pick(t){
    if(t?.dataset.month){goMonth(+t.dataset.month);return;}
    const b=t?.closest?.(".ctkg-bar"),r=t?.closest?.("[data-u]");
    if(b)select({t:"c",id:b.dataset.c},state.T.k<.9);else if(r)select({t:"u",id:r.dataset.u},state.T.k<.9);else{state.sel=null;applySel();}}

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
        ma_bieu:loai==="thuong_xuyen"?null:(form.ma_bieu.value||null),so_qd:form.so_qd.value,ngay_qd:iq,so_tb:form.so_tb.value,ngay_tb:it};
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
    box.innerHTML=`<form><h3>Xóa cuộc này?</h3><p>${esc(c.ten)}</p><p>Cuộc và các đối tượng của cuộc sẽ không còn trên sơ đồ.</p><p role="alert" hidden></p>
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
