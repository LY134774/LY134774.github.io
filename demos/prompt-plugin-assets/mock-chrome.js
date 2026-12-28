(() => {
  "use strict";

  const ORIG_FETCH = window.fetch.bind(window);
  const STORAGE_PREFIX = "prompt_plugin_demo_v1:";
  const CHANNEL_NAME = "prompt_plugin_demo_sync_v1";
  const channel = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel(CHANNEL_NAME) : null;

  function escSvg(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function svgUrl(svg) {
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  }

  function makeIllustration({ title, sub, tag, c1, c2, accent, motif = "waves" }) {
    let shape = "";
    if (motif === "bottle") {
      shape = `
        <ellipse cx="320" cy="340" rx="110" ry="18" fill="#000" opacity="0.14"/>
        <rect x="255" y="132" width="130" height="196" rx="22" fill="#fff" fill-opacity="0.88" stroke="${accent}" stroke-width="3"/>
        <rect x="292" y="92" width="56" height="44" rx="8" fill="${accent}"/>
        <rect x="280" y="188" width="80" height="66" rx="8" fill="${c1}" fill-opacity="0.15"/>
        <text x="320" y="226" text-anchor="middle" fill="${c1}" font-family="system-ui, sans-serif" font-size="14" font-weight="800">ATELIER</text>`;
    } else if (motif === "portrait") {
      shape = `
        <circle cx="320" cy="195" r="118" fill="${accent}" opacity="0.22"/>
        <circle cx="320" cy="166" r="46" fill="#fff" opacity="0.88"/>
        <path d="M232 328 C242 252 276 228 320 228 C364 228 398 252 408 328 Z" fill="#fff" opacity="0.8"/>
        <circle cx="426" cy="112" r="28" fill="${accent}" opacity="0.45"/>`;
    } else if (motif === "forest") {
      shape = `
        <circle cx="468" cy="110" r="56" fill="${accent}" opacity="0.4"/>
        <path d="M0 320 L140 185 L260 278 L410 155 L560 285 L640 220 L640 400 L0 400 Z" fill="#fff" opacity="0.16"/>
        <path d="M0 360 Q180 285 360 340 T640 310 L640 400 L0 400 Z" fill="${accent}" opacity="0.35"/>`;
    } else if (motif === "code") {
      shape = `
        <rect x="76" y="108" width="488" height="224" rx="16" fill="#0f172a" fill-opacity="0.58" stroke="#fff" stroke-opacity="0.18"/>
        <circle cx="104" cy="134" r="6" fill="#f87171"/><circle cx="124" cy="134" r="6" fill="#facc15"/><circle cx="144" cy="134" r="6" fill="#4ade80"/>
        <rect x="104" y="164" width="210" height="12" rx="6" fill="${accent}" opacity="0.85"/>
        <rect x="104" y="192" width="340" height="10" rx="5" fill="#fff" opacity="0.38"/>
        <rect x="128" y="218" width="280" height="10" rx="5" fill="#fff" opacity="0.28"/>
        <rect x="128" y="244" width="240" height="10" rx="5" fill="${accent}" opacity="0.6"/>
        <rect x="104" y="272" width="180" height="10" rx="5" fill="#fff" opacity="0.32"/>`;
    } else {
      shape = `
        <circle cx="490" cy="116" r="112" fill="${accent}" opacity="0.28"/>
        <rect x="72" y="138" width="320" height="168" rx="20" fill="#fff" fill-opacity="0.14" stroke="#fff" stroke-opacity="0.24"/>
        <polygon points="212,196 212,248 256,222" fill="#fff" opacity="0.9"/>`;
    }
    return svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400" viewBox="0 0 640 400">
      <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${c1}"/><stop offset="100%" stop-color="${c2}"/></linearGradient></defs>
      <rect width="640" height="400" fill="url(#g)"/>
      ${shape}
      <rect x="34" y="28" width="96" height="28" rx="14" fill="rgba(255,255,255,0.2)"/>
      <text x="82" y="47" text-anchor="middle" fill="#fff" font-family="system-ui, sans-serif" font-size="12" font-weight="700">${escSvg(tag)}</text>
      <text x="34" y="346" fill="#fff" font-family="PingFang SC, Microsoft YaHei, sans-serif" font-size="24" font-weight="800">${escSvg(title)}</text>
      <text x="34" y="374" fill="rgba(255,255,255,0.82)" font-family="PingFang SC, Microsoft YaHei, sans-serif" font-size="13">${escSvg(sub)}</text>
    </svg>`);
  }

  const DEMO_ARTS = {
    cyber: makeIllustration({ title: "赛博霓虹都市人像", sub: "Cinematic Portrait · 8K 光影氛围", tag: "人物灵感", c1: "#0f172a", c2: "#3b0764", accent: "#38bdf8", motif: "portrait" }),
    perfume: makeIllustration({ title: "高级感琥珀香水棚拍", sub: "Studio Product · 极简玻璃倒影", tag: "产品图", c1: "#1e293b", c2: "#475569", accent: "#f6c84c", motif: "bottle" }),
    forest: makeIllustration({ title: "晨雾荧光森林场景", sub: "Fantasy Scene · 广角电影构图", tag: "场景参考", c1: "#064e3b", c2: "#0f766e", accent: "#6ee7b7", motif: "forest" }),
    video: makeIllustration({ title: "电影级 35mm 运镜分镜", sub: "Video Prompt · 慢推镜头光斑", tag: "视频分镜", c1: "#172554", c2: "#1d4ed8", accent: "#60a5fa", motif: "waves" }),
    copy: makeIllustration({ title: "高完播短视频钩子脚本", sub: "Copywriting · 痛点反差三段式", tag: "自媒体文案", c1: "#0e66ad", c2: "#1687df", accent: "#bae6fd", motif: "waves" }),
    code: makeIllustration({ title: "架构重构与代码审查模板", sub: "Code Review · 边界条件与性能核查", tag: "编程开发", c1: "#111827", c2: "#1e3a8a", accent: "#38bdf8", motif: "code" }),
  };

  function createSeedItems() {
    const t = Date.now();
    return [
      {
        id: "demo-item-1",
        title: "赛博朋克霓虹人像特写",
        prompt: "cyberpunk portrait of a young creative director in rain-soaked neon street, reflective cyan and magenta rim light, 85mm f/1.4 shallow depth of field, cinematic film grain, ultra detailed realistic skin texture",
        folder: "人物",
        tags: ["赛博朋克", "人像", "电影感"],
        imageUrl: DEMO_ARTS.cyber,
        sourceUrl: "演示收藏 · 视觉参考库",
        pinned: true,
        createdAt: t - 3600000,
        updatedAt: t - 3600000,
        usedAt: t - 600000
      },
      {
        id: "demo-item-2",
        title: "高级感香水商业棚拍图",
        prompt: "luxury minimalist glass perfume bottle placed on dark wet slate stone, warm golden studio rim lighting, subtle caustic water reflections, clean editorial negative space for typography, 8k commercial product photography",
        folder: "产品图",
        tags: ["电商", "棚拍", "高级感"],
        imageUrl: DEMO_ARTS.perfume,
        sourceUrl: "演示收藏 · 电商视觉指南",
        pinned: true,
        createdAt: t - 7200000,
        updatedAt: t - 7200000,
        usedAt: t - 1800000
      },
      {
        id: "demo-item-3",
        title: "晨雾荧光梦幻森林场景",
        prompt: "dreamy misty ancient forest at sunrise, bioluminescent ferns along a quiet stream, volumetric sunbeams piercing through tall pines, tranquil atmospheric depth, wide-angle concept art, Studio Ghibli meets photorealistic lighting",
        folder: "场景",
        tags: ["梦幻", "森林", "概念图"],
        imageUrl: DEMO_ARTS.forest,
        sourceUrl: "演示收藏 · 场景灵感库",
        pinned: false,
        createdAt: t - 14400000,
        updatedAt: t - 14400000,
        usedAt: 0
      },
      {
        id: "demo-item-4",
        title: "电影级产品动态运镜视频脚本",
        prompt: "Smooth 35mm anamorphic dolly-in shot, slow orbital camera movement around a matte titanium smartwatch resting on brushed stone, crisp specular highlight sweeping across the dial, 24fps cinematic motion blur, 5 seconds",
        folder: "视频",
        tags: ["图生视频", "运镜", "商业片"],
        imageUrl: DEMO_ARTS.video,
        sourceUrl: "演示收藏 · 视频分镜库",
        pinned: false,
        createdAt: t - 28800000,
        updatedAt: t - 28800000,
        usedAt: 0
      },
      {
        id: "demo-item-5",
        title: "高完播知识口播三段式文案框架",
        prompt: "你是一位资深短视频内容策划。请围绕主题【填写主题】输出 400 字以内口播脚本：\n1. 前 3 秒反常识数字钩子（直接点破损失或误区）；\n2. 中段用 3 个可立即落地的动作拆解核心方案；\n3. 结尾给出收藏提示与自然评论引导，语言短句化、口语自然。",
        folder: "文案",
        tags: ["口播脚本", "短视频", "爆款框架"],
        imageUrl: DEMO_ARTS.copy,
        sourceUrl: "演示收藏 · 内容增长手册",
        pinned: false,
        createdAt: t - 43200000,
        updatedAt: t - 43200000,
        usedAt: 0
      },
      {
        id: "demo-item-6",
        title: "前端性能优化与架构体检提示词",
        prompt: "请以资深前端架构师视角审查当前模块代码：\n- 找出会导致重复渲染、内存泄漏或长任务阻塞的热点；\n- 检查空值边界、异步竞态与错误降级处理；\n- 按「影响面 × 改动成本」排序，给出最小可回滚改造建议与验证方法。",
        folder: "编程",
        tags: ["代码审查", "架构", "效率"],
        imageUrl: DEMO_ARTS.code,
        sourceUrl: "演示收藏 · 研发提效模板",
        pinned: false,
        createdAt: t - 86400000,
        updatedAt: t - 86400000,
        usedAt: 0
      }
    ];
  }

  function createSeedSettings() {
    return {
      floatingTool: true,
      imageHoverPreview: true,
      smartDetect: true,
      uiDefaultsVersion: 11,
      syncEnabled: true,
      syncApiBase: "https://api.demo-sync.example",
      syncEmail: "demo@example.com",
      syncToken: "demo-sync-token-••••••••",
      lastSyncAt: Date.now() - 18 * 60000,
      popupHeight: 560,
      aiProvider: "apimart",
      apimartApiBase: "https://api.demo-provider.example/v1",
      apimartApiKey: "demo-key-••••••••8a2c",
      apimartProtocol: "openai",
      apimartLanguageModel: "gpt-4o-mini",
      apimartImageModel: "gpt-image-2",
      t8starApiBase: "https://api.demo-proxy.example/v1",
      t8starApiKey: "demo-key-••••••••4f9e",
      t8starProtocol: "openai",
      t8starLanguageModel: "gpt-4o-mini",
      t8starImageModel: "gpt-image-2",
      runninghubApiBase: "https://api.demo-rh.example",
      runninghubApiKey: "demo-rh-••••••••3b1d",
      runninghubProtocol: "async",
      runninghubLanguageModel: "deepseek/deepseek-v3",
      runninghubImageModel: "z-image/turbo",
      imageAspectRatio: "1:1",
      imageSizePreset: "1K",
      providerModels: {
        apimart: {
          chat: ["gpt-4o-mini", "gpt-4o", "gpt-5-mini", "deepseek/deepseek-v3", "gemini-2.0-flash"],
          image: ["gpt-image-2", "gpt-image-1-official", "gpt-image-1.5-official", "gpt-4o-image"]
        },
        t8star: {
          chat: ["gpt-4o-mini", "gpt-4o", "gpt-5-mini", "deepseek/deepseek-v3", "gemini-2.0-flash"],
          image: ["gpt-image-2", "gpt-image-1-official", "gpt-image-1.5-official"]
        },
        runninghub: {
          chat: ["deepseek/deepseek-v3"],
          image: ["z-image/turbo"]
        }
      },
      visionApiBase: "https://api.demo-vision.example/v1",
      visionApiKey: "demo-key-••••••••",
      visionModel: "gpt-4o-mini"
    };
  }

  function createSeedVisionWorkspace() {
    return {
      chinesePrompt: "高级感商业产品摄影：极简透明玻璃香水瓶置于深色湿润石材台面，柔和暖金色侧逆光勾勒瓶身轮廓，桌面微弱水波倒影，大面积留白杂志感构图，8K 超清细节。",
      generationJobs: []
    };
  }

  function createSeedLogs() {
    const t = Date.now();
    return [
      {
        id: "log-demo-1",
        time: t - 12 * 60000,
        action: "图片反推提示词",
        provider: "云端聚合平台（演示）",
        model: "gpt-4o-mini",
        status: "success",
        durationMs: 640,
        summary: "已解析参考图光影、材质与构图，输出中文提示词。"
      },
      {
        id: "log-demo-2",
        time: t - 18 * 60000,
        action: "云端词库同步",
        provider: "演示同步服务",
        model: "sync-v1",
        status: "success",
        durationMs: 120,
        summary: "已同步 6 条演示提示词与分类标签。"
      }
    ];
  }

  function storageGetRaw(key) {
    try {
      const raw = localStorage.getItem(STORAGE_PREFIX + key);
      return raw === null ? undefined : JSON.parse(raw);
    } catch {
      return undefined;
    }
  }

  function storageSetRaw(key, val) {
    try {
      localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(val));
    } catch {}
  }

  function ensureInitialDemoSeed() {
    if (storageGetRaw("promptLibSeeded") === true) return;
    storageSetRaw("promptLibItems", createSeedItems());
    storageSetRaw("promptLibSettings", createSeedSettings());
    storageSetRaw("promptLibVisionWorkspace", createSeedVisionWorkspace());
    storageSetRaw("promptLibRequestLogs", createSeedLogs());
    storageSetRaw("promptLibShowInstallWelcome", false);
    storageSetRaw("promptLibRemoteItems", createSeedItems());
    storageSetRaw("promptLibSeeded", true);
  }
  ensureInitialDemoSeed();

  const storageListeners = new Set();
  const runtimeListeners = new Set();
  const downloadListeners = new Set();

  function notifyStorageChange(changes, broadcast = true) {
    storageListeners.forEach((fn) => {
      try { fn(changes, "local"); } catch {}
    });
    if (broadcast && channel) {
      try { channel.postMessage({ type: "STORAGE_CHANGED", changes }); } catch {}
    }
  }

  channel?.addEventListener("message", (event) => {
    if (event.data?.type === "STORAGE_CHANGED" && event.data.changes) {
      notifyStorageChange(event.data.changes, false);
    }
  });

  function makeStorageArea() {
    return {
      async get(keys) {
        ensureInitialDemoSeed();
        const result = {};
        if (keys == null) {
          for (let i = 0; i < localStorage.length; i += 1) {
            const k = localStorage.key(i);
            if (k && k.startsWith(STORAGE_PREFIX)) {
              const short = k.slice(STORAGE_PREFIX.length);
              result[short] = storageGetRaw(short);
            }
          }
          return result;
        }
        const list = typeof keys === "string" ? [keys] : Array.isArray(keys) ? keys : Object.keys(keys);
        list.forEach((k) => {
          const v = storageGetRaw(k);
          if (v !== undefined) result[k] = v;
          else if (!Array.isArray(keys) && typeof keys === "object" && k in keys) result[k] = keys[k];
        });
        return result;
      },
      async set(values) {
        const changes = {};
        Object.entries(values || {}).forEach(([k, newValue]) => {
          const oldValue = storageGetRaw(k);
          storageSetRaw(k, newValue);
          changes[k] = { oldValue, newValue };
        });
        notifyStorageChange(changes, true);
      },
      async remove(keys) {
        const list = Array.isArray(keys) ? keys : [keys];
        const changes = {};
        list.forEach((k) => {
          const oldValue = storageGetRaw(k);
          try { localStorage.removeItem(STORAGE_PREFIX + k); } catch {}
          changes[k] = { oldValue, newValue: undefined };
        });
        notifyStorageChange(changes, true);
      }
    };
  }

  function appendRequestLog(entry) {
    const logs = Array.isArray(storageGetRaw("promptLibRequestLogs")) ? storageGetRaw("promptLibRequestLogs") : [];
    logs.unshift({ id: `log-${Date.now()}`, time: Date.now(), ...entry });
    const trimmed = logs.slice(0, 30);
    storageSetRaw("promptLibRequestLogs", trimmed);
    notifyStorageChange({ promptLibRequestLogs: { newValue: trimmed } }, true);
  }

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  async function handleRuntimeMessage(msg) {
    const type = msg?.type || "";
    if (type === "PULL_PROVIDER_MODELS") {
      await sleep(300);
      const models = {
        chat: ["gpt-4o-mini", "gpt-4o", "gpt-5-mini", "deepseek/deepseek-v3", "gemini-2.0-flash", "qwen3-32b-instruct"],
        image: ["gpt-image-2", "gpt-image-1-official", "gpt-image-1.5-official", "flux-kontext-pro", "doubao-seedream-4.0"]
      };
      appendRequestLog({ action: "拉取上游模型", provider: msg.provider || "demo", model: "-", status: "success", durationMs: 280, summary: `共拉取 ${models.chat.length + models.image.length} 个模型` });
      return { ok: true, models };
    }
    if (type === "TEST_LANGUAGE_MODEL") {
      await sleep(260);
      appendRequestLog({ action: "测试语言模型", provider: "demo", model: "gpt-4o-mini", status: "success", durationMs: 210, summary: "语言模型连接正常（演示通道）" });
      return { ok: true, message: "语言模型测试通过（演示通道）" };
    }
    if (type === "TEST_IMAGE_MODEL") {
      await sleep(260);
      appendRequestLog({ action: "测试生图模型", provider: "demo", model: "gpt-image-2", status: "success", durationMs: 195, summary: "生图模型列表检查通过（演示模式）" });
      return { ok: true, message: "生图模型检查通过（未消耗真实额度）" };
    }
    if (type === "REVERSE_IMAGE_PROMPT") {
      await sleep(520);
      const reversed = "commercial editorial studio photography, sculpted rim light on matte metal and glass surface, subtle reflection on dark stone, clean negative space, ultra detailed 8k resolution";
      appendRequestLog({ action: "图片反推提示词", provider: "demo", model: "gpt-4o-mini", status: "success", durationMs: 510, summary: "已从网页参考图反推出完整英文生图提示词" });
      return { ok: true, prompt: reversed };
    }
    if (type === "GENERATE_IMAGE_FROM_PROMPT") {
      await sleep(750);
      const p = String(msg.prompt || "AI 生成视觉图").trim();
      const short = p.slice(0, 18) || "AI 视觉生成结果";
      const url = makeIllustration({
        title: short,
        sub: "侧边栏反推生图 · 演示实时生成结果",
        tag: "AI 生成",
        c1: "#0e66ad",
        c2: "#1d4ed8",
        accent: "#38bdf8",
        motif: "forest"
      });
      appendRequestLog({ action: "反推生图", provider: "demo", model: "gpt-image-2", status: "success", durationMs: 740, summary: `已生成示例结果图：${short}` });
      return { ok: true, image: { url }, prompt: p };
    }
    return { ok: true };
  }

  let downloadSeq = 1;
  const localArea = makeStorageArea();

  window.chrome = {
    storage: {
      local: localArea,
      sync: localArea,
      onChanged: {
        addListener: (fn) => storageListeners.add(fn),
        removeListener: (fn) => storageListeners.delete(fn)
      }
    },
    runtime: {
      getURL: (p) => p,
      openOptionsPage: () => {
        if (window.parent && window.parent !== window) {
          window.parent.postMessage({ type: "PROMPT_DEMO_OPEN_MANAGER" }, "*");
        }
      },
      sendMessage: (msg) => handleRuntimeMessage(msg),
      onMessage: {
        addListener: (fn) => runtimeListeners.add(fn),
        removeListener: (fn) => runtimeListeners.delete(fn)
      }
    },
    tabs: {
      create: ({ url } = {}) => {
        if (String(url || "").includes("account.html")) {
          if (typeof window.__PROMPT_DEMO_OPEN_ACCOUNT__ === "function") {
            window.__PROMPT_DEMO_OPEN_ACCOUNT__();
          } else if (window.parent && window.parent !== window) {
            window.parent.postMessage({ type: "PROMPT_DEMO_OPEN_ACCOUNT" }, "*");
          }
        }
        return Promise.resolve({ id: 1 });
      }
    },
    sidePanel: {
      open: () => {
        if (typeof window.__PROMPT_DEMO_OPEN_SIDEPANEL__ === "function") {
          window.__PROMPT_DEMO_OPEN_SIDEPANEL__();
        }
        return Promise.resolve();
      }
    },
    downloads: {
      download: async ({ url, filename } = {}) => {
        const id = downloadSeq++;
        try {
          const a = document.createElement("a");
          a.href = url;
          a.download = filename || "prompt-image.svg";
          document.body.appendChild(a);
          a.click();
          a.remove();
        } catch {}
        setTimeout(() => {
          downloadListeners.forEach((fn) => {
            try { fn({ id, state: { current: "complete" } }); } catch {}
          });
        }, 120);
        return id;
      },
      search: async ({ id } = {}) => [{ id, state: "complete" }],
      onChanged: {
        addListener: (fn) => downloadListeners.add(fn),
        removeListener: (fn) => downloadListeners.delete(fn)
      }
    }
  };

  // Clipboard safe fallback for headless/non-HTTPS demos
  if (!navigator.clipboard || typeof navigator.clipboard.writeText !== "function") {
    try {
      Object.defineProperty(navigator, "clipboard", {
        value: { writeText: async () => true },
        configurable: true
      });
    } catch {}
  } else {
    const origWrite = navigator.clipboard.writeText.bind(navigator.clipboard);
    navigator.clipboard.writeText = async (text) => {
      try {
        await origWrite(text);
      } catch {
        // Fallback silently in restricted contexts so UI "已复制" always succeeds
      }
    };
  }

  // Intercept cloud sync fetch calls (/api/health, /api/register, /api/login, /api/prompts)
  window.fetch = async function (input, init) {
    const rawUrl = typeof input === "string" ? input : input?.url || "";
    try {
      const u = new URL(rawUrl, window.location.href);
      const p = u.pathname;
      if (u.hostname.endsWith(".example") || p.startsWith("/api/")) {
        const method = String(init?.method || "GET").toUpperCase();
        let body = {};
        if (init?.body && typeof init.body === "string") {
          try { body = JSON.parse(init.body); } catch {}
        }
        if (p === "/api/health") {
          return new Response(JSON.stringify({ ok: true }), { status: 200, headers: { "Content-Type": "application/json" } });
        }
        if (p === "/api/register" || p === "/api/login") {
          await sleep(260);
          const email = String(body.email || "demo@example.com").trim();
          const token = `demo-sync-token-${Date.now().toString(36)}`;
          const updatedAt = Date.now();
          appendRequestLog({ action: p === "/api/register" ? "注册演示账号" : "登录演示账号", provider: "演示同步服务", model: "-", status: "success", durationMs: 180, summary: `账号 ${email} 已登录并开启自动同步` });
          return new Response(JSON.stringify({ ok: true, email, token, updatedAt }), { status: 200, headers: { "Content-Type": "application/json" } });
        }
        if (p === "/api/prompts") {
          if (method === "GET") {
            const remoteItems = storageGetRaw("promptLibRemoteItems") || storageGetRaw("promptLibItems") || [];
            const settings = storageGetRaw("promptLibSettings") || {};
            return new Response(JSON.stringify({
              ok: true,
              email: settings.syncEmail || "demo@example.com",
              items: remoteItems,
              updatedAt: settings.lastSyncAt || Date.now()
            }), { status: 200, headers: { "Content-Type": "application/json" } });
          }
          if (method === "PUT") {
            const items = Array.isArray(body.items) ? body.items : [];
            const updatedAt = Date.now();
            storageSetRaw("promptLibRemoteItems", items);
            return new Response(JSON.stringify({ ok: true, updatedAt, itemCount: items.length }), { status: 200, headers: { "Content-Type": "application/json" } });
          }
        }
      }
    } catch {}
    return ORIG_FETCH(input, init);
  };

  window.__PROMPT_DEMO_RESET__ = function () {
    try {
      const toDel = [];
      for (let i = 0; i < localStorage.length; i += 1) {
        const k = localStorage.key(i);
        if (k && k.startsWith(STORAGE_PREFIX)) toDel.push(k);
      }
      toDel.forEach((k) => localStorage.removeItem(k));
    } catch {}
    ensureInitialDemoSeed();
    window.location.reload();
  };

  window.__PROMPT_DEMO_ARTS__ = DEMO_ARTS;
})();
