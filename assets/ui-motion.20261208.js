(() => {
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const isDashboard = Boolean(document.getElementById("appScreen"));
  const easing = () => getComputedStyle(document.documentElement).getPropertyValue("--ease").trim();
  const duration = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--motion-base"));

  window.uiMotion = {
    scrollBehavior: () => reducedMotion.matches ? "instant" : "smooth",
    chartAnimation: () => reducedMotion.matches ? false : { duration: 400, easing: "easeOutQuart" },
    configureCharts(Chart) {
      Chart.register({
        id: "ubkt-motion",
        afterInit(chart) {
          if (!reducedMotion.matches) chart.canvas.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, easing: easing() });
        }
      });
    },
    conclusionSkeleton: () => '<div class="motion-conclusion-skeleton" role="status"><span class="sr-only">Đang tải dữ liệu…</span>' +
      '<i aria-hidden="true"></i>'.repeat(3) + '</div>',
    toastTone(title, message = "") {
      const normalize = value => value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replaceAll("đ", "d");
      const heading = normalize(title);
      const detail = normalize(message);
      if (/\b(loi|khong the|that bai|chua)\b/.test(heading)) return "danger";
      if (/\b(da|thanh cong)\b/.test(heading)) return "success";
      if (/\b(loi|khong the|that bai)\b/.test(detail)) return "danger";
      return "info";
    }
  };
  reducedMotion.addEventListener("change", ({ matches }) => {
    if (!matches) return;
    for (const animation of document.getAnimations()) animation.cancel();
    const Chart = window.Chart;
    if (!Chart) return;
    for (const chart of Object.values(Chart.instances)) {
      chart.stop();
      chart.options.animation = false;
      chart.update("none");
    }
  });
  if (!isDashboard) return;

  const nav = document.querySelector(".pm-sidebar-nav");
  const marker = document.createElement("span");
  marker.className = "motion-nav-marker";
  marker.hidden = true;
  marker.setAttribute("aria-hidden", "true");
  nav.append(marker);
  function moveMarker() {
    const item = nav.querySelector(".nav-item.active");
    const navBounds = nav.getBoundingClientRect();
    const bounds = item?.getBoundingClientRect();
    if (!bounds?.height || !navBounds.height) {
      marker.hidden = true;
      return;
    }
    marker.style.setProperty("--motion-nav-y", (bounds.top - navBounds.top + (bounds.height - 24) / 2) + "px");
    marker.hidden = false;
  }
  new ResizeObserver(moveMarker).observe(nav);

  const originalSwitchPage = window.switchPage;
  window.switchPage = function (...args) {
    const previous = activePageName();
    originalSwitchPage.apply(this, args);
    const next = activePageName();
    if (previous === next) return;
    document.getElementById("page-" + previous)?.classList.remove("motion-page-enter");
    const page = document.getElementById("page-" + next);
    if (page && !reducedMotion.matches) {
      page.classList.add("motion-page-enter");
      page.addEventListener("animationend", () => page.classList.remove("motion-page-enter"), { once: true });
    }
    moveMarker();
  };

  const groups = "#page-conclusions .conclusion-card, #page-accounts .pm-admin-table-row:not(.is-head), #page-approvals .tap-item";
  function selectRow(event) {
    const row = event.target.closest(groups);
    if (!row) return;
    const list = row.parentElement;
    list.querySelector(".motion-row-selected")?.classList.remove("motion-row-selected");
    row.classList.add("motion-row-selected");
  }
  document.getElementById("appScreen").addEventListener("click", selectRow);
  document.getElementById("appScreen").addEventListener("focusin", selectRow);

  const kpis = document.getElementById("dovKpis");
  let kpisPlayed = false;
  const counterObserver = new MutationObserver(() => {
    if (kpisPlayed || !kpis.closest(".screen")?.classList.contains("active")) return;
    const counters = [...kpis.querySelectorAll(".dov-kpi-value")].map(el => ({ el, target: Number(el.textContent) }));
    if (!counters.length || counters.some(({ target }) => !Number.isFinite(target))) return;
    kpisPlayed = true;
    counterObserver.disconnect();
    if (reducedMotion.matches) return;
    const started = performance.now();
    for (const { el } of counters) el.textContent = "0";
    function count(now) {
      const progress = reducedMotion.matches ? 1 : Math.min((now - started) / 600, 1);
      for (const { el, target } of counters) {
        if (el.isConnected) el.textContent = String(Math.round(target * progress));
      }
      if (progress < 1 && counters.some(({ el }) => el.isConnected)) requestAnimationFrame(count);
    }
    requestAnimationFrame(count);
  });
  counterObserver.observe(kpis, { childList: true });

  const grid = document.getElementById("taskExcelGrid");
  const hoverResumeDelay = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--motion-fast"));
  let scrollIdle;
  grid.addEventListener("scroll", () => {
    if (!scrollIdle) grid.classList.add("motion-grid-scrolling");
    clearTimeout(scrollIdle);
    scrollIdle = setTimeout(() => {
      scrollIdle = undefined;
      grid.classList.remove("motion-grid-scrolling");
    }, hoverResumeDelay);
  }, { passive: true });

  const workspace = document.querySelector(".task-grid-workspace");
  let fullscreen = workspace.classList.contains("is-workmode");
  new MutationObserver(() => {
    const next = workspace.classList.contains("is-workmode");
    if (next === fullscreen) return;
    fullscreen = next;
    if (!next && !reducedMotion.matches) {
      workspace.animate([{ scale: 1.02, opacity: .82 }, { scale: 1, opacity: 1 }], { duration: duration(), easing: easing() });
    }
  }).observe(workspace, { attributes: true, attributeFilter: ["class"] });
})();
