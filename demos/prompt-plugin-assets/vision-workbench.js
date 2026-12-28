const VISION_WORKSPACE_KEY = "promptLibVisionWorkspace";
const REQUEST_LOG_KEY = "promptLibRequestLogs";

const providerLabels = {
  apimart: "云端聚合平台",
  t8star: "高速中转平台",
  runninghub: "RunningHub"
};

const modelState = {
  all: { chat: [], image: [] },
  selectedChat: new Set(),
  selectedImage: new Set(),
  activeChat: "",
  activeImage: "",
  tab: "all",
  keyword: "",
  visible: []
};

const libraryTab = document.getElementById("libraryTab");
const visionTab = document.getElementById("visionTab");
const libraryView = document.getElementById("libraryView");
const visionView = document.getElementById("visionView");
const aiProvider = document.getElementById("aiProvider");
const providerApiBase = document.getElementById("providerApiBase");
const providerApiKey = document.getElementById("providerApiKey");
const providerIdText = document.getElementById("providerIdText");
const savedKeyHint = document.getElementById("savedKeyHint");
const languageModel = document.getElementById("languageModel");
const imageModel = document.getElementById("imageModel");
const imageAspectRatio = document.getElementById("imageAspectRatio");
const imageSizePreset = document.getElementById("imageSizePreset");
const settingsStatus = document.getElementById("settingsStatus");
const modelTestStatus = document.getElementById("modelTestStatus");
const chinesePrompt = document.getElementById("chinesePrompt");
const visionError = document.getElementById("visionError");
const copyChineseButton = document.getElementById("copyChinese");
const generateImageButton = document.getElementById("generateImage");
const downloadGeneratedButton = document.getElementById("downloadGenerated");
const saveGeneratedButton = document.getElementById("saveGenerated");
const generatedImagePanel = document.getElementById("generatedImagePanel");
const generatedImage = document.getElementById("generatedImage");
const generatedStatus = document.getElementById("generatedStatus");
const modelModal = document.getElementById("modelModal");
const logModal = document.getElementById("logModal");

let currentSettings = null;
let currentWorkspace = null;
let applyingModels = false;
let modelModalStatus = "";
let modelModalStatusIsError = false;

initVisionWorkbench();

async function initVisionWorkbench() {
  currentSettings = await getSettings();
  bindVisionEvents();
  renderAiSettings();
  await renderVisionWorkspace();
}

function bindVisionEvents() {
  libraryTab.addEventListener("click", () => setSideView("library"));
  visionTab.addEventListener("click", () => setSideView("vision"));
  aiProvider.addEventListener("change", () => {
    renderAiSettings(aiProvider.value);
    saveAiSettings({ quiet: true });
  });
  providerApiBase.addEventListener("change", () => saveAiSettings({ quiet: true }));
  languageModel.addEventListener("change", () => saveAiSettings({ quiet: true }));
  imageModel.addEventListener("change", () => saveAiSettings({ quiet: true }));
  imageAspectRatio.addEventListener("change", () => saveAiSettings({ quiet: true }));
  imageSizePreset.addEventListener("change", () => saveAiSettings({ quiet: true }));
  document.getElementById("confirmApiKey").addEventListener("click", () => saveAiSettings());
  document.getElementById("clearApiKey").addEventListener("click", clearProviderApiKey);
  document.getElementById("saveAiSettings").addEventListener("click", () => saveAiSettings());
  document.getElementById("testLanguageModel").addEventListener("click", () => testModelConnection("language"));
  document.getElementById("testImageModel").addEventListener("click", () => testModelConnection("image"));
  document.getElementById("pullModels").addEventListener("click", pullModels);
  document.getElementById("openLogPanel").addEventListener("click", openLogModal);
  copyChineseButton.addEventListener("click", () => copyText(chinesePrompt.value, "复制成功"));
  generateImageButton.addEventListener("click", generateImage);
  downloadGeneratedButton.addEventListener("click", downloadGeneratedImage);
  saveGeneratedButton.addEventListener("click", saveGeneratedImage);
  generatedImage.addEventListener("mouseenter", showGeneratedImagePreview);
  generatedImage.addEventListener("mousemove", moveGeneratedImagePreview);
  generatedImage.addEventListener("mouseleave", hideGeneratedImagePreview);
  generatedImage.addEventListener("pointerleave", hideGeneratedImagePreview);
  generatedImage.addEventListener("pointercancel", hideGeneratedImagePreview);
  generatedImagePanel.addEventListener("click", handleGenerationResultClick);
  generatedImagePanel.addEventListener("pointerover", handleGenerationResultPreview);
  generatedImagePanel.addEventListener("pointermove", handleGenerationResultPreview);
  generatedImagePanel.addEventListener("pointerout", handleGenerationResultPreviewOut);
  modelModal.addEventListener("click", handleModelModalClick);
  modelModal.addEventListener("input", handleModelModalInput);
  logModal.addEventListener("click", handleLogModalClick);

  chrome.storage.onChanged.addListener(async (changes, areaName) => {
    if (areaName !== "local") return;
    if (changes.promptLibSettings) {
      currentSettings = await getSettings();
      renderAiSettings();
    }
    if (changes[VISION_WORKSPACE_KEY]) {
      await renderVisionWorkspace();
    }
    if (changes[REQUEST_LOG_KEY] && !logModal.hidden) {
      await renderLogModal();
    }
  });
}

