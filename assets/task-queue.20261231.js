/* =====================================================================
   Việc cần xử lý (Phiếu 32)
   - Gộp ba nhóm việc của VPĐU/UBKT: đề nghị kết thúc, đề nghị gia hạn, báo cáo trong tuần.
   - Đề nghị gia hạn dùng nguyên giao diện duyệt cập nhật (task-approvals).
   - Số liệu báo cáo tuần dùng chung cho cột "Báo cáo tuần" ở Tổng quan và nút nhắc đơn vị.
   ===================================================================== */
(function(){
  "use strict";
  const CLOSED=["Hoàn thành","Tạm dừng","Không hoàn thành","Trễ hạn"];
  const REPORT_TYPES=["cap_nhat","de_nghi_ket_thuc"];
  const state={tab:"",chosen:false,finishLogs:new Map(),finishLoading:false,finishLoaded:"",error:""};
  const weekly={loaded:false,loading:null,start:"",reported:new Set(),logs:[]};
  const esc=value=>escapeHtml(String(value??""));
  const oversight=()=>typeof isOversightUser==="function"&&isOversightUser();
  const two=n=>String(n).padStart(2,"0");

  /** Thứ Hai 00:00 giờ Việt Nam của tuần hiện tại, dạng ISO (UTC). */
  function weekStart(){
    const now=new Date(),vn=new Date(now.getTime()+7*3600e3);
    const day=(vn.getUTCDay()+6)%7;
    const monday=Date.UTC(vn.getUTCFullYear(),vn.getUTCMonth(),vn.getUTCDate()-day)-7*3600e3;
    return new Date(monday).toISOString();
  }
  function weekLabel(){
    const start=new Date(Date.parse(weekStart())+7*3600e3),end=new Date(start.getTime()+6*864e5);
    const f=d=>`${two(d.getUTCDate())}/${two(d.getUTCMonth()+1)}`;
    return `Tuần ${f(start)}–${f(end)}/${end.getUTCFullYear()}`;
  }
  function stamp(value){
    const date=new Date(value);if(!Number.isFinite(+date))return "";
    const vn=new Date(date.getTime()+7*3600e3);
    return `${two(vn.getUTCDate())}/${two(vn.getUTCMonth()+1)}/${vn.getUTCFullYear()} ${two(vn.getUTCHours())}:${two(vn.getUTCMinutes())}`;
  }
  function activeTasks(){
    return (Array.isArray(tasks)?tasks:[]).filter(task=>{
      if(taskValue(task,"mergedInto",""))return false;
      const deleted=taskValue(task,"is_deleted",false);
      return !(deleted===true||String(deleted).toLowerCase()==="true");
    });
  }
  const findTask=id=>activeTasks().find(task=>String(task.id)===String(id));
  const content=task=>String(taskValue(task,"conclusion","")||taskValue(task,"task","")||"").trim();

  /* ---------- Báo cáo tuần ---------- */
  window.weeklyReports=()=>weekly;
  window.loadWeeklyReports=async function(force=false){
    if(!oversight())return false;
    const start=weekStart();
    if(weekly.loaded&&weekly.start===start&&!force)return false;
    if(weekly.loading&&!force)return weekly.loading;
    const client=getSupabaseClient?.();if(!client)return false;
    weekly.loading=(async()=>{
      const rows=[];
      for(let offset=0;;offset+=1000){
        const {data,error}=await client.from("task_progress_logs")
          .select("id,task_id,entry_type,author_role,created_at,content")
          .eq("author_role","unit").gte("created_at",start)
          .order("created_at",{ascending:false}).range(offset,offset+999);
        if(error)throw error;
        rows.push(...(data||[]));
        if(!data||data.length<1000)break;
      }
      weekly.logs=rows.filter(row=>[...REPORT_TYPES,"phoi_hop"].includes(row.entry_type));
      weekly.reported=new Set(rows.filter(row=>REPORT_TYPES.includes(row.entry_type)).map(row=>String(row.task_id)));
      weekly.start=start;weekly.loaded=true;
      return true;
    })().catch(error=>{console.warn("Không tải được báo cáo trong tuần",error);return false;}).finally(()=>{weekly.loading=null;});
    return weekly.loading;
  };

  window.remindWeeklyReports=async function(button){
    if(!oversight())return;
    const summary=typeof summarizeDashboard==="function"?summarizeDashboard(Array.isArray(tasks)?tasks:[]):null;
    const missing=[...(summary?.weekly||new Map())].filter(([,week])=>week.done<week.due)
      .sort(([a],[b])=>a.localeCompare(b,"vi"));
    if(!missing.length){showModuleToast("Các đơn vị đã báo cáo đủ trong tuần","");return;}
    const list=missing.map(([unit,week])=>`<li><b>${esc(taskUnitLabel?taskUnitLabel(unit):unit)}</b><span>${week.due-week.done} nhiệm vụ</span></li>`).join("");
    const accepted=await new Promise(resolve=>{
      let ok=false;
      taskProgress.dialog("Nhắc đơn vị báo cáo tiến độ tuần",
        `<p class="tq-remind-lead">${esc(weekLabel())}. Các đơn vị sau còn nhiệm vụ chủ trì chưa báo cáo:</p><ul class="tq-remind-list">${list}</ul>`,
        ()=>{ok=true;},"Gửi nhắc",{onClose:()=>resolve(ok)});
    });
    if(!accepted)return;
    if(button)button.disabled=true;
    try{
      const {data,error}=await getSupabaseClient().rpc("remind_weekly_reports");
      if(error)throw error;
      const rows=Array.isArray(data)?data:[];
      const sent=rows.filter(row=>Number(row.recipients)>0).length,noAccount=rows.filter(row=>!Number(row.recipients));
      showModuleToast(`Đã nhắc ${sent} đơn vị`,noAccount.length?`Chưa có tài khoản: ${noAccount.map(row=>taskUnitLabel?taskUnitLabel(row.unit_name):row.unit_name).join(", ")}`:"");
    }catch(error){
      showModuleToast("Chưa gửi được lời nhắc",error?.message||"");
    }finally{
      if(button)button.disabled=false;
    }
  };

  /* ---------- Đề nghị kết thúc ---------- */
  const finishTasks=()=>activeTasks().filter(task=>task.tinhTrangThucHien==="de_nghi_ket_thuc"&&!CLOSED.includes(taskFinalAssessment(task)))
    .sort((a,b)=>String(state.finishLogs.get(String(b.id))?.created_at||"").localeCompare(String(state.finishLogs.get(String(a.id))?.created_at||"")));
  async function loadFinishLogs(){
    const ids=finishTasks().map(task=>String(task.id)),key=ids.join(",");
    if(!ids.length||state.finishLoaded===key||state.finishLoading)return;
    const client=getSupabaseClient?.();if(!client)return;
    state.finishLoading=true;
    try{
      const {data,error}=await client.from("task_progress_logs")
        .select("task_id,created_at,content,van_ban_so,van_ban_ngay,van_ban_trich_yeu,entry_type")
        .eq("entry_type","de_nghi_ket_thuc").in("task_id",ids).order("created_at",{ascending:false});
      if(error)throw error;
      state.finishLogs=new Map();
      for(const row of data||[])if(!state.finishLogs.has(String(row.task_id)))state.finishLogs.set(String(row.task_id),row);
      state.finishLoaded=key;
    }catch(error){console.warn("Không tải được đề nghị kết thúc",error);}
    finally{state.finishLoading=false;renderQueue();}
  }
  function empty(title){
    return `<div class="tap-empty"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"/></svg><b>${esc(title)}</b></div>`;
  }
  function finishItem(task){
    const log=state.finishLogs.get(String(task.id));
    const evidence=log?[log.van_ban_so,log.van_ban_ngay?"ngày "+fmt(log.van_ban_ngay):""].filter(Boolean).join(" "):"";
    return `<article class="tap-item tq-item is-pending">
      <div class="tap-item-main">
        <div class="tap-item-title"><span class="tap-status is-pending">Chờ thẩm định</span><h4>${esc(taskDoc(task)||"Chưa có số văn bản")}</h4></div>
        <p class="tap-item-content">${esc(content(task))}</p>
        ${log?.content?`<p class="tq-report"><b>Kết quả đơn vị báo cáo:</b> ${esc(log.content)}</p>`:""}
      </div>
      <dl class="tap-item-meta">
        <div><dt>Đơn vị chủ trì</dt><dd>${esc(taskUnitLabel?taskUnitLabel(taskUnit(task)):taskUnit(task))}</dd></div>
        <div><dt>Văn bản minh chứng</dt><dd>${esc(evidence||"—")}${log?.van_ban_trich_yeu?`<small>${esc(log.van_ban_trich_yeu)}</small>`:""}</dd></div>
        <div><dt>Gửi lúc</dt><dd>${esc(log?stamp(log.created_at):"—")}</dd></div>
      </dl>
      <div class="tap-item-action tq-actions">
        <button type="button" class="tap-btn is-primary" onclick="reviewTaskCompletion('${esc(task.id)}','approved')">Công nhận hoàn thành</button>
        <button type="button" class="tap-btn" onclick="reviewTaskCompletion('${esc(task.id)}','rejected')">Trả lại</button>
        <button type="button" class="tap-link" onclick="openTaskLogModal('${esc(task.id)}')">Nhật ký</button>
      </div>
    </article>`;
  }

  /* ---------- Báo cáo trong tuần ---------- */
  function reportItem(log){
    const task=findTask(log.task_id);if(!task)return "";
    const partner=log.entry_type==="phoi_hop",units=taskCoUnits(task);
    const unit=partner?(units.length===1?units[0]:"Đơn vị phối hợp"):taskUnit(task);
    const kind=log.entry_type==="de_nghi_ket_thuc"?"Đề nghị kết thúc":partner?"Ý kiến phối hợp":"Báo cáo tiến độ";
    return `<article class="tap-item tq-item tq-report-item">
      <div class="tap-item-main">
        <div class="tap-item-title"><span class="tap-status ${partner?"is-approved":"is-pending"}">${kind}</span><h4>${esc(taskDoc(task)||"Chưa có số văn bản")}</h4></div>
        <p class="tap-item-content is-clamped">${esc(content(task))}</p>
        <p class="tq-report">${esc(log.content||"")}</p>
      </div>
      <dl class="tap-item-meta">
        <div><dt>Đơn vị</dt><dd>${esc(taskUnitLabel?taskUnitLabel(unit):unit)}</dd></div>
        <div><dt>Gửi lúc</dt><dd>${esc(stamp(log.created_at))}</dd></div>
      </dl>
      <div class="tap-item-action"><button type="button" class="tap-btn" onclick="openTaskLogModal('${esc(task.id)}')">Mở nhật ký</button></div>
    </article>`;
  }

  /* ---------- Vẽ ---------- */
  function counts(){
    const updates=(Array.isArray(taskUpdateRequests)?taskUpdateRequests:[]).filter(row=>row.status==="pending").length;
    return {finish:finishTasks().length,updates,reports:weekly.loaded?weekly.logs.filter(log=>findTask(log.task_id)).length:0};
  }
  function paintBadge(c){
    const badge=document.getElementById("queueNavBadge");if(!badge)return;
    const total=c.finish+c.updates;
    badge.textContent=total>99?"99+":String(total);badge.hidden=!total||!oversight();
  }
  function renderQueue(){
    const c=counts();paintBadge(c);
    const page=document.getElementById("page-approvals");if(!page)return;
    [["Finish",c.finish],["Updates",c.updates],["Reports",c.reports]].forEach(([key,value])=>{const el=document.getElementById("tqCount"+key);if(el){el.textContent=value;el.classList.toggle("is-zero",!value);}});
    if(!state.chosen)state.tab=c.finish?"finish":c.updates?"updates":"reports";
    document.querySelectorAll("[data-queue-tab]").forEach(tab=>{
      const active=tab.dataset.queueTab===state.tab;
      tab.setAttribute("aria-selected",String(active));tab.tabIndex=active?0:-1;tab.classList.toggle("is-active",active);
    });
    const panes={finish:"tqPaneFinish",updates:"tqPaneUpdates",reports:"tqPaneReports"};
    Object.entries(panes).forEach(([key,id])=>{const pane=document.getElementById(id);if(pane)pane.hidden=key!==state.tab;});
    if(page.classList.contains("hidden"))return;
    const finish=document.getElementById("tqFinishList");
    if(finish){
      const rows=finishTasks();
      finish.innerHTML=rows.length?rows.map(finishItem).join(""):empty("Không có đề nghị kết thúc chờ thẩm định");
      loadFinishLogs();
    }
    const reports=document.getElementById("tqReportList"),label=document.getElementById("tqWeekLabel");
    if(label)label.textContent=weekLabel();
    if(reports){
      if(!weekly.loaded){reports.innerHTML='<div class="tap-item is-skeleton" aria-hidden="true"><div><i style="width:40%"></i><i style="width:90%"></i></div></div>';
        window.loadWeeklyReports().then(changed=>{if(changed)renderQueue();});}
      else{
        const rows=weekly.logs.map(reportItem).filter(Boolean);
        reports.innerHTML=rows.length?rows.join(""):empty("Chưa có báo cáo nào trong tuần");
      }
    }
  }
  window.setQueueTab=function(tab){
    if(!["finish","updates","reports"].includes(tab))return;
    state.tab=tab;state.chosen=true;renderQueue();
    document.getElementById({finish:"tqTabFinish",updates:"tqTabUpdates",reports:"tqTabReports"}[tab])?.focus({preventScroll:true});
  };
  document.addEventListener("keydown",event=>{
    const tab=event.target.closest?.("[data-queue-tab]");if(!tab||!["ArrowLeft","ArrowRight"].includes(event.key))return;
    const order=["finish","updates","reports"],index=order.indexOf(tab.dataset.queueTab);
    event.preventDefault();window.setQueueTab(order[(index+(event.key==="ArrowRight"?1:2))%3]);
  });

  /* Gắn vào luồng sẵn có: mỗi lần vẽ hàng đợi duyệt, làm mới hoặc thẩm định xong thì vẽ lại. */
  const baseRender=window.renderTaskApprovals||renderTaskApprovals;
  renderTaskApprovals=function(){baseRender.apply(this,arguments);renderQueue();};
  window.renderTaskApprovals=renderTaskApprovals;
  const baseRefresh=window.refreshTaskApprovals;
  window.refreshTaskApprovals=async function(button){
    state.finishLoaded="";
    await Promise.all([baseRefresh?.(button),window.loadWeeklyReports(true)]);
    renderQueue();
    if(typeof renderDashboardOverview==="function")renderDashboardOverview();
  };
  window.addEventListener("ubkt:task-reviewed",()=>{state.finishLoaded="";renderQueue();if(typeof renderDashboardOverview==="function")renderDashboardOverview();});
  window.renderTaskQueueBadge=()=>paintBadge(counts());
  const baseRenderAll=typeof render==="function"?render:null;
  if(baseRenderAll){render=function(){const result=baseRenderAll.apply(this,arguments);try{paintBadge(counts());}catch{}return result;};}
})();
