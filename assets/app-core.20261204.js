
    const TODAY = new Date("2026-05-11T00:00:00");

    let tasks = [];

    let periods = [];

    const INITIAL_TASKS = JSON.parse(JSON.stringify(tasks));

    let opinions = [];
    let conclusions = [];
    let auditLogs = [];
    let baseOrgs = [];
    let baseReports = [];
    let baseSpecialTopics = [];
    const DOSSIER_KINDS = {
      khieu_nai_ky_luat: "Giải quyết khiếu nại kỷ luật Đảng đối với đảng viên",
      thi_hanh_ky_luat: "Xem xét, thi hành kỷ luật đối với tổ chức Đảng, đảng viên vi phạm",
      giai_quyet_to_cao: "Giải quyết tố cáo tổ chức Đảng, đảng viên",
      kiem_tra_tai_chinh: "Kiểm tra tài chính Đảng",
      kt_to_chuc_dang: "Kiểm tra tổ chức Đảng cấp dưới thực hiện nhiệm vụ KT, GS và thi hành kỷ luật Đảng",
      dau_hieu_vi_pham: "Kiểm tra tổ chức Đảng, đảng viên khi có dấu hiệu vi phạm",
      gs: "Giám sát chuyên đề đối với tổ chức Đảng, đảng viên"
    };
    const DOSSIER_TEMPLATES = {
      khieu_nai_ky_luat: [
        "Đơn khiếu nại kỷ luật Đảng",
        "Đề xuất, báo cáo của cán bộ theo dõi địa bàn",
        "Quyết định, Kế hoạch giải quyết khiếu nại kỷ luật Đảng",
        "Lịch thẩm tra, Nội quy và phân công nhiệm vụ thành viên Đoàn",
        "Biên bản triển khai Quyết định, Kế hoạch",
        "Hồ sơ, tài liệu thi hành kỷ luật hoặc hồ sơ giải quyết khiếu nại",
        "Biên bản thẩm tra, xác minh; biên bản làm việc với đối tượng khiếu nại và tổ chức/cá nhân liên quan",
        "Dự thảo báo cáo kết quả thẩm tra, xác minh",
        "Biên bản họp Đoàn kiểm tra",
        "Biên bản họp UBKT/Cấp ủy xem xét",
        "Quyết định giải quyết khiếu nại kỷ luật",
        "Biên bản thông báo quyết định giải quyết khiếu nại kỷ luật"
      ],
      thi_hanh_ky_luat: [
        "Quyết định, Kế hoạch xem xét, thi hành kỷ luật",
        "Đề cương gợi ý tổ chức Đảng, đảng viên vi phạm kiểm điểm",
        "Lịch làm việc, Nội quy và phân công nhiệm vụ thành viên Đoàn kiểm tra",
        "Biên bản triển khai Quyết định, Kế hoạch",
        "Bản kiểm điểm của tổ chức Đảng, đảng viên vi phạm",
        "Hồ sơ, tài liệu có liên quan đến nội dung xem xét, thi hành kỷ luật",
        "Các biên bản làm việc, thẩm tra, xác minh nội dung chưa rõ",
        "Biên bản hội nghị chi bộ hoặc tổ chức Đảng có liên quan",
        "Báo cáo đề nghị thi hành kỷ luật",
        "Phiếu biểu quyết, Biên bản kiểm phiếu",
        "Biên bản họp UBKT/Cấp ủy xem xét, quyết định",
        "Quyết định thi hành kỷ luật hoặc báo cáo, tờ trình đề nghị cấp có thẩm quyền"
      ],
      giai_quyet_to_cao: [
        "Đơn tố cáo hoặc văn bản phản ánh, chuyển đơn tố cáo",
        "Đề xuất, báo cáo xác định nội dung, đối tượng tố cáo",
        "Quyết định, Kế hoạch giải quyết tố cáo",
        "Đề cương gợi ý báo cáo, giải trình",
        "Lịch làm việc, Nội quy và phân công nhiệm vụ thành viên Đoàn",
        "Biên bản triển khai Quyết định, Kế hoạch",
        "Báo cáo giải trình của tổ chức Đảng, đảng viên bị tố cáo",
        "Hồ sơ, tài liệu, chứng cứ liên quan",
        "Biên bản làm việc, thẩm tra, xác minh",
        "Dự thảo báo cáo kết quả giải quyết tố cáo",
        "Báo cáo kết quả giải quyết tố cáo",
        "Biên bản họp UBKT/Cấp ủy xem xét, kết luận",
        "Thông báo kết luận giải quyết tố cáo",
        "Biên bản công bố thông báo kết luận"
      ],
      kiem_tra_tai_chinh: [
        "Quyết định, Kế hoạch kiểm tra tài chính Đảng",
        "Đề cương gợi ý báo cáo",
        "Lịch làm việc, Nội quy và phân công nhiệm vụ thành viên Đoàn kiểm tra",
        "Biên bản triển khai Quyết định, Kế hoạch",
        "Báo cáo tự kiểm tra về tài chính Đảng",
        "Sổ sách, chứng từ, hồ sơ kế toán, tài liệu thu chi đảng phí và tài chính liên quan",
        "Biên bản làm việc, đối chiếu, xác minh số liệu",
        "Dự thảo báo cáo kết quả kiểm tra",
        "Biên bản thông qua dự thảo báo cáo kết quả kiểm tra",
        "Báo cáo kết quả kiểm tra tài chính Đảng",
        "Biên bản họp UBKT/Cấp ủy xem xét, kết luận",
        "Thông báo kết luận kiểm tra",
        "Biên bản công bố thông báo kết luận"
      ],
      kt_to_chuc_dang: [
        "Quyết định, Kế hoạch kiểm tra",
        "Đề cương gợi ý báo cáo",
        "Lịch làm việc, Nội quy và phân công nhiệm vụ thành viên Đoàn kiểm tra",
        "Biên bản triển khai Quyết định, Kế hoạch kiểm tra",
        "Báo cáo tự kiểm tra của tổ chức Đảng được kiểm tra",
        "Hồ sơ, tài liệu của tổ chức Đảng được kiểm tra gửi UBKT qua Đoàn kiểm tra",
        "Biên bản làm việc với tổ chức Đảng được kiểm tra về những nội dung cần giải trình, bổ sung, làm rõ",
        "Dự thảo báo cáo kết quả kiểm tra",
        "Biên bản Hội nghị thông qua dự thảo báo cáo kết quả kiểm tra",
        "Văn bản thẩm tra, xác minh những nội dung chưa rõ của Đoàn kiểm tra nếu có",
        "Biên bản họp của Đoàn kiểm tra tham gia ý kiến vào dự thảo báo cáo kết quả kiểm tra",
        "Báo cáo kết quả kiểm tra của Đoàn kiểm tra",
        "Biên bản họp UBKT Đảng ủy xem xét, kết luận",
        "Thông báo kết luận kiểm tra của UBKT Đảng ủy",
        "Biên bản công bố thông báo kết luận kiểm tra"
      ],
      dau_hieu_vi_pham: [
        "Đề xuất, báo cáo dấu hiệu vi phạm",
        "Quyết định, Kế hoạch kiểm tra khi có dấu hiệu vi phạm",
        "Đề cương gợi ý báo cáo, giải trình",
        "Lịch làm việc, Nội quy và phân công nhiệm vụ thành viên Đoàn kiểm tra",
        "Biên bản triển khai Quyết định, Kế hoạch",
        "Báo cáo giải trình hoặc tự kiểm tra của đối tượng được kiểm tra",
        "Hồ sơ, tài liệu, chứng cứ liên quan đến dấu hiệu vi phạm",
        "Biên bản làm việc, thẩm tra, xác minh nội dung vi phạm",
        "Dự thảo báo cáo kết quả kiểm tra",
        "Biên bản thông qua dự thảo báo cáo",
        "Báo cáo kết quả kiểm tra",
        "Biên bản họp UBKT/Cấp ủy xem xét, kết luận",
        "Thông báo kết luận kiểm tra",
        "Biên bản công bố thông báo kết luận"
      ],
      gs: [
        "Quyết định, Kế hoạch giám sát",
        "Đề cương gợi ý báo cáo",
        "Lịch làm việc, Nội quy và phân công nhiệm vụ thành viên Đoàn giám sát",
        "Biên bản triển khai Quyết định, Kế hoạch kiểm tra giám sát",
        "Báo cáo của tổ chức Đảng, đảng viên được giám sát",
        "Hồ sơ, tài liệu của tổ chức Đảng, đảng viên gửi UBKT qua Đoàn giám sát",
        "Biên bản làm việc của Đoàn giám sát với tổ chức, cá nhân có liên quan để thẩm tra, xác minh nội dung cần làm rõ",
        "Dự thảo báo cáo kết quả giám sát",
        "Văn bản của Đoàn giám sát trao đổi với đối tượng giám sát những nội dung cần bổ sung, làm rõ",
        "Biên bản Hội nghị thông qua dự thảo báo cáo kết quả giám sát",
        "Biên bản họp của Đoàn giám sát tham gia ý kiến vào dự thảo báo cáo kết quả giám sát",
        "Báo cáo kết quả giám sát của Đoàn giám sát",
        "Biên bản họp UBKT Đảng ủy xem xét, kết luận",
        "Thông báo kết luận giám sát của UBKT Đảng ủy",
        "Biên bản công bố thông báo kết luận giám sát"
      ]
    };
    function buildDossierItems(kind, filled=false){
      const names = DOSSIER_TEMPLATES[kind] || DOSSIER_TEMPLATES.gs;
      return names.map((name,idx)=>({name, link: filled ? `https://example.com/A29.129.03-demo-${String(idx+1).padStart(2,"0")}.pdf` : "", done: !!filled}));
    }
    let dossiers = [];



    const DB_TABLES = {
      tasks: "ubkt_tasks",
      periods: "ubkt_periods",
      opinions: "ubkt_opinions",
      conclusions: "ubkt_conclusions",
      baseOrgs: "ubkt_base_orgs",
      baseReports: "ubkt_base_reports",
      dossiers: "ubkt_dossiers",
      audit: "ubkt_audit_logs",
      programs: "ubkt_programs",
      updateRequests: "task_update_requests",
    };

    let supabaseClient = null;
    let databaseReady = false;
    let databaseSaveTimer = null;
    let databaseLoading = false;
    let currentProfile = null;
    let accessProfileRefreshInFlight = false;
    let lastAccessProfileRefreshAt = 0;
    let adminAccounts = [];
    let taskUpdateRequests = [];
    let adminQueueInitialized = false;
    let knownPendingAccountIds = new Set();
    let notificationTab = "all";
    let accountFilter = "all";
    let approvalFilter = "pending";

    function isAdminUser(){
      return currentProfile?.role==="admin" && currentProfile?.approval_status==="approved" && currentProfile?.is_active===true;
    }

    function isUnitUser(){
      return currentProfile?.role==="unit" && currentProfile?.approval_status==="approved" && currentProfile?.is_active===true;
    }

    function getSupabaseConfig(){
      return {
        url: (window.UBKT_SUPABASE_URL || "").trim(),
        anonKey: (window.UBKT_SUPABASE_ANON_KEY || "").trim(),
        authMode: (window.UBKT_AUTH_MODE || "local").trim().toLowerCase()
      };
    }

    function isSupabaseConfigured(){
      const cfg=getSupabaseConfig();
      return !!(cfg.url && cfg.anonKey && window.supabase);
    }

    function updateDbStatus(text, cls="db-offline"){
      const el=document.getElementById("dbStatusBadge");
      if(!el) return;
      el.classList.remove("db-online","db-offline","db-error","hidden");
      el.classList.add(cls);
      el.textContent=text;
    }

    function getSupabaseClient(){
      if(!isSupabaseConfigured()) return null;
      if(!supabaseClient){
        const cfg=getSupabaseConfig();
        supabaseClient = window.supabase.createClient(cfg.url, cfg.anonKey);
      }
      return supabaseClient;
    }

    function normalizeRowId(item){
      if(!item.id) item.id = "id-" + Date.now() + "-" + Math.random().toString(16).slice(2);
      return String(item.id);
    }

    function rowsFromItems(items){
      return items.map(item=>{
        const id=normalizeRowId(item);
        return {
          id,
          data: item,
          updated_at: new Date().toISOString()
        };
      });
    }

    async function upsertItems(table, items){
      if(!databaseReady || !items) return;
      const client=getSupabaseClient();
      if(!client || !items.length) return;
      const rows=rowsFromItems(items);
      const {error}=await client.from(table).upsert(rows,{onConflict:"id"});
      if(error) throw error;
    }

    function setSaveButtonBusy(button, busy, busyLabel="Đang lưu..."){
      if(!button) return;
      if(busy){
        if(!button.dataset.idleLabel) button.dataset.idleLabel=button.textContent.trim();
        button.disabled=true;
        button.setAttribute("aria-busy","true");
        button.classList.add("is-saving");
        button.textContent=busyLabel;
        return;
      }
      button.disabled=false;
      button.removeAttribute("aria-busy");
      button.classList.remove("is-saving");
      if(button.dataset.idleLabel) button.textContent=button.dataset.idleLabel;
    }

    async function saveRecordsImmediately(entries, button, busyLabel="Đang lưu..."){
      const validEntries=(entries||[]).filter(entry=>entry?.table&&Array.isArray(entry.items)&&entry.items.length);
      setSaveButtonBusy(button,true,busyLabel);
      clearTimeout(databaseSaveTimer);
      try{
        const cfg=getSupabaseConfig();
        if(cfg.authMode!=="supabase" || !isSupabaseConfigured()){
          return {saved:true,remote:false};
        }
        if(!databaseReady){
          throw new Error("Cơ sở dữ liệu chưa sẵn sàng. Vui lòng kiểm tra kết nối rồi thử lại.");
        }
        await Promise.all(validEntries.map(entry=>upsertItems(entry.table,entry.items)));
        updateDbStatus("CSDL: đã lưu","db-online");
        return {saved:true,remote:true};
      }catch(error){
        console.error("Không lưu được dữ liệu từ popup",error);
        updateDbStatus("CSDL: lỗi lưu","db-error");
        showModuleToast("Chưa lưu được dữ liệu",`${error.message||"Supabase từ chối thao tác lưu."} Popup vẫn được giữ để anh/chị kiểm tra và thử lại.`);
        return {saved:false,remote:false,error};
      }finally{
        setSaveButtonBusy(button,false);
      }
    }

    async function deleteFromDatabase(table, id){
      if(!databaseReady || !id) return;
      const client=getSupabaseClient();
      if(!client) return;
      const {error}=await client.from(table).delete().eq("id", String(id));
      if(error) {
        console.warn("Không xóa được trên Supabase", error);
        showModuleToast?.("Cảnh báo CSDL", "Đã xóa trên giao diện nhưng chưa xóa được trên Supabase. Kiểm tra quyền RLS.");
      }
    }

    async function fetchCollection(table){
      const client=getSupabaseClient();
      const {data,error}=await client.from(table).select("data").order("updated_at",{ascending:true});
      if(error) throw error;
      return (data||[]).map(row=>row.data).filter(Boolean);
    }

    async function seedIfEmpty(table, items){
      // Không có dữ liệu mẫu cục bộ thì không cần đếm (truy vấn count=exact trên bảng lớn tốn 0,3–2 giây).
      if(!items || !items.length) return false;
      const client=getSupabaseClient();
      const {count,error}=await client.from(table).select("id",{count:"exact",head:true});
      if(error) throw error;
      if((count||0)===0 && items && items.length){
        await upsertItems(table, items);
        return true;
      }
      return false;
    }

    async function loadFromDatabase(){
      const client=getSupabaseClient();
      if(!client) {
        updateDbStatus("CSDL: chưa cấu hình","db-offline");
        return false;
      }
      if(databaseLoading) return false;
      databaseLoading=true;
      try{
        updateDbStatus("CSDL: đang tải","db-offline");

        if(isUnitUser()){
          const [remoteTasks, remoteRequests] = await Promise.all([
            fetchCollection(DB_TABLES.tasks),
            client.from(DB_TABLES.updateRequests)
              .select("id,task_id,unit_name,proposed_data,status,review_note,created_at,reviewed_at")
              .order("created_at",{ascending:false})
          ]);
          if(remoteRequests.error) throw remoteRequests.error;
          const assignedUnit=canonicalUnitValue(currentProfile?.unit_name);
          tasks = remoteTasks.filter(task=>
            canonicalUnitValue(task?.unit)===assignedUnit
            || canonicalUnitValue(task?.coUnit)===assignedUnit
          );
          taskUpdateRequests = remoteRequests.data || [];
          loadedCollections.add("tasks");
          databaseReady=true;
          updateDbStatus("CSDL: đã kết nối","db-online");
          persistLocal(false);
          render();
          return true;
        }

        // VPĐU: chỉ tải nhiệm vụ (mọi đơn vị) và hàng đợi duyệt; không tải dữ liệu các phân hệ khác hay tài khoản.
        if(typeof window.isVpduUser==="function"&&window.isVpduUser()){
          const [remoteTasks]=await Promise.all([
            fetchCollection(DB_TABLES.tasks),
            loadAdminQueues(false)
          ]);
          tasks=remoteTasks;
          loadedCollections.add("tasks");
          databaseReady=true;
          updateDbStatus("CSDL: đã kết nối","db-online");
          persistLocal(false);
          render();
          return true;
        }

        // Pha 1 (đường găng): chỉ dữ liệu cần cho trang đầu — nhiệm vụ + hàng đợi quản trị, chạy song song.
        const [remoteTasks]=await Promise.all([
          fetchCollection(DB_TABLES.tasks),
          loadAdminQueues(false)
        ]);
        if(remoteTasks.length) tasks = remoteTasks;
        else await seedIfEmpty(DB_TABLES.tasks, tasks);
        loadedCollections.add("tasks");

        databaseReady=true;
        updateDbStatus("CSDL: đã kết nối","db-online");
        persistLocal(false);
        render();
        // Pha 2 chạy nền, không chặn Dashboard
        window.setTimeout(()=>{loadSecondaryCollections();},0);
        return true;
      }catch(error){
        console.error("Lỗi tải Supabase", error);
        databaseReady=false;
        updateDbStatus("CSDL: lỗi kết nối","db-error");
        showModuleToast?.("Lỗi kết nối CSDL", error.message || "Không tải được dữ liệu từ Supabase.");
        return false;
      }finally{
        databaseLoading=false;
      }
    }

    /* ---- Tải dữ liệu theo nhu cầu ----
       loadedCollections: bảng nào đã tải từ Supabase trong phiên này. saveAllToDatabase chỉ ghi lại các bảng
       đã tải, để dữ liệu mẫu cục bộ của bảng chưa tải không bao giờ ghi đè dữ liệu thật. */
    const loadedCollections=new Set();
    const SECONDARY_COLLECTIONS=Object.freeze([
      ["periods",()=>periods,value=>{periods=value;}],
      ["opinions",()=>opinions,value=>{opinions=value;}],
      ["conclusions",()=>conclusions,value=>{conclusions=value;}],
      ["baseOrgs",()=>baseOrgs,value=>{baseOrgs=value;}],
      ["baseReports",()=>baseReports,value=>{baseReports=value;}],
      ["dossiers",()=>dossiers,value=>{dossiers=value;}]
    ]);
    let secondaryCollectionsPromise=null;
    /* Pha 2: dữ liệu các phân hệ khác (Dư luận, Kết luận, Cơ sở, Hồ sơ, Kỳ báo cáo) tải nền SAU khi Dashboard đã dùng được. */
    function loadSecondaryCollections(){
      if(isUnitUser() || (typeof window.isVpduUser==="function"&&window.isVpduUser())) return Promise.resolve(false);
      const pending=SECONDARY_COLLECTIONS.filter(([key])=>!loadedCollections.has(key));
      if(!pending.length) return Promise.resolve(true);
      if(secondaryCollectionsPromise) return secondaryCollectionsPromise;
      secondaryCollectionsPromise=(async()=>{
        const results=await Promise.allSettled(pending.map(async([key,get,set])=>{
          const remote=await fetchCollection(DB_TABLES[key]);
          if(remote.length) set(remote);
          else await seedIfEmpty(DB_TABLES[key], get());
          loadedCollections.add(key);
        }));
        const failed=results.filter(result=>result.status==="rejected");
        if(failed.length){
          console.warn("Chưa tải được một phần dữ liệu phân hệ",failed[0].reason);
          updateDbStatus("CSDL: tải thiếu dữ liệu","db-error");
        }
        if(currentProfile)render();
        return !failed.length;
      })().finally(()=>{secondaryCollectionsPromise=null;});
      return secondaryCollectionsPromise;
    }
    window.loadSecondaryCollections=loadSecondaryCollections;

    /* Nhật ký thao tác: không tải lúc đăng nhập (bảng ~31.000 dòng, truy vấn 1,1 giây). Tải 50 dòng mỗi lần khi mở hoặc cuộn, tối đa 250 dòng như trước. */
    const AUDIT_PAGE_SIZE=50;
    const AUDIT_HISTORY_LIMIT=250;
    let auditOffset=0;
    let auditGeneration=0;
    let auditHasMore=true;
    let auditPagePromise=null;
    const pendingAuditIds=new Set();
    let auditLoaded=false;
    function loadRecentAuditLogs(){
      if(auditPagePromise)return auditPagePromise;
      const request=fetchAuditPage().finally(()=>{
        if(auditPagePromise===request)auditPagePromise=null;
      });
      auditPagePromise=request;
      return request;
    }
    async function fetchAuditPage(){
      const client=getSupabaseClient();
      if(!client||!databaseReady)return false;
      const generation=auditGeneration;
      const {data,error}=await client.from(DB_TABLES.audit)
        .select("id,data")
        .order("updated_at",{ascending:false})
        .order("id",{ascending:false})
        .range(auditOffset,auditOffset+AUDIT_PAGE_SIZE-1);
      if(generation!==auditGeneration)return false;
      if(error)throw error;
      const seen=new Set((data||[]).map(row=>String(row.id)));
      const existing=auditLogs.filter(item=>!seen.has(String(item.id))&&(auditLoaded||pendingAuditIds.has(String(item.id))));
      auditLogs=[...existing,...(data||[]).map(row=>row.data).filter(Boolean)].slice(0,AUDIT_HISTORY_LIMIT);
      auditOffset+=(data||[]).length;
      auditHasMore=(data||[]).length===AUDIT_PAGE_SIZE&&auditOffset<AUDIT_HISTORY_LIMIT;
      auditLoaded=true;
      return true;
    }
    function resetLazyCollections(){
      loadedCollections.clear();
      pendingAuditIds.clear();
      auditLoaded=false;
      auditOffset=0;
      auditGeneration++;
      auditPagePromise=null;
      auditHasMore=true;
      auditLogs=[];
      secondaryCollectionsPromise=null;
    }

    async function saveAllToDatabase(){
      if(!databaseReady || !isAdminUser()) return;
      try{
        const collections=[
          ["tasks",tasks],["periods",periods],["opinions",opinions],["conclusions",conclusions],
          ["baseOrgs",baseOrgs],["baseReports",baseReports],["dossiers",dossiers]
        ].filter(([key])=>loadedCollections.has(key));
        // Nhật ký: chỉ ghi các dòng phát sinh trong phiên (dòng cũ đã có trên máy chủ, không gửi lại).
        const newAudit=auditLogs.filter(item=>pendingAuditIds.has(String(item.id)));
        await Promise.all([
          ...collections.map(([key,items])=>upsertItems(DB_TABLES[key], items)),
          upsertItems(DB_TABLES.audit, newAudit)
        ]);
        newAudit.forEach(item=>pendingAuditIds.delete(String(item.id)));
        updateDbStatus("CSDL: đã lưu","db-online");
      }catch(error){
        console.error("Không lưu được Supabase", error);
        updateDbStatus("CSDL: lỗi lưu","db-error");
        showModuleToast?.("Lỗi lưu CSDL", error.message || "Không lưu được dữ liệu lên Supabase.");
      }
    }

    function queueDatabaseSave(){
      if(!databaseReady || !isAdminUser()) return;
      clearTimeout(databaseSaveTimer);
      databaseSaveTimer=setTimeout(saveAllToDatabase, 650);
    }

    async function signInWithSupabase(email, password){
      const client=getSupabaseClient();
      if(!client) throw new Error("Chưa cấu hình Supabase URL hoặc anon key.");
      const {data,error}=await client.auth.signInWithPassword({email,password});
      if(error) throw error;
      databaseReady=true;
      return data;
    }

    async function fetchCurrentProfile(userId){
      const client=getSupabaseClient();
      if(!client || !userId) throw new Error("Không xác định được hồ sơ tài khoản.");
      const {data,error}=await client
        .from("user_profiles")
        .select("id,email,full_name,phone,role,is_active,requested_unit,unit_name,approval_status,review_note,updated_at")
        .eq("id",userId)
        .single();
      if(error) throw error;
      return data;
    }

    function accessProfileSignature(profile){
      return [
        profile?.role||"",
        profile?.approval_status||"",
        profile?.is_active===true?"1":"0",
        canonicalUnitValue(profile?.unit_name)
      ].join("|");
    }

    function syncCurrentUserWithProfile(profile){
      if(!currentUser||!profile)return;
      const adminRole=profile.role==="admin";
      currentUser={
        ...currentUser,
        id:profile.id,
        email:profile.email||currentUser.email,
        name:profile.full_name||profile.unit_name||currentUser.name,
        role:adminRole?"Quản trị hệ thống":`Đơn vị · ${canonicalUnitValue(profile.unit_name)}`,
        unit:canonicalUnitValue(profile.unit_name),
        permissions:adminRole?["all"]:["tasks"]
      };
    }

    async function refreshCurrentAccessProfile(force=false){
      const appActive=document.getElementById("appScreen")?.classList.contains("active");
      if(
        getSupabaseConfig().authMode!=="supabase"
        || !appActive
        || !currentProfile?.id
        || accessProfileRefreshInFlight
      )return false;

      const now=Date.now();
      if(!force&&now-lastAccessProfileRefreshAt<15000)return false;
      accessProfileRefreshInFlight=true;
      try{
        const previousSignature=accessProfileSignature(currentProfile);
        const freshProfile=await fetchCurrentProfile(currentProfile.id);
        lastAccessProfileRefreshAt=Date.now();

        if(
          freshProfile.approval_status!=="approved"
          || freshProfile.is_active!==true
          || (freshProfile.role==="unit"&&!canonicalUnitValue(freshProfile.unit_name))
        ){
          await logout();
          setLoginMessage("Quyền truy cập của tài khoản đã thay đổi. Vui lòng liên hệ Admin.");
          return true;
        }

        const nextSignature=accessProfileSignature(freshProfile);
        currentProfile=freshProfile;
        syncCurrentUserWithProfile(freshProfile);
        if(previousSignature===nextSignature)return false;

        applyAccessControl();
        databaseReady=true;
        const loaded=await loadFromDatabase();
        if(!loaded)render();
        showModuleToast(
          "Quyền truy cập đã được đồng bộ",
          isAdminUser()
            ? "Tài khoản hiện có quyền Admin và được xem, thao tác toàn bộ hệ thống."
            : `Tài khoản hiện chỉ truy cập nhiệm vụ của ${canonicalUnitValue(currentProfile.unit_name)}.`
        );
        return true;
      }catch(error){
        console.warn("Không thể làm mới quyền truy cập",error);
        return false;
      }finally{
        accessProfileRefreshInFlight=false;
      }
    }

    async function loadAdminAccountRows(client){
      const rpcResult=await client.rpc("admin_list_user_accounts");
      if(!rpcResult.error)return rpcResult;
      const fallback=await client.from("user_profiles")
        .select("id,email,full_name,phone,role,is_active,requested_unit,unit_name,approval_status,review_note,created_at,reviewed_at")
        .order("created_at",{ascending:false});
      if(!fallback.error){
        fallback.data=(fallback.data||[]).map(profile=>({
          ...profile,
          email_confirmed_at:null,
          confirmation_sent_at:null,
          last_sign_in_at:null,
          banned_until:null,
          auth_status_unavailable:true
        }));
      }
      return fallback;
    }

    async function loadAdminQueues(showFeedback=false){
      if(!isAdminUser())return;
      const client=getSupabaseClient();
      if(!client)return;
      try{
        const [profilesResult, requestsResult]=await Promise.all([
          loadAdminAccountRows(client),
          client.from(DB_TABLES.updateRequests)
            .select("id,task_id,requested_by,unit_name,proposed_data,status,review_note,created_at,reviewed_at")
            .order("created_at",{ascending:false})
        ]);
        if(profilesResult.error)throw profilesResult.error;
        if(requestsResult.error)throw requestsResult.error;
        adminAccounts=profilesResult.data||[];
        taskUpdateRequests=requestsResult.data||[];
        const pendingAccounts=adminAccounts.filter(profile=>profile.approval_status==="pending");
        const hasNewAccount=adminQueueInitialized
          ? pendingAccounts.some(profile=>!knownPendingAccountIds.has(profile.id))
          : pendingAccounts.length>0;
        knownPendingAccountIds=new Set(pendingAccounts.map(profile=>profile.id));
        adminQueueInitialized=true;
        renderAdminAccounts();
        renderTaskApprovals();
        renderProjectManagerChrome();
        if(hasNewAccount){
          showModuleToast(
            "Có tài khoản chờ phê duyệt",
            `${pendingAccounts.length} tài khoản đơn vị đang chờ Admin kiểm tra và cấp quyền.`
          );
        }
        if(showFeedback)showModuleToast("Đã làm mới","Danh sách tài khoản và hàng đợi cập nhật đã được đồng bộ.");
      }catch(error){
        console.error("Không tải được hàng đợi Admin",error);
        showModuleToast("Lỗi tải dữ liệu",error.message||"Không tải được danh sách phê duyệt.");
      }
    }

    function accountStatusLabel(status){
      return {
        approved:["Đã duyệt","b-green"],
        pending:["Chờ duyệt","b-yellow"],
        rejected:["Đã từ chối","b-coral"],
        suspended:["Tạm ngưng","b-coral"]
      }[status]||["Chưa xác định","b-gray"];
    }

    function formatAdminDate(value,withTime=false){
      if(!value)return "—";
      const date=new Date(value);
      if(Number.isNaN(date.getTime()))return "—";
      return new Intl.DateTimeFormat("vi-VN",withTime
        ? {day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit"}
        : {day:"2-digit",month:"2-digit",year:"numeric"}
      ).format(date);
    }

    function userInitials(profile){
      const name=(profile.full_name||profile.email||"ĐV").trim();
      return name.split(/\s+/).filter(Boolean).slice(-2).map(part=>part.charAt(0)).join("").toUpperCase()||"ĐV";
    }

    function accountAuthState(profile){
      if(profile.auth_status_unavailable)return ["Chưa đồng bộ Auth","is-neutral"];
      if(profile.email_confirmed_at)return ["Đã xác nhận email","is-verified"];
      return ["Chưa xác nhận email","is-warning"];
    }

    function accountProviderPills(profile){
      const providers=Array.isArray(profile?.auth_providers)?profile.auth_providers:[];
      if(!providers.length)return "";
      const labels={email:"Mật khẩu",google:"Google"};
      return `<span class="pm-provider-pills" aria-label="Phương thức đăng nhập">${providers
        .map(provider=>`<span class="pm-provider-pill is-${escapeHtml(provider)}">${escapeHtml(labels[provider]||provider)}</span>`)
        .join("")}</span>`;
    }

    function setAccountFilter(filter){
      accountFilter=filter;
      document.querySelectorAll("[data-account-filter]").forEach(button=>{
        button.classList.toggle("active",button.dataset.accountFilter===filter);
      });
      renderAdminAccounts();
    }

    function renderAdminAccounts(){
      const list=document.getElementById("accountAdminList");
      if(!list)return;
      const rows=adminAccounts||[];
      const pending=rows.filter(x=>x.approval_status==="pending").length;
      const approved=rows.filter(x=>x.approval_status==="approved"&&x.is_active).length;
      const blocked=rows.filter(x=>["rejected","suspended"].includes(x.approval_status)).length;
      [["accountTotal",rows.length],["accountPending",pending],["accountApproved",approved],["accountBlocked",blocked]]
        .forEach(([id,value])=>{const el=document.getElementById(id);if(el)el.textContent=value;});
      const navBadge=document.getElementById("accountApprovalNavBadge");
      if(navBadge){
        navBadge.textContent=pending>99?"99+":String(pending);
        navBadge.hidden=pending===0;
      }

      const units=ORGANIZATION_UNITS.map(unit=>unit.value);
      const datalist=document.getElementById("unitNameOptions");
      if(datalist)datalist.innerHTML=ORGANIZATION_UNITS.map(unit=>`<option value="${escapeHtml(unit.value)}">${escapeHtml(unit.label)}</option>`).join("");
      const unitFilter=document.getElementById("accountUnitFilter");
      if(unitFilter){
        const selected=unitFilter.value;
        unitFilter.innerHTML=`<option value="">Tất cả đơn vị</option>${ORGANIZATION_UNITS.map(unit=>`<option value="${escapeHtml(unit.value)}">${escapeHtml(unit.label)}</option>`).join("")}`;
        unitFilter.value=units.includes(selected)?selected:"";
      }

      const search=norm(document.getElementById("accountSearch")?.value||"");
      const selectedUnit=document.getElementById("accountUnitFilter")?.value||"";
      const selectedRole=document.getElementById("accountRoleFilter")?.value||"";
      const filtered=rows.filter(profile=>{
        const isBlocked=["rejected","suspended"].includes(profile.approval_status);
        const matchesStatus=accountFilter==="all"
          || profile.approval_status===accountFilter
          || (accountFilter==="blocked"&&isBlocked);
        const matchesRole=!selectedRole||profile.role===selectedRole;
        const matchesUnit=!selectedUnit
          || canonicalUnitValue(profile.unit_name)===selectedUnit
          || canonicalUnitValue(profile.requested_unit)===selectedUnit;
        const haystack=norm([
          profile.full_name,
          profile.email,
          profile.phone,
          profile.position_title,
          profile.requested_unit,
          profile.unit_name,
          profile.role==="admin"?"Quản trị hệ thống":profile.role==="vpdu"?"Văn phòng Đảng ủy":profile.role==="ubkt"?"Ủy ban Kiểm tra":"Tài khoản đơn vị"
        ].filter(Boolean).join(" "));
        return matchesStatus&&matchesRole&&matchesUnit&&(!search||haystack.includes(search));
      });

      list.innerHTML=`
        <div class="pm-admin-table pm-user-table" role="table" aria-label="Danh sách tài khoản đơn vị">
          <div class="pm-admin-table-row is-head" role="row">
            <span>Người dùng</span><span>Vai trò / đơn vị</span><span>Xác minh</span><span>Trạng thái</span><span>Ngày tạo</span><span>Thao tác</span>
          </div>
          ${filtered.map(profile=>{
        const [label,badge]=accountStatusLabel(profile.approval_status);
        const isAdmin=profile.role==="admin";
        const isCurrentAccount=profile.id===currentProfile?.id;
        const [authLabel,authClass]=accountAuthState(profile);
        const needsActivation=profile.approval_status==="approved"&&!profile.email_confirmed_at&&!profile.auth_status_unavailable;
        return `
          <article class="pm-admin-table-row" role="row">
            <div class="pm-table-user" role="cell">
              <i>${escapeHtml(userInitials(profile))}</i>
              <span>
                <b>${escapeHtml(profile.full_name||"Chưa cập nhật họ tên")}</b>
                <small>${escapeHtml(profile.email||"—")}${profile.phone?` · ${escapeHtml(profile.phone)}`:""}</small>
                ${profile.position_title?`<small class="pm-cell-note">${escapeHtml(profile.position_title)}</small>`:""}
              </span>
            </div>
            <div class="pm-table-stack" role="cell">
              <b>${isAdmin?"Quản trị hệ thống":"Tài khoản đơn vị"}</b>
              <small>${isAdmin?"Toàn quyền hệ thống":escapeHtml(profile.unit_name||profile.requested_unit||"Chưa gán đơn vị")}</small>
            </div>
            <div role="cell">
              <span class="pm-auth-pill ${authClass}"><i></i>${authLabel}</span>
              ${accountProviderPills(profile)}
              ${profile.last_sign_in_at?`<small class="pm-cell-note">Đăng nhập: ${formatAdminDate(profile.last_sign_in_at,true)}</small>`:""}
            </div>
            <div role="cell">
              <span class="badge ${badge}">${label}</span>
              ${profile.review_note?`<small class="pm-cell-note">${escapeHtml(profile.review_note)}</small>`:""}
            </div>
            <div class="pm-table-stack" role="cell">
              <b>${formatAdminDate(profile.created_at)}</b>
              <small>${profile.reviewed_at?`Duyệt ${formatAdminDate(profile.reviewed_at)}`:"Chưa xử lý"}</small>
            </div>
            <div class="pm-table-actions" role="cell">
              ${isCurrentAccount
                ? `<span class="pm-protected-label">Tài khoản đang đăng nhập</span>`
                : `<button type="button" class="btn btn-ghost" onclick="openUserEditModal('${profile.id}')">Xem / sửa</button>
                   ${profile.approval_status==="pending"||needsActivation
                     ? `<button type="button" class="btn btn-primary" onclick="reviewUserAccount('${profile.id}','approved')">${needsActivation?"Hoàn tất kích hoạt":"Duyệt & kích hoạt"}</button>`
                     : ""}
                   ${profile.approval_status==="approved"&&!needsActivation
                     ? `<button type="button" class="btn btn-ghost" onclick="openUserEditModal('${profile.id}','suspended')">Tạm ngưng</button>`
                     : ""}`}
            </div>
          </article>`;
          }).join("")}
        </div>
        ${filtered.length?"":`<div class="pm-admin-empty"><b>Không có tài khoản phù hợp</b><p>Thử đổi trạng thái, đơn vị hoặc từ khóa tìm kiếm.</p></div>`}
      `;
    }

    function openUserEditModal(userId,statusOverride=""){
      if(!isAdminUser())return;
      const profile=adminAccounts.find(item=>item.id===userId);
      if(!profile||profile.id===currentProfile?.id){
        showModuleToast("Không thể chỉnh sửa","Không thể tự thay đổi vai trò hoặc trạng thái của tài khoản Admin đang đăng nhập.");
        return;
      }
      userEditId.value=profile.id;
      userEditFullName.value=profile.full_name||"";
      userEditEmail.value=profile.email||"";
      userEditPhone.value=profile.phone||"";
      userEditRequestedUnit.value=profile.requested_unit||"";
      userEditRole.value=profile.role==="admin"?"admin":"unit";
      userEditUnit.value=canonicalUnitValue(profile.unit_name||profile.requested_unit||"");
      userEditUnit.dataset.lastUnit=canonicalUnitValue(profile.unit_name||profile.requested_unit||"");
      syncUserEditRoleFields(false);
      userEditStatus.value=statusOverride||(["approved","suspended","rejected"].includes(profile.approval_status)?profile.approval_status:"approved");
      userEditNote.value=profile.review_note||"";
      const [authLabel,authClass]=accountAuthState(profile);
      const authStatus=document.getElementById("userEditAuthStatus");
      if(authStatus){
        authStatus.className=`pm-auth-status-banner ${authClass}`;
        authStatus.innerHTML=`
          <span aria-hidden="true">${profile.email_confirmed_at?"✓":"!"}</span>
          <div><b>${authLabel}</b><p>${profile.email_confirmed_at
            ? "Supabase Auth đã cho phép tài khoản xác thực bằng email và mật khẩu."
            : "Khi Admin lưu trạng thái Đang hoạt động, hệ thống sẽ đồng thời xác nhận email trên Supabase Auth."}</p></div>`;
      }
      userEditModal.classList.add("open");
      lockScroll();
    }

    function syncUserEditRoleFields(restoreUnit=true){
      const role=document.getElementById("userEditRole")?.value||"unit";
      const unitSelect=document.getElementById("userEditUnit");
      const unitField=document.getElementById("userEditUnitField");
      const requiredMark=document.getElementById("userEditUnitRequired");
      const help=document.getElementById("userEditUnitHelp");
      if(!unitSelect)return;
      const adminRole=role==="admin";
      if(adminRole){
        const currentUnit=canonicalUnitValue(unitSelect.value);
        if(currentUnit)unitSelect.dataset.lastUnit=currentUnit;
        unitSelect.value="";
        unitSelect.disabled=true;
      }else{
        unitSelect.disabled=false;
        if(restoreUnit&&!canonicalUnitValue(unitSelect.value)){
          unitSelect.value=canonicalUnitValue(
            unitSelect.dataset.lastUnit
            || document.getElementById("userEditRequestedUnit")?.value
            || ""
          );
        }
      }
      unitField?.classList.toggle("is-disabled",adminRole);
      if(requiredMark)requiredMark.hidden=adminRole;
      if(help)help.textContent=adminRole
        ? "Admin được xem và thao tác toàn bộ hệ thống; không giới hạn theo đơn vị."
        : "Tài khoản đơn vị chỉ xem nhiệm vụ được giao cho đơn vị này.";
    }

    function closeUserEditModal(){
      userEditModal.classList.remove("open");
      unlockScroll();
    }

    async function saveUserProfileEdit(){
      if(!isAdminUser())return;
      const userId=userEditId.value;
      const decision=userEditStatus.value;
      const role=userEditRole.value==="admin"?"admin":"unit";
      const unit=role==="unit"?canonicalUnitValue(userEditUnit.value):"";
      if(decision==="approved"&&role==="unit"&&!unit){
        showModuleToast("Thiếu đơn vị được cấp quyền","Vui lòng nhập đúng tên đơn vị trước khi kích hoạt tài khoản.");
        userEditUnit.focus();
        return;
      }
      const client=getSupabaseClient();
      const {error}=await client.rpc("set_user_account_access",{
        p_user_id:userId,
        p_role:role,
        p_decision:decision,
        p_unit_name:unit||null,
        p_note:userEditNote.value.trim()||null
      });
      if(error){
        showModuleToast("Chưa lưu được người dùng",error.message);
        return;
      }
      closeUserEditModal();
      await loadAdminQueues(false);
      showModuleToast(
        decision==="approved"?"Đã kích hoạt tài khoản":"Đã cập nhật người dùng",
        decision==="approved"
          ? `${role==="admin"?"Quyền Admin toàn hệ thống":"Quyền theo đơn vị"} và trạng thái Supabase Auth đã được đồng bộ.`
          : "Vai trò, đơn vị và trạng thái truy cập đã được cập nhật."
      );
    }

    async function reviewUserAccount(userId,decision){
      if(!isAdminUser())return;
      const profile=adminAccounts.find(item=>item.id===userId);
      const role=profile?.role==="admin"?"admin":"unit";
      const unit=role==="unit"?canonicalUnitValue(profile?.unit_name||profile?.requested_unit||""):"";
      if(decision==="approved"&&role==="unit"&&!unit){
        openUserEditModal(userId,"approved");
        showModuleToast("Cần gán đơn vị","Kiểm tra và chọn đúng đơn vị trước khi kích hoạt tài khoản.");
        return;
      }
      const client=getSupabaseClient();
      const {error}=await client.rpc("set_user_account_access",{
        p_user_id:userId,
        p_role:role,
        p_decision:decision,
        p_unit_name:unit||null,
        p_note:profile?.review_note||null
      });
      if(error){
        showModuleToast("Chưa xử lý được tài khoản",error.message);
        return;
      }
      await loadAdminQueues(false);
      showModuleToast(
        decision==="approved"?"Đã duyệt và kích hoạt":"Đã cập nhật tài khoản",
        decision==="approved"
          ? "Người dùng có thể đăng nhập bằng email và mật khẩu đã đăng ký."
          : "Trạng thái tài khoản đã được cập nhật."
      );
    }

    function setApprovalFilter(filter){
      approvalFilter=filter;
      document.querySelectorAll("[data-approval-filter]").forEach(button=>{
        button.classList.toggle("active",button.dataset.approvalFilter===filter);
      });
      renderTaskApprovals();
    }

    function taskApprovalProgress(value){
      const numeric=Number(value);
      return Number.isFinite(numeric)?Math.max(0,Math.min(100,numeric)):0;
    }

    function taskApprovalValue(value,fallback="Chưa nhập"){
      if(value===undefined||value===null||String(value).trim()==="")return fallback;
      return String(value);
    }

    function renderTaskApprovals(){
      const list=document.getElementById("taskApprovalList");
      if(!list)return;
      const rows=taskUpdateRequests||[];
      [["updatePending",rows.filter(x=>x.status==="pending").length],
       ["updateApproved",rows.filter(x=>x.status==="approved").length],
       ["updateRejected",rows.filter(x=>x.status==="rejected").length]]
        .forEach(([id,value])=>{const el=document.getElementById(id);if(el)el.textContent=value;});

      const search=norm(document.getElementById("approvalSearch")?.value||"");
      const filtered=rows.filter(request=>{
        const task=tasks.find(item=>String(item.id)===String(request.task_id));
        const profile=adminAccounts.find(item=>item.id===request.requested_by);
        const matchesStatus=approvalFilter==="all"||request.status===approvalFilter;
        const haystack=norm([
          task?.task,task?.summary,task?.code,request.unit_name,
          profile?.unit_name,profile?.full_name,profile?.email
        ].filter(Boolean).join(" "));
        return matchesStatus&&(!search||haystack.includes(search));
      });

      list.innerHTML=`
        <div class="pm-admin-table pm-approval-table" role="table" aria-label="Hàng đợi duyệt cập nhật tiến độ">
          <div class="pm-admin-table-row is-head" role="row">
            <span>Nhiệm vụ</span><span>Đơn vị / người gửi</span><span>Nội dung thay đổi</span><span>Tiến độ</span><span>Gửi lúc</span><span>Trạng thái</span><span>Thao tác</span>
          </div>
          ${filtered.map(request=>{
            const task=tasks.find(item=>String(item.id)===String(request.task_id));
            const profile=adminAccounts.find(item=>item.id===request.requested_by);
            const patch=request.proposed_data||{};
            const [label,badge]=accountStatusLabel(request.status);
            const progress=taskApprovalProgress(patch.progress);
            const changes=[
              Object.prototype.hasOwnProperty.call(patch,"status")?"Trạng thái":null,
              Object.prototype.hasOwnProperty.call(patch,"progress")?"Tiến độ":null,
              Object.prototype.hasOwnProperty.call(patch,"result")?"Kết quả":null,
              Object.prototype.hasOwnProperty.call(patch,"recommendation")||Object.prototype.hasOwnProperty.call(patch,"kien_nghi_xu_ly")?"Kiến nghị":null
            ].filter(Boolean);
            return `
              <article class="pm-admin-table-row" role="row">
                <div class="pm-table-stack pm-approval-task" role="cell">
                  <b>${escapeHtml(task?.task||task?.summary||`Nhiệm vụ ${request.task_id}`)}</b>
                  <small>${escapeHtml(task?.code||request.task_id||"—")}</small>
                </div>
                <div class="pm-table-stack" role="cell">
                  <b>${escapeHtml(request.unit_name||profile?.unit_name||"Chưa xác định")}</b>
                  <small>${escapeHtml(profile?.full_name||profile?.email||"Tài khoản đơn vị")}</small>
                </div>
                <div class="pm-change-tags" role="cell">
                  ${(changes.length?changes:["Cập nhật nhiệm vụ"]).map(item=>`<span>${escapeHtml(item)}</span>`).join("")}
                </div>
                <div class="pm-progress-cell" role="cell">
                  <b>${progress}%</b>
                  <i><span style="width:${progress}%"></span></i>
                </div>
                <div class="pm-table-stack" role="cell">
                  <b>${formatAdminDate(request.created_at,true)}</b>
                  <small>${request.reviewed_at?`Xử lý ${formatAdminDate(request.reviewed_at,true)}`:"Chưa xử lý"}</small>
                </div>
                <div role="cell">
                  <span class="badge ${badge}">${label}</span>
                  ${request.review_note?`<small class="pm-cell-note">${escapeHtml(request.review_note)}</small>`:""}
                </div>
                <div class="pm-table-actions" role="cell">
                  <button type="button" class="btn ${request.status==="pending"?"btn-primary":"btn-ghost"}" onclick="openTaskApprovalModal('${request.id}')">
                    ${request.status==="pending"?"Xem & xử lý":"Xem chi tiết"}
                  </button>
                </div>
              </article>`;
          }).join("")}
        </div>
        ${filtered.length?"":`<div class="pm-admin-empty"><b>Không có đề nghị phù hợp</b><p>Thử đổi trạng thái hoặc từ khóa tìm kiếm.</p></div>`}
      `;
    }

    function approvalCompareCard(label,currentValue,proposedValue,options={}){
      const current=taskApprovalValue(currentValue,options.fallback||"Chưa nhập");
      const proposed=taskApprovalValue(proposedValue,current);
      const changed=String(current)!==String(proposed);
      return `
        <section class="pm-change-card ${changed?"is-changed":""}">
          <header><b>${escapeHtml(label)}</b>${changed?`<span>Đề nghị thay đổi</span>`:`<span class="is-same">Không đổi</span>`}</header>
          <div class="pm-change-comparison">
            <div><small>Hiện tại</small><p>${escapeHtml(current)}</p></div>
            <i aria-hidden="true">→</i>
            <div><small>Đơn vị đề nghị</small><p>${escapeHtml(proposed)}</p></div>
          </div>
        </section>`;
    }

    function openTaskApprovalModal(requestId){
      if(!isAdminUser())return;
      const request=taskUpdateRequests.find(item=>String(item.id)===String(requestId));
      if(!request){
        showModuleToast("Không tìm thấy đề nghị","Dữ liệu có thể vừa được thay đổi. Vui lòng làm mới hàng đợi.");
        return;
      }
      const task=tasks.find(item=>String(item.id)===String(request.task_id));
      const profile=adminAccounts.find(item=>item.id===request.requested_by);
      const patch=request.proposed_data||{};
      const currentRecommendation=task?.recommendation||task?.kien_nghi_xu_ly||task?.note||"";
      const proposedRecommendation=patch.recommendation??patch.kien_nghi_xu_ly??patch.note;
      const [label,badge]=accountStatusLabel(request.status);
      taskApprovalReviewId.value=request.id;
      taskApprovalReviewNote.value=request.review_note||"";
      taskApprovalReviewBody.innerHTML=`
        <div class="pm-approval-context">
          <div>
            <span class="badge ${badge}">${label}</span>
            <h4>${escapeHtml(task?.task||task?.summary||`Nhiệm vụ ${request.task_id}`)}</h4>
            <p>${escapeHtml(task?.code||request.task_id||"—")} · ${escapeHtml(request.unit_name||profile?.unit_name||"Chưa xác định đơn vị")}</p>
          </div>
          <dl>
            <div><dt>Người gửi</dt><dd>${escapeHtml(profile?.full_name||profile?.email||"Tài khoản đơn vị")}</dd></div>
            <div><dt>Thời điểm gửi</dt><dd>${formatAdminDate(request.created_at,true)}</dd></div>
          </dl>
        </div>
        <div class="pm-change-grid">
          ${approvalCompareCard("Trạng thái",task?.status,patch.status)}
          ${approvalCompareCard("Mức độ hoàn thành",`${taskApprovalProgress(task?.progress)}%`,patch.progress===undefined?undefined:`${taskApprovalProgress(patch.progress)}%`)}
          ${approvalCompareCard("Kết quả thực hiện",task?.result,patch.result)}
          ${approvalCompareCard("Kiến nghị / vướng mắc",currentRecommendation,proposedRecommendation,{fallback:"Không có"})}
        </div>`;
      const isPending=request.status==="pending";
      taskApprovalReviewNote.readOnly=!isPending;
      taskApprovalReviewNoteWrap.hidden=!isPending&&!request.review_note;
      taskApprovalRejectButton.hidden=!isPending;
      taskApprovalApproveButton.hidden=!isPending;
      taskApprovalModal.classList.add("open");
      lockScroll();
    }

    function closeTaskApprovalModal(){
      taskApprovalModal.classList.remove("open");
      unlockScroll();
    }

    async function submitTaskApprovalDecision(decision){
      if(!isAdminUser())return;
      const requestId=taskApprovalReviewId.value;
      const reviewedRequest=taskUpdateRequests.find(request=>String(request.id)===String(requestId));
      const note=taskApprovalReviewNote.value.trim();
      if(decision==="rejected"&&!note){
        showModuleToast("Cần nhập lý do từ chối","Ý kiến này sẽ giúp đơn vị biết nội dung cần điều chỉnh.");
        taskApprovalReviewNote.focus();
        return;
      }
      const approveButton=document.getElementById("taskApprovalApproveButton");
      const rejectButton=document.getElementById("taskApprovalRejectButton");
      [approveButton,rejectButton].forEach(button=>{if(button)button.disabled=true;});
      try{
        const client=getSupabaseClient();
        const {error}=await client.rpc("review_task_update",{
          p_request_id:requestId,
          p_decision:decision,
          p_review_note:note||null
        });
        if(error)throw error;
        const remoteTasks=await fetchCollection(DB_TABLES.tasks);
        tasks=remoteTasks;
        if(decision==="approved"&&reviewedRequest){
          const updatedTask=tasks.find(task=>String(task.id)===String(reviewedRequest.task_id));
          if(updatedTask){
            recordTaskNotification(
              updatedTask,
              "status",
              "Admin đã phê duyệt cập nhật nhiệm vụ",
              `${reviewedRequest.unit_name||"Đơn vị"} · ${reviewedRequest.proposed_data?.status||"Cập nhật tiến độ"}`
            );
            recordTaskActivity(updatedTask,"approval","Admin đã phê duyệt cập nhật do đơn vị gửi.");
            persistLocal();
          }
        }
        closeTaskApprovalModal();
        await loadAdminQueues(false);
        render();
        showModuleToast("Đã xử lý đề nghị",decision==="approved"?"Dữ liệu nhiệm vụ đã được cập nhật.":"Đã gửi lý do từ chối cho đơn vị.");
      }catch(error){
        showModuleToast("Chưa xử lý được đề nghị",error.message||"Vui lòng thử lại.");
      }finally{
        [approveButton,rejectButton].forEach(button=>{if(button)button.disabled=false;});
      }
    }

    function reviewTaskRequest(requestId){
      openTaskApprovalModal(requestId);
    }


    const SENSITIVE_LOCAL_STORAGE_KEYS = Object.freeze([
      "ubkt_tanmy_tasks_v1",
      "ubkt_tanmy_periods_v1",
      "ubkt_tanmy_audit_v1",
      "ubkt_tanmy_opinions_v1",
      "ubkt_tanmy_conclusions_v1",
      "ubkt_tanmy_base_reports_v1",
      "ubkt_tanmy_base_topics_v1",
      "ubkt_tanmy_dossiers_v1"
    ]);

    function clearCachedBusinessData(){
      try{
        SENSITIVE_LOCAL_STORAGE_KEYS.forEach(key=>localStorage.removeItem(key));
      }catch(error){
        console.warn("Không thể xóa bộ nhớ dữ liệu cũ trên trình duyệt",error);
      }
    }

    function persistLocal(syncDatabase=true){
      clearCachedBusinessData();
      if(syncDatabase) queueDatabaseSave();
    }


    const ORGANIZATION_UNITS = Object.freeze([
      {value:"Ban Xây dựng Đảng",label:"Ban Xây dựng Đảng"},
      {value:"BCHQS",label:"Ban Chỉ huy Quân sự (BCHQS)"},
      {value:"Đảng uỷ - BCH Công an phường",label:"Đảng ủy - BCH Công an phường"},
      {value:"HĐND",label:"Hội đồng nhân dân (HĐND)"},
      {value:"MTTQ",label:"Ủy ban MTTQ Việt Nam phường (MTTQ)"},
      {value:"TTCT",label:"Trung tâm Chính trị (TTCT)"},
      {value:"UBKT",label:"Ủy ban Kiểm tra (UBKT)"},
      {value:"UBND Phường",label:"Ủy ban nhân dân Phường"},
      {value:"VPĐU",label:"Văn phòng Đảng ủy (VPĐU)"}
    ]);

    /* Chuẩn hóa tên đơn vị về đúng danh mục ORGANIZATION_UNITS (khớp hàm private.normalize_unit_name trên Supabase).
       Trả "" nếu không thuộc danh mục. Chỉ đối chiếu nguyên cụm để không gán nhầm đơn vị. */
    const UNIT_ALIASES=Object.freeze({
      "Ban Xây dựng Đảng":["ban xay dung dang","ban xdd","ban xd dang","ban x d dang"],
      "BCHQS":["bchqs","ban chi huy quan su","ban chi huy quan su phuong","bchqs - ban chi huy quan su","quan su"],
      "Đảng uỷ - BCH Công an phường":["dang uy - bch cong an phuong","bch cong an phuong","bch cong an","cong an phuong","cong an"],
      "HĐND":["hdnd","hoi dong nhan dan"],
      "MTTQ":["mttq","uy ban mttq","uy ban mttq viet nam","uy ban mttq viet nam phuong","uy ban mat tran to quoc viet nam phuong"],
      "TTCT":["ttct","trung tam chinh tri","ttct - trung tam chinh tri"],
      "UBKT":["ubkt","uy ban kiem tra","uy ban kiem tra dang uy"],
      "UBND Phường":["ubnd","ubnd phuong","uy ban nhan dan","uy ban nhan dan phuong"],
      "VPĐU":["vpdu","van phong dang uy","van phong dang uy phuong"]
    });
    const UNIT_ALIAS_LOOKUP=Object.freeze(Object.entries(UNIT_ALIASES).reduce((map,[unit,keys])=>{keys.forEach(key=>{map[key]=unit;});return map;},{}));
    function unitAliasKey(value){
      return String(value??"").replace(/\\n|\n/g," ").normalize("NFD").replace(/[\u0300-\u036f]/g,"")
        .toLowerCase().replace(/đ/g,"d").replace(/\s*[–—-]\s*/g," - ").replace(/\s+/g," ").trim();
    }
    function canonicalUnitName(value){
      if(value===undefined||value===null)return "";
      return UNIT_ALIAS_LOOKUP[unitAliasKey(value)]||"";
    }

    function canonicalUnitValue(value){
      return canonicalUnitName(value);
    }

    function organizationUnitOptions(selected="",blankLabel="Chọn đơn vị"){
      const canonicalSelected=canonicalUnitValue(selected);
      return `<option value="">${escapeHtml(blankLabel)}</option>`+
        ORGANIZATION_UNITS.map(unit=>`
          <option value="${escapeHtml(unit.value)}" ${unit.value===canonicalSelected?"selected":""}>${escapeHtml(unit.label)}</option>
        `).join("");
    }

    function populateOrganizationUnitSelects(){
      [
        ["registerUnit","Chọn đơn vị trong danh mục"],
        ["completeUnit","Chọn đơn vị trong danh mục"],
        ["inUnit","Chọn đơn vị chủ trì"],
        ["inCoUnit","Không có / chưa phân công"],
        ["userEditUnit","Chọn đơn vị được cấp quyền"]
      ].forEach(([id,blankLabel])=>{
        const select=document.getElementById(id);
        if(!select||select.tagName!=="SELECT")return;
        const selected=select.value;
        select.innerHTML=organizationUnitOptions(selected,blankLabel);
      });
    }

    function normalizeAllUnitNames(){
      [tasks,opinions,conclusions].forEach(list=>{
        if(!Array.isArray(list)) return;
        list.forEach(item=>{
          ["unit","coUnit","entity"].forEach(key=>{
            if(item && item[key]) item[key]=normalizeUnitName(item[key]);
          });
        });
      });
    }

    const filters = {keyword:"",group:"",unit:"",status:"",deadline:"",doc:"",quick:"",epic:""};
    let taskViewMode = "board";
    let draggedTaskId = null;
    let kanbanSprintScope = "active";
    let detailWorkspaceTab = "activity";
    let projectManagementSearch = "";
    let managementRoadmapMode = "timeline";
    let managementRoadmapScale = "week";
    let managementRoadmapProject = "";
    let managementRoadmapSearch = "";
    const roadmapExpandedProjects = new Set();
    let projectEditTab = "general";
    let projectEditorMembers = [];
    let projectEditorStatuses = [];
    let projectEditorSprints = [];
    let projectEditorTaskScope = [];
    let projectEditorSprintAssignments = {};
    let charts = {};

    let opinionFilters = {
  source: "",
  sentiment: "",
  authority: "",
  status: "",
  keyword: ""
};
    let conclusionFilters={keyword:"",group:"",status:"",unit:"",risk:""};
    let baseOrgFilters={year:"2026",type:"",status:"",keyword:""};
    opinions=[
      {id:"DL-001",source:"Họp chi bộ",date:"2026-05-06",sentiment:"trung tính",risk:"trung bình",entity:"Cán bộ phụ trách địa bàn",unit:"Chi bộ khu phố",content:"Đảng viên phản ánh việc tiếp nhận thông tin từ cơ sở còn chậm, đề nghị tăng cường lịch nắm tình hình địa bàn.",action:"Giao Văn phòng tổng hợp, UBKT theo dõi và báo cáo tại giao ban.",status:"đang xác minh"},
      {id:"DL-002",source:"Tiếp xúc cử tri",date:"2026-05-08",sentiment:"tiêu cực",risk:"cao",entity:"Bộ phận tiếp nhận hồ sơ",unit:"UBND",content:"Một số cử tri phản ánh thái độ hướng dẫn thủ tục hành chính chưa thống nhất, cần kiểm tra trách nhiệm cán bộ liên quan.",action:"Chuyển nội dung sang nhóm theo dõi, đề xuất xác minh ban đầu.",status:"đang xác minh"},
      {id:"DL-003",source:"Mạng xã hội",date:"2026-05-09",sentiment:"tiêu cực",risk:"trung bình",entity:"Cán bộ khu phố",unit:"Hệ thống chính trị cơ sở",content:"Xuất hiện bình luận về việc chậm phản hồi kiến nghị dân sinh trên địa bàn.",action:"Theo dõi nguồn tin, đối chiếu với phản ánh chính thức trước khi tham mưu xử lý.",status:"mới ghi nhận"},
      {id:"DL-004",source:"Họp cử tri",date:"2026-05-10",sentiment:"tích cực",risk:"thấp",entity:"Tổ công tác khu phố",unit:"MTTQ",content:"Cử tri đánh giá tích cực việc vận động người dân tham gia vệ sinh môi trường và giữ gìn an ninh trật tự.",action:"Ghi nhận, đưa vào báo cáo dư luận tích cực.",status:"đã kết thúc"}
    ];
    conclusions=[];



    const CONCLUSION_DEMO_SEED=[];
    function seedConclusionDemoDataFromExcel(force=false){const list=getConclusionState();if(list.length&&!force)return;const seeded=CONCLUSION_DEMO_SEED.map(x=>normalizeConclusion({...x,source:"Báo cáo tiến độ thực hiện KTLL và VBCĐ ngày 11.05.2026",progressLogs:[{date:"2026-05-11",content:"Tiếp nhận dữ liệu từ báo cáo tiến độ.",user:"Hệ thống",attachment:""}],is_deleted:false}));if(force) list.length=0;seeded.forEach(x=>list.push(x));persistLocal();renderConclusions();}

    let duplicateConfirmed = false;
    let editingTaskId = null;
    let currentUser = null;

    /* Đăng nhập (mật khẩu, Google), đăng ký đơn vị, quên/đặt lại mật khẩu, màn hình trạng thái tài khoản
       và hết phiên: xem assets/auth-experience.js (login, setLoginMessage, friendlyAuthError, ...). */

    function applyAccessControl(){
      const unitMode=isUnitUser();
      document.body.classList.toggle("ubkt-unit-mode",unitMode);
      document.querySelectorAll("[data-admin-only]").forEach(el=>el.hidden=!isAdminUser());
      document.querySelectorAll("[data-unit-only]").forEach(el=>el.hidden=!unitMode);
      const unitScopeName=document.getElementById("unitScopeName");
      if(unitScopeName)unitScopeName.textContent=canonicalUnitValue(currentProfile?.unit_name)||"Chưa được gán";
      if(unitMode){
        tasks=[];
        taskUpdateRequests=[];
        filters.keyword="";
        filters.group="";
        filters.unit="";
        filters.status="";
        filters.deadline="";
        filters.doc="";
        filters.quick="";
        filters.epic="";
        switchPage("tasks");
      }
    }

    async function logout(){
      try{
        if(getSupabaseConfig().authMode==="supabase")await getSupabaseClient()?.auth.signOut();
      }catch(error){
        console.warn("Không thể kết thúc phiên Supabase",error);
      }
      currentUser=null;
      currentProfile=null;
      lastAccessProfileRefreshAt=0;
      accessProfileRefreshInFlight=false;
      adminAccounts=[];
      taskUpdateRequests=[];
      adminQueueInitialized=false;
      knownPendingAccountIds=new Set();
      databaseReady=false;
      resetLazyCollections();
      clearCachedBusinessData();
      document.body.classList.remove("ubkt-unit-mode");
      document.getElementById("appScreen")?.classList.remove("active");
      document.getElementById("loginScreen")?.classList.add("active");
      document.getElementById("loginPass").value="";
      updateDbStatus("CSDL: chờ đăng nhập","db-offline");
      window.scrollTo(0,0);
    }

    function toggleSidebar(force){
      const sb=document.getElementById("sidebar");
      const ov=document.getElementById("sideOverlay");
      const open = force!==undefined ? force : !sb.classList.contains("open");
      sb.classList.toggle("open",open);
      ov.classList.toggle("open",open);
    }

    function toggleCollapseSidebar(){
      document.body.classList.toggle("sidebar-collapsed");
      const collapsed=document.body.classList.contains("sidebar-collapsed");
      const button=document.querySelector("#sidebar .pm-collapse");
      if(button){
        const label=collapsed?"Mở rộng thanh điều hướng":"Thu gọn thanh điều hướng";
        button.title=label;
        button.setAttribute("aria-label",label);
      }
    }


    let __scrollLockY = 0;
    let __scrollLockCount = 0;

    function lockScroll(){
      __scrollLockCount++;
      if(__scrollLockCount > 1) return;
      __scrollLockY = window.scrollY || document.documentElement.scrollTop || 0;
      document.body.style.position = "fixed";
      document.body.style.top = `-${__scrollLockY}px`;
      document.body.style.left = "0";
      document.body.style.right = "0";
      document.body.style.width = "100%";
      document.body.style.overflow = "hidden";
    }

    function unlockScroll(){
      if(__scrollLockCount > 0) __scrollLockCount--;
      if(__scrollLockCount > 0) return;
      document.body.style.position = "";
      document.body.style.top = "";
      document.body.style.left = "";
      document.body.style.right = "";
      document.body.style.width = "";
      document.body.style.overflow = "";
      window.scrollTo(0, __scrollLockY || 0);
      __scrollLockY = 0;
    }


    function hideModuleToast(){
      const box=document.getElementById("moduleToast");
      if(box) box.classList.remove("show");
    }

    function showModuleToast(title, message){
      const box=document.getElementById("moduleToast");
      if(!box) return;
      moduleToastTitle.textContent=title;
      moduleToastText.textContent=message;
      const normalized=norm(`${title} ${message}`);
      box.dataset.tone=normalized.includes("loi")||normalized.includes("khong the")||normalized.includes("chua ")
        ? "danger"
        : (normalized.includes("da ")||normalized.includes("thanh cong") ? "success" : "info");
      box.classList.remove("show");
      void box.offsetWidth;
      box.classList.add("show");
      clearTimeout(window.__moduleToastTimer);
      window.__moduleToastTimer=setTimeout(hideModuleToast,5200);
    }


    function switchPage(page){
      // Khi đã nạp bảng phân quyền (task-grid-final.js), quyền trang do canAccessPage quyết định; đoạn dưới chỉ là dự phòng.
      if(typeof window.canAccessPage==="function"&&currentProfile){
        if(!window.canAccessPage(page))page=(window.taskRoleAccess?.().pages||["tasks"])[0]||"tasks";
      }else if(isUnitUser()&&!(["tasks","resolutions"].includes(page))){
        showModuleToast("Chỉ truy cập nhiệm vụ của đơn vị","Tài khoản đơn vị không được mở các khu vực quản trị hoặc dữ liệu khác.");
        page="tasks";
      }
      const adminPages=["opinion","conclusions","baseorgs","dossiers","accounts","approvals"];
      if(typeof window.canAccessPage!=="function" && adminPages.includes(page) && !isAdminUser()){
        showModuleToast("Không có quyền truy cập","Tài khoản đơn vị chỉ được xem các nhiệm vụ thuộc đơn vị mình.");
        page="tasks";
      }
      document.querySelectorAll(".page").forEach(p=>p.classList.add("hidden"));
      document.getElementById("page-"+page).classList.remove("hidden");
      document.querySelectorAll(".nav-item").forEach(n=>n.classList.toggle("active",n.dataset.page===page));
      const titles={
  dashboard:"Tổng quan nhiệm vụ",
  projects:"Dự án và chương trình",
  tasks:"Quản lý nhiệm vụ",
  roadmap:"Roadmap",
  resolutions:"Theo dõi 11 Nghị quyết",
  opinion:"Tổ Công tác 1374",
  conclusions:"Giám sát KL Thanh tra, Kiểm tra",
  dossiers:"Hồ sơ sau kiểm tra, giám sát",
  accounts:"Tài khoản đơn vị",
  approvals:"Duyệt cập nhật tiến độ"
};
      document.getElementById("pageTitle").textContent=titles[page];
      const sections={
        dashboard:"Tổng quan",
        projects:"Quản lý / Dự án",
        tasks:"Quản lý / Nhiệm vụ",
        roadmap:"Quản lý / Roadmap",
        resolutions:"Theo dõi / Nghị quyết",
        opinion:"Nghiệp vụ / Tổ 1374",
        conclusions:"Nghiệp vụ / Kết luận",
        dossiers:"Nghiệp vụ / Hồ sơ",
        accounts:"Quản trị / Tài khoản",
        approvals:"Quản trị / Phê duyệt"
      };
      const sectionEl=document.getElementById("pageSection");
      if(sectionEl)sectionEl.textContent=sections[page]||"Hệ thống";
      const taskBtn=document.getElementById("headerTaskBtn");

if(taskBtn){
  // Tab Nhiệm vụ đã có nút "Thêm nhiệm vụ" ngay trên bảng nên không hiện thêm nút này ở đầu trang
  // Tổng quan và Tab Nhiệm vụ đã có nút "Thêm nhiệm vụ" riêng nên không hiện thêm nút này ở đầu trang
  taskBtn.style.display = isAdminUser() && ["projects","roadmap"].includes(page) ? "" : "none";
}
      if(page==="resolutions" && typeof loadResolutionSnapshot==="function"){
        if(!window.__ubktResolutionSnapshotRequested){
          window.__ubktResolutionSnapshotRequested=true;
          loadResolutionSnapshot();
        }
      }
      if(page==="opinion"){
        showModuleToast("Tab Tổ Công tác 1374", "Đây là khu vực ghi nhận thông tin ban đầu từ họp chi bộ, cử tri, báo chí, mạng xã hội. Nội dung chỉ phục vụ theo dõi, chưa phải kết luận khi chưa xác minh.");
      }
      if(page==="conclusions"){
        showModuleToast("Tab Giám sát KL Thanh tra, Kiểm tra", "Đây là khu vực theo dõi riêng các kết luận kiểm tra, giám sát, thanh tra và thông báo kết luận; có thể tạo nhiệm vụ đôn đốc từ từng kết luận.");
      }
      toggleSidebar(false);
      window.scrollTo(0,0);
      render();
      revealInit();
    }

    function dateInputToISO(value){
      const raw=String(value||"").trim();
      if(!raw)return"";

      const isoMatch=raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
      const viMatch=raw.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})$/);
      const parts=isoMatch
        ? {year:Number(isoMatch[1]),month:Number(isoMatch[2]),day:Number(isoMatch[3])}
        : viMatch
          ? {year:Number(viMatch[3]),month:Number(viMatch[2]),day:Number(viMatch[1])}
          : null;
      if(!parts)return"";

      const candidate=new Date(parts.year,parts.month-1,parts.day);
      const valid=candidate.getFullYear()===parts.year
        && candidate.getMonth()===parts.month-1
        && candidate.getDate()===parts.day;
      if(!valid)return"";

      return `${String(parts.year).padStart(4,"0")}-${String(parts.month).padStart(2,"0")}-${String(parts.day).padStart(2,"0")}`;
    }

    function formatDateInputValue(value){
      const iso=dateInputToISO(value);
      if(!iso)return"";
      const [year,month,day]=iso.split("-");
      return `${day}/${month}/${year}`;
    }

    function readDateInput(input){
      if(!input)return"";
      return dateInputToISO(input.value);
    }

    function writeDateInput(input,value){
      if(!input)return;
      input.value=formatDateInputValue(value);
      input.setCustomValidity("");
    }

    function ensureValidDateInputs(...inputs){
      for(const input of inputs.filter(Boolean)){
        const raw=input.value.trim();
        if(raw&&!dateInputToISO(raw)){
          input.setCustomValidity("Vui lòng nhập ngày theo định dạng dd/mm/yyyy.");
          input.reportValidity();
          input.focus();
          return false;
        }
        input.setCustomValidity("");
      }
      return true;
    }

    function localTodayISO(){
      const now=new Date();
      return `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,"0")}-${String(now.getDate()).padStart(2,"0")}`;
    }

    document.addEventListener("input",event=>{
      const input=event.target.closest?.(".date-input-vi");
      if(input)input.setCustomValidity("");
    });

    document.addEventListener("blur",event=>{
      const input=event.target.closest?.(".date-input-vi");
      if(!input)return;
      const raw=input.value.trim();
      if(!raw){input.setCustomValidity("");return;}
      const formatted=formatDateInputValue(raw);
      if(!formatted){
        input.setCustomValidity("Vui lòng nhập ngày theo định dạng dd/mm/yyyy.");
        input.reportValidity();
        return;
      }
      input.value=formatted;
      input.setCustomValidity("");
    },true);

    function parseDate(s){const iso=dateInputToISO(s);return iso?new Date(iso+"T00:00:00"):null}
    function todayStart(){
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

function diffDays(s){
  const d = parseDate(s);
  if(!d || Number.isNaN(d.getTime())) return null;

  const today = todayStart();
  return Math.ceil((d - today) / 86400000);
}
    function fmt(s){if(!s)return"—";return formatDateInputValue(s)||"—"}
    function norm(value){
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function groupBy(arr,fn){return arr.reduce((a,x)=>{const k=fn(x);(a[k]??=[]).push(x);return a},{})}
function countBy(arr,fn){return arr.reduce((a,x)=>{const k=fn(x);a[k]=(a[k]||0)+1;return a},{})}

function taskValue(t, key, fallback=""){
  if(!t) return fallback;
  if(t[key] !== undefined && t[key] !== null) return t[key];
  if(t.data && t.data[key] !== undefined && t.data[key] !== null) return t.data[key];
  return fallback;
}

function normalizeUnitName(unitName){
  const raw=String(unitName ?? "").replace(/\s+/g," ").trim();
  if(!raw) return "Chưa xác định đơn vị";
  // Tên thuộc danh mục (kể cả tên cũ như "Quân sự", "Công an", "UBND") → giá trị chuẩn; tên khác giữ nguyên để không mất dữ liệu.
  return canonicalUnitName(raw)||raw;
}

function taskStatus(t){
  return norm(taskValue(t,"status"));
}

function taskUnit(t){
  return normalizeUnitName(taskValue(t,"unit", taskValue(t,"coUnit", "Chưa xác định đơn vị")));
}

function taskGroup(t){
  return String(taskValue(t,"group","") || "").trim();
}

function taskHorizon(t){
  return norm(taskValue(t,"horizon"));
}

function taskDeadline(t){
  return String(taskValue(t,"deadline","") || "").trim();
}

function taskResult(t){
  return String(taskValue(t,"result","") || "").trim();
}

function taskOwner(t){
  return String(taskValue(t,"owner","") || "").trim();
}

function taskDoc(t){
  return String(taskValue(t,"doc","") || "").trim();
}

function taskIsDone(t){
  const s=taskStatus(t);
  return (
    s==="hoan thanh" ||
    s==="da hoan thanh" ||
    s==="done" ||
    s==="completed" ||
    s==="da khac phuc" ||
    s==="da giai quyet"
  );
}

function taskIsProcessing(t){
  // Logic chuẩn: Đang xử lý = tất cả nhiệm vụ chưa hoàn thành
  return !taskIsDone(t);
}

function taskIsDoingUnified(t){
  // Giữ tên hàm cũ để không phá các chỗ đang gọi trong code
  return taskIsProcessing(t);
}

function taskIsLateUnified(t){
  if(taskIsDone(t)) return false;

  const s=taskStatus(t);

  if(
    s.includes("qua han") ||
    s.includes("no qua han") ||
    s.includes("qua thoi han")
  ){
    return true;
  }

  const d=diffDays(taskDeadline(t));
  return d!==null && d<0;
}

function taskIsNewUnified(t){
  if(taskIsDone(t)) return false;

  const s=taskStatus(t);

  return (
    s==="chua thuc hien" ||
    s==="moi ghi nhan" ||
    s==="chua xu ly"
  );
}

function taskIsTenure(t){
  const h=taskHorizon(t);
  const g=norm(taskGroup(t));

  return !taskIsDone(t) && (
    h.includes("dai han") ||
    h.includes("nhiem ky") ||
    g.includes("nghi quyet") ||
    g.includes("chuong trinh lam viec")
  );
}

function taskHasNoOwner(t){
  const owner=norm(taskOwner(t));
  return !owner || owner.includes("chua phan cong");
}

function taskHasNoResult(t){
  return !taskIsDone(t) && !taskResult(t).trim();
}

function taskMatchesQuick(t, quick){
  if(!quick || quick==="all") return true;

  const q=norm(quick);

  if(
    q==="hoan thanh" ||
    q==="done" ||
    q==="completed"
  ){
    return taskIsDone(t);
  }

  if(
    q==="dang thuc hien" ||
    q==="dang xu ly" ||
    q==="dang theo doi" ||
    q==="processing" ||
    q==="doing"
  ){
    return taskIsProcessing(t);
  }

  if(
    q==="chua thuc hien" ||
    q==="chua xu ly" ||
    q==="moi ghi nhan"
  ){
    return taskIsNewUnified(t);
  }

  if(
    q==="qua han" ||
    q==="no qua han" ||
    q==="late" ||
    q==="overdue"
  ){
    return taskIsLateUnified(t);
  }

  if(quick==="soon7"){
    const d=diffDays(taskDeadline(t));
    return !taskIsDone(t) && d!==null && d>=0 && d<=7;
  }

  if(q==="tenure" || q==="nhiem ky" || q==="dai han"){
    return taskIsTenure(t);
  }

  if(quick==="noOwner"){
    return !taskIsDone(t) && taskHasNoOwner(t);
  }

  return true;
}

function calcStats(arr=tasks){
  const source=Array.isArray(arr)?arr:[];

  return {
    total:source.length,
    done:source.filter(taskIsDone).length,
    doing:source.filter(taskIsProcessing).length,
    late:source.filter(taskIsLateUnified).length,
    soon:source.filter(t=>{
      const d=diffDays(taskDeadline(t));
      return !taskIsDone(t) && d!==null && d>=0 && d<=7;
    }).length,
    noResult:source.filter(taskHasNoResult).length,
    open:source.filter(taskIsProcessing).length,
    tenure:source.filter(taskIsTenure).length
  }
}
    function fullText(t){
      const raw=(t && t.data && typeof t.data==="object") ? {...t.data, ...t} : (t || {});
      return norm(Object.values(raw).join(" "));
    }

    function statusFilterMatch(t, statusFilter){
  if(!statusFilter) return true;

  const f = norm(statusFilter);

  // "Đang thực hiện" theo yêu cầu nghiệp vụ:
  // tất cả nhiệm vụ chưa hoàn thành.
  if(
    f === "processing" ||
    f === "dang thuc hien" ||
    f === "dang xu ly"
  ){
    return !taskIsDone(t);
  }

  if(
    f === "done" ||
    f === "hoan thanh"
  ){
    return taskIsDone(t);
  }

  if(
    f === "late" ||
    f === "qua han" ||
    f === "no qua han"
  ){
    return taskIsLateUnified(t);
  }

  if(
    f === "new" ||
    f === "chua thuc hien" ||
    f === "chua xu ly"
  ){
    return taskIsNewUnified(t);
  }

  return true;
}

function filtered(){
  const isTaskCenterVisible = !!document.getElementById("page-tasks") &&
    !document.getElementById("page-tasks").classList.contains("hidden");

  const fGroupEl = isTaskCenterVisible ? document.getElementById("taskCenterGroup") : null;
  const fUnitEl = document.getElementById(isTaskCenterVisible ? "taskCenterUnit" : "dashboardUnitFilter");
  const fStatusEl = document.getElementById(isTaskCenterVisible ? "taskCenterStatus" : "dashboardStatusFilter");
  const fDeadlineEl = isTaskCenterVisible ? document.getElementById("taskCenterDeadline") : null;
  const fDocEl = isTaskCenterVisible ? document.getElementById("taskCenterDoc") : null;
  const quickSearchEl = document.getElementById(isTaskCenterVisible ? "taskCenterSearch" : "dashboardQuickSearch");
  const horizonEl = document.getElementById("taskCenterHorizon");
  const epicEl = isTaskCenterVisible ? document.getElementById("taskCenterEpic") : null;

  if(fGroupEl) filters.group = fGroupEl.value || "";
  if(fUnitEl) filters.unit = fUnitEl.value || "";
  if(fStatusEl) filters.status = fStatusEl.value || "";
  if(fDeadlineEl) filters.deadline = fDeadlineEl.value || "";
  if(fDocEl) filters.doc = fDocEl.value || "";
  if(quickSearchEl) filters.keyword = quickSearchEl.value || "";
  if(epicEl) filters.epic = epicEl.value || "";

  if(isTaskCenterVisible && horizonEl && horizonEl.value){
    filters.quick = horizonEl.value;
  }

  return tasks.filter(t=>{
    if(taskValue(t,"is_deleted",false)===true || String(taskValue(t,"is_deleted","")).toLowerCase()==="true"){
      return false;
    }

    if(!taskMatchesQuick(t, filters.quick)) return false;

    if(filters.group && taskGroup(t)!==filters.group) return false;

    if(filters.unit && taskUnit(t)!==filters.unit) return false;

    if(filters.epic && String(taskValue(t,"epic","") || "")!==filters.epic) return false;

    if(filters.status){
      const st=norm(filters.status);

      if(st==="soon7"){
        const d=diffDays(taskDeadline(t));
        if(!(d!==null && d>=0 && d<=7 && !taskIsDone(t))) return false;
      }else if(st==="tenure"){
        if(!taskIsTenure(t)) return false;
      }else if(!statusFilterMatch(t, filters.status)){
        return false;
      }
    }

    if(filters.doc && !norm(taskDoc(t)).includes(norm(filters.doc))) return false;

    if(filters.deadline==="overdue" && !taskIsLateUnified(t)) return false;

    if(filters.deadline==="soon7"){
      const d=diffDays(taskDeadline(t));
      if(!(d!==null && d>=0 && d<=7 && !taskIsDone(t))) return false;
    }

    if(filters.deadline==="noDeadline" && !taskHasNoDeadline(t)) return false;

    if(filters.deadline==="noResult" && !taskHasNoResult(t)) return false;

    if(filters.keyword && !fullText(t).includes(norm(filters.keyword))) return false;

    return true;
  });
}

    function statusBadge(s){
      const cls=s==="hoàn thành"?"b-green":s==="đang thực hiện"?"b-blue":s==="quá hạn"?"b-coral":"b-gray";
      return `<span class="badge ${cls}">${s}</span>`;
    }
    function groupBadge(g){
      const cls=g==="Thông báo kết luận"?"b-blue":g.includes("giám sát")?"b-green":g.includes("kiểm tra")?"b-coral":g==="Nghị quyết"?"b-yellow":"b-gray";
      return `<span class="badge ${cls}">${g}</span>`;
    }
    function priorityBadge(t){
      const value=String(taskValue(t,"priority","")||"").trim();
      if(!value)return"";
      const normalized=norm(value);
      const cls=normalized.includes("khan cap")||normalized.includes("cao")?"b-coral":normalized.includes("trung binh")?"b-yellow":"b-gray";
      return `<span class="badge ${cls}">Ưu tiên: ${escapeHtml(value)}</span>`;
    }
    function deadlineBadge(s, t=null){
  const d = diffDays(s);

  if(d === null || Number.isNaN(d)){
    return `<span class="badge b-gray">chưa có hạn cụ thể</span>`;
  }

  if(t && taskIsDone(t)){
    return `<span class="badge b-green">đã hoàn thành</span>`;
  }

  if(d < 0){
    return `<span class="badge b-coral">quá hạn ${Math.abs(d)} ngày</span>`;
  }

  if(d === 0){
    return `<span class="badge b-yellow">hôm nay</span>`;
  }

  if(d <= 7){
    return `<span class="badge b-yellow">còn ${d} ngày</span>`;
  }

  return `<span class="badge b-gray">${fmt(s)}</span>`;
}


    function buildSmartAlerts(){
      const alerts=[];
      tasks.forEach(t=>{
        const d=diffDays(t.deadline);
        if(t.status!=="hoàn thành" && d!==null && d<0) alerts.push({type:"Quá hạn",level:"b-coral",task:t,msg:`Quá hạn ${Math.abs(d)} ngày`});
        if(t.status!=="hoàn thành" && d!==null && d>=0 && d<=7) alerts.push({type:"Sắp đến hạn",level:"b-yellow",task:t,msg:`Còn ${d} ngày đến hạn`});
        if(!t.result || !t.result.trim()) alerts.push({type:"Thiếu kết quả",level:"b-gray",task:t,msg:"Chưa ghi nhận kết quả thực hiện"});
      });
      return alerts;
    }

    function renderProfessionalTools(){
      if(typeof smartAlertText!=="undefined"){
        const alerts=buildSmartAlerts();
        smartAlertText.textContent=alerts.length;
      }
      if(typeof auditCountText!=="undefined"){
        auditCountText.textContent=auditLoaded?String(auditLogs.length):(pendingAuditIds.size?`+${pendingAuditIds.size}`:"Xem");
      }
    }

    function notificationStatusMeta(status){
      return {
        pending:{label:"Chờ duyệt",tone:"is-pending"},
        approved:{label:"Đã duyệt",tone:"is-approved"},
        rejected:{label:"Đã từ chối",tone:"is-rejected"},
        suspended:{label:"Tạm ngưng",tone:"is-rejected"}
      }[status]||{label:"Đã ghi nhận",tone:"is-neutral"};
    }

    function notificationTime(value){
      if(!value)return "Vừa cập nhật";
      const date=new Date(value);
      return Number.isNaN(date.getTime())?"Vừa cập nhật":date.toLocaleString("vi-VN");
    }

    function recordTaskNotification(t,type,title,detail){
      if(!t)return;
      const events=taskArray(t,"notificationEvents");
      events.unshift({
        id:`notice-${Date.now()}-${Math.random().toString(16).slice(2)}`,
        type:type||"task",
        title:String(title||"Nhiệm vụ được cập nhật"),
        detail:String(detail||""),
        actor:taskActorName(),
        time:new Date().toISOString()
      });
      t.notificationEvents=events.slice(0,50);
    }

    function buildWorkflowNotifications(){
      const items=[];
      if(isAdminUser()){
        adminAccounts
          .filter(profile=>profile.role!=="admin")
          .forEach(profile=>{
            const meta=notificationStatusMeta(profile.approval_status);
            const isPending=profile.approval_status==="pending";
            items.push({
              id:`account-${profile.id}-${profile.approval_status}`,
              category:"accounts",
              icon:"account",
              title:isPending?"Yêu cầu cấp tài khoản mới":`Tài khoản ${meta.label.toLowerCase()}`,
              body:`${profile.full_name||profile.email||"Tài khoản đơn vị"} · ${profile.email||"—"}`,
              detail:`Đơn vị đề nghị: ${profile.requested_unit||profile.unit_name||"Chưa khai báo"}`,
              status:profile.approval_status,
              statusLabel:meta.label,
              tone:meta.tone,
              time:profile.reviewed_at||profile.created_at,
              actionLabel:isPending?"Duyệt tài khoản":"Xem tài khoản",
              action:`closeAlertsModal();switchPage('accounts')`
            });
          });
      }

      taskUpdateRequests.forEach(request=>{
        const task=tasks.find(item=>String(item.id)===String(request.task_id));
        const profile=adminAccounts.find(item=>item.id===request.requested_by);
        const patch=request.proposed_data||{};
        const meta=notificationStatusMeta(request.status);
        const unit=request.unit_name||profile?.unit_name||currentProfile?.unit_name||"Đơn vị";
        const reviewer=typeof window.canReviewTaskUpdates==="function"?window.canReviewTaskUpdates():isAdminUser();
        const titles=reviewer
          ? {
              pending:"Đơn vị gửi cập nhật nhiệm vụ",
              approved:"Đã phê duyệt cập nhật nhiệm vụ",
              rejected:"Đã từ chối cập nhật nhiệm vụ"
            }
          : {
              pending:"Cập nhật đang chờ Admin duyệt",
              approved:"Admin đã phê duyệt cập nhật",
              rejected:"Admin chưa chấp thuận cập nhật"
            };
        items.push({
          id:`task-update-${request.id}-${request.status}`,
          category:"task-updates",
          icon:"task",
          title:titles[request.status]||"Nhiệm vụ được cập nhật",
          body:task?.task||task?.summary||`Nhiệm vụ ${request.task_id}`,
          detail:`${unit} · ${patch.status||"Chưa đổi trạng thái"} · Tiến độ ${Number(patch.progress||0)}%${request.review_note?` · ${request.review_note}`:""}`,
          status:request.status,
          statusLabel:meta.label,
          tone:meta.tone,
          time:request.reviewed_at||request.created_at,
          actionLabel:reviewer&&request.status==="pending"?"Phê duyệt cập nhật":"Xem nhiệm vụ",
          action:reviewer
            ? `closeAlertsModal();switchPage('approvals')`
            : `closeAlertsModal();openDetailModal('${String(request.task_id).replace(/'/g,"")}')`
        });
      });

      tasks.forEach(task=>{
        const events=Array.isArray(taskValue(task,"notificationEvents",[]))
          ? taskValue(task,"notificationEvents",[])
          : [];
        events.forEach(event=>{
          const statusLabel={
            comment:"Bình luận",
            status:"Trạng thái",
            relation:"Liên kết",
            create:"Nhiệm vụ mới",
            edit:"Cập nhật"
          }[event.type]||"Hoạt động";
          items.push({
            id:`task-event-${task.id}-${event.id}`,
            category:"project-activity",
            icon:event.type,
            title:event.title||"Nhiệm vụ được cập nhật",
            body:taskValue(task,"task","")||`Nhiệm vụ ${task.id}`,
            detail:`${event.actor||"Hệ thống"}${event.detail?` · ${event.detail}`:""}`,
            status:"recorded",
            statusLabel,
            tone:"is-neutral",
            time:event.time,
            actionLabel:"Xem nhiệm vụ",
            action:`closeAlertsModal();openDetailModal('${String(task.id).replace(/'/g,"")}')`
          });
        });
      });

      return items.sort((a,b)=>(Date.parse(b.time||"")||0)-(Date.parse(a.time||"")||0));
    }

    function notificationIcon(kind){
      if(kind==="account"){
        return `<svg viewBox="0 0 24 24"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M19 8v6M16 11h6"/></svg>`;
      }
      if(kind==="comment"){
        return `<svg viewBox="0 0 24 24"><path d="M5 5h14v11H9l-4 4z"/><path d="M8 9h8M8 12h5"/></svg>`;
      }
      if(kind==="relation"){
        return `<svg viewBox="0 0 24 24"><path d="M10 13a5 5 0 0 0 7.5.5l2-2a5 5 0 0 0-7-7l-1.1 1.1"/><path d="M14 11a5 5 0 0 0-7.5-.5l-2 2a5 5 0 0 0 7 7l1.1-1.1"/></svg>`;
      }
      if(kind==="status"){
        return `<svg viewBox="0 0 24 24"><path d="M4 12h11"/><path d="m11 7 5 5-5 5"/><circle cx="19" cy="12" r="2"/></svg>`;
      }
      return `<svg viewBox="0 0 24 24"><path d="M6 3h10l3 3v15H6z"/><path d="M15 3v4h4M9 13l2 2 4-5"/></svg>`;
    }

    function setNotificationTab(tab){
      notificationTab=["all","accounts","task-updates","project-activity"].includes(tab)?tab:"all";
      renderWorkflowNotifications();
    }

    function renderWorkflowNotifications(){
      const items=buildWorkflowNotifications();
      const counts={
        all:items.length,
        accounts:items.filter(item=>item.category==="accounts").length,
        "task-updates":items.filter(item=>item.category==="task-updates").length,
        "project-activity":items.filter(item=>item.category==="project-activity").length
      };
      const tabs=[
        {id:"all",label:"Tất cả"},
        ...(isAdminUser()?[{id:"accounts",label:"Tài khoản"}]:[]),
        {id:"task-updates",label:"Cập nhật nhiệm vụ"},
        {id:"project-activity",label:"Hoạt động dự án"}
      ];
      notificationTabs.innerHTML=tabs.map(tab=>`
        <button type="button" role="tab" aria-selected="${notificationTab===tab.id}" class="${notificationTab===tab.id?"active":""}" onclick="setNotificationTab('${tab.id}')">
          ${tab.label}<span>${counts[tab.id]}</span>
        </button>
      `).join("");
      const visible=notificationTab==="all"
        ? items
        : items.filter(item=>item.category===notificationTab);
      alertsList.innerHTML=visible.length?visible.slice(0,80).map(item=>`
        <article class="pm-notification-item ${item.tone}">
          <div class="pm-notification-icon" aria-hidden="true">${notificationIcon(item.icon)}</div>
          <div class="pm-notification-content">
            <div class="pm-notification-meta">
              <span class="pm-notification-status">${escapeHtml(item.statusLabel)}</span>
              <time>${escapeHtml(notificationTime(item.time))}</time>
            </div>
            <h4>${escapeHtml(item.title)}</h4>
            <p>${escapeHtml(item.body)}</p>
            <small>${escapeHtml(item.detail)}</small>
          </div>
          <button type="button" class="pm-notification-action" onclick="${item.action}">${escapeHtml(item.actionLabel)}</button>
        </article>
      `).join(""):`<div class="pm-alert-empty">Chưa có thông báo trong nhóm này.</div>`;
    }

    async function openAlertsModal(){
      notificationTab="all";
      alertsModal.classList.add("open");
      lockScroll();
      notificationTabs.innerHTML="";
      alertsList.innerHTML=`<div class="pm-alert-loading">Đang đồng bộ thông báo...</div>`;
      if(typeof window.canReviewTaskUpdates==="function"?window.canReviewTaskUpdates():isAdminUser())await loadAdminQueues(false);
      renderWorkflowNotifications();
      try{
        localStorage.setItem(
          `ubkt_notification_read_${currentProfile?.id||currentProfile?.email||currentUser?.username||"local"}`,
          new Date().toISOString()
        );
      }catch(_error){}
      renderProjectManagerChrome();
    }
    function closeAlertsModal(){alertsModal.classList.remove("open");unlockScroll()}

    async function openAuditModal(){
      if(!auditLoaded&&databaseReady&&getSupabaseClient()){
        auditList.innerHTML=`<div class="text-center text-slate-500 py-10">Đang tải nhật ký thao tác…</div>`;
        auditModal.classList.add("open");
        lockScroll();
        try{if(!await loadRecentAuditLogs())return;renderProfessionalTools();}
        catch(error){
          console.warn("Không tải được nhật ký thao tác",error?.code||error?.name||"");
          auditList.innerHTML=`<div class="text-center text-slate-500 py-10">Chưa tải được nhật ký thao tác. Vui lòng thử lại.</div>`;
          return;
        }
        renderAuditList();
        return;
      }
      renderAuditList();
      auditModal.classList.add("open");
      lockScroll();
    }
    document.getElementById("auditList").addEventListener("scroll",async ({currentTarget:list})=>{
      if(!auditLoaded||!auditHasMore||auditPagePromise||list.scrollHeight-list.scrollTop-list.clientHeight>40)return;
      try{
        if(await loadRecentAuditLogs()){
          const scrollTop=list.scrollTop;
          renderAuditList();
          list.scrollTop=scrollTop;
          renderProfessionalTools();
        }
      }catch(error){
        console.warn("Không tải được nhật ký thao tác",error?.code||error?.name||"");
      }
    });
    function renderAuditList(){
      auditList.innerHTML=auditLogs.length?auditLogs.map(a=>`<div class="rounded-2xl border border-slate-200 bg-white p-4">
        <div class="flex flex-wrap items-center gap-2 mb-2"><span class="badge b-blue">${escapeHtml(a.action)}</span><span class="badge b-gray">${new Date(a.time).toLocaleString("vi-VN")}</span></div>
        <p class="font-bold">${escapeHtml(a.doc||"")}</p>
        <p class="text-sm text-slate-600 mt-1">${escapeHtml(a.task||"")}</p>
        <p class="text-xs text-slate-500 mt-1">${escapeHtml(a.unit||"")} ${a.details?`— ${escapeHtml(a.details)}`:""}</p>
      </div>`).join(""):`<div class="text-center text-slate-500 py-10">Chưa có thao tác nào được ghi nhận.</div>`;
    }
    function closeAuditModal(){auditModal.classList.remove("open");unlockScroll()}

    function downloadText(filename, content, type="text/plain"){
      const blob=new Blob([content],{type});
      const url=URL.createObjectURL(blob);
      const a=document.createElement("a");
      a.href=url;
      a.download=filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    }

    function exportJSON(){
      downloadText("ubkt_tanmy_tasks.json", JSON.stringify(tasks,null,2), "application/json");
    }

    function exportCSV(){
      const cols=["sourceTable","doc","group","summary","order","task","unit","deadline","deadlineText","status","result","recommendation","note","updatedAt"];
      const rows=[cols.join(",")].concat(tasks.map(t=>cols.map(c=>`"${(t[c]??"").toString().replaceAll('"','""')}"`).join(",")));
      downloadText("ubkt_tanmy_tasks.csv", rows.join("\n"), "text/csv;charset=utf-8");
    }

    function resetLocalEdits(){
      if(!confirm("Khôi phục dữ liệu gốc sẽ xóa các chỉnh sửa lưu trên trình duyệt này. Tiếp tục?")) return;
      localStorage.removeItem("ubkt_tanmy_tasks_v1");
      localStorage.removeItem("ubkt_tanmy_periods_v1");
      localStorage.removeItem("ubkt_tanmy_audit_v1");
      localStorage.removeItem("ubkt_tanmy_opinions_v1");
      localStorage.removeItem("ubkt_tanmy_conclusions_v1");
      localStorage.removeItem("ubkt_tanmy_base_reports_v1");
      localStorage.removeItem("ubkt_tanmy_base_topics_v1");
      location.reload();
    }


    function sourceIcon(source){
  const paths='<path d="M4 5h16v10H7l-3 3z"/><path d="M8 9h8"/><path d="M8 12h5"/>';
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;
}

function opinionText(value){
  return String(value ?? "").replace(/\s+/g," ").trim();
}

function opinionNorm(value){
  return opinionText(value).toLowerCase();
}

function opinionGet(o, key, fallback=""){
  if(!o) return fallback;
  if(o[key] !== undefined && o[key] !== null) return o[key];
  if(o.data && o.data[key] !== undefined && o.data[key] !== null) return o.data[key];
  return fallback;
}

function opinionIsDeleted(o){
  const deleted = opinionGet(o,"is_deleted", opinionGet(o,"isDeleted", false));
  return deleted === true || String(deleted).toLowerCase() === "true";
}

function normalize1374Opinion(raw){
  const id = opinionGet(raw,"id", raw?.id || ("1374-" + Date.now()));

  const sourceGroup =
    opinionGet(raw,"sourceGroup","") ||
    opinionGet(raw,"source","") ||
    "Đơn thư, phản ánh của nhân dân";

  const sourceChannel =
    opinionGet(raw,"sourceChannel","") ||
    opinionGet(raw,"sourceDetail","") ||
    "";

  const level =
    opinionGet(raw,"level","") ||
    opinionGet(raw,"severityLevel","") ||
    opinionGet(raw,"sentiment","") ||
    "Thông tin tham khảo";

  const contentSummary =
    opinionGet(raw,"contentSummary","") ||
    opinionGet(raw,"summary","") ||
    opinionGet(raw,"content","") ||
    "";

  const contentDetail =
    opinionGet(raw,"contentDetail","") ||
    opinionGet(raw,"detail","") ||
    opinionGet(raw,"content","") ||
    "";

  const relatedUnit =
    opinionGet(raw,"relatedUnit","") ||
    opinionGet(raw,"entity","") ||
    opinionGet(raw,"unit","") ||
    "Chưa xác định";

  return {
    id,
    title: opinionGet(raw,"title","") || relatedUnit || "Thông tin phản ánh 1374",
    receivedDate: opinionGet(raw,"receivedDate","") || opinionGet(raw,"date","") || todayISO(),
    sourceGroup,
    sourceChannel,
    sourceDetail: opinionGet(raw,"sourceDetail",""),
    contentSummary,
    contentDetail,
    relatedPerson: opinionGet(raw,"relatedPerson",""),
    relatedUnit,
    area: opinionGet(raw,"area",""),
    field: opinionGet(raw,"field","Khác"),
    level,
    authorityLevel: opinionGet(raw,"authorityLevel","Chưa xác định"),
    handlingDirection: opinionGet(raw,"handlingDirection","") || opinionGet(raw,"action","Theo dõi, nắm tình hình"),
    status: opinionGet(raw,"status","Mới tiếp nhận"),
    assignedUnit: opinionGet(raw,"assignedUnit",""),
    result: opinionGet(raw,"result",""),
    attachment: opinionGet(raw,"attachment","") || opinionGet(raw,"documents",""),
    updates: Array.isArray(opinionGet(raw,"updates",[])) ? opinionGet(raw,"updates",[]) : [],
    is_deleted: opinionIsDeleted(raw)
  };
}

function levelBadge(level){
  const n = opinionNorm(level);
  let cls = "b-gray";

  if(n.includes("vi phạm") || n.includes("vi pham")) cls = "b-coral";
  else if(n.includes("phức tạp") || n.includes("phuc tap") || n.includes("dư luận") || n.includes("du luan")) cls = "b-coral";
  else if(n.includes("rà soát") || n.includes("ra soat")) cls = "b-yellow";
  else cls = "b-blue";

  return `<span class="badge ${cls}">${escapeHtml(level || "Thông tin tham khảo")}</span>`;
}

function authorityBadge(authority){
  const n = opinionNorm(authority);
  let cls = "b-gray";

  if(n.includes("phường") || n.includes("phuong")) cls = "b-green";
  else if(n.includes("thành phố") || n.includes("thanh pho")) cls = "b-blue";
  else if(n.includes("trung ương") || n.includes("trung uong")) cls = "b-yellow";
  else if(n.includes("chuyển") || n.includes("chuyen")) cls = "b-coral";

  return `<span class="badge ${cls}">${escapeHtml(authority || "Chưa xác định")}</span>`;
}

function status1374Badge(status){
  const n = opinionNorm(status);
  let cls = "b-gray";

  if(n.includes("mới") || n.includes("moi")) cls = "b-blue";
  else if(n.includes("rà soát") || n.includes("ra soat")) cls = "b-yellow";
  else if(n.includes("chuyển") || n.includes("chuyen")) cls = "b-blue";
  else if(n.includes("kết quả") || n.includes("ket qua")) cls = "b-green";
  else if(n.includes("lưu") || n.includes("luu")) cls = "b-gray";

  return `<span class="badge ${cls}">${escapeHtml(status || "Mới tiếp nhận")}</span>`;
}

function opinionIsMapRecord(item){
  return String(opinionGet(item,"module","")).toLowerCase()==="ktgs-map";
}

function filteredOpinions(){
  const source = opinionFilters.source || "";
  const level = opinionFilters.sentiment || "";
  const authority = opinionFilters.authority || "";
  const status = opinionFilters.status || "";
  const keyword = opinionNorm(opinionFilters.keyword || "");

  return opinions
    .filter(item=>!opinionIsMapRecord(item))
    .map(normalize1374Opinion)
    .filter(o=>{
      if(opinionIsDeleted(o)) return false;

      if(source && o.sourceGroup !== source) return false;
      if(level && o.level !== level) return false;
      if(authority && o.authorityLevel !== authority) return false;
      if(status && o.status !== status) return false;

      if(keyword){
        const haystack = opinionNorm([
          o.title,
          o.sourceGroup,
          o.sourceChannel,
          o.contentSummary,
          o.contentDetail,
          o.relatedPerson,
          o.relatedUnit,
          o.field,
          o.authorityLevel,
          o.handlingDirection,
          o.status,
          o.result
        ].join(" "));

        if(!haystack.includes(keyword)) return false;
      }

      return true;
    });
}

function renderOpinion(){
  if(!document.getElementById("opinionList")) return;

  const activeOpinions = opinions
    .filter(item=>!opinionIsMapRecord(item))
    .map(normalize1374Opinion)
    .filter(o=>!opinionIsDeleted(o));

  const data = filteredOpinions();

  const sourceList = [
    "Báo chí, truyền thông",
    "Giám sát của cơ quan dân cử, MTTQ",
    "Tổ chức, đoàn thể",
    "Đơn thư, phản ánh của nhân dân"
  ];

  if(typeof opFilterSource !== "undefined"){
    opFilterSource.innerHTML =
      `<option value="">Tất cả nguồn 1374</option>` +
      sourceList.map(s=>`<option value="${escapeHtml(s)}" ${opinionFilters.source===s?"selected":""}>${escapeHtml(s)}</option>`).join("");
  }

  if(typeof opSearch !== "undefined") opSearch.value = opinionFilters.keyword || "";
  if(typeof opFilterSentiment !== "undefined") opFilterSentiment.value = opinionFilters.sentiment || "";
  if(typeof opFilterAuthority !== "undefined") opFilterAuthority.value = opinionFilters.authority || "";
if(typeof opFilterStatus !== "undefined") opFilterStatus.value = opinionFilters.status || "";

  opTotal.textContent = activeOpinions.length;
  opPositive.textContent = activeOpinions.filter(o=>o.status==="Mới tiếp nhận").length;
  opNeutral.textContent = activeOpinions.filter(o=>o.status==="Đang rà soát").length;
  opNegative.textContent = activeOpinions.filter(o=>o.level==="Có dấu hiệu vi phạm").length;
  opVerify.textContent = activeOpinions.filter(o=>o.level==="Phức tạp, dư luận quan tâm").length;

  if(typeof opResultDone !== "undefined"){
    opResultDone.textContent = activeOpinions.filter(o=>o.status==="Đã có kết quả").length;
  }

  const entities = Object.entries(countBy(activeOpinions, o=>o.relatedUnit || "Chưa xác định"))
    .sort((a,b)=>b[1]-a[1])
    .slice(0,5);

  opinionEntityList.innerHTML = entities.length
    ? entities.map(([e,c])=>`
        <div class="entity-card">
          <b>${escapeHtml(e)}</b>
          <p class="text-xs text-slate-500 mt-1">${c} thông tin phản ánh</p>
        </div>
      `).join("")
    : `<div class="text-sm text-slate-500">Chưa có đơn vị/đối tượng liên quan.</div>`;

  opinionList.innerHTML = data.map(o=>`
    <article class="pm-resource-row opinion-card">
      <div class="pm-resource-row-main">
        <div class="pm-resource-row-code">${escapeHtml(o.id)}</div>
        <h4>${escapeHtml(o.title)}</h4>
        <p>${escapeHtml(o.contentSummary || o.contentDetail || "Chưa có nội dung tóm tắt.")}</p>
        <div class="pm-resource-row-meta">
          <span>${fmt(o.receivedDate)}</span>
          <span>${escapeHtml(o.sourceChannel || o.sourceGroup)}</span>
          <span>${escapeHtml(o.relatedUnit || "Chưa xác định")}</span>
        </div>
      </div>
      <div class="pm-resource-row-state">
        ${status1374Badge(o.status)}
        ${levelBadge(o.level)}
        <small>${escapeHtml(o.authorityLevel || "Chưa xác định thẩm quyền")}</small>
      </div>
      <div class="pm-resource-row-actions">
          <button onclick="viewOpinion(this.dataset.id)" data-id="${escapeHtml(o.id)}" class="btn btn-ghost py-2 px-3">
            Xem
          </button>

          <button onclick="openOpinionModal(this.dataset.id)" data-id="${escapeHtml(o.id)}" class="btn btn-ghost py-2 px-3">
            Sửa
          </button>

          <button onclick="convertOpinionToTask(this.dataset.id)" data-id="${escapeHtml(o.id)}" class="btn btn-ghost py-2 px-3">
            Tạo nhiệm vụ
          </button>

          <button onclick="deleteOpinion(this.dataset.id)" data-id="${escapeHtml(o.id)}" class="btn btn-danger py-2 px-3">
            Xóa mềm
          </button>
      </div>
    </article>
  `).join("") || `<div class="text-center text-slate-500 py-10">Không có thông tin 1374 phù hợp.</div>`;

  renderOpinionCharts();
}

let chartScriptPromise;
function loadChartLibrary(){
  if(window.Chart)return Promise.resolve();
  if(!chartScriptPromise){
    chartScriptPromise=new Promise((resolve,reject)=>{
      const script=document.createElement("script");
      script.src="./assets/vendor/chart.umd.4.5.1.min.js";
      script.onload=resolve;
      script.onerror=()=>{script.remove();reject(new Error("Không tải được thư viện biểu đồ"));};
      document.head.append(script);
    }).catch(error=>{
      chartScriptPromise=null;
      console.warn(error.message);
    });
  }
  return chartScriptPromise;
}

function renderOpinionCharts(){
  if(!opinionSourceChart.getClientRects().length)return;
  if(!window.Chart){
    if(!chartScriptPromise)loadChartLibrary().then(()=>{if(window.Chart)renderOpinionCharts();});
    return;
  }
  const activeOpinions = opinions
    .filter(item=>!opinionIsMapRecord(item))
    .map(normalize1374Opinion)
    .filter(o=>!opinionIsDeleted(o));

  const sources = [
    "Báo chí, truyền thông",
    "Giám sát của cơ quan dân cử, MTTQ",
    "Tổ chức, đoàn thể",
    "Đơn thư, phản ánh của nhân dân"
  ];

  if(charts.opinionSource) charts.opinionSource.destroy();

  charts.opinionSource = new Chart(opinionSourceChart,{
    type:"bar",
    data:{
      labels:sources,
      datasets:[{
        label:"Số thông tin",
        data:sources.map(s=>activeOpinions.filter(o=>o.sourceGroup===s).length),
        backgroundColor:"#4D96FF",
        borderRadius:10
      }]
    },
    options:{...chartOpts(),plugins:{legend:{display:false}},scales:{y:{ticks:{precision:0}}}}
  });

  const labels = [
    "Thông tin tham khảo",
    "Có dấu hiệu cần rà soát",
    "Có dấu hiệu vi phạm",
    "Phức tạp, dư luận quan tâm"
  ];

  if(charts.opinionSentiment) charts.opinionSentiment.destroy();

  charts.opinionSentiment = new Chart(opinionSentimentChart,{
    type:"doughnut",
    data:{
      labels,
      datasets:[{
        data:labels.map(s=>activeOpinions.filter(o=>o.level===s).length),
        backgroundColor:["#cbd5e1","#FFD93D","#FF6B6B","#b91c1c"],
        borderColor:"#fff",
        borderWidth:3
      }]
    },
    options:chartOpts()
  });
}

function clearOpinionForm(){
  opInId.value = "";
  opInTitle.value = "";
  writeDateInput(opInDate,todayISO());
  opInSource.value = "Đơn thư, phản ánh của nhân dân";
  opInSourceChannel.value = "";
  opInSentiment.value = "Thông tin tham khảo";
  opInAuthority.value = "Chưa xác định";
  opInStatus.value = "Mới tiếp nhận";
  opInDirection.value = "Theo dõi, nắm tình hình";
  opInEntity.value = "";
  opInRelatedPerson.value = "";
  opInField.value = "Khác";
  opInAttachment.value = "";
  opInContent.value = "";
  opInDetail.value = "";
  opInAction.value = "";
  opInResult.value = "";
}

function openOpinionModal(id=""){
  clearOpinionForm();

  if(id){
    const found = opinions.find(x=>String(opinionGet(x,"id",x.id))===String(id));
    if(found){
      const o = normalize1374Opinion(found);

      opinionModalTitle.textContent = "Cập nhật thông tin 1374";
      opInId.value = o.id;
      opInTitle.value = o.title || "";
      writeDateInput(opInDate,o.receivedDate || todayISO());
      opInSource.value = o.sourceGroup || "Đơn thư, phản ánh của nhân dân";
      opInSourceChannel.value = o.sourceChannel || "";
      opInSentiment.value = o.level || "Thông tin tham khảo";
      opInAuthority.value = o.authorityLevel || "Chưa xác định";
      opInStatus.value = o.status || "Mới tiếp nhận";
      opInDirection.value = o.handlingDirection || "Theo dõi, nắm tình hình";
      opInEntity.value = o.relatedUnit || "";
      opInRelatedPerson.value = o.relatedPerson || "";
      opInField.value = o.field || "Khác";
      opInAttachment.value = o.attachment || "";
      opInContent.value = o.contentSummary || "";
      opInDetail.value = o.contentDetail || "";
      opInAction.value = opinionGet(found,"initialAssessment","") || o.handlingDirection || "";
      opInResult.value = o.result || "";
    }
  }else{
    opinionModalTitle.textContent = "Ghi nhận thông tin 1374";
  }

  opinionModal.classList.add("open");
  lockScroll();
}

function closeOpinionModal(){
  opinionModal.classList.remove("open");
  unlockScroll();
}

async function saveOpinion(triggerButton){
  if(!ensureValidDateInputs(opInDate))return;
  const title = opInTitle.value.trim();
  const summary = opInContent.value.trim();
  const detail = opInDetail.value.trim();

  if(!title){
    alert("Chưa nhập tiêu đề thông tin 1374.");
    return;
  }

  if(!summary && !detail){
    alert("Chưa nhập nội dung tóm tắt hoặc nội dung chi tiết.");
    return;
  }

  const editingId = opInId.value.trim();
  const now = new Date().toISOString();

  const item = {
    id: editingId || ("1374-" + Date.now()),
    module: "tc1374",
    title,
    receivedDate: readDateInput(opInDate) || todayISO(),
    sourceGroup: opInSource.value,
    sourceChannel: opInSourceChannel.value.trim(),
    sourceDetail: opInSourceChannel.value.trim(),
    contentSummary: summary,
    contentDetail: detail,
    relatedPerson: opInRelatedPerson.value.trim(),
    relatedUnit: normalizeUnitName(opInEntity.value.trim() || "Chưa xác định"),
    entity: normalizeUnitName(opInEntity.value.trim() || "Chưa xác định"),
    area: "",
    field: opInField.value,
    level: opInSentiment.value,
    sentiment: opInSentiment.value,
    authorityLevel: opInAuthority.value,
    handlingDirection: opInDirection.value,
    action: opInAction.value.trim(),
    initialAssessment: opInAction.value.trim(),
    status: opInStatus.value,
    assignedUnit: "",
    result: opInResult.value.trim(),
    attachment: opInAttachment.value.trim(),
    documents: opInAttachment.value.trim(),
    is_deleted: false,
    updatedAt: now
  };

  const editingIndex=editingId
    ? opinions.findIndex(x=>String(opinionGet(x,"id",x.id))===String(editingId))
    : -1;
  if(editingId&&editingIndex<0){
    showModuleToast("Không tìm thấy dữ liệu","Thông tin 1374 cần cập nhật không còn trong danh sách. Vui lòng tải lại trang.");
    return;
  }
  let auditItem;
  if(editingId){
    const idx = editingIndex;
    if(idx >= 0){
      const old = normalize1374Opinion(opinions[idx]);
      item.createdAt = opinionGet(opinions[idx],"createdAt", opinionGet(opinions[idx],"created_at", now));
      item.updates = Array.isArray(old.updates) ? old.updates : [];
      item.updates.push({
        date: todayISO(),
        content: "Cập nhật thông tin 1374.",
        user: currentUser?.username || currentUser?.email || "người dùng"
      });
      auditItem=createAuditEntry("Cập nhật thông tin 1374",{doc:item.id,unit:item.relatedUnit,task:item.title},`Trạng thái: ${item.status}`);
    }
  }else{
    item.createdAt = now;
    item.updates = [{
      date: todayISO(),
      content: "Tiếp nhận, phân loại ban đầu thông tin 1374.",
      user: currentUser?.username || currentUser?.email || "người dùng"
    }];
    auditItem=createAuditEntry("Ghi nhận thông tin 1374",{doc:item.id,unit:item.relatedUnit,task:item.title},`Nguồn: ${item.sourceGroup}`);
  }

  const saveResult=await saveRecordsImmediately([
    {table:DB_TABLES.opinions,items:[item]},
    {table:DB_TABLES.audit,items:auditItem?[auditItem]:[]}
  ],triggerButton,"Đang lưu thông tin...");
  if(!saveResult.saved)return;
  if(editingIndex>=0)opinions[editingIndex]=item;
  else opinions.unshift(item);
  if(auditItem)appendAuditEntry(auditItem);
  persistLocal(false);
  renderOpinion();
  closeOpinionModal();
  showModuleToast("Đã lưu thông tin 1374",editingId?"Nội dung đã được cập nhật trên hệ thống.":"Thông tin mới đã được đồng bộ vào hệ thống.");
}

function viewOpinion(id){
  const found = opinions.find(x=>String(opinionGet(x,"id",x.id))===String(id));
  if(!found) return;

  const o = normalize1374Opinion(found);

  const updates = Array.isArray(o.updates) && o.updates.length
    ? o.updates.map(u=>`
        <div class="watch-item">
          <b>${escapeHtml(u.date || "")}</b>
          <p class="text-sm mt-1">${escapeHtml(u.content || "")}</p>
          <p class="text-xs text-slate-500 mt-1">${escapeHtml(u.user || "")}</p>
        </div>
      `).join("")
    : `<div class="text-sm text-slate-500">Chưa có diễn biến cập nhật.</div>`;

  const html = `
    <div class="space-y-4">
      <div>
        <h3 class="text-xl font-extrabold">${escapeHtml(o.title)}</h3>
        <p class="text-sm text-slate-500 mt-1">
          Mã: ${escapeHtml(o.id)} • Ngày tiếp nhận: ${fmt(o.receivedDate)}
        </p>
      </div>

      <div class="flex flex-wrap gap-2">
        <span class="source-pill">${sourceIcon(o.sourceGroup)}${escapeHtml(o.sourceGroup)}</span>
        ${levelBadge(o.level)}
        ${authorityBadge(o.authorityLevel)}
        ${status1374Badge(o.status)}
      </div>

      <div class="grid md:grid-cols-2 gap-3">
        <div class="entity-card">
          <b>Nguồn tiếp nhận</b>
          <p class="text-sm mt-1">${escapeHtml(o.sourceGroup)}</p>
          <p class="text-xs text-slate-500 mt-1">${escapeHtml(o.sourceChannel || "Chưa ghi kênh cụ thể")}</p>
        </div>

        <div class="entity-card">
          <b>Đối tượng/đơn vị liên quan</b>
          <p class="text-sm mt-1">${escapeHtml(o.relatedUnit || "Chưa xác định")}</p>
          <p class="text-xs text-slate-500 mt-1">${escapeHtml(o.relatedPerson || "Chưa xác định cá nhân/tổ chức cụ thể")}</p>
        </div>

        <div class="entity-card">
          <b>Lĩnh vực</b>
          <p class="text-sm mt-1">${escapeHtml(o.field || "Khác")}</p>
        </div>

        <div class="entity-card">
          <b>Hướng xử lý</b>
          <p class="text-sm mt-1">${escapeHtml(o.handlingDirection || "Theo dõi, nắm tình hình")}</p>
        </div>
      </div>

      <div class="entity-card">
        <b>Nội dung tóm tắt</b>
        <p class="text-sm leading-6 mt-2">${escapeHtml(o.contentSummary || "Chưa có")}</p>
      </div>

      <div class="entity-card">
        <b>Nội dung chi tiết</b>
        <p class="text-sm leading-6 mt-2 whitespace-pre-line">${escapeHtml(o.contentDetail || "Chưa có")}</p>
      </div>

      <div class="entity-card">
        <b>Nhận định ban đầu / đề xuất xử lý</b>
        <p class="text-sm leading-6 mt-2">${escapeHtml(opinionGet(found,"initialAssessment","") || opinionGet(found,"action","") || "Chưa có")}</p>
      </div>

      <div class="entity-card">
        <b>Kết quả cập nhật</b>
        <p class="text-sm leading-6 mt-2">${escapeHtml(o.result || "Chưa có kết quả")}</p>
      </div>

      ${
        o.attachment
          ? `<div class="entity-card">
              <b>Tài liệu/link kèm theo</b>
              <p class="text-sm leading-6 mt-2 break-all">${escapeHtml(o.attachment)}</p>
            </div>`
          : ""
      }

      <div class="entity-card">
        <b>Diễn biến cập nhật</b>
        <div class="watch-timeline mt-3">${updates}</div>
      </div>

      <div class="flex flex-wrap justify-end gap-2">
        <button onclick="closeGenericInfoModal()" class="btn btn-ghost">Đóng</button>
        <button onclick="closeGenericInfoModal();openOpinionModal('${escapeHtml(o.id)}')" class="btn btn-primary">Chỉnh sửa</button>
      </div>
    </div>
  `;

  openGenericInfoModal("Chi tiết thông tin 1374", html);
}

function openGenericInfoModal(title, html){
  let modal = document.getElementById("genericInfoModal");

  if(!modal){
    modal = document.createElement("div");
    modal.id = "genericInfoModal";
    modal.className = "modal";
    modal.innerHTML = `
      <div class="modal-card card w-full max-w-5xl pm-filament-modal pm-resource-view-modal">
        <div class="p-5 border-b border-slate-200 flex items-start justify-between gap-3">
          <div>
            <div class="antd-modal-kicker">CHI TIẾT HỒ SƠ NGHIỆP VỤ</div>
            <h3 id="genericInfoTitle" class="text-xl font-extrabold"></h3>
            <p class="text-sm text-slate-500">Tổng hợp thông tin, trạng thái và lịch sử xử lý.</p>
          </div>
          <button onclick="closeGenericInfoModal()" class="icon-btn">✕</button>
        </div>
        <div id="genericInfoBody" class="p-5"></div>
      </div>
    `;
    document.body.appendChild(modal);
  }

  document.getElementById("genericInfoTitle").textContent = title;
  document.getElementById("genericInfoBody").innerHTML = html;
  document.getElementById("genericInfoBody").scrollTop = 0;
  modal.classList.add("open");
  lockScroll();
}

function closeGenericInfoModal(){
  const modal = document.getElementById("genericInfoModal");
  if(modal) modal.classList.remove("open");
  unlockScroll();
}

function convertOpinionToTask(id){
  const found = opinions.find(x=>String(opinionGet(x,"id",x.id))===String(id));
  if(!found) return;

  const o = normalize1374Opinion(found);

  if(!openTaskModal()) return;

  inGroup.value = "Thông tin phản ánh 1374";
  inType.value = "theo dõi thông tin phản ánh";
  inDoc.value = o.id;
  writeDateInput(inDate,o.receivedDate || todayISO());
  inSummary.value = `Theo dõi thông tin 1374 từ ${o.sourceGroup}`;
  inTask.value = `Theo dõi, rà soát thông tin phản ánh theo Quy định 1374-QĐ/TU: ${o.title}`;
  inUnit.value = canonicalUnitValue(o.assignedUnit || o.relatedUnit || "");
  inConclusion.value = o.handlingDirection || "Rà soát, xác minh thông tin và tham mưu hướng xử lý.";
  inStatus.value = "đang thực hiện";

  if(typeof inHorizon !== "undefined") inHorizon.value = "ngắn hạn";
}

function deleteOpinion(id){
  const idx = opinions.findIndex(x=>String(opinionGet(x,"id",x.id))===String(id));
  if(idx < 0) return;

  const o = normalize1374Opinion(opinions[idx]);

  if(!confirm(`Xóa mềm thông tin 1374 này khỏi danh sách theo dõi?\n\n${o.title}`)) return;

  opinions[idx] = {
    ...opinions[idx],
    is_deleted: true,
    isDeleted: true,
    deletedAt: new Date().toISOString(),
    deletedBy: currentUser?.username || currentUser?.email || "người dùng"
  };

  addAudit("Xóa mềm thông tin 1374",{doc:o.id,unit:o.relatedUnit,task:o.title},`Nguồn: ${o.sourceGroup}`);
  persistLocal();
  renderOpinion();
}

    function conclusionGet(item,key,fallback=""){if(item==null)return fallback;const v=item?.[key];return v===undefined||v===null||v===""?fallback:v}
    function conclusionIsDeleted(item){return conclusionGet(item,"is_deleted",false)===true}
    function conclusionStatus(item){return conclusionGet(item,"status","Mới tiếp nhận")}
    function conclusionIsDone(item){return conclusionStatus(item)==="Đã hoàn thành"}
    function normalizeConclusion(raw={}){return {id:conclusionGet(raw,"id",`KLGS-${Date.now()}`),order:Number(conclusionGet(raw,"order",Number.MAX_SAFE_INTEGER)),group:conclusionGet(raw,"group","Kết luận thanh tra"),profileName:conclusionGet(raw,"profileName",""),documentCode:conclusionGet(raw,"documentCode",conclusionGet(raw,"doc","")),documentDate:conclusionGet(raw,"documentDate",conclusionGet(raw,"date","")),issuingAgency:conclusionGet(raw,"issuingAgency",conclusionGet(raw,"issuer","")),contentToDo:conclusionGet(raw,"contentToDo",conclusionGet(raw,"content","")),currentProgress:conclusionGet(raw,"currentProgress",conclusionGet(raw,"result","")),issuedPlan:conclusionGet(raw,"issuedPlan",""),leadUnit:normalizeUnitName(conclusionGet(raw,"leadUnit",conclusionGet(raw,"unit",""))),cooperateUnit:conclusionGet(raw,"cooperateUnit",conclusionGet(raw,"coUnit","")),expectedCompletion:conclusionGet(raw,"expectedCompletion",conclusionGet(raw,"deadline","")),expectedText:conclusionGet(raw,"expectedText",conclusionGet(raw,"deadlineText","")),status:conclusionStatus(raw),riskLevel:conclusionGet(raw,"riskLevel","Bình thường"),result:conclusionGet(raw,"result",""),attachments:conclusionGet(raw,"attachments",""),progressLogs:Array.isArray(raw.progressLogs)?raw.progressLogs:[],source:conclusionGet(raw,"source",""),updated_at:conclusionGet(raw,"updated_at",""),is_deleted:conclusionIsDeleted(raw),deletedAt:conclusionGet(raw,"deletedAt",""),deletedBy:conclusionGet(raw,"deletedBy","")}}
    function getConclusionState(){const conclusionSource=(window.localState?.conclusions||conclusions||[]);if(window.localState) window.localState.conclusions=conclusionSource;conclusions=conclusionSource;return conclusionSource}
    function filteredConclusions(){const source=getConclusionState().map(normalizeConclusion).filter(c=>conclusionIsDeleted(c)!==true);return source.filter(c=>{if(conclusionFilters.keyword&&!norm([c.id,c.profileName,c.documentCode,c.contentToDo,c.leadUnit,c.currentProgress].join(' ')).includes(norm(conclusionFilters.keyword)))return false;if(conclusionFilters.group&&c.group!==conclusionFilters.group)return false;if(conclusionFilters.status&&c.status!==conclusionFilters.status)return false;if(conclusionFilters.unit&&c.leadUnit!==conclusionFilters.unit)return false;if(conclusionFilters.risk&&c.riskLevel!==conclusionFilters.risk)return false;return true}).sort((a,b)=>{const ao=Number(a.order),bo=Number(b.order);if(Number.isFinite(ao)&&Number.isFinite(bo)&&ao!==bo)return ao-bo;const au=String(a.updated_at||""),bu=String(b.updated_at||"");if(au&&bu&&au!==bu)return bu.localeCompare(au);return String(a.id).localeCompare(String(b.id));})}
    function renderConclusions(){
      const listEl=document.getElementById("conclusionList");
      if(!listEl)return;
      const active=getConclusionState().map(normalizeConclusion).filter(c=>!conclusionIsDeleted(c)).sort((a,b)=>Number(a.order)-Number(b.order));
      const data=filteredConclusions();
      const statuses=[...new Set(active.map(x=>x.status).filter(Boolean))];
      const units=[...new Set(active.map(x=>x.leadUnit).filter(Boolean))];
      const risks=[...new Set(active.map(x=>x.riskLevel).filter(Boolean))];
      clFilterStatus.innerHTML='<option value="">Tất cả trạng thái</option>'+statuses.map(s=>`<option ${conclusionFilters.status===s?'selected':''}>${s}</option>`).join('');
      clFilterUnit.innerHTML='<option value="">Tất cả đơn vị chủ trì</option>'+units.map(s=>`<option ${conclusionFilters.unit===s?'selected':''}>${s}</option>`).join('');
      clFilterRisk.innerHTML='<option value="">Tất cả mức độ rủi ro</option>'+risks.map(s=>`<option ${conclusionFilters.risk===s?'selected':''}>${s}</option>`).join('');
      clTotal.textContent=active.length;
      clInspect.textContent=active.filter(c=>c.group==='Kết luận thanh tra').length;
      clDirective.textContent=active.filter(c=>c.group==='Văn bản chỉ đạo').length;
      clDone.textContent=active.filter(c=>c.status==='Đã hoàn thành').length;
      clDoing.textContent=active.filter(c=>c.status==='Đang thực hiện').length;
      clRisk.textContent=active.filter(c=>c.riskLevel==='Cần đôn đốc'||c.riskLevel==='Phức tạp, kéo dài').length;
      listEl.innerHTML=data.map(c=>`
        <article class="pm-resource-row conclusion-card">
          <div class="pm-resource-row-main">
            <div class="pm-resource-row-code">${escapeHtml(c.documentCode||c.id)} · ${escapeHtml(c.group)}</div>
            <h4>${escapeHtml(c.profileName||"Chưa đặt tên hồ sơ")}</h4>
            <p>${escapeHtml(c.contentToDo||"Chưa có nội dung phải thực hiện")}</p>
            <div class="pm-resource-row-meta">
              <span>${escapeHtml(c.leadUnit||"Chưa phân công")}</span>
              <span>${c.expectedCompletion?fmt(c.expectedCompletion):escapeHtml(c.expectedText||"Chưa có hạn")}</span>
              <span>${escapeHtml(c.riskLevel||"Bình thường")}</span>
            </div>
          </div>
          <div class="pm-resource-row-state">${statusBadge(c.status)}<small>${escapeHtml(c.currentProgress||"Chưa cập nhật tiến độ")}</small></div>
          <div class="pm-resource-row-actions">
            <button onclick="viewConclusion('${c.id}')" class="btn btn-ghost py-2 px-3">Xem</button>
            <button onclick="openProgressModal('${c.id}')" class="btn btn-ghost py-2 px-3">Cập nhật</button>
            <button onclick="openConclusionModal('${c.id}')" class="btn btn-ghost py-2 px-3">Sửa</button>
            <button onclick="softDeleteConclusion('${c.id}')" class="btn btn-danger py-2 px-3">Xóa mềm</button>
          </div>
        </article>`).join('')||`<div class="pm-resource-empty">Không có dữ liệu phù hợp.</div>`;
    }
    function openConclusionModal(id){const c=id?getConclusionState().map(normalizeConclusion).find(x=>String(x.id)===String(id)):null;clEditId.value=c?.id||'';conclusionModalTitle.textContent=c?'Cập nhật nội dung giám sát':'Thêm nội dung giám sát';clInId.value=c?.id||`KLGS-${Date.now()}`;clInGroup.value=c?.group||'Kết luận thanh tra';clInProfile.value=c?.profileName||'';clInDoc.value=c?.documentCode||'';writeDateInput(clInDate,c?.documentDate||todayISO());clInAgency.value=c?.issuingAgency||'';clInContent.value=c?.contentToDo||'';clInProgress.value=c?.currentProgress||'';clInPlan.value=c?.issuedPlan||'';clInLead.value=c?.leadUnit||'';clInCo.value=c?.cooperateUnit||'';writeDateInput(clInExpected,c?.expectedCompletion||'');clInExpectedText.value=c?.expectedText||'';clInStatus.innerHTML=["Mới tiếp nhận","Đang thực hiện","Sắp đến hạn","Quá hạn","Đã hoàn thành","Tạm dừng/chờ ý kiến"].map(x=>`<option ${c?.status===x?'selected':''}>${x}</option>`).join('');clInRisk.value=c?.riskLevel||'Bình thường';clInResult.value=c?.result||'';clInAttach.value=c?.attachments||'';clInNote.value=c?.note||'';conclusionModal.classList.add('open');lockScroll()}
    function closeConclusionModal(){conclusionModal.classList.remove('open');unlockScroll()}
    async function saveConclusion(triggerButton){
      if(!ensureValidDateInputs(clInDate,clInExpected))return;
      const list=getConclusionState();
      const idx=list.findIndex(x=>String(x.id)===String(clEditId.value||clInId.value.trim()));
      const payload=normalizeConclusion({id:clInId.value.trim(),group:clInGroup.value,profileName:clInProfile.value.trim(),documentCode:clInDoc.value.trim(),documentDate:readDateInput(clInDate),issuingAgency:clInAgency.value.trim(),contentToDo:clInContent.value.trim(),currentProgress:clInProgress.value.trim(),issuedPlan:clInPlan.value.trim(),leadUnit:clInLead.value.trim(),cooperateUnit:clInCo.value.trim(),expectedCompletion:readDateInput(clInExpected),expectedText:clInExpectedText.value.trim(),status:clInStatus.value,riskLevel:clInRisk.value,result:clInResult.value.trim(),attachments:clInAttach.value.trim(),note:clInNote.value.trim(),order:idx>=0?list[idx].order:list.length+1,progressLogs:idx>=0?list[idx].progressLogs:[{date:todayISO(),content:'Tiếp nhận dữ liệu.',user:(currentUser?.username||currentUser?.email||'Hệ thống'),attachment:''}],is_deleted:false});
      const savedItem=idx>=0?Object.assign({},list[idx],payload):payload;
      const saveResult=await saveRecordsImmediately([
        {table:DB_TABLES.conclusions,items:[savedItem]}
      ],triggerButton,"Đang lưu nội dung...");
      if(!saveResult.saved)return;
      if(idx>=0)list[idx]=savedItem;else list.push(savedItem);
      persistLocal(false);
      renderConclusions();
      closeConclusionModal();
      showModuleToast("Đã lưu nội dung giám sát",idx>=0?"Thông tin đã được cập nhật trên hệ thống.":"Nội dung mới đã được đồng bộ vào hệ thống.");
    }
    function closeConclusionViewModal(){conclusionViewModal.classList.remove('open');unlockScroll()}
    function viewConclusion(id){
      const c=getConclusionState().map(normalizeConclusion).find(x=>String(x.id)===String(id));
      if(!c)return;
      const logs=(c.progressLogs||[]).map(l=>`<div class="pm-timeline-item"><i></i><div><b>${escapeHtml(fmt(l.date)||l.date||"")}</b><p>${escapeHtml(l.content||"")}</p><small>${escapeHtml(l.user||"Hệ thống")}</small></div></div>`).join('')||'<div class="pm-resource-empty is-small">Chưa có nhật ký cập nhật.</div>';
      conclusionViewModal.innerHTML=`
        <div class="modal-card card w-full max-w-5xl pm-filament-modal pm-resource-view-modal">
          <div class="p-5 border-b border-slate-200 flex justify-between gap-3">
            <div><div class="antd-modal-kicker">HỒ SƠ THEO DÕI KẾT LUẬN</div><h3>${escapeHtml(c.profileName||"Chi tiết giám sát")}</h3><p class="text-sm text-slate-500 mt-1">${escapeHtml(c.documentCode||c.id)} · ${escapeHtml(c.group)}</p></div>
            <button onclick="closeConclusionViewModal()" class="btn btn-ghost px-3">✕</button>
          </div>
          <div class="pm-resource-view-body">
            <div class="pm-view-summary"><span>${statusBadge(c.status)}</span><span><b>Đơn vị chủ trì</b>${escapeHtml(c.leadUnit||"Chưa phân công")}</span><span><b>Dự kiến hoàn thành</b>${escapeHtml(c.expectedCompletion?fmt(c.expectedCompletion):(c.expectedText||"Chưa xác định"))}</span><span><b>Mức độ rủi ro</b>${escapeHtml(c.riskLevel||"Bình thường")}</span></div>
            <div class="pm-view-grid">
              <section><h4>Nội dung phải thực hiện</h4><p>${escapeHtml(c.contentToDo||"Chưa có")}</p></section>
              <section><h4>Tiến độ hiện nay</h4><p>${escapeHtml(c.currentProgress||"Chưa cập nhật")}</p></section>
              <section><h4>Kế hoạch / văn bản đã ban hành</h4><p>${escapeHtml(c.issuedPlan||"Chưa có")}</p></section>
              <section><h4>Kết quả hoàn thành</h4><p>${escapeHtml(c.result||"Chưa có kết quả")}</p></section>
            </div>
            <section class="pm-view-section"><h4>Nhật ký cập nhật</h4><div class="pm-timeline">${logs}</div></section>
          </div>
          <div class="pm-modal-footer"><button onclick="closeConclusionViewModal()" class="btn btn-ghost">Đóng</button><button onclick="closeConclusionViewModal();openProgressModal('${c.id}')" class="btn btn-primary">Cập nhật tiến độ</button></div>
        </div>`;
      conclusionViewModal.querySelector(".pm-resource-view-body")?.scrollTo({top:0});
      conclusionViewModal.classList.add('open');lockScroll();
    }
    function openProgressModal(id){
      const c=getConclusionState().map(normalizeConclusion).find(x=>String(x.id)===String(id));
      if(!c)return;
      conclusionProgressModal.innerHTML=`
        <div class="modal-card card w-full max-w-2xl pm-filament-modal pm-resource-modal">
          <div class="p-5 border-b border-slate-200 flex justify-between gap-3">
            <div><div class="antd-modal-kicker">NHẬT KÝ THỰC HIỆN</div><h3>Cập nhật tiến độ</h3><p class="text-sm text-slate-500 mt-1">${escapeHtml(c.documentCode||c.id)} · ${escapeHtml(c.profileName||"")}</p></div>
            <button onclick="closeProgressModal()" class="btn btn-ghost px-3">✕</button>
          </div>
          <div class="p-5 space-y-4">
            <input type="hidden" id="clProgressId" value="${escapeHtml(c.id)}">
            <label class="pm-form-field">Ngày cập nhật<input id="clProgressDate" type="text" inputmode="numeric" maxlength="10" placeholder="dd/mm/yyyy" autocomplete="off" class="field date-input-vi" value="${fmt(todayISO())}"></label>
            <label class="pm-form-field">Nội dung tiến độ<textarea id="clProgressContent" class="field" rows="5" placeholder="Kết quả đã thực hiện, khó khăn và bước tiếp theo"></textarea></label>
            <label class="pm-form-field">Liên kết minh chứng<input id="clProgressAttachment" class="field" placeholder="Dán liên kết văn bản, hình ảnh hoặc bản scan"></label>
          </div>
          <div class="pm-modal-footer"><button onclick="closeProgressModal()" class="btn btn-ghost">Hủy</button><button onclick="saveProgressUpdate(this)" class="btn btn-primary">Lưu cập nhật</button></div>
        </div>`;
      conclusionProgressModal.classList.add('open');lockScroll();
    }
    function closeProgressModal(){conclusionProgressModal.classList.remove('open');unlockScroll()}
    async function saveProgressUpdate(triggerButton){
      const id=document.getElementById('clProgressId')?.value;
      const dateInput=document.getElementById('clProgressDate');
      if(!ensureValidDateInputs(dateInput))return;
      const list=getConclusionState();
      const idx=list.findIndex(x=>String(x.id)===String(id));
      if(idx<0){showModuleToast("Không tìm thấy nội dung","Vui lòng tải lại trang và thử cập nhật lại.");return;}
      const content=document.getElementById('clProgressContent').value.trim();
      const log={date:readDateInput(dateInput)||todayISO(),content,user:(currentUser?.username||currentUser?.email||'người dùng'),attachment:document.getElementById('clProgressAttachment').value.trim()};
      const updated=Object.assign({},list[idx],{
        progressLogs:[...(Array.isArray(list[idx].progressLogs)?list[idx].progressLogs:[]),log],
        currentProgress:content||list[idx].currentProgress
      });
      const saveResult=await saveRecordsImmediately([
        {table:DB_TABLES.conclusions,items:[updated]}
      ],triggerButton,"Đang lưu cập nhật...");
      if(!saveResult.saved)return;
      list[idx]=updated;
      persistLocal(false);
      renderConclusions();
      closeProgressModal();
      showModuleToast("Đã lưu cập nhật tiến độ","Nhật ký và tiến độ hiện tại đã được đồng bộ.");
    }
    async function softDeleteConclusion(id){const list=getConclusionState();const idx=list.findIndex(x=>String(x.id)===String(id));if(idx<0||!confirm('Xóa mềm bản ghi này?'))return;list[idx]=Object.assign({},list[idx],{is_deleted:true,deletedAt:new Date().toISOString(),deletedBy:(currentUser?.username||currentUser?.email||'người dùng')});if(typeof addAudit==='function')addAudit('Xóa mềm KL Thanh tra, KT',{id});persistLocal();renderConclusions()}



    function hasPermission(permission){
      if(!currentUser) return true;
      return currentUser.permissions?.includes("all") || currentUser.permissions?.includes(permission);
    }

    const REQUIRED_REPORT_MONTHS = [1,2,3,4,5,6,7,8,9,10,11,12];
    function baseMonthLabel(monthNo){
      if(monthNo===3) return "T3 - Quý I";
      if(monthNo===6) return "T6 - Quý II";
      if(monthNo===10) return "T10 - Báo cáo năm";
      return `T${monthNo}`;
    }
    function ensureBaseYears(){
      const sel=document.getElementById("boYear"); if(!sel) return;
      const y=String(baseOrgFilters.year || new Date().getFullYear());
      const years=[String(new Date().getFullYear()-1), String(new Date().getFullYear()), String(new Date().getFullYear()+1)];
      if(!years.includes(y)) years.unshift(y);
      sel.innerHTML=years.map(v=>`<option value="${v}" ${y===v?"selected":""}>Năm ${v}</option>`).join("");
      baseOrgFilters.year=y;
    }
    function reportFor(orgId, month){
      let r=baseReports.find(x=>x.orgId===orgId && x.month===month);
      if(!r){r={id:`BR-${orgId}-${month}`,orgId,month,monthly:false,specials:{},note:""};baseReports.push(r);}
      if(!r.specials) r.specials={};
      return r;
    }
    function yearMonth(year, monthNo){return `${year}-${String(monthNo).padStart(2,"0")}`;}
    function orgYearReports(orgId, year){return REQUIRED_REPORT_MONTHS.map(m=>reportFor(orgId, yearMonth(year,m)));}
    function isOrgRequiredComplete(orgId, year){return orgYearReports(orgId,year).every(r=>!!r.monthly);}
    function isOrgSpecialComplete(orgId, year){
      if(!baseSpecialTopics.length) return false;
      return orgYearReports(orgId,year).some(r=>baseSpecialTopics.some(t=>!!r.specials?.[t]));
    }
    function renderBaseOrgs(){
      if(!document.getElementById("baseOrgTableWrap")) return;
      ensureBaseYears();
      const year=baseOrgFilters.year;

      // ── Apply filters ──
      const fType=baseOrgFilters.type||"";
      const fStatus=baseOrgFilters.status||"";
      const fKeyword=(baseOrgFilters.keyword||"").toLowerCase().trim();

      let visibleOrgs=baseOrgs.filter(o=>{
        if(fType==="Chi bộ" && !o.name.includes("khu phố")) return false;
        if(fType==="Đảng bộ" && o.type!=="Đảng bộ") return false;
        if(fType==="Chi bộ cơ sở" && (o.type!=="Chi bộ" || o.name.includes("khu phố"))) return false;
        if(fType==="Chi bộ" && o.type!=="Chi bộ") return false;
        if(fKeyword && !o.name.toLowerCase().includes(fKeyword)) return false;
        if(fStatus==="done" && !isOrgRequiredComplete(o.id,year)) return false;
        if(fStatus==="missing" && isOrgRequiredComplete(o.id,year)) return false;
        return true;
      });

      // ── KPI ──
      const totalAll=baseOrgs.length;
      const requiredDoneAll=baseOrgs.filter(o=>isOrgRequiredComplete(o.id,year)).length;
      const specialDoneAll=baseOrgs.filter(o=>isOrgSpecialComplete(o.id,year)).length;
      const pct=totalAll?Math.round(requiredDoneAll/totalAll*100):0;
      if(document.getElementById("boTotal")) boTotal.textContent=totalAll;
      if(document.getElementById("boMonthly")) boMonthly.textContent=requiredDoneAll;
      if(document.getElementById("boTopic")) boTopic.textContent=specialDoneAll;
      if(document.getElementById("boMissing")) boMissing.textContent=totalAll-requiredDoneAll;
      const rateEl=document.getElementById("boRate");
      if(rateEl) rateEl.innerHTML=`${pct}<span style="font-size:16px">%</span>`;
      const fillEl=document.getElementById("boRateFill");
      if(fillEl) setTimeout(()=>fillEl.style.width=pct+"%",80);
      const hintEl=document.getElementById("boListHint");
      if(hintEl) hintEl.textContent=`Hiển thị ${visibleOrgs.length}/${totalAll} cơ sở · Năm ${year}`;

      // ── HEATMAP ──
      const hmWrap=document.getElementById("boHeatmapWrap");
      if(hmWrap){
        const MONTHS=REQUIRED_REPORT_MONTHS;
        const topicList=baseSpecialTopics||[];
        const allCols=[...MONTHS.map(m=>({type:"month",m})),...topicList.map(t=>({type:"topic",t}))];
        const mLabel=m=>{if(m===3)return"T3/QI";if(m===6)return"T6/QII";if(m===10)return"T10/N";return`T${m}`;};

        let hmHtml=`<table class="bo-heatmap-table"><thead><tr>
          <th class="bo-hm-head" style="text-align:left;padding-left:4px;min-width:160px">Cơ sở Đảng</th>
          ${MONTHS.map(m=>`<th class="bo-hm-head">${mLabel(m)}</th>`).join("")}
          ${topicList.map(t=>`<th class="bo-hm-head" title="${escapeHtml(t)}" style="max-width:40px;overflow:hidden;text-overflow:ellipsis">${escapeHtml(t.substring(0,6))}</th>`).join("")}
        </tr></thead><tbody>`;

        const hmOrgs=baseOrgs.slice();
        hmOrgs.forEach(o=>{
          const done=isOrgRequiredComplete(o.id,year);
          hmHtml+=`<tr class="bo-hm-row">
            <td class="bo-hm-org ${o.type==='Đảng bộ'?'db':''}" title="${escapeHtml(o.name)}">${escapeHtml(o.name.replace("Chi bộ khu phố ","KP ").replace("Chi bộ ","CB ").replace("Đảng bộ ","ĐB "))}</td>
            ${MONTHS.map(m=>{
              const r=reportFor(o.id,yearMonth(year,m));
              const cls=r.monthly?"bo-hm-done":"bo-hm-miss";
              return `<td style="padding:2px 3px"><div class="bo-hm-cell ${cls}" title="${escapeHtml(o.name)} - T${m}: ${r.monthly?'Đã nộp':'Chưa nộp'}" onclick="updateBaseMonthly('${o.id}',${m},${!r.monthly})"></div></td>`;
            }).join("")}
            ${topicList.map(t=>{
              const anyChecked=orgYearReports(o.id,year).some(r=>r.specials?.[t]);
              const cls=anyChecked?"bo-hm-special-done":"bo-hm-special-miss";
              return `<td style="padding:2px 3px"><div class="bo-hm-cell ${cls}" title="${escapeHtml(o.name)} - ${escapeHtml(t)}: ${anyChecked?'Đã nộp':'Chưa nộp'}" onclick="updateBaseSpecial('${o.id}','${escapeHtml(t).replaceAll("'","&#39;")}',${!anyChecked})"></div></td>`;
            }).join("")}
          </tr>`;
        });
        hmHtml+="</tbody></table>";
        hmWrap.innerHTML=hmHtml;
      }

      // ── LIQUID GLASS DETAIL TABLE (filtered) ──
      const topicHeaders=baseSpecialTopics.map(t=>`<th class="text-center min-w-32">${escapeHtml(t)}</th>`).join("");
      const monthHeaders=REQUIRED_REPORT_MONTHS.map(m=>`<th class="text-center min-w-24">${baseMonthLabel(m)}</th>`).join("");

      const rows=visibleOrgs.map((o,idx)=>{
        const complete=isOrgRequiredComplete(o.id,year);
        const missingMonths=REQUIRED_REPORT_MONTHS.filter(m=>!reportFor(o.id,yearMonth(year,m)).monthly);
        const isDB=o.type==="Đảng bộ";

        const requiredCells=REQUIRED_REPORT_MONTHS.map(m=>{
          const r=reportFor(o.id,yearMonth(year,m));
          const isDone=!!r.monthly;
          return `<td class="text-center bo-month-col" style="padding:6px 8px">
            <label class="lg-check-wrap" title="${isDone?'Đã nộp — click bỏ tick':'Chưa nộp — click để tick'}">
              <input type="checkbox" ${isDone?"checked":""} onchange="
                updateBaseMonthly('${o.id}',${m},this.checked);
                const lg=this.nextElementSibling;
                lg.classList.toggle('is-done',this.checked);
                if(this.checked){const r=document.createElement('span');r.className='lg-ripple';lg.appendChild(r);setTimeout(()=>r.remove(),400);}
              ">
              <span class="lg-check ${isDone?'is-done':''}"></span>
            </label>
          </td>`;
        }).join("");

        const topicCells=baseSpecialTopics.map(t=>{
          const anyChecked=orgYearReports(o.id,year).some(r=>r.specials?.[t]);
          return `<td class="text-center bo-topic-col" style="padding:6px 8px">
            <label class="lg-check-wrap" title="${anyChecked?'Đã nộp':'Chưa nộp'}">
              <input type="checkbox" ${anyChecked?"checked":""} onchange="
                updateBaseSpecial('${o.id}','${escapeHtml(t).replaceAll("'","&#39;")}',this.checked);
                const lg=this.nextElementSibling;
                lg.classList.toggle('is-done',this.checked);
                if(this.checked){const r=document.createElement('span');r.className='lg-ripple';lg.appendChild(r);setTimeout(()=>r.remove(),400);}
              ">
              <span class="lg-check ${anyChecked?'is-done':''}"></span>
            </label>
          </td>`;
        }).join("");

        const noteReport=reportFor(o.id,yearMonth(year,1));
        const animDelay=Math.min(idx*22,500);

        return `<tr class="${complete?'lg-row-done':''}" style="animation-delay:${animDelay}ms">
          <td class="lg-sticky-num text-center" style="font-size:11px;font-weight:800;color:#b0bcc8">${o.order}</td>
          <td class="lg-sticky-name" style="padding:8px 12px">
            <div style="font-weight:${isDB?'950':'800'};color:#1f2a44;font-size:12.5px;line-height:1.3">${escapeHtml(o.name)}</div>
            <div style="display:flex;align-items:center;gap:5px;margin-top:3px">
              <span style="font-size:10px;color:#94a3b8;font-weight:600">${escapeHtml(o.type||"")}</span>
              ${complete
                ?`<span class="lg-status-pill lg-status-done">✓ Đủ BC</span>`
                :`<span class="lg-status-pill lg-status-miss">Thiếu T${missingMonths.join(",")}</span>`
              }
            </div>
          </td>
          <td class="bo-member-col text-center" style="padding:8px 10px">
            <span class="lg-member-badge">${o.members||0}</span>
          </td>
          ${requiredCells}
          ${topicCells||`<td class="text-center bo-topic-col" style="color:#b0bcc8;font-size:11px">—</td>`}
          <td class="bo-note-col" style="padding:8px 10px">
            <input class="lg-note-input" value="${escapeHtml(noteReport.note||"")}"
              onchange="updateBaseNote('${o.id}',this.value)"
              placeholder="Ghi chú / điểm thi đua">
          </td>
        </tr>`;
      }).join("");

      baseOrgTableWrap.innerHTML=`<table class="lg-table text-xs">
        <thead>
          <tr>
            <th class="lg-sticky-num text-center" style="padding:10px">TT</th>
            <th class="lg-sticky-name" style="padding:10px 12px;text-align:left">Tên cơ sở Đảng</th>
            <th class="bo-member-col text-center" style="padding:10px">ĐV</th>
            <th class="text-center" colspan="12" style="padding:10px">Báo cáo tháng / quý / năm</th>
            <th class="text-center" colspan="${Math.max(baseSpecialTopics.length,1)}" style="padding:10px">Chuyên đề phát sinh</th>
            <th class="bo-note-col" style="padding:10px;text-align:left">Ghi chú</th>
          </tr>
          <tr>
            <th class="lg-sticky-num"></th>
            <th class="lg-sticky-name"></th>
            <th class="bo-member-col"></th>
            ${monthHeaders}
            ${topicHeaders||`<th class="text-center bo-topic-col" style="color:#b0bcc8">Chưa có</th>`}
            <th class="bo-note-col"></th>
          </tr>
        </thead>
        <tbody>${rows||`<tr><td colspan="20" style="text-align:center;padding:40px 20px;color:#94a3b8">Không tìm thấy cơ sở Đảng phù hợp</td></tr>`}</tbody>
      </table>`;
    }
    function updateBaseMonthly(orgId,monthNo,value){const r=reportFor(orgId,yearMonth(baseOrgFilters.year,monthNo));r.monthly=value;persistLocal();renderBaseOrgs();}
    function updateBaseSpecial(orgId,topic,value){
      const r=reportFor(orgId,yearMonth(baseOrgFilters.year,10));
      r.specials=r.specials||{};
      r.specials[topic]=value;
      persistLocal();renderBaseOrgs();
    }
    function updateBaseNote(orgId,value){const r=reportFor(orgId,yearMonth(baseOrgFilters.year,1));r.note=value;persistLocal(false);}
    function addBaseTopic(){
      const name=(prompt("Nhập tên báo cáo chuyên đề phát sinh để thêm cho tất cả cơ sở Đảng:")||"").trim();
      if(!name) return;
      if(baseSpecialTopics.some(t=>norm(t)===norm(name))){alert("Chuyên đề này đã có trong bảng.");return;}
      baseSpecialTopics.push(name);
      baseOrgs.forEach(o=>{const r=reportFor(o.id,yearMonth(baseOrgFilters.year,10));r.specials=r.specials||{};r.specials[name]=false;});
      persistLocal();renderBaseOrgs();
      showModuleToast("Đã thêm báo cáo chuyên đề",`Chuyên đề “${name}” đã được thêm thành một cột cho toàn bộ cơ sở Đảng.`);
    }
    function saveBaseOrgCompliance(){persistLocal();showModuleToast("Đã lưu theo dõi Cơ sở Đảng","Dữ liệu tick báo cáo tháng/quý/năm và chuyên đề đã được lưu cục bộ; nếu đã nối Supabase thì hệ thống sẽ đồng bộ.");}

    function dossierComplete(d){return d.items?.length && d.items.every(i=>i.done && i.link);}
    function dossierKindLabel(kind){return DOSSIER_KINDS[kind] || kind || "Hồ sơ KTGS";}
    function renderDossiers(){
      if(!document.getElementById("dossierList")) return;
      dsTotal.textContent=dossiers.length;
      dsComplete.textContent=dossiers.filter(dossierComplete).length;
      dsMissing.textContent=dossiers.filter(d=>!dossierComplete(d)).length;
      dsPending.textContent=dossiers.filter(d=>d.status==="chờ duyệt").length;
      dossierList.innerHTML=dossiers.map(d=>{
        const total=(d.items||[]).length;
        const done=(d.items||[]).filter(it=>it.done&&it.link).length;
        const percent=total?Math.round(done/total*100):0;
        return `<details class="pm-dossier-row">
          <summary>
            <div class="pm-resource-row-main">
              <div class="pm-resource-row-code">${escapeHtml(d.code)} · ${escapeHtml(d.ownerUnit||"UBKT")}</div>
              <h4>${escapeHtml(d.title)}</h4>
              <p>${escapeHtml(dossierKindLabel(d.kind))} · ${escapeHtml(d.unit)}</p>
              <div class="pm-progress-line"><i style="width:${percent}%"></i></div>
              <div class="pm-resource-row-meta"><span>${done}/${total} đầu mục hoàn chỉnh</span><span>Thư ký: ${escapeHtml(d.secretary||"Chưa ghi nhận")}</span></div>
            </div>
            <div class="pm-resource-row-state"><span class="badge ${dossierComplete(d)?'b-green':'b-coral'}">${dossierComplete(d)?'Đủ danh mục':'Cần bổ sung'}</span><small>${escapeHtml(d.status||"cần bổ sung")}</small></div>
            <span class="pm-dossier-chevron">⌄</span>
          </summary>
          <div class="pm-dossier-body">
            ${d.note?`<div class="pm-dossier-note"><b>Ghi chú hồ sơ</b><span>${escapeHtml(d.note)}</span></div>`:""}
            <div class="pm-dossier-checklist">${(d.items||[]).map((it,idx)=>`
              <label class="pm-dossier-item">
                <input type="checkbox" ${it.done?"checked":""} onchange="toggleDossierItem('${d.id}',${idx},this.checked)">
                <span><b>${idx+1}. ${escapeHtml(it.name)}</b><small>${it.link?"Đã có liên kết bản scan":"Chưa gắn bản scan"}</small></span>
                <input class="field" value="${escapeHtml(it.link||"")}" onchange="setDossierLink('${d.id}',${idx},this.value)" placeholder="Dán liên kết bản scan...">
              </label>`).join("")}</div>
            <div class="pm-dossier-actions">
              <button class="btn btn-ghost" onclick="submitDossier('${d.id}')">Gửi duyệt</button>
              <button class="btn btn-primary" onclick="approveDossier('${d.id}')">Duyệt hồ sơ</button>
              <button class="btn btn-danger" onclick="deleteDossier('${d.id}')">Xóa</button>
            </div>
          </div>
        </details>`;
      }).join("")||`<div class="pm-resource-empty">Chưa có hồ sơ.</div>`;
    }
    function openDossierModal(){
      if(!hasPermission("dossiers")){alert("Tài khoản hiện tại chưa có quyền nhập hồ sơ KTGS.");return;}
      dsInTitle.value="";
      dsInOwnerUnit.value="UBKT";
      dsInKind.value="gs";
      dsInUnit.value="";
      dsInCode.value=`A29.129.03-${String(dossiers.length+1).padStart(3,"0")}`;
      dsInSecretary.value=currentUser?.name||"";
      dsInApprover.value="Chủ nhiệm/Phó Chủ nhiệm UBKT";
      dsInNote.value="";
      fillDossierTemplate();
      dossierModal.classList.add("open");
      lockScroll();
      setTimeout(()=>dsInTitle.focus(),80);
    }
    function closeDossierModal(){dossierModal.classList.remove("open");unlockScroll();}
    function fillDossierTemplate(){
      const kind=dsInKind.value||"gs";
      dsInItems.value=(DOSSIER_TEMPLATES[kind]||DOSSIER_TEMPLATES.gs).join("\n");
    }
    async function saveDossierFromModal(triggerButton){
      const title=dsInTitle.value.trim();
      if(!title){alert("Vui lòng nhập tiêu đề hoặc tên Đoàn/Tổ KT-GS.");dsInTitle.focus();return;}
      const kind=dsInKind.value||"gs";
      const rawItems=dsInItems.value.split(/\n+/).map(x=>x.replace(/^\s*\d+[\).\-]*\s*/,"").trim()).filter(Boolean);
      if(!rawItems.length){alert("Vui lòng nhập ít nhất một đầu mục hồ sơ.");dsInItems.focus();return;}
      const dossier={
        id:"HS-"+Date.now(),
        code:dsInCode.value.trim()||`A29.129.03-${Date.now()}`,
        title,
        kind,
        ownerUnit:dsInOwnerUnit.value||"UBKT",
        unit:dsInUnit.value.trim()||"Chưa xác định",
        secretary:dsInSecretary.value.trim()||currentUser?.name||"",
        approver:dsInApprover.value.trim()||"Chủ nhiệm/Phó Chủ nhiệm UBKT",
        note:dsInNote.value.trim(),
        status:"cần bổ sung",
        items:rawItems.map(name=>({name,link:"",done:false}))
      };
      const saveResult=await saveRecordsImmediately([
        {table:DB_TABLES.dossiers,items:[dossier]}
      ],triggerButton,"Đang tạo hồ sơ...");
      if(!saveResult.saved)return;
      dossiers.unshift(dossier);
      persistLocal(false);
      renderDossiers();
      closeDossierModal();
      showModuleToast("Đã tạo hồ sơ KTGS", "Hồ sơ mới đã được tạo theo danh mục anh/chị vừa nhập. Có thể tick từng đầu mục và gắn link scan.");
    }
    function addDossier(){openDossierModal();}
    function toggleDossierItem(id,idx,checked){const d=dossiers.find(x=>x.id===id);if(d?.items?.[idx])d.items[idx].done=checked;persistLocal();renderDossiers();}
    function setDossierLink(id,idx,value){const d=dossiers.find(x=>x.id===id);if(d?.items?.[idx])d.items[idx].link=value;persistLocal();}
    function submitDossier(id){const d=dossiers.find(x=>x.id===id);if(!d)return;d.status=dossierComplete(d)?"chờ duyệt":"cần bổ sung";persistLocal();renderDossiers();}
    function approveDossier(id){if(!hasPermission("dossier_approve")){alert("Tài khoản hiện tại chưa có quyền duyệt hồ sơ.");return;}const d=dossiers.find(x=>x.id===id);if(!d)return;if(!dossierComplete(d)){alert("Danh mục hồ sơ chưa hoàn thành, chưa thể duyệt.");return;}d.status="đã duyệt";d.approvedAt=todayISO();persistLocal();renderDossiers();}
    function deleteDossier(id){if(!confirm("Xóa hồ sơ này?"))return;dossiers=dossiers.filter(d=>d.id!==id);persistLocal();deleteFromDatabase(DB_TABLES.dossiers,id);renderDossiers();}

    function getDashboardPeriodRange(){
  const now = new Date();
  const first = new Date(now.getFullYear(), now.getMonth(), 1);
  const last = new Date(now.getFullYear(), now.getMonth() + 1, 0);

  return {
    from: `${first.getFullYear()}-${String(first.getMonth()+1).padStart(2,"0")}-${String(first.getDate()).padStart(2,"0")}`,
    to: `${last.getFullYear()}-${String(last.getMonth()+1).padStart(2,"0")}-${String(last.getDate()).padStart(2,"0")}`,
    label: `Tháng ${now.getMonth()+1}/${now.getFullYear()}`
  };
}

function taskDateInRange(value, from, to){
  const d = parseDate(value);
  if(!d) return false;

  const f = parseDate(from);
  const t = parseDate(to);
  if(!f || !t) return false;

  return d >= f && d <= t;
}

function buildDashboardWarnings(activeTasks){
  const warnings = [];

  const lateNoResult = activeTasks.filter(t=>taskIsLateUnified(t) && taskHasNoResult(t));
  const processingNoDeadline = activeTasks.filter(t=>!taskIsDone(t) && taskHasNoDeadline(t));
  const doneNoResult = activeTasks.filter(t=>taskIsDone(t) && taskHasNoResult(t));
  const noUnit = activeTasks.filter(t=>!taskUnit(t));
  const tenure = activeTasks.filter(taskIsTenure);

  if(lateNoResult.length){
    warnings.push({
      type:"Quá hạn chưa có kết quả",
      count:lateNoResult.length
    });
  }

  if(processingNoDeadline.length){
    warnings.push({
      type:"Đang thực hiện nhưng chưa có thời hạn",
      count:processingNoDeadline.length
    });
  }

  if(doneNoResult.length){
    warnings.push({
      type:"Hoàn thành nhưng thiếu kết quả",
      count:doneNoResult.length
    });
  }

  if(noUnit.length){
    warnings.push({
      type:"Chưa có đơn vị chủ trì",
      count:noUnit.length
    });
  }

  if(tenure.length){
    warnings.push({
      type:"Nhiệm vụ nhiệm kỳ/dài hạn cần rà soát",
      count:tenure.length
    });
  }

  return warnings;
}

function renderDashboardPeriodSummary(){
  if(!document.getElementById("dashboardPeriodDelta")) return;

  const range = getDashboardPeriodRange();

  const activeTasks = tasks.filter(t=>{
    const deleted = taskValue(t,"is_deleted",false);
    return !(deleted===true || String(deleted).toLowerCase()==="true");
  });

  const addedInPeriod = activeTasks.filter(t=>{
    return taskDateInRange(
      taskValue(t,"createdAt","") || taskValue(t,"date",""),
      range.from,
      range.to
    );
  }).length;

  const completedInPeriod = activeTasks.filter(t=>{
    if(!taskIsDone(t)) return false;
    return taskDateInRange(
      taskValue(t,"updatedAt","") || taskValue(t,"completedAt","") || taskValue(t,"deadline",""),
      range.from,
      range.to
    );
  }).length;

  const carryOver = activeTasks.filter(t=>!taskIsDone(t)).length;
  const late = activeTasks.filter(taskIsLateUnified).length;
  const warnings = buildDashboardWarnings(activeTasks);

  const warningCount = warnings.reduce((sum,w)=>sum + w.count, 0);

  if(typeof dashAddedInPeriod !== "undefined") dashAddedInPeriod.textContent = addedInPeriod;
  if(typeof dashCompletedInPeriod !== "undefined") dashCompletedInPeriod.textContent = completedInPeriod;
  if(typeof dashCarryOver !== "undefined") dashCarryOver.textContent = carryOver;
  if(typeof dashLatePeriod !== "undefined") dashLatePeriod.textContent = late;
  if(typeof dashWarningCount !== "undefined") dashWarningCount.textContent = warningCount;

  dashboardPeriodDelta.innerHTML = `
    <div class="flex items-center justify-between gap-3">
      <span>Kỳ đang xem</span>
      <b>${escapeHtml(range.label)}</b>
    </div>
    <div class="flex items-center justify-between gap-3">
      <span>Nhiệm vụ phát sinh trong kỳ</span>
      <b>${addedInPeriod}</b>
    </div>
    <div class="flex items-center justify-between gap-3">
      <span>Nhiệm vụ hoàn thành trong kỳ</span>
      <b>${completedInPeriod}</b>
    </div>
    <div class="flex items-center justify-between gap-3">
      <span>Tồn chuyển kỳ sau</span>
      <b>${carryOver}</b>
    </div>
    <div class="flex items-center justify-between gap-3">
      <span>Nhiệm vụ quá hạn</span>
      <b>${late}</b>
    </div>
  `;

  dashboardPeriodWarnings.innerHTML = warnings.length
    ? warnings.map(w=>`
        <div class="flex items-center justify-between gap-3 rounded-2xl bg-white border border-slate-200 px-3 py-2">
          <span>${escapeHtml(w.type)}</span>
          <b>${w.count}</b>
        </div>
      `).join("")
    : `<div class="rounded-2xl bg-white border border-slate-200 px-3 py-2 text-slate-500">
        Chưa phát hiện cảnh báo lớn trước khi chốt kỳ.
      </div>`;
}

function previewDashboardPeriod(){
  renderDashboardPeriodSummary();
  const el=document.getElementById("dashboardPeriodDelta");
  if(el) el.scrollIntoView({behavior:"smooth",block:"center"});
}

/* DÁN TOÀN BỘ KHỐI GÓI 4B Ở ĐÂY */

function activePageName(){
  const visible=Array.from(document.querySelectorAll(".page")).find(page=>!page.classList.contains("hidden"));
  return visible?.id?.replace("page-","")||"dashboard";
}

function render(){
  normalizeAllUnitNames();
  renderFilters();
  renderMetrics();
  renderProjectManagerChrome();
  const page=activePageName();
  if(page==="dashboard"){
    renderAntCommandCenter();
    renderStatusCommand();
    renderCharts();
    renderDeadlines();
    renderProfessionalTools();
  }else if(page==="projects"){
    renderProjectDirectory();
  }else if(page==="tasks"){
    renderTaskListFull();
  }else if(page==="roadmap"){
    renderManagementRoadmap();
  }else if(page==="resolutions"){
    if(typeof renderResolutionTracker==="function")renderResolutionTracker();
  }else if(page==="opinion"){
    renderOpinion();
  }else if(page==="conclusions"){
    renderConclusions();
  }else if(page==="baseorgs"){
    renderBaseOrgs();
  }else if(page==="dossiers"){
    renderDossiers();
  }else if(page==="accounts"){
    renderAdminAccounts();
  }else if(page==="approvals"){
    renderTaskApprovals();
  }
}


    function renderAntCommandCenter(){
      const active=tasks.filter(t=>{
        const deleted=taskValue(t,"is_deleted",false);
        return !(deleted===true||String(deleted).toLowerCase()==="true");
      });
      const open=active.filter(t=>!taskIsDone(t));
      const values={
        antdActionLate:open.filter(taskIsLateUnified).length,
        antdActionSoon:open.filter(t=>{const days=diffDays(taskDeadline(t));return days!==null&&days>=0&&days<=7}).length,
        antdActionNoResult:open.filter(taskHasNoResult).length,
        antdActionNoOwner:open.filter(taskHasNoOwner).length
      };
      Object.entries(values).forEach(([id,value])=>{const el=document.getElementById(id);if(el)el.textContent=value});
      const updated=document.getElementById("antdCommandUpdated");
      if(updated){
        updated.textContent=`${active.length} nhiệm vụ · Cập nhật ${new Intl.DateTimeFormat("vi-VN",{hour:"2-digit",minute:"2-digit",day:"2-digit",month:"2-digit",year:"numeric"}).format(new Date())}`;
      }
    }


    function renderMetrics(){
      const s=calcStats();
      mTotal.textContent=s.total;mDone.textContent=s.done;mDoing.textContent=s.doing;mLate.textContent=s.late;mSoon.textContent=s.soon;
      mTenure.textContent=s.tenure;
      // Update progress bars
      const pct=(v)=>s.total?Math.round(v/s.total*100):0;
      const setBar=(id,p)=>{const el=document.getElementById(id);if(el)setTimeout(()=>el.style.width=p+'%',80)};
      setBar('kbDone',pct(s.done));setBar('kbDoing',pct(s.doing));setBar('kbLate',pct(s.late));
    }

    function renderFilters(){
  const activeTasks = tasks.filter(t=>{
    const deleted=taskValue(t,"is_deleted",false);
    return !(deleted===true || String(deleted).toLowerCase()==="true");
  });

  const groups=[...new Set(activeTasks.map(taskGroup).filter(Boolean))];
  const units=[...new Set(activeTasks.map(taskUnit).filter(Boolean))];
  const epics=[...new Set(activeTasks.map(t=>String(taskValue(t,"epic","")||"").trim()).filter(Boolean))];

  const groupHtml=`<option value="">Tất cả nhóm văn bản</option>`+
    groups.map(g=>`<option value="${escapeHtml(g)}" ${filters.group===g?"selected":""}>${escapeHtml(g)}</option>`).join("");

  const unitHtml=`<option value="">Tất cả đơn vị</option>`+
    units.map(u=>`<option value="${escapeHtml(u)}" ${filters.unit===u?"selected":""}>${escapeHtml(u)}</option>`).join("");

  const epicHtml=`<option value="">Tất cả Epic / nhóm lớn</option>`+
    epics.map(epic=>`<option value="${escapeHtml(epic)}" ${filters.epic===epic?"selected":""}>${escapeHtml(epic)}</option>`).join("");

  if(document.getElementById("dashboardQuickSearch")) dashboardQuickSearch.value=filters.keyword || "";
  if(document.getElementById("dashboardUnitFilter")) dashboardUnitFilter.innerHTML=unitHtml;
  if(document.getElementById("dashboardStatusFilter")) dashboardStatusFilter.value=filters.status || "";

  if(document.getElementById("taskCenterGroup")) taskCenterGroup.innerHTML=groupHtml;
  if(document.getElementById("taskCenterUnit")) taskCenterUnit.innerHTML=unitHtml;
  if(document.getElementById("taskCenterStatus")) taskCenterStatus.value=filters.status || "";
  if(document.getElementById("taskCenterDeadline")) taskCenterDeadline.value=filters.deadline || "";
  if(document.getElementById("taskCenterDoc")) taskCenterDoc.value=filters.doc || "";
  if(document.getElementById("taskCenterSearch")) taskCenterSearch.value=filters.keyword || "";
  if(document.getElementById("taskCenterHorizon")) taskCenterHorizon.value=filters.quick==="tenure" ? "tenure" : "";
  if(document.getElementById("taskCenterEpic")) taskCenterEpic.innerHTML=epicHtml;
}

    function chartOpts(){
      return {
        responsive:true,
        maintainAspectRatio:false,
        animation:{duration:1300,easing:"easeOutQuart"},
        transitions:{active:{animation:{duration:420}}},
        interaction:{mode:"nearest",intersect:false},
        plugins:{
          legend:{position:"bottom",labels:{boxWidth:10,usePointStyle:true,pointStyle:"roundRect",font:{family:"Inter",weight:"700"}}},
          tooltip:{backgroundColor:"rgba(31,42,68,.94)",titleFont:{family:"Inter",weight:"800"},bodyFont:{family:"Inter"},padding:12,cornerRadius:12,displayColors:true}
        },
        elements:{bar:{borderSkipped:false},line:{borderWidth:3},point:{hoverRadius:6}}
      }
    }


    function taskIsLate(t){
      return taskIsLateUnified(t);
    }

    function taskHasNoResult(t){
      return !taskIsDone(t) && !(t.result||"").trim();
    }

    function taskHasNoOwner(t){
      return !(t.owner||"").trim() || norm(t.owner).includes("chua phan cong");
    }

    function statusCountsDynamic(){
      const total=tasks.length || 1;
      const late=tasks.filter(taskIsLate).length;
      const done=tasks.filter(taskIsDone).length;
      const doing=tasks.filter(taskIsDoingUnified).length;
      const fresh=tasks.filter(taskIsNewUnified).length;
      return {total,done,doing,fresh,late};
    }

    function pct(value,total){
      return total?Math.round(value/total*100):0;
    }

    function renderStatusCommand(){
      const activePending=filtered().filter(t=>!taskIsDone(t));

      // ── Animated table ──
      const tbody=document.getElementById('pendingTableBody');
      const emptyEl=document.getElementById('pendingTableEmpty');
      const wrapEl=document.getElementById('pendingTableWrap');
      if(!tbody) return;

      // Score & sort
      const rows=activePending
        .map(t=>{
          const days=diffDays(taskDeadline(t));
          const isLate=taskIsLateUnified(t);
          const isSoon=days!==null&&days>=0&&days<=7;
          const priority=norm(taskValue(t,"priority",""));
          const priorityScore=priority.includes("khan cap")?400:priority.includes("cao")?200:priority.includes("trung binh")?50:0;
          const score=(isLate?1000:0)+(isSoon?500:0)+priorityScore+(taskHasNoResult(t)?20:0)+(taskHasNoOwner(t)?15:0);
          return{...t,_score:score,_days:days,_late:isLate,_soon:isSoon};
        })
        .sort((a,b)=>b._score-a._score||(a._days??9999)-(b._days??9999));

      if(!rows.length){
        tbody.innerHTML='';
        if(emptyEl) emptyEl.style.display='block';
        if(wrapEl) wrapEl.style.border='none';
        return;
      }
      if(emptyEl) emptyEl.style.display='none';
      if(wrapEl) wrapEl.style.border='';

      const rowCls=r=>r._late?'ptr-late':r._soon?'ptr-soon':taskIsTenure&&taskIsTenure(r)?'ptr-tenure':'ptr-normal';

      tbody.innerHTML=rows.map((t,i)=>{
        const dl=taskDeadline(t);
        const days=t._days;
        let dlText='—';
        let dlColor='#94a3b8';
        if(dl){
          dlText=fmt(dl);
          if(t._late){dlText+=' ⚠️';dlColor='#FF6B6B';}
          else if(t._soon){dlColor='#B89400';}
          else if(days!==null){dlText+=` (${days}n)`;dlColor='#4D96FF';}
        }
        const statusBadge=t._late
          ?`<span class="badge b-coral">Quá hạn</span>`
          :t._soon
          ?`<span class="badge b-yellow">Sắp hạn</span>`
          :taskHasNoResult(t)
          ?`<span class="badge b-gray">Chưa có KQ</span>`
          :`<span class="badge b-blue">Đang TH</span>`;

        return `<tr class="${rowCls(t)}" style="animation-delay:${Math.min(i*28,400)}ms"
          onclick="openEditTask('${escapeHtml(t.id)}')" title="Click để xem chi tiết / cập nhật">
          <td class="pt-num">${i+1}</td>
          <td><div class="pt-unit">${escapeHtml(taskUnit(t)||'Chưa phân công')}</div></td>
          <td><div class="pt-task">${escapeHtml(taskValue(t,'task','')||taskValue(t,'summary','')||'—')}</div></td>
          <td><div class="pt-doc" title="${escapeHtml(t.doc||t.docFull||'')}">${escapeHtml(t.doc||t.docFull||'—')}</div></td>
          <td><div class="pt-deadline" style="color:${dlColor}">${dlText}</div></td>
          <td>${statusBadge}</td>
          <td><button class="pt-btn" onclick="event.stopPropagation();openEditTask('${escapeHtml(t.id)}')">Xem</button></td>
        </tr>`;
      }).join('');
    }

    function resetTaskFilters(quick=""){
  filters.keyword="";
  filters.group="";
  filters.unit="";
  filters.status="";
  filters.deadline="";
  filters.doc="";
  filters.quick=quick || "";
  filters.epic="";

  [
    "quickSearch",
    "fGroup",
    "fUnit",
    "fStatus",
    "fDeadline",
    "fDoc",
    "taskCenterSearch",
    "taskCenterGroup",
    "taskCenterUnit",
    "taskCenterStatus",
    "taskCenterDeadline",
    "taskCenterDoc",
    "taskCenterHorizon",
    "taskCenterEpic"
  ].forEach(id=>{
    const el=document.getElementById(id);
    if(el) el.value="";
  });
}

function taskHasNoDeadline(t){
  const deadline = String(taskDeadline(t) || "").trim();
  const deadlineText = String(taskValue(t,"deadlineText","") || "").trim();
  return !deadline && !deadlineText;
}

function showPendingResults(){
  togglePendingDetails(true);
  document.getElementById("pendingTableCard")?.scrollIntoView({behavior:"smooth",block:"start"});
}

function activeTaskViewElementId(){
  return {
    board:"taskProjectBoard",
    kanban:"taskKanbanBoard",
    roadmap:"taskRoadmapView",
    cards:"taskListFull"
  }[taskViewMode] || "taskProjectBoard";
}

function setActionFilter(filter){
  resetTaskFilters("");

  if(filter==="quá hạn" || filter==="late"){
    filters.quick="late";
    filters.status="late";
  }

  if(filter==="soon7"){
    filters.quick="soon7";
    filters.status="soon7";
    filters.deadline="soon7";
  }

  if(filter==="noResult"){
    filters.deadline="noResult";
  }

  if(filter==="noOwner"){
    filters.quick="noOwner";
  }

  render();

  const isTaskCenter=!document.getElementById("page-tasks")?.classList.contains("hidden");
  if(isTaskCenter){
    document.getElementById(activeTaskViewElementId())?.scrollIntoView({behavior:"smooth",block:"start"});
  }else{
    showPendingResults();
  }
}

function filterDashboardByUnit(unit){
  resetTaskFilters("");
  filters.unit=unit||"";
  render();
  showPendingResults();
}

function filterDashboardByGroup(group){
  resetTaskFilters("");
  filters.group=group||"";
  render();
  showPendingResults();
}

function filterDashboardByDeadline(deadline){
  resetTaskFilters("");
  filters.keyword=String(deadline||"");
  render();
  showPendingResults();
}


    function renderCharts(){
      const activeChartTasks=tasks.filter(t=>{
        const deleted=taskValue(t,"is_deleted",false);
        return !(deleted===true||String(deleted).toLowerCase()==="true");
      });
      const units=[...new Set(activeChartTasks.map(taskUnit).filter(Boolean))];

      // ── Gantt by unit ──
      const ganttEl=document.getElementById('ganttDash');
      if(ganttEl){
        const rows=units.map(u=>{
          const all=activeChartTasks.filter(t=>taskUnit(t)===u);
          const done=all.filter(taskIsDone).length;
          const late=all.filter(t=>!taskIsDone(t)&&taskIsLateUnified(t)).length;
          const doing=all.filter(t=>!taskIsDone(t)&&!taskIsLateUnified(t)).length;
          const soon=all.filter(t=>{const days=diffDays(taskDeadline(t));return !taskIsDone(t)&&days!==null&&days>=0&&days<=7}).length;
          const pct=all.length?Math.round(done/all.length*100):0;
          const avgProgress=all.length?Math.round(all.reduce((sum,t)=>sum+taskProgressPercent(t),0)/all.length):0;
          return {u,all:all.length,done,late,doing,soon,pct,avgProgress};
        }).sort((a,b)=>b.late-a.late||b.all-a.all||a.u.localeCompare(b.u,"vi"));
        ganttEl.innerHTML=`
          <div class="antd-unit-table-head" aria-hidden="true">
            <span>Đơn vị</span><span>Tổng</span><span>Đang làm</span><span>Quá hạn</span><span>Tiến độ</span>
          </div>
          ${rows.map(r=>`
            <button type="button" class="antd-unit-row" data-unit="${escapeHtml(r.u)}" onclick="filterDashboardByUnit(this.dataset.unit)" title="Lọc nhiệm vụ của ${escapeHtml(r.u)}">
              <span class="antd-unit-name"><b>${escapeHtml(r.u)}</b><small>${r.done} hoàn thành${r.soon?` · ${r.soon} sắp hạn`:''}</small></span>
              <span class="antd-unit-number">${r.all}</span>
              <span class="antd-unit-number is-doing">${r.doing}</span>
              <span class="antd-unit-number ${r.late?'is-late':''}">${r.late}</span>
              <span class="antd-unit-progress"><span><i style="width:${r.avgProgress}%"></i></span><b>${r.avgProgress}%</b></span>
            </button>`).join('')}`;
        // Trigger width transition
        setTimeout(()=>ganttEl.querySelectorAll('.antd-unit-progress i').forEach(el=>{const w=el.style.width;el.style.width='0';requestAnimationFrame(()=>el.style.width=w)}),50);
      }

      const groups=[...new Set(activeChartTasks.map(taskGroup).filter(Boolean))];
      if(charts.group)charts.group.destroy();
      if(!window.Chart){
        if(!chartScriptPromise)loadChartLibrary().then(()=>{if(window.Chart)renderCharts();});
        return;
      }
      charts.group=new Chart(groupChart,{type:"bar",data:{labels:groups,datasets:[{label:"Số nhiệm vụ",data:groups.map(g=>activeChartTasks.filter(t=>taskGroup(t)===g).length),backgroundColor:["#1677ff","#ff4d4f","#52c41a","#faad14","#8c8c8c","#13c2c2"],borderRadius:6}]},options:{...chartOpts(),plugins:{legend:{display:false}},scales:{y:{ticks:{precision:0}}},onClick:(_,els)=>{if(els.length)filterDashboardByGroup(groups[els[0].index])}}});
    }

    function renderDeadlines(){
      const items=tasks.filter(t=>!taskIsDone(t)).map(t=>({...t,d:diffDays(taskDeadline(t))})).filter(t=>t.d!==null && t.d<=30).sort((a,b)=>a.d-b.d);
      deadlineList.innerHTML=items.map(t=>`<button onclick="filterDashboardByDeadline(${jsArg(taskDeadline(t))})" class="w-full text-left rounded-2xl border border-slate-200 bg-white p-3 soft hover:bg-blue-50">
        <div class="flex items-center justify-between gap-3"><b>${fmt(taskDeadline(t))}</b>${deadlineBadge(taskDeadline(t), t)}</div>
        <p class="text-sm text-slate-600 mt-1 line-clamp-2">${escapeHtml(taskValue(t,"task","")||"")}</p>
        <p class="text-xs text-slate-400 mt-1">${escapeHtml(taskUnit(t)||"")}</p>
      </button>`).join("")||`<p class="text-sm text-slate-500">Không có hạn xử lý trong 30 ngày tới.</p>`;
    }


    function jsArg(value){
      return JSON.stringify(String(value ?? ""));
    }

    function renderTaskList(){
      const data=filtered();
      listHint.textContent=`Đang hiển thị ${data.length}/${tasks.length} nhiệm vụ. Nhóm theo văn bản căn cứ.`;
      const grouped=groupBy(data,t=>`${t.doc}__${t.summary}`);
      taskList.innerHTML=Object.values(grouped).map(items=>{
        const f=items[0],done=items.filter(taskIsDone).length,late=items.filter(taskIsLateUnified).length;
        return `<article class="rounded-3xl border border-slate-200 bg-white overflow-hidden morph-hover">
          <div class="p-4 bg-slate-50 border-b border-slate-200">
            <div class="flex flex-col lg:flex-row lg:items-start justify-between gap-3">
              <div>${groupBadge(f.group)} <span class="badge b-gray">${f.doc}</span><h4 class="font-extrabold mt-2">${f.summary}</h4><p class="text-xs text-slate-500 mt-1">Ban hành: ${fmt(f.date)} · Nguồn: ${f.sourceTable}</p></div>
              <div class="flex gap-2 flex-wrap"><span class="badge b-green">${done}/${items.length} hoàn thành</span>${late?`<span class="badge b-coral">${late} quá hạn</span>`:`<span class="badge b-gray">không quá hạn</span>`}</div>
            </div>
          </div>
          <div class="divide-y divide-slate-100">${items.map(taskRow).join("")}</div>
        </article>`;
      }).join("")||`<div class="text-center py-10 text-slate-500">Không có nhiệm vụ phù hợp.</div>`;
    }

    function taskRow(t){
      return `<div class="p-4 hover:bg-blue-50/40 transition">
        <div class="grid xl:grid-cols-12 gap-3 xl:items-center">
          <div class="xl:col-span-1"><span class="badge b-gray">${t.sourceTable}</span><span class="badge b-gray mt-1">STT ${t.order||"—"}</span></div>
          <div class="xl:col-span-5"><p class="font-bold leading-6">${t.task}</p><p class="text-sm text-slate-500 mt-1 line-clamp-2">${t.conclusion}</p></div>
          <div class="xl:col-span-2"><p class="text-sm font-bold">${t.unit}</p><p class="text-xs text-slate-500">${t.owner||"Chưa phân công"}</p></div>
          <div class="xl:col-span-2 flex flex-wrap gap-2">${deadlineBadge(taskDeadline(t), t)}${statusBadge(t.status)}${(t.horizon==='dài hạn/nhiệm kỳ'||['Nghị quyết','Chương trình làm việc'].includes(t.group))?'<span class="badge tenure-chip">nhiệm kỳ</span>':''}</div>
          <div class="xl:col-span-2 flex gap-2 xl:justify-end"><button onclick="openEditTask(this.dataset.id)" data-id="${escapeHtml(t.id)}" class="icon-btn icon-edit" title="Chỉnh sửa nhiệm vụ">
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
</button>
<button onclick="deleteTask(this.dataset.id)" data-id="${escapeHtml(t.id)}" class="icon-btn icon-delete" title="Xóa nhiệm vụ">
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>
</button></div>
        </div>
        ${t.result?`<div class="mt-3 rounded-2xl bg-green-50 border border-green-100 p-3 text-sm"><b>Kết quả:</b> ${t.result}${t.updatedAt?`<div class="text-xs text-slate-500 mt-1">Cập nhật: ${fmt(t.updatedAt)}</div>`:""}</div>`:""}
      </div>`;
    }

    function taskProgressPercent(t){
      if(isDone(t)) return 100;
      const explicit=Number(taskValue(t,"progress",Number.NaN));
      if(Number.isFinite(explicit)) return Math.max(0,Math.min(100,Math.round(explicit)));
      if((t.result||"").trim()) return 65;
      const d=diffDays(t.deadline);
      if(d!==null && d<0) return 18;
      if(d!==null && d<=7) return 36;
      return 28;
    }

    function setTaskViewMode(mode){
      taskViewMode=["board","kanban","roadmap","cards"].includes(mode)?mode:"board";
      renderTaskListFull();
    }

    function taskBoardGroup(t){
      if(taskIsDone(t)) return "done";
      if(taskIsLateUnified(t)) return "late";
      return "doing";
    }

    function taskBoardStatus(t){
      if(taskIsDone(t)) return {label:"Hoàn thành",className:"is-done"};
      if(taskIsLateUnified(t)) return {label:"Quá hạn",className:"is-late"};
      const days=diffDays(taskDeadline(t));
      if(days!==null && days>=0 && days<=7) return {label:"Sắp đến hạn",className:"is-soon"};
      return {label:"Đang thực hiện",className:"is-doing"};
    }

    function taskProjectRow(t){
      const status=taskBoardStatus(t);
      const progress=taskProgressPercent(t);
      const taskId=escapeHtml(t.id);
      return `<div class="project-table-row" role="row">
        <div class="project-task-cell" role="cell">
          <button type="button" class="project-task-title" onclick="openDetailModal(this.dataset.id)" data-id="${taskId}">
            ${escapeHtml(taskValue(t,"task","") || "Chưa có nội dung nhiệm vụ")}
          </button>
          <div class="project-task-source">
            <span>${escapeHtml(taskDoc(t) || taskValue(t,"docFull","") || "Chưa có số văn bản")}</span>
            <span>${escapeHtml(taskGroup(t) || taskValue(t,"sourceTable","") || "Chưa phân nhóm")}</span>
          </div>
        </div>
        <div class="project-unit-cell" role="cell">
          <span class="project-unit-avatar">${escapeHtml((taskUnit(t)||"?").trim().charAt(0).toUpperCase())}</span>
          <span>${escapeHtml(taskUnit(t) || "Chưa phân công")}</span>
        </div>
        <div role="cell"><span class="project-status ${status.className}">${status.label}</span></div>
        <div class="project-deadline-cell" role="cell">${deadlineBadge(taskDeadline(t),t)}</div>
        <div class="project-progress-cell" role="cell">
          <div><span style="width:${progress}%"></span></div>
          <b>${progress}%</b>
        </div>
        <div class="project-row-actions" role="cell">
          <button type="button" onclick="openDetailModal(this.dataset.id)" data-id="${taskId}">Xem</button>
          <button type="button" onclick="openEditTask(this.dataset.id)" data-id="${taskId}">Sửa</button>
          <button type="button" class="is-delete" onclick="deleteTask(this.dataset.id)" data-id="${taskId}">Xóa</button>
        </div>
      </div>`;
    }

    function renderTaskProjectBoard(data){
      const board=document.getElementById("taskProjectBoard");
      if(!board) return;
      if(!data.length){
        board.innerHTML=`<div class="project-board-empty">Không có nhiệm vụ phù hợp với bộ lọc hiện tại.</div>`;
        return;
      }

      const groups=[
        {key:"late",label:"Cần đôn đốc",tone:"coral",description:"Nhiệm vụ đã quá thời hạn"},
        {key:"doing",label:"Đang thực hiện",tone:"teal",description:"Nhiệm vụ đang được theo dõi"},
        {key:"done",label:"Hoàn thành",tone:"green",description:"Nhiệm vụ đã có kết quả"}
      ];

      board.innerHTML=groups.map(group=>{
        const rows=data.filter(t=>taskBoardGroup(t)===group.key);
        if(!rows.length) return "";
        const shouldOpen=group.key!=="done" || filters.status==="done" || filters.quick==="done";
        return `<details class="project-group project-group-${group.tone}" ${shouldOpen?"open":""}>
          <summary>
            <span class="project-group-dot"></span>
            <span class="project-group-title">${group.label}</span>
            <span class="project-group-count">${rows.length}</span>
            <span class="project-group-description">${group.description}</span>
            <span class="project-group-chevron">⌄</span>
          </summary>
          <div class="project-table-scroll">
            <div class="project-table" role="table" aria-label="${group.label}">
              <div class="project-table-head" role="row">
                <span role="columnheader">Nhiệm vụ / văn bản</span>
                <span role="columnheader">Đơn vị phụ trách</span>
                <span role="columnheader">Trạng thái</span>
                <span role="columnheader">Thời hạn</span>
                <span role="columnheader">Tiến độ</span>
                <span role="columnheader">Thao tác</span>
              </div>
              ${rows.map(taskProjectRow).join("")}
            </div>
          </div>
        </details>`;
      }).join("");
    }

    function kanbanStatusKey(t){
      if(taskIsDone(t)) return "done";
      if(taskIsLateUnified(t)) return "late";
      const status=norm(taskValue(t,"status",""));
      if(status==="chua thuc hien" || status==="chua xu ly" || status==="new") return "backlog";
      return "doing";
    }

    function projectForTask(t){
      const identity=projectIdentity(t);
      return managementProjects().find(project=>project.key===identity.key&&project.kind===identity.kind)||null;
    }

    function selectedKanbanProject(data){
      const identities=new Map();
      (data||[]).forEach(task=>{
        const identity=projectIdentity(task);
        identities.set(`${identity.kind}:${identity.key}`,identity);
      });
      if(identities.size!==1)return null;
      const identity=[...identities.values()][0];
      return managementProjects().find(project=>project.key===identity.key&&project.kind===identity.kind)||null;
    }

    function taskProjectStageKey(t,statuses){
      const saved=String(taskValue(t,"projectStageId","")||"");
      if(saved&&statuses.some(item=>item.id===saved))return saved;
      const coreKey=kanbanStatusKey(t);
      const coreStatus={backlog:"chưa thực hiện",doing:"đang thực hiện",late:"quá hạn",done:"hoàn thành"}[coreKey];
      return statuses.find(item=>item.coreStatus===coreStatus)?.id||statuses[0]?.id||coreKey;
    }

    function kanbanTaskCard(t,columns){
      const taskId=escapeHtml(t.id);
      const progress=taskProgressPercent(t);
      const epic=String(taskValue(t,"epic","")||"").trim();
      const sprint=String(taskValue(t,"sprint","")||"").trim();
      const selectedStage=taskProjectStageKey(t,columns);
      return `<article class="pm-kanban-card" draggable="${isAdminUser()?"true":"false"}" data-id="${taskId}" ondragstart="startTaskDrag(event)">
        <button type="button" class="pm-kanban-title" data-id="${taskId}" onclick="openDetailModal(this.dataset.id)">${escapeHtml(taskValue(t,"task","")||"Chưa có nội dung nhiệm vụ")}</button>
        <div class="pm-kanban-ref">${escapeHtml(taskDoc(t)||taskValue(t,"docFull","")||"Chưa có số văn bản")}</div>
        ${epic?`<div class="pm-kanban-label">Epic · ${escapeHtml(epic)}</div>`:""}
        ${sprint?`<div class="pm-kanban-sprint">${escapeHtml(sprint)}</div>`:""}
        <div class="pm-kanban-meta">
          <span>${escapeHtml(taskUnit(t)||"Chưa phân công")}</span>
          <span>${escapeHtml(fmt(taskDeadline(t))||"Chưa có hạn")}</span>
        </div>
        <div class="pm-kanban-progress"><span style="width:${progress}%"></span></div>
        <div class="pm-kanban-footer">
          <b>${progress}%</b>
          ${isAdminUser()?`
            <select aria-label="Chuyển trạng thái nhiệm vụ" onchange="moveTaskToStatus(this.dataset.id,this.value)" data-id="${taskId}">
              <option value="">Chuyển trạng thái…</option>
              ${columns.map(item=>`<option value="${escapeHtml(item.id)}" ${item.id===selectedStage?"disabled":""}>${escapeHtml(item.name)}</option>`).join("")}
            </select>
          `:`<button type="button" class="pm-kanban-update" onclick="openDetailModal(this.dataset.id)" data-id="${taskId}">Gửi cập nhật</button>`}
        </div>
      </article>`;
    }

    function renderTaskKanban(data){
      const el=document.getElementById("taskKanbanBoard");
      if(!el) return;
      const project=selectedKanbanProject(data);
      const isCustom=project&&projectMetadata(project,"projectStatusType","default")==="custom";
      const statuses=isCustom?projectWorkflowStatuses(project):defaultProjectWorkflowStatuses();
      const columns=statuses.map((item,index)=>({
        ...item,
        key:item.id,
        label:item.name,
        tone:item.coreStatus==="hoàn thành"?"green":item.coreStatus==="quá hạn"?"red":item.coreStatus==="chưa thực hiện"?"slate":index%2?"violet":"blue"
      }));
      const activeSprint=project&&projectMetadata(project,"projectType","kanban")==="scrum"
        ? normalizeProjectSprints(projectMetadataRaw(project,"projectSprints",[])).find(item=>item.status==="active")
        : null;
      const sprintData=activeSprint&&kanbanSprintScope==="active"
        ? data.filter(task=>norm(taskValue(task,"sprint",""))===norm(activeSprint.name))
        : data;
      const sprintAssigned=activeSprint
        ? data.filter(task=>norm(taskValue(task,"sprint",""))===norm(activeSprint.name)).length
        : 0;
      const sprintBanner=project&&projectMetadata(project,"projectType","kanban")==="scrum"
        ? `<div class="pm-kanban-sprint-banner ${activeSprint?"is-active":"is-empty"}">
            <span>${activeSprint?"SPRINT ĐANG HOẠT ĐỘNG":"SCRUM PROJECT"}</span>
            <b>${escapeHtml(activeSprint?.name||"Chưa bắt đầu Sprint")}</b>
            <small>${activeSprint?`${escapeHtml(fmt(activeSprint.startDate))} – ${escapeHtml(fmt(activeSprint.endDate))} · ${sprintAssigned} nhiệm vụ`:"Mở Chỉnh sửa dự án để tạo và bắt đầu Sprint."}</small>
            ${activeSprint?`<div class="pm-sprint-scope-switch" role="group" aria-label="Phạm vi nhiệm vụ Sprint">
              <button type="button" aria-pressed="${kanbanSprintScope==="active"}" onclick="setKanbanSprintScope('active')">Sprint hiện tại</button>
              <button type="button" aria-pressed="${kanbanSprintScope==="all"}" onclick="setKanbanSprintScope('all')">Tất cả / Backlog</button>
            </div>`:""}
          </div>`
        : "";
      el.innerHTML=sprintBanner+`<div class="pm-kanban-columns" style="--pm-kanban-columns:${Math.max(columns.length,1)}">${columns.map(column=>{
        const rows=sprintData.filter(t=>taskProjectStageKey(t,columns)===column.key);
        return `<section class="pm-kanban-column is-${column.tone}" style="--pm-stage-color:${escapeHtml(column.color)}" data-status="${escapeHtml(column.key)}" ondragover="allowTaskDrop(event)" ondrop="dropTaskToStatus(event)">
          <header><span></span><b>${escapeHtml(column.label)}</b><em>${rows.length}</em></header>
          <div class="pm-kanban-cards">${rows.map(task=>kanbanTaskCard(task,columns)).join("")||`<div class="pm-kanban-empty">Kéo nhiệm vụ vào đây</div>`}</div>
        </section>`;
      }).join("")}</div>`;
    }

    function setKanbanSprintScope(scope){
      kanbanSprintScope=scope==="all"?"all":"active";
      renderTaskListFull();
    }

    function startTaskDrag(event){
      if(!isAdminUser()){
        event.preventDefault();
        return;
      }
      draggedTaskId=event.currentTarget?.dataset?.id||null;
      if(event.dataTransfer){
        event.dataTransfer.effectAllowed="move";
        event.dataTransfer.setData("text/plain",draggedTaskId||"");
      }
    }

    function allowTaskDrop(event){
      if(!isAdminUser())return;
      event.preventDefault();
      if(event.dataTransfer) event.dataTransfer.dropEffect="move";
    }

    function dropTaskToStatus(event){
      if(!isAdminUser())return;
      event.preventDefault();
      const id=draggedTaskId || event.dataTransfer?.getData("text/plain");
      const status=event.currentTarget?.dataset?.status;
      draggedTaskId=null;
      if(id && status) moveTaskToStatus(id,status);
    }

    function moveTaskToStatus(id,statusKey){
      if(!isAdminUser()){
        showModuleToast("Không có quyền đổi trực tiếp","Hãy mở nhiệm vụ và gửi cập nhật tiến độ để Admin phê duyệt.");
        return;
      }
      if(!statusKey) return;
      const t=tasks.find(item=>String(item.id)===String(id));
      if(!t) return;
      const coreStatuses={
        backlog:"chưa thực hiện",
        doing:"đang thực hiện",
        late:"quá hạn",
        done:"hoàn thành"
      };
      const project=projectForTask(t);
      const customStatuses=project&&projectMetadata(project,"projectStatusType","default")==="custom"
        ? projectWorkflowStatuses(project)
        : [];
      const stage=customStatuses.find(item=>item.id===statusKey);
      const nextStatus=stage?.coreStatus||coreStatuses[statusKey];
      if(!nextStatus) return;
      const previous=t.status||"chưa thực hiện";
      t.status=nextStatus;
      if(stage)t.projectStageId=stage.id;
      if(nextStatus==="hoàn thành") t.progress=100;
      if(nextStatus==="chưa thực hiện" && Number(t.progress||0)>0) t.progress=0;
      t.updatedAt=todayISO();
      const stageLabel=stage?.name||nextStatus;
      recordTaskActivity(t,"status",`Chuyển trạng thái từ “${previous}” sang “${stageLabel}”.`);
      recordTaskNotification(t,"status","Trạng thái nhiệm vụ đã thay đổi",`${previous} → ${stageLabel}`);
      addAudit("Chuyển trạng thái Kanban",t,`${previous} → ${stageLabel}`);
      persistLocal();
      render();
    }

    function renderTaskRoadmap(data){
      const el=document.getElementById("taskRoadmapView");
      if(!el) return;
      if(!data.length){
        el.innerHTML=`<div class="project-board-empty">Không có nhiệm vụ phù hợp để lập lộ trình.</div>`;
        return;
      }
      const grouped=new Map();
      data.forEach(t=>{
        const key=String(taskValue(t,"epic","")||"").trim() || taskGroup(t) || "Chưa gán Epic";
        if(!grouped.has(key)) grouped.set(key,[]);
        grouped.get(key).push(t);
      });
      el.innerHTML=[...grouped.entries()].map(([epic,rows])=>{
        const done=rows.filter(taskIsDone).length;
        const late=rows.filter(taskIsLateUnified).length;
        const noDeadline=rows.filter(taskHasNoDeadline).length;
        const average=Math.round(rows.reduce((sum,t)=>sum+taskProgressPercent(t),0)/Math.max(rows.length,1));
        const sprints=[...new Set(rows.map(t=>String(taskValue(t,"sprint","")||"").trim()).filter(Boolean))];
        const visibleRows=[...rows].sort((a,b)=>{
          const aRank=taskIsLateUnified(a)?0:taskIsDone(a)?2:1;
          const bRank=taskIsLateUnified(b)?0:taskIsDone(b)?2:1;
          return aRank-bRank;
        }).slice(0,12);
        return `<details class="pm-roadmap-epic" open>
          <summary>
            <div class="pm-roadmap-icon">E</div>
            <div class="pm-roadmap-title">
              <span>EPIC / NHÓM CÔNG VIỆC</span>
              <b>${escapeHtml(epic)}</b>
              ${sprints.length?`<small>${sprints.slice(0,3).map(s=>escapeHtml(s)).join(" · ")}</small>`:""}
            </div>
            <div class="pm-roadmap-stats">
              <span><b>${rows.length}</b> nhiệm vụ</span>
              <span><b>${done}</b> hoàn thành</span>
              <span class="${late?"is-risk":""}"><b>${late}</b> quá hạn</span>
              <span><b>${noDeadline}</b> chưa có hạn</span>
            </div>
            <div class="pm-roadmap-percent"><b>${average}%</b><span><i style="width:${average}%"></i></span></div>
          </summary>
          <div class="pm-roadmap-items">
            ${visibleRows.map(t=>`<button type="button" data-id="${escapeHtml(t.id)}" onclick="openDetailModal(this.dataset.id)">
              <span class="pm-roadmap-status is-${kanbanStatusKey(t)}"></span>
              <span><b>${escapeHtml(taskValue(t,"task","")||"Chưa có nội dung")}</b><small>${escapeHtml(taskUnit(t)||"Chưa phân công")} · ${escapeHtml(taskDoc(t)||"Chưa có số văn bản")}</small></span>
              <em>${escapeHtml(fmt(taskDeadline(t))||"Chưa có hạn")}</em>
              <strong>${taskProgressPercent(t)}%</strong>
            </button>`).join("")}
            ${rows.length>visibleRows.length?`<div class="pm-roadmap-more">Ưu tiên hiển thị 12 nhiệm vụ cần theo dõi · còn ${rows.length-visibleRows.length} nhiệm vụ trong nhóm</div>`:""}
          </div>
        </details>`;
      }).join("");
    }

    function renderTaskListFull(){
      const cardList=document.getElementById("taskListFull");
      const board=document.getElementById("taskProjectBoard");
      const kanban=document.getElementById("taskKanbanBoard");
      const roadmap=document.getElementById("taskRoadmapView");
      if(!cardList || !board || !kanban || !roadmap) return;

      const activeTasks = tasks.filter(t=>{
        const deleted=taskValue(t,"is_deleted",false);
        return !(deleted===true || String(deleted).toLowerCase()==="true");
      });

      const s=calcStats(activeTasks);
      const noDeadline=activeTasks.filter(taskHasNoDeadline).length;

      if(typeof taskPageTotal!=="undefined") taskPageTotal.textContent=s.total;
      if(typeof taskPageProcessing!=="undefined") taskPageProcessing.textContent=s.doing;
      if(typeof taskPageDone!=="undefined") taskPageDone.textContent=s.done;
      if(typeof taskPageLate!=="undefined") taskPageLate.textContent=s.late;
      if(typeof taskPageSoon!=="undefined") taskPageSoon.textContent=s.soon;
      if(typeof taskPageTenure!=="undefined") taskPageTenure.textContent=s.tenure;
      if(typeof taskPageNoDeadline!=="undefined") taskPageNoDeadline.textContent=noDeadline;

      const data=filtered();

      if(typeof taskCenterHint!=="undefined"){
        taskCenterHint.textContent=`Đang hiển thị ${data.length}/${activeTasks.length} nhiệm vụ. Bảng được nhóm theo trạng thái và giữ nguyên dữ liệu hiện có.`;
      }

      const views={board,kanban,roadmap,cards:cardList};
      Object.entries(views).forEach(([key,element])=>element.classList.toggle("hidden",taskViewMode!==key));
      ["board","kanban","roadmap","cards"].forEach(key=>{
        const id=`taskView${key.charAt(0).toUpperCase()+key.slice(1)}Btn`;
        document.getElementById(id)?.setAttribute("aria-pressed",String(taskViewMode===key));
      });

      if(taskViewMode==="board"){
        renderTaskProjectBoard(data);
        return;
      }
      if(taskViewMode==="kanban"){
        renderTaskKanban(data);
        return;
      }
      if(taskViewMode==="roadmap"){
        renderTaskRoadmap(data);
        return;
      }

      cardList.innerHTML=data.map(t=>`
        <article class="task-card">
          <div class="task-card-doc">
            <div>
              ${groupBadge(taskGroup(t))}
              <span class="badge b-gray">${escapeHtml(taskValue(t,"sourceTable","") || "")}</span>
              <span class="badge b-blue" title="${escapeHtml(taskDoc(t) || taskValue(t,"docFull","") || "")}">${escapeHtml(taskDoc(t) || taskValue(t,"docFull","") || "")}</span>
            </div>
            <div class="task-card-actions">
              <button onclick="openDetailModal(this.dataset.id)" data-id="${escapeHtml(t.id)}" class="icon-btn text-[#4D96FF]" title="Xem chi tiết">Xem</button>
              <button onclick="openEditTask(this.dataset.id)" data-id="${escapeHtml(t.id)}" class="icon-btn icon-edit" title="Chỉnh sửa">Sửa</button>
              <button onclick="deleteTask(this.dataset.id)" data-id="${escapeHtml(t.id)}" class="icon-btn icon-delete" title="Xóa">Xóa</button>
            </div>
          </div>
          <p class="task-card-title">${escapeHtml(taskValue(t,"task","") || "Chưa có nội dung nhiệm vụ")}</p>
          <p class="task-summary-compact">${escapeHtml(taskValue(t,"summary","") || taskValue(t,"conclusion","") || taskDoc(t) || "Chưa có trích yếu")}</p>
          <div class="task-card-meta">
            ${deadlineBadge(taskDeadline(t), t)}
            ${statusBadge(taskValue(t,"status","đang thực hiện"))}
            ${priorityBadge(t)}
            <span class="badge b-gray">${escapeHtml(taskUnit(t) || "Chưa phân công")}</span>
            ${taskIsTenure(t)?'<span class="badge tenure-chip">nhiệm kỳ</span>':""}
            ${taskHasNoDeadline(t)?'<span class="badge b-coral">chưa có hạn</span>':""}
          </div>
          <div class="task-result-compact rounded-2xl bg-slate-50 border border-slate-200 text-slate-600">
            <b>Kết quả:</b>
            <span>${escapeHtml(taskResult(t) || "Chưa cập nhật")}</span>
          </div>
          <div class="task-card-progress"><span style="width:${taskProgressPercent(t)}%"></span></div>
          <div class="task-card-footer">
            <span class="text-xs text-slate-500">${taskValue(t,"updatedAt","") ? `Cập nhật ${fmt(taskValue(t,"updatedAt",""))}` : "Chưa cập nhật tiến độ"}</span>
            <button onclick="openDetailModal(this.dataset.id)" data-id="${escapeHtml(t.id)}" class="btn btn-ghost py-2 px-3">Xem chi tiết</button>
          </div>
        </article>
      `).join("") || `<div class="text-center py-10 text-slate-500">Không có nhiệm vụ phù hợp với bộ lọc hiện tại.</div>`;
    }

    function activeManagementTasks(){
      return tasks.filter(t=>{
        const deleted=taskValue(t,"is_deleted",false);
        return !(deleted===true||String(deleted).toLowerCase()==="true");
      });
    }

    function renderProjectManagerChrome(){
      const user=currentUser||{};
      const name=String(user.name||user.username||"Quản trị hệ thống").trim();
      const role=String(user.role||"Người dùng hệ thống").trim();
      const initials=name.split(/\s+/).filter(Boolean).slice(-2).map(part=>part.charAt(0)).join("").toUpperCase()||"QT";
      [["pmSidebarUser",name],["pmHeaderUser",name],["pmSidebarRole",role],["pmHeaderRole",role],["pmSidebarAvatar",initials],["pmHeaderAvatar",initials]].forEach(([id,value])=>{
        const el=document.getElementById(id);
        if(el)el.textContent=value;
      });
      const alertDot=document.getElementById("pmAlertDot");
      if(alertDot){
        const pendingAccountCount=isAdminUser()
          ? adminAccounts.filter(x=>x.approval_status==="pending").length
          : 0;
        const approvalAlerts=pendingAccountCount+taskUpdateRequests.filter(x=>x.status==="pending").length;
        let lastRead=0;
        try{
          lastRead=Date.parse(localStorage.getItem(`ubkt_notification_read_${currentProfile?.id||currentProfile?.email||currentUser?.username||"local"}`)||"")||0;
        }catch(_error){}
        const activityAlerts=tasks.reduce((sum,task)=>sum+(Array.isArray(taskValue(task,"notificationEvents",[]))
          ? taskValue(task,"notificationEvents",[]).filter(event=>(Date.parse(event.time||"")||0)>lastRead).length
          : 0),0);
        const count=approvalAlerts+activityAlerts;
        alertDot.textContent=count>99?"99+":String(count);
        alertDot.hidden=count===0;
        alertDot.parentElement?.setAttribute(
          "title",
          count
            ? `${count} thông báo mới`
            : "Mở thông báo"
        );
        alertDot.parentElement?.setAttribute(
          "aria-label",
          count?`Mở ${count} thông báo mới`:"Mở thông báo"
        );
      }
    }

    function projectIdentity(t){
      const epic=String(taskValue(t,"epic","")||"").trim();
      return epic
        ? {key:epic,kind:"epic"}
        : {key:taskGroup(t)||"Chưa phân nhóm",kind:"group"};
    }

    function managementProjects(){
      const map=new Map();
      activeManagementTasks().forEach(t=>{
        const identity=projectIdentity(t);
        const mapKey=`${identity.kind}:${identity.key}`;
        if(!map.has(mapKey))map.set(mapKey,{...identity,tasks:[]});
        map.get(mapKey).tasks.push(t);
      });
      return [...map.values()].sort((a,b)=>{
        const aRisk=a.tasks.filter(taskIsLateUnified).length;
        const bRisk=b.tasks.filter(taskIsLateUnified).length;
        if(aRisk!==bRisk)return bRisk-aRisk;
        return a.key.localeCompare(b.key,"vi");
      });
    }

    function projectLastUpdated(rows){
      return rows.map(t=>String(taskValue(t,"updatedAt","")||taskValue(t,"date","")||"")).filter(Boolean).sort().at(-1)||"";
    }

    function projectMetadata(project,key,fallback=""){
      const row=project?.tasks?.find(task=>String(taskValue(task,key,"")||"").trim());
      return row?String(taskValue(row,key,fallback)||fallback):fallback;
    }

    function projectMetadataRaw(project,key,fallback){
      const row=project?.tasks?.find(task=>
        (task && task[key]!==undefined && task[key]!==null)
        || (task?.data && task.data[key]!==undefined && task.data[key]!==null)
      );
      if(!row)return fallback;
      const value=row[key]!==undefined&&row[key]!==null?row[key]:row.data?.[key];
      return value===undefined||value===null?fallback:value;
    }

    function cloneProjectMetadata(value,fallback=[]){
      try{return JSON.parse(JSON.stringify(value))}
      catch(_error){return JSON.parse(JSON.stringify(fallback))}
    }

    function defaultProjectWorkflowStatuses(){
      return [
        {id:"backlog",name:"Chưa thực hiện",color:"#94a3b8",coreStatus:"chưa thực hiện",order:1},
        {id:"doing",name:"Đang thực hiện",color:"#3b82f6",coreStatus:"đang thực hiện",order:2},
        {id:"late",name:"Cần đôn đốc",color:"#ef4444",coreStatus:"quá hạn",order:3},
        {id:"done",name:"Hoàn thành",color:"#10b981",coreStatus:"hoàn thành",order:4}
      ];
    }

    function normalizeProjectWorkflowStatuses(value){
      const source=Array.isArray(value)&&value.length?value:defaultProjectWorkflowStatuses();
      return source.map((item,index)=>({
        id:String(item?.id||`stage-${index+1}`),
        name:String(item?.name||`Bước ${index+1}`),
        color:/^#[0-9a-f]{6}$/i.test(String(item?.color||""))?String(item.color):"#64748b",
        coreStatus:["chưa thực hiện","đang thực hiện","quá hạn","hoàn thành"].includes(item?.coreStatus)
          ? item.coreStatus
          : index===source.length-1?"hoàn thành":"đang thực hiện",
        order:Number(item?.order||index+1)
      })).sort((a,b)=>a.order-b.order);
    }

    function projectWorkflowStatuses(project){
      const type=projectMetadata(project,"projectStatusType","default");
      if(type!=="custom")return defaultProjectWorkflowStatuses();
      return normalizeProjectWorkflowStatuses(projectMetadataRaw(project,"projectStatuses",[]));
    }

    function setProjectEditTab(tab){
      projectEditTab=["general","members","workflow","sprints"].includes(tab)?tab:"general";
      ["general","members","workflow","sprints"].forEach(key=>{
        const suffix=key.charAt(0).toUpperCase()+key.slice(1);
        document.getElementById(`projectEditTab${suffix}`)?.setAttribute("aria-selected",String(key===projectEditTab));
        const panel=document.getElementById(`projectEditPanel${suffix}`);
        if(panel)panel.hidden=key!==projectEditTab;
      });
    }

    function renderProjectMemberEditor(){
      const editor=document.getElementById("projectMemberEditor");
      if(!editor)return;
      editor.innerHTML=projectEditorMembers.length?projectEditorMembers.map((item,index)=>`
        <div class="pm-member-editor-row">
          <span class="pm-member-avatar">${escapeHtml(String(item.unit||"Đ").charAt(0).toUpperCase())}</span>
          <div><b>${escapeHtml(item.unit||"Chưa xác định đơn vị")}</b><small>Thành viên được suy ra từ nhiệm vụ đã phân công</small></div>
          <select class="field" onchange="updateProjectMemberRole(${index},this.value)">
            <option value="member" ${item.role==="member"?"selected":""}>Thành viên</option>
            <option value="manager" ${item.role==="manager"?"selected":""}>Có thể quản lý</option>
            <option value="administrator" ${item.role==="administrator"?"selected":""}>Quản trị dự án</option>
          </select>
        </div>
      `).join(""):`<div class="pm-editor-empty">Dự án chưa có đơn vị nào được phân công nhiệm vụ.</div>`;
    }

    function updateProjectMemberRole(index,role){
      if(!projectEditorMembers[index])return;
      projectEditorMembers[index].role=["member","manager","administrator"].includes(role)?role:"member";
    }

    function renderProjectStatusEditor(){
      const editor=document.getElementById("projectStatusEditor");
      if(!editor)return;
      const isCustom=document.getElementById("projectEditStatusType")?.value==="custom";
      const statuses=isCustom?projectEditorStatuses:defaultProjectWorkflowStatuses();
      editor.innerHTML=statuses.map((item,index)=>`
        <div class="pm-status-editor-row">
          <span class="pm-status-order">${index+1}</span>
          <input class="pm-status-color" type="color" value="${escapeHtml(item.color)}" ${isCustom?"":"disabled"} aria-label="Màu trạng thái" onchange="updateProjectStatusField(${index},'color',this.value)">
          <input class="field" value="${escapeHtml(item.name)}" ${isCustom?"":"disabled"} aria-label="Tên trạng thái" onchange="updateProjectStatusField(${index},'name',this.value)">
          <select class="field" ${isCustom?"":"disabled"} aria-label="Nhóm số liệu cốt lõi" onchange="updateProjectStatusField(${index},'coreStatus',this.value)">
            <option value="chưa thực hiện" ${item.coreStatus==="chưa thực hiện"?"selected":""}>Chưa thực hiện</option>
            <option value="đang thực hiện" ${item.coreStatus==="đang thực hiện"?"selected":""}>Đang thực hiện</option>
            <option value="quá hạn" ${item.coreStatus==="quá hạn"?"selected":""}>Quá hạn</option>
            <option value="hoàn thành" ${item.coreStatus==="hoàn thành"?"selected":""}>Hoàn thành</option>
          </select>
          ${isCustom?`<button type="button" class="pm-editor-delete" onclick="removeProjectWorkflowStatus(${index})" aria-label="Xóa bước">×</button>`:""}
        </div>
      `).join("");
      const addButton=document.getElementById("projectStatusAddButton");
      if(addButton)addButton.hidden=!isCustom;
    }

    function updateProjectStatusField(index,key,value){
      const item=projectEditorStatuses[index];
      if(!item)return;
      if(key==="color"&&/^#[0-9a-f]{6}$/i.test(value))item.color=value;
      if(key==="name")item.name=String(value||"").trim()||`Bước ${index+1}`;
      if(key==="coreStatus"&&["chưa thực hiện","đang thực hiện","quá hạn","hoàn thành"].includes(value))item.coreStatus=value;
    }

    function addProjectWorkflowStatus(){
      if(projectEditorStatuses.length>=8){
        showModuleToast("Đã đạt giới hạn","Mỗi quy trình nên có tối đa 8 bước để bảng Kanban dễ sử dụng.");
        return;
      }
      projectEditorStatuses.push({
        id:`stage-${Date.now()}`,
        name:`Bước xử lý ${projectEditorStatuses.length+1}`,
        color:"#8b5cf6",
        coreStatus:"đang thực hiện",
        order:projectEditorStatuses.length+1
      });
      renderProjectStatusEditor();
    }

    function removeProjectWorkflowStatus(index){
      if(projectEditorStatuses.length<=2){
        showModuleToast("Không thể xóa","Quy trình cần ít nhất hai bước xử lý.");
        return;
      }
      projectEditorStatuses.splice(index,1);
      projectEditorStatuses.forEach((item,itemIndex)=>item.order=itemIndex+1);
      renderProjectStatusEditor();
    }

    function normalizeProjectSprints(value){
      return (Array.isArray(value)?value:[]).map((item,index)=>({
        id:String(item?.id||`sprint-${index+1}`),
        name:String(item?.name||`Sprint ${index+1}`),
        startDate:dateInputToISO(item?.startDate)||"",
        endDate:dateInputToISO(item?.endDate)||"",
        description:String(item?.description||""),
        status:["planned","active","closed"].includes(item?.status)?item.status:"planned",
        startedAt:item?.startedAt||"",
        endedAt:item?.endedAt||""
      }));
    }

    function renderProjectSprintEditor(){
      const editor=document.getElementById("projectSprintEditor");
      if(!editor)return;
      const isScrum=document.getElementById("projectEditType")?.value==="scrum";
      if(!isScrum){
        editor.innerHTML=`<div class="pm-editor-empty"><b>Sprint chỉ áp dụng cho dự án Scrum.</b><span>Chuyển “Loại dự án” sang Scrum để lập kế hoạch Sprint.</span></div>`;
        return;
      }
      editor.innerHTML=projectEditorSprints.length?projectEditorSprints.map((item,index)=>{
        const statusLabel={planned:"Kế hoạch",active:"Đang chạy",closed:"Đã kết thúc"}[item.status];
        return `<article class="pm-sprint-editor-row is-${item.status}">
          <div class="pm-sprint-editor-head">
            <span class="pm-sprint-status">${statusLabel}</span>
            <input class="field" value="${escapeHtml(item.name)}" aria-label="Tên Sprint" onchange="updateProjectSprintField(${index},'name',this.value)">
            <div class="pm-sprint-actions">
              ${item.status==="planned"?`<button type="button" onclick="setProjectSprintStatus(${index},'active')">Bắt đầu</button>`:""}
              ${item.status==="active"?`<button type="button" onclick="setProjectSprintStatus(${index},'closed')">Kết thúc</button>`:""}
              ${item.status==="planned"?`<button type="button" class="is-delete" onclick="removeProjectSprint(${index})">Xóa</button>`:""}
            </div>
          </div>
          <div class="pm-sprint-editor-grid">
            <label>Bắt đầu<input class="field date-input-vi" inputmode="numeric" placeholder="dd/mm/yyyy" value="${escapeHtml(formatDateInputValue(item.startDate))}" onchange="updateProjectSprintField(${index},'startDate',this.value)"></label>
            <label>Kết thúc<input class="field date-input-vi" inputmode="numeric" placeholder="dd/mm/yyyy" value="${escapeHtml(formatDateInputValue(item.endDate))}" onchange="updateProjectSprintField(${index},'endDate',this.value)"></label>
            <label class="is-wide">Mục tiêu Sprint<input class="field" value="${escapeHtml(item.description)}" placeholder="Kết quả cần đạt trong Sprint" onchange="updateProjectSprintField(${index},'description',this.value)"></label>
          </div>
          <details class="pm-sprint-task-picker">
            <summary><span>Nhiệm vụ trong Sprint</span><b>${projectEditorTaskScope.filter(task=>projectEditorSprintAssignments[String(task.id)]===item.id).length}/${projectEditorTaskScope.length}</b></summary>
            <div>${projectEditorTaskScope.map(task=>`
              <label>
                <input type="checkbox" data-task="${escapeHtml(task.id)}" data-sprint="${escapeHtml(item.id)}" ${projectEditorSprintAssignments[String(task.id)]===item.id?"checked":""} onchange="toggleProjectSprintTask(this.dataset.task,this.dataset.sprint,this.checked)">
                <span><b>${escapeHtml(taskValue(task,"task","")||"Chưa có nội dung")}</b><small>${escapeHtml(taskUnit(task)||"Chưa phân công")} · ${escapeHtml(taskDoc(task)||"Chưa có số văn bản")}</small></span>
              </label>
            `).join("")}</div>
          </details>
        </article>`;
      }).join(""):`<div class="pm-editor-empty"><b>Chưa có Sprint.</b><span>Tạo Sprint đầu tiên để gom nhiệm vụ theo một đợt xử lý có thời hạn.</span></div>`;
    }

    function addProjectSprint(){
      if(document.getElementById("projectEditType")?.value!=="scrum"){
        showModuleToast("Dự án chưa dùng Scrum","Hãy chọn loại dự án Scrum ở tab Thông tin chung.");
        return;
      }
      const start=todayISO();
      const end=new Date(`${start}T00:00:00`);
      end.setDate(end.getDate()+13);
      projectEditorSprints.push({
        id:`sprint-${Date.now()}`,
        name:`Sprint ${projectEditorSprints.length+1}`,
        startDate:start,
        endDate:`${end.getFullYear()}-${String(end.getMonth()+1).padStart(2,"0")}-${String(end.getDate()).padStart(2,"0")}`,
        description:"",
        status:"planned",
        startedAt:"",
        endedAt:""
      });
      renderProjectSprintEditor();
    }

    function updateProjectSprintField(index,key,value){
      const item=projectEditorSprints[index];
      if(!item)return;
      if(["startDate","endDate"].includes(key)){
        item[key]=dateInputToISO(value)||String(value||"").trim();
        return;
      }
      item[key]=String(value||"").trim();
    }

    function setProjectSprintStatus(index,status){
      const item=projectEditorSprints[index];
      if(!item)return;
      if(status==="active"){
        const start=dateInputToISO(item.startDate);
        const end=dateInputToISO(item.endDate);
        if(!start||!end||parseDate(end)<parseDate(start)){
          showModuleToast("Thời gian Sprint chưa hợp lệ","Ngày bắt đầu và kết thúc phải theo dd/mm/yyyy; ngày kết thúc không được trước ngày bắt đầu.");
          return;
        }
        projectEditorSprints.forEach(sprint=>{
          if(sprint.status==="active"){
            sprint.status="closed";
            sprint.endedAt=new Date().toISOString();
          }
        });
        item.status="active";
        item.startedAt=new Date().toISOString();
        item.endedAt="";
      }else if(status==="closed"){
        item.status="closed";
        item.endedAt=new Date().toISOString();
      }
      renderProjectSprintEditor();
    }

    function removeProjectSprint(index){
      const sprint=projectEditorSprints[index];
      if(sprint?.status!=="planned")return;
      Object.keys(projectEditorSprintAssignments).forEach(taskId=>{
        if(projectEditorSprintAssignments[taskId]===sprint.id)delete projectEditorSprintAssignments[taskId];
      });
      projectEditorSprints.splice(index,1);
      renderProjectSprintEditor();
    }

    function toggleProjectSprintTask(taskId,sprintId,checked){
      if(checked)projectEditorSprintAssignments[String(taskId)]=sprintId;
      else if(projectEditorSprintAssignments[String(taskId)]===sprintId)delete projectEditorSprintAssignments[String(taskId)];
      renderProjectSprintEditor();
    }

    function projectFavoriteStorageKey(){
      return `ubkt_project_favorites_${currentProfile?.id||currentProfile?.email||currentUser?.username||"local"}`;
    }

    function favoriteProjectTokens(){
      try{
        const value=JSON.parse(localStorage.getItem(projectFavoriteStorageKey())||"[]");
        return new Set(Array.isArray(value)?value.map(String):[]);
      }catch(_error){
        return new Set();
      }
    }

    function isFavoriteProject(projectKey,kind){
      return favoriteProjectTokens().has(`${kind}:${projectKey}`);
    }

    function toggleProjectFavorite(projectKey,kind){
      const favorites=favoriteProjectTokens();
      const token=`${kind}:${projectKey}`;
      if(favorites.has(token))favorites.delete(token);else favorites.add(token);
      try{localStorage.setItem(projectFavoriteStorageKey(),JSON.stringify([...favorites]))}catch(_error){}
      renderProjectDirectory();
      if(managementRoadmapMode==="epics")renderManagementRoadmap();
    }

    function renderProjectDirectory(){
      const container=document.getElementById("pmProjectDirectory");
      if(!container)return;
      const projects=managementProjects();
      const query=norm(projectManagementSearch);
      const visible=projects.filter(project=>{
        if(!query)return true;
        return norm([project.key,...project.tasks.flatMap(t=>[taskUnit(t),taskDoc(t),taskValue(t,"task","")])].join(" ")).includes(query);
      }).sort((a,b)=>Number(isFavoriteProject(b.key,b.kind))-Number(isFavoriteProject(a.key,a.kind)));
      const doneProjects=projects.filter(project=>project.tasks.every(taskIsDone)).length;
      const riskProjects=projects.filter(project=>project.tasks.some(taskIsLateUnified)).length;
      const doingProjects=projects.length-doneProjects;
      [["pmProjectTotal",projects.length],["pmProjectDone",doneProjects],["pmProjectDoing",doingProjects],["pmProjectRisk",riskProjects]].forEach(([id,value])=>{
        const el=document.getElementById(id);if(el)el.textContent=value;
      });

      container.innerHTML=visible.length?`<div class="pm-project-table">
        <div class="pm-project-head"><span>Dự án / Chương trình</span><span>Đơn vị tham gia</span><span>Nhiệm vụ</span><span>Tiến độ</span><span>Cập nhật</span><span>Thao tác</span></div>
        ${visible.map((project,index)=>{
          const rows=project.tasks;
          const done=rows.filter(taskIsDone).length;
          const late=rows.filter(taskIsLateUnified).length;
          const progress=Math.round(rows.reduce((sum,t)=>sum+taskProgressPercent(t),0)/Math.max(rows.length,1));
          const units=[...new Set(rows.map(taskUnit).filter(Boolean))];
          const initials=project.key.split(/\s+/).filter(Boolean).slice(0,2).map(part=>part.charAt(0)).join("").toUpperCase()||"DA";
          const projectOwner=projectMetadata(project,"projectOwner",units[0]||"");
          const prefix=projectMetadata(project,"projectPrefix","");
          return `<article class="pm-project-row">
            <div class="pm-project-name"><i class="tone-${index%5}">${escapeHtml(initials)}</i><span><b>${escapeHtml(project.key)}</b><small>${project.kind==="epic"?"Epic / chương trình":"Nhóm văn bản"}${late?` · ${late} quá hạn`:""}${prefix?` · ${escapeHtml(prefix)}`:""}</small></span></div>
            <div class="pm-project-members">${units.slice(0,3).map(unit=>`<span title="${escapeHtml(unit)}">${escapeHtml(unit.charAt(0).toUpperCase())}</span>`).join("")}${units.length>3?`<em>+${units.length-3}</em>`:""}<small>${escapeHtml(projectOwner||"Chưa phân công")}</small></div>
            <div class="pm-project-count"><b>${rows.length}</b><small>${done} hoàn thành</small></div>
            <div class="pm-project-progress"><span><i style="width:${progress}%"></i></span><b>${progress}%</b></div>
            <div class="pm-project-updated">${escapeHtml(fmt(projectLastUpdated(rows))||"Chưa cập nhật")}</div>
            <div class="pm-project-actions">
              <button type="button" class="pm-icon-action pm-favorite-action ${isFavoriteProject(project.key,project.kind)?"is-favorite":""}" data-project="${escapeHtml(project.key)}" data-kind="${project.kind}" onclick="toggleProjectFavorite(this.dataset.project,this.dataset.kind)" title="${isFavoriteProject(project.key,project.kind)?"Bỏ yêu thích":"Đánh dấu yêu thích"}" aria-label="${isFavoriteProject(project.key,project.kind)?"Bỏ yêu thích":"Đánh dấu yêu thích"}"><svg viewBox="0 0 24 24"><path d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/></svg></button>
              <button type="button" class="pm-icon-action" data-project="${escapeHtml(project.key)}" data-kind="${project.kind}" onclick="openProjectEditModal(this.dataset.project,this.dataset.kind)" title="Chỉnh sửa dự án" aria-label="Chỉnh sửa dự án"><svg viewBox="0 0 24 24"><path d="M16.862 4.487 18.55 2.8a1.875 1.875 0 1 1 2.652 2.652L10.582 16.073a4.5 4.5 0 0 1-1.897 1.13L6 18l.797-2.685a4.5 4.5 0 0 1 1.13-1.897L16.862 4.487Z"/></svg></button>
              <button type="button" class="pm-row-link" data-project="${escapeHtml(project.key)}" data-kind="${project.kind}" onclick="openManagementProject(this.dataset.project,this.dataset.kind)">Mở</button>
            </div>
          </article>`;
        }).join("")}
      </div>`:`<div class="pm-empty-state"><b>Không tìm thấy dự án phù hợp</b><span>Thử thay đổi từ khóa hoặc tạo nhiệm vụ đầu tiên cho một Epic mới.</span></div>`;
    }

    function openManagementProject(project,kind){
      resetTaskFilters("");
      if(kind==="epic")filters.epic=project;else filters.group=project;
      kanbanSprintScope="active";
      switchPage("tasks");
      setTaskViewMode("board");
    }

    function openProjectEditModal(projectKey,kind){
      if(!isAdminUser()){
        showModuleToast("Không có quyền chỉnh sửa dự án","Tài khoản đơn vị chỉ được cập nhật nhiệm vụ được phân công.");
        return;
      }
      const project=managementProjects().find(item=>item.key===projectKey&&item.kind===kind);
      if(!project){
        showModuleToast("Không tìm thấy dự án","Dữ liệu dự án có thể vừa được cập nhật.");
        return;
      }
      const units=[...new Set(project.tasks.map(taskUnit).filter(Boolean))];
      projectEditOriginalKey.value=project.key;
      projectEditKind.value=project.kind;
      projectEditName.value=project.key;
      projectEditPrefix.value=projectMetadata(project,"projectPrefix","");
      projectEditOwner.value=projectMetadata(project,"projectOwner",units[0]||"");
      projectEditStatus.value=projectMetadata(project,"projectStatus",project.tasks.every(taskIsDone)?"completed":"active");
      projectEditType.value=projectMetadata(project,"projectType","kanban");
      projectEditDescription.value=projectMetadata(project,"projectDescription","");
      projectEditStatusType.value=projectMetadata(project,"projectStatusType","default")==="custom"?"custom":"default";
      const savedMembers=cloneProjectMetadata(projectMetadataRaw(project,"projectMembers",[]),[]);
      projectEditorMembers=units.map(unit=>{
        const saved=savedMembers.find(item=>norm(item?.unit)===norm(unit));
        return {unit,role:["member","manager","administrator"].includes(saved?.role)?saved.role:"member"};
      });
      projectEditorStatuses=normalizeProjectWorkflowStatuses(projectMetadataRaw(project,"projectStatuses",defaultProjectWorkflowStatuses()));
      projectEditorSprints=normalizeProjectSprints(projectMetadataRaw(project,"projectSprints",[]));
      projectEditorTaskScope=[...project.tasks];
      projectEditorSprintAssignments={};
      project.tasks.forEach(task=>{
        const sprintName=String(taskValue(task,"sprint","")||"").trim();
        const sprint=projectEditorSprints.find(item=>norm(item.name)===norm(sprintName));
        if(sprint)projectEditorSprintAssignments[String(task.id)]=sprint.id;
      });
      const done=project.tasks.filter(taskIsDone).length;
      projectEditSummary.innerHTML=`<span><b>${project.tasks.length}</b> nhiệm vụ</span><span><b>${done}</b> hoàn thành</span><span><b>${units.length}</b> đơn vị tham gia</span>`;
      setProjectEditTab("general");
      renderProjectMemberEditor();
      renderProjectStatusEditor();
      renderProjectSprintEditor();
      projectEditModal.classList.add("open");
      lockScroll();
    }

    function closeProjectEditModal(){
      projectEditModal.classList.remove("open");
      unlockScroll();
    }

    async function saveManagementProject(triggerButton){
      if(!isAdminUser())return;
      const oldKey=projectEditOriginalKey.value;
      const kind=projectEditKind.value;
      const name=projectEditName.value.trim();
      if(!name){
        showModuleToast("Thiếu tên dự án","Vui lòng nhập tên dự án hoặc Epic.");
        projectEditName.focus();
        return;
      }
      const matching=tasks.filter(task=>{
        const identity=projectIdentity(task);
        return identity.key===oldKey&&identity.kind===kind;
      });
      if(!matching.length){
        showModuleToast("Không tìm thấy nhiệm vụ","Dự án không còn nhiệm vụ để cập nhật.");
        return;
      }
      const statusType=projectEditStatusType.value==="custom"?"custom":"default";
      const statuses=normalizeProjectWorkflowStatuses(projectEditorStatuses);
      if(statusType==="custom"){
        if(statuses.some(item=>!item.name.trim())){
          showModuleToast("Tên bước xử lý chưa hợp lệ","Mỗi bước trong quy trình cần có tên.");
          setProjectEditTab("workflow");
          return;
        }
        if(!statuses.some(item=>item.coreStatus==="hoàn thành")){
          showModuleToast("Quy trình thiếu bước hoàn thành","Cần ít nhất một bước liên kết với trạng thái “Hoàn thành”.");
          setProjectEditTab("workflow");
          return;
        }
      }
      for(const sprint of projectEditorSprints){
        const start=dateInputToISO(sprint.startDate);
        const end=dateInputToISO(sprint.endDate);
        if((sprint.startDate&&!start)||(sprint.endDate&&!end)||(start&&end&&parseDate(end)<parseDate(start))){
          showModuleToast("Thời gian Sprint chưa hợp lệ",`Kiểm tra Sprint “${sprint.name}” và nhập ngày theo dd/mm/yyyy.`);
          setProjectEditTab("sprints");
          return;
        }
        sprint.startDate=start;
        sprint.endDate=end;
      }
      const updatedTasks=matching.map(original=>{
        const task={...original,activities:[...(Array.isArray(original.activities)?original.activities:[])]};
        task.epic=name;
        task.projectPrefix=projectEditPrefix.value.trim().toUpperCase();
        task.projectOwner=projectEditOwner.value.trim();
        task.projectStatus=projectEditStatus.value;
        task.projectType=projectEditType.value;
        task.projectDescription=projectEditDescription.value.trim();
        task.projectStatusType=statusType;
        task.projectStatuses=cloneProjectMetadata(statuses,defaultProjectWorkflowStatuses());
        task.projectMembers=cloneProjectMetadata(projectEditorMembers,[]);
        task.projectSprints=cloneProjectMetadata(projectEditorSprints,[]);
        const assignedSprint=projectEditorSprints.find(item=>item.id===projectEditorSprintAssignments[String(task.id)]);
        if(assignedSprint)task.sprint=assignedSprint.name;
        else if(projectEditorSprints.some(item=>norm(item.name)===norm(task.sprint)))task.sprint="";
        if(statusType==="custom"&&!statuses.some(item=>item.id===task.projectStageId)){
          const matchingStatus=statuses.find(item=>item.coreStatus===task.status)||statuses[0];
          task.projectStageId=matchingStatus?.id||"";
        }
        task.updatedAt=todayISO();
        recordTaskActivity(task,"project",`Dự án được cập nhật thành “${name}”.`);
        return task;
      });
      const auditItem=createAuditEntry("Chỉnh sửa dự án",updatedTasks[0],`${oldKey} → ${name} · ${updatedTasks.length} nhiệm vụ`);
      const saveResult=await saveRecordsImmediately([
        {table:DB_TABLES.tasks,items:updatedTasks},
        {table:DB_TABLES.audit,items:[auditItem]}
      ],triggerButton,"Đang lưu dự án...");
      if(!saveResult.saved)return;
      const updatedById=new Map(updatedTasks.map(task=>[String(task.id),task]));
      tasks=tasks.map(task=>updatedById.get(String(task.id))||task);
      appendAuditEntry(auditItem);
      persistLocal(false);
      closeProjectEditModal();
      managementRoadmapProject=`epic:${name}`;
      render();
      showModuleToast("Đã lưu dự án",`Đã cập nhật ${updatedTasks.length} nhiệm vụ thuộc “${name}”.`);
    }

    function setManagementRoadmapMode(mode){
      managementRoadmapMode=mode==="epics"?"epics":"timeline";
      renderManagementRoadmap();
    }

    function validTaskDate(value){
      const date=parseDate(value);
      return date&&!Number.isNaN(date.getTime())?date:null;
    }

    function roadmapSchedule(t){
      const end=validTaskDate(taskDeadline(t));
      if(!end)return null;
      const start=validTaskDate(taskValue(t,"date",""))||validTaskDate(taskValue(t,"meet",""))||validTaskDate(taskValue(t,"createdAt",""))||end;
      return {start:start>end?end:start,end};
    }

    function dateDiffAbsolute(a,b){
      return Math.round((a-b)/86400000);
    }

    function renderManagementTimelineLegacy(data){
      const container=document.getElementById("pmManagementTimeline");
      if(!container)return;
      const scheduled=data.map(t=>({task:t,schedule:roadmapSchedule(t)})).filter(item=>item.schedule);
      if(!scheduled.length){
        container.innerHTML=`<div class="pm-empty-state"><b>Chưa đủ dữ liệu để vẽ dòng thời gian</b><span>Hãy bổ sung ngày ban hành và thời hạn trong biểu mẫu nhiệm vụ.</span><button type="button" class="btn btn-primary" onclick="openTaskModal()">Bổ sung nhiệm vụ</button></div>`;
        return;
      }
      const minDate=new Date(Math.min(...scheduled.map(item=>item.schedule.start.getTime())));
      const maxDate=new Date(Math.max(...scheduled.map(item=>item.schedule.end.getTime())));
      const totalDays=Math.max(1,dateDiffAbsolute(maxDate,minDate)+1);
      const monthCursor=new Date(minDate.getFullYear(),minDate.getMonth(),1);
      const monthEnd=new Date(maxDate.getFullYear(),maxDate.getMonth(),1);
      const months=[];
      while(monthCursor<=monthEnd&&months.length<24){
        months.push(new Date(monthCursor));
        monthCursor.setMonth(monthCursor.getMonth()+1);
      }
      const prioritized=[...scheduled].sort((a,b)=>{
        const aRank=taskIsLateUnified(a.task)?0:taskIsDone(a.task)?2:1;
        const bRank=taskIsLateUnified(b.task)?0:taskIsDone(b.task)?2:1;
        return aRank-bRank||a.schedule.end-b.schedule.end;
      }).slice(0,40);
      container.innerHTML=`<div class="pm-gantt-scroll">
        <div class="pm-gantt" style="--month-count:${Math.max(months.length,1)}">
          <div class="pm-gantt-header"><div>Nhiệm vụ / Dự án</div><div class="pm-gantt-months">${months.map(month=>`<span>${month.toLocaleDateString("vi-VN",{month:"2-digit",year:"numeric"})}</span>`).join("")}</div></div>
          ${prioritized.map(({task,schedule})=>{
            const left=Math.max(0,dateDiffAbsolute(schedule.start,minDate)/totalDays*100);
            const duration=Math.max(1,dateDiffAbsolute(schedule.end,schedule.start)+1);
            const width=Math.max(1.4,duration/totalDays*100);
            const tone=taskIsDone(task)?"done":taskIsLateUnified(task)?"late":"doing";
            return `<button type="button" class="pm-gantt-row" data-id="${escapeHtml(task.id)}" onclick="openDetailModal(this.dataset.id)">
              <div class="pm-gantt-task"><span class="is-${tone}"></span><div><b>${escapeHtml(taskValue(task,"task","")||"Chưa có nội dung")}</b><small>${escapeHtml(projectIdentity(task).key)} · ${escapeHtml(taskUnit(task)||"Chưa phân công")}</small></div></div>
              <div class="pm-gantt-track">${months.map(()=>"<i></i>").join("")}<span class="pm-gantt-bar is-${tone}" style="left:${left}%;width:${Math.min(width,100-left)}%" title="${escapeHtml(fmt(schedule.start))} – ${escapeHtml(fmt(schedule.end))}"><b>${taskProgressPercent(task)}%</b></span></div>
            </button>`;
          }).join("")}
        </div>
      </div>
      <div class="pm-gantt-note">Hiển thị ${prioritized.length}/${scheduled.length} nhiệm vụ đã có thời hạn · Ưu tiên nhiệm vụ quá hạn và đang thực hiện.</div>`;
    }

    function renderManagementEpics(data){
      const container=document.getElementById("pmManagementEpics");
      if(!container)return;
      const projects=managementProjects();
      container.innerHTML=`<div class="pm-epic-grid">${projects.map((project,index)=>{
        const rows=project.tasks;
        const done=rows.filter(taskIsDone).length;
        const late=rows.filter(taskIsLateUnified).length;
        const progress=Math.round(rows.reduce((sum,t)=>sum+taskProgressPercent(t),0)/Math.max(rows.length,1));
        const sprints=[...new Set(rows.map(t=>String(taskValue(t,"sprint","")||"").trim()).filter(Boolean))];
        return `<article class="pm-epic-card">
          <header><i class="tone-${index%5}">E</i><span><small>${project.kind==="epic"?"EPIC":"NHÓM CÔNG VIỆC"}</small><b>${escapeHtml(project.key)}</b></span><button type="button" data-project="${escapeHtml(project.key)}" data-kind="${project.kind}" onclick="openManagementProject(this.dataset.project,this.dataset.kind)">Mở</button></header>
          <div class="pm-epic-progress"><span><i style="width:${progress}%"></i></span><b>${progress}%</b></div>
          <div class="pm-epic-stats"><span><b>${rows.length}</b> nhiệm vụ</span><span><b>${done}</b> hoàn thành</span><span class="${late?"is-risk":""}"><b>${late}</b> quá hạn</span></div>
          <div class="pm-epic-sprints">${sprints.length?sprints.slice(0,4).map(s=>`<em>${escapeHtml(s)}</em>`).join(""):"<em>Chưa gán Sprint</em>"}</div>
          <div class="pm-epic-tasks">${rows.filter(t=>!taskIsDone(t)).slice(0,3).map(t=>`<button type="button" data-id="${escapeHtml(t.id)}" onclick="openDetailModal(this.dataset.id)"><span class="is-${kanbanStatusKey(t)}"></span><b>${escapeHtml(taskValue(t,"task","")||"Chưa có nội dung")}</b><small>${taskProgressPercent(t)}%</small></button>`).join("")||"<p>Tất cả nhiệm vụ đã hoàn thành.</p>"}</div>
        </article>`;
      }).join("")}</div>`;
    }

    function setManagementRoadmapScale(scale){
      managementRoadmapScale=["day","week","month"].includes(scale)?scale:"week";
      renderManagementRoadmap();
    }

    function setManagementRoadmapProject(project){
      managementRoadmapProject=project||"";
      renderManagementRoadmap();
    }

    function roadmapProjectToken(project){
      return `${project.kind}:${project.key}`;
    }

    function toggleRoadmapProject(projectKey,kind){
      const token=`${kind}:${projectKey}`;
      if(roadmapExpandedProjects.has(token))roadmapExpandedProjects.delete(token);
      else roadmapExpandedProjects.add(token);
      renderManagementRoadmap();
    }

    function roadmapSegments(minDate,maxDate,scale){
      const items=[];
      const cursor=new Date(minDate);
      if(scale==="month")cursor.setDate(1);
      if(scale==="week")cursor.setDate(cursor.getDate()-((cursor.getDay()+6)%7));
      while(cursor<=maxDate&&items.length<240){
        const start=new Date(cursor);
        if(scale==="day"){
          items.push({start,label:start.toLocaleDateString("vi-VN",{day:"2-digit",month:"2-digit"})});
          cursor.setDate(cursor.getDate()+1);
        }else if(scale==="week"){
          const end=new Date(start);end.setDate(end.getDate()+6);
          items.push({start,label:`${start.toLocaleDateString("vi-VN",{day:"2-digit",month:"2-digit"})}`});
          cursor.setDate(cursor.getDate()+7);
        }else{
          items.push({start,label:start.toLocaleDateString("vi-VN",{month:"2-digit",year:"numeric"})});
          cursor.setMonth(cursor.getMonth()+1);
        }
      }
      return items;
    }

    function roadmapBar(schedule,minDate,totalDays){
      if(!schedule)return "";
      const left=Math.max(0,dateDiffAbsolute(schedule.start,minDate)/totalDays*100);
      const duration=Math.max(1,dateDiffAbsolute(schedule.end,schedule.start)+1);
      const width=Math.max(0.8,duration/totalDays*100);
      return {left,width:Math.min(width,100-left)};
    }

    function roadmapDateLabel(date){
      return date instanceof Date&&!Number.isNaN(date.getTime())?date.toLocaleDateString("vi-VN"):"—";
    }

    function renderManagementTimeline(projects){
      const container=document.getElementById("pmManagementTimeline");
      if(!container)return;
      const scheduled=projects.flatMap(project=>project.tasks.map(task=>({task,schedule:roadmapSchedule(task)}))).filter(item=>item.schedule);
      if(!scheduled.length){
        container.innerHTML=`<div class="pm-empty-state"><b>Chưa đủ dữ liệu để vẽ Roadmap</b><span>Hãy bổ sung ngày ban hành và thời hạn trong biểu mẫu nhiệm vụ.</span><button type="button" class="btn btn-primary" onclick="openTaskModal()">Bổ sung nhiệm vụ</button></div>`;
        return;
      }
      let minDate=new Date(Math.min(...scheduled.map(item=>item.schedule.start.getTime())));
      let maxDate=new Date(Math.max(...scheduled.map(item=>item.schedule.end.getTime())));
      if(dateDiffAbsolute(maxDate,minDate)<30){
        minDate=new Date(minDate);minDate.setDate(minDate.getDate()-7);
        maxDate=new Date(maxDate);maxDate.setDate(maxDate.getDate()+14);
      }
      const totalDays=Math.max(1,dateDiffAbsolute(maxDate,minDate)+1);
      const segments=roadmapSegments(minDate,maxDate,managementRoadmapScale);
      const cellWidth=managementRoadmapScale==="day"?38:managementRoadmapScale==="week"?86:112;
      const timelineWidth=Math.max(620,segments.length*cellWidth);
      const timelineCells=()=>segments.map(segment=>`<i><span>${escapeHtml(segment.label)}</span></i>`).join("");

      const rows=projects.map((project,index)=>{
        const token=roadmapProjectToken(project);
        const expanded=roadmapExpandedProjects.has(token);
        const projectSchedules=project.tasks.map(roadmapSchedule).filter(Boolean);
        const projectSchedule=projectSchedules.length?{
          start:new Date(Math.min(...projectSchedules.map(item=>item.start.getTime()))),
          end:new Date(Math.max(...projectSchedules.map(item=>item.end.getTime())))
        }:null;
        const progress=Math.round(project.tasks.reduce((sum,task)=>sum+taskProgressPercent(task),0)/Math.max(project.tasks.length,1));
        const projectBar=roadmapBar(projectSchedule,minDate,totalDays);
        const projectTone=project.tasks.every(taskIsDone)?"done":project.tasks.some(taskIsLateUnified)?"late":"doing";
        const projectRow=`<div class="pm-gantt-v2-row is-project">
          <div class="pm-gantt-resource">
            <button type="button" class="pm-gantt-expand" data-project="${escapeHtml(project.key)}" data-kind="${project.kind}" onclick="toggleRoadmapProject(this.dataset.project,this.dataset.kind)" aria-label="${expanded?"Thu gọn":"Mở rộng"} dự án">${expanded?"⌄":"›"}</button>
            <i class="tone-${index%5}">E</i>
            <button type="button" class="pm-gantt-project-name" data-project="${escapeHtml(project.key)}" data-kind="${project.kind}" onclick="toggleRoadmapProject(this.dataset.project,this.dataset.kind)"><b>${escapeHtml(project.key)}</b><small>${project.tasks.length} nhiệm vụ</small></button>
            <button type="button" class="pm-icon-action" data-project="${escapeHtml(project.key)}" data-kind="${project.kind}" onclick="openProjectEditModal(this.dataset.project,this.dataset.kind)" title="Chỉnh sửa dự án" aria-label="Chỉnh sửa dự án"><svg viewBox="0 0 24 24"><path d="M16.862 4.487 18.55 2.8a1.875 1.875 0 1 1 2.652 2.652L10.582 16.073a4.5 4.5 0 0 1-1.897 1.13L6 18l.797-2.685a4.5 4.5 0 0 1 1.13-1.897L16.862 4.487Z"/></svg></button>
          </div>
          <b class="pm-gantt-percent">${progress}%</b>
          <time>${projectSchedule?roadmapDateLabel(projectSchedule.start):"—"}</time>
          <time>${projectSchedule?roadmapDateLabel(projectSchedule.end):"—"}</time>
          <div class="pm-gantt-v2-track">${timelineCells()}${projectBar?`<span class="pm-gantt-v2-bar is-${projectTone}" style="left:${projectBar.left}%;width:${projectBar.width}%"><b>${escapeHtml(project.key)}</b></span>`:""}</div>
        </div>`;
        const taskRows=expanded?project.tasks
          .slice()
          .sort((a,b)=>(roadmapSchedule(a)?.start||new Date(8640000000000000))-(roadmapSchedule(b)?.start||new Date(8640000000000000)))
          .map(task=>{
            const schedule=roadmapSchedule(task);
            const bar=roadmapBar(schedule,minDate,totalDays);
            const tone=taskIsDone(task)?"done":taskIsLateUnified(task)?"late":"doing";
            return `<button type="button" class="pm-gantt-v2-row is-task" data-id="${escapeHtml(task.id)}" onclick="openDetailModal(this.dataset.id)">
              <div class="pm-gantt-resource"><span class="pm-gantt-task-dot is-${tone}"></span><span><b>${escapeHtml(taskValue(task,"task","")||"Chưa có nội dung")}</b><small>${escapeHtml(taskUnit(task)||"Chưa phân công")}</small></span></div>
              <b class="pm-gantt-percent">${taskProgressPercent(task)}%</b>
              <time>${schedule?roadmapDateLabel(schedule.start):"—"}</time>
              <time>${schedule?roadmapDateLabel(schedule.end):"—"}</time>
              <div class="pm-gantt-v2-track">${timelineCells()}${bar?`<span class="pm-gantt-v2-bar is-${tone}" style="left:${bar.left}%;width:${bar.width}%"><b>${taskProgressPercent(task)}%</b></span>`:""}</div>
            </button>`;
          }).join(""):"";
        return projectRow+taskRows;
      }).join("");
      container.innerHTML=`<div class="pm-gantt-v2-scroll">
        <div class="pm-gantt-v2" style="--pm-timeline-width:${timelineWidth}px">
          <div class="pm-gantt-v2-head"><span>Nguồn lực / Công việc</span><span>%</span><span>Bắt đầu</span><span>Kết thúc</span><div>${segments.map(segment=>`<span>${escapeHtml(segment.label)}</span>`).join("")}</div></div>
          ${rows}
        </div>
      </div><div class="pm-gantt-note">Hiển thị ${projects.length} dự án và ${projects.reduce((sum,item)=>sum+item.tasks.length,0)} nhiệm vụ · Ngày hiển thị theo định dạng ngày/tháng/năm.</div>`;
      const scroller=container.querySelector(".pm-gantt-v2-scroll");
      if(scroller)scroller.scrollLeft=0;
    }

    function renderManagementRoadmap(){
      const allProjects=managementProjects();
      const selector=document.getElementById("pmRoadmapProjectFilter");
      if(selector){
        const current=managementRoadmapProject;
        selector.innerHTML=`<option value="">Tất cả dự án</option>${allProjects.map(project=>`<option value="${escapeHtml(roadmapProjectToken(project))}">${escapeHtml(project.key)}</option>`).join("")}`;
        selector.value=current;
      }
      const query=norm(managementRoadmapSearch);
      const projects=allProjects.map(project=>({
        ...project,
        tasks:project.tasks.filter(task=>!query||norm([taskValue(task,"task",""),taskDoc(task),taskUnit(task)].join(" ")).includes(query))
      })).filter(project=>{
        if(managementRoadmapProject&&roadmapProjectToken(project)!==managementRoadmapProject&&project.key!==managementRoadmapProject)return false;
        return project.tasks.length>0;
      });
      const data=projects.flatMap(project=>project.tasks);
      const scheduled=data.filter(task=>roadmapSchedule(task)).length;
      const average=Math.round(data.reduce((sum,task)=>sum+taskProgressPercent(task),0)/Math.max(data.length,1));
      [["pmRoadmapEpics",projects.length],["pmRoadmapScheduled",scheduled],["pmRoadmapUnscheduled",data.length-scheduled],["pmRoadmapAverage",`${average}%`]].forEach(([id,value])=>{
        const el=document.getElementById(id);if(el)el.textContent=value;
      });
      ["day","week","month"].forEach(scale=>document.getElementById(`pmRoadmap${scale.charAt(0).toUpperCase()+scale.slice(1)}Btn`)?.setAttribute("aria-pressed",String(managementRoadmapScale===scale)));
      renderManagementTimeline(projects);
    }

    function setQuick(q){
  resetTaskFilters("");

  if(q==="all"){
    filters.quick="";
  }else if(q==="processing"){
    filters.quick="processing";
    filters.status="processing";
  }else if(q==="done"){
    filters.quick="done";
    filters.status="done";
  }else if(q==="late"){
    filters.quick="late";
    filters.status="late";
  }else if(q==="soon7"){
    filters.quick="soon7";
    filters.status="soon7";
    filters.deadline="soon7";
  }else if(q==="tenure"){
    filters.quick="tenure";
  }else if(q==="noDeadline"){
    filters.deadline="noDeadline";
  }else{
    filters.quick=q || "";
  }

  render();

  const isTaskCenter=!document.getElementById("page-tasks")?.classList.contains("hidden");
  if(isTaskCenter){
    document.getElementById(activeTaskViewElementId())?.scrollIntoView({behavior:"smooth",block:"start"});
  }else{
    showPendingResults();
  }
    }
    function resetFilters(){resetTaskFilters("");render()}
    function togglePendingDetails(forceOpen){
      const card=document.getElementById("pendingTableCard");
      const button=document.getElementById("pendingDetailsToggle");
      if(!card||!button)return;
      const shouldOpen=typeof forceOpen==="boolean"
        ? forceOpen
        : card.classList.contains("ubkt-collapsed");
      card.classList.toggle("ubkt-collapsed",!shouldOpen);
      button.setAttribute("aria-expanded",String(shouldOpen));
      button.textContent=shouldOpen?"Thu gọn":"Mở rộng";
    }
    function toggleAdvanced(){advanced.classList.toggle("open")}

    function createAuditEntry(action, task, details=""){
      return {
        id:Date.now()+Math.random(),
        time:new Date().toISOString(),
        action,
        doc:task?.doc || task?.docFull || "",
        unit:task?.unit || "",
        task:(task?.task || "").slice(0,180),
        details
      };
    }

    function appendAuditEntry(item){
      pendingAuditIds.add(String(item.id));
      auditLogs.unshift(item);
      auditLogs=auditLogs.slice(0,250);
      return item;
    }

    function addAudit(action, task, details=""){
      const item=appendAuditEntry(createAuditEntry(action,task,details));
      persistLocal();
      return item;
    }

    function openEditTask(id){
      if(!isAdminUser()){
        openDetailModal(id);
        return;
      }
      const t=tasks.find(x=>String(x.id)===String(id));
      if(!t){
        alert("Không tìm thấy nhiệm vụ.");
        return;
      }
      editingTaskId=t.id;
      duplicateConfirmed=true;
      document.getElementById("taskModalTitle").textContent="Chỉnh sửa thông tin giao việc";
      document.getElementById("taskModalDesc").textContent="Điều chỉnh số văn bản, nội dung kết luận, đơn vị thực hiện hoặc thời hạn.";
      inGroup.value=t.group || "Thông báo kết luận";
      inType.value=t.type || "thông báo kết luận";
      inDoc.value=t.doc || "";
      writeDateInput(inDate,t.date || "");
      writeDateInput(inMeet,t.meet || "");
      inSummary.value=t.summary || "";
      inOrder.value=t.order || 1;
      inStatus.value=t.status || "đang thực hiện";
      if(typeof inPriority!=="undefined") inPriority.value=t.priority || "Trung bình";
      if(typeof inProgress!=="undefined"){
        inProgress.value=String(taskProgressPercent(t));
        if(typeof inProgressValue!=="undefined")inProgressValue.textContent=`${inProgress.value}%`;
      }
      if(typeof inHorizon!=="undefined") inHorizon.value=t.horizon || "ngắn hạn";
      if(typeof inSourceResolution!=="undefined") inSourceResolution.value=t.sourceResolution || "";
      inConclusion.value=t.conclusion || "";
      inTask.value=t.task || "";
      inUnit.value=canonicalUnitValue(t.unit);
      inCoUnit.value=canonicalUnitValue(t.coUnit);
      inOwner.value=t.owner || "";
      writeDateInput(inDeadline,t.deadline || "");
      if(typeof inEpic!=="undefined") inEpic.value=t.epic || "";
      if(typeof inSprint!=="undefined") inSprint.value=t.sprint || "";
      if(typeof inEstimateHours!=="undefined") inEstimateHours.value=Number(t.estimateHours||0)||"";
      inResult.value=t.result || "";
      inNote.value=t.note || "";
      dupWarning.classList.add("hidden");
      taskModal.classList.add("open");
      setTaskFormStep(1);
      lockScroll();
    }

    function deleteTask(id){
      if(!isAdminUser()){
        showModuleToast("Không có quyền xóa","Tài khoản đơn vị chỉ được gửi cập nhật tiến độ để Admin phê duyệt.");
        return;
      }
      const idx=tasks.findIndex(x=>String(x.id)===String(id));
      if(idx<0) return;
      const t=tasks[idx];
      const ok=confirm(`Bạn có chắc muốn xóa nhiệm vụ này không?\n\n${t.doc || t.docFull || ""}\n${(t.task || "").slice(0,180)}`);
      if(!ok) return;
      tasks.splice(idx,1);
      addAudit("Xóa nhiệm vụ", t, "Đã xóa khỏi danh sách theo dõi");
      persistLocal();
      deleteFromDatabase(DB_TABLES.tasks, t.id);
      render();
    }
function openTaskIntakeChooser(){
  if(!canCreateTasks()){
    denyTaskCreation();
    return;
  }
  const modal=document.getElementById("taskIntakeChooserModal");
  if(!modal){
    openTaskModal();
    return;
  }
  modal.classList.add("open");
  lockScroll();
}

function closeTaskIntakeChooser(){
  const modal=document.getElementById("taskIntakeChooserModal");
  if(modal) modal.classList.remove("open");
  unlockScroll();
}

function chooseSingleTaskInput(){
  closeTaskIntakeChooser();
  setTimeout(()=>openTaskModal(),80);
}

function chooseBulkTaskInput(){
  closeTaskIntakeChooser();
  setTimeout(()=>openBulkTaskModal(),80);
}

let bulkTaskRows = [];

function emptyBulkTaskRow(){
  return {
    group: "Thông báo kết luận",
    doc: "",
    conclusion: "",
    unit: "",
    deadline: "",
    status: "chưa thực hiện"
  };
}

function openBulkTaskModal(){
  if(!canCreateTasks()){denyTaskCreation();return;}
  const modal = document.getElementById("bulkTaskModal");
  if(!modal){
    alert("Chưa tìm thấy giao diện nhập hàng loạt. Kiểm tra lại Bước 1.");
    return;
  }

  bulkTaskRows = [
    emptyBulkTaskRow(),
    emptyBulkTaskRow(),
    emptyBulkTaskRow()
  ];

  renderBulkTaskRows();
  showBulkTaskAlert("", "");
  modal.classList.add("open");
  lockScroll();
}

function closeBulkTaskModal(){
  const modal = document.getElementById("bulkTaskModal");
  if(modal) modal.classList.remove("open");
  unlockScroll();
}

function bulkTaskOptions(value){
  const options = [
    "Thông báo kết luận",
    "Công văn chỉ đạo",
    "Nghị quyết",
    "Chương trình làm việc",
    "Kết luận kiểm tra",
    "Kết luận thanh tra",
    "Văn bản khác"
  ];

  return options.map(x=>`
    <option value="${escapeHtml(x)}" ${x===value ? "selected" : ""}>${escapeHtml(x)}</option>
  `).join("");
}

function bulkStatusOptions(value){
  const options = [
    "đang thực hiện",
    "hoàn thành",
    "quá hạn",
    "chưa thực hiện"
  ];

  return options.map(x=>`
    <option value="${escapeHtml(x)}" ${x===value ? "selected" : ""}>${escapeHtml(x)}</option>
  `).join("");
}

function bulkUnitOptions(value,blankLabel){
  return organizationUnitOptions(value,blankLabel);
}

function renderBulkTaskRows(){
  const body = document.getElementById("bulkTaskTableBody");
  if(!body) return;

  body.innerHTML = bulkTaskRows.map((r,i)=>`
    <tr class="border-t border-slate-100 hover:bg-blue-50/30">
      <td class="p-2 text-center font-bold text-slate-500">${i+1}</td>
      <td class="p-2">
        <input class="field" value="${escapeHtml(r.doc)}" onchange="updateBulkTaskCell(${i}, 'doc', this.value)" placeholder="VD: 89-TB/VPĐU">
      </td>
      <td class="p-2">
        <textarea class="field" rows="4" onchange="updateBulkTaskCell(${i}, 'conclusion', this.value)" placeholder="Nội dung kết luận hoặc yêu cầu cần thực hiện">${escapeHtml(r.conclusion||r.task||r.summary)}</textarea>
      </td>
      <td class="p-2">
        <select class="field" onchange="updateBulkTaskCell(${i}, 'unit', this.value)">
          ${bulkUnitOptions(r.unit,"Chọn đơn vị thực hiện")}
        </select>
      </td>
      <td class="p-2">
        <input class="field date-input-vi" type="text" inputmode="numeric" maxlength="10" placeholder="dd/mm/yyyy" autocomplete="off" value="${escapeHtml(formatDateInputValue(r.deadline))}" onchange="updateBulkTaskCell(${i}, 'deadline', dateInputToISO(this.value));this.value=formatDateInputValue(this.value)">
      </td>
      <td class="p-2 text-center">
        <button onclick="removeBulkTaskRow(${i})" class="icon-btn icon-delete" title="Xóa dòng">✕</button>
      </td>
    </tr>
  `).join("");
}

function updateBulkTaskCell(index, key, value){
  if(!bulkTaskRows[index]) return;
  bulkTaskRows[index][key] = value;
}

function addBulkTaskRow(){
  bulkTaskRows.push(emptyBulkTaskRow());
  renderBulkTaskRows();
}

function removeBulkTaskRow(index){
  bulkTaskRows.splice(index,1);
  if(!bulkTaskRows.length) bulkTaskRows.push(emptyBulkTaskRow());
  renderBulkTaskRows();
  validateBulkTasks(false);
}

function showBulkTaskAlert(type, html){
  const el = document.getElementById("bulkTaskAlert");
  if(!el) return;

  if(!html){
    el.className = "hidden rounded-2xl border border-slate-200 p-3 mb-4 text-sm";
    el.innerHTML = "";
    return;
  }

  const colorClass =
    type === "error"
      ? "bg-red-50 border-red-200 text-red-700"
      : type === "success"
        ? "bg-green-50 border-green-200 text-green-700"
        : "bg-yellow-50 border-yellow-200 text-yellow-800";

  el.className = `rounded-2xl border p-3 mb-4 text-sm ${colorClass}`;
  el.innerHTML = html;
}

function normalizeBulkDate(value){
  const v = String(value || "").trim();
  if(!v) return "";

  // Chuẩn lưu nội bộ/API: yyyy-mm-dd
  if(/^\d{4}-\d{2}-\d{2}$/.test(v)) return v;

  // Dạng dd/mm/yyyy
  const m = v.match(/^(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{4})$/);
  if(m){
    const d = m[1].padStart(2,"0");
    const mo = m[2].padStart(2,"0");
    return `${m[3]}-${mo}-${d}`;
  }

  return v;
}

function getValidBulkRows(){
  return bulkTaskRows
    .map((r,idx)=>({
      ...r,
      _row: idx + 1,
      doc: String(r.doc || "").trim(),
      conclusion: String(r.conclusion || r.task || r.summary || "").trim(),
      unit: canonicalUnitValue(r.unit),
      deadline: normalizeBulkDate(r.deadline),
      status: "chưa thực hiện"
    }))
    .filter(r=>{
      return r.doc || r.conclusion || r.unit || r.deadline;
    });
}

function validateBulkTasks(showSuccess=true){
  const rows = getValidBulkRows();
  const errors = [];
  const warnings = [];

  rows.forEach(r=>{
    if(!r.doc) errors.push(`Dòng ${r._row}: thiếu số văn bản.`);
    if(!r.conclusion) errors.push(`Dòng ${r._row}: thiếu nội dung kết luận.`);
    if(!r.unit) errors.push(`Dòng ${r._row}: chưa chọn đơn vị thực hiện trong danh mục.`);

    const existed = tasks.some(t=>
      norm(taskDoc(t)) === norm(r.doc) &&
      norm(taskValue(t,"conclusion","")||taskValue(t,"task","")) === norm(r.conclusion)
    );

    if(existed){
      warnings.push(`Dòng ${r._row}: có khả năng trùng nhiệm vụ đã tồn tại.`);
    }
  });

  if(!rows.length){
    showBulkTaskAlert("error", "Chưa có dòng dữ liệu nào để kiểm tra.");
    return false;
  }

  if(errors.length){
    showBulkTaskAlert("error", `<b>Cần bổ sung trước khi lưu:</b><br>${errors.map(escapeHtml).join("<br>")}`);
    return false;
  }

  if(warnings.length){
    showBulkTaskAlert("warning", `<b>Cảnh báo:</b><br>${warnings.map(escapeHtml).join("<br>")}`);
    return true;
  }

  if(showSuccess){
    showBulkTaskAlert("success", `Dữ liệu hợp lệ. Có thể lưu ${rows.length} nhiệm vụ.`);
  }

  return true;
}

async function pasteBulkTaskFromClipboard(){
  try{
    const text = await navigator.clipboard.readText();

    if(!text.trim()){
      showBulkTaskAlert("error", "Clipboard đang trống. Hãy copy dữ liệu từ Excel trước.");
      return;
    }

    parseBulkTaskPaste(text);
  }catch(e){
    showBulkTaskAlert(
      "warning",
      "Trình duyệt không cho đọc clipboard tự động. Hãy bấm vào bảng, dùng Ctrl+V chưa hỗ trợ ở gói này; hoặc nhập thủ công từng dòng."
    );
  }
}

function parseBulkTaskPaste(text){
  const lines = String(text || "")
    .split(/\r?\n/)
    .map(x=>x.trim())
    .filter(Boolean);

  const parsed = lines.map(line=>{
    const cols = line.split("\t");

    return {
      group: "Thông báo kết luận",
      doc: cols[0] || "",
      conclusion: cols[1] || "",
      unit: cols[2] || "",
      deadline: normalizeBulkDate(cols[3] || ""),
      status: "chưa thực hiện"
    };
  });

  bulkTaskRows = parsed.length ? parsed : [emptyBulkTaskRow()];
  renderBulkTaskRows();
  validateBulkTasks(false);
}

async function saveBulkTasks(triggerButton){
  if(!canCreateTasks()){denyTaskCreation();return;}
  if(!validateBulkTasks(false)) return;

  const rows = getValidBulkRows();
  const now = todayISO();

  const newItems = rows.map((r,idx)=>({
    id: Date.now() + idx + Math.random(),
    group: r.group || "Thông báo kết luận",
    type: norm(r.group || "thông báo kết luận"),
    doc: r.doc,
    date: "",
    meet: "",
    summary: r.conclusion.slice(0,500),
    order: tasks.length + idx + 1,
    conclusion: r.conclusion,
    task: r.conclusion,
    unit: r.unit,
    coUnit: "",
    owner: "",
    deadline: r.deadline,
    status: "chưa thực hiện",
    result: "",
    note: "",
    horizon: "ngắn hạn",
    sourceResolution: "Nhập hàng loạt",
    sourceTable: "Nhập hàng loạt",
    createdAt: now,
    updatedAt: now,
    is_deleted: false
  }));

  const auditItems=newItems.map(item=>createAuditEntry("Nhập hàng loạt nhiệm vụ",item,"Thêm từ bảng nhập hàng loạt"));
  if(!(await verifyTaskCreatePermission()))return;
  const saveResult=await saveRecordsImmediately([
    {table:DB_TABLES.tasks,items:newItems},
    {table:DB_TABLES.audit,items:auditItems}
  ],triggerButton,`Đang lưu ${newItems.length} nhiệm vụ...`);
  if(!saveResult.saved)return;

  [...newItems].reverse().forEach(item=>{
    tasks.unshift(item);
  });
  [...auditItems].reverse().forEach(appendAuditEntry);

  persistLocal(false);
  render();
  closeBulkTaskModal();
  showModuleToast("Đã lưu danh sách nhiệm vụ",`${newItems.length} nhiệm vụ đã được đồng bộ vào hệ thống.`);
}
    let taskWizardStep=1;

    function setTaskFormStep(step){
      taskWizardStep=Math.max(1,Math.min(3,Number(step)||1));
      document.querySelectorAll("[data-task-step]").forEach(panel=>{
        const active=Number(panel.dataset.taskStep)===taskWizardStep;
        panel.hidden=!active;
        panel.classList.toggle("is-active",active);
      });
      document.querySelectorAll(".antd-task-step").forEach((button,index)=>{
        const active=index+1===taskWizardStep;
        const complete=index+1<taskWizardStep;
        button.classList.toggle("is-active",active);
        button.classList.toggle("is-complete",complete);
        if(active)button.setAttribute("aria-current","step");else button.removeAttribute("aria-current");
      });
      const back=document.getElementById("taskWizardBack");
      const next=document.getElementById("taskWizardNext");
      const save=document.getElementById("taskWizardSaveActions");
      if(back)back.hidden=taskWizardStep===1;
      if(next)next.hidden=taskWizardStep===3;
      if(save)save.hidden=taskWizardStep!==3;
      if(taskWizardStep===3)updateTaskWizardReview();
      document.querySelector("#taskModal .modal-card")?.scrollTo?.({top:0,behavior:"smooth"});
    }

    function validateTaskWizardStep(step){
      const messages=[];
      if(step===1){
        if(!inGroup.value)messages.push("Vui lòng chọn nhóm văn bản.");
        if(!inDoc.value.trim())messages.push("Vui lòng nhập số, ký hiệu văn bản.");
        if(!ensureValidDateInputs(inDate,inMeet))return false;
      }
      if(step===2){
        if(!inTask.value.trim())messages.push("Vui lòng nhập nhiệm vụ cụ thể.");
        if(!canonicalUnitValue(inUnit.value))messages.push("Vui lòng chọn đơn vị chủ trì trong danh mục.");
        if(!ensureValidDateInputs(inDeadline))return false;
      }
      if(messages.length){alert(messages.join("\n"));return false}
      return true;
    }

    function nextTaskFormStep(){
      if(!validateTaskWizardStep(taskWizardStep))return;
      setTaskFormStep(taskWizardStep+1);
    }

    function previousTaskFormStep(){setTaskFormStep(taskWizardStep-1)}

    function updateTaskWizardReview(){
      const review=document.getElementById("taskWizardReview");
      if(!review)return;
      const progress=Number(document.getElementById("inProgress")?.value||0);
      review.innerHTML=`
        <div><span>Văn bản</span><b>${escapeHtml(inDoc.value.trim()||"Chưa nhập số văn bản")}</b><small>${escapeHtml(inGroup.value||"")}</small></div>
        <div><span>Nhiệm vụ</span><b>${escapeHtml(inTask.value.trim()||"Chưa nhập nội dung nhiệm vụ")}</b><small>${escapeHtml(inUnit.value.trim()||"Chưa phân công")}</small></div>
        <div><span>Kiểm soát</span><b>${escapeHtml(inStatus.value)} · ${progress}%</b><small>Hạn ${escapeHtml(formatDateInputValue(inDeadline.value)||"chưa xác định")}</small></div>`;
    }

    function openTaskModal(){if(!canCreateTasks())return denyTaskCreation();editingTaskId=null;duplicateConfirmed=false;document.getElementById("taskModalTitle").textContent="Tạo nhiệm vụ mới";document.getElementById("taskModalDesc").textContent="Nhập nội dung giao việc theo đúng cấu trúc của Bảng nhiệm vụ.";clearTaskForm();dupWarning.classList.add("hidden");taskModal.classList.add("open");setTaskFormStep(1);lockScroll();setTimeout(()=>inDoc?.focus(),80);return true;}
    function closeTaskModal(){taskModal.classList.remove("open");unlockScroll()}
    function clearTaskForm(){
      ["inDoc","inDate","inMeet","inSummary","inConclusion","inTask","inUnit","inCoUnit","inOwner","inDeadline","inResult","inNote","inSourceResolution","inEpic","inSprint","inEstimateHours"].forEach(id=>{const el=document.getElementById(id);if(el)el.value=""});
      inGroup.value="Thông báo kết luận";inType.value="thông báo kết luận";
      inOrder.value="1";inStatus.value="chưa thực hiện";inHorizon.value="ngắn hạn";
      if(typeof inPriority!=="undefined")inPriority.value="Trung bình";
      if(typeof inProgress!=="undefined")inProgress.value="0";
      if(typeof inProgressValue!=="undefined")inProgressValue.textContent="0%";
      duplicateConfirmed=false;dupWarning.classList.add("hidden");setTaskFormStep(1);updateTaskWizardReview();
    }

    function formData(){
      const conclusion=inConclusion.value.trim();
      return {id:Date.now(),group:inGroup.value,type:inType.value,doc:inDoc.value.trim(),date:readDateInput(inDate),meet:readDateInput(inMeet),summary:inSummary.value.trim()||conclusion.slice(0,500),order:Number(inOrder.value||1),conclusion,task:inTask.value.trim()||conclusion,unit:canonicalUnitValue(inUnit.value),coUnit:canonicalUnitValue(inCoUnit.value),owner:inOwner.value.trim(),deadline:readDateInput(inDeadline),status:inStatus.value,progress:Number(inProgress.value||0),priority:inPriority.value,result:inResult.value.trim(),note:inNote.value.trim(),horizon:inHorizon.value,sourceResolution:inSourceResolution.value.trim(),epic:inEpic.value.trim(),sprint:inSprint.value.trim(),estimateHours:Math.max(0,Number(inEstimateHours.value||0))};
    }

    function validateTask(t){
      const errs=[];
      if(!t.group)errs.push("Chưa nhập nhóm văn bản.");
      if(!t.doc)errs.push("Chưa nhập số văn bản.");
      if(!t.conclusion)errs.push("Chưa nhập nội dung kết luận.");
      if(!t.unit)errs.push("Chưa chọn đơn vị thực hiện trong danh mục.");
      if(t.date&&t.deadline&&parseDate(t.deadline)<parseDate(t.date))errs.push("Thời hạn không được nhỏ hơn ngày ban hành.");
      return errs;
    }

    /* Quyền thêm nhiệm vụ: chỉ Admin, UBKT, VPĐU (tài khoản đã duyệt và đang hoạt động).
       Máy chủ vẫn là chốt chặn cuối: RLS ubkt_tasks_admin_insert chỉ cho private.is_admin() (admin/ubkt/vpdu). */
    const TASK_CREATOR_ROLES=Object.freeze(["admin","ubkt","vpdu"]);
    function profileCanCreateTasks(profile){
      return !!profile
        && profile.approval_status==="approved"
        && profile.is_active===true
        && TASK_CREATOR_ROLES.includes(String(profile.role||""));
    }
    function canCreateTasks(){
      if(!profileCanCreateTasks(currentProfile))return false;
      return typeof window.canAddTasks==="function"?window.canAddTasks()===true:true;
    }
    function denyTaskCreation(){
      showModuleToast("Không có quyền tạo nhiệm vụ","Chỉ Admin, Ủy ban Kiểm tra và Văn phòng Đảng ủy được thêm nhiệm vụ mới.");
      return false;
    }
    /* Kiểm tra lại quyền với máy chủ ngay trước khi ghi (phòng trường hợp quyền vừa bị thay đổi
       hoặc biến trên trình duyệt bị sửa tay). */
    async function verifyTaskCreatePermission(){
      if(!canCreateTasks())return denyTaskCreation();
      if(getSupabaseConfig().authMode!=="supabase")return true;
      try{
        const fresh=await fetchCurrentProfile(currentProfile.id);
        if(!profileCanCreateTasks(fresh)){
          if(typeof refreshCurrentAccessProfile==="function")await refreshCurrentAccessProfile(true);
          return denyTaskCreation();
        }
        return true;
      }catch(error){
        console.warn("Không kiểm tra được quyền tạo nhiệm vụ",error?.code||error?.name||"");
        showModuleToast("Chưa lưu nhiệm vụ","Không kiểm tra được quyền tài khoản. Vui lòng kiểm tra kết nối và thử lại.");
        return false;
      }
    }

    async function saveTask(addMore,triggerButton){
      if(!canCreateTasks()){denyTaskCreation();return;}
      if(editingTaskId!==null&&!isAdminUser()){
        showModuleToast("Không sửa được nhiệm vụ đã có","Văn phòng Đảng ủy chỉ thêm nhiệm vụ mới; số văn bản, nội dung, đơn vị và thời hạn của nhiệm vụ cũ do Admin/UBKT điều chỉnh.");
        return;
      }
      if(!ensureValidDateInputs(inDate,inMeet,inDeadline))return;
      const t=formData(),errs=validateTask(t);
      if(errs.length){alert(errs.join("\n"));return}

      if(editingTaskId!==null){
        const idx=tasks.findIndex(x=>String(x.id)===String(editingTaskId));
        if(idx<0){
          alert("Không tìm thấy nhiệm vụ để cập nhật.");
          return;
        }
        const old=tasks[idx];
        const updated={...old,...t,id:old.id,sourceTable:old.sourceTable || t.sourceTable,updatedAt:todayISO()};
        recordTaskActivity(updated,"edit","Đã chỉnh sửa thông tin nhiệm vụ.");
        const statusChanged=String(old.status||"")!==String(updated.status||"");
        recordTaskNotification(
          updated,
          statusChanged?"status":"edit",
          statusChanged?"Trạng thái nhiệm vụ đã thay đổi":"Thông tin nhiệm vụ đã được cập nhật",
          statusChanged?`${old.status||"Chưa xác định"} → ${updated.status}`:taskActorName()
        );
        const auditItem=createAuditEntry("Chỉnh sửa/cập nhật tiến độ",updated,`Trạng thái: ${updated.status}`);
        const saveResult=await saveRecordsImmediately([
          {table:DB_TABLES.tasks,items:[updated]},
          {table:DB_TABLES.audit,items:[auditItem]}
        ],triggerButton,"Đang lưu nhiệm vụ...");
        if(!saveResult.saved)return;
        tasks[idx]=updated;
        appendAuditEntry(auditItem);
        persistLocal(false);
        render();
        editingTaskId=null;
        closeTaskModal();
        showModuleToast("Đã lưu nhiệm vụ","Thông tin và tiến độ đã được cập nhật trên hệ thống.");
        return;
      }

      const dup=tasks.filter(x=>norm(x.doc)===norm(t.doc));
      if(dup.length&&!duplicateConfirmed){
        dupWarning.classList.remove("hidden");
        dupWarning.innerHTML=`<div class="pm-duplicate-warning-head"><div><b>Văn bản số ${escapeHtml(t.doc)} đã có trong hệ thống</b><p>Thuộc nhóm <b>${escapeHtml(dup[0].group)}</b>, loại <b>${escapeHtml(dup[0].type)}</b>. Hiện có <b>${dup.length}</b> nhiệm vụ/nội dung theo dõi.</p></div><span>${dup.length} nhiệm vụ</span></div><details class="pm-duplicate-details"><summary>Xem các nhiệm vụ đã có trong văn bản này</summary><div>${dup.slice(0,3).map(x=>`<p>• ${escapeHtml(x.task||"Chưa có nội dung")}</p>`).join("")}</div></details><div class="pm-duplicate-actions"><button class="btn btn-primary" onclick="duplicateConfirmed=true;saveTask(${addMore},this)">Tiếp tục thêm nhiệm vụ</button><button class="btn btn-ghost" onclick="duplicateConfirmed=false;dupWarning.classList.add('hidden')">Quay lại chỉnh sửa</button></div>`;
        requestAnimationFrame(()=>{
          const duplicateActions=dupWarning.querySelector(".pm-duplicate-actions");
          (duplicateActions||dupWarning).scrollIntoView({behavior:"smooth",block:"end"});
        });
        return;
      }
      t.comments=[];
      t.attachments=[];
      t.timeLogs=[];
      t.activities=[];
      t.relations=[];
      t.notificationEvents=[];
      recordTaskActivity(t,"create","Đã tạo nhiệm vụ.");
      recordTaskNotification(t,"create","Nhiệm vụ mới được tạo",`${t.unit||"Chưa phân công"} · ${t.deadline?`hạn ${fmt(t.deadline)}`:"chưa đặt thời hạn"}`);
      const auditItem=createAuditEntry("Thêm nhiệm vụ",t,`Trạng thái: ${t.status}`);
      if(!(await verifyTaskCreatePermission()))return;
      const saveResult=await saveRecordsImmediately([
        {table:DB_TABLES.tasks,items:[t]},
        {table:DB_TABLES.audit,items:[auditItem]}
      ],triggerButton,"Đang lưu nhiệm vụ...");
      if(!saveResult.saved)return;
      tasks.push(t);
      appendAuditEntry(auditItem);
      duplicateConfirmed=false;dupWarning.classList.add("hidden");
      persistLocal(false);
      render();revealInit();
      if(addMore){const keep={group:t.group,type:t.type,doc:t.doc,date:t.date,meet:t.meet,summary:t.summary,order:t.order+1,horizon:t.horizon,sourceResolution:t.sourceResolution,epic:t.epic,sprint:t.sprint};clearTaskForm();inGroup.value=keep.group;inType.value=keep.type;inDoc.value=keep.doc;writeDateInput(inDate,keep.date);writeDateInput(inMeet,keep.meet);inSummary.value=keep.summary;inOrder.value=keep.order;if(typeof inHorizon!=="undefined")inHorizon.value=keep.horizon;if(typeof inSourceResolution!=="undefined")inSourceResolution.value=keep.sourceResolution;if(typeof inEpic!=="undefined")inEpic.value=keep.epic||"";if(typeof inSprint!=="undefined")inSprint.value=keep.sprint||"";setTaskFormStep(2);}
      else closeTaskModal();
      showModuleToast("Đã lưu nhiệm vụ",addMore?"Nhiệm vụ đã được lưu. Có thể tiếp tục nhập nhiệm vụ cùng văn bản.":"Nhiệm vụ mới đã được đồng bộ vào hệ thống.");
    }

    function escapeHtml(value){
      return (value ?? "").toString()
        .replace(/&/g,"&amp;")
        .replace(/</g,"&lt;")
        .replace(/>/g,"&gt;")
        .replace(/"/g,"&quot;")
        .replace(/'/g,"&#039;");
    }

    function todayISO(){
      return localTodayISO();
    }

    function taskArray(t,key){
      if(!Array.isArray(t[key])) t[key]=[];
      return t[key];
    }

    function taskActorName(){
      return currentProfile?.full_name
        || currentProfile?.unit_name
        || currentUser?.name
        || currentProfile?.email
        || "Người dùng hệ thống";
    }

    function recordTaskActivity(t,type,content){
      const activities=taskArray(t,"activities");
      activities.unshift({
        id:`activity-${Date.now()}-${Math.random().toString(16).slice(2)}`,
        type:type||"update",
        content:String(content||"Đã cập nhật nhiệm vụ."),
        user:taskActorName(),
        time:new Date().toISOString()
      });
      t.activities=activities.slice(0,100);
    }

    function formatWorkspaceTime(value){
      if(!value) return "Vừa cập nhật";
      const date=new Date(value);
      return Number.isNaN(date.getTime())?"Vừa cập nhật":date.toLocaleString("vi-VN");
    }

    function taskRelationLabel(type){
      return {
        relates:"Liên quan đến",
        blocks:"Chặn nhiệm vụ",
        blocked_by:"Bị chặn bởi",
        duplicates:"Trùng với"
      }[type]||"Liên quan đến";
    }

    function reciprocalTaskRelationType(type){
      return {relates:"relates",blocks:"blocked_by",blocked_by:"blocks",duplicates:"duplicates"}[type]||"relates";
    }

    function timeActivityLabel(value){
      return {
        research:"Nghiên cứu hồ sơ",
        drafting:"Soạn thảo văn bản",
        coordination:"Phối hợp xử lý",
        inspection:"Kiểm tra / giám sát",
        meeting:"Họp / làm việc",
        other:"Công việc khác"
      }[value]||"Công việc khác";
    }

    function setDetailWorkspaceTab(tab){
      detailWorkspaceTab=["activity","comments","relations","files","time"].includes(tab)?tab:"activity";
      ["activity","comments","relations","files","time"].forEach(key=>{
        const id=`detailTab${key.charAt(0).toUpperCase()+key.slice(1)}`;
        document.getElementById(id)?.setAttribute("aria-selected",String(key===detailWorkspaceTab));
      });
      const t=tasks.find(x=>String(x.id)===String(detailTaskId.value));
      if(t) renderDetailWorkspace(t);
    }

    function renderDetailWorkspace(t){
      const panel=document.getElementById("detailWorkspacePanel");
      if(!panel) return;
      const comments=taskArray(t,"comments");
      const attachments=taskArray(t,"attachments");
      const timeLogs=taskArray(t,"timeLogs");
      const activities=taskArray(t,"activities");
      const relations=taskArray(t,"relations");

      if(detailWorkspaceTab==="comments"){
        panel.innerHTML=`<div class="pm-collab-compose">
          <textarea id="detailCommentInput" class="field" rows="3" placeholder="Trao đổi, nhắc việc hoặc cập nhật nội dung cần phối hợp…"></textarea>
          <button type="button" class="btn btn-primary" onclick="addTaskComment()">Gửi bình luận</button>
        </div>
        <div class="pm-collab-list">${comments.map(item=>`<article>
          <div class="pm-collab-avatar">${escapeHtml((item.user||"N").charAt(0).toUpperCase())}</div>
          <div><header><b>${escapeHtml(item.user||"Người dùng hệ thống")}</b><time>${escapeHtml(formatWorkspaceTime(item.time))}</time></header><p>${escapeHtml(item.content||"")}</p></div>
        </article>`).join("")||`<div class="pm-collab-empty">Chưa có bình luận. Bạn có thể bắt đầu trao đổi ngay tại đây.</div>`}</div>`;
        return;
      }

      if(detailWorkspaceTab==="relations"){
        const candidates=tasks
          .filter(item=>String(item.id)!==String(t.id)&&!taskValue(item,"is_deleted",false))
          .sort((a,b)=>String(taskValue(a,"task","")).localeCompare(String(taskValue(b,"task","")),"vi"));
        panel.innerHTML=`<div class="pm-relation-compose">
          <select id="detailRelationType" class="field" aria-label="Loại liên kết nhiệm vụ">
            <option value="relates">Liên quan đến</option>
            <option value="blocks">Chặn nhiệm vụ</option>
            <option value="blocked_by">Bị chặn bởi</option>
            <option value="duplicates">Trùng với</option>
          </select>
          <select id="detailRelationTask" class="field" aria-label="Nhiệm vụ được liên kết">
            <option value="">Chọn nhiệm vụ…</option>
            ${candidates.slice(0,400).map(item=>`<option value="${escapeHtml(item.id)}">${escapeHtml(taskDoc(item)||"Không số")} · ${escapeHtml(taskValue(item,"task","")||"Chưa có nội dung")}</option>`).join("")}
          </select>
          <button type="button" class="btn btn-primary" onclick="addTaskRelation()">Thêm liên kết</button>
        </div>
        <div class="pm-relation-list">${relations.map(item=>{
          const related=tasks.find(candidate=>String(candidate.id)===String(item.taskId));
          return `<article class="pm-relation-item">
            <span class="pm-relation-type is-${escapeHtml(item.type)}">${escapeHtml(taskRelationLabel(item.type))}</span>
            <button type="button" data-id="${escapeHtml(item.taskId)}" onclick="openDetailModal(this.dataset.id)">
              <b>${escapeHtml(related?taskValue(related,"task",""):"Nhiệm vụ không còn tồn tại")}</b>
              <small>${escapeHtml(related?`${taskDoc(related)||"Không số"} · ${taskUnit(related)||"Chưa phân công"}`:"Liên kết được giữ để phục vụ nhật ký")}</small>
            </button>
            ${isAdminUser()?`<button type="button" class="pm-relation-remove" data-relation="${escapeHtml(item.relationId||item.id)}" onclick="removeTaskRelation(this.dataset.relation)" aria-label="Xóa liên kết">×</button>`:""}
          </article>`;
        }).join("")||`<div class="pm-collab-empty">Chưa có quan hệ phụ thuộc. Hãy liên kết các nhiệm vụ cần phối hợp hoặc phải hoàn thành theo thứ tự.</div>`}</div>`;
        return;
      }

      if(detailWorkspaceTab==="files"){
        panel.innerHTML=`<div class="pm-collab-form pm-file-form">
          <input id="detailFileTitle" class="field" placeholder="Tên tài liệu / hồ sơ">
          <input id="detailFileUrl" class="field" type="url" placeholder="https://…">
          <button type="button" class="btn btn-primary" onclick="addTaskAttachmentLink()">Thêm liên kết</button>
        </div>
        <div class="pm-collab-list pm-file-list">${attachments.map(item=>`<article>
          <div class="pm-file-icon">↗</div>
          <div><header><a href="${escapeHtml(item.url||"#")}" target="_blank" rel="noopener noreferrer">${escapeHtml(item.title||item.url||"Tài liệu")}</a><time>${escapeHtml(formatWorkspaceTime(item.time))}</time></header><p>${escapeHtml(item.url||"")}</p></div>
        </article>`).join("")||`<div class="pm-collab-empty">Chưa có tệp liên kết cho nhiệm vụ này.</div>`}</div>`;
        return;
      }

      if(detailWorkspaceTab==="time"){
        const total=timeLogs.reduce((sum,item)=>sum+Math.max(0,Number(item.hours||0)),0);
        const estimate=Math.max(0,Number(t.estimateHours||0));
        panel.innerHTML=`<div class="pm-time-summary-toolbar">
          <div class="pm-time-summary">
            <div><span>Đã ghi nhận</span><b>${total.toLocaleString("vi-VN")} giờ</b></div>
            <div><span>Ước tính</span><b>${estimate?`${estimate.toLocaleString("vi-VN")} giờ`:"Chưa đặt"}</b></div>
            <div><span>Chênh lệch</span><b>${estimate?`${(estimate-total).toLocaleString("vi-VN")} giờ`:"—"}</b></div>
          </div>
          <button type="button" class="btn btn-ghost" onclick="exportTaskTimeLogs()" ${timeLogs.length?"":"disabled"}>Xuất timesheet CSV</button>
        </div>
        <div class="pm-collab-form pm-time-form">
          <select id="detailTimeActivity" class="field" aria-label="Loại hoạt động">
            <option value="research">Nghiên cứu hồ sơ</option>
            <option value="drafting">Soạn thảo văn bản</option>
            <option value="coordination">Phối hợp xử lý</option>
            <option value="inspection">Kiểm tra / giám sát</option>
            <option value="meeting">Họp / làm việc</option>
            <option value="other">Công việc khác</option>
          </select>
          <input id="detailTimeHours" class="field" type="number" min="0.25" max="24" step="0.25" placeholder="Số giờ">
          <input id="detailTimeNote" class="field" placeholder="Nội dung công việc đã thực hiện">
          <button type="button" class="btn btn-primary" onclick="addTaskTimeLog()">Ghi nhận</button>
        </div>
        <div class="pm-collab-list">${timeLogs.map(item=>`<article>
          <div class="pm-time-icon">◷</div>
          <div><header><b>${Number(item.hours||0).toLocaleString("vi-VN")} giờ · ${escapeHtml(timeActivityLabel(item.activity))} · ${escapeHtml(item.user||"Người dùng hệ thống")}</b><time>${escapeHtml(formatWorkspaceTime(item.time))}</time></header><p>${escapeHtml(item.note||"Không có ghi chú")}</p></div>
        </article>`).join("")||`<div class="pm-collab-empty">Chưa có thời gian làm việc được ghi nhận.</div>`}</div>`;
        return;
      }

      const items=activities.length?activities:[{
        user:"Hệ thống",
        content:"Nhiệm vụ đã có trong hệ thống. Chưa phát sinh hoạt động mới.",
        time:t.createdAt||t.date
      }];
      panel.innerHTML=`<div class="pm-collab-list pm-activity-list">${items.map(item=>`<article>
        <div class="pm-activity-dot"></div>
        <div><header><b>${escapeHtml(item.user||"Người dùng hệ thống")}</b><time>${escapeHtml(formatWorkspaceTime(item.time))}</time></header><p>${escapeHtml(item.content||"Đã cập nhật nhiệm vụ.")}</p></div>
      </article>`).join("")}</div>`;
    }

    function addTaskRelation(){
      if(!isAdminUser()){
        showModuleToast("Không có quyền thay đổi liên kết","Đơn vị có thể xem quan hệ nhiệm vụ; Admin quản lý cấu trúc phụ thuộc.");
        return;
      }
      const source=tasks.find(item=>String(item.id)===String(detailTaskId.value));
      const type=String(document.getElementById("detailRelationType")?.value||"relates");
      const targetId=String(document.getElementById("detailRelationTask")?.value||"");
      const target=tasks.find(item=>String(item.id)===targetId);
      if(!source||!target)return;
      const sourceRelations=taskArray(source,"relations");
      if(sourceRelations.some(item=>String(item.taskId)===targetId&&item.type===type)){
        showModuleToast("Liên kết đã tồn tại","Chọn nhiệm vụ hoặc loại quan hệ khác.");
        return;
      }
      const relationId=`relation-${Date.now()}-${Math.random().toString(16).slice(2)}`;
      const time=new Date().toISOString();
      sourceRelations.unshift({relationId,taskId:target.id,type,time,user:taskActorName()});
      taskArray(target,"relations").unshift({
        relationId,
        taskId:source.id,
        type:reciprocalTaskRelationType(type),
        time,
        user:taskActorName()
      });
      recordTaskActivity(source,"relation",`${taskRelationLabel(type)} nhiệm vụ “${taskValue(target,"task","")}”.`);
      recordTaskActivity(target,"relation",`${taskRelationLabel(reciprocalTaskRelationType(type))} nhiệm vụ “${taskValue(source,"task","")}”.`);
      recordTaskNotification(source,"relation","Đã thêm quan hệ nhiệm vụ",`${taskRelationLabel(type)} · ${taskDoc(target)||target.id}`);
      recordTaskNotification(target,"relation","Đã thêm quan hệ nhiệm vụ",`${taskRelationLabel(reciprocalTaskRelationType(type))} · ${taskDoc(source)||source.id}`);
      source.updatedAt=todayISO();
      target.updatedAt=todayISO();
      addAudit("Liên kết nhiệm vụ",source,`${taskRelationLabel(type)} · ${taskDoc(target)||target.id}`);
      persistLocal();
      renderDetailWorkspace(source);
    }

    function removeTaskRelation(relationId){
      if(!isAdminUser()||!relationId)return;
      const source=tasks.find(item=>String(item.id)===String(detailTaskId.value));
      if(!source)return;
      const relation=taskArray(source,"relations").find(item=>String(item.relationId||item.id)===String(relationId));
      if(!relation)return;
      const target=tasks.find(item=>String(item.id)===String(relation.taskId));
      source.relations=taskArray(source,"relations").filter(item=>String(item.relationId||item.id)!==String(relationId));
      if(target){
        target.relations=taskArray(target,"relations").filter(item=>String(item.relationId||item.id)!==String(relationId));
        recordTaskActivity(target,"relation","Một liên kết nhiệm vụ đã được gỡ bỏ.");
        target.updatedAt=todayISO();
      }
      recordTaskActivity(source,"relation","Một liên kết nhiệm vụ đã được gỡ bỏ.");
      source.updatedAt=todayISO();
      addAudit("Gỡ liên kết nhiệm vụ",source,taskRelationLabel(relation.type));
      persistLocal();
      renderDetailWorkspace(source);
    }

    function addTaskComment(){
      if(!isAdminUser()){
        showModuleToast("Chưa hỗ trợ thao tác này","Đơn vị hãy gửi nội dung trong phần cập nhật tiến độ để Admin phê duyệt.");
        return;
      }
      const t=tasks.find(x=>String(x.id)===String(detailTaskId.value));
      const input=document.getElementById("detailCommentInput");
      const content=String(input?.value||"").trim();
      if(!t || !content) return;
      taskArray(t,"comments").unshift({id:`comment-${Date.now()}`,content,user:taskActorName(),time:new Date().toISOString()});
      recordTaskActivity(t,"comment","Đã thêm một bình luận.");
      recordTaskNotification(t,"comment","Có bình luận mới trong nhiệm vụ",content.slice(0,140));
      t.updatedAt=todayISO();
      addAudit("Bình luận nhiệm vụ",t,content.slice(0,120));
      persistLocal();
      renderDetailWorkspace(t);
    }

    function safeHttpUrl(value){
      try{
        const url=new URL(String(value||"").trim());
        return ["http:","https:"].includes(url.protocol)?url.href:"";
      }catch(_error){
        return "";
      }
    }

    function addTaskAttachmentLink(){
      if(!isAdminUser()){
        showModuleToast("Chưa hỗ trợ thao tác này","Đơn vị hãy ghi liên kết trong nội dung cập nhật tiến độ.");
        return;
      }
      const t=tasks.find(x=>String(x.id)===String(detailTaskId.value));
      const title=String(document.getElementById("detailFileTitle")?.value||"").trim();
      const url=safeHttpUrl(document.getElementById("detailFileUrl")?.value);
      if(!t) return;
      if(!url){
        alert("Vui lòng nhập liên kết bắt đầu bằng http:// hoặc https://.");
        return;
      }
      taskArray(t,"attachments").unshift({id:`file-${Date.now()}`,title:title||url,url,user:taskActorName(),time:new Date().toISOString()});
      recordTaskActivity(t,"file",`Đã thêm tài liệu “${title||"Liên kết tài liệu"}”.`);
      t.updatedAt=todayISO();
      addAudit("Thêm tệp liên kết",t,title||url);
      persistLocal();
      renderDetailWorkspace(t);
    }

    function addTaskTimeLog(){
      if(!isAdminUser()){
        showModuleToast("Chưa hỗ trợ thao tác này","Đơn vị hãy ghi thời gian trong nội dung cập nhật tiến độ.");
        return;
      }
      const t=tasks.find(x=>String(x.id)===String(detailTaskId.value));
      const hours=Number(document.getElementById("detailTimeHours")?.value||0);
      const note=String(document.getElementById("detailTimeNote")?.value||"").trim();
      const activity=String(document.getElementById("detailTimeActivity")?.value||"other");
      if(!t) return;
      if(!Number.isFinite(hours) || hours<=0 || hours>24){
        alert("Số giờ phải lớn hơn 0 và không quá 24 giờ cho một lần ghi nhận.");
        return;
      }
      taskArray(t,"timeLogs").unshift({id:`time-${Date.now()}`,hours,note,activity,user:taskActorName(),time:new Date().toISOString()});
      recordTaskActivity(t,"time",`Đã ghi nhận ${hours.toLocaleString("vi-VN")} giờ · ${timeActivityLabel(activity)}.`);
      t.updatedAt=todayISO();
      addAudit("Ghi nhận thời gian",t,`${hours} giờ${note?` · ${note}`:""}`);
      persistLocal();
      renderDetailWorkspace(t);
    }

    function exportTaskTimeLogs(){
      const t=tasks.find(item=>String(item.id)===String(detailTaskId.value));
      const logs=t?taskArray(t,"timeLogs"):[];
      if(!t||!logs.length)return;
      const quote=value=>`"${String(value??"").replaceAll('"','""')}"`;
      const header=["Mã nhiệm vụ","Văn bản","Nhiệm vụ","Đơn vị","Ngày giờ","Người ghi nhận","Hoạt động","Số giờ","Nội dung"];
      const rows=logs.map(item=>[
        t.id,
        taskDoc(t),
        taskValue(t,"task",""),
        taskUnit(t),
        notificationTime(item.time),
        item.user||"Người dùng hệ thống",
        timeActivityLabel(item.activity),
        Number(item.hours||0),
        item.note||""
      ].map(quote).join(","));
      const prefix=String(taskValue(t,"projectPrefix","")||"NHIEMVU").replace(/[^A-Z0-9_-]/gi,"_").toUpperCase();
      downloadText(`${prefix}-${t.id}-timesheet.csv`,`\uFEFF${header.map(quote).join(",")}\n${rows.join("\n")}`,"text/csv;charset=utf-8");
    }

    function openDetailModal(id){
      const t=tasks.find(x=>String(x.id)===String(id));
      if(!t){
        alert("Không tìm thấy nhiệm vụ.");
        return;
      }

      detailTaskId.value=t.id;
      detailStatus.value=t.status || "đang thực hiện";
      writeDateInput(detailUpdateDate,t.updatedAt || t.updateDate || todayISO());
      if(typeof detailProgress!=="undefined"){
        detailProgress.value=String(taskProgressPercent(t));
        if(typeof detailProgressValue!=="undefined")detailProgressValue.textContent=`${detailProgress.value}%`;
      }
      detailResult.value=t.result || "";
      detailRecommendation.value=t.recommendation || t.kien_nghi_xu_ly || "";
      detailNote.value=t.note || "";
      const pendingRequest=taskUpdateRequests.find(request=>
        String(request.task_id)===String(t.id) && request.status==="pending"
      );
      const saveButton=document.getElementById("detailSaveButton");
      if(saveButton){
        saveButton.textContent=isUnitUser()?"Gửi Admin phê duyệt":"Lưu cập nhật";
        saveButton.disabled=!!(isUnitUser()&&pendingRequest);
      }

      detailInfo.innerHTML=`
        ${pendingRequest?`<div class="pm-request-banner">Đơn vị đã gửi một cập nhật vào ${new Date(pendingRequest.created_at).toLocaleString("vi-VN")}. Dữ liệu đang chờ Admin phê duyệt.</div>`:""}
        <div class="pm-detail-badges">
          ${groupBadge(t.group)}
          ${statusBadge(t.status)}
          ${priorityBadge(t)}
          ${(t.horizon==='dài hạn/nhiệm kỳ'||['Nghị quyết','Chương trình làm việc'].includes(t.group))?'<span class="badge tenure-chip">nhiệm kỳ</span>':''}
        </div>
        <div class="pm-detail-metadata">
          <span><b>Số văn bản</b>${escapeHtml(t.docFull || t.doc || "—")}</span>
          <span><b>Ngày ban hành</b>${escapeHtml(fmt(t.date) || "—")}</span>
          <span><b>Thời hạn</b>${escapeHtml(t.deadlineText || fmt(t.deadline) || "Chưa có")}</span>
          <span><b>Tiến độ</b>${taskProgressPercent(t)}%</span>
          <span><b>Đơn vị thực hiện</b>${escapeHtml(t.unit || "—")}</span>
          <span><b>Epic / Sprint</b>${escapeHtml([t.epic,t.sprint].filter(Boolean).join(" · ") || "Chưa gán")}</span>
        </div>
        <section class="pm-detail-copy"><b>Trích yếu văn bản</b><p>${escapeHtml(t.summary || "—")}</p></section>
        <section class="pm-detail-copy"><b>Nội dung kết luận</b><p>${escapeHtml(t.conclusion || "—")}</p></section>
        <section class="pm-detail-copy is-primary"><b>Nhiệm vụ cụ thể</b><p>${escapeHtml(t.task || "—")}</p></section>
        ${t.result?`<section class="pm-detail-copy is-result"><b>Kết quả hiện có</b><p>${escapeHtml(t.result)}</p></section>`:""}
      `;

      setDetailWorkspaceTab("activity");
      document.querySelector("#detailModal .pm-detail-scroll")?.scrollTo({top:0});
      detailModal.classList.add("open");
      lockScroll();
    }

    function closeDetailModal(){
      detailModal.classList.remove("open");
      unlockScroll();
    }

    async function saveDetailProgress(triggerButton){
      if(!ensureValidDateInputs(detailUpdateDate))return;
      const id=detailTaskId.value;
      const t=tasks.find(x=>String(x.id)===String(id));
      if(!t){
        alert("Không tìm thấy nhiệm vụ để cập nhật.");
        return;
      }

      const proposedData={
        status:detailStatus.value,
        progress:typeof detailProgress!=="undefined"
          ? Math.max(0,Math.min(100,Number(detailProgress.value||0)))
          : taskProgressPercent(t),
        result:detailResult.value.trim(),
        recommendation:detailRecommendation.value.trim(),
        kien_nghi_xu_ly:detailRecommendation.value.trim(),
        note:detailNote.value.trim(),
        updatedAt:readDateInput(detailUpdateDate) || todayISO()
      };

      if(proposedData.status==="hoàn thành" && !proposedData.result){
        proposedData.result="Đã ghi nhận hoàn thành.";
      }

      if(isUnitUser()){
        const existing=taskUpdateRequests.find(request=>
          String(request.task_id)===String(id) && request.status==="pending"
        );
        if(existing){
          alert("Nhiệm vụ này đã có một cập nhật đang chờ Admin phê duyệt.");
          return;
        }
        const client=getSupabaseClient();
        setSaveButtonBusy(triggerButton,true,"Đang gửi Admin...");
        const {data,error}=await client
          .from(DB_TABLES.updateRequests)
          .insert({
            task_id:String(id),
            requested_by:currentProfile.id,
            unit_name:currentProfile.unit_name,
            proposed_data:proposedData,
            status:"pending"
          })
          .select("id,task_id,unit_name,proposed_data,status,review_note,created_at,reviewed_at")
          .single();
        setSaveButtonBusy(triggerButton,false);
        if(error){
          showModuleToast("Chưa gửi được cập nhật",error.message||"Vui lòng thử lại.");
          return;
        }
        taskUpdateRequests.unshift(data);
        closeDetailModal();
        render();
        showModuleToast("Đã gửi Admin phê duyệt","Tiến độ nhiệm vụ chưa thay đổi cho đến khi Admin chấp thuận.");
        return;
      }

      const updated=Object.assign({},t,proposedData);
      recordTaskActivity(updated,"progress",`Cập nhật tiến độ: ${updated.status} · ${taskProgressPercent(updated)}%.`);
      const auditItem=createAuditEntry("Cập nhật tiến độ",updated,`Trạng thái: ${updated.status}`);
      const saveResult=await saveRecordsImmediately([
        {table:DB_TABLES.tasks,items:[updated]},
        {table:DB_TABLES.audit,items:[auditItem]}
      ],triggerButton,"Đang lưu tiến độ...");
      if(!saveResult.saved)return;
      Object.assign(t,updated);
      appendAuditEntry(auditItem);
      persistLocal(false);
      render();
      closeDetailModal();
      showModuleToast("Đã lưu cập nhật tiến độ","Dữ liệu nhiệm vụ đã được đồng bộ trên hệ thống.");
    }

    function markDetailComplete(){
      detailStatus.value="hoàn thành";
      if(typeof detailProgress!=="undefined"){
        detailProgress.value="100";
        if(typeof detailProgressValue!=="undefined")detailProgressValue.textContent="100%";
      }
      if(!readDateInput(detailUpdateDate)) writeDateInput(detailUpdateDate,todayISO());
      if(!detailResult.value.trim()){
        detailResult.value="Đã hoàn thành nhiệm vụ, ghi nhận kết quả thực hiện.";
      }
    }

    function quickComplete(id){
      const t=tasks.find(x=>String(x.id)===String(id));
      if(!t) return;
      if(isUnitUser()){
        openDetailModal(id);
        markDetailComplete();
        return;
      }
      t.status="hoàn thành";
      if(!t.result) t.result="Đã cập nhật hoàn thành.";
      t.updatedAt=todayISO();
      addAudit("Ghi nhận hoàn thành", t, "Cập nhật nhanh từ danh sách");
      persistLocal();
      render();
    }

    function openClosePeriodModal(){periodModal.classList.add("open");lockScroll();renderPeriodPreview()}
    function closePeriodModal(){periodModal.classList.remove("open");unlockScroll()}
    function renderPeriodPreview(){const s=calcStats();periodPreview.innerHTML=`<b>Số liệu hiện tại:</b><br>Tổng nhiệm vụ: ${s.total}<br>Hoàn thành: ${s.done}<br>Chưa hoàn thành/tồn: ${s.open}<br>Quá hạn: ${s.late}`}

    function periodDateRange(){
      const last=periods.at(-1);
      return {
    from:last?.from || readDateInput(periodFrom) || "2026-05-05",
    to:last?.to || readDateInput(periodTo) || "2026-05-11",
        name:last?.name || "Kỳ hiện tại"
      };
    }

    function inRange(dateStr, from, to){
      const d=parseDate(dateStr), f=parseDate(from), t=parseDate(to);
      if(!d || !f || !t) return false;
      return d>=f && d<=t;
    }

    function isDone(t){
      return taskIsDone(t);
    }

    function isOpenAtEnd(t, to){
      if(isDone(t)) return false;
      return true;
    }

    function completedInPeriodTask(t, from, to){
      return isDone(t) && inRange(t.updatedAt || t.completedAt || t.closedAt || t.ngay_cap_nhat || "", from, to);
    }

    function addedInPeriodTask(t, from, to){
      return inRange(t.createdAt || t.created_at || t.date || "", from, to);
    }

    function debtAtPeriodEndTask(t, to){
      if(isDone(t)) return false;
      const d=parseDate(t.deadline);
      const end=parseDate(to);
      if(!d || !end) return norm(t.status)==="qua han";
      return d<=end || norm(t.status)==="qua han";
    }

    function derivePeriodMetrics(from, to){
      const completedTasks=tasks.filter(t=>completedInPeriodTask(t,from,to));
      const addedTasks=tasks.filter(t=>addedInPeriodTask(t,from,to));
      const debtTasks=tasks.filter(t=>debtAtPeriodEndTask(t,to));
      const openTasks=tasks.filter(t=>isOpenAtEnd(t,to));
      return {
        completed:completedTasks.length,
        added:addedTasks.length,
        debt:debtTasks.length,
        open:openTasks.length,
        unitsDebt:[...new Set(debtTasks.map(t=>t.unit).filter(Boolean))].length,
        completedTasks,addedTasks,debtTasks,openTasks
      };
    }

    function closeCurrentPeriod(){
      if(!ensureValidDateInputs(periodFrom,periodTo))return;
      const s=calcStats();
      const from=readDateInput(periodFrom);
      const to=readDateInput(periodTo);
      const m=derivePeriodMetrics(from,to);
      const snap={
        id:Date.now(),
        name:periodName.value||`Kỳ ${periods.length+1}`,
        from,to,
        total:s.total,
        done:s.done,
        open:m.open,
        late:s.late,
        added:m.added,
        completedInPeriod:m.completed,
        debtAdded:m.debt,
        unitsDebt:m.unitsDebt
      };
      periods.push(snap);
      addAudit("Chốt kỳ báo cáo", {doc:snap.name, unit:"Toàn hệ thống", task:`${fmt(from)} - ${fmt(to)}`}, `HT kỳ: ${snap.completedInPeriod}, mới: ${snap.added}, nợ: ${snap.debtAdded}`);
      persistLocal();
      closePeriodModal();
      render();
      switchPage("dashboard");
    }

    function renderDelta(){
      const {from,to}=periodDateRange();
      const m=derivePeriodMetrics(from,to);
      if(typeof dCompleted!=="undefined") dCompleted.textContent=m.completed;
      if(typeof dAdded!=="undefined") dAdded.textContent=m.added;
      if(typeof dDebt!=="undefined") dDebt.textContent=m.debt;
      if(typeof dOpen!=="undefined") dOpen.textContent=m.open;
      if(charts.delta)charts.delta.destroy();
      if(typeof deltaChart!=="undefined"){
        if(!window.Chart){
          if(!chartScriptPromise)loadChartLibrary().then(()=>{if(window.Chart)renderDelta();});
          return;
        }
        charts.delta=new Chart(deltaChart,{type:"bar",data:{labels:["HT trong kỳ","Phát sinh","Nợ/quá hạn","Tồn cuối kỳ"],datasets:[{data:[m.completed,m.added,m.debt,m.open],backgroundColor:["#6BCB77","#4D96FF","#FF6B6B","#FFD93D"],borderRadius:12}]},options:{responsive:true,maintainAspectRatio:false,animation:{duration:800},plugins:{legend:{display:false}},scales:{y:{ticks:{precision:0}}}}});
      }
    }

    function unitPeriodStats(){
      const {from,to}=periodDateRange();
      const units=[...new Set(tasks.map(t=>t.unit || "Chưa phân công"))];
      return units.map(unit=>{
        const unitTasks=tasks.filter(t=>(t.unit || "Chưa phân công")===unit);
        const completedTasks=unitTasks.filter(t=>completedInPeriodTask(t,from,to));
        const addedTasks=unitTasks.filter(t=>addedInPeriodTask(t,from,to));
        const debtTasks=unitTasks.filter(t=>debtAtPeriodEndTask(t,to));
        const openTasks=unitTasks.filter(t=>isOpenAtEnd(t,to));
        const doneTotal=unitTasks.filter(isDone).length;
        const completionRate=unitTasks.length?Math.round(doneTotal/unitTasks.length*100):0;
        const score=completedTasks.length*2 + addedTasks.filter(isDone).length - debtTasks.length;
        return {
          unit,
          total:unitTasks.length,
          completed:completedTasks.length,
          added:addedTasks.length,
          debt:debtTasks.length,
          open:openTasks.length,
          completionRate,
          score,
          completedDocs:completedTasks.map(t=>`${t.doc || t.docFull || ""}: ${t.task || ""}`),
          addedDocs:addedTasks.map(t=>`${t.doc || t.docFull || ""}: ${t.task || ""}`),
          debtDocs:debtTasks.map(t=>`${t.doc || t.docFull || ""}: ${t.task || ""}`),
          openDocs:openTasks.map(t=>`${t.doc || t.docFull || ""}: ${t.task || ""}`)
        };
      }).sort((a,b)=>b.debt-a.debt || b.open-a.open || b.completed-a.completed);
    }

    function renderUnitPeriod(){
      if(!document.getElementById("unitPeriodList"))return;
      const {from,to}=periodDateRange();
      const data=unitPeriodStats();

      if(document.getElementById("unitRankList")){
        const rank=data.slice().sort((a,b)=>b.score-a.score).slice(0,8);
        unitRankList.innerHTML=rank.map((x,i)=>`<div class="rounded-2xl border border-slate-200 bg-white p-3">
          <div class="flex items-center justify-between gap-3">
            <div><span class="badge b-gray">#${i+1}</span> <b>${escapeHtml(x.unit)}</b></div>
            <span class="badge ${x.score>=0?'b-green':'b-coral'}">điểm ${x.score}</span>
          </div>
          <div class="unit-score mt-3"><span style="width:${Math.min(100,Math.max(6,x.completionRate))}%"></span></div>
          <p class="text-xs text-slate-500 mt-1">Lũy kế hoàn thành ${x.completionRate}% • HT kỳ ${x.completed} • Nợ ${x.debt}</p>
        </div>`).join("");
      }

      unitPeriodList.innerHTML=data.map(x=>`<div class="unit-row rounded-2xl border border-slate-200 bg-white p-3">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <b>${escapeHtml(x.unit)}</b>
          <div class="flex gap-2 flex-wrap">
            <span class="badge b-green">HT kỳ ${x.completed}</span>
            <span class="badge b-blue">mới ${x.added}</span>
            <span class="badge b-coral">nợ ${x.debt}</span>
            <span class="badge b-gray">tồn ${x.open}</span>
          </div>
        </div>
        <div class="unit-mini-grid mt-3">
          <div class="unit-mini"><b class="text-[#6BCB77]">${x.completed}</b><span class="text-xs text-slate-500">giải quyết</span></div>
          <div class="unit-mini"><b class="text-[#4D96FF]">${x.added}</b><span class="text-xs text-slate-500">phát sinh</span></div>
          <div class="unit-mini"><b class="text-[#FF6B6B]">${x.debt}</b><span class="text-xs text-slate-500">nợ</span></div>
          <div class="unit-mini"><b>${x.open}</b><span class="text-xs text-slate-500">tồn</span></div>
        </div>
        <div class="mt-3 text-sm text-slate-600">
          <p><b>Đã giải quyết trong kỳ:</b> ${x.completedDocs.slice(0,2).map(escapeHtml).join("; ") || "chưa có nhiệm vụ hoàn thành trong kỳ"}</p>
          <p class="mt-1"><b>Còn nợ/cần đôn đốc:</b> ${x.debtDocs.slice(0,2).map(escapeHtml).join("; ") || "không có nợ theo kỳ"}</p>
        </div>
      </div>`).join("");

      if(charts.unitDelta)charts.unitDelta.destroy();
      if(!window.Chart){
        if(!chartScriptPromise)loadChartLibrary().then(()=>{if(window.Chart)renderUnitPeriod();});
        return;
      }
      charts.unitDelta=new Chart(unitDeltaChart,{type:"bar",data:{labels:data.map(x=>x.unit),datasets:[
        {label:"Hoàn thành trong kỳ",data:data.map(x=>x.completed),backgroundColor:"#6BCB77",borderRadius:8,stack:"movement"},
        {label:"Phát sinh trong kỳ",data:data.map(x=>x.added),backgroundColor:"#4D96FF",borderRadius:8,stack:"movement"},
        {label:"Nợ/quá hạn cuối kỳ",data:data.map(x=>x.debt),backgroundColor:"#FF6B6B",borderRadius:8,stack:"movement"},
        {type:"line",label:"Tồn cuối kỳ",data:data.map(x=>x.open),borderColor:"#1f2a44",backgroundColor:"#1f2a44",tension:.35,pointRadius:3,order:0}
      ]},options:{responsive:true,maintainAspectRatio:false,indexAxis:"y",animation:{duration:900,easing:"easeOutQuart"},plugins:{legend:{position:"bottom"}},scales:{x:{stacked:true,ticks:{precision:0}},y:{stacked:true}}}});
    }

    function renderPeriods(){
      if(!document.getElementById("periodList"))return;
      renderUnitPeriod();
      periodList.innerHTML=periods.slice().reverse().map(p=>`<div class="rounded-2xl bg-white border border-slate-200 p-4">
        <div class="flex justify-between gap-3"><b>${escapeHtml(p.name)}</b><span class="badge b-gray">${fmt(p.from)} - ${fmt(p.to)}</span></div>
        <div class="grid grid-cols-4 gap-2 mt-3 text-center text-sm">
          <div class="bg-green-50 rounded-xl p-2"><b class="text-[#6BCB77]">${p.completedInPeriod || 0}</b><p class="text-xs text-slate-500">HT kỳ</p></div>
          <div class="bg-blue-50 rounded-xl p-2"><b class="text-[#4D96FF]">${p.added || 0}</b><p class="text-xs text-slate-500">Mới</p></div>
          <div class="bg-red-50 rounded-xl p-2"><b class="text-[#FF6B6B]">${p.debtAdded || 0}</b><p class="text-xs text-slate-500">Nợ</p></div>
          <div class="bg-yellow-50 rounded-xl p-2"><b>${p.open || 0}</b><p class="text-xs text-slate-500">Tồn</p></div>
        </div>
      </div>`).join("");

      if(charts.period)charts.period.destroy();
      if(!window.Chart){
        if(!chartScriptPromise)loadChartLibrary().then(()=>{if(window.Chart)renderPeriods();});
        return;
      }
      charts.period=new Chart(periodChart,{type:"bar",data:{labels:periods.map(p=>p.name),datasets:[
        {type:"bar",label:"Hoàn thành trong kỳ",data:periods.map(p=>p.completedInPeriod||0),backgroundColor:"#6BCB77",borderRadius:10,order:2},
        {type:"bar",label:"Phát sinh mới",data:periods.map(p=>p.added||0),backgroundColor:"#4D96FF",borderRadius:10,order:2},
        {type:"bar",label:"Nợ/quá hạn",data:periods.map(p=>p.debtAdded||0),backgroundColor:"#FF6B6B",borderRadius:10,order:2},
        {type:"line",label:"Tồn cuối kỳ",data:periods.map(p=>p.open||0),borderColor:"#1f2a44",backgroundColor:"#1f2a44",tension:.35,pointRadius:4,order:1}
      ]},options:{responsive:true,maintainAspectRatio:false,animation:{duration:900,easing:"easeOutQuart"},plugins:{legend:{position:"bottom"}},scales:{y:{beginAtZero:true,ticks:{precision:0}}}}});
    }

    function openUnitPeriodDrilldown(){
      switchPage("periods");
      setTimeout(()=>document.getElementById("unitPeriodList")?.scrollIntoView({behavior:"smooth",block:"start"}),60);
    }

function conclusionGet(item, key, fallback=""){
  const d = item?.data && typeof item.data === "object" ? item.data : item || {};
  const v = d?.[key];
  return v === undefined || v === null ? fallback : v;
}

function conclusionIsDeleted(item){
  const v = conclusionGet(item, "is_deleted", false);
  return v === true || String(v).toLowerCase().trim() === "true";
}

function conclusionStatus(item){
  return String(conclusionGet(item, "status", "") || "").toLowerCase().trim();
}

function conclusionIsDone(item){
  const s = conclusionStatus(item);
  const expectedText = String(conclusionGet(item, "expectedText", "") || "").toLowerCase().trim();
  return s.includes("hoàn thành") || s.includes("hoan thanh") || expectedText === "xong";
}

function conclusionIsLate(item){
  if(conclusionIsDone(item)) return false;
  const s = conclusionStatus(item);
  if(s.includes("quá hạn") || s.includes("qua han")) return true;

  const date = String(conclusionGet(item, "expectedCompletion", "") || "").trim();
  if(!date) return false;

  const due = new Date(date + "T23:59:59");
  if(Number.isNaN(due.getTime())) return false;

  const now = new Date();
  return due < now;
}

function conclusionIsSoon(item){
  if(conclusionIsDone(item) || conclusionIsLate(item)) return false;

  const date = String(conclusionGet(item, "expectedCompletion", "") || "").trim();
  if(!date) return false;

  const due = new Date(date + "T23:59:59");
  if(Number.isNaN(due.getTime())) return false;

  const now = new Date();
  const diff = Math.ceil((due - now) / 86400000);
  return diff >= 0 && diff <= 15;
}

function conclusionIsDoing(item){
  return !conclusionIsDeleted(item) && !conclusionIsDone(item);
}

function conclusionIsState(item, state){
  const wanted = String(state || "").toLowerCase().trim();

  if(wanted === "done" || wanted === "hoàn thành" || wanted === "hoan thanh"){
    return conclusionIsDone(item);
  }

  if(wanted === "late" || wanted === "quá hạn" || wanted === "qua han"){
    return conclusionIsLate(item);
  }

  if(wanted === "soon" || wanted === "sắp đến hạn" || wanted === "sap den han"){
    return conclusionIsSoon(item);
  }

  if(wanted === "doing" || wanted === "đang thực hiện" || wanted === "dang thuc hien"){
    return conclusionIsDoing(item);
  }

  return conclusionStatus(item) === wanted;
}

function normalizeConclusion(raw){
  const d = raw?.data && typeof raw.data === "object" ? raw.data : raw || {};
  return {
    ...d,
    _rowId: raw?.id || d.id,
    id: d.id || raw?.id || ("KL-" + Date.now()),
    order: Number(d.order || 9999),
    group: d.group || d.type || "Chưa phân nhóm",
    profileName: d.profileName || d.title || d.name || "Chưa có tên hồ sơ",
    documentCode: d.documentCode || d.doc || "",
    documentDate: d.documentDate || d.date || "",
    issuingAgency: d.issuingAgency || d.issuer || "",
    contentToDo: d.contentToDo || d.content || "",
    currentProgress: d.currentProgress || d.result || "",
    issuedPlan: d.issuedPlan || "",
    leadUnit: d.leadUnit || d.unit || "",
    cooperateUnit: d.cooperateUnit || "",
    expectedCompletion: d.expectedCompletion || d.deadline || "",
    expectedText: d.expectedText || "",
    status: d.status || "",
    riskLevel: d.riskLevel || d.risk || "",
    result: d.result || "",
    attachments: d.attachments || "",
    progressLogs: Array.isArray(d.progressLogs) ? d.progressLogs : [],
    is_deleted: d.is_deleted === true || String(d.is_deleted).toLowerCase() === "true"
  };
}

    function generateReport(){
  const allTasks = Array.isArray(window.localState?.tasks)
    ? window.localState.tasks
    : (Array.isArray(tasks) ? tasks : []);

  const activeTasks = allTasks.filter(t=>{
    const deleted = taskValue(t,"is_deleted",false);
    return !(deleted===true || String(deleted).toLowerCase()==="true");
  });

  const completedTasks = activeTasks.filter(taskIsDone);

  // Tồn / đang xử lý = tất cả nhiệm vụ chưa hoàn thành
  const debtTasks = activeTasks.filter(taskIsProcessing);

  const lateTasks = activeTasks.filter(taskIsLateUnified);

  const grouped = debtTasks.reduce((acc, task)=>{
    const unit = taskUnit(task);

    if(!acc[unit]){
      acc[unit]={
        unit,
        total:0,
        overdue:0,
        doing:0,
        tenure:0,
        debtDocs:[]
      };
    }

    acc[unit].total += 1;

    if(taskIsLateUnified(task)){
      acc[unit].overdue += 1;
    }

    if(taskIsProcessing(task)){
      acc[unit].doing += 1;
    }

    if(taskIsTenure(task)){
      acc[unit].tenure += 1;
    }

    const docName = String(
      taskValue(task,"docFull","") ||
      taskValue(task,"doc","") ||
      taskValue(task,"task","")
    ).replace(/\s+/g," ").trim();

    if(docName){
      acc[unit].debtDocs.push(docName);
    }

    return acc;
  },{});

  const unitRows = Object.values(grouped)
    .sort((a,b)=>b.total-a.total || a.unit.localeCompare(b.unit,"vi"));

  const totalDebtOverview = debtTasks.length;
  const totalDebtDetail = unitRows.reduce((sum,row)=>sum+row.total,0);
  const overdueTotal = unitRows.reduce((sum,row)=>sum+row.overdue,0);
  const doingTotal = unitRows.reduce((sum,row)=>sum+row.doing,0);
  const tenureCount = debtTasks.filter(taskIsTenure).length;

  let unitCards = "";

  unitRows.forEach(row=>{
    unitCards += `
      <div class="unit-report-card ${row.total>0?'debt':'good'}">
        <div class="flex items-start justify-between gap-3">
          <div>
            <h5 class="font-extrabold">${escapeHtml(row.unit)}</h5>
            <p class="text-xs text-slate-500">
              Tự gom nhóm từ dữ liệu nhiệm vụ còn nợ trong hệ thống
            </p>
          </div>

          <div class="flex flex-wrap justify-end gap-1">
            <span class="badge b-coral">Tổng nợ ${row.total}</span>
            <span class="badge b-coral">Quá hạn ${row.overdue}</span>
            <span class="badge b-yellow">Đang xử lý ${row.doing}</span>
            <span class="badge b-gray">Dài hạn ${row.tenure}</span>
          </div>
        </div>

        ${
          row.debtDocs.length
            ? `<div class="report-line">
                <span class="report-dot dot-red"></span>
                <span><b>Cần đôn đốc:</b> ${escapeHtml(row.debtDocs.slice(0,3).join("; "))}</span>
              </div>`
            : ""
        }
      </div>
    `;
  });

  if(!unitCards){
    unitCards = `
      <div class="unit-report-card good">
        <b>Không có nhiệm vụ còn nợ</b>
        <p class="text-sm text-slate-500 mt-1">
          Tất cả nhiệm vụ đã hoàn thành hoặc chưa phát sinh dữ liệu nợ.
        </p>
      </div>
    `;
  }

  const {from,to,name} = typeof periodDateRange==="function"
    ? periodDateRange()
    : {from:"",to:"",name:""};

  const last = Array.isArray(periods) ? periods.at(-1) : null;

  const m = typeof derivePeriodMetrics==="function"
    ? derivePeriodMetrics(from,to)
    : {
        completed: completedTasks.length,
        added: 0,
        debt: debtTasks.length,
        open: debtTasks.length
      };

  const risk = unitRows[0];

  reportBox.innerHTML=`
    <h4>BÁO CÁO MỘT TRANG — UBKT DASHBOARD</h4>

    <div class="report-line">
      <span class="report-dot dot-blue"></span>
      <span>
        Kỳ báo cáo:
        <b>${escapeHtml(name||last?.name||"chưa chốt")}</b>,
        từ <b>${fmt(from)}</b> đến <b>${fmt(to)}</b>.
      </span>
    </div>

    <h4>1. Tổng quan</h4>

    <div class="grid sm:grid-cols-2 lg:grid-cols-5 gap-2 my-2">
      <div class="period-kpi">
        <p class="text-xs font-extrabold text-slate-500 uppercase">Tổng</p>
        <b>${activeTasks.length}</b>
      </div>

      <div class="period-kpi">
        <p class="text-xs font-extrabold text-slate-500 uppercase">Hoàn thành</p>
        <b class="text-[#6BCB77]">${completedTasks.length}</b>
      </div>

      <div class="period-kpi">
        <p class="text-xs font-extrabold text-slate-500 uppercase">Tổng nợ</p>
        <b class="text-[#B89400]">${totalDebtOverview}</b>
      </div>

      <div class="period-kpi">
        <p class="text-xs font-extrabold text-slate-500 uppercase">Quá hạn</p>
        <b class="text-[#FF6B6B]">${overdueTotal}</b>
      </div>

      <div class="period-kpi">
        <p class="text-xs font-extrabold text-slate-500 uppercase">Đang xử lý</p>
        <b class="text-[#4D96FF]">${doingTotal}</b>
      </div>
    </div>

    <h4>2. Biến động kỳ gần nhất</h4>

    <div class="report-line">
      <span class="report-dot dot-green"></span>
      <span>Trong kỳ đã hoàn thành ${reportNum(m.completed,"num-green")} nhiệm vụ.</span>
    </div>

    <div class="report-line">
      <span class="report-dot dot-blue"></span>
      <span>Phát sinh mới ${reportNum(m.added,"num-blue")} nhiệm vụ cần theo dõi.</span>
    </div>

    <div class="report-line">
      <span class="report-dot dot-red"></span>
      <span>
        Nợ/quá hạn cuối kỳ còn ${reportNum(totalDebtOverview,"num-red")} nhiệm vụ;
        số liệu này được dùng chung cho Mục 3.
      </span>
    </div>

    <h4>3. Chi tiết nhiệm vụ còn nợ theo từng đơn vị</h4>

    <div class="report-line">
      <span class="report-dot dot-red"></span>
      <span>
        Đơn vị cần đôn đốc nhiều nhất:
        <b>${escapeHtml(risk?.unit||"—")}</b>
        với ${reportNum(risk?.total||0,"num-red")} nhiệm vụ còn nợ.
      </span>
    </div>

    <div class="report-line">
      <span class="report-dot ${totalDebtOverview===totalDebtDetail?'dot-green':'dot-red'}"></span>
      <span>
        <b>Đối soát số liệu:</b>
        Tổng nợ Mục 1 =
        ${reportNum(totalDebtOverview,totalDebtOverview===totalDebtDetail?'num-green':'num-red')};
        Tổng nợ Mục 3 =
        ${reportNum(totalDebtDetail,totalDebtOverview===totalDebtDetail?'num-green':'num-red')}.
      </span>
    </div>

    <div class="unit-report-list">
      ${unitCards}
    </div>

    <h4>4. Nhiệm vụ dài hạn/nhiệm kỳ</h4>

    <div class="report-line">
      <span class="report-dot dot-yellow"></span>
      <span>
        Đang theo dõi ${reportNum(tenureCount,"num-yellow")}
        nhiệm vụ dài hạn/nhiệm kỳ; nhóm này cần mốc kiểm tra định kỳ theo quý hoặc 6 tháng.
      </span>
    </div>

    <h4>5. Tổ công tác 1374 và kết luận UBKT</h4>

    <div class="report-line">
      <span class="report-dot dot-blue"></span>
      <span>
        Tổ công tác 1374 đã ghi nhận
        <span class="num-blue">
          ${opinions.map(normalize1374Opinion).filter(o=>!opinionIsDeleted(o)).length}
        </span>
        thông tin phản ánh theo Quy định 1374-QĐ/TU.
      </span>
    </div>

    <div class="report-line">
      <span class="report-dot dot-yellow"></span>
      <span>
        Trong đó có
        <span class="num-yellow">
          ${opinions.map(normalize1374Opinion).filter(o=>!opinionIsDeleted(o) && o.status==="Đang rà soát").length}
        </span>
        thông tin đang rà soát, xác minh.
      </span>
    </div>

    <div class="report-line">
      <span class="report-dot dot-red"></span>
      <span>
        Có
        <span class="num-red">
          ${opinions.map(normalize1374Opinion).filter(o=>!opinionIsDeleted(o) && (o.level==="Có dấu hiệu vi phạm" || o.level==="Phức tạp, dư luận quan tâm")).length}
        </span>
        thông tin có dấu hiệu vi phạm hoặc phức tạp, dư luận quan tâm.
      </span>
    </div>

    <div class="report-line">
      <span class="report-dot dot-green"></span>
      <span>
        Đã có kết quả xử lý đối với
        <span class="num-green">
          ${opinions.map(normalize1374Opinion).filter(o=>!opinionIsDeleted(o) && o.status==="Đã có kết quả").length}
        </span>
        thông tin.
      </span>
    </div>

    <div class="report-line"><span class="report-dot dot-blue"></span><span>Giám sát thực hiện KL Thanh tra, Kiểm tra và văn bản chỉ đạo: Tổng <span class="num-blue">${filteredConclusions().length}</span>; Đã hoàn thành <span class="num-green">${filteredConclusions().filter(conclusionIsDone).length}</span>; Đang thực hiện <span class="num-blue">${filteredConclusions().filter(c=>conclusionStatus(c)==="Đang thực hiện").length}</span>; Quá hạn <span class="num-red">${filteredConclusions().filter(conclusionIsLate).length}</span>; Sắp đến hạn <span class="num-red">${filteredConclusions().filter(conclusionIsSoon).length}</span>.</span></div>
    <div class="report-line"><span class="report-dot dot-blue"></span><span>Nhóm văn bản chỉ đạo: <span class="num-blue">${filteredConclusions().filter(c=>c.group==="Văn bản chỉ đạo").length}</span>; Kết luận thanh tra: <span class="num-blue">${filteredConclusions().filter(c=>c.group==="Kết luận thanh tra").length}</span>; Kết luận kiểm tra: <span class="num-blue">${filteredConclusions().filter(c=>c.group==="Kết luận kiểm tra").length}</span>.</span></div>
    <h4>6. Kiến nghị</h4>

    <div class="report-line">
      <span class="report-dot dot-red"></span>
      <span>Giao đơn vị có nợ/quá hạn cập nhật kết quả trước kỳ giao ban gần nhất.</span>
    </div>

    <div class="report-line">
      <span class="report-dot dot-blue"></span>
      <span>Duy trì chốt kỳ hằng tuần để so sánh tăng/giảm tồn và đánh giá trách nhiệm theo đơn vị.</span>
    </div>
  `;
}

        function revealInit(){document.querySelectorAll(".reveal:not(.in)").forEach(el=>el.classList.add("in"))}

    document.addEventListener("DOMContentLoaded",()=>{
      if(getSupabaseConfig().authMode==="supabase") clearCachedBusinessData();
      populateOrganizationUnitSelects();
      if(!getConclusionState().length) seedConclusionDemoDataFromExcel();
      if(isSupabaseConfigured()) updateDbStatus("CSDL: chờ đăng nhập","db-offline");
      else updateDbStatus("CSDL: chưa cấu hình","db-offline");

      window.addEventListener("focus",()=>{
        refreshCurrentAccessProfile(true);
      });
      document.addEventListener("visibilitychange",()=>{
        if(document.visibilityState==="visible")refreshCurrentAccessProfile(true);
      });
      window.setInterval(()=>{
        refreshCurrentAccessProfile(false);
      },45000);
    });
    /* GÓI C - Tự gắn hiệu ứng còn nội dung bên trái/phải cho bảng cuộn ngang */
function updateLiquidScrollState(el){
  if(!el) return;

  const maxScroll = el.scrollWidth - el.clientWidth;
  const left = el.scrollLeft;

  if(maxScroll > 8){
    el.classList.add("liquid-scroll-x");
  }else{
    el.classList.remove("liquid-scroll-x", "scroll-left", "scroll-right");
    return;
  }

  el.classList.toggle("scroll-left", left > 6);
  el.classList.toggle("scroll-right", left < maxScroll - 6);
}

function initLiquidScrollIndicators(){
  const selectors = [
    ".pending-animated-wrap",
    ".base-org-scroll",
    ".bo-heatmap-scroll",
    ".lg-scroll",
    ".overflow-x-auto"
  ];

  const scrollers = document.querySelectorAll(selectors.join(","));

  scrollers.forEach(el=>{
    el.classList.add("liquid-scroll-x");
    updateLiquidScrollState(el);

    if(!el.dataset.liquidScrollReady){
      el.addEventListener("scroll", ()=>updateLiquidScrollState(el), {passive:true});
      el.dataset.liquidScrollReady = "1";
    }
  });
}

/* Chạy sau mỗi lần render vì bảng có thể được vẽ lại */
const originalRenderForLiquidScroll = typeof render === "function" ? render : null;

if(originalRenderForLiquidScroll && !window.__liquidScrollRenderPatched){
  window.__liquidScrollRenderPatched = true;

  render = function(){
    originalRenderForLiquidScroll();
    setTimeout(initLiquidScrollIndicators, 80);
  };
}

window.addEventListener("resize", ()=>{
  setTimeout(initLiquidScrollIndicators, 120);
});

setTimeout(initLiquidScrollIndicators, 300);