function setSideView(view) {
  const showVision = view === "vision";
  libraryTab.classList.toggle("is-active", !showVision);
  visionTab.classList.toggle("is-active", showVision);
  libraryView.classList.toggle("is-active", !showVision);
  visionView.classList.toggle("is-active", showVision);
}

function renderAiSettings(providerOverride = "") {
  const provider = providerOverride || currentSettings.aiProvider || "apimart";
  aiProvider.value = provider;
  providerIdText.textContent = provider;
  providerApiBase.value = provider === "runninghub"
    ? (currentSettings.runninghubApiBase || "https://api.demo-rh.example")
    : normalizeDisplayApiBase(provider === "t8star" ? currentSettings.t8starApiBase || "https://api.demo-proxy.example/v1" : currentSettings.apimartApiBase || "https://api.demo-provider.example/v1");
  const savedKey = provider === "runninghub"
    ? currentSettings.runninghubApiKey || ""
    : provider === "t8star" ? currentSettings.t8starApiKey || "" : currentSettings.apimartApiKey || currentSettings.visionApiKey || "";
  providerApiKey.value = "";
  providerApiKey.placeholder = savedKey ? `保持当前 Key ${maskKeyTail(savedKey)}` : "粘贴当前供应商的 API Key";
  savedKeyHint.textContent = savedKey
    ? `当前 Key 已保存：${provider === "runninghub" ? "API_PROVIDER_RUNNINGHUB_KEY" : provider === "t8star" ? "API_PROVIDER_T8STAR_KEY" : "API_PROVIDER_APIMART_KEY"}`
    : "当前 Key 未保存";

  const models = currentSettings.providerModels?.[provider] || { chat: [], image: [] };
  fillSelect(languageModel, models.chat || [], getSelectedLanguageModel(provider));
  fillSelect(imageModel, models.image || [], getSelectedImageModel(provider));
  imageAspectRatio.value = currentSettings.imageAspectRatio || "1:1";
  imageSizePreset.value = currentSettings.imageSizePreset || "1K";
}

function fillSelect(select, models, selected) {
  const values = Array.from(new Set([selected, ...models].filter(Boolean)));
  select.innerHTML = values.map((model) => `<option value="${escapeAttr(model)}">${escapeHtml(model)}</option>`).join("");
  if (selected) select.value = selected;
}

function maskKeyTail(key) {
  const value = String(key || "");
  return value ? `••••••••${value.slice(-4)}` : "";
}

function normalizeDisplayApiBase(value) {
  return String(value || "").replace(/\/v1\/?$/i, "").replace(/\/+$/, "");
}

function normalizeOpenAiBase(value) {
  const base = String(value || providerDefaultApiBase(aiProvider.value)).replace(/\/+$/, "");
  return /\/v1$/i.test(base) ? base : `${base}/v1`;
}

function providerDefaultApiBase(provider) {
  if (provider === "t8star") return "https://api.demo-proxy.example";
  return "https://api.demo-provider.example";
}

function getSelectedLanguageModel(provider) {
  if (provider === "runninghub") return currentSettings.runninghubLanguageModel;
  if (provider === "t8star") return currentSettings.t8starLanguageModel;
  return currentSettings.apimartLanguageModel;
}

function getSelectedImageModel(provider) {
  if (provider === "runninghub") return currentSettings.runninghubImageModel;
  if (provider === "t8star") return currentSettings.t8starImageModel;
  return currentSettings.apimartImageModel;
}

