/* Thành phần dùng chung cho các trang tổng quan dạng lưới thẻ biểu đồ
   (Tổng quan nhiệm vụ, Theo dõi Nghị quyết), cùng ngôn ngữ thiết kế với Tổng quan kiểm tra, giám sát. */
(function(){
  "use strict";
  const esc=v=>String(v??"").replace(/[&<>'"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;","'":"&#39;",'"':"&quot;"}[c]));
  const MAU={xanhLa:"#12B76A",xanh:"#2E90FA",cam:"#F79009",do:"#F04438",xam:"#98A2B3",tim:"#7A5AF8",lam:"#06AED4",nen:"#EEF1F5"};
  const TEN_DON_VI={"BCHQS":"Ban Chỉ huy Quân sự phường","Đảng uỷ - BCH Công an phường":"Đảng ủy Công an phường","HĐND":"Hội đồng nhân dân phường",
    "MTTQ":"Ủy ban Mặt trận Tổ quốc Việt Nam phường","UBKT":"Ủy ban Kiểm tra Đảng ủy","UBND Phường":"Ủy ban nhân dân phường","VPĐU":"Văn phòng Đảng ủy"};
  const tenDonVi=v=>TEN_DON_VI[v]||String(v||"Chưa giao đơn vị");
  /* Đầu thẻ: nhãn nhỏ, số lớn, nhãn phụ, nút bên phải */
  function dau(nhan,so,phu="",tone="deu",nut=""){
    return `<div class="tqx-dau"><div class="tqx-dau-chu"><small>${esc(nhan)}</small><div class="tqx-so"><span>${so}</span>${phu?`<em class="tqx-chip is-${tone}">${phu}</em>`:""}</div></div>${nut?`<div class="tqx-nut">${nut}</div>`:""}</div>`;
  }
  /* Vòng tròn: parts=[[giá trị, màu, nhãn]] */
  function vong(parts,tong,chu1,chu2){
    const R=38,C=2*Math.PI*R;let off=0;
    const cung=parts.map(([v,m,nhan],i)=>{if(!v)return"";const l=v/Math.max(1,tong)*C;const s=`<circle cx="50" cy="50" r="${R}" fill="none" stroke="${m}" stroke-width="12" stroke-dasharray="${Math.max(0,l-1.5).toFixed(2)} ${C.toFixed(2)}" stroke-dashoffset="${(-off).toFixed(2)}" transform="rotate(-90 50 50)" style="animation-delay:${i*80}ms"><title>${esc(nhan||"")}: ${v}</title></circle>`;off+=l;return s;}).join("");
    return `<svg viewBox="0 0 100 100" class="tqx-vong" aria-hidden="true"><circle cx="50" cy="50" r="${R}" fill="none" stroke="${MAU.nen}" stroke-width="12"/>${cung}<text x="50" y="48" text-anchor="middle" class="d1">${esc(chu1)}</text><text x="50" y="62" text-anchor="middle" class="d2">${esc(chu2)}</text></svg>`;
  }
  /* Biểu đồ đường theo phần trăm */
  let soDuong=0;
  function duong(vals,nhan,dv="%",w=320,h=130){
    const id="tqxg"+(++soDuong),n=vals.length,max=100,x=i=>n===1?w/2:14+i*(w-28)/(n-1),y=v=>h-22-v/max*(h-40);
    const pts=vals.map((v,i)=>`${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
    let len=0;for(let i=1;i<n;i++)len+=Math.hypot(x(i)-x(i-1),y(vals[i])-y(vals[i-1]));
    return `<svg class="tqx-duong" viewBox="0 0 ${w} ${h}" style="--l:${Math.ceil(len)||1}" role="img" aria-label="${esc(nhan.map((t,i)=>t+": "+vals[i]+dv).join(", "))}">`+[50,100].map(f=>`<line x1="0" x2="${w}" y1="${y(f)}" y2="${y(f)}" stroke="${MAU.nen}"/>`).join("")+
      `<defs><linearGradient id="${id}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${MAU.xanh}" stop-opacity=".28"/><stop offset="1" stop-color="${MAU.xanh}" stop-opacity="0"/></linearGradient></defs>`+
      (n>1?`<polygon class="vung" points="${x(0)},${h-22} ${pts} ${x(n-1)},${h-22}" fill="url(#${id})"/><polyline class="ve" points="${pts}"/>`:"")+
      vals.map((v,i)=>`<g class="dg"><circle class="diem" cx="${x(i)}" cy="${y(v)}" r="3.5"/><text x="${x(i)}" y="${h-6}" text-anchor="middle">${esc(nhan[i])}</text><g class="nhan"><rect x="${x(i)-24}" y="${y(v)-28}" width="48" height="19" rx="3"/><text x="${x(i)}" y="${y(v)-15}" text-anchor="middle">${v}${dv}</text></g></g>`).join("")+"</svg>";
  }
  /* Thanh chồng: parts=[[giá trị, màu, nhãn]] */
  const chong=(parts,tre=0)=>`<div class="tqx-chong">${parts.map(([v,m,nhan],i)=>v?`<span style="flex:${v};background:${m};animation-delay:${tre+i*50}ms" title="${esc(nhan||"")}: ${v}"></span>`:"").join("")||`<span style="flex:1;background:${MAU.nen}"></span>`}</div>`;
  const chuGiai=ds=>`<div class="tqx-gn">${ds.map(([t,m])=>`<span><i style="background:${m}"></i>${esc(t)}</span>`).join("")}</div>`;
  window.tqx={esc,MAU,tenDonVi,dau,vong,duong,chong,chuGiai};
})();
