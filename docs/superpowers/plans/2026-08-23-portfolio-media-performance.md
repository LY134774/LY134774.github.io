# Portfolio Media Performance Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make project screenshots and project-mode switching feel fast on mobile while keeping full-resolution originals available on demand and preventing videos from competing with initial page loading.

**Architecture:** Keep the existing single-file page architecture. Generate one 1280px-wide WebP preview beside each original PNG, add a shared in-memory preload cache, load project previews in stages, defer video posters until their section is near, and skip continuous WebGL rendering on coarse-pointer devices.

**Tech Stack:** Static HTML/CSS/JavaScript, Pillow 12.3.0 from the bundled Codex Python runtime, browser performance APIs, browser-use mobile/network emulation.

---

## File Structure

- Modify: `E:\林耀 作品集\作品集网站\index.html` — loading states, image preload queue, immediate tab feedback, deferred video posters, mobile WebGL guard.
- Create: `E:\林耀 作品集\作品集网站\assets\products\**\*.webp` — 18 optimized project previews beside their original PNG files.
- Temporary: `E:\林耀 作品集\作品集网站\.superpowers\optimize-project-images.py` — local conversion helper, removed after successful conversion.
- Verify only: `E:\林耀 作品集\作品集网站\assets\products\**\*.png` — original files remain unchanged.

### Task 1: Generate WebP previews without changing originals

**Files:**
- Create temporarily: `E:\林耀 作品集\作品集网站\.superpowers\optimize-project-images.py`
- Create: the following WebP files:
  - `assets/products/video-production-main.webp`
  - `assets/products/video-production/01-industry-input.webp`
  - `assets/products/video-production/02-copy-generation.webp`
  - `assets/products/video-production/03-task-results.webp`
  - `assets/products/prompt-library/01-product-overview.webp`
  - `assets/products/prompt-library/02-library-management.webp`
  - `assets/products/prompt-library/03-use-cases.webp`
  - `assets/products/prompt-library/04-core-features.webp`
  - `assets/products/auto-publish/01-data-dashboard.webp`
  - `assets/products/auto-publish/02-operations-overview.webp`
  - `assets/products/auto-publish/03-publishing-task-center.webp`
  - `assets/products/auto-publish/04-account-management.webp`
  - `assets/products/visual-content/01-face-replacement.webp`
  - `assets/products/visual-content/02-outfit-replacement.webp`
  - `assets/products/wireless-canvas/01-canvas-overview.webp`
  - `assets/products/wireless-canvas/02-workflow-orchestration.webp`
  - `assets/products/wireless-canvas/03-asset-library.webp`
  - `assets/products/wireless-canvas/04-model-management.webp`

- [ ] **Step 1: Write the conversion helper**

Use Pillow to resize only images wider than 1280 pixels and save WebP at quality 82 and method 6. Keep RGB/RGBA color and never modify the source PNG.

```python
from pathlib import Path
from PIL import Image

root = Path("assets/products")
sources = sorted(root.rglob("*.png"))

if len(sources) != 18:
    raise SystemExit(f"Expected 18 PNG files, found {len(sources)}")

for source in sources:
    target = source.with_suffix(".webp")
    with Image.open(source) as image:
        image.load()
        if image.width > 1280:
            height = round(image.height * 1280 / image.width)
            image = image.resize((1280, height), Image.Resampling.LANCZOS)
        if image.mode not in {"RGB", "RGBA"}:
            image = image.convert("RGBA" if "transparency" in image.info else "RGB")
        image.save(target, "WEBP", quality=82, method=6)
    print(f"{source} -> {target} ({target.stat().st_size} bytes)")
```

- [ ] **Step 2: Run the bundled Python runtime**

Run:

```text
C:\Users\Administrator\.cache\codex-runtimes\codex-primary-runtime\dependencies\python\python.exe .superpowers\optimize-project-images.py
```

Expected: 18 lines reporting source size, output size, and dimensions; exit code 0.

