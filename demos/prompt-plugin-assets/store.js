const STORE_KEY = "promptLibItems";
const SETTINGS_KEY = "promptLibSettings";
const SETTINGS_DEFAULTS_VERSION = 11;
const DEFAULT_SYNC_API_BASE = "https://api.demo-sync.example";
const LEGACY_SYNC_API_BASE = "https://legacy.demo-sync.example";
const DEFAULT_SETTINGS = {
  floatingTool: true,
  imageHoverPreview: true,
  smartDetect: false,
  uiDefaultsVersion: SETTINGS_DEFAULTS_VERSION,
  syncEnabled: false,
  syncApiBase: DEFAULT_SYNC_API_BASE,
  syncEmail: "",
  syncToken: "",
  lastSyncAt: 0,
  popupHeight: 560,
  aiProvider: "apimart",
  apimartApiBase: "https://api.demo-provider.example/v1",
  apimartApiKey: "",
  apimartProtocol: "openai",
  apimartLanguageModel: "gpt-4o-mini",
  apimartImageModel: "gpt-image-2",
  t8starApiBase: "https://api.demo-proxy.example/v1",
  t8starApiKey: "",
  t8starProtocol: "openai",
  t8starLanguageModel: "gpt-4o-mini",
  t8starImageModel: "gpt-image-2",
  runninghubApiBase: "https://api.demo-rh.example",
  runninghubApiKey: "",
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
      image: ["gpt-image-2", "gpt-image-1-official", "gpt-image-1.5-official", "gpt-4o-image"]
    },
    runninghub: {
      chat: ["deepseek/deepseek-v3"],
      image: ["z-image/turbo"]
    }
  },
  visionApiBase: "https://api.demo-vision.example/v1",
  visionApiKey: "",
  visionModel: "gpt-4o-mini"
};

const SAMPLE_ITEMS = [
  {
    id: "sample-portrait",
    title: "赛博朋克少女头像",
    prompt: "cyberpunk girl portrait, neon city background, cinematic lighting, ultra detailed, realistic, blue and pink glow",
    folder: "人物",
    tags: ["赛博朋克", "头像", "写实"],
    imageUrl: "",
    sourceUrl: "示例数据",
    pinned: true,
    createdAt: Date.now() - 86400000,
    updatedAt: Date.now() - 86400000,
    usedAt: Date.now() - 3600000
  },
  {
    id: "sample-product",
    title: "高级感香水产品图",
    prompt: "luxury perfume bottle on reflective glass, soft studio light, premium commercial photography, clean background, high detail",
    folder: "产品图",
    tags: ["电商", "高级感", "摄影"],
    imageUrl: "",
    sourceUrl: "示例数据",
    pinned: false,
    createdAt: Date.now() - 43200000,
    updatedAt: Date.now() - 43200000,
    usedAt: Date.now() - 7200000
  },
  {
    id: "sample-scene",
    title: "梦幻森林场景",
    prompt: "dreamy fantasy forest, glowing plants, morning mist, soft sunlight, magical atmosphere, wide angle composition",
    folder: "场景",
    tags: ["梦幻", "森林", "电影感"],
    imageUrl: "",
    sourceUrl: "示例数据",
    pinned: false,
    createdAt: Date.now() - 7200000,
    updatedAt: Date.now() - 7200000,
    usedAt: 0
  }
];

function getStorage(keys) {
  return chrome.storage.local.get(keys);
}

function setStorage(values) {
  return chrome.storage.local.set(values);
}

async function ensureSamples() {
  const result = await getStorage([STORE_KEY, SETTINGS_KEY, "promptLibSamplesReady"]);
  const updates = {};

  if (!Array.isArray(result[STORE_KEY])) {
    updates[STORE_KEY] = SAMPLE_ITEMS;
  }

  if (!result[SETTINGS_KEY]) {
    updates[SETTINGS_KEY] = DEFAULT_SETTINGS;
  } else if (result[SETTINGS_KEY].uiDefaultsVersion !== SETTINGS_DEFAULTS_VERSION) {
    updates[SETTINGS_KEY] = {
      ...DEFAULT_SETTINGS,
      ...result[SETTINGS_KEY],
      floatingTool: true,
      imageHoverPreview: true,
      smartDetect: false,
      syncApiBase: result[SETTINGS_KEY].syncApiBase === LEGACY_SYNC_API_BASE ? DEFAULT_SYNC_API_BASE : result[SETTINGS_KEY].syncApiBase,
      apimartLanguageModel: result[SETTINGS_KEY].apimartLanguageModel || DEFAULT_SETTINGS.apimartLanguageModel,
      t8starApiBase: result[SETTINGS_KEY].t8starApiBase || DEFAULT_SETTINGS.t8starApiBase,
      t8starLanguageModel: result[SETTINGS_KEY].t8starLanguageModel || DEFAULT_SETTINGS.t8starLanguageModel,
      t8starImageModel: result[SETTINGS_KEY].t8starImageModel || DEFAULT_SETTINGS.t8starImageModel,
      imageAspectRatio: result[SETTINGS_KEY].imageAspectRatio || DEFAULT_SETTINGS.imageAspectRatio,
      imageSizePreset: result[SETTINGS_KEY].imageSizePreset || DEFAULT_SETTINGS.imageSizePreset,
      providerModels: normalizeProviderModels(result[SETTINGS_KEY].providerModels),
      uiDefaultsVersion: SETTINGS_DEFAULTS_VERSION
    };
  }

  if (Object.keys(updates).length) {
    await setStorage(updates);
  }
}

