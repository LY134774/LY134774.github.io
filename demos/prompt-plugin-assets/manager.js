let managerItems = [];
let selectedFolder = "全部";
let selectedTag = "全部";
let selectedId = "";
let settingsSaveTimer = null;

const folderList = document.getElementById("folderList");
const tagList = document.getElementById("tagList");
const promptList = document.getElementById("promptList");
const searchInput = document.getElementById("searchInput");
const pinFilter = document.getElementById("pinFilter");
const form = document.getElementById("detailForm");
const imagePreview = document.getElementById("imagePreview");

initManager();

showInstallWelcomeIfNeeded();

async function initManager() {
  managerItems = await getItems();
  await loadSettings();
  bindEvents();
  renderAll();
  selectItem(managerItems[0]?.id || "");
}

function bindEvents() {
  searchInput.addEventListener("input", renderList);
  pinFilter.addEventListener("change", renderList);
  document.getElementById("newItem").addEventListener("click", () => selectItem(""));
  document.getElementById("exportCsv").addEventListener("click", exportCsv);
  document.getElementById("importCsv").addEventListener("click", () => document.getElementById("csvFile").click());
  document.getElementById("csvFile").addEventListener("change", importCsv);
  document.getElementById("copyPrompt").addEventListener("click", copyCurrentPrompt);
  document.getElementById("deleteItem").addEventListener("click", deleteCurrentItem);
  document.getElementById("openAccountPage").addEventListener("click", openAccountPage);
  document.getElementById("logoutAccount").addEventListener("click", logoutSyncAccount);
  field("imageUrl").addEventListener("input", renderImagePreview);
  field("prompt").addEventListener("blur", fillAiTitleIfEmpty);

  ["floatingTool", "imageHoverPreview", "smartDetect"].forEach((id) => {
    document.getElementById(id).addEventListener("change", savePluginSettings);
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const item = readForm();
    if (!item.prompt.trim()) {
      alert("请填写提示词内容");
      return;
    }
    const saved = await upsertItem(item);
    selectedId = saved.id;
    managerItems = await getItems();
    renderAll();
    selectItem(saved.id);
  });
}

async function loadSettings() {
  const settings = await getSettings();
  Object.keys(settings).forEach((key) => {
    const input = document.getElementById(key);
    if (!input) return;
    if (input.type === "checkbox") input.checked = Boolean(settings[key]);
    else input.value = settings[key] || "";
  });
  await renderSyncStatus();
}

async function showInstallWelcomeIfNeeded() {
  const forceWelcome = new URLSearchParams(location.search).get("welcome") === "1";
  const result = await chrome.storage.local.get("promptLibShowInstallWelcome");
  if (!forceWelcome && !result.promptLibShowInstallWelcome) return;
  const modal = document.getElementById("welcomeModal");
  const confirmButton = document.getElementById("welcomeConfirm");
  if (!modal || !confirmButton || !modal.hidden) return;
  modal.hidden = false;
  const close = async () => {
    modal.hidden = true;
    await chrome.storage.local.set({ promptLibShowInstallWelcome: false });
  };
  confirmButton.addEventListener("click", close, { once: true });
  modal.addEventListener("click", (event) => {
    if (event.target === modal) close();
  });
}

async function savePluginSettings() {
  await saveSettings({
    floatingTool: document.getElementById("floatingTool").checked,
    imageHoverPreview: document.getElementById("imageHoverPreview").checked,
    smartDetect: document.getElementById("smartDetect").checked
  });
  clearTimeout(settingsSaveTimer);
}

function renderAll() {
  renderFolders();
  renderTags();
  renderFolderOptions();
  renderList();
}

