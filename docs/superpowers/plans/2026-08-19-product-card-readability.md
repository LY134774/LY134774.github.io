# Product Card Readability Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Improve the readability of product overview cards and replace feature-list dots with bright mint-green ticks.

**Architecture:** Keep the existing single-page site structure unchanged. Apply a small CSS-only change in the existing product-card selectors so all five cards inherit the new contrast and checkmark treatment.

**Tech Stack:** Static HTML and CSS in `index.html`; local browser preview for visual verification.

---

## File Structure

- Modify: `E:\林耀 作品集\作品集网站\index.html` — existing product overview card CSS.
- Create: `E:\林耀 作品集\作品集网站\docs\superpowers\specs\2026-08-19-product-card-readability-design.md` — approved visual decision.
- Create: `E:\林耀 作品集\作品集网站\docs\superpowers\plans\2026-08-19-product-card-readability.md` — implementation record.

### Task 1: Confirm the targeted CSS

**Files:**
- Read: `E:\林耀 作品集\作品集网站\index.html` product-card CSS block.

- [ ] **Step 1: Locate the exact selectors**

Run: `rg -n -C 4 "product-card-desc|product-card-kind|product-card-features" index.html`

Expected: the output contains the product-card description, category label, feature-list, list-item and `::before` rules.

### Task 2: Apply the approved CSS treatment

**Files:**
- Modify: `E:\林耀 作品集\作品集网站\index.html` product-card CSS block.

- [ ] **Step 1: Raise text contrast**

Update the existing selectors so that the description and category label use brighter warm-white values, and the list items use a stronger text color and medium weight.

- [ ] **Step 2: Replace the dot with the selected tick**

Replace the existing pseudo-element declaration with this CSS:

```css
.product-card-features li::before {
    content: "✓";
    position: absolute;
    left: 0;
    top: 0.05em;
    color: #83efae;
    font-size: 1rem;
    font-weight: 700;
    line-height: 1;
}
```

- [ ] **Step 3: Preserve spacing around the tick**

Set the list-item left padding to `1.45rem` so the tick never overlaps Chinese text.

### Task 3: Verify locally without publishing

**Files:**
- Read: `E:\林耀 作品集\作品集网站\index.html`

- [ ] **Step 1: Check CSS formatting**

Run: `git diff --check`

Expected: no whitespace errors.

- [ ] **Step 2: Inspect the local page**

Open the local website, scroll to the five product overview cards, and confirm every feature list shows a mint-green tick and the copy is legible.

- [ ] **Step 3: Report local-only status**

Report the preview link and explicitly state that no commit, push, or deployment was performed.
