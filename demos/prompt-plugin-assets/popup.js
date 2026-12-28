let popupItems = [];
const list = document.getElementById("list");
const searchInput = document.getElementById("searchInput");
const imageHoverPreview = document.getElementById("imageHoverPreview");
const detailModal = document.getElementById("detailModal");
const resizeHandle = document.getElementById("resizeHandle");
const isSidePanel = document.body.classList.contains("side-panel");
let copiedItemId = "";
let resizeStartY = 0;
let resizeStartHeight = 0;

initPopup();

async function initPopup() {
  const settings = await getSettings();
  if (!isSidePanel) applyPopupHeight(settings.popupHeight);
  popupItems = await getItems();
  renderPopup();

  searchInput.addEventListener("input", renderPopup);
  document.getElementById("openManager").addEventListener("click", () => chrome.runtime.openOptionsPage());
  document.getElementById("newPrompt").addEventListener("click", () => chrome.runtime.openOptionsPage());
  document.getElementById("exportCsv").addEventListener("click", exportCsv);
  resizeHandle?.addEventListener("pointerdown", startResize);
  detailModal.addEventListener("click", closeDetailOnBackdrop);
  chrome.storage.onChanged.addListener(async (changes, areaName) => {
    if (areaName !== "local" || !changes.promptLibItems) return;
    popupItems = await getItems();
    renderPopup();
  });

  if (isSidePanel) {
    chrome.runtime.sendMessage({ type: "LIBRARY_PANEL_READY" }).catch?.(() => {});
    chrome.runtime.onMessage.addListener((message) => {
      if (message?.type !== "CLOSE_LIBRARY_PANEL") return;
      chrome.runtime.sendMessage({ type: "LIBRARY_PANEL_CLOSED" }).catch?.(() => {});
      window.close();
    });
    window.addEventListener("pagehide", () => {
      chrome.runtime.sendMessage({ type: "LIBRARY_PANEL_CLOSED" }).catch?.(() => {});
    });
  }
}

function renderPopup() {
  const keyword = searchInput.value.trim().toLowerCase();
  const filtered = popupItems
    .filter((item) => matchItem(item, keyword))
    .sort(sortItems)
    .slice(0, 20);

  if (!filtered.length) {
    list.innerHTML = `<div class="empty">还没有找到内容。可以先在网页选中文字或图片，右键保存到提示词收藏工具。</div>`;
    return;
  }

  list.innerHTML = filtered.map(renderCard).join("");
  list.querySelectorAll("[data-copy]").forEach((button) => {
    button.addEventListener("click", async (event) => {
      event.stopPropagation();
      const item = popupItems.find((current) => current.id === button.dataset.copy);
      if (!item) return;
      await navigator.clipboard.writeText(item.prompt);
      copiedItemId = item.id;
      renderPopup();
      await markUsed(item.id);
      setTimeout(() => {
        if (copiedItemId !== item.id) return;
        copiedItemId = "";
        renderPopup();
      }, 1500);
    });
  });

  list.querySelectorAll("[data-pin]").forEach((button) => {
    button.addEventListener("click", async (event) => {
      event.stopPropagation();
      const item = popupItems.find((current) => current.id === button.dataset.pin);
      if (!item) return;
      await upsertItem({ ...item, pinned: !item.pinned });
      popupItems = await getItems();
      renderPopup();
    });
  });

  list.querySelectorAll("[data-id]").forEach((card) => {
    card.addEventListener("dblclick", () => {
      const item = popupItems.find((current) => current.id === card.dataset.id);
      if (item) openDetail(item);
    });
  });

  list.querySelectorAll("[data-preview]").forEach((thumb) => {
    thumb.addEventListener("mouseenter", (event) => showImagePreview(thumb, event));
    thumb.addEventListener("mousemove", (event) => moveImagePreview(thumb, event));
    thumb.addEventListener("mouseleave", hideImagePreview);
    thumb.addEventListener("pointerleave", hideImagePreview);
    thumb.addEventListener("pointercancel", hideImagePreview);
  });
}