function renderFolders() {
  const counts = managerItems.reduce((acc, item) => {
    acc[item.folder || "未分类"] = (acc[item.folder || "未分类"] || 0) + 1;
    return acc;
  }, { 全部: managerItems.length });

  const folders = ["全部", ...Object.keys(counts).filter((folder) => folder !== "全部").sort()];
  folderList.innerHTML = folders.map((folder) => `
    <button class="folder-button ${folder === selectedFolder ? "is-active" : ""}" data-folder="${escapeAttr(folder)}">
      <span>${escapeHtml(folder)}</span>
      <span class="folder-count">${counts[folder] || 0}</span>
    </button>
  `).join("");

  folderList.querySelectorAll("[data-folder]").forEach((button) => {
    button.addEventListener("click", () => {
      selectedFolder = button.dataset.folder;
      renderAll();
    });
  });
}

function renderTags() {
  const counts = managerItems.reduce((acc, item) => {
    (item.tags || []).forEach((tag) => {
      acc[tag] = (acc[tag] || 0) + 1;
    });
    return acc;
  }, { 全部: managerItems.length });

  const tags = ["全部", ...Object.keys(counts).filter((tag) => tag !== "全部").sort()];
  tagList.innerHTML = tags.map((tag) => `
    <button class="folder-button ${tag === selectedTag ? "is-active" : ""}" data-tag="${escapeAttr(tag)}">
      <span>${escapeHtml(tag)}</span>
      <span class="folder-count">${counts[tag] || 0}</span>
    </button>
  `).join("");

  tagList.querySelectorAll("[data-tag]").forEach((button) => {
    button.addEventListener("click", () => {
      selectedTag = button.dataset.tag;
      renderAll();
    });
  });
}

function renderFolderOptions() {
  const folders = [...new Set(managerItems.map((item) => item.folder || "未分类"))].sort();
  document.getElementById("folderOptions").innerHTML = folders.map((folder) => `<option value="${escapeAttr(folder)}"></option>`).join("");
}

function renderList() {
  const keyword = searchInput.value.trim().toLowerCase();
  const onlyPinned = pinFilter.value === "pinned";
  const filtered = managerItems
    .filter((item) => selectedFolder === "全部" || (item.folder || "未分类") === selectedFolder)
    .filter((item) => selectedTag === "全部" || (item.tags || []).includes(selectedTag))
    .filter((item) => !onlyPinned || item.pinned)
    .filter((item) => matchItem(item, keyword))
    .sort(sortItems);

  if (!filtered.length) {
    promptList.innerHTML = `<div class="empty">这里还没有提示词。可以点“新建提示词”，或者在网页里选中文字后右键收藏。</div>`;
    return;
  }

  promptList.innerHTML = filtered.map(renderCard).join("");
  promptList.querySelectorAll("[data-id]").forEach((card) => {
    card.addEventListener("click", () => selectItem(card.dataset.id));
  });
}

function renderCard(item) {
  const image = item.imageUrl ? `<img class="thumb" src="${escapeAttr(item.imageUrl)}" alt="">` : `<div class="thumb"></div>`;
  const tags = [tagHtml(item.folder, "folder"), ...item.tags.slice(0, 3).map((tag) => tagHtml(tag))].join("");
  return `
    <article class="prompt-card ${item.id === selectedId ? "is-active" : ""}" data-id="${escapeAttr(item.id)}">
      ${image}
      <div class="prompt-main">
        <div class="prompt-title-row">
          <div class="prompt-title">${item.pinned ? "★ " : ""}${escapeHtml(item.title)}</div>
        </div>
        <div class="prompt-text">${escapeHtml(item.prompt || "未填写提示词")}</div>
        <div class="tags">${tags}</div>
      </div>
    </article>
  `;
}

function selectItem(id) {
  selectedId = id || "";
  const item = managerItems.find((current) => current.id === selectedId);
  form.reset();
  field("id").value = item?.id || "";
  field("title").value = item?.title || "";
  field("prompt").value = item?.prompt || "";
  field("folder").value = item?.folder || "未分类";
  field("tags").value = item?.tags?.join(", ") || "";
  field("imageUrl").value = item?.imageUrl || "";
  field("sourceUrl").value = item?.sourceUrl || "";
  field("pinned").checked = Boolean(item?.pinned);
  document.getElementById("detailTitle").textContent = item ? "编辑提示词" : "新建提示词";
  document.getElementById("deleteItem").disabled = !item;
  document.getElementById("copyPrompt").disabled = !item?.prompt;
  renderImagePreview();
  renderList();
}

