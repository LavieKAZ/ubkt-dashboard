(()=>{
  const columns=[["doc","Số văn bản"],["conclusion","Nội dung kết luận"],["unit","Chủ trì"],["partners","Phối hợp"],["deadline","Thời hạn"]];
  const directiveColumns=[["doc","Số, ký hiệu văn bản đến"],["coQuanBanHanh","Cơ quan ban hành"],["ngayVanBan","Ngày văn bản"],["soDen","Số đến"],["trichYeu","Trích yếu"],["nguoiChiDao","Người chỉ đạo"],["ngayButPhe","Ngày bút phê"],["conclusion","Ý kiến chỉ đạo"],["unit","Chủ trì"],["partners","Phối hợp"],["deadline","Thời hạn"]];
  const details=[["date","Ngày ban hành","date"],["meet","Ngày họp","date"],["group","Nhóm"],["type","Loại văn bản"],["summary","Tóm tắt"],["order","STT nội dung","number"],["task","Nhiệm vụ"],["owner","Đầu mối"],["priority","Ưu tiên"],["result","Kết quả"],["note","Ghi chú"],["horizon","Kỳ hạn"],["sourceResolution","Nguồn"]];
  const fresh=(values={})=>({doc:"",conclusion:"",deadline:"",unit:"",partners:"",coUnits:[],highlight:[],coQuanBanHanh:"",ngayVanBan:"",soDen:"",trichYeu:"",nguoiChiDao:"",ngayButPhe:"",...values});
  const byId=id=>document.getElementById(id);
  const wrap=byId("taskExcelGrid"), actions=byId("taskIntakeActions"), panel=byId("taskIntakeDetails");
  let entry=fresh(), pending=[], undo=null, expanded=null, saving=false, reviewer=null, entryOpen=false;
  const entryEmpty=()=>!["doc","conclusion","unit","partners","deadline","coQuanBanHanh","trichYeu"].some(key=>String(entry[key]||"").trim())&&!entry.coUnits.length;
  function closeEntry(){entryOpen=false;if(expanded===entry){expanded=null;panel.hidden=true;}redraw();}
  const directiveMode=()=>window.currentTaskSource==="directive";
  const isDirective=row=>row?(row.source?row.source==="directive":directiveMode()):directiveMode();
  const unitOptions=()=>ORGANIZATION_UNITS.map(({value})=>value).filter(value=>value!=="TTCT");
  const unitName=value=>unitOptions().includes(value)?value:unitOptions().find(unit=>norm(taskUnitLabel(unit))===norm(value))||
    unitOptions().find(unit=>unit===canonicalUnitValue(value))||taskCoUnits({coUnits:[value]}).find(unit=>unit!=="TTCT")||"";

  function deadlineFields(input){
    const value=input.trim();
    if(["tx","thuong xuyen","thường xuyên"].includes(value.toLowerCase()))return {loaiNhiemVu:"thuong_xuyen",deadline:""};
    const today=todayISO(),iso=/^(\d{4})-(\d{2})-(\d{2})$/.exec(value),local=/^(\d{1,2})[/-](\d{1,2})(?:[/-](\d{4}))?$/.exec(value);
    if(!iso&&!local)return {loaiNhiemVu:"co_thoi_han",deadline:""};
    const [,day,month,year]=iso?[null,iso[3],iso[2],iso[1]]:local;
    const parts=[year||today.slice(0,4),month.padStart(2,"0"),day.padStart(2,"0")];
    if(!year&&parts.join("-")<today)parts[0]=String(Number(parts[0])+1);
    const date=parts.join("-"), parsed=new Date(date);
    return {loaiNhiemVu:"co_thoi_han",deadline:Number.isFinite(+parsed)&&parsed.toISOString().slice(0,10)===date?date:""};
  }

  function readUnits(value){
    const raw=value.trim();
    const tokens=unitName(raw)?[raw]:raw.split(/\s*(?:[;,]|\s+và\s+|\s+-\s+)\s*/i).filter(Boolean);
    return {units:tokens.map(unitName).filter(Boolean),unknown:tokens.filter(token=>!unitName(token))};
  }

  function fields(row){
    const value={...row,...deadlineFields(row.deadline),unit:unitName(row.unit),coUnits:taskCoUnits({unit:unitName(row.unit),coUnits:[...row.coUnits,...readUnits(row.partners).units]})};
    delete value.source;
    if(isDirective(row))Object.assign(value,{group:typeof taskSources!=="undefined"?taskSources.DIRECTIVE:"Ý kiến chỉ đạo của TTĐU",type:"Ý kiến chỉ đạo",summary:row.trichYeu,task:row.conclusion,date:row.ngayButPhe,sourceResolution:"Ý kiến chỉ đạo của TTĐU",nguoiChiDao:typeof normalizeDirector==="function"?normalizeDirector(row.nguoiChiDao):row.nguoiChiDao});
    return value;
  }
  function errors(row){
    const result=validateTaskFields(fields(row));
    if(isDirective(row)&&typeof validateSourceFields==="function")Object.assign(result,validateSourceFields({...row,group:"Ý kiến chỉ đạo của TTĐU"},todayISO()));
    if(readUnits(row.partners).unknown.length)result.partners="Đơn vị phối hợp không hợp lệ";
    if(!fields(row).deadline&&fields(row).loaiNhiemVu==="co_thoi_han")result.deadline=row.deadline?"Ngày không hợp lệ":"Chưa nhập thời hạn";
    return result;
  }

  function make(tag,text){
    const node=document.createElement(tag);
    if(text)node.textContent=text;
    return node;
  }
  function button(text,run){
    const node=make("button",text);
    node.type="button";
    node.onclick=run;
    return node;
  }
  function input(row,key,label,type){
    const control=make(key==="conclusion"?"textarea":"input");
    if(control.tagName==="INPUT")control.type=type||"text";
    control.value=row[key]??"";
    control.dataset.intakeField=key;
    control.setAttribute("aria-label",label);
    if(key==="conclusion")control.rows=1;
    control.oninput=()=>{
      row[key]=control.value;
      if(key==="conclusion"){control.style.height="auto";control.style.height=control.scrollHeight+"px";}
      updateValidity();
      if(expanded===row)panel.querySelectorAll("[data-intake-field]").forEach(peer=>{
        if(peer!==control&&peer.dataset.intakeField===key)peer.value=control.value;
      });
    };
    return control;
  }

  function setRoles(row,key,value){
    const parsed=readUnits(value);
    if(parsed.unknown.length||!parsed.units.length)return false;
    if(key==="unit"){
      const [lead,...partners]=parsed.units;
      row.unit=taskUnitLabel(lead);
      row.highlight=[...new Set([...row.highlight,...partners])];
      row.coUnits=taskCoUnits({unit:lead,coUnits:[...row.coUnits,...partners]});
    }else{
      row.coUnits=taskCoUnits({unit:unitName(row.unit),coUnits:[...row.coUnits,...parsed.units]});
      row.partners="";
    }
    return true;
  }

  const normalized=value=>String(value??"").toLocaleLowerCase("vi").replace(/[^\p{L}\p{N}\p{M}]/gu,"");
  function dice(first,second){
    const a=normalized(first),b=normalized(second);
    if(a===b)return a?1:0;
    if(a.length<2||b.length<2)return 0;
    const counts=new Map();
    for(let i=0;i<a.length-1;i++){
      const pair=a.slice(i,i+2);
      counts.set(pair,(counts.get(pair)||0)+1);
    }
    let shared=0;
    for(let i=0;i<b.length-1;i++){
      const pair=b.slice(i,i+2),count=counts.get(pair)||0;
      if(count){shared++;counts.set(pair,count-1);}
    }
    return 2*shared/(a.length+b.length-2);
  }
  function duplicate(a,b){
    return a!==b&&!b.mergedInto&&!b.deletedAt&&!(a.giaoSongSong&&a.giaoSongSong===b.giaoSongSong)&&
      normalized(taskDoc(a))===normalized(taskDoc(b))&&unitName(a.unit)&&unitName(b.unit)&&
      unitName(a.unit)!==unitName(b.unit)&&dice(a.conclusion||a.task,b.conclusion||b.task)>=.9;
  }
  window.taskCoreDuplicate=duplicate;

  function stage(item){
    item.source??=directiveMode()?"directive":"conclusion";
    const original=pending.find(row=>duplicate(row,item));
    if(!original){pending.push(item);return;}
    original.splitRows??=[fresh({...original})];
    original.splitRows.push(item);
    const additions=[unitName(item.unit),...item.coUnits].filter(Boolean);
    original.coUnits=taskCoUnits({unit:unitName(original.unit),coUnits:[...original.coUnits,...additions]});
    original.highlight=[...new Set([...original.highlight,...additions])];
  }

  async function writeExisting(task,updates){
    const client=getSupabaseClient(),id=String(task.id);
    const existing=await client.from(DB_TABLES.tasks).select("data,updated_at").eq("id",id).maybeSingle();
    if(existing.error)throw existing.error;
    if(!existing.data)throw Error("Không tìm thấy nhiệm vụ để điều chỉnh.");
    const updated={...existing.data.data,...updates,updatedAt:todayISO()};
    let request=client.from(DB_TABLES.tasks).update({data:updated,updated_at:new Date().toISOString()}).eq("id",id);
    if(existing.data.updated_at)request=request.eq("updated_at",existing.data.updated_at);
    const {data,error}=await request.select("data").maybeSingle();
    if(error)throw error;
    if(!data)throw Error("Nhiệm vụ vừa thay đổi, vui lòng làm mới danh sách.");
    Object.assign(task,data.data);
    delete task._changeReason;
  }
  window.writeTaskCoreChanges=writeExisting;

  function discard(row,keepDoc=true){
    if(row===entry){entry=fresh({doc:keepDoc?entry.doc:""});undo=null;}
    else pending=pending.filter(item=>item!==row);
    if(expanded===row)expanded=null;
  }

  function showDuplicate(row,target,rows){
    const anchor=[...byId("taskIntakeRows").rows].find(candidate=>candidate.intakeRow===row);
    if(!anchor)return;
    const notice=make("tr"),cell=make("td");
    cell.colSpan=8;notice.className="task-intake-duplicate";
    const lead=unitName(row.unit),number=target.id==null?pending.indexOf(target)+1:taskGridRowNumber(target.id);
    cell.append(make("span","Nội dung này đã giao cho "+taskUnitLabel(unitName(target.unit))+" chủ trì (dòng "+number+")."));
    async function choose(parallel){
      if(saving)return;
      saving=true;
      try{
        if(parallel){
          const group=target.giaoSongSong||crypto.randomUUID();
          if(target.id==null)target.giaoSongSong=group;else await writeExisting(target,{giaoSongSong:group});
          row.giaoSongSong=group;
        }else{
          const current=taskCoUnits({...target,unit:unitName(target.unit)});
          if(current.includes(lead))showModuleToast("Đơn vị phối hợp đã có","");
          const roles=taskRoleFields(unitName(target.unit),[...current,lead,...row.coUnits]);
          if(target.id==null)Object.assign(target,roles);else if(!current.includes(lead)||roles.coUnits.length!==current.length)await writeExisting(target,roles);
          discard(row);
        }
        persistLocal(false);
        render();
        redraw();
      }catch(error){showModuleToast("Chưa lưu được",error.message||"Vui lòng thử lại.");return;}
      finally{saving=false;updateValidity();}
      const remaining=rows.filter(item=>parallel||item!==row);
      if(remaining.length)await save(remaining);
    }
    const primary=button("Thêm "+taskUnitLabel(lead)+" làm phối hợp",()=>void choose(false));
    cell.append(primary,button("Mỗi đơn vị tự thực hiện",()=>void choose(true)));
    notice.append(cell);
    anchor.nextElementSibling?.classList.contains("task-intake-duplicate")&&anchor.nextElementSibling.remove();
    anchor.after(notice);
    primary.focus();
  }

  function parseClipboard(text){
    const rows=[[]];
    let quoted=false,field="";
    for(let index=0;index<text.length;index++){
      const char=text[index];
      if(char==='"'&&(quoted||!field)){
        if(quoted&&text[index+1]==='"'){field+='"';index++;}
        else quoted=!quoted;
      }else if(!quoted&&(char==="\t"||char==="\n"||char==="\r")){
        rows.at(-1).push(field);field="";
        if(char!=="\t"){
          if(char==="\r"&&text[index+1]==="\n")index++;
          rows.push([]);
        }
      }else field+=char;
    }
    rows.at(-1).push(field);
    return rows.filter(row=>row.some(value=>value.trim()));
  }
  function pastDate(value){
    const raw=String(value??"").trim(),today=todayISO();
    const iso=/^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(raw),local=/^(\d{1,2})[/.-](\d{1,2})(?:[/.-](\d{4}))?$/.exec(raw);
    if(!iso&&!local)return "";
    const [y,m,d]=iso?[iso[1],iso[2],iso[3]]:[local[3]||today.slice(0,4),local[2],local[1]];
    const date=[y,m.padStart(2,"0"),d.padStart(2,"0")].join("-"),parsed=new Date(date);
    return Number.isFinite(+parsed)&&parsed.toISOString().slice(0,10)===date?date:"";
  }
  const viDate=value=>/^\d{4}-\d{2}-\d{2}$/.test(value||"")?value.split("-").reverse().join("/"):(value||"");
  const directorText=value=>(typeof directorLabel==="function"&&directorLabel(value))||value||"";
  const toDirector=value=>(typeof normalizeDirector==="function"&&normalizeDirector(value))||"";
  const directivePaste=["doc","coQuanBanHanh","trichYeu","nguoiChiDao","ngayButPhe","conclusion","unit","partners","deadline"];
  function renderDirectiveRow(row,isEntry){
    if(isEntry&&!row.ngayButPhe)row.ngayButPhe=todayISO();
    const tr=renderBaseRow(row,isEntry),cellB=tr.children[1],cellC=tr.children[2];
    const doc=cellB.querySelector('[data-intake-field="doc"]');
    doc.placeholder="Số, ký hiệu văn bản đến";doc.setAttribute("aria-label","Số, ký hiệu văn bản đến");
    const agency=input(row,"coQuanBanHanh","Cơ quan ban hành");agency.placeholder="Cơ quan ban hành";cellB.append(agency);
    const text=cellC.querySelector('[data-intake-field="conclusion"]');
    text.placeholder="Nội dung chỉ đạo";text.setAttribute("aria-label","Ý kiến chỉ đạo");
    const abstract=input(row,"trichYeu","Trích yếu");abstract.placeholder="Trích yếu văn bản đến";
    const pair=make("div");pair.className="task-intake-pair";
    const field=make("div");field.className="task-intake-field";
    const director=make("input");director.type="text";director.dataset.intakeField="nguoiChiDao";
    director.setAttribute("aria-label","Người chỉ đạo");director.placeholder="Người chỉ đạo";director.value=directorText(row.nguoiChiDao);
    const menu=make("div");menu.className="task-intake-menu task-director-menu";menu.hidden=true;
    menu.addEventListener("mousedown",event=>event.preventDefault());
    const choose=key=>{row.nguoiChiDao=key;director.value=directorText(key);menu.hidden=true;updateValidity();};
    for(const item of window.taskSources?.DIRECTORS||[]){
      const option=button(item.aliases[0]+" · "+item.label,()=>{choose(item.key);date.focus();});option.tabIndex=-1;menu.append(option);
    }
    director.addEventListener("focus",()=>{menu.hidden=false;});
    director.addEventListener("input",()=>{row.nguoiChiDao=director.value;const key=toDirector(director.value);if(key&&director.value.trim().length<=3)choose(key);else updateValidity();});
    director.addEventListener("blur",()=>{menu.hidden=true;const key=toDirector(director.value);if(key)choose(key);});
    field.append(director,menu);
    const date=make("input");date.type="text";date.inputMode="numeric";date.dataset.intakeField="ngayButPhe";
    date.setAttribute("aria-label","Ngày bút phê");date.placeholder="Ngày bút phê";date.value=viDate(row.ngayButPhe);
    date.addEventListener("input",()=>{row.ngayButPhe=pastDate(date.value)||date.value;updateValidity();});
    date.addEventListener("blur",()=>{const iso=pastDate(date.value);if(iso){row.ngayButPhe=iso;date.value=viDate(iso);updateValidity();}});
    pair.append(field,date);
    cellC.prepend(abstract,pair);
    tr.addEventListener("paste",event=>{
      const text=event.clipboardData.getData("text/plain");
      if(!text.includes("\t")&&!/\r?\n.+/.test(text))return;
      const begin=directivePaste.indexOf(event.target.dataset.intakeField);
      if(begin<0)return;
      event.preventDefault();event.stopImmediatePropagation();
      for(const line of parseClipboard(text)){
        const item=fresh({doc:row.doc,coQuanBanHanh:row.coQuanBanHanh,trichYeu:row.trichYeu,nguoiChiDao:row.nguoiChiDao,ngayButPhe:row.ngayButPhe});
        line.forEach((value,i)=>{const key=directivePaste[begin+i];if(key&&String(value).trim())item[key]=String(value).trim();});
        item.nguoiChiDao=toDirector(item.nguoiChiDao)||item.nguoiChiDao;
        item.ngayButPhe=pastDate(item.ngayButPhe)||item.ngayButPhe;
        if(item.partners){setRoles(item,"partners",item.partners);item.partners="";}
        stage(item);
      }
      redraw();
    },true);
    return tr;
  }
  function renderRow(row,isEntry){
    if(isEntry)row.source=directiveMode()?"directive":"conclusion";
    return isDirective(row)?renderDirectiveRow(row,isEntry):renderBaseRow(row,isEntry);
  }
  function renderBaseRow(row,isEntry){
    const tr=make("tr");
    tr.className=isEntry?"task-intake-entry":"task-intake-pending";
    tr.intakeRow=row;
    const index=make("td");
    const cells=new Map();
    tr.append(index);
    for(const [key,label] of columns){
      const cell=make("td"),control=input(row,key,label);
      control.placeholder=label;
      if(key==="deadline")control.addEventListener("blur",()=>{if(row.deadline){control.title=errors(row).deadline;control.setAttribute("aria-invalid",String(Boolean(control.title)));}});
      if(key==="deadline"||key==="unit"||key==="partners"){
        const menu=make("div");
        menu.className="task-intake-menu";
        menu.hidden=true;
        let options=[],selected=-1;
        const pick=value=>{
          if(key==="deadline")row.deadline=value;
          else setRoles(row,key,value);
          redraw(row,key);
        };
        const populate=()=>{
          menu.replaceChildren();
          selected=-1;
          options=key==="deadline"?["Thường xuyên","Chọn ngày…"]:unitOptions().filter(value=>norm(taskUnitLabel(value)).includes(norm(control.value)));
          for(const option of options){
            const item=button(key==="deadline"?option:taskUnitLabel(option),()=>{
              if(option!=="Chọn ngày…"){pick(option);return;}
              const calendar=make("input");
              calendar.type="date";calendar.setAttribute("aria-label","Chọn ngày");
              calendar.onchange=()=>pick(calendar.value);
              menu.replaceChildren(calendar);
              calendar.focus();
              try{calendar.showPicker();}catch{}
            });
            item.tabIndex=-1;
            menu.append(item);
          }
          menu.hidden=!options.length;
        };
        control.addEventListener("focus",populate);
        control.addEventListener("input",populate);

        control.onkeydown=event=>{
          if(event.ctrlKey||event.metaKey)return;
          if(!menu.hidden&&["ArrowDown","ArrowUp"].includes(event.key)){
            event.preventDefault();
            selected=(selected+(event.key==="ArrowDown"?1:options.length-1)+options.length)%options.length;
            [...menu.children].forEach((option,index)=>option.classList.toggle("is-active",index===selected));
          }else if(event.key==="Enter"&&selected>=0&&!menu.hidden){
            event.preventDefault();menu.children[selected].click();
          }else if(event.key==="Enter"&&key==="partners"&&control.value&&setRoles(row,key,control.value)){
            event.preventDefault();redraw(row,key);
          }else if(event.key==="Backspace"&&key==="partners"&&!control.value&&row.coUnits.length){
            event.preventDefault();row.coUnits.pop();redraw(row,key);
          }
        };
        if(key==="unit"){
          control.addEventListener("blur",()=>{
            if(readUnits(control.value).units.length>1&&setRoles(row,key,control.value)){
              control.value=row.unit;
              const sibling=tr.querySelector('[data-intake-field="partners"]');
              requestAnimationFrame(()=>{if(tr.contains(document.activeElement))redraw(row,document.activeElement.dataset.intakeField||sibling.dataset.intakeField);});
            }
          });
        }
        const controls=make("div");controls.className="task-intake-field";controls.append(control,menu);cell.append(controls);
        controls.addEventListener("focusout",event=>{if(!controls.contains(event.relatedTarget))menu.hidden=true;});
      }
      if(key==="partners"){
        const chips=make("div");
        chips.className="task-intake-chips";
        for(const unit of row.coUnits){
          const chip=button(taskUnitLabel(unit),()=>{
            if(row.highlight.includes(unit))row.highlight=row.highlight.filter(value=>value!==unit);
            else row.coUnits=row.coUnits.filter(value=>value!==unit);
            redraw(row,key);
          });
          chip.tabIndex=-1;
          chip.classList.toggle("is-highlighted",row.highlight.includes(unit));
          chips.append(chip);
        }
        cell.append(chips);
      }
      if(key==="unit"||key==="partners"){
        const hint=make("div");
        hint.className="task-intake-chips";
        const pattern=key==="unit"?/chủ trì\s+([^.;\n]+)/i:/phối hợp (?:với|cùng)\s+([^.;\n]+)/i;
        const refresh=()=>{
          const phrase=row.conclusion.match(pattern)?.[1]||"";
          hint.replaceChildren();
          if(!phrase||(key==="unit"&&row.unit))return;
          const candidate=unitOptions().find(unit=>[unit,taskUnitLabel(unit)].some(label=>norm(phrase).startsWith(norm(label))));
          if(candidate&&!row.coUnits.includes(candidate))hint.append(button("Gợi ý: "+taskUnitLabel(candidate),()=>{
            setRoles(row,key,candidate);redraw(row,key);
          }));
        };
        tr.querySelector('textarea')?.addEventListener("input",refresh);
        refresh();
        cell.append(hint);
      }
      if(!control.parentNode)cell.prepend(control);
      if(key==="partners")cells.get("unit").append(...cell.childNodes);
      else{cells.set(key,cell);tr.append(cell);}
    }

    const expand=button("⋯",()=>openDetails(row));
    expand.title="Mở chi tiết dòng (F2)";
    expand.setAttribute("aria-label","Mở chi tiết dòng");
    expand.tabIndex=-1;
    index.append(expand);
    if(isEntry){
      const close=button("×",closeEntry);close.className="task-intake-close";close.title="Đóng dòng nhập (Esc)";close.setAttribute("aria-label","Đóng dòng nhập");close.tabIndex=-1;
      index.prepend(close);
    }
    if(row.splitRows){
      cells.get("unit").append(button("Tách: mỗi đơn vị tự thực hiện",()=>{
        const group=crypto.randomUUID(),[first,...rest]=row.splitRows;
        const at=pending.indexOf(row);
        pending.splice(at,1,{...row,coUnits:first.coUnits,highlight:first.highlight,splitRows:null,giaoSongSong:group},
          ...rest.map(item=>({...item,giaoSongSong:group})));
        if(expanded===row)expanded=null;
        redraw();
      }));
    }
    tr.append(make("td"),make("td"),make("td"));
    tr.addEventListener("keydown",event=>{
      if(event.defaultPrevented)return;
      const key=event.target.dataset.intakeField;
      if(event.key==="F2"){event.preventDefault();openDetails(row);}
      if(event.key==="Escape"&&isEntry){
        event.preventDefault();event.stopPropagation();
        if(entryEmpty()){closeEntry();return;}
        undo=entry;entry=fresh();if(expanded===row)expanded=entry;redraw(entry,"doc");
      }
      if(event.key.toLowerCase()==="z"&&(event.ctrlKey||event.metaKey)&&undo&&isEntry){
        event.preventDefault();entry=undo;undo=null;redraw(entry,key);
      }
      if(event.key==="Enter"&&((event.ctrlKey||event.metaKey)||key==="deadline")){
        event.preventDefault();void save(isEntry?[row]:pending);
      }
    });
    tr.addEventListener("paste",event=>{
      const text=event.clipboardData.getData("text/plain");
      if(!text.includes("\t")&&!/\r?\n.+/.test(text)){
        const key=event.target.dataset.intakeField;
        if(["unit","partners"].includes(key)&&setRoles(row,key,text)){event.preventDefault();redraw(row,key);}
        return;
      }
      const start=columns.findIndex(([key])=>key===event.target.dataset.intakeField);
      if(start<0)return;
      event.preventDefault();
      for(const line of parseClipboard(text)){
        const item=fresh();
        line.forEach((value,index)=>{const key=columns[index+start]?.[0];if(key)item[key]=value.trim();});
        item.doc||=entry.doc;
        setRoles(item,"unit",item.unit);
        setRoles(item,"partners",item.partners);
        stage(item);
      }
      redraw();
    });
    return tr;
  }

  function openDetails(row){
    reviewer=null;panel.classList.remove("task-duplicate-review");expanded=row;
    renderDetails();
    panel.querySelector("[data-intake-field]")?.focus();
  }
  function renderDetails(){
    panel.hidden=!expanded;
    if(!expanded)return;
    const row=expanded;
    const title=make("h3","Chi tiết nhiệm vụ");
    const close=button("Đóng",()=>{expanded=null;panel.hidden=true;});close.setAttribute("aria-label","Đóng");close.title="Đóng";panel.replaceChildren(title,close);
    for(const [key,label,type] of [...(isDirective(row)?directiveColumns:columns),...(isDirective(row)?[]:details)]){
      const group=make("label",label);
      const control=input(row,key,label,type);
      if(key==="nguoiChiDao"){
        control.value=directorText(row.nguoiChiDao);
        control.addEventListener("input",()=>{row.nguoiChiDao=toDirector(control.value)||control.value;});
        control.addEventListener("blur",()=>{control.value=directorText(row.nguoiChiDao);});
      }
      if(key==="ngayButPhe"||key==="ngayVanBan"){
        control.value=viDate(row[key]);control.placeholder="dd/mm/yyyy";
        control.addEventListener("input",()=>{row[key]=pastDate(control.value)||control.value;});
        control.addEventListener("blur",()=>{if(pastDate(control.value))control.value=viDate(row[key]);});
      }
      control.addEventListener("input",()=>{
        wrap.querySelectorAll("tr.task-intake-entry,tr.task-intake-pending").forEach(tr=>{
          if(tr.intakeRow===row){const peer=tr.querySelector('[data-intake-field="'+key+'"]');if(peer)peer.value=key==="nguoiChiDao"?directorText(row[key]):(key==="ngayButPhe"||key==="ngayVanBan")?viDate(row[key]):control.value;}
        });
      });
      group.append(control);
      panel.append(group);
    }
    panel.append(button("Lưu",()=>void save(row===entry?[row]:pending)));
    const check=make("section"),history=make("section");
    check.append(make("h4","Kiểm tra trùng"),make("p",tasks.some(task=>duplicate(row,task))?"Có nhiệm vụ cùng nội dung và khác chủ trì.":"Không phát hiện trùng chủ trì."));
    history.append(make("h4","Lịch sử chỉnh sửa"),make("p","Chưa có lịch sử."));
    panel.append(check,history);
  }

  function updateValidity(){
    for(const tr of wrap.querySelectorAll("tr.task-intake-entry,tr.task-intake-pending")){
      const row=tr.intakeRow, messages=errors(row),show=row!==entry||row.showErrors;
      tr.classList.toggle("is-invalid",show&&Object.values(messages).some(Boolean));
      tr.querySelectorAll("[data-intake-field]").forEach(control=>{
        const message=show?messages[control.dataset.intakeField]||"":"";
        control.title=message;
        control.setAttribute("aria-invalid",String(Boolean(message)));
      });
    }
    const count=pending.filter(row=>Object.values(errors(row)).some(Boolean)).length;
    const saveButton=actions.firstElementChild;
    if(saveButton){
      saveButton.textContent="Lưu "+pending.length+" dòng"+(count?" · "+count+" dòng lỗi":"");
      saveButton.disabled=Boolean(count)||saving;
    }
  }

  function redraw(focusRow,key){
    const body=byId("taskIntakeRows");
    if(!body)return;
    body.replaceChildren();
    actions.hidden=!canAddTasks()||!pending.length;
    if(!canAddTasks())return;
    wrap.classList.toggle("has-intake-entry",entryOpen);
    body.append(...(entryOpen?[renderRow(entry,true)]:[]),...pending.map(row=>renderRow(row,false)));
    actions.replaceChildren(button("",()=>void save(pending)),button("Bỏ các dòng chờ lưu",()=>{
      if(pending.includes(expanded))expanded=null;
      pending=[];redraw();
    }));
    if(!reviewer)renderDetails();
    updateValidity();
    if(focusRow&&key){
      [...body.rows].find(row=>row.intakeRow===focusRow)?.querySelector('[data-intake-field="'+key+'"]')?.focus();
    }
  }

  async function save(rows){
    if(saving||!rows.length||!canAddTasks())return;
    rows.forEach(row=>{row.showErrors=true;setRoles(row,"unit",row.unit);setRoles(row,"partners",row.partners);});
    updateValidity();
    if(rows.some(row=>Object.values(errors(row)).some(Boolean)))return;
    for(const row of rows){
      const target=[...tasks,...pending,...rows].find(candidate=>duplicate(row,candidate));
      if(target){showDuplicate(row,target,rows);return;}
    }
    saving=true;
    updateValidity();
    try{
      if(!(await verifyTaskCreatePermission()))return;
      const items=rows.map(row=>buildNewTask(fields(row)));
      const audits=items.map(task=>createAuditEntry("Thêm nhiệm vụ",task,"Đã giao nhiệm vụ"));
      const result=await saveRecordsImmediately([{table:DB_TABLES.tasks,items},{table:DB_TABLES.audit,items:audits}]);
      if(!result.saved)return;
      tasks.push(...items);
      audits.forEach(audit=>appendAuditEntry(audit));
      if(rows.includes(entry)){const keep=isDirective(entry)?{doc:entry.doc,coQuanBanHanh:entry.coQuanBanHanh,ngayVanBan:entry.ngayVanBan,soDen:entry.soDen,trichYeu:entry.trichYeu,nguoiChiDao:entry.nguoiChiDao,ngayButPhe:entry.ngayButPhe}:{doc:entry.doc};entry=fresh(keep);undo=null;}
      pending=pending.filter(row=>!rows.includes(row));
      if(rows.includes(expanded))expanded=null;
      persistLocal(false);
      render();
      if(!pending.length)redraw(entry,"conclusion");
      showModuleToast("Đã lưu "+items.length+" nhiệm vụ","");
    }finally{saving=false;updateValidity();}
  }


  window.openTaskDuplicateReview=async()=>{
    if(!isFullOversightUser())return;
    const candidates=tasks.filter(task=>!task.mergedInto&&!task.giaoSongSong&&String(task.is_deleted)!=="true");
    const groups=[];
    for(const item of candidates){
      const matches=groups.filter(group=>group.some(task=>duplicate(task,item)));
      if(!matches.length){groups.push([item]);continue;}
      for(const group of matches)groups.splice(groups.indexOf(group),1);
      groups.push([item,...matches.flat()]);
    }
    const duplicates=groups.filter(group=>group.length>1);
    reviewer=true;expanded=null;panel.hidden=false;
    panel.classList.add("task-duplicate-review");
    const header=make("header");
    const title=make("div");
    const close=button("×",()=>{
      reviewer=null;panel.hidden=true;panel.classList.remove("task-duplicate-review");
      const select=byId("taskGridUnitSelect");
      if(select){select.selectedIndex=0;select.focus();}
    });
    close.setAttribute("aria-label","Đóng");
    title.append(make("h3","Rà soát trùng chủ trì"),make("p",duplicates.length+" nhóm"));
    header.append(title,close);
    const body=make("div");body.className="task-duplicate-review-body";
    panel.replaceChildren(header,body);
    if(!duplicates.length){body.append(make("p","Không còn nhiệm vụ trùng chủ trì."));return;}
    const ids=duplicates.flat().map(task=>String(task.id));
    const loaded=await getSupabaseClient().from("task_progress_logs").select("task_id").in("task_id",ids);
    if(!panel.contains(body))return;
    const progressed=new Set((loaded.data||[]).map(log=>String(log.task_id)));
    const hasUpdate=task=>[task.result,task.latestProgressSummary].some(value=>String(value||"").trim())||
      Boolean(task.vpduAssessment&&task.vpduAssessment!=="Chưa thẩm định")||progressed.has(String(task.id));
    if(loaded.error)body.append(make("p","Chưa kiểm tra được nhật ký tiến độ."));
    for(const [index,group] of duplicates.entries()){
      const section=make("section"),list=make("ul");
      const first=group[0],content=first.conclusion||first.task;
      const description=make("p",content);description.title=content;
      description.className="task-duplicate-description";
      section.append(make("h4",taskDoc(first)),description,list);
      const blocked=group.some(hasUpdate);
      let picked=null;
      const status=make("p");status.setAttribute("role","status");
      async function resolve(lead){
        if(saving)return;
        saving=true;
        merge.disabled=true;parallel.disabled=true;
        try{
          const {data,error}=await getSupabaseClient().rpc("resolve_task_lead_duplicates",{p_ids:group.map(task=>String(task.id)),p_lead:lead});
          if(error)throw error;
          for(const record of data||[]){
            const task=tasks.find(task=>String(task.id)===String(record.id));
            if(task)Object.assign(task,record.data);
          }
          persistLocal(false);render();
          if(reviewer)void openTaskDuplicateReview();
        }catch(error){status.textContent=error.message||"Chưa lưu được kết quả rà soát.";}
        finally{saving=false;parallel.disabled=false;merge.disabled=!picked||blocked||!!loaded.error;}
      }
      const merge=button("Gộp thành phối hợp",()=>void resolve(picked));
      merge.className="btn btn-primary";merge.disabled=true;
      const parallel=button("Xác nhận giao song song",()=>void resolve(null));
      parallel.className="btn btn-ghost";
      for(const task of group){
        const number=taskGridRowNumber(task.id),item=make("li"),choice=make("label"),radio=make("input");
        radio.type="radio";radio.name="review-lead-"+index;radio.value=task.id;
        radio.disabled=hasUpdate(task)||Boolean(loaded.error);
        if(hasUpdate(task))choice.title="Dòng đã có cập nhật, chỉ giữ dạng giao song song.";
        radio.onchange=()=>{picked=String(task.id);merge.disabled=blocked||!!loaded.error;};
        choice.append(radio,"Chủ trì");
        const jump=button("Dòng "+number,()=>highlightTaskGridRow(task.id));
        jump.className="task-duplicate-jump";
        item.append(choice,jump,make("span",taskUnitLabel(unitName(task.unit))),make("small",hasUpdate(task)?"Đã có cập nhật":"Chưa cập nhật"));
        list.append(item);
      }
      if(blocked)status.textContent="Nhóm có dòng đã cập nhật, chỉ giữ dạng giao song song.";
      const buttons=make("div");buttons.className="task-duplicate-actions";
      buttons.append(merge,parallel);
      section.append(buttons,status);
      body.append(section);
    }
  };
  window.parseGridTaskDeadline=deadlineFields;
  window.renderTaskIntake=redraw;
  window.openGridTaskIntake=(values={})=>{
    if(!canAddTasks())return denyTaskCreation();
    Object.assign(entry,values);entryOpen=true;
    if(activePageName()!=="tasks")switchPage("tasks");
    if(document.getElementById("page-tasks").classList.contains("is-progress-ledger"))switchProgressLedger(false);
    redraw(entry,"doc");
    wrap.scrollTo({top:0,left:0});
  };
  window.openGridTaskDetails=id=>{
    const task=tasks.find(item=>String(item.id)===String(id));
    if(!task||!isOversightUser())return openDetailModal(id);
    reviewer=true;expanded=null;panel.hidden=false;
    panel.replaceChildren(make("h3","Chi tiết nhiệm vụ"),button("Đóng",()=>{reviewer=null;panel.hidden=true;}));
    const taskDetails=typeof taskSource==="function"&&taskSource(task)==="directive"?directiveColumns:[...columns,...details];
    for(const [key,label] of taskDetails){
      const value=key==="partners"?taskCoUnits(task).map(taskUnitLabel).join(", "):
        key==="deadline"&&taskProgress.type(task)==="thuong_xuyen"?"Thường xuyên":key==="nguoiChiDao"&&typeof directorLabel==="function"?directorLabel(task[key]):task[key];
      panel.append(make("h4",label),make("p",String(value??"—")));
    }
    panel.append(make("h4","Kiểm tra trùng"),make("p",tasks.some(candidate=>duplicate(task,candidate))?"Có nhiệm vụ cùng nội dung và khác chủ trì.":"Không phát hiện trùng chủ trì."),
      make("h4","Lịch sử chỉnh sửa"),button("Xem Nhật ký",()=>{reviewer=null;panel.hidden=true;openTaskLogModal(id);}));
  };
})();