function renderCard(item) {
  const image = item.imageUrl
    ? `<img class="thumb" src="${escapeAttr(item.imageUrl)}" alt="" data-preview="${escapeAttr(item.imageUrl)}">`
    : `<div class="thumb"></div>`;
  const tags = [tagHtml(item.folder, "folder"), ...item.tags.slice(0, 3).map((tag) => tagHtml(tag))].join("");
  return `
    <article class="prompt-card" data-id="${escapeAttr(item.id)}" title="双击查看完整内容">
      ${image}
      <div class="prompt-main">
        <div class="prompt-title-row">
          <div class="prompt-title">${escapeHtml(item.title)}</div>
        </div>
        <div class="prompt-text">${escapeHtml(item.prompt || "未填写提示词")}</div>
        <div class="tags">${tags}</div>
      </div>
      <div class="prompt-card-tools">
        <button class="icon-button" data-pin="${item.id}" title="置顶">${item.pinned ? "★" : "☆"}</button>
        <div class="card-actions">
          <button class="copy ${copiedItemId === item.id ? "is-copied" : ""}" data-copy="${item.id}">${copiedItemId === item.id ? "已复制" : "复制"}</button>
        </div>
      </div>
    </article>
  `;
}

function showImagePreview(thumb, event) {
  const url = thumb.dataset.preview;
  if (!isPreviewableImageUrl(url)) return;
  if (isSidePanel) {
    sendPagePreviewMessage("SHOW_PAGE_IMAGE_PREVIEW", url, getPreviewPointer(event, thumb));
    return;
  } else {
    const rect = thumb.getBoundingClientRect();
    const previewWidth = window.innerWidth - 8;
    const previewHeight = window.innerHeight - 8;
    const left = Math.min(rect.right + 8, window.innerWidth - previewWidth - 4);
    const top = Math.min(Math.max(4, rect.top), window.innerHeight - previewHeight - 4);
    imageHoverPreview.style.left = `${Math.max(8, left)}px`;
    imageHoverPreview.style.top = `${Math.max(8, top)}px`;
  }
  imageHoverPreview.innerHTML = `
    <div class="popup-preview-image-wrap">
      <img src="${escapeAttr(url)}" alt="">
      <span class="popup-image-size-badge"></span>
    </div>
  `;
  bindPopupImageSizeBadge(imageHoverPreview.querySelector("img"), imageHoverPreview.querySelector(".popup-image-size-badge"));
  imageHoverPreview.hidden = false;
}

function moveImagePreview(thumb, event) {
  const url = thumb.dataset.preview;
  if (!isPreviewableImageUrl(url) || !isSidePanel) return;
  sendPagePreviewMessage("MOVE_PAGE_IMAGE_PREVIEW", url, getPreviewPointer(event, thumb));
}

function hideImagePreview() {
  if (isSidePanel) {
    sendPagePreviewMessage("HIDE_PAGE_IMAGE_PREVIEW");
    return;
  }
  imageHoverPreview.hidden = true;
  imageHoverPreview.innerHTML = "";
}

function getPreviewPointer(event, sourceElement = null) {
  const sourceRect = sourceElement?.getBoundingClientRect?.();
  const viewportScreenX = (event?.screenX || 0) - (event?.clientX || 0);
  const viewportScreenY = (event?.screenY || 0) - (event?.clientY || 0);
  return {
    clientX: event?.clientX || 0,
    clientY: event?.clientY || 0,
    screenX: event?.screenX || 0,
    screenY: event?.screenY || 0,
    sourceRect: sourceRect
      ? {
          left: sourceRect.left,
          right: sourceRect.right,
          top: sourceRect.top,
          bottom: sourceRect.bottom,
          width: sourceRect.width,
          height: sourceRect.height
        }
      : null,
    sourceRectScreen: sourceRect
      ? {
          left: viewportScreenX + sourceRect.left,
          right: viewportScreenX + sourceRect.right,
          top: viewportScreenY + sourceRect.top,
          bottom: viewportScreenY + sourceRect.bottom,
          width: sourceRect.width,
          height: sourceRect.height
        }
      : null
  };
}

function sendPagePreviewMessage(type, imageUrl = "", pointer = null) {
  try {
    const result = chrome.runtime.sendMessage({ type, imageUrl, pointer });
    result?.catch?.(() => {});
  } catch (error) {
    // Some Chrome pages cannot receive extension messages.
  }
}

