
const SB=(window.UBKT_SUPABASE_URL||'').trim();
const KEY=(window.UBKT_SUPABASE_ANON_KEY||'').trim();
async function sbGet(tbl,qs){
  const token=window.__UBKT_AUTH_SESSION__?.access_token;
  if(!token) throw new Error('Phiên đăng nhập không hợp lệ.');
  const response=await fetch(SB+'/rest/v1/'+tbl+(qs?'?'+qs:''),{
    headers:{'Content-Type':'application/json','apikey':KEY,'Authorization':'Bearer '+token}
  });
  if(!response.ok) throw new Error('Không thể đọc dữ liệu ('+response.status+').');
  return response.json();
}

function esc(s){return String(s??'').replace(/[&<>"]/g,function(x){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[x];});}
const fmtDt=s=>{try{return new Date(s).toLocaleString('vi-VN',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'});}catch{return'—';}};
const fmtDate=s=>{if(!s)return'—';const d=new Date(s+'T00:00:00');return`${d.getDate().toString().padStart(2,'0')}/${(d.getMonth()+1).toString().padStart(2,'0')}/${d.getFullYear()}`;};
const sv=(...ks)=>r=>ks.reduce((s,k)=>s+Number(r[k]||0),0);

let orgs=[],reports=[],curYear=new Date().getFullYear(),activeKpi=null,curTab='org';

function init(){
  const open=()=>showApp({
    name:window.__UBKT_AUTH_PROFILE__?.full_name||window.__UBKT_AUTH_PROFILE__?.email||'Quản trị UBKT',
    u:window.__UBKT_AUTH_PROFILE__?.email||''
  });
  if(window.__UBKT_AUTH_READY__) open();
  else window.addEventListener('ubkt-auth-ready',open,{once:true});
}
function showLoginPage(){
  location.href='/bao-cao-ktgs/#ubkt';
}
function doLogin(){
  showLoginPage();
}
async function doLogout(){
  await window.__UBKT_SUPABASE_CLIENT__?.auth.signOut();
  location.href='index.html';
}
async function showApp(s){
  document.getElementById('authPage').classList.add('hidden');
  document.getElementById('appMain').classList.remove('hidden');
  document.getElementById('uEmail').textContent=s.name||s.u;
  document.getElementById('btnOut').classList.remove('hidden');
  const yr=new Date().getFullYear();
  document.getElementById('fYear').innerHTML=[yr+1,yr,yr-1].map(y=>`<option value="${y}"${y===yr?' selected':''}>${y}</option>`).join('');
  curYear=yr;
  await loadOrgs();await loadData();
}

/* ── DATA ── */
async function loadOrgs(){
  const data=await sbGet('ubkt_base_orgs','select=id,data&order=data->order.asc');
  orgs=(data||[]).map(r=>({id:r.id,name:r.data?.name||r.id,type:r.data?.type||'',order:Number(r.data?.order??9999)})).sort((a,b)=>a.order-b.order||a.name.localeCompare(b.name,'vi',{numeric:true}));
}
async function loadData(){
  const yr=parseInt(document.getElementById('fYear').value)||curYear;
  curYear=yr;
  const data=await sbGet('ubkt_ptdl_monthly','year=eq.'+yr+'&order=submitted_at.desc');
  reports=data||[];
  const prs=[...new Set(reports.map(r=>r.period_text).filter(Boolean))];
  const cp=document.getElementById('fPeriod').value;
  document.getElementById('fPeriod').innerHTML=`<option value="">Tất cả kỳ</option>`+prs.map(p=>`<option value="${esc(p)}"${cp===p?' selected':''}>${esc(p)}</option>`).join('');
  renderAll();
}
async function reload(){await loadData();showToast('Đã làm mới');}
function onFilter(){const yr=parseInt(document.getElementById('fYear').value)||curYear;if(yr!==curYear){loadData();return;}renderAll();}
function switchTab(t){
  curTab=t;
  ['org','ptdl','ns'].forEach(x=>{
    document.getElementById('panel'+x.charAt(0).toUpperCase()+x.slice(1)).classList.toggle('hidden',x!==t);
    document.getElementById('tab'+x.charAt(0).toUpperCase()+x.slice(1)).classList.toggle('active',x===t);
  });
}

/* ── RENDER ── */
function getFiltered(){
  const pr=document.getElementById('fPeriod').value;
  const tp=document.getElementById('fType')?document.getElementById('fType').value:'';
  const ot=document.getElementById('fOrgType').value;
  const st=document.getElementById('fStatus').value;
  const rs=reports.filter(r=>(!pr||r.period_text===pr));
  const byOrg={};rs.forEach(r=>{if(!byOrg[r.org_id]||r.submitted_at>byOrg[r.org_id].submitted_at)byOrg[r.org_id]=r;});
  const vis=orgs.filter(o=>{
    if(ot&&o.type!==ot)return false;
    const r=byOrg[o.id];
    if(st==='ok'&&!r)return false;
    if(st==='miss'&&r)return false;
    const tKL=r?sv('f_khien_trach','f_canh_cao','f_cach_chuc','f_khai_tru')(r):0;
    const tVP=r?(r.b_dv_dhvp||0):0;
    if(st==='alert'&&!(tKL>0||tVP>0))return false;
    return true;
  });
  return{rs,byOrg,vis};
}
function renderAll(){
  const{rs,byOrg,vis}=getFiltered();
  renderKPI(byOrg,rs);
  renderGrid(vis,byOrg);
  renderPTDL(rs);
  renderNS(byOrg);
  document.getElementById('secTitle').textContent='Cơ sở Đảng';
  document.getElementById('secSub').textContent=`${vis.length}/${orgs.length} đơn vị`;
}

function renderKPI(byOrg,rs){
  const sub=new Set(rs.map(r=>r.org_id)).size;
  const mis=Math.max(orgs.length-sub,0);
  const tKT=rs.reduce((s,r)=>s+(r.a_dv_kt||0)+(r.b_dv_dhvp||0),0);
  const tKL=rs.reduce((s,r)=>s+sv('f_khien_trach','f_canh_cao','f_cach_chuc','f_khai_tru')(r),0);
  const items=[
    {c:'var(--teal)',icon:'✓',val:sub,lbl:'Đã nộp báo cáo',pct:`${Math.round(sub/Math.max(orgs.length,1)*100)}%`,key:'ok'},
    {c:'var(--red)',icon:'⊘',val:mis,lbl:'Chưa nộp',pct:mis>0?`${mis} đơn vị`:'Đủ',key:'miss'},
    {c:'var(--blue)',icon:'🔍',val:tKT,lbl:'Tổng đảng viên kiểm tra',pct:'KT+DHVP',key:'kt'},
    {c:'var(--red)',icon:'⚖',val:tKL,lbl:'Tổng thi hành kỷ luật',pct:tKL>0?'Cần theo dõi':'Không phát sinh',key:'kl'},
  ];
  document.getElementById('kpiGrid').innerHTML=items.map(x=>`
    <div class="kpi ${activeKpi===x.key?'active':''}" style="--c:${x.c}" onclick="kpiClick('${x.key}')">
      <div class="kpi-icon" style="font-size:16px">${x.icon}</div>
      <div class="kpi-val">${x.val}</div>
      <div class="kpi-lbl">${x.lbl}</div>
      <div class="kpi-pct">${x.pct}</div>
    </div>`).join('');
}
function kpiClick(k){
  if(activeKpi===k){activeKpi=null;document.getElementById('fStatus').value='';}
  else{activeKpi=k;const m={ok:'ok',miss:'miss',kl:'alert',kt:''};document.getElementById('fStatus').value=m[k]||'';}
  renderAll();
}

function renderGrid(vis,byOrg){
  const el=document.getElementById('orgGrid');
  if(!vis.length){el.innerHTML=`<div class="empty"><div class="empty-icon">🔍</div><div class="empty-text">Không có kết quả</div><div class="empty-sub">Thử thay đổi bộ lọc</div></div>`;return;}
  el.innerHTML=vis.map(o=>{
    const r=byOrg[o.id];
    if(!r) return `<div class="oc"><div class="oc-bar oc-bar-miss"></div>
      <div class="oc-top"><div><div class="oc-name">${esc(o.name)}</div><div class="oc-type">${esc(o.type)}</div></div>
      <span class="badge b-miss">⊘ Chưa nộp</span></div></div>`;
    const tKL=sv('f_khien_trach','f_canh_cao','f_cach_chuc','f_khai_tru')(r);
    const tVP=r.b_dv_dhvp||0;
    const barCls=tKL>0?'alert':tVP>0?'warn':'ok';
    const bdgCls=tKL>0?'b-alert':tVP>0?'b-warn':'b-ok';
    const bdgTxt=tKL>0?`⚖ ${tKL} KL`:tVP>0?`⚠ ${tVP} VP`:'✓ Đạt';
    const pills=[];
    if(r.a_dv_kt) pills.push(`<span class="pill p-blue">KT ${r.a_dv_kt} ĐV</span>`);
    if(r.c_so_cuoc) pills.push(`<span class="pill p-teal">GS ${r.c_so_cuoc} cuộc</span>`);
    if(tVP) pills.push(`<span class="pill p-gold">${tVP} DHVP</span>`);
    if(r.e_phan_anh||r.e_to_cao||r.e_khieu_nai) pills.push(`<span class="pill p-gold">${(r.e_phan_anh||0)+(r.e_to_cao||0)+(r.e_khieu_nai||0)} phát sinh</span>`);
    if(tKL) pills.push(`<span class="pill p-red">⚖ ${tKL} KL</span>`);
    if(!pills.length) pills.push(`<span class="pill p-muted">Không phát sinh</span>`);
    return `<div class="oc"><div class="oc-bar oc-bar-${barCls}"></div>
      <div class="oc-top">
        <div><div class="oc-name">${esc(o.name)}</div>
        <div class="oc-type">${esc(o.type)} · ${esc(r.period_text||'—')}</div></div>
        <span class="badge ${bdgCls}">${bdgTxt}</span>
      </div>
      <div class="oc-foot">
        <div class="oc-pills">${pills.join('')}</div>
        <button class="btn btn-ghost btn-sm" onclick="openDetail('${esc(r.id)}')">Chi tiết →</button>
      </div>
    </div>`;
  }).join('');
}

function renderPTDL(rs){
  if(!rs.length){document.getElementById('ptdlAggregate').innerHTML='<div style="color:var(--muted);text-align:center;padding:20px;font-size:13px">Chưa có dữ liệu trong kỳ này.</div>';return;}
  const sum=k=>rs.reduce((s,r)=>s+Number(r[k]||0),0);
  const groups=[
    {title:'A — Kiểm tra Điều 30',color:'var(--blue)',items:[
      {lbl:'Tổ chức đảng được KT',k:'a_tcd_kt'},{lbl:'Đảng viên được KT',k:'a_dv_kt'},
      {lbl:'KL: Tốt',k:'a_kl_tot'},{lbl:'KL: Vi phạm',k:'a_kl_chuatot'},{lbl:'KL: Thi hành KL',k:'a_kl_thkl',alert:true},
    ]},
    {title:'B — Kiểm tra Dấu hiệu vi phạm',color:'#7C3AED',items:[
      {lbl:'TCĐ DHVP',k:'b_tcd_dhvp'},{lbl:'Đảng viên DHVP',k:'b_dv_dhvp'},
      {lbl:'KL: Chưa đến mức KL',k:'b_kl_chua'},{lbl:'KL: Thi hành KL',k:'b_kl_thkl',alert:true},
    ]},
    {title:'C — Giám sát chuyên đề',color:'var(--teal)',items:[
      {lbl:'Số cuộc giám sát',k:'c_so_cuoc'},{lbl:'ĐV/TCĐ được GS',k:'c_so_dv'},
      {lbl:'KQ: Tốt',k:'c_kl_tot'},{lbl:'KQ: Hạn chế',k:'c_kl_hanche'},{lbl:'Chuyển KT DHVP',k:'c_chuyen_kt',alert:true},
    ]},
    {title:'D — Giám sát thường xuyên',color:'#0891B2',items:[{lbl:'Nội dung nhắc nhở',k:'d_nhacnho'}]},
    {title:'E — Phản ánh / Tố cáo / Khiếu nại',color:'var(--gold)',items:[
      {lbl:'Phản ánh, kiến nghị',k:'e_phan_anh'},{lbl:'Tố cáo',k:'e_to_cao'},{lbl:'Khiếu nại',k:'e_khieu_nai'},
    ]},
    {title:'F — Thi hành kỷ luật đảng viên',color:'var(--red)',items:[
      {lbl:'Khiển trách',k:'f_khien_trach'},{lbl:'Cảnh cáo',k:'f_canh_cao'},
      {lbl:'Cách chức',k:'f_cach_chuc',alert:true},{lbl:'Khai trừ',k:'f_khai_tru',alert:true},
    ]},
    {title:'G — Theo dõi khắc phục',color:'#374151',items:[
      {lbl:'Cần khắc phục',k:'g_so_nd'},{lbl:'Đã hoàn thành',k:'g_hoan_thanh'},
    ]},
  ];
  document.getElementById('ptdlAggregate').innerHTML=groups.map(g=>`
    <div style="margin-bottom:16px">
      <div style="font-size:12px;font-weight:900;color:${g.color};text-transform:uppercase;letter-spacing:.05em;margin-bottom:8px;padding-left:4px;border-left:3px solid ${g.color};padding:4px 0 4px 10px">${g.title}</div>
      <div class="ag-grid">
        ${g.items.map(it=>{const v=sum(it.k);return`<div class="ag-item">
          <div class="ag-lbl">${it.lbl}</div>
          <div class="ag-val${v>0&&it.alert?' al':v>0?' nz':''}">${v}</div>
        </div>`;}).join('')}
      </div>
    </div>`).join('');
}

function renderNS(byOrg){
  const dbReports=Object.values(byOrg).filter(function(r){return r.org_type==='Đảng bộ'&&r.ns_cn_hoten;});
  const el=document.getElementById('nsContent');
  if(!dbReports.length){el.innerHTML='<div style="color:var(--muted);text-align:center;padding:20px;font-size:13px">Chưa có Đảng bộ nào nộp dữ liệu nhân sự UBKT.</div>';return;}
  el.innerHTML=dbReports.map(function(r){
    var rows='';
    if(r.ns_cn_hoten) rows+='<tr><td><span class="ns-cv cn">CN</span></td><td><b>'+esc(r.ns_cn_hoten)+'</b></td><td>'+esc(r.ns_cn_dotuoi||'—')+'</td><td>'+esc(r.ns_cn_cm||'—')+'</td><td>'+esc(r.ns_cn_llct||'—')+'</td><td style="color:var(--muted)">'+esc(r.ns_cn_ngach||'—')+'</td></tr>';
    if(r.ns_pct_hoten) rows+='<tr><td><span class="ns-cv pct">PCT</span></td><td><b>'+esc(r.ns_pct_hoten)+'</b></td><td>'+esc(r.ns_pct_dotuoi||'—')+'</td><td>'+esc(r.ns_pct_cm||'—')+'</td><td>'+esc(r.ns_pct_llct||'—')+'</td><td style="color:var(--muted)">'+esc(r.ns_pct_ngach||'—')+'</td></tr>';
    if(r.ns_uv_tong>0) rows+='<tr><td><span class="ns-cv uv">UV</span></td><td colspan="2">Tổng: <b>'+r.ns_uv_tong+'</b> · CT: <b>'+( r.ns_uv_ct||0)+'</b> · KN: <b>'+( r.ns_uv_kn||0)+'</b></td><td colspan="3" style="color:var(--muted);font-size:11px">—</td></tr>';
    var ctHtml='';
    if(r.ct_ubkt_co||r.ct_btv_co){
      ctHtml='<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:8px;font-size:12px">';
      if(r.ct_ubkt_co) ctHtml+='<div style="background:var(--ui-page);border:1px solid var(--ui-border);border-radius:8px;padding:7px 10px"><div style="font-weight:800;color:var(--ui-primary)">UBKT: Chương trình KTGS</div><div>KH: <b>'+r.ct_ubkt_so_cuoc+'</b> cuộc · Đã TH: <b>'+r.ct_ubkt_thuc_hien+'</b></div>'+(r.ct_ubkt_ghi_chu?'<div style="color:var(--sub);font-size:11px">'+esc(r.ct_ubkt_ghi_chu)+'</div>':'')+'</div>';
      if(r.ct_btv_co)  ctHtml+='<div style="background:rgba(0,85,218,.06);border:1px solid rgba(0,85,218,.15);border-radius:8px;padding:7px 10px"><div style="font-weight:800;color:var(--ui-primary)">BTV: Chương trình GS</div><div>KH: <b>'+r.ct_btv_so_cuoc+'</b> cuộc · Đã TH: <b>'+r.ct_btv_thuc_hien+'</b></div>'+(r.ct_btv_ghi_chu?'<div style="color:var(--sub);font-size:11px">'+esc(r.ct_btv_ghi_chu)+'</div>':'')+'</div>';
      ctHtml+='</div>';
    }
    return '<div style="margin-bottom:20px"><div style="font-size:13px;font-weight:900;margin-bottom:8px">'+esc(r.org_name)+' <span style="font-size:11px;font-weight:600;color:var(--sub)">· '+esc(r.period_text||'—')+'</span></div>'+
      '<table class="ns-tbl"><thead><tr><th>Chức vụ</th><th>Họ tên</th><th>Tuổi</th><th>Chuyên môn</th><th>LLCT</th><th>Ngạch, bậc</th></tr></thead><tbody>'+rows+'</tbody></table>'+ctHtml+'</div>';
  }).join('');
}

/* ── DETAIL MODAL ── */
function openDetail(id){
  const r=reports.find(x=>x.id===id);if(!r)return;
  const tKL=sv('f_khien_trach','f_canh_cao','f_cach_chuc','f_khai_tru')(r);
  const tVP=r.b_dv_dhvp||0;
  const icolor=tKL>0?'var(--red)':tVP>0?'var(--gold)':'var(--teal)';
  document.getElementById('mIcon').style.background=tKL>0?'rgba(255,0,82,.1)':tVP>0?'rgba(255,212,0,.12)':'rgba(0,198,141,.1)';
  document.getElementById('mIcon').innerHTML=tKL>0?'⚖':'✓';
  document.getElementById('mTitle').textContent=r.org_name||'';
  document.getElementById('mSub').textContent=(r.period_text||'—')+' · Nộp: '+fmtDt(r.submitted_at);
  const ic=v=>v>0?`<span class="ms-num nz">${v}</span>`:`<span class="ms-num" style="color:var(--muted)">${v}</span>`;
  const ial=v=>v>0?`<span class="ms-num al">${v}</span>`:`<span class="ms-num" style="color:var(--muted)">${v}</span>`;
  document.getElementById('mBody').innerHTML=`
    <div class="m-sec">
      <div class="ms-title">📋 Thông tin</div>
      <div class="ms-grid">
        <div class="ms-item"><div class="ms-key">Người lập</div><div class="ms-val">${esc(r.signer_name||'—')} · ${esc(r.signer_role||'—')}</div></div>
        <div class="ms-item"><div class="ms-key">Số điện thoại</div><div class="ms-val">${esc(r.contact_phone||'—')}</div></div>
        <div class="ms-item"><div class="ms-key">Nộp lúc</div><div class="ms-val">${fmtDt(r.submitted_at)}</div></div>
        <div class="ms-item"><div class="ms-key">Mã xác nhận</div><div class="ms-val"><span class="ms-code">${esc(r.confirm_code||'—')}</span></div></div>
      </div>
    </div>
    <div class="m-sec">
      <div class="ms-title">🔍 Kiểm tra</div>
      <div class="ms-grid">
        <div class="ms-item"><div class="ms-key">KT Điều 30 — ĐV</div><div class="ms-val">${ic(r.a_dv_kt||0)}</div></div>
        <div class="ms-item"><div class="ms-key">KT DHVP — ĐV</div><div class="ms-val">${ic(r.b_dv_dhvp||0)}</div></div>
        <div class="ms-item"><div class="ms-key">KL: Tốt</div><div class="ms-val">${ic(r.a_kl_tot||0)}</div></div>
        <div class="ms-item"><div class="ms-key">KL: Vi phạm</div><div class="ms-val">${ial(r.a_kl_chuatot||0)}</div></div>
        <div class="ms-item"><div class="ms-key">KL: Thi hành KL</div><div class="ms-val">${ial(r.a_kl_thkl||0)}</div></div>
        <div class="ms-item"><div class="ms-key">KL: DHVP → THKL</div><div class="ms-val">${ial(r.b_kl_thkl||0)}</div></div>
      </div>
    </div>
    <div class="m-sec">
      <div class="ms-title">👁 Giám sát</div>
      <div class="ms-grid">
        <div class="ms-item"><div class="ms-key">GS chuyên đề</div><div class="ms-val">${ic(r.c_so_cuoc||0)} cuộc · ${ic(r.c_so_dv||0)} ĐV/TCĐ</div></div>
        <div class="ms-item"><div class="ms-key">GS thường xuyên</div><div class="ms-val">${ic(r.d_nhacnho||0)} nội dung nhắc nhở</div></div>
      </div>
    </div>
    <div class="m-sec">
      <div class="ms-title">⚖ Phát sinh & Kỷ luật</div>
      <div class="ms-grid">
        <div class="ms-item"><div class="ms-key">Phản ánh/KN</div><div class="ms-val">${ic((r.e_phan_anh||0)+(r.e_to_cao||0)+(r.e_khieu_nai||0))}</div></div>
        <div class="ms-item"><div class="ms-key">Tổng kỷ luật</div><div class="ms-val">${ial(tKL)}</div></div>
        <div class="ms-item"><div class="ms-key">Khiển trách</div><div class="ms-val">${ial(r.f_khien_trach||0)}</div></div>
        <div class="ms-item"><div class="ms-key">Cảnh cáo</div><div class="ms-val">${ial(r.f_canh_cao||0)}</div></div>
        <div class="ms-item"><div class="ms-key">Cách chức / Khai trừ</div><div class="ms-val">${ial((r.f_cach_chuc||0)+(r.f_khai_tru||0))}</div></div>
        <div class="ms-item"><div class="ms-key">Khắc phục</div><div class="ms-val">${ic(r.g_so_nd||0)} · xong ${ic(r.g_hoan_thanh||0)}</div></div>
      </div>
    </div>
    ${r.ns_cn_hoten?`<div class="m-sec">
      <div class="ms-title">👥 Nhân sự UBKT</div>
      <table class="ns-tbl">
        <thead><tr><th>Chức vụ</th><th>Họ tên</th><th>Tuổi</th><th>Chuyên môn</th><th>LLCT</th></tr></thead>
        <tbody>
          ${r.ns_cn_hoten?`<tr><td><span class="ns-cv cn">CN</span></td><td><b>${esc(r.ns_cn_hoten)}</b></td>
            <td>${esc(r.ns_cn_dotuoi||'—')}</td><td>${esc(r.ns_cn_cm||'—')}</td><td>${esc(r.ns_cn_llct||'—')}</td></tr>`:''}
          ${r.ns_pct_hoten?`<tr><td><span class="ns-cv pct">PCT</span></td><td><b>${esc(r.ns_pct_hoten)}</b></td>
            <td>${esc(r.ns_pct_dotuoi||'—')}</td><td>${esc(r.ns_pct_cm||'—')}</td><td>${esc(r.ns_pct_llct||'—')}</td></tr>`:''}
          ${r.ns_uv_tong>0?`<tr><td><span class="ns-cv uv">UV</span></td>
            <td colspan="4">Tổng: <b>${r.ns_uv_tong}</b> · Chuyên trách: <b>${r.ns_uv_ct||0}</b> · Kiêm nhiệm: <b>${r.ns_uv_kn||0}</b></td></tr>`:''}
        </tbody>
      </table>
      ${(r.ct_ubkt_co||r.ct_btv_co)?`<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:8px;font-size:12px">
        ${r.ct_ubkt_co?`<div style="background:var(--ui-page);border:1px solid var(--ui-border);border-radius:8px;padding:7px 10px">
          <div style="font-weight:800;color:var(--ui-primary)">UBKT: Chương trình KTGS</div>
          <div>Kế hoạch: <b>${r.ct_ubkt_so_cuoc}</b> · Đã TH: <b>${r.ct_ubkt_thuc_hien}</b></div></div>`:''}
        ${r.ct_btv_co?`<div style="background:rgba(0,85,218,.06);border:1px solid rgba(0,85,218,.15);border-radius:8px;padding:7px 10px">
          <div style="font-weight:800;color:var(--ui-primary)">BTV: Chương trình GS</div>
          <div>Kế hoạch: <b>${r.ct_btv_so_cuoc}</b> · Đã TH: <b>${r.ct_btv_thuc_hien}</b></div></div>`:''}
      </div>`:''}
    </div>`:''}`;
  document.getElementById('modalBg').classList.remove('hidden');
  document.body.style.overflow='hidden';
}
function closeModal(){document.getElementById('modalBg').classList.add('hidden');document.body.style.overflow='';}

/* ── EXPORT ── */
function doExport(){
  const pr=document.getElementById('fPeriod').value;
  const rs=pr?reports.filter(r=>r.period_text===pr):reports;
  const byOrg={};rs.forEach(r=>{if(!byOrg[r.org_id]||r.submitted_at>byOrg[r.org_id].submitted_at)byOrg[r.org_id]=r;});
  const rows=[['Cơ sở Đảng','Loại','Kỳ BC','KT Đ30 ĐV','KT DHVP ĐV','GS chuyên đề','GS-TT nhắc nhở',
    'Phản ánh/KN','Kỷ luật','Khắc phục','Trạng thái','Nộp lúc','Mã XN']];
  orgs.forEach(o=>{const r=byOrg[o.id];rows.push([o.name,o.type,pr||'',
    r?r.a_dv_kt||0:'',r?r.b_dv_dhvp||0:'',r?r.c_so_cuoc||0:'',r?r.d_nhacnho||0:'',
    r?(r.e_phan_anh||0)+(r.e_to_cao||0)+(r.e_khieu_nai||0):'',
    r?sv('f_khien_trach','f_canh_cao','f_cach_chuc','f_khai_tru')(r):'',
    r?r.g_so_nd||0:'',r?'Đã nộp':'Chưa nộp',
    r?fmtDt(r.submitted_at):'',r?r.confirm_code||'':'']);});
  const csv=rows.map(r=>r.map(v=>`"${String(v??'').replace(/"/g,'""')}"`).join(',')).join('\n');
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));
  a.download=`bao-cao-ptdl-${curYear}${pr?'-'+pr.replace(/\s+/g,'-'):''}.csv`;
  a.click();showToast('Đã xuất CSV');
}

/* ── TOAST ── */
function showToast(msg,ok=true){
  const t=document.getElementById('toast');
  t.textContent=msg;t.className='toast show';t.dataset.tone=ok?'success':'danger';
  clearTimeout(window.__toast);
  window.__toast=setTimeout(()=>t.classList.remove('show'),3000);
}

init();