async function getItems() {
  await ensureSamples();
  const result = await getStorage(STORE_KEY);
  return Array.isArray(result[STORE_KEY]) ? result[STORE_KEY] : [];
}

async function saveItems(items) {
  await setStorage({ [STORE_KEY]: items });
}

async function upsertItem(item) {
  const items = await getItems();
  const now = Date.now();
  const normalized = {
    id: item.id || `prompt-${now}-${Math.random().toString(16).slice(2)}`,
    title: item.title?.trim() || "未命名提示词",
    prompt: item.prompt?.trim() || "",
    folder: item.folder?.trim() || "未分类",
    tags: Array.isArray(item.tags) ? item.tags.filter(Boolean) : [],
    imageUrl: item.imageUrl?.trim() || "",
    sourceUrl: item.sourceUrl || "",
    pinned: Boolean(item.pinned),
    createdAt: item.createdAt || now,
    updatedAt: now,
    usedAt: item.usedAt || 0
  };

  if (!item.title?.trim()) {
    normalized.title = summarizePromptTitle(normalized.prompt);
  }

  const index = items.findIndex((current) => current.id === normalized.id);
  if (index >= 0) {
    items[index] = { ...items[index], ...normalized };
  } else {
    items.unshift(normalized);
  }

  await saveItems(items);
  return normalized;
}

async function deleteItem(id) {
  const items = await getItems();
  await saveItems(items.filter((item) => item.id !== id));
}

async function markUsed(id) {
  const items = await getItems();
  const updated = items.map((item) => item.id === id ? { ...item, usedAt: Date.now() } : item);
  await saveItems(updated);
}

async function getSettings() {
  await ensureSamples();
  const result = await getStorage(SETTINGS_KEY);
  const settings = { ...DEFAULT_SETTINGS, ...(result[SETTINGS_KEY] || {}) };
  settings.providerModels = normalizeProviderModels(settings.providerModels);
  if (settings.syncApiBase === LEGACY_SYNC_API_BASE) {
    settings.syncApiBase = DEFAULT_SYNC_API_BASE;
    await setStorage({ [SETTINGS_KEY]: settings });
  }
  return settings;
}

async function saveSettings(settings) {
  const current = await getSettings();
  await setStorage({ [SETTINGS_KEY]: { ...current, ...settings } });
}

async function registerAccount(email, password) {
  const settings = await getSettings();
  const result = await apiRequest("/api/register", {
    method: "POST",
    body: { email, password }
  });
  await saveSettings({
    syncEnabled: true,
    syncEmail: result.email,
    syncToken: result.token,
    syncApiBase: settings.syncApiBase,
    lastSyncAt: result.updatedAt || 0
  });
  return result;
}

async function loginAccount(email, password) {
  const settings = await getSettings();
  const result = await apiRequest("/api/login", {
    method: "POST",
    body: { email, password }
  });
  await saveSettings({
    syncEnabled: true,
    syncEmail: result.email,
    syncToken: result.token,
    syncApiBase: settings.syncApiBase,
    lastSyncAt: result.updatedAt || 0
  });
  return result;
}

async function logoutAccount() {
  await saveSettings({
    syncEnabled: false,
    syncEmail: "",
    syncToken: "",
    lastSyncAt: 0
  });
}

async function syncToAccount() {
  const settings = await getSettings();
  ensureLoggedIn(settings);
  const items = await getItems();
  const result = await apiRequest("/api/prompts", {
    method: "PUT",
    token: settings.syncToken,
    body: { items }
  });
  await saveSettings({
    syncEnabled: true,
    lastSyncAt: result.updatedAt || Date.now()
  });
  return result;
}

