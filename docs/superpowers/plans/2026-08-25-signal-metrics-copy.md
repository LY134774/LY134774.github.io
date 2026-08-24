# 数据成果区文案优化 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 降低数据成果区的宣传感，并把全站可见的团队人数统一为“30+人”。

**Architecture:** 只修改首页单文件中的静态文案和两个数字递增动画的后缀，不改变页面结构、样式或动画逻辑。先做精确替换，再用文本检索和桌面端、手机端浏览器预览验收。

**Tech Stack:** HTML、现有 GSAP 数字递增逻辑、browser-use 浏览器检查

---

### Task 1: 修改数据成果区和团队人数文案

**Files:**
- Modify: `index.html:2036-2189`
- Reference: `docs/superpowers/specs/2026-08-25-signal-metrics-copy-design.md`

- [x] **Step 1: 精确替换标题和说明**

将数据成果区标题与说明改为：

```html
<h2 class="section-title-lines" vid="40"><span>用真实使用数据，</span><span>呈现产品落地效果。</span></h2>
<p class="panel-desc" style="max-width: 980px;" vid="41">以下数据来自已部署产品的实际使用：团队规模、内容产出和工作流沉淀，共同呈现产品的实际落地情况。</p>
```

- [x] **Step 2: 精确替换 4 处可见人数文案**

使用以下表达：

```html
<p>已沉淀 74 套实际使用的 ComfyUI 工作流，相关产品支持 30+ 人团队，月产出短视频 1000+ 条。</p>
<strong class="count-up" data-count="30" data-suffix="+人">30+人</strong>
<h3 class="panel-title count-up" data-count="30" data-suffix="+ 人团队使用" vid="55">30+ 人团队使用</h3>
<p class="panel-desc project-proof"><strong>结果</strong>支持 30+ 人团队、数十个矩阵账号运营，月产出短视频 1000+ 条。</p>
```

- [x] **Step 3: 核对没有误改其他数字 30**

Run:

```powershell
rg -n 30 index.html
```

Expected: 4 处面向用户的人数文案均表达为 `30+人`；正文和指标卡按原有排版保留数字与中文之间的空格，CSS 阴影、动画位移和 WebGL 计算里的数字 30 保持原样。

### Task 2: 浏览器视觉验收

**Files:**
- Test: `index.html`

- [x] **Step 1: 检查桌面端**

在本地预览中打开首页并滚动到 `[03] Signal Metrics`，确认标题两行换行自然、说明完整、指标卡显示 `30+人团队使用`，页面没有横向溢出。

- [x] **Step 2: 检查手机端**

使用 390 × 844 手机视口检查同一区域，并返回页面上方核对履历数据中的 `30+人`；确认文字不重叠、不被裁切且没有横向溢出。

- [x] **Step 3: 检查运行状态**

确认浏览器控制台没有因本次文案和后缀修改新增错误；记录已验证内容和仍需用户目测确认的部分。

### Task 3: 汇报本地结果

**Files:**
- Report: `index.html`

- [x] **Step 1: 汇总改动和检查结果**

说明修改的标题、说明和 4 处人数文案，提供本地查看地址或截图，并明确标注“未提交、未发布上线”。
