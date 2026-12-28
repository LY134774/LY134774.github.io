(() => {
  "use strict";

  const now = () => Date.now();
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const randomHex = (len = 16) => {
    let out = "";
    const chars = "0123456789abcdef";
    for (let i = 0; i < len; i += 1) out += chars[Math.floor(Math.random() * chars.length)];
    return out;
  };
  const pad2 = (n) => String(n).padStart(2, "0");
  const formatDay = (ts) => {
    const d = new Date(ts);
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  };
  const formatDateTime = (ts) => {
    const d = new Date(ts);
    return `${formatDay(ts)} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  };
  const escSvg = (s) => String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

  function wrapLines(text, maxChars = 12, maxLines = 3) {
    const raw = String(text || "演示视频").trim();
    const lines = [];
    for (let i = 0; i < raw.length && lines.length < maxLines; i += maxChars) {
      let part = raw.slice(i, i + maxChars);
      if (lines.length === maxLines - 1 && i + maxChars < raw.length) part = `${part.slice(0, -1)}…`;
      lines.push(part);
    }
    return lines.length ? lines : ["演示视频"];
  }

  function svgDataUrl(svg) {
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  }

  function makeThumbSvg(title, kind = "spoken", ratio = "16:9") {
    const paletteMap = {
      spoken: ["#0f172a", "#1d4ed8", "#38bdf8", "人物口播"],
      ppt: ["#1e293b", "#2563eb", "#60a5fa", "PPT 知识"],
      drucker: ["#f8fafc", "#e2e8f0", "#1e3a8a", "德鲁克版式"],
      mix: ["#111827", "#4f46e5", "#ec4899", "仿真混剪"],
    };
    const [c1, c2, c3, tag] = paletteMap[kind] || paletteMap.spoken;
    const isLight = kind === "drucker";
    const isVert = ratio === "3:4" || ratio === "9:16";
    const w = isVert ? 360 : 480;
    const h = isVert ? 480 : 360;
    const lines = wrapLines(title, isVert ? 9 : 13, 3);
    const textFill = isLight ? "#0f172a" : "#ffffff";
    const subFill = isLight ? "#475569" : "#dbeafe";
    const badgeBg = isLight ? "rgba(30,58,138,0.12)" : "rgba(255,255,255,0.16)";
    const titleStartY = isVert ? 205 : 150;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${c1}"/>
          <stop offset="65%" stop-color="${c2}"/>
          <stop offset="100%" stop-color="${c3}"/>
        </linearGradient>
      </defs>
      <rect width="${w}" height="${h}" fill="url(#g)" rx="18"/>
      <circle cx="${w - 42}" cy="52" r="90" fill="${isLight ? "rgba(37,99,235,0.08)" : "rgba(255,255,255,0.08)"}"/>
      <circle cx="48" cy="${h - 40}" r="74" fill="${isLight ? "rgba(14,165,233,0.09)" : "rgba(255,255,255,0.06)"}"/>
      <rect x="26" y="24" width="112" height="30" rx="15" fill="${badgeBg}"/>
      <text x="82" y="44" text-anchor="middle" font-family="Microsoft YaHei, PingFang SC, sans-serif" font-size="14" font-weight="700" fill="${textFill}">${escSvg(tag)}</text>
      <text x="${w - 26}" y="44" text-anchor="end" font-family="Microsoft YaHei, sans-serif" font-size="13" fill="${subFill}">AutoFlow Demo</text>
      ${lines.map((ln, idx) => `<text x="${w / 2}" y="${titleStartY + idx * 38}" text-anchor="middle" font-family="Microsoft YaHei, PingFang SC, sans-serif" font-size="${isVert ? 26 : 25}" font-weight="800" fill="${textFill}">${escSvg(ln)}</text>`).join("")}
      <rect x="28" y="${h - 56}" width="${w - 56}" height="30" rx="10" fill="${isLight ? "rgba(15,23,42,0.08)" : "rgba(15,23,42,0.42)"}"/>
      <text x="${w / 2}" y="${h - 36}" text-anchor="middle" font-family="Microsoft YaHei, sans-serif" font-size="13" fill="${isLight ? "#1e293b" : "#f8fafc"}">高清成片 · 自动字幕 · 脱敏演示素材</text>
    </svg>`;
    return svgDataUrl(svg);
  }

  const coverRegistry = new Map();
  const videoTitleRegistry = new Map();

  function inferKindFromPath(path = "") {
    const low = String(path || "").toLowerCase();
    if (low.includes("drucker") || low.includes("德鲁克")) return "drucker";
    if (low.includes("ppt")) return "ppt";
    if (low.includes("mix") || low.includes("混剪")) return "mix";
    return "spoken";
  }

  function showToast(title, detail = "") {
    let stack = document.getElementById("demoToastStack");
    if (!stack) {
      stack = document.createElement("div");
      stack.id = "demoToastStack";
      stack.className = "demo-toast-stack";
      document.body.appendChild(stack);
    }
    const toast = document.createElement("div");
    toast.className = "demo-toast";
    toast.innerHTML = `<strong>${escSvg(title)}</strong>${detail ? `<span>${escSvg(detail)}</span>` : ""}`;
    stack.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transition = "opacity 0.25s ease";
      setTimeout(() => toast.remove(), 260);
    }, 3200);
  }

  let activeAudioCtx = null;
  let activeAudioTimer = null;
  function playDemoAudio(assetId, name = "演示配乐") {
    stopDemoAudio();
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        activeAudioCtx = ctx;
        const notes = [261.63, 329.63, 392.0, 523.25];
        notes.forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "sine";
          osc.frequency.value = freq;
          const start = ctx.currentTime + idx * 0.22;
          gain.gain.setValueAtTime(0.001, start);
          gain.gain.exponentialRampToValueAtTime(0.06, start + 0.06);
          gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.65);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(start);
          osc.stop(start + 0.7);
        });
        activeAudioTimer = setTimeout(stopDemoAudio, 1800);
      }
    } catch (_) {
      // ignore autoplay blocks in headless browsers
    }
    return {
      pause: stopDemoAudio,
      play: () => Promise.resolve(),
      assetId,
      name,
    };
  }
  function stopDemoAudio() {
    if (activeAudioTimer) clearTimeout(activeAudioTimer);
    activeAudioTimer = null;
    if (activeAudioCtx) {
      try { activeAudioCtx.close(); } catch (_) {}
      activeAudioCtx = null;
    }
  }

  let playerRaf = 0;
  function openVideoPlayerModal(path, title = "", scriptText = "") {
    closeVideoPlayerModal();
    const cleanTitle = title || videoTitleRegistry.get(path) || String(path || "演示成片").split(/[\\/]/).pop().replace(/\.mp4$/i, "");
    const kind = inferKindFromPath(path);
    const isVert = kind === "spoken";
    const lines = scriptText
      ? String(scriptText).split(/[。！？\n]+/).map((s) => s.trim()).filter(Boolean).slice(0, 6)
      : [
          `开场钩子：${cleanTitle}`,
          "痛点拆解：很多团队把精力耗在重复剪辑和人工整理上，效率很难拉高。",
          "核心方法：通过自动化工作台统一管理选题、口播脚本、视频渲染与多账号发布。",
          "实践收益：批量产出稳定成片，节奏、字幕与封面风格保持一致。",
          "结尾引导：点击收藏这份实战流程，评论区回复“模板”获取完整清单。",
        ];
    const sceneTags = ["01 开场钩子", "02 痛点切入", "03 核心拆解", "04 案例验证", "05 行动引导", "06 总结收尾"];
    const totalSeconds = Math.max(12, lines.length * 3);

    const backdrop = document.createElement("div");
    backdrop.id = "demoPlayerBackdrop";
    backdrop.className = "demo-player-backdrop";
    backdrop.innerHTML = `
      <div class="demo-player-modal" role="dialog" aria-modal="true" aria-label="模拟成片预览">
        <div class="demo-player-head">
          <div>
            <h4>${escSvg(cleanTitle)}</h4>
            <p>演示成片预览 · 虚拟输出路径：${escSvg(path || "outputs/demo/preview.mp4")}</p>
          </div>
          <button class="ghost-btn" type="button" id="demoPlayerCloseBtn">关闭</button>
        </div>
        <div class="demo-player-stage ${isVert ? "is-vertical" : ""}" id="demoPlayerStage">
          <div class="demo-player-top">
            <span class="demo-player-tag">${escSvg({ spoken: "口播视频 9:16", ppt: "PPT 知识视频 16:9", drucker: "德鲁克版式 16:9", mix: "仿真混剪 16:9" }[kind] || "视频成片")}</span>
            <span class="demo-player-tag" id="demoPlayerStatusTag">播放中</span>
          </div>
          <div class="demo-player-center">
            <span class="demo-player-scene-badge" id="demoPlayerSceneBadge">${escSvg(sceneTags[0])}</span>
            <strong id="demoPlayerHeadline">${escSvg(cleanTitle)}</strong>
          </div>
          <div class="demo-player-subtitle" id="demoPlayerSubtitle">${escSvg(lines[0])}</div>
        </div>
        <div class="demo-player-controls">
          <button class="primary-btn" type="button" id="demoPlayerToggleBtn">暂停</button>
          <input type="range" id="demoPlayerRange" min="0" max="${totalSeconds}" step="0.1" value="0" />
          <span class="demo-player-time" id="demoPlayerTime">00:00 / 00:${pad2(totalSeconds)}</span>
          <button class="ghost-btn" type="button" id="demoPlayerExportBtn">模拟导出成片</button>
        </div>
      </div>`;
    document.body.appendChild(backdrop);

    let playing = true;
    let current = 0;
    let lastTs = performance.now();
    const range = document.getElementById("demoPlayerRange");
    const timeNode = document.getElementById("demoPlayerTime");
    const subNode = document.getElementById("demoPlayerSubtitle");
    const sceneNode = document.getElementById("demoPlayerSceneBadge");
    const toggleBtn = document.getElementById("demoPlayerToggleBtn");
    const statusTag = document.getElementById("demoPlayerStatusTag");
    const stage = document.getElementById("demoPlayerStage");
    const gradients = [
      "linear-gradient(135deg,#0f172a 0%,#1d4ed8 55%,#0ea5e9 100%)",
      "linear-gradient(135deg,#1e1b4b 0%,#2563eb 55%,#38bdf8 100%)",
      "linear-gradient(135deg,#0f172a 0%,#0f766e 55%,#0284c7 100%)",
      "linear-gradient(135deg,#172554 0%,#3b82f6 55%,#6366f1 100%)",
    ];

    function paint(sec) {
      const idx = Math.min(lines.length - 1, Math.floor((sec / totalSeconds) * lines.length));
      range.value = sec.toFixed(1);
      timeNode.textContent = `00:${pad2(Math.floor(sec))} / 00:${pad2(totalSeconds)}`;
      subNode.textContent = lines[idx] || lines[0];
      sceneNode.textContent = sceneTags[idx % sceneTags.length];
      stage.style.background = gradients[idx % gradients.length];
    }

    function tick(ts) {
      if (playing) {
        current += (ts - lastTs) / 1000;
        if (current >= totalSeconds) current = 0;
        paint(current);
      }
      lastTs = ts;
      playerRaf = requestAnimationFrame(tick);
    }
    paint(0);
    playerRaf = requestAnimationFrame(tick);

    toggleBtn.addEventListener("click", () => {
      playing = !playing;
      toggleBtn.textContent = playing ? "暂停" : "播放";
      statusTag.textContent = playing ? "播放中" : "已暂停";
      lastTs = performance.now();
    });
    range.addEventListener("input", () => {
      current = Number(range.value || 0);
      paint(current);
    });
    document.getElementById("demoPlayerExportBtn").addEventListener("click", () => {
      showToast("模拟导出成功", `${cleanTitle}.mp4（演示环境不占用本地磁盘）`);
    });
    document.getElementById("demoPlayerCloseBtn").addEventListener("click", closeVideoPlayerModal);
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) closeVideoPlayerModal();
    });
  }

  function closeVideoPlayerModal() {
    if (playerRaf) cancelAnimationFrame(playerRaf);
    playerRaf = 0;
    document.getElementById("demoPlayerBackdrop")?.remove();
  }

  function downloadCsv(filename, text) {
    const blob = new Blob(["\uFEFF" + text], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 500);
  }

  // ===== Stateful Demo Database =====
  function createInitialDb() {
    const t0 = now();
    const hour = 3600 * 1000;
    const day = 24 * hour;

    const taskRecords = [
      {
        id: "rec_demo_spoken_01",
        jobId: "job_demo_spoken_01",
        taskType: "spoken",
        workflowOrigin: "autoflow",
        title: "当前项目",
        summary: "跨境电商卖家财税合规与账单核对",
        status: "completed",
        message: "3 条口播视频已全部完成封装",
        outputDir: "outputs/video/2026-demo/spoken_batch_01",
        summaryPath: "outputs/video/2026-demo/spoken_batch_01/summary.json",
        createdAt: t0 - 5 * hour,
        startedAt: t0 - 5 * hour,
        finishedAt: t0 - 4 * hour - 20 * 60000,
        updatedAt: t0 - 4 * hour - 20 * 60000,
        completed: 3,
        failed: 0,
        total: 3,
        config: { videoType: "口播视频", aspectRatio: "9:16", aiEditEnabled: true },
        items: [
          {
            index: 1,
            title: "跨境平台服务费和佣金到底怎么区分？别再多交冤枉税",
            subtitle: "核心区别在于发票类型与进项抵扣规则，三步理清平台月度账单",
            text: "很多跨境卖家月底核对平台账单时，习惯把所有扣款一股脑按服务费入账，结果白白损失了可抵扣额度。今天用 60 秒讲透佣金、广告费和履约服务费的拆账逻辑，帮你建立清晰可复查的台账结构。",
            fullText: "很多跨境卖家月底核对平台账单时，习惯把所有扣款一股脑按服务费入账，结果白白损失了可抵扣额度。第一步，把平台原始结算单按佣金、推广费、仓储配送三类拆开；第二步，核对对应月份的电子账单与发票抬头；第三步，把异常退款和跨期结算单独列项。照这三步做，对账效率提升一倍，申报也更安心。",
            status: "completed",
            message: "视频已生成",
            videoPath: "outputs/video/2026-demo/spoken_batch_01/01_crossborder_fee.mp4",
            originalVideoPath: "outputs/video/2026-demo/spoken_batch_01/01_crossborder_fee.mp4",
            aiEditedVideoPath: "outputs/video/2026-demo/spoken_batch_01/01_crossborder_fee_ai_edit.mp4",
            preferredVideoPath: "outputs/video/2026-demo/spoken_batch_01/01_crossborder_fee_ai_edit.mp4",
            preferredVideoVariant: "ai_edited",
            aiEditStatus: "completed",
            folder: "outputs/video/2026-demo/spoken_batch_01",
            createdAt: t0 - 5 * hour,
            finishedAt: t0 - 4 * hour - 45 * 60000,
            videoCompletedAt: t0 - 4 * hour - 45 * 60000,
          },
          {
            index: 2,
            title: "小团队做独立站，收款路径和合规留痕该怎么提前搭好？",
            subtitle: "从订单流水、物流妥投到回款凭证，四张表打通全链路核验",
            text: "做独立站最怕业务起量了，财务和关务资料却没同步留痕。记住四个关键节点：订单明细、支付网关对账单、物流妥投记录、银行入账回单，只要按月归档，后续审计和扩展渠道都会非常顺畅。",
            fullText: "做独立站最怕业务起量了，财务和关务资料却没同步留痕。记住四个关键节点：订单明细、支付网关对账单、物流妥投记录、银行入账回单。只要在月度结账日固定导出并按批次编号归档，不仅对账省心，后续扩展新站点和融资尽调也能秒级调取。",
            status: "completed",
            message: "视频已生成",
            videoPath: "outputs/video/2026-demo/spoken_batch_01/02_indie_site_flow.mp4",
            originalVideoPath: "outputs/video/2026-demo/spoken_batch_01/02_indie_site_flow.mp4",
            preferredVideoPath: "outputs/video/2026-demo/spoken_batch_01/02_indie_site_flow.mp4",
            preferredVideoVariant: "original",
            folder: "outputs/video/2026-demo/spoken_batch_01",
            createdAt: t0 - 4 * hour - 40 * 60000,
            finishedAt: t0 - 4 * hour - 30 * 60000,
            videoCompletedAt: t0 - 4 * hour - 30 * 60000,
          },
          {
            index: 3,
            title: "旺季备货现金流吃紧？用这 3 个指标提前算清安全库存线",
            subtitle: "周转天数、回款周期与备货前置期，一张表看懂资金安全垫",
            text: "旺季爆单却缺现金流，往往不是利润不够，而是周转节奏没对齐。把库存周转天数、平台回款账期和供应商账期放到同一张表里测算，就能一眼看出哪条 SKU 正在吞噬现金。",
            fullText: "旺季爆单却缺现金流，往往不是利润不够，而是周转节奏没对齐。把库存周转天数、平台回款账期和供应商账期放到同一张表里测算，就能一眼看出哪条 SKU 正在吞噬现金。先稳住核心动销款的补货节奏，再把长尾款做小批量试单，旺季才能既起量又赚钱。",
            status: "completed",
            message: "视频已生成",
            videoPath: "outputs/video/2026-demo/spoken_batch_01/03_cashflow_stock.mp4",
            originalVideoPath: "outputs/video/2026-demo/spoken_batch_01/03_cashflow_stock.mp4",
            preferredVideoPath: "outputs/video/2026-demo/spoken_batch_01/03_cashflow_stock.mp4",
            preferredVideoVariant: "original",
            folder: "outputs/video/2026-demo/spoken_batch_01",
            createdAt: t0 - 4 * hour - 28 * 60000,
            finishedAt: t0 - 4 * hour - 20 * 60000,
            videoCompletedAt: t0 - 4 * hour - 20 * 60000,
          },
        ],
      },
      {
        id: "rec_demo_drucker_02",
        jobId: "job_demo_drucker_02",
        taskType: "drucker",
        workflowOrigin: "autoflow",
        title: "当前项目",
        summary: "企业增长与组织效率洞察（德鲁克版式）",
        status: "completed",
        message: "3 条德鲁克版式视频已生成",
        outputDir: "outputs/video/2026-demo/drucker_batch_02",
        summaryPath: "outputs/video/2026-demo/drucker_batch_02/summary.json",
        createdAt: t0 - 1 * day - 2 * hour,
        startedAt: t0 - 1 * day - 2 * hour,
        finishedAt: t0 - 1 * day - 1 * hour - 38 * 60000,
        updatedAt: t0 - 1 * day - 1 * hour - 38 * 60000,
        completed: 3,
        failed: 0,
        total: 3,
        config: { videoType: "德鲁克", ipName: "@示例品牌" },
        items: [
          {
            index: 1,
            title: "为什么越忙的团队，真正推进的核心项目反而越少？",
            subtitle: "真正的效率不是把事情做快，而是先把不该做的事情停掉",
            text: "很多管理者每天都在救火，会议排满日程，但季度复盘时发现最关键的目标原地踏步。先砍掉低价值例会，把核心指标拆到每周可交付产物，团队节奏才会彻底清晰。",
            fullText: "很多管理者每天都在救火，会议排满日程，但季度复盘时发现最关键的目标原地踏步。先砍掉低价值例会，把核心指标拆到每周可交付产物，团队节奏才会彻底清晰。",
            status: "completed",
            message: "视频已生成",
            videoPath: "outputs/video/2026-demo/drucker_batch_02/01_drucker_focus.mp4",
            preferredVideoPath: "outputs/video/2026-demo/drucker_batch_02/01_drucker_focus.mp4",
            folder: "outputs/video/2026-demo/drucker_batch_02",
            createdAt: t0 - 1 * day - 2 * hour,
            finishedAt: t0 - 1 * day - 1 * hour - 50 * 60000,
            videoCompletedAt: t0 - 1 * day - 1 * hour - 50 * 60000,
          },
          {
            index: 2,
            title: "内容团队如何从“靠灵感”变成“可复制的流水线”？",
            subtitle: "标准化选题池 + 结构化脚本模板 + 自动批量渲染",
            text: "单条爆款靠运气，稳定日更靠系统。把热点采集、选题筛选、口播结构和后期包装拆成标准工位，新人三天就能产出达到基准线的成片。",
            fullText: "单条爆款靠运气，稳定日更靠系统。把热点采集、选题筛选、口播结构和后期包装拆成标准工位，新人三天就能产出达到基准线的成片。",
            status: "completed",
            message: "视频已生成",
            videoPath: "outputs/video/2026-demo/drucker_batch_02/02_drucker_pipeline.mp4",
            preferredVideoPath: "outputs/video/2026-demo/drucker_batch_02/02_drucker_pipeline.mp4",
            folder: "outputs/video/2026-demo/drucker_batch_02",
            createdAt: t0 - 1 * day - 1 * hour - 48 * 60000,
            finishedAt: t0 - 1 * day - 1 * hour - 42 * 60000,
            videoCompletedAt: t0 - 1 * day - 1 * hour - 42 * 60000,
          },
          {
            index: 3,
            title: "中小企业引入 AI 工具，先解决哪三个高频痛点最划算？",
            subtitle: "先抓耗时最长、规则最清楚、验收最直观的重复流程",
            text: "引入 AI 不是追最酷的概念，而是先替换掉团队每周重复做 20 小时的整理、初稿与批量排版工作。跑通一个闭环，ROI 立刻看得见。",
            fullText: "引入 AI 不是追最酷的概念，而是先替换掉团队每周重复做 20 小时的整理、初稿与批量排版工作。跑通一个闭环，ROI 立刻看得见。",
            status: "completed",
            message: "视频已生成",
            videoPath: "outputs/video/2026-demo/drucker_batch_02/03_drucker_ai_roi.mp4",
            preferredVideoPath: "outputs/video/2026-demo/drucker_batch_02/03_drucker_ai_roi.mp4",
            folder: "outputs/video/2026-demo/drucker_batch_02",
            createdAt: t0 - 1 * day - 1 * hour - 41 * 60000,
            finishedAt: t0 - 1 * day - 1 * hour - 38 * 60000,
            videoCompletedAt: t0 - 1 * day - 1 * hour - 38 * 60000,
          },
        ],
      },
      {
        id: "rec_demo_ppt_03",
        jobId: "job_demo_ppt_03",
        taskType: "ppt",
        workflowOrigin: "autoflow",
        title: "当前项目",
        summary: "AI 办公效率与自动化实战课（PPT 演示）",
        status: "completed",
        message: "2 条 PPT 知识视频已生成",
        outputDir: "outputs/video/2026-demo/ppt_batch_03",
        summaryPath: "outputs/video/2026-demo/ppt_batch_03/summary.json",
        createdAt: t0 - 2 * day,
        startedAt: t0 - 2 * day,
        finishedAt: t0 - 2 * day + 14 * 60000,
        updatedAt: t0 - 2 * day + 14 * 60000,
        completed: 2,
        failed: 0,
        total: 2,
        config: { videoType: "PPT 风格", styleKey: "tech-blue" },
        items: [
          {
            index: 1,
            title: "5 分钟搭出短视频自动化生产工作流：从选题到成片全拆解",
            subtitle: "拆解 5 个核心模块，帮你把日更耗时从 4 小时压缩到 20 分钟",
            text: "用清晰结构拆解短视频自动化生产的 5 大步骤：行业定位、热点选题、文案批量生成、多模态视频渲染与一键多端发布。",
            fullText: "用清晰结构拆解短视频自动化生产的 5 大步骤：行业定位、热点选题、文案批量生成、多模态视频渲染与一键多端发布。",
            status: "completed",
            message: "视频已生成",
            videoPath: "outputs/video/2026-demo/ppt_batch_03/01_ppt_workflow.mp4",
            preferredVideoPath: "outputs/video/2026-demo/ppt_batch_03/01_ppt_workflow.mp4",
            folder: "outputs/video/2026-demo/ppt_batch_03",
            createdAt: t0 - 2 * day,
            finishedAt: t0 - 2 * day + 7 * 60000,
            videoCompletedAt: t0 - 2 * day + 7 * 60000,
          },
          {
            index: 2,
            title: "一页讲清楚：短视频矩阵账号的数据复盘该盯哪 4 个指标？",
            subtitle: "完播率、互动率、转粉率与单条产出耗时构成增长闭环",
            text: "复盘不能只看播放量。结合点赞评论收藏转发互动比、粉丝增长趋势与内容题材标签，才能精准找到下一周最值得加码的选题方向。",
            fullText: "复盘不能只看播放量。结合点赞评论收藏转发互动比、粉丝增长趋势与内容题材标签，才能精准找到下一周最值得加码的选题方向。",
            status: "completed",
            message: "视频已生成",
            videoPath: "outputs/video/2026-demo/ppt_batch_03/02_ppt_metrics.mp4",
            preferredVideoPath: "outputs/video/2026-demo/ppt_batch_03/02_ppt_metrics.mp4",
            folder: "outputs/video/2026-demo/ppt_batch_03",
            createdAt: t0 - 2 * day + 7 * 60000,
            finishedAt: t0 - 2 * day + 14 * 60000,
            videoCompletedAt: t0 - 2 * day + 14 * 60000,
          },
        ],
      },
    ];

    taskRecords.forEach((rec) => {
      (rec.items || []).forEach((it) => {
        if (it.videoPath) videoTitleRegistry.set(it.videoPath, it.title);
        if (it.preferredVideoPath) videoTitleRegistry.set(it.preferredVideoPath, it.title);
      });
    });

    const analyticsAccounts = [
      { id: "acc_own_01", name: "星帆跨境增长号", accountKind: "own", platform: "douyin", homepageUrl: "https://www.douyin.com/user/demo_own_01", status: "completed", enabled: true, followers: 48620, videoCount: 5, lastCollectedAt: t0 - 2 * hour, avatarUrl: "" },
      { id: "acc_own_02", name: "星帆效率实验室", accountKind: "own", platform: "douyin", homepageUrl: "https://www.douyin.com/user/demo_own_02", status: "completed", enabled: true, followers: 26340, videoCount: 4, lastCollectedAt: t0 - 2 * hour, avatarUrl: "" },
      { id: "acc_own_03", name: "商业洞察精选", accountKind: "own", platform: "douyin", homepageUrl: "https://www.douyin.com/user/demo_own_03", status: "completed", enabled: true, followers: 19450, videoCount: 3, lastCollectedAt: t0 - 3 * hour, avatarUrl: "" },
      { id: "acc_bm_01", name: "行业对标账号 A（跨境财税）", accountKind: "benchmark", platform: "douyin", homepageUrl: "https://www.douyin.com/user/demo_bm_01", status: "completed", enabled: true, followers: 132000, videoCount: 4, lastCollectedAt: t0 - 5 * hour, avatarUrl: "" },
      { id: "acc_bm_02", name: "行业对标账号 B（效率工具）", accountKind: "benchmark", platform: "douyin", homepageUrl: "https://www.douyin.com/user/demo_bm_02", status: "completed", enabled: true, followers: 89500, videoCount: 3, lastCollectedAt: t0 - 6 * hour, avatarUrl: "" },
    ];

    const analyticsVideos = [
      { id: "vid_a01", accountId: "acc_own_01", accountName: "星帆跨境增长号", publishedAt: formatDay(t0 - 1 * day), publishedTs: t0 - 1 * day, title: "跨境平台服务费和佣金到底怎么区分？别再多交冤枉税", videoType: "口播视频", likeCount: 4280, commentCount: 312, collectCount: 1890, shareCount: 640, videoUrl: "outputs/video/2026-demo/spoken_batch_01/01_crossborder_fee.mp4" },
      { id: "vid_a02", accountId: "acc_own_01", accountName: "星帆跨境增长号", publishedAt: formatDay(t0 - 3 * day), publishedTs: t0 - 3 * day, title: "小团队做独立站，收款路径和合规留痕该怎么提前搭好？", videoType: "口播视频", likeCount: 3150, commentCount: 224, collectCount: 1420, shareCount: 410, videoUrl: "outputs/video/2026-demo/spoken_batch_01/02_indie_site_flow.mp4" },
      { id: "vid_a03", accountId: "acc_own_01", accountName: "星帆跨境增长号", publishedAt: formatDay(t0 - 6 * day), publishedTs: t0 - 6 * day, title: "旺季备货现金流吃紧？3 个指标提前算清安全库存线", videoType: "口播视频", likeCount: 2890, commentCount: 195, collectCount: 1180, shareCount: 325, videoUrl: "outputs/video/2026-demo/spoken_batch_01/03_cashflow_stock.mp4" },
      { id: "vid_a04", accountId: "acc_own_01", accountName: "星帆跨境增长号", publishedAt: formatDay(t0 - 10 * day), publishedTs: t0 - 10 * day, title: "欧美站点退货率飙升？售后成本核算模板免费分享", videoType: "PPT 风格", likeCount: 2140, commentCount: 142, collectCount: 980, shareCount: 280, videoUrl: "outputs/video/2026-demo/ppt_batch_03/02_ppt_metrics.mp4" },
      { id: "vid_a05", accountId: "acc_own_01", accountName: "星帆跨境增长号", publishedAt: formatDay(t0 - 15 * day), publishedTs: t0 - 15 * day, title: "新卖家避坑：多店铺主体隔离该怎么设计最稳妥？", videoType: "口播视频", likeCount: 1920, commentCount: 118, collectCount: 840, shareCount: 195, videoUrl: "outputs/video/2026-demo/spoken_batch_01/01_crossborder_fee.mp4" },
      { id: "vid_a06", accountId: "acc_own_02", accountName: "星帆效率实验室", publishedAt: formatDay(t0 - 2 * day), publishedTs: t0 - 2 * day, title: "5 分钟搭出短视频自动化生产工作流：从选题到成片全拆解", videoType: "PPT 风格", likeCount: 5120, commentCount: 418, collectCount: 2640, shareCount: 890, videoUrl: "outputs/video/2026-demo/ppt_batch_03/01_ppt_workflow.mp4" },
      { id: "vid_a07", accountId: "acc_own_02", accountName: "星帆效率实验室", publishedAt: formatDay(t0 - 5 * day), publishedTs: t0 - 5 * day, title: "一页讲清楚：短视频矩阵账号的数据复盘该盯哪 4 个指标？", videoType: "PPT 风格", likeCount: 2740, commentCount: 186, collectCount: 1310, shareCount: 370, videoUrl: "outputs/video/2026-demo/ppt_batch_03/02_ppt_metrics.mp4" },
      { id: "vid_a08", accountId: "acc_own_02", accountName: "星帆效率实验室", publishedAt: formatDay(t0 - 9 * day), publishedTs: t0 - 9 * day, title: "内容团队如何从靠灵感变成可复制的流水线？", videoType: "德鲁克", likeCount: 3390, commentCount: 254, collectCount: 1590, shareCount: 520, videoUrl: "outputs/video/2026-demo/drucker_batch_02/02_drucker_pipeline.mp4" },
      { id: "vid_a09", accountId: "acc_own_02", accountName: "星帆效率实验室", publishedAt: formatDay(t0 - 18 * day), publishedTs: t0 - 18 * day, title: "AI 精剪到底省了多少时间？实测 10 条口播素材对比", videoType: "仿真混剪", likeCount: 1840, commentCount: 132, collectCount: 790, shareCount: 210, videoUrl: "outputs/video/2026-demo/spoken_batch_01/02_indie_site_flow.mp4" },
      { id: "vid_a10", accountId: "acc_own_03", accountName: "商业洞察精选", publishedAt: formatDay(t0 - 2 * day), publishedTs: t0 - 2 * day, title: "为什么越忙的团队，真正推进的核心项目反而越少？", videoType: "德鲁克", likeCount: 3860, commentCount: 298, collectCount: 1750, shareCount: 615, videoUrl: "outputs/video/2026-demo/drucker_batch_02/01_drucker_focus.mp4" },
      { id: "vid_a11", accountId: "acc_own_03", accountName: "商业洞察精选", publishedAt: formatDay(t0 - 7 * day), publishedTs: t0 - 7 * day, title: "中小企业引入 AI 工具，先解决哪三个高频痛点最划算？", videoType: "德鲁克", likeCount: 2980, commentCount: 205, collectCount: 1290, shareCount: 430, videoUrl: "outputs/video/2026-demo/drucker_batch_02/03_drucker_ai_roi.mp4" },
      { id: "vid_a12", accountId: "acc_own_03", accountName: "商业洞察精选", publishedAt: formatDay(t0 - 14 * day), publishedTs: t0 - 14 * day, title: "别用战术上的勤奋掩盖产品定位上的模糊", videoType: "德鲁克", likeCount: 2210, commentCount: 164, collectCount: 910, shareCount: 290, videoUrl: "outputs/video/2026-demo/drucker_batch_02/01_drucker_focus.mp4" },
      { id: "vid_b01", accountId: "acc_bm_01", accountName: "行业对标账号 A（跨境财税）", publishedAt: formatDay(t0 - 2 * day), publishedTs: t0 - 2 * day, title: "2026 跨境合规新规落地：中小卖家最容易踩的 3 个雷区", videoType: "口播视频", likeCount: 9840, commentCount: 742, collectCount: 4120, shareCount: 1580, videoUrl: "outputs/video/2026-demo/spoken_batch_01/01_crossborder_fee.mp4" },
      { id: "vid_b02", accountId: "acc_bm_02", accountName: "行业对标账号 B（效率工具）", publishedAt: formatDay(t0 - 4 * day), publishedTs: t0 - 4 * day, title: "我用自动化工作流把一个人活成一支短视频内容团队", videoType: "PPT 风格", likeCount: 7420, commentCount: 518, collectCount: 3890, shareCount: 1240, videoUrl: "outputs/video/2026-demo/ppt_batch_03/01_ppt_workflow.mp4" },
    ];

    const analyticsJobs = [
      {
        id: "ajob_demo_01",
        kind: "manual_refresh",
        status: "completed",
        total: 5,
        completed: 5,
        failed: 0,
        accountIds: analyticsAccounts.map((a) => a.id),
        collectionOptions: { range: "365d", incremental: true },
        message: "全部 5 个账号采集完成，已同步最新作品与互动快照。",
        createdAt: t0 - 2 * hour,
        updatedAt: t0 - 2 * hour + 90000,
      },
    ];

    return {
      config: {
        models: {
          llm: {
            baseUrl: "https://api.demo-llm.example/v1",
            apiKey: "demo-llm-key-••••••••8f2a",
            model: "gpt-4.1-mini",
          },
          image: {
            baseUrl: "https://api.demo-image.example/v1",
            apiKey: "demo-img-key-••••••••3c9e",
            model: "gpt-image-2",
            pptModel: "gpt-image-2-hd",
          },
          runninghub: {
            selectedAccountId: "rh_demo_primary",
            rhAudioConcurrency: 4,
            accounts: [
              { id: "rh_demo_primary", label: "主账号（演示）", apiKey: "demo-rh-key-••••••••01a8", actualConcurrency: 2, maxConcurrency: 5, enabled: true },
              { id: "rh_demo_backup", label: "备用账号（演示）", apiKey: "demo-rh-key-••••••••02b4", actualConcurrency: 1, maxConcurrency: 5, enabled: true },
            ],
          },
          voice: {
            appId: "demo-voice-app-001",
            accessToken: "demo-voice-token-••••••••",
            model: "asr-zh-pro-v2",
          },
        },
        aiEditService: {
          baseUrl: "https://api.demo-edit.example/v1",
          apiKey: "demo-edit-key-••••••••7d1c",
          chatModel: "gemini-2.5-flash",
          transcriptionModel: "whisper-large-v3",
          transcriptionUrl: "https://api.demo-edit.example/v1/audio/transcriptions",
        },
        videoService: {
          druckerAudioWorkflow: {
            workflowId: "demo-workflow-1024001",
            taskType: "ai_app",
            textNodeId: "6",
            textFieldName: "prompt",
            audioNodeId: "2",
            audioFieldName: "audio",
          },
        },
      },
      prompts: {
        topicPrompt: "你是资深短视频内容策划师。请围绕以下行业与用户需求生成高完播率候选选题，每条包含吸引点击的标题、推荐理由与目标人群：\n\n{{user_input}}",
        scriptPrompt: "你是短视频口播与知识讲解编剧。请严格围绕选题和指定风格字数，输出结构清晰（开场钩子 + 痛点拆解 + 干货步骤 + 互动引导）的自然口语文案：\n\n{{user_input}}",
      },
      knowledge: {
        indexed: true,
        path: "demo_knowledge_base/行业合规与增长资料库",
        fileCount: 18,
        chunkCount: 246,
        updatedAt: t0 - 3 * hour,
        files: [
          { id: "kb_01", name: "跨境电商平台账单核对指南.md", path: "demo_knowledge_base/跨境电商平台账单核对指南.md" },
          { id: "kb_02", name: "短视频高完播开头钩子库.md", path: "demo_knowledge_base/短视频高完播开头钩子库.md" },
          { id: "kb_03", name: "矩阵账号数据复盘SOP.md", path: "demo_knowledge_base/矩阵账号数据复盘SOP.md" },
        ],
      },
      benchmarkAccounts: [
        { id: "bm_01", platform: "douyin", name: "跨境实战观察", homepageUrl: "https://www.douyin.com/user/demo_bm_01", videoCount: 28, status: "active", latestCollectedAt: t0 - 4 * hour },
        { id: "bm_02", platform: "xhs", name: "商业效率笔记", homepageUrl: "https://www.xiaohongshu.com/user/demo_bm_02", videoCount: 19, status: "active", latestCollectedAt: t0 - 8 * hour },
      ],
      taskRecords,
      videoJobs: {},
      videoProjects: [
        {
          id: "proj_demo_01",
          name: "口播-跨境税务合规周更批次",
          videoType: "口播视频",
          status: "waiting",
          scriptCount: 3,
          createdAt: t0 - 6 * hour,
          updatedAt: t0 - 6 * hour,
          payload: {
            videoType: "口播视频",
            scripts: taskRecords[0].items.map((it, idx) => ({
              id: `proj_s_${idx + 1}`,
              title: it.title,
              content: it.fullText,
              videoType: "口播视频",
              status: "waiting",
            })),
          },
        },
      ],
      publishAccounts: [
        { platform: "douyin", accountId: "douyin_demo_01", displayName: "星帆跨境增长号", label: "星帆跨境增长号", status: "login_ready", ready: true, authorized: true, enabled: true, checkedAt: t0 - 15 * 60000, updatedAt: t0 - 15 * 60000, message: "登录状态正常（演示授权）" },
        { platform: "douyin", accountId: "douyin_demo_02", displayName: "星帆效率实验室", label: "星帆效率实验室", status: "login_ready", ready: true, authorized: true, enabled: true, checkedAt: t0 - 20 * 60000, updatedAt: t0 - 20 * 60000, message: "登录状态正常（演示授权）" },
        { platform: "xhs", accountId: "xhs_demo_01", displayName: "效率工具精选", label: "效率工具精选", status: "pending", ready: false, authorized: false, enabled: true, checkedAt: t0 - 60 * 60000, updatedAt: t0 - 60 * 60000, message: "待扫码授权（点击打开登录可一键模拟授权）" },
        { platform: "wxsph", accountId: "wxsph_demo_01", displayName: "商业洞察视频号", label: "商业洞察视频号", status: "login_ready", ready: true, authorized: true, enabled: true, checkedAt: t0 - 30 * 60000, updatedAt: t0 - 30 * 60000, message: "登录状态正常（演示授权）" },
      ],
      publishCapabilities: {
        douyin: { modes: ["draft", "schedule", "direct"], note: "支持保存草稿、定时发布、直接发布（演示环境安全模拟，不会外发）。" },
        xhs: { modes: ["draft", "schedule", "direct"], note: "支持保存草稿、定时发布、直接发布（演示环境安全模拟）。" },
        wxsph: { modes: ["draft", "schedule", "direct"], note: "支持保存草稿、定时发布、直接发布（演示环境安全模拟）。" },
      },
      publishPresets: {
        defaultMeta: {
          contentCategory: "知识 / 商业效率",
          commonTags: ["干货分享", "实用方法"],
          visibility: "public",
          allowSave: "0",
          originalDeclaration: "ai_generated",
        },
        tagLibrary: ["跨境电商", "财税合规", "效率工具", "AI工作流", "实战复盘", "短视频运营"],
        categories: ["知识 / 商业效率", "财经 / 合规", "科技 / AI 工具", "职场 / 管理"],
        templates: [
          {
            id: "tpl_demo_01",
            name: "抖音知识口播标准模板",
            meta: {
              contentCategory: "知识 / 商业效率",
              commonTags: ["实战干货", "方法论"],
              platformTags: { douyin: ["干货分享", "效率提升", "商业思维"], xhs: [], wxsph: [] },
              visibility: "public",
              allowSave: "0",
              originalDeclaration: "ai_generated",
              coverRatio: "3:4",
            },
          },
        ],
      },
      publishQueue: [],
      publishJobs: [
        {
          id: "pub_demo_01",
          status: "completed",
          mode: "draft",
          title: "跨境平台服务费和佣金到底怎么区分？别再多交冤枉税",
          runDir: "outputs/publish_runs/demo_publish_01",
          createdAt: t0 - 3 * hour,
          finishedAt: t0 - 3 * hour + 18000,
          message: "已模拟保存至抖音草稿箱（星帆跨境增长号）",
          manifest: {
            title: "跨境平台服务费和佣金到底怎么区分？别再多交冤枉税",
            mode: "draft",
            videoPath: "outputs/video/2026-demo/spoken_batch_01/01_crossborder_fee_ai_edit.mp4",
            platforms: ["douyin"],
            targets: [{ platform: "douyin", accountId: "douyin_demo_01", label: "星帆跨境增长号" }],
            publishMeta: { title: "跨境平台服务费和佣金到底怎么区分？别再多交冤枉税", platformTags: { douyin: ["跨境电商", "财税合规"] } },
          },
          results: [{ platform: "douyin", accountId: "douyin_demo_01", status: "completed", message: "草稿保存成功（演示）" }],
        },
      ],
      analyticsSchedule: {
        collectTime: "00:30",
        enabledAccountCount: 5,
      },
      analyticsAccounts,
      analyticsVideos,
      analyticsJobs,
    };
  }

  let db = createInitialDb();

  function jsonResponse(payload, status = 200) {
    return new Response(JSON.stringify(payload), {
      status,
      headers: { "Content-Type": "application/json; charset=utf-8" },
    });
  }

  function buildTopicsForIndustry(industry, count = 5, hotspots = []) {
    const cleanInd = String(industry || "跨境电商与内容增长").trim() || "行业干货";
    const templates = [
      {
        title: `${cleanInd}最容易踩的 3 个隐形坑，第 2 个 90% 的团队都在犯`,
        reason: `强反差痛点切入，直击${cleanInd}从业者高频亏损点，前 3 秒留存率高，适合口播或德鲁克版式。`,
        angle: "避坑清单 / 强痛点",
        audience: `${cleanInd}负责人、运营及实战从业者`,
      },
      {
        title: `别再靠人工硬扛了！一套${cleanInd}提效 SOP，把每天 3 小时缩成 20 分钟`,
        reason: `用具体时间对比制造好奇心，清晰展示流程化与工具落地价值，收藏与转发意愿强。`,
        angle: "效率方法论 / 流程拆解",
        audience: "想降本增效的团队管理者与一线执行者",
      },
      {
        title: `2026 年做${cleanInd}，为什么“稳扎稳打”反而比盲目追风口更赚钱？`,
        reason: `结合年度趋势做逆向观点输出，易引发评论区讨论，适合打造专业人设。`,
        angle: "趋势复盘 / 观点洞察",
        audience: "关注长期增长的决策者与创业者",
      },
      {
        title: `一页讲透${cleanInd}核心指标：复盘时盯紧这 4 个数就够了`,
        reason: `结构化清单表达，极适合搭配 PPT 风格或信息卡片视频，完播与复看率高。`,
        angle: "数据指标 / 知识卡片",
        audience: "数据分析、项目复盘与业务负责人",
      },
      {
        title: `新手入局${cleanInd}前，必须先算清的 3 笔账（附核对清单）`,
        reason: `面向入门与转型人群的实用指南，容易带出评论区咨询与私信转化。`,
        angle: "入门指南 / 成本核算",
        audience: `准备切入${cleanInd}的新手与转型团队`,
      },
      {
        title: `拆解头部账号都在用的${cleanInd}爆款结构：开头 5 秒怎么写最抓人？`,
        reason: `案例拆解自带权威背书，用户能立刻拿去套用，互动和点赞表现稳定。`,
        angle: "案例拆解 / 实战模板",
        audience: "内容运营、编导与自媒体操盘手",
      },
      {
        title: `${cleanInd}团队从 1 个人到 10 个人，最不该省的 2 项基础建设`,
        reason: `聚焦成长阶段瓶颈，切中中小企业真实管理难题，精准筛选高价值客户。`,
        angle: "组织成长 / 实战经验",
        audience: "成长期团队创始人与业务主管",
      },
    ];
    const total = Math.max(1, Math.min(30, Number(count || 5)));
    const result = [];
    for (let i = 0; i < total; i += 1) {
      const tpl = templates[i % templates.length];
      const hs = hotspots[i % Math.max(1, hotspots.length)] || null;
      const suffix = i >= templates.length ? `（进阶版 ${Math.floor(i / templates.length) + 1}）` : "";
      const title = hs ? `借势热点：${tpl.title}${suffix}` : `${tpl.title}${suffix}`;
      result.push({
        id: `topic_${Date.now().toString(36)}_${i + 1}`,
        title,
        angle: tpl.angle,
        reason: hs ? `结合热点「${hs.title}」切入：${tpl.reason}` : tpl.reason,
        audience: tpl.audience,
        heat: Math.max(72, 96 - i * 3),
        hotspot: hs,
        hotspotSummary: hs ? `${hs.title}（来源：${hs.source || "今日热榜"} · 热度 ${hs.heat || "186万"}）` : "",
        raw: title,
      });
    }
    return result;
  }

  function buildScriptForTopic(topic, style, lengthText, knowledgeEnabled) {
    const cleanTopic = String(topic || "效率提升实战").trim();
    const cleanStyle = String(style || "短视频口播").trim() || "短视频口播";
    const numMatch = String(lengthText || "300").match(/\d+/);
    const targetLen = numMatch ? Number(numMatch[0]) : 300;
    const isLong = targetLen >= 450;

    const hook = `你是不是也遇到过这个问题：${cleanTopic}？很多人一开始觉得只是细节小事，真等业务跑起来才发现，前期没理顺的结构每天都在悄悄吞掉时间和利润。`;
    const body1 = `先说核心结论：真正拉开差距的从来不是多熬几个通宵，而是把重复动作沉淀成“可复查、可批量执行”的标准步骤。具体分三步落地：第一，先把高频场景里的关键输入项固定下来，避免每次从零沟通；第二，用结构化模板把判断标准写明，让团队成员一眼看懂什么算合格；第三，每周只复盘 3 个最核心的结果指标，及时淘汰低效动作。`;
    const body2 = isLong
      ? `举个常见场景，过去一条内容从找参考、写初稿到排版出片动辄花掉三四个小时，换个人做质量还忽高忽低；但一旦把选题规则、脚本框架、素材模板和审核清单串成固定流水线，同样半天时间就能稳定输出一整批成片，而且风格统一、错误率明显下降。`
      : `哪怕你现在只有两三个人的小团队，只要按这三步跑通第一个最小闭环，一周之内就能明显感觉到节奏轻快很多。`;
    const outro = `如果你正在落地「${cleanStyle}」相关流程，建议先收藏这条视频，对照着把第一步的清单搭起来；评论区告诉我你目前卡在哪个环节，下期直接拆解实操模板。`;

    const script = [hook, body1, body2, outro].join("\n\n");
    const citations = knowledgeEnabled
      ? [
          { sourceName: "跨境电商平台账单核对指南.md", fileId: "kb_01", excerpt: "按月归档关键节点单据，建立可核验的标准台账。" },
          { sourceName: "短视频高完播开头钩子库.md", fileId: "kb_02", excerpt: "前 3 秒抛出具体痛点与反常识结论，提升完播率。" },
        ]
      : [];
    return { script, citations };
  }

  function createLiveVideoJob(body) {
    const kindMap = { "口播视频": "spoken", "PPT 风格": "ppt", "德鲁克": "drucker", "仿真混剪": "mix", spoken: "spoken", ppt: "ppt", drucker: "drucker", mix: "mix" };
    const labelMap = { spoken: "口播视频", ppt: "PPT 风格", drucker: "德鲁克", mix: "仿真混剪" };
    const kind = kindMap[body.kind || body.videoType || body.taskType] || "spoken";
    const videoType = labelMap[kind] || body.videoType || "口播视频";
    const jobId = `job_demo_${kind}_${Date.now().toString(36)}`;
    const rawItems = Array.isArray(body.items) && body.items.length
      ? body.items
      : [{
          index: 1,
          title: body.title || body.theme || body.summary || "演示视频任务",
          subtitle: body.subtitle || "",
          text: body.text || body.content || body.script || "",
        }];
    const outputDir = `outputs/video/2026-demo/${jobId}`;
    const createdAt = now();

    const items = rawItems.map((it, idx) => {
      const title = String(it.title || it.theme || `视频任务 ${idx + 1}`).trim();
      const fileSlug = `${pad2(idx + 1)}_${kind}_${jobId.slice(-5)}.mp4`;
      const videoPath = `${outputDir}/${fileSlug}`;
      videoTitleRegistry.set(videoPath, title);
      return {
        index: Number(it.index || idx + 1),
        title,
        subtitle: String(it.subtitle || "自动化工作台实时生成").trim(),
        text: String(it.text || it.content || it.script || "").slice(0, 180),
        fullText: String(it.fullText || it.text || it.content || it.script || ""),
        status: "queued",
        message: "已进入队列，等待分配渲染通道",
        currentStep: "队列准备",
        steps: [
          { key: "prepare", label: "脚本解析", status: "running", message: "正在解析口播文案与分镜结构" },
          { key: "audio", label: "语音配音", status: "waiting", message: "" },
          { key: "render", label: "画面合成", status: "waiting", message: "" },
          { key: "package", label: "字幕封装", status: "waiting", message: "" },
        ],
        createdAt,
        startedAt: createdAt,
        updatedAt: createdAt,
        finishedAt: 0,
        videoCompletedAt: 0,
        videoPath: "",
        _targetVideoPath: videoPath,
        folder: outputDir,
      };
    });

    const job = {
      id: jobId,
      jobId,
      kind,
      taskType: kind,
      videoType,
      title: body.projectName || body.batchLabel || "当前项目",
      summary: items[0]?.title || `${videoType}批量任务`,
      status: "queued",
      message: `已提交 ${items.length} 条${videoType}任务`,
      currentStep: "脚本解析",
      outputDir,
      summaryPath: `${outputDir}/summary.json`,
      createdAt,
      startedAt: createdAt,
      updatedAt: createdAt,
      finishedAt: 0,
      completed: 0,
      failed: 0,
      total: items.length,
      items,
      config: body.config || body.settings || { videoType },
      _stage: 0,
      _cancelled: false,
    };

    db.videoJobs[jobId] = job;
    db.taskRecords.unshift(job);

    // Tick progress smoothly every 850ms so user sees realistic multi-stage execution!
    const stageMeta = [
      { step: "脚本解析", msg: "正在解析文案分句与节奏切点...", stepIdx: 0 },
      { step: "语音配音", msg: "正在合成自然人声配音与时间轴对齐...", stepIdx: 1 },
      { step: "画面合成", msg: "正在渲染关键画面与分镜动效...", stepIdx: 2 },
      { step: "字幕封装", msg: "正在烧录字幕、封装高清 MP4 并生成预览...", stepIdx: 3 },
      { step: "全部完成", msg: `全部 ${items.length} 条${videoType}已生成完成`, stepIdx: 4 },
    ];

    const timer = setInterval(() => {
      if (job._cancelled) {
        clearInterval(timer);
        return;
      }
      job._stage += 1;
      const st = stageMeta[Math.min(job._stage, stageMeta.length - 1)];
      const ts = now();
      job.updatedAt = ts;
      job.currentStep = st.step;
      job.message = st.msg;

      if (job._stage < stageMeta.length - 1) {
        job.status = "running";
        job.items.forEach((item) => {
          if (item.status === "cancelled") return;
          item.status = "running";
          item.currentStep = st.step;
          item.message = st.msg;
          item.updatedAt = ts;
          item.steps = item.steps.map((s, si) => ({
            ...s,
            status: si < st.stepIdx ? "completed" : si === st.stepIdx ? "running" : "waiting",
            message: si === st.stepIdx ? st.msg : si < st.stepIdx ? "已完成" : "",
          }));
        });
      } else {
        clearInterval(timer);
        job.status = "completed";
        job.finishedAt = ts;
        job.completed = job.items.filter((i) => i.status !== "cancelled").length;
        job.items.forEach((item) => {
          if (item.status === "cancelled") return;
          item.status = "completed";
          item.currentStep = "已完成";
          item.message = "视频已生成";
          item.updatedAt = ts;
          item.finishedAt = ts;
          item.videoCompletedAt = ts;
          item.videoPath = item._targetVideoPath;
          item.originalVideoPath = item._targetVideoPath;
          item.preferredVideoPath = item._targetVideoPath;
          item.preferredVideoVariant = "original";
          item.steps = item.steps.map((s) => ({ ...s, status: "completed", message: "已完成" }));
        });
      }
    }, 850);

    return job;
  }

  function buildAnalyticsOverview(accountIdsParam, rangeDays = 30) {
    const ids = accountIdsParam ? accountIdsParam.split(",").filter(Boolean) : db.analyticsAccounts.filter((a) => a.accountKind === "own").map((a) => a.id);
    const cutoff = now() - Number(rangeDays || 30) * 24 * 3600 * 1000;
    const selectedAccounts = db.analyticsAccounts.filter((a) => ids.includes(a.id));
    const videos = db.analyticsVideos.filter((v) => ids.includes(v.accountId) && (!v.publishedTs || v.publishedTs >= cutoff));

    const sumInteractions = (list) => list.reduce((acc, v) => acc + (v.likeCount || 0) + (v.commentCount || 0) + (v.collectCount || 0) + (v.shareCount || 0), 0);
    const totalFollowers = selectedAccounts.reduce((acc, a) => acc + Number(a.followers || 0), 0);
    const totalInteractions = sumInteractions(videos);

    const accountsSummary = selectedAccounts.map((a) => {
      const aVids = videos.filter((v) => v.accountId === a.id);
      return {
        id: a.id,
        name: a.name,
        accountKind: a.accountKind,
        status: a.status,
        avatarUrl: a.avatarUrl || "",
        followers: a.followers,
        works: aVids.length,
        interactions: sumInteractions(aVids),
      };
    });

    const trendPoints = [];
    const base = Math.max(1200, Math.round(totalInteractions * 0.42));
    for (let i = 9; i >= 0; i -= 1) {
      const d = formatDay(now() - i * 24 * 3600 * 1000);
      const wave = Math.round(base * (0.72 + (9 - i) * 0.068 + (i % 3 === 0 ? 0.07 : -0.02)));
      trendPoints.push({ date: d, interactions: wave });
    }

    const topVideos = [...videos]
      .sort((a, b) => (b.likeCount + b.collectCount) - (a.likeCount + a.collectCount))
      .slice(0, 10);

    const insights = videos.length
      ? [
          { title: "PPT 风格与干货清单收藏率领先", detail: "近期带步骤拆解与核对清单的教程类作品平均收藏点赞比高于均值 38%，建议下周保持每周 2 条节奏。" },
          { title: "口播痛点选题评论互动更集中", detail: "标题包含具体场景数字与避坑提醒的口播内容评论转化率最高，适合作为引流主攻方向。" },
        ]
      : [];

    return {
      ok: true,
      totals: {
        followers: totalFollowers,
        works: videos.length,
        views: totalInteractions * 14,
        interactions: totalInteractions,
      },
      accounts: accountsSummary,
      trends: trendPoints,
      topVideos,
      insights,
    };
  }

  async function handleMockApi(input, init = {}) {
    const rawUrl = typeof input === "string" ? input : (input?.url || "");
    const urlObj = new URL(rawUrl, window.location.origin);
    const path = urlObj.pathname;
    const method = String(init.method || (typeof input === "object" && input?.method) || "GET").toUpperCase();
    let body = {};
    if (init.body && typeof init.body === "string") {
      try { body = JSON.parse(init.body); } catch (_) { body = { raw: init.body }; }
    }

    // Small realistic latency for generation actions
    if (["/api/topics/generate", "/api/scripts/generate", "/api/hotspots/fetch", "/api/publish/metadata/ai", "/api/publish/cover/ai"].includes(path)) {
      await sleep(320);
    }

    // === 1. Health & Config & Prompts & Resources ===
    if (path === "/api/health") return jsonResponse({ ok: true, mode: "demo" });
    if (path === "/api/v12/health") {
      return jsonResponse({ ok: true, status: "ok", healthy: true, serviceUrl: "demo-video-engine://local-mock", version: "2.4.0-demo", message: "演示视频引擎在线（全功能本地模拟）" });
    }
    if (path === "/api/v12/drucker/latest") return jsonResponse({ ok: true, job: null });

    if (path === "/api/config" && method === "GET") return jsonResponse({ ok: true, config: db.config });
    if (path === "/api/config" && method === "POST") {
      if (body.config && typeof body.config === "object") {
        db.config = { ...db.config, ...body.config };
      }
      return jsonResponse({ ok: true, config: db.config });
    }
    if (path === "/api/config/export") {
      const exportPayload = { exportedAt: formatDateTime(now()), mode: "demo-desensitized", config: db.config };
      return new Response(JSON.stringify(exportPayload, null, 2), {
        status: 200,
        headers: { "Content-Type": "application/json; charset=utf-8" },
      });
    }
    if (path === "/api/config/import") {
      const incoming = body.package?.config || body.package || {};
      if (incoming && typeof incoming === "object") db.config = { ...db.config, ...incoming };
      return jsonResponse({ ok: true, config: db.config, summary: { filled: 4, addedAccounts: 1 } });
    }
    if (path === "/api/ai-edit/config/test") {
      return jsonResponse({ ok: true, message: "连接测试通过（演示模式 · 对话模型与音频转写接口响应正常，耗时 118ms）" });
    }
    if (path === "/api/runninghub/task-count") {
      const acc = (db.config.models?.runninghub?.accounts || []).find((a) => a.id === body.accountId);
      const activeCount = Object.values(db.videoJobs).filter((j) => j.status === "running" || j.status === "queued").length;
      return jsonResponse({ ok: true, count: activeCount, accountLabel: acc?.label || "主账号（演示）" });
    }
    if (path === "/api/prompts" && method === "GET") return jsonResponse({ ok: true, ...db.prompts });
    if (path === "/api/prompts" && method === "POST") {
      db.prompts = {
        topicPrompt: body.topicPrompt ?? db.prompts.topicPrompt,
        scriptPrompt: body.scriptPrompt ?? db.prompts.scriptPrompt,
      };
      return jsonResponse({ ok: true, ...db.prompts });
    }
    if (path === "/api/ppt/resources") {
      return jsonResponse({
        ok: true,
        defaults: { styleKey: "tech-blue" },
        styles: [
          { key: "default", value: "default", name: "经典商务蓝", description: "清爽蓝白网格，适合知识讲解与方法论清单。" },
          { key: "tech-blue", value: "tech-blue", name: "极简科技风", description: "高对比信息卡片，适合 AI 与效率工具拆解。" },
          { key: "editorial-warm", value: "editorial-warm", name: "杂志观点风", description: "大字号金句排版，适合趋势解读与深度复盘。" },
          { key: "dark-keynote", value: "dark-keynote", name: "发布会深色版", description: "深蓝高亮数字卡片，适合案例数据总结。" },
        ],
      });
    }
    if (path === "/api/cover/resources") {
      return jsonResponse({
        ok: true,
        defaults: { aspectRatios: ["3:4"], styles: [{ id: "demo_spoken_presenter_cover", count: 1 }] },
        styles: [
          { id: "demo_spoken_presenter_cover", name: "口播人物大字封面", previewUrl: makeThumbSvg("口播人物大字封面", "spoken", "3:4") },
          { id: "demo_ppt_card_cover", name: "知识清单卡片封面", previewUrl: makeThumbSvg("知识清单卡片封面", "ppt", "3:4") },
          { id: "demo_drucker_lineart_cover", name: "德鲁克手绘极简封面", previewUrl: makeThumbSvg("德鲁克手绘极简封面", "drucker", "3:4") },
          { id: "demo_magazine_cover", name: "高对比杂志封面", previewUrl: makeThumbSvg("高对比杂志封面", "mix", "3:4") },
        ],
      });
    }
    if (path === "/api/local-path/select") {
      const cat = String(body.category || body.kind || "").toLowerCase();
      let picked = "assets/default_media/presenter_demo.png";
      if (cat.includes("audio") || cat.includes("bgm")) picked = "assets/demo_bgm/ambient_focus_01.mp3";
      else if (cat.includes("video")) picked = "outputs/video/2026-demo/spoken_batch_01/01_crossborder_fee.mp4";
      else if (cat.includes("knowledge") || cat.includes("dir") || cat.includes("folder")) picked = "demo_knowledge_base/行业合规与增长资料库";
      showToast("演示路径已选择", picked);
      return jsonResponse({ ok: true, path: picked, cancelled: false });
    }
    if (path === "/api/local-path/open") {
      const p = String(body.path || "outputs");
      if (/\.mp4$/i.test(p)) {
        openVideoPlayerModal(p);
      } else {
        showToast("已模拟打开本地目录", `${p}（纯前端演示环境，不访问本机文件系统）`);
      }
      return jsonResponse({ ok: true, path: p, folder: p });
    }

    // === 2. Hotspots, Benchmark, Knowledge ===
    if (path === "/api/hotspots/fetch") {
      const ind = String(body.industry || "跨境电商").trim() || "行业趋势";
      const count = Math.max(3, Math.min(20, Number(body.count || 8)));
      const sources = ["知乎热榜", "抖音热点", "微博热搜", "36氪快讯", "头条热榜"];
      const items = Array.from({ length: count }, (_, i) => ({
        id: `hs_${Date.now().toString(36)}_${i + 1}`,
        title: [
          `${ind}迎来 2026 效率升级潮：头部团队普遍转向自动化流水线`,
          `平台规则再更新：${ind}中小从业者如何低成本做好合规留痕？`,
          `实测对比：用 AI 工具重构${ind}内容生产后，单条成本下降 65%`,
          `为什么今年${ind}高完播视频都在用“清单+案例”双结构？`,
          `${ind}旺季复盘：现金流与内容投放节奏该如何同步对齐`,
          `多平台矩阵运营新趋势：一条脚本如何快速适配 3 种视频形式`,
        ][i % 6] + (i >= 6 ? `（热点追踪 #${i + 1}）` : ""),
        source: sources[i % sources.length],
        heat: `${Math.max(68, 245 - i * 18)}万热度`,
        summary: `围绕「${ind}」近期高频讨论整理，具备较高搜索关注度与评论互动潜力。`,
        capturedAt: formatDateTime(now()),
      }));
      return jsonResponse({ ok: true, source: "今日热榜综合（演示）", items, message: `已为“${ind}”抓取 ${items.length} 条高相关演示热点。` });
    }

    if (path === "/api/topics/benchmark-reference/status") {
      const totalVideos = db.benchmarkAccounts.reduce((s, a) => s + Number(a.videoCount || 0), 0);
      return jsonResponse({ ok: true, accountCount: db.benchmarkAccounts.length, videoCount: totalVideos, latestCollectedAt: now() - 3 * 3600000 });
    }
    if (path === "/api/benchmark/accounts" && method === "GET") {
      return jsonResponse({ ok: true, items: db.benchmarkAccounts });
    }
    if (path === "/api/benchmark/accounts" && method === "POST") {
      const item = {
        id: `bm_${Date.now().toString(36)}`,
        platform: body.platform || "douyin",
        name: body.name || "新增对标账号",
        homepageUrl: body.homepageUrl || "https://www.douyin.com/user/demo_new",
        videoCount: 8,
        status: "active",
        latestCollectedAt: now(),
      };
      db.benchmarkAccounts.unshift(item);
      return jsonResponse({ ok: true, item, items: db.benchmarkAccounts });
    }
    if (path === "/api/benchmark/import-accounts") {
      const added = [
        { id: `bm_imp_${Date.now().toString(36)}_1`, platform: "douyin", name: "导入对标账号 1", homepageUrl: "https://www.douyin.com/user/demo_imp_1", videoCount: 14, status: "active", latestCollectedAt: now() },
        { id: `bm_imp_${Date.now().toString(36)}_2`, platform: "xhs", name: "导入对标账号 2", homepageUrl: "https://www.xiaohongshu.com/user/demo_imp_2", videoCount: 11, status: "active", latestCollectedAt: now() },
      ];
      db.benchmarkAccounts = [...added, ...db.benchmarkAccounts];
      return jsonResponse({ ok: true, importedCount: added.length, items: db.benchmarkAccounts });
    }
    if (/^\/api\/benchmark\/accounts\/[^/]+\/collect$/.test(path)) {
      const id = decodeURIComponent(path.split("/")[4]);
      const acc = db.benchmarkAccounts.find((a) => a.id === id);
      if (acc) {
        acc.videoCount = Number(acc.videoCount || 0) + 5;
        acc.latestCollectedAt = now();
      }
      return jsonResponse({ ok: true, collectedCount: 5, items: db.benchmarkAccounts });
    }
    if (/^\/api\/benchmark\/accounts\/[^/]+\/archive$/.test(path)) {
      const id = decodeURIComponent(path.split("/")[4]);
      db.benchmarkAccounts = db.benchmarkAccounts.filter((a) => a.id !== id);
      return jsonResponse({ ok: true, items: db.benchmarkAccounts });
    }
    if (path === "/api/topics/benchmark-reference") {
      const topics = buildTopicsForIndustry("对标爆款拆解", Number(body.count || 5));
      return jsonResponse({ ok: true, topics });
    }

    if (path === "/api/knowledge/status") return jsonResponse({ ok: true, knowledge: db.knowledge });
    if (path === "/api/knowledge/index") {
      db.knowledge = {
        ...db.knowledge,
        indexed: true,
        path: body.path || db.knowledge.path || "demo_knowledge_base/行业合规与增长资料库",
        fileCount: 18,
        chunkCount: 246,
        updatedAt: now(),
      };
      return jsonResponse({ ok: true, knowledge: db.knowledge });
    }
    if (path === "/api/knowledge/clear") {
      db.knowledge = { ...db.knowledge, indexed: false, fileCount: 0, chunkCount: 0, updatedAt: 0 };
      return jsonResponse({ ok: true, knowledge: db.knowledge });
    }
    if (path === "/api/knowledge/open") {
      showToast("已模拟打开知识库原文件", `文件标识：${body.fileId || "kb_01"}（演示资料库）`);
      return jsonResponse({ ok: true, path: "demo_knowledge_base/跨境电商平台账单核对指南.md" });
    }
    if (path === "/api/knowledge/search") {
      const q = String(body.query || "合规要点").trim();
      return jsonResponse({
        ok: true,
        enhancement: { enabled: Boolean(body.enhanced), applied: Boolean(body.enhanced), summary: `已围绕「${q}」完成语义召回与相关性重排。` },
        items: [
          { sourceName: "跨境电商平台账单核对指南.md", openId: "kb_01", sourcePath: "demo_knowledge_base/跨境电商平台账单核对指南.md", chunkIndex: "3", score: 0.94, selectionReason: "直接命中结算单分类与合规对账步骤。", excerpt: `关于「${q}」，建议每月固定将平台扣款拆分为佣金、推广费与履约服务费三类独立入账，并保留电子发票与回款流水。` },
          { sourceName: "短视频高完播开头钩子库.md", openId: "kb_02", sourcePath: "demo_knowledge_base/短视频高完播开头钩子库.md", chunkIndex: "7", score: 0.87, selectionReason: "提供配套的口播开场与痛点表达公式。", excerpt: "在知识口播视频前 3 秒内，用具体损失金额或时间对比切入，平均完播率可提升 22%-35%。" },
        ],
      });
    }

    // === 3. Topics, Scripts, Text Parse ===
    if (path === "/api/topics/generate") {
      const topics = buildTopicsForIndustry(body.userInput, body.count || 5, Array.isArray(body.hotspots) ? body.hotspots : []);
      return jsonResponse({ ok: true, topics });
    }
    if (path === "/api/scripts/generate") {
      const built = buildScriptForTopic(body.topic, body.style, body.length, Boolean(body.knowledgeEnabled));
      return jsonResponse({ ok: true, script: built.script, citations: built.citations });
    }
    if (path === "/api/text/parse" || path === "/api/text/parse-drucker-xlsx") {
      return jsonResponse({
        ok: true,
        text: "示例导入文案 1：用三步法重构短视频生产流程，从选题到成片效率翻倍。\n---\n示例导入文案 2：团队协作中最容易忽略的验收标准，一条模板全理清。",
        items: [
          { title: "示例导入文案 1", subtitle: "三步提效法", text: "用三步法重构短视频生产流程，从选题到成片效率翻倍。" },
          { title: "示例导入文案 2", subtitle: "团队验收模板", text: "团队协作中最容易忽略的验收标准，一条模板全理清。" },
        ],
      });
    }

    // === 4. Video Jobs, BGM, Task Records, Video Projects ===
    if (path === "/api/ai-edit/bgm/import") {
      const assetId = `bgm_${randomHex(16)}`;
      const filePath = String(body.path || "assets/demo_bgm/ambient_focus_01.mp3");
      const name = filePath.split(/[\\/]/).pop() || "ambient_focus_01.mp3";
      return jsonResponse({ ok: true, asset: { id: assetId, assetId, name, path: filePath, sizeBytes: 2457600 } });
    }

    if (path === "/api/video/jobs" && method === "POST") {
      const job = createLiveVideoJob(body);
      return jsonResponse({ ok: true, ...job });
    }
    if (/^\/api\/video\/jobs\/[^/]+\/[^/]+\/cancel$/.test(path)) {
      const jobId = decodeURIComponent(path.split("/")[5]);
      const job = db.videoJobs[jobId] || db.taskRecords.find((r) => r.jobId === jobId);
      if (job) {
        job._cancelled = true;
        job.status = "cancelled";
        job.message = "已取消生成任务";
        (job.items || []).forEach((it) => { if (it.status !== "completed") it.status = "cancelled"; });
      }
      return jsonResponse({ ok: true, job });
    }
    if (/^\/api\/video\/jobs\/[^/]+\/[^/]+\/items\/[^/]+\/cancel$/.test(path)) {
      const parts = path.split("/");
      const jobId = decodeURIComponent(parts[5]);
      const idx = Number(parts[7]);
      const job = db.videoJobs[jobId] || db.taskRecords.find((r) => r.jobId === jobId);
      const item = job?.items?.find((it) => Number(it.index) === idx);
      if (item) {
        item.status = "cancelled";
        item.message = "已取消本条";
      }
      return jsonResponse({ ok: true, job });
    }
    if (/^\/api\/video\/jobs\/[^/]+\/[^/]+\/retry$/.test(path)) {
      const jobId = decodeURIComponent(path.split("/")[5]);
      const old = db.videoJobs[jobId] || db.taskRecords.find((r) => r.jobId === jobId);
      const created = createLiveVideoJob({
        kind: old?.kind || "spoken",
        videoType: old?.taskType || "口播视频",
        items: old?.items || [{ title: "重试演示视频", text: "重新渲染演示成片" }],
      });
      return jsonResponse({ ok: true, ...created });
    }
    if (/^\/api\/video\/jobs\/[^/]+\/retry-ai-edit$/.test(path)) {
      const jobId = decodeURIComponent(path.split("/")[4]);
      const rec = db.taskRecords.find((r) => r.jobId === jobId);
      if (rec?.items?.[0]) {
        rec.items[0].aiEditStatus = "completed";
        rec.items[0].aiEditedVideoPath = rec.items[0].videoPath;
        rec.items[0].preferredVideoVariant = "ai_edited";
      }
      showToast("AI 精剪重试完成", "已完成智能去气口、节奏压缩与 BGM 混音（演示）");
      return jsonResponse({ ok: true, record: rec });
    }
    if (/^\/api\/video\/jobs\/[^/]+\/publish-variant$/.test(path)) {
      const jobId = decodeURIComponent(path.split("/")[4]);
      const rec = db.taskRecords.find((r) => r.jobId === jobId);
      const variant = body.variant || "ai_edited";
      if (rec?.items) {
        const target = rec.items.find((it) => Number(it.index) === Number(body.itemIndex || 1)) || rec.items[0];
        if (target) {
          target.preferredVideoVariant = variant;
          target.preferredVideoPath = variant === "ai_edited" ? (target.aiEditedVideoPath || target.videoPath) : (target.originalVideoPath || target.videoPath);
        }
      }
      return jsonResponse({ ok: true, variant });
    }
    if (/^\/api\/video\/jobs\/[^/]+\/[^/]+$/.test(path) && method === "GET") {
      const jobId = decodeURIComponent(path.split("/")[5]);
      const job = db.videoJobs[jobId] || db.taskRecords.find((r) => r.jobId === jobId);
      if (!job) return jsonResponse({ ok: true, id: jobId, status: "completed", completed: 1, total: 1, items: [] });
      return jsonResponse({ ok: true, ...job });
    }

    if (path === "/api/video/task-records") {
      return jsonResponse({ ok: true, records: db.taskRecords, items: db.taskRecords });
    }
    if (path.startsWith("/api/video/task-records/")) {
      const id = decodeURIComponent(path.slice("/api/video/task-records/".length));
      const rec = db.taskRecords.find((r) => r.id === id || r.jobId === id) || db.taskRecords[0];
      return jsonResponse({ ok: true, record: rec });
    }

    if (path === "/api/video-projects" && method === "GET") {
      return jsonResponse({ ok: true, items: db.videoProjects, projects: db.videoProjects });
    }
    if (path === "/api/video-projects" && method === "POST") {
      const proj = {
        id: `proj_${Date.now().toString(36)}`,
        name: body.name || `批量项目_${db.videoProjects.length + 1}`,
        videoType: body.videoType || body.payload?.videoType || "口播视频",
        status: "waiting",
        scriptCount: (body.payload?.scripts || body.scripts || []).length || 1,
        createdAt: now(),
        updatedAt: now(),
        payload: body.payload || body,
      };
      db.videoProjects.unshift(proj);
      return jsonResponse({ ok: true, item: proj, project: proj, items: db.videoProjects });
    }
    if (/^\/api\/video-projects\/[^/]+\/payload$/.test(path)) {
      const id = decodeURIComponent(path.split("/")[3]);
      const proj = db.videoProjects.find((p) => p.id === id);
      return jsonResponse({ ok: true, payload: proj?.payload || {} });
    }
    if (/^\/api\/video-projects\/[^/]+\/runtime$/.test(path)) {
      const id = decodeURIComponent(path.split("/")[3]);
      const proj = db.videoProjects.find((p) => p.id === id);
      if (proj) Object.assign(proj, body, { updatedAt: now() });
      return jsonResponse({ ok: true, item: proj });
    }
    if (/^\/api\/video-projects\/[^/]+\/open$/.test(path)) {
      showToast("已模拟打开项目目录", `outputs/projects/${path.split("/")[3]}`);
      return jsonResponse({ ok: true });
    }
    if (path.startsWith("/api/video-projects/") && method === "DELETE") {
      const id = decodeURIComponent(path.slice("/api/video-projects/".length));
      db.videoProjects = db.videoProjects.filter((p) => p.id !== id);
      return jsonResponse({ ok: true, items: db.videoProjects });
    }

    // === 5. Publish System ===
    if (path === "/api/publish/auth") {
      return jsonResponse({ ok: true, accounts: db.publishAccounts, capabilities: db.publishCapabilities });
    }
    if (path === "/api/publish/auth/open") {
      const acc = db.publishAccounts.find((a) => a.platform === body.platform && a.accountId === body.accountId);
      showToast("模拟扫码授权中", `${acc?.displayName || body.accountId} 将在 1.5 秒后自动完成授权`);
      setTimeout(() => {
        if (acc) {
          acc.status = "login_ready";
          acc.ready = true;
          acc.authorized = true;
          acc.checkedAt = now();
          acc.updatedAt = now();
          acc.message = "已完成模拟扫码授权";
        }
      }, 1500);
      return jsonResponse({ ok: true, opened: true });
    }
    if (path === "/api/publish/accounts" && method === "POST") {
      const acc = {
        platform: body.platform || "douyin",
        accountId: body.accountId || `acc_${Date.now().toString(36)}`,
        displayName: body.displayName || body.label || body.accountId || "新演示账号",
        label: body.displayName || body.label || body.accountId || "新演示账号",
        status: "pending",
        ready: false,
        authorized: false,
        enabled: true,
        checkedAt: now(),
        updatedAt: now(),
        message: "新建账号，点击“打开登录”可模拟一键授权",
      };
      db.publishAccounts.push(acc);
      return jsonResponse({ ok: true, account: acc, accounts: db.publishAccounts });
    }
    if (path === "/api/publish/accounts/import") {
      const lines = String(body.text || "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      const pMap = { "抖音": "douyin", "小红书": "xhs", "视频号": "wxsph", douyin: "douyin", xhs: "xhs", wxsph: "wxsph" };
      let added = 0;
      lines.forEach((line, idx) => {
        const [pRaw, nameRaw, idRaw] = line.split(/[,，|]/).map((s) => (s || "").trim());
        const platform = pMap[pRaw] || "douyin";
        const accountId = idRaw || `${platform}_imp_${Date.now().toString(36)}_${idx}`;
        const displayName = nameRaw || accountId;
        db.publishAccounts.push({ platform, accountId, displayName, label: displayName, status: "login_ready", ready: true, authorized: true, enabled: true, checkedAt: now(), updatedAt: now(), message: "批量导入并完成演示授权" });
        added += 1;
      });
      return jsonResponse({ ok: true, imported: added, skipped: Math.max(0, lines.length - added), importedCount: added, accounts: db.publishAccounts });
    }
    if (path === "/api/publish/accounts" && method === "DELETE") {
      const platform = urlObj.searchParams.get("platform");
      const accountId = urlObj.searchParams.get("accountId");
      db.publishAccounts = db.publishAccounts.filter((a) => !(a.platform === platform && a.accountId === accountId));
      return jsonResponse({ ok: true, accounts: db.publishAccounts });
    }
    if (path === "/api/publish/presets" && method === "GET") {
      return jsonResponse({ ok: true, presets: db.publishPresets });
    }
    if (path === "/api/publish/presets" && method === "POST") {
      if (body.presets) db.publishPresets = body.presets;
      else if (body.template) {
        const list = db.publishPresets.templates || [];
        const idx = list.findIndex((t) => t.id === body.template.id);
        if (idx >= 0) list[idx] = body.template;
        else list.unshift(body.template);
        db.publishPresets.templates = list;
      }
      return jsonResponse({ ok: true, presets: db.publishPresets });
    }
    if (path === "/api/publish/metadata/ai") {
      const videoPath = String(body.videoPath || body.publishMeta?.videoPath || "").trim();
      const regTitle = videoPath ? videoTitleRegistry.get(videoPath) : "";
      const rawTitle = String(regTitle || body.title || body.sourceTitle || "").trim();
      const baseTitle = (!rawTitle || /^[a-z0-9_\-.]+$/i.test(rawTitle)) ? "跨境平台服务费和佣金怎么区分？三步避坑省下冤枉税" : rawTitle;
      const shortTitle = baseTitle.length > 28 ? `${baseTitle.slice(0, 27)}…` : baseTitle;
      return jsonResponse({
        ok: true,
        publishMeta: {
          title: shortTitle,
          description: "",
          contentCategory: "知识 / 商业效率",
          commonTags: ["干货分享", "实用方法"],
          platformTags: {
            douyin: ["实战拆解", "效率提升", "商业思维", "行业避坑"],
            xhs: ["职场干货", "效率工具"],
            wxsph: ["商业洞察", "知识科普"],
          },
          coverPrompt: `高对比信息卡片风格，突出核心大字标题「${shortTitle}」，清爽蓝白商务质感，主视觉清晰居中。`,
          visibility: "public",
          allowSave: "0",
          originalDeclaration: "ai_generated",
        },
      });
    }
    if (path === "/api/publish/cover/ai") {
      const ratio = String(body.coverRatio || "3:4");
      const isH = ratio === "4:3" || ratio === "16:9";
      const title = String(body.title || "高完播爆款指南").trim();
      const fileName = `demo_cover_${isH ? "4x3" : "3x4"}_${Date.now().toString(36)}.png`;
      const coverPath = `outputs/publish_covers/${fileName}`;
      const dataUrl = makeThumbSvg(title, isH ? "ppt" : "spoken", isH ? "4:3" : "3:4");
      coverRegistry.set(coverPath, dataUrl);
      coverRegistry.set(fileName, dataUrl);
      return jsonResponse({ ok: true, coverPath, coverUrl: dataUrl, ratio });
    }
    if (path === "/api/publish/cover/upload") {
      const orient = body.orientation || "vertical";
      const fileName = `upload_${orient}_${Date.now().toString(36)}.png`;
      const coverPath = `outputs/publish_covers/${fileName}`;
      const dataUrl = body.dataUrl || makeThumbSvg("自定义上传封面", "mix", orient === "horizontal" ? "4:3" : "3:4");
      coverRegistry.set(coverPath, dataUrl);
      coverRegistry.set(fileName, dataUrl);
      return jsonResponse({ ok: true, coverPath, coverUrl: dataUrl });
    }
    if (path === "/api/publish/queue" && method === "GET") return jsonResponse({ ok: true, items: db.publishQueue });
    if (path === "/api/publish/queue" && method === "POST") {
      if (Array.isArray(body.items)) db.publishQueue = body.items;
      else if (body.item) db.publishQueue.push(body.item);
      return jsonResponse({ ok: true, items: db.publishQueue });
    }
    if (path === "/api/publish/queue" && method === "DELETE") {
      db.publishQueue = [];
      return jsonResponse({ ok: true, items: [] });
    }
    if (path === "/api/publish/jobs" && method === "GET") {
      return jsonResponse({ ok: true, jobs: db.publishJobs, items: db.publishJobs });
    }
    if (path === "/api/publish/jobs" && method === "POST") {
      const jobId = `pub_${Date.now().toString(36)}`;
      const targets = Array.isArray(body.targets) ? body.targets : [];
      const job = {
        id: jobId,
        jobId,
        status: "running",
        mode: body.mode || "draft",
        title: body.title || body.publishMeta?.title || "模拟发布任务",
        runDir: `outputs/publish_runs/${jobId}`,
        createdAt: now(),
        finishedAt: 0,
        message: "正在模拟填充标题、标签与双封面...",
        manifest: body,
        results: targets.map((t) => ({ ...t, status: "running", message: "上传中（演示）" })),
      };
      db.publishJobs.unshift(job);
      setTimeout(() => {
        job.status = "completed";
        job.finishedAt = now();
        job.message = `模拟执行成功（${{ draft: "已保存草稿", schedule: "已设置定时", direct: "已模拟发布" }[job.mode] || "已完成"}，未触达真实平台）`;
        job.results = job.results.map((r) => ({ ...r, status: "completed", message: "演示提交成功" }));
      }, 1500);
      return jsonResponse({ ok: true, job, id: jobId, status: "running" });
    }
    if (path.startsWith("/api/publish/jobs/")) {
      const jobId = decodeURIComponent(path.slice("/api/publish/jobs/".length));
      const job = db.publishJobs.find((j) => j.id === jobId) || db.publishJobs[0];
      return jsonResponse({ ok: true, job });
    }

    // === 6. System Check ===
    if (path === "/api/system/check") {
      return jsonResponse({
        ok: true,
        checkedAt: now(),
        summary: { status: "passed", passed: 8, warning: 1, missing: 0, total: 9 },
        items: [
          { group: "基础模型与配置", label: "LLM 选题与文案接口", status: "passed", detail: "已加载脱敏演示配置（gpt-4.1-mini），响应模拟正常。", action: "正式交付时可替换为自有 API Key。" },
          { group: "基础模型与配置", label: "图片与封面生成模型", status: "passed", detail: "支持 4:3 横封面、3:4 竖封面及 PPT 插图生成。", action: "" },
          { group: "基础模型与配置", label: "AI 精剪与音频转写接口", status: "passed", detail: "测试连接通过，支持智能去气口与受管 BGM 混音。", action: "" },
          { group: "本地视频引擎", label: "视频引擎健康检查", status: "passed", detail: "演示引擎在线，支持口播、PPT、德鲁克、仿真混剪 4 种视频形式。", action: "" },
          { group: "本地视频引擎", label: "RunningHub 并发调度池", status: "passed", detail: "已配置 2 个演示账号，总并发上限 4。", action: "" },
          { group: "发布账号与授权", label: "抖音 / 视频号授权状态", status: "passed", detail: "已授权 3 个发布账号，可直接保存草稿或加入发布队列。", action: "" },
          { group: "发布账号与授权", label: "小红书矩阵账号授权", status: "warning", detail: "有 1 个小红书账号处于待登录状态。", action: "可在步骤 04 发布设置 → 账号授权与管理中点击“打开登录”模拟完成授权。" },
          { group: "交付与安全边界", label: "脱敏与本地演示隔离", status: "passed", detail: "无真实公司信息、无真实密钥、无真实外网发布调用。", action: "" },
          { group: "交付与安全边界", label: "输出产物与任务历史可追溯", status: "passed", detail: "支持查看批次进度、单条成片模拟播放与一键重置。", action: "" },
        ],
        acceptanceSteps: [
          { label: "填写行业并生成选题", detail: "在步骤 01 输入行业主题（可展开热点/对标/资料库），点击生成选题。" },
          { label: "勾选选题生成并微调文案", detail: "在步骤 02 勾选候选选题生成文案，直接编辑并发送到步骤 03。" },
          { label: "配置视频形式并启动渲染", detail: "在步骤 03 切换口播/PPT/德鲁克/仿真混剪，体验 AI 精剪抽屉与实时进度。" },
          { label: "AI 生成发布资料与双封面", detail: "在步骤 04 一键生成抖音标题、标签及 4:3 / 3:4 双封面预览并提交队列。" },
          { label: "在任务结果与数据分析复盘", detail: "在步骤 05 点击缩略图播放模拟成片，并切换数据分析查看趋势图与对比。" },
        ],
      });
    }

    // === 7. Analytics ===
    if (path === "/api/analytics/collection-schedule" && method === "GET") {
      return jsonResponse({ ok: true, schedule: db.analyticsSchedule });
    }
    if (path === "/api/analytics/collection-schedule" && method === "POST") {
      db.analyticsSchedule = { ...db.analyticsSchedule, collectTime: body.collectTime || "00:30" };
      return jsonResponse({ ok: true, schedule: db.analyticsSchedule });
    }
    if (path === "/api/analytics/accounts" && method === "GET") {
      return jsonResponse({ ok: true, items: db.analyticsAccounts });
    }
    if (path === "/api/analytics/accounts" && method === "POST") {
      const items = Array.isArray(body.items) ? body.items : [];
      const created = items.map((it, idx) => ({
        id: `acc_new_${Date.now().toString(36)}_${idx}`,
        name: it.name || `新添加账号 ${db.analyticsAccounts.length + idx + 1}`,
        accountKind: it.accountKind || "own",
        platform: "douyin",
        homepageUrl: it.homepageUrl || it.url || "https://www.douyin.com/user/demo_added",
        status: "completed",
        enabled: true,
        followers: 12800 + idx * 3200,
        videoCount: 2,
        lastCollectedAt: now(),
        avatarUrl: "",
      }));
      db.analyticsAccounts.push(...created);
      return jsonResponse({ ok: true, accounts: created, savedCount: created.length });
    }
    if (path === "/api/analytics/import-accounts") {
      const added = {
        id: `acc_imp_${Date.now().toString(36)}`,
        name: "表格导入示例账号",
        accountKind: body.accountKind || "own",
        platform: "douyin",
        homepageUrl: "https://www.douyin.com/user/demo_excel",
        status: "completed",
        enabled: true,
        followers: 15600,
        videoCount: 3,
        lastCollectedAt: now(),
        avatarUrl: "",
      };
      db.analyticsAccounts.push(added);
      return jsonResponse({ ok: true, accounts: [added], savedCount: 1 });
    }
    if (/^\/api\/analytics\/accounts\/[^/]+\/update$/.test(path)) {
      const id = decodeURIComponent(path.split("/")[4]);
      const acc = db.analyticsAccounts.find((a) => a.id === id);
      if (acc && body.accountKind) acc.accountKind = body.accountKind;
      return jsonResponse({ ok: true, account: acc });
    }
    if (/^\/api\/analytics\/accounts\/[^/]+\/delete$/.test(path)) {
      const id = decodeURIComponent(path.split("/")[4]);
      const acc = db.analyticsAccounts.find((a) => a.id === id);
      if (!acc) return jsonResponse({ ok: false, error: "账号不存在" }, 404);
      if (String(body.confirmName || "").trim() !== acc.name) {
        return jsonResponse({ ok: false, error: "输入的账号名称不匹配，未执行删除。" }, 400);
      }
      const removedVideos = db.analyticsVideos.filter((v) => v.accountId === id).length;
      db.analyticsAccounts = db.analyticsAccounts.filter((a) => a.id !== id);
      db.analyticsVideos = db.analyticsVideos.filter((v) => v.accountId !== id);
      return jsonResponse({ ok: true, deleted: { videos: removedVideos, accountSnapshots: 10, videoSnapshots: removedVideos * 4 } });
    }
    if (path === "/api/analytics/overview") {
      return jsonResponse(buildAnalyticsOverview(urlObj.searchParams.get("accountIds") || "", urlObj.searchParams.get("rangeDays") || "30"));
    }
    if (path === "/api/analytics/videos") {
      const idsParam = urlObj.searchParams.get("accountIds") || "";
      const ids = idsParam ? idsParam.split(",").filter(Boolean) : [];
      const keyword = (urlObj.searchParams.get("keyword") || "").toLowerCase();
      const videoType = (urlObj.searchParams.get("videoType") || "").toLowerCase();
      const sort = urlObj.searchParams.get("sort") || "published";
      const page = Math.max(1, Number(urlObj.searchParams.get("page") || 1));
      const pageSize = Math.max(1, Number(urlObj.searchParams.get("pageSize") || 50));
      let list = db.analyticsVideos.filter((v) => {
        if (ids.length && !ids.includes(v.accountId)) return false;
        if (keyword && !`${v.title} ${v.accountName}`.toLowerCase().includes(keyword)) return false;
        if (videoType && !(v.videoType || "").toLowerCase().includes(videoType)) return false;
        return true;
      });
      if (sort === "likes") list.sort((a, b) => b.likeCount - a.likeCount);
      else if (sort === "interactions") list.sort((a, b) => (b.likeCount + b.commentCount + b.collectCount + b.shareCount) - (a.likeCount + a.commentCount + a.collectCount + a.shareCount));
      else list.sort((a, b) => b.publishedTs - a.publishedTs);
      const start = (page - 1) * pageSize;
      return jsonResponse({ ok: true, page, pageSize, total: list.length, items: list.slice(start, start + pageSize) });
    }
    if (/^\/api\/analytics\/videos\/[^/]+\/type$/.test(path)) {
      const id = decodeURIComponent(path.split("/")[4]);
      const v = db.analyticsVideos.find((x) => x.id === id);
      if (v) v.videoType = String(body.videoType || "").trim();
      return jsonResponse({ ok: true, video: v });
    }
    if (path === "/api/analytics/compare") {
      const ids = (urlObj.searchParams.get("accountIds") || "").split(",").filter(Boolean);
      const overview = buildAnalyticsOverview(ids.join(","), urlObj.searchParams.get("rangeDays") || "30");
      return jsonResponse({ ok: true, accounts: overview.accounts });
    }
    if (path === "/api/analytics/jobs") {
      return jsonResponse({ ok: true, items: db.analyticsJobs });
    }
    if (path === "/api/analytics/refresh") {
      const ids = Array.isArray(body.accountIds) && body.accountIds.length ? body.accountIds : db.analyticsAccounts.map((a) => a.id);
      const job = {
        id: `ajob_${Date.now().toString(36)}`,
        kind: "manual_refresh",
        status: "running",
        total: ids.length,
        completed: 0,
        failed: 0,
        accountIds: ids,
        collectionOptions: body.collectionOptions || { range: "365d", incremental: true },
        message: `正在模拟采集 ${ids.length} 个账号的最新作品与互动数据...`,
        createdAt: now(),
        updatedAt: now(),
      };
      db.analyticsJobs.unshift(job);
      setTimeout(() => {
        job.status = "completed";
        job.completed = ids.length;
        job.updatedAt = now();
        job.message = `采集完成：已同步 ${ids.length} 个账号的最新互动指标。`;
        db.analyticsVideos.forEach((v) => {
          if (ids.includes(v.accountId)) v.likeCount += Math.floor(Math.random() * 18) + 3;
        });
      }, 1800);
      return jsonResponse({ ok: true, job });
    }

    // Fallback: return harmless ok response so no unknown endpoint ever breaks the UI
    return jsonResponse({ ok: true, demoFallback: true, path });
  }

  // Install global fetch interceptor for /api/*
  const nativeFetch = window.fetch.bind(window);
  window.fetch = function (input, init) {
    const url = typeof input === "string" ? input : (input?.url || "");
    if (url.startsWith("/api/") || url.includes("/api/")) {
      return handleMockApi(input, init);
    }
    return nativeFetch(input, init);
  };

  function resetDemo() {
    try {
      const keys = [];
      for (let i = 0; i < localStorage.length; i += 1) {
        const k = localStorage.key(i);
        if (k && (k.startsWith("autoflow-demo-") || k.startsWith("autoflow.demo."))) {
          keys.push(k);
        }
      }
      keys.forEach((k) => localStorage.removeItem(k));
    } catch (_) {}
    db = createInitialDb();
    window.location.reload();
  }

  window.__AUTOFLOW_DEMO__ = {
    resetDemo,
    showToast,
    playDemoAudio,
    openVideoPlayerModal,
    closeVideoPlayerModal,
    getVideoThumbDataUrl(path = "", titleHint = "") {
      const title = titleHint || videoTitleRegistry.get(path) || String(path || "").split(/[\\/]/).pop().replace(/\.mp4$/i, "") || "演示成片";
      return makeThumbSvg(title, inferKindFromPath(path), "16:9");
    },
    getCoverPreviewUrl(pathOrName = "") {
      const key = String(pathOrName || "").trim();
      if (!key) return "";
      if (key.startsWith("data:")) return key;
      if (coverRegistry.has(key)) return coverRegistry.get(key);
      const base = key.replace(/\\/g, "/").split("/").pop();
      if (base && coverRegistry.has(base)) return coverRegistry.get(base);
      const isH = key.includes("4x3") || key.includes("horizontal");
      return makeThumbSvg("AI 封面预览", isH ? "ppt" : "spoken", isH ? "4:3" : "3:4");
    },
    downloadImportTemplate() {
      downloadCsv("账号导入示例模板.csv", "平台,账号名称,主页链接\n抖音,星帆演示号1,https://www.douyin.com/user/demo_01\n抖音,星帆演示号2,https://www.douyin.com/user/demo_02\n");
      showToast("已下载示例模板", "账号导入示例模板.csv");
    },
    exportAnalyticsCsv(opts = {}) {
      const rows = ["发布时间,账号,标题,类型,点赞,评论,收藏,转发"];
      db.analyticsVideos.forEach((v) => {
        rows.push([v.publishedAt, v.accountName, `"${String(v.title || "").replace(/"/g, '""')}"`, v.videoType || "未分类", v.likeCount, v.commentCount, v.collectCount, v.shareCount].join(","));
      });
      downloadCsv(`数据分析导出_近${opts.rangeDays || 30}天_演示版.csv`, rows.join("\n"));
    },
  };

  // Global delegated click hooks for demo controls, video playback & CSV template
  document.addEventListener("click", (event) => {
    const playBtn = event.target.closest("[data-demo-play-video]");
    if (playBtn) {
      event.preventDefault();
      openVideoPlayerModal(
        playBtn.dataset.demoPlayVideo || "",
        playBtn.dataset.demoPlayTitle || "",
        playBtn.dataset.demoPlayText || ""
      );
      return;
    }
    const tplBtn = event.target.closest("[data-demo-analytics-template]");
    if (tplBtn) {
      event.preventDefault();
      window.__AUTOFLOW_DEMO__.downloadImportTemplate();
      return;
    }
    const resetBadge = event.target.closest("#demoResetBadge");
    if (resetBadge) {
      resetDemo();
    }
  });
})();
