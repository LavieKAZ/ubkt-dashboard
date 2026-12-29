((root)=>{
const PARTNER_ALIASES={"ủy ban mttq phường":"MTTQ","hđnd phường":"HĐND","hội đồng nhân dân phường":"HĐND","đảng ủy công an phường":"Đảng uỷ - BCH Công an phường","đảng uỷ công an phường":"Đảng uỷ - BCH Công an phường"};
  const aliases = {
  "ban xây dựng đảng": "Ban Xây dựng Đảng",
  "ban xdd": "Ban Xây dựng Đảng",
  "ban xd đảng": "Ban Xây dựng Đảng",
  "bchqs": "BCHQS",
  "ban chỉ huy quân sự": "BCHQS",
  "bchqs - ban chỉ huy quân sự": "BCHQS",
  "ban chỉ huy quân sự phường": "BCHQS",
  "quân sự": "BCHQS",
  "đảng uỷ - bch công an phường": "Đảng uỷ - BCH Công an phường",
  "đảng ủy - bch công an phường": "Đảng uỷ - BCH Công an phường",
  "bch công an phường": "Đảng uỷ - BCH Công an phường",
  "bch công an": "Đảng uỷ - BCH Công an phường",
  "công an phường": "Đảng uỷ - BCH Công an phường",
  "công an": "Đảng uỷ - BCH Công an phường",
  "hđnd": "HĐND",
  "hội đồng nhân dân": "HĐND",
  "mttq": "MTTQ",
  "ủy ban mttq": "MTTQ",
  "ủy ban mttq việt nam": "MTTQ",
  "ủy ban mttq việt nam phường": "MTTQ",
  "ủy ban mặt trận tổ quốc việt nam phường": "MTTQ",
  "ttct": "TTCT",
  "trung tâm chính trị": "TTCT",
  "ttct - trung tâm chính trị": "TTCT",
  "ubkt": "UBKT",
  "ủy ban kiểm tra": "UBKT",
  "ủy ban kiểm tra đảng ủy": "UBKT",
  "ủy ban kiểm tra đảng uỷ": "UBKT",
  "ubnd": "UBND Phường",
  "ubnd phường": "UBND Phường",
  "ủy ban nhân dân": "UBND Phường",
  "ủy ban nhân dân phường": "UBND Phường",
  "vpđu": "VPĐU",
  "văn phòng đảng ủy": "VPĐU",
  "văn phòng đảng uỷ": "VPĐU",
  "văn phòng đảng ủy phường": "VPĐU",
  "văn phòng đảng uỷ phường": "VPĐU"
};
  function sqlUnit(value){
    if(typeof value!=="string")return "";
    const key=value.replace(/^ +| +$/g,"").toLowerCase().replace(/\s*[–—-]\s*/g," - ").replace(/\s+/g," ");
    return Object.hasOwn(aliases,key)?aliases[key]:"";
  }
  function taskCoUnits(task){
    const raw=Array.isArray(task?.coUnits)?task.coUnits:String(task?.coUnit??"").split(/[;,]/);
    const lead=sqlUnit(task?.unit);
    return [...new Set(raw.map(value=>sqlUnit(typeof value==="string"&&PARTNER_ALIASES[value.replace(/^ +| +$/g,"").toLowerCase().replace(/\s+/g," ")]||value)).filter(unit=>unit&&unit!==lead))].sort();
  }
  if(typeof module==="object"&&module.exports){module.exports={taskCoUnits};return;}
  root.taskCoUnits=taskCoUnits;
  const names={"MTTQ":"Ủy ban Mặt trận Tổ quốc Việt Nam phường","UBND Phường":"Ủy ban nhân dân phường","HĐND":"Hội đồng nhân dân phường","Văn phòng UBND và HĐND":"Văn phòng Hội đồng nhân dân và Ủy ban nhân dân phường","Đoàn Thanh niên":"Đoàn Thanh niên Cộng sản Hồ Chí Minh phường","Hội Liên hiệp Phụ nữ":"Hội Liên hiệp Phụ nữ phường","Hội Cựu chiến binh":"Hội Cựu chiến binh phường","Ban Quản lý dự án":"Ban Quản lý dự án đầu tư xây dựng phường","BCHQS":"Ban Chỉ huy Quân sự phường","VPĐU":"Văn phòng Đảng ủy","UBKT":"Ủy ban Kiểm tra","Đảng uỷ - BCH Công an phường":"Đảng ủy Công an phường"};
  root.taskUnitLabel=unit=>Object.hasOwn(names,unit)?names[unit]:unit;
  root.taskRoleFields=(unit,coUnits)=>{
    const values=taskCoUnits({unit,coUnits:coUnits.map(canonicalUnitValue)});
    return {unit,coUnits:values,coUnit:values.join("; ")};
  };
  document.addEventListener("click",event=>{
    for(const panel of document.querySelectorAll(".partner-picker-panel:not([hidden])")){
      const host=panel.closest(".partner-picker");
      if(!event.composedPath().includes(host))host.partnerPicker?.close();
    }
  });
  root.mountTaskPartnerPicker=(host,lead,initial=[],{compact=false,onChange,exclude=[]}={})=>{
    if(host.partnerPicker){host.partnerPicker.set(initial);return host.partnerPicker;}
    const make=(tag,cls,text)=>{const node=document.createElement(tag);node.className=cls||"";if(text)node.textContent=text;return node;};
    const snapshot=make("input","partner-picker-state");snapshot.tabIndex=-1;snapshot.setAttribute("aria-hidden","true");
    const chips=make("div","partner-picker-chips"),toggle=make("button","partner-picker-toggle");
    toggle.type="button";toggle.setAttribute("aria-label","Đơn vị phối hợp");toggle.setAttribute("aria-expanded","false");
    const panel=make("div","partner-picker-panel");panel.hidden=true;
    const search=make("input","field");search.type="search";search.placeholder="Tìm đơn vị";search.setAttribute("aria-label","Tìm đơn vị phối hợp");
    const list=make("div","partner-picker-options");
    panel.append(search,list);host.classList.add("partner-picker");host.replaceChildren(snapshot,chips,toggle,panel);
    let values=[];
    const clean=selection=>taskRoleFields(lead.value,selection).coUnits;
    function options(){
      const query=norm(search.value);
      list.replaceChildren(...ORGANIZATION_UNITS.filter(({value})=>!exclude.includes(value)&&norm(taskUnitLabel(value)).includes(query)).map(({value})=>{
        const label=make("label","partner-picker-option"),check=make("input");
        check.type="checkbox";check.value=value;check.checked=values.includes(value);check.disabled=value===lead.value;
        label.append(check,make("span","",taskUnitLabel(value)+(check.disabled?" · đang chủ trì":"")));
        check.onchange=()=>{set(check.checked?[...values,value]:values.filter(unit=>unit!==value),true);};
        return label;
      }));
    }
    function set(selection,notify=false){
      values=clean(selection);snapshot.value=JSON.stringify(values);
      toggle.textContent=compact&&values.length?values.length+" đơn vị":"+ Thêm đơn vị";
      chips.replaceChildren(...(compact&&panel.hidden?[]:values.map(unit=>{
        const chip=make("span","task-role-chip is-partner","Phối hợp · "+taskUnitLabel(unit)),remove=make("button","","×");
        remove.type="button";remove.setAttribute("aria-label","Bỏ "+taskUnitLabel(unit));
        remove.onclick=()=>{(panel.hidden?toggle:search).focus();set(values.filter(value=>value!==unit),true);};
        chip.append(remove);return chip;
      })));
      for(const check of list.querySelectorAll("input"))check.checked=values.includes(check.value);
      if(notify)onChange?.([...values]);
    }
    function open(show){
      panel.hidden=!show;toggle.setAttribute("aria-expanded",String(show));
      search.value="";if(show)options();set(values);
      if(show)search.focus();
    }
    toggle.onclick=()=>open(panel.hidden);
    search.oninput=options;
    host.addEventListener("keydown",event=>{
      if(panel.hidden)return;
      const checks=[...list.querySelectorAll("input:not(:disabled)")],index=checks.indexOf(document.activeElement);
      if(event.key==="Escape"){event.preventDefault();event.stopPropagation();open(false);toggle.focus();}
      if(event.key==="ArrowDown"||event.key==="ArrowUp"){
        event.preventDefault();checks[index<0?(event.key==="ArrowDown"?0:checks.length-1):(index+(event.key==="ArrowDown"?1:-1)+checks.length)%checks.length]?.focus();
      }
      if(event.key==="Enter"){
        event.preventDefault();(checks[index]||checks[0])?.click();
      }
      if(event.key==="Backspace"&&document.activeElement===search&&!search.value)set(values.slice(0,-1),true);
    });
    lead.addEventListener("change",()=>{if(!panel.hidden)options();set(values,true);});
    host.partnerPicker={close:()=>open(false),get:()=>[...values],set:selection=>{open(false);set(selection);},focus:()=>toggle.focus()};
    host.partnerPicker.set(initial);
    return host.partnerPicker;
  };
})(typeof window==="object"?window:globalThis);
