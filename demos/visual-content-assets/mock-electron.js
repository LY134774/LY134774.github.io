(function () {
  const CATALOG = window.VC_STUDIO.buildPresetCatalog();

  const CONVERSION_PRESETS = [
    { id: "To Png", label: "转 PNG", category: "image", description: "图片转 PNG", outputType: "png" },
    { id: "To Jpg", label: "转 JPG", category: "image", description: "图片转 JPG", outputType: "jpg" },
    { id: "To Webp", label: "转 WEBP", category: "image", description: "图片转 WEBP，通常体积更小", outputType: "webp" },
    { id: "To Avif", label: "转 AVIF", category: "image", description: "图片转 AVIF，适合压缩体积", outputType: "avif" },
    { id: "To Ico", label: "转 ICO", category: "image", description: "图片转图标文件", outputType: "ico" },
    { id: "To Mp4", label: "转 MP4", category: "video", description: "视频转 MP4", outputType: "mp4" },
    { id: "To Mp4 (low quality)", label: "MP4 小体积", category: "video", description: "视频压缩为更小体积 MP4", outputType: "mp4" },
    { id: "To Mkv", label: "转 MKV", category: "video", description: "视频转 MKV", outputType: "mkv" },
    { id: "To Webm", label: "转 WEBM", category: "video", description: "视频转 WEBM", outputType: "webm" },
    { id: "To Avi", label: "转 AVI", category: "video", description: "视频转 AVI", outputType: "avi" },
    { id: "To Mp3", label: "提取/转 MP3", category: "audio", description: "视频提取音频，或音频转 MP3", outputType: "mp3" },
    { id: "To Wav", label: "转 WAV", category: "audio", description: "音频转 WAV", outputType: "wav" },
    { id: "To Aac", label: "转 AAC", category: "audio", description: "音频转 AAC", outputType: "aac" },
    { id: "To Ogg", label: "转 OGG", category: "audio", description: "音频转 OGG", outputType: "ogg" },
    { id: "To Flac", label: "转 FLAC", category: "audio", description: "音频转 FLAC", outputType: "flac" }
  ];

  const DEMO_OUTPUT_DIRS = [
    "演示目录 / AI换脸换装工作台 / outputs",
    "演示目录 / 视觉成片归档 / 2026-studio",
    "演示目录 / 桌面导出 / visual-workbench"
  ];

  const SAMPLE_CONVERSION_FILES = [
    { path: "演示素材/视频/口播样片_竖屏.mov", name: "口播样片_竖屏.mov", size: 18.4 * 1024 * 1024, extension: "mov" },
    { path: "演示素材/视频/产品展示_横屏.mkv", name: "产品展示_横屏.mkv", size: 24.6 * 1024 * 1024, extension: "mkv" },
    { path: "演示素材/图片/棚拍成片_高清.png", name: "棚拍成片_高清.png", size: 3.2 * 1024 * 1024, extension: "png" },
    { path: "演示素材/图片/穿搭海报_样图.jpg", name: "穿搭海报_样图.jpg", size: 2.1 * 1024 * 1024, extension: "jpg" },
    { path: "演示素材/音频/配音干声_旁白.wav", name: "配音干声_旁白.wav", size: 6.8 * 1024 * 1024, extension: "wav" }
  ];

  const MODE_LABELS = {
    clothing: "换服装",
    background: "换背景",
    face: "换脸",
    person: "换人物",
    replicate: "复刻图片",
    cover: "复刻封面图"
  };

  let state = null;
  let dirPickIndex = 0;
  const genListeners = new Set();
  const convListeners = new Set();
  const imageRegistry = new Map();

  function registerCatalogImages() {
    imageRegistry.clear();
    CATALOG.all.forEach((item) => {
      imageRegistry.set(item.path, {
        path: item.path,
        name: item.name,
        size: item.size,
        type: item.type,
        previewDataUrl: item.previewDataUrl
      });
    });
  }

  function makeInitialState() {
    registerCatalogImages();
    const now = Date.now();
    const outfit1 = CATALOG.outfits[0];
    const persona1 = CATALOG.personas[0];
    const persona2 = CATALOG.personas[1];
    const bg2 = CATALOG.backgrounds[1];

    const clothingUrl = window.VC_STUDIO.composeGenerationResult(
      { mode: "clothing", image1Path: outfit1.path, image2Path: persona1.path, ratio: "9:16", resolution: "2k", quality: "high", text: "自然垂坠质感，棚拍柔光" },
      outfit1,
      persona1,
      CATALOG
    );
    const faceUrl = window.VC_STUDIO.composeGenerationResult(
      { mode: "face", image1Path: persona2.path, image2Path: persona1.path, ratio: "9:16", resolution: "1k", quality: "medium", text: "五官自然融合，保留原发型与光影" },
      persona2,
      persona1,
      CATALOG
    );
    const bgUrl = window.VC_STUDIO.composeGenerationResult(
      { mode: "background", image1Path: bg2.path, image2Path: persona1.path, ratio: "3:4", resolution: "2k", quality: "high", text: "夜景轮廓光与人物自然融合" },
      bg2,
      persona1,
      CATALOG
    );

    const h1Path = "演示目录/outputs/clothing_demo_01.svg";
    const h2Path = "演示目录/outputs/face_demo_02.svg";
    const h3Path = "演示目录/outputs/background_demo_03.svg";

    imageRegistry.set(h1Path, { path: h1Path, name: "clothing_demo_01.svg", size: 682 * 1024, type: "image/svg+xml", previewDataUrl: clothingUrl });
    imageRegistry.set(h2Path, { path: h2Path, name: "face_demo_02.svg", size: 614 * 1024, type: "image/svg+xml", previewDataUrl: faceUrl });
    imageRegistry.set(h3Path, { path: h3Path, name: "background_demo_03.svg", size: 705 * 1024, type: "image/svg+xml", previewDataUrl: bgUrl });

    const history = [
      {
        id: "hist-demo-1",
        mode: "clothing",
        modeLabel: "换服装",
        savedPath: h1Path,
        previewUrl: clothingUrl,
        previewDataUrl: clothingUrl,
        sourceBeforeUrl: persona1.previewDataUrl,
        ratio: "9:16",
        resolution: "2k",
        quality: "high",
        prompt: "自然垂坠质感，棚拍柔光",
        createdAt: new Date(now - 1000 * 60 * 14).toISOString()
      },
      {
        id: "hist-demo-2",
        mode: "face",
        modeLabel: "换脸",
        savedPath: h2Path,
        previewUrl: faceUrl,
        previewDataUrl: faceUrl,
        sourceBeforeUrl: persona1.previewDataUrl,
        ratio: "9:16",
        resolution: "1k",
        quality: "medium",
        prompt: "五官自然融合，保留原发型与光影",
        createdAt: new Date(now - 1000 * 60 * 42).toISOString()
      },
      {
        id: "hist-demo-3",
        mode: "background",
        modeLabel: "换背景",
        savedPath: h3Path,
        previewUrl: bgUrl,
        previewDataUrl: bgUrl,
        sourceBeforeUrl: persona1.previewDataUrl,
        ratio: "3:4",
        resolution: "2k",
        quality: "high",
        prompt: "夜景轮廓光与人物自然融合",
        createdAt: new Date(now - 1000 * 60 * 88).toISOString()
      }
    ];

    const conversionHistory = [
      {
        id: "conv-demo-1",
        presetId: "To Mp4",
        presetLabel: "转 MP4",
        category: "video",
        inputNames: ["口播样片_竖屏.mov"],
        outputPaths: ["演示目录/outputs/口播样片_竖屏.mp4"],
        createdAt: new Date(now - 1000 * 60 * 28).toISOString()
      },
      {
        id: "conv-demo-2",
        presetId: "To Webp",
        presetLabel: "转 WEBP",
        category: "image",
        inputNames: ["棚拍成片_高清.png"],
        outputPaths: ["演示目录/outputs/棚拍成片_高清.webp"],
        createdAt: new Date(now - 1000 * 60 * 65).toISOString()
      }
    ];

    const logs = [
      {
        id: "log-demo-1",
        createdAt: new Date(now - 1000 * 60 * 14).toISOString(),
        status: "success",
        message: "换服装生成完成（9:16 · 2K · 高级）",
        imagePath: h1Path,
        imageLabel: "换服装 · 米白羊绒大衣 -> 林舒"
      },
      {
        id: "log-demo-2",
        createdAt: new Date(now - 1000 * 60 * 42).toISOString(),
        status: "success",
        message: "换脸生成完成（9:16 · 1K · 均衡）",
        imagePath: h2Path,
        imageLabel: "换脸 · 陈曦 -> 林舒"
      },
      {
        id: "log-demo-3",
        createdAt: new Date(now - 1000 * 60 * 88).toISOString(),
        status: "success",
        message: "换背景生成完成（3:4 · 2K · 高级）",
        imagePath: h3Path,
        imageLabel: "换背景 · 都市摩登夜景"
      }
    ];

    return {
      settings: {
        apiKey: "demo-key-••••••••",
        baseUrl: "https://demo-gateway-a.local/v1",
        theme: "light",
        outputDir: DEMO_OUTPUT_DIRS[0]
      },
      history,
      conversionHistory,
      logs
    };
  }

  function ensureState() {
    if (!state) state = makeInitialState();
    return state;
  }

  function emitGenProgress(payload) {
    genListeners.forEach((cb) => {
      try {
        cb(payload);
      } catch (_err) {
        // ignore listener errors
      }
    });
  }

  function emitConvProgress(payload) {
    convListeners.forEach((cb) => {
      try {
        cb(payload);
      } catch (_err) {
        // ignore listener errors
      }
    });
  }

  function wait(ms) {
    return new Promise((resolve) => window.setTimeout(resolve, ms));
  }

  function triggerDownload(dataUrl, filename) {
    try {
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = filename || "visual-content-result.svg";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch (_err) {
      // fallback silently in headless environments
    }
  }

  function notifyDemo(message, type) {
    window.dispatchEvent(new CustomEvent("vc-demo-toast", { detail: { message, type: type || "info" } }));
  }

  const aiTool = {
    getCatalog() {
      return CATALOG;
    },

    getSampleConversionFiles() {
      return SAMPLE_CONVERSION_FILES.map((item) => ({ ...item }));
    },

    registerLocalImage(selectedImage) {
      imageRegistry.set(selectedImage.path, selectedImage);
      return selectedImage;
    },

    resetDemo() {
      dirPickIndex = 0;
      state = makeInitialState();
      return {
        settings: { ...state.settings },
        history: state.history.map((item) => ({ ...item })),
        conversionHistory: state.conversionHistory.map((item) => ({ ...item })),
        logs: state.logs.map((item) => ({ ...item }))
      };
    },

    async getSettings() {
      return { ...ensureState().settings };
    },

    async saveSettings(patch) {
      const s = ensureState();
      s.settings = {
        ...s.settings,
        ...patch
      };
      return { ...s.settings };
    },

    async testConnection(draft) {
      await wait(420);
      const key = (draft && draft.apiKey ? draft.apiKey : "").trim();
      const baseUrl = (draft && draft.baseUrl ? draft.baseUrl : "").trim();
      if (!key) {
        return { ok: false, latencyMs: 0, message: "连接未通过：请先填写演示 API Key（如 demo-key-••••••••）" };
      }
      const latencyMs = 118 + Math.floor(Math.random() * 68);
      return {
        ok: true,
        latencyMs,
        message: `模拟连接成功 · ${baseUrl || "演示网关"} · 延迟 ${latencyMs}ms · 鉴权正常`
      };
    },

    async getHistory() {
      return ensureState().history.map((item) => ({ ...item }));
    },

    async clearHistory() {
      ensureState().history = [];
      return [];
    },

    async deleteHistoryItem(id) {
      const s = ensureState();
      s.history = s.history.filter((item) => item.id !== id);
      return s.history.map((item) => ({ ...item }));
    },

    async getLogs() {
      const s = ensureState();
      return {
        filePath: `${s.settings.outputDir}/runtime-demo.log`,
        entries: s.logs.map((item) => ({ ...item }))
      };
    },

    async openLogFile() {
      const s = ensureState();
      const pathStr = `${s.settings.outputDir}/runtime-demo.log`;
      notifyDemo(`演示环境已模拟打开日志文件：${pathStr}`, "info");
      return pathStr;
    },

    async selectImage() {
      // Handled via real file input or preset modal in app.js
      return null;
    },

    async imageFromPath(filePath) {
      const found = imageRegistry.get(filePath);
      if (found) return { ...found };
      throw new Error("无法找到该演示素材。");
    },

    async imagePreview(filePath) {
      const found = imageRegistry.get(filePath);
      if (found) return { ...found };
      throw new Error("未找到本地预览图。");
    },

    async openFolder(filePath) {
      const s = ensureState();
      const target = filePath || s.settings.outputDir;
      notifyDemo(`演示环境已模拟定位输出目录：${target}`, "info");
    },

    async selectOutputDir() {
      dirPickIndex = (dirPickIndex + 1) % DEMO_OUTPUT_DIRS.length;
      const picked = DEMO_OUTPUT_DIRS[dirPickIndex];
      notifyDemo(`已切换演示输出目录：${picked}`, "success");
      return picked;
    },

    async saveAs(filePath) {
      const found = imageRegistry.get(filePath);
      const filename = (filePath || "ai-visual-result.svg").split(/[\\/]/).pop() || "ai-visual-result.svg";
      if (found && found.previewDataUrl) {
        triggerDownload(found.previewDataUrl, filename);
      }
      notifyDemo(`已模拟导出图片：${filename}`, "success");
      return `${ensureState().settings.outputDir}/${filename}`;
    },

    async startGeneration(request) {
      const s = ensureState();
      const taskId = request.clientTaskId || `task-${Date.now()}`;
      const steps = [
        { progress: 18, message: "正在校验参考图与姿态锚点..." },
        { progress: 46, message: "正在执行语义特征对齐与纹理融合..." },
        { progress: 78, message: `正在按 ${request.ratio} · ${request.resolution.toUpperCase()} 超分渲染...` },
        { progress: 94, message: "正在进行光影色彩一致性校正..." }
      ];

      for (const step of steps) {
        await wait(240);
        emitGenProgress({
          clientTaskId: taskId,
          status: "running",
          progress: step.progress,
          message: step.message
        });
      }

      await wait(200);
      const img1 = request.image1Path ? imageRegistry.get(request.image1Path) : null;
      const img2 = request.image2Path ? imageRegistry.get(request.image2Path) : null;
      const dataUrl = window.VC_STUDIO.composeGenerationResult(request, img1, img2, CATALOG);
      const modeLabel = MODE_LABELS[request.mode] || "AI 生成";
      const fileName = `${request.mode}_${Date.now().toString().slice(-6)}.svg`;
      const savedPath = `${s.settings.outputDir}/${fileName}`;

      imageRegistry.set(savedPath, {
        path: savedPath,
        name: fileName,
        size: 640 * 1024,
        type: "image/svg+xml",
        previewDataUrl: dataUrl
      });

      const beforeUrl =
        request.mode === "replicate" || request.mode === "cover"
          ? (img1 && img1.previewDataUrl) || ""
          : (img2 && img2.previewDataUrl) || (img1 && img1.previewDataUrl) || "";

      const item = {
        id: `hist-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
        mode: request.mode,
        modeLabel,
        savedPath,
        previewUrl: dataUrl,
        previewDataUrl: dataUrl,
        sourceBeforeUrl: beforeUrl,
        ratio: request.ratio,
        resolution: request.resolution,
        quality: request.quality,
        prompt: request.text || "",
        createdAt: new Date().toISOString()
      };

      s.history = [item, ...s.history].slice(0, 40);
      s.logs = [
        {
          id: `log-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
          createdAt: item.createdAt,
          status: "success",
          message: `${modeLabel}生成完成（${request.ratio} · ${request.resolution.toUpperCase()}）`,
          imagePath: savedPath,
          imageLabel: `${modeLabel} · ${request.ratio} · ${request.resolution.toUpperCase()}`
        },
        ...s.logs
      ].slice(0, 120);

      emitGenProgress({
        clientTaskId: taskId,
        status: "completed",
        progress: 100,
        message: "生成完成"
      });

      return item;
    },

    onGenerationProgress(callback) {
      genListeners.add(callback);
      return () => genListeners.delete(callback);
    },

    async getConversionPresets() {
      return CONVERSION_PRESETS.map((item) => ({ ...item }));
    },

    async getConversionHistory() {
      return ensureState().conversionHistory.map((item) => ({ ...item }));
    },

    async clearConversionHistory() {
      ensureState().conversionHistory = [];
      return [];
    },

    async deleteConversionHistoryItem(id) {
      const s = ensureState();
      s.conversionHistory = s.conversionHistory.filter((item) => item.id !== id);
      return s.conversionHistory.map((item) => ({ ...item }));
    },

    async selectConversionFiles() {
      return [];
    },

    async conversionFileInfo(filePath) {
      const name = filePath.split(/[\\/]/).pop() || filePath;
      const ext = name.includes(".") ? name.split(".").pop().toLowerCase() : "";
      return { path: filePath, name, size: 4.2 * 1024 * 1024, extension: ext };
    },

    async startConversion(request) {
      const s = ensureState();
      const preset = CONVERSION_PRESETS.find((item) => item.id === request.presetId);
      if (!preset) throw new Error("暂不支持这个转换格式。");
      const taskId = request.clientTaskId || `conv-${Date.now()}`;

      const steps = [
        { progress: 25, message: "正在解析音视频/图像流..." },
        { progress: 62, message: `正在模拟转码为 ${preset.outputType.toUpperCase()}...` },
        { progress: 92, message: "正在封装输出文件..." }
      ];

      for (const step of steps) {
        await wait(240);
        emitConvProgress({
          clientTaskId: taskId,
          status: "running",
          progress: step.progress,
          message: step.message
        });
      }

      await wait(160);
      const inputNames = request.filePaths.map((p) => p.split(/[\\/]/).pop() || p);
      const outputPaths = inputNames.map((name) => {
        const stem = name.replace(/\.[^.]+$/, "");
        return `${s.settings.outputDir}/${stem}.${preset.outputType}`;
      });

      const record = {
        id: `conv-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
        presetId: preset.id,
        presetLabel: preset.label,
        category: preset.category,
        inputNames,
        outputPaths,
        createdAt: new Date().toISOString()
      };

      s.conversionHistory = [record, ...s.conversionHistory].slice(0, 40);
      s.logs = [
        {
          id: `log-conv-${Date.now()}`,
          createdAt: record.createdAt,
          status: "success",
          message: `文件转换完成：${preset.label}（${inputNames.length} 个文件）`
        },
        ...s.logs
      ].slice(0, 120);

      emitConvProgress({
        clientTaskId: taskId,
        status: "completed",
        progress: 100,
        message: "转换完成"
      });

      notifyDemo(`转换完成：已生成 ${outputPaths.length} 个 ${preset.outputType.toUpperCase()} 文件`, "success");
      return record;
    },

    onConversionProgress(callback) {
      convListeners.add(callback);
      return () => convListeners.delete(callback);
    },

    getPathForFile(file) {
      return `本地上传/${file.name}`;
    }
  };

  window.aiTool = aiTool;
})();