async function syncAccountNow() {
  const settings = await getSettings();
  ensureLoggedIn(settings);
  const localItems = await getItems();
  const remote = await apiRequest("/api/prompts", {
    method: "GET",
    token: settings.syncToken
  });
  const remoteItems = Array.isArray(remote.items) ? remote.items : [];
  const mergedItems = mergePromptItems(localItems, remoteItems);
  await saveItems(mergedItems);

  const result = await apiRequest("/api/prompts", {
    method: "PUT",
    token: settings.syncToken,
    body: { items: mergedItems }
  });
  await saveSettings({
    syncEnabled: true,
    lastSyncAt: result.updatedAt || Date.now()
  });
  return { ...result, itemCount: mergedItems.length };
}

async function restoreFromAccount() {
  const settings = await getSettings();
  ensureLoggedIn(settings);
  const result = await apiRequest("/api/prompts", {
    method: "GET",
    token: settings.syncToken
  });
  const items = Array.isArray(result.items) ? result.items : [];
  await saveItems(items);
  await saveSettings({
    syncEnabled: true,
    lastSyncAt: result.updatedAt || Date.now()
  });
  return { ...result, itemCount: items.length };
}

async function getAccountSyncMeta() {
  const settings = await getSettings();
  if (!settings.syncToken) return null;
  try {
    const result = await apiRequest("/api/prompts", {
      method: "GET",
      token: settings.syncToken
    });
    return {
      email: result.email || settings.syncEmail,
      itemCount: Array.isArray(result.items) ? result.items.length : 0,
      updatedAt: result.updatedAt || 0
    };
  } catch {
    return null;
  }
}

async function apiRequest(path, options = {}) {
  const settings = await getSettings();
  const base = normalizeApiBase(settings.syncApiBase);
  if (base.includes("YOUR_NETLIFY_SITE")) {
    throw new Error("同步服务还没有部署上线，请先配置线上同步地址。");
  }
  const headers = { "Content-Type": "application/json" };
  if (options.token) headers.Authorization = `Bearer ${options.token}`;

  let response;
  try {
    response = await fetch(`${base}${path}`, {
      method: options.method || "GET",
      headers,
      body: options.body ? JSON.stringify(options.body) : undefined
    });
  } catch (error) {
    throw new Error("账号同步请求失败，请检查网络或同步服务地址。");
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || "账号同步请求失败");
  }
  return data;
}

async function checkSyncService() {
  const settings = await getSettings();
  const base = normalizeApiBase(settings.syncApiBase);
  if (base.includes("YOUR_NETLIFY_SITE")) return false;
  try {
    const response = await fetch(`${base}/api/health`, { method: "GET" });
    return response.ok;
  } catch {
    return false;
  }
}

function normalizeApiBase(value) {
  return String(value || DEFAULT_SYNC_API_BASE).replace(/\/+$/, "");
}

function normalizeProviderModels(models = {}) {
  const apimartChat = Array.from(new Set([
    DEFAULT_SETTINGS.apimartLanguageModel,
    ...(models.apimart?.chat || DEFAULT_SETTINGS.providerModels.apimart.chat)
  ].filter(Boolean)));
  const apimartImage = Array.from(new Set([
    DEFAULT_SETTINGS.apimartImageModel,
    ...(models.apimart?.image || DEFAULT_SETTINGS.providerModels.apimart.image)
  ].filter(Boolean)));
  const t8starChat = Array.from(new Set([
    DEFAULT_SETTINGS.t8starLanguageModel,
    ...(models.t8star?.chat || DEFAULT_SETTINGS.providerModels.t8star.chat)
  ].filter(Boolean)));
  const t8starImage = Array.from(new Set([
    DEFAULT_SETTINGS.t8starImageModel,
    ...(models.t8star?.image || DEFAULT_SETTINGS.providerModels.t8star.image)
  ].filter(Boolean)));
  return {
    ...DEFAULT_SETTINGS.providerModels,
    ...models,
    apimart: {
      chat: apimartChat,
      image: apimartImage
    },
    t8star: {
      chat: t8starChat,
      image: t8starImage
    }
  };
}

function ensureLoggedIn(settings) {
  if (!settings.syncToken) {
    throw new Error("请先注册或登录账号");
  }
}