async function saveAiSettings(options = {}) {
  const provider = aiProvider.value;
  const updates = {
    aiProvider: provider,
    imageAspectRatio: imageAspectRatio.value || "1:1",
    imageSizePreset: imageSizePreset.value || "1K"
  };
  if (provider === "runninghub") {
    if (providerApiKey.value.trim()) updates.runninghubApiKey = providerApiKey.value.trim();
    updates.runninghubApiBase = providerApiBase.value.trim() || "https://api.demo-rh.example";
    updates.runninghubProtocol = "async";
    updates.runninghubLanguageModel = languageModel.value;
    updates.runninghubImageModel = imageModel.value;
  } else {
    const prefix = provider === "t8star" ? "t8star" : "apimart";
    if (providerApiKey.value.trim()) updates[`${prefix}ApiKey`] = providerApiKey.value.trim();
    updates[`${prefix}ApiBase`] = normalizeOpenAiBase(providerApiBase.value.trim() || providerDefaultApiBase(provider));
    updates[`${prefix}Protocol`] = "openai";
    updates[`${prefix}LanguageModel`] = languageModel.value;
    updates[`${prefix}ImageModel`] = imageModel.value;
  }
  await saveSettings(updates);
  currentSettings = await getSettings();
  renderAiSettings(provider);
  if (!options.quiet) showStatus(settingsStatus, "设置已保存");
}

async function clearProviderApiKey() {
  const provider = aiProvider.value;
  await saveSettings(provider === "runninghub" ? { runninghubApiKey: "" } : provider === "t8star" ? { t8starApiKey: "" } : { apimartApiKey: "", visionApiKey: "" });
  currentSettings = await getSettings();
  renderAiSettings(provider);
  showStatus(settingsStatus, "API Key 已清空");
}

async function pullModels() {
  await saveAiSettings({ quiet: true });
  showStatus(settingsStatus, "正在拉取模型...");
  const result = await chrome.runtime.sendMessage({
    type: "PULL_PROVIDER_MODELS",
    provider: aiProvider.value
  });
  if (!result?.ok) {
    showStatus(settingsStatus, result?.error || "模型拉取失败", true);
    return;
  }

  modelState.all = {
    chat: result.models?.chat || [],
    image: result.models?.image || []
  };
  modelState.selectedChat = new Set([languageModel.value].filter(Boolean));
  modelState.selectedImage = new Set([imageModel.value].filter(Boolean));
  modelState.activeChat = languageModel.value || "";
  modelState.activeImage = imageModel.value || "";
  modelState.tab = "all";
  modelState.keyword = "";
  modelState.visible = [];
  openModelModal();
  showStatus(settingsStatus, "模型已拉取");
}

async function testModelConnection(type) {
  const button = document.getElementById(type === "language" ? "testLanguageModel" : "testImageModel");
  const originalText = button.textContent;
  button.disabled = true;
  button.textContent = "测试中...";
  showTestStatus(type === "language" ? "正在真实请求语言模型接口..." : "正在检查生图模型列表，不会生成图片...");

  try {
    await saveAiSettings({ quiet: true });
    const result = await chrome.runtime.sendMessage({
      type: type === "language" ? "TEST_LANGUAGE_MODEL" : "TEST_IMAGE_MODEL"
    });
    if (!result?.ok) throw new Error(result?.error || "测试失败");
    showTestStatus(type === "language" ? "语言模型测试通过" : "生图模型检查通过（未生成图片）");
  } catch (error) {
    showTestStatus(error?.message || "模型测试失败", true);
  } finally {
    button.disabled = false;
    button.textContent = originalText;
  }
}

function openModelModal() {
  modelModalStatus = "";
  modelModalStatusIsError = false;
  renderModelModal();
  modelModal.hidden = false;
}

function closeModelModal() {
  modelModal.hidden = true;
  modelModal.innerHTML = "";
}

function renderModelModal() {
  const allModels = [
    ...modelState.all.image.map((id) => ({ id, type: "image" })),
    ...modelState.all.chat.map((id) => ({ id, type: "chat" }))
  ];
  const filtered = allModels
    .filter((item) => modelState.tab === "all" || item.type === modelState.tab)
    .filter((item) => item.id.toLowerCase().includes(modelState.keyword.toLowerCase()));
  modelState.visible = filtered;

  const selectedCounts = countSelectedModels();

  modelModal.innerHTML = `
    <article class="model-dialog">
      <header class="model-dialog-head">
        <div>
          <h2>从上游拉取的模型清单</h2>
          <p>共 ${allModels.length} 个模型，当前显示 ${filtered.length} 个</p>
        </div>
        <button class="model-close" type="button" data-modal-close>×</button>
      </header>
      <div class="model-tools">
        <input id="modelSearch" class="search" placeholder="按名称搜索模型..." value="${escapeAttr(modelState.keyword)}">
        <div class="model-tabs">
          ${modelTabButton("all", `全部 ${allModels.length}`)}
          ${modelTabButton("image", `生图 ${modelState.all.image.length}`)}
          ${modelTabButton("chat", `LLM ${modelState.all.chat.length}`)}
        </div>
      </div>
      <div class="model-list">
        ${filtered.map((item, index) => renderModelChoice(item, index)).join("") || `<div class="empty">没有匹配的模型</div>`}
      </div>
      <footer class="model-dialog-foot">
        <div class="model-apply-summary">
          <span>将应用:</span>
          <span class="model-pill ${selectedCounts.image ? "" : "is-empty"}">生图 ${selectedCounts.image}</span>
          <span class="model-pill ${selectedCounts.chat ? "" : "is-empty"}">LLM ${selectedCounts.chat}</span>
          <span class="model-unselected">未选 ${Math.max(0, allModels.length - selectedCounts.all)}</span>
        </div>
        <div>
          <button class="text-button" type="button" data-modal-close>取消</button>
          <button id="applyModels" class="dark-button" type="button" ${applyingModels ? "disabled" : ""}>${applyingModels ? "应用中..." : "应用到模型列表"}</button>
        </div>
      </footer>
      <div id="modelModalStatus" class="model-modal-status ${modelModalStatusIsError ? "is-error" : ""}" ${modelModalStatus ? "" : "hidden"}>${escapeHtml(modelModalStatus)}</div>
    </article>
  `;
}

