(function () {
  "use strict";

  const state = {
    activated: false,
    bound: false,
    loading: false,
    accounts: [],
    ownAccounts: [],
    selectedAccountIds: [],
    videoAccountSelection: "all",
    rangeDays: 30,
    activeTab: "overview",
    collectionSchedule: null,
    overview: null,
    videos: { items: [], total: 0, page: 1, pageSize: 50 },
    jobs: [],
    jobTimer: null,
    hadActiveJob: false,
    guideExpanded: false,
  };

  const $ = (id) => document.getElementById(id);
  const COLLECTION_SETTINGS_STORAGE_KEY = "autoflow.demo.analytics.collection-settings.v1";

  function escapeHtml(value) {
    return String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");
  }

  function formatMetric(value) {
    if (value === null || value === undefined || value === "") return "未获取";
    const number = Number(value);
    if (!Number.isFinite(number)) return "未获取";
    if (Math.abs(number) >= 10000) return `${(number / 10000).toFixed(2).replace(/\.00$/, "")}万`;
    return new Intl.NumberFormat("zh-CN").format(number);
  }

  function normalizeSelection(values, limit = Infinity) {
    return [...new Set((values || []).map((value) => String(value || "").trim()).filter(Boolean))].slice(0, limit);
  }

  function resolveVideoAccountIds(value, accounts) {
    const items = Array.isArray(accounts) ? accounts : [];
    if (value === "all") return items.map((account) => String(account.id || "")).filter(Boolean);
    return items.some((account) => String(account.id || "") === String(value || "")) ? [String(value)] : [];
  }

  function collectionActionLabel(selectedIds, ownAccounts) {
    const accounts = Array.isArray(ownAccounts) ? ownAccounts : [];
    const validSelected = [...new Set((selectedIds || []).filter((id) => accounts.some((account) => account.id === id)))];
    const count = validSelected.length || accounts.length;
    return validSelected.length === accounts.length || !validSelected.length
      ? `立即采集全部 ${count} 个账号`
      : `立即采集所选 ${count} 个账号`;
  }

  function deriveCollectorState(accounts, jobs) {
    const accountItems = Array.isArray(accounts) ? accounts : [];
    const jobItems = Array.isArray(jobs) ? jobs : [];
    if (!accountItems.length) return { mode: "first_use", kind: "waiting", title: "还没有账号", detail: "第一步先添加抖音账号，保存后会自动进入扫码和采集。", timestamp: 0 };

    const active = jobItems.find((job) => ["queued", "running"].includes(String(job.status || "")));
    if (active) {
      const message = String(active.message || "");
      if (/等待扫码|扫码确认|完成扫码/.test(message)) {
        return { mode: "awaiting_scan", kind: "progress", title: "等待手机扫码确认", detail: "请在打开的抖音窗口扫码，并在手机上确认登录。", timestamp: active.startedAt || active.createdAt || 0 };
      }
      if (/扫码成功|登录态已确认/.test(message)) {
        return { mode: "collecting", kind: "progress", title: "扫码成功，正在采集", detail: "登录已经确认，作品数据正在更新，请不要重复点击。", timestamp: active.startedAt || active.createdAt || 0 };
      }
      return { mode: "collecting", kind: "progress", title: active.status === "queued" ? "采集任务正在排队" : "正在采集账号数据", detail: message || "采集完成后页面会自动更新状态。", timestamp: active.startedAt || active.createdAt || 0 };
    }

    const latest = jobItems[0];
    if (latest && latest.status === "failed" && /未检测到抖音登录态|重新扫码|扫码未完成/.test(String(latest.message || ""))) {
      return { mode: "login_required", kind: "error", title: "共享采集账号需要重新扫码", detail: "上次没有确认登录，历史数据仍然保留；重新扫码后再采集即可。", timestamp: latest.finishedAt || latest.createdAt || 0 };
    }

    const completed = jobItems.find((job) => job.status === "completed");
    const completedAccount = accountItems.some((account) => account.status === "completed" && Number(account.lastCollectedAt || 0) > 0);
    if (completed || completedAccount) {
      const timestamp = completed?.finishedAt || Math.max(...accountItems.map((account) => Number(account.lastCollectedAt || 0)), 0);
      return { mode: "ready", kind: "success", title: "共享采集账号最近验证成功", detail: "当前数据已更新；登录失效时页面会提醒重新扫码。", timestamp };
    }

    return { mode: "first_use", kind: "waiting", title: "账号已添加，等待首次采集", detail: "下一步完成扫码，系统会自动采集并显示数据。", timestamp: 0 };
  }

  function formatDateTime(timestamp) {
    const value = Number(timestamp || 0);
    if (!value) return "尚未记录";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "尚未记录";
    return new Intl.DateTimeFormat("zh-CN", { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }).format(date).replaceAll("/", "-");
  }

  function collectionRangeText(options = {}) {
    const mode = String(options.rangeMode || "365d");
    if (mode === "custom") return `${options.startDate || "?"} 至 ${options.endDate || "?"}`;
    return ({ "30d": "近 30 天", "90d": "近 90 天", "365d": "近 1 年", all: "全部历史" })[mode] || "近 1 年";
  }

function jobKindText(kind) {
  return ({ initial: "首次采集", manual: "手动采集", daily: "每日自动采集", weekly: "每周自动采集" })[kind] || "采集任务";
}

  function parseBatchLines(text, accountKind = "own") {
    return String(text || "")
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line, index) => {
        const parts = line.split(/\s*[|｜]\s*/);
        const url = parts.find((part) => /^https?:\/\//i.test(part)) || "";
        const name = parts.find((part) => part !== url && part.trim()) || `抖音账号${index + 1}`;
        return url ? { platform: "douyin", name: name.trim(), homepageUrl: url.trim(), accountKind } : null;
      })
      .filter(Boolean);
  }

  function normalizeCollectionOptions(input = {}) {
    const allowed = new Set(["30d", "90d", "365d", "all", "custom"]);
    const rangeMode = allowed.has(String(input.rangeMode || "")) ? String(input.rangeMode) : "365d";
    const startDate = rangeMode === "custom" ? String(input.startDate || "").trim() : "";
    const endDate = rangeMode === "custom" ? String(input.endDate || "").trim() : "";
    if (rangeMode === "custom" && (!startDate || !endDate)) throw new Error("自定义采集范围需要填写开始和结束日期。");
    if (rangeMode === "custom" && startDate > endDate) throw new Error("采集开始日期不能晚于结束日期。");
    return { rangeMode, startDate, endDate, incremental: input.incremental !== false };
  }

  function saveCollectionOptions(storage, options) {
    const normalized = normalizeCollectionOptions(options);
    storage.setItem(COLLECTION_SETTINGS_STORAGE_KEY, JSON.stringify(normalized));
    return normalized;
  }

  function loadCollectionOptions(storage) {
    try {
      const raw = storage?.getItem(COLLECTION_SETTINGS_STORAGE_KEY);
      if (!raw) return null;
      return normalizeCollectionOptions(JSON.parse(raw));
    } catch (_) {
      return null;
    }
  }

  function currentCollectionOptions() {
    return normalizeCollectionOptions({
      rangeMode: $("analyticsCollectionRange")?.value || "365d",
      startDate: $("analyticsCollectionStartDate")?.value || "",
      endDate: $("analyticsCollectionEndDate")?.value || "",
      incremental: $("analyticsIncremental")?.checked !== false,
    });
  }

  function syncCustomRangeVisibility() {
    const customRange = $("analyticsCustomRange");
    if (customRange) customRange.hidden = $("analyticsCollectionRange")?.value !== "custom";
  }

  function setCollectionSettingsStatus(message = "") {
    const status = $("analyticsCollectionSettingsStatus");
    if (status) status.textContent = message;
  }

  function restoreCollectionSettings() {
    const saved = loadCollectionOptions(window.localStorage);
    if (!saved) return;
    const range = $("analyticsCollectionRange");
    const startDate = $("analyticsCollectionStartDate");
    const endDate = $("analyticsCollectionEndDate");
    const incremental = $("analyticsIncremental");
    if (range) range.value = saved.rangeMode;
    if (startDate) startDate.value = saved.startDate;
    if (endDate) endDate.value = saved.endDate;
    if (incremental) incremental.checked = saved.incremental;
    syncCustomRangeVisibility();
    setCollectionSettingsStatus("已恢复上次保存的设置");
  }

  function saveCollectionSettings() {
    const options = currentCollectionOptions();
    try {
      saveCollectionOptions(window.localStorage, options);
      setCollectionSettingsStatus("已保存，下次打开仍按此设置");
    } catch (_) {
      throw new Error("保存采集设置失败，请检查浏览器是否允许本地保存。");
    }
  }

  function setCollectionTimeStatus(message = "") {
    const status = $("analyticsCollectionTimeStatus");
    if (status) status.textContent = message;
  }

  function renderCollectionAction() {
    const button = $("analyticsRefreshBtn");
    if (!button || button.disabled) return;
    button.textContent = collectionActionLabel(state.selectedAccountIds, state.ownAccounts);
  }

  function renderCollectionSchedule() {
    const schedule = state.collectionSchedule || {};
    const input = $("analyticsCollectionTime");
    const summary = $("analyticsCollectionScheduleSummary");
    const collectTime = String(schedule.collectTime || "00:30");
    const accountCount = Math.max(0, Number(schedule.enabledAccountCount || 0));
    if (input) input.value = collectTime;
    if (summary) summary.textContent = `每天 ${collectTime} 自动采集所有已启用账号（${accountCount} 个）。只更新新作品，并回查最近 2 天；登录失效会保留旧数据并提醒重新扫码。`;
  }

  async function loadCollectionSchedule() {
    const payload = await api("/api/analytics/collection-schedule");
    state.collectionSchedule = payload.schedule || null;
    renderCollectionSchedule();
  }

  async function saveCollectionSchedule() {
    const button = $("analyticsSaveCollectionTimeBtn");
    const input = $("analyticsCollectionTime");
    const collectTime = String(input?.value || "").trim();
    if (button) {
      button.disabled = true;
      button.textContent = "正在保存...";
    }
    try {
      const payload = await api("/api/analytics/collection-schedule", { method: "POST", body: JSON.stringify({ collectTime }) });
      state.collectionSchedule = payload.schedule || null;
      renderCollectionSchedule();
      const accountCount = Math.max(0, Number(state.collectionSchedule?.enabledAccountCount || 0));
      const message = `已保存：每天 ${state.collectionSchedule?.collectTime || collectTime} 自动采集 ${accountCount} 个启用账号，明天开始生效。`;
      setCollectionTimeStatus(message);
      setNotice("success", "自动采集时间已保存", message);
    } catch (error) {
      showError(error);
    } finally {
      if (button) {
        button.disabled = false;
        button.textContent = "保存自动时间";
      }
    }
  }

  async function api(path, options = {}) {
    const response = await fetch(path, {
      ...options,
      headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok || !payload.ok) throw new Error(payload.error || `请求失败（HTTP ${response.status}）`);
    return payload;
  }

  function queryString(extra = {}, accountIds = state.selectedAccountIds) {
    const params = new URLSearchParams();
    params.set("rangeDays", String(state.rangeDays));
    if (accountIds.length) params.set("accountIds", accountIds.join(","));
    Object.entries(extra).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") params.set(key, String(value));
    });
    return params.toString();
  }

  function setNotice(kind, title, detail) {
    const notice = $("analyticsNotice");
    const titleNode = $("analyticsNoticeTitle");
    const detailNode = $("analyticsNoticeDetail");
    if (!notice || !titleNode || !detailNode) return;
    notice.className = `analytics-notice is-${kind}`;
    notice.hidden = false;
    titleNode.textContent = title;
    detailNode.textContent = detail;
  }

  function clearNotice() {
    const notice = $("analyticsNotice");
    if (notice) notice.hidden = true;
  }

  function empty(message) {
    return `<div class="analytics-empty">${escapeHtml(message)}</div>`;
  }

  function statusText(status) {
    return ({ queued: "等待中", running: "采集中", completed: "已完成", failed: "失败", idle: "未采集", collecting: "采集中" })[status] || status || "未知";
  }

  function syncAccountSelect() {
    const menu = $("analyticsAccountSelect");
    const trigger = $("analyticsAccountPickerBtn");
    if (!state.selectedAccountIds.length) state.selectedAccountIds = state.ownAccounts.map((account) => account.id);
    renderCollectionAction();
    if (!menu || !trigger) return;
    menu.innerHTML = state.ownAccounts.length
      ? state.ownAccounts.map((account) => `<label><input type="checkbox" value="${escapeHtml(account.id)}" data-overview-account ${state.selectedAccountIds.includes(account.id) ? "checked" : ""} /><span>${escapeHtml(account.name)}</span></label>`).join("")
      : empty("还没有自己的账号。");
    const selectedNames = state.ownAccounts.filter((account) => state.selectedAccountIds.includes(account.id));
    trigger.textContent = selectedNames.length === state.ownAccounts.length
      ? `全部自己的账号（${state.ownAccounts.length}）`
      : `已选择 ${selectedNames.length} 个账号`;
    menu.querySelectorAll("[data-overview-account]").forEach((input) => input.addEventListener("change", async () => {
      const checked = [...menu.querySelectorAll("[data-overview-account]:checked")].map((item) => item.value);
      if (!checked.length) {
        input.checked = true;
        setNotice("warning", "至少保留一个账号", "账号总览需要选择至少一个自己的账号。");
        return;
      }
      state.selectedAccountIds = checked;
      syncAccountSelect();
      try { await loadOverview(); } catch (error) { showError(error); }
    }));
  }

  function syncVideoAccountSelect() {
    const select = $("analyticsVideoAccountSelect");
    if (!select) return;
    if (state.videoAccountSelection !== "all" && !state.accounts.some((account) => account.id === state.videoAccountSelection)) {
      state.videoAccountSelection = "all";
    }
    const ownOptions = state.accounts.filter((account) => account.accountKind === "own").map((account) => `<option value="${escapeHtml(account.id)}">${escapeHtml(account.name)}</option>`).join("");
    const benchmarkOptions = state.accounts.filter((account) => account.accountKind !== "own").map((account) => `<option value="${escapeHtml(account.id)}">${escapeHtml(account.name)}</option>`).join("");
    select.innerHTML = `<option value="all">全部账号（${state.accounts.length}）</option>${ownOptions ? `<optgroup label="自己的账号">${ownOptions}</optgroup>` : ""}${benchmarkOptions ? `<optgroup label="对标账号">${benchmarkOptions}</optgroup>` : ""}`;
    select.value = state.videoAccountSelection;
  }

  async function loadAccounts() {
    const payload = await api("/api/analytics/accounts");
    state.accounts = payload.items || [];
    state.ownAccounts = state.accounts.filter((item) => item.accountKind === "own");
    state.selectedAccountIds = state.selectedAccountIds.filter((id) => state.ownAccounts.some((item) => item.id === id));
    syncAccountSelect();
    syncVideoAccountSelect();
    renderComparePicker();
    renderCollectorExperience();
  }

  function renderMetrics() {
    const totals = state.overview?.totals || {};
    const cards = [
      ["账号数", state.overview?.accounts?.length ?? state.selectedAccountIds.length, "当前筛选范围"],
      ["发布作品", totals.works ?? 0, `近 ${state.rangeDays} 天`],
      ["粉丝总数", totals.followers, "平台成功返回的数据"],
      ["当前作品互动", totals.interactions, "来自当前作品"],
    ];
    $("analyticsMetricGrid").innerHTML = cards.map(([label, value, hint]) => `
      <article class="analytics-metric-card">
        <span>${label}</span><strong>${formatMetric(value)}</strong><small>${escapeHtml(hint)}</small>
      </article>`).join("");
  }

  function trendDisplayState(trends) {
    const points = (trends || []).filter((item) => item.interactions !== null && item.interactions !== undefined);
    const snapshotCount = new Set(points.map((item) => String(item.date || ""))).size;
    const hasChangedValue = new Set(points.map((item) => Number(item.interactions))).size >= 2;
    return {
      points,
      snapshotCount,
      hasChangedValue,
      shouldRenderChart: snapshotCount >= 3 && hasChangedValue,
    };
  }

  function trendInsufficientMessage(display) {
    if (!display.snapshotCount) return "目前还没有有效的历史互动快照。完成至少 3 次采集并出现变化后，这里才会显示增长或下降曲线。";
    if (display.snapshotCount < 3) {
      const remaining = 3 - display.snapshotCount;
      const sameValue = display.snapshotCount > 1 && !display.hasChangedValue;
      return `目前只有 ${display.snapshotCount} 次采集记录${sameValue ? "，而且两次的历史互动快照相同" : ""}。继续完成至少 ${remaining} 次采集${sameValue ? "并产生变化" : ""}后，这里才会显示增长或下降曲线。`;
    }
    return "目前已有足够的采集记录，但历史互动快照尚未发生变化。采集到变化后，这里才会显示增长或下降曲线。";
  }

  function renderCollectorExperience() {
    const collector = deriveCollectorState(state.accounts, state.jobs);
    const status = $("analyticsCollectorStatus");
    const title = $("analyticsCollectorStatusTitle");
    const detail = $("analyticsCollectorStatusDetail");
    const meta = $("analyticsCollectorStatusMeta");
    const loginButton = $("analyticsCollectorLoginBtn");
    const guideButton = $("analyticsGuideToggleBtn");
    const onboarding = $("analyticsOnboarding");
    if (!status || !title || !detail || !meta || !onboarding) return;

    status.className = `analytics-status-bar is-${collector.kind}`;
    title.textContent = collector.title;
    detail.textContent = collector.detail;
    meta.textContent = collector.timestamp ? `最近状态：${formatDateTime(collector.timestamp)}` : "首次采集尚未完成";

    const fullGuideRequired = ["first_use", "awaiting_scan", "collecting", "login_required"].includes(collector.mode);
    onboarding.hidden = !(fullGuideRequired || state.guideExpanded);
    const closeButton = $("analyticsOnboardingCloseBtn");
    if (closeButton) closeButton.hidden = fullGuideRequired;
    if (guideButton) {
      guideButton.textContent = onboarding.hidden ? "查看使用步骤" : "收起使用步骤";
      guideButton.hidden = fullGuideRequired;
    }

    if (loginButton) {
      loginButton.hidden = collector.mode === "first_use" && !state.accounts.length;
      loginButton.disabled = ["awaiting_scan", "collecting"].includes(collector.mode);
      loginButton.textContent = collector.mode === "awaiting_scan" ? "等待扫码" : collector.mode === "collecting" ? "正在采集" : "重新扫码";
    }

    const stepStates = {
      first_use: [state.accounts.length ? "done" : "active", state.accounts.length ? "active" : "waiting", "waiting", "waiting"],
      awaiting_scan: ["done", "active", "waiting", "waiting"],
      collecting: ["done", "done", "active", "waiting"],
      ready: ["done", "done", "done", "done"],
      login_required: ["done", "error", "waiting", "done"],
    }[collector.mode] || ["waiting", "waiting", "waiting", "waiting"];
    [...onboarding.querySelectorAll("[data-onboarding-step]")].forEach((step, index) => {
      step.className = `is-${stepStates[index]}`;
    });

    const primary = $("analyticsOnboardingPrimaryBtn");
    const hint = $("analyticsOnboardingHint");
    if (primary) {
      primary.dataset.action = !state.accounts.length ? "add" : collector.mode === "ready" ? "refresh" : collector.mode === "collecting" ? "jobs" : collector.mode === "awaiting_scan" ? "check" : "login";
      primary.textContent = ({ add: "添加第一个账号", refresh: "立即采集", jobs: "查看采集任务", check: "检查扫码状态", login: "重新扫码" })[primary.dataset.action];
    }
    if (hint) {
      hint.textContent = collector.mode === "ready" ? "日常使用只需选择账号和查看周期。" : collector.detail;
    }
  }

  function renderTrendChart() {
    const host = $("analyticsTrendChart");
    const display = trendDisplayState(state.overview?.trends || []);
    const { points } = display;
    if (!display.shouldRenderChart) {
      const snapshots = points.slice(-3).map((item) => `<span><time>${escapeHtml(item.date || "未记录日期")}</time><b>快照互动 ${formatMetric(item.interactions)}</b></span>`).join("");
      host.innerHTML = `<div class="analytics-trend-insufficient">
        <strong>暂无法判断趋势</strong>
        <p>${escapeHtml(trendInsufficientMessage(display))}</p>
        ${snapshots ? `<div class="analytics-trend-snapshots">${snapshots}</div>` : ""}
      </div>`;
      return;
    }
    const width = 760;
    const height = 250;
    const padding = 34;
    const values = points.map((item) => Number(item.interactions || 0));
    const max = Math.max(...values, 1);
    const min = Math.min(...values, 0);
    const span = Math.max(1, max - min);
    const coords = points.map((item, index) => {
      const x = padding + (index * (width - padding * 2)) / Math.max(1, points.length - 1);
      const y = height - padding - ((Number(item.interactions || 0) - min) / span) * (height - padding * 2);
      return { x, y, item };
    });
    const line = coords.map((point) => `${point.x.toFixed(1)},${point.y.toFixed(1)}`).join(" ");
    host.innerHTML = `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="互动量趋势图">
      <defs><linearGradient id="analyticsArea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3c7af2" stop-opacity=".28"/><stop offset="1" stop-color="#3c7af2" stop-opacity=".02"/></linearGradient></defs>
      <line x1="${padding}" y1="${height - padding}" x2="${width - padding}" y2="${height - padding}" stroke="#dce4f1"/>
      <polygon points="${padding},${height - padding} ${line} ${width - padding},${height - padding}" fill="url(#analyticsArea)"/>
      <polyline points="${line}" fill="none" stroke="#3475ed" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
      ${coords.map((point) => `<circle cx="${point.x}" cy="${point.y}" r="4" fill="#fff" stroke="#3475ed" stroke-width="3"><title>${escapeHtml(point.item.date)}：${formatMetric(point.item.interactions)}</title></circle>`).join("")}
      <text x="${padding}" y="${height - 10}" fill="#7a869b" font-size="12">${escapeHtml(points[0].date)}</text>
      <text x="${width - padding}" y="${height - 10}" text-anchor="end" fill="#7a869b" font-size="12">${escapeHtml(points.at(-1).date)}</text>
    </svg>`;
  }

  function renderVideoTitle(item) {
    const title = escapeHtml(item.title || "未填写标题");
    const videoUrl = String(item.videoUrl || "").trim();
    if (!videoUrl) return `<span class="analytics-video-title-text">${title}</span>`;
    return `<button class="analytics-video-title-link" type="button" style="background:none;border:0;padding:0;font:inherit;cursor:pointer;text-align:left;" data-demo-play-video="${escapeHtml(videoUrl)}" data-demo-play-title="${title}" title="打开演示成片预览">${title}</button>`;
  }

  function videoRows(items, editable = false) {
    if (!items.length) return empty("当前筛选下没有作品。完成采集后会显示在这里。");
    const tableClass = editable ? "analytics-table--details" : "analytics-table--overview";
    const actionHeader = editable ? "<th>操作</th>" : "";
    const tableColumns = editable
      ? `<colgroup><col class="analytics-video-col-published" /><col class="analytics-video-col-account" /><col /><col class="analytics-video-col-type-details" /><col class="analytics-video-col-metric" /><col class="analytics-video-col-metric" /><col class="analytics-video-col-metric" /><col class="analytics-video-col-metric" /><col class="analytics-video-col-action" /></colgroup>`
      : `<colgroup><col class="analytics-video-col-published" /><col class="analytics-video-col-account" /><col /><col class="analytics-video-col-type-overview" /><col class="analytics-video-col-metric" /><col class="analytics-video-col-metric" /><col class="analytics-video-col-metric" /><col class="analytics-video-col-metric" /></colgroup>`;
    return `<table class="analytics-table ${tableClass}">${tableColumns}<thead><tr><th>发布时间</th><th>账号</th><th>标题</th><th>类型</th><th class="analytics-video-metric">点赞</th><th class="analytics-video-metric">评论</th><th class="analytics-video-metric">收藏</th><th class="analytics-video-metric">转发</th>${actionHeader}</tr></thead><tbody>
      ${items.map((item) => `<tr>
        <td class="analytics-video-published">${escapeHtml(item.publishedAt || "未记录")}</td>
        <td class="analytics-video-account" title="${escapeHtml(item.accountName || "")}">${escapeHtml(item.accountName)}</td>
        <td class="analytics-video-title-cell">${renderVideoTitle(item)}</td>
        <td class="analytics-video-type-cell">${editable ? `<input class="analytics-type-input" value="${escapeHtml(item.videoType)}" placeholder="未分类" data-video-type-input="${escapeHtml(item.id)}" />` : `<span class="analytics-video-type-tag">${escapeHtml(item.videoType || "未分类")}</span>`}</td>
        <td class="analytics-video-metric">${formatMetric(item.likeCount)}</td><td class="analytics-video-metric">${formatMetric(item.commentCount)}</td><td class="analytics-video-metric">${formatMetric(item.collectCount)}</td><td class="analytics-video-metric">${formatMetric(item.shareCount)}</td>
        ${editable ? `<td class="analytics-video-action"><button class="ghost-btn" type="button" data-save-video-type="${escapeHtml(item.id)}">保存类型</button></td>` : ""}
      </tr>`).join("")}</tbody></table>`;
  }

  function renderInsights() {
    const items = state.overview?.insights || [];
    $("analyticsInsights").innerHTML = items.length
      ? items.map((item) => `<article class="analytics-insight"><strong>${escapeHtml(item.title)}</strong><p>${escapeHtml(item.detail)}</p></article>`).join("")
      : empty("当前样本还不足以给出可靠结论，系统不会凑数生成建议。");
  }

  function renderAccountPerformance() {
    const host = $("analyticsAccountPerformance");
    if (!host) return;
    const accounts = state.overview?.accounts || [];
    host.innerHTML = accounts.length ? accounts.map((account, index) => `<article class="analytics-account-row">
      <span class="analytics-account-rank">${index + 1}</span>
      ${account.avatarUrl ? `<img src="${escapeHtml(account.avatarUrl)}" alt="" />` : ""}
      <div><strong>${escapeHtml(account.name)}</strong><small>${account.works} 条作品 · 互动 ${formatMetric(account.interactions)}</small></div>
      <span class="analytics-account-state is-${escapeHtml(account.status)}">${statusText(account.status)}</span>
    </article>`).join("") : empty("当前筛选下没有账号数据。");
  }

  function renderOverview() {
    renderMetrics();
    renderTrendChart();
    renderAccountPerformance();
    renderInsights();
    $("analyticsTopVideos").innerHTML = videoRows(state.overview?.topVideos || []);
  }

  async function loadOverview() {
    if (!state.ownAccounts.length) {
      state.overview = { totals: { followers: null, works: 0, views: null, interactions: null }, trends: [], topVideos: [], insights: [] };
      renderOverview();
      renderCollectorExperience();
      return;
    }
    const payload = await api(`/api/analytics/overview?${queryString()}`);
    state.overview = payload;
    renderOverview();
    renderCollectorExperience();
  }

  async function loadVideos(page = 1) {
    const keyword = $("analyticsVideoKeyword")?.value.trim() || "";
    const videoType = $("analyticsVideoTypeFilter")?.value.trim() || "";
    const sort = $("analyticsVideoSort")?.value || "published";
    const videoAccountIds = resolveVideoAccountIds(state.videoAccountSelection, state.accounts);
    const payload = await api(`/api/analytics/videos?${queryString({ page, pageSize: 50, keyword, videoType, sort }, videoAccountIds)}`);
    state.videos = payload;
    $("analyticsVideoTable").innerHTML = videoRows(payload.items || [], true);
    const selectedAccount = state.videoAccountSelection === "all" ? null : state.accounts.find((account) => account.id === state.videoAccountSelection);
    const result = $("analyticsVideoFilterResult");
    if (result) result.textContent = `${selectedAccount ? `当前账号：${selectedAccount.name}` : `全部账号（${state.accounts.length}）`} · 共 ${payload.total || 0} 条作品`;
    bindVideoTypeButtons();
    const totalPages = Math.max(1, Math.ceil((payload.total || 0) / (payload.pageSize || 50)));
    $("analyticsPagination").innerHTML = `<button class="ghost-btn" type="button" data-analytics-page="${Math.max(1, payload.page - 1)}" ${payload.page <= 1 ? "disabled" : ""}>上一页</button><span>第 ${payload.page} / ${totalPages} 页，共 ${payload.total} 条</span><button class="ghost-btn" type="button" data-analytics-page="${Math.min(totalPages, payload.page + 1)}" ${payload.page >= totalPages ? "disabled" : ""}>下一页</button>`;
    document.querySelectorAll("[data-analytics-page]").forEach((button) => button.addEventListener("click", () => loadVideos(Number(button.dataset.analyticsPage)).catch(showError)));
  }

  function bindVideoTypeButtons() {
    document.querySelectorAll("[data-save-video-type]").forEach((button) => {
      button.addEventListener("click", async () => {
        const id = button.dataset.saveVideoType;
        const input = document.querySelector(`[data-video-type-input="${CSS.escape(id)}"]`);
        button.disabled = true;
        button.textContent = "保存中...";
        try {
          await api(`/api/analytics/videos/${encodeURIComponent(id)}/type`, { method: "POST", body: JSON.stringify({ videoType: input?.value || "" }) });
          setNotice("success", "视频类型已保存", "筛选和对比会使用新的类型标签。");
          button.textContent = "已保存";
        } catch (error) {
          showError(error);
          button.textContent = "保存类型";
        } finally {
          button.disabled = false;
        }
      });
    });
  }

  function renderComparePicker() {
    const host = $("analyticsComparePicker");
    if (!host) return;
    host.innerHTML = state.accounts.length ? state.accounts.map((account) => `<label><input type="checkbox" value="${escapeHtml(account.id)}" data-compare-account /><span>${escapeHtml(account.name)} · ${account.accountKind === "own" ? "自己的账号" : "对标账号"}</span></label>`).join("") : empty("请先添加账号。");
    host.querySelectorAll("[data-compare-account]").forEach((input) => input.addEventListener("change", () => {
      const selected = [...host.querySelectorAll("[data-compare-account]:checked")];
      if (selected.length > 5) {
        input.checked = false;
        setNotice("warning", "最多选择 5 个账号", "请取消一个账号后再选择。");
      }
    }));
  }

  async function loadComparison() {
    const ids = normalizeSelection([...document.querySelectorAll("[data-compare-account]:checked")].map((input) => input.value), 5);
    if (!ids.length) throw new Error("请先选择要对比的账号，最多 5 个。 ");
    const payload = await api(`/api/analytics/compare?${new URLSearchParams({ rangeDays: String(state.rangeDays), accountIds: ids.join(",") })}`);
    $("analyticsCompareResult").innerHTML = (payload.accounts || []).map((account) => `<article class="analytics-card"><h4>${escapeHtml(account.name)}</h4><p>${account.accountKind === "own" ? "自己的账号" : "对标账号"}</p><div class="analytics-compare-metrics"><span>粉丝 <strong>${formatMetric(account.followers)}</strong></span><span>作品 <strong>${formatMetric(account.works)}</strong></span><span>互动 <strong>${formatMetric(account.interactions)}</strong></span></div></article>`).join("") || empty("没有可对比的数据。");
  }

  function renderJobs() {
    const host = $("analyticsJobsList");
    if (!state.jobs.length) {
      host.innerHTML = empty("暂无采集任务。添加账号或点击立即刷新后会出现任务记录。");
      return;
    }
    host.innerHTML = `<div class="analytics-job-list">${state.jobs.map((job) => {
      const percent = job.total ? Math.round(((job.completed + job.failed) / job.total) * 100) : 0;
      const accountNames = (job.accountIds || []).map((id) => state.accounts.find((account) => account.id === id)?.name || id);
      const accountSummary = accountNames.length > 2 ? `${accountNames.slice(0, 2).join("、")} 等 ${accountNames.length} 个账号` : accountNames.join("、") || "未记录账号";
      const shownPercent = job.status === "running" && percent === 0 ? 12 : percent;
      return `<article class="analytics-job is-${escapeHtml(job.status)}">
        <div class="analytics-job-head"><div><strong>${statusText(job.status)}</strong><span>${jobKindText(job.kind)} · ${job.completed + job.failed}/${job.total}</span></div><time>${formatDateTime(job.createdAt)}</time></div>
        <div class="analytics-job-context"><span>账号：${escapeHtml(accountSummary)}</span><span>范围：${escapeHtml(collectionRangeText(job.collectionOptions))}</span><span>${job.collectionOptions?.incremental ? "增量更新" : "完整采集"}</span></div>
        <div class="analytics-job-progress"><i style="width:${shownPercent}%"></i></div>
        <p>${escapeHtml(job.message || "等待采集")}</p>
      </article>`;
    }).join("")}</div>`;
  }

  async function loadJobs() {
    const wasActive = state.hadActiveJob;
    const payload = await api("/api/analytics/jobs");
    state.jobs = payload.items || [];
    renderJobs();
    const active = state.jobs.some((job) => ["queued", "running"].includes(job.status));
    state.hadActiveJob = active;
    renderCollectorExperience();
    clearTimeout(state.jobTimer);
    if (active) state.jobTimer = setTimeout(() => loadJobs().catch(showError), 2500);
    if (wasActive && !active) {
      await loadAccounts();
      await loadOverview();
      if (state.activeTab === "videos") await loadVideos(1);
    }
  }

  function openModal(content) {
    const host = $("analyticsModalHost");
    host.innerHTML = content;
    document.body?.classList.add("modal-open");
    host.querySelectorAll("[data-close-analytics-modal]").forEach((button) => button.addEventListener("click", closeModal));
  }

  function closeModal() {
    $("analyticsModalHost").innerHTML = "";
    document.body?.classList.remove("modal-open");
  }

  function openAddAccountModal() {
    openModal(`<section class="analytics-modal" role="dialog" aria-modal="true" aria-labelledby="analyticsAddTitle">
      <h4 id="analyticsAddTitle">添加抖音账号</h4><p>第一次保存账号后会自动打开抖音登录窗口；扫码成功后系统继续采集。以后添加账号会直接复用这份登录。</p>
      <div class="analytics-modal-form">
        <label>账号用途<select id="analyticsAddKind"><option value="own">自己的账号（默认展示）</option><option value="benchmark">对标账号（仅对比和选题使用）</option></select></label>
        <label>单个账号名称（批量时可不填）<input id="analyticsAddName" placeholder="例如：品牌官方账号" /></label>
        <label>抖音主页链接<span class="analytics-field-help">支持完整主页链接或 v.douyin.com 短链接</span><textarea id="analyticsAddLinks" rows="6" placeholder="https://v.douyin.com/...\n或：账号A | https://www.douyin.com/user/..."></textarea></label>
        <label>批量导入 Excel / CSV（可选）<input id="analyticsExcelFile" type="file" accept=".xlsx,.csv" /></label>
        <div class="analytics-import-template-row"><span>示例列：平台｜账号名称｜主页链接</span><button class="ghost-btn" type="button" data-demo-analytics-template>下载示例模板</button></div>
      </div>
      <p class="analytics-modal-error" id="analyticsAddError" hidden></p>
      <div class="analytics-modal-actions"><button class="ghost-btn" type="button" data-close-analytics-modal>取消</button><button class="primary-btn" id="analyticsAddSubmitBtn" type="button">保存并自动登录采集</button></div>
    </section>`);
    $("analyticsAddSubmitBtn").addEventListener("click", submitAccounts);
  }

  function fileDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = () => reject(new Error("Excel 文件读取失败"));
      reader.readAsDataURL(file);
    });
  }

  async function submitAccounts() {
    const button = $("analyticsAddSubmitBtn");
    const errorNode = $("analyticsAddError");
    const kind = $("analyticsAddKind").value;
    const file = $("analyticsExcelFile").files?.[0];
    const text = $("analyticsAddLinks").value.trim();
    const name = $("analyticsAddName").value.trim();
    button.disabled = true;
    button.textContent = "保存中...";
    if (errorNode) {
      errorNode.hidden = true;
      errorNode.textContent = "";
    }
    try {
      const collectionOptions = currentCollectionOptions();
      let payload;
      if (file) {
        payload = await api("/api/analytics/import-accounts", { method: "POST", body: JSON.stringify({ fileName: file.name, dataUrl: await fileDataUrl(file), accountKind: kind, collectionOptions }) });
      } else {
        let items = parseBatchLines(text, kind);
        if (items.length === 1 && name) items[0].name = name;
        if (!items.length) throw new Error("请填写有效的抖音主页链接，或选择 Excel 文件。");
        payload = await api("/api/analytics/accounts", { method: "POST", body: JSON.stringify({ items, collectionOptions }) });
      }
      closeModal();
      state.guideExpanded = true;
      setNotice("success", "账号已保存，正在后台采集", `已加入 ${payload.accounts?.length || payload.savedCount || 0} 个账号；任务将使用共享采集登录和当前采集范围。`);
      await loadAccounts();
      await loadJobs();
      await loadOverview();
    } catch (error) {
      if (errorNode) {
        errorNode.textContent = error?.message || "添加账号失败，请稍后重试。";
        errorNode.hidden = false;
      }
        showError(error);
        button.disabled = false;
        button.textContent = "保存并自动登录采集";
      }
  }

  function openManageAccounts() {
    const rows = state.accounts.map((account) => {
      const accountId = escapeHtml(account.id);
      const accountKind = account.accountKind === "own" ? "own" : "benchmark";
      const typeControl = account.status === "collecting"
        ? `<button class="ghost-btn" type="button" disabled>采集中，完成后再修改</button>`
        : `<label class="analytics-account-kind-control"><span>账号类型</span><select data-analytics-account-kind="${accountId}"><option value="own"${accountKind === "own" ? " selected" : ""}>自己的账号</option><option value="benchmark"${accountKind === "benchmark" ? " selected" : ""}>对标账号</option></select></label><button class="ghost-btn" type="button" data-save-analytics-account-kind="${accountId}">保存类型</button>`;
      return `<article class="analytics-manage-row"><div><strong>${escapeHtml(account.name)}</strong><span>${accountKind === "own" ? "自己的账号" : "对标账号"} · 共用采集登录 · ${statusText(account.status)} · ${account.videoCount} 条作品</span></div><div class="analytics-manage-actions">${typeControl}<button class="ghost-btn danger-btn" type="button" data-delete-analytics-account="${accountId}">永久删除</button></div></article>`;
    }).join("");
    openModal(`<section class="analytics-modal" role="dialog" aria-modal="true"><h4>管理账号</h4><p>永久删除会同时删除该账号的作品、历史快照和专属采集任务，无法恢复。</p><div class="analytics-manage-list">${rows || empty("暂无账号")}</div><div class="analytics-modal-actions"><button class="ghost-btn" type="button" data-close-analytics-modal>关闭</button></div></section>`);
    document.querySelectorAll("[data-delete-analytics-account]").forEach((button) => button.addEventListener("click", () => beginDelete(button.dataset.deleteAnalyticsAccount)));
    document.querySelectorAll("[data-save-analytics-account-kind]").forEach((button) => button.addEventListener("click", () => updateAnalyticsAccountKind(button.dataset.saveAnalyticsAccountKind)));
  }

  async function loginSharedCollector() {
    const account = state.accounts.find((item) => item.enabled);
    if (!account) {
      setNotice("warning", "请先添加一个目标账号", "共享登录任务需要一个主页来完成首次登录和采集。");
      return;
    }
    const button = $("analyticsCollectorLoginBtn");
    button.disabled = true;
    button.textContent = "正在启动登录窗口...";
    setNotice("info", "等待共享采集账号扫码", "请在弹出的抖音窗口扫码并在手机上确认；这份登录会用于所有目标主页。 ");
    try {
      const payload = await api("/api/analytics/refresh", { method: "POST", body: JSON.stringify({ accountIds: [account.id], collectionOptions: currentCollectionOptions() }) });
      setNotice("info", "共享登录任务已创建", `任务 ${payload.job.id} 已加入队列；完成扫码后会顺便更新“${account.name}”。`);
      await loadJobs();
    } catch (error) {
      showError(error);
    } finally {
      button.disabled = false;
      button.textContent = "重新扫码";
      renderCollectorExperience();
    }
  }

  async function handleOnboardingPrimary() {
    const action = $("analyticsOnboardingPrimaryBtn")?.dataset.action || "add";
    if (action === "add") {
      openAddAccountModal();
      return;
    }
    if (action === "login") {
      await loginSharedCollector();
      return;
    }
    if (action === "check") {
      setNotice("info", "正在检查扫码状态", "页面会读取最新任务状态，不会重复创建采集任务。");
      await loadJobs();
      return;
    }
    if (action === "jobs") {
      await selectTab("jobs");
      return;
    }
    if (action === "refresh") await refreshAccounts();
  }

  function beginDelete(accountId) {
    const account = state.accounts.find((item) => item.id === accountId);
    if (!account) return;
    if (!window.confirm(`第一次确认：确定要永久删除“${account.name}”吗？这会删除 ${account.videoCount} 条作品及历史数据。`)) return;
    openModal(`<section class="analytics-modal" role="dialog" aria-modal="true"><h4>第二次确认永久删除</h4><p>请输入完整账号名称 <strong>${escapeHtml(account.name)}</strong>。删除后无法恢复。</p><div class="analytics-modal-form"><label>账号名称<input id="analyticsDeleteConfirmName" autocomplete="off" /></label></div><div class="analytics-modal-actions"><button class="ghost-btn" type="button" data-close-analytics-modal>取消</button><button class="primary-btn danger-btn" id="analyticsDeleteSubmitBtn" type="button">确认永久删除</button></div></section>`);
    $("analyticsDeleteSubmitBtn").addEventListener("click", async () => {
      const button = $("analyticsDeleteSubmitBtn");
      button.disabled = true;
      try {
        const payload = await api(`/api/analytics/accounts/${encodeURIComponent(account.id)}/delete`, { method: "POST", body: JSON.stringify({ confirmName: $("analyticsDeleteConfirmName").value }) });
        closeModal();
        const counts = payload.deleted || {};
        setNotice("success", "账号已永久删除", `已删除 ${counts.videos || 0} 条作品、${counts.accountSnapshots || 0} 条账号快照和 ${counts.videoSnapshots || 0} 条作品快照。`);
        await loadAccounts();
        await loadOverview();
      } catch (error) {
        showError(error);
        button.disabled = false;
      }
    });
  }

  async function updateAnalyticsAccountKind(accountId) {
    const account = state.accounts.find((item) => item.id === accountId);
    if (!account) return;
    if (account.status === "collecting") {
      showError(new Error("该账号正在采集，完成后再修改账号类型"));
      return;
    }
    const select = [...document.querySelectorAll("[data-analytics-account-kind]")].find((item) => item.dataset.analyticsAccountKind === accountId);
    const button = [...document.querySelectorAll("[data-save-analytics-account-kind]")].find((item) => item.dataset.saveAnalyticsAccountKind === accountId);
    const accountKind = select?.value || "";
    if (!select || !button) return;
    button.disabled = true;
    button.textContent = "保存中...";
    try {
      await api(`/api/analytics/accounts/${encodeURIComponent(accountId)}/update`, {
        method: "POST",
        body: JSON.stringify({ accountKind }),
      });
      setNotice("success", "账号类型已更新", "历史作品已保留，未创建新的采集任务。");
      await loadAccounts();
      await loadOverview();
      if (state.activeTab === "videos") await loadVideos(1);
      openManageAccounts();
    } catch (error) {
      showError(error);
      button.disabled = false;
      button.textContent = "保存类型";
    }
  }

  async function refreshAccounts() {
    const button = $("analyticsRefreshBtn");
    button.disabled = true;
    button.textContent = "正在创建采集任务...";
    try {
      const accountIds = state.selectedAccountIds.length ? state.selectedAccountIds : state.ownAccounts.map((account) => account.id);
      const payload = await api("/api/analytics/refresh", { method: "POST", body: JSON.stringify({ accountIds, collectionOptions: currentCollectionOptions() }) });
      setNotice("info", "已创建采集任务", `正在后台采集 ${accountIds.length} 个账号。可在“采集任务”查看进度。`);
      await loadJobs();
    } catch (error) {
      showError(error);
    } finally {
      button.disabled = false;
      renderCollectionAction();
    }
  }

  function exportCurrent() {
    const accountIds = state.activeTab === "videos"
      ? resolveVideoAccountIds(state.videoAccountSelection, state.accounts)
      : state.selectedAccountIds;
    window.__AUTOFLOW_DEMO__?.exportAnalyticsCsv?.({ keyword: $("analyticsVideoKeyword")?.value || "", videoType: $("analyticsVideoTypeFilter")?.value || "", sort: $("analyticsVideoSort")?.value || "published", accountIds, rangeDays: state.rangeDays }); setNotice("success", "已导出演示数据 CSV", "已生成并下载当前筛选范围的脱敏作品统计表格。");
  }

  function showError(error) {
    setNotice("error", "操作失败", error?.message || "请稍后重试。");
  }

  async function selectTab(tab) {
    state.activeTab = tab;
    document.querySelectorAll("[data-analytics-tab]").forEach((button) => button.classList.toggle("is-active", button.dataset.analyticsTab === tab));
    document.querySelectorAll("[data-analytics-panel]").forEach((panel) => panel.classList.toggle("is-active", panel.dataset.analyticsPanel === tab));
    try {
      if (tab === "videos") {
        syncVideoAccountSelect();
        await loadVideos(1);
      }
      if (tab === "jobs") await loadJobs();
    } catch (error) {
      showError(error);
    }
  }

  function bindEvents() {
    if (state.bound) return;
    state.bound = true;
    document.querySelectorAll("[data-analytics-tab]").forEach((button) => button.addEventListener("click", () => selectTab(button.dataset.analyticsTab)));
    $("analyticsRangeSelect")?.addEventListener("change", async (event) => {
      state.rangeDays = Number(event.target.value || 30);
      try { await loadOverview(); if (state.activeTab === "videos") await loadVideos(1); } catch (error) { showError(error); }
    });
    $("analyticsAccountPickerBtn")?.addEventListener("click", () => {
      const menu = $("analyticsAccountSelect");
      const trigger = $("analyticsAccountPickerBtn");
      menu.hidden = !menu.hidden;
      trigger.setAttribute("aria-expanded", String(!menu.hidden));
    });
    document.addEventListener("click", (event) => {
      const picker = $("analyticsAccountPicker");
      const menu = $("analyticsAccountSelect");
      const trigger = $("analyticsAccountPickerBtn");
      if (!picker || picker.contains(event.target)) return;
      menu.hidden = true;
      trigger.setAttribute("aria-expanded", "false");
    });
    $("analyticsVideoAccountSelect")?.addEventListener("change", async (event) => {
      state.videoAccountSelection = event.target.value || "all";
      try { await loadVideos(1); } catch (error) { showError(error); }
    });
    $("analyticsAddAccountBtn")?.addEventListener("click", openAddAccountModal);
    $("analyticsManageAccountBtn")?.addEventListener("click", openManageAccounts);
    $("analyticsRefreshBtn")?.addEventListener("click", refreshAccounts);
    $("analyticsCollectorLoginBtn")?.addEventListener("click", loginSharedCollector);
    $("analyticsGuideToggleBtn")?.addEventListener("click", () => {
      state.guideExpanded = !state.guideExpanded;
      renderCollectorExperience();
    });
    $("analyticsOnboardingCloseBtn")?.addEventListener("click", () => {
      state.guideExpanded = false;
      renderCollectorExperience();
    });
    $("analyticsOnboardingPrimaryBtn")?.addEventListener("click", () => handleOnboardingPrimary().catch(showError));
    $("analyticsCollectionRange")?.addEventListener("change", syncCustomRangeVisibility);
    $("analyticsSaveCollectionTimeBtn")?.addEventListener("click", () => saveCollectionSchedule());
    $("analyticsSaveCollectionSettingsBtn")?.addEventListener("click", () => {
      try { saveCollectionSettings(); } catch (error) { showError(error); }
    });
    $("analyticsExportBtn")?.addEventListener("click", exportCurrent);
    $("analyticsVideoSearchBtn")?.addEventListener("click", () => loadVideos(1).catch(showError));
    $("analyticsCompareBtn")?.addEventListener("click", () => loadComparison().catch(showError));
    $("analyticsJobsRefreshBtn")?.addEventListener("click", () => loadJobs().catch(showError));
    $("analyticsRulesJobsBtn")?.addEventListener("click", () => selectTab("jobs"));
  }

  async function activate() {
    bindEvents();
    restoreCollectionSettings();
    if (state.loading) return;
    state.loading = true;
    clearNotice();
    try {
      await loadAccounts();
      await loadCollectionSchedule();
      await loadJobs();
      await loadOverview();
      state.activated = true;
    } catch (error) {
      showError(error);
    } finally {
      state.loading = false;
    }
  }

  window.AutoFlowAnalytics = { activate };
  window.AutoFlowAnalyticsTest = { formatMetric, normalizeSelection, parseBatchLines, normalizeCollectionOptions, saveCollectionOptions, loadCollectionOptions, resolveVideoAccountIds, collectionActionLabel, deriveCollectorState, trendDisplayState, renderVideoTitle, videoRows };
})();
