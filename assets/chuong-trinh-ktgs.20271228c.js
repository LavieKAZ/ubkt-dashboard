// Bảng theo dõi kiểm tra, giám sát năm: một bảng chung cho Ban Thường vụ Đảng ủy, Ủy ban Kiểm tra Đảng ủy, tổ chức đảng trực thuộc (cơ sở),
// Hội đồng nhân dân, Mặt trận Tổ quốc và các đoàn thể. Cột đọc từ trái sang phải: Nội dung, Đối tượng, Thời gian, Tiến độ; dòng xếp theo thời gian.
// Chi tiết mở ngay dưới dòng (không có khung cố định, không có cửa sổ nổi); bấm tên đối tượng thì lọc bảng theo đối tượng, kèm các cuộc những năm trước.
// Phần cơ sở lấy từ kế hoạch năm của tổ chức đảng trực thuộc; phần Hội đồng nhân dân, Mặt trận, đoàn thể lấy từ phiếu theo dõi (public.tdn_xem).
(function chuongTrinhKtgs(){
  /* Năm của Bảng theo dõi: mặc định năm của chương trình (2027); chọn được từ năm 2025 (thống kê từ 01/7/2025) */
  let NAM=2027;
  window.__ctkgNam=NAM;
  const locChu=()=>{const k=typeof window.kgsLocChuThe==="function"?window.kgsLocChuThe():"";return k==="tv"?"ban_thuong_vu":k==="ub"?"uy_ban_kiem_tra":"all";};
  const CHU={ban_thuong_vu:"Ban Thường vụ Đảng ủy",uy_ban_kiem_tra:"Ủy ban Kiểm tra Đảng ủy"};
  const CHU_NGAN={ban_thuong_vu:"Ban Thường vụ",uy_ban_kiem_tra:"Ủy ban Kiểm tra"};
  const LOAI={kiem_tra:"Kiểm tra",giam_sat:"Giám sát",kiem_soat_tai_san:"Kiểm soát tài sản, thu nhập",thuong_xuyen:"Nhiệm vụ thường xuyên"};
  const KHOI=[["dang","Cơ quan Đảng, Hội đồng nhân dân, Mặt trận"],["cq","Khối chính quyền"],["llvt","Lực lượng vũ trang"],["th","Trường học"],["dn","Doanh nghiệp"],["kp","Khu phố"]];
  const MA_HOP_LE={ban_thuong_vu:{kiem_tra:["I_K30","I_KDH"],giam_sat:["I_GSCD"]},
    uy_ban_kiem_tra:{kiem_tra:["II_KNV","II_KTHKL","II_TCD","II_DP","II_KDH"],giam_sat:["II_GSCD"],kiem_soat_tai_san:["II_XMTS"]}};
  const LOAI_DV={kt:"kiem_tra",cd:"giam_sat",tx:"thuong_xuyen"};
  const TEN_DV={kt:"Kiểm tra",cd:"Giám sát chuyên đề",tx:"Giám sát thường xuyên"};
  const KE_HOACH={chua:"Chưa xây dựng",du_thao:"Đang dự thảo",ban_hanh:"Đã ban hành"};
  const state={data:null,loading:false,error:"",tab:"all",loai:"all",thang:0,q:"",dt:"",mo:new Set(),moHet:false,sua:null,che:"ctkg",namP:null};
  /* Gốc vẽ: trang Bảng theo dõi của Ủy ban Kiểm tra, hoặc vùng Bảng theo dõi trong trang theo dõi của tài khoản các khối (chỉ dữ liệu phiếu) */
  let goc=null;const pageEl=()=>goc||$("page-chuong-trinh");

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
  /* Dữ liệu rỗng cho tài khoản các khối: chỉ dùng phiếu theo dõi */
  function duLieuPhieu(){const T=tdn();const nam=state.namP||T?.NAY||new Date().getFullYear();
    return {nam,quyen:{},units:[],byId:{},coQuan:(T?.CQTM||[]).map(u=>({id:u.ma,ten:u.ten,ngan:u.ten})),tmById:{},cuoc:[],han:{},bieu:{},bieuDs:[]};}
  async function load(force){
    if(state.che==="tdn"){state.data=duLieuPhieu();render();return;}
    const page=$("page-chuong-trinh");if(!page)return;goc=null;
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
    const coQuan=(d.co_quan_tm||[]).map(u=>({id:u.id,ten:u.ten,ngan:u.ten}));const tmById=Object.fromEntries(coQuan.map(u=>[u.id,u]));
    const cuoc=(d.cuoc||[]).map(c=>({...c,doi_tuong:(c.doi_tuong||[]).filter(id=>byId[id]),doi_tuong_cq:(c.doi_tuong||[]).filter(id=>tmById[id])}));
    const bieu=Object.fromEntries((d.bieu||[]).map(b=>[b.ma,{...b,ten:fullName(b.ten).replace(/\bUBKT\b/g,"Ủy ban kiểm tra")}]));
    return {nam:d.nam,quyen:d.quyen||{},units,byId,coQuan,tmById,cuoc,han:d.han||{},bieu,bieuDs:(d.bieu||[]).map(b=>b.ma)};
  }

  const tinhTrang=c=>c.so_tb?"Đã có thông báo kết luận":c.so_qd?"Đã có quyết định":"Chưa có quyết định";
  const nopTxt=k=>"tháng "+k.thang+(k.dat?", đã xác nhận":", chờ xác nhận");
  const vn=s=>{const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(s||"");return m?`${m[3]}/${m[2]}/${m[1]}`:"";};
  const ngaySai=s=>/^\s*\d{1,2}\/\d{1,2}\/\d{4}\s*$/.test(s)?"không tồn tại. Đề nghị kiểm tra lại.":"chưa đúng dạng dd/mm/yyyy.";
  const iso=s=>{const m=/^\s*(\d{1,2})\/(\d{1,2})\/(\d{4})\s*$/.exec(s||"");if(!m)return null;const d=new Date(+m[3],m[2]-1,+m[1]);
    return d.getDate()==+m[1]&&d.getMonth()==m[2]-1?`${m[3]}-${String(m[2]).padStart(2,"0")}-${String(m[1]).padStart(2,"0")}`:null;};
  const thang=c=>c.loai==="thuong_xuyen"?"Cả năm":"Tháng "+c.tu_thang+(c.den_thang>c.tu_thang?" đến tháng "+c.den_thang+(c.den_du_kien?" (tháng kết thúc dự kiến)":""):"");

  /* ---------- Nhóm chủ thể (thẻ trên đầu bảng) ---------- */
  const TAB=[["all","Tất cả",""],["tv","Ban Thường vụ Đảng ủy","#B42318"],["ub","Ủy ban Kiểm tra Đảng ủy","#1D4ED8"],["cs","Tổ chức đảng trực thuộc","#0F766E"],
    ["hd","Hội đồng nhân dân","#6D28D9"],["mt","Mặt trận Tổ quốc, đoàn thể","#B45309"],["tm","Cơ quan tham mưu, giúp việc","#0E7490"]];
  const MAU=Object.fromEntries(TAB.map(t=>[t[0],t[2]]));
  const TEN_TAB={tv:"Ban Thường vụ Đảng ủy",ub:"Ủy ban Kiểm tra Đảng ủy",cs:"Tổ chức đảng trực thuộc",hd:"Hội đồng nhân dân phường",mt:"Mặt trận Tổ quốc, các đoàn thể",tm:"Cơ quan tham mưu, giúp việc"};
  const NHOM_TDN={hd:"hd",mt:"mt",dt:"mt",tm:"tm"};
  const tdn=()=>typeof window.__tdnDuLieu==="function"?window.__tdnDuLieu():null;
  const tenDT=id=>{const d=state.data;return d.byId[id]?.ngan||d.tmById[id]?.ngan||fullName(tdn()?.TEN?.[id]||id);};

  /* Mọi dòng của bảng về cùng một dạng: k (nhóm), loai, ten, dt (mã đối tượng) hoặc dtTxt, tu, den, tt (nhãn tiến độ). */
  function dsDong(){
    const d=state.data,ds=[],T=tdn();
    for(const c of d.cuoc){const k=c.chu_the==="ban_thuong_vu"?"tv":"ub";
      ds.push({key:"c:"+c.id,kieu:"c",k,loai:c.loai,ten:c.ten,chu:CHU[c.chu_the],dt:[...c.doi_tuong,...(c.doi_tuong_cq||[])],tu:c.loai==="thuong_xuyen"?0:c.tu_thang,den:c.loai==="thuong_xuyen"?0:c.den_thang,
        tt:c.loai==="thuong_xuyen"?["Thường xuyên","nhat"]:(c.da_khai||[]).some(x=>x.dat)?["Đã khai số liệu","dat"]:c.so_tb?["Đã có thông báo kết luận","dat"]:c.so_qd?["Đã có quyết định","dang"]:["Chưa có quyết định","nhat"],
        tim:[c.ten,c.so_qd,c.so_tb,c.noi_dung].join(" "),c});}
    for(const u of d.units)for(const x of u.tu){
      ds.push({key:"d:"+u.id+":"+x.stt,kieu:"d",k:"cs",loai:x.loaiC,ten:x.noi_dung||TEN_DV[x.loai]||"Nội dung kế hoạch",chu:u.ten,chuNgan:u.ngan,dt:[],dtTxt:x.doi_tuong||"",
        tu:x.loai==="tx"?0:(x.tu||-1),den:x.loai==="tx"?0:(x.den||x.tu||-1),tt:x.daKhai?(x.daKhai.dat?["Đã khai số liệu","dat"]:["Chờ xác nhận số liệu","cho"]):["Trong kế hoạch của đơn vị","nhat"],
        tim:[x.noi_dung,x.doi_tuong,u.ten].join(" "),u,x});}
    if(T)for(const c of T.C){if(c.nguon!=="phieu"||c.nam!==d.nam||!(NHOM_TDN[c.k]||c.k==="tv"||c.k==="ub"))continue;
      const ten=(c.raw?.doan||[]).flatMap(x=>(x.ten||[]).filter(t=>!t.ma).map(t=>t.t));
      ds.push({key:"p:"+c.id,kieu:"p",k:NHOM_TDN[c.k]||c.k,loai:c.loaiMa,ten:c.nd,chu:T.tenChu(c.chu),dt:c.dtMa,dtTen:ten,tu:c.tu,den:c.den,
        tt:ttPhieu(c),tim:[c.nd,T.tenChu(c.chu),ten.join(" ")].join(" "),p:c});}
    return ds;
  }
  /* Tiến độ của cuộc theo phiếu: thẩm định của Mặt trận (đoàn thể) rồi thẩm định của Ủy ban Kiểm tra (khối ngoài Đảng) */
  const DANG=["ban_thuong_vu","uy_ban_kiem_tra","van_phong_dang_uy","ban_xay_dung_dang"];
  const DOAN_THE=["doan_thanh_nien","hoi_phu_nu","hoi_cuu_chien_binh"];
  function ttPhieu(c){const r=c.raw||{};
    if(r.ubkt_tham_dinh==="dat")return ["Ủy ban Kiểm tra thẩm định đạt","dat"];
    if(r.ubkt_tham_dinh==="tra")return ["Ủy ban Kiểm tra trả lại","tra"];
    if(r.ubkt_tham_dinh==="cho")return ["Chờ Ủy ban Kiểm tra thẩm định","cho"];
    if(c.td==="cho")return ["Chờ Mặt trận thẩm định","cho"];
    if(c.td==="tra")return ["Mặt trận trả lại","tra"];
    if(DANG.includes(c.chu))return ["Đã thực hiện","dang"];
    return ["Chưa gửi Ủy ban Kiểm tra","nhat"];}
  /* Các cuộc những năm trước có đối tượng đang lọc (lấy từ phiếu theo dõi và chương trình các năm). */
  function lichSu(id,nam){const T=tdn();if(!T)return [];return T.C.filter(c=>c.nam<nam&&c.dtMa.includes(id)).sort((a,b)=>a.nam-b.nam||a.tu-b.tu);}
  const tg=r=>r.tu===0?"Cả năm":r.tu<0?"Chưa ghi tháng":r.den>r.tu?`Tháng ${r.tu}–${r.den}`:`Tháng ${r.tu}`;
  const TEN_LOAI=l=>({kiem_tra:"Kiểm tra",giam_sat:"Giám sát",kiem_soat_tai_san:"Kiểm soát tài sản, thu nhập",thuong_xuyen:"Thường xuyên"})[l]||"Giám sát";

  /* ---------- Khung trang ---------- */
  function render(){
    const page=pageEl();if(!page)return;
    if(!page.dataset.ready){
      page.dataset.ready="1";
      page.innerHTML=`<div class="btd" id="btdRoot">
        <div class="btd-cc">
          <div class="btd-loc">
            <label class="btd-chon"><span>Năm</span><select id="btdNamP"></select></label>
            <label class="btd-tim"><span class="sr-only">Tìm</span><input id="btdTim" type="search" placeholder="Tìm nội dung, đối tượng" autocomplete="off"></label>
            <label class="btd-chon"><span>Loại</span><select id="btdLoai"><option value="all">Tất cả</option><option value="kiem_tra">Kiểm tra</option><option value="giam_sat">Giám sát</option><option value="kiem_soat_tai_san">Kiểm soát tài sản, thu nhập</option></select></label>
            <label class="btd-chon"><span>Thời gian</span><select id="btdThang"><option value="0">Cả năm</option>${Array.from({length:12},(_,i)=>`<option value="${i+1}">Tháng ${i+1}</option>`).join("")}</select></label>
            <label class="btd-chon btd-chon-chu"><span>Chủ thể</span><select id="btdChu"></select></label>
            <span id="btdDt"></span>
          </div>
          <div class="btd-phai"><button type="button" class="btd-mohet" id="btdMoHet" aria-pressed="false">Mở chi tiết tất cả</button><button type="button" class="btn btn-primary" id="btdThem" hidden>Thêm cuộc kiểm tra, giám sát</button></div>
        </div>
        <div class="btd-trang" id="btdTrang" hidden></div>
        <section class="btd-khung" id="btdKhung" hidden>
          <div class="btd-tabs"><div class="btd-tabs-ds" id="btdTabs" role="tablist" aria-label="Chủ thể"></div></div>
          <table class="btd-bang"><thead><tr><th scope="col" class="c-nd">Nội dung</th><th scope="col" class="c-dt">Đối tượng</th><th scope="col" class="c-tg">Thời gian</th><th scope="col" class="c-tt">Tiến độ</th><th scope="col" class="c-mo"><span class="sr-only">Chi tiết</span></th></tr></thead><tbody id="btdBang"></tbody></table>
        </section>
      </div>`;
      bindShell(page);
    }
    const tt=$("btdTrang");
    if(!state.data){tt.hidden=false;tt.textContent=state.error||"Đang tải bảng theo dõi…";$("btdKhung").hidden=true;return;}
    tt.hidden=!state.error;tt.textContent=state.error;$("btdKhung").hidden=false;
    {const T=tdn(),s=$("btdNamP"),nay=T?.NAY||new Date().getFullYear();if(s){const ns=[];for(let n=2025;n<=Math.max(nay+1,2027);n++)ns.push(n);
      s.innerHTML=ns.map(n=>`<option value="${n}"${n===state.data.nam?" selected":""}>${n}${n>nay?" (dự kiến)":""}</option>`).join("");}}
    const muon=window.__ctkgChon;if(muon&&state.data.cuoc.some(c=>c.id===muon)){window.__ctkgChon=null;state.tab="all";state.dt="";state.q="";state.loai="all";state.thang=0;state.mo.add("c:"+muon);state.cuon="c:"+muon;}
    const mu=window.__ctkgDt;if(mu){window.__ctkgDt=null;state.dt=mu;state.tab="all";}
    draw();
  }
  function bindShell(page){
    const title=$("moduleToastTitle");
    if(title){const mark=()=>$("moduleToast").classList.toggle("ctkg-pending",title.textContent==="Có tài khoản chờ phê duyệt");mark();
      new MutationObserver(mark).observe(title,{childList:true,characterData:true,subtree:true});}
    $("btdThem").addEventListener("click",()=>moThem());
    $("btdNamP").addEventListener("change",e=>{const n=+e.target.value;state.sua=null;state.mo.clear();
      if(state.che==="tdn"){state.namP=n;state.data=duLieuPhieu();render();}else{NAM=n;window.__ctkgNam=n;window.kgsDatTieuDe?.();load(true);}});
    $("btdTim").addEventListener("input",e=>{state.q=e.target.value;draw();});
    $("btdLoai").addEventListener("change",e=>{state.loai=e.target.value;draw();});
    $("btdThang").addEventListener("change",e=>{state.thang=+e.target.value;draw();});
    $("btdChu").addEventListener("change",e=>{state.tab=e.target.value;draw();});
    $("btdMoHet").addEventListener("click",()=>{const coMo=state.moHet||hienTai.some(r=>state.mo.has(r.key));state.moHet=!coMo;state.mo.clear();draw();});
    page.querySelector("#btdRoot").addEventListener("click",e=>{
      const t=e.target;
      const tab=t.closest("[data-tab]");if(tab){state.tab=tab.dataset.tab;draw();return;}
      if(t.closest("[data-bo-dt]")){state.dt="";state.lsMo=false;draw();return;}
      if(t.closest("[data-bo-het]")){state.q="";state.dt="";state.loai="all";state.thang=0;state.lsMo=false;$("btdTim").value="";$("btdLoai").value="all";$("btdThang").value="0";draw();return;}
      if(t.closest("[data-ls-mo]")){state.lsMo=!state.lsMo;draw();return;}
      const xt=t.closest("[data-xem-them]");if(xt){state.mo.add(xt.dataset.xemThem);draw();return;}
      const dt=t.closest("[data-dt]");if(dt){state.dt=dt.dataset.dt;state.lsMo=false;draw();$("btdRoot").scrollIntoView({block:"start",behavior:"smooth"});return;}
      const sua=t.closest("[data-sua]");if(sua){const c=state.data.cuoc.find(x=>x.id===sua.dataset.sua);if(c)moSua("c:"+c.id,c,sua.dataset.qd!==undefined);return;}
      const sp=t.closest("[data-sua-p]");if(sp){const c=tdn()?.C.find(x=>x.id===sp.dataset.suaP);if(c)moSua("p:"+c.id,c);return;}
      const tdu=t.closest("[data-td-ubkt]");if(tdu){const c=tdn()?.C.find(x=>x.id===tdu.dataset.tdUbkt);if(c)moThamDinh(c);return;}
      if(t.closest(".btd-ct,.btd-sua"))return;
      const r=t.closest("tr.btd-r");if(r){const k=r.dataset.r;if(state.moHet){state.moHet=false;state.mo=new Set(dsMo());}state.mo.has(k)?state.mo.delete(k):state.mo.add(k);draw();}
    });
    page.querySelector("#btdRoot").addEventListener("keydown",e=>{if((e.key==="Enter"||e.key===" ")&&e.target.matches("tr.btd-r")){e.preventDefault();e.target.click();}});

  }
  let hienTai=[];const dsMo=()=>hienTai.map(r=>r.key);

  /* ---------- Vẽ bảng ---------- */
  function draw(){
    const d=state.data,all=dsDong(),q=fold(state.q.trim());
    const hop=r=>(state.loai==="all"||r.loai===state.loai)&&(!state.thang||(r.tu>0&&r.tu<=state.thang&&r.den>=state.thang))
      &&(!q||fold(r.tim+" "+r.chu+" "+(r.dt||[]).map(tenDT).join(" ")+" "+(r.dtTxt||"")).includes(q))&&(!state.dt||(r.dt||[]).includes(state.dt));
    const loc=all.filter(hop);
    const coTm=all.some(r=>r.k==="tm");
    const T0=tdn(),nhapK=new Set((T0?.Q?.nhap||[]).map(ch=>NHOM_TDN[T0.nhomCua(ch)]||T0.nhomCua(ch)));
    /* Thẻ chủ thể: chỉ các chủ thể có cuộc trong năm hoặc tài khoản được nhập */
    if(state.che!=="tdn"){if(d.quyen.ban_thuong_vu)nhapK.add("tv");if(d.quyen.uy_ban_kiem_tra)nhapK.add("ub");}
    const hienTab=t=>t[0]==="all"||all.some(r=>r.k===t[0])||nhapK.has(t[0]);
    $("btdTabs").innerHTML=TAB.filter(hienTab).map(([k,t,m])=>{const n=k==="all"?loc.length:loc.filter(r=>r.k===k).length;
      return `<button type="button" role="tab" data-tab="${k}" aria-selected="${state.tab===k}" class="${state.tab===k?"on":""}">${m?`<i class="btd-o" style="background:${m}"></i>`:""}${esc(t)}<span class="btd-dem">${n}</span></button>`;}).join("");
    $("btdChu").innerHTML=TAB.filter(hienTab).map(([k,t])=>`<option value="${k}"${state.tab===k?" selected":""}>${esc(t)} (${k==="all"?loc.length:loc.filter(r=>r.k===k).length})</option>`).join("");
    $("btdDt").innerHTML=state.dt?`<span class="btd-nhan-loc">${esc(tenDT(state.dt))}<button type="button" data-bo-dt aria-label="Bỏ lọc đối tượng">×</button></span>`:"";
    const qn=d.quyen,coThem=state.che==="tdn"||["hd","mt","tm"].includes(state.tab)?!!tdn()?.Q?.nhap?.some(ch=>ch!=="ban_thuong_vu"&&(state.che==="tdn"||ch!=="uy_ban_kiem_tra")):(qn.ban_thuong_vu||qn.uy_ban_kiem_tra);
    $("btdThem").hidden=!coThem||state.tab==="cs";
    const thu=r=>r.tu<0?98:r.tu===0?99:r.tu;
    const rows=loc.filter(r=>state.tab==="all"||r.k===state.tab).sort((a,b)=>thu(a)-thu(b)||(a.den||0)-(b.den||0)||a.ten.localeCompare(b.ten,"vi"));
    hienTai=rows;
    const coMo=state.moHet||rows.some(r=>state.mo.has(r.key));
    $("btdMoHet").textContent=coMo?"Thu gọn tất cả":"Mở chi tiết tất cả";$("btdMoHet").setAttribute("aria-pressed",String(coMo));$("btdMoHet").hidden=!rows.length;
    let h="";
    const nhom=r=>r.tu===0?"Thường xuyên cả năm":r.tu<0?"Chưa ghi tháng":"Quý "+["I","II","III","IV"][Math.ceil(r.tu/3)-1]+" năm "+d.nam;
    let cu=null;
    for(const r of rows){const g=nhom(r);if(g!==cu){cu=g;h+=`<tr class="btd-nhom"><td colspan="5">${esc(g)} <span>${rows.filter(x=>nhom(x)===g).length} cuộc</span></td></tr>`;}
      const mo=state.moHet||state.mo.has(r.key);h+=dong(r,mo);if(mo)h+=chiTiet(r);}
    const locThem=state.q||state.dt||state.thang||state.loai!=="all";
    if(!rows.length)h+=`<tr class="btd-rong"><td colspan="5"><span>${esc(rong())}</span>${locThem?'<button type="button" class="btn btn-ghost" data-bo-het>Bỏ tất cả điều kiện lọc</button>':""}</td></tr>`;
    if(state.dt){const ls=lichSu(state.dt,d.nam);if(ls.length){
      h+=`<tr class="btd-nhom is-ls"><td colspan="5"><button type="button" class="btd-ls-mo" data-ls-mo aria-expanded="${!!state.lsMo}">Các năm trước <span>${ls.length} cuộc</span><i class="btd-mui" aria-hidden="true"></i></button></td></tr>`;
      if(state.lsMo)h+=ls.map(c=>dongLS(c)).join("");}}
    $("btdBang").innerHTML=h;
    if(state.sua){const b=$("btdBang"),row=state.sua.key==="moi"?null:b.querySelector(`tr[data-r="${CSS.escape(state.sua.key)}"]`);
      if(row){const ct=row.nextElementSibling;if(ct?.classList.contains("btd-ct"))ct.remove();row.classList.add("is-mo");row.after(state.sua.el);}else b.prepend(state.sua.el);}
    if(state.cuon){const el=$("btdBang").querySelector(`tr[data-r="${CSS.escape(state.cuon)}"]`);state.cuon=null;el?.scrollIntoView({block:"center"});}
  }
  function rong(){
    if(state.q||state.dt||state.thang||state.loai!=="all")return `Năm ${state.data.nam} không có cuộc nào phù hợp với điều kiện đã chọn.`;
    return ({cs:`Chưa có tổ chức đảng trực thuộc nhập kế hoạch kiểm tra, giám sát năm ${state.data.nam}.`,hd:`Chưa có cuộc giám sát của Hội đồng nhân dân phường năm ${state.data.nam}.`,
      mt:`Chưa có cuộc giám sát của Mặt trận Tổ quốc, các đoàn thể năm ${state.data.nam}.`})[state.tab]||"Chưa có cuộc trong năm.";
  }
  const nhanTT=([t,k])=>`<span class="btd-tt is-${k}">${esc(t)}</span>`;
  const chuDong=(k,ten,loai)=>`<span class="btd-phu"><i class="btd-o" style="background:${MAU[k]}"></i>${esc(ten)}<em class="btd-loai${loai==="kiem_tra"?" is-kt":""}">${esc(TEN_LOAI(loai))}</em></span>`;
  function oDT(r){
    if(r.kieu==="d")return r.dtTxt?`<span class="btd-dt-chu">${esc(r.dtTxt)}</span>`:`<span class="btd-mo-chu">Chưa ghi đối tượng</span>`;
    if(r.kieu==="c"&&r.c.loai==="kiem_soat_tai_san"&&!r.dt.length)return `<span class="btd-mo-chu">Người có nghĩa vụ kê khai</span>`;
    if(!r.dt.length&&r.dtTen?.length)return `<span class="btd-dt-chu">${esc(r.dtTen.slice(0,2).join(", "))}</span>${r.dtTen.length>2?` <button type="button" class="btd-xem-them" data-xem-them="${esc(r.key)}">Xem thêm ${r.dtTen.length-2} đối tượng</button>`:""}`;
    if(!r.dt.length)return r.kieu==="c"&&r.c.loai==="thuong_xuyen"?"":`<span class="btd-mo-chu">Chưa chọn đối tượng</span>`;
    const hien=r.dt.slice(0,2).map(id=>`<button type="button" class="btd-chip${id===state.dt?" on":""}" data-dt="${esc(id)}">${esc(tenDT(id))}</button>`).join("");
    const them=r.dt.length+(r.c?.so_chua_ro||0)-2;
    return hien+(them>0?`<button type="button" class="btd-xem-them" data-xem-them="${esc(r.key)}">Xem thêm ${them} đối tượng</button>`:"");
  }
  function dong(r,mo){
    return `<tr class="btd-r${mo?" is-mo":""}" data-r="${esc(r.key)}" style="--cc:${MAU[r.k]}" tabindex="0" aria-expanded="${mo}">
      <td class="c-nd"><b>${esc(r.ten)}</b>${chuDong(r.k,r.kieu==="d"?r.chuNgan:r.kieu==="c"?(r.k==="tv"?"Ban Thường vụ Đảng ủy":"Ủy ban Kiểm tra Đảng ủy"):r.chu,r.loai)}</td>
      <td class="c-dt">${oDT(r)}</td><td class="c-tg">${esc(tg(r))}</td><td class="c-tt">${nhanTT(r.tt)}</td><td class="c-mo"><span class="btd-mui" aria-hidden="true"></span></td></tr>`;
  }
  function dongLS(c){const T=tdn(),k=NHOM_TDN[c.k]||(c.k==="tv"?"tv":"ub");
    return `<tr class="btd-r is-ls" data-r="h:${esc(c.id)}" style="--cc:${MAU[k]}"><td class="c-nd"><b>${esc(c.nd)}</b>${chuDong(k,T.tenChu(c.chu),c.loaiMa)}</td>
      <td class="c-dt"><button type="button" class="btd-chip on" data-dt="${esc(state.dt)}">${esc(tenDT(state.dt))}</button></td>
      <td class="c-tg">${esc((c.tu===c.den?"Tháng "+c.tu:"Tháng "+c.tu+"–"+c.den)+"/"+c.nam)}</td><td class="c-tt">${nhanTT(c.td==="dat"?["Thẩm định đạt","dat"]:c.td==="tra"?["Trả lại","tra"]:["Đã thực hiện","dang"])}</td><td class="c-mo"></td></tr>`;}
  const kv=ds=>`<dl class="btd-kv">${ds.filter(([,v])=>v!==null&&v!==undefined&&v!=="").map(([k,v,cls])=>`<dt>${esc(k)}</dt><dd class="${cls||""}">${esc(v)}</dd>`).join("")}</dl>`;
  function oDoiTuong(ids,them){
    if(!ids.length)return `<p class="btd-mo-chu">${esc(them||"Chưa chọn đối tượng.")}</p>`;
    return `<ul class="btd-ls">${ids.map(id=>{const ls=lichSu(id,state.data.nam),cung=hienTai.filter(r=>(r.dt||[]).includes(id)).length;
      return `<li><button type="button" class="btd-chip" data-dt="${esc(id)}">${esc(tenDT(id))}</button><span>${cung>1?"Năm "+state.data.nam+" có "+cung+" cuộc. ":""}${ls.length?"Các năm trước có "+ls.length+" cuộc, gần nhất vào năm "+ls[ls.length-1].nam+".":"Các năm trước chưa có cuộc."}</span></li>`;}).join("")}</ul>${them?`<p class="btd-mo-chu">${esc(them)}</p>`:""}`;
  }
  /* Đoàn, Tổ của cuộc: tên tự đặt theo số thành viên, đối tượng trong danh mục hoặc tên do đơn vị ghi */
  function oDoan(doan,loai){
    return `<ul class="btd-doan">${doan.map((x,i)=>{const dts=(x.dt||[]).map(id=>`<button type="button" class="btd-chip" data-dt="${esc(id)}">${esc(tenDT(id))}</button>`).join("");
      const tens=(x.ten||[]).map(t=>t.ma?`<button type="button" class="btd-chip" data-dt="${esc(t.ma)}">${esc(tenDT(t.ma))}</button>`:`<span class="btd-ten">${esc(t.t)}</span>`).join("");
      const sl=[x.tv?x.tv+" thành viên":"",x.dv!=null?x.dv+" đảng viên":"",x.cu!=null?x.cu+" cấp ủy viên":""].filter(Boolean).join(" · ");
      return `<li><b>${esc(window.KhungCuoc?.tenDoan(x.tv,loai,i)||"Đoàn, Tổ số "+(i+1))}</b>${sl?`<span>${sl}</span>`:""}<div>${dts}${tens}</div></li>`;}).join("")}</ul>`;
  }
  function buoc(ds){return `<ol class="btd-buoc">${ds.map(([t,x],i)=>`<li class="${x?"is-xong":""}"><span>${x?"✓":i+1}</span>${esc(t)}</li>`).join("")}</ol>`;}
  function ketQua(uu,han,kn){if(!uu&&!han&&!kn)return "";return `<div class="btd-kq">${[["Ưu điểm",uu],["Hạn chế",han],["Kiến nghị",kn]].filter(x=>x[1]).map(([t,v])=>`<p><b>${t}:</b> ${esc(v)}</p>`).join("")}</div>`;}
  function chiTiet(r){
    const d=state.data;let a="",b="",c3="";
    if(r.kieu==="c"){const c=r.c,can=d.quyen[c.chu_the];
      a=kv([["Chủ thể",CHU[c.chu_the]],["Nội dung, căn cứ",c.noi_dung],["Chỉ đạo",c.chi_dao],["Tham mưu",c.tham_muu],
        ...(c.loai==="thuong_xuyen"?[]:[["Quyết định",c.so_qd?"Số "+c.so_qd+(c.ngay_qd?", ngày "+vn(c.ngay_qd):""):"Chưa có"],["Thông báo kết luận",c.so_tb?"Số "+c.so_tb+(c.ngay_tb?", ngày "+vn(c.ngay_tb):""):"Chưa có"],
        ["Đảng viên là đối tượng",c.dv_so==null?"Chưa nhập":c.dv_so+" đảng viên"+(c.dv_cap_uy!=null?", trong đó "+c.dv_cap_uy+" cấp ủy viên":"")+(c.dv_chuc_danh?" ("+c.dv_chuc_danh+")":"")]]),
        ["Mục của Biểu thống kê",c.loai==="thuong_xuyen"?"":c.ma_bieu&&d.bieu[c.ma_bieu]?d.bieu[c.ma_bieu].ten:"Không thuộc Biểu thống kê"],["Cần bổ sung",c.can_bo_sung,"is-warn"]]);
      b=(c.doan||[]).length?oDoan(c.doan,c.loai):c.loai==="thuong_xuyen"&&!r.dt.length?`<p class="btd-mo-chu">Các tổ chức đảng, đảng viên theo nhiệm vụ thường xuyên.</p>`:oDoiTuong(r.dt,c.so_chua_ro?c.so_chua_ro+" khu phố chưa ghi tên":c.loai==="kiem_soat_tai_san"&&!r.dt.length?"Người có nghĩa vụ kê khai tài sản, thu nhập theo kế hoạch.":"");
      c3=(c.loai==="thuong_xuyen"?"":buoc([["Kế hoạch",true],["Quyết định",!!c.so_qd],["Thông báo kết luận",!!c.so_tb],["Số liệu tháng",(c.da_khai||[]).some(k=>k.dat)]])
        +((c.da_khai||[]).length?`<p class="btd-mo-chu">Đã nộp số liệu ${esc(c.da_khai.map(nopTxt).join("; "))}</p>`:""))+ketQua(c.uu_diem,c.han_che,c.kien_nghi)
        +(can?`<div class="btd-nut">${c.loai!=="thuong_xuyen"?`<button type="button" class="btn btn-primary" data-sua="${esc(c.id)}" data-qd>Nhập quyết định, thông báo kết luận</button>`:""}<button type="button" class="btn btn-ghost" data-sua="${esc(c.id)}">Cập nhật thông tin</button></div>`:"");}
    else if(r.kieu==="d"){const u=r.u,x=r.x;
      a=kv([["Chủ thể",u.ten],["Loại",TEN_DV[x.loai]],["Thời gian",x.tu?tg(r)+(x.uoc&&x.thoi_gian?" (theo kế hoạch: "+x.thoi_gian+")":""):x.thoi_gian||"Chưa ghi tháng"],
        ["Kế hoạch của đơn vị",u.ke_hoach?KE_HOACH[u.ke_hoach]:"Chưa khai"],["Mục của Biểu thống kê",x.ma_bieu&&d.bieu[x.ma_bieu]?d.bieu[x.ma_bieu].ten:""]]);
      b=`<p>${esc(x.doi_tuong||"Chưa ghi đối tượng")}</p>`;
      c3=buoc([["Kế hoạch",true],["Số liệu tháng",!!x.daKhai?.dat]])+`<p class="btd-mo-chu">${esc(x.daKhai?"Đã nộp số liệu "+nopTxt(x.daKhai):"Chưa có trong số liệu tháng")}</p>`;}
    else{const p=r.p,raw=p.raw||{},T=tdn();
      a=kv([["Chủ thể",T.tenChu(p.chu)],["Lĩnh vực",p.lv],["Văn bản",raw.so_vb?[raw.loai_vb,"số "+raw.so_vb,raw.ngay_vb?"ngày "+vn(raw.ngay_vb):"",raw.co_quan_vb?"của "+raw.co_quan_vb:""].filter(Boolean).join(" "):""],
        ["Đảng viên là đối tượng",p.sodv!=null?p.sodv+" đảng viên"+(raw.dv_cap_uy!=null?", trong đó "+raw.dv_cap_uy+" cấp ủy viên":""):""],["Ý kiến thẩm định của Mặt trận",p.yk],["Ý kiến của Ủy ban Kiểm tra",raw.ubkt_y_kien]]);
      b=(raw.doan||[]).length?oDoan(raw.doan,p.loaiMa):oDoiTuong(r.dt);
      const ngoai=!DANG.includes(p.chu),coTD=ngoai&&T.Q.ubkt_tham_dinh&&raw.ubkt_tham_dinh==="cho";
      c3=(ngoai?buoc([["Thực hiện",true],...(DOAN_THE.includes(p.chu)?[["Mặt trận thẩm định",p.td==="dat"]]:[]),["Ủy ban Kiểm tra thẩm định",raw.ubkt_tham_dinh==="dat"]]):buoc([["Thực hiện",true]]))+ketQua(p.uu,p.han,p.kn)
        +((p.sua||coTD)?`<div class="btd-nut">${coTD?`<button type="button" class="btn btn-primary" data-td-ubkt="${esc(p.id)}">Thẩm định, đối chiếu đối tượng</button>`:""}${p.sua?`<button type="button" class="btn btn-ghost" data-sua-p="${esc(p.id)}">Cập nhật thông tin</button>`:""}</div>`:"");}
    return `<tr class="btd-ct"><td colspan="5"><div class="btd-ct-luoi"><section><h4>Thông tin cuộc</h4>${a}</section><section><h4>Đối tượng và các lần kiểm tra, giám sát trước</h4>${b}</section><section><h4>Tiến độ</h4>${c3}</section></div></td></tr>`;
  }

  /* ---------- Thêm, sửa, xóa cuộc ---------- */
  /* ---------- Khung cập nhật, thẩm định mở ngay dưới dòng ---------- */
  function dong2(){state.sua=null;draw();}
  async function sauLuu(key){state.sua=null;if(key){state.mo.add(key);state.cuon=key;}
    if(key?.startsWith("p:")||state.che==="tdn"){await window.taiLaiTheoDoi?.();if(state.che==="tdn")state.data=duLieuPhieu();draw();}else await load(true);}
  function moSua(key,c,toiQD){
    const K=window.KhungCuoc;if(!K)return;
    const el=key.startsWith("c:")?K.ct({d:state.data,c,toiQD,khoi:KHOI,maHopLe:MA_HOP_LE,huy:dong2,xong:id=>sauLuu("c:"+id),xoa:()=>{state.mo.delete(key);sauLuu(null);}})
      :K.phieu({T:tdn(),c,nam:state.data.nam,huy:dong2,xong:id=>sauLuu("p:"+id),xoa:()=>{state.mo.delete(key);sauLuu(null);}});
    state.sua={key,el};draw();el.scrollIntoView({block:"nearest"});
  }
  function moThem(){
    const K=window.KhungCuoc;if(!K)return;const nhom=["hd","mt","tm"].includes(state.tab)?state.tab:null,phieuMoi=state.che==="tdn"||!!nhom;
    const el=phieuMoi?K.phieu({T:tdn(),c:null,nam:state.data.nam,nhom,huy:dong2,xong:id=>sauLuu("p:"+id),xoa:()=>{}})
      :K.ct({d:state.data,c:null,chu:state.tab==="tv"?"ban_thuong_vu":state.tab==="ub"?"uy_ban_kiem_tra":null,khoi:KHOI,maHopLe:MA_HOP_LE,huy:dong2,xong:id=>sauLuu("c:"+id),xoa:()=>{}});
    state.sua={key:"moi",el};draw();el.scrollIntoView({block:"nearest"});
  }
  function moThamDinh(c){
    const K=window.KhungCuoc;if(!K)return;const key="p:"+c.id;
    const el=K.thamDinh({T:tdn(),c,huy:dong2,xong:()=>sauLuu(key)});state.sua={key,el};draw();el.scrollIntoView({block:"nearest"});
  }
  /* ---------- Đối chiếu với Biểu thống kê ---------- */
  /* Bấm tên đơn vị, tên cuộc trong trang đối chiếu: mở Bảng theo dõi, cuộc được mở chi tiết ngay dưới dòng */
  function ganMo(el){
    el.querySelectorAll("[data-mu]").forEach(b=>b.addEventListener("click",()=>{window.__ctkgDt=null;state.tab="cs";state.q="";state.dt="";$("btdTim")&&($("btdTim").value="");switchPage("chuong-trinh");}));
    el.querySelectorAll("[data-mc2]").forEach(b=>b.addEventListener("click",()=>{window.__ctkgChon=b.dataset.mc2;switchPage("chuong-trinh");}));
  }
  function doiChieu(){
    const d=state.data,page=$("page-doi-chieu");if(!page)return;const now=new Date(new Date().toLocaleString("en-US",{timeZone:"Asia/Ho_Chi_Minh"}));
    let ky=now.getFullYear()===d.nam?String(now.getMonth()+1):"nam";
    page.innerHTML=`<div class="ctkg ctkg-dc-trang">${window.kgsThanhTD?window.kgsThanhTD("bt"):""}<section class="ctkg-khung"><div class="ctkg-sec-h"><h2>Đối chiếu Biểu thống kê năm ${d.nam}</h2></div><div data-body></div></section></div>`;const body=page.querySelector("[data-body]");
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
      /* Số cuộc tính theo Đoàn, Tổ: một cuộc chia nhiều Đoàn, Tổ thì tính theo số Đoàn, Tổ */
      const soCuoc=(l,t)=>t==="c"?l.reduce((n,c)=>n+Math.max(1,(c.doan||[]).length),0):l.length;
      const dong=(ten,f)=>{const ds=cot.map(([,g,t])=>[g(f),t]);nhom.push(ds);const r=nhom.length-1;
        return `<tr><th scope="row">${esc(ten)}</th>${ds.map(([l,t],k)=>`<td>${l.length?`<button type="button" data-o="${r}:${k}">${soCuoc(l,t)}</button>`:`<span>0</span>`}</td>`).join("")}</tr>`;};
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
        ganMo(ctEl);ctEl.scrollIntoView({block:"nearest"});}));
      ganMo(body);};
    ve();
  }
  async function call(name,p){const c=client();if(!c)throw Error("offline");const {data,error}=await c.rpc(name,{p});if(error)throw error;return data;}
  function friendly(e){const m=String(e?.message||e||"");if(/privilege|permission|42501/i.test(m))return"Tài khoản không có quyền sửa phần này của chương trình.";return"Chưa lưu được. Đề nghị thử lại sau.";}

  window.loadChuongTrinhKtgs=()=>{state.che="ctkg";goc=null;return load();};
  /* Tài khoản các khối: vẽ Bảng theo dõi (chỉ phiếu theo dõi) vào vùng của trang theo dõi */
  window.btdVe=(el,moi)=>{if(goc!==el){goc=el;state.sua=null;}state.che="tdn";state.data=duLieuPhieu();render();if(moi)moThem();};
  addEventListener("tdn:tai",()=>{if(!state.data)return;if(state.che==="tdn"){if(goc&&goc.isConnected&&!goc.hidden){state.data=duLieuPhieu();draw();}}
    else if(!$("page-chuong-trinh").classList.contains("hidden"))draw();});
  window.ctkgLoc=()=>{if(state.data&&$("btdBang"))draw();};
  async function moDoiChieu(){
    const page=$("page-doi-chieu");if(!page)return;
    if(!state.data){page.innerHTML='<div class="ctkg"><div class="ctkg-state">Đang tải số liệu đối chiếu…</div></div>';await load();}
    if(state.data)doiChieu();else page.innerHTML=`<div class="ctkg"><div class="ctkg-state">${esc(state.error||"Chưa tải được số liệu. Đề nghị tải lại trang.")}</div></div>`;
  }
  if(typeof switchPage==="function"){
    const truoc=switchPage;
    switchPage=function(page){truoc(page);const sec=$("page-"+page);if(!sec||sec.classList.contains("hidden"))return;
      if(page==="doi-chieu")moDoiChieu();};
  }
})();