function readForm() {
  const current = managerItems.find((item) => item.id === field("id").value);
  const prompt = field("prompt").value;
  const title = field("title").value.trim() || summarizePromptTitle(prompt);
  return {
    ...current,
    id: field("id").value,
    title,
    prompt,
    folder: field("folder").value || "未分类",
    tags: field("tags").value.split(/[,，]/).map((tag) => tag.trim()).filter(Boolean),
    imageUrl: field("imageUrl").value,
    sourceUrl: field("sourceUrl").value,
    pinned: field("pinned").checked
  };
}

function fillAiTitleIfEmpty() {
  if (field("title").value.trim()) return;
  const title = summarizePromptTitle(field("prompt").value);
  if (title && title !== "未命名提示词") field("title").value = title;
}

function renderImagePreview() {
  const url = field("imageUrl").value.trim();
  if (!url) {
    imagePreview.style.display = "none";
    imagePreview.innerHTML = "";
    return;
  }
  imagePreview.style.display = "block";
  imagePreview.innerHTML = `<img src="${escapeAttr(url)}" alt="">`;
}

async function copyCurrentPrompt() {
  const item = readForm();
  if (!item.prompt.trim()) return;
  await navigator.clipboard.writeText(item.prompt);
  if (item.id) await markUsed(item.id);
  document.getElementById("copyPrompt").textContent = "已复制";
  setTimeout(() => document.getElementById("copyPrompt").textContent = "复制", 1000);
}

async function deleteCurrentItem() {
  if (!field("id").value) return;
  if (!confirm("确定删除这条提示词吗？")) return;
  await deleteItem(field("id").value);
  managerItems = await getItems();
  renderAll();
  selectItem(managerItems[0]?.id || "");
}

function openAccountPage() {
  chrome.tabs.create({ url: chrome.runtime.getURL("src/account.html") });
}

async function logoutSyncAccount() {
  await logoutAccount();
  await renderSyncStatus();
}

async function renderSyncStatus(metaOverride = null) {
  const settings = await getSettings();
  const accountMeta = metaOverride || await getAccountSyncMeta();
  const status = document.getElementById("syncStatus");
  const email = settings.syncEmail;
  if (!settings.syncToken) {
    const serviceReady = await checkSyncService();
    status.textContent = serviceReady
      ? "未登录。登录后会自动同步全部内容。"
      : "未登录。登录后会自动同步全部内容。若登录失败，请检查网络或同步服务地址。";
    return;
  }
  const lastSync = (accountMeta?.updatedAt || settings.lastSyncAt) ? new Date(accountMeta?.updatedAt || settings.lastSyncAt).toLocaleString() : "尚未同步";
  const count = accountMeta?.itemCount ?? managerItems.length;
  status.textContent = `已登录：${email || "未知账号"}。已同步 ${count} 条，最近同步：${lastSync}。`;
}

function matchItem(item, keyword) {
  if (!keyword) return true;
  return [
    item.title,
    item.prompt,
    item.folder,
    ...(item.tags || [])
  ].join(" ").toLowerCase().includes(keyword);
}

function sortItems(a, b) {
  return (b.createdAt || 0) - (a.createdAt || 0);
}

async function exportCsv() {
  const items = await getItems();
  const header = ["标题", "提示词", "分类", "标签", "图片", "来源", "创建时间"];
  const rows = items.map((item) => [
    item.title,
    item.prompt,
    item.folder,
    item.tags.join("|"),
    item.imageUrl,
    item.sourceUrl,
    new Date(item.createdAt).toLocaleString()
  ]);
  const csv = [header, ...rows].map((row) => row.map(csvCell).join(",")).join("\n");
  const blob = new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "AI提示词收藏库.csv";
  a.click();
  URL.revokeObjectURL(url);
}

