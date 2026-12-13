// Tô xanh và kẻ nền cho cụm từ cuối của tiêu đề trang (13/12/2026)
(function(){
  const title=document.getElementById("pageTitle");if(!title)return;
  let busy=false;
  function apply(){
    if(busy||title.querySelector(".hl-blue"))return;
    const text=title.textContent.trim(),words=text.split(/\s+/);
    if(words.length<3)return;
    busy=true;
    const tail=words.slice(-2).join(" "),head=words.slice(0,-2).join(" ");
    title.textContent="";
    title.append(document.createTextNode(head+" "));
    const mark=document.createElement("span");mark.className="hl-blue";mark.textContent=tail;title.append(mark);
    busy=false;
  }
  new MutationObserver(apply).observe(title,{childList:true,characterData:true,subtree:true});
  apply();
})();
