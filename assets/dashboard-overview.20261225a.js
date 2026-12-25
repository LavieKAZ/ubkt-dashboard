/* =====================================================================
   Tổng quan "Tổng quan nhiệm vụ" (04/10/2026; lưới thẻ biểu đồ 25/12/2026)
   - Một nguồn dữ liệu: mảng `tasks` đã tải cho Tab Nhiệm vụ (không gọi Supabase riêng).
   - Một hàm tổng hợp duy nhất: summarizeDashboard() chạy 1 vòng qua nhiệm vụ.
   - Trạng thái theo "Đánh giá của VPĐU" (taskFinalAssessment / taskStatusGroup
     định nghĩa trong task-grid-final.js), KHÔNG dùng "Tự đánh giá của đơn vị".
   - Mỗi khối chỉ vẽ lại khi nội dung HTML của nó thay đổi.
   ===================================================================== */
(function(){
  "use strict";

  const UPCOMING_WINDOW_DAYS=30;
  const UPCOMING_PREVIEW=5;
  const BACKLOG_PAGE=50;
  const DASHBOARD_SOURCE_KEY="ubkt.dashboard.source.v1";
  let dashboardSource="all";
  try{dashboardSource=localStorage.getItem(DASHBOARD_SOURCE_KEY)||"all";}catch{}

  /* Màu thống nhất: xanh lá hoàn thành · xanh dương đang xử lý · vàng chưa thẩm định · đỏ trễ hạn · xám tạm dừng */
  const SEGMENTS=[
    {key:"done",label:"Hoàn thành",filter:"Hoàn thành"},
    {key:"processing",label:"Đang xử lý",filter:"Đang xử lý"},
    {key:"unappraised",label:"Chưa thẩm định",filter:"Chưa thẩm định"},
    {key:"late",label:"Trễ hạn / Không hoàn thành",filter:"group:late"},
    {key:"paused",label:"Tạm dừng",filter:"Tạm dừng"}
  ];

  const ICONS={
    total:'<path d="M8 6h12M8 12h12M8 18h12"/><path d="M4 6h.01M4 12h.01M4 18h.01"/>',
    done:'<circle cx="12" cy="12" r="9"/><path d="m8.5 12 2.5 2.5 4.5-5"/>',
    processing:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    late:'<path d="M12 3 2.5 20h19z"/><path d="M12 10v4M12 17h.01"/>',
    unappraised:'<path d="M9 5h6M9 3h6v4H9z"/><path d="M7 5H5v16h14V5h-2"/><path d="M9 13h6M9 17h4"/>',
    eye:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
    flag:'<path d="M6 21V4m0 1h10l-2 4 2 4H6"/>',
    empty:'<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M8 3v4M16 3v4M4 10h16"/>'
  };
  const icon=name=>`<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]||""}</svg>`;
  const esc=value=>escapeHtml(String(value??""));
  const pct=(part,total)=>total?Math.round(part/total*100):0;
  const T=()=>window.tqx;
  const tenDV=v=>T().tenDonVi(v);
  const SEG_MAU={done:"#12B76A",processing:"#2E90FA",unappraised:"#F79009",late:"#F04438",paused:"#98A2B3"};
  const SO_TUAN=4;
  const vnHomNay=()=>{const d=new Date(new Date().toLocaleString("en-US",{timeZone:"Asia/Ho_Chi_Minh"}));d.setHours(0,0,0,0);return d;};
  const ngayThang=d=>`${d.getDate()}/${d.getMonth()+1}`;

  /* ---------------- Tổng hợp số liệu (một vòng duy nhất) ---------------- */
  function isDeleted(task){
    if(taskValue(task,"mergedInto",""))return true;
    const value=taskValue(task,"is_deleted",false);
    return value===true||String(value).toLowerCase()==="true";
  }
  function isFlagged(task){
    const value=taskValue(task,"redFlag",false);
    return value===true||String(value).toLowerCase()==="true";
  }
  function conclusionOf(task){
    return String(taskValue(task,"conclusion","")||taskValue(task,"task","")||"").trim();
  }

  function summarizeDashboard(source){
    const s={tuan:new Array(SO_TUAN+2).fill(0),tuanDv:new Map(),coHan:0,finishPending:0,weekly:new Map(),recurring:0,reported:0,extended:0,stale:0,returned:0,total:0,done:0,processing:0,processingOnly:0,unappraised:0,late:0,overdue:0,paused:0,noDeadline:0,flagged:0,units:new Map(),upcoming:[],backlog:[],signature:""};
    const sig=[];
    function unitRecord(name){
      if(!s.units.has(name))s.units.set(name,{name,total:0,done:0,processing:0,unappraised:0,late:0,overdue:0,paused:0,extended:0,stale:0,returned:0,partners:0});
      return s.units.get(name);
    }
    const weeklyState=typeof window.weeklyReports==="function"?window.weeklyReports():null;
    s.weeklyLoaded=!!weeklyState?.loaded;
    // Nhiệm vụ thực hiện Nghị quyết đều là nhiệm vụ thường xuyên: thống kê đầy đủ như nhiệm vụ có thời hạn.
    const countRecurring=dashboardSource==="resolution";
    for(const task of source){
      if(isDeleted(task))continue;
      if(dashboardSource!=="all"&&typeof taskSource==="function"&&taskSource(task)!==dashboardSource)continue;
      // Báo cáo tuần: tính trong nguồn đang chọn; "Tất cả" trùng cách tính với chức năng nhắc đơn vị trên máy chủ.
      const finalAll=taskFinalAssessment(task),waiting=task.tinhTrangThucHien==="de_nghi_ket_thuc";
      if(!["Hoàn thành","Tạm dừng","Không hoàn thành"].includes(finalAll)&&taskUnit(task)){
        const week=s.weekly.get(taskUnit(task))||{due:0,done:0};
        if(!waiting){week.due++;if(weeklyState?.reported.has(String(task.id)))week.done++;}
        s.weekly.set(taskUnit(task),week);
      }
      const unitName=taskUnit(task)||"Chưa giao đơn vị";
      const unit=unitRecord(unitName);
      for(const partner of taskCoUnits(task))unitRecord(partner).partners++;
      if(taskProgress.staleDays(task)){s.stale++;unit.stale++;}
      const returned=Number(task.soLanTraLai)||0;s.returned+=returned;unit.returned+=returned;
      if(task.lichSuGiaHan?.length){s.extended++;unit.extended++;}
      if(taskProgress.type(task)==="thuong_xuyen"){
        s.recurring++;
        if(task.kyDaBaoCao?.[taskProgress.month()]||task.lastReportedPeriod===taskProgress.month())s.reported++;
        if(!countRecurring)continue;
      }
      s.total++;
      const final=taskFinalAssessment(task);
      if(task.tinhTrangThucHien==="de_nghi_ket_thuc"&&!["Hoàn thành","Tạm dừng","Không hoàn thành","Trễ hạn"].includes(final))s.finishPending++;
      const group=taskStatusGroup(task);
      const segment=final==="Chưa thẩm định"?"unappraised":group==="processing"?"processing":group;
      if(group==="done")s.done++;
      else if(group==="late")s.late++;
      else if(group==="paused")s.paused++;
      else{s.processing++;if(segment==="unappraised")s.unappraised++;else s.processingOnly++;}
      const flagged=isFlagged(task);
      if(flagged)s.flagged++;
      const deadline=taskDeadline(task);
      const days=diffDays(deadline);
      if(days===null)s.noDeadline++;


      unit.total++;unit[segment]++;
      if(taskIsDateOverdue(task,days)){s.overdue++;unit.overdue++;}
      // Hạn xử lý theo tuần: nhiệm vụ chưa hoàn thành, không tạm dừng, có thời hạn
      if(group!=="done"&&group!=="paused"&&days!==null){
        const cuoiTuan=7-(vnHomNay().getDay()||7);
        const o=days<0?0:days<=cuoiTuan?1:Math.min(SO_TUAN+1,2+Math.floor((days-cuoiTuan-1)/7));
        s.tuan[o]++;s.coHan++;
        if(o<=1){const d=s.tuanDv.get(unitName)||{qua:0,nay:0};o===0?d.qua++:d.nay++;s.tuanDv.set(unitName,d);}
      }

      const open=group!=="done";
      // Lịch sắp đến hạn: chưa hoàn thành, không tạm dừng, có thời hạn ≤ 30 ngày tới (kể cả đã quá hạn)
      if(open&&group!=="paused"&&days!==null&&days<=UPCOMING_WINDOW_DAYS)s.upcoming.push({task,days,deadline,final});
      // Tồn đọng: chưa hoàn thành hoặc có Ghi chú cần theo dõi
      if(open||flagged)s.backlog.push({task,days,deadline,final,group,flagged});
      sig.push(`${task.id}:${final}:${deadline}:${flagged?1:0}:${unitName}`);
    }
    s.upcoming.sort((a,b)=>a.deadline.localeCompare(b.deadline)||String(taskDoc(a.task)).localeCompare(String(taskDoc(b.task)),"vi"));
    s.backlog.sort((a,b)=>(b.flagged-a.flagged)||((b.group==="late")-(a.group==="late"))||((a.days??1e9)-(b.days??1e9))||String(taskDoc(a.task)).localeCompare(String(taskDoc(b.task)),"vi"));
    s.signature=sig.join("|");
    return s;
  }
  window.summarizeDashboard=summarizeDashboard;

  /* ---------------- Vẽ có kiểm tra thay đổi ---------------- */
  function paint(id,markup){
    const el=document.getElementById(id);
    if(!el||el.__dovHtml===markup)return false;
    el.innerHTML=markup;el.__dovHtml=markup;
    return true;
  }

  /* ---------------- A. Thời điểm cập nhật ---------------- */
  let lastSignature=null;let lastTasksRef=null;let updatedAt=null;
  function trackUpdated(summary){
    if(summary.signature!==lastSignature||tasks!==lastTasksRef){lastSignature=summary.signature;lastTasksRef=tasks;updatedAt=new Date();}
    const label=updatedAt?`Cập nhật lúc ${new Intl.DateTimeFormat("vi-VN",{hour:"2-digit",minute:"2-digit"}).format(updatedAt)}, ${new Intl.DateTimeFormat("vi-VN",{day:"2-digit",month:"2-digit",year:"numeric"}).format(updatedAt)}`:"Đang tổng hợp dữ liệu…";
    const el=document.getElementById("dovUpdated");if(el&&el.textContent!==label)el.textContent=label;
  }

  /* ---------------- B. Cần đôn đốc: quá hạn theo ngày, chưa cập nhật, chờ thẩm định kết thúc ---------------- */
  function kpiCard({label,value,foot,filter,color,max}){
    const action=filter==="recurring"?'openDashboardGrid({type:&quot;thuong_xuyen&quot;})':filter===null?"openDashboardGrid({})":`openDashboardGrid({assessment:${JSON.stringify(filter).replace(/"/g,"&quot;")}})`;
    const so=Number(value)||0,rong=max?Math.max(so?4:0,so/max*100):0;
    return `<button type="button" class="dov-kpi tqx-muc" title="${esc(foot)}" onclick="${action}" aria-label="${esc(label)}: ${value}. Mở Tab Nhiệm vụ với bộ lọc này">
      <span class="h"><span class="dov-kpi-label">${esc(label)}</span><b class="dov-kpi-value">${value}</b></span>
      <span class="thanh"><i style="width:${rong.toFixed(1)}%;background:${color}"></i></span><small>${esc(foot)}</small>
    </button>`;
  }
  function renderKpis(s){
    const ds=[
      {label:"Quá hạn theo ngày",value:s.overdue,foot:"Theo ngày hết hạn ghi trong nhiệm vụ",filter:"date:overdue",color:"#F04438"},
      {label:"Chưa cập nhật",value:s.stale??"—",foot:"Đơn vị chưa cập nhật tiến độ",filter:s.historical?null:"stale",color:"#2E90FA"},
      {label:"Chờ thẩm định kết thúc",value:s.historical?"—":s.finishPending,foot:"Đơn vị đề nghị kết thúc, chờ thẩm định",filter:s.historical?null:"completion_pending",color:"#F79009"}];
    const max=Math.max(1,...ds.map(d=>Number(d.value)||0));
    return ds.map(d=>kpiCard({...d,max})).join("");
  }
  function soDau(so,chip,tone="deu"){return `<span>${so}</span>${chip?`<em class="tqx-chip is-${tone}">${chip}</em>`:""}`;}

  /* ---------------- B2. Theo nguồn nhiệm vụ ---------------- */
  function renderNguon(s){
    const ds=Array.isArray(tasks)?tasks.filter(task=>!isDeleted(task)):[];
    const NG=[["conclusion","Kết luận","#2E90FA"],["resolution","Nghị quyết","#7A5AF8"],["directive","Chỉ đạo Thường trực Đảng ủy","#06AED4"]].map(([k,t,m])=>{
      const list=ds.filter(task=>typeof taskSource!=="function"?k==="conclusion":taskSource(task)===k);
      return {k,t,m,n:list.length,xong:list.filter(task=>taskStatusGroup(task)==="done").length};
    });
    paint("dovNguonSo",soDau(ds.length,"nhiệm vụ đang theo dõi"));
    return T().chong(NG.map(x=>[x.n,x.m,x.t]))+`<div class="tqx-ds">${NG.map(x=>`<button type="button" class="tqx-dong" onclick="setDashboardSource('${x.k}')"><i style="background:${x.m}"></i><span>${esc(x.t)}</span><b>${x.n}</b><small>${pct(x.xong,x.n)}% hoàn thành</small></button>`).join("")}</div>`+
      `<button type="button" class="tqx-chan-nut" onclick="openDashboardGrid({type:&quot;thuong_xuyen&quot;})" aria-label="Nhiệm vụ thường xuyên đã báo cáo: ${s.reported}/${s.recurring}"><span class="h"><span>Nhiệm vụ thường xuyên đã báo cáo</span><b>${s.reported}/${s.recurring}</b></span>${T().chong([[s.reported,"#12B76A","Đã báo cáo"],[Math.max(0,s.recurring-s.reported),"#EEF1F5","Chưa báo cáo"]])}</button>`;
  }

  /* ---------------- C1. Tiến độ tổng thể (vòng tròn + chú giải) ---------------- */
  function renderOverall(s){
    paint("dovTongSo",s.total?soDau(pct(s.done,s.total)+"%",`${s.done}/${s.total} hoàn thành`,"tot"):"");
    if(!s.total)return emptyState("Chưa có nhiệm vụ nào","Khi có nhiệm vụ được giao, tỷ lệ hoàn thành sẽ hiển thị tại đây.");
    const val=seg=>seg.key==="processing"?s.processingOnly:s[seg.key];
    const legend=SEGMENTS.map(seg=>`<button type="button" class="tqx-dong dov-legend-row" onclick="openDashboardGrid({assessment:${JSON.stringify(seg.filter).replace(/"/g,"&quot;")}})"><i style="background:${SEG_MAU[seg.key]}"></i><span title="${esc(seg.label)}">${esc(seg.label)}</span><b>${val(seg)}</b><small>${pct(val(seg),s.total)}%</small></button>`).join("");
    return `<div class="tqx-vong-k"><div class="dov-donut-moi" role="img" aria-label="Tổng nhiệm vụ: ${s.total}. Hoàn thành ${pct(s.done,s.total)}%">${T().vong(SEGMENTS.map(seg=>[val(seg),SEG_MAU[seg.key],seg.label]),s.total,s.total,"nhiệm vụ")}</div><div class="tqx-ds dov-legend">${legend}</div></div>`;
  }

  /* ---------------- C2. Tiến độ theo đơn vị ---------------- */
  const unitSortKeys={name:u=>u.name,done:u=>u.done,processing:u=>u.processing,unappraised:u=>u.unappraised,week:u=>{const w=lastSummary?.weekly?.get(u.name);return w?w.due-w.done:-1;},overdue:u=>u.overdue,late:u=>u.late,extended:u=>u.extended,stale:u=>u.stale||0,returned:u=>u.returned,partners:u=>u.partners??0,pct:u=>u.total?u.done/u.total:0};
  let unitSort="overdue", unitSortDirection=-1;
  function sortedUnits(s){
    const value=unitSortKeys[unitSort];
    return [...s.units.values()].sort((a,b)=>{
      const delta=unitSort==="name"?value(a).localeCompare(value(b),"vi"):value(a)-value(b);
      return unitSortDirection*delta||a.done/a.total-b.done/b.total||a.name.localeCompare(b.name,"vi");
    });
  }
  window.sortDashboardUnits=function(key){
    if(!Object.hasOwn(unitSortKeys,key)||!lastSummary)return;
    unitSortDirection=unitSort===key?-unitSortDirection:(key==="name"?1:-1);
    unitSort=key;
    paint("dovUnits",renderUnits(lastSummary));
    document.querySelector("#dovUnits [data-sort="+key+"]")?.focus();
  };
  let unitsFull=false;
  window.toggleDashboardUnitsTable=function(){
    unitsFull=!unitsFull;
    const b=document.getElementById("dovUnitsFull");if(b){b.textContent=unitsFull?"Thu gọn bảng":"Bảng đầy đủ";b.setAttribute("aria-expanded",String(unitsFull));}
    if(lastSummary)paint("dovUnits",renderUnits(lastSummary));
  };
  function renderUnits(s){
    paint("dovUnitsSo",soDau(s.units.size,"đơn vị chủ trì"));
    return unitsFull?renderUnitsFull(s):renderUnitsCompact(s);
  }
  function renderUnitsCompact(s){
    const units=sortedUnits(s);
    if(!units.length)return emptyState("Chưa có đơn vị nào được giao việc","Số liệu từng đơn vị sẽ hiển thị khi có nhiệm vụ.");
    const title=(key,label)=>`<button type="button" data-sort="${key}" onclick="sortDashboardUnits(this.dataset.sort)" aria-pressed="${key===unitSort}">${label}${key===unitSort?(unitSortDirection<0?" ↓":" ↑"):""}</button>`;
    const rows=units.map((u,j)=>{
      const week=s.weekly?.get(u.name),weekText=s.historical||!s.weeklyLoaded||!week?"—":`${week.done}/${week.due}`;
      const thieu=week&&s.weeklyLoaded&&week.done<week.due;
      return `<div class="dov-unit-row dov-dvh">
        <button type="button" class="dov-unit-name" data-unit="${esc(u.name)}" onclick="openDashboardGrid({sheet:this.dataset.unit})" ${s.historical?"disabled":""}><b title="${esc(tenDV(u.name))}">${esc(tenDV(u.name))}</b><small>${u.total} nhiệm vụ${u.paused?` · ${u.paused} tạm dừng`:""}</small></button>
        ${T().chong(SEGMENTS.map(seg=>[u[seg.key],SEG_MAU[seg.key],seg.label]),j*40)}
        <span class="dov-unit-pct"><b>${pct(u.done,u.total)}%</b></span>
        <span class="dov-unit-num" title="Quá hạn theo ngày"><small class="sr-only">Quá hạn</small><b class="tqx-hd ${u.overdue&&u.overdue!=="—"?"do":"xam"}">${u.overdue}</b></span>
        <span class="dov-unit-num" title="Nhiệm vụ chủ trì đã báo cáo tuần này / cần báo cáo"><small class="sr-only">Báo cáo tuần</small><b class="tqx-hd ${thieu?"cam":"xam"}">${weekText}</b></span>
        ${s.historical?`<span class="dov-unit-num"><small class="sr-only">Phối hợp</small><b class="tqx-hd xam">—</b></span>`:`<button type="button" class="dov-unit-partners" data-unit="${esc(u.name)}" onclick="openDashboardGrid({sheet:this.dataset.unit,role:'partner'})" aria-label="Phối hợp · ${esc(tenDV(u.name))}: ${u.partners}"><span class="dov-unit-num"><small class="sr-only">Phối hợp</small><b class="tqx-hd ${u.partners?"xanh":"xam"}">${u.partners}</b></span></button>`}
      </div>`;
    }).join("");
    const head=`<div class="dov-dvh dov-dvh-dau">${title("name","Đơn vị")}<span>Tiến độ</span>${title("pct","Tỷ lệ")}${title("overdue","Quá hạn")}${title("week","Báo cáo tuần")}${title("partners","Phối hợp")}</div>`;
    return T().chuGiai(SEGMENTS.slice(0,4).map(seg=>[seg.label,SEG_MAU[seg.key]]))+`<div class="dov-dvh-ds">${head}${rows}</div>`;
  }
  function renderUnitsFull(s){
    const units=sortedUnits(s);
    if(!units.length)return emptyState("Chưa có đơn vị nào được giao việc","Số liệu từng đơn vị sẽ hiển thị khi có nhiệm vụ.");
    const num=(value,tone,label,title)=>`<span class="dov-unit-num ${tone}${value?"":" is-zero"}" title="${esc(title||label)}"><small>${label}</small><b>${value}</b></span>`;
    const rows=units.map(u=>{
      const bar=SEGMENTS.map(seg=>u[seg.key]?`<i class="is-${seg.key}" style="width:${(u[seg.key]/u.total*100).toFixed(2)}%" title="${esc(seg.label)}: ${u[seg.key]}"></i>`:"").join("");
      const week=s.weekly?.get(u.name),weekText=s.historical||!s.weeklyLoaded||!week?"—":`${week.done}/${week.due}`;
      const weekTone=week&&s.weeklyLoaded&&week.done<week.due?"is-week-missing":"";
      const paused=u.paused?` · ${u.paused} tạm dừng`:"";
      return `<div class="dov-unit-row">
        <button type="button" class="dov-unit-name" data-unit="${esc(u.name)}" onclick="openDashboardGrid({sheet:this.dataset.unit})" ${s.historical?"disabled":""}><b>${esc(tenDV(u.name))}</b><small>${u.total} nhiệm vụ${paused}</small></button>
        <span class="dov-unit-bar" aria-hidden="true">${bar}</span>
        ${num(u.done,"is-done","Hoàn thành")}${num(u.processing,"is-processing","Đang xử lý")}${num(u.unappraised,"is-unappraised","Chưa thẩm định")}${num(u.overdue,"is-late is-overdue","Quá hạn","Quá hạn theo ngày")}${num(u.late,"is-late","Trễ hạn","Trễ hạn, không hoàn thành theo thẩm định của Văn phòng Đảng ủy")}
        ${num(weekText,weekTone,"Báo cáo tuần","Nhiệm vụ chủ trì đã báo cáo tuần này / cần báo cáo")}${num(u.stale??"—","","Chưa cập nhật")}${num(u.returned,"","Trả lại")}<span class="dov-unit-pct"><b>${pct(u.done,u.total)}%</b></span>
        ${s.historical?num("—","","Phối hợp"):`<button type="button" class="dov-unit-partners" data-unit="${esc(u.name)}" onclick="openDashboardGrid({sheet:this.dataset.unit,role:'partner'})" aria-label="Phối hợp · ${esc(u.name)}: ${u.partners}">${num(u.partners,"","Phối hợp")}</button>`}
      </div>`;
    }).join("");
    const title=(key,label)=>`<button type="button" data-sort="${key}" onclick="sortDashboardUnits(this.dataset.sort)" aria-pressed="${key===unitSort}">${label}${key===unitSort?(unitSortDirection<0?" ↓":" ↑"):""}</button>`;
    const head=`<div class="dov-unit-head">${title("name","Đơn vị")}<span>Tiến độ</span>${title("done","Hoàn thành")}${title("processing","Đang xử lý")}${title("unappraised","Chưa thẩm định")}${title("overdue","Quá hạn")}${title("late","Trễ hạn")}${title("week","Báo cáo tuần")}${title("stale","Chưa cập nhật")}${title("returned","Trả lại")}${title("pct","Tỷ lệ")}${title("partners","Phối hợp")}</div>`;
    const legend=SEGMENTS.map(seg=>`<span><i class="dov-dot is-${seg.key}" aria-hidden="true"></i>${esc(seg.label)}</span>`).join("");
    return `<div class="dov-unit-legend">${legend}</div><div class="dov-unit-list">${head}${rows}</div>`;
  }

  /* ---------------- 3. Lịch xử lý sắp đến hạn ---------------- */
  function dueInfo(days){
    if(days<0)return {text:`Quá hạn ${-days} ngày`,tone:"is-danger"};
    if(days===0)return {text:"Đến hạn hôm nay",tone:"is-danger"};
    if(days<=7)return {text:`Còn ${days} ngày`,tone:"is-warning"};
    return {text:`Còn ${days} ngày`,tone:"is-neutral"};
  }
  function dateHeading(iso){
    const date=parseDate(iso);
    if(!date)return fmt(iso);
    const weekday=new Intl.DateTimeFormat("vi-VN",{weekday:"long"}).format(date);
    return `${weekday.charAt(0).toUpperCase()}${weekday.slice(1)}, ${fmt(iso)}`;
  }
  let deadlinesExpanded=false;
  function lichDong(entry){
    const task=entry.task,d=parseDate(entry.deadline),due=dueInfo(entry.days);
    const tone=entry.days<0||entry.days===0?"do":entry.days<=7?"cam":"";
    const conclusion=conclusionOf(task)||"Chưa có nội dung kết luận";
    return `<li class="d"><span class="tqx-ngay ${tone}" title="${esc(dateHeading(entry.deadline))} · ${esc(due.text)}"><b>${d?String(d.getDate()).padStart(2,"0"):"—"}</b><small>${d?"tháng "+(d.getMonth()+1):""}</small></span>
      <div class="nd"><b>${esc(taskDoc(task)||"Chưa có số văn bản")}</b><p title="${esc(conclusion)}">${esc(conclusion)}</p><small>${esc(tenDV(taskUnit(task)))} · ${esc(entry.final)} · ${esc(due.text)}</small></div>
      <button type="button" class="tqx-btn" onclick="openDashboardDeadlineTask(${esc(JSON.stringify(String(task.id)))})">${icon("eye")}<span>Xem nhiệm vụ</span></button></li>`;
  }
  function renderDeadlineList(s, dates){
    const qua=s.upcoming.filter(e=>e.days<0).length;
    paint("dovLichSo",soDau(s.upcoming.length,s.historical?"":qua?`${qua} nhiệm vụ đã quá hạn`:"trong 30 ngày tới",qua?"xau":"deu"));
    if(!s.upcoming.length)return emptyState(s.historical?"Số liệu tháng đã lưu không có lịch đến hạn":"Không có nhiệm vụ đến hạn trong 30 ngày tới","Nhiệm vụ chưa có thời hạn không được đưa vào lịch này.","compact");
    if(deadlinesExpanded)return `<ul class="tqx-lich">${s.upcoming.map(lichDong).join("")}</ul>`;
    const ranked=[...dates].sort((a,b)=>Math.abs(a[1])-Math.abs(b[1])||a[1]-b[1]);
    const nearest=ranked.slice(0,UPCOMING_PREVIEW);
    const overdue=ranked.find(([,days])=>days<0);
    if(overdue&&!nearest.some(([,days])=>days<0))nearest[nearest.length-1]=overdue;
    const preview=new Set(nearest.map(([date])=>date));
    return `<ul class="tqx-lich">${s.upcoming.filter(entry=>preview.has(entry.deadline)).slice(0,UPCOMING_PREVIEW).map(lichDong).join("")}</ul>`;
  }

  /* ---------------- C3. Hạn xử lý các tuần tới ---------------- */
  function renderTuan(s){
    paint("dovTuanSo",s.historical?soDau("—",""):soDau(s.coHan,"nhiệm vụ có thời hạn"));
    if(s.historical||!s.tuan)return emptyState("Số liệu tháng đã lưu không chia theo tuần","Chọn Số liệu hiện tại để xem hạn xử lý các tuần tới.","compact");
    const hom=vnHomNay(),cuoi=new Date(hom);cuoi.setDate(hom.getDate()+(7-(hom.getDay()||7)));
    const nhan=i=>{if(i===0)return "Quá hạn";if(i===1)return "Tuần này";if(i===SO_TUAN+1)return "Sau đó";const a=new Date(cuoi);a.setDate(cuoi.getDate()+1+(i-2)*7);return `Từ ${ngayThang(a)}`;};
    const mau=i=>i===0?"#F04438":i===1?"#F79009":"#2E90FA";
    const max=Math.max(1,...s.tuan);
    const cot=s.tuan.map((v,i)=>`<div title="${esc(nhan(i))}: ${v} nhiệm vụ"><b>${v}</b><i style="height:calc((100% - 38px) * ${(v/max).toFixed(3)});background:linear-gradient(180deg,${mau(i)},${mau(i)}99);animation-delay:${i*50}ms"></i><span>${esc(nhan(i))}</span></div>`).join("");
    const dv=[...s.tuanDv.entries()].map(([u,d])=>[u,d.qua,d.nay]).sort((a,b)=>(b[1]+b[2])-(a[1]+a[2])||b[1]-a[1]).slice(0,6);
    const mx=Math.max(1,...dv.map(x=>x[1]+x[2]));
    return `<div class="tqx-tuan" style="--n:${s.tuan.length}">${cot}</div>`+T().chuGiai([["Đã quá hạn","#F04438"],["Đến hạn tuần này","#F79009"],["Các tuần tới","#2E90FA"]])+
      (dv.length?`<div class="tqx-chan"><small>Quá hạn và đến hạn tuần này theo đơn vị</small>${dv.map(([u,q,n],i)=>`<div class="tqx-vach"><span title="${esc(tenDV(u))}">${esc(tenDV(u))}</span><div>${q?`<i style="flex:${q};background:#F04438;animation-delay:${i*50}ms"></i>`:""}${n?`<i style="flex:${n};background:#F79009;animation-delay:${i*50}ms"></i>`:""}<i style="flex:${mx-q-n};background:transparent"></i></div><b>${q+n}</b></div>`).join("")}</div>`:"");
  }
  function renderTonDong(s){
    if(s.historical||!s.backlog.length)return emptyState(s.historical?"Số liệu tháng đã lưu không có danh sách tồn đọng":"Không có nhiệm vụ tồn đọng","Tất cả nhiệm vụ đã hoàn thành.","compact");
    const m=new Map();s.backlog.forEach(e=>{const u=taskUnit(e.task)||"Chưa giao đơn vị";m.set(u,(m.get(u)||0)+1);});
    const ds=[...m.entries()].sort((a,b)=>b[1]-a[1]).slice(0,7),mx=ds[0][1];
    return ds.map(([u,v],i)=>`<div class="tqx-vach"><span title="${esc(tenDV(u))}">${esc(tenDV(u))}</span><div><i style="flex:${v};background:#F79009;animation-delay:${i*60}ms"></i><i style="flex:${mx-v};background:transparent"></i></div><b>${v}</b></div>`).join("")+T().chuGiai([["Chưa hoàn thành hoặc có ghi chú cần theo dõi","#F79009"]]);
  }

  /* ---------------- D. Nhiệm vụ tồn đọng (ẩn mặc định) ---------------- */
  let backlogQuery="";let backlogTimer=null;let backlogLimit=BACKLOG_PAGE;
  function renderBacklog(s){
    const query=norm(backlogQuery);
    const rows=query?s.backlog.filter(entry=>{const data=typeof directiveFields==="function"?directiveFields(entry.task):{};return norm(`${taskDoc(entry.task)} ${conclusionOf(entry.task)} ${taskUnit(entry.task)} ${Object.values(data).join(" ")}`).includes(query);}):s.backlog;
    if(!rows.length)return emptyState(query?"Không tìm thấy nhiệm vụ phù hợp":"Không có nhiệm vụ tồn đọng",query?"Thử từ khóa khác.":"Tất cả nhiệm vụ đã hoàn thành.","compact");
    const shown=rows.slice(0,backlogLimit);
    const body=shown.map(entry=>{
      const task=entry.task;
      const due=entry.days===null?{text:"Chưa có thời hạn",tone:"is-neutral"}:dueInfo(entry.days);
      const note=entry.flagged?String(taskValue(task,"redFlagNote","")||"").trim():"";
      return `<li class="dov-backlog-row${entry.flagged?" is-flagged":""}">
        <div class="dov-backlog-main">
          <b class="dov-due-doc">${entry.flagged?`<span class="dov-flag" title="Có Ghi chú cần theo dõi">${icon("flag")}</span>`:""}${esc(taskDoc(task)||"Chưa có số văn bản")}</b>
          <p class="dov-due-text" title="${esc(conclusionOf(task))}">${esc(conclusionOf(task)||"Chưa có nội dung kết luận")}</p>
          ${note?`<p class="dov-red-note">Ghi chú cần theo dõi: ${esc(note)}</p>`:""}
        </div>
        <span class="dov-backlog-unit">${esc(taskUnit(task)||"Chưa giao đơn vị")}</span>
        <span class="dov-backlog-due"><span>${entry.deadline?esc(fmt(entry.deadline)):"—"}</span><em class="dov-due-badge ${due.tone}">${esc(due.text)}</em></span>
        <span class="dov-status is-${entry.final==="Chưa thẩm định"?"unappraised":entry.group}">${esc(entry.final)}</span>
        <button type="button" class="dov-view-btn" onclick="openTaskLogModal(${esc(JSON.stringify(String(task.id)))})">${icon("eye")}<span>Xem</span></button>
      </li>`;
    }).join("");
    const more=rows.length>shown.length?`<div class="dov-backlog-more"><span>Đang hiển thị ${shown.length}/${rows.length} nhiệm vụ.</span><button type="button" class="dov-btn" onclick="showMoreDashboardBacklog()">Hiển thị thêm ${Math.min(BACKLOG_PAGE,rows.length-shown.length)}</button></div>`:"";
    return `<ul class="dov-backlog-list">${body}</ul>${more}`;
  }

  function emptyState(title,text,size=""){
    return `<div class="dov-empty ${size?`is-${size}`:""}"><span>${icon("empty")}</span><div><b>${esc(title)}</b><p>${esc(text)}</p></div></div>`;
  }

  /* ---------------- Vẽ toàn trang (gọi 1 lần mỗi lượt render) ---------------- */
  let lastSummary=null;
  let snapshots=[], snapshotKey="", snapshotProfile="", snapshotsLoaded=false;
  const monthLabel=key=>key.slice(5)+"/"+key.slice(0,4);
  function snapshotSummary(record){
    const adapt=row=>({...row,name:row.unit,overdue:row.overdue??"—",processing:row.total-row.done-row.late-row.paused-row.unappraised});
    const payload=record.data,t=adapt(payload.totals);
    return {...t,historical:true,processingOnly:t.processing,processing:t.processing+t.unappraised,
      upcoming:[],backlog:[],signature:record.ky,units:new Map(payload.units.map(row=>[row.unit,adapt(row)]))};
  }
  async function loadSnapshots(){
    const profile=currentProfile?.id;
    if(!profile||!databaseReady||snapshotsLoaded)return;
    snapshotsLoaded=true;
    const {data,error}=await getSupabaseClient().from("ubkt_period_snapshots").select("ky,created_at,data").order("ky",{ascending:false});
    if(profile!==currentProfile?.id)return;
    if(!error){snapshots=data||[];renderDashboardOverview();}
  }
  function paintPeriodControls(){
    const box=document.getElementById("taskPeriodControls");
    if(!box)return;
    if(snapshotProfile!==currentProfile?.id){snapshotProfile=currentProfile?.id;snapshotsLoaded=false;snapshots=[];snapshotKey="";}
    box.hidden=!taskProgress.manager();
    if(box.hidden)return;
    const key=taskProgress.month(),closed=snapshots.find(row=>row.ky===key);
    const options=snapshots.map(row=>`<option value="${esc(row.ky)}" ${row.ky===snapshotKey?"selected":""}>Tháng ${monthLabel(row.ky)}</option>`).join("");
    paint("taskPeriodControls",`<label><span class="dov-period-text">Xem số liệu</span><select class="field" title="Xem số liệu" aria-label="Xem số liệu" onchange="selectClosedProgressPeriod(this.value)"><option value="">Số liệu hiện tại</option>${options}</select></label>
      ${closed?`<span>Đã lưu ngày ${new Date(closed.created_at).toLocaleDateString("vi-VN",{day:"2-digit",month:"2-digit",year:"numeric"})}</span>`:`<button type="button" class="btn btn-ghost" onclick="closeCurrentProgressPeriod()">Lưu số liệu tháng ${monthLabel(key)}</button>`}
`);
    loadSnapshots().catch(()=>{});
  }
  window.selectClosedProgressPeriod=key=>{snapshotKey=key;renderDashboardOverview();};
  window.closeCurrentProgressPeriod=()=>{
    const key=taskProgress.month();
    if(!taskProgress.manager())return;
    taskProgress.dialog("Lưu số liệu tháng "+monthLabel(key),"<p>Số liệu tháng được lưu cố định để đối chiếu.</p>",async()=>{
      const row=await taskProgress.rpc("close_task_period",{p_ky:key});
      snapshots=[row,...snapshots.filter(item=>item.ky!==key)];renderDashboardOverview();
    },"Lưu số liệu");
  };
  function renderDashboardOverview(){
    const page=document.getElementById("page-dashboard");
    if(!page||page.classList.contains("hidden"))return;
    // Tài khoản đơn vị không được xem số liệu tổng hợp
    if(typeof isUnitUser==="function"&&isUnitUser()){["dovKpis","dovOverall","dovUnits","dovDeadlines","dovBacklogList","dovNguon","dovTuan","dovTonDong"].forEach(id=>paint(id,""));return;}
    const headerButton=document.getElementById("headerTaskBtn");if(headerButton)headerButton.style.display="none";
    // Đang tải lần đầu: vẽ khung chờ thay cho "Chưa có nhiệm vụ" để không hiện số liệu sai
    const initialLoading=document.body.classList.contains("ubkt-initial-loading")&&!(Array.isArray(tasks)&&tasks.length);
    page.classList.toggle("is-loading",initialLoading);
    if(initialLoading){
      paint("dovKpis",`<span class="sr-only" role="status" aria-live="polite">Đang tải số liệu Tổng quan…</span>${'<i class="dov-skel dov-skel-kpi" aria-hidden="true"></i>'.repeat(6)}`);
      ["dovOverall","dovUnits","dovDeadlines","dovNguon","dovTuan","dovTonDong"].forEach(id=>paint(id,`<div class="dov-skel-block" aria-hidden="true">${'<i class="dov-skel"></i>'.repeat(id==="dovUnits"?6:4)}</div>`));
      const updated=document.getElementById("dovUpdated");if(updated)updated.textContent="Đang tải dữ liệu…";
      return;
    }
    paintPeriodControls();
    renderDashboardSourceSwitcher();
    const record=snapshots.find(row=>row.ky===snapshotKey);
    const s=record?snapshotSummary(record):summarizeDashboard(Array.isArray(tasks)?tasks:[]);
    page.classList.toggle("is-closed-period",!!record);
    lastSummary=s;
    const queue=document.getElementById("dovReviewQueue");
    const pending=taskUpdateRequests.filter(row=>row.status==="pending").length;
    queue.hidden=!!record||!canReviewTaskUpdates()||!pending;
    if(!queue.hidden)queue.innerHTML='<button class="dov-pill is-alert" type="button" onclick="setApprovalFilter(&quot;pending&quot;);switchPage(&quot;approvals&quot;)">Đề nghị chờ duyệt<b>'+pending+'</b></button>';
    paintDailyBrief(s);
    trackUpdated(s);
    paint("dovKpis",renderKpis(s));
    paint("dovDonDocSo",soDau(s.overdue,s.historical?"":"quá hạn theo ngày",s.overdue?"xau":"deu"));
    paint("dovNguon",record?emptyState("Số liệu tháng đã lưu không tách theo nguồn","Chọn Số liệu hiện tại để xem theo nguồn nhiệm vụ.","compact"):renderNguon(s));
    paint("dovTuan",renderTuan(s));
    paint("dovTonDong",renderTonDong(s));
    if(record)document.querySelectorAll("#dovKpis button").forEach(button=>button.disabled=true);
    paint("dovOverall",renderOverall(s));
    paint("dovUnits",renderUnits(s));
    paintRemindButton(s,!!record);
    if(!record&&typeof window.loadWeeklyReports==="function"&&!s.weeklyLoaded)window.loadWeeklyReports().then(changed=>{if(changed)renderDashboardOverview();});
    if(record)document.querySelectorAll("#dovOverall button,.dov-unit-row button,#dovNguon button").forEach(button=>button.disabled=true);
    paintDeadlines(s);
    const count=document.getElementById("dovBacklogCount");
    if(count)count.textContent=String(s.historical?"—":s.backlog.length);
    const nut=document.getElementById("dovBacklogToggle");if(nut)nut.disabled=!!s.historical||!s.backlog.length;
    if(!document.getElementById("dovBacklogBody")?.hidden)paint("dovBacklogList",renderBacklog(s));
  }
  window.renderDashboardOverview=renderDashboardOverview;
  function paintRemindButton(s,historical){
    const button=document.getElementById("dovRemindBtn");if(!button)return;
    const canRemind=typeof isOversightUser==="function"&&isOversightUser();
    const missing=[...(s.weekly?.values()||[])].reduce((sum,week)=>sum+Math.max(0,week.due-week.done),0);
    button.hidden=!canRemind||historical;
    button.disabled=false;
    const label=button.querySelector("[data-label]");if(label)label.textContent="Nhắc đơn vị báo cáo";
    button.title=s.weeklyLoaded&&missing?`${missing} nhiệm vụ chủ trì chưa báo cáo tuần này`:"Nhắc báo cáo nhiệm vụ, Nghị quyết";
  }
  function renderDashboardSourceSwitcher(){
    const el=document.getElementById("dashboardSourceSwitcher");if(!el)return;
    const source=Array.isArray(tasks)?tasks.filter(task=>!isDeleted(task)):[];
    const items=[{key:"conclusion",label:"Kết luận"},{key:"directive",label:"Chỉ đạo Thường trực Đảng ủy"},{key:"resolution",label:"Nghị quyết"},{key:"all",label:"Tất cả"}];
    el.innerHTML=items.map(item=>{const count=item.key==="all"?source.length:source.filter(task=>typeof taskSource!=="function"||taskSource(task)===item.key).length;return `<button type="button" class="task-source-toggle ${dashboardSource===item.key?"is-active":""}" aria-pressed="${dashboardSource===item.key}" onclick="setDashboardSource('${item.key}')">${item.label} · ${count}</button>`;}).join("");
  }
  // Từ Tổng quan mở Tab Nhiệm vụ theo đúng nguồn đang xem.
  window.openDashboardGrid=function(options={}){
    const opts={...options,source:options.taskId!=null?"all":dashboardSource};
    if(opts.sheet==="Chưa giao đơn vị")opts.sheet="__unassigned";
    return window.openTaskGridView(opts);
  };
  window.setDashboardSource=function(value){dashboardSource=["conclusion","directive","resolution","all"].includes(value)?value:"all";window.currentTaskSource=dashboardSource;try{localStorage.setItem(DASHBOARD_SOURCE_KEY,dashboardSource);}catch{};renderDashboardOverview();};

  /* ---------------- Tương tác ---------------- */
  window.toggleDashboardBacklog=function(force){
    const card=document.getElementById("dovBacklog");const body=document.getElementById("dovBacklogBody");const button=document.getElementById("dovBacklogToggle");
    if(!card||!body||!button)return;
    const open=typeof force==="boolean"?force:body.hidden;
    body.hidden=!open;card.hidden=!open;card.classList.toggle("is-collapsed",!open);
    button.setAttribute("aria-expanded",String(open));button.textContent=open?"Thu gọn":"Mở rộng";
    if(open&&lastSummary)paint("dovBacklogList",renderBacklog(lastSummary));
    if(open)card.scrollIntoView({block:"start",behavior:"smooth"});
  };
  window.queueDashboardBacklogSearch=function(value){
    window.clearTimeout(backlogTimer);
    backlogTimer=window.setTimeout(()=>{backlogQuery=String(value||"");backlogLimit=BACKLOG_PAGE;if(lastSummary)paint("dovBacklogList",renderBacklog(lastSummary));},300);
  };
  window.showMoreDashboardBacklog=function(){backlogLimit+=BACKLOG_PAGE;if(lastSummary)paint("dovBacklogList",renderBacklog(lastSummary));};

  let dailyBriefKey="";
  function paintDailyBrief(s){
    const bar=document.getElementById("dovDailyBrief");
    if(!isAdminUser()||!currentProfile||(!s.overdue&&!s.unappraised)){bar.hidden=true;return;}
    const date=new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Ho_Chi_Minh"}).format(new Date());
    const key="ubkt.brief."+currentProfile.id+"."+date;
    let shown=false;try{shown=localStorage.getItem(key)==="1";}catch{}
    if(dailyBriefKey!==key&&shown){bar.hidden=true;return;}
    if(dailyBriefKey===key&&bar.dataset.dismissed===key){bar.hidden=true;return;}
    dailyBriefKey=key;
    try{localStorage.setItem(key,"1");}catch{}
    bar.hidden=false;
    bar.innerHTML='<span>Hôm nay: '+s.overdue+' nhiệm vụ quá hạn theo ngày, '+s.unappraised+' nhiệm vụ chờ Văn phòng Đảng ủy thẩm định.</span> <button class="btn btn-ghost" type="button" onclick="openDashboardGrid({assessment:&quot;date:overdue&quot;})">Xem việc quá hạn</button> <button class="btn btn-ghost" type="button" onclick="dismissDailyBrief()">Ẩn hôm nay</button>';
  }
  window.dismissDailyBrief=function(){const bar=document.getElementById("dovDailyBrief");bar.dataset.dismissed=dailyBriefKey;bar.hidden=true;};

  function paintDeadlines(s){
    const all=document.getElementById("dovDeadlineAll");
    const dates=new Map(s.upcoming.map(entry=>[entry.deadline,entry.days]));
    const hasMore=dates.size>UPCOMING_PREVIEW;
    if(!hasMore)deadlinesExpanded=false;
    all.hidden=!hasMore;
    all.setAttribute("aria-expanded",String(deadlinesExpanded));
    all.textContent=deadlinesExpanded?"Thu gọn":"Xem tất cả ("+s.upcoming.length+")";
    paint("dovDeadlines",renderDeadlineList(s,dates));
  }
  window.toggleDashboardDeadlines=function(){
    if(!lastSummary)return;
    deadlinesExpanded=!deadlinesExpanded;
    paintDeadlines(lastSummary);
  };
  window.openDashboardDeadlineTask=function(taskId){
    openDashboardGrid({taskId});
    openTaskLogModal(taskId);
  };

  /* ---------------- Xuất ảnh bảng "Tiến độ theo đơn vị" ----------------
     - Vẽ trực tiếp bằng Canvas 2D từ cùng số liệu summarizeDashboard()/sortedUnits() của bảng trên màn hình,
       nên ảnh luôn khớp số liệu, đủ mọi đơn vị và giống nhau trên desktop/điện thoại. Không dùng thư viện ngoài,
       không gửi dữ liệu đi đâu.
     - Chỉ Quản trị, UBKT, VPĐU (đã duyệt, đang hoạt động). Hàm tự kiểm tra quyền trước khi chạy. */
  const EXPORT_ROLES=["admin","ubkt","vpdu"];
  const EXPORT_WIDTH=1840;
  const EXPORT_SCALE=2;
  let exportBusy=false;

  function canExportUnitProgress(){
    const p=typeof currentProfile!=="undefined"?currentProfile:null;
    if(!p||p.approval_status!=="approved"||p.is_active!==true)return false;
    if(!EXPORT_ROLES.includes(String(p.role||"")))return false;
    return typeof isOversightUser!=="function"||isOversightUser()===true;
  }
  window.canExportUnitProgress=canExportUnitProgress;

  function exportToast(title,body){if(typeof showModuleToast==="function")showModuleToast(title,body);}
  function exportMenu(){return document.getElementById("dovUnitsExportMenu");}
  function exportButton(){return document.getElementById("dovUnitsExportBtn");}
  function closeExportMenu(focusButton){
    const menu=exportMenu();if(!menu||menu.hidden)return;
    menu.hidden=true;exportButton()?.setAttribute("aria-expanded","false");
    if(focusButton)exportButton()?.focus();
  }
  window.toggleUnitProgressExportMenu=function(force){
    const menu=exportMenu();if(!menu)return;
    if(!canExportUnitProgress()){menu.hidden=true;exportToast("Không có quyền xuất ảnh","Chỉ Quản trị, Ủy ban Kiểm tra và Văn phòng Đảng ủy được xuất số liệu tổng hợp.");return;}
    const open=typeof force==="boolean"?force:menu.hidden;
    menu.hidden=!open;exportButton()?.setAttribute("aria-expanded",String(open));
    if(open)window.setTimeout(()=>menu.querySelector("button")?.focus(),0);
  };
  document.addEventListener("click",event=>{
    const wrap=document.querySelector(".dov-export");
    if(wrap&&!wrap.contains(event.target))closeExportMenu(false);
  });
  document.addEventListener("keydown",event=>{
    const menu=exportMenu();if(!menu||menu.hidden)return;
    if(event.key==="Escape"){event.preventDefault();closeExportMenu(true);return;}
    if(event.key==="ArrowDown"||event.key==="ArrowUp"){
      const items=[...menu.querySelectorAll("button")];const index=items.indexOf(document.activeElement);
      event.preventDefault();items[(index+(event.key==="ArrowDown"?1:items.length-1))%items.length]?.focus();
    }
  });

  function exportColors(){
    const page=document.getElementById("page-dashboard")||document.documentElement;
    const css=getComputedStyle(page);
    const v=(name,fallback)=>(css.getPropertyValue(name)||"").trim()||fallback;
    return {ink:v("--dov-ink","#172033"),text:v("--dov-text","#334155"),muted:v("--dov-muted","#5b6b80"),line:v("--dov-line","#dbe3ee"),soft:v("--dov-soft","#f6f8fb"),
      done:v("--dov-done","#16a34a"),processing:v("--dov-processing","#2563eb"),unappraised:v("--dov-unappraised","#d97706"),late:v("--dov-late","#dc2626"),paused:v("--dov-paused","#94a3b8"),track:v("--ui-border","#e2e8f0")};
  }
  function exportFont(weight,size){
    return `${weight} ${size}px "Inter Variable", system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif`;
  }
  function roundRect(ctx,x,y,w,h,r){
    const radius=Math.min(r,h/2,w/2);
    ctx.beginPath();ctx.moveTo(x+radius,y);ctx.arcTo(x+w,y,x+w,y+h,radius);ctx.arcTo(x+w,y+h,x,y+h,radius);ctx.arcTo(x,y+h,x,y,radius);ctx.arcTo(x,y,x+w,y,radius);ctx.closePath();
  }
  function fitText(ctx,text,maxWidth){
    if(ctx.measureText(text).width<=maxWidth)return text;
    let value=text;while(value.length>1&&ctx.measureText(value+"…").width>maxWidth)value=value.slice(0,-1);
    return value+"…";
  }
  function formatStamp(date){
    const time=new Intl.DateTimeFormat("vi-VN",{hour:"2-digit",minute:"2-digit",hour12:false}).format(date);
    const day=new Intl.DateTimeFormat("vi-VN",{day:"2-digit",month:"2-digit",year:"numeric"}).format(date);
    return `${time}, ${day}`;
  }
  function fileStamp(date){
    const z=n=>String(n).padStart(2,"0");
    return `${date.getFullYear()}-${z(date.getMonth()+1)}-${z(date.getDate())}_${z(date.getHours())}${z(date.getMinutes())}`;
  }

  /* Vẽ ảnh; trả về canvas. Dùng chung cho tải PNG và sao chép. */
  function drawUnitProgressCanvas(summary,stamp){
    const units=sortedUnits(summary);
    const C=exportColors();
    const W=EXPORT_WIDTH,PAD=64,ROW=84;
    const cols={name:PAD+16,bar:PAD+500,barW:470,done:PAD+1120,proc:PAD+1260,overdue:PAD+1390,late:PAD+1580,pct:W-PAD-16};
    const totals=units.reduce((t,u)=>{t.total+=u.total;t.done+=u.done;t.proc+=u.processing+u.unappraised;t.late+=u.late;t.overdue+=u.overdue;t.paused+=u.paused;["done","processing","unappraised","late","paused"].forEach(k=>{t.seg[k]+=u[k];});return t;},{total:0,done:0,proc:0,late:0,overdue:0,paused:0,seg:{done:0,processing:0,unappraised:0,late:0,paused:0}});
    const headerH=210,tableHeadH=58,footerH=86;
    const H=headerH+tableHeadH+units.length*ROW+ROW+footerH;
    const canvas=document.createElement("canvas");
    canvas.width=W*EXPORT_SCALE;canvas.height=H*EXPORT_SCALE;
    const ctx=canvas.getContext("2d");
    ctx.scale(EXPORT_SCALE,EXPORT_SCALE);
    ctx.fillStyle="#ffffff";ctx.fillRect(0,0,W,H);
    ctx.textBaseline="alphabetic";

    // Tiêu đề + thời điểm số liệu
    ctx.fillStyle=C.ink;ctx.font=exportFont(700,34);ctx.textAlign="left";
    ctx.fillText("TIẾN ĐỘ THỰC HIỆN NHIỆM VỤ THEO ĐƠN VỊ",PAD,PAD+38);
    ctx.fillStyle=C.muted;ctx.font=exportFont(400,21);
    ctx.fillText(`Số liệu tính đến ${stamp} · Trạng thái theo Đánh giá của VPĐU · Tổng cộng ${totals.total} nhiệm vụ`,PAD,PAD+76);
    // Chú thích màu
    let lx=PAD;const ly=PAD+124;ctx.font=exportFont(500,20);
    SEGMENTS.forEach(seg=>{
      ctx.fillStyle=C[seg.key];roundRect(ctx,lx,ly-15,18,18,5);ctx.fill();
      ctx.fillStyle=C.text;ctx.fillText(seg.label,lx+28,ly);
      lx+=28+ctx.measureText(seg.label).width+36;
    });

    // Đầu bảng
    let y=headerH;
    ctx.strokeStyle=C.line;ctx.lineWidth=1.5;
    ctx.beginPath();ctx.moveTo(PAD,y+tableHeadH);ctx.lineTo(W-PAD,y+tableHeadH);ctx.stroke();
    const hy=y+38;ctx.font=exportFont(700,20);
    ctx.fillStyle=C.muted;ctx.textAlign="left";ctx.fillText("Đơn vị",cols.name,hy);ctx.fillText("Tiến độ",cols.bar,hy);
    ctx.textAlign="right";
    ctx.fillStyle=C.done;ctx.fillText("Hoàn thành",cols.done,hy);
    ctx.fillStyle=C.processing;ctx.fillText("Đang xử lý",cols.proc,hy);
    ctx.fillStyle=C.late;ctx.fillText("Quá hạn",cols.overdue,hy);ctx.fillText("Trễ hạn (VPĐU)",cols.late,hy);
    ctx.fillStyle=C.muted;ctx.fillText("Tỷ lệ",cols.pct,hy);
    y+=tableHeadH;

    function drawRow(row,isTotal){
      const top=y,mid=top+ROW/2;
      if(isTotal){ctx.fillStyle=C.soft;ctx.fillRect(PAD,top,W-PAD*2,ROW);}
      // Tên + số nhiệm vụ
      ctx.textAlign="left";ctx.fillStyle=C.ink;ctx.font=exportFont(isTotal?800:700,24);
      ctx.fillText(fitText(ctx,row.name,cols.bar-cols.name-40),cols.name,mid-4);
      ctx.fillStyle=C.muted;ctx.font=exportFont(400,18);
      ctx.fillText(`${row.total} nhiệm vụ${row.paused?` · ${row.paused} tạm dừng`:""}`,cols.name,mid+24);
      // Thanh tiến độ
      const bx=cols.bar,bw=cols.barW,bh=18,by=mid-bh/2;
      ctx.save();roundRect(ctx,bx,by,bw,bh,bh/2);ctx.clip();
      ctx.fillStyle=C.track;ctx.fillRect(bx,by,bw,bh);
      let x=bx;
      SEGMENTS.forEach(seg=>{const value=row.seg[seg.key];if(!value||!row.total)return;const w=value/row.total*bw;ctx.fillStyle=C[seg.key];ctx.fillRect(x,by,w,bh);x+=w;});
      ctx.restore();
      // Số liệu
      ctx.textAlign="right";ctx.font=exportFont(700,26);
      const num=(value,color,colX)=>{ctx.fillStyle=value?color:"#9aa7b8";ctx.font=exportFont(value?700:500,26);ctx.fillText(String(value),colX,mid+9);};
      num(row.done,C.done,cols.done);num(row.proc,C.processing,cols.proc);num(row.overdue,C.late,cols.overdue);num(row.late,C.late,cols.late);
      ctx.fillStyle=C.ink;ctx.font=exportFont(800,26);ctx.fillText(`${pct(row.done,row.total)}%`,cols.pct,mid+9);
      // Kẻ dòng
      ctx.strokeStyle=C.line;ctx.lineWidth=isTotal?2:1;
      ctx.beginPath();ctx.moveTo(PAD,top+ROW);ctx.lineTo(W-PAD,top+ROW);ctx.stroke();
      if(isTotal){ctx.beginPath();ctx.moveTo(PAD,top);ctx.lineTo(W-PAD,top);ctx.stroke();}
      y+=ROW;
    }
    units.forEach(u=>drawRow({name:u.name,total:u.total,paused:u.paused,done:u.done,proc:u.processing+u.unappraised,late:u.late,overdue:u.overdue,seg:{done:u.done,processing:u.processing,unappraised:u.unappraised,late:u.late,paused:u.paused}},false));
    drawRow({name:"Tổng cộng",total:totals.total,paused:totals.paused,done:totals.done,proc:totals.proc,late:totals.late,overdue:totals.overdue,seg:totals.seg},true);

    // Chân ảnh
    ctx.textAlign="left";ctx.fillStyle=C.muted;ctx.font=exportFont(400,18);
    ctx.fillText("Nguồn: Hệ thống giám sát, kiểm tra — UBKT Đảng ủy phường Tân Mỹ",PAD,y+50);
    ctx.textAlign="right";ctx.fillText(`Xuất lúc ${stamp}`,W-PAD,y+50);
    canvas.__ubktTotals={units:units.length,total:totals.total,done:totals.done,processing:totals.proc,late:totals.late};
    return canvas;
  }

  function canvasBlob(canvas){
    return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error("Trình duyệt không tạo được ảnh.")),"image/png"));
  }
  function downloadBlob(blob,name){
    const url=URL.createObjectURL(blob);
    const link=document.createElement("a");link.href=url;link.download=name;link.rel="noopener";
    document.body.appendChild(link);link.click();link.remove();
    window.setTimeout(()=>URL.revokeObjectURL(url),4000);
  }
  function setExportBusy(busy){
    exportBusy=busy;const button=exportButton();if(!button)return;
    button.disabled=busy;button.classList.toggle("is-loading",busy);
    if(busy)button.setAttribute("aria-busy","true");else button.removeAttribute("aria-busy");
    const label=button.querySelector("[data-label]");if(label)label.textContent=busy?"Đang tạo ảnh…":"Xuất ảnh";
  }

  /* API dùng lại: exportUnitProgressImage({format:"png"|"clipboard"}) → Promise<{ok, format, fileName?}> */
  window.exportUnitProgressImage=async function(options={}){
    const format=options.format==="clipboard"?"clipboard":"png";
    closeExportMenu(false);
    if(!canExportUnitProgress()){
      exportToast("Không có quyền xuất ảnh","Chỉ Quản trị, Ủy ban Kiểm tra và Văn phòng Đảng ủy được xuất số liệu tổng hợp.");
      return {ok:false,reason:"forbidden"};
    }
    if(exportBusy)return {ok:false,reason:"busy"};
    const summary=summarizeDashboard(Array.isArray(tasks)?tasks:[]);
    if(!summary.units.size){exportToast("Chưa có số liệu","Chưa có đơn vị nào được giao nhiệm vụ để xuất ảnh.");return {ok:false,reason:"empty"};}
    const now=new Date();const fileName=`tien-do-theo-don-vi_${fileStamp(now)}.png`;
    setExportBusy(true);
    try{
      if(document.fonts&&document.fonts.ready)await Promise.race([document.fonts.ready,new Promise(r=>setTimeout(r,800))]);
      const canvas=drawUnitProgressCanvas(summary,formatStamp(now));
      if(format==="clipboard"){
        const canCopy=typeof ClipboardItem!=="undefined"&&navigator.clipboard&&typeof navigator.clipboard.write==="function";
        if(canCopy){
          try{
            // Safari yêu cầu truyền Promise vào ClipboardItem để giữ thao tác của người dùng
            await navigator.clipboard.write([new ClipboardItem({"image/png":canvasBlob(canvas)})]);
            exportToast("Đã sao chép ảnh","Dán (Ctrl/⌘ + V) vào Word, Zalo hoặc email.");
            return {ok:true,format:"clipboard"};
          }catch(error){console.warn("Không sao chép được ảnh",error?.name||"");}
        }
        downloadBlob(await canvasBlob(canvas),fileName);
        exportToast("Trình duyệt chưa cho sao chép ảnh","Ảnh đã được tải về máy dưới dạng PNG để chèn vào báo cáo.");
        return {ok:true,format:"png",fileName,fallback:true};
      }
      downloadBlob(await canvasBlob(canvas),fileName);
      exportToast("Đã tải ảnh PNG",`${fileName} · ${canvas.__ubktTotals.units} đơn vị, ${canvas.__ubktTotals.total} nhiệm vụ.`);
      return {ok:true,format:"png",fileName};
    }catch(error){
      console.warn("Xuất ảnh lỗi",error?.name||"");
      exportToast("Chưa xuất được ảnh","Vui lòng thử lại. Nếu vẫn lỗi, hãy dùng trình duyệt Chrome hoặc Safari bản mới.");
      return {ok:false,reason:"error"};
    }finally{
      setExportBusy(false);
    }
  };
  // Dùng cho kiểm thử: vẽ ảnh nhưng không tải về (vẫn kiểm tra quyền)
  window.renderUnitProgressImagePreview=function(){
    if(!canExportUnitProgress())return null;
    const canvas=drawUnitProgressCanvas(summarizeDashboard(Array.isArray(tasks)?tasks:[]),formatStamp(new Date()));
    return {dataUrl:canvas.toDataURL("image/png"),width:canvas.width,height:canvas.height,totals:canvas.__ubktTotals};
  };


})();
