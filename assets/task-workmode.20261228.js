/* Bảng nhiệm vụ: thu gọn thanh "Tìm, lọc" và chế độ làm việc toàn màn hình. */
(function(){
  const KEY="ubkt.taskGrid.toolbarOpen";
  const $=id=>document.getElementById(id);
  const workspace=()=>document.querySelector("#page-tasks .task-grid-workspace");
  let usedNativeFullscreen=false;

  function filtersActive(){
    return ["taskCenterSearch","taskGridMonthFilter","taskGridAssessmentFilter"].some(id=>{const el=$(id);return el&&String(el.value||"").trim()!=="";});
  }
  function syncBadge(){
    const dot=$("taskWmFilterDot");if(dot)dot.hidden=!filtersActive();
    const count=$("taskWmCount"),src=$("taskGridSearchCount");
    if(count&&src)count.textContent=src.textContent.trim();
  }
  function setToolbar(open,focus){
    const ws=workspace();if(!ws)return;
    ws.classList.toggle("is-toolbar-collapsed",!open);
    const btn=$("taskWmFilterBtn");if(btn)btn.setAttribute("aria-pressed",open?"true":"false");
    try{localStorage.setItem(KEY,open?"1":"0");}catch(e){}
    if(open&&focus){const input=$("taskCenterSearch");if(input){input.focus();input.select();}}
    refreshGrid();
  }
  function refreshGrid(){window.requestAnimationFrame(()=>window.dispatchEvent(new Event("resize")));}

  function isWorkmode(){const ws=workspace();return !!(ws&&ws.classList.contains("is-workmode"));}
  function placeToolbar(on){
    const bar=workspace().querySelector(".task-sheet-appbar");
    const actions=bar.querySelector(".task-sheet-app-actions");
    const search=workspace().querySelector(".task-grid-search");
    const switcher=workspace().querySelector(".progress-ledger-switch");
    if(on){
      bar.prepend(switcher);
      bar.insertBefore(search,actions);
    }else{
      bar.after(switcher);
      workspace().querySelector(".task-grid-search-shell").prepend(search);
    }
  }
  function enterWorkmode(){
    const ws=workspace();if(!ws||isWorkmode())return;
    ws.classList.add("is-workmode");document.body.classList.add("task-workmode-on");
    placeToolbar(true);
    updateWmButton(true);
    usedNativeFullscreen=false;
    const root=document.documentElement;
    if(root.requestFullscreen&&!document.fullscreenElement){
      root.requestFullscreen({navigationUI:"hide"}).then(()=>{usedNativeFullscreen=true;refreshGrid();}).catch(()=>{});
    }
    refreshGrid();
  }
  function exitWorkmode(){
    const ws=workspace();if(!ws||!isWorkmode())return;
    ws.classList.remove("is-workmode");document.body.classList.remove("task-workmode-on");
    placeToolbar(false);
    updateWmButton(false);
    if(document.fullscreenElement&&document.exitFullscreen)document.exitFullscreen().catch(()=>{});
    usedNativeFullscreen=false;
    refreshGrid();
  }
  function updateWmButton(on){
    const btn=$("taskWmFullBtn");if(!btn)return;
    btn.setAttribute("aria-pressed",on?"true":"false");
    btn.title=on?"Thu nhỏ bảng (Esc)":"Mở bảng toàn màn hình để làm việc";
    btn.setAttribute("aria-label",on?"Thoát toàn màn hình":"Toàn màn hình");
    if(on)btn.title="Thoát toàn màn hình";
    const label=btn.querySelector(".task-wm-label");if(label)label.textContent=on?"Thu nhỏ":"Toàn màn hình";
    const icon=btn.querySelector("svg");
    if(icon)icon.innerHTML=on?'<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>':'<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>';
  }
  function modalOpen(){
    return [...document.querySelectorAll(".modal,.task-text-viewer")].some(m=>m.offsetParent!==null||getComputedStyle(m).display!=="none"&&getComputedStyle(m).visibility!=="hidden"&&m.getClientRects().length);
  }

  window.toggleTaskGridToolbar=()=>{const ws=workspace();if(ws)setToolbar(ws.classList.contains("is-toolbar-collapsed"),true);};
  window.toggleTaskGridWorkmode=()=>isWorkmode()?exitWorkmode():enterWorkmode();

  function install(){
    const ws=workspace();if(!ws||ws.dataset.wmReady)return;
    ws.dataset.wmReady="1";
    let open=false;try{open=localStorage.getItem(KEY)==="1";}catch(e){}
    setToolbar(open||filtersActive(),false);
    const toolbar=ws.querySelector(".task-grid-toolbar");
    if(toolbar){toolbar.addEventListener("input",()=>setTimeout(syncBadge,350));toolbar.addEventListener("change",syncBadge);}
    const src=$("taskGridSearchCount");
    if(src&&"MutationObserver" in window)new MutationObserver(syncBadge).observe(src,{childList:true,characterData:true,subtree:true});
    syncBadge();
    // Rời trang Nhiệm vụ thì tự thoát chế độ toàn màn hình
    const page=$("page-tasks");
    if(page&&"MutationObserver" in window)new MutationObserver(()=>{if(page.classList.contains("hidden"))exitWorkmode();}).observe(page,{attributes:true,attributeFilter:["class"]});
  }

  // Ctrl+F khi thanh tìm kiếm đang thu gọn: mở ra trước rồi mới đưa con trỏ vào ô tìm
  document.addEventListener("keydown",event=>{
    const page=$("page-tasks");if(!page||page.classList.contains("hidden"))return;
    if((event.ctrlKey||event.metaKey)&&String(event.key).toLowerCase()==="f"){
      const ws=workspace();if(ws&&ws.classList.contains("is-toolbar-collapsed"))setToolbar(true,false);
      return;
    }
    if(event.key==="Escape"&&!event.target.closest?.("#taskIntakeRows,.task-core-adjust")&&isWorkmode()&&!document.fullscreenElement&&!modalOpen()){exitWorkmode();}
  },true);
  document.addEventListener("fullscreenchange",()=>{
    if(!document.fullscreenElement&&usedNativeFullscreen&&isWorkmode()){usedNativeFullscreen=false;exitWorkmode();}
    else refreshGrid();
  });

  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",install);else install();
  window.addEventListener("load",install);
})();
