# Core Capabilities Heading Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 将核心项目区域标题准确改为“三项核心能力，支撑 AI 产品落地”，其余页面内容和样式保持不变。

**Architecture:** 保留现有单文件页面结构，只替换 `index.html` 中 `[06] Core Projects` 下方的一个 `h2` 文本节点。不增加样式、脚本、依赖或新交互。

**Tech Stack:** HTML、现有 CSS 响应式布局。

---

### Task 1: 替换核心能力标题

**Files:**
- Modify: `index.html:2176-2180`
- Verify: `docs/superpowers/specs/2026-08-24-core-capabilities-heading-design.md`

- [ ] **Step 1: 确认旧标题只出现一次**

Run: `rg -n "三个项目证明核心能力" index.html`

Expected: 只返回核心项目区域中的一个 `h2`。

- [ ] **Step 2: 替换标题文本**

```html
<h2 vid="90">三项核心能力，支撑 AI 产品落地</h2>
```

不得修改相邻的 `[06] Core Projects`、三列项目内容、class、vid 属性或任何 CSS。

- [ ] **Step 3: 运行静态检查**

Run: `git diff --check`

Expected: 退出码 0；除 Windows 换行提示外没有错误。

- [ ] **Step 4: 检查修改范围**

Run: `git diff --word-diff=plain -- index.html`

Expected: 本任务新增的差异只有旧标题被替换为新标题；此前尚未提交的动效修改保持原样。

### Task 2: 桌面与手机视觉验收

**Files:**
- Verify: `index.html`

- [ ] **Step 1: 桌面端检查**

在本地预览的桌面视口打开核心项目区域。

Expected: 标题完整显示为“三项核心能力，支撑 AI 产品落地”，没有遮挡，并与三列 Agent、AIGC、UI 对应。

- [ ] **Step 2: 手机端检查**

在 390×844 视口打开同一区域。

Expected: 标题正常换行，页面横向溢出为 0，三列内容仍按现有手机布局显示。

- [ ] **Step 3: 提交与发布门禁**

当前不运行 `git commit`、`git push` 或部署命令。只有用户在本地验收后明确确认，才执行后续提交或上线操作。
