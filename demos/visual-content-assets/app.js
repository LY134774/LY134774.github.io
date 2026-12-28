(function () {
  const icon = window.VC_ICON;
  const APP_DISPLAY_NAME = "AI 换脸换装工作台";
  const NETWORK_FAILURE_MESSAGE = "网络连接失败，建议先降低分辨率后重试；仍失败请过 5 分钟再试。";
  const FAILURE_RETRY_HINT = "建议先降低分辨率后重试；仍失败请过 5 分钟再试。";

  const MODES = [
    { id: "clothing", label: "换服装", description: "参考图1服装，替换图2服装", needsImage2: true, icon: "shirt" },
    { id: "background", label: "换背景", description: "参考图1背景，替换图2背景", needsImage2: true, icon: "image" },
    { id: "face", label: "换脸", description: "参考图1脸部，替换图2脸部", needsImage2: true, icon: "scanFace" },
    { id: "person", label: "换人物", description: "图2人物替换到图1", needsImage2: true, icon: "userRound" },
    { id: "replicate", label: "复刻图片", description: "只参考图1生成相似图", needsImage2: false, icon: "copy" },
    { id: "cover", label: "复刻封面图", description: "参考图1标题风格生成封面", needsImage2: false, icon: "wandSparkles" }
  ];

  const CONVERSION_CATEGORIES = [
    { id: "image", label: "图片", description: "PNG、JPG、WEBP 等", icon: "fileImage" },
    { id: "video", label: "视频", description: "MP4、MKV、WEBM 等", icon: "fileVideoCamera" },
    { id: "audio", label: "音频", description: "MP3、WAV、AAC 等", icon: "fileDown" }
  ];

  const IMAGE_EXTS = new Set(["png", "jpg", "jpeg", "webp", "avif", "bmp", "gif", "tif", "tiff", "ico", "svg"]);
  const VIDEO_EXTS = new Set(["mp4", "mov", "mkv", "avi", "webm", "wmv", "flv", "m4v", "mpeg", "mpg", "ts", "3gp", "gif"]);
  const AUDIO_EXTS = new Set(["mp3", "wav", "aac", "ogg", "flac", "m4a", "wma", "opus"]);

  const RATIOS = [
    { id: "auto", label: "智能", shape: "auto" },
    { id: "1:1", label: "1:1", shape: "square" },
    { id: "2:3", label: "2:3", shape: "portrait" },
    { id: "3:2", label: "3:2", shape: "landscape" },
    { id: "3:4", label: "3:4", shape: "portrait" },
    { id: "4:3", label: "4:3", shape: "landscape" },
    { id: "4:5", label: "4:5", shape: "portrait" },
    { id: "5:4", label: "5:4", shape: "landscape" },
    { id: "9:16", label: "9:16", shape: "portrait" },
    { id: "16:9", label: "16:9", shape: "landscape" },
    { id: "21:9", label: "21:9", shape: "wide" }
  ];

  const RESOLUTIONS = ["1k", "2k", "4k"];
  const QUALITIES = [
    { id: "medium", label: "均衡" },
    { id: "high", label: "高级" }
  ];

  const DOMAIN_OPTIONS = [
    { label: "标准网关（演示节点 A）", value: "https://demo-gateway-a.local/v1" },
    { label: "国内加速网关（演示节点 B）", value: "https://demo-gateway-b.local/v1" },
    { label: "高并发节点（演示节点 C）", value: "https://demo-gateway-c.local/v1" },
    { label: "官方标准接口（演示节点 D）", value: "https://demo-gateway-d.local/v1" }
  ];

  function escHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatBytes(size) {
    if (size < 1024 * 1024) return `${Math.max(1, Math.round(size / 1024))} KB`;
    return `${(size / 1024 / 1024).toFixed(1)} MB`;
  }

  function formatDate(value) {
    return new Intl.DateTimeFormat("zh-CN", {
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit"
    }).format(new Date(value));
  }

  function formatLogDate(value) {
    return new Intl.DateTimeFormat("zh-CN", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false
    })
      .format(new Date(value))
      .replace(/\//g, "-");
  }

  function logStatusLabel(status) {
    if (status === "processing") return "处理中";
    if (status === "success") return "成功";
    if (status === "error") return "失败";
    if (status === "suggestion") return "建议";
    return "信息";
  }

  function displayLogMessage(entry) {
    if (entry.status === "success" && entry.imageLabel) return entry.imageLabel;
    if (entry.status === "error") return entry.message.replace(/^生成失败：/, "");
    return entry.message;
  }

  function modeById(modeId) {
    return MODES.find((m) => m.id === modeId) || MODES[0];
  }

  function conversionCategoryLabel(category) {
    const found = CONVERSION_CATEGORIES.find((c) => c.id === category);
    return found ? found.label : "文件";
  }

  function canConvertFile(file, preset) {
    if (preset.category === "image") return IMAGE_EXTS.has(file.extension);
    if (preset.category === "video") return VIDEO_EXTS.has(file.extension);
    return AUDIO_EXTS.has(file.extension) || VIDEO_EXTS.has(file.extension);
  }

  function formatInputNames(names) {
    if (!names || names.length === 0) return "无文件";
    if (names.length === 1) return names[0];
    return `${names[0]} 等 ${names.length} 个文件`;
  }

  function makeClientTaskId() {
    return `task-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
  }

  function createInitialPages(catalog) {
    const p1 = catalog.personas[0];
    const p2 = catalog.personas[1];
    const p3 = catalog.personas[2];
    const p4 = catalog.personas[3];
    const o1 = catalog.outfits[0];
    const b2 = catalog.backgrounds[1];
    const c1 = catalog.covers[0];

    return {
      clothing: {
        image1: { ...o1 },
        image2: { ...p1 },
        ratio: "9:16",
        resolution: "2k",
        quality: "high",
        text: "自然垂坠质感，棚拍柔光，保持人物姿态不变",
        enhancePrompt: false,
        currentResult: null
      },
      background: {
        image1: { ...b2 },
        image2: { ...p1 },
        ratio: "3:4",
        resolution: "2k",
        quality: "high",
        text: "夜景轮廓光与人物发丝自然融合",
        enhancePrompt: false,
        currentResult: null
      },
      face: {
        image1: { ...p2 },
        image2: { ...p1 },
        ratio: "9:16",
        resolution: "1k",
        quality: "medium",
        text: "五官比例自然过渡，保留原有妆容与光线",
        enhancePrompt: false,
        currentResult: null
      },
      person: {
        image1: { ...p3 },
        image2: { ...p4 },
        ratio: "3:4",
        resolution: "1k",
        quality: "medium",
        text: "自然融入原图场景透视与光影",
        enhancePrompt: false,
        currentResult: null
      },
      replicate: {
        image1: { ...p4 },
        image2: null,
        ratio: "3:4",
        resolution: "1k",
        quality: "medium",
        text: "保留轻奢影棚构图与色调，微调服装造型",
        enhancePrompt: false,
        currentResult: null
      },
      cover: {
        image1: { ...c1 },
        image2: null,
        ratio: "3:4",
        resolution: "2k",
        quality: "high",
        text: "普通人如何靠 AI 工作流提效 10 倍",
        enhancePrompt: false,
        currentResult: null
      }
    };
  }

  function getPresetPairsForMode(modeId, catalog) {
    if (modeId === "clothing") {
      return [
        { label: "米白大衣 × 林舒", img1: catalog.outfits[0], img2: catalog.personas[0] },
        { label: "雾霾蓝西装 × 陈曦", img1: catalog.outfits[1], img2: catalog.personas[1] },
        { label: "鎏金丝缎 × 苏禾", img1: catalog.outfits[2], img2: catalog.personas[3] },
        { label: "机能夹克 × 周明", img1: catalog.outfits[3], img2: catalog.personas[2] }
      ];
    }
    if (modeId === "background") {
      return [
        { label: "摩登夜景 × 林舒", img1: catalog.backgrounds[1], img2: catalog.personas[0] },
        { label: "海滨日落 × 陈曦", img1: catalog.backgrounds[2], img2: catalog.personas[1] },
        { label: "法式花房 × 苏禾", img1: catalog.backgrounds[3], img2: catalog.personas[3] },
        { label: "极简影棚 × 周明", img1: catalog.backgrounds[0], img2: catalog.personas[2] }
      ];
    }
    if (modeId === "face") {
      return [
        { label: "陈曦脸部 -> 林舒", img1: catalog.personas[1], img2: catalog.personas[0] },
        { label: "苏禾脸部 -> 陈曦", img1: catalog.personas[3], img2: catalog.personas[1] },
        { label: "林舒脸部 -> 苏禾", img1: catalog.personas[0], img2: catalog.personas[3] }
      ];
    }
    if (modeId === "person") {
      return [
        { label: "苏禾 -> 夜景场景", img1: catalog.personas[2], img2: catalog.personas[3] },
        { label: "林舒 -> 日落场景", img1: catalog.personas[1], img2: catalog.personas[0] },
        { label: "周明 -> 影棚场景", img1: catalog.personas[0], img2: catalog.personas[2] }
      ];
    }
    if (modeId === "replicate") {
      return [
        { label: "轻奢棚拍 · 苏禾", img1: catalog.personas[3], img2: null },
        { label: "海滨时尚 · 陈曦", img1: catalog.personas[1], img2: null },
        { label: "商务质感 · 周明", img1: catalog.personas[2], img2: null }
      ];
    }
    return [
      { label: "干货爆款风", img1: catalog.covers[0], img2: null, title: "普通人如何靠 AI 工作流提效 10 倍" },
      { label: "轻奢画报风", img1: catalog.covers[1], img2: null, title: "秋冬质感穿搭与影棚打光指南" },
      { label: "科技流光风", img1: catalog.covers[2], img2: null, title: "一套 AI 工具搞定全平台视觉" }
    ];
  }

  function getSlotCategoryChoices(modeId, slot, catalog) {
    if (slot === "image1") {
      if (modeId === "clothing") return catalog.outfits;
      if (modeId === "background") return catalog.backgrounds;
      if (modeId === "cover") return catalog.covers;
      return catalog.personas;
    }
    return catalog.personas;
  }

  // App state
  const catalog = window.aiTool.getCatalog();
  const appState = {
    settings: { apiKey: "demo-key-••••••••", baseUrl: DOMAIN_OPTIONS[0].value, theme: "light", outputDir: "演示目录 / AI换脸换装工作台 / outputs" },
    draftSettings: null,
    settingsOpen: false,
    connectionTest: { status: "idle", message: "" },
    workspace: "clothing",
    mode: "clothing",
    pages: createInitialPages(catalog),
    history: [],
    tasks: [],
    conversionFiles: [window.aiTool.getSampleConversionFiles()[0]],
    conversionPresets: [],
    conversionCategory: "video",
    conversionPresetId: "To Mp4",
    conversionHistory: [],
    conversionTasks: [],
    error: "",
    viewerOpen: false,
    viewerMode: "single", // "single" | "compare"
    compareSplit: 50,
    logOpen: false,
    logs: [],
    logImageViewer: null,
    presetModal: null, // { target: "image1" | "image2" }
    pendingUploadTarget: null
  };

  const rootEl = document.getElementById("appRoot");
  const toastStackEl = document.getElementById("demoToastStack");
  const hiddenImageInput = document.getElementById("hiddenImageInput");
  const hiddenConvInput = document.getElementById("hiddenConvInput");

  function showToast(message, type) {
    if (!toastStackEl) return;
    while (toastStackEl.children.length >= 2) {
      toastStackEl.removeChild(toastStackEl.firstElementChild);
    }
    const item = document.createElement("div");
    item.className = `demo-toast ${type || "info"}`;
    const iconName = type === "success" ? "checkCircle2" : type === "error" ? "alertCircle" : "sparkles";
    item.innerHTML = `${icon(iconName, 16)}<span>${escHtml(message)}</span>`;
    toastStackEl.appendChild(item);
    window.setTimeout(() => {
      item.remove();
    }, 2400);
  }

  window.addEventListener("vc-demo-toast", (e) => {
    if (e.detail && e.detail.message) showToast(e.detail.message, e.detail.type);
  });

  function applyTheme(theme) {
    document.documentElement.dataset.theme = theme === "dark" ? "dark" : "light";
  }

  function activeTaskCount() {
    return appState.tasks.filter((t) => t.status === "running").length;
  }

  function activeConversionTaskCount() {
    return appState.conversionTasks.filter((t) => t.status === "running").length;
  }

  function readLocalImageFile(file) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type.startsWith("image/")) {
        reject(new Error("请选择常见图片格式（PNG / JPG / WEBP / SVG）。"));
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const selected = window.aiTool.registerLocalImage({
          path: `本地上传/${Date.now()}_${file.name}`,
          name: file.name,
          size: file.size || 256 * 1024,
          type: file.type || "image/png",
          previewDataUrl: String(reader.result || "")
        });
        resolve(selected);
      };
      reader.onerror = () => reject(new Error("读取本地图片失败，请重试。"));
      reader.readAsDataURL(file);
    });
  }

  hiddenImageInput.addEventListener("change", async () => {
    const file = hiddenImageInput.files && hiddenImageInput.files[0];
    const target = appState.pendingUploadTarget;
    hiddenImageInput.value = "";
    if (!file || !target) return;
    try {
      appState.error = "";
      const selected = await readLocalImageFile(file);
      appState.pages[appState.mode][target] = selected;
      showToast(`已在本地内存中载入图片：${selected.name}（不上传服务器）`, "success");
      render();
    } catch (err) {
      appState.error = err.message || "图片读取失败";
      render();
    }
  });

  hiddenConvInput.addEventListener("change", () => {
    const files = Array.from(hiddenConvInput.files || []);
    hiddenConvInput.value = "";
    if (files.length === 0) return;
    const nextFiles = files.map((file) => {
      const ext = file.name.includes(".") ? file.name.split(".").pop().toLowerCase() : "";
      return {
        path: `本地文件/${file.name}`,
        name: file.name,
        size: file.size || 1024 * 1024,
        extension: ext
      };
    });
    mergeConversionFiles(nextFiles);
    showToast(`已添加 ${nextFiles.length} 个本地待转换文件`, "success");
    render();
  });

  function mergeConversionFiles(nextFiles) {
    const map = new Map(appState.conversionFiles.map((f) => [f.path, f]));
    nextFiles.forEach((f) => map.set(f.path, f));
    appState.conversionFiles = Array.from(map.values());
  }

  async function hydrate() {
    const [storedSettings, storedHistory, storedPresets, storedConvHistory] = await Promise.all([
      window.aiTool.getSettings(),
      window.aiTool.getHistory(),
      window.aiTool.getConversionPresets(),
      window.aiTool.getConversionHistory()
    ]);

    appState.settings = storedSettings;
    appState.draftSettings = { ...storedSettings };
    appState.history = storedHistory;
    appState.conversionPresets = storedPresets;
    appState.conversionHistory = storedConvHistory;
    applyTheme(storedSettings.theme);

    for (const item of storedHistory) {
      if (appState.pages[item.mode] && !appState.pages[item.mode].currentResult) {
        appState.pages[item.mode].currentResult = item;
      }
    }

    render();
  }

  async function loadLogs() {
    const snapshot = await window.aiTool.getLogs();
    const enriched = await Promise.all(
      snapshot.entries.map(async (entry) => {
        if (!entry.imagePath) return entry;
        try {
          const preview = await window.aiTool.imagePreview(entry.imagePath);
          return { ...entry, previewDataUrl: preview.previewDataUrl };
        } catch (_err) {
          return entry;
        }
      })
    );
    appState.logs = enriched;
    render();
  }

  function hideCompletedTaskLater(clientTaskId) {
    window.setTimeout(() => {
      const before = appState.tasks.length;
      appState.tasks = appState.tasks.filter((t) => t.id !== clientTaskId || t.status !== "completed");
      if (appState.tasks.length !== before) render();
    }, 3000);
  }

  function hideCompletedConversionTaskLater(clientTaskId) {
    window.setTimeout(() => {
      const before = appState.conversionTasks.length;
      appState.conversionTasks = appState.conversionTasks.filter((t) => t.id !== clientTaskId || t.status !== "completed");
      if (appState.conversionTasks.length !== before) render();
    }, 3000);
  }

  async function startGeneration() {
    appState.error = "";
    const activeMode = modeById(appState.mode);
    const page = appState.pages[appState.mode];

    if (activeTaskCount() >= 3) {
      appState.error = "最多只能同时运行 3 个生成任务，请等其中一个完成后再开始。";
      render();
      return;
    }
    if (!page.image1) {
      appState.error = "请先上传参考图 图1。";
      render();
      return;
    }
    if (activeMode.needsImage2 && !page.image2) {
      appState.error = "当前功能需要上传图2。";
      render();
      return;
    }
    if (appState.mode === "cover" && !page.text.trim()) {
      appState.error = "复刻封面图需要填写标题。";
      render();
      return;
    }

    const clientTaskId = makeClientTaskId();
    const request = {
      clientTaskId,
      mode: appState.mode,
      image1Path: page.image1.path,
      image2Path: activeMode.needsImage2 && page.image2 ? page.image2.path : undefined,
      ratio: page.ratio,
      resolution: page.resolution,
      quality: page.quality,
      text: page.text,
      enhancePrompt: appState.mode !== "cover" && page.enhancePrompt
    };

    appState.tasks = [
      {
        id: clientTaskId,
        mode: appState.mode,
        modeLabel: activeMode.label,
        status: "running",
        progress: 6,
        message: "准备生成",
        createdAt: new Date().toISOString(),
        request
      },
      ...appState.tasks
    ].slice(0, 12);

    render();
    void runGenerationTask(clientTaskId, request);
  }

  async function runGenerationTask(clientTaskId, request) {
    try {
      const result = await window.aiTool.startGeneration(request);
      appState.pages[result.mode].currentResult = result;
      appState.history = [result, ...appState.history.filter((i) => i.id !== result.id)].slice(0, 40);
      appState.tasks = appState.tasks.map((t) =>
        t.id === clientTaskId ? { ...t, status: "completed", progress: 100, message: "生成完成", resultId: result.id } : t
      );
      showToast(`${result.modeLabel}生成完成（${result.ratio} · ${result.resolution.toUpperCase()}）`, "success");
      hideCompletedTaskLater(clientTaskId);
      render();
      if (appState.logOpen) void loadLogs();
    } catch (err) {
      const message = err && err.message ? err.message : NETWORK_FAILURE_MESSAGE;
      appState.error = message;
      appState.tasks = appState.tasks.map((t) =>
        t.id === clientTaskId ? { ...t, status: "failed", progress: t.progress || 1, message, error: message } : t
      );
      render();
    }
  }

  async function startConversion() {
    appState.error = "";
    const activePreset = appState.conversionPresets.find((p) => p.id === appState.conversionPresetId);

    if (activeConversionTaskCount() >= 1) {
      appState.error = "当前已有文件转换任务在运行，请完成后再开始。";
      render();
      return;
    }
    if (!activePreset) {
      appState.error = "请选择要转换成的格式。";
      render();
      return;
    }
    if (appState.conversionFiles.length === 0) {
      appState.error = "请先选择要转换的文件。";
      render();
      return;
    }
    const unsupported = appState.conversionFiles.filter((f) => !canConvertFile(f, activePreset));
    if (unsupported.length > 0) {
      appState.error = `当前格式不适合转换为 ${activePreset.label}：${unsupported[0].name}`;
      render();
      return;
    }

    const clientTaskId = makeClientTaskId();
    const request = {
      clientTaskId,
      presetId: activePreset.id,
      filePaths: appState.conversionFiles.map((f) => f.path)
    };

    appState.conversionTasks = [
      {
        id: clientTaskId,
        presetId: activePreset.id,
        presetLabel: activePreset.label,
        status: "running",
        progress: 6,
        message: "准备转换",
        createdAt: new Date().toISOString(),
        request
      },
      ...appState.conversionTasks
    ].slice(0, 12);

    render();
    try {
      const result = await window.aiTool.startConversion(request);
      appState.conversionHistory = [result, ...appState.conversionHistory.filter((i) => i.id !== result.id)].slice(0, 40);
      appState.conversionTasks = appState.conversionTasks.map((t) =>
        t.id === clientTaskId ? { ...t, status: "completed", progress: 100, message: "转换完成", resultId: result.id } : t
      );
      hideCompletedConversionTaskLater(clientTaskId);
      render();
    } catch (err) {
      const message = err && err.message ? err.message : "转换失败，请重试。";
      appState.error = message;
      appState.conversionTasks = appState.conversionTasks.map((t) =>
        t.id === clientTaskId ? { ...t, status: "failed", progress: t.progress || 1, message, error: message } : t
      );
      render();
    }
  }

  window.aiTool.onGenerationProgress((nextProgress) => {
    if (!nextProgress.clientTaskId) return;
    let changed = false;
    appState.tasks = appState.tasks.map((item) => {
      if (item.id !== nextProgress.clientTaskId) return item;
      changed = true;
      const nextStatus =
        nextProgress.status === "completed"
          ? "completed"
          : nextProgress.status === "failed" || nextProgress.status === "cancelled"
            ? "failed"
            : "running";
      return {
        ...item,
        status: nextStatus,
        progress: typeof nextProgress.progress === "number" ? nextProgress.progress : item.progress,
        message: nextProgress.message,
        error: nextStatus === "failed" ? nextProgress.message : item.error
      };
    });
    if (changed) render();
  });

  window.aiTool.onConversionProgress((nextProgress) => {
    if (!nextProgress.clientTaskId) return;
    let changed = false;
    appState.conversionTasks = appState.conversionTasks.map((item) => {
      if (item.id !== nextProgress.clientTaskId) return item;
      changed = true;
      const nextStatus =
        nextProgress.status === "completed"
          ? "completed"
          : nextProgress.status === "failed" || nextProgress.status === "cancelled"
            ? "failed"
            : "running";
      return {
        ...item,
        status: nextStatus,
        progress: typeof nextProgress.progress === "number" ? nextProgress.progress : item.progress,
        message: nextProgress.message,
        error: nextStatus === "failed" ? nextProgress.message : item.error
      };
    });
    if (changed) render();
  });

  function renderTopbar() {
    const hasKey = Boolean(appState.settings.apiKey && appState.settings.apiKey.trim());
    return `
      <header class="topbar">
        <div class="brand-block">
          <div class="brand-mark">${icon("wandSparkles", 20)}</div>
          <div>
            <h1>${APP_DISPLAY_NAME}</h1>
            <p>上传参考图和人物图，选择模式后自动生成</p>
          </div>
        </div>

        <div class="topbar-actions">
          <button id="openLogsBtn" class="topbar-log-button" type="button" data-action="open-logs" title="查看运行日志">
            ${icon("files", 16)}
            查看日志
          </button>

          <div id="apiStatusPill" class="${hasKey ? "status-pill success" : "status-pill warning"}">
            ${hasKey ? icon("checkCircle2", 16) : icon("alertCircle", 16)}
            ${hasKey ? "API 已配置" : "未配置 API"}
          </div>

          <div class="theme-switch" aria-label="主题切换">
            <button id="themeLightBtn" class="${appState.settings.theme === "light" ? "active" : ""}" type="button" data-action="set-theme" data-theme="light">
              ${icon("sun", 16)}
              浅色
            </button>
            <button id="themeDarkBtn" class="${appState.settings.theme === "dark" ? "active" : ""}" type="button" data-action="set-theme" data-theme="dark">
              ${icon("moon", 16)}
              深色
            </button>
          </div>

          <button id="openSettingsBtn" class="icon-button" type="button" data-action="open-settings" title="设置" aria-label="设置">
            ${icon("settings", 18)}
          </button>

          <div class="demo-topbar-group" aria-label="演示导航">
            <span class="demo-pill-badge"><span class="demo-pill-dot"></span>交互演示版</span>
            <button id="demoResetBtn" class="demo-nav-btn" type="button" data-action="reset-demo" title="重置全部演示状态与素材">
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

  function renderSidebar() {
    const items = MODES.map(
      (item) => `
        <button class="mode-item${appState.workspace === item.id ? " active" : ""}" type="button" data-action="select-mode" data-mode="${item.id}">
          <span class="mode-icon">${icon(item.icon, 18)}</span>
          <span>
            <strong>${escHtml(item.label)}</strong>
            <small>${escHtml(item.description)}</small>
          </span>
        </button>
      `
    ).join("");

    return `
      <aside class="mode-sidebar">
        <div class="section-eyebrow">功能</div>
        <div class="mode-list">
          ${items}
          <button class="mode-item${appState.workspace === "converter" ? " active" : ""}" type="button" data-action="select-converter">
            <span class="mode-icon">${icon("files", 18)}</span>
            <span>
              <strong>文件转换</strong>
              <small>图片、视频、音频格式转换</small>
            </span>
          </button>
        </div>
      </aside>
    `;
  }

  function renderUploadBox(target, title, subtitle, image) {
    return `
      <div class="upload-shell">
        <button class="upload-box" type="button" data-action="upload-image" data-target="${target}" data-drop-target="${target}">
          ${
            image
              ? `
                <img src="${image.previewDataUrl}" alt="${escHtml(title)}">
                <span class="image-meta">
                  <strong>${escHtml(image.name)}</strong>
                  <small>${formatBytes(image.size)}</small>
                </span>
              `
              : `
                <span class="upload-empty">
                  ${icon("uploadCloud", 32)}
                  <strong>${escHtml(title)}</strong>
                  <small>${escHtml(subtitle)}</small>
                  <em>点击上传本地图、拖入图片或点左上选示例图</em>
                </span>
              `
          }
        </button>
        <button class="upload-preset-btn" type="button" data-action="open-preset-modal" data-target="${target}" title="从脱敏演示素材库点选">
          ${icon("sparkles", 13)}
          示例图
        </button>
        ${
          image
            ? `<button class="upload-remove" type="button" data-action="remove-image" data-target="${target}" title="移除图片">
                 ${icon("x", 15)}
                 移除
               </button>`
            : ""
        }
      </div>
    `;
  }

  function renderImageWorkspace() {
    const activeMode = modeById(appState.mode);
    const page = appState.pages[appState.mode];
    const pairs = getPresetPairsForMode(appState.mode, catalog);
    const runningCount = activeTaskCount();

    const presetChips = pairs
      .map((pair, idx) => {
        const isSelected =
          page.image1 &&
          page.image1.path === pair.img1.path &&
          (!pair.img2 || (page.image2 && page.image2.path === pair.img2.path));
        return `
          <button class="preset-chip${isSelected ? " active" : ""}" type="button" data-action="apply-preset-pair" data-index="${idx}">
            <img class="preset-chip-thumb" src="${pair.img1.previewDataUrl}" alt="">
            <span>${escHtml(pair.label)}</span>
          </button>
        `;
      })
      .join("");

    const rightSlot = activeMode.needsImage2
      ? renderUploadBox("image2", "人物/服装 图2", "右侧为需要替换的人物或服装", page.image2)
      : `
        <div class="upload-box disabled-box">
          <div class="disabled-icon">${icon("sparkles", 28)}</div>
          <h3>当前功能不需要图2</h3>
          <p>${appState.mode === "cover" ? "填写标题后，会参考图1封面样式生成" : "系统只会根据图1复刻相似图片"}</p>
        </div>
      `;

    const currentResult = page.currentResult;

    return `
      <section class="image-workspace has-preset-strip" aria-label="图片上传区">
        <div class="workspace-title">
          <div>
            <div class="section-eyebrow">图片</div>
            <h2>${escHtml(activeMode.label)}</h2>
          </div>
          <span>${activeMode.needsImage2 ? "需要图1和图2" : "只需要图1"}</span>
        </div>

        <div class="upload-grid">
          ${renderUploadBox("image1", "参考图 图1", "左侧固定为参考图", page.image1)}
          ${rightSlot}
        </div>

        <div class="preset-strip" aria-label="演示素材快速填入">
          <span class="preset-strip-label">${icon("sparkles", 14)}一键填入演示素材：</span>
          <div class="preset-strip-chips">${presetChips}</div>
        </div>

        <div class="result-panel">
          <div class="result-header">
            <div>
              <div class="section-eyebrow">结果预览</div>
              <h2>${currentResult ? `${escHtml(currentResult.ratio)} 原比例预览` : "等待生成"}</h2>
            </div>
            <div class="result-actions">
              <button id="zoomResultBtn" type="button" data-action="open-viewer" ${currentResult ? "" : "disabled"}>
                ${icon("maximize2", 16)}
                放大查看
              </button>
              <button id="openResultFolderBtn" type="button" data-action="open-result-folder">
                ${icon("folderOpen", 16)}
                打开文件夹
              </button>
              <button id="regenerateBtn" type="button" data-action="start-generation" ${runningCount >= 3 ? "disabled" : ""}>
                ${icon("rotateCcw", 16)}
                重新生成
              </button>
              <button id="clearPreviewBtn" type="button" data-action="clear-preview" ${currentResult ? "" : "disabled"}>
                ${icon("x", 16)}
                清除预览
              </button>
            </div>
          </div>

          <div
            class="${currentResult && currentResult.previewDataUrl ? "result-preview has-result" : "result-preview"}"
            data-action="${currentResult && currentResult.previewDataUrl ? "open-viewer-dbl" : ""}"
            title="${currentResult && currentResult.previewDataUrl ? "双击放大查看与前后对比" : ""}"
          >
            ${
              currentResult && currentResult.previewDataUrl
                ? `<img src="${currentResult.previewDataUrl}" alt="生成结果">`
                : `<div class="empty-result">
                     ${icon("image", 36)}
                     <span>生成结果会按原比例完整显示，不裁剪、不拉伸、不加黑边</span>
                   </div>`
            }
          </div>
        </div>
      </section>
    `;
  }

  function renderControlPanel() {
    const page = appState.pages[appState.mode];
    const runningCount = activeTaskCount();
    const textLabel = appState.mode === "cover" ? "标题" : "补充要求";
    const textPlaceholder =
      appState.mode === "cover"
        ? "请输入要生成的封面标题，例如：普通人如何靠AI做副业"
        : "可填写服装细节、光线、风格等补充要求";

    const ratioBtns = RATIOS.map(
      (r) => `
        <button class="ratio-item${page.ratio === r.id ? " active" : ""}" type="button" data-action="set-ratio" data-ratio="${r.id}">
          ${r.shape === "auto" ? icon("sparkles", 15) : `<span class="ratio-icon ${r.shape}"></span>`}
          <span>${escHtml(r.label)}</span>
        </button>
      `
    ).join("");

    const resBtns = RESOLUTIONS.map(
      (res) => `
        <button class="${page.resolution === res ? "active" : ""}" type="button" data-action="set-resolution" data-resolution="${res}">
          ${res.toUpperCase()}
        </button>
      `
    ).join("");

    const qualBtns = QUALITIES.map(
      (q) => `
        <button class="${page.quality === q.id ? "active" : ""}" type="button" data-action="set-quality" data-quality="${q.id}">
          ${escHtml(q.label)}
        </button>
      `
    ).join("");

    const enhanceBlock =
      appState.mode !== "cover"
        ? `
          <label class="enhance-toggle${page.enhancePrompt ? " active" : ""}">
            <input id="enhancePromptInput" type="checkbox" ${page.enhancePrompt ? "checked" : ""} data-action="toggle-enhance">
            <span class="enhance-switch" aria-hidden="true"></span>
            <span class="enhance-text">
              <strong>强化补充要求</strong>
              <small>补充要求不生效时再开启，普通生成建议关闭</small>
            </span>
          </label>
        `
        : "";

    const taskCard =
      appState.tasks.length > 0
        ? `
          <div class="task-center-card">
            <div class="task-center-head">
              <span>任务中心</span>
              <strong>${runningCount > 0 ? "运行中" : "空闲"}</strong>
            </div>
            <div class="task-list">
              ${appState.tasks
                .slice(0, 5)
                .map(
                  (task) => `
                    <div class="task-row ${task.status}">
                      <div>
                        <strong>${escHtml(task.modeLabel)}</strong>
                        <small>${escHtml(task.message)}</small>
                        ${
                          task.status === "failed" && task.message !== NETWORK_FAILURE_MESSAGE
                            ? `<small class="task-hint">${FAILURE_RETRY_HINT}</small>`
                            : ""
                        }
                      </div>
                      ${
                        task.status === "failed"
                          ? `<div class="task-actions">
                               <button class="task-retry" type="button" data-action="retry-task" data-id="${task.id}" ${runningCount >= 3 ? "disabled" : ""}>
                                 ${icon("rotateCcw", 13)} 重试
                               </button>
                               <button class="task-remove" type="button" data-action="remove-task" data-id="${task.id}">
                                 ${icon("x", 13)} 移除
                               </button>
                             </div>`
                          : `<span>${Math.round(task.progress)}%</span>`
                      }
                      <div class="task-track"><em style="width:${Math.min(100, Math.max(4, task.progress))}%"></em></div>
                    </div>
                  `
                )
                .join("")}
            </div>
          </div>
        `
        : "";

    const errorCard = appState.error
      ? `
        <div class="error-card">
          ${icon("alertCircle", 17)}
          <span>
            <strong>${escHtml(appState.error)}</strong>
            ${appState.error !== NETWORK_FAILURE_MESSAGE ? `<small>${FAILURE_RETRY_HINT}</small>` : ""}
          </span>
        </div>
      `
      : "";

    return `
      <aside class="control-panel">
        <div class="control-card">
          <div class="section-eyebrow">比例</div>
          <div class="ratio-grid">${ratioBtns}</div>
        </div>

        <div class="control-card compact-card">
          <div class="section-eyebrow">分辨率</div>
          <div class="segmented">${resBtns}</div>
        </div>

        <div class="control-card compact-card">
          <div class="section-eyebrow">质量</div>
          <div class="segmented">${qualBtns}</div>
        </div>

        <label class="prompt-card">
          <span>${textLabel}</span>
          <textarea id="promptTextarea" placeholder="${escHtml(textPlaceholder)}">${escHtml(page.text)}</textarea>
        </label>

        ${enhanceBlock}
        ${taskCard}
        ${errorCard}

        <button id="startGenerationBtn" class="generate-button" type="button" data-action="start-generation" ${runningCount >= 3 ? "disabled" : ""}>
          ${runningCount >= 3 ? icon("loader2", 19, "spin") : icon("wandSparkles", 19)}
          ${runningCount >= 3 ? "任务已满" : "开始生成"}
        </button>
      </aside>
    `;
  }

  function renderConverterWorkspace() {
    const samples = window.aiTool.getSampleConversionFiles();
    const sampleChips = samples
      .map(
        (file, idx) => `
          <button class="preset-chip" type="button" data-action="add-sample-conv" data-index="${idx}">
            ${icon("plus", 12)}
            <span>${escHtml(file.name)}</span>
          </button>
        `
      )
      .join("");

    const fileRows =
      appState.conversionFiles.length === 0
        ? `<div class="converter-empty">还没有选择文件</div>`
        : appState.conversionFiles
            .map(
              (file) => `
                <div class="converter-file-row">
                  <div class="converter-file-icon">${icon("files", 18)}</div>
                  <span>
                    <strong>${escHtml(file.name)}</strong>
                    <small>${escHtml((file.extension || "未知格式").toUpperCase())} · ${formatBytes(file.size)}</small>
                  </span>
                  <button type="button" data-action="remove-conv-file" data-path="${escHtml(file.path)}" title="移除文件">
                    ${icon("x", 15)}
                    移除
                  </button>
                </div>
              `
            )
            .join("");

    return `
      <section class="converter-workspace" aria-label="文件转换区">
        <div class="workspace-title">
          <div>
            <div class="section-eyebrow">文件</div>
            <h2>文件转换</h2>
          </div>
          <span>输出到当前保存位置</span>
        </div>

        <div class="converter-dropzone" id="converterDropzone">
          <div>
            ${icon("filePlus", 32)}
            <strong>选择或拖入文件</strong>
            <small>支持图片、视频、音频；MP4 转 MP3 请在右侧选择“音频 - 提取/转 MP3”</small>
            <div class="preset-strip-chips" style="margin-top:4px">
              ${sampleChips}
            </div>
          </div>
          <button id="addConvFilesBtn" type="button" data-action="choose-conv-files">
            ${icon("plus", 16)}
            添加文件
          </button>
        </div>

        <div class="converter-file-panel">
          <div class="converter-panel-head">
            <div>
              <div class="section-eyebrow">队列</div>
              <h2>${appState.conversionFiles.length > 0 ? `${appState.conversionFiles.length} 个待转换文件` : "待转换文件"}</h2>
            </div>
            <button type="button" data-action="clear-conv-files" ${appState.conversionFiles.length === 0 ? "disabled" : ""}>
              ${icon("trash2", 15)}
              清空
            </button>
          </div>
          <div class="converter-file-list">${fileRows}</div>
        </div>
      </section>
    `;
  }

  function renderConverterPanel() {
    const visiblePresets = appState.conversionPresets.filter((p) => p.category === appState.conversionCategory);
    const runningCount = activeConversionTaskCount();

    const categoryBtns = CONVERSION_CATEGORIES.map(
      (cat) => `
        <button class="converter-category${appState.conversionCategory === cat.id ? " active" : ""}" type="button" data-action="set-conv-category" data-category="${cat.id}">
          ${icon(cat.icon, 18)}
          <span>
            <strong>${escHtml(cat.label)}</strong>
            <small>${escHtml(cat.description)}</small>
          </span>
        </button>
      `
    ).join("");

    const presetBtns = visiblePresets
      .map(
        (preset) => `
          <button class="converter-preset${appState.conversionPresetId === preset.id ? " active" : ""}" type="button" data-action="set-conv-preset" data-preset="${escHtml(preset.id)}">
            <strong>${escHtml(preset.label)}</strong>
            <small>${escHtml(preset.description)}</small>
          </button>
        `
      )
      .join("");

    const taskCard =
      appState.conversionTasks.length > 0
        ? `
          <div class="task-center-card">
            <div class="task-center-head">
              <span>转换任务</span>
              <strong>${runningCount > 0 ? "运行中" : "空闲"}</strong>
            </div>
            <div class="task-list">
              ${appState.conversionTasks
                .slice(0, 5)
                .map(
                  (task) => `
                    <div class="task-row ${task.status}">
                      <div>
                        <strong>${escHtml(task.presetLabel)}</strong>
                        <small>${escHtml(task.message)}</small>
                      </div>
                      <span>${Math.round(task.progress)}%</span>
                      <div class="task-track"><em style="width:${Math.min(100, Math.max(4, task.progress))}%"></em></div>
                    </div>
                  `
                )
                .join("")}
            </div>
          </div>
        `
        : "";

    const errorCard = appState.error
      ? `<div class="error-card">${icon("alertCircle", 17)}<span><strong>${escHtml(appState.error)}</strong></span></div>`
      : "";

    return `
      <aside class="converter-panel">
        <div class="control-card">
          <div class="section-eyebrow">转换类型</div>
          <div class="converter-category-grid">${categoryBtns}</div>
        </div>

        <div class="control-card">
          <div class="section-eyebrow">目标格式</div>
          <div class="converter-preset-list">${presetBtns}</div>
        </div>

        ${taskCard}
        ${errorCard}

        <button id="startConversionBtn" class="generate-button" type="button" data-action="start-conversion" ${runningCount >= 1 ? "disabled" : ""}>
          ${runningCount >= 1 ? icon("loader2", 19, "spin") : icon("fileDown", 19)}
          ${runningCount >= 1 ? "正在转换" : "开始转换"}
        </button>
      </aside>
    `;
  }

  function renderHistoryStrip() {
    if (appState.workspace === "converter") {
      const rows =
        appState.conversionHistory.length === 0
          ? `<div class="history-empty">暂无转换历史，转换成功后会自动保存记录</div>`
          : appState.conversionHistory
              .map(
                (item) => `
                  <div class="history-item conversion-history-item">
                    <button class="history-main" type="button" data-action="open-conv-history-folder" data-path="${escHtml(item.outputPaths[0] || "")}">
                      <div class="history-thumb file-thumb">${icon("files", 20)}</div>
                      <span>
                        <strong>${escHtml(item.presetLabel)}</strong>
                        <small>${conversionCategoryLabel(item.category)} · ${escHtml(formatInputNames(item.inputNames))} · ${formatDate(item.createdAt)}</small>
                      </span>
                    </button>
                    <div class="history-actions">
                      <button class="history-download" type="button" data-action="open-conv-history-folder" data-path="${escHtml(item.outputPaths[0] || "")}" title="打开文件夹">
                        ${icon("folderOpen", 15)}
                        打开文件夹
                      </button>
                      <button class="history-delete" type="button" data-action="delete-conv-history" data-id="${item.id}" title="删除记录">
                        ${icon("trash2", 15)}
                        删除
                      </button>
                    </div>
                  </div>
                `
              )
              .join("");

      return `
        <section class="history-strip">
          <div class="history-head">
            <div>
              <div class="section-eyebrow">历史</div>
              <h2>最近转换</h2>
            </div>
            <button type="button" data-action="clear-conv-history" ${appState.conversionHistory.length === 0 ? "disabled" : ""}>
              ${icon("trash2", 15)}
              清空
            </button>
          </div>
          <div class="history-list">${rows}</div>
        </section>
      `;
    }

    const currentResult = appState.pages[appState.mode].currentResult;
    const rows =
      appState.history.length === 0
        ? `<div class="history-empty">暂无历史，生成成功后会自动保存到本地</div>`
        : appState.history
            .map(
              (item) => `
                <div class="history-item${currentResult && currentResult.id === item.id ? " active" : ""}">
                  <button class="history-main" type="button" data-action="select-history" data-id="${item.id}">
                    <div class="history-thumb">
                      ${item.previewDataUrl ? `<img src="${item.previewDataUrl}" alt="${escHtml(item.modeLabel)}">` : icon("image", 18)}
                    </div>
                    <span>
                      <strong>${escHtml(item.modeLabel)}</strong>
                      <small>${escHtml(item.ratio)} · ${item.resolution.toUpperCase()} · ${formatDate(item.createdAt)}</small>
                    </span>
                  </button>
                  <div class="history-actions">
                    <button class="history-download" type="button" data-action="download-history" data-id="${item.id}" title="下载图片">
                      ${icon("download", 15)}
                      下载
                    </button>
                    <button class="history-delete" type="button" data-action="delete-history" data-id="${item.id}" title="删除记录">
                      ${icon("trash2", 15)}
                      删除
                    </button>
                  </div>
                </div>
              `
            )
            .join("");

    return `
      <section class="history-strip">
        <div class="history-head">
          <div>
            <div class="section-eyebrow">历史</div>
            <h2>最近生成</h2>
          </div>
          <button id="clearHistoryBtn" type="button" data-action="clear-history" ${appState.history.length === 0 ? "disabled" : ""}>
            ${icon("trash2", 15)}
            清空
          </button>
        </div>
        <div class="history-list">${rows}</div>
      </section>
    `;
  }

  function renderModals() {
    let html = "";

    // 1. Log Modal
    if (appState.logOpen) {
      const visibleLogs = appState.logs.filter((item) => item.status === "success" || item.status === "error");
      const logRows =
        visibleLogs.length === 0
          ? `<div class="log-empty">暂无日志，开始生成后会自动记录。</div>`
          : visibleLogs
              .map(
                (item) => `
                  <div class="log-row">
                    <span>${formatLogDate(item.createdAt)}</span>
                    <span class="log-status ${item.status}">${logStatusLabel(item.status)}</span>
                    <span>${escHtml(displayLogMessage(item))}</span>
                    <span>
                      ${
                        item.previewDataUrl
                          ? `<button class="log-thumb" type="button" data-action="open-log-image" data-id="${item.id}" title="点击放大查看">
                               <img src="${item.previewDataUrl}" alt="${escHtml(item.imageLabel || "关联图片")}">
                             </button>`
                          : `<em class="log-no-image">暂无</em>`
                      }
                    </span>
                  </div>
                `
              )
              .join("");

      html += `
        <div class="modal-backdrop" role="presentation" data-action="close-logs-backdrop">
          <div class="log-modal" role="dialog" aria-modal="true" aria-label="运行日志">
            <div class="modal-title">
              <div>
                <h2>运行日志</h2>
                <p>用于排查生成失败、网络异常和任务进度</p>
              </div>
              <div class="log-modal-actions">
                <button id="copyLogsBtn" type="button" data-action="copy-logs">复制日志</button>
                <button id="openLogFileBtn" type="button" data-action="open-log-file">打开日志文件</button>
                <button id="closeLogsBtn" type="button" data-action="close-logs">关闭</button>
              </div>
            </div>
            <div class="log-table">
              <div class="log-row log-head">
                <span>时间</span>
                <span>状态</span>
                <span>内容</span>
                <span>图片</span>
              </div>
              ${logRows}
            </div>
          </div>
        </div>
      `;
    }

    // 2. Settings Modal
    if (appState.settingsOpen) {
      const draft = appState.draftSettings || appState.settings;
      const domainOpts = DOMAIN_OPTIONS.map(
        (d) => `<option value="${escHtml(d.value)}" ${draft.baseUrl === d.value ? "selected" : ""}>${escHtml(d.label)} - ${escHtml(d.value)}</option>`
      ).join("");

      const testResultClass =
        appState.connectionTest.status === "ok"
          ? "settings-test-result ok"
          : appState.connectionTest.status === "fail"
            ? "settings-test-result fail"
            : "settings-test-result";

      html += `
        <div class="modal-backdrop" role="presentation" data-action="close-settings-backdrop">
          <div class="settings-modal" role="dialog" aria-modal="true" aria-label="设置">
            <div class="modal-title">
              <div>
                <div class="section-eyebrow">设置</div>
                <h2>API 配置</h2>
              </div>
              <button class="icon-button" type="button" data-action="close-settings" aria-label="关闭设置">×</button>
            </div>

            <label class="field">
              <span>API Key（演示占位，不上传外网）</span>
              <div class="key-input">
                ${icon("keyRound", 17)}
                <input id="settingsApiKeyInput" type="password" value="${escHtml(draft.apiKey)}" placeholder="demo-key-••••••••">
              </div>
            </label>

            <label class="field">
              <span>API 域名</span>
              <select id="settingsBaseUrlSelect">${domainOpts}</select>
            </label>

            <div class="field">
              <span>连通性检测</span>
              <div class="settings-test-row">
                <button id="testConnectionBtn" class="settings-test-btn" type="button" data-action="test-connection" ${appState.connectionTest.status === "testing" ? "disabled" : ""}>
                  ${appState.connectionTest.status === "testing" ? icon("loader2", 15, "spin") : icon("wifi", 15)}
                  ${appState.connectionTest.status === "testing" ? "测试中..." : "测试模拟连接"}
                </button>
                <span id="connectionTestMsg" class="${testResultClass}">
                  ${escHtml(appState.connectionTest.message || "点击测试模拟网关响应延迟与密钥状态")}
                </span>
              </div>
            </div>

            <div class="field">
              <span>保存位置</span>
              <div class="path-picker">
                <p id="settingsOutputDirText">${escHtml(draft.outputDir || appState.settings.outputDir)}</p>
                <button id="chooseOutputDirBtn" type="button" data-action="choose-output-dir">
                  ${icon("folderOpen", 16)}
                  选择文件夹
                </button>
              </div>
              <small class="field-hint">修改后新生成的图片会保存到这里，旧图片不会移动。</small>
            </div>

            <div class="modal-actions">
              <button id="cancelSettingsBtn" type="button" data-action="close-settings">取消</button>
              <button id="saveSettingsBtn" class="primary" type="button" data-action="save-settings">保存设置</button>
            </div>
          </div>
        </div>
      `;
    }

    // 3. Result Lightbox (with Single / Before-After Compare)
    const currentResult = appState.pages[appState.mode] && appState.pages[appState.mode].currentResult;
    if (appState.viewerOpen && currentResult && currentResult.previewDataUrl) {
      const canCompare = Boolean(currentResult.sourceBeforeUrl);
      const isCompare = canCompare && appState.viewerMode === "compare";

      const stageHtml = isCompare
        ? `
          <div class="compare-stage">
            <img class="compare-after" src="${currentResult.previewDataUrl}" alt="生成后结果">
            <div class="compare-before-wrap" style="clip-path: inset(0 ${100 - appState.compareSplit}% 0 0);">
              <img class="compare-before" src="${currentResult.sourceBeforeUrl}" alt="生成前原图">
            </div>
            <div class="compare-divider" style="left:${appState.compareSplit}%;">
              <div class="compare-knob">↔</div>
            </div>
            <span class="compare-badge before">原图参考</span>
            <span class="compare-badge after">生成结果</span>
            <input id="compareSliderInput" class="compare-range" type="range" min="5" max="95" value="${appState.compareSplit}" aria-label="拖动对比生成前后">
          </div>
        `
        : `<img src="${currentResult.previewDataUrl}" alt="放大查看生成结果">`;

      html += `
        <div class="image-viewer-backdrop" role="presentation" data-action="close-viewer-backdrop">
          <div class="image-viewer" role="dialog" aria-modal="true" aria-label="放大查看结果图">
            <div class="image-viewer-header">
              <div>
                <strong>${escHtml(currentResult.modeLabel)}</strong>
                <span>${escHtml(currentResult.ratio)} · ${currentResult.resolution.toUpperCase()} · ${currentResult.quality === "high" ? "高级" : "均衡"}</span>
              </div>
              <div class="image-viewer-header-actions">
                ${
                  canCompare
                    ? `<div class="viewer-mode-switch" role="group" aria-label="预览模式">
                         <button id="viewerSingleBtn" class="${!isCompare ? "active" : ""}" type="button" data-action="set-viewer-mode" data-mode="single">单图预览</button>
                         <button id="viewerCompareBtn" class="${isCompare ? "active" : ""}" type="button" data-action="set-viewer-mode" data-mode="compare">${icon("columns2", 14)} 前后对比</button>
                       </div>`
                    : ""
                }
                <button id="viewerDownloadBtn" type="button" data-action="download-viewer-result" title="下载图片">
                  ${icon("download", 18)}
                  下载
                </button>
                <button id="closeViewerBtn" type="button" data-action="close-viewer" title="关闭">
                  ${icon("x", 20)}
                </button>
              </div>
            </div>
            <div class="image-viewer-stage">${stageHtml}</div>
            <div class="image-viewer-footer">
              <span>${isCompare ? "左右拖动中间滑块对比生成前后效果" : "按原比例显示，不裁剪、不拉伸、不加黑边"}</span>
              <button type="button" data-action="open-result-folder">
                ${icon("folderOpen", 16)}
                打开文件夹
              </button>
            </div>
          </div>
        </div>
      `;
    }

    // 4. Log Image Viewer Lightbox
    if (appState.logImageViewer && appState.logImageViewer.previewDataUrl) {
      const logItem = appState.logImageViewer;
      html += `
        <div class="image-viewer-backdrop" role="presentation" data-action="close-log-image-backdrop">
          <div class="image-viewer" role="dialog" aria-modal="true" aria-label="放大查看日志图片">
            <div class="image-viewer-header">
              <div>
                <strong>${escHtml(logItem.imageLabel || "关联图片")}</strong>
                <span>${formatLogDate(logItem.createdAt)}</span>
              </div>
              <div class="image-viewer-header-actions">
                <button type="button" data-action="download-log-image" title="下载图片">
                  ${icon("download", 18)}
                  下载
                </button>
                <button type="button" data-action="close-log-image" title="关闭">
                  ${icon("x", 20)}
                </button>
              </div>
            </div>
            <div class="image-viewer-stage">
              <img src="${logItem.previewDataUrl}" alt="放大查看日志关联图片">
            </div>
            <div class="image-viewer-footer">
              <span>日志只保存文字记录，图片从本地结果文件临时预览。</span>
              <button type="button" data-action="open-log-image-folder">
                ${icon("folderOpen", 16)}
                打开文件夹
              </button>
            </div>
          </div>
        </div>
      `;
    }

    // 5. Preset Picker Modal
    if (appState.presetModal) {
      const target = appState.presetModal.target;
      const items = getSlotCategoryChoices(appState.mode, target, catalog);
      const cards = items
        .map(
          (item) => `
            <button class="preset-modal-card" type="button" data-action="pick-preset-image" data-target="${target}" data-path="${escHtml(item.path)}">
              <img src="${item.previewDataUrl}" alt="${escHtml(item.label)}">
              <strong>${escHtml(item.label)}</strong>
              <small>${escHtml(item.name)}</small>
            </button>
          `
        )
        .join("");

      html += `
        <div class="modal-backdrop" role="presentation" data-action="close-preset-modal-backdrop">
          <div class="preset-modal" role="dialog" aria-modal="true" aria-label="选择脱敏演示素材">
            <div class="modal-title">
              <div>
                <div class="section-eyebrow">脱敏示例素材库</div>
                <h2>为${target === "image1" ? "参考图 图1" : "人物/服装 图2"}选择素材</h2>
              </div>
              <button class="icon-button" type="button" data-action="close-preset-modal" aria-label="关闭">×</button>
            </div>
            <div class="preset-modal-grid">${cards}</div>
            <div class="modal-actions">
              <button type="button" data-action="upload-local-from-modal" data-target="${target}">
                ${icon("uploadCloud", 15)}
                改为从本地设备选图（纯内存预览）
              </button>
              <button class="primary" type="button" data-action="close-preset-modal">完成</button>
            </div>
          </div>
        </div>
      `;
    }

    return html;
  }

  function render() {
    const isConverter = appState.workspace === "converter";
    rootEl.innerHTML = `
      <div class="app-shell">
        ${renderTopbar()}
        <main class="workspace">
          ${renderSidebar()}
          ${isConverter ? renderConverterWorkspace() + renderConverterPanel() : renderImageWorkspace() + renderControlPanel()}
        </main>
        ${renderHistoryStrip()}
        ${renderModals()}
      </div>
    `;
    bindDynamicInputs();
  }

  function bindDynamicInputs() {
    const promptEl = document.getElementById("promptTextarea");
    if (promptEl) {
      promptEl.addEventListener("input", (e) => {
        appState.pages[appState.mode].text = e.target.value;
      });
    }

    const enhanceEl = document.getElementById("enhancePromptInput");
    if (enhanceEl) {
      enhanceEl.addEventListener("change", (e) => {
        appState.pages[appState.mode].enhancePrompt = Boolean(e.target.checked);
        const label = enhanceEl.closest(".enhance-toggle");
        if (label) label.classList.toggle("active", appState.pages[appState.mode].enhancePrompt);
      });
    }

    const apiKeyEl = document.getElementById("settingsApiKeyInput");
    if (apiKeyEl && appState.draftSettings) {
      apiKeyEl.addEventListener("input", (e) => {
        appState.draftSettings.apiKey = e.target.value;
      });
    }

    const baseUrlEl = document.getElementById("settingsBaseUrlSelect");
    if (baseUrlEl && appState.draftSettings) {
      baseUrlEl.addEventListener("change", (e) => {
        appState.draftSettings.baseUrl = e.target.value;
      });
    }

    const compareSlider = document.getElementById("compareSliderInput");
    if (compareSlider) {
      compareSlider.addEventListener("input", (e) => {
        const val = Number(e.target.value);
        appState.compareSplit = val;
        const wrap = rootEl.querySelector(".compare-before-wrap");
        const divider = rootEl.querySelector(".compare-divider");
        if (wrap) wrap.style.clipPath = `inset(0 ${100 - val}% 0 0)`;
        if (divider) divider.style.left = `${val}%`;
      });
    }

    // Drag-and-drop for upload boxes
    rootEl.querySelectorAll("[data-drop-target]").forEach((box) => {
      box.addEventListener("dragover", (e) => {
        e.preventDefault();
        box.classList.add("is-dragging");
      });
      box.addEventListener("dragleave", () => box.classList.remove("is-dragging"));
      box.addEventListener("drop", async (e) => {
        e.preventDefault();
        box.classList.remove("is-dragging");
        const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
        if (!file) return;
        const target = box.getAttribute("data-drop-target");
        try {
          appState.error = "";
          const selected = await readLocalImageFile(file);
          appState.pages[appState.mode][target] = selected;
          showToast(`已拖入本地图片：${selected.name}`, "success");
          render();
        } catch (err) {
          appState.error = err.message || "拖入图片失败";
          render();
        }
      });
    });

    const convDrop = document.getElementById("converterDropzone");
    if (convDrop) {
      convDrop.addEventListener("dragover", (e) => {
        e.preventDefault();
        convDrop.classList.add("is-dragging");
      });
      convDrop.addEventListener("dragleave", () => convDrop.classList.remove("is-dragging"));
      convDrop.addEventListener("drop", (e) => {
        e.preventDefault();
        convDrop.classList.remove("is-dragging");
        const files = Array.from((e.dataTransfer && e.dataTransfer.files) || []);
        if (files.length === 0) return;
        const nextFiles = files.map((file) => {
          const ext = file.name.includes(".") ? file.name.split(".").pop().toLowerCase() : "";
          return { path: `本地拖入/${file.name}`, name: file.name, size: file.size || 1024 * 1024, extension: ext };
        });
        mergeConversionFiles(nextFiles);
        showToast(`已拖入 ${nextFiles.length} 个待转换文件`, "success");
        render();
      });
    }
  }

  rootEl.addEventListener("dblclick", (e) => {
    const target = e.target.closest("[data-action='open-viewer-dbl']");
    if (target) {
      appState.viewerOpen = true;
      appState.viewerMode = "single";
      render();
    }
  });

  rootEl.addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-action]");
    if (!btn) return;
    const action = btn.getAttribute("data-action");

    // Backdrop clicks should only trigger when clicking the backdrop itself
    if (
      (action === "close-logs-backdrop" ||
        action === "close-settings-backdrop" ||
        action === "close-viewer-backdrop" ||
        action === "close-log-image-backdrop" ||
        action === "close-preset-modal-backdrop") &&
      e.target !== btn
    ) {
      return;
    }

    switch (action) {
      case "select-mode": {
        const nextMode = btn.getAttribute("data-mode");
        appState.workspace = nextMode;
        appState.mode = nextMode;
        appState.error = "";
        render();
        break;
      }
      case "select-converter": {
        appState.workspace = "converter";
        appState.error = "";
        render();
        break;
      }
      case "set-theme": {
        const nextTheme = btn.getAttribute("data-theme");
        appState.settings = await window.aiTool.saveSettings({ theme: nextTheme });
        appState.draftSettings = { ...appState.settings };
        applyTheme(nextTheme);
        render();
        break;
      }
      case "open-settings": {
        appState.draftSettings = { ...appState.settings };
        appState.connectionTest = { status: "idle", message: "" };
        appState.settingsOpen = true;
        render();
        break;
      }
      case "close-settings":
      case "close-settings-backdrop": {
        appState.settingsOpen = false;
        render();
        break;
      }
      case "choose-output-dir": {
        const nextDir = await window.aiTool.selectOutputDir();
        if (nextDir && appState.draftSettings) {
          appState.draftSettings.outputDir = nextDir;
          render();
        }
        break;
      }
      case "test-connection": {
        appState.connectionTest = { status: "testing", message: "正在测试演示网关..." };
        render();
        const res = await window.aiTool.testConnection(appState.draftSettings || appState.settings);
        appState.connectionTest = { status: res.ok ? "ok" : "fail", message: res.message };
        showToast(res.message, res.ok ? "success" : "warning");
        render();
        break;
      }
      case "save-settings": {
        const d = appState.draftSettings || appState.settings;
        appState.settings = await window.aiTool.saveSettings({
          apiKey: (d.apiKey || "").trim(),
          baseUrl: (d.baseUrl || "").trim(),
          theme: d.theme || appState.settings.theme,
          outputDir: (d.outputDir || "").trim()
        });
        appState.draftSettings = { ...appState.settings };
        appState.settingsOpen = false;
        appState.error = "";
        showToast("设置已保存（仅保存在当前演示会话内存）", "success");
        render();
        break;
      }
      case "open-logs": {
        appState.logOpen = true;
        render();
        await loadLogs();
        break;
      }
      case "close-logs":
      case "close-logs-backdrop": {
        appState.logOpen = false;
        render();
        break;
      }
      case "copy-logs": {
        const visibleLogs = appState.logs.filter((i) => i.status === "success" || i.status === "error");
        const content =
          visibleLogs.map((i) => `${formatLogDate(i.createdAt)} ${logStatusLabel(i.status)} ${displayLogMessage(i)}`).join("\n") ||
          "暂无日志";
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(content);
          }
          showToast("已复制运行日志到剪贴板", "success");
        } catch (_err) {
          showToast("已模拟复制运行日志（演示环境）", "info");
        }
        break;
      }
      case "open-log-file": {
        await window.aiTool.openLogFile();
        break;
      }
      case "open-log-image": {
        const id = btn.getAttribute("data-id");
        const hit = appState.logs.find((i) => i.id === id);
        if (hit && hit.previewDataUrl) {
          appState.logImageViewer = hit;
          render();
        }
        break;
      }
      case "close-log-image":
      case "close-log-image-backdrop": {
        appState.logImageViewer = null;
        render();
        break;
      }
      case "download-log-image": {
        if (appState.logImageViewer && appState.logImageViewer.imagePath) {
          await window.aiTool.saveAs(appState.logImageViewer.imagePath);
        }
        break;
      }
      case "open-log-image-folder": {
        if (appState.logImageViewer) {
          await window.aiTool.openFolder(appState.logImageViewer.imagePath);
        }
        break;
      }
      case "upload-image": {
        const target = btn.getAttribute("data-target");
        appState.pendingUploadTarget = target;
        hiddenImageInput.click();
        break;
      }
      case "open-preset-modal": {
        const target = btn.getAttribute("data-target");
        appState.presetModal = { target };
        render();
        break;
      }
      case "close-preset-modal":
      case "close-preset-modal-backdrop": {
        appState.presetModal = null;
        render();
        break;
      }
      case "upload-local-from-modal": {
        const target = btn.getAttribute("data-target");
        appState.presetModal = null;
        appState.pendingUploadTarget = target;
        render();
        hiddenImageInput.click();
        break;
      }
      case "pick-preset-image": {
        const target = btn.getAttribute("data-target");
        const imgPath = btn.getAttribute("data-path");
        const found = await window.aiTool.imageFromPath(imgPath);
        appState.pages[appState.mode][target] = found;
        appState.presetModal = null;
        appState.error = "";
        showToast(`已填入示例素材：${found.name}`, "success");
        render();
        break;
      }
      case "remove-image": {
        const target = btn.getAttribute("data-target");
        appState.pages[appState.mode][target] = null;
        render();
        break;
      }
      case "apply-preset-pair": {
        const idx = Number(btn.getAttribute("data-index"));
        const pairs = getPresetPairsForMode(appState.mode, catalog);
        const pair = pairs[idx];
        if (pair) {
          appState.pages[appState.mode].image1 = { ...pair.img1 };
          if (pair.img2) appState.pages[appState.mode].image2 = { ...pair.img2 };
          if (pair.title) appState.pages[appState.mode].text = pair.title;
          appState.error = "";
          showToast(`已套用示例组合：${pair.label}`, "success");
          render();
        }
        break;
      }
      case "set-ratio": {
        appState.pages[appState.mode].ratio = btn.getAttribute("data-ratio");
        render();
        break;
      }
      case "set-resolution": {
        appState.pages[appState.mode].resolution = btn.getAttribute("data-resolution");
        render();
        break;
      }
      case "set-quality": {
        appState.pages[appState.mode].quality = btn.getAttribute("data-quality");
        render();
        break;
      }
      case "start-generation": {
        await startGeneration();
        break;
      }
      case "retry-task": {
        const taskId = btn.getAttribute("data-id");
        const oldTask = appState.tasks.find((t) => t.id === taskId);
        if (oldTask && oldTask.status === "failed" && activeTaskCount() < 3) {
          const newId = makeClientTaskId();
          const req = { ...oldTask.request, clientTaskId: newId };
          appState.tasks = [
            { ...oldTask, id: newId, status: "running", progress: 5, message: "重新生成", request: req, error: undefined },
            ...appState.tasks.filter((t) => t.id !== taskId)
          ].slice(0, 12);
          render();
          void runGenerationTask(newId, req);
        }
        break;
      }
      case "remove-task": {
        const taskId = btn.getAttribute("data-id");
        appState.tasks = appState.tasks.filter((t) => t.id !== taskId);
        render();
        break;
      }
      case "open-viewer": {
        if (appState.pages[appState.mode].currentResult) {
          appState.viewerOpen = true;
          appState.viewerMode = "single";
          appState.compareSplit = 50;
          render();
        }
        break;
      }
      case "set-viewer-mode": {
        appState.viewerMode = btn.getAttribute("data-mode") === "compare" ? "compare" : "single";
        render();
        break;
      }
      case "close-viewer":
      case "close-viewer-backdrop": {
        appState.viewerOpen = false;
        render();
        break;
      }
      case "download-viewer-result": {
        const cur = appState.pages[appState.mode].currentResult;
        if (cur) await window.aiTool.saveAs(cur.savedPath);
        break;
      }
      case "open-result-folder": {
        const cur = appState.pages[appState.mode] && appState.pages[appState.mode].currentResult;
        await window.aiTool.openFolder(cur ? cur.savedPath : undefined);
        break;
      }
      case "clear-preview": {
        appState.pages[appState.mode].currentResult = null;
        appState.viewerOpen = false;
        render();
        break;
      }
      case "select-history": {
        const id = btn.getAttribute("data-id");
        const hit = appState.history.find((i) => i.id === id);
        if (hit) {
          appState.pages[hit.mode].currentResult = hit;
          appState.workspace = hit.mode;
          appState.mode = hit.mode;
          appState.error = "";
          render();
        }
        break;
      }
      case "download-history": {
        const id = btn.getAttribute("data-id");
        const hit = appState.history.find((i) => i.id === id);
        if (hit) await window.aiTool.saveAs(hit.savedPath);
        break;
      }
      case "delete-history": {
        const id = btn.getAttribute("data-id");
        appState.history = await window.aiTool.deleteHistoryItem(id);
        MODES.forEach((m) => {
          if (appState.pages[m.id].currentResult && appState.pages[m.id].currentResult.id === id) {
            appState.pages[m.id].currentResult = null;
          }
        });
        render();
        break;
      }
      case "clear-history": {
        appState.history = await window.aiTool.clearHistory();
        MODES.forEach((m) => {
          appState.pages[m.id].currentResult = null;
        });
        showToast("已清空生成历史记录", "info");
        render();
        break;
      }
      case "choose-conv-files": {
        hiddenConvInput.click();
        break;
      }
      case "add-sample-conv": {
        const idx = Number(btn.getAttribute("data-index"));
        const sample = window.aiTool.getSampleConversionFiles()[idx];
        if (sample) {
          mergeConversionFiles([sample]);
          appState.error = "";
          showToast(`已加入演示文件：${sample.name}`, "success");
          render();
        }
        break;
      }
      case "remove-conv-file": {
        const p = btn.getAttribute("data-path");
        appState.conversionFiles = appState.conversionFiles.filter((f) => f.path !== p);
        render();
        break;
      }
      case "clear-conv-files": {
        appState.conversionFiles = [];
        render();
        break;
      }
      case "set-conv-category": {
        const cat = btn.getAttribute("data-category");
        appState.conversionCategory = cat;
        const firstPreset = appState.conversionPresets.find((p) => p.category === cat);
        if (firstPreset) appState.conversionPresetId = firstPreset.id;
        appState.error = "";
        render();
        break;
      }
      case "set-conv-preset": {
        appState.conversionPresetId = btn.getAttribute("data-preset");
        appState.error = "";
        render();
        break;
      }
      case "start-conversion": {
        await startConversion();
        break;
      }
      case "open-conv-history-folder": {
        const p = btn.getAttribute("data-path");
        await window.aiTool.openFolder(p || undefined);
        break;
      }
      case "delete-conv-history": {
        const id = btn.getAttribute("data-id");
        appState.conversionHistory = await window.aiTool.deleteConversionHistoryItem(id);
        render();
        break;
      }
      case "clear-conv-history": {
        appState.conversionHistory = await window.aiTool.clearConversionHistory();
        showToast("已清空转换历史记录", "info");
        render();
        break;
      }
      case "reset-demo": {
        const fresh = window.aiTool.resetDemo();
        appState.settings = fresh.settings;
        appState.draftSettings = { ...fresh.settings };
        appState.history = fresh.history;
        appState.conversionHistory = fresh.conversionHistory;
        appState.logs = fresh.logs;
        appState.workspace = "clothing";
        appState.mode = "clothing";
        appState.pages = createInitialPages(catalog);
        fresh.history.forEach((item) => {
          if (appState.pages[item.mode] && !appState.pages[item.mode].currentResult) {
            appState.pages[item.mode].currentResult = item;
          }
        });
        appState.tasks = [];
        appState.conversionFiles = [window.aiTool.getSampleConversionFiles()[0]];
        appState.conversionCategory = "video";
        appState.conversionPresetId = "To Mp4";
        appState.conversionTasks = [];
        appState.error = "";
        appState.settingsOpen = false;
        appState.logOpen = false;
        appState.viewerOpen = false;
        appState.logImageViewer = null;
        appState.presetModal = null;
        applyTheme(fresh.settings.theme);
        showToast("已重置全部演示数据与参数", "success");
        render();
        break;
      }
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (appState.logImageViewer) {
        appState.logImageViewer = null;
        render();
      } else if (appState.viewerOpen) {
        appState.viewerOpen = false;
        render();
      } else if (appState.presetModal) {
        appState.presetModal = null;
        render();
      } else if (appState.settingsOpen) {
        appState.settingsOpen = false;
        render();
      } else if (appState.logOpen) {
        appState.logOpen = false;
        render();
      }
    }
  });

  void hydrate();
})();
