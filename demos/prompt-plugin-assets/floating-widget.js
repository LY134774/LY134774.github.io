(() => {
  "use strict";

  const ICON_URL = "./prompt-plugin-assets/brand-icon.svg";
  const POS_KEY = "promptLibFloatingPos";

  let fpItems = [];
  let fpOpen = false;
  let fpFolder = "全部";
  let fpOnlyPinned = false;
  let fpKeyword = "";
  let fpCopiedId = "";
  let hoverHideTimer = null;
  let selectedTextCache = "";

  function escHtml(v) {
    return String(v || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  function escAttr(v) {
    return escHtml(v).replace(/"/g, "&quot;");
  }

  function clamp(val, min, max) {
    if (max < min) return min;
    return Math.max(min, Math.min(max, val));
  }

  function showToast(text) {
    const el = document.getElementById("demoToast");
    if (!el) return;
    el.textContent = text;
    el.classList.add("show");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.remove("show"), 2000);
  }

  function guessFolder(text) {
    const t = String(text || "").toLowerCase();
    if (/产品|商品|电商|香水|商业|product|commercial/.test(t)) return "产品图";
    if (/人物|头像|人像|肖像|portrait|character/.test(t)) return "人物";
    if (/场景|森林|城市|建筑|forest|scene/.test(t)) return "场景";
    if (/视频|运镜|分镜|dolly|video|shot/.test(t)) return "视频";
    if (/文案|脚本|口播|copywriting/.test(t)) return "文案";
    if (/代码|重构|架构|性能|code|review/.test(t)) return "编程";
    return "未分类";
  }

  function guessTags(text) {
    const t = String(text || "").toLowerCase();
    const rules = [
      ["写实", /写实|realistic|photo/],
      ["电影感", /电影|cinematic|35mm/],
      ["赛博朋克", /赛博|cyberpunk|neon/],
      ["高级感", /高级|luxury|premium|极简/],
      ["电商", /电商|商业|product|commercial/],
      ["分镜", /分镜|运镜|dolly|shot/],
      ["口播脚本", /口播|脚本|文案/],
      ["代码审查", /代码|架构|重构/]
    ];
    const matched = rules.filter(([, p]) => p.test(t)).map(([name]) => name).slice(0, 4);
    return matched.length ? matched : ["网页收藏"];
  }

  function summarizeTitle(prompt) {
    if (typeof window.summarizePromptTitle === "function") return window.summarizePromptTitle(prompt);
    const clean = String(prompt || "").replace(/\s+/g, " ").trim();
    return clean ? (clean.length > 18 ? clean.slice(0, 18) + "..." : clean) : "网页收藏提示词";
  }

  // === 1. Floating Ball (1:1 from content.js + left/right edge snap) ===
  function createFloatingTool() {
    if (document.getElementById("prompt-floating-tool")) return;

    const tool = document.createElement("div");
    tool.id = "prompt-floating-tool";
    tool.innerHTML = `
      <button id="floatingBallBtn" class="prompt-tool-main" type="button" title="拖拽可贴边吸附 · 点击呼出悬浮提示词面板" aria-label="AI 提示词悬浮球"></button>
      <span class="prompt-tool-label">悬浮球</span>
    `;
    document.body.appendChild(tool);

    const panel = document.createElement("aside");
    panel.id = "prompt-floating-panel";
    panel.hidden = true;
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-label", "悬浮快捷提示词面板");
    panel.innerHTML = `
      <div class="fp-head">
        <div class="fp-brand">
          <img src="${ICON_URL}" alt="">
          <span>悬浮快捷词库</span>
        </div>
        <div class="fp-head-actions">
          <button id="fpOpenWebpageBtn" class="fp-mini-btn" type="button" title="打开模拟 AI 网页体验一键填入">网页演示</button>
          <button id="fpOpenSidepanelBtn" class="fp-mini-btn" type="button">侧边栏</button>
          <button id="fpOpenManagerBtn" class="fp-mini-btn" type="button">管理台</button>
          <button id="fpCloseBtn" class="fp-mini-btn" type="button" aria-label="收起悬浮面板">×</button>
        </div>
      </div>
      <div class="fp-controls">
        <div class="fp-search-row">
          <input id="fpSearchInput" type="search" placeholder="快速搜索提示词、标签或分类...">
          <button id="fpPinToggle" class="fp-pin-toggle" type="button">★ 置顶</button>
        </div>
        <div id="fpFolderChips" class="fp-folder-chips"></div>
      </div>
      <div id="fpList" class="fp-list"></div>
      <div class="fp-foot">
        <span id="fpCountText">共 0 条提示词</span>
        <button id="fpQuickCollectBtn" class="fp-mini-btn" type="button">+ 快速收藏</button>
      </div>
    `;
    document.body.appendChild(panel);

    const btn = tool.querySelector("#floatingBallBtn");
    let dragging = false;
    let moved = false;
    let pointerId = null;
    let startX = 0;
    let startY = 0;
    let startLeft = 0;
    let startTop = 0;

    function applyPos(side, top) {
      const safeTop = clamp(Number(top) || Math.round(window.innerHeight * 0.42), 68, window.innerHeight - 76);
      tool.dataset.side = side === "left" ? "left" : "right";
      tool.style.top = `${safeTop}px`;
      if (tool.dataset.side === "left") {
        tool.style.left = "10px";
        tool.style.right = "auto";
      } else {
        tool.style.left = "auto";
        tool.style.right = "10px";
      }
      if (fpOpen) positionFloatingPanel();
    }

    chrome.storage.local.get(POS_KEY).then((res) => {
      const saved = res?.[POS_KEY];
      applyPos(saved?.side || "right", saved?.top ?? Math.round(window.innerHeight * 0.42));
    });

    const onMove = (e) => {
      if (!dragging || e.pointerId !== pointerId) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      if (Math.abs(dx) > 4 || Math.abs(dy) > 4) moved = true;
      if (!moved) return;
      e.preventDefault();
      tool.classList.remove("is-snapping");
      const nextLeft = clamp(startLeft + dx, 8, window.innerWidth - 56);
      const nextTop = clamp(startTop + dy, 68, window.innerHeight - 76);
      tool.style.left = `${nextLeft}px`;
      tool.style.right = "auto";
      tool.style.top = `${nextTop}px`;
      if (fpOpen) positionFloatingPanel();
    };

    const onUp = async (e) => {
      if (!dragging || e.pointerId !== pointerId) return;
      dragging = false;
      pointerId = null;
      tool.classList.remove("is-dragging");
      btn.releasePointerCapture?.(e.pointerId);
      document.removeEventListener("pointermove", onMove, true);
      document.removeEventListener("pointerup", onUp, true);
      document.removeEventListener("pointercancel", onUp, true);
      if (!moved) return;

      tool.dataset.dragged = "true";
      const rect = tool.getBoundingClientRect();
      const side = rect.left + rect.width / 2 < window.innerWidth / 2 ? "left" : "right";
      tool.classList.add("is-snapping");
      applyPos(side, rect.top);
      await chrome.storage.local.set({ [POS_KEY]: { side, top: Math.round(rect.top) } });
      showToast(side === "left" ? "悬浮球已吸附至左侧边缘" : "悬浮球已吸附至右侧边缘");
    };

    btn.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      dragging = true;
      moved = false;
      pointerId = e.pointerId;
      const rect = tool.getBoundingClientRect();
      startX = e.clientX;
      startY = e.clientY;
      startLeft = rect.left;
      startTop = rect.top;
      btn.setPointerCapture?.(pointerId);
      tool.classList.add("is-dragging");
      document.addEventListener("pointermove", onMove, true);
      document.addEventListener("pointerup", onUp, true);
      document.addEventListener("pointercancel", onUp, true);
    });

    btn.addEventListener("click", (e) => {
      if (tool.dataset.dragged === "true") {
        tool.dataset.dragged = "";
        e.preventDefault();
        return;
      }
      toggleFloatingPanel();
    });

    window.addEventListener("resize", () => {
      const rect = tool.getBoundingClientRect();
      applyPos(tool.dataset.side || "right", rect.top);
    });

    // Panel controls
    panel.querySelector("#fpCloseBtn").addEventListener("click", () => toggleFloatingPanel(false));
    panel.querySelector("#fpSearchInput").addEventListener("input", (e) => {
      fpKeyword = e.target.value.trim().toLowerCase();
      renderFloatingPanel();
    });
    panel.querySelector("#fpPinToggle").addEventListener("click", (e) => {
      fpOnlyPinned = !fpOnlyPinned;
      e.currentTarget.classList.toggle("is-active", fpOnlyPinned);
      renderFloatingPanel();
    });
    panel.querySelector("#fpOpenWebpageBtn").addEventListener("click", () => {
      window.__PROMPT_DEMO_OPEN_WEBPAGE__?.();
      positionFloatingPanel();
    });
    panel.querySelector("#fpOpenSidepanelBtn").addEventListener("click", () => {
      toggleFloatingPanel(false);
      window.__PROMPT_DEMO_OPEN_SIDEPANEL__?.();
    });
    panel.querySelector("#fpOpenManagerBtn").addEventListener("click", () => {
      toggleFloatingPanel(false);
      window.__PROMPT_DEMO_OPEN_MANAGER__?.();
    });
    panel.querySelector("#fpQuickCollectBtn").addEventListener("click", () => {
      openFloatingSaveModal({
        prompt: window.getSelection()?.toString()?.trim() || document.getElementById("simAiInput")?.value?.trim() || "",
        imageUrl: "",
        sourceUrl: "模拟 AI 创作网页 · 快捷收藏"
      });
    });
  }

  function positionFloatingPanel() {
    const tool = document.getElementById("prompt-floating-tool");
    const panel = document.getElementById("prompt-floating-panel");
    if (!tool || !panel) return;
    const rect = tool.getBoundingClientRect();
    const pw = Math.min(368, window.innerWidth - 24);
    const ph = Math.min(560, window.innerHeight - 96);
    const isLeft = (tool.dataset.side || "right") === "left";
    const left = isLeft ? Math.min(rect.right + 12, window.innerWidth - pw - 12) : Math.max(12, rect.left - pw - 12);
    const top = clamp(rect.top - 110, 68, window.innerHeight - ph - 14);
    panel.style.left = `${left}px`;
    panel.style.top = `${top}px`;
  }

  function toggleFloatingPanel(force) {
    const panel = document.getElementById("prompt-floating-panel");
    if (!panel) return;
    fpOpen = typeof force === "boolean" ? force : !fpOpen;
    panel.hidden = !fpOpen;
    if (fpOpen) {
      refreshFloatingItems().then(() => {
        renderFloatingPanel();
        positionFloatingPanel();
      });
    }
  }
  window.__PROMPT_DEMO_TOGGLE_FLOAT_PANEL__ = toggleFloatingPanel;

  async function refreshFloatingItems() {
    fpItems = typeof window.getItems === "function" ? await window.getItems() : [];
    if (fpOpen) renderFloatingPanel();
  }

  function renderFloatingPanel() {
    const chipsEl = document.getElementById("fpFolderChips");
    const listEl = document.getElementById("fpList");
    const countEl = document.getElementById("fpCountText");
    if (!chipsEl || !listEl) return;

    const folders = ["全部", ...new Set(fpItems.map((it) => it.folder || "未分类"))];
    if (!folders.includes(fpFolder)) fpFolder = "全部";
    chipsEl.innerHTML = folders
      .map((f) => `<button type="button" class="fp-chip ${f === fpFolder ? "is-active" : ""}" data-fp-folder="${escAttr(f)}">${escHtml(f)}</button>`)
      .join("");
    chipsEl.querySelectorAll("[data-fp-folder]").forEach((btn) => {
      btn.addEventListener("click", () => {
        fpFolder = btn.dataset.fpFolder;
        renderFloatingPanel();
      });
    });

    const filtered = fpItems
      .filter((it) => fpFolder === "全部" || (it.folder || "未分类") === fpFolder)
      .filter((it) => !fpOnlyPinned || it.pinned)
      .filter((it) => {
        if (!fpKeyword) return true;
        return [it.title, it.prompt, it.folder, ...(it.tags || [])].join(" ").toLowerCase().includes(fpKeyword);
      })
      .sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || (b.createdAt || 0) - (a.createdAt || 0));

    if (countEl) countEl.textContent = `显示 ${filtered.length} / ${fpItems.length} 条提示词`;

    if (!filtered.length) {
      listEl.innerHTML = `<div class="empty" style="min-height:110px;font-size:12px">没有匹配的提示词，可调整筛选或点击右下角快速收藏。</div>`;
      return;
    }

    listEl.innerHTML = filtered
      .map(
        (it) => `
      <article class="fp-card" data-fp-id="${escAttr(it.id)}">
        <div class="fp-card-top">
          <div class="fp-card-title">${it.pinned ? "★ " : ""}${escHtml(it.title)}</div>
        </div>
        <div class="fp-card-prompt">${escHtml(it.prompt)}</div>
        <div class="fp-card-foot">
          <div class="tags">
            <span class="tag folder">${escHtml(it.folder || "未分类")}</span>
            ${(it.tags || []).slice(0, 2).map((t) => `<span class="tag">${escHtml(t)}</span>`).join("")}
          </div>
          <div class="fp-card-btns">
            <button type="button" class="fp-copy-btn ${fpCopiedId === it.id ? "is-copied" : ""}" data-fp-copy="${escAttr(it.id)}">${fpCopiedId === it.id ? "已复制" : "复制"}</button>
            <button type="button" class="fp-fill-btn" data-fp-fill="${escAttr(it.id)}">一键填入</button>
          </div>
        </div>
      </article>`
      )
      .join("");

    listEl.querySelectorAll("[data-fp-copy]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const item = fpItems.find((x) => x.id === btn.dataset.fpCopy);
        if (!item) return;
        await navigator.clipboard.writeText(item.prompt || "");
        fpCopiedId = item.id;
        renderFloatingPanel();
        showToast("提示词已复制到剪贴板");
        setTimeout(() => {
          if (fpCopiedId === item.id) {
            fpCopiedId = "";
            if (fpOpen) renderFloatingPanel();
          }
        }, 1400);
      });
    });

    listEl.querySelectorAll("[data-fp-fill]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const item = fpItems.find((x) => x.id === btn.dataset.fpFill);
        if (!item) return;
        fillPromptIntoSimulatedPage(item);
      });
    });
  }

  function fillPromptIntoSimulatedPage(item) {
    window.__PROMPT_DEMO_OPEN_WEBPAGE__?.();
    const input = document.getElementById("simAiInput");
    const composer = document.getElementById("simAiComposer");
    if (input) {
      input.value = item.prompt || "";
      input.focus();
      composer?.classList.add("is-filled");
      setTimeout(() => composer?.classList.remove("is-filled"), 1400);
    }
    showToast(`已一键填入「${item.title}」到 AI 输入框`);
  }

  // === 2. 1:1 Ported Content Save Modal (#prompt-save-modal) ===
  function openFloatingSaveModal({ prompt = "", imageUrl = "", sourceUrl = "模拟 AI 创作网页", reverseMode = false } = {}) {
    document.getElementById("prompt-save-modal")?.remove();
    const modal = document.createElement("div");
    modal.id = "prompt-save-modal";
    const folders = ["人物", "产品图", "场景", "视频", "文案", "编程", "未分类"];
    const guessedFolder = guessFolder(prompt);
    const guessedTags = guessTags(prompt).join(", ");
    modal.innerHTML = `
      <div class="prompt-modal-card" role="dialog" aria-modal="true" aria-label="保存到提示词收藏工具">
        <div class="prompt-modal-header">
          <span><img class="prompt-modal-icon" src="${ICON_URL}" alt=""><strong>保存到提示词收藏工具</strong></span>
          <button type="button" data-action="close" title="关闭">×</button>
        </div>
        <label>标题<input name="title" placeholder="例如：赛博朋克人像" value="${escAttr(prompt ? summarizeTitle(prompt) : "")}"></label>
        <label>提示词<textarea name="prompt" rows="5" placeholder="把提示词放在这里">${escHtml(prompt)}</textarea></label>
        <label>分类
          <select name="folder">
            ${folders.map((f) => `<option ${f === guessedFolder ? "selected" : ""}>${f}</option>`).join("")}
          </select>
        </label>
        <label>标签<input name="tags" placeholder="用逗号分隔，例如：写实,电影感" value="${escAttr(guessedTags)}"></label>
        <label>关联图片<input name="imageUrl" placeholder="图片链接" value="${escAttr(imageUrl)}"></label>
        ${imageUrl ? `<img class="prompt-modal-image" src="${escAttr(imageUrl)}" alt="">` : ""}
        <div class="prompt-modal-footer">
          <button type="button" data-action="cancel">取消</button>
          <button type="button" data-action="save" class="primary">保存到词库</button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    if (reverseMode && imageUrl) {
      const pField = modal.querySelector("[name='prompt']");
      const tField = modal.querySelector("[name='title']");
      const fField = modal.querySelector("[name='folder']");
      const tagField = modal.querySelector("[name='tags']");
      const saveBtn = modal.querySelector("[data-action='save']");
      pField.value = "正在反推图片提示词，请稍等...";
      pField.disabled = true;
      saveBtn.disabled = true;
      chrome.runtime.sendMessage({ type: "REVERSE_IMAGE_PROMPT", imageUrl }).then((res) => {
        const reversed = res?.prompt || "commercial studio photography, soft rim lighting, clean composition, ultra detailed 8k";
        pField.value = reversed;
        pField.disabled = false;
        if (!tField.value.trim()) tField.value = summarizeTitle(reversed);
        fField.value = guessFolder(reversed);
        tagField.value = guessTags(reversed).join(", ");
        saveBtn.disabled = false;
        showToast("图片提示词反推完成");
      });
    }

    modal.addEventListener("click", async (e) => {
      const action = e.target?.dataset?.action;
      if (e.target === modal || action === "close" || action === "cancel") {
        modal.remove();
        return;
      }
      if (action === "save") {
        const title = modal.querySelector("[name='title']").value.trim();
        const text = modal.querySelector("[name='prompt']").value.trim();
        const folder = modal.querySelector("[name='folder']").value || "未分类";
        const tags = modal.querySelector("[name='tags']").value.split(/[,，]/).map((s) => s.trim()).filter(Boolean);
        const img = modal.querySelector("[name='imageUrl']").value.trim();
        if (!text && !img) {
          showToast("请先填写提示词或关联图片");
          return;
        }
        await window.upsertItem({ title: title || summarizeTitle(text), prompt: text, folder, tags, imageUrl: img, sourceUrl });
        modal.remove();
        await refreshFloatingItems();
        showToast("已收藏到提示词库（管理台与侧边栏已同步）");
      }
    });
  }
  window.__PROMPT_DEMO_OPEN_SAVE_MODAL__ = openFloatingSaveModal;

  // === 3. Simulated AI Webpage + Image Hover Preview + Text Selection Bubble + Smart Detect ===
  function initSimulatedWebpage() {
    const view = document.getElementById("demoWebpageView");
    if (!view) return;
    const arts = window.__PROMPT_DEMO_ARTS__ || {};

    // Populate reference gallery cards
    const galleryHost = document.getElementById("simGalleryCards");
    if (galleryHost) {
      const samples = [
        {
          title: "极简钛金属腕表棚拍",
          prompt: "matte titanium smartwatch on dark basalt rock, crisp studio rim highlight, macro industrial design photography, 8k",
          img: arts.perfume || ""
        },
        {
          title: "赛博雨夜人物肖像",
          prompt: "cinematic neon rain portrait, cyan and amber bokeh reflections, 85mm f/1.4 shallow depth of field, film grain",
          img: arts.cyber || ""
        }
      ];
      galleryHost.innerHTML = samples
        .map(
          (s, idx) => `
        <article class="sim-sample-card" data-sample-idx="${idx}">
          <img src="${escAttr(s.img)}" alt="${escAttr(s.title)}" data-hover-collect-img="1" data-sample-prompt="${escAttr(s.prompt)}">
          <div class="sim-sample-body">
            <strong>${escHtml(s.title)}</strong>
            <p>${escHtml(s.prompt)}</p>
            <div class="sim-sample-actions">
              <button type="button" class="sim-msg-collect-btn" data-quick-save-idx="${idx}">收藏到词库</button>
              <button type="button" class="sim-msg-collect-btn" data-quick-reverse-idx="${idx}">反推提示词</button>
            </div>
          </div>
        </article>`
        )
        .join("");

      galleryHost.querySelectorAll("[data-quick-save-idx]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const s = samples[Number(btn.dataset.quickSaveIdx)];
          openFloatingSaveModal({ prompt: s.prompt, imageUrl: s.img, sourceUrl: "模拟 AI 创作网页 · 灵感画廊" });
        });
      });
      galleryHost.querySelectorAll("[data-quick-reverse-idx]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const s = samples[Number(btn.dataset.quickReverseIdx)];
          openFloatingSaveModal({ imageUrl: s.img, sourceUrl: "模拟 AI 创作网页 · 图片反推", reverseMode: true });
        });
      });
    }

    // Hover preview for images inside simulated webpage (mirrors content.js bindImageHover)
    const preview = document.createElement("div");
    preview.id = "prompt-image-preview";
    preview.hidden = true;
    preview.innerHTML = `
      <div class="prompt-preview-image-wrap">
        <img id="promptPreviewImg" src="" alt="">
        <span id="promptPreviewSize" class="prompt-image-size-badge">640 * 400</span>
      </div>
      <div class="prompt-preview-actions">
        <button type="button" id="promptPreviewSaveBtn" class="primary">收藏图文</button>
        <button type="button" id="promptPreviewReverseBtn">反推提示词</button>
      </div>
    `;
    document.body.appendChild(preview);

    let activeHoverData = null;
    view.addEventListener("mouseover", async (e) => {
      const img = e.target?.closest?.("img[data-hover-collect-img]");
      if (!img) return;
      const settings = await window.getSettings();
      if (!settings.imageHoverPreview) return;
      clearTimeout(hoverHideTimer);
      activeHoverData = { url: img.src, prompt: img.dataset.samplePrompt || "" };
      const pImg = preview.querySelector("#promptPreviewImg");
      const badge = preview.querySelector("#promptPreviewSize");
      pImg.src = img.src;
      badge.textContent = `${img.naturalWidth || 640} * ${img.naturalHeight || 400}`;
      const rect = img.getBoundingClientRect();
      const left = clamp(rect.left - 332, 12, window.innerWidth - 332);
      const top = clamp(rect.top, 70, window.innerHeight - 260);
      preview.style.left = `${left}px`;
      preview.style.top = `${top}px`;
      preview.hidden = false;
    });

    const scheduleHidePreview = () => {
      clearTimeout(hoverHideTimer);
      hoverHideTimer = setTimeout(() => { preview.hidden = true; }, 220);
    };
    view.addEventListener("mouseout", (e) => {
      if (e.target?.closest?.("img[data-hover-collect-img]")) scheduleHidePreview();
    });
    preview.addEventListener("mouseenter", () => clearTimeout(hoverHideTimer));
    preview.addEventListener("mouseleave", scheduleHidePreview);

    preview.querySelector("#promptPreviewSaveBtn").addEventListener("click", () => {
      preview.hidden = true;
      if (activeHoverData) openFloatingSaveModal({ prompt: activeHoverData.prompt, imageUrl: activeHoverData.url, sourceUrl: "模拟 AI 网页 · 悬停收藏" });
    });
    preview.querySelector("#promptPreviewReverseBtn").addEventListener("click", () => {
      preview.hidden = true;
      if (activeHoverData) openFloatingSaveModal({ imageUrl: activeHoverData.url, sourceUrl: "模拟 AI 网页 · 悬停反推", reverseMode: true });
    });

    // Selection quick-collect bubble
    const selBubble = document.createElement("button");
    selBubble.id = "prompt-selection-bubble";
    selBubble.type = "button";
    selBubble.hidden = true;
    selBubble.textContent = "★ 一键收藏到提示词库";
    document.body.appendChild(selBubble);

    const checkSelection = () => {
      if (view.hidden) { selBubble.hidden = true; return; }
      const sel = window.getSelection();
      const text = sel?.toString()?.trim() || "";
      if (text.length < 4 || !sel.rangeCount || !view.contains(sel.anchorNode)) {
        selBubble.hidden = true;
        return;
      }
      selectedTextCache = text;
      const rect = sel.getRangeAt(0).getBoundingClientRect();
      selBubble.style.left = `${clamp(rect.left + rect.width / 2 - 80, 12, window.innerWidth - 180)}px`;
      selBubble.style.top = `${clamp(rect.top - 40, 68, window.innerHeight - 48)}px`;
      selBubble.hidden = false;
    };

    view.addEventListener("mouseup", () => setTimeout(checkSelection, 20));
    selBubble.addEventListener("mousedown", (e) => e.preventDefault());
    selBubble.addEventListener("click", () => {
      selBubble.hidden = true;
      openFloatingSaveModal({ prompt: selectedTextCache, sourceUrl: "模拟 AI 网页 · 划词收藏" });
    });

    // Simulated AI Send flow
    const sendBtn = document.getElementById("simAiSendBtn");
    const input = document.getElementById("simAiInput");
    const stream = document.getElementById("simChatStream");

    const bindStreamCollectButtons = () => {
      stream?.querySelectorAll("[data-collect-msg]").forEach((btn) => {
        if (btn.dataset.bound) return;
        btn.dataset.bound = "1";
        btn.addEventListener("click", () => {
          const card = btn.closest(".sim-msg");
          const bodyText = card?.querySelector(".sim-msg-body")?.textContent?.trim() || "";
          const img = card?.querySelector("img")?.src || "";
          openFloatingSaveModal({ prompt: bodyText, imageUrl: img, sourceUrl: "模拟 AI 对话流收藏" });
        });
      });
    };
    bindStreamCollectButtons();

    sendBtn?.addEventListener("click", async () => {
      const prompt = input?.value?.trim() || "";
      if (!prompt) {
        showToast("请先输入提示词，或点击右侧悬浮球一键填入");
        return;
      }
      const userMsg = document.createElement("article");
      userMsg.className = "sim-msg is-user";
      userMsg.innerHTML = `
        <div class="sim-msg-head">
          <strong>你（已提交提示词）</strong>
          <button type="button" class="sim-msg-collect-btn" data-collect-msg="1">收藏这条</button>
        </div>
        <div class="sim-msg-body">${escHtml(prompt)}</div>
      `;
      stream.appendChild(userMsg);
      input.value = "";
      sendBtn.disabled = true;
      sendBtn.textContent = "生成中...";

      const res = await chrome.runtime.sendMessage({ type: "GENERATE_IMAGE_FROM_PROMPT", prompt });
      const imgUrl = res?.image?.url || arts.forest || "";
      const aiMsg = document.createElement("article");
      aiMsg.className = "sim-msg";
      aiMsg.innerHTML = `
        <div class="sim-msg-head">
          <strong>AI 创意助手（演示响应）</strong>
          <button type="button" class="sim-msg-collect-btn" data-collect-msg="1">收藏图文</button>
        </div>
        <div class="sim-msg-body">已按你的提示词完成视觉构图与质感渲染（可悬停图片或点击右上角直接收藏进提示词库）：\n${escHtml(prompt.slice(0, 90))}${prompt.length > 90 ? "..." : ""}</div>
        ${imgUrl ? `<img class="sim-msg-img" src="${escAttr(imgUrl)}" alt="模拟生成配图" data-hover-collect-img="1" data-sample-prompt="${escAttr(prompt)}">` : ""}
      `;
      stream.appendChild(aiMsg);
      stream.scrollTop = stream.scrollHeight;
      sendBtn.disabled = false;
      sendBtn.textContent = "模拟发送";
      bindStreamCollectButtons();
    });

    // Smart Detect bottom-right card (mirrors content.js #dora-smart-detect)
    const smartDetect = document.createElement("div");
    smartDetect.id = "prompt-smart-detect";
    smartDetect.hidden = true;
    smartDetect.innerHTML = `
      <img src="${ICON_URL}" alt="">
      <div>
        <strong>发现可收藏的灵感</strong>
        <span>检测到当前网页包含高价值 AI 提示词</span>
      </div>
      <button type="button" class="sd-collect">采集</button>
      <button type="button" class="sd-close" title="忽略">×</button>
    `;
    document.body.appendChild(smartDetect);
    smartDetect.querySelector(".sd-collect").addEventListener("click", () => {
      smartDetect.hidden = true;
      const firstBody = stream?.querySelector(".sim-msg-body")?.textContent?.trim() || "";
      openFloatingSaveModal({ prompt: firstBody, imageUrl: arts.cyber || "", sourceUrl: "智能识别自动采集" });
    });
    smartDetect.querySelector(".sd-close").addEventListener("click", () => {
      smartDetect.hidden = true;
    });

    window.__PROMPT_DEMO_SYNC_SMART_DETECT__ = async () => {
      const settings = await window.getSettings();
      const inWebpage = !view.hidden;
      smartDetect.hidden = !(inWebpage && settings.smartDetect);
    };
  }

  async function syncFloatingVisibility() {
    const tool = document.getElementById("prompt-floating-tool");
    if (!tool) return;
    const settings = await window.getSettings();
    const visible = settings.floatingTool !== false;
    tool.hidden = !visible;
    if (!visible) toggleFloatingPanel(false);
    window.__PROMPT_DEMO_SYNC_SMART_DETECT__?.();
  }

  document.addEventListener("DOMContentLoaded", async () => {
    createFloatingTool();
    initSimulatedWebpage();
    await refreshFloatingItems();
    await syncFloatingVisibility();

    chrome.storage.onChanged.addListener(async (changes, areaName) => {
      if (areaName !== "local") return;
      if (changes.promptLibItems) await refreshFloatingItems();
      if (changes.promptLibSettings) await syncFloatingVisibility();
    });
  });
})();
