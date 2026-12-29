(function(){
  "use strict";
  document.documentElement.dataset.taskGridFinal="ready";

  const FINAL_OPTIONS=["Chưa thẩm định","Đang xử lý","Hoàn thành","Trễ hạn","Tạm dừng","Không hoàn thành"];
  const SELF_OPTIONS=["Chưa tự đánh giá","Đang thực hiện","Hoàn thành","Chậm tiến độ","Cần hỗ trợ"];
  const GRID_FIELDS=["stt","doc","conclusion","unit","deadline","result","self","final"];
  const GRID_LETTERS=["A","B","C","D","E","F","G","H"];
  const GRID_COLUMN_CLASSES=["col-stt","col-doc","col-content","col-unit","col-date","col-result","col-self","col-final"];
  // [Univer] Độ rộng cột mặc định (px). Người dùng kéo mép chữ cột để đổi; lưu riêng trên trình duyệt.
  const GRID_DEFAULT_WIDTHS=[72,136,290,196,128,280,160,170];
  const GRID_MIN_WIDTH=64;
  const GRID_MAX_WIDTH=820;
  const GRID_WIDTH_STORE_KEY="ubkt.taskGrid.columnWidths.v2";
  function clampColumnWidth(value,index){
    const number=Math.round(Number(value));
    if(!Number.isFinite(number))return GRID_DEFAULT_WIDTHS[index];
    return Math.min(GRID_MAX_WIDTH,Math.max(GRID_MIN_WIDTH,number));
  }
  function loadColumnWidths(){
    try{
      const saved=JSON.parse(window.localStorage.getItem(GRID_WIDTH_STORE_KEY)||"null");
      if(Array.isArray(saved)&&saved.length===GRID_DEFAULT_WIDTHS.length)return saved.map(clampColumnWidth);
    }catch(error){/* Trình duyệt chặn bộ nhớ cục bộ: dùng độ rộng mặc định */}
    return GRID_DEFAULT_WIDTHS.slice();
  }
  function saveColumnWidths(widths){
    try{window.localStorage.setItem(GRID_WIDTH_STORE_KEY,JSON.stringify(widths));}catch(error){/* bỏ qua */}
  }
  /** Số cột cố định theo bề ngang màn hình: điện thoại 1 cột, máy tính bảng 2 cột, máy tính 3 cột. */
  function frozenColumnCount(){
    const width=window.innerWidth||1440;
    if(width<=640)return 1;
    if(width<=1100)return 2;
    return 3;
  }
  const SOURCE_STORE_KEY="ubkt.taskGrid.source.v1",UNIT_SOURCE_STORE_KEY="ubkt.taskGrid.source.unit.v1";
  const sourceStoreKey=()=>typeof isUnitUser==="function"&&isUnitUser()?UNIT_SOURCE_STORE_KEY:SOURCE_STORE_KEY;
  let unitSourceScope="";
  let savedSource="conclusion";
  try{savedSource=window.localStorage.getItem(SOURCE_STORE_KEY)||"conclusion";}catch{}
  const gridState={search:"",month:"",assessment:"",sheet:"all",source:["conclusion","directive","resolution","all"].includes(savedSource)?savedSource:"conclusion",density:"comfortable",selection:null,unitFilter:"",widths:loadColumnWidths(),frozen:frozenColumnCount(),columns:{flag:"",doc:"",content:"",unit:"",deadline:"",result:"",self:"",final:""}};
  window.currentTaskSource=gridState.source;
  let progressLogs=[];
  let systemNotifications=[];
  let activeLogTaskId="";
  let activeRedFlagTaskId="";
  let taskGridRealtimeChannel=null;
  let taskGridSearchTimer=null;
  let taskLogsLoading=false;
  const unitReportTimes=new Map(),unitReturnCounts=new Map(),unitReturnSignals=new Map(),unitPartnerSignals=new Map();
  let unitLogGeneration=0,unitLogsLoaded=false;
  let unitReportRun=null,unitReportPrevious=null,unitPartnerInsertions=new Set(),closingForReportRun=false;

  /* ---------- Vai trò (tách rõ, không dùng chung một hàm "admin") ----------
     System Quản trị  : admin                 → quản trị tài khoản, đổi quyền
     Full Oversight: admin, ubkt           → toàn quyền hệ thống (isAdminUser của mã cũ)
     VPĐU          : vpdu                  → Tổng quan + Nhiệm vụ + Duyệt cập nhật
     Task oversight: admin, ubkt, vpdu     → xem nhiệm vụ mọi đơn vị trong Tab Nhiệm vụ
     Unit          : unit                  → chỉ nhiệm vụ của đơn vị mình */
  function activeRole(){
    const profile=currentProfile;
    if(!profile||profile.approval_status!=="approved"||profile.is_active!==true)return "";
    return String(profile.role||"");
  }
  window.isSystemAdminUser=function(){return activeRole()==="admin";};
  window.isFullOversightUser=function(){return ["admin","ubkt"].includes(activeRole());};
  window.isVpduUser=function(){return activeRole()==="vpdu";};
  window.isOversightUser=function(){return ["admin","vpdu","ubkt"].includes(activeRole());};
  /* ---------- Bảng phân quyền giao diện (một nguồn duy nhất) ----------
     Máy chủ (RLS Supabase) vẫn là lớp chặn cuối; bảng này quyết định trang/cột nào hiện và sửa được.
     - Quản trị, UBKT: toàn quyền.
     - VPĐU: Tổng quan + Tab Nhiệm vụ (mọi đơn vị) + Theo dõi Nghị quyết + Duyệt cập nhật; chấm Kết quả thẩm định, cập nhật kết quả, thêm nhiệm vụ mới.
     - Đơn vị: Tab Nhiệm vụ và Theo dõi Nghị quyết của đơn vị mình; sửa Thời gian, cập nhật kết quả, tự đánh giá. */
  const FULL_ACCESS=Object.freeze({pages:null,edit:["doc","conclusion","unit","deadline","vpduAssessment"],addTask:true,flag:true,selfAssess:true,tools:true,review:true});
  const ROLE_ACCESS=Object.freeze({
    admin:FULL_ACCESS,
    ubkt:FULL_ACCESS,
    vpdu:Object.freeze({pages:["dashboard","tasks","resolutions","theo-doi","approvals"],edit:["doc","conclusion","unit","deadline","vpduAssessment"],addTask:true,flag:false,selfAssess:false,tools:false,review:true}),
    unit:Object.freeze({pages:["tasks","resolutions","theo-doi"],edit:["deadline"],addTask:false,flag:false,selfAssess:true,tools:false,review:false})
  });
  const NO_ACCESS=Object.freeze({pages:[],edit:[],addTask:false,flag:false,selfAssess:false,tools:false,review:false});
  window.taskRoleAccess=function(){
    const profile=currentProfile;
    if(!profile||profile.approval_status!=="approved"||profile.is_active!==true)return NO_ACCESS;
    return ROLE_ACCESS[profile.role]||NO_ACCESS;
  };
  window.canEditTaskField=function(field){return window.taskRoleAccess().edit.includes(field);};
  window.canAccessPage=function(page){if(isRetiredDashboardPage(page))return false;const pages=window.taskRoleAccess().pages;return pages===null||pages.includes(page);};
  window.canFlagTask=function(){return window.taskRoleAccess().flag;};
  window.canAddTasks=function(){return window.taskRoleAccess().addTask;};
  window.canReviewTaskUpdates=function(){return window.taskRoleAccess().review;};
  /** Quyền theo từng ô: đơn vị chỉ sửa Thời gian của nhiệm vụ mình chủ trì (không sửa nhiệm vụ chỉ phối hợp). */
  const coreLocked=task=>isVpduUser()&&taskProgress.type(task)!=="thuong_xuyen"&&finalAssessment(task)==="Hoàn thành";
  const coreLockLabel="Đã thẩm định hoàn thành, liên hệ Ủy ban Kiểm tra để điều chỉnh";
  const lockIcon=()=>`<span class="task-core-lock" title="${coreLockLabel}" aria-label="${coreLockLabel}">🔒</span>`;
  function canEditTaskCell(task,field){
    if(coreLocked(task)&&field!=="vpduAssessment")return false;
    if(!canEditTaskField(field))return false;
    if(isUnitUser())return canonicalUnitValue(taskUnit(task))===canonicalUnitValue(currentProfile?.unit_name);
    return true;
  }
  // Mã cũ dùng isAdminUser() cho mọi chức năng quản trị: chỉ Quản trị/UBKT. VPĐU được mở đúng phần của mình qua canAddTasks/canReviewTaskUpdates.
  isAdminUser=window.isFullOversightUser;
  syncCurrentUserWithProfile=function(profile){
    if(!currentUser||!profile)return;
    const roleLabel=profile.role==="admin"?"Quản trị hệ thống":profile.role==="vpdu"?"Văn phòng Đảng ủy":profile.role==="ubkt"?"Ủy ban Kiểm tra":`Đơn vị · ${canonicalUnitValue(profile.unit_name)}`;
    currentUser={...currentUser,id:profile.id,email:profile.email||currentUser.email,name:profile.full_name||profile.unit_name||currentUser.name,role:roleLabel,unit:canonicalUnitValue(profile.unit_name),permissions:isFullOversightUser()?["all"]:isVpduUser()?["dashboard","tasks","approvals"]:["tasks"]};
  };

  function finalAssessment(task){
    const value=String(taskValue(task,"vpduAssessment","")||"").trim();
    return FINAL_OPTIONS.includes(value)?value:"Chưa thẩm định";
  }
  function taskConclusion(task){
    return String(taskValue(task,"conclusion","")||"").trim()||String(taskValue(task,"task","")||"").trim();
  }
  function taskFlagged(task){
    const value=taskValue(task,"redFlag",false);
    return value===true||String(value).toLowerCase()==="true";
  }
  function taskSelfAssessment(task){
    const value=String(taskValue(task,"selfAssessment","")||"").trim();
    return SELF_OPTIONS.includes(value)?value:"Chưa tự đánh giá";
  }
  function taskProgressSummary(task){
    return String(taskValue(task,"latestProgressSummary",taskValue(task,"result",""))||"").trim();
  }
  function gridCellValue(task,field,rowNumber){
    const values={
      stt:String(Math.max(1,(Number(rowNumber)||2)-1)),
      doc:taskDoc(task),
      conclusion:taskConclusion(task),
      unit:taskUnit(task),
      deadline:formatDateInputValue(taskDeadline(task)),
      result:taskProgressSummary(task),
      self:taskProgress.states[taskProgress.state(task)],
      final:finalAssessment(task)
    };
    return String(values[field]??"");
  }
  window.taskFinalAssessment=finalAssessment;
  /* Nhóm trạng thái theo Kết quả thẩm định — dùng chung cho Tab Nhiệm vụ và Tổng quan Tổng quan */
  const STATUS_GROUPS={
    done:{label:"Hoàn thành",values:["Hoàn thành"]},
    processing:{label:"Đang xử lý (gồm Chưa thẩm định)",values:["Đang xử lý","Chưa thẩm định"]},
    late:{label:"Trễ hạn / Không hoàn thành",values:["Trễ hạn","Không hoàn thành"]},
    paused:{label:"Tạm dừng",values:["Tạm dừng"]}
  };
  function statusGroupOf(task){
    const value=finalAssessment(task);
    return Object.keys(STATUS_GROUPS).find(key=>STATUS_GROUPS[key].values.includes(value))||"processing";
  }
  const UNIT_CLOSED_ASSESSMENTS=["Hoàn thành","Tạm dừng","Không hoàn thành"];
  function unitLeadTask(task){return isUnitUser()&&canonicalUnitValue(taskUnit(task))===canonicalUnitValue(currentProfile?.unit_name);}
  function unitPartnerTask(task){return isUnitUser()&&taskProgress.partner(task);}
  function unitClosedTask(task){return UNIT_CLOSED_ASSESSMENTS.includes(finalAssessment(task));}
  function unitCompletionPending(task){return !unitClosedTask(task)&&taskProgress.state(task)==="de_nghi_ket_thuc";}
  function unitMondayISO(){
    const date=parseDate(todayISO());
    if(!date)return todayISO();
    date.setDate(date.getDate()-((date.getDay()+6)%7));
    return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`;
  }
  function unitWeekLabel(){
    const today=parseDate(todayISO()),start=parseDate(unitMondayISO());
    if(!today||!start)return "Tuần hiện tại";
    const end=new Date(start);end.setDate(end.getDate()+6);
    const first=new Date(today.getFullYear(),today.getMonth(),1),week=Math.ceil((today.getDate()+(first.getDay()+6)%7)/7);
    const format=date=>`${String(date.getDate()).padStart(2,"0")}/${String(date.getMonth()+1).padStart(2,"0")}`;
    return `Tháng ${today.getMonth()+1}/${today.getFullYear()} · Tuần ${week} (${format(start)}–${format(end)})`;
  }
  function unitReportAt(task){
    const cached=unitReportTimes.get(String(task.id));
    if(cached)return cached;
    const unit=canonicalUnitValue(currentProfile?.unit_name);
    if(canonicalUnitValue(task.latestProgressUnit||"")===unit)return task.latestProgressAt||"";
    return "";
  }
  function unitReportedThisWeek(task){
    const at=unitReportAt(task);
    if(!at)return false;
    const d=new Date(at);if(!Number.isFinite(+d))return String(at).slice(0,10)>=unitMondayISO();
    const local=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
    return local>=unitMondayISO();
  }
  function unitReturned(task){
    const returnedAt=unitReturnCounts.get(String(task.id));
    if(returnedAt){const reportAt=unitReportAt(task);return !reportAt||Date.parse(reportAt)<Date.parse(returnedAt)?1:0;}
    return unitLogsLoaded?0:(Number(task.soLanTraLai)||0)>0&&taskProgress.state(task)==="dang_thuc_hien"?1:0;
  }
  function unitDueDays(task){return taskDeadline(task)?diffDays(taskDeadline(task)):null;}
  function unitWeekMissing(task){return unitLeadTask(task)&&!unitClosedTask(task)&&!unitReportedThisWeek(task);}
  function unitFilterMatches(task,filter){
    if(!isUnitUser()||!filter)return true;
    if(filter==="unit_week")return unitWeekMissing(task)&&!unitCompletionPending(task);
    if(filter==="unit_due"){const days=unitDueDays(task);return unitLeadTask(task)&&!unitClosedTask(task)&&days!==null&&days>=0&&days<=7;}
    if(filter==="unit_late"){const days=unitDueDays(task);return unitLeadTask(task)&&!unitClosedTask(task)&&days!==null&&days<0;}
    if(filter==="unit_returned")return unitLeadTask(task)&&unitReturned(task)>0&&!unitClosedTask(task);
    if(filter==="unit_partner")return unitPartnerTask(task)&&!unitClosedTask(task);
    return true;
  }
  window.taskMatchesFilter=function(task,filter){return unitFilterMatches(task,filter);};
  // Nhóm theo hạn: 0 quá hạn; 1 đến hạn tuần này (gồm nhiệm vụ chủ trì chưa báo cáo tuần, bị trả lại); 2 còn lại.
  function unitSundayISO(){const d=parseDate(unitMondayISO());if(!d)return todayISO();d.setDate(d.getDate()+6);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;}
  function unitDueGroup(task){
    if(unitClosedTask(task))return 2;
    const days=unitDueDays(task),lead=unitLeadTask(task);
    if(lead&&days!==null&&days<0)return 0;
    const deadline=taskDeadline(task);
    if(deadline&&deadline<=unitSundayISO()&&days!==null&&days>=0)return 1;
    if(lead&&(unitReturned(task)>0||unitWeekMissing(task)&&!unitCompletionPending(task)))return 1;
    return 2;
  }
  function unitPriority(task){
    if(unitReturned(task)>0&&!unitClosedTask(task))return 0;
    if(unitDueDays(task)!==null&&unitDueDays(task)<0&&!unitClosedTask(task))return 1;
    if(unitWeekMissing(task))return 2;
    if(unitDueDays(task)!==null&&unitDueDays(task)>=0&&unitDueDays(task)<=7&&!unitClosedTask(task))return 3;
    return 4;
  }
  function completionPending(task){return isOversightUser()&&unitCompletionPending(task);}
  function completionEvidence(task){
    const entry=gridLogPreviews.get(String(task.id));
    const doc=entry&&entry.entry_type==="de_nghi_ket_thuc"?[entry.van_ban_so,entry.van_ban_ngay?"ngày "+fmt(entry.van_ban_ngay):""].filter(Boolean).join(" "):"";
    return `<span class="completion-review-evidence"><b>Đề nghị kết thúc</b>${doc?`<span>Minh chứng: ${html(doc)}</span>`:""}</span>`;
  }
  window.taskIsDateOverdue=function(task,days=diffDays(taskDeadline(task))){
    const group=taskStatusGroup(task);
    return days!==null&&days<0&&group!=="done"&&group!=="paused";
  };
  function assessmentMatches(task,filter){
    if(filter==="completion_pending")return completionPending(task)&&finalAssessment(task)!=="Hoàn thành";
    if(filter==="stale")return taskProgress.staleDays(task)>0;
    if(filter==="extended")return !!task.lichSuGiaHan?.length;
    if(filter&&taskProgress.type(task)==="thuong_xuyen")return false;
    if(filter==="date:overdue")return taskIsDateOverdue(task);
    if(!filter)return true;
    if(filter.startsWith("group:")){const group=STATUS_GROUPS[filter.slice(6)];return !!group&&group.values.includes(finalAssessment(task));}
    return finalAssessment(task)===filter;
  }
  window.taskStatusGroup=statusGroupOf;
  window.TASK_STATUS_GROUPS=STATUS_GROUPS;
  taskStatus=function(task){return norm(finalAssessment(task));};
  taskIsDone=function(task){return finalAssessment(task)==="Hoàn thành";};
  taskIsLateUnified=function(task){return ["Trễ hạn","Không hoàn thành"].includes(finalAssessment(task));};
  taskIsProcessing=function(task){return !taskIsDone(task)&&!taskIsLateUnified(task);};
  taskIsDoingUnified=taskIsProcessing;

  function activeTasks(){
    return tasks.filter(task=>{
      const deleted=taskValue(task,"is_deleted",false);
      if(taskValue(task,"mergedInto",""))return false;
      return !(deleted===true||String(deleted).toLowerCase()==="true");
    });
  }
  function logsFor(taskId){
    return progressLogs.filter(log=>String(log.task_id)===String(taskId));
  }
  function filteredGridRows(){
    return activeTasks().filter(task=>{
      if(gridState.source!=="all"&&typeof taskSource==="function"&&taskSource(task)!==gridState.source)return false;
      const unit=taskUnit(task);
      const assessment=finalAssessment(task);
      const deadline=taskDeadline(task);
      const days=diffDays(deadline);
      const sheet=gridState.sheet,role=gridState.columns.unit||"lead";
      if(!unitFilterMatches(task,gridState.unitFilter))return false;
      if(sheet==="all"&&role==="partner"&&!taskCoUnits(task).length)return false;
      if(sheet==="__unassigned"){if(unit)return false;}
      else if(sheet!=="all"&&!(role!=="partner"&&unit===sheet||role!=="lead"&&taskCoUnits(task).includes(sheet)))return false;
      if(gridState.assessment&&!assessmentMatches(task,gridState.assessment))return false;
      if(gridState.type&&taskProgress.type(task)!==gridState.type)return false;
      if(gridState.assignment&&(isUnitUser()?taskProgress.partner(task):taskCoUnits(task).length>0)!==(gridState.assignment==="partner"))return false;
      if(gridState.month==="none"&&deadline)return false;
      if(gridState.month&&gridState.month!=="none"&&!deadline.startsWith(gridState.month))return false;
      const column=gridState.columns;
      if(column.flag==="flagged"&&!taskFlagged(task))return false;
      if(column.flag==="normal"&&taskFlagged(task))return false;
      if(column.doc&&!norm(taskDoc(task)).includes(norm(column.doc)))return false;
      if(column.content&&!norm(taskConclusion(task)).includes(norm(column.content)))return false;
      if(column.deadline==="none"&&deadline)return false;
      if(column.deadline==="overdue"&&!(days!==null&&days<0))return false;
      if(column.deadline==="week"&&!(days!==null&&days>=0&&days<=7))return false;
      if(column.deadline==="month"&&!(days!==null&&days>=0&&days<=30))return false;
      const progress=taskProgressSummary(task);
      if(column.result==="yes"&&!progress)return false;
      if(column.result==="no"&&progress)return false;
      const self=taskProgress.states[taskProgress.state(task)];
      if(column.self&&self!==column.self)return false;
      if(column.final&&assessment!==column.final)return false;
      if(gridState.search){
        const directive=typeof directiveFields==="function"?directiveFields(task):{};
        if(!norm(`${taskDoc(task)} ${taskConclusion(task)} ${Object.values(directive).join(" ")}`).includes(norm(gridState.search)))return false;
      }
      return true;
    }).sort((a,b)=>{
      if(isUnitUser())return unitPriority(a)-unitPriority(b)||compareTaskGridRows(a,b);
      if(gridState.sheet!=="all"){
        const role=Number(taskUnit(b)===gridState.sheet)-Number(taskUnit(a)===gridState.sheet);
        if(role)return role;
      }
      return compareTaskGridRows(a,b);
    });
  }
  function compareTaskGridRows(a,b){
    const da=parseDate(taskDeadline(a))?.getTime()||Number.MAX_SAFE_INTEGER;
    const db=parseDate(taskDeadline(b))?.getTime()||Number.MAX_SAFE_INTEGER;
    return da-db||String(taskDoc(a)).localeCompare(String(taskDoc(b)),"vi");
  }
  function uniqueUnits(){return [...new Set(activeTasks().flatMap(task=>[taskUnit(task),...taskCoUnits(task)]).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"vi"));}
  function uniqueMonths(){return [...new Set(activeTasks().map(task=>taskDeadline(task).slice(0,7)).filter(value=>/^\d{4}-\d{2}$/.test(value)))].sort().reverse();}
  function monthLabel(value){
    const [year,month]=String(value).split("-");
    return month&&year?`Tháng ${Number(month)}/${year}`:value;
  }
  function html(value){return escapeHtml(String(value??""));}
  function statusTone(value){
    if(value==="Hoàn thành")return "is-done";
    if(["Trễ hạn","Không hoàn thành","Chậm tiến độ"].includes(value))return "is-late";
    if(["Đang xử lý","Đang thực hiện"].includes(value))return "is-doing";
    if(["Tạm dừng","Cần hỗ trợ"].includes(value))return "is-paused";
    return "is-none";
  }
  function options(values,current){return values.map(value=>`<option ${value===current?"selected":""}>${html(value)}</option>`).join("");}
  function filterIcon(){return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16l-6 7v5l-4 2v-7z"/></svg>';}
  function columnFilterControl(key){
    const value=gridState.columns[key]||(key==="unit"?"lead":"");
    if(key==="doc"||key==="content")return `<input type="search" value="${html(value)}" placeholder="Nhập từ khóa..." onclick="event.stopPropagation()" onchange="setTaskGridColumnFilter('${key}',this.value)" onkeydown="if(event.key==='Enter'){event.preventDefault();this.blur()}">`;
    const sets={
      unit:[["lead","Chủ trì"],["partner","Phối hợp"],["both","Cả hai"]],
      flag:[["","Tất cả"],["flagged","Đã gắn cờ"],["normal","Chưa gắn cờ"]],
      deadline:[["","Tất cả thời hạn"],["none","Chưa có thời hạn"],["overdue","Đã quá hạn"],["week","Trong 7 ngày"],["month","Trong 30 ngày"]],
      result:[["","Tất cả"],["yes","Đã có cập nhật"],["no","Chưa có cập nhật"]],
      self:[["","Tất cả tình trạng"],...Object.values(taskProgress.states).map(item=>[item,item])],
      final:[["","Tất cả thẩm định"],...FINAL_OPTIONS.map(item=>[item,item])]
    };
    return `<select onclick="event.stopPropagation()" onchange="setTaskGridColumnFilter('${key}',this.value)">${(sets[key]||[]).map(([optionValue,label])=>`<option value="${html(optionValue)}" ${optionValue===value?"selected":""}>${html(label)}</option>`).join("")}</select>`;
  }
  function headerResizer(className){
    const index=GRID_COLUMN_CLASSES.indexOf(className);
    return index<0?"":`<span class="task-grid-col-resizer" data-resize-col="${index}" title="Kéo để đổi độ rộng cột. Nhấn đúp để trả về mặc định." role="separator" aria-orientation="vertical" aria-label="Đổi độ rộng cột"></span>`;
  }
  function headerCell(label,key,className){
    const index=GRID_COLUMN_CLASSES.indexOf(className);
    const body=headerCellBody(label,key,className).replace(/<\/th>$/,headerResizer(className)+"</th>");
    return index<0?body:body.replace(/^<th /,`<th style="width:${viewWidths()[index]}px" `);
  }
  function headerCellBody(label,key,className){
    if(!key)return `<th class="${className||""}"><div class="task-grid-th"><span>${html(label)}</span></div></th>`;
    const active=!!gridState.columns[key];
    return `<th class="${className||""}"><div class="task-grid-th"><span>${html(label)}</span><details class="task-grid-filter ${active?"is-active":""}"><summary title="Lọc cột ${html(label)}" aria-label="Lọc cột ${html(label)}">${filterIcon()}</summary><div class="task-grid-filter-popover" onclick="event.stopPropagation()"><b>Lọc ${html(label)}</b>${columnFilterControl(key)}${active?`<button type="button" onclick="setTaskGridColumnFilter('${key}','')">Xóa bộ lọc cột</button>`:""}</div></details></div></th>`;
  }
  function gridCellAttributes(task,field,row,col){
    const selected=gridState.selection&&String(gridState.selection.taskId)===String(task.id)&&gridState.selection.field===field;
    return `data-task-id="${html(task.id)}" data-grid-field="${field}" data-grid-row="${row}" data-grid-col="${col}" tabindex="-1"${coreLocked(task)&&["doc","conclusion","unit","deadline"].includes(field)?` data-core-locked title="${coreLockLabel}"`:""}${selected?' class="is-selected-cell"':''}`;
  }
  function flagCell(task,index){
    const flagged=taskFlagged(task);
    return `<div class="task-grid-row-index"><button type="button" class="task-row-open" onclick="openTaskRowViewer('${html(task.id)}')" title="Xem nhanh cả dòng" aria-label="Xem nhanh nhiệm vụ dòng ${index}"><span>${index}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"/></svg></button>${canFlagTask()?`<button type="button" class="task-flag-button ${flagged?"is-active":""}" onclick="openTaskRedFlagModal('${html(task.id)}')" aria-pressed="${flagged}" title="${flagged?"Sửa Ghi chú cần theo dõi":"Thêm Ghi chú cần theo dõi"}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 21V4m0 1h10l-2 4 2 4H6"/></svg></button>`:""}</div>`;
  }
  const WRAP_FIELD_LABELS={doc:"Số văn bản",conclusion:"Nội dung kết luận"};
  const viDate=value=>/^\d{4}-\d{2}-\d{2}$/.test(value||"")?value.split("-").reverse().join("/"):(value||"");
  function sourceChipMarkup(key){
    const label={conclusion:"Kết luận",directive:"Chỉ đạo của Thường trực Đảng ủy",resolution:"Nghị quyết"}[key]||"Kết luận";
    return `<span class="task-source-chip is-${key||"conclusion"}">${label}</span>`;
  }
  function sourceChip(task){
    const key=typeof taskSource==="function"?taskSource(task):"";
    if(gridState.source!=="all"||!(["directive","resolution"].includes(key)||key==="conclusion"&&isUnitUser()))return "";
    return sourceChipMarkup(key);
  }
  function sourceDocCell(task){
    if(typeof taskSource==="function"&&taskSource(task)==="resolution"){
      const short=String(taskValue(task,"trichYeu","")||"").trim();
      return `<div class="task-grid-text-cell task-directive-doc"><div class="task-grid-readonly task-grid-wrap task-grid-doc" title="Số hiệu, trích yếu điều chỉnh tại Tab Theo dõi Nghị quyết"><b>${html(taskDoc(task)||"—")}</b>${short?`<small>${html(short)}</small>`:""}</div></div>`;
    }
    if(typeof taskSource!=="function"||taskSource(task)!=="directive")return wrapTextCell(task,"doc",taskDoc(task));
    const data=directiveFields(task);
    const details=[data.coQuanBanHanh,viDate(data.ngayVanBan)].filter(Boolean).join(" · ");
    return `<div class="task-grid-text-cell task-directive-doc">${sourceChip(task)}<div class="task-grid-readonly task-grid-wrap task-grid-doc"><b>${html(data.doc||taskDoc(task)||"—")}</b><small>${html(details||"—")}</small></div></div>`;
  }
  function sourceConclusionCell(task){
    if(typeof taskSource==="function"&&taskSource(task)==="resolution")return `<div class="task-grid-conclusion-cell">${sourceChip(task)}${conclusionCell(task)}</div>`;
    if(typeof taskSource!=="function"||taskSource(task)!=="directive"){const chip=sourceChip(task);return chip?`<div class="task-grid-conclusion-cell">${chip}${conclusionCell(task)}</div>`:conclusionCell(task);}
    const data=directiveFields(task), director=typeof directorLabel==="function"?directorLabel(data.nguoiChiDao):data.nguoiChiDao;
    return `<div class="task-grid-conclusion-cell">${sourceChip(task)}<div class="task-grid-readonly task-grid-wrap task-grid-conclusion" title="${html(data.trichYeu)}"><span class="task-directive-trich">${html(data.trichYeu||"—")}</span><span class="task-directive-body"><b class="task-directive-by">${html([director,viDate(data.ngayButPhe)].filter(Boolean).join(" · "))}</b>${html(data.conclusion||"—")}</span></div></div>`;
  }
  /** Ô chữ tự xuống dòng (Wrap Text). Nội dung dài được giới hạn số dòng; nút "Xem toàn bộ" chỉ hiện khi bị rút gọn. */
  function wrapTextCell(task,field,value){
    const fieldClass=field==="doc"?"task-grid-doc":"task-grid-conclusion";
    const body=canEditTaskCell(task,field)
      ?`<textarea class="task-grid-cell-textarea task-grid-wrap ${field==="doc"?"task-grid-doc-editor":"task-grid-conclusion-editor"}" rows="1" aria-label="${WRAP_FIELD_LABELS[field]}" oninput="autoResizeTaskGridTextarea(this)" onblur="updateTaskGridField('${html(task.id)}','${field}',this.value,this)">${html(value)}</textarea>`
      :`<div title="${coreLocked(task)?coreLockLabel:"Chỉ Quản trị hoặc Ủy ban Kiểm tra được chỉnh sửa mục này."}" class="task-grid-readonly task-grid-wrap ${fieldClass}">${html(displayTaskText(value)||"—")}</div>`;
    return `<div class="task-grid-text-cell" data-wrap-field="${field}">${body}<button type="button" class="task-grid-expand" onclick="openTaskTextViewer('${html(task.id)}','${field}')" aria-label="Xem toàn bộ ${WRAP_FIELD_LABELS[field].toLowerCase()}">Xem toàn bộ</button></div>`;
  }
  function conclusionCell(task){
    const note=String(taskValue(task,"redFlagNote","")||"").trim();
    return `<div class="task-grid-conclusion-cell">${wrapTextCell(task,"conclusion",taskConclusion(task))}${taskFlagged(task)&&note?`<aside class="task-red-note"><b>Ghi chú cần theo dõi</b><p>${html(note)}</p></aside>`:""}</div>`;
  }
  const gridLogPreviews=new Map();
  const pendingGridLogs=new Set();
  let gridLogScope="",gridLogGeneration=0;
  function resetGridLogPreviews(){
    gridLogPreviews.clear();pendingGridLogs.clear();gridLogGeneration++;
  }
  function unitReturnMarkup(task){
    const signal=unitReturnSignals.get(String(task.id));
    if(!signal||!unitReturned(task))return "";
    const stamp=logStamp(signal.created_at),date=stamp?`${stamp.day}/${stamp.month}/${stamp.year}`:"";
    return `<button type="button" class="unit-return-note" onclick="openTaskLogModal('${html(task.id)}')"><b>Trả lại ngày ${html(date)}</b><span>${html(signal.content||"Đề nghị đơn vị báo cáo lại.")}</span></button>`;
  }
  function unitPartnerSignalMarkup(task){
    const count=Number(unitPartnerSignals.get(String(task.id))||0);
    return count?`<span class="unit-partner-new-count">${count} ý kiến phối hợp mới</span>`:"";
  }
  function taskSourceDate(task){
    const data=typeof directiveFields==="function"?directiveFields(task):{};
    return data.ngayVanBan||taskValue(task,"date","");
  }
  function originalDocumentMarkup(task){
    const data=typeof directiveFields==="function"?directiveFields(task):{},directive=typeof taskSource==="function"&&taskSource(task)==="directive";
    const doc=data.doc||taskDoc(task)||"Chưa có số văn bản",date=viDate(data.ngayVanBan||taskValue(task,"date","")),summary=data.trichYeu||taskConclusion(task),body=data.conclusion||taskConclusion(task),director=directive&&typeof directorLabel==="function"?directorLabel(data.nguoiChiDao):"";
    return `<details class="task-original-doc"><summary>Văn bản gốc</summary><div><b>${html(doc)}</b>${date?` · ${html(date)}`:""}${summary?`<p><b>Trích yếu:</b> ${html(summary)}</p>`:""}${director?`<p><b>Người chỉ đạo:</b> ${html(director)}</p>`:""}<p>${html(body||"Chưa có nội dung")}</p></div></details>`;
  }
  function resultCellContent(task){
    const id=String(task.id),entry=gridLogPreviews.get(id);
    const summary=entry?displayTaskText(entry.content):displayTaskText(task.latestProgressSummary);
    const date=entry?.created_at||task.latestProgressAt;
    const unit=entry?(entry.author_role==="unit"&&entry.entry_type==="phoi_hop"?taskCoUnits(task).map(taskUnitLabel).join(", "):
      entry.author_role==="unit"?taskUnit(task):logRoles[entry.author_role]||taskUnit(task)):task.latestProgressUnit||taskUnit(task);
    const legacy=displayTaskText(task.result);
    const stale=taskProgress.staleDays(task);
    const stamp=logStamp(date);
    const meta=summary||entry?[stamp?stamp.day+"/"+stamp.month+"/"+stamp.year:"—",unit].filter(Boolean).join(" · "):legacy?"Kết quả đã ghi nhận":"";
    return `${stale?`<span class="badge b-yellow">Chưa cập nhật ${stale} ngày</span>`:""}
      ${meta?`<span class="grid-result-meta">${html(meta)}</span>`:""}
      <span class="${meta?"grid-result-summary":"grid-result-empty"}">${html(summary||legacy||"Chưa có báo cáo")}</span>`;
  }
  function resultCell(task){
    if(!isUnitUser()){
      if(completionPending(task))return `<div class="completion-review-cell">${resultCellContent(task)}${completionEvidence(task)}<div class="completion-review-actions"><button type="button" class="btn btn-primary" onclick="reviewTaskCompletion('${html(task.id)}','approved')">Công nhận hoàn thành</button><button type="button" class="btn btn-ghost" onclick="reviewTaskCompletion('${html(task.id)}','rejected')">Trả lại</button></div></div>`;
      return `<button class="task-progress-result" type="button" data-task-id="${html(task.id)}" onclick="openTaskLogModal(this.dataset.taskId)">${resultCellContent(task)}</button>${window.ubndPhanCong?.badge(task)||""}`;
    }
    const partner=unitPartnerTask(task),hasSummary=!!(taskProgressSummary(task)||displayTaskText(task.result));
    const primary=partner?(window.ubndPhanCong?.isAssigned(task)?"Báo cáo phần việc":"Gửi ý kiến"):"Báo cáo";
    const weekly=unitWeekMissing(task)&&!partner;
    const canFinish=!partner&&taskDeadline(task)&&finalAssessment(task)==="Chưa thẩm định"&&!unitCompletionPending(task)&&!window.ubndPhanCong?.blocksFinish(task);
    const extendable=!partner&&!unitCompletionPending(task)&&taskProgress.type(task)==="co_thoi_han"&&taskDeadline(task)&&!(typeof taskUpdateRequests!=="undefined"&&(taskUpdateRequests||[]).some(request=>String(request.task_id)===String(task.id)&&request.status==="pending"&&request.proposed_data?.loai==="gia_han"));
    const secondary=[window.ubndPhanCong?.unitActions(task)||"",canFinish?`<button class="unit-finish-request" type="button" onclick="openTaskLogModal('${html(task.id)}',null,{state:'de_nghi_ket_thuc'})">Đề nghị kết thúc</button>`:"",
      extendable?`<button class="unit-extension-request" type="button" onclick="openTaskExtension('${html(task.id)}')">Đề nghị gia hạn</button>`:""].filter(Boolean).join("");
    const finish=secondary?`<div class="unit-secondary-actions">${secondary}</div>`:"";
    if(!hasSummary)return `<div class="unit-result-actions">${unitReturnMarkup(task)}${unitPartnerSignalMarkup(task)}${window.ubndPhanCong?.badge(task)||""}<button class="unit-report-button" type="button" onclick="openTaskLogModal('${html(task.id)}',null,true)">${primary}</button>${finish}</div>`;
    return `<div class="unit-result-actions">${unitReturnMarkup(task)}${unitPartnerSignalMarkup(task)}${window.ubndPhanCong?.badge(task)||""}<button class="task-progress-result" type="button" data-task-id="${html(task.id)}" onclick="openTaskLogModal(this.dataset.taskId)">${resultCellContent(task)}</button>${weekly?`<button class="unit-report-again" type="button" onclick="openTaskLogModal('${html(task.id)}',null,true)">Báo cáo tuần này</button>`:""}${finish}</div>`;
  }
  async function loadGridLogPreviews(rows,wrap){
    const profile=currentProfile?.id;
    const client=getSupabaseClient();
    if(!profile||!databaseReady||!client)return;
    const batch=rows.map(task=>String(task.id)).filter(id=>!gridLogPreviews.has(id)&&!pendingGridLogs.has(id));
    if(!batch.length)return;
    const generation=gridLogGeneration,newest=new Map();
    batch.forEach(id=>pendingGridLogs.add(id));
    try{
      for(let offset=0;;offset+=1000){
        const {data,error}=await client.from("task_progress_logs")
          .select("id,task_id,entry_type,author_role,created_at,content,van_ban_so,van_ban_ngay").in("task_id",batch)
          .order("created_at",{ascending:false}).order("id",{ascending:false}).range(offset,offset+999);
        if(error||generation!==gridLogGeneration||profile!==currentProfile?.id)return;
        for(const item of data||[]){
          const id=String(item.task_id);
          if(!newest.has(id))newest.set(id,item);
        }
        if(!data||data.length<1000||newest.size===batch.length)break;
      }
      for(const id of batch)gridLogPreviews.set(id,newest.get(id)||null);
      for(const button of wrap.querySelectorAll(".task-progress-result")){
        const task=rows.find(item=>String(item.id)===button.dataset.taskId);
        if(task)button.innerHTML=resultCellContent(task);
      }
    }finally{
      if(generation===gridLogGeneration)batch.forEach(id=>pendingGridLogs.delete(id));
    }
  }
  function selfCell(task){
    const waiting=isUnitUser()&&unitCompletionPending(task),value=waiting?"Chờ thẩm định kết thúc":taskProgress.states[taskProgress.state(task)];
    return `<span class="task-final-chip ${waiting?"is-waiting":statusTone(value)}">${html(value)}</span>${taskProgress.partner(task)?`<span class="task-role-chip is-partner">${window.ubndPhanCong?.isAssigned(task)?"Được giao":"Phối hợp"}</span>`:""}`;
  }
  window.editTaskRoles=id=>{
    const task=tasks.find(row=>String(row.id)===String(id));
    if(!task||!canEditTaskCell(task,"unit"))return;
    const fields='<label>Đơn vị chủ trì<select class="field" name="lead" required>'+organizationUnitOptions(taskUnit(task),"Chọn đơn vị",ORGANIZATION_UNITS.filter(item=>item.value!=="TTCT"))+'</select></label><div>Đơn vị phối hợp<div data-role-picker></div></div>';
    const box=taskProgress.dialog("Sửa vai trò đơn vị",fields,async data=>{
      const unit=canonicalUnitValue(data.get("lead"));
      if(!unit)throw Error("Chưa chọn đơn vị chủ trì.");
      const changes=taskRoleFields(unit,picker.get());
      setTimeout(()=>void adjustTaskCore(task,changes),0);
    });
    const picker=mountTaskPartnerPicker(box.querySelector("[data-role-picker]"),box.querySelector('[name="lead"]'),taskCoUnits(task),{exclude:["TTCT"]});
  };
  function unitRoleMarkup(task){
    const unit=taskUnit(task),partners=taskCoUnits(task).map(taskUnitLabel);
    const all=partners.join(", "),visible=partners.slice(0,2).join(", ");
    const remaining=partners.length-2;
    return `<span class="task-unit-roles">
      ${unit?`<span><span class="task-role-chip is-lead">Chủ trì</span> <b>${html(taskUnitLabel(unit))}</b></span>`:""}
      ${partners.length?`<span title="${html(all)}"><span class="task-role-chip is-partner">Phối hợp</span> <span class="task-unit-partners">${html(visible)}</span>${remaining>0?` <b>+${remaining}</b>`:""}</span>`:""}
    </span>`;
  }
  function unitCell(task){
    const markup=unitRoleMarkup(task);
    return canEditTaskCell(task,"unit")?`<button type="button" class="task-unit-role-button" data-task-roles="${html(task.id)}" onclick="editTaskRoles(this.dataset.taskRoles)">${markup}</button>`:markup;
  }
  function dateCell(task){
    const value=taskDeadline(task);
    if(coreLocked(task))return html(fmt(value));
    if(taskProgress.type(task)==="thuong_xuyen"&&!isOversightUser())return '<span class="task-grid-readonly">Thường xuyên</span>';
    const extension=task.lichSuGiaHan?.length;
    const hint=extension?` <span title="Hạn ban đầu: ${html(fmt(task.hanBanDau))} · Gia hạn ${extension} lần" aria-label="Đã gia hạn">↻</span>`:"";
    const pending=typeof taskUpdateRequests!=="undefined"&&(taskUpdateRequests||[]).some(request=>String(request.task_id)===String(task.id)&&request.status==="pending"&&request.proposed_data?.loai==="gia_han");
    if(isUnitUser())return `<span>${html(fmt(value))}${hint}</span>${pending?' <span class="unit-extension-pending">Chờ duyệt gia hạn</span>':""}`;
    if(extension&&!isOversightUser())return `<span>${html(fmt(value))}${hint}</span>`;
    if(taskProgress.partner(task)||!canEditTaskCell(task,"deadline"))return `<div class="task-grid-readonly task-grid-date" title="Chỉ Quản trị, Ủy ban Kiểm tra hoặc đơn vị chủ trì được chỉnh sửa mục này.">${html(fmt(value))}</div>`;
    return `<input class="task-grid-cell-input date-input-vi" placeholder="Thời hạn" value="${html(taskProgress.type(task)==="thuong_xuyen"?"Thường xuyên":formatDateInputValue(value))}" onblur="commitTaskGridDeadline('${html(task.id)}',this)">${hint}`;
  }
  function finalCell(task){
    if(taskProgress.type(task)==="thuong_xuyen"){
      const month=taskProgress.month(),number=month.slice(5),result=task.danhGiaKy?.[month];
      const label=result?`Tháng ${number}: ${result}`:`Thẩm định tháng ${number}`;
      const tone=result==="Đạt"?"is-passed":result==="Chưa đạt"?"is-failed":"";
      return currentProfile?.role==="vpdu"?`<button type="button" class="progress-recurring-assessment ${tone}" onclick="assessRecurringTask('${html(task.id)}')">${html(label)}</button>`:result?`<span class="progress-recurring-assessment ${tone}">${html(label)}</span>`:"Chưa thẩm định";
    }
    const value=finalAssessment(task);
    if(!canEditTaskField("vpduAssessment"))return `<span title="Chỉ Văn phòng Đảng ủy, Quản trị hoặc Ủy ban Kiểm tra được chỉnh sửa mục này." class="task-final-chip ${statusTone(value)}">${html(value)}</span>`;
    return `<select class="task-grid-cell-select" onchange="updateTaskGridField('${html(task.id)}','vpduAssessment',this.value,this)">${options(FINAL_OPTIONS,value)}</select>`;
  }

  /** Biến CSS cho độ rộng cột và vị trí các cột cố định (thay cho số px viết cứng trước đây). */
  /** Độ rộng hiển thị: khi bảng hẹp hơn khung, phần dư chia cho các cột Văn bản, Nội dung, Đơn vị, Kết quả để bảng phủ kín khung. */
  function viewWidths(){
    const base=gridState.widths;const hidden=hiddenGridColumns();
    const grid=document.getElementById("taskExcelGrid");const avail=grid?grid.clientWidth-2:0;
    const total=base.reduce((sum,value,index)=>sum+(hidden.includes(index)?0:value),0);
    const flex=[1,2,3,5].filter(index=>!hidden.includes(index));
    if(!avail||avail<=total||!flex.length)return base.slice();
    const flexSum=flex.reduce((sum,index)=>sum+base[index],0);const extra=avail-total;
    const out=base.slice();let given=0;
    flex.forEach((index,k)=>{const add=k===flex.length-1?extra-given:Math.floor(extra*base[index]/flexSum);out[index]=base[index]+add;given+=add;});
    return out;
  }
  function tableGeometryStyle(){
    const widths=viewWidths();
    const hidden=hiddenGridColumns();
    const total=widths.reduce((sum,value,index)=>sum+(hidden.includes(index)?0:value),0);
    return `--tg-left-1:${widths[0]}px;--tg-left-2:${widths[0]+widths[1]}px;width:${total}px;min-width:${total}px`;
  }
  function letterRowHtml(){
    const widths=viewWidths();
    return `<tr class="task-grid-letter-row">${GRID_LETTERS.map((letter,index)=>`<th class="${GRID_COLUMN_CLASSES[index]}" style="width:${widths[index]}px" data-letter-col="${index}"><span aria-hidden="true">${letter}</span><span class="task-grid-col-resizer" data-resize-col="${index}" title="Kéo để đổi độ rộng cột ${letter}. Nhấn đúp để trả về mặc định." role="separator" aria-orientation="vertical" aria-label="Đổi độ rộng cột ${letter}"></span></th>`).join("")}</tr>`;
  }
  function applyColumnWidths(){
    const table=document.querySelector("#taskExcelGrid .task-excel-table");
    if(!table)return;
    const widths=viewWidths();
    table.setAttribute("style",tableGeometryStyle());
    table.querySelectorAll(".task-grid-letter-row th").forEach((th,index)=>{th.style.width=`${widths[index]}px`;});
    table.querySelectorAll(".task-grid-column-row th").forEach((th,index)=>{th.style.width=`${widths[index]}px`;});
  }
  function updateFreezeStatus(){
    const status=document.getElementById("taskGridFreezeStatus");
    if(status)status.textContent=`Cố định ${gridState.frozen} cột đầu`;
  }

  const gridSessionKey=()=>"ubkt.grid.session."+currentProfile?.id;
  function saveGridSession(){
    if(!currentProfile)return;
    const {search,month,assessment,sheet,columns,unitFilter}=gridState;
    try{sessionStorage.setItem(gridSessionKey(),JSON.stringify({search,month,assessment,sheet,columns,unitFilter}));}catch{}
  }
  window.restoreTaskGridSession=function(){
    Object.assign(gridState,{search:"",month:"",assessment:"",sheet:"all",selection:null,unitFilter:""});
    for(const key of Object.keys(gridState.columns))gridState.columns[key]="";
    try{
      const saved=JSON.parse(sessionStorage.getItem(gridSessionKey()));
      if(saved){
        for(const key of ["search","month","assessment","sheet"])if(typeof saved[key]==="string")gridState[key]=saved[key];
        if(typeof saved.unitFilter==="string")gridState.unitFilter=saved.unitFilter;
        for(const key of Object.keys(gridState.columns))if(typeof saved.columns?.[key]==="string")gridState.columns[key]=saved.columns[key];
      }
    }catch{}
    if(!isOversightUser())gridState.sheet="all";
    const search=document.getElementById("taskCenterSearch");if(search)search.value=gridState.search;
  };

  const GRID_BATCH_SIZE=100;
  let gridObserver;

  window.exportTaskGridCSV=function(){
    if(!taskRoleAccess().tools||activePageName()!=="tasks")return;
    const cols=["sourceTable","doc","source","soDen","coQuanBanHanh","ngayVanBan","trichYeu","nguoiChiDao","ngayButPhe","group","summary","order","task","unit","deadline","loaiNhiemVu","deadlineText","status","result","recommendation","note","updatedAt"];
    const headers={sourceTable:"Bảng nguồn",doc:"Số văn bản",source:"Nguồn",soDen:"Số đến",coQuanBanHanh:"Cơ quan ban hành",ngayVanBan:"Ngày văn bản",trichYeu:"Trích yếu",nguoiChiDao:"Người chỉ đạo",ngayButPhe:"Ngày bút phê",group:"Nhóm",summary:"Tóm tắt",order:"Thứ tự",task:"Nhiệm vụ",unit:"Chủ trì",deadline:"Thời hạn",loaiNhiemVu:"Loại nhiệm vụ",deadlineText:"Diễn giải thời hạn",status:"Trạng thái",result:"Kết quả",recommendation:"Kiến nghị",note:"Ghi chú",updatedAt:"Cập nhật"};
    const quote=value=>{
      const text=String(value??"");
      const safe=/^\s*[=+@-]|^[\t\r\n]/.test(text)?"'"+text:text;
      return '"'+safe.replaceAll('"','""')+'"';
    };
    const rows=filteredGridRows();
    const lines=[cols.map(key=>headers[key]||key).join(","),...rows.map(task=>{const data=typeof directiveFields==="function"?directiveFields(task):{};return cols.map(key=>quote(key==="source"?(typeof sourceLabel==="function"?sourceLabel(task):""):key==="nguoiChiDao"?(typeof directorLabel==="function"?directorLabel(data.nguoiChiDao):data.nguoiChiDao):key in data?data[key]:key==="loaiNhiemVu"?(taskProgress.type(task)==="thuong_xuyen"?"Thường xuyên":"Có thời hạn"):taskValue(task,key,""))).join(",")})];
    const tab=(gridState.sheet==="all"?"tat-ca":norm(gridState.sheet).replaceAll("đ","d")).replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")||"don-vi";
    const now=new Date();const pad=n=>String(n).padStart(2,"0");
    const stamp=String(now.getFullYear())+pad(now.getMonth()+1)+pad(now.getDate())+"-"+pad(now.getHours())+pad(now.getMinutes());
    downloadText("nhiem-vu_"+tab+"_"+stamp+".csv","\uFEFF"+lines.join("\r\n"),"text/csv;charset=utf-8");
    showModuleToast("Xuất CSV","Đã xuất "+rows.length+" dòng theo bộ lọc đang chọn.");
  };

  function gridRowHtml(task,index){
    const sheetRow=index+2;
    return `<tr class="${taskFlagged(task)?"is-flagged":""}" data-task-row="${sheetRow}">
      <td ${gridCellAttributes(task,"stt",sheetRow,0)}>${flagCell(task,index+1)}${coreLocked(task)?lockIcon():""}</td>
      <td ${gridCellAttributes(task,"doc",sheetRow,1)}>${sourceDocCell(task)}</td>
      <td ${gridCellAttributes(task,"conclusion",sheetRow,2)}>${sourceConclusionCell(task)}</td>
      <td ${gridCellAttributes(task,"unit",sheetRow,3)}>${unitCell(task)}</td><td ${gridCellAttributes(task,"deadline",sheetRow,4)}>${dateCell(task)}</td><td ${gridCellAttributes(task,"result",sheetRow,5)}>${resultCell(task)}</td><td ${gridCellAttributes(task,"self",sheetRow,6)}>${selfCell(task)}</td><td ${gridCellAttributes(task,"final",sheetRow,7)}>${finalCell(task)}<button type="button" class="task-core-clock" data-change-id="${html(task.id)}" title="Lịch sử chỉnh sửa" aria-label="Lịch sử chỉnh sửa" ${task.hasCoreChanges?"":"hidden"} onclick="openTaskLogModal(this.dataset.changeId)">◷</button></td>
    </tr>`;
  }

  function unitSourceMatches(task){return gridState.source==="all"||typeof taskSource!=="function"||taskSource(task)===gridState.source;}
  function unitWeekDeadlineLine(counts){
    if(!counts.weekDue)return "";
    const monday=parseDate(unitMondayISO());if(!monday)return "";
    const friday=new Date(monday);friday.setDate(friday.getDate()+4);
    const fridayISO=`${friday.getFullYear()}-${String(friday.getMonth()+1).padStart(2,"0")}-${String(friday.getDate()).padStart(2,"0")}`;
    const left=diffDays(fridayISO),done=counts.weekDue-counts.week;
    const when=left>0?`còn ${left} ngày`:left===0?"hôm nay":"đã qua hạn";
    const tone=counts.week===0?"is-done":left<0?"is-late":left<=1?"is-soon":"";
    return `<div class="unit-week-deadline ${tone}" role="status"><span>Hạn báo cáo tuần: thứ Sáu, ${html(fmt(fridayISO))} · ${when}</span><b>Đã báo cáo ${done}/${counts.weekDue} nhiệm vụ chủ trì</b></div>`;
  }
  function unitTaskCounts(){
    const all=activeTasks().filter(unitSourceMatches),lead=all.filter(unitLeadTask),partner=all.filter(unitPartnerTask);
    const count=(rows,predicate)=>rows.filter(predicate).length;
    return {
      week:count(lead,task=>unitWeekMissing(task)&&!unitCompletionPending(task)),
      weekDue:count(lead,task=>!unitClosedTask(task)&&!unitCompletionPending(task)),
      due:count(lead,task=>{const days=unitDueDays(task);return !unitClosedTask(task)&&!unitCompletionPending(task)&&days!==null&&days>=0&&days<=7;}),
      late:count(lead,task=>{const days=unitDueDays(task);return !unitClosedTask(task)&&!unitCompletionPending(task)&&days!==null&&days<0;}),
      returned:count(lead,task=>unitReturned(task)>0&&!unitClosedTask(task)),
      partner:count(partner,task=>!unitClosedTask(task)),
      total:lead.length+partner.length
    };
  }
  function setUnitTaskFilter(filter){
    gridState.unitFilter=gridState.unitFilter===filter?"":filter;
    renderTaskListFull();
  }
  window.setTaskGridUnitFilter=setUnitTaskFilter;
  window.showUnitWeekMissing=()=>{switchPage("tasks");if(!isUnitUser())return;gridState.unitFilter="unit_week";renderTaskListFull();};
  function renderUnitTaskSurface(filtered=filteredGridRows()){
    const summary=document.getElementById("taskUnitSummary"),cards=document.getElementById("unitTaskCards"),title=document.getElementById("taskGridTitle");
    if(!summary||!isUnitUser()){
      if(summary)summary.hidden=true;
      if(cards)cards.hidden=true;
      if(title)title.textContent="Danh sách nhiệm vụ";
      return;
    }
    summary.hidden=false;
    if(title)title.textContent=`Nhiệm vụ của ${canonicalUnitValue(currentProfile?.unit_name)||"đơn vị"}`;
    const counts=unitTaskCounts(),friday=parseDate(todayISO())?.getDay()>=5,active=gridState.unitFilter;
    const sequence=counts.week>0?`<button type="button" class="unit-report-sequence" onclick="startUnitReportRun()">Báo cáo lần lượt (${counts.week})</button>`:"";
    const deadlineLine=unitWeekDeadlineLine(counts);
    if(counts.total>0&&counts.week===0&&counts.late===0&&counts.returned===0){
      summary.innerHTML=deadlineLine+'<div class="unit-week-complete" role="status">Đã cập nhật đủ các nhiệm vụ trong tuần.</div>';
    }else{
      const items=[
        ["unit_week","Chưa báo cáo tuần này",counts.week,"is-warn",friday&&counts.week?"is-friday":""],
        ["unit_due","Sắp đến hạn",counts.due,"is-warn",""],
        ["unit_late","Quá hạn",counts.late,"is-error",""],
        ["unit_returned","Bị trả lại",counts.returned,"is-error",""],
        ["unit_partner","Đang phối hợp",counts.partner,"is-done",""]
      ];
      summary.innerHTML=deadlineLine+sequence+`<div class="unit-kpi-row">${items.map(([filter,label,value,tone,extra])=>`<button type="button" class="unit-kpi ${tone} ${extra} ${active===filter?"is-active":""}" data-filter="${filter}" aria-pressed="${active===filter}" onclick="setTaskGridUnitFilter('${filter}')"><span>${label}</span><b>${value}</b></button>`).join("")}</div>`;
    }
    if(cards){
      cards.hidden=false;
      const groups=[["late","Quá hạn",[]],["week","Đến hạn tuần này",[]],["other","Các nhiệm vụ khác",[]]];
      filtered.forEach(task=>groups[unitDueGroup(task)][2].push(task));
      let n=0;
      cards.innerHTML=groups.filter(g=>g[2].length).map(([key,label,list])=>`<section class="unit-card-group is-${key}"><h4>${label} <small>${list.length}</small></h4>${list.map(task=>unitTaskCard(task,++n)).join("")}</section>`).join("");
    }
  }
  function unitTaskCard(task,index){
    const partner=unitPartnerTask(task),days=unitDueDays(task),summary=taskProgressSummary(task)||displayTaskText(task.result);
    const status=finalAssessment(task),waiting=unitCompletionPending(task),statusLabel=waiting?"Chờ thẩm định kết thúc":taskProgress.states[taskProgress.state(task)]||status;
    const due=taskProgress.type(task)==="thuong_xuyen"?"Thường xuyên":days===null?"Chưa có thời hạn":days<0?`Quá hạn ${-days} ngày`:days===0?"Đến hạn hôm nay":`Hạn ${fmt(taskDeadline(task))} · Còn ${days} ngày`;
    const pending=typeof taskUpdateRequests!=="undefined"&&(taskUpdateRequests||[]).some(request=>String(request.task_id)===String(task.id)&&request.status==="pending"&&request.proposed_data?.loai==="gia_han");
    const reportLabel=partner?(window.ubndPhanCong?.isAssigned(task)?"Báo cáo phần việc":"Gửi ý kiến"):"Báo cáo";
    const extensionAction=!partner&&!waiting&&taskProgress.type(task)==="co_thoi_han"&&taskDeadline(task)?(pending?'<span class="unit-extension-pending">Chờ duyệt gia hạn</span>':`<button type="button" class="unit-card-secondary" onclick="openTaskExtension('${html(task.id)}')">Gia hạn</button>`):"";
    const finish=!partner&&taskDeadline(task)&&finalAssessment(task)==="Chưa thẩm định"&&!unitCompletionPending(task)&&!window.ubndPhanCong?.blocksFinish(task)?`<button type="button" class="unit-card-finish" onclick="openTaskLogModal('${html(task.id)}',null,{state:'de_nghi_ket_thuc'})">Đề nghị kết thúc</button>`:"";
    const result=summary?`<span>${unitReportAt(task)?html(fmt(unitReportAt(task))+" · "):""}${html(summary)}</span>`:'<span class="is-muted">Chưa có báo cáo</span>';
    const returned=unitReturned(task)>0&&!unitClosedTask(task),source=gridState.source==="all"&&typeof taskSource==="function"?sourceChipMarkup(taskSource(task)):"";
    const date=taskSourceDate(task);return `<article class="unit-task-card ${returned?"is-returned":""}" data-task-card="${html(task.id)}"><header><span class="task-role-chip ${partner?"is-partner":"is-lead"}">${partner?(window.ubndPhanCong?.isAssigned(task)?"Được giao":"Phối hợp"):"Chủ trì"}</span>${source}<b>${html(taskDoc(task)||"Chưa có số văn bản")}${date?` ngày ${html(fmt(date))}`:""}</b><span class="task-card-status ${returned?"is-returned":waiting?"is-waiting":statusTone(status)}">${html(returned?"Cần bổ sung":statusLabel)}</span></header><button type="button" class="unit-card-content" onclick="openTaskRowViewer('${html(task.id)}')"><strong>${html(taskConclusion(task)||taskValue(task,"task","Chưa có nội dung"))}</strong></button><p class="unit-card-due ${days!==null&&days<0?"is-late":""}">${html(due)}</p><div class="unit-card-result">${unitReturnMarkup(task)}${unitPartnerSignalMarkup(task)}${window.ubndPhanCong?.badge(task)||""}${result}</div><footer><button type="button" class="unit-card-primary" onclick="openTaskLogModal('${html(task.id)}',null,true)">${reportLabel}</button><div class="unit-card-more"><button type="button" class="unit-card-secondary" onclick="openTaskLogModal('${html(task.id)}')">Nhật ký</button>${window.ubndPhanCong?.unitActions(task,"unit-card-secondary")||""}${extensionAction}${finish}</div></footer></article>`;
  }
  function unitReportRunRows(){
    const saved=gridState.unitFilter;gridState.unitFilter="";
    const rows=filteredGridRows().filter(task=>unitWeekMissing(task)&&!unitCompletionPending(task));
    gridState.unitFilter=saved;return rows;
  }
  function updateUnitReportRunUi(task){
    const label=logField("taskLogRunProgress"),skip=logField("taskLogRunSkip");
    const run=unitReportRun,index=run?run.ids.indexOf(String(task?.id)): -1;
    if(label){label.hidden=!run;label.textContent=run?`Nhiệm vụ ${Math.max(1,index+1)}/${run.ids.length} · Đã gửi ${run.saved}/${run.ids.length}${task?` · ${taskDoc(task)||""}`:""}`:"";}
    if(skip)skip.hidden=!run;
  }
  window.startUnitReportRun=()=>{
    if(!isUnitUser())return;
    const rows=unitReportRunRows();if(!rows.length)return;
    unitReportRun={ids:rows.map(task=>String(task.id)),saved:0,skipped:0};
    openTaskLogModal(unitReportRun.ids[0],null,true);
  };
  window.stopUnitReportRun=()=>{unitReportRun=null;updateUnitReportRunUi(null);};
  function advanceUnitReportRun(saved){
    const run=unitReportRun;if(!run)return false;
    if(saved)run.saved++;else run.skipped++;
    const index=(run.current??run.ids.indexOf(String(activeLogTaskId)))+1;run.current=index;
    if(index<run.ids.length){closingForReportRun=true;closeTaskLogModal(true);closingForReportRun=false;openTaskLogModal(run.ids[index],null,true);return true;}
    const total=run.ids.length;const done=run.saved;unitReportRun=null;closingForReportRun=true;closeTaskLogModal(true);closingForReportRun=false;showModuleToast(`Đã báo cáo ${done}/${total} nhiệm vụ trong tuần`,"");return true;
  }
  window.skipUnitReportRun=()=>advanceUnitReportRun(false);
  async function loadUnitReportSignals(rows){
    if(!isUnitUser()||!databaseReady)return;
    const ids=rows.filter(unitLeadTask).map(task=>String(task.id));
    if(!ids.length)return;
    const generation=++unitLogGeneration,client=getSupabaseClient();
    try{
      const allIds=[...new Set([...ids,...rows.map(task=>String(task.id))])];
      const {data,error}=await client.from("task_progress_logs").select("task_id,entry_type,created_at,author_role,author_id,content").in("task_id",allIds).order("created_at",{ascending:false});
      if(error||generation!==unitLogGeneration)return;
      const latest=new Map(),returned=new Map(),partners=new Map();
      // Nhật ký không lưu tên đơn vị người ghi: cập nhật/đề nghị kết thúc của tài khoản đơn vị chỉ do đơn vị chủ trì ghi (RLS),
      // ý kiến phối hợp chỉ do đơn vị phối hợp ghi.
      for(const entry of data||[]){
        const id=String(entry.task_id);
        if(entry.entry_type==="tra_lai"&&!returned.has(id))returned.set(id,entry);
        if(entry.author_role==="unit"&&["cap_nhat","de_nghi_ket_thuc"].includes(entry.entry_type)&&!latest.has(id))latest.set(id,entry.created_at);
      }
      for(const entry of data||[]){
        const id=String(entry.task_id),task=tasks.find(item=>String(item.id)===id);
        if(!task||!unitLeadTask(task)||entry.entry_type!=="phoi_hop"||entry.author_role!=="unit")continue;
        const last=latest.get(id)||unitReportAt(task);
        if(!last||Date.parse(entry.created_at)>Date.parse(last))partners.set(id,(partners.get(id)||0)+1);
      }
      allIds.forEach(id=>{if(latest.has(id))unitReportTimes.set(id,latest.get(id));if(returned.has(id)){unitReturnCounts.set(id,returned.get(id).created_at);unitReturnSignals.set(id,returned.get(id));}if(partners.has(id))unitPartnerSignals.set(id,partners.get(id));});
      unitLogsLoaded=true;
      if(generation===unitLogGeneration)renderUnitTaskSurface(filteredGridRows());
    }catch{}
  }

  window.renderTaskListFull=function(){
    const wrap=document.getElementById("taskExcelGrid");
    if(!wrap)return;
    const scope=[currentProfile?.id,currentProfile?.role,currentProfile?.unit_name].join("|");
    if(gridLogScope!==scope){gridLogScope=scope;resetGridLogPreviews();}
    if(isUnitUser()&&unitSourceScope!==scope){
      unitSourceScope=scope;let saved="";try{saved=window.localStorage.getItem(UNIT_SOURCE_STORE_KEY)||"";}catch{}
      gridState.source=["conclusion","directive","resolution","all"].includes(saved)?saved:"all";window.currentTaskSource=gridState.source;
    }
    gridObserver?.disconnect();
    wrap._headObserver?.disconnect();
    const filtered=filteredGridRows();
    renderUnitTaskSurface(filtered);
    const target=filtered.findIndex(task=>String(task.id)===gridState.selection?.taskId);
    const rows=filtered.slice(0,Math.max(GRID_BATCH_SIZE,target+1));
    saveGridSession();
    const all=activeTasks();
    const hint=document.getElementById("taskCenterHint");
    if(hint)hint.textContent=filtered.length+" nhiệm vụ phù hợp";
    applyTaskGridViewClasses();
    renderTaskSheetTabs();
    renderTaskSourceSwitcher();
    renderTaskGridFilterOptions();
    if(!rows.length&&!canAddTasks()){
      const initialLoading=document.body.classList.contains("ubkt-initial-loading")&&!all.length;
      wrap.innerHTML=initialLoading
        ?`<div class="task-grid-skeleton" role="status" aria-live="polite"><span class="sr-only">Đang tải danh sách nhiệm vụ…</span>${'<i></i>'.repeat(6)}</div>`
        :`<div class="task-grid-empty"><div><b>Không có nhiệm vụ phù hợp</b><span>Thử thay đổi từ khóa hoặc bộ lọc đang chọn.</span></div></div>`;
      updateTaskGridSearchUi(0);
      clearTaskGridSelectionUi();
      window.requestAnimationFrame(window.syncTaskGridScrollbars);
      return;
    }
    gridState.frozen=frozenColumnCount();
    updateFreezeStatus();
    wrap.innerHTML=`<table class="task-excel-table freeze-${gridState.frozen}${hiddenGridColumns().map(index=>` hide-col-${index}`).join("")}" style="${tableGeometryStyle()}"><thead>${letterRowHtml()}<tr class="task-grid-column-row">
      ${headerCell("STT","flag","col-stt")}${headerCell(gridState.source==="directive"?"Văn bản đến":["all","resolution"].includes(gridState.source)?"Văn bản":"Số văn bản","doc","col-doc")}${headerCell(gridState.source==="directive"?"Ý kiến chỉ đạo":gridState.source==="all"?"Nội dung":gridState.source==="resolution"?"Nội dung nhiệm vụ":"Nội dung kết luận","content","col-content")}${headerCell("Đơn vị thực hiện","unit","col-unit")}${headerCell("Thời gian","deadline","col-date")}${headerCell("Kết quả thực hiện","result","col-result")}${headerCell("Tình trạng thực hiện","self","col-self")}${headerCell("Kết quả thẩm định","final","col-final")}
    </tr></thead><tbody id="taskIntakeRows"></tbody><tbody class="task-grid-records">${rows.map(gridRowHtml).join("")}</tbody></table>`;
    void loadUnitReportSignals(filtered);
    updateTaskGridSearchUi(filtered.length);
    restoreTaskGridSelection(rows[0],2);
    void loadChangeIndicators(rows,wrap);
    const body=wrap.querySelector('.task-grid-records');
    const head=wrap.querySelector("thead"),syncStickyHeader=()=>wrap.style.setProperty("--grid-sticky-header",head.getBoundingClientRect().height+"px");
    syncStickyHeader();wrap._headObserver=new ResizeObserver(syncStickyHeader);wrap._headObserver.observe(head);
    wrap.classList.toggle("is-scrolled",wrap.scrollTop>0);
    if(!wrap._scrollShadow){wrap._scrollShadow=true;wrap.addEventListener("scroll",()=>wrap.classList.toggle("is-scrolled",wrap.scrollTop>0),{passive:true});}
    window.renderTaskIntake?.();
    let rendered=rows.length;
    const observer=new IntersectionObserver(entries=>{
      if(!entries.some(entry=>entry.isIntersecting))return;
      observer.disconnect();
      const batch=filtered.slice(rendered,rendered+GRID_BATCH_SIZE);
      body.insertAdjacentHTML('beforeend',batch.map((task,index)=>gridRowHtml(task,rendered+index)).join(''));
      rendered+=batch.length;
      loadGridLogPreviews(batch,wrap).catch(()=>{});
      void loadChangeIndicators(batch,wrap);
      refreshTaskGridWrap(wrap);
      if(rendered<filtered.length)observer.observe(body.lastElementChild);
    },{root:wrap,rootMargin:'0px 0px 400px'});
    gridObserver=observer;
    if(rendered<filtered.length)observer.observe(body.lastElementChild);
    loadGridLogPreviews(rows,wrap).catch(()=>{});
    window.requestAnimationFrame(()=>refreshTaskGridWrap(wrap));
    window.requestAnimationFrame(window.syncTaskGridScrollbars);
  };

  window.setTaskGridFilter=function(key,value){gridState[key]=String(value||"");renderTaskListFull();};
  window.queueTaskGridSearch=function(value){
    window.clearTimeout(taskGridSearchTimer);
    taskGridSearchTimer=window.setTimeout(()=>setTaskGridFilter("search",value),300);
  };
  window.setTaskGridColumnFilter=function(key,value){
    if(!(key in gridState.columns))return;
    gridState.columns[key]=String(value||"");renderTaskListFull();
  };
  /* ---------- Wrap Text: tự bọc chữ theo độ rộng cột, giới hạn số dòng, hiện "Xem toàn bộ" khi bị rút gọn ---------- */
  /** Số đo của ô sửa: số dòng tối đa (biến CSS --tg-wrap-lines), chiều cao dòng, phần đệm và viền. */
  function wrapMetrics(element){
    const style=getComputedStyle(element);
    const px=key=>parseFloat(style[key])||0;
    return {
      lines:parseFloat(style.getPropertyValue("--tg-wrap-lines"))||4,
      lineHeight:parseFloat(style.lineHeight)||px("fontSize")*1.6,
      padTop:px("paddingTop"),padBottom:px("paddingBottom"),
      border:px("borderTopWidth")+px("borderBottomWidth")
    };
  }
  /** Ô sửa cao vừa nội dung; dài hơn N dòng thì dừng đúng N dòng và bỏ đệm dưới (lớp is-clipped) để dòng kế tiếp không lộ nửa chừng. */
  function fitWrapEditor(element,scrollHeight,m){
    const content=scrollHeight-m.padTop-m.padBottom;
    const limit=m.lineHeight*m.lines;
    const truncated=content>limit+1;
    element.classList.toggle("is-clipped",truncated);
    element.style.height=`${Math.ceil(truncated?limit+m.padTop+m.border:scrollHeight+m.border)}px`;
    element.closest(".task-grid-text-cell")?.classList.toggle("is-truncated",truncated);
  }
  function markTruncated(container){
    const text=container.querySelector("div.task-grid-wrap");if(!text)return;
    container.classList.toggle("is-truncated",text.scrollHeight>text.clientHeight+1);
  }
  /** Đo lại toàn bộ ô chữ trong bảng: ghi trước, đọc sau, rồi ghi một lượt để trình duyệt chỉ tính bố cục ít lần. */
  window.refreshTaskGridWrap=function(scope){
    const root=scope||document.getElementById("taskExcelGrid");if(!root)return;
    const editors=[...root.querySelectorAll("textarea.task-grid-wrap")];
    editors.forEach(element=>{element.classList.remove("is-clipped");element.style.height="auto";});
    const measured=editors.map(element=>({element,scrollHeight:element.scrollHeight,metrics:wrapMetrics(element)}));
    measured.forEach(item=>fitWrapEditor(item.element,item.scrollHeight,item.metrics));
    root.querySelectorAll(".task-grid-text-cell").forEach(markTruncated);
  };
  window.autoResizeTaskGridTextarea=function(element){
    if(!element)return;
    element.classList.remove("is-clipped");element.style.height="auto";
    fitWrapEditor(element,element.scrollHeight,wrapMetrics(element));
  };
  let wrapFrame=0;
  function scheduleTaskGridWrap(){
    if(wrapFrame)return;
    wrapFrame=window.requestAnimationFrame(()=>{wrapFrame=0;window.refreshTaskGridWrap();});
  }

  /* ---------- Cửa sổ "Xem toàn bộ": chỉ để đọc, không chuyển sang chế độ sửa ---------- */
  let textViewerReturnFocus=null;
  function ensureTaskTextViewer(){
    let viewer=document.getElementById("taskTextViewer");if(viewer)return viewer;
    document.body.insertAdjacentHTML("beforeend",`<div id="taskTextViewer" class="modal task-text-viewer" role="dialog" aria-modal="true" aria-labelledby="taskTextViewerTitle" aria-describedby="taskTextViewerMeta" onclick="if(event.target===this)closeTaskTextViewer()">
      <section class="task-text-viewer-card">
        <header class="task-text-viewer-head">
          <div><h3 id="taskTextViewerTitle">Nội dung kết luận</h3><span id="taskTextViewerMeta"></span></div>
          <button type="button" class="task-text-viewer-close" onclick="closeTaskTextViewer()" aria-label="Đóng"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
        </header>
        <div id="taskTextViewerBody" class="task-text-viewer-body" tabindex="0"></div>
        <footer class="task-text-viewer-foot">
          <span id="taskTextViewerHint"></span>
          <div><button type="button" class="task-text-viewer-btn" onclick="copyTaskTextViewer(this)">Sao chép</button><button id="taskTextViewerAction" type="button" class="task-text-viewer-btn" hidden>Nhật ký tiến độ</button><button type="button" class="task-text-viewer-btn is-primary" onclick="closeTaskTextViewer()">Đóng</button></div>
        </footer>
      </section>
    </div>`);
    viewer=document.getElementById("taskTextViewer");
    viewer.addEventListener("keydown",event=>{
      if(event.key==="Escape"){event.preventDefault();event.stopPropagation();window.closeTaskTextViewer();return;}
      if(event.key!=="Tab")return;
      const focusable=[...viewer.querySelectorAll("button,[tabindex='0']")].filter(item=>item.offsetParent!==null);
      if(!focusable.length)return;
      const first=focusable[0],last=focusable[focusable.length-1];
      if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}
      else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}
    });
    return viewer;
  }
  window.openTaskTextViewer=function(taskId,field){
    const task=tasks.find(item=>String(item.id)===String(taskId));if(!task)return;
    const viewer=ensureTaskTextViewer();
    const value=field==="doc"?taskDoc(task):taskConclusion(task);
    const note=String(taskValue(task,"redFlagNote","")||"").trim();
    const meta=[field==="doc"?"":taskDoc(task),taskUnit(task),taskDeadline(task)?`Thời hạn ${fmt(taskDeadline(task))}`:""].filter(Boolean).join(" · ");
    document.getElementById("taskTextViewerTitle").textContent=WRAP_FIELD_LABELS[field]||"Nội dung";
    document.getElementById("taskTextViewerMeta").textContent=meta;
    document.getElementById("taskTextViewerBody").innerHTML=`<div class="task-text-viewer-text">${html(value||"—")}</div>${field==="conclusion"&&taskFlagged(task)&&note?`<aside class="task-red-note"><b>Ghi chú cần theo dõi</b><p>${html(note)}</p></aside>`:""}`;
    document.getElementById("taskTextViewerHint").textContent=canEditTaskCell(task,field)?"Chỉ để đọc. Nhấp đúp vào ô trong bảng để sửa.":"Chỉ để đọc.";
    document.getElementById("taskTextViewerAction").hidden=true;
    viewer.classList.remove("is-row-view");viewer.querySelectorAll(".trv-foot-left,.trv-foot-actions").forEach(el=>el.remove());
    viewer.dataset.copyText=value||"";
    textViewerReturnFocus=document.querySelector(`#taskExcelGrid td[data-task-id="${CSS.escape(String(task.id))}"][data-grid-field="${field}"]`)||document.activeElement;
    if(!viewer.classList.contains("open")){viewer.classList.add("open");lockScroll();}
    document.getElementById("taskTextViewerBody").scrollTop=0;
    viewer.querySelector(".task-text-viewer-close").focus({preventScroll:true});
  };
  /** Xem nhanh cả dòng: mọi cột của một nhiệm vụ trong một khung đọc, không cần kéo ngang (rất hữu ích trên điện thoại). */
  window.openTaskRowViewer=function(taskId){
    const task=tasks.find(item=>String(item.id)===String(taskId));if(!task)return;
    const viewer=ensureTaskTextViewer(),foot=viewer.querySelector("footer");
    viewer.querySelector(".ux-copy-task-link")?.remove();
    const directive=typeof taskSource==="function"&&taskSource(task)==="directive";
    const resolutionTask=typeof taskSource==="function"&&taskSource(task)==="resolution";
    const data=directive&&typeof directiveFields==="function"?directiveFields(task):{};
    const doc=taskDoc(task)||"Chưa có số văn bản",conclusion=taskConclusion(task)||"—";
    const deadline=taskDeadline(task),recurring=taskProgress.type(task)==="thuong_xuyen";
    const partners=taskCoUnits(task).map(taskUnitLabel);
    const summary=taskProgressSummary(task);
    const author=String(taskValue(task,"latestProgressAuthor","")||"").split("|||")[0];
    const at=taskValue(task,"latestProgressAt","");
    const note=String(taskValue(task,"redFlagNote","")||"").trim();
    const returned=Number(task.soLanTraLai)||0;
    const final=finalAssessment(task);
    const vnDate=value=>/^\d{4}-\d{2}-\d{2}/.test(value||"")?String(value).slice(0,10).split("-").reverse().join("/"):(value||"");
    const stamp=value=>{const d=new Date(value);return Number.isFinite(+d)?d.toLocaleDateString("vi-VN",{day:"2-digit",month:"2-digit",year:"numeric"})+" "+d.toLocaleTimeString("vi-VN",{hour:"2-digit",minute:"2-digit"}):"";};
    let due="";
    if(!recurring&&deadline&&final!=="Hoàn thành"){
      const days=Math.round((new Date(deadline+"T00:00:00")-new Date(new Date().toDateString()))/864e5);
      due=days<0?`<span class="trv-due is-late">Quá hạn ${-days} ngày</span>`:days===0?'<span class="trv-due is-soon">Đến hạn hôm nay</span>':days<=7?`<span class="trv-due is-soon">Còn ${days} ngày</span>`:`<span class="trv-due">Còn ${days} ngày</span>`;
    }
    const stateTone=final==="Hoàn thành"?"is-done":/Trễ|Không hoàn thành/.test(final)?"is-late":"is-open";
    const field=(label,value,wide="")=>`<div class="trv-field${wide}"><dt>${label}</dt><dd>${value}</dd></div>`;
    document.getElementById("taskTextViewerTitle").textContent=doc;
    document.getElementById("taskTextViewerMeta").innerHTML=`<span class="trv-chip ${directive?"is-directive":"is-conclusion"}">${directive?"Chỉ đạo của Thường trực Đảng ủy":resolutionTask?"Thực hiện Nghị quyết":"Thông báo kết luận"}</span><span class="trv-chip ${stateTone}">${html(final||"Chưa thẩm định")}</span>${directive&&(data.coQuanBanHanh||data.ngayVanBan)?`<span class="trv-sub">${html([data.coQuanBanHanh,vnDate(data.ngayVanBan),data.soDen?"Số đến "+data.soDen:""].filter(Boolean).join(" · "))}</span>`:""}`;
    document.getElementById("taskTextViewerBody").innerHTML=`
      <section class="trv-original-doc"><h4>Văn bản gốc</h4><dl class="trv-grid"><div><dt>Số, ngày văn bản</dt><dd>${html(doc)}${taskSourceDate(task)?` · ${html(fmt(taskSourceDate(task)))}`:""}</dd></div>${directive&&data.trichYeu?`<div><dt>Trích yếu</dt><dd>${html(data.trichYeu)}</dd></div>`:""}${directive&&data.nguoiChiDao?`<div><dt>Người chỉ đạo</dt><dd>${html(typeof directorLabel==="function"?directorLabel(data.nguoiChiDao):data.nguoiChiDao)}</dd></div>`:""}</dl></section>
      ${taskFlagged(task)&&note?`<aside class="task-red-note"><b>Ghi chú cần theo dõi</b><p>${html(note)}</p></aside>`:""}
      <section class="trv-content">
        <h4>${directive?"Ý kiến chỉ đạo":resolutionTask?"Nội dung nhiệm vụ":"Nội dung kết luận"}</h4>
        ${directive?`<p class="trv-trich">${html(data.trichYeu||"—")}</p><p class="trv-by">${html([typeof directorLabel==="function"?directorLabel(data.nguoiChiDao):data.nguoiChiDao,vnDate(data.ngayButPhe)].filter(Boolean).join(" · "))}</p>`:""}
        <div class="trv-text">${html(conclusion)}</div>
      </section>
      <section class="trv-block">
        <h4>Phân công</h4>
        <dl class="trv-grid">
          ${field("Đơn vị chủ trì",html(taskUnit(task)||"Chưa xác định"))}
          ${field("Đơn vị phối hợp",partners.length?partners.map(name=>`<span class="trv-tag">${html(name)}</span>`).join(""):'<span class="is-muted">Không có</span>')}
          ${field("Thời hạn",recurring?"Thường xuyên":deadline?`${html(fmt(deadline))}${due}`:'<span class="is-muted">Chưa có thời hạn</span>')}
          ${field("Loại nhiệm vụ",recurring?"Thường xuyên, thẩm định theo tháng":"Có thời hạn")}
        </dl>
      </section>
      <section class="trv-block">
        <h4>Tiến độ thực hiện</h4>
        <dl class="trv-grid">
          ${field("Tình trạng thực hiện",selfCell(task))}
          ${field("Kết quả thẩm định",recurring?finalCell(task):html(final||"Chưa thẩm định"))}
          ${returned?field("Số lần trả lại",String(returned)):""}
          ${field("Kết quả thực hiện",summary?`<div class="trv-result">${html(summary)}</div><small>${html([author||"Đã có báo cáo",at?stamp(at):""].filter(Boolean).join(" · "))}</small>`:'<span class="is-muted">Chưa có cập nhật</span>'," is-wide")}
        </dl>
      </section>`;
    document.getElementById("taskTextViewerHint").textContent="";
    let extra=foot.querySelector(".trv-foot-left");
    if(!extra){extra=document.createElement("div");extra.className="trv-foot-left";foot.prepend(extra);}
    const linkUrl=new URL(location.pathname,location.origin);linkUrl.hash=uxItemHash("nhiem-vu",taskId);
    extra.innerHTML=`<button type="button" class="trv-ghost" data-trv="link"><svg viewBox="0 0 24 24"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>Sao chép liên kết</button><button type="button" class="trv-ghost" data-trv="copy"><svg viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/></svg>Sao chép nội dung</button>`;
    extra.querySelector('[data-trv="link"]').onclick=async()=>{
      try{await navigator.clipboard.writeText(linkUrl.href);showModuleToast("Đã sao chép liên kết","");}
      catch{taskProgress.dialog("Sao chép liên kết nhiệm vụ",'<label>Liên kết<input class="field" readonly autofocus value="'+html(linkUrl.href)+'"></label>',()=>{},"Đóng");}
    };
    extra.querySelector('[data-trv="copy"]').onclick=event=>copyTaskTextViewer(event.currentTarget);
    let right=foot.querySelector(".trv-foot-actions");
    if(!right){right=document.createElement("div");right.className="trv-foot-actions";foot.append(right);}
    const partnerTask=isUnitUser()&&taskProgress.partner(task),leadTask=isUnitUser()&&!partnerTask&&unitLeadTask(task);
    const canFinish=leadTask&&deadline&&final==="Chưa thẩm định"&&!unitCompletionPending(task)&&!window.ubndPhanCong?.blocksFinish(task);
    const reviewing=completionPending(task);
    const actions=[
      taskProgress.manager()?`<button class="task-text-viewer-btn" type="button" data-trv-run="pause">Tạm dừng</button>`:"",
      leadTask&&taskProgress.type(task)==="co_thoi_han"&&deadline?`<button class="task-text-viewer-btn" type="button" data-trv-run="extend">Đề nghị gia hạn</button>`:"",
      canFinish?`<button class="task-text-viewer-btn" type="button" data-trv-run="finish">Đề nghị kết thúc</button>`:"",
      window.ubndPhanCong?.viewerActions(task)||"",
      `<button class="task-text-viewer-btn${isUnitUser()||reviewing?"":" is-primary"}" type="button" data-trv="log">Nhật ký tiến độ</button>`,
      reviewing?`<button class="task-text-viewer-btn" type="button" data-trv-run="reject">Trả lại</button><button class="task-text-viewer-btn is-primary" type="button" data-trv-run="approve">Công nhận hoàn thành</button>`:"",
      isUnitUser()&&(leadTask||partnerTask)?`<button class="task-text-viewer-btn is-primary" type="button" data-trv-run="report">${partnerTask?(window.ubndPhanCong?.isAssigned(task)?"Báo cáo phần việc":"Gửi ý kiến"):"Báo cáo"}</button>`:""
    ].join("");
    right.innerHTML=actions;
    right.querySelector('[data-trv="log"]').onclick=()=>{window.closeTaskTextViewer();window.openTaskLogModal(task.id);};
    const runs={pause:()=>pauseProgressTask(task.id),extend:()=>openTaskExtension(task.id),finish:()=>openTaskLogModal(task.id,null,{state:"de_nghi_ket_thuc"}),
      report:()=>openTaskLogModal(task.id,null,true),approve:()=>reviewTaskCompletion(task.id,"approved"),reject:()=>reviewTaskCompletion(task.id,"rejected")};
    right.querySelectorAll("[data-trv-run]").forEach(button=>{button.onclick=()=>{window.closeTaskTextViewer();runs[button.dataset.trvRun]();};});
    document.querySelectorAll("#taskExcelGrid tr.is-detail-row").forEach(row=>row.classList.remove("is-detail-row"));
    document.querySelector(`#taskExcelGrid td[data-task-id="${CSS.escape(String(task.id))}"]`)?.closest("tr")?.classList.add("is-detail-row");
    viewer.classList.add("is-row-view");
    viewer.dataset.copyText=[doc,directive?`Trích yếu: ${data.trichYeu||"—"}`:"",conclusion,`Đơn vị chủ trì: ${taskUnit(task)||"—"}`,partners.length?`Đơn vị phối hợp: ${partners.join(", ")}`:"",`Thời hạn: ${recurring?"Thường xuyên":deadline?fmt(deadline):"—"}`,`Kết quả: ${summary||"—"}`,`Kết quả thẩm định: ${final||"—"}`].filter(Boolean).join("\n");
    textViewerReturnFocus=document.querySelector(`#taskExcelGrid td[data-task-id="${CSS.escape(String(task.id))}"][data-grid-field="stt"]`)||document.activeElement;
    if(!viewer.classList.contains("open")){viewer.classList.add("open");lockScroll();}
    document.getElementById("taskTextViewerBody").scrollTop=0;
    viewer.querySelector(".task-text-viewer-close").focus({preventScroll:true});
  };
  window.closeTaskTextViewer=function(){
    const viewer=document.getElementById("taskTextViewer");
    if(!viewer||!viewer.classList.contains("open"))return;
    viewer.classList.remove("open");unlockScroll();
    document.querySelectorAll("#taskExcelGrid tr.is-detail-row").forEach(row=>row.classList.remove("is-detail-row"));
    const target=textViewerReturnFocus;textViewerReturnFocus=null;
    if(target&&document.contains(target)){
      if(target.matches?.("td[data-grid-field]"))selectTaskGridCell(target,false);
      target.focus({preventScroll:true});
    }
  };
  window.copyTaskTextViewer=async function(button){
    const text=document.getElementById("taskTextViewer")?.dataset.copyText||"";
    try{await navigator.clipboard.writeText(text);button.textContent="Đã sao chép";setTimeout(()=>{button.textContent="Sao chép";},1600);}
    catch(error){showModuleToast("Chưa sao chép được","Đề nghị chọn nội dung rồi nhấn Ctrl+C.");}
  };
  window.updateTaskGridSearchUi=function(visible){
    const count=document.getElementById("taskGridSearchCount");
    const clear=document.getElementById("taskGridSearchClear");
    const filtered=Boolean(gridState.search||gridState.month||gridState.assessment||Object.values(gridState.columns).some(Boolean));
    if(count)count.textContent=visible+" "+(filtered?"kết quả phù hợp":"nhiệm vụ");
    const csv=document.querySelector(".task-view-export");
    if(csv)csv.textContent="Xuất CSV ("+visible+" dòng)";
    if(clear)clear.hidden=!filtered;
  };
  window.clearTaskGridSearch=function(){
    window.clearTimeout(taskGridSearchTimer);
    gridState.search="";

    const input=document.getElementById("taskCenterSearch");
    if(input){input.value="";input.focus();}
    renderTaskListFull();
  };
  /* ---------- Tùy chọn hiển thị: chiều cao dòng, cỡ chữ, chế độ tập trung (lưu riêng trên trình duyệt) ---------- */
  const VIEW_STORE_KEY="ubkt.taskGrid.view.v1";
  const DENSITIES=["compact","comfortable","spacious"];
  function loadViewPrefs(){
    try{const saved=JSON.parse(window.localStorage.getItem(VIEW_STORE_KEY)||"null")||{};return {density:DENSITIES.includes(saved.density)?saved.density:"comfortable",largeText:saved.largeText===true,focus:saved.focus===true};}
    catch(error){return {density:"comfortable",largeText:false,focus:false};}
  }
  function saveViewPrefs(){
    try{window.localStorage.setItem(VIEW_STORE_KEY,JSON.stringify({density:gridState.density,largeText:gridState.largeText,focus:gridState.focus}));}catch(error){/* trình duyệt chặn bộ nhớ: chỉ áp dụng trong phiên */}
  }
  Object.assign(gridState,loadViewPrefs());
  /** Cột ẩn ở chế độ tập trung: đơn vị bỏ cột Đơn vị (luôn là đơn vị mình); các vai trò khác giữ Số VB, Nội dung, Kết quả, Đánh giá VPĐU. */
  function hiddenGridColumns(){
    if(!gridState.focus)return [];
    return isUnitUser()?[3]:[3,4,6];
  }
  function visibleGridColumns(){const hidden=hiddenGridColumns();return GRID_FIELDS.map((field,index)=>index).filter(index=>!hidden.includes(index));}
  function applyTaskGridViewClasses(){
    const workspace=document.querySelector(".task-grid-workspace");if(!workspace)return;
    workspace.classList.toggle("is-compact",gridState.density==="compact");
    workspace.classList.toggle("is-spacious",gridState.density==="spacious");
    workspace.classList.toggle("is-large-text",gridState.largeText);
    workspace.classList.toggle("is-focus",gridState.focus);
    const panel=document.getElementById("taskGridViewPanel");if(!panel)return;
    panel.querySelectorAll('input[name="taskGridDensity"]').forEach(input=>{input.checked=input.value===gridState.density;});
    panel.querySelectorAll('input[name="taskGridTextSize"]').forEach(input=>{input.checked=(input.value==="large")===gridState.largeText;});
    const focus=document.getElementById("taskGridFocusToggle");if(focus)focus.checked=gridState.focus;
    const hint=document.getElementById("taskGridFocusHint");if(hint)hint.textContent=isUnitUser()?"Ẩn cột Đơn vị thực hiện":"Ẩn cột Đơn vị, Thời gian, Tự đánh giá";
    const label=document.getElementById("taskGridViewSummary");
    if(label){const changed=gridState.density!=="comfortable"||gridState.largeText||gridState.focus;label.hidden=!changed;}
  }
  window.setTaskGridView=function(key,value){
    if(key==="density"&&DENSITIES.includes(value))gridState.density=value;
    if(key==="largeText")gridState.largeText=!!value;
    if(key==="focus"){
      gridState.focus=!!value;
      // bộ lọc của cột vừa bị ẩn không còn nhìn thấy được, nên bỏ để tránh lọc "ngầm"
      if(gridState.focus){const keys=["flag","doc","content","unit","deadline","result","self","final"];hiddenGridColumns().forEach(index=>{gridState.columns[keys[index]]="";});}
    }
    saveViewPrefs();renderTaskListFull();
  };
  /** Giữ tương thích với lời gọi cũ: chuyển qua lại Gọn ↔ Tiêu chuẩn. */
  window.toggleTaskGridDensity=function(){window.setTaskGridView("density",gridState.density==="compact"?"comfortable":"compact");};
  window.toggleTaskGridViewPanel=function(force){
    const panel=document.getElementById("taskGridViewPanel");const button=document.getElementById("taskGridViewButton");if(!panel||!button)return;
    const open=typeof force==="boolean"?force:panel.hidden;
    panel.hidden=!open;button.setAttribute("aria-expanded",String(open));
    if(open){
      // Điện thoại: thả bảng tùy chọn ngay dưới nút, rộng gần hết màn hình (không đè thanh tab đơn vị và thông báo ở đáy)
      panel.style.top=window.innerWidth<=640?`${Math.round(button.getBoundingClientRect().bottom+6)}px`:"";
      applyTaskGridViewClasses();panel.querySelector("input:checked,input")?.focus({preventScroll:true});
    }
  };
  document.addEventListener("click",event=>{
    const panel=document.getElementById("taskGridViewPanel");
    if(panel&&!panel.hidden&&!event.target.closest?.(".task-view-menu"))window.toggleTaskGridViewPanel(false);
  });
  window.addEventListener("scroll",()=>{const panel=document.getElementById("taskGridViewPanel");if(panel&&!panel.hidden&&window.innerWidth<=640)window.toggleTaskGridViewPanel(false);},{passive:true});
  document.addEventListener("keydown",event=>{
    const panel=document.getElementById("taskGridViewPanel");
    if(event.key==="Escape"&&panel&&!panel.hidden){event.preventDefault();window.toggleTaskGridViewPanel(false);document.getElementById("taskGridViewButton")?.focus();}
  });
  function setTaskGridSyncState(state,label){
    const element=document.getElementById("taskGridSyncState");if(!element)return;
    element.dataset.state=state;element.textContent=label;
  }
  window.refreshTaskGridData=async function(button){
    if(button?.disabled)return;
    const original=button?.innerHTML;if(button){button.disabled=true;button.classList.add("is-loading");}
    setTaskGridSyncState("syncing","Đang đồng bộ dữ liệu...");
    try{
      const loaded=await loadFromDatabase();
      if(!loaded)throw new Error("Chưa kết nối được cơ sở dữ liệu");
      invalidateProgressLedger();resetGridLogPreviews();renderTaskListFull();
      setTaskGridSyncState("ready",`Đã đồng bộ lúc ${new Intl.DateTimeFormat("vi-VN",{hour:"2-digit",minute:"2-digit"}).format(new Date())}`);
      showModuleToast("Đã làm mới bảng nhiệm vụ","Dữ liệu mới nhất từ hệ thống đã được tải và Tổng quan vẫn liên kết theo thẩm định của Văn phòng Đảng ủy.");
    }catch(error){setTaskGridSyncState("error","Đồng bộ chưa thành công");showModuleToast("Chưa làm mới được dữ liệu",error.message||"Vui lòng thử lại.");}
    finally{if(button){button.disabled=false;button.classList.remove("is-loading");button.innerHTML=original;}}
  };
  function highlightSelectionHeaders(cell){
    const grid=document.getElementById("taskExcelGrid");if(!grid)return;
    grid.querySelectorAll(".task-grid-letter-row th.is-active-col").forEach(item=>item.classList.remove("is-active-col"));
    grid.querySelectorAll("tbody tr.is-active-row").forEach(item=>item.classList.remove("is-active-row"));
    if(!cell)return;
    const col=Number(cell.dataset.gridCol)||0;
    grid.querySelector(`.task-grid-letter-row th[data-letter-col="${col}"]`)?.classList.add("is-active-col");
    cell.parentElement?.classList.add("is-active-row");
  }
  function clearTaskGridSelectionUi(){
    highlightSelectionHeaders(null);
  }
  function restoreTaskGridSelection(fallbackTask,fallbackRow){
    let selection=gridState.selection;
    let cell=selection&&visibleGridColumns().includes(GRID_FIELDS.indexOf(selection.field))?document.querySelector(`#taskExcelGrid td[data-task-id="${CSS.escape(String(selection.taskId))}"][data-grid-field="${selection.field}"]`):null;
    if(!cell&&fallbackTask){selection={taskId:String(fallbackTask.id),field:"doc",row:fallbackRow,col:1};gridState.selection=selection;cell=document.querySelector(`#taskExcelGrid td[data-task-id="${CSS.escape(String(fallbackTask.id))}"][data-grid-field="doc"]`);}
    if(cell)selectTaskGridCell(cell,false);else clearTaskGridSelectionUi();
  }
  function selectTaskGridCell(cell,scroll=true){
    if(!cell)return;
    document.querySelectorAll("#taskExcelGrid td.is-selected-cell").forEach(item=>item.classList.remove("is-selected-cell"));cell.classList.add("is-selected-cell");
    highlightSelectionHeaders(cell);
    const task=tasks.find(item=>String(item.id)===String(cell.dataset.taskId));if(!task)return;
    const field=cell.dataset.gridField;const row=Number(cell.dataset.gridRow)||2;const col=Number(cell.dataset.gridCol)||0;
    gridState.selection={taskId:String(task.id),field,row,col};
    if(scroll)ensureCellVisible(cell);
  }
  /** Cuộn để ô đang chọn không bị che bởi các cột cố định hoặc hàng tiêu đề dính trên. */
  function ensureCellVisible(cell){
    const grid=document.getElementById("taskExcelGrid");const table=cell.closest("table");
    if(!grid||!table){cell.scrollIntoView({block:"nearest",inline:"nearest"});return;}
    const col=Number(cell.dataset.gridCol)||0;
    if(col>=gridState.frozen){
      const frozenWidth=viewWidths().slice(0,gridState.frozen).reduce((sum,value)=>sum+value,0);
      const left=cell.offsetLeft;const right=left+cell.offsetWidth;
      if(left<grid.scrollLeft+frozenWidth)grid.scrollLeft=Math.max(0,left-frozenWidth);
      else if(right>grid.scrollLeft+grid.clientWidth)grid.scrollLeft=right-grid.clientWidth;
    }
    const headerHeight=table.tHead?.offsetHeight||0;
    const top=table.offsetTop+cell.offsetTop;const bottom=top+cell.offsetHeight;
    if(top<grid.scrollTop+headerHeight)grid.scrollTop=Math.max(0,top-headerHeight);
    else if(bottom>grid.scrollTop+grid.clientHeight)grid.scrollTop=Math.min(top-headerHeight,bottom-grid.clientHeight);
    cell.scrollIntoView({block:"nearest",inline:"nearest"});
  }
  /* ---------- [Univer] Thao tác bảng tính bằng bàn phím và chuột ---------- */
  function gridCellAt(row,col){
    return document.querySelector(`#taskExcelGrid td[data-grid-row="${row}"][data-grid-col="${col}"]`);
  }
  function pageRowBounds(){
    const rows=[...document.querySelectorAll("#taskExcelGrid tbody tr[data-task-row]")].map(item=>Number(item.dataset.taskRow));
    return rows.length?{first:Math.min(...rows),last:Math.max(...rows)}:null;
  }
  function focusGridCell(cell){
    if(!cell)return false;
    selectTaskGridCell(cell,true);
    cell.focus({preventScroll:true});
    return true;
  }
  /** Mở ô để sửa (Enter / F2 / nhấn đúp). Ô chỉ đọc thì không làm gì. */
  function enterTaskGridCell(cell){
    if(!cell)return;
    const field=cell.dataset.gridField;
    if(field==="result"){openTaskLogModal(cell.dataset.taskId);return;}
    if(field==="stt"){if(canFlagTask())openTaskRedFlagModal(cell.dataset.taskId);return;}
    const control=cell.querySelector("input.task-grid-cell-input,textarea.task-grid-cell-textarea,select.task-grid-cell-select");
    // Ô chữ chỉ đọc (tài khoản đơn vị): Enter / nhấp đúp mở cửa sổ đọc toàn văn
    if(!control){if(["doc","conclusion"].includes(field))window.openTaskTextViewer(cell.dataset.taskId,field);return;}
    control.focus({preventScroll:true});
    if(control.tagName==="SELECT"){try{control.showPicker?.();}catch(error){/* trình duyệt không hỗ trợ mở sẵn danh sách */}return;}
    const end=control.value.length;
    try{control.setSelectionRange(end,end);}catch(error){/* ô ngày không hỗ trợ đặt con trỏ */}
  }
  /** Esc khi đang sửa: trả lại giá trị cũ rồi quay về chế độ chọn ô (không lưu gì). */
  function cancelCellEdit(control){
    if(control.tagName==="SELECT"){
      const index=[...control.options].findIndex(option=>option.defaultSelected);
      if(index>=0)control.selectedIndex=index;
    }else{
      control.value=control.defaultValue;
    }
    const cell=control.closest("td[data-grid-field]");
    control.blur();
    if(cell){selectTaskGridCell(cell,false);cell.focus({preventScroll:true});}
  }
  async function copySelectedCell(){
    const selection=gridState.selection;if(!selection)return;
    const task=tasks.find(item=>String(item.id)===String(selection.taskId));if(!task)return;
    const value=gridCellValue(task,selection.field,selection.row);
    try{
      await navigator.clipboard.writeText(value);
      showModuleToast("Đã sao chép ô",`${GRID_LETTERS[selection.col]||""}${selection.row}: ${value.length>80?`${value.slice(0,80)}…`:value||"(trống)"}`);
    }catch(error){
      showModuleToast("Chưa sao chép được","Đề nghị chọn nội dung rồi nhấn Ctrl+C.");
    }
  }
  function handleGridKey(event){
    const page=document.getElementById("page-tasks");
    if(!page||page.classList.contains("hidden"))return;
    if(document.querySelector(".modal.open"))return;
    const target=event.target;
    // Đang sửa trong ô: Esc hủy, Enter (ô một dòng) lưu và xuống dòng dưới
    const control=target.closest?.("#taskExcelGrid td[data-grid-field] input,#taskExcelGrid td[data-grid-field] textarea,#taskExcelGrid td[data-grid-field] select");
    if(control){
      if(event.key==="Escape"){event.preventDefault();cancelCellEdit(control);return;}
      // Số văn bản là ô một dòng về ý nghĩa (chỉ bọc chữ khi hiển thị) nên Enter lưu như ô nhập thường
      if(event.key==="Enter"&&(control.tagName==="INPUT"||control.classList.contains("task-grid-doc-editor"))&&!event.isComposing){
        event.preventDefault();
        const cell=control.closest("td[data-grid-field]");
        const below=cell?gridCellAt(Number(cell.dataset.gridRow)+1,Number(cell.dataset.gridCol)):null;
        control.blur();
        if(below)focusGridCell(below);else if(cell){selectTaskGridCell(cell,false);cell.focus({preventScroll:true});}
      }
      return;
    }
    if(target.closest?.("input,textarea,select,button,[contenteditable='true'],summary,a"))return;
    if(!gridState.selection)return;
    // Chỉ nhận phím khi tiêu điểm đang ở trong bảng (hoặc chưa ở đâu cả), tránh chiếm phím của phần khác trên trang
    const inGrid=!!target.closest?.("#taskExcelGrid");
    if(!inGrid&&target!==document.body&&target!==document.documentElement)return;
    const cols=visibleGridColumns();const firstCol=cols[0],lastCol=cols[cols.length-1];
    const stepCol=(from,dir)=>{const index=cols.indexOf(from);return cols[Math.min(cols.length-1,Math.max(0,(index<0?0:index)+dir))];};
    let {row,col}=gridState.selection;
    const bounds=pageRowBounds();if(!bounds)return;
    const key=event.key;
    const ctrl=event.ctrlKey||event.metaKey;
    if(ctrl&&String(key).toLowerCase()==="c"){
      if(String(window.getSelection?.()||"").trim())return; // đang bôi đen chữ: để trình duyệt sao chép như thường
      event.preventDefault();copySelectedCell();return;
    }
    if(["Tab","Home","End","PageUp","PageDown"].includes(key)&&!inGrid)return;
    if(key==="Enter"||key==="F2"){event.preventDefault();enterTaskGridCell(gridCellAt(row,col));return;}
    if(key==="PageUp"||key==="PageDown"){
      event.preventDefault();
      focusGridCell(gridCellAt(Math.max(bounds.first,Math.min(bounds.last,row+(key==="PageUp"?-12:12))),col));
      return;
    }
    if(key==="Home"){event.preventDefault();focusGridCell(gridCellAt(ctrl?bounds.first:row,firstCol));return;}
    if(key==="End"){event.preventDefault();focusGridCell(gridCellAt(ctrl?bounds.last:row,lastCol));return;}
    if(key==="Tab"){
      if(event.shiftKey){if(col>firstCol)col=stepCol(col,-1);else if(row>bounds.first){row-=1;col=lastCol;}else return;}
      else{if(col<lastCol)col=stepCol(col,1);else if(row<bounds.last){row+=1;col=firstCol;}else return;}
      event.preventDefault();focusGridCell(gridCellAt(row,col));return;
    }
    if(!["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(key))return;
    event.preventDefault();
    if(key==="ArrowLeft")col=ctrl?firstCol:stepCol(col,-1);
    if(key==="ArrowRight")col=ctrl?lastCol:stepCol(col,1);
    if(key==="ArrowUp"){
      if(ctrl)row=bounds.first;
      else row-=1;
    }
    if(key==="ArrowDown"){
      if(ctrl)row=bounds.last;
      else row+=1;
    }
    focusGridCell(gridCellAt(row,col));
  }
  /** Kéo mép chữ cột (A, B, C...) để đổi độ rộng; nhấn đúp để trả về mặc định. */
  function installColumnResize(wrap){
    let drag=null;
    wrap.addEventListener("pointerdown",event=>{
      const handle=event.target.closest(".task-grid-col-resizer");if(!handle)return;
      event.preventDefault();
      const index=Number(handle.dataset.resizeCol);
      gridState.widths=viewWidths().map(clampColumnWidth);drag={index,startX:event.clientX,startWidth:gridState.widths[index],handle};
      handle.setPointerCapture?.(event.pointerId);
      handle.classList.add("is-dragging");document.body.classList.add("task-grid-resizing");
    });
    wrap.addEventListener("pointermove",event=>{
      if(!drag)return;
      gridState.widths[drag.index]=clampColumnWidth(drag.startWidth+(event.clientX-drag.startX),drag.index);
      applyColumnWidths();scheduleTaskGridWrap();
    });
    const finish=()=>{
      if(!drag)return;
      drag.handle.classList.remove("is-dragging");document.body.classList.remove("task-grid-resizing");
      drag=null;saveColumnWidths(gridState.widths);window.refreshTaskGridWrap();window.syncTaskGridScrollbars();
    };
    wrap.addEventListener("pointerup",finish);
    wrap.addEventListener("pointercancel",finish);
    wrap.addEventListener("dblclick",event=>{
      const handle=event.target.closest(".task-grid-col-resizer");
      if(handle){
        const index=Number(handle.dataset.resizeCol);
        gridState.widths[index]=GRID_DEFAULT_WIDTHS[index];
        applyColumnWidths();saveColumnWidths(gridState.widths);window.refreshTaskGridWrap();window.syncTaskGridScrollbars();
        return;
      }
      const cell=event.target.closest("td[data-grid-field]");
      if(cell&&!event.target.closest("input,textarea,select,button,a")){selectTaskGridCell(cell,false);enterTaskGridCell(cell);}
    });
  }
  function installTaskSheetInteractions(){
    const wrap=document.getElementById("taskExcelGrid");
    if(!wrap||wrap.dataset.sheetInteractionsReady)return;
    wrap.dataset.sheetInteractionsReady="1";
    wrap.addEventListener("click",event=>{
      const cell=event.target.closest("td[data-grid-field]");
      if(!cell)return;
      selectTaskGridCell(cell,false);
      // Bấm vào vùng trống của ô: đặt tiêu điểm vào ô để dùng ngay phím mũi tên
      if(event.target.closest("input,textarea,select,button,a,summary,details,label"))return;
      cell.focus({preventScroll:true});
      // Ô không được sửa: bấm để mở khung chi tiết nhiệm vụ bên phải
      const task=tasks.find(item=>String(item.id)===String(cell.dataset.taskId));
      const field=cell.dataset.gridField;
      if(!task||String(window.getSelection?.()||"").trim())return;
      if(field!=="stt"&&canEditTaskCell(task,field==="final"?"vpduAssessment":field))return;
      window.openTaskRowViewer(task.id);
    });
    installColumnResize(wrap);
    document.addEventListener("keydown",handleGridKey);
    window.addEventListener("resize",scheduleTaskGridWrap,{passive:true});
    const fitGrid=document.getElementById("taskExcelGrid");
    if(fitGrid&&window.ResizeObserver&&!fitGrid.dataset.fitObserved){
      fitGrid.dataset.fitObserved="1";let fitWidth=0;
      new ResizeObserver(()=>{const w=fitGrid.clientWidth;if(w&&w!==fitWidth){fitWidth=w;applyColumnWidths();scheduleTaskGridWrap();}}).observe(fitGrid);
    }
    installTaskGridDock();
  }

  /* ---------- [Univer] Thanh cuộn ngang + tab đơn vị luôn dính đáy màn hình ---------- */
  let dockFrame=0;
  function scheduleTaskGridDock(){
    if(dockFrame)return;
    dockFrame=window.requestAnimationFrame(()=>{dockFrame=0;updateTaskGridDock();paintHorizontalScrollbar();});
  }
  function updateTaskGridDock(){
    const grid=document.getElementById("taskExcelGrid");
    const dock=document.getElementById("taskGridDock");
    const spacer=document.getElementById("taskGridDockSpacer");
    const page=document.getElementById("page-tasks");
    if(!grid||!dock||!spacer)return;
    const floating=dock.classList.contains("is-floating");
    const release=()=>{
      if(!floating)return;
      dock.classList.remove("is-floating");dock.style.left="";dock.style.width="";spacer.style.height="0px";
    };
    if(!page||page.classList.contains("hidden")||!grid.offsetParent){release();return;}
    const viewport=window.innerHeight||document.documentElement.clientHeight;
    const dockHeight=dock.offsetHeight;
    const gridRect=grid.getBoundingClientRect();
    // Vị trí "tự nhiên" của khối đáy: khi đang ghim thì đo theo khoảng giữ chỗ
    const naturalTop=(floating?spacer:dock).getBoundingClientRect().top;
    // Chỉ ghim khi bảng đã lộ đủ vài dòng (≥160px), tránh rối mắt lúc bảng mới ló lên ở mép dưới
    const gridVisible=gridRect.top<viewport-dockHeight-160&&gridRect.bottom>dockHeight+48;
    const shouldFloat=gridVisible&&naturalTop+dockHeight>viewport+1;
    if(!shouldFloat){release();return;}
    spacer.style.height=`${dockHeight}px`;
    dock.classList.add("is-floating");
    dock.style.left=`${Math.round(gridRect.left)}px`;
    dock.style.width=`${Math.round(gridRect.width)}px`;
  }
  function installTaskGridDock(){
    const grid=document.getElementById("taskExcelGrid");if(!grid||grid.dataset.dockReady)return;
    grid.dataset.dockReady="1";
    // Trang cuộn bằng thân trang (body) nên lắng nghe ở pha "capture" để bắt mọi vùng cuộn
    document.addEventListener("scroll",scheduleTaskGridDock,{capture:true,passive:true});
    window.addEventListener("resize",scheduleTaskGridDock,{passive:true});
    if("ResizeObserver" in window)new ResizeObserver(scheduleTaskGridDock).observe(grid);
  }
  window.updateTaskGridDock=scheduleTaskGridDock;

  /* ---------- [Univer] Tab đơn vị: tự cuộn tới tab đang chọn ---------- */
  /** Nút ‹ › trước dãy tab đơn vị (thay thanh cuộn có sẵn của trình duyệt dưới các tab). */
  function paintSheetTabNav(){
    const tabs=document.getElementById("taskSheetTabs");const nav=document.getElementById("taskSheetNav");
    if(!tabs||!nav)return;
    const overflow=!tabs.hidden&&tabs.scrollWidth>tabs.clientWidth+2;
    nav.hidden=!overflow;
    if(!overflow)return;
    nav.querySelector('[data-tabs-step="-1"]').disabled=tabs.scrollLeft<=0;
    nav.querySelector('[data-tabs-step="1"]').disabled=tabs.scrollLeft>=tabs.scrollWidth-tabs.clientWidth-1;
  }
  function installSheetTabNav(){
    const tabs=document.getElementById("taskSheetTabs");const nav=document.getElementById("taskSheetNav");
    if(!tabs||!nav||nav.dataset.ready)return;
    nav.dataset.ready="1";
    tabs.addEventListener("scroll",paintSheetTabNav,{passive:true});
    nav.querySelectorAll("button").forEach(button=>button.addEventListener("click",()=>{
      tabs.scrollBy({left:Number(button.dataset.tabsStep)*Math.max(160,tabs.clientWidth*.7),behavior:window.uiMotion?.scrollBehavior()||"smooth"});
    }));
    window.addEventListener("resize",paintSheetTabNav,{passive:true});
  }
  function revealActiveSheetTab(){
    installSheetTabNav();
    const tabs=document.getElementById("taskSheetTabs");const active=tabs?.querySelector(".task-sheet-tab.is-active");
    if(tabs&&active){
      const left=active.offsetLeft;const right=left+active.offsetWidth;
      if(left<tabs.scrollLeft)tabs.scrollLeft=Math.max(0,left-8);
      else if(right>tabs.scrollLeft+tabs.clientWidth)tabs.scrollLeft=right-tabs.clientWidth+8;
    }
    paintSheetTabNav();
  }
  /* ---------- Thanh cuộn ngang tự vẽ: luôn hiện, kéo chuột được ----------
     Trước đây dùng thanh cuộn có sẵn của trình duyệt: trên máy Mac nó tự ẩn (chỉ còn dải xám),
     và khi lướt trackpad thì hiện 2 lằn (thanh của bảng + thanh ở đáy). Nay bảng ẩn thanh ngang
     của trình duyệt, chỉ còn 1 thanh tự vẽ này. */
  const HSCROLL_MIN_THUMB=48;
  function hscrollParts(){
    const grid=document.getElementById("taskExcelGrid");
    const bar=document.getElementById("taskGridBottomScrollbar");
    return {grid,bar,track:bar?.querySelector(".task-hscroll-track"),thumb:bar?.querySelector(".task-hscroll-thumb")};
  }
  function hscrollMetrics(grid,track){
    const maxScroll=Math.max(0,grid.scrollWidth-grid.clientWidth);
    const trackWidth=track.clientWidth;
    const thumbWidth=maxScroll?Math.max(HSCROLL_MIN_THUMB,Math.round(trackWidth*grid.clientWidth/grid.scrollWidth)):trackWidth;
    return {maxScroll,trackWidth,thumbWidth,room:Math.max(0,trackWidth-thumbWidth)};
  }
  function paintHorizontalScrollbar(){
    const {grid,bar,track,thumb}=hscrollParts();
    if(!grid||!bar||!track||!thumb)return;
    const overflow=grid.scrollWidth>grid.clientWidth+2;
    bar.hidden=!overflow;
    if(!overflow)return;
    const m=hscrollMetrics(grid,track);
    const ratio=m.maxScroll?grid.scrollLeft/m.maxScroll:0;
    thumb.style.width=`${m.thumbWidth}px`;
    thumb.style.transform=`translateX(${Math.round(ratio*m.room)}px)`;
    bar.setAttribute("aria-valuenow",String(Math.round(ratio*100)));
    bar.querySelector('[data-step="-1"]').disabled=grid.scrollLeft<=0;
    bar.querySelector('[data-step="1"]').disabled=grid.scrollLeft>=m.maxScroll-1;
  }
  function installHorizontalScrollbar(){
    const {grid,bar,track,thumb}=hscrollParts();
    if(!grid||!bar||!track||!thumb||bar.dataset.ready)return;
    bar.dataset.ready="1";
    grid.addEventListener("scroll",paintHorizontalScrollbar,{passive:true});
    // Kéo tay kéo
    let drag=null;
    thumb.addEventListener("pointerdown",event=>{
      event.preventDefault();event.stopPropagation();
      drag={startX:event.clientX,startLeft:grid.scrollLeft,m:hscrollMetrics(grid,track)};
      thumb.setPointerCapture?.(event.pointerId);bar.classList.add("is-dragging");
    });
    thumb.addEventListener("pointermove",event=>{
      if(!drag||!drag.m.room)return;
      grid.scrollLeft=drag.startLeft+(event.clientX-drag.startX)*drag.m.maxScroll/drag.m.room;
    });
    const stop=()=>{drag=null;bar.classList.remove("is-dragging");};
    thumb.addEventListener("pointerup",stop);thumb.addEventListener("pointercancel",stop);
    // Bấm vào rãnh: nhảy tới vị trí bấm (tâm tay kéo đặt tại chỗ bấm)
    track.addEventListener("pointerdown",event=>{
      if(event.target===thumb)return;
      const m=hscrollMetrics(grid,track);if(!m.room)return;
      const x=event.clientX-track.getBoundingClientRect().left-m.thumbWidth/2;
      grid.scrollTo({left:Math.max(0,Math.min(m.room,x))/m.room*m.maxScroll,behavior:window.uiMotion?.scrollBehavior()||"smooth"});
    });
    // Nút ‹ ›: cuộn một khoảng bằng 60% bề ngang đang nhìn thấy
    bar.querySelectorAll(".task-hscroll-step").forEach(button=>button.addEventListener("click",()=>{
      grid.scrollBy({left:Number(button.dataset.step)*Math.max(160,grid.clientWidth*.6),behavior:window.uiMotion?.scrollBehavior()||"smooth"});
    }));
    // Lăn chuột khi trỏ đang ở trên thanh: cuộn ngang
    bar.addEventListener("wheel",event=>{
      const delta=Math.abs(event.deltaX)>Math.abs(event.deltaY)?event.deltaX:event.deltaY;
      if(!delta)return;
      event.preventDefault();grid.scrollLeft+=delta;
    },{passive:false});
    // Bàn phím khi thanh đang được chọn
    bar.addEventListener("keydown",event=>{
      const page=grid.clientWidth*.9;
      const moves={ArrowLeft:-80,ArrowRight:80,PageUp:-page,PageDown:page};
      if(event.key==="Home"){event.preventDefault();grid.scrollLeft=0;return;}
      if(event.key==="End"){event.preventDefault();grid.scrollLeft=grid.scrollWidth;return;}
      if(moves[event.key]===undefined)return;
      event.preventDefault();grid.scrollLeft+=moves[event.key];
    });
  }
  window.syncTaskGridScrollbars=function(){
    installHorizontalScrollbar();
    paintHorizontalScrollbar();
    scheduleTaskGridDock();
  };
  window.resetTaskGridFilters=function(){
    Object.assign(gridState,{search:"",month:"",assessment:"",type:"",assignment:"",sheet:"all",unitFilter:""});
    Object.keys(gridState.columns).forEach(key=>gridState.columns[key]="");
    ["taskCenterSearch","taskGridMonthFilter","taskGridAssessmentFilter","taskGridTypeFilter","taskGridRoleFilter"].forEach(id=>{const element=document.getElementById(id);if(element)element.value="";});
    renderTaskListFull();
    document.getElementById("taskCenterSearch")?.focus();
  };
  /** Mở Tab Nhiệm vụ với bộ lọc có sẵn. options: {assessment, sheet, taskId}. Các bộ lọc khác được xóa để kết quả khớp số liệu trên Dashboard. */
  window.openTaskGridView=function(options={}){
    if(ledgerYearFromHash())switchProgressLedger(false);
    if(options.source&&["conclusion","directive","resolution","all"].includes(options.source)){gridState.source=options.source;window.currentTaskSource=options.source;try{window.localStorage.setItem(sourceStoreKey(),options.source);}catch{}}
    Object.assign(gridState,{search:"",month:"",type:options.type||"",assignment:"",assessment:String(options.assessment||""),sheet:String(options.sheet||"all"),selection:null,unitFilter:""});
    Object.keys(gridState.columns).forEach(key=>gridState.columns[key]="");
    gridState.columns.unit=options.role||"";
    const search=document.getElementById("taskCenterSearch");if(search)search.value="";
    if(options.taskId!=null){
      const taskId=String(options.taskId);
      const index=filteredGridRows().findIndex(task=>String(task.id)===taskId);
      if(index>=0){
        gridState.selection={taskId,field:"doc",row:index+2,col:1};
      }
    }
    switchPage("tasks");
    window.scrollTo?.({top:0,behavior:"auto"});
  };
  window.taskGridRowNumber=id=>activeTasks().sort(compareTaskGridRows).findIndex(task=>String(task.id)===String(id))+1;
  window.highlightTaskGridRow=id=>{
    const selector=`[data-task-row]:has(td[data-task-id="${CSS.escape(String(id))}"])`;
    openTaskGridView({taskId:id});
    const row=document.querySelector(selector);
    if(!row)return;
    document.querySelectorAll(".task-duplicate-target").forEach(node=>node.classList.remove("task-duplicate-target"));
    row.classList.add("task-duplicate-target");
    row.scrollIntoView({block:"center",inline:"nearest"});
  };
  window.setTaskGridSheet=function(unit){gridState.sheet=unit||"all";gridState.columns.unit=unit==="all"?"":"both";renderTaskListFull();};
  window.setTaskGridSource=function(source){gridState.source=["conclusion","directive","resolution","all"].includes(source)?source:"conclusion";gridState.unitFilter="";window.currentTaskSource=gridState.source;try{window.localStorage.setItem(sourceStoreKey(),gridState.source);}catch{};renderTaskListFull();};
  window.renderTaskSourceSwitcher=function(){const el=document.getElementById("taskSourceSwitcher");if(!el)return;const all=isUnitUser()?activeTasks().filter(task=>unitLeadTask(task)||unitPartnerTask(task)):activeTasks();const unit=gridState.sheet;const rows=unit==="all"?all:unit==="__unassigned"?all.filter(task=>!taskUnit(task)):all.filter(task=>taskUnit(task)===unit||taskCoUnits(task).includes(unit));const items=[{key:"conclusion",label:"Kết luận"},{key:"directive",label:"Chỉ đạo của Thường trực Đảng ủy"},{key:"resolution",label:"Nghị quyết"},{key:"all",label:"Tất cả"}];const pending=rows.filter(task=>completionPending(task)&&finalAssessment(task)!=="Hoàn thành").length;el.innerHTML=items.map(item=>{const count=item.key==="all"?rows.length:rows.filter(task=>typeof taskSource!=="function"||taskSource(task)===item.key).length;return `<button type="button" class="task-source-toggle ${gridState.source===item.key?"is-active":""}" aria-pressed="${gridState.source===item.key}" onclick="setTaskGridSource('${item.key}')">${item.label} · ${count}</button>`;}).join("")+(isOversightUser()&&pending?`<button type="button" class="task-completion-filter ${gridState.assessment==="completion_pending"?"is-active":""}" aria-pressed="${gridState.assessment==="completion_pending"}" onclick="setTaskCompletionFilter()">Chờ thẩm định kết thúc · ${pending}</button>`:"");};
  window.setTaskCompletionFilter=()=>{if(!isOversightUser())return;gridState.assessment=gridState.assessment==="completion_pending"?"":"completion_pending";renderTaskListFull();};
  window.renderTaskSheetTabs=function(){
    const tabs=document.getElementById("taskSheetTabs");
    if(!tabs||!isOversightUser())return;
    const all=activeTasks().filter(unitSourceMatches);
    const unassigned=all.filter(task=>!taskUnit(task)).length;
    const items=[{key:"all",label:"Tất cả nhiệm vụ",count:all.length},...uniqueUnits().map(unit=>({key:unit,label:typeof taskUnitLabel==="function"?taskUnitLabel(unit):unit,count:all.filter(task=>taskUnit(task)===unit).length})),
      ...(unassigned||gridState.sheet==="__unassigned"?[{key:"__unassigned",label:"Chưa giao đơn vị",count:unassigned}]:[])];
    const select=document.getElementById("taskGridUnitSelect");
    select.innerHTML=items.map(({key,label,count})=>`<option value="${html(key)}">${html(key==="all"?"Tất cả đơn vị":label)} · ${count}</option>`).join("");
    if(isFullOversightUser())select.add(new Option("Rà soát trùng chủ trì","review-duplicates"));
    select.value=gridState.sheet;
    tabs.innerHTML=items.map(item=>`<button type="button" class="task-sheet-tab ${gridState.sheet===item.key?"is-active":""}" aria-pressed="${gridState.sheet===item.key}" onclick="setTaskGridSheet('${html(item.key).replace(/'/g,"&#39;")}')">${html(item.label)} <small>${item.count}</small></button>`).join("");
    window.requestAnimationFrame(revealActiveSheetTab);
  };
  window.renderTaskGridFilterOptions=function(){
    const month=document.getElementById("taskGridMonthFilter");
    const assessment=document.getElementById("taskGridAssessmentFilter");
    if(month)month.innerHTML=`<option value="">Tất cả tháng</option><option value="none" ${gridState.month==="none"?"selected":""}>Chưa có thời hạn</option>${uniqueMonths().map(value=>`<option value="${value}" ${value===gridState.month?"selected":""}>${monthLabel(value)}</option>`).join("")}`;
    if(assessment)assessment.innerHTML=`<option value="">Tất cả tiến độ</option><option value="date:overdue">Quá hạn theo ngày</option><optgroup label="Theo nhóm">${["processing","late"].map(key=>`<option value="group:${key}" ${gridState.assessment===`group:${key}`?"selected":""}>${html(STATUS_GROUPS[key].label)}</option>`).join("")}</optgroup><optgroup label="Theo Kết quả thẩm định"><option value="completion_pending" ${gridState.assessment==="completion_pending"?"selected":""}>Chờ thẩm định kết thúc</option>${FINAL_OPTIONS.map(value=>`<option value="${html(value)}" ${value===gridState.assessment?"selected":""}>${html(value)}</option>`).join("")}</optgroup>`;
    if(assessment)assessment.value=gridState.assessment;
    document.getElementById("taskGridTypeFilter").value=gridState.type||"";
    document.getElementById("taskGridRoleFilter").value=gridState.assignment||"";
    document.getElementById("taskGridRoleFilter").closest("label").hidden=!isUnitUser();
  };

  document.addEventListener("keydown",event=>{
    if(!(event.ctrlKey||event.metaKey)||String(event.key).toLowerCase()!=="f")return;
    const page=document.getElementById("page-tasks");
    if(page?.classList.contains("is-progress-ledger"))return;
    const input=document.getElementById("taskCenterSearch");
    if(!page||page.classList.contains("hidden")||!input)return;
    event.preventDefault();input.focus();input.select();
  });
  window.addEventListener("resize",()=>window.requestAnimationFrame(()=>{
    // Đổi giữa điện thoại / máy tính bảng / máy tính thì số cột cố định thay đổi → vẽ lại bảng
    const page=document.getElementById("page-tasks");
    if(frozenColumnCount()!==gridState.frozen&&page&&!page.classList.contains("hidden"))renderTaskListFull();
    else window.syncTaskGridScrollbars();
  }));

  /** Đơn vị không có quyền ghi thẳng bảng nhiệm vụ (RLS), nên đổi thời hạn qua hàm máy chủ chỉ cho phép đúng ô Thời gian của đơn vị mình. */
  async function saveUnitDeadline(task,value,element){
    if(String(taskDeadline(task))===value)return;
    setTaskGridSyncState("syncing","Đang lưu thời hạn...");
    element?.classList.add("is-saving");
    const {error}=await getSupabaseClient().rpc("unit_set_task_deadline",{p_task_id:String(task.id),p_deadline:value||null});
    element?.classList.remove("is-saving");
    if(error){
      const missing=error.code==="PGRST202"||/could not find the function/i.test(error.message||"");
      setTaskGridSyncState("error","Thời hạn chưa được lưu");
      showModuleToast("Chưa lưu được thời hạn",missing?"Chức năng đơn vị tự sửa thời hạn đang chờ quản trị kích hoạt trên máy chủ.":(error.message||"Vui lòng thử lại."));
      renderTaskListFull();return;
    }
    Object.assign(task,{deadline:value,updatedAt:localTodayISO()});persistLocal(false);render();
    setTaskGridSyncState("ready","Đã lưu và đồng bộ Tổng quan");
    showModuleToast("Đã lưu thời hạn","Thời hạn mới đã được cập nhật cho nhiệm vụ.");
  }

  /** VPĐU xác nhận đúng một trường thẩm định qua RPC; không có quyền UPDATE trực tiếp cả bản ghi nhiệm vụ. */
  window.reviewTaskCompletion=(id,decision)=>{
    const task=tasks.find(item=>String(item.id)===String(id));if(!task||!isOversightUser()||!completionPending(task))return;
    const rejected=decision==="rejected";
    const fields=rejected?'<label><span>Lý do<span class="task-inline-required">*</span></span><textarea name="note" class="field" rows="3"></textarea><span class="task-inline-error" data-review-error hidden></span></label>':'<label>Ý kiến<textarea name="note" class="field" rows="3"></textarea></label>';
    taskProgress.dialog(rejected?"Trả lại đề nghị kết thúc":"Công nhận hoàn thành",fields,async values=>{
      const note=String(values.get("note")||"").trim();
      if(rejected&&!note){const error=document.querySelector("[data-review-error]");if(error){error.textContent="Đề nghị nhập lý do trả lại.";error.hidden=false;}return false;}
      const data=await taskProgress.rpc("review_task_completion",{p_task_id:String(id),p_decision:decision,p_note:note||null});
      if(rejected){task.tinhTrangThucHien="dang_thuc_hien";task.soLanTraLai=(Number(task.soLanTraLai)||0)+1;unitReturnSignals.set(String(id),{created_at:new Date().toISOString(),content:note});unitReturnCounts.set(String(id),new Date().toISOString());}
      else task.vpduAssessment="Hoàn thành";
      Object.assign(task,data||{});render();showModuleToast(rejected?"Đã trả lại đề nghị kết thúc":"Đã công nhận hoàn thành","");
      window.dispatchEvent(new CustomEvent("ubkt:task-reviewed",{detail:{id:String(id),decision}}));
    },rejected?"Trả lại":"Công nhận");
  };
  async function saveVpduAssessment(task,value,element,undo=false){
    const previous=finalAssessment(task);
    if(previous===value)return;
    if(element)element.disabled=true;
    if(!undo&&value==="Không hoàn thành"){
      const accepted=await taskProgress.ask("Xác nhận kết quả Không hoàn thành",taskDoc(task),"Xác nhận kết quả");
      if(!accepted){if(element){element.value=previous;element.disabled=false;element.focus();}return;}
    }
    setTaskGridSyncState("syncing","Đang lưu đánh giá của Văn phòng Đảng ủy...");
    element?.classList.add("is-saving");
    const {data,error}=await getSupabaseClient().rpc("vpdu_set_task_assessment",{p_task_id:String(task.id),p_assessment:value});
    element?.classList.remove("is-saving");
    if(element)element.disabled=false;
    if(error){
      setTaskGridSyncState("error","Đánh giá chưa được lưu");
      console.warn("Không lưu được thẩm định",error);
      showModuleToast("Chưa lưu được thẩm định","Kiểm tra kết nối rồi thử lại.");
      renderTaskListFull();return;
    }
    Object.assign(task,{vpduAssessment:data?.vpduAssessment||value,updatedAt:data?.updatedAt||localTodayISO()});
    persistLocal(false);render();
    setTaskGridSyncState("ready","Đã lưu và đồng bộ Tổng quan");
    if(undo){showModuleToast("Đã hoàn tác đánh giá",taskDoc(task));return;}
    showModuleToast("Đã xác nhận ‘"+value+"’ cho "+taskDoc(task),"",()=>{
      const current=tasks.find(item=>String(item.id)===String(task.id));
      if(currentProfile?.role==="vpdu"&&current&&finalAssessment(current)===value)void saveVpduAssessment(current,previous,null,true);
    });
  }
  window.commitTaskGridDeadline=function(taskId,element){
    const raw=String(element?.value||"").trim();
    if(isOversightUser()){
      const changes=parseGridTaskDeadline(raw),task=tasks.find(row=>String(row.id)===String(taskId));
      if(!task)return;
      if(!changes.deadline&&changes.loaiNhiemVu!=="thuong_xuyen"){showModuleToast("Ngày chưa đúng định dạng","Vui lòng nhập thời hạn hoặc Thường xuyên.");renderTaskListFull();return;}
      if(taskDeadline(task)!==changes.deadline||taskProgress.type(task)!==changes.loaiNhiemVu)void adjustTaskCore(task,changes);
      return;
    }
    const value=raw?dateInputToISO(raw):"";
    if(raw&&!value){showModuleToast("Ngày chưa đúng định dạng","Vui lòng nhập ngày/tháng/năm, ví dụ 31/12/2026.");renderTaskListFull();return;}
    updateTaskGridField(taskId,"deadline",value,element);
  };

  function createRedFlagModal(){
    if(document.getElementById("taskRedFlagModal"))return;
    document.body.insertAdjacentHTML("beforeend",`<div id="taskRedFlagModal" class="modal task-red-flag-modal" role="dialog" aria-modal="true" aria-labelledby="taskRedFlagTitle"><form class="modal-card card" onsubmit="saveTaskRedFlag(event,this)"><div class="pm-modal-heading task-red-flag-heading"><div class="task-red-flag-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M6 21V4m0 1h10l-2 4 2 4H6"/></svg></div><div><div class="antd-modal-kicker">CẢNH BÁO QUẢN LÝ</div><h3 id="taskRedFlagTitle">Thêm Ghi chú cần theo dõi</h3><p id="taskRedFlagDocument">—</p></div><button type="button" class="pm-modal-close" onclick="closeTaskRedFlagModal()" aria-label="Đóng">✕</button></div><div class="task-red-flag-body"><label>Nội dung cảnh báo <span>*</span><textarea id="taskRedFlagNote" rows="5" maxlength="2000" required placeholder="Nêu rõ nội dung cần ưu tiên, lý do trễ hạn hoặc yêu cầu đơn vị xử lý..."></textarea></label><p>Ghi chú này hiển thị trực tiếp dưới nội dung kết luận để đơn vị nhận việc nhìn thấy.</p></div><div class="task-red-flag-footer"><button id="taskRedFlagRemove" type="button" class="btn btn-ghost is-danger" onclick="removeTaskRedFlag()">Gỡ cảnh báo</button><div><button type="button" class="btn btn-ghost" onclick="closeTaskRedFlagModal()">Hủy</button><button type="submit" class="btn btn-primary">Lưu Ghi chú cần theo dõi</button></div></div></form></div>`);
  }
  window.openTaskRedFlagModal=function(taskId){
    if(!canFlagTask())return;
    const task=tasks.find(item=>String(item.id)===String(taskId));if(!task)return;
    activeRedFlagTaskId=String(taskId);createRedFlagModal();
    document.getElementById("taskRedFlagTitle").textContent=taskFlagged(task)?"Chỉnh sửa Ghi chú cần theo dõi":"Thêm Ghi chú cần theo dõi";
    document.getElementById("taskRedFlagDocument").textContent=`${taskDoc(task)||"Chưa có số văn bản"} · ${taskUnit(task)}`;
    document.getElementById("taskRedFlagNote").value=String(taskValue(task,"redFlagNote","")||"");
    document.getElementById("taskRedFlagRemove").hidden=!taskFlagged(task);
    document.getElementById("taskRedFlagModal").classList.add("open");lockScroll();
    window.setTimeout(()=>document.getElementById("taskRedFlagNote")?.focus(),60);
  };
  window.closeTaskRedFlagModal=function(){document.getElementById("taskRedFlagModal")?.classList.remove("open");activeRedFlagTaskId="";unlockScroll();};
  async function persistTaskRedFlag(flagged,note,button){
    const task=tasks.find(item=>String(item.id)===activeRedFlagTaskId);if(!task)return false;
    const updated={...task,redFlag:flagged,redFlagNote:flagged?note:"",redFlagBy:flagged?(currentProfile?.full_name||currentProfile?.email||"Quản lý"):"",redFlagAt:flagged?new Date().toISOString():null,updatedAt:localTodayISO()};
    const auditItem=createAuditEntry(flagged?"Cập nhật Ghi chú cần theo dõi":"Gỡ Ghi chú cần theo dõi",updated,flagged?note:"Đã bỏ cảnh báo quản lý");
    setTaskGridSyncState("syncing",flagged?"Đang lưu Ghi chú cần theo dõi...":"Đang gỡ cảnh báo...");
    const result=await saveRecordsImmediately([{table:DB_TABLES.tasks,items:[updated]},{table:DB_TABLES.audit,items:[auditItem]}],button,flagged?"Đang lưu Ghi chú cần theo dõi...":"Đang gỡ cảnh báo...");
    if(!result.saved){setTaskGridSyncState("error","Ghi chú cần theo dõi chưa được lưu");return false;}
    Object.assign(task,updated);appendAuditEntry(auditItem);persistLocal(false);closeTaskRedFlagModal();render();
    setTaskGridSyncState("ready","Đã lưu và đồng bộ Tổng quan");
    showModuleToast(flagged?"Đã lưu Ghi chú cần theo dõi":"Đã gỡ cảnh báo",flagged?"Dòng nhiệm vụ và nội dung cảnh báo đã được cập nhật cho đơn vị thực hiện.":"Nhiệm vụ đã trở về trạng thái bình thường.");
    return true;
  }
  window.saveTaskRedFlag=async function(event,form){event.preventDefault();const note=document.getElementById("taskRedFlagNote")?.value.trim()||"";if(!note)return;await persistTaskRedFlag(true,note,form.querySelector('button[type="submit"]'));};
  window.removeTaskRedFlag=async function(){await persistTaskRedFlag(false,"",document.getElementById("taskRedFlagRemove"));};

  const coreLabels={doc:"Số văn bản",conclusion:"Nội dung kết luận",unit:"Chủ trì",coUnits:"Phối hợp",coUnit:"Phối hợp",deadline:"Thời hạn",loaiNhiemVu:"Loại nhiệm vụ",summary:"Tóm tắt",task:"Nhiệm vụ",date:"Ngày ban hành",group:"Nhóm",giaoSongSong:"Giao song song",mergedInto:"Gộp nhiệm vụ"};
  function coreValue(field,value){
    if(value==null||value==="")return "—";
    if(["deadline","date"].includes(field))return fmt(value);
    if(field==="unit")return taskUnitLabel(value);
    if(field==="coUnits"&&Array.isArray(value))return value.map(taskUnitLabel).join(", ")||"—";
    if(field==="coUnit")return value.split(/\s*[;,]\s*/).map(taskUnitLabel).join(", ");
    if(field==="loaiNhiemVu")return value==="thuong_xuyen"?"Thường xuyên":"Có thời hạn";
    if(field==="giaoSongSong")return "Xác nhận giao song song";
    if(field==="mergedInto"){
      const target=taskGridRowNumber(value);
      return target<1?"Đã gộp":"Gộp vào dòng "+target;
    }
    return value;
  }

  async function adjustTaskCore(task,changes,reason){
    if(!isOversightUser()||coreLocked(task))return;
    const needsReview=changes.conclusion!==undefined&&changes.conclusion!==task.conclusion;
    const duplicate=needsReview&&tasks.find(item=>String(item.id)!==String(task.id)&&taskCoreDuplicate({...task,...changes},item));
    const anchor=[...document.querySelectorAll("#taskExcelGrid tr[data-task-row]")].find(row=>row.firstElementChild.dataset.taskId===String(task.id));
    const showBelow=()=>{
      anchor?.nextElementSibling?.classList.contains("task-core-adjust")&&anchor.nextElementSibling.remove();
      const strip=document.createElement("tr"),cell=document.createElement("td");
      strip.className="task-core-adjust";cell.colSpan=8;
      strip.append(cell);anchor?.after(strip);return cell;
    };
    const submit=async (record,updates,why)=>{
      try{
        await writeTaskCoreChanges(record,{...updates,...(why?{_changeReason:why}:{})});
        record.hasCoreChanges=true;
        persistLocal(false);render();
        showModuleToast("Đã lưu thay đổi","");
      }catch(error){showModuleToast("Chưa lưu được thay đổi",error.message||"Vui lòng thử lại.");}
    };
    try{
      if(duplicate&&changes.giaoSongSong===undefined&&anchor){
        const cell=showBelow(),group=duplicate.giaoSongSong||crypto.randomUUID();
        cell.append(document.createTextNode("Nội dung này đã giao cho "+taskUnitLabel(taskUnit(duplicate))+" chủ trì (dòng "+(tasks.indexOf(duplicate)+1)+"). "));
        const add=document.createElement("button"),parallel=document.createElement("button");
        add.textContent="Thêm "+taskUnitLabel(taskUnit(task))+" làm phối hợp";
        parallel.textContent="Mỗi đơn vị tự thực hiện";
        add.onclick=()=>submit(duplicate,taskRoleFields(taskUnit(duplicate),[...taskCoUnits(duplicate),taskUnit(task)]));
        parallel.onclick=async()=>{
          try{await writeTaskCoreChanges(duplicate,{giaoSongSong:group});await adjustTaskCore(task,{...changes,giaoSongSong:group},reason);}
          catch(error){showModuleToast("Chưa lưu được thay đổi",error.message);}
        };
        cell.append(add,parallel);add.focus();return;
      }
      const reduced=changes.coUnits&&taskCoUnits(task).some(unit=>!changes.coUnits.includes(unit));
      const important=reduced||["conclusion","unit","deadline","loaiNhiemVu"].some(key=>key in changes&&changes[key]!==task[key]);
      if(isVpduUser()&&important&&!reason){
        const {data,error}=await getSupabaseClient().from("task_progress_logs").select("id").eq("task_id",String(task.id)).eq("author_role","unit").limit(1);
        if(error)throw error;
        if(data?.length&&anchor?.isConnected){
          const cell=showBelow(),form=document.createElement("form"),label=document.createElement("label");
          const summary=document.createElement("strong"),input=document.createElement("input");
          const save=document.createElement("button"),cancel=document.createElement("button");
          summary.textContent=Object.keys(changes).filter(key=>key!=="coUnit"&&changes[key]!==task[key]).map(key=>
            "Đổi "+(coreLabels[key]||key).toLowerCase()+" "+coreValue(key,task[key])+" → "+coreValue(key,changes[key])).join("; ");
          input.required=true;input.type="text";input.placeholder="Lý do điều chỉnh";
          input.setAttribute("aria-label","Lý do điều chỉnh");
          save.type="submit";save.className="btn btn-primary";save.textContent="Lưu";
          cancel.type="button";cancel.className="btn btn-ghost";cancel.textContent="Hủy";
          cancel.onclick=()=>{const grid=document.getElementById("taskExcelGrid"),top=grid.scrollTop,left=grid.scrollLeft;
            renderTaskListFull();grid.scrollTo(left,top);};
          label.append(input);form.append(summary,label,save,cancel);cell.append(form);
          form.onkeydown=event=>{if(event.key==="Escape"){event.preventDefault();event.stopPropagation();cancel.click();}};
          form.onsubmit=event=>{event.preventDefault();if(input.value.trim())void submit(task,changes,input.value.trim());};
          input.focus();return;
        }
      }
      await submit(task,changes,reason);
    }catch(error){showModuleToast("Chưa lưu được thay đổi",error.message||"Vui lòng thử lại.");}
  }
  window.adjustTaskCore=adjustTaskCore;

  window.updateTaskGridField=async function(taskId,field,value,element){
    const task=tasks.find(item=>String(item.id)===String(taskId));
    if(!task||!canEditTaskCell(task,field))return;
    if(field==="deadline"&&isUnitUser()){await saveUnitDeadline(task,String(value??"").trim(),element);return;}
    if(field==="vpduAssessment"&&currentProfile?.role==="vpdu"){await saveVpduAssessment(task,String(value??"").trim(),element);return;}
    const clean=String(value??"").trim();
    if(["doc","conclusion","unit"].includes(field)&&!clean){showModuleToast("Chưa đủ thông tin","Trường này không được để trống.");renderTaskListFull();return;}
    const previous=task[field];
    if(String(previous??"")===clean)return;
    if(field!=="vpduAssessment"){await adjustTaskCore(task,{[field]:clean});return;}
    setTaskGridSyncState("syncing","Đang lưu thay đổi...");
    element?.classList.add("is-saving");
    const updated={...task,[field]:clean,updatedAt:localTodayISO()};
    const auditItem=createAuditEntry(field==="vpduAssessment"?"Xác nhận đánh giá của Văn phòng Đảng ủy":"Chỉnh sửa nhiệm vụ",updated,`${field}: ${clean}`);
    const result=await saveRecordsImmediately([{table:DB_TABLES.tasks,items:[updated]},{table:DB_TABLES.audit,items:[auditItem]}],null);
    element?.classList.remove("is-saving");
    if(!result.saved){setTaskGridSyncState("error","Thay đổi chưa được lưu");renderTaskListFull();return;}
    Object.assign(task,updated);appendAuditEntry(auditItem);persistLocal(false);render();
    setTaskGridSyncState("ready","Đã lưu và đồng bộ Tổng quan");
    showModuleToast(field==="vpduAssessment"?"Đã cập nhật thẩm định":"Đã lưu thay đổi",field==="vpduAssessment"?"Các số liệu Tổng quan đã được tính lại ngay.":"Dữ liệu nhiệm vụ đã được đồng bộ.");
  };

  /* Khung chờ nhẹ cho Tab Nhiệm vụ: chỉ thay nội dung bảng, không chạy toàn bộ render (để không làm chậm việc gửi truy vấn). */
  window.paintTaskGridSkeleton=function(){
    const wrap=document.getElementById("taskExcelGrid");
    if(!wrap||(Array.isArray(tasks)&&tasks.length))return;
    wrap.innerHTML=`<div class="task-grid-skeleton" role="status" aria-live="polite"><span class="sr-only">Đang tải danh sách nhiệm vụ…</span>${'<i></i>'.repeat(6)}</div>`;
  };
  async function loadTaskGridCollections(){
    if(!getSupabaseClient())return;
    const client=getSupabaseClient();
    let notificationsResult=await client.from("system_notifications").select("id,category,title,body,action_page,read_at,created_at,dismissed_at").order("created_at",{ascending:false}).limit(100);
    if(notificationsResult.error)notificationsResult=await client.from("system_notifications").select("id,category,title,body,action_page,read_at,created_at").order("created_at",{ascending:false}).limit(100);
    if(!notificationsResult.error)systemNotifications=notificationsResult.data||[];
  }
  async function loadChangeIndicators(rows,wrap){
    if(!rows.length||!databaseReady)return;
    const ids=rows.map(task=>String(task.id));
    const {data,error}=await getSupabaseClient().from("task_change_logs").select("task_id").in("task_id",ids);
    if(error)return;
    const changed=new Set((data||[]).map(row=>String(row.task_id)));
    for(const button of wrap.querySelectorAll("[data-change-id]"))if(changed.has(button.dataset.changeId))button.hidden=false;
  }

  const coreHistory=new Map();
  async function loadTaskChangeHistory(taskId){
    const {data,error}=await getSupabaseClient().from("task_change_logs").select("changed_at,changed_role,field,old_value,new_value,reason")
      .eq("task_id",String(taskId)).order("changed_at",{ascending:false}).order("id",{ascending:false});
    if(error)return;
    const groups=new Map();
    for(const change of data||[]){
      const key=change.changed_at;
      if(!groups.has(key))groups.set(key,{created_at:key,entry_type:"core_change",role:change.changed_role,reason:change.reason,fields:[]});
      groups.get(key).fields.push(change);
    }
    coreHistory.set(String(taskId),[...groups.values()]);
  }

  function renderCoreHistoryItem(entry,date){
    const roles={vpdu:"Văn phòng Đảng ủy",ubkt:"Ủy ban Kiểm tra",admin:"Quản trị",unit:"Đơn vị"};
    const fields=entry.fields.filter(row=>row.field!=="coUnit"||!entry.fields.some(field=>field.field==="coUnits"));
    return `<article class="task-progress-entry is-core_change"><time>${date?`${date.day}/${date.month}/${date.year}<span>${date.hour}:${date.minute}</span>`:""}</time>
      <span class="progress-log-axis" aria-hidden="true"><i></i></span><div class="progress-log-content">
      <header><b class="progress-log-tag">Điều chỉnh</b><span>${html(roles[entry.role]||"Hệ thống")}</span></header>
      ${fields.map(row=>`<p><b>${html(coreLabels[row.field]||row.field)}:</b> ${html(coreValue(row.field,row.old_value))} → ${html(coreValue(row.field,row.new_value))}</p>`).join("")}
      ${entry.reason?`<p><b>Lý do:</b> ${html(entry.reason)}</p>`:""}</div></article>`;
  }

  async function loadTaskLogs(taskId){
    if(!databaseReady||!getSupabaseClient()||!taskId)return;
    const result=await getSupabaseClient().from("task_progress_logs").select("*").eq("task_id",String(taskId)).order("created_at",{ascending:false});
    if(result.error)throw result.error;
    progressLogs=progressLogs.filter(log=>String(log.task_id)!==String(taskId));
    progressLogs.push(...(result.data||[]));
  }
  const legacyLoadFromDatabase=loadFromDatabase;
  loadFromDatabase=async function(){
    // Thông báo hệ thống tải song song với dữ liệu nhiệm vụ (trước đây chạy nối tiếp sau khi tải xong)
    const [loaded]=await Promise.all([legacyLoadFromDatabase(),loadTaskGridCollections().catch(error=>console.warn("Chưa tải được thông báo",error?.code||error?.name||""))]);
    // loadFromDatabase gốc đã vẽ lại toàn trang; ở đây chỉ cập nhật thanh điều hướng (tránh vẽ lại lần 2 ngay lập tức)
    if(loaded){installTaskGridRealtime();if(typeof renderProjectManagerChrome==="function")renderProjectManagerChrome();setTaskGridSyncState("ready","Dữ liệu Tổng quan được liên kết trực tiếp");}
    else setTaskGridSyncState("error","Đang dùng dữ liệu cục bộ");
    return loaded;
  };
  function installTaskGridRealtime(){
    const client=getSupabaseClient();
    if(!client||taskGridRealtimeChannel)return;
    let refreshTimer=null;
    const refresh=()=>{
      window.clearTimeout(refreshTimer);
      refreshTimer=window.setTimeout(async()=>{
        try{
          setTaskGridSyncState("syncing","Đang nhận thay đổi mới...");
          const [loaded]=await Promise.all([legacyLoadFromDatabase(),loadTaskGridCollections().catch(()=>{})]);
          if(loaded){resetGridLogPreviews();if(activeLogTaskId){await Promise.all([loadTaskLogs(activeLogTaskId),loadTaskChangeHistory(activeLogTaskId)]);renderTaskLogHistory();}persistLocal(false);render();setTaskGridSyncState("ready","Vừa nhận dữ liệu mới");}
        }catch(error){setTaskGridSyncState("error","Mất kết nối cập nhật trực tiếp");console.warn("Task grid realtime refresh failed",error);}
      },220);
    };
    taskGridRealtimeChannel=client
      .channel(`task-grid-${currentProfile?.id||"viewer"}`)
      .on("postgres_changes",{event:"*",schema:"public",table:"ubkt_tasks"},refresh)
      .on("postgres_changes",{event:"*",schema:"public",table:"task_progress_logs"},refresh)
      .on("postgres_changes",{event:"*",schema:"public",table:"system_notifications"},refresh)
      .subscribe();
  }

  function logAuthor(log){
    const parts=String(log?.author_name||"Người dùng").split("|||");
    return {name:parts[0]||"Người dùng",role:parts[1]||"Người cập nhật nhiệm vụ"};
  }
  function relativeLogTime(value){
    const time=Date.parse(value||"");if(!Number.isFinite(time))return "Vừa cập nhật";
    const seconds=Math.round((time-Date.now())/1000);const abs=Math.abs(seconds);
    const formatter=new Intl.RelativeTimeFormat("vi",{numeric:"auto"});
    if(abs<60)return formatter.format(seconds,"second");
    if(abs<3600)return formatter.format(Math.round(seconds/60),"minute");
    if(abs<86400)return formatter.format(Math.round(seconds/3600),"hour");
    if(abs<604800)return formatter.format(Math.round(seconds/86400),"day");
    return notificationTime(value);
  }

  const logTypes={
    giao:"Giao nhiệm vụ",cap_nhat:"Cập nhật",de_nghi_ket_thuc:"Đề nghị kết thúc",tra_lai:"Trả lại",
    tham_dinh:"Thẩm định",gia_han:"Gia hạn",tam_dung:"Tạm dừng",chi_dao:"Ý kiến chỉ đạo",
    phan_hoi:"Phản hồi",phoi_hop:"Ý kiến phối hợp",dinh_chinh:"Đính chính",
    phan_cong:"Phân công đơn vị trực thuộc",de_nghi_xong_phan_viec:"Đề nghị công nhận phần việc",tham_dinh_cap_mot:"Thẩm định cấp một"
  };
  const logType=entry=>Object.hasOwn(logTypes,entry.entry_type)?entry.entry_type:"cap_nhat";
  const logField=id=>document.getElementById(id);
  const displayTaskText=value=>String(value??"").trim().replace(/^(?:"([\s\S]*)"|“([\s\S]*)”)$/,"$1$2").trim();
  let logMode="", correctionId="", progressSaving=false, uploadedEvidence=null, logOpener=null, formOpener=null, highlightedLog=null;
  const logClock=new Intl.DateTimeFormat("vi-VN",{timeZone:"Asia/Ho_Chi_Minh",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"});
  function logStamp(value){
    const date=new Date(value||NaN);
    if(!Number.isFinite(+date))return null;
    return Object.fromEntries(logClock.formatToParts(date).filter(p=>p.type!=="literal").map(p=>[p.type,p.value]));
  }
  const logRoles={admin:"Quản trị",ubkt:"Ủy ban Kiểm tra",vpdu:"Văn phòng Đảng ủy"};
  const reportTypes=new Set(["cap_nhat","de_nghi_ket_thuc"]);
  function handleDrawerKeys(event,drawer,close){
    if(!drawer.classList.contains("open")||document.querySelector("dialog[open]"))return;
    if(event.key==="Escape"){event.preventDefault();event.stopImmediatePropagation();close();return;}
    if(event.key!=="Tab")return;
    const items=[...drawer.querySelectorAll("button:not(:disabled),select:not(:disabled),input:not(:disabled),textarea:not(:disabled),a[href]")].filter(el=>el.tabIndex>=0&&el.getClientRects().length);
    const first=items[0],last=items.at(-1);
    if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus();}
    else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}
  }
  function createLogModal(){
    if(logField("taskLogModal"))return;
    const field=(label,id,type="textarea")=>`<label>${label}${type==="textarea"?`<textarea class="field" id="${id}" rows="2"></textarea>`:`<input class="field" id="${id}" type="${type}">`}<span data-log-error hidden></span></label>`;
    document.body.insertAdjacentHTML("beforeend",`<div id="taskLogBackdrop" class="progress-drawer-veil" aria-hidden="true" onclick="closeTaskLogModal()"></div>
      <aside id="taskLogModal" class="task-log-drawer" role="dialog" aria-modal="true" aria-labelledby="taskLogTitle" inert>
        <header class="progress-drawer-head">
          <button id="taskLogLedgerBack" class="progress-button progress-ledger-back" type="button" onclick="returnToLedgerMonth()" hidden>← Quay lại</button>
          <div id="taskLogDocument" class="progress-drawer-doc"></div>
          <h3 id="taskLogTitle"><button type="button" id="taskLogConclusion" aria-expanded="false"></button></h3>
          <button class="progress-drawer-close" type="button" aria-label="Đóng" onclick="closeTaskLogModal()">×</button>
          <div id="taskLogChips" class="progress-drawer-chips"></div>
        </header>
        <div id="taskLogMetrics" class="progress-drawer-kpis"></div>
        <div id="taskLogToolbar" class="progress-drawer-bar">
          <button id="taskLogPrimary" class="progress-button is-primary" type="button" onclick="setProgressLogMode('report')"></button>
          <button id="taskDirectiveButton" class="progress-button" type="button" onclick="setProgressLogMode('chi_dao')" hidden>Ý kiến chỉ đạo</button>
          <select id="taskLogFilter" class="progress-button" aria-label="Loại mục" onchange="renderTaskLogHistory()"><option value="">Tất cả loại mục</option><option value="legacy_result">Kết quả đã ghi nhận</option><option value="core_change">Điều chỉnh</option>${Object.entries(logTypes).map(([key,label])=>`<option value="${key}">${label}</option>`).join("")}</select>
        </div>
        <nav id="taskLogTabs" class="progress-log-tabs" aria-label="Lọc theo loại mục"></nav>
        <div class="progress-drawer-scroll" id="taskLogScroll">
      <form id="taskProgressLogForm" class="task-progress-form" novalidate onsubmit="submitTaskProgressLog(event,this)">
        <div class="progress-form-main"><div class="progress-form-top"><button type="button" class="progress-button" onclick="resetProgressLogMode()">← Nhật ký tiến độ</button><h4 id="taskLogFormTitle"></h4><span id="taskLogRunProgress" class="task-log-run-progress" hidden></span></div><div id="taskLogReturnNote" class="task-log-return-note" hidden></div><div class="progress-form-pair">
        <label id="taskLogPeriodLabel"><span>Kỳ báo cáo</span><span id="taskLogPeriodSummary" class="task-period-summary" hidden></span><button type="button" id="taskLogPeriodChange" class="task-period-change" hidden>Đổi tháng</button><select class="field" id="taskLogPeriod">${taskProgress.monthOptions()}</select><span data-log-error hidden></span></label>
        <label id="taskLogStateWrap">Tình trạng thực hiện<select class="field" id="taskLogState" onchange="syncProgressLogEvidence()">${Object.entries(taskProgress.states).map(([code,label])=>`<option value="${code}">${html(label)}</option>`).join("")}</select></label></div>
        <label><span id="taskLogContentLabel">Kết quả thực hiện</span><button type="button" id="taskLogPreviousReport" class="task-previous-report" hidden></button><textarea class="field" id="taskLogContent" rows="4" maxlength="10000"></textarea><span data-log-error hidden></span></label><div id="taskLogPartnerOpinions" class="task-log-partner-opinions" hidden></div>
        <div id="taskLogReportFields" class="task-progress-form">
          ${field("Hạn chế, khó khăn, vướng mắc","taskLogLimit")}
          ${field("Kiến nghị, đề xuất","taskLogRecommendation")}
          <fieldset><legend>Văn bản minh chứng</legend>
            <div class="progress-form-pair">${field("Số văn bản","taskLogRefNumber","text")}<label>Ngày văn bản<input class="field date-input-vi" id="taskLogRefDate" data-inline-date type="text" inputmode="numeric" maxlength="10" placeholder="dd/mm/yyyy"><span data-log-error hidden></span></label></div>${field("Trích yếu","taskLogRefSummary","text")}
          </fieldset>
        </div>
        <div class="progress-form-attachment" id="taskLogDrop"><label for="taskLogEvidenceFile">Tệp đính kèm</label>
          <div class="progress-form-file"><label><span id="taskLogFileLabel">Chọn tệp hoặc kéo thả vào đây</span><input id="taskLogEvidenceFile" type="file" aria-label="Tệp đính kèm" accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png"></label>
          <button id="taskLogClearFile" type="button" class="progress-drawer-close" aria-label="Bỏ tệp đính kèm" hidden>×</button></div>
        </div></div>
        <footer class="progress-form-footer"><button id="taskLogRunSkip" type="button" class="progress-button unit-report-skip" onclick="skipUnitReportRun()" hidden>Bỏ qua</button><button class="progress-button is-primary" type="submit">Lưu</button><button type="button" class="progress-button" onclick="resetProgressLogMode()">Hủy</button></footer>
      </form>
      <section id="taskLogHistory" aria-label="Nhật ký tiến độ"></section></div></aside>`);
    logField("taskProgressLogForm").addEventListener("input",event=>{
      const field=event.target,error=field.nextElementSibling;
      if(!error?.hasAttribute("data-log-error"))return;
      if(!field.value.trim()||(field.id==="taskLogRefDate"&&!dateInputToISO(field.value)))return;
      field.removeAttribute("aria-invalid");error.hidden=true;error.textContent="";
    });
    const drop=logField("taskLogDrop"),input=logField("taskLogEvidenceFile");
    input.addEventListener("change",updateProgressFile);
    logField("taskLogClearFile").onclick=()=>{input.value="";updateProgressFile();input.focus();};
    logField("taskLogPeriodChange").onclick=()=>{
      const select=logField("taskLogPeriod"),summary=logField("taskLogPeriodSummary");
      select.hidden=false;summary.hidden=true;select.focus();
    };
    ["taskLogRefNumber","taskLogRefDate"].forEach(id=>{
      const label=logField(id)?.closest("label");
      if(!label||label.querySelector(".task-required-mark"))return;
      const text=[...label.childNodes].find(node=>node.nodeType===Node.TEXT_NODE);
      const marker=document.createElement("span");marker.className="task-required-mark";marker.textContent=" *";marker.hidden=true;
      text?label.insertBefore(marker,text.nextSibling):label.prepend(marker);
    });
    logField("taskLogPeriod").addEventListener("change",()=>updateReportPeriodControl(true));
    drop.addEventListener("dragover",event=>{if(event.dataTransfer.types.includes("Files"))event.preventDefault();});
    drop.addEventListener("drop",event=>{
      event.preventDefault();
      const file=event.dataTransfer.files[0];if(!file)return;
      if(!/\.(pdf|doc|docx|xls|xlsx|jpg|jpeg|png)$/i.test(file.name)){
        showModuleToast("Tệp đính kèm không hợp lệ","");return;
      }
      const transfer=new DataTransfer();transfer.items.add(file);input.files=transfer.files;updateProgressFile();
    });
    const title=logField("taskLogConclusion");
    title.onclick=()=>title.setAttribute("aria-expanded",String(title.getAttribute("aria-expanded")!=="true"));
    document.addEventListener("keydown",event=>handleDrawerKeys(event,logField("taskLogModal"),closeTaskLogModal),true);
  }
  const currentLogTask=()=>tasks.find(t=>String(t.id)===activeLogTaskId);
  function updateProgressFile(){
    const input=logField("taskLogEvidenceFile");let file=input.files[0];
    if(file&&file.size>evidenceMaxBytes()){
      input.value="";file=null;
      showModuleToast("Tệp vượt quá "+evidenceMaxBytes()/1048576+" MB","");
    }
    logField("taskLogFileLabel").textContent=file?.name||"Chọn tệp hoặc kéo thả vào đây";
    logField("taskLogClearFile").hidden=!file;
  }
  function updateReportPeriodControl(edit=false){
    const select=logField("taskLogPeriod"),summary=logField("taskLogPeriodSummary"),change=logField("taskLogPeriodChange");
    if(!select||!summary||!change)return;
    if(!isUnitUser()){summary.hidden=true;change.hidden=true;select.hidden=false;return;}
    summary.textContent=unitWeekLabel();
    summary.hidden=!!edit||!logMode;
    change.hidden=!!edit||!logMode;
    select.hidden=!edit&&!!logMode;
  }
  function ownReportRows(task){
    const partner=taskProgress.partner(task),mine=entry=>entry.author_role==="unit"&&(!partner||entry.author_id===currentProfile?.id);
    const kinds=taskProgress.partner(task)?["phoi_hop"]:["cap_nhat","de_nghi_ket_thuc"];
    return logsFor(task.id).filter(entry=>mine(entry)&&kinds.includes(entry.entry_type)).sort((a,b)=>Date.parse(b.created_at)-Date.parse(a.created_at));
  }
  function leadReportTime(task){return ownReportRows(task).find(entry=>["cap_nhat","de_nghi_ket_thuc"].includes(entry.entry_type))?.created_at||unitReportAt(task)||"";}
  function renderLogAssist(task){
    const previous=logField("taskLogPreviousReport"),returnNote=logField("taskLogReturnNote"),opinions=logField("taskLogPartnerOpinions");
    unitReportPrevious=null;unitPartnerInsertions=new Set();
    const own=ownReportRows(task),latest=own[0]||(!taskProgress.partner(task)&&(displayTaskText(task.latestProgressSummary)||displayTaskText(task.result))?{content:displayTaskText(task.latestProgressSummary)||displayTaskText(task.result),created_at:task.latestProgressAt||""}:null);
    if(previous&&isUnitUser()&&latest){
      const stamp=logStamp(latest.created_at),date=stamp?` (${stamp.day}/${stamp.month}/${stamp.year})`:"";
      unitReportPrevious=latest;previous.hidden=false;previous.textContent=`Dùng lại báo cáo gần nhất${date}`;previous.onclick=()=>copyPreviousReport();
    }else if(previous)previous.hidden=true;
    const signal=unitReturnSignals.get(String(task.id)),returned=signal&&unitReturned(task);
    if(returnNote&&returned){
      const stamp=logStamp(signal.created_at),date=stamp?`${stamp.day}/${stamp.month}/${stamp.year}`:"";
      returnNote.hidden=false;returnNote.innerHTML=`<b>Trả lại ngày ${html(date)}</b><p>${html(signal.content||"Đề nghị đơn vị báo cáo lại.")}</p>`;
    }else if(returnNote){returnNote.hidden=true;returnNote.innerHTML="";}
    const host=opinions;
    if(!host||!isUnitUser()||taskProgress.partner(task)){if(host)host.hidden=true;return;}
    const since=Date.parse(leadReportTime(task)||"");
    const isNew=entry=>!Number.isFinite(since)||Date.parse(entry.created_at)>since;
    const items=logsFor(task.id).filter(entry=>entry.entry_type==="phoi_hop"&&entry.author_role==="unit"&&Number.isFinite(Date.parse(entry.created_at))).sort((a,b)=>Date.parse(b.created_at)-Date.parse(a.created_at));
    if(!items.length){host.hidden=true;host.innerHTML="";return;}
    host.hidden=false;host.innerHTML=`<details ${items.some(isNew)?"open":""}><summary>Ý kiến của đơn vị phối hợp (${items.length})</summary>${items.map(entry=>{const stamp=logStamp(entry.created_at),date=stamp?`${stamp.day}/${stamp.month}/${stamp.year} ${stamp.hour}:${stamp.minute}`:"";const unit=partnerUnitLabel(task);return `<article class="task-partner-opinion" data-opinion-id="${html(entry.id)}"><header><b>${html(unit)}</b><time>${html(date)}</time>${isNew(entry)?'<span class="task-partner-new">Mới</span>':""}</header><p>${html(entry.content||"")}</p><button type="button" data-partner-insert="${html(entry.id)}" onclick="insertPartnerOpinion('${html(entry.id)}')">Đưa vào kết quả</button></article>`;}).join("")}</details>`;
  }
  function partnerUnitLabel(task){const units=taskCoUnits(task);return units.length===1?taskUnitLabel(units[0]):"Đơn vị phối hợp";}
  window.copyPreviousReport=()=>{
    const entry=unitReportPrevious;if(!entry)return;
    const fill=(id,value)=>{const el=logField(id);if(el&&!el.value.trim()&&value)el.value=value;};
    fill("taskLogContent",entry.content);fill("taskLogLimit",entry.han_che);fill("taskLogRecommendation",entry.kien_nghi);
    logField("taskLogContent")?.focus();const content=logField("taskLogContent");if(content)content.setSelectionRange(content.value.length,content.value.length);
  };
  window.insertPartnerOpinion=id=>{
    const entry=progressLogs.find(item=>String(item.id)===String(id));if(!entry)return;
    const task=tasks.find(item=>String(item.id)===String(entry.task_id)),unit=task?partnerUnitLabel(task):"Đơn vị phối hợp",content=String(entry.content||"").trim();
    if(!content)return;const field=logField("taskLogContent");if(!field)return;
    const line=`- ${unit}: ${content}`;field.value=field.value.trim()?`${field.value.trim()}\n${line}`:line;field.focus();field.setSelectionRange(field.value.length,field.value.length);unitPartnerInsertions.add(String(id));
    const button=document.querySelector(`[data-partner-insert="${CSS.escape(String(id))}"]`);if(button){button.textContent="Đã đưa vào";button.disabled=true;}
  };
  window.setProgressLogMode=(mode="",id="")=>{
    const t=currentLogTask();if(!t||progressSaving)return;
    if(mode)formOpener=document.activeElement;
    logMode=mode;correctionId=id;
    const reporting=mode==="report"&&isUnitUser()&&!taskProgress.partner(t);
    logField("taskProgressLogForm").hidden=!mode;
    logField("taskLogHistory").hidden=Boolean(mode);
    logField("taskLogStateWrap").hidden=!reporting;
    logField("taskLogReportFields").hidden=!(mode==="report"&&!taskProgress.partner(t));
    logField("taskLogMetrics").hidden=Boolean(mode);
    logField("taskLogToolbar").hidden=Boolean(mode);
    logField("taskLogFilter").disabled=Boolean(mode);
    const correction=mode==="dinh_chinh"?logsFor(t.id).find(entry=>entry.id===id):null;
    const stamp=logStamp(correction?.created_at);
    logField("taskLogFormTitle").textContent=mode==="report"?(isOversightUser()?"Ghi cập nhật":taskProgress.partner(t)?"Ý kiến phối hợp":"Báo cáo tiến độ"):stamp?"Đính chính mục ngày "+stamp.day+"/"+stamp.month+"/"+stamp.year:logTypes[mode]||"";
    if(mode)logField("taskLogScroll").scrollTop=0;
    logField("taskLogState").disabled=!reporting;
    logField("taskLogContentLabel").textContent=mode==="dinh_chinh"?"Nội dung và lý do đính chính":mode&&mode!=="report"?logTypes[mode]:taskProgress.partner(t)?"Ý kiến phối hợp":"Kết quả thực hiện";
    syncProgressLogEvidence();
    updateReportPeriodControl(false);
    if(mode==="report")renderLogAssist(t);else{logField("taskLogPreviousReport")?.setAttribute("hidden","");logField("taskLogReturnNote")?.setAttribute("hidden","");logField("taskLogPartnerOpinions")?.setAttribute("hidden","");}
    updateUnitReportRunUi(t);
    uxDraft.capture("taskLogModal");
    if(mode)logField("taskLogFormTitle").previousElementSibling.focus();
  };
  window.resetProgressLogMode=(discard=false)=>{
    if(progressSaving||!uxDraft.close("taskLogModal",discard,resetProgressLogMode))return;
    const task=currentLogTask();if(!task)return;
    resetProgressForm(task);
    const target=formOpener?.isConnected?formOpener:logField("taskLogPrimary");
    target?.focus({preventScroll:true});formOpener=null;
  };
  window.syncProgressLogEvidence=()=>{
    const required=!logField("taskLogState").disabled&&logField("taskLogState").value==="de_nghi_ket_thuc";
    for(const id of ["taskLogRefNumber","taskLogRefDate"]){
      const control=logField(id);if(!control)continue;
      control.required=required;
      const label=control.closest("label");label?.classList.toggle("is-required",required);
      const marker=label?.querySelector(".task-required-mark");if(marker)marker.hidden=!required;
    }
    logField("taskLogReportFields")?.classList.toggle("is-evidence-required",required);
  };
  function resetProgressForm(t){
    logField("taskProgressLogForm").reset();
    uploadedEvidence=null;updateProgressFile();
    logField("taskLogPeriod").innerHTML=taskProgress.monthOptions();
    logField("taskLogState").value=taskProgress.state(t);
    if(logField("taskLogState").value==="chua_trien_khai")logField("taskLogState").value="dang_thuc_hien";
    logField("taskProgressLogForm").querySelectorAll("[data-log-error]").forEach(node=>node.hidden=true);
    logField("taskProgressLogForm").querySelectorAll("[aria-invalid]").forEach(node=>node.removeAttribute("aria-invalid"));
    setProgressLogMode();
    updateReportPeriodControl(false);
  }
  window.openTaskLogModal=async function(taskId,monthContext=null,openForm=false){
    const t=tasks.find(item=>String(item.id)===String(taskId));
    if(!t||progressSaving||(isUnitUser()&&![taskUnit(t),...taskCoUnits(t)].some(unit=>unit&&canonicalUnitValue(unit)===canonicalUnitValue(currentProfile.unit_name))&&!window.ubndPhanCong?.isAssigned(t)))return;
    const existing=logField("taskLogModal");
    if(existing?.classList.contains("open")){
      if(activeLogTaskId===String(taskId))return;
      if(!uxDraft.close("taskLogModal",false,()=>{closeTaskLogModal(true);openTaskLogModal(taskId);}))return;
    }
    activeLogTaskId=String(taskId);if(unitReportRun)unitReportRun.current=unitReportRun.ids.indexOf(activeLogTaskId);createLogModal();
    ledgerReturn=monthContext;logField("taskLogLedgerBack").hidden=!monthContext;
    const doc=displayTaskText(taskDoc(t)),date=taskValue(t,"date","");
    logField("taskLogDocument").innerHTML=(doc&&date&&!/\b\d{1,2}\/\d{1,2}\/\d{4}\b/.test(doc)?html(doc)+" ngày "+html(fmt(date)):html(doc))+originalDocumentMarkup(t);
    const title=logField("taskLogConclusion");
    title.textContent=displayTaskText(taskValue(t,"task")||taskConclusion(t));title.setAttribute("aria-expanded","false");
    updateLogHeader(t);
    logField("taskLogFilter").value="";
    logField("taskDirectiveButton").hidden=!isOversightUser();
    const primary=logField("taskLogPrimary");primary.hidden=!isUnitUser()&&!isOversightUser();
    primary.textContent=isOversightUser()?"+ Ghi cập nhật":taskProgress.partner(t)?"+ Ý kiến phối hợp":"+ Báo cáo tiến độ";
    resetProgressForm(t);
    taskLogsLoading=true;renderTaskLogHistory();
    const drawer=logField("taskLogModal");
    if(!drawer.classList.contains("open")){
      logOpener=document.activeElement;drawer.inert=false;drawer.classList.add("open");logField("taskLogBackdrop").classList.add("open");lockScroll();
    }
    logField("taskLogScroll").scrollTop=0;
    drawer.querySelector(".progress-drawer-close").focus();
    try{await Promise.all([loadTaskLogs(taskId),loadTaskChangeHistory(taskId)]);}
    catch(error){if(activeLogTaskId===String(taskId))showModuleToast("Chưa tải được nhật ký",error.message);}
    finally{if(activeLogTaskId===String(taskId)){taskLogsLoading=false;renderTaskLogHistory();if(openForm){setProgressLogMode("report");const preset=typeof openForm==="object"?openForm.state:"";if(preset){logField("taskLogState").value=preset;syncProgressLogEvidence();}renderLogAssist(t);logField("taskLogContent")?.focus();}}}
  };
  window.closeTaskLogModal=function(discard=false){
    if(progressSaving||!uxDraft.close("taskLogModal",discard||!logMode,closeTaskLogModal))return false;
    const drawer=logField("taskLogModal");
    if(!drawer?.classList.contains("open"))return false;
    drawer.classList.remove("open");drawer.inert=true;logField("taskLogBackdrop").classList.remove("open");
    activeLogTaskId="";unlockScroll();
    if(unitReportRun&&!closingForReportRun)unitReportRun=null;
    if(logOpener?.isConnected)logOpener.focus({preventScroll:true});
    logOpener=null;return true;
  };
  function timelineRows(task){
    const rows=logsFor(task.id).slice().sort((a,b)=>String(b.created_at).localeCompare(String(a.created_at)));
    const oldNote=[task.redFlagNote,task.note].filter(Boolean).join("\n");
    if(oldNote||taskFlagged(task))rows.push({id:"legacy-note",entry_type:"chi_dao",content:oldNote||"Ghi chú cần theo dõi",author_name:"Ghi chú cần theo dõi"});
    return rows;
  }
  window.showProgressCorrection=id=>{
    logField("taskLogFilter").value="";renderTaskLogHistory();
    logField("progress-log-"+id)?.scrollIntoView({block:"nearest"});
  };
  function updateLogHeader(t){
    const co=taskCoUnits(t).map(taskUnitLabel).join(", "),deadline=taskDeadline(t);
    const chips=[taskUnit(t)&&"Chủ trì: "+taskUnitLabel(taskUnit(t)),co&&"Phối hợp: "+co,
      taskProgress.type(t)==="thuong_xuyen"?"Thường xuyên":deadline&&"Hạn: "+fmt(deadline),
      taskProgress.states[taskProgress.state(t)],taskValue(t,"vpduAssessment")];
    logField("taskLogChips").innerHTML=chips.map((label,i)=>label?`<span class="${i===0?"task-role-chip is-lead":i===1?"task-role-chip is-partner":i===3?"is-status":""}">${html(label)}</span>`:"").join("");
  }
  function renderLogMetrics(task,rows){
    const reports=rows.filter(entry=>reportTypes.has(logType(entry)));
    const fallback=!rows.some(entry=>entry.id!=="legacy-note")&&displayTaskText(task.result)?task.updatedAt:null;
    const latest=[task.latestProgressAt,fallback,...reports.map(entry=>entry.created_at)].map(logStamp).filter(Boolean)
      .map(t=>t.year+"-"+t.month+"-"+t.day).sort().at(-1);
    const days=latest?Math.max(0,Math.round((Date.parse(todayISO())-Date.parse(latest))/86400000)):null;
    const returned=Math.max(Number(task.soLanTraLai)||0,rows.filter(entry=>logType(entry)==="tra_lai").length);
    const values=[["Lần báo cáo",reports.length],["Cập nhật gần nhất",days===null?"—":days+" ngày",days>30?"is-warning":""],
      ["Trả lại",returned,returned?"is-error":""],["Gia hạn",task.lichSuGiaHan?.length||0]];
    logField("taskLogMetrics").innerHTML=values.map(([label,value,tone])=>`<div><span>${label}</span><b class="${tone||""}">${value}</b></div>`).join("");
  }
  function progressAuthor(entry,task){
    if(entry.id==="legacy-note")return "Ghi chú cần theo dõi";
    const key=logType(entry),legacy=logAuthor(entry);
    let identity=logRoles[entry.author_role]||({ "Quản trị hệ thống":"Quản trị","Văn phòng Đảng ủy":"Văn phòng Đảng ủy","Ủy ban Kiểm tra":"Ủy ban Kiểm tra" }[legacy.role]);
    if(!identity){
      const known=canonicalUnitValue(entry.author_unit|| (entry.author_id===currentProfile?.id?currentProfile?.unit_name:entry.author_name));
      if(known)identity=taskUnitLabel(known);
      else if(key==="phoi_hop")identity=taskCoUnits(task).length===1?taskUnitLabel(taskCoUnits(task)[0]):"Đơn vị phối hợp";
      else if(key==="phan_hoi")identity=entry.author_id===currentProfile?.id?currentProfile.unit_name:(!taskCoUnits(task).length?taskUnit(task):"Đơn vị");
      else identity=taskUnit(task);
    }
    const person=legacy.name&&legacy.name!=="Người dùng"&&legacy.name!==identity&&canonicalUnitValue(legacy.name)!==canonicalUnitValue(identity)?legacy.name:"";
    return [person,entry.author_position,identity].filter(Boolean).join(" · ");
  }
  function progressAuthorRole(entry,task){
    if(entry.author_role!=="unit")return "";
    const unit=canonicalUnitValue(entry.author_unit||(entry.author_id===currentProfile?.id?currentProfile?.unit_name:entry.author_name));
    const role=unit?(unit===taskUnit(task)?"lead":taskCoUnits(task).includes(unit)?"partner":""):
      reportTypes.has(logType(entry))?"lead":logType(entry)==="phoi_hop"?"partner":"";
    return role?`<b class="task-role-chip is-${role}">${role==="lead"?"Chủ trì":"Phối hợp"}</b>`:"";
  }
  function progressEvidence(entry){
    const number=entry.van_ban_so?.trim(),date=entry.van_ban_ngay?fmt(entry.van_ban_ngay):"";
    const summary=entry.van_ban_trich_yeu,link=entry.evidence_path||entry.evidence_url;
    const kind=number&&/-(BB|TB|BC|QĐ|KH)(?:\/|$)/i.exec(number)?.[1]?.toUpperCase();
    const kindName={BB:"Biên bản",TB:"Thông báo",BC:"Báo cáo",QĐ:"Quyết định",KH:"Kế hoạch"}[kind]||"Văn bản";
    const label=[number&&(/\bsố\s/i.test(number)?number:/^\d/.test(number)?kindName+" số "+number:number),
      date&&"ngày "+date].filter(Boolean).join(" ");
    const text=[label,summary].filter(Boolean).join(" – ")||entry.evidence_name||(link?"Mở tệp đính kèm":"");
    if(!text)return "";
    const body='<svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 1.5h5l3 3v10H4zM9 1.5v4h3M6 8.5h4m-4 3h4" fill="none" stroke="currentColor"/></svg>'+html(text);
    return link?`<button type="button" class="progress-evidence" data-log-id="${html(entry.id)}" onclick="openTaskEvidence(this.dataset.logId)">${body}</button>`:`<div class="progress-evidence">${body}</div>`;
  }
  window.renderTaskLogHistory=function(){
    const host=logField("taskLogHistory"),t=currentLogTask();if(!host||!t)return;
    const rows=taskLogsLoading?[]:timelineRows(t);
    renderLogMetrics(t,rows);
    if(taskLogsLoading){host.setAttribute("aria-busy","true");host.innerHTML='<div class="progress-log-skeleton" aria-hidden="true">'+("<i></i>".repeat(3))+'</div>';return;}
    host.removeAttribute("aria-busy");
    const filter=logField("taskLogFilter").value;
    const corrected=new Map(rows.filter(entry=>entry.corrects_log_id).reverse().map(entry=>[entry.corrects_log_id,entry.id]));
    let previous="";
    const merged=[...rows,...(coreHistory.get(String(t.id))||[])].sort((a,b)=>Date.parse(b.created_at)-Date.parse(a.created_at));
    const entryType=entry=>entry.entry_type==="core_change"?"core_change":logType(entry);
    const legacyText=displayTaskText(t.result);
    const counts=new Map();merged.forEach(entry=>{const k=entryType(entry);counts.set(k,(counts.get(k)||0)+1);});
    if(legacyText)counts.set("legacy_result",(counts.get("legacy_result")||0)+1);
    const tabLabel=k=>k==="legacy_result"?"Kết quả đã ghi nhận":k==="core_change"?"Điều chỉnh":logTypes[k]||k;
    const total=[...counts.values()].reduce((a,b)=>a+b,0);
    const tabsHost=logField("taskLogTabs");
    if(tabsHost){
      tabsHost.innerHTML=[["",`Tất cả`,total],...[...counts.entries()].map(([k,n])=>[k,tabLabel(k),n])]
        .map(([k,label,n])=>`<button type="button" role="tab" aria-selected="${filter===k}" data-log-tab="${html(k)}" class="${filter===k?"is-active":""}">${html(label)}<span>${n}</span></button>`).join("");
      tabsHost.hidden=total<2;
      tabsHost.querySelectorAll("[data-log-tab]").forEach(button=>{button.onclick=()=>{logField("taskLogFilter").value=button.dataset.logTab;renderTaskLogHistory();};});
    }
    host.innerHTML=merged.filter(entry=>!filter||entryType(entry)===filter).map(entry=>{
      const key=entryType(entry),date=logStamp(entry.created_at),period=date?date.month+"/"+date.year:"";
      const heading=period&&period!==previous?`<h4 class="progress-log-month">Tháng ${period}</h4>`:"";previous=period;
      if(key==="core_change")return heading+renderCoreHistoryItem(entry,date);
      const correction=corrected.get(entry.id), own=entry.author_id===currentProfile?.id&&!taskProgress.partner(t);
      return heading+`<article id="progress-log-${html(entry.id)}" class="task-progress-entry is-${key}${highlightedLog===entry.id?" is-new":""}">
        <time class="progress-log-date">${date?`<b>${date.day}</b><small>Thg ${Number(date.month)}</small><span>${date.hour}:${date.minute}</span>`:""}</time>
        <span class="progress-log-axis" aria-hidden="true"><i></i></span>
        <div class="progress-log-content"><header><b class="progress-log-tag">${logTypes[key]}</b>${progressAuthorRole(entry,t)}<span>${html(progressAuthor(entry,t))}</span>${date?`<span class="progress-log-meta-time">${date.hour}:${date.minute}</span>`:""}</header>
        <p class="${correction?"task-progress-corrected":""}">${html(entry.content)}</p>
        ${entry.han_che?`<p><b>Hạn chế:</b> ${html(entry.han_che)}</p>`:""}
        ${entry.kien_nghi?`<p><b>Kiến nghị:</b> ${html(entry.kien_nghi)}</p>`:""}
        ${progressEvidence(entry)}
        <div class="progress-log-links">
        ${correction?`<button type="button" data-log-id="${html(correction)}" onclick="showProgressCorrection(this.dataset.logId)">Xem mục đính chính</button>`:""}
        ${own?`<button type="button" data-log-id="${html(entry.id)}" onclick="setProgressLogMode('dinh_chinh',this.dataset.logId)">Đính chính</button>`:""}
        ${key==="chi_dao"&&entry.author_id&&isUnitUser()?'<button type="button" onclick="setProgressLogMode(\'phan_hoi\')">Phản hồi</button>':""}
        </div></div></article>`;
    }).join("");
    const legacy=displayTaskText(t.result);
    if(legacy&&(!filter||filter==="legacy_result")){
      const originalDate=t.updatedAt?fmt(t.updatedAt):"—";
      host.insertAdjacentHTML("beforeend",`<h4 class="progress-log-month">Trước khi áp dụng Nhật ký tiến độ</h4>
        <article class="task-progress-entry is-gia_han progress-legacy-result">
          <time class="progress-log-date">${t.updatedAt?(([d,m])=>`<b>${d}</b><small>Thg ${Number(m)}</small>`)(originalDate.split("/")):html(originalDate)}</time><span class="progress-log-axis" aria-hidden="true"><i></i></span>
          <div class="progress-log-content"><header><b class="progress-log-tag">Kết quả đã ghi nhận</b><span>${html(taskUnit(t))}</span></header><p>${html(legacy)}</p></div>
        </article>`);
    }
    if(!host.firstElementChild)host.innerHTML='<p class="progress-log-empty">Chưa có mục nhật ký.</p>';

  };
  function validateProgressFields(reporting){
    const messages={taskLogPeriod:"Chưa chọn kỳ báo cáo.",taskLogContent:logMode==="dinh_chinh"?"Chưa nhập lý do đính chính.":"Chưa nhập nội dung."};
    if(reporting&&logField("taskLogState").value==="de_nghi_ket_thuc"){
      messages.taskLogRefNumber="Chưa nhập số văn bản minh chứng.";messages.taskLogRefDate="Chưa nhập ngày văn bản minh chứng.";
    }
    let first;
    logField("taskProgressLogForm").querySelectorAll("[data-log-error]").forEach(node=>{
      const control=node.previousElementSibling;
      const message=!control.value.trim()?messages[control.id]:control.id==="taskLogRefDate"&&!control.closest("[hidden]")&&!dateInputToISO(control.value)?"Ngày văn bản không hợp lệ.":"";
      node.hidden=!message;
      node.textContent=message||"";
      if(message){control.setAttribute("aria-invalid","true");first||=control;}
      else control.removeAttribute("aria-invalid");
    });
    first?.focus();
    return !first;
  }
  window.submitTaskProgressLog=async function(event,form){
    event.preventDefault();const task=currentLogTask();if(!task||progressSaving||form.hidden)return;
    const reporting=logMode==="report"&&isUnitUser()&&!taskProgress.partner(task);
    if(!validateProgressFields(reporting))return;
    const button=form.querySelector("button[type=submit]");
    const value=id=>logField(id).value.trim()||null;
    const status=reporting?value("taskLogState"):null;
    const reportDetails=logMode==="report"&&!taskProgress.partner(task);
    const entry_type=logMode!=="report"?logMode:reporting&&status==="de_nghi_ket_thuc"?"de_nghi_ket_thuc":taskProgress.partner(task)?"phoi_hop":"cap_nhat";
    const file=logField("taskLogEvidenceFile").files[0];
    progressSaving=true;setSaveButtonBusy(button,true,"Đang lưu…");
    try{
      if(!databaseReady)throw Error("Chưa kết nối được hệ thống.");
      if(file&&uploadedEvidence?.file!==file){
        const safeName=file.name.normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-zA-Z0-9._-]+/g,"-");
        if(evidenceStore()){
          uploadedEvidence={file,path:await uploadEvidenceToStore(task,file)};
        }else{
          const path=`${task.id}/${currentProfile.id}/${Date.now()}-${safeName}`;
          const upload=await getSupabaseClient().storage.from("task-evidence").upload(path,file,{upsert:false});
          if(upload.error)throw upload.error;
          uploadedEvidence={file,path};
        }
      }
      const period=value("taskLogPeriod");
      const entry=await taskProgress.rpc("report_task_progress",{p_status:status,p_entry:{
        task_id:String(task.id),entry_type,content:value("taskLogContent"),ky_bao_cao:period,
        han_che:reportDetails?value("taskLogLimit"):null,kien_nghi:reportDetails?value("taskLogRecommendation"):null,
        van_ban_so:reportDetails?value("taskLogRefNumber"):null,van_ban_ngay:reportDetails?dateInputToISO(value("taskLogRefDate"))||null:null,van_ban_trich_yeu:reportDetails?value("taskLogRefSummary"):null,
        corrects_log_id:correctionId||null,evidence_path:file?uploadedEvidence.path:null,evidence_name:file?.name||null
      }});
      progressLogs=progressLogs.filter(item=>item.id!==entry.id);progressLogs.unshift(entry);gridLogPreviews.set(String(task.id),entry);
      if(status)task.tinhTrangThucHien=status;
      if(reporting&&["cap_nhat","de_nghi_ket_thuc"].includes(entry_type))unitReportTimes.set(String(task.id),entry.created_at);
      if(entry_type==="cap_nhat")Object.assign(task,{latestProgressSummary:entry.content,latestProgressAt:entry.created_at,latestProgressAuthor:entry.author_name,latestProgressUnit:currentProfile.unit_name,lastReportedPeriod:period,kyDaBaoCao:{...task.kyDaBaoCao,[period]:true}});
      progressSaving=false;resetProgressForm(task);
      logField("taskLogFilter").value="";uxDraft.capture("taskLogModal");
      highlightedLog=entry.id;
      renderTaskLogHistory();updateLogHeader(task);render();window.invalidateProgressLedger?.(period);
      const advanced=reporting&&advanceUnitReportRun(true);
      if(reporting&&!advanced)showModuleToast("Đã gửi báo cáo tiến độ","");
      if(advanced)return;
      const highlight=logField("progress-log-"+entry.id);
      highlight?.scrollIntoView({block:"nearest"});
      logField("taskLogPrimary").focus({preventScroll:true});
      window.setTimeout(()=>{
        if(highlightedLog===entry.id)highlightedLog=null;
        logField("progress-log-"+entry.id)?.classList.remove("is-new");
      },1500);
    }catch(error){uxDraft.failure("taskLogModal",()=>form.requestSubmit(),error);}
    finally{progressSaving=false;setSaveButtonBusy(button,false);}
  };
  // Kho lưu trữ R2: tệp mới gửi qua cổng lưu trữ; quyền do hệ thống kiểm tra ở máy chủ.
  const evidenceStore=()=>String(window.UBKT_LUU_TRU_URL||"").replace(/\/+$/,"");
  const evidenceMaxBytes=()=>evidenceStore()?25*1024*1024:10*1024*1024;
  async function storeToken(){
    const {data}=await getSupabaseClient().auth.getSession();
    const token=data?.session?.access_token;if(!token)throw Error("Phiên đăng nhập đã hết hạn.");
    return token;
  }
  async function storeError(response){
    let message="";try{message=(await response.json()).loi;}catch{}
    return Error(message||"Kho lưu trữ đang bận, vui lòng thử lại.");
  }
  async function uploadEvidenceToStore(task,file){
    const digest=await crypto.subtle.digest("SHA-256",await file.arrayBuffer());
    const sha=[...new Uint8Array(digest)].map(b=>b.toString(16).padStart(2,"0")).join("");
    const response=await fetch(evidenceStore()+"/minh-chung",{method:"POST",body:file,headers:{
      Authorization:"Bearer "+await storeToken(),"Content-Type":file.type||"application/octet-stream",
      "X-Task-Id":String(task.id),"X-File-Name":encodeURIComponent(file.name),"X-Content-Sha256":sha
    }});
    if(!response.ok)throw await storeError(response);
    return (await response.json()).path;
  }
  async function openStoredEvidence(log){
    const inline=/\.(pdf|jpe?g|png)$/i.test(log.evidence_name||log.evidence_path);
    const view=inline?window.open("","_blank"):null;
    try{
      if(!evidenceStore())throw Error("Chưa kết nối kho lưu trữ.");
      const response=await fetch(evidenceStore()+"/minh-chung?path="+encodeURIComponent(log.evidence_path),{headers:{Authorization:"Bearer "+await storeToken()}});
      if(!response.ok)throw await storeError(response);
      const url=URL.createObjectURL(await response.blob());
      if(view)view.location.href=url;
      else{const link=document.createElement("a");link.href=url;link.download=log.evidence_name||"minh-chung";document.body.append(link);link.click();link.remove();}
      window.setTimeout(()=>URL.revokeObjectURL(url),60000);
    }catch(error){view?.close();showModuleToast("Không mở được minh chứng",error.message);}
  }
  window.openTaskEvidence=async function(logId){
    const log=progressLogs.find(item=>String(item.id)===String(logId));if(!log)return;
    if(log.evidence_url){window.open(log.evidence_url,"_blank","noopener");return;}
    if(String(log.evidence_path||"").startsWith("r2:")){await openStoredEvidence(log);return;}
    if(log.evidence_path){const {data,error}=await getSupabaseClient().storage.from("task-evidence").createSignedUrl(log.evidence_path,300);if(error){showModuleToast("Không mở được minh chứng",error.message);return;}window.open(data.signedUrl,"_blank","noopener");}
  };

  const legacyApplyAccessControl=applyAccessControl;
  /** Ẩn mục menu ngoài phạm vi vai trò; nhãn nhóm chỉ hiện khi trong nhóm còn ít nhất một mục. */
  function applyNavigationScope(){
    const access=taskRoleAccess();
    const nav=document.querySelector("#sidebar .pm-sidebar-nav");if(!nav)return;
    let section=null,visibleInSection=0;
    const closeSection=()=>{if(section)section.hidden=section.hidden||visibleInSection===0;};
    [...nav.children].forEach(item=>{
      if(item.classList.contains("pm-nav-section")){closeSection();section=item;visibleInSection=0;if(access.pages!==null)item.hidden=false;return;}
      if(!item.classList.contains("nav-item"))return;
      const page=item.dataset.page;
      const allowed=page?canAccessPage(page):access.pages===null;
      if(!allowed)item.hidden=true;
      else if(access.pages!==null)item.hidden=false;
      if(!item.hidden)visibleInSection+=1;
    });
    closeSection();
    document.querySelectorAll("[data-full-access-only]").forEach(element=>{element.hidden=!access.tools;});
    document.querySelectorAll("[data-task-creator]").forEach(element=>{element.hidden=!access.addTask;});
    document.querySelectorAll("[data-task-oversight]").forEach(element=>{element.hidden=!isOversightUser();});
    document.querySelectorAll("[data-update-reviewer]").forEach(element=>{element.hidden=!access.review;});
  }
  applyAccessControl=function(){
    legacyApplyAccessControl();
    document.body.classList.toggle("task-grid-unit-mode",isUnitUser());
    const title=document.getElementById("taskGridTitle");
    if(title)title.textContent=isUnitUser()?`Nhiệm vụ của ${canonicalUnitValue(currentProfile?.unit_name)||"đơn vị"}`:"Danh sách nhiệm vụ";
    applyNavigationScope();
    const current=document.querySelector("section.page:not(.hidden)")?.id?.replace("page-","");
    if(current&&!canAccessPage(current))switchPage(current);
    if(window.location.hash)routeFromHash();
  };
  const PROGRESS_TRACKING_START=window.UBKT_PROGRESS_START||"2026-12";
  const ledgerYears=new Map();
  let ledgerScope="",ledgerYear=0,ledgerModel=null,ledgerReturn=null,ledgerCell=null,ledgerScroll=0;
  function progressMonth(value){
    const t=logStamp(value);
    return t?t.year+"-"+t.month:"";
  }
  function ledgerYearFromHash(){
    const match=/^#so-theo-doi(?:\/(\d{4}))?$/.exec(location.hash);
    return match?Number(match[1])||Number(taskProgress.month().slice(0,4)):0;
  }
  async function ledgerLogs(year){
    const profile=currentProfile,scope=[profile?.id,profile?.role,profile?.unit_name].join("|");
    if(ledgerScope!==scope){ledgerScope=scope;ledgerYears.clear();ledgerModel=null;}
    if(!ledgerYears.has(year)){
      const client=getSupabaseClient();
      const request=(async()=>{
        const rows=[];
        for(let offset=0;;offset+=1000){
          const {data,error}=await client.from("task_progress_logs")
            .select("task_id,entry_type,ky_bao_cao,created_at").like("ky_bao_cao",year+"-%")
            .order("created_at",{ascending:false}).order("id").range(offset,offset+999);
          if(error)throw error;
          rows.push(...data);
          if(data.length<1000)return rows;
        }
      })();
      ledgerYears.set(year,request);
      request.catch(()=>{if(ledgerYears.get(year)===request)ledgerYears.delete(year);});
    }
    return ledgerYears.get(year);
  }
  window.invalidateProgressLedger=period=>{
    if(period)ledgerYears.delete(Number(period.slice(0,4)));else ledgerYears.clear();
    if(ledgerYear&&(!period||period.startsWith(String(ledgerYear)+"-")))loadProgressLedger(ledgerYear);
  };
  function ledgerData(source,logs,year,currentMonth){
    const entries=new Map(),units=new Map();
    for(const log of logs){
      const id=String(log.task_id),current=entries.get(id)||{months:new Map(),paused:""};
      const period=log.ky_bao_cao;
      if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(period))continue;
      const month=current.months.get(period)||{report:"",returned:0};
      if(reportTypes.has(logType(log))&&String(log.created_at)>month.report)month.report=String(log.created_at);
      if(logType(log)==="tra_lai")month.returned++;
      if(logType(log)==="tam_dung"&&period>current.paused)current.paused=progressMonth(log.created_at)||period;
      current.months.set(period,month);entries.set(id,current);
    }
    const unitScope=isUnitUser()?canonicalUnitValue(currentProfile.unit_name):null;
    for(const task of source){
      const unit=taskUnit(task);
      if(!unit||(unitScope!==null&&canonicalUnitValue(unit)!==unitScope))continue;
      const id=String(task.id),entry=entries.get(id);
      const start=progressMonth(task.createdAt||task.date||task.created_at||taskCreatedDates.get(task))||currentMonth;
      const result=finalAssessment(task);
      const terminal=["Hoàn thành","Tạm dừng"].includes(result);
      const end=terminal?((result==="Tạm dừng"?entry?.paused:"")||progressMonth(task.vpduAssessmentAt||task.updatedAt)):"";
      if(terminal&&(!end||end<PROGRESS_TRACKING_START))continue;
      if(!units.has(unit))units.set(unit,Array.from({length:12},()=>({tasks:[],reported:0,returned:0})));
      const months=units.get(unit);
      for(let index=0;index<12;index++){
        const period=year+"-"+String(index+1).padStart(2,"0");
        if(period>currentMonth)break;
        if(period<PROGRESS_TRACKING_START)continue;
        const month=months[index],record=entry?.months.get(period);
        month.returned+=record?.returned||0;
        if((start&&start>period)||(end&&end<period))continue;
        const reported=Boolean(record?.report||task.kyDaBaoCao?.[period]===true);
        if(reported)month.reported++;
        month.tasks.push({task,reported,at:record?.report||(reported&&task.lastReportedPeriod===period?task.latestProgressAt:"")});
      }
    }
    if(unitScope&&!units.size)units.set(unitScope,Array.from({length:12},()=>({tasks:[],reported:0,returned:0})));
    return [...units].sort(([a],[b])=>a.localeCompare(b,"vi"));
  }
  function showLedgerView(active){
    logField("page-tasks").classList.toggle("is-progress-ledger",active);
    logField("progressLedger").hidden=!active;
    logField("progressLedgerSwitchList").setAttribute("aria-pressed",String(!active));
    logField("progressLedgerSwitchBook").setAttribute("aria-pressed",String(active));
  }
  window.switchProgressLedger=show=>{
    if(show){const hash="#so-theo-doi";if(location.hash===hash)resolveUxDeepLink();else location.hash=hash;}
    else {ledgerYear=0;history.replaceState(history.state,"","#tasks");showLedgerView(false);switchPage("tasks");}
  };
  window.changeProgressLedgerYear=value=>{
    const year=Number(value),current=Number(taskProgress.month().slice(0,4));
    if(!Number.isInteger(year)||year<1900||year>current)return;
    const hash="#so-theo-doi/"+year;
    if(location.hash!==hash)location.hash=hash;
  };
  async function loadProgressLedger(year){
    if(!window.uxTasksLoaded||!currentProfile||!canAccessPage("tasks"))return;
    const current=taskProgress.month(),yearInput=logField("progressLedgerYear");
    if(year<1900||year>Number(current.slice(0,4)))year=Number(current.slice(0,4));
    if(ledgerYear!==year){ledgerModel=null;ledgerYear=year;}
    const profile=currentProfile?.id;
    switchPage("tasks");showLedgerView(true);
    yearInput.max=current.slice(0,4);yearInput.value=year;
    const host=logField("progressLedgerTable");
    if(!ledgerModel||ledgerModel.profile!==profile){
      host.setAttribute("aria-busy","true");host.innerHTML='<div class="progress-log-skeleton" aria-hidden="true"><i></i><i></i><i></i></div>';
    }
    try{
      if(!databaseReady||!getSupabaseClient())throw Error("Chưa kết nối được hệ thống.");
      const logs=await ledgerLogs(year);
      if(ledgerYear!==year||currentProfile?.id!==profile||!ledgerYearFromHash())return;
      ledgerModel={profile,year,current,rows:ledgerData(activeTasks(),logs,year,current)};
      renderProgressLedger();
    }catch(error){
      if(ledgerYear===year&&currentProfile?.id===profile)host.innerHTML='<p class="progress-log-empty" role="alert">Chưa tải được sổ theo dõi.</p>';
    }finally{if(ledgerYear===year&&currentProfile?.id===profile)host.removeAttribute("aria-busy");}
  }
  window.renderProgressLedger=()=>{
    const model=ledgerModel;
    if(!model||model.year!==ledgerYear||model.profile!==currentProfile?.id)return;
    const end=model.year<Number(model.current.slice(0,4))?12:Math.max(6,Number(model.current.slice(5)));
    const all=logField("progressLedgerRange").value==="year";
    const months=Array.from({length:all?12:6},(_,i)=>all?i:end-6+i).filter(i=>model.year+"-"+String(i+1).padStart(2,"0")>=PROGRESS_TRACKING_START);
    const query=norm(logField("progressLedgerSearch").value);
    const totals=months.map(()=>({due:0,reported:0,returned:0}));
    function cell(month,index,unit){
      const period=model.year+"-"+String(index+1).padStart(2,"0");
      if(period>model.current||period<PROGRESS_TRACKING_START)return '<td></td>';
      const {due,reported,returned}=month;
      const state=!due?"none":!reported?"missing":reported===due?"complete":"partial";
      const value=due?reported+"/"+due:"—",title=returned?` title="Có ${returned} lần trả lại"`:"";
      const content=unit!==undefined&&(due||returned)?`<button type="button" data-unit="${unit}" data-month="${index}" aria-label="${html(model.rows[unit][0])}, tháng ${index+1}: ${value}" onclick="openProgressLedgerMonth(this)">${value}</button>`:value;
      return `<td class="progress-ledger-month is-${state}${returned?" has-return":""}"${title}>${content}</td>`;
    }
    const percentage=(reported,due)=>due?Math.round(100*reported/due)+"%":"—";
    const rows=model.rows.map(([unit,values],rowIndex)=>{
      if(query&&!norm(unit).includes(query))return "";
      let due=0,reported=0;
      const cells=months.map((index,col)=>{
        const row=values[index],count=row.tasks.length;
        due+=count;reported+=row.reported;
        totals[col].due+=count;totals[col].reported+=row.reported;totals[col].returned+=row.returned;
        return cell({...row,due:count},index,rowIndex);
      }).join("");
      return `<tr><th scope="row">${html(unit)}</th>${cells}<td>${percentage(reported,due)}</td></tr>`;
    }).join("");
    const sums=totals.reduce((sum,row)=>({due:sum.due+row.due,reported:sum.reported+row.reported}),{due:0,reported:0});
    logField("progressLedgerTable").innerHTML=`<table class="progress-ledger-table" aria-label="Sổ theo dõi tiến độ"><colgroup><col class="progress-ledger-unit-col">${months.map(()=>"<col>").join("")}<col></colgroup>
      <thead><tr><th scope="col">Đơn vị</th>${months.map(index=>`<th scope="col">T${index+1}</th>`).join("")}<th scope="col">Tỉ lệ</th></tr></thead>
      <tbody>${rows}</tbody><tfoot><tr><th scope="row">Tổng</th>${totals.map((row,col)=>cell(row,months[col])).join("")}<td>${percentage(sums.reported,sums.due)}</td></tr></tfoot></table>`;
  };
  function showLedgerMonth(rowIndex,month,restore=false){
    const row=ledgerModel?.rows[rowIndex],data=row?.[1][month];
    if(!data)return;
    if(!logField("progressMonthDrawer")){
      document.body.insertAdjacentHTML("beforeend",'<div id="progressMonthBackdrop" class="progress-drawer-veil" aria-hidden="true" onclick="closeProgressLedgerMonth()"></div><aside id="progressMonthDrawer" class="task-log-drawer" role="dialog" aria-modal="true" aria-labelledby="progressMonthTitle" inert><header class="progress-drawer-head"><h3 id="progressMonthTitle"></h3><button type="button" class="progress-drawer-close" aria-label="Đóng" onclick="closeProgressLedgerMonth()">×</button></header><div class="progress-drawer-scroll" id="progressMonthList"></div></aside>');
      document.addEventListener("keydown",event=>handleDrawerKeys(event,logField("progressMonthDrawer"),closeProgressLedgerMonth),true);
    }
    ledgerCell=[rowIndex,month];
    const key=String(month+1).padStart(2,"0")+"/"+ledgerYear;
    logField("progressMonthTitle").textContent=row[0]+" · Tháng "+key;
    const list=logField("progressMonthList");
    list.innerHTML=[false,true].map(reported=>{
      const group=data.tasks.filter(t=>t.reported===reported);
      return `<section class="progress-month-group"><h4>${reported?"Đã báo cáo":"Chưa báo cáo"} <span>${group.length}</span></h4>${group.map(({task,at})=>{
        const date=logStamp(at);
        return `<button type="button" class="progress-month-task" data-task-id="${html(task.id)}" onclick="openLedgerTaskLog(this)"><span><small>${html(displayTaskText(taskDoc(task)))}</small><span>${html(displayTaskText(task.task||taskConclusion(task)))}</span></span><time>${date?date.day+"/"+date.month+"/"+date.year:"—"}</time></button>`;
      }).join("")}</section>`;
    }).join("");
    const drawer=logField("progressMonthDrawer");drawer.inert=false;drawer.classList.add("open");logField("progressMonthBackdrop").classList.add("open");lockScroll();
    list.scrollTop=restore?ledgerScroll:0;
    drawer.querySelector(".progress-drawer-close").focus();
  }
  window.openProgressLedgerMonth=button=>showLedgerMonth(Number(button.dataset.unit),Number(button.dataset.month));
  window.closeProgressLedgerMonth=(restoreFocus=true)=>{
    const drawer=logField("progressMonthDrawer");
    if(!drawer?.classList.contains("open"))return;
    drawer.inert=true;drawer.classList.remove("open");logField("progressMonthBackdrop").classList.remove("open");unlockScroll();
    if(restoreFocus&&ledgerCell)document.querySelector(`#progressLedgerTable button[data-unit="${ledgerCell[0]}"][data-month="${ledgerCell[1]}"]`)?.focus({preventScroll:true});
  };
  window.openLedgerTaskLog=button=>{
    if(!ledgerCell)return;
    ledgerScroll=logField("progressMonthList").scrollTop;
    const cell=ledgerCell;
    closeProgressLedgerMonth();
    openTaskLogModal(button.dataset.taskId,cell);
  };
  window.returnToLedgerMonth=(discard=false)=>{
    const cell=ledgerReturn;
    if(!cell||progressSaving||!uxDraft.close("taskLogModal",discard||!logMode,returnToLedgerMonth))return;
    if(!closeTaskLogModal(true))return;
    showLedgerMonth(...cell,true);
  };
  const PAGE_IDS=["dashboard","tasks","resolutions","chuong-trinh","theo-doi","doi-chieu","opinion","conclusions","baseorgs","accounts","approvals"];
  window.openDirectiveNotice=id=>{
    const item=systemNotifications.find(row=>String(row.id)===String(id));
    if(!item?.action_page?.startsWith("#nhiem-vu/"))return;
    const taskId=item.action_page.slice(10);closeAlertsModal();
    window.openProgressFromNotice=taskId;
    const hash=uxItemHash("nhiem-vu",taskId);
    if(location.hash===hash)resolveUxDeepLink();else location.hash=hash;
  };
  function pageScopeMessage(){
    if(isVpduUser())return ["Không thuộc phạm vi tài khoản","Tài khoản Văn phòng Đảng ủy dùng Tổng quan, Tab Nhiệm vụ, Theo dõi Nghị quyết, Kiểm tra, giám sát và Duyệt cập nhật tiến độ."];
    return ["Không có quyền truy cập","Tài khoản chưa được cấp quyền cho khu vực này."];
  }
  const legacySwitchPage=switchPage;
  switchPage=function(page){
    if(isRetiredDashboardPage(page))page="dashboard";
    const access=taskRoleAccess();
    if(!PAGE_IDS.includes(page))page=access.pages?.[0]||"dashboard";
    if(currentProfile&&!canAccessPage(page)){
      if(!isUnitUser()){const [title,body]=pageScopeMessage();showModuleToast(title,body);}
      page=access.pages?.[0]||"tasks";
    }
    legacySwitchPage(page);
    if(page==="tasks"&&!ledgerYearFromHash())showLedgerView(false);
  };
  /** Lớp chặn thứ hai: trang đang hiện phải thuộc phạm vi vai trò, kể cả khi bị bật bằng URL (#accounts), console hay mã khác. */
  function enforceVisiblePageScope(){
    if(!currentProfile)return;
    const visible=document.querySelector("#appScreen section.page:not(.hidden)");
    const page=visible?.id?.replace("page-","");
    if(page&&!canAccessPage(page))switchPage(page);
  }
  const legacyRenderForScope=render;
  render=function(...args){enforceVisiblePageScope();return legacyRenderForScope.apply(this,args);};
  window.uxItemHash=function(kind,id){return "#"+kind+"/"+encodeURIComponent(String(id)).replace(/\x27/g,"%27");};
  window.resolveUxDeepLink=function(){
    const match=/^#(nhiem-vu|de-nghi)\/([^/]+)$/.exec(location.hash);
    if(ledgerYearFromHash()){loadProgressLedger(ledgerYearFromHash());return;}
    if(!match||!currentProfile||!window.uxTasksLoaded)return;
    let id="";try{id=decodeURIComponent(match[2]);}catch{}
    if(match[1]==="nhiem-vu"&&canAccessPage("tasks")){
      const task=activeTasks().find(item=>String(item.id)===id);
      const unit=canonicalUnitValue(currentProfile.unit_name);
      if(task&&(!isUnitUser()||[taskUnit(task),...taskCoUnits(task)].some(value=>canonicalUnitValue(value)===unit))){
        openTaskGridView({taskId:id,sheet:isOversightUser()?taskUnit(task):"all",role:"both"});
        window.openProgressFromNotice=null;openTaskLogModal(id);return;
      }
    }else if(match[1]==="de-nghi"&&canAccessPage("approvals")&&canReviewTaskUpdates()&&taskUpdateRequests.some(row=>String(row.id)===id)){
      switchPage("approvals");openTaskApprovalModal(id);return;
    }
    showModuleToast("Không mở được mục này (đã xóa hoặc tài khoản không có quyền xem).","");
  };
  window.openUxItem=function(hash){
    if(location.hash===hash)resolveUxDeepLink();else location.hash=hash;
  };
  function routeFromHash(){
    if(ledgerYearFromHash()){resolveUxDeepLink();return;}
    if(ledgerYear){ledgerYear=0;showLedgerView(false);}
    if(/^#(?:nhiem-vu|de-nghi)\//.test(location.hash)){resolveUxDeepLink();return;}
    const page=String(window.location.hash||"").replace(/^#(page-)?/,"").trim();
    if(isRetiredDashboardPage(page)){
      history.replaceState(null,"","#dashboard");
      if(currentProfile)switchPage("dashboard");
    }else if(page&&PAGE_IDS.includes(page)&&currentProfile)switchPage(page);
  }
  window.addEventListener("hashchange",routeFromHash);
  routeFromHash();

  const legacyBuildWorkflowNotifications=buildWorkflowNotifications;
  const noticeAction=item=>item.action_page==="nhac-bao-cao-tuan"?"closeAlertsModal();showUnitWeekMissing()"
    :item.action_page?.startsWith("#nhiem-vu/")?"openDirectiveNotice("+JSON.stringify(item.id).replace(/"/g,"&quot;")+")"
    :item.task_id?uxNotificationAction("nhiem-vu",item.task_id):item.request_id&&canReviewTaskUpdates()?uxNotificationAction("de-nghi",item.request_id)
    :"closeAlertsModal();switchPage(&quot;"+(["tasks","approvals","dashboard","resolutions"].includes(item.action_page)?item.action_page:"tasks")+"&quot;)";
  buildWorkflowNotifications=function(){
    const dbItems=systemNotifications.filter(item=>!item.dismissed_at).map(item=>({id:`system-${item.id}`,category:item.category||"system",icon:"task",title:item.title,body:item.body,detail:item.read_at?"Đã xem":"Chưa xem",status:item.read_at?"recorded":"pending",statusLabel:item.read_at?"Đã xem":"Mới",tone:item.read_at?"is-neutral":"is-pending",time:item.created_at,actionLabel:item.action_page==="resolutions"?"Mở theo dõi Nghị quyết":"Mở bảng nhiệm vụ",action:noticeAction(item)}));
    return [...dbItems,...legacyBuildWorkflowNotifications()].sort((a,b)=>(Date.parse(b.time||"")||0)-(Date.parse(a.time||"")||0));
  };

  /* ===== Trung tâm thông báo (chuông) ===== */
  const noticeUserKey=()=>currentProfile?.id||currentProfile?.email||currentUser?.username||"local";
  const noticeHiddenKey=()=>`ubkt_notice_hidden_${noticeUserKey()}`;
  const noticeReadKey=()=>`ubkt_notification_read_${noticeUserKey()}`;
  const noticeLastRead=()=>{try{return Date.parse(localStorage.getItem(noticeReadKey())||"")||0;}catch{return 0;}};
  const noticeHidden=()=>{try{return new Set(JSON.parse(localStorage.getItem(noticeHiddenKey())||"[]"));}catch{return new Set();}};
  const saveNoticeHidden=set=>{try{localStorage.setItem(noticeHiddenKey(),JSON.stringify([...set].slice(-600)));}catch{}};
  let noticeFilter="all";
  function noticeItems(){
    const hidden=noticeHidden(),lastRead=noticeLastRead();
    const system=systemNotifications.filter(item=>!item.dismissed_at).map(item=>({key:"s:"+item.id,dbId:item.id,category:item.category||"task-updates",
      title:item.title,body:item.body,time:item.created_at,unread:!item.read_at,todo:false,action:noticeAction(item)}));
    const workflow=legacyBuildWorkflowNotifications().filter(item=>!hidden.has(item.id)).map(item=>{
      const todo=item.category!=="project-activity"&&item.status==="pending";
      return {key:"w:"+item.id,legacyId:item.id,category:item.category,title:item.title,body:item.body||item.detail||"",time:item.time,
        unread:!todo&&(Date.parse(item.time||"")||0)>lastRead,todo,action:item.action||""};
    });
    return [...system,...workflow].sort((a,b)=>(Date.parse(b.time||"")||0)-(Date.parse(a.time||"")||0));
  }
  const noticeCount=()=>noticeItems().filter(item=>item.unread||item.todo).length;
  function noticeWhen(value){
    const time=Date.parse(value||"");if(!time)return "";
    const diff=(Date.now()-time)/60000,date=new Date(time),hm=date.toLocaleTimeString("vi-VN",{hour:"2-digit",minute:"2-digit"});
    if(diff<1)return "Vừa xong";if(diff<60)return Math.floor(diff)+" phút trước";
    const today=new Date();today.setHours(0,0,0,0);
    if(time>=+today)return hm;if(time>=+today-864e5)return "Hôm qua "+hm;
    return date.toLocaleDateString("vi-VN",{day:"2-digit",month:"2-digit",year:"numeric"});
  }
  function noticeGroup(value){
    const time=Date.parse(value||"")||0,today=new Date();today.setHours(0,0,0,0);
    return time>=+today?"Hôm nay":time>=+today-864e5?"Hôm qua":time>=+today-6*864e5?"7 ngày qua":"Trước đó";
  }
  const NOTICE_ICONS={accounts:'<path d="M16 19v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1"/><circle cx="9.5" cy="7" r="3.5"/><path d="M19 8v6M22 11h-6"/>',
    "task-updates":'<path d="M9 5h10M9 12h10M9 19h10"/><path d="m3.5 5 1 1 2-2M3.5 12l1 1 2-2M3.5 19l1 1 2-2"/>',
    "project-activity":'<path d="M3 12h4l3-8 4 16 3-8h4"/>'};
  function noticePanel(){
    let panel=document.getElementById("noticeCenter");
    if(panel)return panel;
    panel=document.createElement("section");panel.id="noticeCenter";panel.className="notice-center";panel.hidden=true;
    panel.setAttribute("role","dialog");panel.setAttribute("aria-label","Thông báo");
    document.body.append(panel);
    panel.addEventListener("click",event=>{
      const control=event.target.closest("[data-notice]");if(!control)return;
      const act=control.dataset.notice,key=control.closest("[data-key]")?.dataset.key;
      if(act==="close")closeAlertsModal();
      else if(act==="filter"){noticeFilter=control.dataset.value;renderNoticeCenter();}
      else if(act==="read-all")markNotices(noticeItems().filter(item=>item.unread));
      else if(act==="clear-read")dismissNotices(noticeItems().filter(item=>!item.unread&&!item.todo));
      else if(act==="delete"){const item=noticeItems().find(row=>row.key===key);if(item)dismissNotices([item]);}
      else if(act==="open"){const item=noticeItems().find(row=>row.key===key);if(item?.unread)markNotices([item],true);}
    });
    document.addEventListener("keydown",event=>{if(event.key==="Escape"&&!panel.hidden)closeAlertsModal();});
    document.addEventListener("mousedown",event=>{
      if(panel.hidden||panel.contains(event.target)||event.target.closest('[onclick^="openAlertsModal"]'))return;
      closeAlertsModal();
    });
    window.addEventListener("resize",()=>{if(!panel.hidden)placeNoticeCenter();});
    return panel;
  }
  function placeNoticeCenter(){
    const panel=noticePanel(),bell=document.querySelector('[onclick^="openAlertsModal"]');
    if(!bell||innerWidth<640){panel.style.removeProperty("top");panel.style.removeProperty("right");return;}
    const rect=bell.getBoundingClientRect();
    panel.style.top=Math.round(rect.bottom+8)+"px";
    panel.style.right=Math.max(12,Math.round(innerWidth-rect.right-8))+"px";
  }
  function renderNoticeCenter(){
    const panel=noticePanel(),items=noticeItems();
    const unread=items.filter(item=>item.unread).length,todo=items.filter(item=>item.todo).length;
    const visible=noticeFilter==="unread"?items.filter(item=>item.unread):noticeFilter==="todo"?items.filter(item=>item.todo):items;
    const tabs=[["all","Tất cả",items.length],["unread","Chưa đọc",unread],...(todo||noticeFilter==="todo"?[["todo","Cần xử lý",todo]]:[])];
    let lastGroup="";
    const rows=visible.slice(0,120).map(item=>{
      const group=noticeGroup(item.time),heading=group!==lastGroup?`<h4 class="notice-group">${escapeHtml(group)}</h4>`:"";lastGroup=group;
      const icon=NOTICE_ICONS[item.category]||NOTICE_ICONS["task-updates"];
      return `${heading}<article class="notice-item${item.unread?" is-unread":""}${item.todo?" is-todo":""}" data-key="${escapeHtml(item.key)}">
        <span class="notice-icon is-${escapeHtml(item.category)}" aria-hidden="true"><svg viewBox="0 0 24 24">${icon}</svg></span>
        <button type="button" class="notice-main" data-notice="open" onclick="${item.action}">
          <strong>${escapeHtml(item.title||"Thông báo")}</strong>
          ${item.body?`<span class="notice-body">${escapeHtml(item.body)}</span>`:""}
          <time>${escapeHtml(noticeWhen(item.time))}${item.todo?' · <b>Cần xử lý</b>':""}</time>
        </button>
        ${item.todo?"":`<button type="button" class="notice-delete" data-notice="delete" title="Xóa thông báo" aria-label="Xóa thông báo"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button>`}
        ${item.unread?'<span class="notice-dot" aria-label="Chưa đọc"></span>':""}
      </article>`;
    }).join("");
    const empty=noticeFilter==="unread"?"Không có thông báo chưa đọc.":noticeFilter==="todo"?"Không có việc cần xử lý.":"Không có thông báo.";
    panel.innerHTML=`<header class="notice-head">
        <h3>Thông báo${unread?`<span>${unread} mới</span>`:""}</h3>
        <div class="notice-tools">
          <button type="button" class="notice-link" data-notice="read-all"${unread?"":" disabled"}>Đánh dấu đã đọc</button>
          <button type="button" class="notice-tool" data-notice="clear-read" title="Xóa các thông báo đã đọc" aria-label="Xóa các thông báo đã đọc"><svg viewBox="0 0 24 24"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg></button>
          <button type="button" class="notice-tool" data-notice="close" title="Đóng" aria-label="Đóng"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
        </div>
      </header>
      <nav class="notice-tabs" role="tablist">${tabs.map(([value,label,count])=>`<button type="button" role="tab" data-notice="filter" data-value="${value}" aria-selected="${noticeFilter===value}">${label}${count?`<span>${count}</span>`:""}</button>`).join("")}</nav>
      <div class="notice-list">${rows||`<p class="notice-empty">${empty}</p>`}</div>`;
    renderNoticeBadge();
  }
  function renderNoticeBadge(){
    const dot=document.getElementById("pmAlertDot");if(!dot)return;
    const count=noticeCount();
    dot.textContent=count>99?"99+":String(count);dot.hidden=count===0;
    dot.parentElement?.setAttribute("title",count?`${count} thông báo mới`:"Thông báo");
  }
  function markNotices(items,quiet){
    const readAt=new Date().toISOString(),ids=items.filter(item=>item.dbId!=null).map(item=>item.dbId);
    if(items.some(item=>item.legacyId))try{localStorage.setItem(noticeReadKey(),readAt);}catch{}
    systemNotifications.forEach(item=>{if(ids.includes(item.id))item.read_at=readAt;});
    if(ids.length&&databaseReady)getSupabaseClient().from("system_notifications").update({read_at:readAt}).in("id",ids).then(()=>{});
    if(!quiet)renderNoticeCenter();else renderNoticeBadge();
  }
  function dismissNotices(items){
    if(!items.length)return;
    const at=new Date().toISOString(),ids=items.filter(item=>item.dbId!=null).map(item=>item.dbId),hidden=noticeHidden();
    items.filter(item=>item.legacyId).forEach(item=>hidden.add(item.legacyId));saveNoticeHidden(hidden);
    const backup=systemNotifications.filter(item=>ids.includes(item.id)).map(item=>({...item}));
    systemNotifications.forEach(item=>{if(ids.includes(item.id))item.dismissed_at=at;});
    renderNoticeCenter();
    if(ids.length&&databaseReady)getSupabaseClient().from("system_notifications").update({dismissed_at:at,read_at:at}).in("id",ids).then(({error})=>{
      if(!error)return;
      backup.forEach(old=>{const item=systemNotifications.find(row=>row.id===old.id);if(item)Object.assign(item,old);});
      renderNoticeCenter();showModuleToast?.("Chưa xóa được thông báo","Vui lòng thử lại sau.");
    });
  }
  openAlertsModal=async function(){
    const panel=noticePanel();
    if(!panel.hidden){closeAlertsModal();return;}
    noticeFilter="all";placeNoticeCenter();panel.hidden=false;renderNoticeCenter();
    if((typeof canReviewTaskUpdates==="function"?canReviewTaskUpdates():isAdminUser())&&typeof loadAdminQueues==="function"){
      try{await loadAdminQueues(false);}catch{}
      if(!panel.hidden)renderNoticeCenter();
    }
  };
  closeAlertsModal=function(){const panel=document.getElementById("noticeCenter");if(panel)panel.hidden=true;};
  const legacyChrome=renderProjectManagerChrome;
  renderProjectManagerChrome=function(...args){const result=legacyChrome.apply(this,args);renderNoticeBadge();return result;};

  function installRoleOptions(){
    const role=document.getElementById("userEditRole");if(!role||role.querySelector('option[value="vpdu"]'))return;
    role.insertAdjacentHTML("beforeend",'<option value="vpdu">Văn phòng Đảng ủy</option><option value="ubkt">Ủy ban Kiểm tra</option>');
  }
  const legacyOpenUserEditModal=openUserEditModal;
  openUserEditModal=function(userId,statusOverride=""){
    if(!isSystemAdminUser()){
      showModuleToast("Chỉ Quản trị được cấp quyền","Văn phòng Đảng ủy và Ủy ban Kiểm tra được xem danh sách nhưng không thay đổi quyền tài khoản.");
      return;
    }
    legacyOpenUserEditModal(userId,statusOverride);installRoleOptions();const profile=adminAccounts.find(item=>item.id===userId);if(profile&&["vpdu","ubkt"].includes(profile.role)){userEditRole.value=profile.role;syncUserEditRoleFields(false);}
  };
  syncUserEditRoleFields=function(restoreUnit=true){
    const role=document.getElementById("userEditRole")?.value||"unit";const select=document.getElementById("userEditUnit");if(!select)return;const oversight=role!=="unit";
    if(oversight){const value=canonicalUnitValue(select.value);if(value)select.dataset.lastUnit=value;select.value="";select.disabled=true;}else{select.disabled=false;if(restoreUnit&&!canonicalUnitValue(select.value))select.value=canonicalUnitValue(select.dataset.lastUnit||document.getElementById("userEditRequestedUnit")?.value||"");}
    document.getElementById("userEditUnitField")?.classList.toggle("is-disabled",oversight);if(document.getElementById("userEditUnitRequired"))document.getElementById("userEditUnitRequired").hidden=oversight;
    const help=document.getElementById("userEditUnitHelp");if(help)help.textContent=oversight?"Vai trò này được xem và thao tác dữ liệu quản lý trên toàn hệ thống.":"Tài khoản đơn vị chỉ xem nhiệm vụ được giao cho đơn vị này.";
  };
  saveUserProfileEdit=async function(){
    if(!isSystemAdminUser())return;const role=userEditRole.value;const decision=userEditStatus.value;const unit=role==="unit"?canonicalUnitValue(userEditUnit.value):"";
    if(decision==="approved"&&role==="unit"&&!unit){showModuleToast("Thiếu đơn vị được cấp quyền","Vui lòng chọn đơn vị trước khi kích hoạt tài khoản.");return;}
    const {error}=await getSupabaseClient().rpc("set_user_account_access",{p_user_id:userEditId.value,p_role:role,p_decision:decision,p_unit_name:unit||null,p_note:userEditNote.value.trim()||null});
    if(error){showModuleToast("Chưa lưu được người dùng",error.message);return;}closeUserEditModal();await loadAdminQueues(false);showModuleToast("Đã cập nhật quyền tài khoản","Vai trò và phạm vi truy cập mới đã có hiệu lực.");
  };

  document.addEventListener("DOMContentLoaded",()=>{createLogModal();installRoleOptions();installTaskSheetInteractions();});
})();
