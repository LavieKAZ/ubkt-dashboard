// Kiểm tra, giám sát: nhóm trên thanh điều hướng chính. Tài khoản xem được Bảng theo dõi có ba mục: Tổng quan, Bảng theo dõi, Thẩm định, đối chiếu;
// tài khoản khác giữ các trang tổng quan, lịch qua các năm, theo đối tượng, theo nội dung, thẩm định, kèm bộ lọc chủ thể, đối tượng dùng chung.
// Dữ liệu theo tài khoản đơn vị: máy chủ (public.tdn_xem) chỉ trả các cuộc tài khoản được xem; cột phải luôn có thẻ tóm tắt, chi tiết hiện tại chỗ.
(function theoDoiKtgs(){
  const CHU={
    ban_thuong_vu:["Ban Thường vụ Đảng ủy","tv"],uy_ban_kiem_tra:["Ủy ban Kiểm tra Đảng ủy","ub"],
    van_phong_dang_uy:["Văn phòng Đảng ủy","tm"],ban_xay_dung_dang:["Ban Xây dựng Đảng Đảng ủy","tm"],
    mat_tran:["Ủy ban Mặt trận Tổ quốc Việt Nam phường","mt"],
    doan_thanh_nien:["Đoàn Thanh niên Cộng sản Hồ Chí Minh phường","dt"],hoi_phu_nu:["Hội Liên hiệp Phụ nữ phường","dt"],hoi_cuu_chien_binh:["Hội Cựu chiến binh phường","dt"],
    thuong_truc_hdnd:["Thường trực Hội đồng nhân dân phường","hd"],ban_kinh_te_ngan_sach:["Ban Kinh tế - Ngân sách Hội đồng nhân dân phường","hd"],ban_van_hoa_xa_hoi:["Ban Văn hóa - Xã hội Hội đồng nhân dân phường","hd"]};
  const CHU_NGAN={van_phong_dang_uy:"Văn phòng Đảng ủy",ban_xay_dung_dang:"Ban Xây dựng Đảng",doan_thanh_nien:"Đoàn Thanh niên",hoi_phu_nu:"Hội Liên hiệp Phụ nữ",hoi_cuu_chien_binh:"Hội Cựu chiến binh",
    thuong_truc_hdnd:"Thường trực",ban_kinh_te_ngan_sach:"Ban Kinh tế - Ngân sách",ban_van_hoa_xa_hoi:"Ban Văn hóa - Xã hội"};
  const NHOM=[
    {k:"tv",ten:"Ban Thường vụ Đảng ủy",ngan:"Ban Thường vụ",m:"#F04438",dang:true},
    {k:"ub",ten:"Ủy ban Kiểm tra Đảng ủy",ngan:"Ủy ban Kiểm tra",m:"#2E90FA",dang:true},
    {k:"tm",ten:"Cơ quan tham mưu, giúp việc",ngan:"Cơ quan tham mưu, giúp việc",m:"#06AED4",dang:true,con:["van_phong_dang_uy","ban_xay_dung_dang"]},
    {k:"mt",ten:"Ủy ban Mặt trận Tổ quốc Việt Nam phường",ngan:"Mặt trận Tổ quốc",m:"#F79009",dang:false},
    {k:"dt",ten:"Các đoàn thể",ngan:"Các đoàn thể",m:"#12B76A",dang:false,con:["doan_thanh_nien","hoi_phu_nu","hoi_cuu_chien_binh"]},
    {k:"hd",ten:"Hội đồng nhân dân phường",ngan:"Hội đồng nhân dân",m:"#7A5AF8",dang:false,con:["thuong_truc_hdnd","ban_kinh_te_ngan_sach","ban_van_hoa_xa_hoi"]}];
  const LOAI={kiem_tra:"Kiểm tra",giam_sat:"Giám sát chuyên đề",kiem_soat_tai_san:"Kiểm soát tài sản, thu nhập"};
  const LV={xay_dung_dang:"Xây dựng Đảng",tai_chinh_dang:"Tài chính đảng",tai_san_thu_nhap:"Tài sản, thu nhập",dan_chu_co_so:"Dân chủ ở cơ sở",hanh_chinh_cong:"Hành chính công",do_thi_dat_dai:"Đô thị và đất đai",van_hoa_xa_hoi:"Văn hóa - xã hội"};
  const LVB=["Nghị quyết","Chỉ thị","Kết luận","Quy định","Chương trình hành động","Kế hoạch","Hướng dẫn"];
  const CQ_BH=["Ban Chấp hành Trung ương","Bộ Chính trị","Ban Bí thư","Thành ủy","Ban Thường vụ Thành ủy","Đảng ủy phường","Ban Thường vụ Đảng ủy phường","Ủy ban nhân dân phường"];
  const TD={tq:"Tổng quan",lich:"Lịch qua các năm",dt:"Theo đối tượng",nd:"Theo nội dung",td:"Thẩm định kết quả giám sát"};
  const IC={tq:'<path d="M4 4h7v7H4zM13 4h7v4h-7zM13 10h7v10h-7zM4 13h7v7H4z"/>',lich:'<rect x="4" y="5" width="16" height="15" rx="1"/><path d="M4 10h16M9 3v4M15 3v4"/>',
    dt:'<path d="M4 6h16M4 12h16M4 18h16"/>',nd:'<path d="M6 3h9l4 4v14H6z"/><path d="M9 12h7M9 16h5"/>',td:'<path d="M5 12l4 4 10-10"/>'};
  const st={cuoc:null,raw:null,loading:false,error:"",trang:"tq",k:"",ct:"",dtN:"",cuoi:0,chon:null,chuY:false,q:"",tam:"5",p:null,moi:null,xoa:null,lan:0,dangLuu:false};
  const $=id=>document.getElementById(id);
  const esc=v=>String(v??"").replace(/[&<>'"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;","'":"&#39;",'"':"&quot;"}[c]));
  const fold=v=>String(v||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/đ/g,"d").replace(/Đ/g,"D").toLowerCase();
  const client=()=>typeof getSupabaseClient==="function"?getSupabaseClient():null;
  const toast=(t,b="")=>typeof showModuleToast==="function"&&showModuleToast(t,b);
  function fullName(t){
    return String(t||"").replace(/\bCTY CP\b|\bCty CP\b/g,"Công ty Cổ phần").replace(/\bCTY TNHH TMSX\b/g,"Công ty Trách nhiệm hữu hạn Thương mại Sản xuất")
      .replace(/\bCông ty TNHH một thành viên\b/g,"Công ty Trách nhiệm hữu hạn Một thành viên").replace(/\bCTY\b|\bCty\b/g,"Công ty").replace(/\bTNHH\b/g,"Trách nhiệm hữu hạn")
      .replace(/TH,THCS & THPT/g,"Tiểu học, Trung học cơ sở và Trung học phổ thông").replace(/\bTHPT\b/g,"Trung học phổ thông").replace(/\bTHCS\b/g,"Trung học cơ sở")
      .replace(/\bHĐND\b/g,"Hội đồng nhân dân").replace(/\bUBND\b/g,"Ủy ban nhân dân").replace(/\bMTTQ\b/g,"Mặt trận Tổ quốc").replace(/\bCANADA\b/g,"Canada")
      .replace(/TIẾN HÙNG/g,"Tiến Hùng").replace(/ĐỨC KHẢI/g,"Đức Khải").replace(/Ủy ban kiểm tra/g,"Ủy ban Kiểm tra").replace(/Y Tế/g,"Y tế").replace(/Chi bộ Cơ sở/g,"Chi bộ cơ sở")
      .replace(/^trường/,"Trường").replace(/Đảng bộ trường/g,"Đảng bộ Trường").replace(/\s+/g," ").trim();
  }

  /* ---------- Dữ liệu ---------- */
  let TC=[],CQ=[],TEN={},C=[],Q={nhap:[],xem_tat_ca:false,tham_dinh:false},NAY=new Date().getFullYear();
  const nhomCua=chu=>(CHU[chu]||["","ub"])[1];
  const NH=k=>NHOM.find(n=>n.k===k);
  const tenChu=chu=>(CHU[chu]||[chu])[0];
  const nganChu=chu=>CHU_NGAN[chu]||NH(nhomCua(chu))?.ngan||tenChu(chu);
  function prepare(d){
    NAY=d.nam_hien_tai||NAY;Q=d.quyen||Q;
    TC=(d.to_chuc||[]).map(u=>({ma:u.ma,ten:fullName(u.ten)}));CQ=(d.co_quan||[]).map(u=>({ma:u.ma,ten:u.ten}));
    TEN={};TC.forEach(u=>TEN[u.ma]=u.ten);CQ.forEach(u=>TEN[u.ma]=u.ten);(d.co_quan_tm||[]).forEach(u=>TEN[u.ma]=u.ten);
    C=(d.cuoc||[]).map(r=>({id:String(r.id),nguon:r.nguon,nam:+r.nam,chu:r.chu_the,k:nhomCua(r.chu_the),loaiMa:r.loai,loai:LOAI[r.loai]||r.loai,lvMa:r.linh_vuc,lv:LV[r.linh_vuc]||"",
      nd:String(r.noi_dung||"").trim(),dtMa:[...(r.doi_tuong_dang||[]),...(r.doi_tuong_cq||[])],tu:+r.tu_thang||1,den:+r.den_thang||+r.tu_thang||12,
      sodv:r.so_dang_vien,uu:r.uu_diem||"",han:r.han_che||"",kn:r.kien_nghi||"",td:r.tham_dinh||"",yk:r.y_kien_tham_dinh||"",sua:!!r.sua,raw:r}));
    C.forEach(c=>c.dt=c.dtMa.map(m=>TEN[m]||m));
    if(!st.cuoi)st.cuoi=Math.max(NAY+1,...C.map(c=>c.nam));
  }
  async function load(force){
    const page=$("page-theo-doi");if(!page)return;
    if(st.raw&&!force){ve();return;}
    if(st.loading)return;st.loading=true;st.error="";if(!st.raw)ve();
    try{const c=client();if(!c)throw Error("offline");const {data,error}=await c.rpc("tdn_xem",{p:{}});if(error)throw error;st.raw=data;prepare(data);}
    catch(e){st.error=/privilege|permission/i.test(String(e?.message))?"Tài khoản chưa được cấp quyền theo dõi kiểm tra, giám sát.":"Chưa tải được dữ liệu. Đề nghị tải lại trang hoặc thử lại sau.";console.warn("tdn_xem",e);}
    finally{st.loading=false;ve();dispatchEvent(new Event("tdn:tai"));}
  }
  async function call(name,p){const c=client();if(!c)throw Error("Chưa kết nối được hệ thống.");const {data,error}=await c.rpc(name,{p});if(error)throw error;return data;}
  const loiMay=e=>{const m=String(e?.message||"");return /privilege|permission/i.test(m)?"Tài khoản không có quyền thực hiện thao tác này.":/^[A-ZĐÀ-Ỹa-zđà-ỹ].{3,}[.]$/.test(m)&&!/[a-z]_[a-z]/.test(m)?m:"Chưa lưu được. Đề nghị thử lại.";};

  /* ---------- Lọc ---------- */
  const xem=()=>C.filter(c=>(!st.k||c.k===st.k)&&(!st.ct||c.chu===st.ct)&&(!st.dtN||NH(c.k).dang===(st.dtN==="dang")));
  /* Thống kê từ ngày 01/7/2025 (năm 2025 tính từ tháng 7), năm hiện tại và năm sau (dự kiến) */
  const DAU=2025,TU_THANG=7;
  const tuDau=c=>c.nam>DAU||(c.nam===DAU&&c.den>=TU_THANG);
  const namDL=()=>{const ns=C.filter(tuDau).map(c=>c.nam);return [DAU,Math.max(NAY+1,...ns)];};
  const cuaSo=()=>{const [a]=namDL();const dau=Math.max(a,st.cuoi-4);return Array.from({length:st.cuoi-dau+1},(_,i)=>dau+i);};
  const thang=c=>c.tu===c.den?`tháng ${c.tu}`:`tháng ${c.tu}–${c.den}`;
  const nhomDT=()=>{const ds=st.dtN==="dang"?[["Tổ chức đảng",TC]]:st.dtN==="cq"?[["Cơ quan, đơn vị chính quyền",CQ]]:[["Tổ chức đảng",TC],["Cơ quan, đơn vị chính quyền",CQ]];
    const n=(st.k&&NH(st.k))||(st.ct&&NH(nhomCua(st.ct)));return n?ds.filter(g=>(g[1]===TC)===n.dang):ds;};
  const canChuY=t=>!C.some(c=>c.dtMa.includes(t.ma)&&c.nam>=NAY-1&&c.nam<=NAY);
  const tenLoc=()=>st.ct?tenChu(st.ct):st.k?NH(st.k).ten:Q.xem_tat_ca?"Tất cả chủ thể":"Các chủ thể của đơn vị";
  const trungND=c=>c.nam>NAY&&C.some(x=>x!==c&&x.nam<=NAY&&khoa(x.nd)===khoa(c.nd)&&x.dtMa.some(t=>c.dtMa.includes(t)));
  const khoa=nd=>{const m=/số (\S+)/.exec(nd);return m?m[1].toLowerCase():fold(nd);};
  const dau=c=>{const n=NH(c.k);const cls=c.nam>NAY?"du":c.loaiMa==="kiem_tra"?"":"gs";return `<i class="tdn-dau ${cls}" style="background:${n.m};color:${n.m}" data-g="${esc(nganChu(c.chu))} · ${esc(c.loai)} · ${thang(c)}"></i>`;};
  let dem=0;const vao=()=>`style="--i:${Math.min(dem++,20)}"`;
  const nhan=c=>c.nam>NAY?'<span class="tdn-nhan ct">Trong chương trình</span>':c.td==="cho"?'<span class="tdn-nhan cho">Chờ thẩm định</span>':c.td==="tra"?'<span class="tdn-nhan tra">Trả lại</span>':c.td==="dat"?'<span class="tdn-nhan dat">Đạt</span>':'<span class="tdn-nhan xong">Đã thực hiện</span>';

  /* ---------- Nhóm Kiểm tra, giám sát trên thanh điều hướng chính ---------- */
  let HT="";
  const NHOM_TRANG=["theo-doi","chuong-trinh","doi-chieu"];
  const coTrang=p=>typeof window.canAccessPage!=="function"||window.canAccessPage(p);
  const TIEU_DE={tq:"Tổng quan kiểm tra, giám sát",lich:"Lịch kiểm tra, giám sát qua các năm",dt:"Theo dõi theo đối tượng",nd:"Theo dõi theo nội dung",td:"Thẩm định kết quả giám sát"};
  /* Tài khoản xem được Bảng theo dõi: thanh điều hướng gọn còn ba mục (Tổng quan, Bảng theo dõi, Thẩm định, đối chiếu) */
  const gon=()=>coTrang("chuong-trinh");
  const coTD=()=>Q.xem_tat_ca||Q.tham_dinh,coBT=()=>coTrang("doi-chieu");
  function dsTrang(){
    if(gon()){const t=[["tq","Tổng quan"],["ct","Bảng theo dõi"]];if(coTD()||coBT())t.push(["td",coTD()&&coBT()?"Thẩm định, đối chiếu":coTD()?"Thẩm định kết quả giám sát":"Đối chiếu Biểu thống kê"]);return t;}
    /* Tài khoản các khối (Mặt trận, đoàn thể, Hội đồng nhân dân, cơ quan tham mưu, chính quyền): giao diện đồng bộ với Ủy ban Kiểm tra */
    const t=[["tq","Tổng quan"],["bang","Bảng theo dõi"]];
    if(Q.tham_dinh)t.push(["td","Thẩm định kết quả giám sát"]);
    return t;
  }
  function veBen(){
    const box=$("navKgs");if(!box)return;
    const on=HT==="chuong-trinh"?"ct":HT==="doi-chieu"?(gon()?"td":"bt"):HT==="theo-doi"&&!st.p?st.trang:"";
    let h=dsTrang().map(([k,t])=>`<button type="button" class="kgs-mi${on===k?" on":""}" data-kgs="${k}"${on===k?' aria-current="page"':""}>${t}</button>`).join("");
    if(st.raw&&HT!=="doi-chieu"&&HT!=="chuong-trinh"&&!(gon()&&st.trang==="td")&&st.trang!=="bang"){
      const so=f=>C.filter(f).length,laCT=HT==="chuong-trinh";
      const nhoms=laCT?NHOM.filter(n=>n.k==="tv"||n.k==="ub"):Q.xem_tat_ca?NHOM:NHOM.filter(n=>C.some(c=>c.k===n.k)||Q.nhap.some(ch=>nhomCua(ch)===n.k));
      const ktOn=laCT&&st.k&&st.k!=="tv"&&st.k!=="ub"?"":st.k;
      h+=`<div class="kgs-ns">Chủ thể</div>`+(nhoms.length>1?`<button type="button" class="kgs-mi loc${!ktOn&&!st.ct?" on":""}" data-kgs-k=""><span class="kgs-sw" style="background:conic-gradient(${NHOM.map((n,i)=>`${n.m} ${i*60}deg ${(i+1)*60}deg`).join(",")})"></span>${Q.xem_tat_ca?"Tất cả chủ thể":"Tất cả"}${laCT?"":`<em>${C.length}</em>`}</button>`:"");
      for(const n of nhoms){
        h+=`<button type="button" class="kgs-mi loc${ktOn===n.k&&!st.ct?" on":""}" data-kgs-k="${n.k}"><span class="kgs-sw" style="background:${n.m}"></span>${n.ngan}${laCT?"":`<em>${so(c=>c.k===n.k)}</em>`}</button>`;
        if(!laCT&&n.con&&(st.k===n.k||n.con.includes(st.ct)))h+=n.con.filter(ch=>Q.xem_tat_ca||Q.nhap.includes(ch)||C.some(c=>c.chu===ch)).map(ch=>`<button type="button" class="kgs-mi loc con${st.ct===ch?" on":""}" data-kgs-ct="${ch}">${CHU_NGAN[ch]}<em>${so(c=>c.chu===ch)}</em></button>`).join("");
      }
      if(!laCT)h+=`<div class="kgs-ns">Đối tượng</div>`+[["","Tất cả đối tượng"],["dang","Tổ chức đảng"],["cq","Cơ quan, đơn vị chính quyền"]].map(([k,t])=>`<button type="button" class="kgs-mi loc${st.dtN===k?" on":""}" data-kgs-dtn="${k}">${t}</button>`).join("");
    }
    box.innerHTML=h;
  }
  const dongMenu=()=>{if(innerWidth<1024&&typeof toggleSidebar==="function")toggleSidebar(false);};
  function moTrang(k){
    st.chon=null;st.cuoc=null;st.xoa=null;st.p=null;
    if(k==="td"&&gon()&&!coTD())k="bt";
    if(k==="ct")switchPage("chuong-trinh");else if(k==="bt")switchPage("doi-chieu");
    else{st.trang=k;if(HT==="theo-doi")ve();else switchPage("theo-doi");}
    veBen();dongMenu();scrollTo({top:0});
  }
  document.addEventListener("click",e=>{
    const sg=e.target.closest("[data-kgs-td]");if(sg){moTrang(sg.dataset.kgsTd);return;}
    const b=e.target.closest("#navKgs [data-kgs],#navKgs [data-kgs-k],#navKgs [data-kgs-ct],#navKgs [data-kgs-dtn]");if(!b)return;
    if(b.dataset.kgs){moTrang(b.dataset.kgs);return;}
    if(b.dataset.kgsK!==undefined){st.k=b.dataset.kgsK;st.ct="";}
    else if(b.dataset.kgsCt!==undefined){st.ct=b.dataset.kgsCt;st.k=nhomCua(st.ct);}
    else st.dtN=b.dataset.kgsDtn;
    st.chon=null;st.cuoc=null;st.xoa=null;
    if(HT==="theo-doi")ve();if(HT==="chuong-trinh")window.ctkgLoc?.(st.k);
    veBen();
  });
  window.moNhomKgs=function(){
    if(document.body.classList.contains("sidebar-collapsed")&&innerWidth>=1024&&typeof toggleCollapseSidebar==="function")toggleCollapseSidebar();
    if(NHOM_TRANG.includes(HT)){veBen();return;}
    moTrang("tq");
  };
  window.kgsMoTrang=moTrang;
  window.kgsLocChuThe=()=>st.k;
  /* Thanh chọn giữa Thẩm định kết quả giám sát và Đối chiếu Biểu thống kê (cùng một mục trên thanh điều hướng) */
  window.kgsThanhTD=k=>gon()&&coTD()&&coBT()?`<div class="kgs-seg" role="tablist" aria-label="Thẩm định, đối chiếu">${[["td","Thẩm định kết quả giám sát"],["bt","Đối chiếu Biểu thống kê"]].map(([m,t])=>`<button type="button" role="tab" data-kgs-td="${m}" aria-selected="${m===k}" class="${m===k?"on":""}">${t}</button>`).join("")}</div>`:"";
  /* Dữ liệu phiếu theo dõi dùng chung cho Bảng theo dõi */
  window.__tdnDuLieu=()=>st.raw?{C,TEN,Q,tenChu,nhomCua,TC,CQ,CQTM:(st.raw.co_quan_tm||[]).map(u=>({ma:u.ma,ten:u.ten})),NAY,LV,LVB,CQ_BH}:null;
  window.taiLaiTheoDoi=()=>load(true);
  window.tdnThem=()=>{st.trang="tq";st.p=moiPhieu();st.xoa=null;if(HT==="theo-doi")ve();else switchPage("theo-doi");veBen();scrollTo({top:0});};
  window.tdnSua=id=>{const c=C.find(x=>x.id===String(id));if(!c)return;st.trang="tq";st.p=moiPhieu(c);if(HT==="theo-doi")ve();else switchPage("theo-doi");veBen();scrollTo({top:0});};
  window.kgsDatLoc=k=>{st.k=k||"";st.ct="";veBen();};

  /* ---------- Tổng quan ---------- */
  function tang(a,b){const d=a-b;if(!d)return '<span class="tdn-tang deu">Bằng năm trước</span>';const p=b?Math.round(d/b*100):100;return `<span class="tdn-tang${d<0?" giam":""}">${d>0?"+":""}${p}% so với ${NAY-1}</span>`;}
  const muiTen=(a,b)=>a>b?`<span class="up">↑ ${a-b}</span>`:a<b?`<span class="dn">↓ ${b-a}</span>`:'<span class="eq">·</span>';
  const chiTiet=tr=>`<button class="tdn-nut nho" data-trang="${tr}">Chi tiết</button>`;
  function duongBD(vals,nhanX,donVi="cuộc",w=320,h=120){
    const max=Math.max(1,...vals),n=vals.length,x=i=>n===1?w/2:10+i*(w-20)/(n-1),y=v=>h-22-v/max*(h-40);
    const pts=vals.map((v,i)=>`${x(i)},${y(v)}`).join(" ");let len=0;for(let i=1;i<n;i++)len+=Math.hypot(x(i)-x(i-1),y(vals[i])-y(vals[i-1]));
    const gid="tdnG"+Math.random().toString(36).slice(2,7),bw=donVi==="cuộc"?52:74;
    return `<svg class="tdn-bd" viewBox="0 0 ${w} ${h}" style="--l:${Math.ceil(len)}"><defs><linearGradient id="${gid}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#2E90FA" stop-opacity=".28"/><stop offset="1" stop-color="#2E90FA" stop-opacity="0"/></linearGradient></defs>`+
      [0.5,1].map(f=>`<line x1="0" x2="${w}" y1="${y(max*f)}" y2="${y(max*f)}" stroke="#EEF1F5"/>`).join("")+
      `<polygon class="vung" points="${x(0)},${h-22} ${pts} ${x(n-1)},${h-22}" fill="url(#${gid})"/><polyline class="duongve" points="${pts}"/>`+
      vals.map((v,i)=>`<g class="dg"><circle class="diem" cx="${x(i)}" cy="${y(v)}" r="3.5"/><text x="${x(i)}" y="${h-6}" text-anchor="middle">${nhanX[i]}</text><g class="nhan-d"><rect x="${x(i)-bw/2}" y="${y(v)-28}" width="${bw}" height="19" rx="3"/><text x="${x(i)}" y="${y(v)-15}" text-anchor="middle">${v} ${donVi}</text></g></g>`).join("")+"</svg>";
  }
  function nhenBD(a,b,nhanT){
    const S=320,c=S/2,r=92,n=nhanT.length,max=Math.max(1,...a,...b),p=(v,i,k=1)=>{const g=-Math.PI/2+i*2*Math.PI/n;return [c+Math.cos(g)*r*k*v/max,c+Math.sin(g)*r*k*v/max];};
    const vong=(k,j)=>`<polygon points="${nhanT.map((_,i)=>p(max,i,k).join(",")).join(" ")}" fill="${j%2?"#F8FAFC":"#FFFFFF"}" stroke="#D0D5DD" stroke-width="1"/>`;
    const da=(vs,m,d)=>`<polygon class="vg" points="${vs.map((v,i)=>p(v,i).join(",")).join(" ")}" fill="${m}" fill-opacity=".22" stroke="${m}" stroke-width="2" stroke-linejoin="round" style="animation-delay:${d}ms"/>`+vs.map((v,i)=>`<circle cx="${p(v,i)[0]}" cy="${p(v,i)[1]}" r="3.5" fill="#fff" stroke="${m}" stroke-width="2"><title>${nhanT[i]}: ${v} cuộc</title></circle>`).join("");
    return `<svg class="tdn-bd nhen" viewBox="0 0 ${S} ${S}">${[1,.75,.5,.25].map(vong).join("")}${nhanT.map((_,i)=>`<line x1="${c}" y1="${c}" x2="${p(max,i)[0]}" y2="${p(max,i)[1]}" stroke="#D0D5DD"/>`).join("")}${da(b,"#98A2B3",100)}${da(a,"#2E90FA",300)}${nhanT.map((t,i)=>{const [x,y]=p(max,i,1.24);return `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="middle">${t}</text>`;}).join("")}</svg>`;
  }
  function veTongQuan(){
    const ds=xem().filter(tuDau),[a]=namDL(),ns=st.tam==="all"?Array.from({length:st.cuoi-a+1},(_,i)=>a+i):cuaSo();
    const theoNam=n=>ds.filter(c=>c.nam===n),nay=theoNam(NAY),truoc=theoNam(NAY-1),nhoms=NHOM.filter(n=>ds.some(c=>c.k===n.k));
    const t1=`<div class="tdn-the hien" style="--i:0"><div class="tdn-dk"><div><small>Số cuộc năm ${NAY}</small><div class="tdn-so">${nay.length}${tang(nay.length,truoc.length)}</div></div><div class="tdn-seg2"><span class="tdn-tu">Từ 01/7/2025</span></div></div>${duongBD(ns.map(n=>theoNam(n).length),ns)}<div class="tdn-ds">${nhoms.map(n=>`<div><i style="background:${n.m}"></i><span>${n.ngan}</span><b>${nay.filter(c=>c.k===n.k).length}</b>${muiTen(nay.filter(c=>c.k===n.k).length,truoc.filter(c=>c.k===n.k).length)}</div>`).join("")||'<div><span class="tdn-phu">Chưa có cuộc nào.</span></div>'}</div></div>`;
    const L=[["kiem_tra","Kiểm tra","#F79009"],["giam_sat","Giám sát","#36BFFA"],["kiem_soat_tai_san","Tài sản, thu nhập","#7A5AF8"]],tong=Math.max(1,nay.length),pt=L.map(([k])=>Math.round(nay.filter(c=>c.loaiMa===k).length/tong*100));
    const t2=`<div class="tdn-the hien" style="--i:1"><div class="tdn-dk"><div><small>Tỷ lệ kiểm tra năm ${NAY}</small><div class="tdn-so">${pt[0]}%<span class="tdn-tang deu">${nay.filter(c=>c.loaiMa==="kiem_tra").length}/${nay.length} cuộc</span></div></div>${chiTiet("lich")}</div><div class="tdn-ba">${L.map(([k,t,m],i)=>`<div><small>${t}</small><b>${pt[i]}%</b><div class="cot-c"><span style="height:${Math.max(4,pt[i])}%;background:linear-gradient(${m}40,${m}0d);animation-delay:${i*90}ms"></span></div><div class="day" style="background:${m}"></div><small>${nay.filter(c=>c.loaiMa===k).length} cuộc</small></div>`).join("")}</div></div>`;
    const tatCa=nhomDT().flatMap(g=>g[1]),phu=n=>new Set(theoNam(n).flatMap(c=>c.dtMa).filter(m=>tatCa.some(t=>t.ma===m))).size,chuaY=tatCa.filter(canChuY).length,trg=ds.filter(trungND).length;
    const t3=`<div class="tdn-the hien" style="--i:2"><div class="tdn-dk"><div><small>Độ phủ đối tượng năm ${NAY}</small><div class="tdn-so">${Math.round(phu(NAY)/Math.max(1,tatCa.length)*100)}%<span class="tdn-tang deu">${phu(NAY)}/${tatCa.length} đối tượng</span></div></div>${chiTiet("dt")}</div><div class="tdn-ds"><div><i style="background:#2E90FA"></i><span>Được kiểm tra, giám sát năm ${NAY}</span><b>${phu(NAY)}</b>${muiTen(phu(NAY),phu(NAY-1))}</div><div><i style="background:#F5B800"></i><span>Chưa có cuộc trong năm ${NAY-1}, ${NAY}</span><b>${chuaY}</b><span></span></div><div><i style="background:#F04438"></i><span>Cuộc năm ${NAY+1} trùng nội dung</span><b>${trg}</b><span></span></div></div>${duongBD(ns.map(phu),ns,"đối tượng",320,100)}</div>`;
    const tg=Math.max(1,ds.filter(c=>ns.includes(c.nam)).length);
    const t4=`<div class="tdn-the hien" style="--i:3"><div class="tdn-dk"><div><small>Theo chủ thể · năm ${ns[0]} – ${ns[ns.length-1]}</small><div class="tdn-so">${nhoms.length}<span class="tdn-tang deu">chủ thể có cuộc</span></div></div>${chiTiet("lich")}</div><div class="tdn-chong">${nhoms.map((n,i)=>`<span style="flex:${ds.filter(c=>c.k===n.k&&ns.includes(c.nam)).length};background:${n.m};animation-delay:${i*60}ms" title="${esc(n.ten)}"></span>`).join("")}</div><table class="tdn-bang-bd"><thead><tr><th>Chủ thể</th><th>Tỷ lệ</th><th>Số cuộc</th></tr></thead><tbody>${nhoms.map(n=>{const s=ds.filter(c=>c.k===n.k&&ns.includes(c.nam)).length;return `<tr data-k="${n.k}"><td><i style="background:${n.m}"></i>${n.ngan}</td><td>${Math.round(s/tg*100)}%</td><td>${s}</td></tr>`;}).join("")}</tbody></table></div>`;
    const dm=(n,t)=>ds.filter(c=>c.nam===n&&t>=c.tu&&t<=c.den).length,mx=Math.max(1,...ns.flatMap(n=>Array.from({length:12},(_,i)=>dm(n,i+1)))),mau=v=>v?`rgba(46,144,250,${0.2+0.8*v/mx})`:"#F2F4F7";
    const t5=`<div class="tdn-the hien" style="--i:4"><div class="tdn-dk"><div><small>Phân bố theo tháng</small><div class="tdn-so">${ds.filter(c=>ns.includes(c.nam)).length}<span class="tdn-tang deu">cuộc trong khoảng năm</span></div></div>${chiTiet("lich")}</div><div class="tdn-nhiet">${ns.map((n,r)=>`<div class="h"><b>${n}</b>${Array.from({length:12},(_,i)=>{const v=dm(n,i+1);return `<span class="o" style="background:${mau(v)};animation-delay:${(r*12+i)*10}ms" title="Tháng ${i+1}/${n}: ${v} cuộc"></span>`;}).join("")}</div>`).join("")}<div class="h"><span></span>${Array.from({length:12},(_,i)=>`<span class="t">${i+1}</span>`).join("")}</div></div><div class="tdn-mota">Ít <i style="background:#F2F4F7"></i><i style="background:rgba(46,144,250,.4)"></i><i style="background:rgba(46,144,250,.7)"></i><i style="background:#2E90FA"></i> Nhiều</div></div>`;
    const lvk=Object.keys(LV),lv=arr=>lvk.map(k=>arr.filter(c=>c.lvMa===k).length);
    const t6=`<div class="tdn-the hien" style="--i:5"><div class="tdn-dk"><div><small>Lĩnh vực nội dung</small><div class="tdn-so">${new Set(nay.map(c=>c.lvMa).filter(Boolean)).size}<span class="tdn-tang deu">lĩnh vực năm ${NAY}</span></div></div>${chiTiet("nd")}</div><div class="tdn-gn"><span><i style="background:#2E90FA"></i>Năm ${NAY}</span><span><i style="background:#98A2B3"></i>Năm ${NAY-1}</span></div>${nhenBD(lv(nay),lv(truoc),Object.values(LV))}</div>`;
    $("tdnTong").innerHTML=`<div class="tdn-luoi">${t1+t2+t3+t4+t5+t6}</div>`;
  }

  /* ---------- Các trang danh sách ---------- */
  const chuGiai=()=>'<div class="tdn-chu">'+NHOM.filter(n=>xem().some(c=>c.k===n.k)).map(n=>`<span><i style="background:${n.m}"></i>${n.ngan}</span>`).join("")+'<span><i></i>Kiểm tra</span><span><i class="gs"></i>Giám sát</span><span><i class="du"></i>Trong chương trình</span></div>';
  const tieuDeNam=ns=>ns.map(n=>`<th class="${n===NAY?"nay":""}">Năm ${n}${n>NAY?" (chương trình)":""}</th>`).join("");
  function theCuoc(c,coDT){
    const n=NH(c.k);
    return `<div class="m" style="border-left-color:${n.m};color:${n.m}"><div>${nhan(c)}${trungND(c)?'<span class="tdn-nhan tra">Trùng nội dung</span>':""}</div><b>${esc(c.nd)}</b><span>${esc(c.loai)} · ${esc(tenChu(c.chu))} · ${thang(c)}${c.lv?" · "+esc(c.lv):""}</span>`+
      (coDT?`<span>Đối tượng: ${c.dt.map(esc).join("; ")}</span>`:"")+(c.sodv!=null?`<span>Số đảng viên là đối tượng: ${esc(c.sodv)}</span>`:"")+
      (c.uu?`<p><em>Ưu điểm:</em> ${esc(c.uu)}</p>`:"")+(c.han?`<p><em>Hạn chế:</em> ${esc(c.han)}</p>`:"")+(c.kn?`<p><em>Kiến nghị:</em> ${esc(c.kn)}</p>`:"")+
      (c.td==="tra"&&c.yk?`<p><em>Lý do trả lại:</em> ${esc(c.yk)}</p>`:"")+`<button class="tdn-xc" data-xc="${c.id}">Xem chi tiết cuộc</button></div>`;
  }
  const dongTG=(ds,coDT)=>{const ns=[...new Set(ds.map(c=>c.nam))].sort((a,b)=>b-a);return '<div class="tdn-tl">'+ns.map(n=>`<h4>Năm ${n}${n>NAY?" (chương trình)":""}</h4>`+ds.filter(c=>c.nam===n).map(c=>theCuoc(c,coDT)).join("")).join("")+"</div>";};
  function thaoTac(c){
    if(!c.sua)return c.nguon==="chuong_trinh"&&coTrang("chuong-trinh")?`<div class="tdn-hang"><button class="tdn-nut" data-mo-ct="${esc(c.raw?.id||c.id)}">Cập nhật tại Chương trình năm</button></div>`:"";
    if(st.xoa===c.id)return `<div class="tdn-canh">Xóa cuộc này khỏi hệ thống? Lịch sử thay đổi vẫn được giữ.</div><div class="tdn-hang"><button class="tdn-nut nguy" data-xoa-ok="${c.id}">Xác nhận xóa</button><button class="tdn-nut" data-xoa-huy>Không xóa</button></div>`;
    return `<div class="tdn-hang"><button class="tdn-nut" data-sua="${c.id}">Sửa</button><span class="tdn-gian"></span><button class="tdn-nut nho nguy-v" data-xoa="${c.id}">Xóa</button></div>`;
  }
  function datBen(html){if(st.cuoc!=null){const cc=C.find(x=>x.id===st.cuoc);if(cc)html=chiTietCuoc(cc);}const b=$("tdnPhai"),k=[st.trang,html.length,st.chon,st.cuoc,st.xoa,C.length,st.k,st.ct,st.dtN,st.cuoi].join("|");if(b.dataset.sig===k)return;b.dataset.sig=k;b.innerHTML=(html?`<div class="tdn-ben chon loe">${html}</div>`:"")+tomTat();}
  function donut(parts,tong){const R=38,C2=2*Math.PI*R;let off=0;return `<svg viewBox="0 0 100 100" class="tdn-donut"><circle cx="50" cy="50" r="${R}" fill="none" stroke="#EEF1F5" stroke-width="12"/>`+parts.map(([v,m])=>{const l=v/Math.max(1,tong)*C2;const s=`<circle cx="50" cy="50" r="${R}" fill="none" stroke="${m}" stroke-width="12" stroke-dasharray="${Math.max(0,l-1.5)} ${C2}" stroke-dashoffset="${-off}" transform="rotate(-90 50 50)"/>`;off+=l;return s;}).join("")+`<text x="50" y="47" text-anchor="middle" class="dn1">${tong}</text><text x="50" y="62" text-anchor="middle" class="dn2">cuộc</text></svg>`;}
  function tomTat(){
    const ns=cuaSo(),ds=xem(),trong=ds.filter(c=>ns.includes(c.nam)),max=Math.max(1,...ns.map(n=>ds.filter(c=>c.nam===n).length));
    const t1=`<div class="tdn-ben"><div class="tdn-dk"><div><small>Số cuộc theo năm</small><div class="tdn-so">${trong.length}<span class="tdn-tang deu">${ns[0]} – ${ns[ns.length-1]}</span></div></div></div>`+ns.map((n,j)=>{const x=ds.filter(c=>c.nam===n);return `<div class="tdn-v2"><b>${n}</b><div class="tdn-chong">${NHOM.map(g=>{const s=x.filter(c=>c.k===g.k).length;return s?`<span style="flex:${s};background:${g.m};animation-delay:${j*60}ms"></span>`:"";}).join("")}<span style="flex:${max-x.length};background:transparent"></span></div><span>${x.length}</span></div>`;}).join("")+"</div>";
    const nh=NHOM.filter(n=>trong.some(c=>c.k===n.k));
    const t2=nh.length?`<div class="tdn-ben"><div class="tdn-dk"><div><small>Theo chủ thể</small></div></div><div class="tdn-dnk">${donut(nh.map(n=>[trong.filter(c=>c.k===n.k).length,n.m]),trong.length)}<div class="tdn-ds">${nh.map(n=>`<div class="g3"><i style="background:${n.m}"></i><span>${n.ngan}</span><b>${trong.filter(c=>c.k===n.k).length}</b></div>`).join("")}</div></div></div>`:"";
    let t3="";
    if(st.trang==="dt"){const ls=nhomDT().flatMap(g=>g[1]).filter(canChuY);t3=`<div class="tdn-ben"><div class="tdn-dk"><div><small>Đối tượng cần chú ý</small><div class="tdn-so">${ls.length}<span class="tdn-tang giam">chưa có cuộc ${NAY-1}, ${NAY}</span></div></div></div><div class="tdn-dsd">${ls.slice(0,7).map(t=>`<button data-t2="${esc(t.ma)}"><i></i>${esc(t.ten)}</button>`).join("")}</div>${ls.length>7&&!st.chuY?`<button class="tdn-nut nho" data-chiy>Xem đủ ${ls.length} đối tượng</button>`:""}</div>`;}
    else if(st.trang==="nd"){const v=Object.entries(LV).map(([k,l])=>[l,trong.filter(c=>c.lvMa===k).length]).sort((a,b)=>b[1]-a[1]),mx=Math.max(1,...v.map(x=>x[1]));t3=`<div class="tdn-ben"><div class="tdn-dk"><div><small>Theo lĩnh vực</small></div></div>${v.map(([l,s],i)=>`<div class="tdn-v3"><span>${l}</span><div><i style="width:${s/mx*100}%;animation-delay:${i*60}ms"></i></div><b>${s}</b></div>`).join("")}</div>`;}
    else if(st.trang==="lich"){const sap=ds.filter(c=>c.nam===NAY+1).sort((a,b)=>a.tu-b.tu);t3=`<div class="tdn-ben"><div class="tdn-dk"><div><small>Chương trình năm ${NAY+1}</small><div class="tdn-so">${sap.length}<span class="tdn-tang deu">cuộc</span></div></div></div><div class="tdn-sap">${sap.slice(0,6).map(c=>`<button data-c="${c.id}" class="sap-d"><span class="th">Tháng<b>${c.tu}</b></span><span><b>${esc(c.loai)} · ${esc(nganChu(c.chu))}</b><small>${esc(c.nd)}</small></span></button>`).join("")||'<div class="tdn-phu">Chưa có cuộc trong chương trình.</div>'}</div></div>`;}
    else if(st.trang==="td"){const d=C.filter(c=>c.k==="dt"&&c.nam<=NAY),s=[["Đạt",d.filter(c=>c.td==="dat").length,"#12B76A"],["Chờ thẩm định",d.filter(c=>!c.td||c.td==="cho").length,"#F79009"],["Trả lại",d.filter(c=>c.td==="tra").length,"#F04438"]];t3=`<div class="tdn-ben"><div class="tdn-dk"><div><small>Tình trạng thẩm định</small></div></div><div class="tdn-dnk">${donut(s.map(x=>[x[1],x[2]]),d.length)}<div class="tdn-ds">${s.map(x=>`<div class="g3"><i style="background:${x[2]}"></i><span>${x[0]}</span><b>${x[1]}</b></div>`).join("")}</div></div></div>`;}
    return t1+t2+t3;
  }
  const veDong='<button class="tdn-nut" data-dong>Về tóm tắt</button>';
  const ngayVN=v=>{const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(v||"");return m?`${m[3]}/${m[2]}/${m[1]}`:"";};
  const OK='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  function chiTietCuoc(c,them=""){
    const n=NH(c.k),r=c.raw||{},ct=c.nguon==="chuong_trinh",coKQ=c.nam<=NAY||!!r.so_tb;
    const o=(t,v)=>`<div><dt>${t}</dt><dd class="${v?"":"chua"}">${v?esc(v):"Chưa có"}</dd></div>`;
    let h=`<div class="tdn-ctd"><span class="tdn-nhan" style="background:${n.m}1f;color:${n.m}">${esc(tenChu(c.chu))}</span><span class="tdn-nhan ct">${esc(c.loai)}</span>${nhan(c)}${trungND(c)?'<span class="tdn-nhan tra">Trùng nội dung</span>':""}</div><h3 class="tdn-ctt">${esc(c.nd)}</h3>`;
    if(ct){const b=r.so_tb?3:r.so_qd?2:1;h+=`<ol class="tdn-td4">${["Lập kế hoạch","Quyết định","Thông báo kết luận"].map((t,i)=>`<li class="${i<b?"xong":i===b?"dang":""}"><i>${i<b?OK:i+1}</i><span>${t}</span></li>`).join("")}</ol>`;}
    h+='<dl class="tdn-cto">'+o("Thời gian",`Năm ${c.nam}, ${thang(c)}`)+(c.lv?o("Lĩnh vực",c.lv):"")+o("Đối tượng",c.dt.length+(n.dang?" tổ chức đảng":" cơ quan, đơn vị"))+(n.dang?o("Đảng viên là đối tượng",c.sodv!=null?c.sodv+" đảng viên":""):"")+
      (ct?o("Chỉ đạo",r.chi_dao)+o("Tham mưu",r.tham_muu)+o("Quyết định",r.so_qd?`Số ${r.so_qd}${r.ngay_qd?" ngày "+ngayVN(r.ngay_qd):""}`:"")+o("Thông báo kết luận",r.so_tb?`Số ${r.so_tb}${r.ngay_tb?" ngày "+ngayVN(r.ngay_tb):""}`:""):"")+"</dl>";
    h+=`<div class="tdn-ctk"><h4>Đối tượng</h4><div class="tdn-chips">${c.dt.map(t=>`<span>${esc(t)}</span>`).join("")}</div></div>`;
    const kq=(cls,t,v)=>`<div class="${cls}"><b>${t}</b><p class="${v?"":"chua"}">${v?esc(v):"Chưa cập nhật"}</p></div>`;
    h+='<div class="tdn-ctk"><h4>Kết quả</h4>'+(coKQ?`<div class="tdn-kq">${kq("u","Ưu điểm",c.uu)}${kq("h","Hạn chế",c.han)}${kq("k","Kiến nghị",c.kn)}</div>`:'<p class="tdn-phu">Chưa có thông báo kết luận.</p>')+"</div>";
    if(c.td==="tra"&&c.yk)h+=`<div class="tdn-canh">Lý do trả lại: ${esc(c.yk)}</div>`;
    return h+them+thaoTac(c)+(st.cuoc!=null?'<div class="tdn-hang"><button class="tdn-nut" data-qlai>Quay lại</button></div>':veDong);
  }
  function vLich(){
    const ds=xem(),co=cuaSo().filter(n=>ds.some(c=>c.nam===n)),ns=co.length?co:[NAY],cu=$("tdnLichCuon")?.scrollLeft;dem=0;
    $("tdnChinh").innerHTML=`<div class="tdn-dkk"><h2>Lịch kiểm tra, giám sát qua các năm</h2>${chuGiai()}</div><div class="tdn-lich${ns.length<=4?" vua":""}" id="tdnLichCuon" style="--n:${ns.length}">`+ns.map(n=>{
      const x=ds.filter(c=>c.nam===n).sort((a,b)=>a.tu-b.tu),tr=x.filter(trungND);
      return `<section class="cot${n===NAY?" nay":""}"><h3>Năm ${n}</h3>${n>NAY?'<em class="tdn-ct-chip">Chương trình năm</em>':""}<div class="tom">${x.length} cuộc · ${new Set(x.flatMap(c=>c.dtMa)).size} đối tượng</div>`+(tr.length?`<div class="tdn-canh">Trùng nội dung tại ${new Set(tr.flatMap(c=>c.dtMa)).size} đối tượng</div>`:"")+
        (x.length?x.map(c=>{const g=NH(c.k);return `<button class="tdn-thc${c.loaiMa==="kiem_tra"&&g.dang?" kt-"+c.k:""}${st.chon==="c"+c.id?" on":""}" data-c="${c.id}" style="border-left-color:${g.m};--i:${Math.min(dem++,12)}"><b>${esc(c.nd)}</b><span>${esc(c.loai)} · ${esc(nganChu(c.chu))} · ${thang(c)} · ${c.dt.length} đối tượng</span><span>${nhan(c)}${trungND(c)?'<span class="tdn-nhan tra">Trùng nội dung</span>':""}</span></button>`;}).join(""):'<div class="rong">Chưa có cuộc nào.</div>')+"</section>";
    }).join("")+"</div>";
    const el=$("tdnLichCuon");el.scrollLeft=cu==null?el.scrollWidth:cu;
    const c=st.chon&&C.find(x=>"c"+x.id===st.chon);datBen(c?chiTietCuoc(c):"");
  }
  function vDT(){
    const ns=cuaSo(),ds=xem(),q=fold(st.q);dem=0;
    let h=`<div class="tdn-dkk"><h2>Đối tượng được kiểm tra, giám sát</h2><input class="tdn-tim" id="tdnTim" type="search" placeholder="Tìm đối tượng" value="${esc(st.q)}" aria-label="Tìm đối tượng"><label class="tdn-hang tdn-phu"><input type="checkbox" id="tdnChuY"${st.chuY?" checked":""}> Chỉ đối tượng cần chú ý</label></div>${chuGiai()}<div class="tdn-cuon"><table class="tdn-bang"><thead><tr><th>Đối tượng</th>${tieuDeNam(ns)}<th>Lần gần nhất</th></tr></thead><tbody>`;
    for(const [ten,ls] of nhomDT()){
      const rows=ls.filter(t=>(!q||fold(t.ten).includes(q))&&(!st.chuY||canChuY(t))).map(t=>{
        const cc=ds.filter(c=>c.dtMa.includes(t.ma)),da=C.filter(c=>c.dtMa.includes(t.ma)&&c.nam<=NAY),gan=da.length?Math.max(...da.map(c=>c.nam)):"";
        return `<tr class="d${canChuY(t)?" lau":""}${st.chon===t.ma?" on":""}${st.moi&&st.moi.includes(t.ma)?" moi":""}" data-t="${esc(t.ma)}" tabindex="0" ${vao()}><td class="ten">${esc(t.ten)}</td>`+ns.map(n=>{const x=cc.filter(c=>c.nam===n);return `<td class="o${x.length>1?" m2":x.length?" m1":""}">${x.length?x.map(dau).join(""):'<i class="cham"></i>'}</td>`;}).join("")+`<td class="gan">${gan?"Năm "+gan:"Chưa có"}</td></tr>`;
      });
      if(rows.length)h+=`<tr class="nhom"><td colspan="${ns.length+2}">${ten}<small>${rows.length} đối tượng</small></td></tr>`+rows.join("");
    }
    $("tdnChinh").innerHTML=h+"</tbody></table></div>";
    const t=st.chon&&TEN[st.chon]?st.chon:null,cc=t?ds.filter(c=>c.dtMa.includes(t)):[];
    datBen(t?`<h3>${esc(TEN[t])}</h3><div class="tdn-phu">${cc.length} cuộc qua các năm</div>`+(cc.length?dongTG(cc):"<p>Chưa được kiểm tra, giám sát.</p>")+veDong:"");
  }
  function vND(){
    const ns=cuaSo(),ds=xem(),nds=[...new Set(ds.map(c=>c.nd))];dem=0;
    $("tdnChinh").innerHTML=`<div class="tdn-dkk"><h2>Nội dung đã kiểm tra, giám sát</h2>${chuGiai()}</div><div class="tdn-cuon"><table class="tdn-bang"><thead><tr><th>Nội dung (văn bản căn cứ)</th>${tieuDeNam(ns)}</tr></thead><tbody>`+
      (nds.map((nd,i)=>`<tr class="d${st.chon==="n"+i?" on":""}" data-t="n${i}" tabindex="0" ${vao()}><td class="ten">${esc(nd)}</td>`+ns.map(n=>{const x=ds.filter(c=>c.nd===nd&&c.nam===n);return `<td class="o${x.length?" m1":""}">${x.length?x.map(dau).join("")+`<div class="gan">${new Set(x.flatMap(c=>c.dtMa)).size} đối tượng</div>`:'<i class="cham"></i>'}</td>`;}).join("")+"</tr>").join("")||`<tr><td colspan="${ns.length+1}" class="rong">Chưa có cuộc nào.</td></tr>`)+"</tbody></table></div>";
    const i=st.chon&&st.chon[0]==="n"?+st.chon.slice(1):-1,nd=nds[i];
    datBen(nd?`<h3>${esc(nd)}</h3>`+dongTG(ds.filter(c=>c.nd===nd),true)+veDong:"");
  }
  function vTD(){
    const ds=C.filter(c=>c.k==="dt"&&c.nam<=NAY);dem=0;
    $("tdnChinh").innerHTML=`${window.kgsThanhTD("td")}<div class="tdn-dkk"><h2>Kết quả giám sát chính quyền của các đoàn thể</h2></div><div class="tdn-cuon"><table class="tdn-bang"><thead><tr><th>Cuộc giám sát</th><th>Đối tượng</th><th>Thẩm định của Mặt trận</th></tr></thead><tbody>`+
      (ds.map(c=>`<tr class="d${st.chon==="c"+c.id?" on":""}" data-t="c${c.id}" tabindex="0" ${vao()}><td class="ten">${esc(tenChu(c.chu))}<div class="gan l">Năm ${c.nam} · ${esc(c.nd)}</div></td><td>${c.dt.map(esc).join("; ")}</td><td class="o">${nhan(c)}</td></tr>`).join("")||'<tr><td colspan="3" class="rong">Chưa có cuộc giám sát của đoàn thể.</td></tr>')+"</tbody></table></div>";
    const c=ds.find(x=>"c"+x.id===st.chon);
    datBen(!c?"":chiTietCuoc(c,((c.td==="cho"||!c.td)?(Q.tham_dinh?`<label for="tdnYk" class="tdn-phu b">Ý kiến thẩm định của Mặt trận</label><textarea class="tdn-yk" id="tdnYk" rows="3"></textarea><p class="tdn-loi" id="tdnYkLoi" role="alert"></p><div class="tdn-hang"><button class="tdn-nut chinh" data-td="dat">Đạt</button><button class="tdn-nut" data-td="tra">Trả lại</button></div>`:'<div class="tdn-phu">Đang chờ Ủy ban Mặt trận Tổ quốc Việt Nam phường thẩm định.</div>'):"")));
  }

  /* ---------- Phiếu nhập từng cuộc ---------- */
  const moiPhieu=c=>{const r=c?.raw||{},ng=r.ngay_vb?String(r.ngay_vb).split("-").reverse().join("/"):"";
    return {buoc:1,id:c?.id||"",nam:c?String(c.nam):String(NAY),chu:c?.chu||(Q.nhap.includes(st.ct)?st.ct:"")||Q.nhap.find(ch=>st.k&&nhomCua(ch)===st.k)||Q.nhap[0]||"",loai:c?.loaiMa||"",lv:c?.lvMa||"",coVB:c?!!r.so_vb:true,lvb:r.loai_vb||"",so:r.so_vb||"",ngay:ng,cq:r.co_quan_vb||"",trich:r.trich_yeu||"",ndTu:c&&!r.so_vb?c.nd:"",dt:c?[...c.dtMa]:[],tu:c?String(c.tu):"",den:c?String(c.den):"",sodv:c?.sodv!=null?String(c.sodv):"",uu:c?.uu||"",han:c?.han||"",kn:c?.kn||"",loi:{}};};
  const nhomP=()=>st.p.chu?NH(nhomCua(st.p.chu)):null;
  const loaiP=()=>{const n=nhomP();if(!n)return [];return n.dang?(st.p.chu==="uy_ban_kiem_tra"?["kiem_tra","giam_sat","kiem_soat_tai_san"]:["kiem_tra","giam_sat"]):["giam_sat"];};
  const chuanNgay=v=>{const m=/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(String(v||"").trim());if(!m)return String(v||"").trim();const d=+m[1],t=+m[2];return `${d<10?"0"+d:d}/${t<3?"0"+t:t}/${m[3]}`;};
  const ngayIso=v=>{const m=/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(String(v||"").trim());return m?`${m[3]}-${m[2].padStart(2,"0")}-${m[1].padStart(2,"0")}`:"";};
  const ndP=()=>{const p=st.p;if(!p.coVB)return p.ndTu.trim();if(!p.lvb&&!p.so)return "";const tr=p.trich.trim();return `${p.lvb} số ${p.so.trim()}${p.ngay?" ngày "+chuanNgay(p.ngay):""}${p.cq?" của "+p.cq:""}${tr?" "+(/^về /i.test(tr)?tr:"về "+tr):""}`;};
  const daLam=()=>+st.p.nam&&+st.p.nam<=NAY;
  const o=(id,nh,bb,html)=>`<label class="tdn-on${st.p.loi[id]?" sai":""}" id="tdnO-${id}"><span>${nh}${bb?' <b>*</b>':""}</span>${html}<span class="tdn-loi" role="alert">${esc(st.p.loi[id]||"")}</span></label>`;
  const sel=(id,ls,v,rong,khoa)=>`<select id="tdnP-${id}"${khoa?" disabled":""}><option value="">${rong}</option>${ls.map(x=>{const [val,t]=Array.isArray(x)?x:[x,x];return `<option value="${esc(val)}"${val==v?" selected":""}>${esc(t)}</option>`;}).join("")}</select>`;
  const inp=(id,v,ph="",them="")=>`<input id="tdnP-${id}" type="text" value="${esc(v)}" placeholder="${esc(ph)}" ${them}>`;
  const veBuoc=()=>{const b=st.p.buoc;return `<div class="tdn-buoc"><span class="${b===1?"on":"xong"}"><i>${b===1?"1":"✓"}</i>Nhập phiếu</span><hr><span class="${b===2?"on":""}"><i>2</i>Xác nhận nội dung</span></div>`;};
  function veDS(){
    const n=nhomP(),el=$("tdnDsDt");if(!el)return;
    if(!n){el.innerHTML='<div class="tdn-phu">Chọn chủ thể trước để hiện danh sách đối tượng.</div>';$("tdnTdDt").textContent="Đối tượng";return;}
    const ls=n.dang?TC:CQ,q=fold($("tdnP-timdt")?.value||"");
    el.innerHTML=ls.filter(t=>!q||fold(t.ten).includes(q)).map(t=>`<label><input type="checkbox" value="${esc(t.ma)}"${st.p.dt.includes(t.ma)?" checked":""}>${esc(t.ten)}</label>`).join("");
    $("tdnDaChon").innerHTML=st.p.dt.map(m=>`<button type="button" data-bo="${esc(m)}">${esc(TEN[m]||m)} ✕</button>`).join("");
    $("tdnTdDt").textContent=n.dang?"Tổ chức đảng là đối tượng":"Cơ quan, đơn vị chính quyền là đối tượng";
  }
  function capNhatXem(){
    const p=st.p,d=(k,v)=>`<dt>${k}</dt><dd class="${v?"":"trong"}">${v?esc(v):"Chưa nhập"}</dd>`;
    $("tdnXem").innerHTML=`<h3>Xem trước</h3><dl>${d("Năm",p.nam)}${d("Chủ thể",p.chu?tenChu(p.chu):"")}${d("Loại cuộc",LOAI[p.loai]||"")}${d("Lĩnh vực",LV[p.lv]||"")}${d("Nội dung",ndP())}${d("Đối tượng",p.dt.length?p.dt.length+" đối tượng":"")}${d("Thời gian",p.tu?"Tháng "+p.tu+(p.den&&p.den!=p.tu?"–"+p.den:"")+(p.nam?"/"+p.nam:""):"")}</dl>`;
    $("tdnKetQua").hidden=!daLam();
  }
  function vePhieu(){
    const p=st.p;if(p.buoc===2){veXacNhan();return;}
    const chuOpt=Q.nhap.map(ch=>[ch,tenChu(ch)]);
    $("tdnPhieu").innerHTML=veBuoc()+`<div class="tdn-p2"><form class="tdn-khoi hien" id="tdnForm" novalidate>
     <fieldset><legend>${p.id?"Sửa cuộc kiểm tra, giám sát":"Thông tin cuộc"}</legend><div class="tdn-lo">
      ${o("nam","Năm",1,inp("nam",p.nam,"Ví dụ: "+(NAY-1),'inputmode="numeric" maxlength="4"'))}
      ${o("chu","Chủ thể",1,sel("chu",chuOpt,p.chu,"Chọn chủ thể",chuOpt.length===1))}
      ${o("loai","Loại cuộc",1,sel("loai",loaiP().map(k=>[k,LOAI[k]]),p.loai,"Chọn loại cuộc"))}
      ${o("lv","Lĩnh vực",1,sel("lv",Object.entries(LV),p.lv,"Chọn lĩnh vực"))}
      ${o("tu","Từ tháng",1,inp("tu",p.tu,"1–12",'inputmode="numeric" maxlength="2"'))}
      ${o("den","Đến tháng",1,inp("den",p.den,"1–12",'inputmode="numeric" maxlength="2"'))}
     </div></fieldset>
     <fieldset class="tdn-no"><legend>Nội dung kiểm tra, giám sát</legend>
      <label class="tdn-hop"><input type="checkbox" id="tdnP-coVB"${p.coVB?" checked":""}> Theo văn bản căn cứ (nghị quyết, chỉ thị, chương trình hành động, kế hoạch…)</label>
      <div class="tdn-lo" id="tdnKhVB"${p.coVB?"":" hidden"}>
       ${o("lvb","Loại văn bản",1,sel("lvb",LVB,p.lvb,"Chọn loại văn bản"))}
       ${o("so","Số và ký hiệu",1,inp("so",p.so,"Ví dụ: 71-NQ/TW"))}
       ${o("ngay","Ngày ban hành",1,inp("ngay",p.ngay,"dd/mm/yyyy",'inputmode="numeric" maxlength="10"'))}
       ${o("cq","Cơ quan ban hành",1,sel("cq",CQ_BH,p.cq,"Chọn cơ quan ban hành"))}
      </div>
      <div id="tdnKhTrich"${p.coVB?"":" hidden"}>${o("trich","Trích yếu",1,inp("trich",p.trich,"Ví dụ: về đột phá phát triển giáo dục và đào tạo"))}</div>
      <div id="tdnKhTu"${p.coVB?" hidden":""}>${o("ndTu","Nội dung",1,`<textarea id="tdnP-ndTu" rows="2">${esc(p.ndTu)}</textarea>`)}</div>
     </fieldset>
     <fieldset class="tdn-no"><legend id="tdnTdDt">Đối tượng</legend>
      <input class="tdn-tim" id="tdnP-timdt" type="search" placeholder="Tìm trong danh sách" aria-label="Tìm đối tượng" style="width:100%">
      <div class="tdn-dsdt" id="tdnDsDt"></div><div class="tdn-dachon" id="tdnDaChon"></div><span class="tdn-loi" id="tdnLoiDt" role="alert">${esc(p.loi.dt||"")}</span>
      <div class="tdn-lo">${o("sodv","Số đảng viên là đối tượng",0,inp("sodv",p.sodv,"Chỉ ghi số lượng",'inputmode="numeric"'))}</div>
     </fieldset>
     <fieldset class="tdn-no" id="tdnKetQua" hidden><legend>Kết quả (cuộc đã thực hiện)</legend>
      ${o("uu","Ưu điểm",0,`<textarea id="tdnP-uu" rows="3">${esc(p.uu)}</textarea>`)}
      ${o("han","Hạn chế",0,`<textarea id="tdnP-han" rows="3">${esc(p.han)}</textarea>`)}
      ${o("kn","Kiến nghị",0,`<textarea id="tdnP-kn" rows="2">${esc(p.kn)}</textarea>`)}
     </fieldset>
     <div class="tdn-hang tdn-no"><button class="tdn-nut chinh" type="submit">Tiếp tục: xác nhận nội dung</button><button class="tdn-nut" type="button" data-huy>Hủy</button></div>
     </form><aside class="tdn-xem hien" id="tdnXem" style="--i:1"></aside></div>`;
    veDS();capNhatXem();
  }
  function kiem(){
    const p=st.p,L={},ngayOk=s=>{const m=/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s.trim());if(!m)return false;const d=new Date(+m[3],+m[2]-1,+m[1]);return d.getDate()==+m[1]&&d.getMonth()==+m[2]-1;};
    if(!(+p.nam>=2000&&+p.nam<=NAY+5))L.nam=`Nhập năm từ 2000 đến ${NAY+5}.`;
    else if(["ban_thuong_vu","uy_ban_kiem_tra"].includes(p.chu)&&+p.nam>NAY)L.nam="Chương trình năm sau của Ban Thường vụ, Ủy ban Kiểm tra nhập tại trang Chương trình kiểm tra, giám sát.";
    if(!p.chu)L.chu="Chọn chủ thể.";if(!p.loai)L.loai="Chọn loại cuộc.";if(!p.lv)L.lv="Chọn lĩnh vực.";
    if(!(+p.tu>=1&&+p.tu<=12))L.tu="Tháng từ 1 đến 12.";
    if(!(+p.den>=1&&+p.den<=12))L.den="Tháng từ 1 đến 12.";else if(+p.tu>+p.den)L.den="Đến tháng không được nhỏ hơn từ tháng.";
    if(p.coVB){if(!p.lvb)L.lvb="Chọn loại văn bản.";if(!/\d+-.+\/.+/.test(p.so.trim()))L.so="Ghi đúng dạng số và ký hiệu, ví dụ 71-NQ/TW.";if(!ngayOk(p.ngay))L.ngay="Ghi ngày dạng dd/mm/yyyy.";if(!p.cq)L.cq="Chọn cơ quan ban hành.";if(p.trich.trim().length<6)L.trich="Ghi trích yếu của văn bản.";}
    else if(p.ndTu.trim().length<6)L.ndTu="Ghi nội dung kiểm tra, giám sát.";
    if(!p.dt.length)L.dt="Chọn ít nhất một đối tượng.";
    if(p.sodv!==""&&!/^\d+$/.test(p.sodv))L.sodv="Số đảng viên là số không âm.";
    return L;
  }
  function veXacNhan(){
    const p=st.p,nd=ndP(),nam=+p.nam,tu=+p.tu,den=+p.den;
    const tND=C.filter(c=>c.id!==p.id&&khoa(c.nd)===khoa(nd)&&c.dtMa.some(t=>p.dt.includes(t)));
    const tLich=C.filter(c=>c.id!==p.id&&c.nam===nam&&c.dtMa.some(t=>p.dt.includes(t))&&!(c.den<tu||c.tu>den));
    const dong=(k,v)=>v?`<tr><th>${k}</th><td>${v}</td></tr>`:"",chung=c=>c.dtMa.filter(t=>p.dt.includes(t)).map(m=>esc(TEN[m]||m)).join("; ");
    $("tdnPhieu").innerHTML=veBuoc()+`<div class="tdn-xn hien"><h2>Xác nhận nội dung cuộc ${esc((LOAI[p.loai]||"").toLowerCase())}</h2><table>
      ${dong("Năm",nam+(nam>NAY?" (chương trình)":""))}${dong("Chủ thể",esc(tenChu(p.chu)))}${dong("Loại cuộc",esc(LOAI[p.loai]))}${dong("Lĩnh vực",esc(LV[p.lv]))}${dong("Nội dung",esc(nd))}
      ${dong("Đối tượng",p.dt.map(m=>esc(TEN[m]||m)).join("<br>"))}${dong("Thời gian",`Tháng ${tu}${den!==tu?"–"+den:""}/${nam}`)}${dong("Số đảng viên là đối tượng",esc(p.sodv))}
      ${daLam()?dong("Ưu điểm",esc(p.uu))+dong("Hạn chế",esc(p.han))+dong("Kiến nghị",esc(p.kn)):""}</table>
      ${tND.length?`<div class="tdn-canh"><b>Trùng nội dung:</b> ${tND.map(c=>`năm ${c.nam}, ${esc(tenChu(c.chu))} ${c.nam>NAY?"có cuộc "+esc(c.loai.toLowerCase())+" trong chương trình về":"đã "+esc(c.loai.toLowerCase())} nội dung này tại ${chung(c)}`).join("; ")}.</div>`:""}
      ${tLich.length?`<div class="tdn-canh"><b>Trùng lịch:</b> ${tLich.map(c=>`${esc(tenChu(c.chu))} có cuộc ${thang(c)}/${c.nam} tại ${chung(c)}`).join("; ")}.</div>`:""}
      ${!tND.length&&!tLich.length?'<div class="tdn-ok">Không trùng nội dung, không trùng lịch với các cuộc đã có.</div>':""}
      <p class="tdn-loi" id="tdnLuuLoi" role="alert"></p>
      <div class="tdn-hang"><button class="tdn-nut chinh" data-luu${st.dangLuu?" disabled":""}>${st.dangLuu?"Đang lưu…":"Xác nhận và lưu"}</button><button class="tdn-nut" data-sua-lai>Quay lại sửa</button></div></div>`;
    $("page-theo-doi").scrollIntoView({behavior:"smooth",block:"start"});
  }
  async function luu(){
    const p=st.p;if(st.dangLuu)return;st.dangLuu=true;veXacNhan();
    try{
      const r=await call("tdn_luu",{id:p.id||null,nam:+p.nam,chu_the:p.chu,loai:p.loai,linh_vuc:p.lv,noi_dung:ndP(),loai_vb:p.coVB?p.lvb:"",so_vb:p.coVB?p.so.trim():"",ngay_vb:p.coVB?ngayIso(p.ngay):"",
        co_quan_vb:p.coVB?p.cq:"",trich_yeu:p.coVB?p.trich.trim():"",tu_thang:+p.tu,den_thang:+p.den,doi_tuong:p.dt,so_dang_vien:p.sodv,uu_diem:p.uu,han_che:p.han,kien_nghi:p.kn});
      st.dangLuu=false;st.moi=[...p.dt];const nam=+p.nam;st.p=null;st.trang=NH(nhomCua(p.chu))?"dt":"tq";st.chon=null;st.chuY=false;st.q="";st.raw=null;
      await load(true);const [,b]=namDL();if(!cuaSo().includes(nam)){st.cuoi=Math.min(b,nam+4);ve();}
      toast(p.id?"Đã lưu thay đổi":"Đã thêm cuộc",tenChu(p.chu));document.querySelector("#page-theo-doi tr.moi")?.scrollIntoView({behavior:"smooth",block:"center"});setTimeout(()=>{st.moi=null;},1800);void r;
    }catch(e){st.dangLuu=false;veXacNhan();$("tdnLuuLoi").textContent=loiMay(e);}
  }
  function nhapPhieu(e){
    if(!st.p)return;const id=(e.target.id||"").replace("tdnP-",""),p=st.p;
    if(id==="timdt"){veDS();return;}
    if(e.target.closest("#tdnDsDt")){const v=e.target.value;p.dt=e.target.checked?[...p.dt,v]:p.dt.filter(x=>x!==v);delete p.loi.dt;$("tdnLoiDt").textContent="";veDS();capNhatXem();return;}
    if(id==="coVB"){p.coVB=e.target.checked;$("tdnKhVB").hidden=$("tdnKhTrich").hidden=!p.coVB;$("tdnKhTu").hidden=p.coVB;capNhatXem();return;}
    if(!(id in p))return;p[id]=e.target.value;
    if(p.loi[id]){delete p.loi[id];const l=$("tdnO-"+id);l.classList.remove("sai");l.querySelector(".tdn-loi").textContent="";}
    if(id==="chu"){const ls=loaiP();if(!ls.includes(p.loai))p.loai=ls.length===1?ls[0]:"";$("tdnP-loai").innerHTML='<option value="">Chọn loại cuộc</option>'+ls.map(k=>`<option value="${k}"${k===p.loai?" selected":""}>${LOAI[k]}</option>`).join("");const n=nhomP();p.dt=n?p.dt.filter(m=>(n.dang?TC:CQ).some(t=>t.ma===m)):[];veDS();}
    capNhatXem();
  }

  /* ---------- Khung trang ---------- */
  function khung(page){
    if($("tdnRoot"))return;
    page.innerHTML=`<div class="tdn" id="tdnRoot"><div class="tdn-main">
      <div class="tdn-top"><div class="tdn-gian"><div class="tdn-duong" id="tdnDuong"></div><h2 id="tdnTieuDe">Tổng quan</h2></div>
       <div class="tdn-nam" aria-label="Khoảng năm"><button data-lui aria-label="Lùi một năm">‹</button><span id="tdnKhoang"></span><button data-toi aria-label="Tới một năm">›</button></div>
       <button class="tdn-nut chinh" data-them id="tdnThem"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>Thêm cuộc</button></div>
      <div id="tdnTrangThai"></div><section id="tdnTong"></section>
      <div class="tdn-hai" id="tdnHai" hidden><section class="tdn-khoi" id="tdnChinh"></section><aside class="tdn-phai" id="tdnPhai" aria-live="polite"></aside></div>
      <section class="tdn-phieu" id="tdnPhieu" hidden></section><section id="tdnBang" hidden></section></div></div>`;
    const root=$("tdnRoot");
    root.addEventListener("click",onClick);
    root.addEventListener("keydown",e=>{if(e.key==="Enter"&&e.target.matches("tr.d"))e.target.click();});
    root.addEventListener("change",e=>{if(e.target.id==="tdnChuY"){st.chuY=e.target.checked;ve();}});
    root.addEventListener("input",e=>{if(e.target.id==="tdnTim"){st.q=e.target.value;const pos=e.target.selectionStart;ve();const n=$("tdnTim");n.focus();n.setSelectionRange(pos,pos);return;}nhapPhieu(e);});
    root.addEventListener("submit",e=>{if(e.target.id!=="tdnForm")return;e.preventDefault();const L=kiem();st.p.loi=L;
      if(Object.keys(L).length){vePhieu();const d=root.querySelector(".tdn-on.sai input,.tdn-on.sai select,.tdn-on.sai textarea")||$("tdnP-timdt");d&&d.focus();return;}st.p.buoc=2;vePhieu();});
  }
  function ve(){
    const page=$("page-theo-doi");if(!page)return;khung(page);
    const tt=$("tdnTrangThai");
    if(st.loading&&!st.raw){tt.innerHTML='<div class="tdn-khoi tdn-phu">Đang tải dữ liệu theo dõi kiểm tra, giám sát…</div>';["tdnTong","tdnHai","tdnPhieu"].forEach(id=>$(id).hidden=true);return;}
    if(st.error&&!st.raw){tt.innerHTML=`<div class="tdn-khoi"><p>${esc(st.error)}</p><button class="tdn-nut" data-tai-lai>Tải lại</button></div>`;["tdnTong","tdnHai","tdnPhieu"].forEach(id=>$(id).hidden=true);return;}
    tt.innerHTML="";veBen();
    const ns=cuaSo(),[a,b]=namDL();
    $("tdnKhoang").textContent=`Năm ${ns[0]} – ${ns[ns.length-1]}`;root().querySelector("[data-lui]").disabled=ns[0]<=a;root().querySelector("[data-toi]").disabled=st.cuoi>=b;
    $("tdnDuong").textContent=tenLoc()+(st.dtN?" · "+(st.dtN==="dang"?"Tổ chức đảng":"Cơ quan, đơn vị chính quyền"):"");$("tdnTieuDe").textContent=st.p?(st.p.id?"Sửa cuộc kiểm tra, giám sát":"Thêm cuộc kiểm tra, giám sát"):TD[st.trang];datTieuDe();
    $("tdnThem").hidden=!!st.p||!Q.nhap.length;
    const bang=st.trang==="bang"&&!st.p;
    root().querySelector(".tdn-top").hidden=bang;$("tdnBang").hidden=!bang;
    $("tdnPhieu").hidden=!st.p;$("tdnTong").hidden=!!st.p||st.trang!=="tq";$("tdnHai").hidden=!!st.p||st.trang==="tq"||bang;
    if(bang){datTieuDe();window.btdVe?.($("tdnBang"),st.moiBang);st.moiBang=false;st.lan++;return;}
    if(st.p){vePhieu();st.lan++;return;}
    if(st.trang==="tq")veTongQuan();else ({lich:vLich,dt:vDT,nd:vND,td:vTD})[st.trang]();
    st.lan++;
  }
  const root=()=>$("tdnRoot");
  async function onClick(e){
    const t=e.target;
    if(t.closest("[data-tai-lai]")){load(true);return;}
    if(t.closest("[data-them]")){if(gon()){switchPage("chuong-trinh");return;}st.trang="bang";st.moiBang=true;st.xoa=null;ve();veBen();return;}
    if(t.closest("[data-huy]")){st.p=null;ve();return;}
    if(t.closest("[data-sua-lai]")){st.p.buoc=1;vePhieu();return;}
    if(t.closest("[data-luu]")){luu();return;}
    const bo=t.closest("[data-bo]");if(bo){st.p.dt=st.p.dt.filter(x=>x!==bo.dataset.bo);veDS();capNhatXem();return;}
    const sua=t.closest("[data-sua]");if(sua){const c=C.find(x=>x.id===sua.dataset.sua);if(c){st.p=moiPhieu(c);ve();}return;}
    const xo=t.closest("[data-xoa]");if(xo){st.xoa=xo.dataset.xoa;ve();return;}
    if(t.closest("[data-xoa-huy]")){st.xoa=null;ve();return;}
    const xok=t.closest("[data-xoa-ok]");if(xok){xok.disabled=true;try{await call("tdn_xoa",{id:xok.dataset.xoaOk});st.xoa=null;st.chon=null;toast("Đã xóa cuộc");await load(true);}catch(er){xok.disabled=false;toast("Chưa xóa được",loiMay(er));}return;}
    const tr=t.closest("[data-trang]");if(tr){st.trang=tr.dataset.trang;st.chon=null;st.cuoc=null;st.xoa=null;if(tr.closest(".tdn-the"))st.chuY=tr.dataset.trang==="dt";ve();$("page-theo-doi").scrollIntoView({block:"start"});return;}
        const tm=t.closest("[data-tam]");if(tm){st.tam=tm.dataset.tam;ve();return;}
    if(t.closest("[data-lui]")){st.cuoi--;ve();return;}
    if(t.closest("[data-toi]")){st.cuoi++;ve();return;}
    if(t.closest("[data-dong]")){st.chon=null;st.cuoc=null;st.xoa=null;ve();return;}
    if(t.closest("[data-qlai]")){st.cuoc=null;ve();return;}
    const xc=t.closest("[data-xc]");if(xc){st.cuoc=xc.dataset.xc;ve();$("tdnPhai").scrollIntoView({block:"nearest",behavior:"smooth"});return;}
    const mct=t.closest("[data-mo-ct]");if(mct){window.__ctkgChon=mct.dataset.moCt;switchPage("chuong-trinh");return;}
    if(t.closest("[data-chiy]")){st.chuY=true;ve();return;}
    const td=t.closest("[data-td]");if(td){const c=C.find(x=>"c"+x.id===st.chon);if(!c)return;const yk=($("tdnYk")?.value||"").trim();
      if(td.dataset.td==="tra"&&!yk){$("tdnYkLoi").textContent="Ghi lý do trả lại.";$("tdnYk").focus();return;}
      td.disabled=true;try{await call("tdn_tham_dinh",{id:c.id,ket_qua:td.dataset.td,y_kien:yk});toast(td.dataset.td==="dat"?"Đã thẩm định đạt":"Đã trả lại",tenChu(c.chu));await load(true);}catch(er){td.disabled=false;$("tdnYkLoi").textContent=loiMay(er);}return;}
    const t2=t.closest("[data-t2]");if(t2){st.chon=t2.dataset.t2;ve();$("tdnChinh").querySelector("tr.d.on")?.scrollIntoView({behavior:"smooth",block:"center"});return;}
    const sp=t.closest(".sap-d");if(sp){st.chon="c"+sp.dataset.c;st.cuoc=null;ve();return;}
    const cc=t.closest(".tdn-thc[data-c]");if(cc){const kk="c"+cc.dataset.c;st.chon=st.chon===kk?null:kk;st.cuoc=null;st.xoa=null;ve();return;}
    const r=t.closest("tr.d");if(r){st.chon=st.chon===r.dataset.t?null:r.dataset.t;st.cuoc=null;st.xoa=null;ve();}
  }
  addEventListener("scroll",()=>root()?.querySelector(".tdn-top")?.classList.toggle("cuon",scrollY>4),{passive:true});
  window.loadTheoDoiKtgs=()=>load();
  /* Gắn vào điều hướng chung: nhóm Kiểm tra, giám sát sáng khi mở một trang con; tiêu đề trang theo trang con; tải dữ liệu để có bộ lọc */
  function datTieuDe(){
    const t=$("pageTitle"),s=$("pageSection");if(!NHOM_TRANG.includes(HT))return;
    const ten=HT==="chuong-trinh"?(gon()?"Bảng theo dõi kiểm tra, giám sát năm ":"Chương trình kiểm tra, giám sát năm ")+(window.__ctkgNam||NAY+1):HT==="doi-chieu"?"Đối chiếu Biểu thống kê":st.trang==="bang"&&!st.p?"Bảng theo dõi kiểm tra, giám sát":gon()&&st.trang==="td"&&!st.p?"Thẩm định kết quả giám sát":st.p?(st.p.id?"Cập nhật thông tin cuộc kiểm tra, giám sát":"Thêm cuộc kiểm tra, giám sát"):TIEU_DE[st.trang];
    const muc=(dsTrang().find(x=>x[0]===(HT==="chuong-trinh"?"ct":HT==="doi-chieu"?(gon()?"td":"bt"):st.trang))||["",""])[1];
    if(t)t.textContent=ten;if(s)s.textContent="Kiểm tra, giám sát / "+muc;
  }
  if(typeof switchPage==="function"){
    const truoc=switchPage;
    switchPage=function(page){
      truoc(page);
      const sec=$("page-"+page);
      HT=sec&&!sec.classList.contains("hidden")?page:HT===page?"":HT;
      if(!sec||sec.classList.contains("hidden"))HT=document.querySelector("section.page:not(.hidden)")?.id?.replace(/^page-/,"")||"";
      const trong=NHOM_TRANG.includes(HT),g=document.querySelector('.nav-item[data-nhom="kgs"]');
      if(g){g.classList.toggle("active",trong);g.setAttribute("aria-expanded",String(trong));}
      document.body.classList.toggle("kgs-mo",trong);
      if(trong){datTieuDe();veBen();load();}
    };
  }
  window.kgsDatTieuDe=datTieuDe;
  window.__tdnState=st;
})();