function handleModelModalClick(event) {
  if (modelModal.hidden) return;
  if (event.target === modelModal || event.target?.closest?.("[data-modal-close]")) {
    closeModelModal();
    return;
  }

  const tabButton = event.target?.closest?.("[data-model-tab]");
  if (tabButton) {
    modelState.tab = tabButton.dataset.modelTab;
    renderModelModal();
    return;
  }

  const row = event.target?.closest?.("[data-model-index]");
  if (row) {
    toggleModelPickerRow(Number(row.dataset.modelIndex));
    return;
  }

  if (event.target?.closest?.("#applyModels")) {
    event.preventDefault();
    event.stopPropagation();
    applyPulledModels();
  }
}

function handleModelModalInput(event) {
  if (event.target?.id !== "modelSearch") return;
  const cursor = event.target.selectionStart ?? event.target.value.length;
  modelState.keyword = event.target.value;
  renderModelModal();
  const search = modelModal.querySelector("#modelSearch");
  search?.focus();
  search?.setSelectionRange(cursor, cursor);
}

function modelTabButton(tab, label) {
  return `<button type="button" data-model-tab="${tab}" class="${modelState.tab === tab ? "is-active" : ""}">${escapeHtml(label)}</button>`;
}

function renderModelChoice(item, index) {
  const checked = item.type === "image" ? modelState.selectedImage.has(item.id) : modelState.selectedChat.has(item.id);
  return `
    <button class="model-choice ${checked ? "has-sel" : ""}" type="button" data-model-index="${index}">
      <span class="model-check" aria-hidden="true">${checked ? "✓" : ""}</span>
      <span>${escapeHtml(item.id)}</span>
    </button>
  `;
}

async function applyPulledModels() {
  if (applyingModels) return;
  const provider = aiProvider.value;
  const providerModels = {
    ...(currentSettings.providerModels || {}),
    [provider]: {
      chat: activeFirst(modelState.selectedChat, modelState.activeChat),
      image: activeFirst(modelState.selectedImage, modelState.activeImage)
    }
  };
  if (!providerModels[provider].chat.length && !providerModels[provider].image.length) {
    showModelModalStatus("请至少选择一个语言模型或生图模型", true);
    return;
  }

  applyingModels = true;
  showModelModalStatus("正在应用到模型列表...");
  renderModelModal();
  const updates = { providerModels };
  const firstChat = providerModels[provider].chat[0];
  const firstImage = providerModels[provider].image[0];
  if (provider === "runninghub") {
    if (firstChat) updates.runninghubLanguageModel = firstChat;
    if (firstImage) updates.runninghubImageModel = firstImage;
  } else if (provider === "t8star") {
    if (firstChat) updates.t8starLanguageModel = firstChat;
    if (firstImage) updates.t8starImageModel = firstImage;
  } else {
    if (firstChat) updates.apimartLanguageModel = firstChat;
    if (firstImage) updates.apimartImageModel = firstImage;
  }
  try {
    applyModelValuesToSelects(providerModels[provider].chat, providerModels[provider].image);
    await saveSettings(updates);
    currentSettings = await getSettings();
    renderAiSettings(provider);
    showStatus(settingsStatus, `已应用 · 生图 ${providerModels[provider].image.length} / LLM ${providerModels[provider].chat.length}`);
    closeModelModal();
  } catch (error) {
    showModelModalStatus(error?.message || "模型列表应用失败", true);
    showStatus(settingsStatus, error?.message || "模型列表应用失败", true);
  } finally {
    applyingModels = false;
    if (!modelModal.hidden) renderModelModal();
  }
}