- [ ] **Step 3: Verify all previews and remove the temporary helper**

Confirm exactly 18 WebP files exist and every original PNG still exists. Delete only the helper created in Step 1.

### Task 2: Add project-stage loading and error states

**Files:**
- Modify: `E:\林耀 作品集\作品集网站\index.html` project-stage CSS.

- [ ] **Step 1: Add a lightweight status overlay**

Add `.project-stage-loading`, `.project-stage.is-loading`, and `.project-stage.is-load-error` styles. Keep the previous screenshot visible during switching, place the status above it, and disable the image zoom cursor while a replacement is loading.

```css
.project-stage-loading {
    position: absolute;
    z-index: 3;
    left: 50%;
    bottom: 1.25rem;
    transform: translateX(-50%);
    padding: 0.55rem 0.8rem;
    border: 1px solid rgba(250, 217, 211, 0.24);
    border-radius: 999px;
    background: rgba(18, 16, 16, 0.88);
    color: var(--text-soft);
    font-size: 0.78rem;
    opacity: 0;
    pointer-events: none;
    transition: opacity 0.18s ease;
}
.project-stage.is-loading .project-stage-loading,
.project-stage.is-load-error .project-stage-loading { opacity: 1; }
.project-stage.is-load-error .project-stage-loading { color: #ffb7ae; }
.project-stage-image-button:disabled { cursor: wait; }
.project-stage.is-switching .project-stage-image { opacity: 0.42; }
```

- [ ] **Step 2: Preserve reduced-motion behavior**

Ensure loading opacity changes have no transition inside the existing `prefers-reduced-motion` block.

```css
.project-stage-loading { transition: none !important; }
```

### Task 3: Implement shared staged project-image loading

**Files:**
- Modify: `E:\林耀 作品集\作品集网站\index.html` before and inside `initProjectStories()`.

- [ ] **Step 1: Add preview URL and cache helpers**

Implement `getProjectPreviewSrc(originalSrc)` and `preloadProjectImage(originalSrc)`. Cache promises by preview URL, load WebP first, fall back to PNG on error, and resolve a result containing `displaySrc`, `originalSrc`, and `ok`.

```js
const projectImageCache = new Map();
const getProjectPreviewSrc = originalSrc => originalSrc.replace(/\.png$/i, '.webp');

function preloadProjectImage(originalSrc) {
    const previewSrc = getProjectPreviewSrc(originalSrc);
    if (projectImageCache.has(previewSrc)) return projectImageCache.get(previewSrc);

    const request = new Promise(resolve => {
        const load = (src, isFallback = false) => {
            const candidate = new Image();
            candidate.decoding = 'async';
            candidate.addEventListener('load', () => {
                resolve({ displaySrc: src, originalSrc, ok: true });
            }, { once: true });
            candidate.addEventListener('error', () => {
                if (!isFallback) load(originalSrc, true);
                else resolve({ displaySrc: originalSrc, originalSrc, ok: false });
            }, { once: true });
            candidate.src = src;
        };
        load(previewSrc);
    });

    projectImageCache.set(previewSrc, request);
    return request;
}
```

- [ ] **Step 2: Render project images without eager network requests**

Create each initial `.project-stage-image` without a `src`, add `decoding="async"`, store the original path in `data-original-src`, render a `图片加载中…` status node, and begin with the stage in `is-loading` state.

```html
<div class="project-stage is-loading">
    <div class="project-stage-note"><strong>MODE</strong><span>DESCRIPTION</span></div>
    <div class="project-stage-media">
        <button class="project-stage-image-button" type="button" disabled>
            <img class="project-stage-image" alt="PROJECT MODE界面截图" decoding="async" data-original-src="ORIGINAL.png">
        </button>
        <span class="project-stage-loading" role="status" aria-live="polite">图片加载中…</span>
    </div>
</div>
```

- [ ] **Step 3: Make button feedback immediate**

