
// ── CONFIG ─────────────────────────────────────────────
const SB  = (window.UBKT_SUPABASE_URL||'').trim();
const KEY = (window.UBKT_SUPABASE_ANON_KEY||'').trim();
const H   = () => ({'Content-Type':'application/json','apikey':KEY,'Authorization':'Bearer '+(window.__UBKT_AUTH_SESSION__?.access_token||'')});
const sbQ = (p,o={}) => fetch(`${SB}/rest/v1/${p}`,{...o,headers:{...H(),...(o.headers||{})}}).then(r=>{if(!r.ok)throw new Error(r.status);return r.json();});
const LS  = 'ptdl_v2';

// ── STATE ──────────────────────────────────────────────
let step=1, maxStep=1, submittedCode=null;
let baseOrgs=[], activePeriod=null;

let fd = {
  orgId:'', orgName:'', orgType:'',
  contactName:'', contactRole:'Bí thư', contactPhone:'',
  confirmed:false,
  a_tcd_kt:0, a_dv_kt:0, a_kl_tot:0, a_kl_chuatot:0, a_kl_thkl:0,
  b_tcd_dhvp:0, b_dv_dhvp:0, b_kl_chua:0, b_kl_thkl:0,
  c_so_cuoc:0, c_so_dv:0, c_kl_tot:0, c_kl_hanche:0, c_chuyen_kt:0,
  d_nhacnho:0,
  e_phan_anh:0, e_to_cao:0, e_khieu_nai:0,
  f_khien_trach:0, f_canh_cao:0, f_cach_chuc:0, f_khai_tru:0,
  g_so_nd:0, g_hoan_thanh:0,
  h_tc_gq:0, h_kn_gq:0, h_kn_doi_hts:0,
  i_so_cuoc:0, i_co_vp:0,
  j_vb_ban_hanh:0, j_dv_du_kt:0,
  // Phụ lục nhân sự (theo PTDL mục C)
  ns_cn_hoten:'', ns_cn_dotuoi:'', ns_cn_ngach:'', ns_cn_cm:'', ns_cn_llct:'',
  ns_pct_co:false, ns_pct_hoten:'', ns_pct_dotuoi:'', ns_pct_ngach:'', ns_pct_cm:'', ns_pct_llct:'',
  ns_uv_tong:0, ns_uv_ct:0, ns_uv_kn:0,
  // Chương trình KTGS
  ct_ubkt_co:false, ct_ubkt_so_cuoc:0, ct_ubkt_thuc_hien:0, ct_ubkt_ghi_chu:'',
  ct_btv_co:false,  ct_btv_so_cuoc:0,  ct_btv_thuc_hien:0,  ct_btv_ghi_chu:'',
};

