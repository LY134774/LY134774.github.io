(function () {
  function fmtNumber(n) {
    if (n >= 10000) return `${(n / 10000).toFixed(1)}万`;
    return n.toLocaleString("zh-CN");
  }

  function renderHealthRing(score) {
    const r = 42;
    const c = 2 * Math.PI * r;
    const clamped = Math.max(0, Math.min(100, score));
    const offset = c * (1 - clamped / 100);
    const color = clamped >= 90 ? "#10b981" : clamped >= 75 ? "#f59e0b" : "#ef4444";
    const label = clamped >= 95 ? "优秀" : clamped >= 80 ? "良好" : "需关注";

    return `
      <svg width="104" height="104" viewBox="0 0 104 104" aria-label="账号健康评分 ${clamped}">
        <circle cx="52" cy="52" r="${r}" fill="none" stroke="var(--border)" stroke-width="9"/>
        <circle cx="52" cy="52" r="${r}" fill="none" stroke="${color}" stroke-width="9" stroke-linecap="round"
          stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${offset.toFixed(1)}" transform="rotate(-90 52 52)"/>
        <text x="52" y="49" text-anchor="middle" fill="var(--text)" font-size="22" font-weight="800">${clamped}</text>
        <text x="52" y="67" text-anchor="middle" fill="${color}" font-size="12" font-weight="700">${label}</text>
      </svg>
    `;
  }

  function renderOverviewTrendChart(series) {
    const w = 640;
    const h = 190;
    const padL = 44;
    const padR = 16;
    const padT = 18;
    const padB = 28;
    const chartW = w - padL - padR;
    const chartH = h - padT - padB;
    const maxV = Math.max(...series.map((s) => s.views), 100000) * 1.15;

    const ptsViews = series.map((s, idx) => {
      const x = padL + (series.length === 1 ? chartW / 2 : (idx / (series.length - 1)) * chartW);
      const y = padT + chartH - (s.views / maxV) * chartH;
      return { x, y, item: s };
    });

    const ptsEng = series.map((s, idx) => {
      const x = padL + (series.length === 1 ? chartW / 2 : (idx / (series.length - 1)) * chartW);
      const y = padT + chartH - ((s.engagements * 4.5) / maxV) * chartH;
      return { x, y, item: s };
    });

    const linePath = ptsViews.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
    const areaPath = `${linePath} L ${ptsViews[ptsViews.length - 1].x.toFixed(1)} ${(padT + chartH).toFixed(1)} L ${ptsViews[0].x.toFixed(1)} ${(padT + chartH).toFixed(1)} Z`;
    const engPath = ptsEng.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");

    const gridLines = [0, 0.33, 0.66, 1]
      .map((ratio) => {
        const y = padT + chartH * (1 - ratio);
        const val = Math.round((maxV * ratio) / 10000);
        return `
          <line x1="${padL}" y1="${y.toFixed(1)}" x2="${w - padR}" y2="${y.toFixed(1)}" stroke="var(--border)" stroke-dasharray="3 4"/>
          <text x="${padL - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" fill="var(--muted)" font-size="11">${val === 0 ? "0" : val + "万"}</text>
        `;
      })
      .join("");

    const pointsHtml = ptsViews
      .map(
        (p, idx) => `
          <g class="ov-point-group" data-idx="${idx}">
            <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4.5" fill="#2563eb" stroke="var(--surface)" stroke-width="2"/>
            <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="14" fill="transparent" class="chart-hover-target"
              data-tip-title="${p.item.label}"
              data-tip-body="播放量 ${fmtNumber(p.item.views)} · 互动 ${fmtNumber(p.item.engagements)}"
              data-tip-x="${((p.x / w) * 100).toFixed(1)}"
              data-tip-y="${((p.y / h) * 100).toFixed(1)}"/>
            <text x="${p.x.toFixed(1)}" y="${h - 8}" text-anchor="middle" fill="var(--muted)" font-size="11">${p.item.label}</text>
          </g>
        `
      )
      .join("");

    return `
      <div class="chart-stage" data-chart-box>
        <svg viewBox="0 0 ${w} ${h}" width="100%" height="190" preserveAspectRatio="none" style="display:block">
          <defs>
            <linearGradient id="ovAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#3b82f6" stop-opacity="0.28"/>
              <stop offset="100%" stop-color="#3b82f6" stop-opacity="0.01"/>
            </linearGradient>
          </defs>
          ${gridLines}
          <path d="${areaPath}" fill="url(#ovAreaGrad)"/>
          <path d="${linePath}" fill="none" stroke="#2563eb" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="${engPath}" fill="none" stroke="#14b8a6" stroke-width="2" stroke-dasharray="4 4" stroke-linecap="round"/>
          ${pointsHtml}
        </svg>
        <div class="chart-tooltip" hidden></div>
      </div>
    `;
  }

  function renderDashboardBarChart(series, metricKey) {
    const w = 680;
    const h = 240;
    const padL = 48;
    const padR = 18;
    const padT = 22;
    const padB = 34;
    const chartW = w - padL - padR;
    const chartH = h - padT - padB;

    const getVal = (item) => {
      if (metricKey === "engagements") return item.engagements;
      if (metricKey === "rate") return item.rate;
      return item.views;
    };

    const vals = series.map(getVal);
    const maxVal = Math.max(...vals, 1) * 1.18;
    const peakVal = Math.max(...vals);

    const gridLines = [0, 0.25, 0.5, 0.75, 1]
      .map((ratio) => {
        const y = padT + chartH * (1 - ratio);
        const v = maxVal * ratio;
        const label = metricKey === "rate" ? `${v.toFixed(1)}%` : v === 0 ? "0" : fmtNumber(Math.round(v));
        return `
          <line x1="${padL}" y1="${y.toFixed(1)}" x2="${w - padR}" y2="${y.toFixed(1)}" stroke="var(--border)" stroke-opacity="0.65"/>
          <text x="${padL - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" fill="var(--muted)" font-size="11">${label}</text>
        `;
      })
      .join("");

    const slotW = chartW / series.length;
    const barW = Math.min(34, Math.max(18, slotW * 0.42));

    const bars = series
      .map((item, idx) => {
        const val = getVal(item);
        const barH = Math.max(8, (val / maxVal) * chartH);
        const cx = padL + slotW * idx + slotW / 2;
        const x = cx - barW / 2;
        const y = padT + chartH - barH;
        const isPeak = val === peakVal;
        const fill = isPeak ? "url(#barPeakGrad)" : "url(#barMainGrad)";
        const valText = metricKey === "rate" ? `${val.toFixed(1)}%` : fmtNumber(Math.round(val));
        const metricName = metricKey === "engagements" ? "互动量" : metricKey === "rate" ? "互动率" : "播放量";

        return `
          <g>
            <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${barH.toFixed(1)}" rx="6" fill="${fill}"
              class="chart-hover-target" style="cursor:pointer;transition:opacity 0.15s ease"
              data-tip-title="${item.label}${isPeak ? "（周期最高）" : ""}"
              data-tip-body="${metricName}：${valText}"
              data-tip-x="${((cx / w) * 100).toFixed(1)}"
              data-tip-y="${((y / h) * 100).toFixed(1)}"/>
            <text x="${cx.toFixed(1)}" y="${h - 10}" text-anchor="middle" fill="var(--muted)" font-size="11.5">${item.label}</text>
          </g>
        `;
      })
      .join("");

    return `
      <div class="chart-stage" data-chart-box>
        <svg viewBox="0 0 ${w} ${h}" width="100%" height="240" style="display:block">
          <defs>
            <linearGradient id="barMainGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#60a5fa"/>
              <stop offset="100%" stop-color="#3b82f6"/>
            </linearGradient>
            <linearGradient id="barPeakGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#2dd4bf"/>
              <stop offset="100%" stop-color="#0ea5e9"/>
            </linearGradient>
          </defs>
          ${gridLines}
          ${bars}
        </svg>
        <div class="chart-tooltip" hidden></div>
      </div>
    `;
  }

  function renderDashboardDonutChart(slices, activePlatform) {
    const total = slices.reduce((sum, s) => sum + s.views, 0) || 1;
    const r = 64;
    const c = 2 * Math.PI * r;
    let accum = 0;

    const arcs = slices
      .map((slice) => {
        const ratio = slice.views / total;
        const len = ratio * c;
        const dashOffset = -accum;
        accum += len;
        const pct = (ratio * 100).toFixed(1);
        const isActive = activePlatform === "all" || activePlatform === slice.id;

        return `
          <circle cx="90" cy="90" r="${r}" fill="none" stroke="${slice.color}" stroke-width="${isActive ? 22 : 16}"
            stroke-dasharray="${len.toFixed(2)} ${(c - len).toFixed(2)}"
            stroke-dashoffset="${dashOffset.toFixed(2)}"
            transform="rotate(-90 90 90)"
            opacity="${isActive ? 1 : 0.35}"
            class="chart-hover-target" style="cursor:pointer;transition:stroke-width 0.15s ease, opacity 0.15s ease"
            data-platform-slice="${slice.id}"
            data-tip-title="${slice.name}"
            data-tip-body="${fmtNumber(slice.views)} 次播放 · 占比 ${pct}%"
            data-tip-x="50"
            data-tip-y="22"/>
        `;
      })
      .join("");

    const centerTotal = (total / 10000).toFixed(1);

    const legend = slices
      .map((s) => {
        const pct = ((s.views / total) * 100).toFixed(1);
        return `
          <div class="donut-legend-item${activePlatform === s.id ? " active" : ""}" data-action="filter-dash-platform" data-platform="${s.id}">
            <span><i class="donut-dot" style="background:${s.color}"></i>${s.name}</span>
            <span style="text-align:right">
              <strong style="display:block;font-size:12.5px">${pct}%</strong>
              <small style="color:var(--muted);font-size:11px">${fmtNumber(s.views)}</small>
            </span>
          </div>
        `;
      })
      .join("");

    return `
      <div class="donut-wrap">
        <div class="chart-stage" data-chart-box style="min-height:186px;display:grid;place-items:center">
          <svg width="180" height="180" viewBox="0 0 180 180" aria-label="平台播放分布环形图">
            <circle cx="90" cy="90" r="${r}" fill="none" stroke="var(--border)" stroke-width="20"/>
            ${arcs}
            <text x="90" y="86" text-anchor="middle" fill="var(--text)" font-size="24" font-weight="800">${centerTotal}</text>
            <text x="90" y="106" text-anchor="middle" fill="var(--muted)" font-size="11.5">万次播放</text>
          </svg>
          <div class="chart-tooltip" hidden></div>
        </div>
        <div class="donut-legend">${legend}</div>
      </div>
    `;
  }

  function bindChartTooltips(root) {
    root.querySelectorAll("[data-chart-box]").forEach((box) => {
      const tip = box.querySelector(".chart-tooltip");
      if (!tip) return;
      box.querySelectorAll(".chart-hover-target").forEach((el) => {
        el.addEventListener("mouseenter", () => {
          const title = el.getAttribute("data-tip-title") || "";
          const body = el.getAttribute("data-tip-body") || "";
          const tx = el.getAttribute("data-tip-x") || "50";
          const ty = el.getAttribute("data-tip-y") || "25";
          tip.innerHTML = `<strong style="display:block;margin-bottom:2px">${title}</strong><span>${body}</span>`;
          tip.style.left = `${tx}%`;
          tip.style.top = `${Math.max(18, Number(ty))}%`;
          tip.hidden = false;
        });
        el.addEventListener("mouseleave", () => {
          tip.hidden = true;
        });
      });
    });
  }

  window.AP_CHARTS = {
    fmtNumber,
    renderHealthRing,
    renderOverviewTrendChart,
    renderDashboardBarChart,
    renderDashboardDonutChart,
    bindChartTooltips
  };
})();