function toggleModelPickerRow(index) {
  const item = modelState.visible[index];
  if (!item) return;
  const set = item.type === "image" ? modelState.selectedImage : modelState.selectedChat;
  if (set.has(item.id)) {
    set.delete(item.id);
    if (item.type === "image" && modelState.activeImage === item.id) modelState.activeImage = lastSetValue(set);
    if (item.type === "chat" && modelState.activeChat === item.id) modelState.activeChat = lastSetValue(set);
  } else {
    set.delete(item.id);
    set.add(item.id);
    if (item.type === "image") modelState.activeImage = item.id;
    if (item.type === "chat") modelState.activeChat = item.id;
  }
  renderModelModal();
}

function countSelectedModels() {
  return {
    image: modelState.selectedImage.size,
    chat: modelState.selectedChat.size,
    all: modelState.selectedImage.size + modelState.selectedChat.size
  };
}

function applyModelValuesToSelects(chatModels, imageModels) {
  fillSelect(languageModel, chatModels, chatModels[0] || languageModel.value);
  fillSelect(imageModel, imageModels, imageModels[0] || imageModel.value);
}

function activeFirst(set, activeValue) {
  const values = Array.from(set).filter(Boolean);
  if (!activeValue || !values.includes(activeValue)) return values;
  return [activeValue, ...values.filter((value) => value !== activeValue)];
}

function lastSetValue(set) {
  const values = Array.from(set);
  return values.length ? values[values.length - 1] : "";
}

function showModelModalStatus(text, isError = false) {
  modelModalStatus = text || "";
  modelModalStatusIsError = Boolean(isError);
  const statusNode = modelModal.querySelector("#modelModalStatus");
  if (!statusNode) return;
  statusNode.hidden = !modelModalStatus;
  statusNode.textContent = modelModalStatus;
  statusNode.classList.toggle("is-error", modelModalStatusIsError);
}

async function openLogModal() {
  await renderLogModal();
  logModal.hidden = false;
}

async function renderLogModal() {
  const result = await chrome.storage.local.get(REQUEST_LOG_KEY);
  const logs = Array.isArray(result[REQUEST_LOG_KEY]) ? result[REQUEST_LOG_KEY] : [];
  logModal.innerHTML = `
    <article class="log-dialog">
      <header class="log-dialog-head">
        <div>
          <h2>请求日志</h2>
          <p>记录反推提示词和生成图片的请求状态</p>
        </div>
        <button class="model-close" type="button" data-log-close>×</button>
      </header>
      <div class="log-toolbar">
        <span>最近 ${logs.length} 条</span>
        <button class="text-button" type="button" data-log-clear ${logs.length ? "" : "disabled"}>清空日志</button>
      </div>
      <div class="log-list">
        ${logs.map(renderLogItem).join("") || `<div class="empty">还没有请求日志</div>`}
      </div>
    </article>
  `;
}

function renderLogItem(log) {
  const statusText = log.status === "running" ? "进行中" : log.status === "success" ? "成功" : "失败";
  const duration = log.durationMs ? `${Math.round(log.durationMs / 1000)} 秒` : "等待中";
  const body = log.status === "error" ? log.error : log.result;
  return `
    <article class="log-item is-${escapeAttr(log.status || "running")}">
      <div class="log-item-head">
        <strong>${escapeHtml(log.title || "请求")}</strong>
        <span class="log-status">${escapeHtml(statusText)}</span>
      </div>
      <div class="log-meta">
        <span>${escapeHtml(formatLogTime(log.startedAt))}</span>
        <span>${escapeHtml(duration)}</span>
      </div>
      ${log.detail ? `<div class="log-detail">${escapeHtml(log.detail)}</div>` : ""}
      ${body ? `<div class="log-body">${escapeHtml(body)}</div>` : ""}
    </article>
  `;
}

function handleLogModalClick(event) {
  if (event.target === logModal || event.target?.closest?.("[data-log-close]")) {
    closeLogModal();
    return;
  }
  if (event.target?.closest?.("[data-log-clear]")) {
    chrome.storage.local.set({ [REQUEST_LOG_KEY]: [] }).then(renderLogModal);
  }
}

function closeLogModal() {
  logModal.hidden = true;
  logModal.innerHTML = "";
}

function formatLogTime(timestamp) {
  if (!timestamp) return "";
  return new Date(timestamp).toLocaleString();
}