function mergePromptItems(localItems, remoteItems) {
  const byId = new Map();
  [...remoteItems, ...localItems].forEach((item) => {
    if (!item?.id) return;
    const existing = byId.get(item.id);
    const itemTime = item.updatedAt || item.createdAt || 0;
    const existingTime = existing?.updatedAt || existing?.createdAt || 0;
    if (!existing || itemTime >= existingTime) {
      byId.set(item.id, item);
    }
  });

  return Array.from(byId.values()).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

function summarizePromptTitle(prompt) {
  const text = normalizePromptForTitle(prompt);
  if (!text) return "未命名提示词";

  const taskTitle = summarizeTaskTitle(text);
  if (taskTitle) return limitTitle(taskTitle);

  const explicit = extractExplicitTitle(text);
  if (explicit) return limitTitle(explicit);

  const folder = guessPromptFolder(text);
  const style = guessPromptStyle(text);
  const subject = guessPromptSubject(text);
  const title = [style, subject].filter(Boolean).join("");

  if (title) return limitTitle(title);
  return limitTitle(folder === "未分类" ? text : `${folder}提示词`);
}

function normalizePromptForTitle(prompt) {
  return String(prompt || "")
    .replace(/^\s*(你说|您说|我说|You said|User said)\s*[:：,，]?\s*/i, "")
    .replace(/\\n/g, " ")
    .replace(/[\r\n\t]+/g, " ")
    .replace(/[{}[\]]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function summarizeTaskTitle(text) {
  const normalized = text.replace(/\s+/g, "");
  const imageSwap = normalized.match(/将?图?([0-9一二三四五六七八九十]+)的?人物?(换成|替换成|改成|变成)图?([0-9一二三四五六七八九十]+)的?人物?/);
  if (imageSwap) return `图${imageSwap[1]}人物换成图${imageSwap[3]}人物`;

  const styleKeep = normalized.match(/保持图?([0-9一二三四五六七八九十]+).*?(一致|不变)/);
  if (/人物|人像|角色/.test(normalized) && styleKeep) return `保持图${styleKeep[1]}人物一致`;

  return "";
}

function extractExplicitTitle(text) {
  const keyMatch = text.match(/["']?(title|标题|name|名称|header|type|主题)["']?\s*[:：]\s*["']?([^"',，。；;|]{2,42})/i);
  if (keyMatch) return cleanTitle(keyMatch[2]);

  const sentence = text.split(/[。；;.!?！？]/).map((part) => cleanTitle(part)).find((part) => part.length >= 4 && part.length <= 24);
  return sentence || "";
}

function guessPromptFolder(text) {
  const lower = text.toLowerCase();
  if (/产品|商品|电商|香水|口红|包装|product|commercial/.test(lower)) return "产品图";
  if (/人物|头像|女孩|男孩|girl|boy|portrait|character|人像|角色/.test(lower)) return "人物";
  if (/场景|森林|城市|房间|建筑|landscape|forest|city|interior/.test(lower)) return "场景";
  if (/文案|标题|广告语|copywriting|headline/.test(lower)) return "文案";
  return "未分类";
}

function guessPromptStyle(text) {
  const lower = text.toLowerCase();
  if (/赛博|cyberpunk/.test(lower)) return "赛博朋克";
  if (/高级|luxury|premium/.test(lower)) return "高级感";
  if (/梦幻|fantasy|dreamy/.test(lower)) return "梦幻";
  if (/电影|cinematic/.test(lower)) return "电影感";
  if (/二次元|anime|manga/.test(lower)) return "二次元";
  if (/写实|realistic|photo/.test(lower)) return "写实";
  return "";
}

function guessPromptSubject(text) {
  const lower = text.toLowerCase();
  if (/角色设计文档|character design/.test(lower)) return "角色设计文档";
  if (/头像|portrait|profile/.test(lower)) return "头像";
  if (/女孩|少女|girl/.test(lower)) return "少女头像";
  if (/男孩|男性|boy|man/.test(lower)) return "男性人像";
  if (/产品|商品|product/.test(lower)) return "产品图";
  if (/海报|poster/.test(lower)) return "海报";
  if (/森林|forest/.test(lower)) return "森林场景";
  if (/城市|city/.test(lower)) return "城市场景";
  if (/文案|copywriting|headline/.test(lower)) return "文案";

  const chinese = text.match(/[\u4e00-\u9fa5A-Za-z0-9][\u4e00-\u9fa5A-Za-z0-9 ·_-]{3,22}/);
  return chinese ? cleanTitle(chinese[0]) : "";
}

function cleanTitle(value) {
  return String(value || "")
    .replace(/^\s*(你说|您说|我说|You said|User said)\s*[:：,，]?\s*/i, "")
    .replace(/argument name=.*$/i, "")
    .replace(/["'`]/g, "")
    .replace(/[:：,，。；;|]+$/g, "")
    .replace(/\s+/g, "")
    .trim();
}

function limitTitle(value) {
  const title = cleanTitle(value) || "未命名提示词";
  return title.length > 18 ? `${title.slice(0, 18)}...` : title;
}