function isPreviewableImageUrl(url) {
  if (!url) return false;
  const value = String(url).trim().toLowerCase();
  if (value.startsWith("data:image/")) {
    return true;
  }
  if (value.startsWith("blob:")) return true;

  let pathname = value;
  let contentTypeHint = "";
  try {
    const parsed = new URL(value, location.href);
    pathname = parsed.pathname.toLowerCase();
    contentTypeHint = `${parsed.searchParams.get("format") || ""} ${parsed.searchParams.get("fm") || ""} ${parsed.searchParams.get("type") || ""}`.toLowerCase();
  } catch (error) {
    pathname = value.split(/[?#]/)[0];
  }

  if (/\.svgz?$/.test(pathname) || contentTypeHint.includes("svg")) return false;
  if (/\.(jpe?g|png|gif|bmp|webp)$/.test(pathname)) return true;
  if (/\b(jpe?g|png|gif|bmp|webp)\b/.test(contentTypeHint)) return true;
  if (/\/(image|img|photo|photos|media|pic|picture|thumbnail|thumb|cdn-cgi\/image)\//.test(pathname)) return true;

  return /^https?:\/\//.test(value);
}

function bindPopupImageSizeBadge(image, badge) {
  if (!image || !badge) return;
  const update = () => {
    const width = image.naturalWidth || 0;
    const height = image.naturalHeight || 0;
    if (!width || !height) {
      badge.hidden = true;
      return;
    }
    badge.textContent = `${width} * ${height}`;
    badge.hidden = false;
  };
  if (image.complete) update();
  image.addEventListener("load", update, { once: true });
  image.addEventListener("error", () => {
    badge.hidden = true;
  }, { once: true });
}

function openDetail(item) {
  const image = item.imageUrl ? `<img src="${escapeAttr(item.imageUrl)}" alt="">` : "";
  const tags = [tagHtml(item.folder, "folder"), ...(item.tags || []).map((tag) => tagHtml(tag))].join("");
  detailModal.innerHTML = `
    <article class="detail-card">
      <header>
        <h2>${escapeHtml(item.title)}</h2>
        <button class="close" data-close title="关闭">×</button>
      </header>
      <div class="detail-body">
        ${image}
        <div class="tags">${tags}</div>
        <pre class="detail-prompt">${escapeHtml(item.prompt || "未填写提示词")}</pre>
        ${item.sourceUrl ? `<div class="prompt-text">来源：${escapeHtml(item.sourceUrl)}</div>` : ""}
      </div>
      <div class="detail-actions">
        <button class="danger-button detail-delete-button" data-detail-delete="${escapeAttr(item.id)}">删除</button>
        <button class="text-button" data-close>关闭</button>
        <button class="primary-button" data-detail-copy="${escapeAttr(item.id)}">复制</button>
      </div>
    </article>
  `;
  detailModal.hidden = false;
  detailModal.querySelectorAll("[data-close]").forEach((button) => {
    button.addEventListener("click", () => detailModal.hidden = true);
  });
  detailModal.querySelector("[data-detail-copy]").addEventListener("click", async (event) => {
    await navigator.clipboard.writeText(item.prompt || "");
    await markUsed(item.id);
    event.target.textContent = "已复制";
    setTimeout(() => event.target.textContent = "复制", 1000);
  });
  detailModal.querySelector("[data-detail-delete]").addEventListener("click", async () => {
    if (!confirm("确定删除这条提示词吗？")) return;
    await deleteItem(item.id);
    popupItems = await getItems();
    detailModal.hidden = true;
    renderPopup();
  });
}

function closeDetailOnBackdrop(event) {
  if (event.target === detailModal) detailModal.hidden = true;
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

function startResize(event) {
  if (!resizeHandle) return;
  resizeStartY = event.clientY;
  resizeStartHeight = document.body.getBoundingClientRect().height;
  resizeHandle.setPointerCapture(event.pointerId);
  resizeHandle.addEventListener("pointermove", moveResize);
  resizeHandle.addEventListener("pointerup", stopResize, { once: true });
  resizeHandle.addEventListener("pointercancel", stopResize, { once: true });
}

function moveResize(event) {
  const nextHeight = clamp(resizeStartHeight + event.clientY - resizeStartY, 420, 760);
  applyPopupHeight(nextHeight);
}

async function stopResize(event) {
  resizeHandle.releasePointerCapture?.(event.pointerId);
  resizeHandle.removeEventListener("pointermove", moveResize);
  const height = Math.round(document.body.getBoundingClientRect().height);
  await saveSettings({ popupHeight: height });
}

function applyPopupHeight(height) {
  const nextHeight = clamp(Number(height) || 560, 420, 760);
  document.body.style.height = `${nextHeight}px`;
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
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