async function renderVisionWorkspace() {
  const result = await chrome.storage.local.get(VISION_WORKSPACE_KEY);
  currentWorkspace = result[VISION_WORKSPACE_KEY] || {};
  if (currentWorkspace.activeView === "vision") setSideView("vision");
  if (document.activeElement !== chinesePrompt) {
    chinesePrompt.value = currentWorkspace.chinesePrompt || "";
  }
  const jobs = normalizeGenerationJobs(currentWorkspace);
  generatedImagePanel.hidden = !jobs.length && !currentWorkspace.generatedImageUrl;
  if (currentWorkspace.generatedImageUrl) generatedImage.src = currentWorkspace.generatedImageUrl;
  renderGenerationResults(jobs);

  const error = currentWorkspace.error || "";
  visionError.hidden = !error;
  visionError.textContent = error;

  const runningCount = jobs.filter((job) => job.status === "running").length;
  generateImageButton.disabled = currentWorkspace.status === "reversing";
  generateImageButton.textContent = "生成图片";
  if (currentWorkspace.status === "reversing") showStatus(generatedStatus, "正在反推图片提示词...");
  else if (runningCount) showStatus(generatedStatus, `${runningCount} 个生图任务正在生成...`);
  else showStatus(generatedStatus, "");
}

async function generateImage() {
  const prompt = chinesePrompt.value.trim();
  if (!prompt) {
    showStatus(generatedStatus, "请先反推或填写提示词", true);
    return;
  }
  await saveAiSettings({ quiet: true });
  const provider = aiProvider.value;
  const job = {
    id: `gen-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    status: "running",
    prompt,
    provider,
    model: imageModel.value,
    size: imageSizePreset.value,
    aspectRatio: imageAspectRatio.value,
    createdAt: Date.now()
  };
  await addGenerationJob(job);
  generateImageButton.disabled = false;
  generateImageButton.textContent = "生成图片";
  showStatus(generatedStatus, imageSizePreset.value === "1K" ? "正在生成图片..." : `正在生成 ${imageSizePreset.value} 图片，可能需要几分钟...`);
  chrome.runtime.sendMessage({ type: "GENERATE_IMAGE_FROM_PROMPT", prompt })
    .then((result) => {
      if (!result?.ok) {
        return updateGenerationJob(job.id, {
          status: "error",
          error: result?.error || "生成图片失败",
          finishedAt: Date.now()
        });
      }
      return updateGenerationJob(job.id, {
        status: "success",
        imageUrl: result.image.url,
        result,
        finishedAt: Date.now()
      });
    })
    .catch((error) => updateGenerationJob(job.id, {
      status: "error",
      error: error?.message || "生成图片失败",
      finishedAt: Date.now()
    }));
}

function normalizeGenerationJobs(workspace = {}) {
  const jobs = Array.isArray(workspace.generationJobs) ? workspace.generationJobs : [];
  if (jobs.length) return jobs;
  if (workspace.generatedImageUrl) {
    return [{
      id: workspace.generatedSavedId || `legacy-${Date.now()}`,
      status: "success",
      prompt: workspace.chinesePrompt || "",
      imageUrl: workspace.generatedImageUrl,
      provider: aiProvider.value,
      createdAt: Date.now()
    }];
  }
  return [];
}

function renderGenerationResults(jobs) {
  if (!generatedImagePanel) return;
  const oldActions = generatedImagePanel.querySelector(".generated-actions");
  if (oldActions) oldActions.hidden = true;
  if (generatedImage) generatedImage.hidden = true;

  let list = document.getElementById("generationResults");
  if (!list) {
    list = document.createElement("div");
    list.id = "generationResults";
    list.className = "generation-results";
    generatedStatus.parentNode.insertBefore(list, generatedStatus);
  }

  list.innerHTML = jobs.map(renderGenerationJob).join("");
}

function renderGenerationJob(job) {
  const statusLabel = job.status === "running" ? "生成中" : job.status === "success" ? "已完成" : "失败";
  const meta = [providerLabels[job.provider] || job.provider, job.model, job.size, job.aspectRatio].filter(Boolean).join(" · ");
  return `
    <article class="generation-result is-${escapeAttr(job.status || "running")}" data-generation-id="${escapeAttr(job.id)}">
      <div class="generation-result-head">
        <div>
          <strong>${escapeHtml(statusLabel)}</strong>
          <span>${escapeHtml(meta)}</span>
        </div>
        ${job.status === "running" ? `<span class="generation-spinner">生成中...</span>` : ""}
      </div>
      <p>${escapeHtml(summarizeText(job.prompt || "", 120))}</p>
      ${job.status === "success" && job.imageUrl ? `<img class="generation-image" src="${escapeAttr(job.imageUrl)}" alt="生成图片">` : ""}
      ${job.status === "error" ? `<div class="generation-error">${escapeHtml(job.error || "生成失败")}</div>` : ""}
      ${job.status === "success" && job.imageUrl ? `
        <div class="generation-actions">
          <button class="text-button" type="button" data-generation-action="download">下载图片</button>
          <button class="primary-button" type="button" data-generation-action="save">保存到词库</button>
        </div>
      ` : ""}
    </article>
  `;
}

async function addGenerationJob(job) {
  await mutateGenerationJobs((jobs) => [job, ...jobs]);
  await updateWorkspace({ status: "", chinesePrompt: job.prompt, error: "" });
}

async function updateGenerationJob(id, patch) {
  await mutateGenerationJobs((jobs) => jobs.map((job) => job.id === id ? { ...job, ...patch } : job));
}

async function mutateGenerationJobs(updater) {
  const result = await chrome.storage.local.get(VISION_WORKSPACE_KEY);
  const workspace = result[VISION_WORKSPACE_KEY] || {};
  const jobs = normalizeGenerationJobs(workspace);
  const nextJobs = updater(jobs).slice(0, 30);
  currentWorkspace = { ...workspace, generationJobs: nextJobs, generatedImageUrl: "", generatedSavedId: "" };
  await chrome.storage.local.set({ [VISION_WORKSPACE_KEY]: currentWorkspace });
}

function findGenerationJob(id) {
  return normalizeGenerationJobs(currentWorkspace).find((job) => job.id === id);
}

async function handleGenerationResultClick(event) {
  const button = event.target?.closest?.("[data-generation-action]");
  if (!button) return;
  const card = button.closest("[data-generation-id]");
  const job = findGenerationJob(card?.dataset.generationId);
  if (!job?.imageUrl) return;

  if (button.dataset.generationAction === "download") {
    await downloadImageUrl(job.imageUrl, job.prompt);
  }
  if (button.dataset.generationAction === "save") {
    await saveGenerationJob(job, button);
  }
}

function handleGenerationResultPreview(event) {
  const image = event.target?.closest?.(".generation-image");
  if (!image?.src) return;
  sendPagePreviewMessage(event.type === "pointermove" ? "MOVE_PAGE_IMAGE_PREVIEW" : "SHOW_PAGE_IMAGE_PREVIEW", image.src, getPreviewPointer(event, image));
}

function handleGenerationResultPreviewOut(event) {
  if (event.target?.closest?.(".generation-image")) hideGeneratedImagePreview();
}

async function downloadGeneratedImage() {
  const imageUrl = currentWorkspace?.generatedImageUrl || generatedImage.src;
  if (!imageUrl) return;
  await downloadImageUrl(imageUrl, chinesePrompt.value);
}

async function downloadImageUrl(imageUrl, prompt) {
  const originalText = downloadGeneratedButton.textContent;
  downloadGeneratedButton.disabled = true;
  downloadGeneratedButton.textContent = "下载中...";

  try {
    const filename = `${summarizePromptTitle(prompt) || "生成图片"}.png`;
    if (chrome.downloads?.download) {
      const downloadId = await chrome.downloads.download({
        url: imageUrl,
        filename: sanitizeDownloadFilename(filename),
        saveAs: false
      });
      await waitForDownloadComplete(downloadId);
    } else {
      const link = document.createElement("a");
      link.href = imageUrl;
      link.download = sanitizeDownloadFilename(filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
    }
    downloadGeneratedButton.textContent = "下载成功";
    showStatus(generatedStatus, "下载成功");
    showSideToast("下载完成");
  } catch (error) {
    downloadGeneratedButton.textContent = "下载失败";
    showStatus(generatedStatus, error?.message || "下载失败", true);
  }

  setTimeout(() => {
    downloadGeneratedButton.disabled = false;
    downloadGeneratedButton.textContent = originalText;
  }, 1400);
}

async function saveGeneratedImage() {
  const imageUrl = currentWorkspace?.generatedImageUrl || generatedImage.src;
  if (!imageUrl) return;
  const prompt = chinesePrompt.value.trim();
  await saveImageToLibrary({ imageUrl, prompt, provider: aiProvider.value });
}

async function saveGenerationJob(job, button) {
  const originalText = button.textContent;
  button.disabled = true;
  button.textContent = "保存中...";
  try {
    const saved = await saveImageToLibrary(job);
    await updateGenerationJob(job.id, { savedId: saved.id });
    button.textContent = "已保存";
  } catch (error) {
    button.textContent = "保存失败";
    showStatus(generatedStatus, error?.message || "保存失败", true);
  }
  setTimeout(() => {
    button.disabled = false;
    button.textContent = originalText;
  }, 1400);
}

async function saveImageToLibrary({ imageUrl, prompt, provider }) {
  const originalText = saveGeneratedButton.textContent;
  saveGeneratedButton.disabled = true;
  saveGeneratedButton.textContent = "保存中...";
  const now = Date.now();
  try {
    const saved = await upsertItem({
      id: `generated-${now}-${Math.random().toString(16).slice(2)}`,
      title: summarizePromptTitle(prompt) || "反推生成图片",
      prompt,
      folder: "反推生图",
      tags: ["反推", providerLabels[provider] || provider || aiProvider.value],
      imageUrl,
      sourceUrl: currentWorkspace?.sourceUrl || "侧边栏反推生图",
      createdAt: now,
      updatedAt: now
    });
    await updateWorkspace({ generatedSavedId: saved.id, chinesePrompt: prompt || chinesePrompt.value.trim() });
    saveGeneratedButton.textContent = "保存成功";
    showStatus(generatedStatus, "保存成功");
    return saved;
  } catch (error) {
    saveGeneratedButton.textContent = "保存失败";
    showStatus(generatedStatus, error?.message || "保存失败", true);
    setTimeout(() => {
      saveGeneratedButton.disabled = false;
      saveGeneratedButton.textContent = originalText;
    }, 1400);
    throw error;
  }
  setTimeout(() => {
    saveGeneratedButton.disabled = false;
    saveGeneratedButton.textContent = originalText;
  }, 1400);
}

async function waitForDownloadComplete(downloadId) {
  if (!chrome.downloads?.onChanged || !downloadId) return Promise.resolve();
  const existing = await chrome.downloads.search?.({ id: downloadId }).catch(() => []);
  const currentState = existing?.[0]?.state;
  if (currentState === "complete") return;
  if (currentState === "interrupted") throw new Error("下载被中断");
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      chrome.downloads.onChanged.removeListener(listener);
      resolve();
    }, 120000);
    const listener = (delta) => {
      if (delta.id !== downloadId || !delta.state?.current) return;
      if (delta.state.current === "complete") {
        clearTimeout(timer);
        chrome.downloads.onChanged.removeListener(listener);
        resolve();
      }
      if (delta.state.current === "interrupted") {
        clearTimeout(timer);
        chrome.downloads.onChanged.removeListener(listener);
        reject(new Error("下载被中断"));
      }
    };
    chrome.downloads.onChanged.addListener(listener);
  });
}

function sanitizeDownloadFilename(filename) {
  const name = String(filename || "生成图片.png")
    .replace(/[\\/:*?"<>|]+/g, "-")
    .replace(/\s+/g, " ")
    .trim();
  return name || "生成图片.png";
}

function summarizeText(text, limit = 120) {
  const value = String(text || "").replace(/\s+/g, " ").trim();
  return value.length > limit ? `${value.slice(0, limit)}...` : value;
}

function showGeneratedImagePreview(event) {
  const url = currentWorkspace?.generatedImageUrl || generatedImage.src;
  if (!url) return;
  sendPagePreviewMessage("SHOW_PAGE_IMAGE_PREVIEW", url, getPreviewPointer(event, generatedImage));
}

function moveGeneratedImagePreview(event) {
  const url = currentWorkspace?.generatedImageUrl || generatedImage.src;
  if (!url) return;
  sendPagePreviewMessage("MOVE_PAGE_IMAGE_PREVIEW", url, getPreviewPointer(event, generatedImage));
}

function hideGeneratedImagePreview() {
  sendPagePreviewMessage("HIDE_PAGE_IMAGE_PREVIEW");
}

function showSideToast(text) {
  const old = document.getElementById("sideToast");
  old?.remove();
  const node = document.createElement("div");
  node.id = "sideToast";
  node.className = "side-toast";
  node.textContent = text;
  document.body.appendChild(node);
  setTimeout(() => node.remove(), 1800);
}

async function updateWorkspace(patch) {
  currentWorkspace = { ...(currentWorkspace || {}), ...patch };
  await chrome.storage.local.set({ [VISION_WORKSPACE_KEY]: currentWorkspace });
}

async function copyText(text, success) {
  if (!text.trim()) return;
  await navigator.clipboard.writeText(text);
  const originalText = copyChineseButton.textContent;
  copyChineseButton.textContent = success;
  showStatus(generatedStatus, success);
  setTimeout(() => {
    copyChineseButton.textContent = originalText;
  }, 1400);
}

function showStatus(node, text, isError = false) {
  node.textContent = text || "";
  node.style.color = isError ? "#c0392b" : "#16845f";
}

function showTestStatus(text, isError = false) {
  modelTestStatus.hidden = false;
  modelTestStatus.textContent = text || "";
  modelTestStatus.classList.toggle("is-error", Boolean(isError));
  showStatus(settingsStatus, text || "", isError);
}