async function importCsv(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  const text = await file.text();
  const rows = parseCsv(text).filter((row) => row.some((cell) => cell.trim()));
  const body = rows[0]?.[0]?.includes("标题") ? rows.slice(1) : rows;
  const now = Date.now();
  const imported = body.map((row, index) => ({
    id: `import-${now}-${index}`,
    title: row[0]?.trim() || "导入的提示词",
    prompt: row[1]?.trim() || "",
    folder: row[2]?.trim() || "未分类",
    tags: (row[3] || "").split(/[|,，]/).map((tag) => tag.trim()).filter(Boolean),
    imageUrl: row[4]?.trim() || "",
    sourceUrl: row[5]?.trim() || "CSV 导入",
    pinned: false,
    createdAt: now,
    updatedAt: now,
    usedAt: 0
  })).filter((item) => item.prompt || item.imageUrl);

  if (!imported.length) {
    alert("没有识别到可导入的提示词");
    event.target.value = "";
    return;
  }

  const current = await getItems();
  await saveItems([...imported, ...current]);
  managerItems = await getItems();
  renderAll();
  selectItem(imported[0].id);
  event.target.value = "";
}

function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let inQuotes = false;
  const source = text.replace(/^\ufeff/, "");

  for (let index = 0; index < source.length; index += 1) {
    const char = source[index];
    const next = source[index + 1];
    if (char === '"' && inQuotes && next === '"') {
      cell += '"';
      index += 1;
    } else if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === "," && !inQuotes) {
      row.push(cell);
      cell = "";
    } else if ((char === "\n" || char === "\r") && !inQuotes) {
      if (char === "\r" && next === "\n") index += 1;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += char;
    }
  }

  row.push(cell);
  rows.push(row);
  return rows;
}

function csvCell(value) {
  return `"${String(value || "").replace(/"/g, '""')}"`;
}

function tagHtml(text, type = "") {
  return `<span class="tag ${type}">${escapeHtml(text || "未分类")}</span>`;
}

function escapeHtml(value) {
  return String(value || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function escapeAttr(value) {
  return escapeHtml(value).replace(/"/g, "&quot;");
}

function field(name) {
  return form.elements.namedItem(name);
}


// === Demo Shell Extensions (Live sync with Sidepanel/Account + Image Lightbox + Quick Folder) ===
chrome.storage.onChanged.addListener(async (changes, areaName) => {
  if (areaName !== "local") return;
  if (changes.promptLibItems) {
    managerItems = await getItems();
    renderAll();
    if (selectedId && !managerItems.some((it) => it.id === selectedId)) {
      selectItem(managerItems[0]?.id || "");
    }
  }
  if (changes.promptLibSettings) {
    await loadSettings();
  }
});

imagePreview?.addEventListener("click", (event) => {
  const img = event.target.closest("img");
  if (!img || !img.src) return;
  const lb = document.getElementById("demoImageLightbox");
  const lbImg = document.getElementById("demoLightboxImg");
  if (!lb || !lbImg) return;
  lbImg.src = img.src;
  lb.hidden = false;
});

document.getElementById("addFolderBtn")?.addEventListener("click", async () => {
  const name = window.prompt("请输入新文件夹名称：", "灵感收集");
  if (!name || !name.trim()) return;
  const folder = name.trim();
  const saved = await upsertItem({
    title: `${folder} · 示例提示词`,
    prompt: `围绕「${folder}」整理的提示词模板：明确主体、风格、镜头与输出格式，方便一键复用。`,
    folder,
    tags: [folder, "新建分类"],
    sourceUrl: "手动新建分类"
  });
  managerItems = await getItems();
  selectedFolder = folder;
  renderAll();
  selectItem(saved.id);
});
