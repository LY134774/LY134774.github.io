# Product Story Motion Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 让五个产品案例在滚动进入视口时分层淡入，并为功能卡片增加已确认的轻扫光和内容淡入反馈，不使用缩放回弹。

**Architecture:** 保留单文件网站结构，只修改 `index.html`。产品案例从通用 `.reveal` 动画中独立出来，由一个专用 GSAP 时间线控制标题、功能卡片和内容面板；点击扫光使用短时 CSS class，不改变现有图片缓存、加载、竞态保护和键盘逻辑。

**Tech Stack:** HTML、CSS、原生 JavaScript、现有 GSAP 3.12.2 与 ScrollTrigger。

---

### Task 1: 增加功能卡片点击样式

**Files:**
- Modify: `index.html:874-900`

- [ ] **Step 1: 给功能卡片增加裁切和短动画样式**

在 `.project-mode-tab` 中增加 `position: relative` 和 `overflow: hidden`，并加入以下样式：

```css
.project-mode-tab::after {
    content: "";
    position: absolute;
    inset: -35% auto -35% -42%;
    width: 32%;
    transform: skewX(-18deg);
    background: linear-gradient(90deg, transparent, rgba(255, 239, 235, 0.3), transparent);
    opacity: 0;
    pointer-events: none;
}
.project-mode-tab.is-pressing::after {
    opacity: 1;
    animation: project-tab-sweep 0.48s ease-out;
}
@keyframes project-tab-sweep {
    from { left: -42%; }
    to { left: 118%; }
}
```

- [ ] **Step 2: 调整内容切换过渡**

把 `.project-stage-note, .project-stage-image` 的过渡时长改为 0.32 秒，并把切换位移统一为向下 8px，动画结束时归位：

```css
.project-stage.is-switching .project-stage-note {
    opacity: 0.42;
    transform: translateY(8px);
}
.project-stage.is-switching .project-stage-image {
    opacity: 0.42;
    transform: translateY(8px) scale(0.988);
}
.project-stage-note,
.project-stage-image {
    transition: opacity 0.32s ease, transform 0.32s ease;
}
```

- [ ] **Step 3: 补充减少动态效果规则**

把 `.project-mode-tab` 加入现有 `prefers-reduced-motion` 列表，并关闭伪元素：

```css
.project-mode-tab {
    animation: none !important;
}
.project-mode-tab::after {
    display: none !important;
}
```

- [ ] **Step 4: 静态检查样式**

Run: `git diff --check`

Expected: 退出码 0；除 Windows 换行提示外无错误。

### Task 2: 点击时重启动效但不延迟状态更新

**Files:**
- Modify: `index.html:2607-2682`

- [ ] **Step 1: 增加点击反馈 helper**

在 `createProject` 内、事件绑定前加入：

```js
const playTabPress = tab => {
    if (reducedMotionQuery.matches) return;
    tab.classList.remove('is-pressing');
    void tab.offsetWidth;
    tab.classList.add('is-pressing');
};
```

- [ ] **Step 2: 在点击事件中先播放反馈再切换内容**

```js
tab.addEventListener('click', () => {
    playTabPress(tab);
    activateMode(index);
});
tab.addEventListener('animationend', event => {
    if (event.animationName === 'project-tab-sweep') tab.classList.remove('is-pressing');
});
```

保持 `activateMode` 内现有 token 校验、即时 `renderModeCopy` 和 WebP 预加载逻辑不变。

- [ ] **Step 3: 检查快速点击边界**

浏览器中依次快速点击 01、03、02、04。

Expected: 每次点击立即出现扫光，卡片没有缩放回弹；最终只选中 04，说明与图片均属于 04。

### Task 3: 为五个产品案例增加专用分层淡入

**Files:**
- Modify: `index.html:2580-2584`
- Modify: `index.html:2963-3007`
- Modify: `index.html:3132-3171`

- [ ] **Step 1: 取消产品案例的通用 reveal class**

```js
article.className = 'project-story';
```