Inside `activateMode()`, immediately update `aria-selected`, tab order, note title, and note description. Start the cached image request afterward; remove the existing `setTimeout(..., 120)` delay. Use the existing switch token so rapid clicks only allow the final selection to replace the image.

```js
const renderModeCopy = index => {
    const mode = project.modes[index];
    modeTabs.forEach((tab, tabIndex) => {
        const active = tabIndex === index;
        tab.setAttribute('aria-selected', String(active));
        tab.setAttribute('tabindex', active ? '0' : '-1');
    });
    noteTitle.textContent = mode[0];
    noteDesc.textContent = mode[2];
};

const showModeImage = async (index, token) => {
    const mode = project.modes[index];
    const result = await preloadProjectImage(mode[3]);
    if (token !== switchToken || index !== activeModeIndex) return result;

    if (!result.ok) {
        stage.classList.remove('is-loading', 'is-switching');
        stage.classList.add('is-load-error');
        loadingStatus.textContent = '图片加载失败，请重试';
        imageButton.disabled = true;
        return result;
    }

    image.src = result.displaySrc;
    image.dataset.originalSrc = result.originalSrc;
    image.alt = `${project.badge} ${mode[0]}界面截图`;
    imageButton.setAttribute('aria-label', `放大查看${mode[0]}截图`);
    imageButton.disabled = false;
    requestAnimationFrame(() => stage.classList.remove('is-loading', 'is-switching', 'is-load-error'));
    return result;
};

const activateMode = (index, moveFocus = false) => {
    if (index === activeModeIndex && image.getAttribute('src')) {
        if (moveFocus) modeTabs[index].focus();
        return;
    }
    const token = ++switchToken;
    activeModeIndex = index;
    renderModeCopy(index);
    loadingStatus.textContent = '图片加载中…';
    stage.classList.remove('is-load-error');
    stage.classList.add('is-loading', 'is-switching');
    imageButton.disabled = true;
    showModeImage(index, token);
    if (moveFocus) modeTabs[index].focus();
};

const loadInitial = () => {
    if (image.getAttribute('src')) return Promise.resolve();
    const token = ++switchToken;
    return showModeImage(activeModeIndex, token);
};
const preloadAll = () => Promise.all(project.modes.map(mode => preloadProjectImage(mode[3])));

return { article, loadInitial, preloadAll };
```

- [ ] **Step 4: Preserve original images for zoom**

Set `image.dataset.originalSrc` for the active mode. Update `openProjectImage()` to use this original PNG path, falling back to the displayed WebP if the data attribute is absent.

```js
modalImage.src = sourceImage.dataset.originalSrc || sourceImage.currentSrc || sourceImage.src;
```

- [ ] **Step 5: Start background and near-viewport preloading**

After project articles are inserted, sequentially preload the five initial images after the window load/idle point. Add an `IntersectionObserver` with `rootMargin: "1200px 0px"` that prioritizes all images for a project when it approaches the viewport. If the observer is unavailable, keep the sequential initial queue and preload remaining modes after a short idle delay.

```js
const projectViews = projects.map(createProject);
container.replaceChildren(...projectViews.map(view => view.article));

const preloadInitials = async () => {
    for (const view of projectViews) await view.loadInitial();
};
const startInitialQueue = () => {
    if ('requestIdleCallback' in window) requestIdleCallback(preloadInitials, { timeout: 1200 });
    else window.setTimeout(preloadInitials, 250);
};
if (document.readyState === 'complete') startInitialQueue();
else window.addEventListener('load', startInitialQueue, { once: true });

if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (!entry.isIntersecting) return;
            const view = projectViews.find(candidate => candidate.article === entry.target);
            view?.preloadAll();
            observer.unobserve(entry.target);
        });
    }, { rootMargin: '1200px 0px' });
    projectViews.forEach(view => observer.observe(view.article));
} else {
    window.setTimeout(() => projectViews.forEach(view => view.preloadAll()), 1800);
}
```

