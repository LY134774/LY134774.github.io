(function () {
  const icon = window.AP_ICON;
  const PLATFORMS = window.AP_PLATFORMS;
  const PLATFORM_LIST = window.AP_PLATFORM_LIST;
  const CHARTS = window.AP_CHARTS;
  const DATA = window.AP_DATA;

  function esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatNowTime() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function statusMeta(status) {
    if (status === "completed") return { label: "已完成", short: "成功", cls: "success", dot: "success" };
    if (status === "running") return { label: "发布中", short: "发布中", cls: "info", dot: "running" };
    if (status === "partial_failed") return { label: "部分失败", short: "需处理", cls: "danger", dot: "failed" };
    if (status === "failed") return { label: "发布失败", short: "失败", cls: "danger", dot: "failed" };
    return { label: "待发布", short: "定时中", cls: "muted", dot: "scheduled" };
  }

  function accountStatusMeta(status) {
    if (status === "healthy") return { label: "正常", cls: "success" };
    if (status === "expiring") return { label: "即将过期", cls: "warning" };
    return { label: "需重连", cls: "danger" };
  }

  const state = {
    data: DATA.createInitialState(),
    view: "overview", // overview | tasks | calendar | materials | dashboard | accounts
    theme: "light",
    manualTheme: false,
    mobileMenuOpen: false,
    notifOpen: false,
    globalQuery: "",

    // Accounts filters
    accountTab: "list", // list | groups | logs
    accountPlatformFilter: "all",
    accountStatusFilter: "all",
    accountSearch: "",

    // Task center filters
    taskStatusFilter: "all", // all | running | attention | completed | scheduled
    taskPlatformFilter: "all",
    taskSearch: "",
    selectedTaskId: "task-102",

    // Dashboard filters
    dashRange: "7d", // 7d | 30d | 90d
    dashPlatform: "all",
    dashMetric: "views", // views | engagements | rate

    // Modals
    publishModal: null,
    reauthModal: null, // { accountId }
    addAccountModal: null, // { platform, name, group }
    manageAccountModal: null, // { accountId }
    contentPreviewModal: null // { taskId }
  };

  const rootEl = document.getElementById("appRoot");
  const toastEl = document.getElementById("toastStack");
  const localMediaInput = document.getElementById("localMediaInput");

  function showToast(message, type) {
    if (!toastEl) return;
    while (toastEl.children.length >= 2) {
      toastEl.removeChild(toastEl.firstElementChild);
    }
    const div = document.createElement("div");
    div.className = `toast-item ${type || "info"}`;
    const ic = type === "success" ? "checkCircle" : type === "error" || type === "warning" ? "alertCircle" : "send";
    div.innerHTML = `${icon(ic, 16)}<span>${esc(message)}</span>`;
    toastEl.appendChild(div);
    window.setTimeout(() => div.remove(), 2600);
  }

  function syncTheme() {
    document.documentElement.dataset.theme = state.theme;
  }

  function switchView(nextView) {
    state.view = nextView;
    state.mobileMenuOpen = false;
    state.notifOpen = false;
    if (!state.manualTheme) {
      state.theme = nextView === "dashboard" ? "dark" : "light";
      syncTheme();
    }
    render();
  }

  function computeMetrics() {
    const accounts = state.data.accounts;
    const healthyCount = accounts.filter((a) => a.status === "healthy").length;
    const expiringCount = accounts.filter((a) => a.status === "expiring").length;
    const expiredCount = accounts.filter((a) => a.status === "expired").length;
    const healthScore = Math.round(((healthyCount + expiringCount * 0.55) / Math.max(1, accounts.length)) * 100);

    const tasks = state.data.tasks;
    const attentionTasks = tasks.filter((t) => t.status === "partial_failed" || t.status === "failed");
    const runningTasks = tasks.filter((t) => t.status === "running");
    const scheduledTasks = tasks.filter((t) => t.status === "scheduled");
    const completedTasks = tasks.filter((t) => t.status === "completed");

    const baseWeekTasks = 123 + tasks.length;
    const livePubTotal = Object.values(state.data.liveAddedPubs).reduce((a, b) => a + b, 0);
    const liveSuccessTotal = Object.values(state.data.liveAddedSuccess).reduce((a, b) => a + b, 0);
    const totalPlatformPubs = 436 + livePubTotal;
    const totalSuccessPubs = 426 + liveSuccessTotal;
    const successRate = ((totalSuccessPubs / Math.max(1, totalPlatformPubs)) * 100).toFixed(1);

    return {
      totalAccounts: accounts.length,
      healthyCount,
      expiringCount,
      expiredCount,
      abnormalCount: expiringCount + expiredCount,
      healthScore,
      attentionCount: attentionTasks.length,
      runningCount: runningTasks.length,
      scheduledCount: scheduledTasks.length,
      completedCount: completedTasks.length,
      baseWeekTasks,
      totalPlatformPubs,
      successRate
    };
  }

  function openPublishModal(preset) {
    const mat = (preset && preset.material) || DATA.MATERIALS[0];
    const healthyIds = state.data.accounts.filter((a) => a.status === "healthy").map((a) => a.id);
    state.publishModal = {
      materialId: mat.id,
      fileName: mat.fileName,
      cover: mat.cover,
      title: mat.title,
      caption: "多平台矩阵同步分发：分享可直接落地的实战技巧与工具清单。",
      tags: [...mat.tags],
      tagInput: "",
      selectedAccountIds: healthyIds.slice(0, 4),
      mode: (preset && preset.mode) || "immediate",
      scheduleDate: "2026-12-28",
      scheduleTime: "18:30"
    };
    render();
  }

  localMediaInput.addEventListener("change", () => {
    const file = localMediaInput.files && localMediaInput.files[0];
    localMediaInput.value = "";
    if (!file || !state.publishModal) return;
    state.publishModal.fileName = file.name;
    state.publishModal.materialId = "custom-local";
    if (!state.publishModal.title.trim()) {
      state.publishModal.title = file.name.replace(/\.[^.]+$/, "");
    }
    if (file.type.startsWith("image/")) {
      const reader = new FileReader();
      reader.onload = () => {
        if (state.publishModal) {
          state.publishModal.cover = String(reader.result || state.publishModal.cover);
          render();
        }
      };
      reader.readAsDataURL(file);
    } else {
      state.publishModal.cover = DATA.makeVideoCoverSvg(file.name.replace(/\.[^.]+$/, ""), "本地视频预览", "#0f172a", "#2563eb", "#38bdf8");
      render();
    }
    showToast(`已在本地载入文件预览：${file.name}（不上传服务器）`, "success");
  });

  function runSimulatedPublish(taskId, onlyAccountIds) {
    const task = state.data.tasks.find((t) => t.id === taskId);
    if (!task) return;

    const targetAccs = task.accounts.filter((a) => !onlyAccountIds || onlyAccountIds.includes(a.accountId));
    if (targetAccs.length === 0) return;

    task.status = "running";
    task.stage = 2;
    task.progress = 28;
    targetAccs.forEach((acc) => {
      acc.status = "running";
      acc.progress = 22;
      acc.message = "正在上传视频与封面...";
      delete acc.errorCode;
    });
    render();

    const stages = [
      { delay: 360, stage: 2, progress: 52, msg: "正在写入标题文案与话题标签..." },
      { delay: 780, stage: 3, progress: 80, msg: "正在提交目标平台审核队列..." },
      { delay: 1180, stage: 4, progress: 100, msg: "发布成功" }
    ];

    stages.forEach((step) => {
      window.setTimeout(() => {
        const current = state.data.tasks.find((t) => t.id === taskId);
        if (!current) return;

        current.stage = step.stage;
        if (step.stage < 4) {
          current.progress = step.progress;
          targetAccs.forEach((acc, i) => {
            acc.progress = Math.min(95, step.progress + ((i % 2) * 6 - 3));
            acc.message = step.msg;
          });
          render();
        } else {
          targetAccs.forEach((acc) => {
            acc.status = "completed";
            acc.progress = 100;
            acc.message = "发布成功";
            acc.publishUrl = `https://demo.matrix.local/${acc.platform}/v/${Math.floor(100000 + Math.random() * 899999)}`;
            state.data.liveAddedPubs[acc.platform] = (state.data.liveAddedPubs[acc.platform] || 0) + 1;
            state.data.liveAddedSuccess[acc.platform] = (state.data.liveAddedSuccess[acc.platform] || 0) + 1;
          });
          const hasFailed = current.accounts.some((a) => a.status === "failed");
          const hasRunning = current.accounts.some((a) => a.status === "running");
          current.status = hasRunning ? "running" : hasFailed ? "partial_failed" : "completed";
          current.progress = hasFailed ? Math.round((current.accounts.filter((a) => a.status === "completed").length / current.accounts.length) * 100) : 100;
          state.data.quotaUsed = Math.min(state.data.quotaLimit, state.data.quotaUsed + targetAccs.length);
          showToast(`「${current.title}」已完成 ${targetAccs.length} 个账号发布并同步更新看板`, "success");
          render();
        }
      }, step.delay);
    });
  }

  function exportDashboardCsv() {
    const rangeData = getDashboardComputed();
    const rows = [
      ["周期", "平台", "发布次数", "成功次数", "成功率", "播放量", "互动率", "趋势"],
      ...PLATFORM_LIST.map((p) => {
        const b = rangeData.breakdown[p.id];
        const rate = ((b.success / Math.max(1, b.pubs)) * 100).toFixed(1) + "%";
        return [rangeData.label, p.name, b.pubs, b.success, rate, b.views, b.rate + "%", b.trend];
      })
    ];
    const csv = "\uFEFF" + rows.map((r) => r.join(",")).join("\n");
    try {
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `content-matrix-report-${state.dashRange}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (_err) {
      // safe fallback
    }
    showToast(`已导出「${rangeData.label}」四平台运营数据模拟报表（CSV）`, "success");
  }

  function getDashboardComputed() {
    const base = state.data.dashboardRanges[state.dashRange] || state.data.dashboardRanges["7d"];
    const breakdown = {};
    let totalPubs = 0;
    let totalSuccess = 0;
    let totalViews = 0;
    let totalLikes = 0;

    PLATFORM_LIST.forEach((p) => {
      const b = base.platformBreakdown[p.id];
      const addedP = state.data.liveAddedPubs[p.id] || 0;
      const addedS = state.data.liveAddedSuccess[p.id] || 0;
      const addedViews = addedS * 4800;
      const addedLikes = addedS * 420;
      breakdown[p.id] = {
        pubs: b.pubs + addedP,
        success: b.success + addedS,
        views: b.views + addedViews,
        likes: b.likes + addedLikes,
        rate: b.rate,
        trend: b.trend
      };
      if (state.dashPlatform === "all" || state.dashPlatform === p.id) {
        totalPubs += breakdown[p.id].pubs;
        totalSuccess += breakdown[p.id].success;
        totalViews += breakdown[p.id].views;
        totalLikes += breakdown[p.id].likes;
      }
    });

    const scaleRatio = state.dashPlatform === "all" ? 1 : breakdown[state.dashPlatform].views / Math.max(1, base.views);
    const series = base.series.map((pt, idx) => {
      const isLast = idx === base.series.length - 1;
      const extraV = isLast ? Object.values(state.data.liveAddedSuccess).reduce((a, b) => a + b, 0) * 4800 : 0;
      return {
        label: pt.label,
        views: Math.round((pt.views + extraV) * scaleRatio),
        engagements: Math.round((pt.engagements + (extraV * 0.09)) * scaleRatio),
        rate: pt.rate
      };
    });

    return {
      label: base.label,
      contentCount: Math.round((base.baseContentCount + state.data.liveAddedContents) * (state.dashPlatform === "all" ? 1 : Math.max(0.25, scaleRatio))),
      totalPubs,
      totalSuccess,
      successRate: ((totalSuccess / Math.max(1, totalPubs)) * 100).toFixed(1),
      views: totalViews,
      likes: totalLikes,
      comments: Math.round(base.comments * scaleRatio),
      shares: Math.round(base.shares * scaleRatio),
      viewsGrowth: base.viewsGrowth,
      likesGrowth: base.likesGrowth,
      commentsGrowth: base.commentsGrowth,
      sharesGrowth: base.sharesGrowth,
      series,
      breakdown
    };
  }

  function renderSidebar(metrics) {
    const navItems = [
      { id: "overview", label: "运营总览", icon: "grid" },
      { id: "tasks", label: "发布中心", icon: "send", badge: metrics.attentionCount + metrics.runningCount || state.data.tasks.length },
      { id: "calendar", label: "发布日历", icon: "calendar", badge: metrics.scheduledCount || "" },
      { id: "materials", label: "视频素材", icon: "film" },
      { id: "dashboard", label: "数据看板", icon: "barChart" },
      { id: "accounts", label: "账号管理", icon: "users", badge: metrics.abnormalCount > 0 ? `${metrics.abnormalCount} 异常` : "" }
    ];

    const quotaPct = Math.min(100, Math.round((state.data.quotaUsed / state.data.quotaLimit) * 100));

    return `
      <div class="mobile-drawer-backdrop${state.mobileMenuOpen ? " open" : ""}" data-action="close-mobile-menu"></div>
      <aside class="sidebar${state.mobileMenuOpen ? " mobile-open" : ""}" aria-label="主导航">
        <div class="sidebar-brand">
          <div class="brand-icon">${icon("grid", 20)}</div>
          <div>
            <div class="brand-title">矩阵运营中心</div>
            <div class="brand-sub">CONTENT MATRIX</div>
          </div>
        </div>

        <div class="workspace-box">
          <div class="workspace-avatar">星</div>
          <div class="workspace-meta">
            <strong>星芒内容矩阵</strong>
            <small>矩阵运营工作区</small>
          </div>
        </div>

        <div class="nav-section-label">工作台</div>
        <nav class="nav-list">
          ${navItems
            .map(
              (item) => `
                <button class="nav-item${state.view === item.id ? " active" : ""}" type="button" data-action="nav" data-view="${item.id}">
                  <span class="nav-item-left">${icon(item.icon, 16)}<span>${item.label}</span></span>
                  ${item.badge ? `<span class="nav-badge">${item.badge}</span>` : ""}
                </button>
              `
            )
            .join("")}
        </nav>

        <div class="sidebar-spacer"></div>

        <div class="quota-card">
          <div class="quota-head">
            <span>本月发布额度</span>
            <strong>${quotaPct}%</strong>
          </div>
          <div class="quota-bar"><span style="width:${quotaPct}%"></span></div>
          <div class="quota-sub">已使用 ${state.data.quotaUsed.toLocaleString("zh-CN")} / ${state.data.quotaLimit.toLocaleString("zh-CN")}</div>
        </div>

        <div class="sidebar-user">
          <div class="user-avatar">陈</div>
          <div>
            <strong>陈运营</strong>
            <small>矩阵运营主管</small>
          </div>
        </div>
      </aside>
    `;
  }

  function renderTopbar(metrics) {
    const titles = {
      overview: ["运营总览", "掌握全局进展，快速处理需要关注的事项"],
      tasks: ["发布任务中心", "查看真实发布进度与处理异常任务"],
      calendar: ["发布日历", "按日期排期查看全平台定时发布计划"],
      materials: ["视频素材库", "集中管理成品视频素材，一键发起多平台分发"],
      dashboard: ["数据看板", "洞察跨平台内容表现，找到持续增长的方向"],
      accounts: ["我的账号", "集中管理抖音、视频号、小红书和快手矩阵账号与授权状态"]
    };
    const [title, sub] = titles[state.view] || titles.overview;
    const hasAlert = metrics.abnormalCount > 0 || metrics.attentionCount > 0;

    return `
      <header class="topbar">
        <div class="topbar-left">
          <button class="mobile-menu-btn" type="button" data-action="toggle-mobile-menu" aria-label="打开菜单">
            ${icon("menu", 18)}
          </button>
          <div class="topbar-title-group">
            <h1>${title}</h1>
            <p>${sub}</p>
          </div>
        </div>

        <div class="topbar-right">
          <label class="global-search">
            ${icon("search", 15)}
            <input id="globalSearchInput" type="search" value="${esc(state.globalQuery)}" placeholder="搜索视频、账号或任务">
            <kbd>⌘K</kbd>
          </label>

          <button id="themeToggleBtn" class="icon-btn" type="button" data-action="toggle-theme" title="切换浅色/深色主题" aria-label="切换浅色/深色主题">
            ${state.theme === "dark" ? icon("sun", 17) : icon("moon", 17)}
          </button>

          <button id="notifToggleBtn" class="icon-btn" type="button" data-action="toggle-notif" title="运营提醒" aria-label="运营提醒">
            ${icon("bell", 17)}
            ${hasAlert ? `<span class="notif-dot"></span>` : ""}
          </button>

          <span class="role-chip">运营主管</span>

          <div class="demo-topbar-group" aria-label="演示导航">
            <span class="demo-pill-badge"><span class="demo-pill-dot"></span>交互演示版</span>
            <button id="demoResetBtn" class="demo-nav-btn" type="button" data-action="reset-demo">
              ${icon("rotateCcw", 14)}
              重置演示
            </button>
            <a id="backToPortfolioBtn" class="demo-nav-btn" href="../index.html#product-showcase">
              ${icon("arrowLeft", 14)}
              返回作品集
            </a>
          </div>
        </div>
      </header>
    `;
  }

  function renderOverview(metrics) {
    const sparkBlue = [38, 52, 46, 68, 60, 82, 96].map((h) => `<i style="height:${h}%;background:#93c5fd"></i>`).join("");
    const sparkCyan = [42, 60, 50, 74, 65, 86, 94].map((h) => `<i style="height:${h}%;background:#67e8f9"></i>`).join("");
    const sparkAmber = [45, 58, 52, 72, 68, 84, 92].map((h) => `<i style="height:${h}%;background:#fcd34d"></i>`).join("");
    const sparkGreen = [50, 62, 58, 76, 80, 90, 98].map((h) => `<i style="height:${h}%;background:#6ee7b7"></i>`).join("");

    const todayPlans = state.data.tasks.slice(0, 4);
    const planRows = todayPlans
      .map((t) => {
        const meta = statusMeta(t.status);
        const plats = [...new Set(t.accounts.map((a) => PLATFORMS[a.platform].name))].join(" · ");
        return `
          <div class="plan-row" data-action="jump-task" data-id="${t.id}">
            <span class="plan-time">${esc(t.scheduleTimeLabel)}</span>
            <span class="plan-dot ${meta.dot}"></span>
            <div class="plan-thumb"><img src="${t.cover}" alt=""></div>
            <div class="plan-info">
              <strong>${esc(t.title)}</strong>
              <small>${esc(plats)} · ${t.accounts.length} 个账号</small>
            </div>
            <span class="status-tag ${meta.cls}">${meta.label}${t.status === "running" ? ` ${t.progress}%` : ""}</span>
          </div>
        `;
      })
      .join("");

    const platHealthCards = PLATFORM_LIST.map((p) => {
      const list = state.data.accounts.filter((a) => a.platform === p.id);
      const abn = list.filter((a) => a.status !== "healthy").length;
      return `
        <button class="plat-health-item" type="button" data-action="jump-platform-accounts" data-platform="${p.id}">
          <div class="plat-health-left">
            <span class="plat-badge ${p.badgeClass}">${p.short}</span>
            <div>
              <strong>${p.name}</strong>
              <small>${list.length} 个账号</small>
            </div>
          </div>
          <span class="status-tag ${abn > 0 ? "warning" : "success"}">${abn > 0 ? `${abn} 异常` : "正常"}</span>
        </button>
      `;
    }).join("");

    const alerts = [];
    const expiredAcc = state.data.accounts.find((a) => a.status === "expired");
    if (expiredAcc) {
      alerts.push({
        type: "danger",
        title: `${PLATFORMS[expiredAcc.platform].name}账号登录已失效`,
        desc: `${expiredAcc.name} · 需重新扫码授权`,
        btn: "去处理",
        action: `data-action="open-reauth" data-id="${expiredAcc.id}"`
      });
    }
    const failedTask = state.data.tasks.find((t) => t.status === "partial_failed" || t.status === "failed");
    if (failedTask) {
      alerts.push({
        type: "warning",
        title: `1 条视频发布存在异常账号`,
        desc: `${failedTask.title} · 支持一键重发`,
        btn: "查看",
        action: `data-action="jump-task" data-id="${failedTask.id}"`
      });
    }
    const expiringAcc = state.data.accounts.find((a) => a.status === "expiring");
    if (expiringAcc) {
      alerts.push({
        type: "info",
        title: `${PLATFORMS[expiringAcc.platform].name}账号授权即将过期`,
        desc: `${expiringAcc.name} · 建议提前一键续期`,
        btn: "续期",
        action: `data-action="open-reauth" data-id="${expiringAcc.id}"`
      });
    }

    const dash7 = getDashboardComputed();

    return `
      <div class="greeting-row">
        <div>
          <div class="greeting-date">12月28日 · 星期一</div>
          <h2>下午好，陈运营</h2>
          <p class="greeting-sub">今天的矩阵运营进展顺利，还有 <strong>${metrics.scheduledCount + metrics.attentionCount} 项发布计划</strong> 等待处理或执行。</p>
        </div>
        <button id="overviewNewPublishBtn" class="btn btn-primary" type="button" data-action="open-publish-modal">
          ${icon("plus", 16)}
          新建发布
        </button>
      </div>

      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-icon blue">${icon("film", 20)}</div>
          <div>
            <div class="kpi-label">本周发布任务</div>
            <div class="kpi-value" id="kpiWeekTasks">${metrics.baseWeekTasks}<small>条</small></div>
            <div class="kpi-trend">↗ 12.6%<span>较上周</span></div>
          </div>
          <div class="spark-bars">${sparkBlue}</div>
        </div>

        <div class="kpi-card">
          <div class="kpi-icon cyan">${icon("send", 20)}</div>
          <div>
            <div class="kpi-label">平台发布次数</div>
            <div class="kpi-value" id="kpiPlatformPubs">${metrics.totalPlatformPubs}<small>次</small></div>
            <div class="kpi-trend">↗ 8.2%<span>较上周</span></div>
          </div>
          <div class="spark-bars">${sparkCyan}</div>
        </div>

        <div class="kpi-card">
          <div class="kpi-icon amber">${icon("users", 20)}</div>
          <div>
            <div class="kpi-label">活跃运营账号</div>
            <div class="kpi-value" id="kpiActiveAccounts">${metrics.healthyCount}/${metrics.totalAccounts}<small>个</small></div>
            <div class="kpi-trend">↗ 5.8%<span>健康率 ${metrics.healthScore}%</span></div>
          </div>
          <div class="spark-bars">${sparkAmber}</div>
        </div>

        <div class="kpi-card">
          <div class="kpi-icon green">${icon("checkCircle", 20)}</div>
          <div>
            <div class="kpi-label">发布成功率</div>
            <div class="kpi-value" id="kpiSuccessRate">${metrics.successRate}<small>%</small></div>
            <div class="kpi-trend">↗ 1.3%<span>较上周</span></div>
          </div>
          <div class="spark-bars">${sparkGreen}</div>
        </div>
      </div>

      <div class="overview-grid-main">
        <section class="card">
          <div class="card-head">
            <div>
              <h3>今日发布计划</h3>
              <small>${state.data.tasks.length} 项任务 · 已完成 ${metrics.completedCount} 项</small>
            </div>
            <button class="btn btn-ghost" type="button" data-action="nav" data-view="calendar">
              查看日历 ${icon("arrowRight", 14)}
            </button>
          </div>
          <div class="plan-list">${planRows}</div>
        </section>

        <section class="card">
          <div class="card-head">
            <div>
              <h3>账号健康度</h3>
              <small>最近验证 2 分钟前</small>
            </div>
            <button class="icon-btn" type="button" data-action="verify-all-accounts" title="立即刷新全平台账号状态">
              ${icon("refresh", 15)}
            </button>
          </div>
          <div class="health-top">
            ${CHARTS.renderHealthRing(metrics.healthScore)}
            <div class="health-summary">
              <strong>${metrics.healthyCount} / ${metrics.totalAccounts}</strong>
              <p>账号状态正常</p>
              ${
                metrics.abnormalCount > 0
                  ? `<div class="health-warn">${metrics.abnormalCount} 个账号需要重新授权或续期</div>`
                  : `<div style="margin-top:6px;font-size:12px;color:var(--success-text);font-weight:600">全部矩阵账号在线可用</div>`
              }
            </div>
          </div>
          <div class="platform-health-grid">${platHealthCards}</div>
        </section>
      </div>

      <div class="overview-grid-main">
        <section class="card">
          <div class="card-head">
            <div>
              <h3>近 7 日内容表现</h3>
              <small>全平台播放与互动趋势（悬停查看每日明细）</small>
            </div>
            <button class="btn btn-ghost" type="button" data-action="nav" data-view="dashboard">
              进入深色数据看板 ${icon("arrowRight", 14)}
            </button>
          </div>
          <div style="display:flex;align-items:baseline;gap:10px;margin-bottom:8px">
            <strong style="font-size:24px;font-weight:800">${dash7.views.toLocaleString("zh-CN")}</strong>
            <span class="kpi-trend">↗ ${dash7.viewsGrowth}</span>
          </div>
          ${CHARTS.renderOverviewTrendChart(dash7.series)}
        </section>

        <section class="card">
          <div class="card-head">
            <div>
              <h3>需要关注</h3>
              <small>${alerts.length} 项运营提醒</small>
            </div>
            ${
              alerts.length > 0
                ? `<button class="btn btn-ghost" type="button" data-action="handle-all-alerts">全部处理</button>`
                : ""
            }
          </div>
          <div class="alert-list">
            ${
              alerts.length === 0
                ? `<div style="padding:26px 8px;text-align:center;color:var(--success-text);font-weight:600">所有矩阵账号与发布任务均运行正常</div>`
                : alerts
                    .map(
                      (a) => `
                        <div class="alert-row">
                          <div class="alert-row-left">
                            <span class="alert-icon ${a.type}">${icon(a.type === "danger" ? "alertCircle" : "clock", 16)}</span>
                            <div>
                              <strong>${esc(a.title)}</strong>
                              <small>${esc(a.desc)}</small>
                            </div>
                          </div>
                          <button class="btn btn-sm" type="button" ${a.action}>${a.btn}</button>
                        </div>
                      `
                    )
                    .join("")
            }
          </div>
        </section>
      </div>
    `;
  }

  function renderAccounts() {
    const accounts = state.data.accounts;
    const q = (state.accountSearch || state.globalQuery).trim().toLowerCase();

    const filtered = accounts.filter((a) => {
      if (state.accountPlatformFilter !== "all" && a.platform !== state.accountPlatformFilter) return false;
      if (state.accountStatusFilter !== "all" && a.status !== state.accountStatusFilter) return false;
      if (q && !`${a.name} ${a.handle} ${a.group} ${PLATFORMS[a.platform].name}`.toLowerCase().includes(q)) return false;
      return true;
    });

    const groups = [...new Set(accounts.map((a) => a.group))];

    let bodyHtml = "";
    if (state.accountTab === "groups") {
      bodyHtml = `
        <div class="platform-grid-2x2">
          ${groups
            .map((grp) => {
              const list = accounts.filter((a) => a.group === grp);
              return `
                <div class="platform-card">
                  <div class="platform-card-head">
                    <div>
                      <strong>${esc(grp)}</strong>
                      <small style="display:block;color:var(--muted);font-size:12px">包含 ${list.length} 个跨平台账号</small>
                    </div>
                    <span class="status-tag info">运营分组</span>
                  </div>
                  <div class="account-rows">
                    ${list
                      .map((a) => {
                        const sm = accountStatusMeta(a.status);
                        return `
                          <div class="account-row">
                            <div class="account-row-top">
                              <div class="account-row-info">
                                <span class="plat-badge sm ${PLATFORMS[a.platform].badgeClass}">${PLATFORMS[a.platform].short}</span>
                                <div>
                                  <strong>${esc(a.name)}</strong>
                                  <small>${esc(a.handle)} · 粉丝 ${a.followers}</small>
                                </div>
                              </div>
                              <span class="status-tag ${sm.cls}">${sm.label}</span>
                            </div>
                          </div>
                        `;
                      })
                      .join("")}
                  </div>
                </div>
              `;
            })
            .join("")}
        </div>
      `;
    } else if (state.accountTab === "logs") {
      bodyHtml = `
        <div class="card">
          <div class="card-head">
            <div>
              <h3>平台登录与授权验证记录</h3>
              <small>仅保存在本地演示会话内存</small>
            </div>
          </div>
          <div class="data-table-wrap">
            <table class="data-table">
              <thead>
                <tr><th>时间</th><th>平台</th><th>账号名称</th><th>验证结果</th><th>状态</th></tr>
              </thead>
              <tbody>
                ${state.data.loginLogs
                  .map(
                    (l) => `
                      <tr>
                        <td>${esc(l.time)}</td>
                        <td><span class="plat-badge sm ${PLATFORMS[l.platform].badgeClass}">${PLATFORMS[l.platform].short}</span> ${PLATFORMS[l.platform].name}</td>
                        <td><strong>${esc(l.account)}</strong></td>
                        <td>${esc(l.action)}</td>
                        <td><span class="status-tag ${l.status}">${l.status === "success" ? "正常" : l.status === "warning" ? "提醒" : "异常"}</span></td>
                      </tr>
                    `
                  )
                  .join("")}
              </tbody>
            </table>
          </div>
        </div>
      `;
    } else {
      const visiblePlatforms = state.accountPlatformFilter === "all" ? PLATFORM_LIST : PLATFORM_LIST.filter((p) => p.id === state.accountPlatformFilter);
      bodyHtml = `
        <div class="platform-grid-2x2">
          ${visiblePlatforms
            .map((p) => {
              const pAccs = filtered.filter((a) => a.platform === p.id);
              return `
                <section class="platform-card">
                  <div class="platform-card-head">
                    <div class="platform-card-head-left">
                      <span class="plat-badge ${p.badgeClass}">${p.short}</span>
                      <div>
                        <strong>${p.name}</strong>
                        <small>${pAccs.length} 个账号匹配当前筛选</small>
                      </div>
                    </div>
                  </div>

                  <div class="account-rows">
                    ${
                      pAccs.length === 0
                        ? `<div style="padding:18px 0;color:var(--muted);font-size:13px">当前筛选条件下暂无${p.name}账号</div>`
                        : pAccs
                            .map((acc) => {
                              const sm = accountStatusMeta(acc.status);
                              return `
                                <div class="account-row">
                                  <div class="account-row-top">
                                    <div class="account-row-info">
                                      <span class="account-avatar" style="background:${acc.avatarColor}">${esc(acc.avatarChar)}</span>
                                      <div>
                                        <strong>${esc(acc.name)}</strong>
                                        <small>${esc(acc.handle)} · ${esc(acc.group)}</small>
                                      </div>
                                    </div>
                                    <span class="status-tag ${sm.cls}">${sm.label}</span>
                                  </div>
                                  <div class="account-row-meta">
                                    <span>粉丝 <strong>${acc.followers}</strong></span>
                                    <span>作品 <strong>${acc.videos}</strong></span>
                                    <span>同步：${esc(acc.lastSync)}</span>
                                  </div>
                                  <div class="account-row-actions">
                                    <button class="btn btn-sm" type="button" data-action="verify-account" data-id="${acc.id}">
                                      ${icon("shieldCheck", 13)}
                                      刷新状态
                                    </button>
                                    <button class="btn btn-sm${acc.status !== "healthy" ? " btn-primary" : ""}" type="button" data-action="open-reauth" data-id="${acc.id}">
                                      ${icon("refresh", 13)}
                                      重新授权
                                    </button>
                                    <button class="btn btn-sm" type="button" data-action="open-manage-account" data-id="${acc.id}">
                                      ${icon("settings", 13)}
                                      管理
                                    </button>
                                  </div>
                                </div>
                              `;
                            })
                            .join("")
                    }
                  </div>

                  <div class="platform-card-foot">
                    <span>${p.qrTip}</span>
                    <button class="btn btn-ghost" type="button" data-action="open-add-account" data-platform="${p.id}">
                      + 添加${p.name}账号
                    </button>
                  </div>
                </section>
              `;
            })
            .join("")}
        </div>
      `;
    }

    return `
      <div class="info-banner">
        <div class="info-banner-left">
          ${icon("users", 16)}
          <span>我的账号 · ${accounts.length} 个已绑定（四平台全覆盖）</span>
        </div>
        <div class="info-banner-right">平台登录凭证仅保存在本地演示会话，不连接真实外网账号</div>
      </div>

      <div class="sub-toolbar">
        <div class="tab-strip">
          <button class="tab-btn${state.accountTab === "list" ? " active" : ""}" type="button" data-action="set-account-tab" data-tab="list">平台账号 <span>${accounts.length}</span></button>
          <button class="tab-btn${state.accountTab === "groups" ? " active" : ""}" type="button" data-action="set-account-tab" data-tab="groups">账号分组 <span>${groups.length}</span></button>
          <button class="tab-btn${state.accountTab === "logs" ? " active" : ""}" type="button" data-action="set-account-tab" data-tab="logs">登录记录</button>
        </div>

        <div class="filter-row">
          <select id="accountPlatformSelect" class="filter-select" aria-label="按平台筛选">
            <option value="all"${state.accountPlatformFilter === "all" ? " selected" : ""}>全部平台</option>
            ${PLATFORM_LIST.map((p) => `<option value="${p.id}"${state.accountPlatformFilter === p.id ? " selected" : ""}>${p.name}</option>`).join("")}
          </select>
          <select id="accountStatusSelect" class="filter-select" aria-label="按状态筛选">
            <option value="all"${state.accountStatusFilter === "all" ? " selected" : ""}>全部状态</option>
            <option value="healthy"${state.accountStatusFilter === "healthy" ? " selected" : ""}>正常</option>
            <option value="expiring"${state.accountStatusFilter === "expiring" ? " selected" : ""}>即将过期</option>
            <option value="expired"${state.accountStatusFilter === "expired" ? " selected" : ""}>需重连</option>
          </select>
          <input id="accountSearchInput" class="filter-input" type="search" value="${esc(state.accountSearch)}" placeholder="搜索账号名称或分组">
          <button id="verifyAllAccountsBtn" class="btn" type="button" data-action="verify-all-accounts">
            ${icon("shieldCheck", 15)}
            全部验证
          </button>
          <button id="addAccountBtn" class="btn btn-primary" type="button" data-action="open-add-account" data-platform="douyin">
            ${icon("plus", 15)}
            添加账号
          </button>
        </div>
      </div>

      ${bodyHtml}
    `;
  }

  function renderTasks() {
    const tasks = state.data.tasks;
    const q = (state.taskSearch || state.globalQuery).trim().toLowerCase();

    const filtered = tasks.filter((t) => {
      if (state.taskStatusFilter === "running" && t.status !== "running") return false;
      if (state.taskStatusFilter === "attention" && t.status !== "partial_failed" && t.status !== "failed") return false;
      if (state.taskStatusFilter === "completed" && t.status !== "completed") return false;
      if (state.taskStatusFilter === "scheduled" && t.status !== "scheduled") return false;
      if (state.taskPlatformFilter !== "all" && !t.accounts.some((a) => a.platform === state.taskPlatformFilter)) return false;
      if (q && !`${t.title} ${t.fileName} ${t.accounts.map((a) => a.accountName).join(" ")}`.toLowerCase().includes(q)) return false;
      return true;
    });

    const selected = filtered.find((t) => t.id === state.selectedTaskId) || filtered[0] || null;
    if (selected && selected.id !== state.selectedTaskId) {
      state.selectedTaskId = selected.id;
    }

    const counts = {
      all: tasks.length,
      running: tasks.filter((t) => t.status === "running").length,
      attention: tasks.filter((t) => t.status === "partial_failed" || t.status === "failed").length,
      completed: tasks.filter((t) => t.status === "completed").length,
      scheduled: tasks.filter((t) => t.status === "scheduled").length
    };

    const listHtml =
      filtered.length === 0
        ? `<div style="padding:36px 12px;text-align:center;color:var(--muted)">没有匹配当前筛选条件的发布任务</div>`
        : filtered
            .map((t) => {
              const sm = statusMeta(t.status);
              const targets = t.accounts.map((a) => `${PLATFORMS[a.platform].name}·${a.accountName}`).join("、");
              return `
                <button class="task-card${selected && selected.id === t.id ? " active" : ""}" type="button" data-action="select-task" data-id="${t.id}">
                  <span class="plan-dot ${sm.dot}"></span>
                  <div class="task-card-thumb"><img src="${t.cover}" alt=""></div>
                  <div class="task-card-meta">
                    <div class="task-card-badges">
                      <span class="type-chip">视频</span>
                      <span>${t.mode === "scheduled" ? `定时 · ${esc(t.scheduledAt)}` : "直接发布"}</span>
                    </div>
                    <strong>${esc(t.title)}</strong>
                    <small>${esc(t.fileName)}</small>
                    <small>发布到：${esc(targets)}</small>
                  </div>
                  <span class="status-tag ${sm.cls}">${sm.short}</span>
                </button>
              `;
            })
            .join("");

    let detailHtml = `<div style="padding:60px 24px;text-align:center;color:var(--muted)">请从左侧选择一条发布任务查看分账号明细</div>`;
    if (selected) {
      const sm = statusMeta(selected.status);
      const hasFailed = selected.accounts.some((a) => a.status === "failed");
      const stageNames = ["准备任务", "上传与设置", "提交平台", "发布结果"];
      const stageHtml = stageNames
        .map((name, idx) => {
          const num = idx + 1;
          let cls = "";
          if (selected.status === "completed") cls = "done";
          else if (selected.status === "partial_failed" || selected.status === "failed") cls = num < 4 ? "done" : "error";
          else if (num < selected.stage) cls = "done";
          else if (num === selected.stage) cls = "active";
          return `<div class="stage-step ${cls}"><i></i><span>${name}</span></div>`;
        })
        .join("");

      const accRows = selected.accounts
        .map((acc) => {
          const p = PLATFORMS[acc.platform];
          const isFailed = acc.status === "failed";
          const isDone = acc.status === "completed";
          const isRun = acc.status === "running";
          return `
            <div class="task-acc-row">
              <div class="task-acc-left">
                <span class="plat-badge sm ${p.badgeClass}">${p.short}</span>
                <div>
                  <strong>${p.name} · ${esc(acc.accountName)}</strong>
                  <small class="${isFailed ? "err-msg" : ""}">${esc(acc.message)}${acc.errorCode ? ` [${acc.errorCode}]` : ""}</small>
                </div>
              </div>
              <div style="display:flex;align-items:center;gap:6px">
                ${isRun ? `<span class="status-tag info">${icon("loader", 12, "spin")} ${acc.progress}%</span>` : ""}
                ${
                  isDone
                    ? `<button class="btn btn-sm" type="button" data-action="copy-publish-url" data-url="${esc(acc.publishUrl || "")}">${icon("copy", 13)} 复制链接</button>`
                    : ""
                }
                ${
                  isFailed
                    ? `<button class="btn btn-sm btn-primary" type="button" data-action="retry-single-account" data-task-id="${selected.id}" data-account-id="${acc.accountId}">${icon("rotateCcw", 13)} 单账号重试</button>`
                    : ""
                }
                ${
                  acc.status === "scheduled"
                    ? `<span class="status-tag muted">${icon("clock", 12)} 等待定时</span>`
                    : ""
                }
              </div>
            </div>
          `;
        })
        .join("");

      detailHtml = `
        <div class="task-detail-head">
          <div class="task-detail-cover"><img src="${selected.cover}" alt=""></div>
          <div class="task-detail-title">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
              <span class="type-chip">视频</span>
              <span class="status-tag ${sm.cls}">${sm.label}</span>
              ${selected.mode === "scheduled" ? `<span class="status-tag info">定时：${esc(selected.scheduledAt)}</span>` : ""}
            </div>
            <h3>${esc(selected.title)}</h3>
            <p>${esc(selected.fileName)} · ${selected.mode === "scheduled" ? "定时发布" : "直接发布"} · 创建于 ${esc(selected.createdAt)}</p>
            <div class="task-tags-inline">
              ${(selected.tags || []).map((t) => `<span class="hashtag-chip">${esc(t)}</span>`).join("")}
            </div>
          </div>
        </div>

        <div class="task-progress-section">
          <div class="task-progress-top">
            <strong>当前进度：${sm.label}${selected.status === "running" ? `（${selected.progress}%）` : ""}</strong>
            <span>已完成 ${selected.stage}/4 个阶段</span>
          </div>
          <div class="stage-bar${hasFailed ? " failed" : ""}"><em style="width:${selected.progress}%"></em></div>
          <div class="stage-steps">${stageHtml}</div>
        </div>

        <div class="task-accounts-section">
          <div class="card-head" style="margin-bottom:10px">
            <div>
              <h3>账号发布进度</h3>
              <small>每个账号独立显示真实状态和处理操作</small>
            </div>
            <span class="status-tag muted">${selected.accounts.length} 个账号</span>
          </div>
          <div class="task-accounts-list">${accRows}</div>
        </div>

        <div class="task-detail-footer">
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button class="btn" type="button" data-action="open-content-preview" data-id="${selected.id}">
              ${icon("eye", 15)}
              查看发布内容
            </button>
            <button id="retryTaskBtn" class="btn${hasFailed ? " btn-primary" : ""}" type="button" data-action="retry-task" data-id="${selected.id}" ${selected.status === "running" ? "disabled" : ""}>
              ${icon("rotateCcw", 15)}
              ${hasFailed ? "一键重发失败账号" : "重新发布"}
            </button>
          </div>
          <button class="btn btn-danger-outline" type="button" data-action="delete-task" data-id="${selected.id}">
            ${icon("trash", 15)}
            删除记录
          </button>
        </div>
      `;
    }

    return `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap">
        <div class="filter-row">
          <select id="taskPlatformSelect" class="filter-select" aria-label="按平台筛选任务">
            <option value="all"${state.taskPlatformFilter === "all" ? " selected" : ""}>全部平台</option>
            ${PLATFORM_LIST.map((p) => `<option value="${p.id}"${state.taskPlatformFilter === p.id ? " selected" : ""}>${p.name}</option>`).join("")}
          </select>
        </div>
        <button id="tasksNewPublishBtn" class="btn btn-primary" type="button" data-action="open-publish-modal">
          ${icon("plus", 16)}
          新建发布
        </button>
      </div>

      <div class="task-center-shell">
        <div class="task-list-pane">
          <input id="taskSearchInput" class="filter-input" style="width:100%" type="search" value="${esc(state.taskSearch)}" placeholder="搜索标题、账号或任务">
          <div class="task-filter-pills">
            <button class="pill-filter${state.taskStatusFilter === "all" ? " active" : ""}" type="button" data-action="set-task-filter" data-filter="all">全部 ${counts.all}</button>
            <button class="pill-filter${state.taskStatusFilter === "running" ? " active" : ""}" type="button" data-action="set-task-filter" data-filter="running">发布中 ${counts.running}</button>
            <button class="pill-filter${state.taskStatusFilter === "attention" ? " active" : ""}" type="button" data-action="set-task-filter" data-filter="attention">需处理 ${counts.attention}</button>
            <button class="pill-filter${state.taskStatusFilter === "completed" ? " active" : ""}" type="button" data-action="set-task-filter" data-filter="completed">已完成 ${counts.completed}</button>
            <button class="pill-filter${state.taskStatusFilter === "scheduled" ? " active" : ""}" type="button" data-action="set-task-filter" data-filter="scheduled">定时中 ${counts.scheduled}</button>
          </div>
          <div class="task-cards-scroll">${listHtml}</div>
        </div>
        <div class="task-detail-pane">${detailHtml}</div>
      </div>
    `;
  }

  function renderDashboard() {
    const d = getDashboardComputed();
    const avgVal = Math.round(d.series.reduce((s, x) => s + x.views, 0) / Math.max(1, d.series.length));
    const peakPt = d.series.reduce((best, cur) => (cur.views > best.views ? cur : best), d.series[0]);

    const donutSlices = PLATFORM_LIST.map((p) => ({
      id: p.id,
      name: p.name,
      color: p.color,
      views: d.breakdown[p.id].views
    }));

    const platformTableRows = PLATFORM_LIST.map((p) => {
      const b = d.breakdown[p.id];
      const succRate = ((b.success / Math.max(1, b.pubs)) * 100).toFixed(1);
      return `
        <tr>
          <td><div style="display:flex;align-items:center;gap:8px"><span class="plat-badge sm ${p.badgeClass}">${p.short}</span><strong>${p.name}</strong></div></td>
          <td><strong>${b.pubs}</strong> 次</td>
          <td>
            <div style="display:flex;align-items:center;gap:8px">
              <div style="width:68px;height:6px;border-radius:99px;background:var(--border);overflow:hidden"><span style="display:block;height:100%;width:${succRate}%;background:var(--success)"></span></div>
              <span>${succRate}%</span>
            </div>
          </td>
          <td><strong>${CHARTS.fmtNumber(b.views)}</strong></td>
          <td>${b.rate}%</td>
          <td><span class="kpi-trend">${b.trend}</span></td>
        </tr>
      `;
    }).join("");

    const topVideoRows = state.data.topVideos
      .filter((v) => state.dashPlatform === "all" || v.platform === state.dashPlatform)
      .map((v) => {
        const p = PLATFORMS[v.platform];
        return `
          <tr>
            <td><strong>${esc(v.title)}</strong></td>
            <td><span class="plat-badge sm ${p.badgeClass}">${p.short}</span> ${p.name}</td>
            <td>${v.views}</td>
            <td>${v.likes}</td>
            <td>${v.rate}</td>
          </tr>
        `;
      })
      .join("");

    return `
      <div class="info-banner">
        <div class="info-banner-left">
          ${icon("barChart", 16)}
          <span>统计范围：全部矩阵账号（${state.data.accounts.length} 个）</span>
        </div>
        <div class="info-banner-right">新建发布与失败重试后，图表与发布概况实时联动刷新</div>
      </div>

      <div class="dashboard-toolbar">
        <div class="seg-group" role="group" aria-label="统计周期">
          <button class="seg-btn${state.dashRange === "7d" ? " active" : ""}" type="button" data-action="set-dash-range" data-range="7d">近 7 天</button>
          <button class="seg-btn${state.dashRange === "30d" ? " active" : ""}" type="button" data-action="set-dash-range" data-range="30d">近 30 天</button>
          <button class="seg-btn${state.dashRange === "90d" ? " active" : ""}" type="button" data-action="set-dash-range" data-range="90d">近 90 天</button>
        </div>

        <div class="filter-row">
          <select id="dashPlatformSelect" class="filter-select" aria-label="看板平台筛选">
            <option value="all"${state.dashPlatform === "all" ? " selected" : ""}>全部平台</option>
            ${PLATFORM_LIST.map((p) => `<option value="${p.id}"${state.dashPlatform === p.id ? " selected" : ""}>${p.name}</option>`).join("")}
          </select>
          <button id="exportReportBtn" class="btn btn-primary" type="button" data-action="export-report">
            ${icon("download", 15)}
            导出报表
          </button>
        </div>
      </div>

      <section class="summary-strip-card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
          <div>
            <h3 style="font-size:15.5px">发布概况</h3>
            <small style="color:var(--muted);font-size:12px">内容数按视频去重，平台次数按发布平台累计</small>
          </div>
          <span class="status-tag info">全矩阵 · ${d.label}</span>
        </div>
        <div class="summary-strip-grid">
          <div class="summary-metric">
            <label>内容发布数</label>
            <strong id="dashContentCount">${d.contentCount}</strong><span>条内容</span>
          </div>
          <div class="summary-metric">
            <label>平台发布次数</label>
            <strong id="dashPlatformPubs">${d.totalPubs}</strong><span>次发布</span>
          </div>
          <div class="summary-metric">
            <label>成功发布次数</label>
            <strong id="dashSuccessPubs">${d.totalSuccess}</strong><span>次成功</span>
          </div>
          <div class="summary-metric">
            <label>发布成功率</label>
            <strong id="dashSuccessRate">${d.successRate}%</strong><span>当前周期</span>
          </div>
        </div>
      </section>

      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-icon blue">${icon("play", 18)}</div>
          <div>
            <div class="kpi-label">总播放量</div>
            <div class="kpi-value">${d.views.toLocaleString("zh-CN")}</div>
            <div class="kpi-trend">↗ ${d.viewsGrowth}<span>较上一周期</span></div>
          </div>
        </div>
        <div class="kpi-card">
          <div class="kpi-icon rose">${icon("heart", 18)}</div>
          <div>
            <div class="kpi-label">获赞量</div>
            <div class="kpi-value">${d.likes.toLocaleString("zh-CN")}</div>
            <div class="kpi-trend">↗ ${d.likesGrowth}<span>较上一周期</span></div>
          </div>
        </div>
        <div class="kpi-card">
          <div class="kpi-icon cyan">${icon("message", 18)}</div>
          <div>
            <div class="kpi-label">评论量</div>
            <div class="kpi-value">${d.comments.toLocaleString("zh-CN")}</div>
            <div class="kpi-trend">↗ ${d.commentsGrowth}<span>较上一周期</span></div>
          </div>
        </div>
        <div class="kpi-card">
          <div class="kpi-icon amber">${icon("share", 18)}</div>
          <div>
            <div class="kpi-label">转发量</div>
            <div class="kpi-value">${d.shares.toLocaleString("zh-CN")}</div>
            <div class="kpi-trend">↗ ${d.sharesGrowth}<span>较上一周期</span></div>
          </div>
        </div>
      </div>

      <div class="charts-grid">
        <section class="card">
          <div class="card-head">
            <div>
              <h3>内容表现趋势</h3>
              <small>日均 ${avgVal.toLocaleString("zh-CN")} · 最高 ${peakPt.label}（${peakPt.views.toLocaleString("zh-CN")}）</small>
            </div>
            <div class="seg-group">
              <button class="seg-btn${state.dashMetric === "views" ? " active" : ""}" type="button" data-action="set-dash-metric" data-metric="views">播放量</button>
              <button class="seg-btn${state.dashMetric === "engagements" ? " active" : ""}" type="button" data-action="set-dash-metric" data-metric="engagements">互动量</button>
              <button class="seg-btn${state.dashMetric === "rate" ? " active" : ""}" type="button" data-action="set-dash-metric" data-metric="rate">互动率</button>
            </div>
          </div>
          ${CHARTS.renderDashboardBarChart(d.series, state.dashMetric)}
        </section>

        <section class="card">
          <div class="card-head">
            <div>
              <h3>平台播放分布</h3>
              <small>点击或悬停图例筛选平台占比</small>
            </div>
            ${state.dashPlatform !== "all" ? `<button class="btn btn-ghost" type="button" data-action="filter-dash-platform" data-platform="all">重置</button>` : ""}
          </div>
          ${CHARTS.renderDashboardDonutChart(donutSlices, state.dashPlatform)}
        </section>
      </div>

      <div class="overview-grid-main">
        <section class="card">
          <div class="card-head">
            <div>
              <h3>四平台发布表现对比</h3>
              <small>按平台统计发布次数、成功率、播放与互动率</small>
            </div>
          </div>
          <div class="data-table-wrap">
            <table class="data-table">
              <thead>
                <tr><th>平台</th><th>发布次数</th><th>成功率</th><th>总播放量</th><th>互动率</th><th>周期趋势</th></tr>
              </thead>
              <tbody>${platformTableRows}</tbody>
            </table>
          </div>
        </section>

        <section class="card">
          <div class="card-head">
            <div>
              <h3>高表现内容排行</h3>
              <small>${d.label}热门视频表现</small>
            </div>
          </div>
          <div class="data-table-wrap">
            <table class="data-table">
              <thead>
                <tr><th>视频内容</th><th>平台</th><th>播放量</th><th>点赞</th><th>互动率</th></tr>
              </thead>
              <tbody>${topVideoRows}</tbody>
            </table>
          </div>
        </section>
      </div>
    `;
  }

  function renderCalendar() {
    const days = [
      { key: "12/27", label: "周日 · 12/27", today: false },
      { key: "12/28", label: "周一 · 12/28（今天）", today: true },
      { key: "12/29", label: "周二 · 12/29", today: false },
      { key: "12/30", label: "周三 · 12/30", today: false },
      { key: "12/31", label: "周四 · 12/31", today: false },
      { key: "01/01", label: "周五 · 01/01", today: false },
      { key: "01/02", label: "周六 · 01/02", today: false }
    ];

    const cols = days
      .map((day, idx) => {
        const dayTasks = state.data.tasks.filter((t) => {
          const targetDate = t.scheduledAt || t.createdAt;
          if (idx === 0) return targetDate.includes("12-27");
          if (idx === 1) return targetDate.includes("12-28");
          if (idx === 2) return targetDate.includes("12-29");
          if (idx === 3) return targetDate.includes("12-30");
          return false;
        });
        return `
          <div class="cal-day-col${day.today ? " today" : ""}">
            <div class="cal-day-head">
              <span>${day.label}</span>
              <span style="color:var(--muted)">${dayTasks.length}</span>
            </div>
            ${
              dayTasks.length === 0
                ? `<div style="color:var(--muted);font-size:12px;margin:auto 0;text-align:center">暂无排期</div>`
                : dayTasks
                    .map((t) => {
                      const sm = statusMeta(t.status);
                      return `
                        <button class="cal-item" type="button" data-action="jump-task" data-id="${t.id}">
                          <span class="status-tag ${sm.cls}" style="font-size:11px;padding:1px 6px">${esc(t.scheduleTimeLabel)} · ${sm.short}</span>
                          <strong>${esc(t.title)}</strong>
                          <small style="color:var(--muted)">${t.accounts.length} 个账号</small>
                        </button>
                      `;
                    })
                    .join("")
            }
          </div>
        `;
      })
      .join("");

    return `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
        <div>
          <h3 style="font-size:16px">2026年12月 第五周排期</h3>
          <small style="color:var(--muted)">点击任意卡片查看分账号发布状态，或新增定时排期</small>
        </div>
        <button class="btn btn-primary" type="button" data-action="open-publish-scheduled">
          ${icon("plus", 15)}
          新建定时排期
        </button>
      </div>
      <div class="calendar-grid">${cols}</div>
    `;
  }

  function renderMaterials() {
    const cards = DATA.MATERIALS.map(
      (m) => `
        <article class="material-card">
          <div class="material-cover">
            <img src="${m.cover}" alt="${esc(m.title)}">
            <span class="material-duration">${m.duration}</span>
          </div>
          <div class="material-body">
            <strong style="font-size:14px">${esc(m.title)}</strong>
            <small style="color:var(--muted);font-size:12px">${m.resolution} · ${m.size}</small>
            <div class="task-tags-inline" style="margin-top:0">
              ${m.tags.map((t) => `<span class="hashtag-chip">${esc(t)}</span>`).join("")}
            </div>
            <button class="btn btn-primary btn-sm" type="button" data-action="publish-from-material" data-id="${m.id}">
              ${icon("send", 13)}
              使用该素材发布
            </button>
          </div>
        </article>
      `
    ).join("");

    return `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
        <div>
          <h3 style="font-size:16px">成品视频素材（${DATA.MATERIALS.length} 条脱敏示例）</h3>
          <small style="color:var(--muted)">点击素材即可直接进入多平台一键发布流程</small>
        </div>
        <button class="btn btn-primary" type="button" data-action="open-publish-modal">
          ${icon("plus", 15)}
          新建发布
        </button>
      </div>
      <div class="materials-grid">${cards}</div>
    `;
  }

  function renderModals() {
    let html = "";

    // Notification Popover
    if (state.notifOpen) {
      const abn = state.data.accounts.filter((a) => a.status !== "healthy");
      const failed = state.data.tasks.filter((t) => t.status === "partial_failed" || t.status === "failed");
      html += `
        <div class="notif-popover" role="dialog" aria-label="运营提醒">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <strong>运营提醒（${abn.length + failed.length}）</strong>
            <button class="btn btn-ghost" type="button" data-action="toggle-notif">关闭</button>
          </div>
          ${
            abn.length + failed.length === 0
              ? `<p style="color:var(--muted);font-size:12.5px">当前暂无异常提醒</p>`
              : [
                  ...abn.map(
                    (a) => `
                      <div class="alert-row" style="padding:8px 10px">
                        <div>
                          <strong style="font-size:12.5px">${PLATFORMS[a.platform].name} · ${esc(a.name)}</strong>
                          <small style="display:block;color:var(--muted);font-size:11.5px">${accountStatusMeta(a.status).label}</small>
                        </div>
                        <button class="btn btn-sm" type="button" data-action="open-reauth" data-id="${a.id}">续期</button>
                      </div>
                    `
                  ),
                  ...failed.map(
                    (t) => `
                      <div class="alert-row" style="padding:8px 10px">
                        <div>
                          <strong style="font-size:12.5px">${esc(t.title)}</strong>
                          <small style="display:block;color:var(--danger-text);font-size:11.5px">存在失败账号，可一键重发</small>
                        </div>
                        <button class="btn btn-sm" type="button" data-action="jump-task" data-id="${t.id}">处理</button>
                      </div>
                    `
                  )
                ].join("")
          }
        </div>
      `;
    }

    // 1. New Publish Modal (Core Closed-Loop)
    if (state.publishModal) {
      const pm = state.publishModal;
      const videoCards = DATA.MATERIALS.map(
        (m) => `
          <button class="video-pick-card${pm.materialId === m.id ? " active" : ""}" type="button" data-action="pick-pub-material" data-id="${m.id}">
            <img src="${m.cover}" alt="">
            <strong>${esc(m.title)}</strong>
            <small style="color:var(--muted);font-size:11px">${m.duration} · ${m.size}</small>
          </button>
        `
      ).join("");

      const accItems = state.data.accounts
        .map((a) => {
          const p = PLATFORMS[a.platform];
          const checked = pm.selectedAccountIds.includes(a.id);
          const isExpired = a.status === "expired";
          return `
            <div class="acc-check-item${checked ? " selected" : ""}${isExpired ? " disabled" : ""}" data-action="${isExpired ? "" : "toggle-pub-account"}" data-id="${a.id}">
              <div class="acc-check-left">
                <span class="plat-badge sm ${p.badgeClass}">${p.short}</span>
                <div>
                  <strong style="font-size:13px;display:block">${esc(a.name)}</strong>
                  <small style="font-size:11px;color:var(--muted)">${p.name} · ${accountStatusMeta(a.status).label}</small>
                </div>
              </div>
              ${
                isExpired
                  ? `<button class="btn btn-sm" type="button" data-action="quick-renew-in-modal" data-id="${a.id}">快捷续期</button>`
                  : `<input type="checkbox" ${checked ? "checked" : ""} tabindex="-1" aria-label="选择${esc(a.name)}">`
              }
            </div>
          `;
        })
        .join("");

      html += `
        <div class="modal-backdrop" data-action="close-modal-backdrop">
          <div class="modal-box" role="dialog" aria-modal="true" aria-label="新建多平台发布任务">
            <div class="modal-header">
              <div>
                <h3>新建多平台发布</h3>
                <small style="color:var(--muted);font-size:12px">一次配置内容，同步分发至抖音、视频号、小红书与快手</small>
              </div>
              <button class="icon-btn" type="button" data-action="close-modals" aria-label="关闭">${icon("x", 18)}</button>
            </div>

            <div class="modal-body">
              <div class="form-field">
                <div style="display:flex;justify-content:space-between;align-items:center">
                  <label>1. 选择视频素材与封面</label>
                  <button class="btn btn-sm" type="button" data-action="pick-local-media">
                    ${icon("upload", 13)}
                    从本地选文件（纯内存预览）
                  </button>
                </div>
                <div class="video-picker-grid">${videoCards}</div>
                <div style="display:flex;align-items:center;gap:12px;padding:8px 10px;border-radius:9px;background:var(--surface-soft);border:1px solid var(--border)">
                  <img src="${pm.cover}" alt="封面预览" style="width:76px;height:48px;object-fit:cover;border-radius:6px">
                  <div style="min-width:0">
                    <strong style="display:block;font-size:13px">当前已选：${esc(pm.fileName)}</strong>
                    <small style="color:var(--muted);font-size:12px">封面已自动提取，支持四平台竖屏自适应</small>
                  </div>
                </div>
              </div>

              <div class="form-field">
                <label for="pubTitleInput">2. 视频标题</label>
                <input id="pubTitleInput" class="form-input" type="text" value="${esc(pm.title)}" placeholder="请输入吸引点击的视频标题">
              </div>

              <div class="form-field">
                <label for="pubCaptionInput">3. 正文文案</label>
                <textarea id="pubCaptionInput" class="form-textarea" placeholder="请输入视频简介或引导互动文案">${esc(pm.caption)}</textarea>
              </div>

              <div class="form-field">
                <label>4. 话题标签（点击快捷插入）</label>
                <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:4px">
                  ${DATA.QUICK_HASHTAGS.map(
                    (tag) => `<button class="pill-filter${pm.tags.includes(tag) ? " active" : ""}" type="button" data-action="toggle-pub-tag" data-tag="${esc(tag)}">${esc(tag)}</button>`
                  ).join("")}
                </div>
                <div style="display:flex;gap:8px">
                  <input id="pubCustomTagInput" class="form-input" type="text" value="${esc(pm.tagInput)}" placeholder="输入自定义话题，如 #运营复盘">
                  <button class="btn" type="button" data-action="add-custom-tag">添加标签</button>
                </div>
              </div>

              <div class="form-field">
                <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
                  <label>5. 选择四平台目标账号（已选 ${pm.selectedAccountIds.length} 个）</label>
                  <div style="display:flex;gap:6px;flex-wrap:wrap">
                    <button class="btn btn-sm" type="button" data-action="select-all-healthy">一键全选正常账号</button>
                    <button class="btn btn-sm" type="button" data-action="clear-pub-accounts">清空</button>
                  </div>
                </div>
                <div class="account-picker-grid">${accItems}</div>
              </div>

              <div class="form-field">
                <label>6. 发布方式</label>
                <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap">
                  <div class="seg-group">
                    <button id="pubModeImmediateBtn" class="seg-btn${pm.mode === "immediate" ? " active" : ""}" type="button" data-action="set-pub-mode" data-mode="immediate">立即发布</button>
                    <button id="pubModeScheduledBtn" class="seg-btn${pm.mode === "scheduled" ? " active" : ""}" type="button" data-action="set-pub-mode" data-mode="scheduled">定时发布</button>
                  </div>
                  ${
                    pm.mode === "scheduled"
                      ? `<div style="display:flex;gap:8px;align-items:center">
                           <input id="pubScheduleDate" class="filter-input" type="date" value="${esc(pm.scheduleDate)}">
                           <input id="pubScheduleTime" class="filter-input" type="time" value="${esc(pm.scheduleTime)}">
                         </div>`
                      : `<small style="color:var(--muted)">提交后将在任务中心实时并发推进四平台发布进度</small>`
                  }
                </div>
              </div>
            </div>

            <div class="modal-footer">
              <button class="btn" type="button" data-action="close-modals">取消</button>
              <button id="submitPublishBtn" class="btn btn-primary" type="button" data-action="submit-publish">
                ${icon("send", 15)}
                ${pm.mode === "scheduled" ? "确认定时排期" : "立即发起多平台发布"}
              </button>
            </div>
          </div>
        </div>
      `;
    }

    // 2. Re-auth QR Modal
    if (state.reauthModal) {
      const acc = state.data.accounts.find((a) => a.id === state.reauthModal.accountId);
      if (acc) {
        const p = PLATFORMS[acc.platform];
        html += `
          <div class="modal-backdrop" data-action="close-modal-backdrop">
            <div class="modal-box sm" role="dialog" aria-modal="true" aria-label="重新授权登录">
              <div class="modal-header">
                <h3>${p.name}账号重新授权</h3>
                <button class="icon-btn" type="button" data-action="close-modals" aria-label="关闭">${icon("x", 18)}</button>
              </div>
              <div class="modal-body" style="text-align:center">
                <div style="display:flex;align-items:center;justify-content:center;gap:8px">
                  <span class="plat-badge sm ${p.badgeClass}">${p.short}</span>
                  <strong>${esc(acc.name)}</strong>
                  <span class="status-tag ${accountStatusMeta(acc.status).cls}">${accountStatusMeta(acc.status).label}</span>
                </div>
                <div class="qr-box">
                  <img src="${DATA.makeQrSvg(acc.name.length)}" alt="模拟授权二维码" width="156" height="156">
                </div>
                <p style="color:var(--muted);font-size:12.5px">${p.qrTip}（演示环境可点击下方按钮一键模拟扫码续期）</p>
              </div>
              <div class="modal-footer">
                <button class="btn" type="button" data-action="close-modals">取消</button>
                <button id="confirmReauthBtn" class="btn btn-primary" type="button" data-action="confirm-reauth" data-id="${acc.id}">
                  ${icon("checkCircle", 15)}
                  一键模拟扫码续期
                </button>
              </div>
            </div>
          </div>
        `;
      }
    }

    // 3. Add Account Modal
    if (state.addAccountModal) {
      const am = state.addAccountModal;
      html += `
        <div class="modal-backdrop" data-action="close-modal-backdrop">
          <div class="modal-box sm" role="dialog" aria-modal="true" aria-label="新增绑定平台账号">
            <div class="modal-header">
              <h3>新增绑定平台账号</h3>
              <button class="icon-btn" type="button" data-action="close-modals" aria-label="关闭">${icon("x", 18)}</button>
            </div>
            <div class="modal-body">
              <div class="form-field">
                <label for="newAccPlatform">所属平台</label>
                <select id="newAccPlatform" class="form-input">
                  ${PLATFORM_LIST.map((p) => `<option value="${p.id}"${am.platform === p.id ? " selected" : ""}>${p.name}</option>`).join("")}
                </select>
              </div>
              <div class="form-field">
                <label for="newAccName">账号昵称（虚构演示名称）</label>
                <input id="newAccName" class="form-input" type="text" value="${esc(am.name)}" placeholder="例如：创意剪辑实验室">
              </div>
              <div class="form-field">
                <label for="newAccGroup">所属运营分组</label>
                <select id="newAccGroup" class="form-input">
                  ${["效率科技组", "生活美学组", "好物测评组"].map((g) => `<option value="${g}"${am.group === g ? " selected" : ""}>${g}</option>`).join("")}
                </select>
              </div>
              <div class="qr-box" style="width:140px;height:140px">
                <img src="${DATA.makeQrSvg(9)}" alt="模拟绑定二维码" width="116" height="116">
              </div>
            </div>
            <div class="modal-footer">
              <button class="btn" type="button" data-action="close-modals">取消</button>
              <button id="confirmAddAccountBtn" class="btn btn-primary" type="button" data-action="confirm-add-account">
                ${icon("plus", 15)}
                模拟扫码并绑定
              </button>
            </div>
          </div>
        </div>
      `;
    }

    // 4. Manage Account Modal
    if (state.manageAccountModal) {
      const acc = state.data.accounts.find((a) => a.id === state.manageAccountModal.accountId);
      if (acc) {
        html += `
          <div class="modal-backdrop" data-action="close-modal-backdrop">
            <div class="modal-box sm" role="dialog" aria-modal="true" aria-label="管理账号信息">
              <div class="modal-header">
                <h3>管理账号 · ${esc(acc.name)}</h3>
                <button class="icon-btn" type="button" data-action="close-modals" aria-label="关闭">${icon("x", 18)}</button>
              </div>
              <div class="modal-body">
                <div class="form-field">
                  <label for="manageAccGroup">运营分组</label>
                  <select id="manageAccGroup" class="form-input">
                    ${["效率科技组", "生活美学组", "好物测评组"].map((g) => `<option value="${g}"${acc.group === g ? " selected" : ""}>${g}</option>`).join("")}
                  </select>
                </div>
                <p style="color:var(--muted);font-size:12.5px">账号标识：${esc(acc.handle)} · 粉丝：${acc.followers} · 已发布作品：${acc.videos}</p>
              </div>
              <div class="modal-footer">
                <button class="btn btn-danger-outline" type="button" data-action="unbind-account" data-id="${acc.id}">解绑账号</button>
                <button class="btn btn-primary" type="button" data-action="save-manage-account" data-id="${acc.id}">保存分组</button>
              </div>
            </div>
          </div>
        `;
      }
    }

    // 5. Content Preview Modal
    if (state.contentPreviewModal) {
      const task = state.data.tasks.find((t) => t.id === state.contentPreviewModal.taskId);
      if (task) {
        html += `
          <div class="modal-backdrop" data-action="close-modal-backdrop">
            <div class="modal-box sm" role="dialog" aria-modal="true" aria-label="发布内容预览">
              <div class="modal-header">
                <h3>发布内容详情</h3>
                <button class="icon-btn" type="button" data-action="close-modals" aria-label="关闭">${icon("x", 18)}</button>
              </div>
              <div class="modal-body">
                <img src="${task.cover}" alt="视频封面" style="width:100%;border-radius:10px;display:block">
                <div>
                  <strong style="font-size:16px">${esc(task.title)}</strong>
                  <p style="color:var(--text-secondary);margin-top:6px;font-size:13.5px">${esc(task.caption)}</p>
                  <div class="task-tags-inline">
                    ${(task.tags || []).map((t) => `<span class="hashtag-chip">${esc(t)}</span>`).join("")}
                  </div>
                </div>
              </div>
              <div class="modal-footer">
                <button class="btn btn-primary" type="button" data-action="close-modals">关闭</button>
              </div>
            </div>
          </div>
        `;
      }
    }

    return html;
  }

  function render() {
    const metrics = computeMetrics();
    let mainContent = "";
    if (state.view === "overview") mainContent = renderOverview(metrics);
    else if (state.view === "accounts") mainContent = renderAccounts();
    else if (state.view === "tasks") mainContent = renderTasks();
    else if (state.view === "dashboard") mainContent = renderDashboard();
    else if (state.view === "calendar") mainContent = renderCalendar();
    else if (state.view === "materials") mainContent = renderMaterials();

    rootEl.innerHTML = `
      <div class="app-layout">
        ${renderSidebar(metrics)}
        <div class="main-area">
          ${renderTopbar(metrics)}
          <main class="content-body">${mainContent}</main>
        </div>
      </div>
      ${renderModals()}
    `;

    CHARTS.bindChartTooltips(rootEl);
    bindInputs();
  }

  function bindInputs() {
    const gSearch = document.getElementById("globalSearchInput");
    if (gSearch) {
      gSearch.addEventListener("input", (e) => {
        state.globalQuery = e.target.value;
        if (state.view === "tasks") {
          state.taskSearch = state.globalQuery;
          render();
        } else if (state.view === "accounts") {
          state.accountSearch = state.globalQuery;
          render();
        }
      });
      gSearch.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && state.globalQuery.trim()) {
          state.taskSearch = state.globalQuery;
          switchView("tasks");
        }
      });
    }

    const accPlat = document.getElementById("accountPlatformSelect");
    if (accPlat) {
      accPlat.addEventListener("change", (e) => {
        state.accountPlatformFilter = e.target.value;
        render();
      });
    }
    const accStat = document.getElementById("accountStatusSelect");
    if (accStat) {
      accStat.addEventListener("change", (e) => {
        state.accountStatusFilter = e.target.value;
        render();
      });
    }
    const accSearch = document.getElementById("accountSearchInput");
    if (accSearch) {
      accSearch.addEventListener("input", (e) => {
        state.accountSearch = e.target.value;
        render();
        const next = document.getElementById("accountSearchInput");
        if (next) {
          next.focus();
          next.setSelectionRange(next.value.length, next.value.length);
        }
      });
    }

    const taskPlat = document.getElementById("taskPlatformSelect");
    if (taskPlat) {
      taskPlat.addEventListener("change", (e) => {
        state.taskPlatformFilter = e.target.value;
        render();
      });
    }
    const taskSearch = document.getElementById("taskSearchInput");
    if (taskSearch) {
      taskSearch.addEventListener("input", (e) => {
        state.taskSearch = e.target.value;
        render();
        const next = document.getElementById("taskSearchInput");
        if (next) {
          next.focus();
          next.setSelectionRange(next.value.length, next.value.length);
        }
      });
    }

    const dashPlat = document.getElementById("dashPlatformSelect");
    if (dashPlat) {
      dashPlat.addEventListener("change", (e) => {
        state.dashPlatform = e.target.value;
        render();
      });
    }

    if (state.publishModal) {
      const tInput = document.getElementById("pubTitleInput");
      if (tInput) tInput.addEventListener("input", (e) => { state.publishModal.title = e.target.value; });
      const cInput = document.getElementById("pubCaptionInput");
      if (cInput) cInput.addEventListener("input", (e) => { state.publishModal.caption = e.target.value; });
      const tagIn = document.getElementById("pubCustomTagInput");
      if (tagIn) tagIn.addEventListener("input", (e) => { state.publishModal.tagInput = e.target.value; });
      const dIn = document.getElementById("pubScheduleDate");
      if (dIn) dIn.addEventListener("change", (e) => { state.publishModal.scheduleDate = e.target.value; });
      const tmIn = document.getElementById("pubScheduleTime");
      if (tmIn) tmIn.addEventListener("change", (e) => { state.publishModal.scheduleTime = e.target.value; });
    }

    if (state.addAccountModal) {
      const pSel = document.getElementById("newAccPlatform");
      if (pSel) pSel.addEventListener("change", (e) => { state.addAccountModal.platform = e.target.value; });
      const nIn = document.getElementById("newAccName");
      if (nIn) nIn.addEventListener("input", (e) => { state.addAccountModal.name = e.target.value; });
      const gSel = document.getElementById("newAccGroup");
      if (gSel) gSel.addEventListener("change", (e) => { state.addAccountModal.group = e.target.value; });
    }
  }

  rootEl.addEventListener("click", (e) => {
    const slice = e.target.closest("[data-platform-slice]");
    if (slice) {
      const p = slice.getAttribute("data-platform-slice");
      state.dashPlatform = state.dashPlatform === p ? "all" : p;
      render();
      return;
    }

    const el = e.target.closest("[data-action]");
    if (!el) return;
    const action = el.getAttribute("data-action");
    if (!action) return;

    if (action === "close-modal-backdrop" && e.target !== el) return;

    switch (action) {
      case "nav": {
        switchView(el.getAttribute("data-view"));
        break;
      }
      case "toggle-mobile-menu": {
        state.mobileMenuOpen = !state.mobileMenuOpen;
        render();
        break;
      }
      case "close-mobile-menu": {
        state.mobileMenuOpen = false;
        render();
        break;
      }
      case "toggle-theme": {
        state.manualTheme = true;
        state.theme = state.theme === "dark" ? "light" : "dark";
        syncTheme();
        render();
        break;
      }
      case "toggle-notif": {
        state.notifOpen = !state.notifOpen;
        render();
        break;
      }
      case "jump-task": {
        state.selectedTaskId = el.getAttribute("data-id");
        state.taskStatusFilter = "all";
        switchView("tasks");
        break;
      }
      case "jump-platform-accounts": {
        state.accountPlatformFilter = el.getAttribute("data-platform");
        state.accountTab = "list";
        switchView("accounts");
        break;
      }
      case "handle-all-alerts": {
        state.data.accounts.forEach((a) => {
          a.status = "healthy";
          a.lastSync = "刚刚已续期";
        });
        const failedTask = state.data.tasks.find((t) => t.status === "partial_failed" || t.status === "failed");
        if (failedTask) {
          const failedIds = failedTask.accounts.filter((a) => a.status === "failed").map((a) => a.accountId);
          runSimulatedPublish(failedTask.id, failedIds);
        }
        showToast("已一键续期全部异常账号并触发失败任务重发", "success");
        render();
        break;
      }
      case "set-account-tab": {
        state.accountTab = el.getAttribute("data-tab");
        render();
        break;
      }
      case "verify-account": {
        const id = el.getAttribute("data-id");
        const acc = state.data.accounts.find((a) => a.id === id);
        if (acc) {
          acc.lastSync = "刚刚验证";
          state.data.loginLogs.unshift({
            id: `ll-${Date.now()}`,
            time: formatNowTime(),
            account: acc.name,
            platform: acc.platform,
            action: acc.status === "healthy" ? "状态刷新正常" : "检测到凭证需续期",
            status: acc.status === "healthy" ? "success" : "warning"
          });
          showToast(`已刷新「${acc.name}」在线状态`, "info");
          render();
        }
        break;
      }
      case "verify-all-accounts": {
        state.data.accounts.forEach((a) => {
          if (a.status === "healthy") a.lastSync = "刚刚验证";
        });
        showToast("已完成全平台 9 个矩阵账号状态校验", "success");
        render();
        break;
      }
      case "open-reauth": {
        state.notifOpen = false;
        state.reauthModal = { accountId: el.getAttribute("data-id") };
        render();
        break;
      }
      case "confirm-reauth": {
        const id = el.getAttribute("data-id");
        const acc = state.data.accounts.find((a) => a.id === id);
        if (acc) {
          acc.status = "healthy";
          acc.lastSync = "刚刚扫码续期";
          state.data.loginLogs.unshift({
            id: `ll-${Date.now()}`,
            time: formatNowTime(),
            account: acc.name,
            platform: acc.platform,
            action: "模拟扫码重新授权成功",
            status: "success"
          });
          state.reauthModal = null;
          showToast(`「${acc.name}」重新授权成功，账号已恢复正常`, "success");
          render();
        }
        break;
      }
      case "open-add-account": {
        state.addAccountModal = {
          platform: el.getAttribute("data-platform") || "douyin",
          name: "",
          group: "效率科技组"
        };
        render();
        break;
      }
      case "confirm-add-account": {
        const am = state.addAccountModal;
        const name = (am && am.name ? am.name : "").trim() || `${PLATFORMS[am.platform].name}新矩阵号`;
        const colors = { douyin: "#2563eb", shipinhao: "#059669", xiaohongshu: "#e11d48", kuaishou: "#ea580c" };
        state.data.accounts.push({
          id: `acc-${Date.now()}`,
          platform: am.platform,
          name,
          handle: `@matrix_${Math.floor(1000 + Math.random() * 9000)}`,
          group: am.group || "效率科技组",
          status: "healthy",
          followers: "1.2万",
          videos: 12,
          lastSync: "刚刚绑定",
          avatarChar: name.slice(0, 1),
          avatarColor: colors[am.platform] || "#2563eb"
        });
        state.addAccountModal = null;
        showToast(`已成功绑定${PLATFORMS[am.platform].name}账号「${name}」`, "success");
        render();
        break;
      }
      case "open-manage-account": {
        state.manageAccountModal = { accountId: el.getAttribute("data-id") };
        render();
        break;
      }
      case "save-manage-account": {
        const id = el.getAttribute("data-id");
        const acc = state.data.accounts.find((a) => a.id === id);
        const sel = document.getElementById("manageAccGroup");
        if (acc && sel) {
          acc.group = sel.value;
          showToast(`已将「${acc.name}」移动至 ${acc.group}`, "success");
        }
        state.manageAccountModal = null;
        render();
        break;
      }
      case "unbind-account": {
        const id = el.getAttribute("data-id");
        state.data.accounts = state.data.accounts.filter((a) => a.id !== id);
        state.manageAccountModal = null;
        showToast("已解绑该演示账号", "info");
        render();
        break;
      }
      case "set-task-filter": {
        state.taskStatusFilter = el.getAttribute("data-filter");
        render();
        break;
      }
      case "select-task": {
        state.selectedTaskId = el.getAttribute("data-id");
        render();
        break;
      }
      case "copy-publish-url": {
        const url = el.getAttribute("data-url") || "https://demo.matrix.local/v/demo";
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(url).catch(() => {});
        }
        showToast(`已复制模拟发布链接：${url}`, "success");
        break;
      }
      case "retry-single-account": {
        const tid = el.getAttribute("data-task-id");
        const aid = el.getAttribute("data-account-id");
        const accObj = state.data.accounts.find((a) => a.id === aid);
        if (accObj && accObj.status === "expired") {
          accObj.status = "healthy";
          accObj.lastSync = "自动续期完成";
        }
        runSimulatedPublish(tid, [aid]);
        break;
      }
      case "retry-task": {
        const tid = el.getAttribute("data-id");
        const task = state.data.tasks.find((t) => t.id === tid);
        if (!task) break;
        const failedIds = task.accounts.filter((a) => a.status === "failed").map((a) => a.accountId);
        if (failedIds.length > 0) {
          failedIds.forEach((aid) => {
            const accObj = state.data.accounts.find((a) => a.id === aid);
            if (accObj && accObj.status === "expired") {
              accObj.status = "healthy";
              accObj.lastSync = "自动续期完成";
            }
          });
          runSimulatedPublish(tid, failedIds);
        } else {
          runSimulatedPublish(tid, null);
        }
        break;
      }
      case "delete-task": {
        const tid = el.getAttribute("data-id");
        state.data.tasks = state.data.tasks.filter((t) => t.id !== tid);
        if (state.selectedTaskId === tid) {
          state.selectedTaskId = state.data.tasks[0] ? state.data.tasks[0].id : "";
        }
        showToast("已删除该发布记录", "info");
        render();
        break;
      }
      case "open-content-preview": {
        state.contentPreviewModal = { taskId: el.getAttribute("data-id") };
        render();
        break;
      }
      case "open-publish-modal": {
        openPublishModal();
        break;
      }
      case "open-publish-scheduled": {
        openPublishModal({ mode: "scheduled" });
        break;
      }
      case "publish-from-material": {
        const mat = DATA.MATERIALS.find((m) => m.id === el.getAttribute("data-id"));
        openPublishModal({ material: mat });
        break;
      }
      case "pick-pub-material": {
        const mat = DATA.MATERIALS.find((m) => m.id === el.getAttribute("data-id"));
        if (mat && state.publishModal) {
          state.publishModal.materialId = mat.id;
          state.publishModal.fileName = mat.fileName;
          state.publishModal.cover = mat.cover;
          state.publishModal.title = mat.title;
          state.publishModal.tags = [...mat.tags];
          render();
        }
        break;
      }
      case "pick-local-media": {
        localMediaInput.click();
        break;
      }
      case "toggle-pub-tag": {
        const tag = el.getAttribute("data-tag");
        if (state.publishModal) {
          if (state.publishModal.tags.includes(tag)) {
            state.publishModal.tags = state.publishModal.tags.filter((t) => t !== tag);
          } else {
            state.publishModal.tags.push(tag);
          }
          render();
        }
        break;
      }
      case "add-custom-tag": {
        if (state.publishModal) {
          let raw = (state.publishModal.tagInput || "").trim();
          if (raw) {
            if (!raw.startsWith("#")) raw = "#" + raw;
            if (!state.publishModal.tags.includes(raw)) state.publishModal.tags.push(raw);
            state.publishModal.tagInput = "";
            render();
          }
        }
        break;
      }
      case "toggle-pub-account": {
        const aid = el.getAttribute("data-id");
        if (state.publishModal) {
          if (state.publishModal.selectedAccountIds.includes(aid)) {
            state.publishModal.selectedAccountIds = state.publishModal.selectedAccountIds.filter((i) => i !== aid);
          } else {
            state.publishModal.selectedAccountIds.push(aid);
          }
          render();
        }
        break;
      }
      case "quick-renew-in-modal": {
        const aid = el.getAttribute("data-id");
        const acc = state.data.accounts.find((a) => a.id === aid);
        if (acc && state.publishModal) {
          acc.status = "healthy";
          acc.lastSync = "刚刚快捷续期";
          if (!state.publishModal.selectedAccountIds.includes(aid)) {
            state.publishModal.selectedAccountIds.push(aid);
          }
          showToast(`「${acc.name}」已快捷续期并自动勾选`, "success");
          render();
        }
        break;
      }
      case "select-all-healthy": {
        if (state.publishModal) {
          state.publishModal.selectedAccountIds = state.data.accounts.filter((a) => a.status !== "expired").map((a) => a.id);
          render();
        }
        break;
      }
      case "clear-pub-accounts": {
        if (state.publishModal) {
          state.publishModal.selectedAccountIds = [];
          render();
        }
        break;
      }
      case "set-pub-mode": {
        if (state.publishModal) {
          state.publishModal.mode = el.getAttribute("data-mode");
          render();
        }
        break;
      }
      case "submit-publish": {
        const pm = state.publishModal;
        if (!pm) break;
        if (!pm.title.trim()) {
          showToast("请先填写视频标题", "warning");
          break;
        }
        if (pm.selectedAccountIds.length === 0) {
          showToast("请至少选择一个目标发布账号", "warning");
          break;
        }
        const newId = `task-${Date.now().toString().slice(-5)}`;
        const isSched = pm.mode === "scheduled";
        const schedStr = isSched ? `${pm.scheduleDate} ${pm.scheduleTime}` : "";
        const targetAccs = pm.selectedAccountIds
          .map((aid) => state.data.accounts.find((a) => a.id === aid))
          .filter(Boolean)
          .map((acc) => ({
            accountId: acc.id,
            platform: acc.platform,
            accountName: acc.name,
            status: isSched ? "scheduled" : "running",
            progress: isSched ? 25 : 15,
            message: isSched ? `已排期 · 将于 ${pm.scheduleTime} 自动发布` : "准备上传..."
          }));

        const newTask = {
          id: newId,
          title: pm.title.trim(),
          caption: pm.caption.trim() || "多平台矩阵同步发布",
          tags: [...pm.tags],
          fileName: pm.fileName,
          cover: pm.cover,
          mode: pm.mode,
          scheduledAt: schedStr,
          scheduleTimeLabel: isSched ? pm.scheduleTime : formatNowTime().slice(11),
          createdAt: formatNowTime(),
          status: isSched ? "scheduled" : "running",
          stage: 1,
          progress: isSched ? 25 : 15,
          accounts: targetAccs
        };

        state.data.tasks.unshift(newTask);
        state.data.liveAddedContents += 1;
        state.publishModal = null;
        state.selectedTaskId = newId;
        state.taskStatusFilter = "all";
        switchView("tasks");

        if (isSched) {
          showToast(`已创建定时发布任务「${newTask.title}」（${schedStr}）`, "success");
        } else {
          showToast(`已提交立即发布任务，正在并发分发至 ${targetAccs.length} 个账号...`, "info");
          runSimulatedPublish(newId, null);
        }
        break;
      }
      case "set-dash-range": {
        state.dashRange = el.getAttribute("data-range");
        render();
        break;
      }
      case "set-dash-metric": {
        state.dashMetric = el.getAttribute("data-metric");
        render();
        break;
      }
      case "filter-dash-platform": {
        const p = el.getAttribute("data-platform");
        state.dashPlatform = state.dashPlatform === p ? "all" : p;
        render();
        break;
      }
      case "export-report": {
        exportDashboardCsv();
        break;
      }
      case "close-modals":
      case "close-modal-backdrop": {
        state.publishModal = null;
        state.reauthModal = null;
        state.addAccountModal = null;
        state.manageAccountModal = null;
        state.contentPreviewModal = null;
        render();
        break;
      }
      case "reset-demo": {
        state.data = DATA.createInitialState();
        state.view = "overview";
        state.theme = "light";
        state.manualTheme = false;
        state.mobileMenuOpen = false;
        state.notifOpen = false;
        state.globalQuery = "";
        state.accountTab = "list";
        state.accountPlatformFilter = "all";
        state.accountStatusFilter = "all";
        state.accountSearch = "";
        state.taskStatusFilter = "all";
        state.taskPlatformFilter = "all";
        state.taskSearch = "";
        state.selectedTaskId = "task-102";
        state.dashRange = "7d";
        state.dashPlatform = "all";
        state.dashMetric = "views";
        state.publishModal = null;
        state.reauthModal = null;
        state.addAccountModal = null;
        state.manageAccountModal = null;
        state.contentPreviewModal = null;
        syncTheme();
        showToast("已重置全部矩阵账号、任务与看板演示数据", "success");
        render();
        break;
      }
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (state.publishModal || state.reauthModal || state.addAccountModal || state.manageAccountModal || state.contentPreviewModal || state.notifOpen) {
        state.publishModal = null;
        state.reauthModal = null;
        state.addAccountModal = null;
        state.manageAccountModal = null;
        state.contentPreviewModal = null;
        state.notifOpen = false;
        render();
      }
    }
  });

  syncTheme();
  render();
})();
