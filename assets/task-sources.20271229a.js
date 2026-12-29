((root)=>{
  "use strict";
  const DIRECTIVE="Ý kiến chỉ đạo của TTĐU";
  const CONCLUSION="Thông báo kết luận";
  const RESOLUTION="Thực hiện Nghị quyết";
  const SOURCES=Object.freeze([
    {key:"conclusion",label:"Kết luận",group:CONCLUSION},
    {key:"directive",label:"Chỉ đạo của Thường trực Đảng ủy",group:DIRECTIVE},
    {key:"resolution",label:"Nghị quyết",group:RESOLUTION},
    {key:"all",label:"Tất cả",group:""}
  ]);
  const DIRECTORS=Object.freeze([
    {key:"bi_thu",label:"Bí thư Đảng ủy",aliases:["bt","bi thu","bí thư","bí thư đảng ủy"]},
    {key:"pho_bi_thu_tt",label:"Phó Bí thư Thường trực",aliases:["tt","pho bi thu thuong truc","phó bí thư thường trực"]},
    {key:"pho_bi_thu_ct",label:"Phó Bí thư, Chủ tịch UBND",aliases:["ct","chu tich ubnd","chủ tịch ubnd","phó bí thư, chủ tịch ubnd"]}
  ]);
  const compact=value=>String(value??"").trim().toLocaleLowerCase("vi").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/đ/g,"d").replace(/[^a-z0-9]+/g," ").trim();
  function taskSource(task){
    const group=String(task?.group||task?.data?.group||"").trim();
    if(group===DIRECTIVE)return "directive";
    if(group===RESOLUTION||task?.ldVanBanId||task?.data?.ldVanBanId)return "resolution";
    if(group===CONCLUSION||!group)return "conclusion";
    return "other";
  }
  function sourceLabel(task){const key=taskSource(task);return key==="directive"?DIRECTIVE:key==="resolution"?RESOLUTION:CONCLUSION;}
  function sourceSpec(key){return SOURCES.find(item=>item.key===key)||SOURCES[0];}
  function directorLabel(value){return DIRECTORS.find(item=>item.key===value)?.label||"";}
  function normalizeDirector(value){
    const key=compact(value);
    return DIRECTORS.find(item=>item.key===value||item.aliases.some(alias=>compact(alias)===key))?.key||"";
  }
  function directiveFields(task){
    const data=task?.data||task||{};
    return {doc:String(data.doc||"").trim(),ngayVanBan:String(data.ngayVanBan||"").trim(),coQuanBanHanh:String(data.coQuanBanHanh||"").trim(),trichYeu:String(data.trichYeu||"").trim(),soDen:String(data.soDen||"").trim(),nguoiChiDao:normalizeDirector(data.nguoiChiDao),ngayButPhe:String(data.ngayButPhe||"").trim(),conclusion:String(data.conclusion||"").trim()};
  }
  function validateSourceFields(task,today){
    if(taskSource(task)!=="directive")return {};
    const data=directiveFields(task),errors={};
    if(!data.doc)errors.doc="Chưa nhập số, ký hiệu văn bản đến.";
    if(!data.coQuanBanHanh)errors.coQuanBanHanh="Chưa nhập cơ quan ban hành.";
    if(!data.trichYeu)errors.trichYeu="Chưa nhập trích yếu văn bản đến.";
    if(!data.nguoiChiDao)errors.nguoiChiDao="Chưa chọn người chỉ đạo.";
    if(!data.ngayButPhe)errors.ngayButPhe="Chưa nhập ngày bút phê.";
    if(data.ngayButPhe&&today&&data.ngayButPhe>today)errors.ngayButPhe="Ngày bút phê không được sau hôm nay.";
    if(!data.conclusion)errors.conclusion="Chưa nhập nội dung ý kiến chỉ đạo.";
    return errors;
  }
  const api={DIRECTIVE,CONCLUSION,RESOLUTION,SOURCES,DIRECTORS,taskSource,sourceLabel,sourceSpec,directorLabel,normalizeDirector,directiveFields,validateSourceFields};
  if(typeof module!=="undefined"&&module.exports)module.exports=api;
  Object.assign(root,{taskSources:api,taskSource,sourceLabel,sourceSpec,directorLabel,normalizeDirector,directiveFields,validateSourceFields});
})(typeof window!=="undefined"?window:globalThis);