### Task 4: Defer video posters while keeping MP4 on demand

**Files:**
- Modify: `E:\林耀 作品集\作品集网站\index.html` video markup and video initialization.

- [ ] **Step 1: Move poster URLs to data attributes**

For all eight video cards, replace `poster="..."` with `data-poster="..."`. Keep `preload="none"` and all existing video sources unchanged.

```html
<video src="assets/videos/VIDEO.mp4" data-poster="assets/posters/POSTER.jpg" muted loop playsinline preload="none"></video>
```

- [ ] **Step 2: Load posters near the video section**

Add `applyVideoPoster(video)` and `initDeferredVideoPosters()`. Use an observer with `rootMargin: "1200px 0px"`; set both `video.poster` and the card `--video-poster` variable when near. On unsupported browsers, set posters after window load.

```js
function applyVideoPoster(video) {
    const poster = video.dataset.poster;
    if (!poster || video.poster) return;
    video.poster = poster;
    video.closest('.video-card')?.style.setProperty('--video-poster', `url("${poster}")`);
}

function initDeferredVideoPosters() {
    const videos = Array.from(document.querySelectorAll('.video-card video[data-poster]'));
    if (!('IntersectionObserver' in window)) {
        window.addEventListener('load', () => videos.forEach(applyVideoPoster), { once: true });
        return;
    }
    const observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (!entry.isIntersecting) return;
            applyVideoPoster(entry.target);
            observer.unobserve(entry.target);
        });
    }, { rootMargin: '1200px 0px' });
    videos.forEach(video => observer.observe(video));
}
```

- [ ] **Step 3: Preserve hover behavior**

Call `applyVideoPoster(video)` on desktop hover before loading the video file. Keep the current loading class and `preload="auto"` behavior only during hover.

```js
card.addEventListener('mouseenter', () => {
    applyVideoPoster(video);
    isHovering = true;

    if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
        showLoadedVideo();
        return;
    }

    card.classList.add('is-video-loading');
    if (video.preload !== 'auto') {
        video.preload = 'auto';
        video.load();
    }
    video.addEventListener('canplay', showLoadedVideo, { once: true });
});
```

### Task 5: Reduce mobile background work

**Files:**
- Modify: `E:\林耀 作品集\作品集网站\index.html` inside `initInteractions()`.

- [ ] **Step 1: Guard WebGL initialization**

Only call `initWebGL()` when Three.js exists, reduced motion is off, and `finePointerQuery.matches` is true. Coarse-pointer phones retain the CSS grid and do not create a WebGL canvas.

```js
if (typeof THREE !== 'undefined' && finePointerQuery.matches) initWebGL();
```

### Task 6: Static, visual, and performance verification

**Files:**
- Verify: `E:\林耀 作品集\作品集网站\index.html`
- Verify: all PNG and WebP assets under `E:\林耀 作品集\作品集网站\assets\products`

- [ ] **Step 1: Run static checks**

Run `git diff --check`. Expected: no whitespace errors. Confirm every referenced WebP exists and every PNG remains.

- [ ] **Step 2: Verify desktop behavior**

Open the local page, inspect all five projects, switch every tab, rapidly click multiple tabs, open and close the image modal, and confirm the final selected tab matches the displayed image.

- [ ] **Step 3: Verify mobile layout and background**

Emulate a 390×844 mobile viewport. Confirm project tabs remain usable, no WebGL canvas is added, loading feedback is visible, and images do not cause layout jumps.

- [ ] **Step 4: Verify network behavior**

Disable cache and emulate 1.5 Mbps download with 150 ms latency. Confirm MP4 transfer count is 0 before interaction, project images are staged rather than five eager requests, button state updates immediately, and preloaded image switches complete within the specified targets.

- [ ] **Step 5: Report without committing or publishing**

Provide desktop/mobile screenshots, measured image totals and timing results, and the local preview URL. Do not stage, commit, push, or publish implementation files.
