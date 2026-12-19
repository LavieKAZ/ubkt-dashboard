(() => {
  const states={chua_trien_khai:"Chưa triển khai",dang_thuc_hien:"Đang thực hiện",de_nghi_ket_thuc:"Đề nghị kết thúc"};
  const type=t=>t.loaiNhiemVu||(!t.deadline||t.horizon==="dài hạn/nhiệm kỳ"?"thuong_xuyen":"co_thoi_han");
  const state=t=>t.tinhTrangThucHien||({"hoàn thành":"de_nghi_ket_thuc","đang thực hiện":"dang_thuc_hien"}[String(t.status).toLowerCase()]||"chua_trien_khai");
  const month=()=>todayISO().slice(0,7);
  const manager=()=>["admin","vpdu"].includes(currentProfile?.role);
  const partner=t=>isUnitUser()&&canonicalUnitValue(t.unit)!==canonicalUnitValue(currentProfile.unit_name)&&taskCoUnits(t).includes(canonicalUnitValue(currentProfile.unit_name));
  const get=id=>tasks.find(t=>String(t.id)===String(id));
  const esc=value=>{const span=document.createElement("span");span.textContent=String(value??"");return span.innerHTML.replaceAll('"','&quot;');};
  /* Không hiện nguyên văn lỗi kỹ thuật của cơ sở dữ liệu (tên bảng, chính sách, cột) cho người dùng. */
  function friendlyError(e){
    const text=String(e?.message||e||"").trim();
    if(!text)return "Chưa lưu được thay đổi.";
    if(/row-level security|violates|permission denied|policy|relation |column |function |schema |syntax|JWT|PGRST|duplicate key|null value|invalid input|constraint|42501|23505|23503|23514/i.test(text)){
      if(/duplicate key|23505/i.test(text))return "Nội dung đã có trên hệ thống.";
      if(/permission|42501|row-level|policy|JWT/i.test(text))return "Tài khoản không có quyền thực hiện thao tác này.";
      return "Chưa lưu được thay đổi. Đề nghị kiểm tra lại thông tin đã nhập.";
    }
    return text;
  }
  async function rpc(name,args){
    const client=getSupabaseClient();
    if(!databaseReady||!client)throw Error("Chưa kết nối được hệ thống.");
    const result=await client.rpc(name,args);
    if(result.error)throw result.error;
    return result.data;
  }
  function dialog(title,fields,submit,button="Lưu",{cancel="Hủy",onClose}={}){
    const box=document.createElement("dialog");box.className="task-progress-dialog modal-card";
    box.setAttribute("aria-label",title);
    box.innerHTML='<form><h3>'+esc(title)+'</h3>'+fields+'<p role="alert" hidden></p><footer><button type="button" class="btn btn-ghost">'+esc(cancel)+'</button><button type="submit" class="btn btn-primary">'+esc(button)+'</button></footer></form>';
    const form=box.querySelector("form"),save=form.querySelector('[type="submit"]'),error=form.querySelector('[role="alert"]');
    box.addEventListener("close",()=>{box.remove();onClose?.();},{once:true});
    box.addEventListener("cancel",event=>{if(save.disabled)event.preventDefault();});
    form.querySelector('[type="button"]').onclick=()=>box.close();
    form.onsubmit=async event=>{
      event.preventDefault();if(save.disabled)return;
      save.disabled=true;save.textContent="Đang lưu…";form.querySelector('[type="button"]').disabled=true;error.hidden=true;
      try{const result=await submit(new FormData(form));if(result!==false)box.close();}
      catch(e){error.textContent=friendlyError(e);error.hidden=false;}
      finally{save.disabled=false;save.textContent=button;form.querySelector('[type="button"]').disabled=false;}
    };
    document.body.append(box);box.showModal();return box;
  }
  function ask(title,message,action){
    return new Promise(resolve=>{
      let accepted=false;
      dialog(title,"<p>"+esc(message)+"</p>",()=>{accepted=true;},action,{cancel:"Quay lại",onClose:()=>resolve(accepted)});
    });
  }
  function monthOptions(selected=month()){
    const [year,currentMonth]=month().split("-").map(Number);
    return Array.from({length:12},(_,offset)=>{
      const date=new Date(year,currentMonth-1-offset,1);
      const number=String(date.getMonth()+1).padStart(2,"0"), label=number+"/"+date.getFullYear();
      const value=date.getFullYear()+"-"+number;
      return `<option value="${value}"${value===selected?" selected":""}>Tháng ${label}</option>`;
    }).join("");
  }
  function staleDays(task){
    if(type(task)!=="thuong_xuyen"&&(state(task)!=="dang_thuc_hien"||["Hoàn thành","Tạm dừng","Không hoàn thành"].includes(task.vpduAssessment)))return 0;
    const start=task.latestProgressAt||task.createdAt||task.created_at||task.date||task.meet||taskCreatedDates.get(task);
    const stamp=start?parseDate(String(start).slice(0,10))?.getTime():null;
    if(stamp==null)return 0;
    const days=Math.floor((parseDate(todayISO()).getTime()-stamp)/86400000);
    return days>30?days:0;
  }
  window.taskProgress={states,type,state,month,monthOptions,manager,partner,dialog,ask,rpc,staleDays,friendlyError};
  window.syncTaskTypeForm=()=>{
    const select=document.getElementById("inTaskProgressType");
    const input=document.getElementById("inDeadline");const disabled=select.value==="thuong_xuyen";
    input.disabled=disabled;input.required=select.value==="co_thoi_han";
    document.getElementById("taskDeadlineRequired").hidden=!input.required;
    if(disabled){input.value="";input.setCustomValidity("");}
    input.placeholder=disabled?"—":"dd/mm/yyyy";
    input.dispatchEvent(new Event("input",{bubbles:true}));
  };
  window.openTaskExtension=id=>{
    const t=get(id);
    if(!t||!isUnitUser()||partner(t)||!t.deadline||type(t)!=="co_thoi_han")return;
    const currentDays=diffDays(t.deadline),currentLabel=fmt(t.deadline),late=currentDays!==null&&currentDays<0;
    const box=dialog("Đề nghị gia hạn",`<p class="task-extension-current">Hạn hiện tại: <b>${esc(currentLabel)}</b>${late?` <span class="task-extension-late">Quá hạn ${-currentDays} ngày</span>`:""}</p><label>Hạn mới<input name="deadline" data-extension-date data-inline-date type="text" inputmode="numeric" maxlength="10" placeholder="dd/mm/yyyy" class="field date-input-vi" required><span class="task-inline-error" data-extension-error hidden></span></label><label>Lý do<textarea name="reason" class="field" required></textarea></label>`,async fields=>{
      const input=box.querySelector('[name="deadline"]'),inline=box.querySelector("[data-extension-error]"),han_moi=dateInputToISO(fields.get("deadline")),ly_do=fields.get("reason").trim();
      const message=!han_moi?"Ngày không hợp lệ":han_moi<=dateInputToISO(t.deadline)?"Hạn mới phải sau hạn hiện tại":"";
      inline.textContent=message;inline.hidden=!message;input.setAttribute("aria-invalid",message?"true":"false");
      if(message||!ly_do)return false;
      if(!databaseReady)throw Error("Chưa kết nối được hệ thống.");
      const {data,error}=await getSupabaseClient().from(DB_TABLES.updateRequests).insert({task_id:String(id),requested_by:currentProfile.id,unit_name:currentProfile.unit_name,proposed_data:{loai:"gia_han",han_moi,ly_do},status:"pending"}).select().single();
      if(error)throw error;
      taskUpdateRequests.unshift(data);render();showModuleToast("Đã gửi đề nghị gia hạn","");
    },"Gửi đề nghị");
    const deadline=box.querySelector('[name="deadline"]');deadline.addEventListener("input",()=>{box.querySelector("[data-extension-error]").hidden=true;deadline.removeAttribute("aria-invalid");});deadline.addEventListener("blur",()=>{const value=dateInputToISO(deadline.value),message=!value?"Ngày không hợp lệ":value<=dateInputToISO(t.deadline)?"Hạn mới phải sau hạn hiện tại":"",error=box.querySelector("[data-extension-error]");error.textContent=message;error.hidden=!message;deadline.toggleAttribute("aria-invalid",!!message);});
  };
  window.pauseProgressTask=id=>{
    const t=get(id);if(!t||!manager())return;
    dialog("Tạm dừng nhiệm vụ",'<label>Lý do<textarea name="reason" class="field" required></textarea></label>',async values=>{
      const content=values.get("reason").trim();if(!content)throw Error("Đề nghị nhập lý do.");
      await rpc("report_task_progress",{p_entry:{task_id:String(id),entry_type:"tam_dung",content,ky_bao_cao:month()}});
      Object.assign(t,{vpduAssessment:"Tạm dừng",lyDoTamDung:content});render();
    },"Tạm dừng");
  };
  window.assessRecurringTask=id=>{
    const t=get(id);if(!t||currentProfile?.role!=="vpdu"||type(t)!=="thuong_xuyen")return;
    const renderResult=(result,name)=>`<label><input type="radio" name="result" value="${name}" required${name===result?" checked":""}><span>${name}</span></label>`;
    const fields='<label>Kỳ báo cáo<select name="month" class="field" required>'+monthOptions()+'</select></label>'
      +'<fieldset class="progress-assessment-options"><legend>Kết quả thẩm định</legend>'
      +["Đạt","Chưa đạt"].map(value=>renderResult(t.danhGiaKy?.[month()],value)).join("")+'</fieldset>';
    dialog("Thẩm định theo tháng",fields,async values=>{
      const data=await rpc("assess_task_period",{p_task_id:String(id),p_ky:values.get("month"),p_value:values.get("result")});
      Object.assign(t,data);render();
    },"Xác nhận kết quả");
  };
  window.showTaskTypeReview=()=>{
    if(!manager())return;
    const rows=tasks.filter(t=>t.canRaSoatLoai===true&&String(t.is_deleted)!=="true");
    dialog("Cần rà soát loại nhiệm vụ",rows.length?'<fieldset><legend>Xác nhận loại nhiệm vụ</legend>'+rows.map(t=>'<label class="task-type-review-row"><input type="checkbox" name="ids" value="'+esc(t.id)+'"><span>'+esc(t.doc)+' · '+esc(t.task||t.conclusion)+'<br><b>'+(type(t)==="thuong_xuyen"?"Thường xuyên":"Có thời hạn")+'</b></span></label>').join("")+'</fieldset>':'<p>Không có nhiệm vụ cần rà soát.</p>',async values=>{
      if(!rows.length)return;
      const ids=values.getAll("ids");if(!ids.length)throw Error("Đề nghị chọn nhiệm vụ cần xác nhận.");
      await rpc("review_task_types",{p_ids:ids});await loadFromDatabase();
    },"Xác nhận");
  };
})();