这样可以避免整篇产品案例同时被通用动画和专用动画控制。

- [ ] **Step 2: 增加专用初始化函数**

在 `initLayeredReveals` 前增加：

```js
function initProjectStoryReveals(reduceMotion) {
    document.querySelectorAll('.project-story').forEach(story => {
        const header = story.querySelector('.project-story-head');
        const tabs = Array.from(story.querySelectorAll('.project-mode-tab'));
        const stage = story.querySelector('.project-stage');
        const targets = [header, ...tabs, stage].filter(Boolean);

        if (reduceMotion) {
            gsap.set(targets, { clearProps: 'opacity,transform' });
            return;
        }

        const mobile = window.matchMedia('(max-width: 768px)').matches;
        gsap.set(header, { opacity: 0, y: mobile ? 28 : 46 });
        gsap.set(tabs, { opacity: 0, y: mobile ? 24 : 38 });
        gsap.set(stage, { opacity: 0, y: mobile ? 30 : 48 });

        const timeline = gsap.timeline({
            scrollTrigger: {
                trigger: story,
                start: 'top 82%',
                once: true
            },
            onComplete: () => gsap.set(targets, { clearProps: 'opacity,transform' })
        });

        timeline
            .to(header, { opacity: 1, y: 0, duration: 1.1, ease: 'power3.out' }, 0)
            .to(tabs, { opacity: 1, y: 0, duration: 1.15, stagger: 0.12, ease: 'power3.out' }, 0.12)
            .to(stage, { opacity: 1, y: 0, duration: 1.35, ease: 'power3.out' }, 0.4);
    });
}
```

- [ ] **Step 3: 接入正常与减少动态效果分支**

在 `initAnimations` 中：

```js
if (reduceMotion) {
    document.querySelectorAll('.reveal').forEach(element => {
        element.style.opacity = '1';
        element.style.transform = 'none';
    });
    initProjectStoryReveals(true);
    initLayeredReveals(true);
    initCountUps(true);
    initMethodProgress(true);
    return;
}
```

在通用 reveal 初始化完成后调用：

```js
initProjectStoryReveals(false);
initLayeredReveals(false);
```

- [ ] **Step 4: 验证无 GSAP 回退**

临时在浏览器开发工具中阻止 GSAP CDN，再刷新页面。

Expected: 产品案例没有被 CSS 隐藏，所有内容直接可见且可点击。

### Task 4: 桌面、手机和弱网验收

**Files:**
- Verify: `index.html`
- Verify: `assets/products/**/*.webp`

- [ ] **Step 1: 运行静态检查**

Run: `git diff --check`

Expected: 退出码 0。

- [ ] **Step 2: 桌面滚动验收**

在 1440×900 或更大视口正常向下滚动五个产品案例。

Expected: 每个案例独立触发；标题先出现、卡片依次出现、内容面板最后出现；完整节奏约 1.8 秒且不锁滚动。

- [ ] **Step 3: 手机滚动与点击验收**

在 390×844、触摸模拟下检查五个案例并快速切换功能卡片。

Expected: 位移比桌面小；没有横向溢出或明显掉帧；点击扫光立即出现且没有缩放回弹；最终图片正确。

- [ ] **Step 4: 减少动态效果验收**

模拟 `prefers-reduced-motion: reduce` 后刷新。

Expected: 分层位移和扫光关闭；内容直接显示，切换和图片加载仍正常。

- [ ] **Step 5: 弱网回归验收**

继续使用 1.5 Mbps 下载速度和 150ms 延迟测试首图与未预加载图片。

Expected: 五张首图仍按顺序加载；视频首屏传输保持为 0；点击状态即时更新，最终图片不发生竞态错误。

- [ ] **Step 6: 保存桌面和手机截图**

保存一张桌面分层淡入完成态和一张手机点击完成态截图，供用户本地验收。

- [ ] **Step 7: 提交门禁**

当前不运行 `git commit`、`git push` 或部署命令。只有用户在看到本地效果后再次明确确认提交或上线，才执行对应操作。
