// Khung nhập, cập nhật cuộc kiểm tra, giám sát và khung thẩm định của Ủy ban Kiểm tra: mở ngay trong Bảng theo dõi, dưới dòng của cuộc
// (không dùng cửa sổ nổi). Cuộc chia theo Đoàn, Tổ: từ 7 thành viên trở lên là Đoàn, dưới 7 thành viên là Tổ.
// Ban Thường vụ, Ủy ban Kiểm tra, cơ quan tham mưu chọn đối tượng trong danh mục; Mặt trận Tổ quốc, đoàn thể, Hội đồng nhân dân ghi tên đối tượng tự do,
// Ủy ban Kiểm tra đối chiếu với danh mục khi thẩm định.
(function khungCuocKtgs(){
  const esc=v=>String(v??"").replace(/[&<>'"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;","'":"&#39;",'"':"&quot;"}[c]));
  const fold=v=>String(v||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/đ/g,"d").replace(/Đ/g,"D").toLowerCase().replace(/\s+/g," ").trim();
  const client=()=>typeof getSupabaseClient==="function"?getSupabaseClient():null;
  const toast=(t,b="")=>typeof showModuleToast==="function"&&showModuleToast(t,b);
  async function call(name,p){const c=client();if(!c)throw Error("Chưa kết nối được hệ thống.");const {data,error}=await c.rpc(name,{p});if(error)throw error;return data;}
  const loiMay=e=>{const m=String(e?.message||e||"");if(/privilege|permission|42501/i.test(m))return "Tài khoản không có quyền thực hiện thao tác này.";
    return /^[A-ZĐÀ-Ỹ].{3,}[.]$/.test(m)&&!/[a-z]_[a-z]/.test(m)?m:"Chưa lưu được. Đề nghị thử lại sau.";};
  const vn=s=>{const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(s||"");return m?`${m[3]}/${m[2]}/${m[1]}`:"";};
  const iso=s=>{const m=/^\s*(\d{1,2})\/(\d{1,2})\/(\d{4})\s*$/.exec(s||"");if(!m)return null;const d=new Date(+m[3],m[2]-1,+m[1]);
    return d.getDate()==+m[1]&&d.getMonth()==m[2]-1?`${m[3]}-${String(m[2]).padStart(2,"0")}-${String(m[1]).padStart(2,"0")}`:null;};
  const ngaySai=s=>/^\s*\d{1,2}\/\d{1,2}\/\d{4}\s*$/.test(s)?"không tồn tại. Đề nghị kiểm tra lại.":"chưa đúng dạng dd/mm/yyyy.";
  const so=v=>{const s=String(v??"").trim();return /^\d{1,5}$/.test(s)?+s:null;};
  const thangOpt=sel=>Array.from({length:12},(_,i)=>`<option value="${i+1}"${i+1===+sel?" selected":""}>Tháng ${i+1}</option>`).join("");
  const opt=(ds,sel)=>ds.map(([k,t])=>`<option value="${esc(k)}"${String(k)===String(sel??"")?" selected":""}>${esc(t)}</option>`).join("");

  /* Tên Đoàn, Tổ tự đặt theo số thành viên và loại cuộc */
  const tenDoan=(tv,loai,i)=>{const t=so(tv);const ht=!t?"Đoàn, Tổ":t>=7?"Đoàn":"Tổ";return `${ht} ${loai==="giam_sat"?"giám sát":"kiểm tra"} số ${i+1}`;};

  /* ---------- Phần Đoàn, Tổ và đối tượng (dùng chung) ---------- */
  // ds: [{tv,dv,cu,cd,dt:[mã],ten:[{t,ma}]}]; cheDo "dm" (chọn trong danh mục) hoặc "ten" (ghi tên tự do).
  function phanDoan(host,o){
    let mo=0;
    const ds=o.ds.length?o.ds:[{tv:"",dv:"",cu:"",cd:"",dt:[],ten:[]}];
    const nhomDm=()=>o.danhMuc();
    const tenMa=id=>{for(const g of nhomDm())for(const u of g.ds)if(u.id===id)return u.ten;return o.tenCua?.(id)||id;};
    const soDT=d=>o.cheDo()==="ten"?d.ten.length:d.dt.length;
    const tong=()=>{const dtAll=new Set();let dv=0,cu=0,coDv=false,coCu=false;
      ds.forEach(d=>{(o.cheDo()==="ten"?d.ten.map(x=>"t:"+fold(x.t)):d.dt).forEach(x=>dtAll.add(x));if(so(d.dv)!=null){dv+=so(d.dv);coDv=true;}if(so(d.cu)!=null){cu+=so(d.cu);coCu=true;}});
      return {doan:ds.length,dt:dtAll.size,dv:coDv?dv:null,cu:coCu?cu:null};};
    const veTong=()=>{const t=tong();const el=host.querySelector("[data-tong]");if(el)el.innerHTML=
      [[t.doan,"Đoàn, Tổ"],[t.dt,"Đối tượng"],[t.dv??0,"Đảng viên"],[t.cu??0,"Cấp ủy viên"]].map(([n,l])=>`<div><b>${n}</b><span>${l}</span></div>`).join("");};
    const nhan=(d,i)=>`<b class="dg-ten">${esc(tenDoan(d.tv,o.loai(),i))}</b>${so(d.tv)?`<span class="dg-tv">${so(d.tv)} thành viên</span>`:""}<span class="dg-gian"></span>`;
    function goiY(d,q){
      const f=fold(q);if(!f)return "";
      const kq=[];for(const g of nhomDm()){const us=g.ds.filter(u=>!d.dt.includes(u.id)&&fold(u.ten).includes(f)).slice(0,8);if(us.length)kq.push(`<p>${esc(g.ten)}</p>`+us.map(u=>`<button type="button" data-them-dt="${esc(u.id)}">${esc(u.ten)}</button>`).join(""));}
      return kq.length?`<div class="dg-goi">${kq.join("")}</div>`:`<div class="dg-goi"><p>Không có đối tượng phù hợp trong danh mục.</p></div>`;
    }
    function ve(){
      host.innerHTML=ds.map((d,i)=>{
        if(i!==mo)return `<div class="dg" data-i="${i}"><button type="button" class="dg-dau dg-mo" data-mo="${i}">${nhan(d,i)}<i class="dg-mui"></i></button>
          <div class="dg-hang"><span class="dg-so"><b>${soDT(d)}</b> đối tượng</span><span class="dg-so"><b>${so(d.dv)??0}</b> đảng viên</span><span class="dg-so"><b>${so(d.cu)??0}</b> cấp ủy viên</span></div></div>`;
        const chips=o.cheDo()==="ten"?d.ten.map((x,j)=>`<button type="button" data-bo-ten="${j}">${esc(x.t)}<span aria-hidden="true">×</span></button>`).join("")
          :d.dt.map(id=>`<button type="button" data-bo-dt="${esc(id)}">${esc(tenMa(id))}<span aria-hidden="true">×</span></button>`).join("");
        return `<div class="dg is-mo" data-i="${i}"><div class="dg-dau">${nhan(d,i)}${ds.length>1?`<button type="button" class="dg-bo" data-bo-doan="${i}">Bỏ</button>`:""}</div>
          <div class="dg-ba"><label class="bs-o">Thành viên<input inputmode="numeric" data-f="tv" value="${esc(d.tv)}"></label><label class="bs-o">Đảng viên<input inputmode="numeric" data-f="dv" value="${esc(d.dv)}"></label><label class="bs-o">Cấp ủy viên<input inputmode="numeric" data-f="cu" value="${esc(d.cu)}"></label></div>
          <label class="bs-o">Chức danh đảng viên<input data-f="cd" maxlength="300" value="${esc(d.cd)}" placeholder="Không ghi họ tên"></label>
          <div class="bs-o"><span>${o.cheDo()==="ten"?"Tên đối tượng":"Tổ chức đảng, cơ quan"}</span>${chips?`<div class="bs-chips">${chips}</div>`:""}
            <div class="bs-tim"><input data-tim placeholder="${o.cheDo()==="ten"?"Ghi tên đối tượng rồi bấm Enter":"Tìm để thêm"}" autocomplete="off"></div><div data-goi></div></div></div>`;
      }).join("")+`<button type="button" class="bs-them-doan" data-them-doan>+ Thêm Đoàn, Tổ</button><div class="dg-tong" data-tong></div>`;
      veTong();
    }
    host.addEventListener("click",e=>{
      const t=e.target;
      const m=t.closest("[data-mo]");if(m){mo=+m.dataset.mo;ve();return;}
      if(t.closest("[data-them-doan]")){ds.push({tv:"",dv:"",cu:"",cd:"",dt:[],ten:[]});mo=ds.length-1;ve();host.querySelector(".dg.is-mo [data-f=tv]")?.focus();return;}
      const bd=t.closest("[data-bo-doan]");if(bd){ds.splice(+bd.dataset.boDoan,1);mo=Math.max(0,Math.min(mo,ds.length-1));ve();return;}
      const d=ds[mo];
      const bt=t.closest("[data-bo-ten]");if(bt){d.ten.splice(+bt.dataset.boTen,1);ve();return;}
      const bo=t.closest("[data-bo-dt]");if(bo){d.dt=d.dt.filter(x=>x!==bo.dataset.boDt);ve();return;}
      const th=t.closest("[data-them-dt]");if(th){d.dt.push(th.dataset.themDt);ve();host.querySelector(".dg.is-mo [data-tim]")?.focus();return;}
    });
    host.addEventListener("input",e=>{
      const t=e.target,d=ds[mo];if(!d)return;
      if(t.dataset.f){d[t.dataset.f]=t.value;const dau=host.querySelector(".dg.is-mo .dg-dau");if(dau&&t.dataset.f==="tv"){const bo=dau.querySelector(".dg-bo");dau.innerHTML=nhan(d,mo);if(bo)dau.append(bo);}veTong();return;}
      if(t.hasAttribute("data-tim")&&o.cheDo()==="dm"){host.querySelector(".dg.is-mo [data-goi]").innerHTML=goiY(d,t.value);}
    });
    host.addEventListener("keydown",e=>{
      const t=e.target;if(!t.hasAttribute("data-tim")||e.key!=="Enter")return;e.preventDefault();
      const d=ds[mo];
      if(o.cheDo()==="ten"){const v=t.value.trim().replace(/\s+/g," ");if(v&&!d.ten.some(x=>fold(x.t)===fold(v)))d.ten.push({t:v.slice(0,200),ma:null});ve();host.querySelector(".dg.is-mo [data-tim]")?.focus();}
      else{const b=host.querySelector(".dg.is-mo [data-them-dt]");if(b)b.click();}
    });
    ve();
    return {
      ds,ve,
      /* Dữ liệu gửi lên: danh sách Đoàn, Tổ và tổng của cả cuộc. Một Đoàn, Tổ chưa ghi thành viên thì gửi theo cách cũ (không chia Đoàn, Tổ). */
      lay(){
        const ten=o.cheDo()==="ten";
        const sach=ds.map(d=>({tv:so(d.tv),dv:so(d.dv),cu:so(d.cu),cd:String(d.cd||"").trim(),dt:ten?[]:[...d.dt],ten:ten?d.ten.map(x=>({t:x.t,ma:x.ma??null})):[]}));
        for(const [i,d] of sach.entries()){
          const raw=ds[i];
          for(const f of ["tv","dv","cu"])if(String(raw[f]??"").trim()&&d[f]==null)return {loi:`${tenDoan(raw.tv,o.loai(),i)}: số ${f==="tv"?"thành viên":f==="dv"?"đảng viên":"cấp ủy viên"} phải là số không âm.`};
          if(d.cu!=null&&d.dv!=null&&d.cu>d.dv)return {loi:`${tenDoan(raw.tv,o.loai(),i)}: số cấp ủy viên không được lớn hơn số đảng viên.`};
          if(!d.tv&&(sach.length>1||ten))return {loi:`${tenDoan(raw.tv,o.loai(),i)}: nhập số thành viên.`};
        }
        const t=tong(),cu=sach.length===1&&!sach[0].tv?[]:sach;
        const dt=[...new Set(sach.flatMap(d=>d.dt))];
        return {doan:cu,dt,dv:t.dv,cu:t.cu,cd:[...new Set(sach.map(d=>d.cd).filter(Boolean))].join("; "),coTen:sach.some(d=>d.ten.length)};
      }
    };
  }
  /* Đưa dữ liệu cũ (chưa chia Đoàn, Tổ) về một Đoàn, Tổ */
  const doanTu=(doan,dt,dv,cu,cd)=>Array.isArray(doan)&&doan.length?doan.map(d=>({tv:d.tv??"",dv:d.dv??"",cu:d.cu??"",cd:d.cd||"",dt:[...(d.dt||[])],ten:(d.ten||[]).map(x=>({t:x.t,ma:x.ma??null}))}))
    :[{tv:"",dv:dv??"",cu:cu??"",cd:cd||"",dt:[...(dt||[])],ten:[]}];

  /* ---------- Vỏ khung: tiêu đề, ba cột, chân ---------- */
  function vo(o){
    const tr=document.createElement("tr");tr.className="btd-sua";
    tr.innerHTML=`<td colspan="5"><form class="bs" novalidate>
      <div class="bs-dau"><h4>${esc(o.tieuDe)}</h4><span>${esc(o.phu||"")}</span></div>
      <div class="bs-luoi${o.lop?" "+o.lop:""}">
        <section class="bs-cot" data-c1><h5><i>1</i>${esc(o.t1)}</h5></section>
        <section class="bs-cot" data-c2><h5><i>2</i>${esc(o.t2)}</h5></section>
        <section class="bs-cot" data-c3><h5><i>3</i>${esc(o.t3)}</h5></section>
      </div>
      <p class="bs-loi" role="alert" hidden></p>
      <div class="bs-chan">${o.trai||""}<span class="gian"></span>${o.phai}</div></form></td>`;
    const f=tr.querySelector("form"),err=tr.querySelector(".bs-loi");
    f.addEventListener("input",()=>{if(!err.hidden){err.hidden=true;err.textContent="";}});
    return {tr,f,c1:tr.querySelector("[data-c1]"),c2:tr.querySelector("[data-c2]"),c3:tr.querySelector("[data-c3]"),
      loi(m){err.textContent=m;err.hidden=!m;if(m)err.scrollIntoView({block:"nearest"});}};
  }
  const them=(el,html)=>el.insertAdjacentHTML("beforeend",html);
  /* Xóa cuộc: xác nhận ngay tại chân khung */
  function nutXoa(k,ten,fn){
    const chan=k.tr.querySelector(".bs-chan");
    chan.addEventListener("click",async e=>{
      if(e.target.closest("[data-xoa]")){chan.querySelector("[data-xoa]").outerHTML=`<span class="bs-xac">Xóa cuộc này?</span><button type="button" class="xoa" data-xoa-ok>Xóa cuộc</button><button type="button" class="huy" data-xoa-huy>Không xóa</button>`;return;}
      if(e.target.closest("[data-xoa-huy]")){chan.querySelector(".bs-xac").remove();chan.querySelector("[data-xoa-huy]").remove();chan.querySelector("[data-xoa-ok]").outerHTML=`<button type="button" class="xoa" data-xoa>Xóa cuộc</button>`;return;}
      const ok=e.target.closest("[data-xoa-ok]");if(ok){ok.disabled=true;try{await fn();toast("Đã xóa cuộc",ten);}catch(x){ok.disabled=false;k.loi(loiMay(x));}}
    });
  }

  /* ---------- Cuộc của Ban Thường vụ, Ủy ban Kiểm tra (Chương trình năm) ---------- */
  function ct(o){
    const {d,c}=o;const q=d.quyen;
    const CHU={ban_thuong_vu:"Ban Thường vụ Đảng ủy",uy_ban_kiem_tra:"Ủy ban Kiểm tra Đảng ủy"};
    const LOAI=[["kiem_tra","Kiểm tra"],["giam_sat","Giám sát"],["kiem_soat_tai_san","Kiểm soát tài sản, thu nhập"],["thuong_xuyen","Nhiệm vụ thường xuyên"]];
    const chus=Object.keys(CHU).filter(k=>q[k]);
    const v=c||{chu_the:o.chu&&chus.includes(o.chu)?o.chu:chus[0],loai:"kiem_tra",ten:"",noi_dung:"",tu_thang:1,den_thang:1,doi_tuong:[],doi_tuong_cq:[],so_chua_ro:0};
    const k=vo({tieuDe:c?"Cập nhật thông tin cuộc kiểm tra, giám sát":"Thêm cuộc kiểm tra, giám sát",phu:c?c.ten:CHU[v.chu_the],t1:"Thông tin cuộc",t2:"Đối tượng",t3:"Tiến độ, kết quả",
      trai:c?`<button type="button" class="xoa" data-xoa>Xóa cuộc</button>`:"",phai:`<button type="button" class="huy" data-huy>Hủy</button><button type="submit" class="luu">Lưu</button>`});
    them(k.c1,`<label class="bs-o">Chủ thể<select name="chu_the">${opt(chus.map(x=>[x,CHU[x]]),v.chu_the)}</select></label><label class="bs-o">Loại<select name="loai">${opt(LOAI,v.loai)}</select></label>
      <label class="bs-o"><span class="bat">Tên cuộc <b>*</b></span><input name="ten" maxlength="300" value="${esc(v.ten)}"></label>
      <label class="bs-o">Nội dung, căn cứ<textarea name="noi_dung" maxlength="3000">${esc(v.noi_dung||"")}</textarea></label>
      <div class="bs-hai bs-khi"><label class="bs-o">Từ tháng<select name="tu_thang">${thangOpt(v.tu_thang||1)}</select></label><label class="bs-o">Đến tháng<select name="den_thang">${thangOpt(v.den_thang||v.tu_thang||1)}</select></label></div>
      <label class="bs-chk bs-khi"><input type="checkbox" name="den_du_kien"${v.den_du_kien?" checked":""}> Tháng kết thúc là dự kiến</label>
      <div class="bs-hai"><label class="bs-o">Chỉ đạo<input name="chi_dao" maxlength="200" value="${esc(v.chi_dao||"")}"></label><label class="bs-o">Tham mưu<input name="tham_muu" maxlength="200" value="${esc(v.tham_muu||"")}"></label></div>
      <label class="bs-o bs-khi">Thuộc mục của Biểu thống kê<select name="ma_bieu"></select></label>`);
    them(k.c2,`<div data-doan></div><label class="bs-o bs-khi">Số khu phố chưa ghi tên<input name="so_chua_ro" inputmode="numeric" value="${Number(v.so_chua_ro)||0}"></label><p class="bs-tx" hidden>Nhiệm vụ thường xuyên theo dõi cả năm, không chia Đoàn, Tổ.</p>`);
    them(k.c3,`<div class="bs-buoc bs-khi"><label class="bs-o">Số quyết định<input name="so_qd" maxlength="100" value="${esc(v.so_qd||"")}"></label><label class="bs-o">Ngày quyết định<input name="ngay_qd" maxlength="10" placeholder="dd/mm/yyyy" value="${esc(vn(v.ngay_qd))}"></label>
      <label class="bs-o">Số thông báo kết luận<input name="so_tb" maxlength="100" value="${esc(v.so_tb||"")}"></label><label class="bs-o">Ngày thông báo kết luận<input name="ngay_tb" maxlength="10" placeholder="dd/mm/yyyy" value="${esc(vn(v.ngay_tb))}"></label></div>
      <label class="bs-o bs-khi">Ưu điểm<textarea name="uu_diem" maxlength="3000">${esc(v.uu_diem||"")}</textarea></label>
      <label class="bs-o bs-khi">Hạn chế<textarea name="han_che" maxlength="3000">${esc(v.han_che||"")}</textarea></label>
      <label class="bs-o bs-khi">Kiến nghị<textarea name="kien_nghi" maxlength="3000">${esc(v.kien_nghi||"")}</textarea></label>
      <label class="bs-o">Cần bổ sung<textarea name="can_bo_sung" class="ngan" maxlength="1000">${esc(v.can_bo_sung||"")}</textarea></label>`);
    const f=k.f;
    // Đối tượng trong danh mục: tổ chức đảng trực thuộc theo khối, cơ quan tham mưu, giúp việc
    const danhMuc=()=>{const g=(o.khoi||[]).map(([kk,t])=>({ten:t,ds:d.units.filter(u=>u.khoi===kk).map(u=>({id:u.id,ten:u.ngan}))})).filter(x=>x.ds.length);
      if(d.coQuan.length)g.push({ten:"Cơ quan tham mưu, giúp việc của Đảng ủy",ds:d.coQuan.map(u=>({id:u.id,ten:u.ngan}))});return g;};
    const pd=phanDoan(k.c2.querySelector("[data-doan]"),{ds:doanTu(v.doan,[...(v.doi_tuong||[]),...(v.doi_tuong_cq||[])],v.dv_so,v.dv_cap_uy,v.dv_chuc_danh),
      cheDo:()=>"dm",loai:()=>f.loai.value,danhMuc,tenCua:id=>d.byId[id]?.ngan||d.tmById[id]?.ngan});
    let maChon=v.ma_bieu||"";
    const syncMa=()=>{const sel=f.ma_bieu;if(sel.options.length)maChon=sel.value;const ds=(o.maHopLe[f.chu_the.value]||{})[f.loai.value]||[];
      const opts=(f.loai.value==="kiem_soat_tai_san"?[["","Không thuộc Biểu thống kê"]]:[]).concat(ds.map(m=>[m,d.bieu[m]?.ten||m]));
      sel.innerHTML=opt(opts,opts.some(([m])=>m===maChon)?maChon:(opts[0]?.[0]??""));sel.closest("label").hidden=!opts.length||f.loai.value==="thuong_xuyen";};
    const sync=()=>{const tx=f.loai.value==="thuong_xuyen";k.tr.querySelectorAll(".bs-khi").forEach(e=>e.hidden=tx);k.c2.querySelector("[data-doan]").hidden=tx;k.c2.querySelector(".bs-tx").hidden=!tx;syncMa();pd.ve();};
    f.loai.addEventListener("change",sync);f.chu_the.addEventListener("change",()=>{syncMa();k.tr.querySelector(".bs-dau span").textContent=c?c.ten:CHU[f.chu_the.value];});sync();
    k.tr.querySelector("[data-huy]").addEventListener("click",()=>o.huy());
    if(c)nutXoa(k,c.ten,async()=>{const r=await call("ctkg_xoa",{id:c.id});if(r?.loi)throw Error(r.loi);o.xoa(c.id);});
    f.addEventListener("submit",async e=>{
      e.preventDefault();k.loi("");
      const ten=f.ten.value.trim(),tu=+f.tu_thang.value,den=+f.den_thang.value,loai=f.loai.value,tx=loai==="thuong_xuyen";
      if(ten.length<3){k.loi("Vui lòng nhập tên cuộc (ít nhất 3 ký tự).");f.ten.focus();return;}
      if(!tx&&den<tu){k.loi("Tháng kết thúc không được trước tháng bắt đầu.");f.den_thang.focus();return;}
      const nq=f.ngay_qd.value.trim(),nt=f.ngay_tb.value.trim(),iq=iso(nq),it=iso(nt);
      if(!tx&&nq&&!iq){k.loi("Ngày quyết định "+ngaySai(nq));f.ngay_qd.focus();return;}
      if(!tx&&nt&&!it){k.loi("Ngày thông báo kết luận "+ngaySai(nt));f.ngay_tb.focus();return;}
      if(iq&&it&&it<iq){k.loi("Ngày thông báo kết luận không được trước ngày quyết định.");f.ngay_tb.focus();return;}
      const dn=pd.lay();if(dn.loi&&!tx){k.loi(dn.loi);return;}
      const p={nam:d.nam,chu_the:f.chu_the.value,loai,ten,noi_dung:f.noi_dung.value,tu_thang:tu,den_thang:den,den_du_kien:f.den_du_kien.checked,
        chi_dao:f.chi_dao.value,tham_muu:f.tham_muu.value,doi_tuong:tx?[]:dn.dt,so_chua_ro:Math.max(0,Math.min(60,so(f.so_chua_ro.value)||0)),can_bo_sung:f.can_bo_sung.value,
        ma_bieu:tx?null:(f.ma_bieu.value||null),so_qd:f.so_qd.value,ngay_qd:iq,so_tb:f.so_tb.value,ngay_tb:it,
        dv_so:tx||dn.dv==null?"":String(dn.dv),dv_cap_uy:tx||dn.cu==null?"":String(dn.cu),dv_chuc_danh:tx?"":dn.cd,doan:tx?[]:dn.doan,
        uu_diem:f.uu_diem.value,han_che:f.han_che.value,kien_nghi:f.kien_nghi.value};
      if(c)p.id=c.id;
      const nut=f.querySelector(".luu");nut.disabled=true;nut.textContent="Đang lưu…";
      try{const r=await call("ctkg_luu",p);if(r?.loi){k.loi(r.loi);return;}toast(c?"Đã lưu thay đổi":"Đã thêm cuộc",ten);o.xong(r.id);}
      catch(x){k.loi(loiMay(x));}
      finally{nut.disabled=false;nut.textContent="Lưu";}
    });
    setTimeout(()=>(o.toiQD&&c?f.so_qd:f.ten).focus({preventScroll:true}),0);
    return k.tr;
  }

  /* ---------- Cuộc theo phiếu theo dõi (Mặt trận, đoàn thể, Hội đồng nhân dân, cơ quan tham mưu; Ủy ban Kiểm tra nhập thay) ---------- */
  const DOAN_THE=["doan_thanh_nien","hoi_phu_nu","hoi_cuu_chien_binh"];
  const CHU_DANG=["ban_thuong_vu","uy_ban_kiem_tra","van_phong_dang_uy","ban_xay_dung_dang"];
  function phieu(o){
    const T=o.T,c=o.c,r=c?.raw||{};
    const nhap=(T.Q.nhap||[]).filter(ch=>!["ban_thuong_vu"].includes(ch)&&(!o.nhom||T.nhomCua(ch)===o.nhom||(o.nhom==="mt"&&T.nhomCua(ch)==="dt")));
    const chu0=c?c.chu:(nhap[0]||"");
    const nam0=c?c.nam:o.nam;
    const v={chu:chu0,loai:c?c.loaiMa:"giam_sat",lv:c?c.lvMa:"",tu:c?c.tu:1,den:c?c.den:1,coVB:c?!!r.so_vb:true,lvb:r.loai_vb||"",so:r.so_vb||"",ngay:vn(r.ngay_vb),cq:r.co_quan_vb||"",trich:r.trich_yeu||"",ndTu:c&&!r.so_vb?c.nd:""};
    const laDang=ch=>CHU_DANG.includes(ch);
    const k=vo({tieuDe:c?"Cập nhật thông tin cuộc kiểm tra, giám sát":"Thêm cuộc kiểm tra, giám sát",phu:"",t1:"Thông tin cuộc",t2:"Đối tượng",t3:"Kết quả, thẩm định",
      trai:c?`<button type="button" class="xoa" data-xoa>Xóa cuộc</button>`:"",
      phai:`<button type="button" class="huy" data-huy>Hủy</button><button type="submit" class="huy" data-gui="0">Lưu</button><button type="submit" class="luu" data-gui="1">Lưu và gửi Ủy ban Kiểm tra thẩm định</button>`});
    const nams=[];for(let n=2025;n<=T.NAY+1;n++)nams.push([n,"Năm "+n]);if(!nams.some(x=>x[0]===nam0))nams.push([nam0,"Năm "+nam0]);
    them(k.c1,`<label class="bs-o">Chủ thể<select name="chu">${opt(nhap.map(ch=>[ch,T.tenChu(ch)]),v.chu)}</select></label>
      <div class="bs-hai"><label class="bs-o">Năm<select name="nam">${opt(nams,nam0)}</select></label><label class="bs-o">Loại<select name="loai"></select></label></div>
      <div class="bs-hai"><label class="bs-o">Lĩnh vực<select name="lv">${opt([["","Chọn lĩnh vực"],...Object.entries(T.LV)],v.lv)}</select></label><span></span></div>
      <div class="bs-hai"><label class="bs-o">Từ tháng<select name="tu">${thangOpt(v.tu)}</select></label><label class="bs-o">Đến tháng<select name="den">${thangOpt(v.den)}</select></label></div>
      <div class="bs-vb"><label class="bs-chk"><input type="checkbox" name="coVB"${v.coVB?" checked":""}> Theo văn bản căn cứ</label>
        <div data-vb><div class="bs-hai"><label class="bs-o">Loại văn bản<select name="lvb">${opt([["","Chọn loại văn bản"],...T.LVB.map(x=>[x,x])],v.lvb)}</select></label><label class="bs-o">Số và ký hiệu<input name="so" maxlength="60" value="${esc(v.so)}"></label></div>
        <label class="bs-o bs-ngay">Ngày ban hành<input name="ngay" maxlength="10" placeholder="dd/mm/yyyy" value="${esc(v.ngay)}"></label>
        <label class="bs-o">Cơ quan ban hành<select name="cq">${opt([["","Chọn cơ quan ban hành"],...T.CQ_BH.map(x=>[x,x])],v.cq)}</select></label>
        <label class="bs-o">Trích yếu<textarea name="trich" class="ngan" maxlength="600">${esc(v.trich)}</textarea></label></div>
        <label class="bs-o" data-ndtu>Nội dung kiểm tra, giám sát<textarea name="ndTu" maxlength="1000">${esc(v.ndTu)}</textarea></label></div>
      <div class="bs-nd"><span>Nội dung sẽ ghi trên Bảng theo dõi</span><p data-xem></p></div>`);
    them(k.c2,`<div data-doan></div><label class="bs-o" data-sodv hidden>Số đảng viên là đối tượng<input name="sodv" inputmode="numeric" value="${esc(c?.sodv??"")}"></label>`);
    const td=c?(DOAN_THE.includes(c.chu)&&r.tham_dinh&&r.tham_dinh!=="dat"?{cho:["Chờ Mặt trận thẩm định","cho"],tra:["Mặt trận trả lại","tra"]}[r.tham_dinh]:
      r.ubkt_tham_dinh?{cho:["Chờ Ủy ban Kiểm tra thẩm định","cho"],dat:["Ủy ban Kiểm tra thẩm định đạt","dat"],tra:["Ủy ban Kiểm tra trả lại","tra"]}[r.ubkt_tham_dinh]:null):null;
    them(k.c3,`<div class="bs-td" data-ttd><span class="btd-tt is-${td?td[1]:"nhat"}">${esc(td?td[0]:"Chưa gửi Ủy ban Kiểm tra")}</span>${(r.ubkt_tham_dinh==="tra"&&r.ubkt_y_kien)||(r.tham_dinh==="tra"&&r.y_kien_tham_dinh)?`<p>${esc(r.ubkt_tham_dinh==="tra"?r.ubkt_y_kien:r.y_kien_tham_dinh)}</p>`:""}</div>
      <label class="bs-o">Ưu điểm<textarea name="uu" maxlength="3000">${esc(c?.uu||"")}</textarea></label>
      <label class="bs-o">Hạn chế<textarea name="han" maxlength="3000">${esc(c?.han||"")}</textarea></label>
      <label class="bs-o">Kiến nghị<textarea name="kn" maxlength="3000">${esc(c?.kn||"")}</textarea></label>`);
    const f=k.f;
    const cheDo=()=>laDang(f.chu.value)?"dm":"ten";
    const danhMuc=()=>laDang(f.chu.value)?[{ten:"Tổ chức đảng trực thuộc",ds:T.TC.map(u=>({id:u.ma,ten:u.ten}))},{ten:"Cơ quan tham mưu, giúp việc của Đảng ủy",ds:T.CQTM.map(u=>({id:u.ma,ten:u.ten}))}]:[];
    const pd=phanDoan(k.c2.querySelector("[data-doan]"),{ds:doanTu(r.doan,laDang(chu0)?c?.dtMa:[],c?.sodv,r.dv_cap_uy,""),cheDo,loai:()=>f.loai.value,danhMuc,tenCua:id=>T.TEN[id]});
    // Cuộc cũ của khối ngoài Đảng đã chọn trong danh mục: đưa về tên đối tượng để ghi tiếp
    if(c&&!laDang(chu0)&&!(r.doan||[]).length&&c.dtMa.length){pd.ds[0].ten=c.dtMa.map(m=>({t:T.TEN[m]||m,ma:m}));pd.ve();}
    const chuanNgay=s=>{const i=iso(s);return i?vn(i):s.trim();};
    const ndP=()=>{if(!f.coVB.checked)return f.ndTu.value.trim();if(!f.lvb.value&&!f.so.value.trim())return "";const tr=f.trich.value.trim();
      return `${f.lvb.value} số ${f.so.value.trim()}${f.ngay.value.trim()?" ngày "+chuanNgay(f.ngay.value):""}${f.cq.value?" của "+f.cq.value:""}${tr?" "+(/^về /i.test(tr)?tr:"về "+tr):""}`;};
    const syncLoai=()=>{const ch=f.chu.value,ds=laDang(ch)?[["kiem_tra","Kiểm tra"],["giam_sat","Giám sát"]]:[["giam_sat","Giám sát"]];
      const cu=f.loai.value||v.loai;f.loai.innerHTML=opt(ds,ds.some(x=>x[0]===cu)?cu:ds[0][0]);
      const an=laDang(ch)||(DOAN_THE.includes(ch)&&!T.Q.ubkt_tham_dinh);const gui=k.tr.querySelector('[data-gui="1"]');gui.hidden=an;
      k.tr.querySelector('[data-gui="0"]').className=an?"luu":"huy";k.tr.querySelector("[data-ttd]").hidden=laDang(ch);
      k.tr.querySelector(".bs-dau span").textContent=T.tenChu(ch);pd.ve();};
    const syncVB=()=>{k.tr.querySelector("[data-vb]").hidden=!f.coVB.checked;k.tr.querySelector("[data-ndtu]").hidden=f.coVB.checked;k.tr.querySelector("[data-xem]").textContent=ndP()||"Chưa có nội dung";};
    f.chu.addEventListener("change",syncLoai);f.addEventListener("input",syncVB);f.addEventListener("change",syncVB);syncLoai();syncVB();
    k.tr.querySelector("[data-huy]").addEventListener("click",()=>o.huy());
    if(c)nutXoa(k,c.nd,async()=>{await call("tdn_xoa",{id:c.id});o.xoa(c.id);});
    let gui=false;k.tr.querySelectorAll("[data-gui]").forEach(b=>b.addEventListener("click",()=>{gui=b.dataset.gui==="1";}));
    f.addEventListener("submit",async e=>{
      e.preventDefault();k.loi("");
      const ch=f.chu.value,tu=+f.tu.value,den=+f.den.value,nd=ndP();
      if(!ch){k.loi("Chọn chủ thể.");return;}
      if(!f.lv.value){k.loi("Chọn lĩnh vực.");f.lv.focus();return;}
      if(den<tu){k.loi("Tháng kết thúc không được trước tháng bắt đầu.");f.den.focus();return;}
      if(f.coVB.checked){if(!f.lvb.value||!f.so.value.trim()||!f.cq.value||!f.trich.value.trim()){k.loi("Nhập đủ loại văn bản, số và ký hiệu, cơ quan ban hành, trích yếu.");return;}
        if(f.ngay.value.trim()&&!iso(f.ngay.value)){k.loi("Ngày ban hành "+ngaySai(f.ngay.value));f.ngay.focus();return;}}
      if(nd.length<6){k.loi("Nhập nội dung kiểm tra, giám sát (ít nhất 6 ký tự).");return;}
      const dn=pd.lay();if(dn.loi){k.loi(dn.loi);return;}
      if(!dn.dt.length&&!dn.coTen){k.loi(laDang(ch)?"Chọn ít nhất một đối tượng.":"Ghi tên ít nhất một đối tượng.");return;}
      const p={id:c?.id||null,nam:+f.nam.value,chu_the:ch,loai:f.loai.value,linh_vuc:f.lv.value,noi_dung:nd,
        loai_vb:f.coVB.checked?f.lvb.value:"",so_vb:f.coVB.checked?f.so.value.trim():"",ngay_vb:f.coVB.checked?(iso(f.ngay.value)||""):"",co_quan_vb:f.coVB.checked?f.cq.value:"",trich_yeu:f.coVB.checked?f.trich.value.trim():"",
        tu_thang:tu,den_thang:den,doi_tuong:dn.dt,so_dang_vien:dn.dv==null?"":String(dn.dv),dv_cap_uy:dn.cu==null?"":String(dn.cu),doan:dn.doan,
        uu_diem:f.uu.value,han_che:f.han.value,kien_nghi:f.kn.value,gui:gui&&!laDang(ch)};
      const nuts=[...k.tr.querySelectorAll("[data-gui]")];nuts.forEach(b=>b.disabled=true);
      try{const kq=await call("tdn_luu",p);toast(p.gui?"Đã lưu và gửi thẩm định":"Đã lưu",nd);o.xong(kq.id);}
      catch(x){k.loi(loiMay(x));}
      finally{nuts.forEach(b=>b.disabled=false);}
    });
    return k.tr;
  }

  /* ---------- Ủy ban Kiểm tra thẩm định: đối chiếu tên đối tượng với danh mục ---------- */
  function thamDinh(o){
    const T=o.T,c=o.c,r=c.raw||{};
    const doan=(r.doan||[]).length?r.doan:[{tv:null,ten:c.dtMa.map(m=>({t:T.TEN[m]||m,ma:m}))}];
    const DM=[...T.TC.map(u=>({id:u.ma,ten:u.ten,g:"Tổ chức đảng trực thuộc"})),...T.CQ.map(u=>({id:u.ma,ten:u.ten,g:"Cơ quan, đơn vị chính quyền"}))];
    const doan2=Math.max(1,doan.length);
    const goiY=t=>{const f=fold(t);const x=DM.find(u=>fold(u.ten)===f)||DM.find(u=>f.length>4&&(fold(u.ten).includes(f)||f.includes(fold(u.ten))));return x?x.id:null;};
    const chon=(ma)=>`<option value="__"${ma==null?" selected":""}>Chọn trong danh mục</option>`+["Tổ chức đảng trực thuộc","Cơ quan, đơn vị chính quyền"].map(g=>`<optgroup label="${g}">${DM.filter(u=>u.g===g).map(u=>`<option value="${esc(u.id)}"${u.id===ma?" selected":""}>${esc(u.ten)}</option>`).join("")}</optgroup>`).join("")+`<option value=""${ma===""?" selected":""}>Không thuộc danh mục</option>`;
    const dong=doan.flatMap((d,i)=>(d.ten||[]).map((x,j)=>({i,j,t:x.t,ma:x.ma!=null?x.ma:goiY(x.t),dn:tenDoan(d.tv,c.loaiMa,i)})));
    const k=vo({tieuDe:"Thẩm định kết quả giám sát",phu:T.tenChu(c.chu),t1:"Đối chiếu đối tượng với danh mục",t2:"Kết quả do đơn vị báo cáo",t3:"Ý kiến thẩm định",lop:"tdo-luoi",
      trai:`<span class="tdo-con" data-con></span>`,phai:`<button type="button" class="huy" data-huy>Đóng</button><button type="submit" class="huy" data-kq="tra">Trả lại</button><button type="submit" class="luu" data-kq="dat">Thẩm định đạt</button>`});
    them(k.c1,dong.length?`<table class="tdo-bang"><thead><tr><th>Tên do đơn vị ghi</th><th></th><th>Đối tượng trong danh mục</th></tr></thead><tbody>${dong.map((x,n)=>(n===0||dong[n-1].i!==x.i?`<tr class="tdo-nhom"><td colspan="3">${esc(x.dn)}</td></tr>`:"")+`<tr><td class="tdo-ten">${esc(x.t)}</td><td><span class="tdo-mui">→</span></td><td><select class="tdo-chon" data-n="${n}">${chon(x.ma)}</select></td></tr>`).join("")}</tbody></table>`
      :`<p class="bs-tx">Cuộc chưa ghi tên đối tượng.</p>`);
    const tong=doan.reduce((a,d)=>({dv:a.dv+(+d.dv||0),cu:a.cu+(+d.cu||0)}),{dv:0,cu:0});
    them(k.c2,`<div class="dg-tong"><div><b>${doan2}</b><span>Đoàn, Tổ</span></div><div><b>${dong.length}</b><span>Đối tượng</span></div><div><b>${(r.doan||[]).length?tong.dv:(c.sodv??0)}</b><span>Đảng viên</span></div><div><b>${r.dv_cap_uy??tong.cu}</b><span>Cấp ủy viên</span></div></div>
      <div class="tdo-kq"><b>Nội dung:</b> ${esc(c.nd)}</div>${c.uu?`<div class="tdo-kq"><b>Ưu điểm:</b> ${esc(c.uu)}</div>`:""}${c.han?`<div class="tdo-kq"><b>Hạn chế:</b> ${esc(c.han)}</div>`:""}${c.kn?`<div class="tdo-kq"><b>Kiến nghị:</b> ${esc(c.kn)}</div>`:""}`);
    them(k.c3,`<div class="bs-td"><span class="btd-tt is-${r.ubkt_tham_dinh==="dat"?"dat":r.ubkt_tham_dinh==="tra"?"tra":"cho"}">${r.ubkt_tham_dinh==="dat"?"Ủy ban Kiểm tra thẩm định đạt":r.ubkt_tham_dinh==="tra"?"Ủy ban Kiểm tra trả lại":"Chờ Ủy ban Kiểm tra thẩm định"}</span></div>
      <label class="bs-o">Ý kiến<textarea name="yk" maxlength="1000" placeholder="Bắt buộc khi trả lại">${esc(r.ubkt_y_kien||"")}</textarea></label>`);
    const f=k.f;
    const con=()=>[...f.querySelectorAll(".tdo-chon")].filter(s=>s.value==="__").length;
    const veCon=()=>{const n=con(),el=k.tr.querySelector("[data-con]");el.textContent=n?`Còn ${n} đối tượng chưa đối chiếu`:"Đã đối chiếu đủ đối tượng";el.classList.toggle("xong",!n);k.tr.querySelector('[data-kq="dat"]').disabled=n>0;};
    f.addEventListener("change",veCon);veCon();
    k.tr.querySelector("[data-huy]").addEventListener("click",()=>o.huy());
    let kq="dat";k.tr.querySelectorAll("[data-kq]").forEach(b=>b.addEventListener("click",()=>{kq=b.dataset.kq;}));
    f.addEventListener("submit",async e=>{
      e.preventDefault();k.loi("");
      const yk=f.yk.value.trim();if(kq==="tra"&&!yk){k.loi("Ghi lý do trả lại.");f.yk.focus();return;}
      const dc=doan.map((d,i)=>(d.ten||[]).map((_,j)=>{const n=dong.findIndex(x=>x.i===i&&x.j===j);const vv=f.querySelector(`.tdo-chon[data-n="${n}"]`)?.value;return vv==="__"||vv==null?null:vv;}));
      const nuts=[...k.tr.querySelectorAll("[data-kq]")];nuts.forEach(b=>b.disabled=true);
      try{await call("tdn_ubkt_tham_dinh",{id:c.id,ket_qua:kq,y_kien:yk,doi_chieu:dc});toast(kq==="dat"?"Đã thẩm định đạt":"Đã trả lại",c.nd);o.xong(c.id);}
      catch(x){k.loi(loiMay(x));nuts.forEach(b=>b.disabled=false);veCon();}
    });
    return k.tr;
  }

  window.KhungCuoc={ct,phieu,thamDinh,tenDoan};
})();
