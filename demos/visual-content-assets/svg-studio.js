(function () {
  function escXml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&apos;");
  }

  function svgToDataUrl(svg) {
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  }

  const RATIO_DIMS = {
    auto: [540, 720],
    "1:1": [640, 640],
    "2:3": [520, 780],
    "3:2": [780, 520],
    "3:4": [540, 720],
    "4:3": [720, 540],
    "4:5": [560, 700],
    "5:4": [700, 560],
    "9:16": [486, 864],
    "16:9": [864, 486],
    "21:9": [924, 396]
  };

  const BACKGROUNDS = {
    "bg-studio-warm": {
      id: "bg-studio-warm",
      name: "暖阳极简影棚.png",
      label: "暖阳极简影棚",
      size: 1420 * 1024,
      c1: "#f5e7d5",
      c2: "#e8cfb4",
      glow: "#fff7ea",
      accent: "#d98b4c",
      scene: "arch"
    },
    "bg-city-night": {
      id: "bg-city-night",
      name: "都市摩登夜景.png",
      label: "都市摩登夜景",
      size: 1680 * 1024,
      c1: "#18243b",
      c2: "#2c3d63",
      glow: "#6da6ff",
      accent: "#f5b869",
      scene: "city"
    },
    "bg-sunset-coast": {
      id: "bg-sunset-coast",
      name: "海滨日落露台.png",
      label: "海滨日落露台",
      size: 1560 * 1024,
      c1: "#f3c19d",
      c2: "#7d90c4",
      glow: "#ffe4be",
      accent: "#e27b66",
      scene: "sunset"
    },
    "bg-garden-glass": {
      id: "bg-garden-glass",
      name: "森系法式花房.png",
      label: "森系法式花房",
      size: 1490 * 1024,
      c1: "#dcead8",
      c2: "#9ebea2",
      glow: "#f6fff2",
      accent: "#4b8a6b",
      scene: "botanical"
    }
  };

  const OUTFITS = {
    "outfit-trench": {
      id: "outfit-trench",
      name: "米白羊绒大衣.png",
      label: "米白羊绒大衣",
      size: 1180 * 1024,
      main: "#efe4d4",
      lapel: "#dcc9ae",
      inner: "#3b3532",
      trim: "#b68c5a",
      style: "trench"
    },
    "outfit-blazer": {
      id: "outfit-blazer",
      name: "雾霾蓝西装套装.png",
      label: "雾霾蓝西装",
      size: 1240 * 1024,
      main: "#4c6d99",
      lapel: "#385378",
      inner: "#f7f5f0",
      trim: "#d8c7a8",
      style: "blazer"
    },
    "outfit-silk": {
      id: "outfit-silk",
      name: "鎏金丝缎礼服.png",
      label: "鎏金丝缎礼服",
      size: 1320 * 1024,
      main: "#c58f55",
      lapel: "#e6be8a",
      inner: "#8d582e",
      trim: "#fff0d6",
      style: "silk"
    },
    "outfit-tech": {
      id: "outfit-tech",
      name: "极光灰机能夹克.png",
      label: "机能风立领夹克",
      size: 1290 * 1024,
      main: "#333d4b",
      lapel: "#4e5e73",
      inner: "#20a884",
      trim: "#72a8ff",
      style: "jacket"
    }
  };

  const PERSONAS = {
    "face-linshu": {
      id: "face-linshu",
      name: "知性主播_林舒.png",
      label: "知性主播·林舒",
      size: 1360 * 1024,
      skin: "#f7d7c4",
      skinShadow: "#e7b99e",
      hair: "#4d3228",
      hairHighlight: "#7b5342",
      lip: "#c96e68",
      hairStyle: "wavy",
      glasses: false,
      defaultOutfit: "outfit-blazer",
      defaultBg: "bg-studio-warm"
    },
    "face-chenxi": {
      id: "face-chenxi",
      name: "时尚博主_陈曦.png",
      label: "时尚博主·陈曦",
      size: 1280 * 1024,
      skin: "#f9dfd0",
      skinShadow: "#e6bfa9",
      hair: "#22262e",
      hairHighlight: "#495264",
      lip: "#b84e57",
      hairStyle: "bob",
      glasses: false,
      defaultOutfit: "outfit-trench",
      defaultBg: "bg-sunset-coast"
    },
    "face-zhouming": {
      id: "face-zhouming",
      name: "职场导师_周明.png",
      label: "职场导师·周明",
      size: 1410 * 1024,
      skin: "#ecc7ad",
      skinShadow: "#d5a788",
      hair: "#24262b",
      hairHighlight: "#484d58",
      lip: "#b87a6a",
      hairStyle: "short",
      glasses: true,
      defaultOutfit: "outfit-tech",
      defaultBg: "bg-city-night"
    },
    "face-suhe": {
      id: "face-suhe",
      name: "轻奢模特_苏禾.png",
      label: "轻奢模特·苏禾",
      size: 1310 * 1024,
      skin: "#fae2d3",
      skinShadow: "#e6bfa9",
      hair: "#2f2421",
      hairHighlight: "#5d4740",
      lip: "#c75d5d",
      hairStyle: "updo",
      glasses: false,
      defaultOutfit: "outfit-silk",
      defaultBg: "bg-garden-glass"
    }
  };

  const COVERS = {
    "cover-knowledge": {
      id: "cover-knowledge",
      name: "封面参考_知识干货.png",
      label: "干货爆款封面",
      size: 980 * 1024,
      theme: "knowledge",
      c1: "#1c2d54",
      c2: "#2d6cf0",
      accent: "#ffd166",
      badge: "AI 实战方法论",
      sampleTitle: "普通人如何用 AI 提效 10 倍"
    },
    "cover-editorial": {
      id: "cover-editorial",
      name: "封面参考_轻奢画报.png",
      label: "轻奢杂志封面",
      size: 1050 * 1024,
      theme: "editorial",
      c1: "#f3e7d8",
      c2: "#d8bda0",
      accent: "#285adc",
      badge: "AUTUMN LOOKBOOK",
      sampleTitle: "极简秋冬穿搭与光影美学"
    },
    "cover-cyber": {
      id: "cover-cyber",
      name: "封面参考_科技流光.png",
      label: "科技测评封面",
      size: 1120 * 1024,
      theme: "cyber",
      c1: "#141925",
      c2: "#1e4b6e",
      accent: "#3de0b0",
      badge: "2026 EFFICIENCY LAB",
      sampleTitle: "一套工作流搞定全平台视觉"
    }
  };

  function renderBackgroundLayer(bg, w, h) {
    const cx = w * 0.5;
    let decor = "";
    if (bg.scene === "arch") {
      decor = `
        <path d="M ${w * 0.14} ${h} L ${w * 0.14} ${h * 0.28} A ${w * 0.36} ${w * 0.36} 0 0 1 ${w * 0.86} ${h * 0.28} L ${w * 0.86} ${h} Z" fill="${bg.glow}" opacity="0.52"/>
        <circle cx="${w * 0.78}" cy="${h * 0.18}" r="${Math.min(w, h) * 0.18}" fill="${bg.glow}" opacity="0.65"/>
        <line x1="0" y1="${h * 0.82}" x2="${w}" y2="${h * 0.82}" stroke="${bg.accent}" stroke-opacity="0.22" stroke-width="2"/>
      `;
    } else if (bg.scene === "city") {
      decor = `
        <circle cx="${w * 0.24}" cy="${h * 0.22}" r="${Math.min(w, h) * 0.18}" fill="${bg.glow}" opacity="0.26"/>
        <circle cx="${w * 0.78}" cy="${h * 0.3}" r="${Math.min(w, h) * 0.14}" fill="${bg.accent}" opacity="0.24"/>
        <rect x="${w * 0.06}" y="${h * 0.42}" width="${w * 0.14}" height="${h * 0.58}" fill="#0f1728" opacity="0.72"/>
        <rect x="${w * 0.22}" y="${h * 0.32}" width="${w * 0.18}" height="${h * 0.68}" fill="#121e36" opacity="0.78"/>
        <rect x="${w * 0.64}" y="${h * 0.36}" width="${w * 0.16}" height="${h * 0.64}" fill="#111b30" opacity="0.76"/>
        <rect x="${w * 0.82}" y="${h * 0.48}" width="${w * 0.13}" height="${h * 0.52}" fill="#0e1626" opacity="0.72"/>
        <g fill="${bg.accent}" opacity="0.65">
          <circle cx="${w * 0.14}" cy="${h * 0.55}" r="4"/><circle cx="${w * 0.29}" cy="${h * 0.48}" r="5"/>
          <circle cx="${w * 0.71}" cy="${h * 0.52}" r="4"/><circle cx="${w * 0.86}" cy="${h * 0.6}" r="6"/>
          <circle cx="${w * 0.46}" cy="${h * 0.25}" r="3"/><circle cx="${w * 0.6}" cy="${h * 0.2}" r="4"/>
        </g>
      `;
    } else if (bg.scene === "sunset") {
      decor = `
        <circle cx="${cx}" cy="${h * 0.42}" r="${Math.min(w, h) * 0.24}" fill="${bg.glow}" opacity="0.78"/>
        <rect x="0" y="${h * 0.62}" width="${w}" height="${h * 0.38}" fill="${bg.c2}" opacity="0.48"/>
        <path d="M 0 ${h * 0.65} Q ${w * 0.3} ${h * 0.62} ${w * 0.6} ${h * 0.66} T ${w} ${h * 0.64} L ${w} ${h} L 0 ${h} Z" fill="${bg.accent}" opacity="0.22"/>
        <line x1="0" y1="${h * 0.74}" x2="${w}" y2="${h * 0.74}" stroke="#ffffff" stroke-opacity="0.38" stroke-width="2"/>
      `;
    } else {
      decor = `
        <rect x="${w * 0.08}" y="${h * 0.08}" width="${w * 0.84}" height="${h * 0.84}" rx="28" fill="none" stroke="#ffffff" stroke-opacity="0.45" stroke-width="2"/>
        <circle cx="${w * 0.2}" cy="${h * 0.2}" r="${Math.min(w, h) * 0.2}" fill="${bg.glow}" opacity="0.58"/>
        <path d="M 0 ${h * 0.86} C ${w * 0.2} ${h * 0.64}, ${w * 0.25} ${h * 0.72}, ${w * 0.32} ${h}" fill="${bg.accent}" opacity="0.22"/>
        <path d="M ${w} ${h * 0.82} C ${w * 0.82} ${h * 0.6}, ${w * 0.74} ${h * 0.72}, ${w * 0.68} ${h}" fill="${bg.accent}" opacity="0.26"/>
      `;
    }
    return `
      <defs>
        <linearGradient id="bgGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${bg.c1}"/>
          <stop offset="100%" stop-color="${bg.c2}"/>
        </linearGradient>
        <radialGradient id="studioGlow" cx="50%" cy="35%" r="55%">
          <stop offset="0%" stop-color="${bg.glow}" stop-opacity="0.62"/>
          <stop offset="100%" stop-color="${bg.glow}" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="${w}" height="${h}" fill="url(#bgGrad)"/>
      <rect width="${w}" height="${h}" fill="url(#studioGlow)"/>
      ${decor}
    `;
  }

  function renderPortraitFigure(persona, outfit, w, h, options) {
    const scale = Math.min(w / 520, h / 700);
    const cx = w * 0.5;
    const baseY = h * 0.54;
    const isOutfitOnly = options && options.outfitOnly;

    const hairBack =
      persona.hairStyle === "wavy"
        ? `<path d="M -68 -128 C -86 -40, -90 45, -62 115 L 62 115 C 90 45, 86 -40, 68 -128 C 52 -196, -52 -196, -68 -128 Z" fill="${persona.hair}"/>`
        : persona.hairStyle === "bob"
          ? `<path d="M -66 -125 C -78 -55, -76 28, -56 64 L 56 64 C 76 28, 78 -55, 66 -125 C 48 -192, -48 -192, -66 -125 Z" fill="${persona.hair}"/>`
          : persona.hairStyle === "updo"
            ? `<circle cx="0" cy="-185" r="34" fill="${persona.hair}"/><path d="M -60 -132 C -68 -95, -62 -52, -48 -30 L 48 -30 C 62 -52, 68 -95, 60 -132 C 45 -186, -45 -186, -60 -132 Z" fill="${persona.hair}"/>`
            : `<path d="M -58 -134 C -62 -178, 62 -178, 58 -134 C 60 -110, 52 -88, 45 -80 L -45 -80 C -52 -88, -60 -110, -58 -134 Z" fill="${persona.hair}"/>`;

    const hairFront =
      persona.hairStyle === "short"
        ? `<path d="M -56 -136 C -30 -168, 35 -172, 58 -132 C 42 -148, -18 -144, -56 -120 Z" fill="${persona.hairHighlight}" opacity="0.55"/>`
        : `<path d="M -62 -136 C -28 -164, 28 -164, 62 -136 C 32 -145, 8 -132, -8 -122 C -26 -134, -46 -132, -62 -118 Z" fill="${persona.hair}"/>`;

    const glassesSvg = persona.glasses
      ? `<g stroke="#2a313b" stroke-width="3.2" fill="rgba(255,255,255,0.16)">
           <rect x="-38" y="-114" width="30" height="20" rx="6"/>
           <rect x="8" y="-114" width="30" height="20" rx="6"/>
           <line x1="-8" y1="-104" x2="8" y2="-104"/>
         </g>`
      : "";

    const headSvg = isOutfitOnly
      ? `<g opacity="0.34">
           <rect x="-14" y="-52" width="28" height="44" rx="12" fill="#8b95a3"/>
           <ellipse cx="0" cy="-98" rx="34" ry="42" fill="#a9b2bf"/>
         </g>`
      : `<g>
           ${hairBack}
           <path d="M -21 -52 L -21 16 C -21 30, 21 30, 21 16 L 21 -52 Z" fill="${persona.skinShadow}"/>
           <ellipse cx="0" cy="-102" rx="54" ry="67" fill="${persona.skin}"/>
           <path d="M -30 -122 Q -20 -128 -10 -123" stroke="${persona.hair}" stroke-width="3" fill="none" stroke-linecap="round"/>
           <path d="M 10 -123 Q 20 -128 30 -122" stroke="${persona.hair}" stroke-width="3" fill="none" stroke-linecap="round"/>
           <ellipse cx="-21" cy="-105" rx="5.2" ry="3.8" fill="#23252a"/>
           <ellipse cx="21" cy="-105" rx="5.2" ry="3.8" fill="#23252a"/>
           <circle cx="-19.5" cy="-106.5" r="1.4" fill="#ffffff"/>
           <circle cx="22.5" cy="-106.5" r="1.4" fill="#ffffff"/>
           <path d="M 0 -98 L -3 -81 L 4 -79" stroke="${persona.skinShadow}" stroke-width="2.6" fill="none" stroke-linecap="round"/>
           <path d="M -14 -64 Q 0 -54 14 -64" stroke="${persona.lip}" stroke-width="4" fill="none" stroke-linecap="round"/>
           <ellipse cx="-32" cy="-86" rx="10" ry="5" fill="${persona.lip}" opacity="0.16"/>
           <ellipse cx="32" cy="-86" rx="10" ry="5" fill="${persona.lip}" opacity="0.16"/>
           ${glassesSvg}
           ${hairFront}
         </g>`;

    let outfitSvg = "";
    if (outfit.style === "silk") {
      outfitSvg = `
        <path d="M -126 300 L -96 42 C -88 10, -56 -4, -36 10 L 0 58 L 36 10 C 56 -4, 88 10, 96 42 L 126 300 Z" fill="${outfit.main}"/>
        <path d="M -36 10 L 0 68 L 36 10 L 20 90 L 0 112 L -20 90 Z" fill="${outfit.lapel}" opacity="0.72"/>
        <path d="M -62 120 Q 0 144 62 120" stroke="${outfit.trim}" stroke-width="3" fill="none" opacity="0.8"/>
      `;
    } else if (outfit.style === "jacket") {
      outfitSvg = `
        <path d="M -142 300 L -116 40 C -108 6, -68 -14, -30 -14 L 30 -14 C 68 -14, 108 6, 116 40 L 142 300 Z" fill="${outfit.main}"/>
        <path d="M -28 -14 L 0 92 L 28 -14 Z" fill="${outfit.inner}"/>
        <path d="M -42 -16 L -12 72 L -54 88 Z" fill="${outfit.lapel}"/>
        <path d="M 42 -16 L 12 72 L 54 88 Z" fill="${outfit.lapel}"/>
        <line x1="0" y1="92" x2="0" y2="298" stroke="${outfit.trim}" stroke-width="3.2"/>
        <rect x="-86" y="128" width="44" height="10" rx="5" fill="${outfit.trim}" opacity="0.7"/>
        <rect x="42" y="128" width="44" height="10" rx="5" fill="${outfit.trim}" opacity="0.7"/>
      `;
    } else {
      outfitSvg = `
        <path d="M -140 300 L -112 36 C -104 4, -64 -10, -28 -12 L 28 -12 C 64 -10, 104 4, 112 36 L 140 300 Z" fill="${outfit.main}"/>
        <path d="M -26 -10 L 0 118 L 26 -10 Z" fill="${outfit.inner}"/>
        <path d="M -30 -12 L -74 34 L -20 132 L -4 114 Z" fill="${outfit.lapel}"/>
        <path d="M 30 -12 L 74 34 L 20 132 L 4 114 Z" fill="${outfit.lapel}"/>
        <circle cx="-16" cy="176" r="5" fill="${outfit.trim}"/>
        <circle cx="16" cy="176" r="5" fill="${outfit.trim}"/>
        <circle cx="-16" cy="216" r="5" fill="${outfit.trim}"/>
        <circle cx="16" cy="216" r="5" fill="${outfit.trim}"/>
      `;
    }

    return `<g transform="translate(${cx.toFixed(1)}, ${baseY.toFixed(1)}) scale(${scale.toFixed(3)})">
      ${headSvg}
      ${outfitSvg}
    </g>`;
  }

  function renderStudioCard(options) {
    const ratio = options.ratio || "3:4";
    const dims = RATIO_DIMS[ratio] || RATIO_DIMS["3:4"];
    const w = dims[0];
    const h = dims[1];
    const bg = options.bg || BACKGROUNDS["bg-studio-warm"];
    const persona = options.persona || PERSONAS["face-linshu"];
    const outfit = options.outfit || OUTFITS["outfit-blazer"];
    const tag = options.tag || "";
    const footer = options.footer || "";

    const body = options.bgOnly
      ? ""
      : renderPortraitFigure(persona, outfit, w, h, { outfitOnly: Boolean(options.outfitOnly) });

    const badgeSvg = tag
      ? `<g transform="translate(22, 22)">
           <rect width="${Math.max(116, tag.length * 14 + 28)}" height="32" rx="16" fill="rgba(18, 22, 30, 0.66)"/>
           <text x="14" y="21" fill="#ffffff" font-family="Microsoft YaHei UI, Segoe UI, sans-serif" font-size="13" font-weight="700">${escXml(tag)}</text>
         </g>`
      : "";

    const footerSvg = footer
      ? `<g transform="translate(22, ${h - 48})">
           <rect width="${Math.min(w - 44, Math.max(168, footer.length * 11 + 28))}" height="28" rx="8" fill="rgba(18, 22, 30, 0.54)"/>
           <text x="12" y="19" fill="rgba(255,255,255,0.92)" font-family="Microsoft YaHei UI, Segoe UI, sans-serif" font-size="12">${escXml(footer)}</text>
         </g>`
      : "";

    return svgToDataUrl(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
        ${renderBackgroundLayer(bg, w, h)}
        ${body}
        ${badgeSvg}
        ${footerSvg}
      </svg>`
    );
  }

  function renderCoverCard(cover, titleText, ratio, metaTag) {
    const dims = RATIO_DIMS[ratio || "3:4"] || RATIO_DIMS["3:4"];
    const w = dims[0];
    const h = dims[1];
    const title = (titleText || cover.sampleTitle).trim();
    const isLight = cover.theme === "editorial";
    const textColor = isLight ? "#1f2529" : "#ffffff";
    const subColor = isLight ? "#525d68" : "rgba(255,255,255,0.78)";
    const line1 = title.slice(0, 10);
    const line2 = title.slice(10, 20);
    const fontSize = Math.round(Math.min(w, h) * 0.088);

    return svgToDataUrl(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
        <defs>
          <linearGradient id="covGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="${cover.c1}"/>
            <stop offset="100%" stop-color="${cover.c2}"/>
          </linearGradient>
        </defs>
        <rect width="${w}" height="${h}" fill="url(#covGrad)"/>
        <circle cx="${w * 0.84}" cy="${h * 0.22}" r="${Math.min(w, h) * 0.26}" fill="${cover.accent}" opacity="0.22"/>
        <circle cx="${w * 0.16}" cy="${h * 0.82}" r="${Math.min(w, h) * 0.22}" fill="#ffffff" opacity="0.1"/>
        <rect x="${w * 0.08}" y="${h * 0.08}" width="${w * 0.84}" height="${h * 0.84}" rx="20" fill="none" stroke="${cover.accent}" stroke-opacity="0.48" stroke-width="2"/>
        <rect x="${w * 0.12}" y="${h * 0.14}" width="176" height="34" rx="17" fill="${cover.accent}"/>
        <text x="${w * 0.12 + 18}" y="${h * 0.14 + 22}" fill="#14181f" font-family="Microsoft YaHei UI, Segoe UI, sans-serif" font-size="13" font-weight="700">${escXml(cover.badge)}</text>
        <text x="${w * 0.12}" y="${h * 0.45}" fill="${textColor}" font-family="Microsoft YaHei UI, Segoe UI, sans-serif" font-size="${fontSize}" font-weight="800">${escXml(line1)}</text>
        ${line2 ? `<text x="${w * 0.12}" y="${h * 0.45 + fontSize * 1.28}" fill="${cover.accent}" font-family="Microsoft YaHei UI, Segoe UI, sans-serif" font-size="${fontSize}" font-weight="800">${escXml(line2)}</text>` : ""}
        <rect x="${w * 0.12}" y="${h * 0.68}" width="${w * 0.24}" height="6" rx="3" fill="${cover.accent}"/>
        <text x="${w * 0.12}" y="${h * 0.77}" fill="${subColor}" font-family="Microsoft YaHei UI, Segoe UI, sans-serif" font-size="16" font-weight="600">${escXml(metaTag || "封面风格复刻 · 高清排版生成")}</text>
      </svg>`
    );
  }

  function renderCustomUploadResult(image1DataUrl, image2DataUrl, opts) {
    const dims = RATIO_DIMS[opts.ratio || "9:16"] || RATIO_DIMS["9:16"];
    const w = dims[0];
    const h = dims[1];
    const mainImg = opts.mode === "person" ? image2DataUrl || image1DataUrl : image2DataUrl || image1DataUrl;
    const tag = `${opts.modeLabel} · ${opts.resolution.toUpperCase()} · ${opts.quality === "high" ? "高级" : "均衡"}`;
    const note = opts.text ? `要求：${opts.text.slice(0, 18)}` : "AI 视觉自然融合完成（本地内存预览）";

    return svgToDataUrl(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
        <defs>
          <linearGradient id="customBg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#1d2b44"/>
            <stop offset="100%" stop-color="#2c496f"/>
          </linearGradient>
        </defs>
        <rect width="${w}" height="${h}" fill="url(#customBg)"/>
        <image href="${mainImg}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice"/>
        <rect x="0" y="${h - 92}" width="${w}" height="92" fill="rgba(16, 20, 28, 0.68)"/>
        <rect x="20" y="20" width="${Math.max(150, tag.length * 11 + 24)}" height="32" rx="16" fill="rgba(39, 110, 241, 0.92)"/>
        <text x="34" y="41" fill="#ffffff" font-family="Microsoft YaHei UI, Segoe UI, sans-serif" font-size="13" font-weight="700">${escXml(tag)}</text>
        <text x="20" y="${h - 48}" fill="#ffffff" font-family="Microsoft YaHei UI, Segoe UI, sans-serif" font-size="15" font-weight="700">${escXml(opts.modeLabel)} 融合结果</text>
        <text x="20" y="${h - 22}" fill="rgba(255,255,255,0.82)" font-family="Microsoft YaHei UI, Segoe UI, sans-serif" font-size="12">${escXml(note)}</text>
      </svg>`
    );
  }

  function buildPresetCatalog() {
    const outfits = Object.values(OUTFITS).map((item) => ({
      id: item.id,
      category: "outfit",
      label: item.label,
      path: `演示素材/服装/${item.name}`,
      name: item.name,
      size: item.size,
      type: "image/svg+xml",
      previewDataUrl: renderStudioCard({
        ratio: "3:4",
        bg: BACKGROUNDS["bg-studio-warm"],
        outfit: item,
        outfitOnly: true,
        tag: `服装参考 · ${item.label}`
      })
    }));

    const personas = Object.values(PERSONAS).map((item) => ({
      id: item.id,
      category: "persona",
      label: item.label,
      path: `演示素材/人物/${item.name}`,
      name: item.name,
      size: item.size,
      type: "image/svg+xml",
      previewDataUrl: renderStudioCard({
        ratio: "3:4",
        bg: BACKGROUNDS[item.defaultBg],
        persona: item,
        outfit: OUTFITS[item.defaultOutfit],
        tag: item.label
      })
    }));

    const backgrounds = Object.values(BACKGROUNDS).map((item) => ({
      id: item.id,
      category: "background",
      label: item.label,
      path: `演示素材/背景/${item.name}`,
      name: item.name,
      size: item.size,
      type: "image/svg+xml",
      previewDataUrl: renderStudioCard({
        ratio: "3:4",
        bg: item,
        bgOnly: true,
        tag: `背景参考 · ${item.label}`
      })
    }));

    const covers = Object.values(COVERS).map((item) => ({
      id: item.id,
      category: "cover",
      label: item.label,
      path: `演示素材/封面/${item.name}`,
      name: item.name,
      size: item.size,
      type: "image/svg+xml",
      previewDataUrl: renderCoverCard(item, item.sampleTitle, "3:4", "封面风格参考图")
    }));

    return {
      outfits,
      personas,
      backgrounds,
      covers,
      all: [...personas, ...outfits, ...backgrounds, ...covers]
    };
  }

  function findMetaByPath(filePath, catalog) {
    if (!filePath) return null;
    const hit = catalog.all.find((item) => item.path === filePath);
    return hit || null;
  }

  function composeGenerationResult(req, image1Obj, image2Obj, catalog) {
    const modeLabels = {
      clothing: "换服装",
      background: "换背景",
      face: "换脸",
      person: "换人物",
      replicate: "复刻图片",
      cover: "复刻封面图"
    };
    const modeLabel = modeLabels[req.mode] || "AI 生成";
    const m1 = findMetaByPath(req.image1Path, catalog);
    const m2 = findMetaByPath(req.image2Path, catalog);

    if ((!m1 && image1Obj && image1Obj.previewDataUrl) || (req.image2Path && !m2 && image2Obj && image2Obj.previewDataUrl)) {
      return renderCustomUploadResult(
        image1Obj ? image1Obj.previewDataUrl : "",
        image2Obj ? image2Obj.previewDataUrl : "",
        {
          mode: req.mode,
          modeLabel,
          ratio: req.ratio,
          resolution: req.resolution,
          quality: req.quality,
          text: req.text
        }
      );
    }

    const resBadge = `${modeLabel} · ${req.ratio === "auto" ? "智能比例" : req.ratio} · ${req.resolution.toUpperCase()} ${req.quality === "high" ? "高级" : "均衡"}`;
    const promptNote = req.text && req.text.trim()
      ? `${req.enhancePrompt ? "[强化] " : ""}${req.text.trim().slice(0, 20)}`
      : "一致性融合完成 · 演示成片";

    if (req.mode === "cover") {
      const cover = (m1 && COVERS[m1.id]) || COVERS["cover-knowledge"];
      return renderCoverCard(cover, req.text || cover.sampleTitle, req.ratio, resBadge);
    }

    const defaultP1 = PERSONAS["face-linshu"];
    const defaultP2 = PERSONAS["face-chenxi"];

    if (req.mode === "clothing") {
      const targetPersona = (m2 && PERSONAS[m2.id]) || defaultP1;
      const targetOutfit = (m1 && OUTFITS[m1.id]) || OUTFITS["outfit-trench"];
      const targetBg = BACKGROUNDS[targetPersona.defaultBg] || BACKGROUNDS["bg-studio-warm"];
      return renderStudioCard({
        ratio: req.ratio,
        bg: targetBg,
        persona: targetPersona,
        outfit: targetOutfit,
        tag: resBadge,
        footer: promptNote
      });
    }

    if (req.mode === "background") {
      const targetPersona = (m2 && PERSONAS[m2.id]) || defaultP1;
      const targetOutfit = OUTFITS[targetPersona.defaultOutfit] || OUTFITS["outfit-blazer"];
      const targetBg = (m1 && BACKGROUNDS[m1.id]) || BACKGROUNDS["bg-city-night"];
      return renderStudioCard({
        ratio: req.ratio,
        bg: targetBg,
        persona: targetPersona,
        outfit: targetOutfit,
        tag: resBadge,
        footer: promptNote
      });
    }

    if (req.mode === "face") {
      const facePersona = (m1 && PERSONAS[m1.id]) || defaultP2;
      const bodyPersona = (m2 && PERSONAS[m2.id]) || defaultP1;
      const targetOutfit = OUTFITS[bodyPersona.defaultOutfit] || OUTFITS["outfit-blazer"];
      const targetBg = BACKGROUNDS[bodyPersona.defaultBg] || BACKGROUNDS["bg-studio-warm"];
      return renderStudioCard({
        ratio: req.ratio,
        bg: targetBg,
        persona: facePersona,
        outfit: targetOutfit,
        tag: resBadge,
        footer: promptNote
      });
    }

    if (req.mode === "person") {
      const sceneSource = (m1 && PERSONAS[m1.id]) || defaultP1;
      const newPerson = (m2 && PERSONAS[m2.id]) || defaultP2;
      const targetBg = (m1 && BACKGROUNDS[m1.id]) || BACKGROUNDS[sceneSource.defaultBg] || BACKGROUNDS["bg-sunset-coast"];
      const targetOutfit = OUTFITS[newPerson.defaultOutfit] || OUTFITS["outfit-trench"];
      return renderStudioCard({
        ratio: req.ratio,
        bg: targetBg,
        persona: newPerson,
        outfit: targetOutfit,
        tag: resBadge,
        footer: promptNote
      });
    }

    // replicate mode
    const basePersona = (m1 && PERSONAS[m1.id]) || PERSONAS["face-suhe"];
    const altOutfitKeys = Object.keys(OUTFITS);
    const altOutfit = OUTFITS[altOutfitKeys[(altOutfitKeys.indexOf(basePersona.defaultOutfit) + 1) % altOutfitKeys.length]];
    const altBgKeys = Object.keys(BACKGROUNDS);
    const altBg = BACKGROUNDS[altBgKeys[(altBgKeys.indexOf(basePersona.defaultBg) + 1) % altBgKeys.length]];
    return renderStudioCard({
      ratio: req.ratio,
      bg: altBg,
      persona: basePersona,
      outfit: altOutfit,
      tag: resBadge,
      footer: promptNote
    });
  }

  window.VC_STUDIO = {
    buildPresetCatalog,
    composeGenerationResult,
    COVERS
  };
})();
