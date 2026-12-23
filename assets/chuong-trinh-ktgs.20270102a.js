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
  const KE_HOACH={chua:"Chưa xây dựng",du_thao:"Đang dự thảo",ban_hanh:"Đã ban hành"};
  const state={data:null,loading:false,error:"",sel:null,F:{ban_thuong_vu:true,uy_ban_kiem_tra:true,kiem_tra:true,giam_sat:true},T:null,fitted:false};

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
  function prepare(d){
    const units=(d.don_vi||[]).map(u=>({...u,khoi:khoiOf(u),ten:fullName(u.ten),ngan:shortName(u.ten),chi_bo:(u.chi_bo||[]).map(fullName)}));
    const order=Object.fromEntries(KHOI.map(([k],i)=>[k,i]));
    units.sort((a,b)=>order[a.khoi]-order[b.khoi]||a.stt-b.stt);
    const byId=Object.fromEntries(units.map(u=>[u.id,u]));
    const cuoc=(d.cuoc||[]).map(c=>({...c,doi_tuong:(c.doi_tuong||[]).filter(id=>byId[id])}));
    return {nam:d.nam,quyen:d.quyen||{},units,byId,cuoc,han:d.han||{}};
  }

  /* ---------- Khung trang ---------- */
  function render(){
    const page=$("page-chuong-trinh");if(!page)return;
    if(!page.dataset.ready){
      page.dataset.ready="1";
      page.innerHTML=`<div class="ctkg">
        <div class="ctkg-top">
          <div class="ctkg-filters" role="group" aria-label="Lọc theo chủ thể và loại cuộc">
            <button type="button" class="ctkg-chip is-tv" data-f="ban_thuong_vu" aria-pressed="true"><i></i>Ban Thường vụ Đảng ủy</button>
            <button type="button" class="ctkg-chip is-ub" data-f="uy_ban_kiem_tra" aria-pressed="true"><i></i>Ủy ban Kiểm tra Đảng ủy</button>
            <button type="button" class="ctkg-chip is-kt" data-f="kiem_tra" aria-pressed="true"><i></i>Kiểm tra</button>
            <button type="button" class="ctkg-chip is-gs" data-f="giam_sat" aria-pressed="true"><i></i>Giám sát</button>
          </div>
          <div class="ctkg-tools">
            <div class="ctkg-find"><label for="ctkgFind" class="sr-only">Tìm tổ chức đảng</label>
              <input id="ctkgFind" type="search" placeholder="Tìm tổ chức đảng" autocomplete="off"><ul id="ctkgHits"></ul></div>
            <button type="button" class="btn btn-primary" id="ctkgAdd" hidden>Thêm cuộc</button>
          </div>
        </div>
        <div class="ctkg-stage" id="ctkgStage">
          <svg id="ctkgSvg" role="application" aria-label="Sơ đồ chương trình kiểm tra, giám sát năm ${NAM}. Kéo hoặc cuộn để di chuyển; giữ Ctrl khi cuộn, hoặc chụm hai ngón để phóng to, thu nhỏ."><g id="ctkgWorld"></g></svg>
          <div class="ctkg-card" id="ctkgCard" hidden></div>
          <div class="ctkg-state" id="ctkgState" hidden></div>
          <nav class="ctkg-zoom" aria-label="Phóng to, thu nhỏ">
            <button type="button" data-z="in" aria-label="Phóng to">+</button>
            <button type="button" data-z="out" aria-label="Thu nhỏ">−</button>
            <button type="button" data-z="fit" class="is-fit">Toàn cảnh</button>
          </nav>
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
  function bindShell(page){
    page.querySelectorAll(".ctkg-chip").forEach(b=>b.addEventListener("click",()=>{const k=b.dataset.f;state.F[k]=!state.F[k];b.setAttribute("aria-pressed",state.F[k]);applySel();}));
    $("ctkgAdd").addEventListener("click",()=>edit(null));
    page.querySelector(".ctkg-zoom").addEventListener("click",e=>{const z=e.target.closest("button")?.dataset.z;if(!z)return;const [w,h]=size();
      if(z==="in")zoomAt(1.35,w/2,h/2);else if(z==="out")zoomAt(1/1.35,w/2,h/2);else{state.sel=null;applySel();fly(fitT());}});
    const q=$("ctkgFind"),hits=$("ctkgHits");
    q.addEventListener("input",()=>{const v=fold(q.value.trim());const us=state.data?.units||[];
      hits.innerHTML=v?us.filter(u=>fold(u.ten).includes(v)).slice(0,8).map(u=>`<li><button type="button" data-u="${esc(u.id)}">${esc(u.ngan)}</button></li>`).join(""):"";});
    hits.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;hits.innerHTML="";q.value="";select({t:"u",id:b.dataset.u},true);});
    q.addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();hits.querySelector("button")?.click();}if(e.key==="Escape"){q.value="";hits.innerHTML="";}});
    bindCanvas();
  }

  /* ---------- Sơ đồ ---------- */
  const XL=16,XN=190,X0=430,MW=110,X1=X0+12*MW,XE=X1+16;
  const BH=30,BG=6,RH=34,KH=42;
  const mx=m=>X0+(m-1)*MW;
  const col=c=>c==="ban_thuong_vu"?"var(--ctkg-tv)":"var(--ctkg-ub)";
  let CS=[],world=null,H=0;
  function el(t,a={},p=world){const e=document.createElementNS(NS,t);let st="";for(const k in a){const v=a[k];if(v==null)continue;if((k==="fill"||k==="stroke")&&String(v).includes("var("))st+=k+":"+v+";";else e.setAttribute(k,v);}if(st)e.setAttribute("style",st);p.appendChild(e);return e;}
  const txt=(p,x,y,s,a={})=>{const e=el("text",{x,y,...a},p);e.textContent=s;return e;};
  const clip=(s,w,px)=>{const n=Math.floor(w/px);return s.length>n?s.slice(0,Math.max(0,n-1)).trimEnd()+"…":s;};
  const keep=(e,x,y,minPx,base)=>{CS.push([e,x,y,minPx/base]);return e;};
  const visible=c=>state.F[c.chu_the]&&(c.loai==="kiem_soat_tai_san"||c.loai==="thuong_xuyen"||state.F[c.loai]);

  function draw(){
    const d=state.data;world=$("ctkgWorld");world.textContent="";CS=[];
    const {units,cuoc}=d;
    units.forEach(u=>{u.cuoc=cuoc.filter(c=>c.loai!=="thuong_xuyen"&&c.doi_tuong.includes(u.id)).sort((a,b)=>a.tu_thang-b.tu_thang);
      u.trung=[];for(let m=1;m<=12;m++)if(u.cuoc.filter(c=>c.tu_thang<=m&&c.den_thang>=m).length>1)u.trung.push(m);});
    const now=new Date(new Date().toLocaleString("en-US",{timeZone:"Asia/Ho_Chi_Minh"}));const thisMonth=now.getFullYear()===d.nam?now.getMonth()+1:0;
    const gGrid=el("g",{class:"ctkg-grid"}),gHead=el("g");
    keep(txt(gHead,XN,22,"Tháng",{class:"ctkg-mon ctkg-mon-axis","font-size":14}),XN,22,12,14);
    for(let m=1;m<=12;m++){const c="ctkg-mon"+(m===thisMonth?" is-now":"");
      keep(txt(gHead,mx(m)+MW/2,22,"Tháng "+m,{class:c+" ctkg-mon-l","text-anchor":"middle","font-size":14}),mx(m)+MW/2,22,12,14);
      keep(txt(gHead,mx(m)+MW/2,22,String(m),{class:c+" ctkg-mon-s","text-anchor":"middle","font-size":14}),mx(m)+MW/2,22,12,14);}
    let y=44;
    const gLane=el("g"),gBar=el("g");
    ["ban_thuong_vu","uy_ban_kiem_tra"].forEach(chu=>{
      const cs=cuoc.filter(c=>c.chu_the===chu&&c.loai!=="thuong_xuyen").sort((a,b)=>a.tu_thang-b.tu_thang||b.den_thang-a.den_thang);const rows=[];
      cs.forEach(c=>{let r=rows.findIndex(end=>end<c.tu_thang);if(r<0){r=rows.length;rows.push(0);}rows[r]=c.den_thang;c.row=r;});
      const h=Math.max(1,rows.length)*(BH+BG)+BG+6,top=y;
      el("rect",{x:XL,y:top,width:XE-XL,height:h,class:"ctkg-lane",rx:10},gLane);
      keep(txt(gLane,XL+16,top+24,CHU[chu],{class:"ctkg-lane-h","font-size":15}),XL+16,top+24,12,15);
      txt(gLane,XL+16,top+44,cs.length+" cuộc",{class:"ctkg-lane-n ctkg-lod1","font-size":13});
      if(!cs.length)txt(gLane,X0+12,top+26,"Chưa có cuộc nào trong chương trình.",{class:"ctkg-lane-n","font-size":13});
      cs.forEach(c=>{c.x=mx(c.tu_thang)+4;c.w=(c.den_thang-c.tu_thang+1)*MW-8;c.y=top+BG+3+c.row*(BH+BG);
        const g=el("g",{class:"ctkg-bar is-"+c.loai,"data-c":c.id,tabindex:0,role:"button","aria-label":LOAI[c.loai]+": "+c.ten+", tháng "+c.tu_thang+(c.den_thang>c.tu_thang?" đến tháng "+c.den_thang:"")},gBar);
        const solid=c.loai!=="giam_sat";
        el("rect",{x:c.x,y:c.y,width:c.w,height:BH,rx:6,fill:solid?(c.loai==="kiem_soat_tai_san"?"var(--ctkg-muted)":col(chu)):"var(--ctkg-surface)",stroke:col(chu),"stroke-width":solid?0:2,"stroke-dasharray":c.den_du_kien?"6 4":null},g);
        txt(g,c.x+10,c.y+20,clip(c.ten,c.w-16,7.4));c.g=g;});
      y=top+h+10;});
    const tx=cuoc.filter(c=>c.loai==="thuong_xuyen");
    if(tx.length){const top=y,h=tx.length*30+10;
      el("rect",{x:XL,y:top,width:XE-XL,height:h,class:"ctkg-lane",rx:10},gLane);
      keep(txt(gLane,XL+16,top+24,"Nhiệm vụ thường xuyên",{class:"ctkg-lane-h","font-size":15}),XL+16,top+24,12,15);
      tx.forEach((c,i)=>{c.x=X0+4;c.w=12*MW-8;c.y=top+8+i*30;
        const g=el("g",{class:"ctkg-bar is-thuong_xuyen","data-c":c.id,tabindex:0,role:"button","aria-label":"Nhiệm vụ thường xuyên: "+c.ten},gBar);
        el("rect",{x:c.x,y:c.y,width:c.w,height:24,rx:6},g);txt(g,c.x+10,c.y+17,clip(c.ten,c.w-16,7));c.g=g;});
      y=top+h+10;}
    /* hạn ban hành kế hoạch của tổ chức đảng trực thuộc */
    const gMoc=el("g",{class:"ctkg-moc"});
    [["B","Hạn đảng bộ trực thuộc ban hành kế hoạch"],["A","Hạn chi bộ trực thuộc ban hành kế hoạch"]].forEach(([b,ten])=>{const h=d.han?.[b];if(!h)return;const dt=new Date(h+"T00:00:00");
      if(dt.getFullYear()!==d.nam)return;const x=mx(dt.getMonth()+1)+MW*(dt.getDate()-.5)/31;
      const p=el("path",{d:`M${x},30l7,7l-7,7l-7,-7z`},gMoc);el("title",{},p).textContent=ten+": "+dt.toLocaleDateString("vi-VN");
      el("line",{x1:x,y1:44,x2:x,y2:y-6},gMoc);});
    y+=18;
    const gTree=el("g"),gRow=el("g");
    KHOI.forEach(([k,ten])=>{const us=units.filter(u=>u.khoi===k);if(!us.length)return;const top=y;
      const g=el("g",{class:"ctkg-khoi"},gTree);el("rect",{x:XL,y:top,width:XE-XL,height:KH-6,rx:8},g);
      keep(txt(g,XL+16,top+23,ten+" · "+us.length,{"font-size":15}),XL+16,top+23,13,15);
      if(k==="kp")cuoc.filter(c=>c.so_chua_ro>0&&c.loai!=="thuong_xuyen").forEach((c,i)=>{const r=el("rect",{x:mx(c.tu_thang)+8,y:top+8+(i%2)*10,width:(c.den_thang-c.tu_thang+1)*MW-16,height:8,rx:4,class:"ctkg-unknown","data-mc":c.id},g);
        el("title",{},r).textContent=c.ten+": "+c.so_chua_ro+" khu phố chưa ghi tên";});
      y+=KH;
      us.forEach(u=>{const h=RH;u.y=y;u.h=h;
        const g=el("g",{class:"ctkg-row","data-u":u.id,tabindex:0,role:"button","aria-label":u.ten+", nhận "+u.cuoc.length+" cuộc"},gRow);
        el("rect",{x:XL,y,width:XE-XL,height:h,class:"ctkg-row-bg",rx:6},g);
        el("line",{x1:XN,y1:y+h,x2:XE,y2:y+h,class:"ctkg-row-line"},g);
        u.trung.forEach(m=>el("rect",{x:mx(m),y:y+2,width:MW,height:h-4,class:"ctkg-trung"},g));
        el("circle",{cx:XL+20,cy:y+h/2,r:5,class:"ctkg-kh is-"+(u.ke_hoach==="ban_hanh"?(u.dieu_kien==="Đạt"?"dat":"chua-dat"):u.ke_hoach||"none")},g);
        if(u.loai==="B")txt(g,XL+34,y+h/2+4,"Đảng bộ",{class:"ctkg-db"});
        txt(g,XN,y+h/2+5,clip(u.ngan,X0-XN-12,7.6),{class:"ctkg-nm"});
        u.cuoc.forEach((c,i)=>el("rect",{x:mx(c.tu_thang)+8,y:y+h/2-6+(i%2)*3,width:(c.den_thang-c.tu_thang+1)*MW-16,height:12,rx:4,class:"ctkg-mini","data-mc":c.id,
          fill:c.loai==="giam_sat"?"var(--ctkg-surface)":(c.loai==="kiem_soat_tai_san"?"var(--ctkg-muted)":col(c.chu_the)),stroke:col(c.chu_the),"stroke-width":c.loai==="giam_sat"?2:0},g));
        u.g=g;y+=h;});
      y+=10;});
    if(!units.length)txt(gTree,XL+16,y+20,"Chưa có danh sách tổ chức đảng trực thuộc.",{class:"ctkg-lane-n","font-size":13});
    H=y;
    for(let m=1;m<=13;m++)el("line",{x1:mx(m),y1:34,x2:mx(m),y2:H},gGrid);
    world.insertBefore(gGrid,world.firstChild);
    el("g",{id:"ctkgLinks"});
    if(!state.T||!state.fitted){state.T=fitT();state.fitted=true;}
    transform();applySel();
  }

  /* ---------- Chọn cuộc, đơn vị ---------- */
  function applySel(){
    const d=state.data;if(!d||!world)return;const svg=$("ctkgSvg");
    d.cuoc.forEach(c=>c.g?.classList.toggle("is-off",!visible(c)));
    world.querySelectorAll("[data-mc]").forEach(r=>{const c=d.cuoc.find(x=>x.id===r.dataset.mc);r.classList.toggle("is-off",!c||!visible(c));});
    world.querySelectorAll(".is-hot").forEach(e=>e.classList.remove("is-hot"));
    const links=$("ctkgLinks");if(links)links.textContent="";
    const card=$("ctkgCard");card.hidden=true;card.innerHTML="";
    const sel=state.sel;svg.classList.toggle("is-focus",!!sel);
    if(!sel)return;
    if(sel.t==="c"){const c=d.cuoc.find(x=>x.id===sel.id);if(!c){state.sel=null;applySel();return;}
      c.g?.classList.add("is-hot");const cx=c.x+c.w/2;
      c.doi_tuong.forEach(id=>{const u=d.byId[id];if(!u?.g)return;u.g.classList.add("is-hot");el("line",{x1:cx,y1:c.y+BH,x2:cx,y2:u.y+u.h/2,class:"ctkg-link",stroke:col(c.chu_the)},links);});
      card.innerHTML=cuocCard(c);
    }else{const u=d.byId[sel.id];if(!u){state.sel=null;applySel();return;}
      u.g.classList.add("is-hot");u.cuoc.forEach(c=>{c.g?.classList.add("is-hot");const cx=c.x+c.w/2;el("line",{x1:cx,y1:c.y+BH,x2:cx,y2:u.y+u.h/2,class:"ctkg-link",stroke:col(c.chu_the)},links);});
      card.innerHTML=unitCard(u);
    }
    card.hidden=false;placeCard();
    card.querySelector("[data-edit]")?.addEventListener("click",()=>edit(d.cuoc.find(x=>x.id===sel.id)));
    card.querySelector("[data-close]")?.addEventListener("click",()=>{state.sel=null;applySel();});
    card.querySelectorAll("[data-open]").forEach(b=>b.addEventListener("click",()=>select({t:"c",id:b.dataset.open},true)));
  }
  const thang=c=>c.loai==="thuong_xuyen"?"Cả năm":"Tháng "+c.tu_thang+(c.den_thang>c.tu_thang?" đến tháng "+c.den_thang+(c.den_du_kien?" (tháng kết thúc dự kiến)":""):"");
  function cuocCard(c){
    const d=state.data,can=d.quyen[c.chu_the];
    const names=c.doi_tuong.map(id=>d.byId[id]?.ngan).filter(Boolean);
    return `<header><div><b>${esc(LOAI[c.loai])} · ${esc(CHU_NGAN[c.chu_the])}</b><h3>${esc(c.ten)}</h3></div><button type="button" class="ctkg-x" data-close aria-label="Đóng">×</button></header>
      ${c.noi_dung?`<p>${esc(c.noi_dung)}</p>`:""}
      <dl><dt>Thời gian</dt><dd>${esc(thang(c))}</dd>
      ${c.chi_dao?`<dt>Chỉ đạo</dt><dd>${esc(c.chi_dao)}</dd>`:""}${c.tham_muu?`<dt>Tham mưu</dt><dd>${esc(c.tham_muu)}</dd>`:""}
      ${c.loai!=="thuong_xuyen"?`<dt>Đối tượng</dt><dd>${names.length?esc(names.join("; ")):"Chưa chọn đối tượng"}${c.so_chua_ro?esc(`; ${c.so_chua_ro} khu phố chưa ghi tên`):""}</dd>`:""}
      ${c.can_bo_sung?`<dt>Cần bổ sung</dt><dd class="is-warn">${esc(c.can_bo_sung)}</dd>`:""}</dl>
      ${can?`<footer><button type="button" class="btn btn-primary" data-edit>Sửa cuộc, đối tượng</button></footer>`:""}`;
  }
  function unitCard(u){
    const kh=u.ke_hoach?KE_HOACH[u.ke_hoach]+(u.ke_hoach==="ban_hanh"&&u.dieu_kien?" · "+u.dieu_kien:""):"Chưa khai";
    return `<header><div><b>${u.loai==="B"?"Đảng bộ trực thuộc":"Chi bộ trực thuộc"}</b><h3>${esc(u.ten)}</h3></div><button type="button" class="ctkg-x" data-close aria-label="Đóng">×</button></header>
      <dl><dt>Kế hoạch kiểm tra, giám sát năm ${state.data.nam}</dt><dd>${esc(kh)}</dd>
      <dt>Hồ sơ địa bàn</dt><dd>${u.ho_so?esc(u.ho_so+" mục"):"Chưa có mục"}</dd>
      ${u.chi_bo.length?`<dt>Chi bộ trực thuộc</dt><dd>${esc(u.chi_bo.join("; "))}</dd>`:""}</dl>
      <h4>Các cuộc đơn vị sẽ nhận</h4>
      ${u.cuoc.length?`<ul>${u.cuoc.map(c=>`<li><button type="button" data-open="${esc(c.id)}"><span>${esc(thang(c))}</span>${esc(CHU_NGAN[c.chu_the])} ${esc(LOAI[c.loai].toLowerCase())}: ${esc(c.ten)}</button></li>`).join("")}</ul>`:`<p>Chưa có trong chương trình của Ban Thường vụ, Ủy ban Kiểm tra.</p>`}
      ${u.trung.length?`<p class="is-warn">Trùng tháng ${esc(u.trung.join(", "))}: cần cân đối lịch.</p>`:""}`;
  }
  function select(sel,move){
    state.sel=sel;applySel();if(!move)return;const d=state.data;const [w,h]=size();const k=Math.max(state.T.k,.9);
    let x,y;if(sel.t==="c"){const c=d.cuoc.find(x=>x.id===sel.id);x=c.x+c.w/2;y=c.y+140;}else{const u=d.byId[sel.id];x=X0+260;y=u.y;}
    fly({k,x:w/2-x*k,y:h/2-y*k});
  }
  function placeCard(){
    const card=$("ctkgCard");if(card.hidden||!state.sel)return;const d=state.data,T=state.T;const [w,h]=size();
    let ax,ay;if(state.sel.t==="c"){const c=d.cuoc.find(x=>x.id===state.sel.id);if(!c)return;ax=(c.x+c.w)*T.k+T.x+12;ay=c.y*T.k+T.y;}
    else{const u=d.byId[state.sel.id];ax=X0*T.k+T.x;ay=(u.y+u.h)*T.k+T.y+6;}
    const cw=card.offsetWidth,ch=card.offsetHeight;
    if(ax+cw>w-8)ax=Math.max(8,w-cw-8);if(ay+ch>h-8)ay=Math.max(8,h-ch-8);if(ay<8)ay=8;
    card.style.transform=`translate(${Math.round(ax)}px,${Math.round(ay)}px)`;
  }

  /* ---------- Di chuyển, phóng to ---------- */
  let anim=0;const reduce=matchMedia("(prefers-reduced-motion: reduce)");
  const size=()=>{const r=$("ctkgSvg").getBoundingClientRect();return[r.width,r.height];};
  function fitT(){const [w]=size();const k=Math.max(w<700?.5:0,Math.min(1.1,(w-24)/(XE-XL+10)));return{k,x:Math.max(12-XL*k,12-XL*k+(w-24-(XE-XL)*k)/2),y:12};}
  function place(e,x,y,s){e.setAttribute("transform",`translate(${x} ${y}) scale(${s}) translate(${-x} ${-y})`);}
  function transform(){const svg=$("ctkgSvg");if(!svg||!world)return;const T=state.T,k=T.k;
    world.setAttribute("transform",`translate(${T.x},${T.y}) scale(${k})`);
    CS.forEach(([e,x,y,r])=>place(e,x,y,Math.max(1,r/k)));
    svg.classList.toggle("is-narrow",k<.85);svg.classList.toggle("is-z1",k>=.55);placeCard();}
  function fly(to){cancelAnimationFrame(anim);if(reduce.matches){state.T=to;transform();return;}const f={...state.T},t0=performance.now();
    const st=t=>{const p=Math.min(1,(t-t0)/380),e=p<.5?2*p*p:1-(-2*p+2)**2/2;state.T={k:f.k+(to.k-f.k)*e,x:f.x+(to.x-f.x)*e,y:f.y+(to.y-f.y)*e};transform();if(p<1)anim=requestAnimationFrame(st);};anim=requestAnimationFrame(st);}
  function zoomAt(f,px,py){const T=state.T;if(!T)return;const k=Math.max(.2,Math.min(4,T.k*f));state.T={k,x:px-(px-T.x)*k/T.k,y:py-(py-T.y)*k/T.k};transform();}
  function bindCanvas(){
    const svg=$("ctkgSvg");
    svg.addEventListener("wheel",e=>{if(!state.T)return;e.preventDefault();cancelAnimationFrame(anim);const r=svg.getBoundingClientRect();
      if(e.ctrlKey||e.metaKey)zoomAt(Math.exp(-e.deltaY*.01),e.clientX-r.left,e.clientY-r.top);
      else{state.T.x-=e.shiftKey?e.deltaY:e.deltaX;state.T.y-=e.shiftKey?0:e.deltaY;transform();}},{passive:false});
    const P=new Map();let moved=0,last=null,downT=null;
    svg.addEventListener("pointerdown",e=>{if(!state.T)return;if(!P.size)downT=e.target;svg.setPointerCapture(e.pointerId);P.set(e.pointerId,[e.clientX,e.clientY]);moved=0;cancelAnimationFrame(anim);if(P.size===1)svg.classList.add("is-drag");});
    svg.addEventListener("pointermove",e=>{if(!P.has(e.pointerId))return;const pv=P.get(e.pointerId);P.set(e.pointerId,[e.clientX,e.clientY]);
      if(P.size===1){const dx=e.clientX-pv[0],dy=e.clientY-pv[1];moved+=Math.abs(dx)+Math.abs(dy);state.T.x+=dx;state.T.y+=dy;transform();}
      else if(P.size===2){const [a,b]=[...P.values()];const dd=Math.hypot(a[0]-b[0],a[1]-b[1]),m=[(a[0]+b[0])/2,(a[1]+b[1])/2],r=svg.getBoundingClientRect();
        if(last){zoomAt(dd/last.d,m[0]-r.left,m[1]-r.top);state.T.x+=m[0]-last.m[0];state.T.y+=m[1]-last.m[1];transform();}last={d:dd,m};moved=99;}});
    const up=e=>{P.delete(e.pointerId);if(P.size<2)last=null;if(!P.size)svg.classList.remove("is-drag");};
    svg.addEventListener("pointerup",e=>{const click=moved<5&&P.size===1;up(e);if(click)pick(downT);});
    svg.addEventListener("pointercancel",up);
    svg.addEventListener("dblclick",e=>{const r=svg.getBoundingClientRect();zoomAt(1.6,e.clientX-r.left,e.clientY-r.top);});
    svg.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();pick(e.target);}if(e.key==="Escape"){state.sel=null;applySel();}});
    let lw=0;new ResizeObserver(()=>{const [w]=size();if(!w||!state.data)return;if(!lw||Math.abs(w-lw)>40){lw=w;if(!state.sel){state.T=fitT();transform();}}else placeCard();}).observe(svg);
  }
  function pick(t){const b=t?.closest?.(".ctkg-bar"),r=t?.closest?.(".ctkg-row");
    if(b)select({t:"c",id:b.dataset.c},state.T.k<.9);else if(r)select({t:"u",id:r.dataset.u},state.T.k<.9);else{state.sel=null;applySel();}}

  /* ---------- Thêm, sửa, xóa cuộc ---------- */
  function edit(c){
    const d=state.data;if(!d)return;const q=d.quyen;
    const chus=Object.keys(CHU).filter(k=>q[k]);if(!chus.length)return;
    const v=c||{chu_the:chus[0],loai:"kiem_tra",ten:"",noi_dung:"",tu_thang:1,den_thang:1,den_du_kien:false,chi_dao:"",tham_muu:"",doi_tuong:[],so_chua_ro:0,can_bo_sung:""};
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
      <div class="ctkg-pick ctkg-when"><div class="ctkg-pick-head"><b>Đối tượng</b><span data-count></span></div>
        <label class="sr-only" for="ctkgPickFind">Tìm đối tượng</label><input id="ctkgPickFind" type="search" placeholder="Tìm tổ chức đảng">
        <div class="ctkg-pick-list">${groups}</div>
        <label>Số khu phố chưa ghi tên<input name="so_chua_ro" type="number" min="0" max="60" value="${Number(v.so_chua_ro)||0}"></label></div>
      <label>Cần bổ sung<textarea name="can_bo_sung" rows="2" maxlength="1000">${esc(v.can_bo_sung||"")}</textarea></label>
      <p role="alert" hidden></p>
      <footer>${c?`<button type="button" class="btn btn-ghost ctkg-del" data-del>Xóa cuộc</button>`:""}<span class="ctkg-gap"></span>
        <button type="button" class="btn btn-ghost" data-cancel>Hủy</button><button type="submit" class="btn btn-primary">Lưu</button></footer></form>`;
    document.body.append(box);
    const form=box.querySelector("form"),err=form.querySelector("[role=alert]"),save=form.querySelector("[type=submit]");
    const sync=()=>{const tx=form.loai.value==="thuong_xuyen";form.querySelectorAll(".ctkg-when").forEach(e=>e.hidden=tx);
      const n=form.querySelectorAll("[name=doi_tuong]:checked").length;form.querySelector("[data-count]").textContent=n?`Đã chọn ${n} tổ chức đảng`:"Chưa chọn";};
    form.addEventListener("change",sync);sync();
    form.querySelector("#ctkgPickFind").addEventListener("input",e=>{const t=fold(e.target.value.trim());form.querySelectorAll(".ctkg-pick-group label").forEach(l=>l.hidden=!!t&&!l.dataset.name.includes(t));});
    form.querySelector("[data-cancel]").onclick=()=>box.close();
    box.addEventListener("close",()=>box.remove(),{once:true});
    const fail=m=>{err.textContent=m;err.hidden=false;};
    form.onsubmit=async e=>{e.preventDefault();err.hidden=true;
      const ten=form.ten.value.trim(),tu=+form.tu_thang.value,den=+form.den_thang.value,loai=form.loai.value;
      if(ten.length<3){fail("Vui lòng nhập tên cuộc (ít nhất 3 ký tự).");form.ten.focus();return;}
      if(loai!=="thuong_xuyen"&&den<tu){fail("Tháng kết thúc không được trước tháng bắt đầu.");form.den_thang.focus();return;}
      const p={nam:d.nam,chu_the:form.chu_the.value,loai,ten,noi_dung:form.noi_dung.value,tu_thang:tu,den_thang:den,den_du_kien:form.den_du_kien.checked,
        chi_dao:form.chi_dao.value,tham_muu:form.tham_muu.value,doi_tuong:[...form.querySelectorAll("[name=doi_tuong]:checked")].map(i=>i.value),
        so_chua_ro:Math.max(0,Math.min(60,+form.so_chua_ro.value||0)),can_bo_sung:form.can_bo_sung.value};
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
  async function call(name,p){const c=client();if(!c)throw Error("offline");const {data,error}=await c.rpc(name,{p});if(error)throw error;return data;}
  function friendly(e){const m=String(e?.message||e||"");if(/privilege|permission|42501/i.test(m))return"Tài khoản không có quyền sửa phần này của chương trình.";return"Chưa lưu được. Đề nghị thử lại sau.";}

  window.loadChuongTrinhKtgs=()=>load();
})();
