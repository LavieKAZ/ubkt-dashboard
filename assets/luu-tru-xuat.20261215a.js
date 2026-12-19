/* Tải danh sách nhiệm vụ đã lưu trữ (Thông báo kết luận, Ý kiến chỉ đạo TTĐU trước ngày 15/12/2026) ra tệp bảng tính.
   Chỉ Quản trị, Văn phòng Đảng ủy, Ủy ban Kiểm tra thấy nút; máy chủ kiểm quyền lần nữa. */
(function(){
  "use strict";
  const LIB="./assets/vendor/xlsx-js-style-1.2.0.min.js";
  let libPromise=null;
  const allowed=()=>{const r=(typeof currentProfile!=="undefined"&&currentProfile)?currentProfile.role:null;return ["admin","vpdu","ubkt"].includes(r);};
  function syncButton(){const b=document.getElementById("taskArchiveExportBtn");if(b)b.hidden=!allowed();}
  function loadLib(){
    if(window.XLSX)return Promise.resolve(window.XLSX);
    if(!libPromise)libPromise=new Promise((resolve,reject)=>{const s=document.createElement("script");s.src=LIB;s.onload=()=>resolve(window.XLSX);s.onerror=()=>{libPromise=null;reject(new Error("lib"));};document.head.appendChild(s);});
    return libPromise;
  }
  const TT={"đang thực hiện":"Đang thực hiện","hoàn thành":"Hoàn thành","chưa thực hiện":"Chưa thực hiện","tạm dừng":"Tạm dừng"};
  const fmtDate=v=>{if(!v)return "";const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(String(v));return m?`${m[3]}/${m[2]}/${m[1]}`:String(v);};
  const cap=v=>{const s=String(v||"").trim();return TT[s.toLowerCase()]||(s?s.charAt(0).toUpperCase()+s.slice(1):"");};
  async function xuat(button){
    if(!allowed())return;
    const toast=(t,b)=>typeof showModuleToast==="function"&&showModuleToast(t,b);
    if(button){button.disabled=true;button.setAttribute("aria-busy","true");}
    try{
      const [XLSX,res]=await Promise.all([loadLib(),getSupabaseClient().rpc("xuat_nhiem_vu_luu_tru")]);
      if(res.error)throw res.error;
      const rows=res.data||[];
      if(!rows.length){toast("Chưa có dữ liệu lưu trữ","");return;}
      const head=["STT","Nguồn","Văn bản","Nội dung nhiệm vụ","Đơn vị chủ trì","Đơn vị phối hợp","Thời hạn","Kết quả thực hiện","Tình trạng thực hiện","Kết quả thẩm định","Ngày nhập"];
      const title=[["DANH SÁCH NHIỆM VỤ ĐÃ LƯU TRỮ"],[`Thông báo kết luận, ý kiến chỉ đạo của Thường trực Đảng ủy được theo dõi đến ngày 15/12/2026 (${rows.length} nhiệm vụ)`],[]];
      const body=rows.map((r,i)=>[i+1,r.nguon||"",r.van_ban||"",r.noi_dung||"",r.don_vi_chu_tri||"",r.don_vi_phoi_hop||"",fmtDate(r.thoi_han),r.ket_qua||"",cap(r.tinh_trang),r.tham_dinh||"",fmtDate(r.ngay_tao)]);
      const ws=XLSX.utils.aoa_to_sheet([...title,head,...body]);
      ws["!cols"]=[6,18,34,70,22,22,12,60,16,16,12].map(w=>({wch:w}));
      ws["!merges"]=[{s:{r:0,c:0},e:{r:0,c:10}},{s:{r:1,c:0},e:{r:1,c:10}}];
      ws["!autofilter"]={ref:XLSX.utils.encode_range({s:{r:3,c:0},e:{r:3+body.length,c:10}})};
      const font={name:"Times New Roman",sz:12};const border={top:{style:"thin",color:{rgb:"BFBFBF"}},bottom:{style:"thin",color:{rgb:"BFBFBF"}},left:{style:"thin",color:{rgb:"BFBFBF"}},right:{style:"thin",color:{rgb:"BFBFBF"}}};
      const range=XLSX.utils.decode_range(ws["!ref"]);
      for(let R=range.s.r;R<=range.e.r;R++)for(let C=range.s.c;C<=range.e.c;C++){
        const ref=XLSX.utils.encode_cell({r:R,c:C});const cell=ws[ref];if(!cell)continue;
        if(R===0)cell.s={font:{...font,sz:14,bold:true},alignment:{horizontal:"center"}};
        else if(R===1)cell.s={font:{...font,italic:true},alignment:{horizontal:"center",wrapText:true}};
        else if(R===3)cell.s={font:{...font,bold:true,color:{rgb:"FFFFFF"}},fill:{fgColor:{rgb:"064BC6"}},alignment:{horizontal:"center",vertical:"center",wrapText:true},border};
        else if(R>3)cell.s={font,alignment:{vertical:"top",wrapText:true,horizontal:[0,6,10].includes(C)?"center":"left"},border};
      }
      ws["!rows"]=[{hpt:22},{hpt:20},{hpt:6},{hpt:32}];
      ws["!freeze"]={xSplit:0,ySplit:4};
      const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,"Nhiệm vụ lưu trữ");
      wb.Workbook={Views:[{}]};ws["!views"]=[{state:"frozen",ySplit:4,topLeftCell:"A5"}];
      XLSX.writeFile(wb,"Nhiem-vu-luu-tru-den-15-12-2026.xlsx");
      toast("Đã tải danh sách",`${rows.length} nhiệm vụ đã lưu trữ.`);
    }catch(e){
      toast("Chưa tải được danh sách","Vui lòng thử lại sau.");
    }finally{
      if(button){button.disabled=false;button.removeAttribute("aria-busy");}
    }
  }
  window.xuatNhiemVuLuuTru=xuat;
  document.addEventListener("click",()=>setTimeout(syncButton,0),{capture:true,once:true});
  const timer=setInterval(()=>{syncButton();if(typeof currentProfile!=="undefined"&&currentProfile)clearInterval(timer);},800);
  window.addEventListener("hashchange",syncButton);
})();