function esc(s){var m={'&':'&amp;','<':'&lt;','>':'&gt;'};return String(s??'').replace(/[&<>]/g,function(x){return m[x]||x;});}
const _esc=esc;
const isDB = () => fd.orgType === 'Đảng bộ';
const nv   = k => Number(fd[k]||0);
const fmtNow = () => new Date().toLocaleString('vi-VN',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'});
const STEP_LABELS = ['Thông tin','A—KT Điều 30','B—KT Dấu hiệu','C&D—Giám sát','E&F—Phát sinh','G—Khắc phục','Phụ lục Nhân sự','Xác nhận & Gửi'];
const TOTAL_STEPS = () => isDB() ? 8 : 7;
const STEP_IDX_CONFIRM = () => isDB() ? 8 : 7; // bước cuối

let saveTimer, autosaveBadgeTimer;
function saveLocal(){
  clearTimeout(saveTimer);
  saveTimer=setTimeout(()=>{
    try{localStorage.setItem(LS,JSON.stringify({fd,step,maxStep}));}catch(e){}
    const el=document.getElementById('asBadge');
    el.classList.add('show');
    clearTimeout(autosaveBadgeTimer);
    autosaveBadgeTimer=setTimeout(()=>el.classList.remove('show'),3000);
  },600);
}
function loadLocal(){
  try{
    const d=JSON.parse(localStorage.getItem(LS)||'null');
    if(!d) return false;
    if(d.fd) Object.assign(fd,d.fd);
    if(d.maxStep) maxStep=d.maxStep;
    return true;
  }catch(e){return false;}
}
function syncFd(k,v){
  fd[k]= typeof fd[k]==='number' ? (Number(v)||0) : v;
  saveLocal();
}
function showAlert(msg,t='err'){
  const el=document.getElementById('alertArea');
  el.innerHTML=`<div class="alert al-${t}">${msg}</div>`;
  setTimeout(()=>el.innerHTML='',4000);
}

// ── DATA ───────────────────────────────────────────────
async function loadData(){
  const cached=JSON.parse(localStorage.getItem('ubkt_orgs_v2')||'null');
  if(cached&&Date.now()-cached.ts<86400000){baseOrgs=cached.data;}
  else{
    try{
      const rows=await sbQ('ubkt_base_orgs?select=id,data&order=data->order.asc');
      baseOrgs=rows.map(r=>({id:r.id,name:r.data?.name||r.id,type:r.data?.type||'',order:Number(r.data?.order??9999)})).sort((a,b)=>a.order-b.order);
      localStorage.setItem('ubkt_orgs_v2',JSON.stringify({ts:Date.now(),data:baseOrgs}));
    }catch(e){console.warn(e);}
  }
  try{
    const ps=await sbQ('ubkt_ktgs_report_periods?select=id,period_text,period_sub,period_year&status=eq.'+encodeURIComponent('Đang mở')+'&order=opened_at.desc&limit=1');
    if(ps&&ps.length){
      activePeriod=ps[0];
      fd.periodText=ps[0].period_text||'';
      fd.periodId=ps[0].id||'';
      fd.month=ps[0].period_sub?Number(ps[0].period_sub):new Date().getMonth()+1;
      fd.year=ps[0].period_year||new Date().getFullYear();
    }
  }catch(e){console.warn(e);}
  render();
}

// ── STEPPER ────────────────────────────────────────────
function adj(key,delta){
  fd[key]=Math.max(0,(nv(key)+delta));
  const el=document.getElementById('nsn_'+key);
  if(el){
    el.value=fd[key];
    el.parentElement.className='ns-num'+(fd[key]===0?' zero':'');
  }
  saveLocal();
}
function numRow(key,label,hint,color){
  const v=nv(key);
  return `<div class="num-row">
    <div class="num-row-label">${label}${hint?`<small>${hint}</small>`:''}</div>
    <div class="num-stepper">
      <button class="ns-btn l" onclick="adj('${key}',-1)" type="button">−</button>
      <div class="ns-num${v===0?' zero':''}" >
        <input id="nsn_${key}" type="number" min="0" value="${v}" inputmode="numeric"
          oninput="syncFd('${key}',this.value);this.parentElement.className='ns-num'+(Number(this.value)===0?' zero':'')">
      </div>
      <button class="ns-btn r" onclick="adj('${key}',1)" type="button">+</button>
    </div>
  </div>`;
}
function section(color, letter, title, ref, ...fields){
  const themeMap={blue:'',red:' red',green:' green',yellow:' yellow',dark:' dark'};
  const cls = themeMap[color]||'';
  const bgMap={blue:'#0055DA',red:'#FF0052',green:'#00C68D',yellow:'#d6a500',dark:'#374151'};
  const bg = bgMap[color]||'#0055DA';
  return `<div class="num-section">
    <div class="num-sec-head${cls}">
      <span class="num-sec-letter" style="background:${bg}">${letter}</span>
      <span class="num-sec-title">${title}</span>
      ${ref?`<div class="num-sec-ref">${ref}</div>`:''}
    </div>
    ${fields.join('')}
  </div>`;
}
function kqLabel(text){
  return `<div class="kq-label-strip">${text}</div>`;
}

// ── STEP RENDERERS ─────────────────────────────────────
function renderS1(){
  const byType={};
  baseOrgs.forEach(o=>{const t=o.type||'Khác';if(!byType[t])byType[t]=[];byType[t].push(o);});
  const types=[...['Đảng bộ','Chi bộ'].filter(t=>byType[t]),...Object.keys(byType).filter(t=>!['Đảng bộ','Chi bộ'].includes(t))];
  const orgOpts=types.map(t=>`<optgroup label="${esc(t)}">${byType[t].map(o=>`<option value="${esc(o.id)}" data-type="${esc(o.type)}" ${fd.orgId===o.id?'selected':''}>
    ${esc(o.name)}</option>`).join('')}</optgroup>`).join('');

  const pb=activePeriod
    ?`<div style="background:var(--c-info-bg);border:1.5px solid var(--c-info-bd);border-radius:14px;padding:11px 14px;display:flex;align-items:center;gap:10px;margin-bottom:12px">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--blue)" stroke-width="2.2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
        <div><div style="font-size:11px;font-weight:800;color:var(--blue)">Kỳ báo cáo đang mở</div>
        <div style="font-size:14px;font-weight:900;color:var(--blue)">${esc(activePeriod.period_text||'')}</div></div>
      </div>`
    :`<div class="alert al-err" style="margin-bottom:12px">⏳ Chưa có kỳ báo cáo đang mở. Liên hệ UBKT phường Tân Mỹ.</div>`;

  return `<div class="sh">Thông tin báo cáo</div>
<div class="sd">Chọn đúng cơ sở Đảng và điền thông tin người lập báo cáo tháng này.</div>
<div class="fields">
${pb}
  <label class="field full">
    <span class="fl">Cơ sở Đảng <span class="req">*</span></span>
    <select class="sel" id="selOrg" onchange="onOrgChange(this)">
      <option value="">— Chọn cơ sở Đảng —</option>${orgOpts}
    </select>
    <div class="fhint">Chọn đúng cơ sở để UBKT theo dõi ai đã nộp</div>
  </label>
  <label class="field full">
    <span class="fl">Họ và tên người lập báo cáo <span class="req">*</span></span>
    <input class="inp" type="text" placeholder="Nhập đầy đủ họ và tên"
      value="${esc(fd.contactName)}" oninput="syncFd('contactName',this.value)">
  </label>
  <div class="row2">
    <label class="field">
      <span class="fl">Chức danh</span>
      <select class="sel" onchange="syncFd('contactRole',this.value)">
        ${['Bí thư','Phó Bí thư','Ủy viên kiểm tra','Đảng viên'].map(v=>`<option ${fd.contactRole===v?'selected':''}>${v}</option>`).join('')}
      </select>
    </label>
    <label class="field">
      <span class="fl">Số điện thoại</span>
      <input class="inp" type="tel" inputmode="numeric" placeholder="0909..."
        value="${esc(fd.contactPhone)}" oninput="syncFd('contactPhone',this.value)">
    </label>
  </div>
  <div style="background:var(--c-danger-bg);border:1.5px solid var(--c-danger-bd);border-radius:14px;padding:12px 14px;margin-top:4px;font-size:12.5px;font-weight:700;color:var(--ui-heading);line-height:1.6">
    ⚠️ Số liệu được lưu kèm <b>mã xác nhận, thời gian gửi và số điện thoại</b> người lập. UBKT phường có thể tra cứu, đối chiếu bất kỳ lúc nào.
  </div>
</div>`;
}

function renderS2(){
  const isDb=isDB();
  return `<div class="sh">A — Kiểm tra theo Điều 30</div>
<div class="sd">Căn cứ Điều 30 Điều lệ Đảng · Mục I Biểu PTDL Thành ủy</div>
${section('blue','A','Kiểm tra tổ chức đảng & đảng viên','Điều 30 Điều lệ Đảng',
  isDb?numRow('a_tcd_kt','Số tổ chức đảng được kiểm tra','Do Đảng ủy cơ sở tiến hành',''):numRow('a_dv_kt','Số đảng viên được kiểm tra','Do chi bộ tiến hành',''),
  isDb?numRow('a_dv_kt','Số đảng viên được kiểm tra','Do chi bộ / Đảng ủy tiến hành',''):'',
  kqLabel('Kết luận kiểm tra'),
  numRow('a_kl_tot','Thực hiện tốt','',''),
  numRow('a_kl_chuatot','Chưa tốt, có vi phạm khuyết điểm','Chưa đến mức kỷ luật',''),
  numRow('a_kl_thkl','Đã thi hành kỷ luật','Trong số có vi phạm','')
)}`;
}

function renderS3(){
  const isDb=isDB();
  return `<div class="sh">B — Kiểm tra khi có dấu hiệu vi phạm</div>
<div class="sd">Căn cứ Điều 32 Điều lệ Đảng · Mục II Biểu PTDL Thành ủy</div>
${section('red','B','Kiểm tra khi có dấu hiệu vi phạm','UBKT hoặc Chi bộ thực hiện',
  isDb?numRow('b_tcd_dhvp','Số tổ chức đảng có dấu hiệu vi phạm','UBKT Đảng bộ tiến hành',''):'',
  numRow('b_dv_dhvp','Số đảng viên có dấu hiệu vi phạm','Chi bộ hoặc UBKT Đảng bộ tiến hành',''),
  kqLabel('Kết luận'),
  numRow('b_kl_chua','Có vi phạm, khuyết điểm chưa đến mức kỷ luật','',''),
  numRow('b_kl_thkl','Thi hành kỷ luật','Số đã xử lý kỷ luật trong kỳ','')
)}`;
}

function renderS4(){
  const isDb=isDB();
  return `<div class="sh">C & D — Giám sát</div>
<div class="sd">Giám sát chuyên đề và giám sát thường xuyên · Mục III Biểu PTDL</div>
${section('green','C','Giám sát chuyên đề','Mục III Biểu PTDL',
  numRow('c_so_cuoc','Số cuộc giám sát chuyên đề','',''),
  numRow('c_so_dv','Số đảng viên / tổ chức đảng được giám sát','',''),
  kqLabel('Kết quả giám sát chuyên đề'),
  numRow('c_kl_tot','Thực hiện tốt','',''),
  numRow('c_kl_hanche','Có hạn chế, khuyết điểm','',''),
  numRow('c_chuyen_kt','Chuyển kiểm tra khi có dấu hiệu vi phạm','','')
)}
${section('dark','D','Giám sát thường xuyên','6 nhóm nội dung theo QĐ 21-QĐ/TW',
  numRow('d_nhacnho','Số nội dung phát sinh nhắc nhở, cần chấn chỉnh','Trong 6 nhóm nội dung GSTX','')
)}
${isDb?`<div class="db-extra-wrap">
  <div class="db-extra-title">
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#FF0052" stroke-width="2.2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
    THÊM — Dành riêng cho Đảng bộ cơ sở
  </div>
  ${section('red','H','Giải quyết tố cáo & khiếu nại kỷ luật','UBKT Đảng bộ cơ sở · Mục V, VI PTDL',
    numRow('h_tc_gq','Số vụ tố cáo UBKT đã giải quyết','',''),
    numRow('h_kn_gq','Số vụ khiếu nại kỷ luật đã giải quyết','',''),
    numRow('h_kn_doi_hts','Trong đó: Thay đổi hình thức kỷ luật','','')
  )}
</div>`:''}`;
}

function renderS5(){
  const isDb=isDB();
  return `<div class="sh">E & F — Phát sinh và Kỷ luật</div>
<div class="sd">Phản ánh, kiến nghị, tố cáo, khiếu nại và thi hành kỷ luật đảng viên</div>
${section('yellow','E','Phản ánh, kiến nghị, tố cáo, khiếu nại','Mục V, VI Biểu PTDL',
  numRow('e_phan_anh','Phản ánh, kiến nghị','',''),
  numRow('e_to_cao','Tố cáo','',''),
  numRow('e_khieu_nai','Khiếu nại','','')
)}
${section('red','F','Thi hành kỷ luật đảng viên','Mục IV Biểu PTDL',
  numRow('f_khien_trach','Khiển trách','',''),
  numRow('f_canh_cao','Cảnh cáo','',''),
  numRow('f_cach_chuc','Cách chức','',''),
  numRow('f_khai_tru','Khai trừ','',''),
  `<div style="padding:10px 14px;background:var(--n-50);font-size:13px;font-weight:700;color:var(--pink)">
    Tổng thi hành kỷ luật: ${nv('f_khien_trach')+nv('f_canh_cao')+nv('f_cach_chuc')+nv('f_khai_tru')} đảng viên
  </div>`
)}
${isDb?`<div class="db-extra-wrap">
  <div class="db-extra-title">
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#FF0052" stroke-width="2.2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
    THÊM — Dành riêng cho Đảng bộ cơ sở
  </div>
  ${section('green','I','Kiểm tra tài chính Đảng','Mục VII Biểu PTDL',
    numRow('i_so_cuoc','Số cuộc kiểm tra tài chính Đảng','',''),
    numRow('i_co_vp','Trong đó: Kết quả có vi phạm','','')
  )}
  ${section('blue','J','Nhiệm vụ Đảng ủy','Lãnh đạo, chỉ đạo trong kỳ',
    numRow('j_vb_ban_hanh','Số văn bản / nghị quyết Đảng ủy ban hành','',''),
    numRow('j_dv_du_kt','Số đảng viên Đảng ủy trực tiếp kiểm tra','','')
  )}
</div>`:''}`;
}

function renderS6(){
  return `<div class="sh">G — Theo dõi khắc phục</div>
<div class="sd">Theo dõi, đôn đốc thực hiện khắc phục sau kiểm tra, giám sát</div>
${section('dark','G','Theo dõi thực hiện khắc phục','Sau kiểm tra và giám sát',
  numRow('g_so_nd','Số nội dung phải theo dõi khắc phục, sửa chữa','',''),
  numRow('g_hoan_thanh','Trong đó: Đã hoàn thành','',''),
  `<div style="padding:10px 14px;background:var(--n-50);font-size:13px;font-weight:700">
    Chưa hoàn thành: ${Math.max(0,nv('g_so_nd')-nv('g_hoan_thanh'))} nội dung
  </div>`
)}`;
}

// ═══════════════════════════════════════════════════
//  Phụ lục nhân sự & chương trình KTGS (Step 7 Đảng bộ)
// ═══════════════════════════════════════════════════
function renderNhanSu(){
  if(!isDB()) return renderS7();

  var NGACH=['KTVCCC và tương đương','KTVC và tương đương','KTV và tương đương','Cán sự và tương đương','Công chức khác','Không áp dụng'];
  var DOTUOI=['— Chọn —','Dưới 35','35-40','41-45','46-50','51-55','56-60','Trên 60'];
  var LLCT=['— Chọn —','Chưa qua đào tạo','Sơ cấp','Trung cấp','Cao cấp','Cử nhân chính trị'];

  function selOpts(arr, val){
    return arr.map(function(v){
      return '<option value="'+esc(v)+'" '+(v===val?'selected':'')+'>'+esc(v)+'</option>';
    }).join('');
  }
  function nRow(key,label,hint){
    var v=nv(key);
    return '<div class="num-row">'+
      '<div class="num-row-label">'+label+(hint?'<small>'+hint+'</small>':'')+'</div>'+
      '<div class="num-stepper">'+
      '<button class="ns-btn l" onclick="adj(\''+key+'\',-1)" type="button">−</button>'+
      '<div class="ns-num'+(v===0?' zero':'')+'" >'+
      '<input id="nsn_'+key+'" type="number" min="0" value="'+v+'" inputmode="numeric"'+
      ' oninput="syncFd(\''+key+'\',this.value);this.parentElement.className=\'ns-num\'+(Number(this.value)===0?\' zero\':\'\')"'+
      '></div>'+
      '<button class="ns-btn r" onclick="adj(\''+key+'\',1)" type="button">+</button>'+
      '</div></div>';
  }

  var uvKN = Math.max(0, nv('ns_uv_tong') - nv('ns_uv_ct'));

  return '<div class="sh">Phụ lục — Nhân sự UBKT & Chương trình KTGS</div>'+
'<div class="sd">Dành riêng Đảng bộ cơ sở · Căn cứ Mục C Biểu PTDL Thành ủy · Bắt buộc điền đầy đủ.</div>'+
'<div class="fields">'+

// ── NHÂN SỰ ──────────────────────────────────────
'<div class="num-section">'+
'<div class="num-sec-head red">'+
'<span class="num-sec-letter" style="background:var(--ui-primary)">NS</span>'+
'<span class="num-sec-title">Nhân sự Ủy ban Kiểm tra Đảng bộ</span>'+
'</div>'+

// CN
'<div class="num-row" style="flex-direction:column;align-items:flex-start;gap:10px;padding:14px">'+
'<div style="font-size:12px;font-weight:900;color:var(--ui-primary);text-transform:uppercase;letter-spacing:.05em">Chủ nhiệm UBKT <span class="req">*</span></div>'+
'<div class="row2" style="width:100%">'+
'<label class="field"><span class="fl">Họ và tên <span class="req">*</span></span>'+
'<input class="inp" type="text" placeholder="Nhập đầy đủ họ tên" value="'+esc(fd.ns_cn_hoten)+'" oninput="syncFd(\'ns_cn_hoten\',this.value)"></label>'+
'<label class="field"><span class="fl">Độ tuổi</span>'+
'<select class="sel" onchange="syncFd(\'ns_cn_dotuoi\',this.value)">'+selOpts(DOTUOI, fd.ns_cn_dotuoi||'— Chọn —')+'</select></label>'+
'</div>'+
'<div class="row2" style="width:100%">'+
'<label class="field"><span class="fl">Ngạch, bậc</span>'+
'<select class="sel" onchange="syncFd(\'ns_cn_ngach\',this.value)">'+selOpts(NGACH, fd.ns_cn_ngach||'Không áp dụng')+'</select></label>'+
'<label class="field"><span class="fl">Trình độ LLCT</span>'+
'<select class="sel" onchange="syncFd(\'ns_cn_llct\',this.value)">'+selOpts(LLCT, fd.ns_cn_llct||'— Chọn —')+'</select></label>'+
'</div>'+
'<label class="field full" style="width:100%"><span class="fl">Trình độ chuyên môn nghiệp vụ</span>'+
'<input class="inp" type="text" placeholder="Ví dụ: Thạc sĩ Luật, Cử nhân Kinh tế..." value="'+esc(fd.ns_cn_cm)+'" oninput="syncFd(\'ns_cn_cm\',this.value)"></label>'+
'</div>'+

// PCT toggle
'<div class="num-row" style="flex-direction:column;align-items:flex-start;gap:10px;padding:14px">'+
'<label style="display:flex;align-items:center;gap:10px;cursor:pointer;font-size:13px;font-weight:800;color:var(--ui-primary)">'+
'<input type="checkbox" '+(fd.ns_pct_co?'checked':'')+' onchange="syncFd(\'ns_pct_co\',this.checked);renderNoScroll()" style="width:18px;height:18px;accent-color:var(--blue)">'+
'Có Phó Chủ nhiệm UBKT</label>'+
(fd.ns_pct_co?
'<div class="row2" style="width:100%">'+
'<label class="field"><span class="fl">Họ và tên</span>'+
'<input class="inp" type="text" placeholder="Nhập đầy đủ họ tên" value="'+esc(fd.ns_pct_hoten)+'" oninput="syncFd(\'ns_pct_hoten\',this.value)"></label>'+
'<label class="field"><span class="fl">Độ tuổi</span>'+
'<select class="sel" onchange="syncFd(\'ns_pct_dotuoi\',this.value)">'+selOpts(DOTUOI, fd.ns_pct_dotuoi||'— Chọn —')+'</select></label>'+
'</div>'+
'<div class="row2" style="width:100%">'+
'<label class="field"><span class="fl">Ngạch, bậc</span>'+
'<select class="sel" onchange="syncFd(\'ns_pct_ngach\',this.value)">'+selOpts(NGACH, fd.ns_pct_ngach||'Không áp dụng')+'</select></label>'+
'<label class="field"><span class="fl">Trình độ LLCT</span>'+
'<select class="sel" onchange="syncFd(\'ns_pct_llct\',this.value)">'+selOpts(LLCT, fd.ns_pct_llct||'— Chọn —')+'</select></label>'+
'</div>'+
'<label class="field full" style="width:100%"><span class="fl">Trình độ chuyên môn nghiệp vụ</span>'+
'<input class="inp" type="text" placeholder="Ví dụ: Thạc sĩ Luật..." value="'+esc(fd.ns_pct_cm)+'" oninput="syncFd(\'ns_pct_cm\',this.value)"></label>'
:'<div style="font-size:12px;color:var(--muted);font-weight:600">Không có → bỏ qua phần này.</div>')+
'</div>'+

// UV
'<div class="num-row" style="flex-direction:column;align-items:flex-start;gap:10px;padding:14px">'+
'<div style="font-size:12px;font-weight:900;color:var(--ui-done);text-transform:uppercase;letter-spacing:.05em">Ủy viên UBKT</div>'+
nRow('ns_uv_tong','Tổng số Ủy viên UBKT','Không tính Chủ nhiệm và Phó Chủ nhiệm')+
nRow('ns_uv_ct','Trong đó: Ủy viên chuyên trách','Làm việc toàn thời gian cho UBKT')+
'<div style="padding:8px 12px;background:var(--n-50);border-radius:var(--r-md);font-size:12.5px;font-weight:700;width:100%">'+
'Ủy viên kiêm nhiệm (kiêm chức): <b style="color:var(--ui-primary)">'+uvKN+'</b> người'+
'</div>'+
'</div>'+

'</div>'+ // end .num-section nhân sự

// ── CHƯƠNG TRÌNH KTGS CỦA UBKT ──────────────────
'<div class="num-section" style="border-color:var(--ui-border);margin-top:12px">'+
'<div class="num-sec-head" style="background:var(--ui-surface);border-bottom-color:var(--ui-border)">'+
'<span class="num-sec-letter" style="background:var(--ui-primary)">KT</span>'+
'<span class="num-sec-title">Chương trình KTGS của UBKT Đảng ủy</span>'+
'<div class="num-sec-ref">Mục B — Biểu PTDL · UBKT thực hiện theo Điều 32 Điều lệ Đảng</div>'+
'</div>'+
'<div class="num-row" style="padding:13px 14px">'+
'<label style="display:flex;align-items:center;gap:10px;cursor:pointer;font-size:13px;font-weight:700">'+
'<input type="checkbox" '+(fd.ct_ubkt_co?'checked':'')+' onchange="syncFd(\'ct_ubkt_co\',this.checked);renderNoScroll()" style="width:18px;height:18px;accent-color:var(--ui-primary)">'+
'UBKT đã xây dựng chương trình KTGS trong kỳ</label>'+
'</div>'+
(fd.ct_ubkt_co?
nRow('ct_ubkt_so_cuoc','Số cuộc theo chương trình','Tổng số cuộc KTGS đã lên kế hoạch')+
nRow('ct_ubkt_thuc_hien','Đã thực hiện','Số cuộc đã tiến hành trong kỳ')+
'<div class="num-row" style="padding:13px 14px">'+
'<div style="width:100%">'+
'<div class="num-row-label">Ghi chú kết quả thực hiện</div>'+
'<input class="inp" type="text" placeholder="Nhận xét ngắn về tình hình thực hiện chương trình..." value="'+esc(fd.ct_ubkt_ghi_chu)+'" oninput="syncFd(\'ct_ubkt_ghi_chu\',this.value)" style="margin-top:6px">'+
'</div></div>'
:'<div style="padding:10px 14px;font-size:12px;color:var(--muted);font-weight:600">Không có chương trình → bỏ qua.</div>')+
'</div>'+

// ── CHƯƠNG TRÌNH GS CỦA BTV ĐẢNG ỦY ─────────────
'<div class="num-section" style="border-color:var(--ui-border);margin-top:12px">'+
'<div class="num-sec-head" style="background:var(--ui-surface);border-bottom-color:var(--ui-border)">'+
'<span class="num-sec-letter" style="background:var(--ui-primary)">GS</span>'+
'<span class="num-sec-title">Chương trình giám sát của Ban Thường vụ Đảng ủy</span>'+
'<div class="num-sec-ref">Mục A — Biểu PTDL · BTV Đảng ủy cơ sở thực hiện</div>'+
'</div>'+
'<div class="num-row" style="padding:13px 14px">'+
'<label style="display:flex;align-items:center;gap:10px;cursor:pointer;font-size:13px;font-weight:700">'+
'<input type="checkbox" '+(fd.ct_btv_co?'checked':'')+' onchange="syncFd(\'ct_btv_co\',this.checked);renderNoScroll()" style="width:18px;height:18px;accent-color:var(--ui-primary)">'+
'BTV Đảng ủy đã xây dựng chương trình giám sát trong kỳ</label>'+
'</div>'+
(fd.ct_btv_co?
nRow('ct_btv_so_cuoc','Số cuộc theo chương trình','Tổng số cuộc giám sát đã lên kế hoạch')+
nRow('ct_btv_thuc_hien','Đã thực hiện','Số cuộc đã tiến hành trong kỳ')+
'<div class="num-row" style="padding:13px 14px">'+
'<div style="width:100%">'+
'<div class="num-row-label">Ghi chú kết quả thực hiện</div>'+
'<input class="inp" type="text" placeholder="Nhận xét ngắn về tình hình thực hiện chương trình..." value="'+esc(fd.ct_btv_ghi_chu)+'" oninput="syncFd(\'ct_btv_ghi_chu\',this.value)" style="margin-top:6px">'+
'</div></div>'
:'<div style="padding:10px 14px;font-size:12px;color:var(--muted);font-weight:600">Không có chương trình → bỏ qua.</div>')+
'</div>'+

'</div>'; // end .fields
}

function renderNoScroll(){
  var cb=document.getElementById('cardBody');
  if(!cb) return;
  cb.style.animation='none'; cb.offsetHeight; cb.style.animation='';
  cb.innerHTML=(STEP_FNS[step]||renderS1)();
}



function renderS7(){
  if(submittedCode) return renderSuccess();
  const isDb=isDB();
  const nz = v => v>0?' nz':'';
  const al = v => v>0?' alert':'';
  const r  = (label,key,cls) => `<tr><td>${label}</td><td class="num${cls(nv(key))}">${nv(key)}</td></tr>`;

  const table = `<table class="ctbl">
    <thead><tr><th style="width:70%">Nội dung</th><th>Số liệu</th></tr></thead>
    <tbody>
      <tr class="ctbl-sec"><td colspan="2">A — Kiểm tra theo Điều 30</td></tr>
      ${isDb?r('Tổ chức đảng được kiểm tra','a_tcd_kt',nz):''}
      ${r('Đảng viên được kiểm tra','a_dv_kt',nz)}
      ${r('KL: Thi hành kỷ luật','a_kl_thkl',al)}
      <tr class="ctbl-sec"><td colspan="2">B — Kiểm tra dấu hiệu vi phạm</td></tr>
      ${isDb?r('Tổ chức đảng DHVP','b_tcd_dhvp',nz):''}
      ${r('Đảng viên DHVP','b_dv_dhvp',nz)}
      ${r('KL: Thi hành kỷ luật','b_kl_thkl',al)}
      <tr class="ctbl-sec"><td colspan="2">C — Giám sát chuyên đề</td></tr>
      ${r('Số cuộc giám sát','c_so_cuoc',nz)}
      ${r('Số đảng viên/TCĐ được giám sát','c_so_dv',nz)}
      ${r('Chuyển kiểm tra DHVP','c_chuyen_kt',al)}
      <tr class="ctbl-sec"><td colspan="2">D — Giám sát thường xuyên</td></tr>
      ${r('Nội dung có nhắc nhở','d_nhacnho',nz)}
      <tr class="ctbl-sec"><td colspan="2">E — Phản ánh / Tố cáo / Khiếu nại</td></tr>
      ${r('Phản ánh, kiến nghị','e_phan_anh',nz)}
      ${r('Tố cáo','e_to_cao',nz)}
      ${r('Khiếu nại','e_khieu_nai',nz)}
      <tr class="ctbl-sec"><td colspan="2">F — Kỷ luật đảng viên</td></tr>
      ${r('Khiển trách','f_khien_trach',nz)}
      ${r('Cảnh cáo','f_canh_cao',nz)}
      ${r('Cách chức','f_cach_chuc',al)}
      ${r('Khai trừ','f_khai_tru',al)}
      <tr class="ctbl-sec"><td colspan="2">G — Theo dõi khắc phục</td></tr>
      ${r('Cần khắc phục','g_so_nd',nz)}
      ${r('Đã hoàn thành','g_hoan_thanh',nz)}
      ${isDb?`<tr class="ctbl-sec"><td colspan="2">H — Tố cáo / Khiếu nại KL (UBKT)</td></tr>
      ${r('Tố cáo đã giải quyết','h_tc_gq',nz)}
      ${r('Khiếu nại đã giải quyết','h_kn_gq',nz)}`:''}
      ${isDb?`<tr class="ctbl-sec"><td colspan="2">I — Kiểm tra tài chính Đảng</td></tr>
      ${r('Số cuộc kiểm tra','i_so_cuoc',nz)}
      ${r('Kết quả có vi phạm','i_co_vp',al)}
      <tr class="ctbl-sec"><td colspan="2">J — Nhiệm vụ Đảng ủy</td></tr>
      ${r('Văn bản / NQ ban hành','j_vb_ban_hanh',nz)}
      ${r('Đảng viên Đảng ủy kiểm tra','j_dv_du_kt',nz)}`:''}
    </tbody>
  </table>`;

  return `<div class="sh">Xác nhận và gửi báo cáo</div>
<div class="sd">Kiểm tra lại số liệu bên dưới. Sau khi gửi, dữ liệu lưu vĩnh viễn và không thể sửa.</div>
<div style="background:var(--ui-page);border:1px solid var(--bd);border-radius:14px;padding:12px 14px;margin-bottom:14px">
  <div style="font-size:12px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:.04em;margin-bottom:4px">Đơn vị báo cáo</div>
  <div style="font-weight:900;font-size:15px">${esc(fd.orgName||'—')}</div>
  <div style="color:var(--blue);font-weight:800;font-size:13px">${esc(fd.periodText||'—')}</div>
  <div style="color:var(--muted);font-size:12.5px;margin-top:2px">${esc(fd.contactName||'—')} · ${esc(fd.contactRole||'—')}${fd.contactPhone?' · ĐT: '+esc(fd.contactPhone):''}</div>
</div>
${table}
<label style="display:flex;align-items:flex-start;gap:12px;cursor:pointer;background:var(--c-danger-bg);border:1.5px solid var(--c-danger-bd);border-radius:14px;padding:13px 14px">
  <input type="checkbox" id="chkConfirm"
    style="width:20px;height:20px;margin-top:1px;accent-color:var(--pink);flex-shrink:0"
    onchange="syncFd('confirmed',this.checked);renderNav()"
    ${fd.confirmed?'checked':''}>
  <span style="font-size:13px;color:var(--ui-heading);font-weight:700;line-height:1.55">Tôi xác nhận đã kiểm tra thông tin và chịu trách nhiệm về nội dung báo cáo này.</span>
</label>`;
}

function renderSuccess(){
  const url=location.origin+location.pathname+'?verify='+submittedCode;
  return `<div class="suc-wrap">
    <div class="suc-icon">✅</div>
    <div class="suc-name">${esc(fd.orgName||'')}</div>
    <div class="suc-period">Đã gửi báo cáo kỳ <b>${esc(fd.periodText||'—')}</b></div>
    <div class="suc-code">
      <small>Mã xác nhận</small>
      <strong>${submittedCode}</strong>
      <span>Gửi lúc: ${fmtNow()}</span>
    </div>
    <div class="suc-link">
      <small>🔗 Link tra cứu</small>
      <p>${esc(url)}</p>
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px">
      <button class="btn btn-ghost" onclick="resetForm()">↩ Báo cáo mới</button>
      <button class="btn btn-sub" onclick="copyCode()">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg>
        Sao chép mã
      </button>
    </div>
  </div>`;
}

// ── NAV ────────────────────────────────────────────────
function onOrgChange(sel){
  const opt=sel.options[sel.selectedIndex];
  syncFd('orgId',sel.value);
  syncFd('orgName',opt.text.trim());
  syncFd('orgType',opt.getAttribute('data-type')||'');
  render();
}
function nextStep(){
  if(step===1){
    if(!fd.orgId){showAlert('Vui lòng <b>chọn cơ sở Đảng</b>.'); return;}
    if(!fd.contactName.trim()){showAlert('Vui lòng nhập <b>họ tên người lập báo cáo</b>.'); return;}
    if(!activePeriod){showAlert('Chưa có kỳ báo cáo đang mở. Liên hệ UBKT phường.'); return;}
  }
  const total = TOTAL_STEPS();
  // Validate nhân sự (bước 7 với Đảng bộ)
  if(step===7 && isDB()){
    if(!(fd.ns_cn_hoten||'').trim()){
      showAlert('Vui lòng nhập <b>họ tên Chủ nhiệm UBKT</b>.'); return;
    }
  }
  if(step<total){ maxStep=Math.max(maxStep,step+1); goStep(step+1); }
}
function prevStep(){ if(step>1) goStep(step-1); }
function goStep(n){ step=n; render(); window.scrollTo({top:0,behavior:window.uiMotion?.scrollBehavior()||'smooth'}); }
function clearAlert(){ document.getElementById('alertArea').innerHTML=''; }

// ── MAIN RENDER ────────────────────────────────────────
const STEP_FNS=[null,renderS1,renderS2,renderS3,renderS4,renderS5,renderS6,renderNhanSu,renderS7];

function render(){
  document.getElementById('progName').textContent=STEP_LABELS[step-1];
  document.getElementById('progFrac').textContent=step+' / '+TOTAL_STEPS();
  document.getElementById('progFill').style.width=(step/TOTAL_STEPS()*100)+'%';
  document.getElementById('stepsRow').innerHTML=STEP_LABELS.map((s,i)=>{
    const n=i+1;
    // Skip nhân sự step (index 6, bước 7) nếu là chi bộ
    if(!isDB() && i===6) return '';
    // Tính step thực tế khi không phải Đảng bộ (bỏ bước 7)
    const realN = (!isDB() && i===7) ? 7 : n;
    const cur=realN===step, done=realN<step, locked=realN>maxStep;
    return `<button class="step-pill ${cur?'active':done?'done':locked?'locked':''}"
      ${locked?'disabled':''} onclick="${!locked?'goStep('+realN+')':''}">
      ${realN}.${s.split('—')[0].trim()}
    </button>`;
  }).join('');
  const cb=document.getElementById('cardBody');
  cb.style.animation='none'; cb.offsetHeight; cb.style.animation='';
  cb.innerHTML=(STEP_FNS[step]||renderS1)();
  renderNav();
}
function renderNav(){
  const ab=document.getElementById('abInner');
  const confirmStep=STEP_IDX_CONFIRM();
  if(step===confirmStep){
    if(submittedCode){
      ab.className='ab-inner single';
      ab.innerHTML=`<button class="btn btn-ghost" onclick="resetForm()">↩ Báo cáo mới</button>`;
    } else {
      ab.className='ab-inner';
      ab.innerHTML=`<button class="btn btn-ghost" onclick="prevStep()">← Quay lại</button>
        <button class="btn btn-main${fd.confirmed?'':' btn-disabled'}" onclick="submitForm()" id="btnSubmit">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M22 2L11 13"/><path d="M22 2L15 22 11 13 2 9l20-7z"/></svg>
          Gửi báo cáo lên UBKT
          <span class="spin" id="subSpin"></span>
        </button>`;
    }
  } else if(step===1){
    ab.className='ab-inner single';
    ab.innerHTML=`<button class="btn btn-main" onclick="nextStep()">Tiếp theo →</button>`;
  } else {
    ab.className='ab-inner';
    ab.innerHTML=`<button class="btn btn-ghost" onclick="prevStep()">← Quay lại</button>
      <button class="btn btn-main" onclick="nextStep()">Tiếp theo →</button>`;
  }
}

// ── SUBMIT ─────────────────────────────────────────────
function genCode(){
  return Math.random().toString(36).slice(2,6).toUpperCase()+'-'+Date.now().toString(36).slice(-4).toUpperCase();
}
async function submitForm(){
  const btn=document.getElementById('btnSubmit');
  const spin=document.getElementById('subSpin');
  if(btn){btn.style.opacity='.6';btn.style.pointerEvents='none';}
  if(spin) spin.style.display='inline-block';
  try{
    const code=genCode();
    const payload={
      org_id:fd.orgId, org_name:fd.orgName, org_type:fd.orgType,
      month:fd.month||new Date().getMonth()+1, year:fd.year||new Date().getFullYear(),
      period_text:fd.periodText||'', period_id:fd.periodId||null,
      signer_name:fd.contactName, signer_role:fd.contactRole, contact_phone:fd.contactPhone,
      a_tcd_kt:nv('a_tcd_kt'), a_dv_kt:nv('a_dv_kt'), a_kl_tot:nv('a_kl_tot'),
      a_kl_chuatot:nv('a_kl_chuatot'), a_kl_thkl:nv('a_kl_thkl'),
      b_tcd_dhvp:nv('b_tcd_dhvp'), b_dv_dhvp:nv('b_dv_dhvp'), b_kl_chua:nv('b_kl_chua'), b_kl_thkl:nv('b_kl_thkl'),
      c_so_cuoc:nv('c_so_cuoc'), c_so_dv:nv('c_so_dv'), c_kl_tot:nv('c_kl_tot'),
      c_kl_hanche:nv('c_kl_hanche'), c_chuyen_kt:nv('c_chuyen_kt'),
      d_nhacnho:nv('d_nhacnho'),
      e_phan_anh:nv('e_phan_anh'), e_to_cao:nv('e_to_cao'), e_khieu_nai:nv('e_khieu_nai'),
      f_khien_trach:nv('f_khien_trach'), f_canh_cao:nv('f_canh_cao'),
      f_cach_chuc:nv('f_cach_chuc'), f_khai_tru:nv('f_khai_tru'),
      g_so_nd:nv('g_so_nd'), g_hoan_thanh:nv('g_hoan_thanh'),
      h_tc_gq:nv('h_tc_gq'), h_kn_gq:nv('h_kn_gq'), h_kn_doi_hts:nv('h_kn_doi_hts'),
      i_so_cuoc:nv('i_so_cuoc'), i_co_vp:nv('i_co_vp'),
      j_vb_ban_hanh:nv('j_vb_ban_hanh'), j_dv_du_kt:nv('j_dv_du_kt'),
      // Nhân sự CN, PCT, UV
      ns_cn_hoten:fd.ns_cn_hoten, ns_cn_dotuoi:fd.ns_cn_dotuoi,
      ns_cn_ngach:fd.ns_cn_ngach, ns_cn_cm:fd.ns_cn_cm, ns_cn_llct:fd.ns_cn_llct,
      ns_pct_hoten:fd.ns_pct_co?fd.ns_pct_hoten:'', ns_pct_dotuoi:fd.ns_pct_co?fd.ns_pct_dotuoi:'',
      ns_pct_ngach:fd.ns_pct_co?fd.ns_pct_ngach:'', ns_pct_cm:fd.ns_pct_co?fd.ns_pct_cm:'', ns_pct_llct:fd.ns_pct_co?fd.ns_pct_llct:'',
      ns_uv_tong:nv('ns_uv_tong'), ns_uv_ct:nv('ns_uv_ct'), ns_uv_kn:Math.max(0,nv('ns_uv_tong')-nv('ns_uv_ct')),
      // Chương trình KTGS
      ct_ubkt_co:!!fd.ct_ubkt_co, ct_ubkt_so_cuoc:nv('ct_ubkt_so_cuoc'), ct_ubkt_thuc_hien:nv('ct_ubkt_thuc_hien'), ct_ubkt_ghi_chu:fd.ct_ubkt_ghi_chu||'',
      ct_btv_co:!!fd.ct_btv_co,  ct_btv_so_cuoc:nv('ct_btv_so_cuoc'),  ct_btv_thuc_hien:nv('ct_btv_thuc_hien'),  ct_btv_ghi_chu:fd.ct_btv_ghi_chu||'',
      // Legacy nhansu (backward compat)
      nhansu:[], nhansu_count:nv('ns_uv_tong')+(fd.ns_cn_hoten?1:0)+(fd.ns_pct_co?1:0),
      confirm_code:code, submitted_at:new Date().toISOString()
    };
    const res=await fetch(`${SB}/rest/v1/ubkt_ptdl_monthly`,{
      method:'POST', headers:{...H(),'Prefer':'return=representation'},
      body:JSON.stringify(payload)
    });
    if(!res.ok) throw new Error(await res.text());
    localStorage.setItem('ptdl_sub_'+fd.orgId+'_'+(fd.periodText||'').replace(/\s/g,'_'), code);
    submittedCode=code; step=7; render();
  }catch(e){
    showAlert('❌ Gửi thất bại: '+e.message);
    if(btn){btn.style.opacity='';btn.style.pointerEvents='';}
    if(spin) spin.style.display='none';
  }
}
function copyCode(){
  if(navigator.clipboard) navigator.clipboard.writeText(submittedCode).then(()=>showAlert('✓ Đã sao chép mã '+submittedCode,'ok'));
}
function resetForm(){
  Object.keys(fd).forEach(k=>{fd[k]=typeof fd[k]==='number'?0:typeof fd[k]==='boolean'?false:'';});
  submittedCode=null; step=1; maxStep=1;
  try{localStorage.removeItem(LS);}catch(e){}
  loadData();
}

// ── VERIFY MODE ────────────────────────────────────────
async function loadVerifyMode(code){
  document.getElementById('app').innerHTML=`
    <div style="max-width:600px;margin:0 auto;padding:14px">
      <div class="hero" style="margin-bottom:12px">
        <div class="hero-inner">
          <div class="hero-badge"><span class="hero-dot"></span>UBKT · Tra cứu báo cáo</div>
          <div class="hero-h">Mã xác nhận: ${esc(code)}</div>
        </div>
      </div>
      <div class="main-card"><div class="card-stripe"></div>
      <div class="card-body" id="vBody" style="text-align:center">Đang tải...</div></div>
    </div>`;
  try{
    const rows=await sbQ('ubkt_ptdl_monthly?select=org_name,period_text,signer_name,signer_role,submitted_at&confirm_code=eq.'+encodeURIComponent(code)+'&limit=1');
    const el=document.getElementById('vBody');
    if(!rows||!rows.length){el.innerHTML='<div class="sd">Không tìm thấy báo cáo với mã này.</div>';return;}
    const rr=rows[0];
    el.style.textAlign='left';
    el.innerHTML=`
      <div style="background:var(--n-50);border:1px solid var(--bd);border-radius:14px;padding:12px;margin-bottom:12px;display:grid;grid-template-columns:1fr 1fr;gap:8px">
        <div><div style="font-size:10.5px;font-weight:800;color:var(--muted);text-transform:uppercase;margin-bottom:2px">Cơ sở Đảng</div><div style="font-weight:900">${esc(rr.org_name||'—')}</div></div>
        <div><div style="font-size:10.5px;font-weight:800;color:var(--muted);text-transform:uppercase;margin-bottom:2px">Kỳ báo cáo</div><div style="font-weight:900;color:var(--blue)">${esc(rr.period_text||'—')}</div></div>
        <div><div style="font-size:10.5px;font-weight:800;color:var(--muted);text-transform:uppercase;margin-bottom:2px">Người lập</div><div style="font-weight:800">${esc(rr.signer_name||'—')} · ${esc(rr.signer_role||'—')}</div></div>
        <div><div style="font-size:10.5px;font-weight:800;color:var(--muted);text-transform:uppercase;margin-bottom:2px">Gửi lúc</div><div style="font-weight:800;color:var(--c-success)">${new Date(rr.submitted_at).toLocaleString('vi-VN')}</div></div>
      </div>
      <div style="text-align:center;padding:10px 0;font-size:12px;color:var(--muted);font-weight:600;border-top:1px solid var(--bd);margin-top:8px">
        ✅ Báo cáo xác thực · Mã: <b>${esc(code)}</b> · UBKT Đảng ủy phường Tân Mỹ
      </div>`;
  }catch(e){document.getElementById('vBody').innerHTML=`<div class="al-err alert">${e.message}</div>`;}
}

// ── INIT ───────────────────────────────────────────────
function initSecurePtdlReport(){
  const params=new URLSearchParams(location.search);
  const vc=params.get('verify');
  if(vc){loadVerifyMode(vc);return;}
  const had=loadLocal();
  loadData();
  if(had) setTimeout(()=>showAlert('Đã khôi phục bản nháp. <a href="#" onclick="resetForm();return false" style="color:var(--blue);font-weight:900">Xóa và nhập mới →</a>','info'),400);
}
if(window.__UBKT_AUTH_READY__) initSecurePtdlReport();
else window.addEventListener('ubkt-auth-ready',initSecurePtdlReport,{once:true});
