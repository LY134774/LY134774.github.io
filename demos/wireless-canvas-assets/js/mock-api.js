(() => {
  "use strict";

  const ORIG_FETCH = window.fetch.bind(window);
  const STORAGE_KEY = "wc_demo_state_v1";
  const DEMO_VIDEO_URL = "../assets/videos/3.mp4";
  const now = () => Date.now();
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  function escSvg(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function svgToDataUrl(svg) {
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  }

  function wrapText(str, maxChars = 14, maxLines = 3) {
    const clean = String(str || "").replace(/\s+/g, " ").trim();
    if (!clean) return ["AI 生成视觉方案"];
    const out = [];
    for (let i = 0; i < clean.length && out.length < maxLines; i += maxChars) {
      let chunk = clean.slice(i, i + maxChars);
      if (out.length === maxLines - 1 && i + maxChars < clean.length) chunk = chunk.slice(0, -1) + "…";
      out.push(chunk);
    }
    return out;
  }

  // High-aesthetic editorial/product SVG artwork generator (zero external assets, zero client imagery)
  function makeArtSvg({
    title = "MODERN CANVAS",
    subtitle = "380G PURE COTTON · STUDIO",
    badge = "AI RENDER",
    theme = "avocado",
    w = 720,
    h = 720,
    motif = "garment",
  } = {}) {
    const palettes = {
      avocado: ["#f4f7ee", "#dbe7c9", "#8ea849", "#1f2937", "#5c7026"],
      fabric: ["#eef1e6", "#d5dfc0", "#7c9442", "#1e293b", "#4f6224"],
      studio: ["#f3f4f6", "#e2e8f0", "#475569", "#0f172a", "#334155"],
      cobalt: ["#0f172a", "#1e3a8a", "#38bdf8", "#f8fafc", "#93c5fd"],
      amber: ["#1c1917", "#44403c", "#f59e0b", "#fafaf9", "#fcd34d"],
      rose: ["#1f172a", "#4c1d95", "#f472b6", "#f8fafc", "#fbcfe8"],
      emerald: ["#06281e", "#0f766e", "#34d399", "#ecfdf5", "#a7f3d0"],
      minimal: ["#fafaf9", "#e7e5e4", "#292524", "#1c1917", "#78716c"],
    };
    const [bg1, bg2, accent, ink, sub] = palettes[theme] || palettes.cobalt;
    const isLight = ["avocado", "fabric", "studio", "minimal"].includes(theme);
    const lines = wrapText(title, 13, 2);

    let graphic = "";
    if (motif === "garment") {
      graphic = `
        <g transform="translate(${w * 0.5}, ${h * 0.52})">
          <ellipse cx="0" cy="170" rx="145" ry="22" fill="${ink}" opacity="0.1"/>
          <path d="M-92,-130 L-168,-52 L-134,125 L-96,120 L-82,12 L-82,148 L82,148 L82,12 L96,120 L134,125 L168,-52 L92,-130 C64,-100 -64,-100 -92,-130 Z"
                fill="${accent}" stroke="${ink}" stroke-opacity="0.16" stroke-width="3"/>
          <path d="M-46,-126 C-28,-88 28,-88 46,-126" fill="none" stroke="${bg1}" stroke-width="10" stroke-linecap="round" opacity="0.5"/>
          <rect x="-46" y="-42" width="92" height="58" rx="8" fill="${bg1}" opacity="0.88"/>
          <text x="0" y="-17" text-anchor="middle" fill="${ink}" font-family="system-ui, sans-serif" font-size="13" font-weight="800" letter-spacing="1.2">STUDIO</text>
          <text x="0" y="3" text-anchor="middle" fill="${sub}" font-family="system-ui, sans-serif" font-size="11" font-weight="700">ESSENTIALS</text>
        </g>`;
    } else if (motif === "fabric") {
      graphic = `
        <g opacity="0.85">
          <path d="M0,${h * 0.42} Q${w * 0.25},${h * 0.3} ${w * 0.5},${h * 0.44} T${w},${h * 0.38} L${w},${h} L0,${h} Z" fill="${accent}" opacity="0.34"/>
          <path d="M0,${h * 0.58} Q${w * 0.32},${h * 0.46} ${w * 0.62},${h * 0.6} T${w},${h * 0.52} L${w},${h} L0,${h} Z" fill="${accent}" opacity="0.52"/>
          <path d="M0,${h * 0.74} Q${w * 0.35},${h * 0.64} ${w * 0.7},${h * 0.78} T${w},${h * 0.7} L${w},${h} L0,${h} Z" fill="${accent}" opacity="0.72"/>
          <circle cx="${w * 0.72}" cy="${h * 0.36}" r="74" fill="${bg1}" opacity="0.75"/>
          <circle cx="${w * 0.72}" cy="${h * 0.36}" r="54" fill="none" stroke="${sub}" stroke-width="2" stroke-dasharray="6 5"/>
          <text x="${w * 0.72}" y="${h * 0.37}" text-anchor="middle" fill="${ink}" font-family="system-ui, sans-serif" font-size="15" font-weight="800">380G</text>
        </g>`;
    } else if (motif === "portrait") {
      graphic = `
        <g transform="translate(${w * 0.5}, ${h * 0.54})">
          <circle cx="0" cy="-24" r="148" fill="${accent}" opacity="0.18"/>
          <circle cx="0" cy="-64" r="56" fill="${accent}" opacity="0.82"/>
          <path d="M-112,132 C-102,44 -58,12 0,12 C58,12 102,44 112,132 Z" fill="${accent}" opacity="0.74"/>
          <circle cx="88" cy="-120" r="34" fill="${sub}" opacity="0.35"/>
        </g>`;
    } else if (motif === "cinema") {
      graphic = `
        <g>
          <rect x="44" y="${h * 0.28}" width="${w - 88}" height="${h * 0.44}" rx="18" fill="${accent}" opacity="0.18" stroke="${accent}" stroke-opacity="0.45"/>
          <circle cx="${w * 0.68}" cy="${h * 0.48}" r="76" fill="${accent}" opacity="0.38"/>
          <path d="M44,${h * 0.64} L${w * 0.34},${h * 0.45} L${w * 0.58},${h * 0.58} L${w * 0.8},${h * 0.4} L${w - 44},${h * 0.64} Z" fill="${accent}" opacity="0.65"/>
          <circle cx="${w * 0.5}" cy="${h * 0.5}" r="32" fill="${ink}" opacity="0.22"/>
          <polygon points="${w * 0.5 - 8},${h * 0.5 - 12} ${w * 0.5 + 14},${h * 0.5} ${w * 0.5 - 8},${h * 0.5 + 12}" fill="${ink}"/>
        </g>`;
    } else {
      graphic = `
        <g>
          <circle cx="${w * 0.72}" cy="${h * 0.34}" r="140" fill="${accent}" opacity="0.22"/>
          <rect x="${w * 0.14}" y="${h * 0.38}" width="${w * 0.48}" height="${h * 0.36}" rx="22" fill="${accent}" opacity="0.28" stroke="${accent}" stroke-opacity="0.5"/>
          <circle cx="${w * 0.38}" cy="${h * 0.56}" r="58" fill="${accent}" opacity="0.78"/>
        </g>`;
    }

    const titleSvg = lines
      .map(
        (ln, i) =>
          `<text x="48" y="${122 + i * 44}" fill="${ink}" font-family="PingFang SC, Microsoft YaHei, system-ui, sans-serif" font-size="34" font-weight="800">${escSvg(ln)}</text>`
      )
      .join("");

    return svgToDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${bg1}"/>
          <stop offset="100%" stop-color="${bg2}"/>
        </linearGradient>
      </defs>
      <rect width="${w}" height="${h}" fill="url(#bg)"/>
      ${graphic}
      <rect x="48" y="42" width="124" height="30" rx="15" fill="${isLight ? "rgba(15,23,42,0.08)" : "rgba(255,255,255,0.14)"}"/>
      <text x="110" y="61" text-anchor="middle" fill="${ink}" font-family="system-ui, sans-serif" font-size="12" font-weight="700" letter-spacing="0.8">${escSvg(badge)}</text>
      ${titleSvg}
      <text x="48" y="${h - 42}" fill="${sub}" font-family="PingFang SC, Microsoft YaHei, system-ui, sans-serif" font-size="16" font-weight="600">${escSvg(subtitle)}</text>
    </svg>`);
  }

  // Pre-rendered crisp demo SVG assets
  const ART = {
    hoodieBase: makeArtSvg({ title: "牛油果绿廓形卫衣", subtitle: "商品原图 · 棚拍白底参考", badge: "PRODUCT REF", theme: "avocado", motif: "garment" }),
    detail1: makeArtSvg({ title: "SENSORY TOUCH", subtitle: "380G 重磅纯棉 · 亲肤毛圈质感特写", badge: "卖点图 01", theme: "fabric", motif: "fabric" }),
    detail2: makeArtSvg({ title: "MODERN CANVAS", subtitle: "高街极简落肩廓形 · 都市日常实穿", badge: "卖点图 02", theme: "avocado", motif: "garment" }),
    detail3: makeArtSvg({ title: "STUDIO DETAIL", subtitle: "双针加固罗纹领口 · 立体剪裁细节", badge: "卖点图 03", theme: "studio", motif: "garment" }),
    cinemaRef: makeArtSvg({ title: "赛博霓虹都市夜景", subtitle: "电影级宽银幕关键帧参考", badge: "SCENE REF", theme: "cobalt", motif: "cinema", w: 960, h: 540 }),
    cinemaOut: makeArtSvg({ title: "雨夜霓虹漫步分镜", subtitle: "AI 关键帧 · 35mm 变形镜头光斑", badge: "KEYFRAME", theme: "rose", motif: "cinema", w: 960, h: 540 }),
    watchDesign: makeArtSvg({ title: "极简钛金属智能表", subtitle: "工业设计 · 哑光金属质感渲染", badge: "PRODUCT", theme: "minimal", motif: "abstract" }),
    coffeePoster: makeArtSvg({ title: "晨屿冷萃咖啡海报", subtitle: "12 小时低温慢萃 · 商业KV", badge: "CAMPAIGN", theme: "amber", motif: "abstract" }),
    char1: makeArtSvg({ title: "林知夏 · 都市女主", subtitle: "固定角色资产 · 暖光人像", badge: "CHARACTER", theme: "amber", motif: "portrait" }),
    char2: makeArtSvg({ title: "陈默 · 极客主理人", subtitle: "固定角色资产 · 科技蓝调", badge: "CHARACTER", theme: "cobalt", motif: "portrait" }),
    char3: makeArtSvg({ title: "苏晚 · 品牌体验官", subtitle: "固定角色资产 · 森系自然光", badge: "CHARACTER", theme: "emerald", motif: "portrait" }),
    scene1: makeArtSvg({ title: "极简原木阳光展厅", subtitle: "固定场景资产 · 建筑空间", badge: "SCENE", theme: "minimal", motif: "cinema" }),
  };

  const UPSTREAM_CATALOG = [
    { id: "gpt-image-2", kind: "image", desc: "高保真商业设计生图模型" },
    { id: "nano-banana-pro", kind: "image", desc: "多图融合与一致性编辑模型" },
    { id: "Qwen/Qwen-Image-2512", kind: "image", desc: "中英文字体排版增强生图" },
    { id: "Qwen/Qwen-Image-Edit", kind: "image", desc: "指令驱动局部图像编辑" },
    { id: "FLUX.1-Kontext-Pro", kind: "image", desc: "风格迁移与角色一致渲染" },
    { id: "Doubao-Seedream-4.0", kind: "image", desc: "电商场景与光影棚拍生图" },
    { id: "gemini-3-flash-preview", kind: "chat", desc: "高速多模态视觉分析 LLM" },
    { id: "gpt-5.4", kind: "chat", desc: "复杂工作流策划与脚本模型" },
    { id: "Qwen/Qwen3-32B", kind: "chat", desc: "中文提示词工程优化模型" },
    { id: "OpenGVLab/InternVL3_5-241B", kind: "chat", desc: "深度视觉理解 VL 模型" },
    { id: "PaddlePaddle/ERNIE-4.5-VL", kind: "chat", desc: "图文推理与商品拆解模型" },
    { id: "deepseek-v4-pro", kind: "chat", desc: "结构化分镜与逻辑推理模型" },
    { id: "veo3-fast", kind: "video", desc: "高清电影级图生视频模型" },
    { id: "kling-v2-master", kind: "video", desc: "人物动作与运镜可控视频模型" },
    { id: "doubao-seedance-1-0-pro", kind: "video", desc: "高速电商商品动态视频生成" },
    { id: "minimax-hailuo-02", kind: "video", desc: "叙事分镜连续视频模型" },
  ];

  function createSeedState() {
    const t0 = now();
    const providers = [
      {
        id: "demo_cloud",
        name: "云端模型平台（演示）",
        base_url: "https://api.demo-cloud.example/v1",
        api_key: "demo-key-••••••••8a3f",
        protocol: "openai",
        enabled: true,
        image_models: ["gpt-image-2", "nano-banana-pro", "FLUX.1-Kontext-Pro", "Doubao-Seedream-4.0"],
        chat_models: ["gemini-3-flash-preview", "gpt-5.4", "Qwen/Qwen3-32B", "deepseek-v4-pro"],
        video_models: ["veo3-fast", "kling-v2-master", "doubao-seedance-1-0-pro"],
      },
      {
        id: "modelscope",
        name: "ModelScope 开源社区",
        base_url: "https://api.demo-modelscope.example/v1",
        api_key: "demo-ms-••••••••4c2d",
        protocol: "modelscope",
        enabled: true,
        image_models: ["Qwen/Qwen-Image-2512", "Qwen/Qwen-Image-Edit"],
        chat_models: ["Qwen/Qwen3-32B", "OpenGVLab/InternVL3_5-241B", "PaddlePaddle/ERNIE-4.5-VL"],
        video_models: [],
      },
      {
        id: "demo_video",
        name: "视频聚合平台（演示）",
        base_url: "https://api.demo-video.example/v1",
        api_key: "demo-vid-••••••••9f1e",
        protocol: "openai",
        enabled: true,
        image_models: ["gpt-image-2"],
        chat_models: ["gemini-3-flash-preview"],
        video_models: ["veo3-fast", "minimax-hailuo-02", "kling-v2-master"],
      },
      {
        id: "runninghub",
        name: "RunningHub 工作流",
        base_url: "https://api.demo-rh.example",
        api_key: "demo-rh-••••••••6b0a",
        protocol: "runninghub",
        enabled: true,
        image_models: [],
        chat_models: [],
        video_models: [],
        rh_workflows: [
          { id: "demo_rh_wf_01", workflowId: "demo_rh_wf_01", name: "电商棚拍换景工作流（演示）" },
          { id: "demo_rh_wf_02", workflowId: "demo_rh_wf_02", name: "商品主图高清精修（演示）" },
        ],
      },
    ];

    const canvases = [
      {
        id: "canvas_ecommerce_01",
        title: "电商详情页多模态编排",
        project: "default",
        kind: "classic",
        created_at: t0 - 3 * 3600000,
        updated_at: t0 - 12 * 60000,
        viewport: { x: 48, y: 84, scale: 0.68 },
        nodes: [
          {
            id: "img_product_01",
            type: "image",
            x: 40,
            y: 110,
            url: ART.hoodieBase,
            name: "avocado_hoodie.png",
          },
          {
            id: "llm_director_01",
            type: "llm",
            x: 390,
            y: 10,
            llmProvider: "demo_cloud",
            model: "gemini-3-flash-preview",
            mode: "node",
            showSystem: false,
            systemPrompt: "你是资深电商视觉创意总监，请结合商品图拆解品牌调性并输出 3 屏详情页视觉描述词。",
            userInput: "根据我上传的商品图，直接输出高转化率的 3 屏详情页策划方案（面料质感、廓形穿搭、细节工艺）。",
            outputText:
              "### 1. 品牌与品类深度分析\n- **品类识别**：潮流基础款重磅落肩卫衣（Streetwear Essentials）\n- **调性锁定**：Urban Zen 都市松弛感 × High-Street Minimalism 极简高街\n\n### 2. 三屏核心卖点视觉方案\n1. **首屏面料特写（SENSORY TOUCH）**：微距展示 380G 纯棉毛圈肌理，柔光侧逆光凸显亲肤蓬松感。\n2. **次屏廓形穿搭（MODERN CANVAS）**：极简水泥灰棚拍背景，自然垂坠落肩版型配留白英文标题排版。\n3. **三屏工艺细节（STUDIO DETAIL）**：双针加固罗纹领口与袖口特写，配合参数标尺增强品质信赖感。",
            llmInputHeight: 96,
            llmOutputHeight: 155,
            running: false,
            runStatus: "done",
          },
          {
            id: "loop_batch_01",
            type: "loop",
            x: 40,
            y: 470,
            count: 3,
            mode: "parallel",
            showPrompt: true,
            loopStart: 1,
            variablePrompt: "生成第[计数]张电商卖点海报，保持牛油果绿色调与极简杂志排版统一",
            fixedPrompt: "",
          },
          {
            id: "prompt_style_01",
            type: "prompt",
            x: 40,
            y: 780,
            text: "商业级电商棚拍视觉，干净柔和自然漫射光，高级极简杂志留白构图，380G 纯棉面料清晰纹理，高质感细节，8k 摄影画质。",
          },
          {
            id: "gen_api_01",
            type: "generator",
            x: 390,
            y: 590,
            apiProvider: "demo_cloud",
            model: "gpt-image-2",
            ratio: "square",
            resolution: "1k",
            count: 1,
            inputs: [],
            runStatus: "done",
          },
          {
            id: "out_detail_01",
            type: "output",
            x: 840,
            y: 470,
            images: [
              { url: ART.detail1, prompt: "第1屏：SENSORY TOUCH 380G纯棉毛圈面料微距特写", runMs: 18400 },
              { url: ART.detail2, prompt: "第2屏：MODERN CANVAS 都市高街极简廓形穿搭", runMs: 22100 },
              { url: ART.detail3, prompt: "第3屏：STUDIO DETAIL 立体剪裁与罗纹工艺细节", runMs: 19600 },
            ],
          },
        ],
        connections: [
          { id: "c_1", from: "img_product_01", to: "llm_director_01" },
          { id: "c_2", from: "img_product_01", to: "gen_api_01" },
          { id: "c_3", from: "llm_director_01", to: "gen_api_01" },
          { id: "c_4", from: "loop_batch_01", to: "gen_api_01" },
          { id: "c_5", from: "prompt_style_01", to: "gen_api_01" },
          { id: "c_6", from: "gen_api_01", to: "out_detail_01" },
        ],
        logs: [
          {
            id: "log_seed_1",
            time: t0 - 15 * 60000,
            type: "generator",
            model: "gpt-image-2",
            prompt: "牛油果绿廓形卫衣 · 3 屏详情页视觉批量出图",
            outputs: [{ url: ART.detail1 }, { url: ART.detail2 }, { url: ART.detail3 }],
            runMs: 21400,
          },
        ],
      },
      {
        id: "canvas_video_story_02",
        title: "AI 影视分镜与视频生成链路",
        project: "default",
        kind: "classic",
        created_at: t0 - 8 * 3600000,
        updated_at: t0 - 45 * 60000,
        viewport: { x: 60, y: 110, scale: 0.82 },
        nodes: [
          { id: "v_img_1", type: "image", x: 40, y: 100, url: ART.cinemaRef, name: "cyber_night_ref.png" },
          {
            id: "v_prompt_1",
            type: "prompt",
            x: 40,
            y: 410,
            text: "雨后赛博都市街头，柔和冷暖霓虹反射在湿润地面，镜头缓慢推进，35mm 电影变形镜头光斑，高氛围电影感。",
          },
          {
            id: "v_llm_1",
            type: "llm",
            x: 380,
            y: 80,
            llmProvider: "demo_cloud",
            model: "gpt-5.4",
            mode: "node",
            userInput: "将输入画面扩写为 5 秒电影运镜视频提示词（含前景、光线与镜头运动）。",
            outputText: "镜头以 35mm 低机位缓慢向前推近，雨丝在青蓝色霓虹招牌与琥珀色车灯间形成丁达尔光束，湿润沥青路面映出流动光影，结尾轻微景深虚化。",
            llmInputHeight: 90,
            llmOutputHeight: 130,
          },
          {
            id: "v_video_1",
            type: "video",
            x: 740,
            y: 160,
            apiProvider: "demo_video",
            model: "veo3-fast",
            duration: 5,
            aspectRatio: "16:9",
            runStatus: "done",
          },
          {
            id: "v_out_1",
            type: "output",
            x: 1100,
            y: 160,
            images: [{ url: DEMO_VIDEO_URL, kind: "video", prompt: "雨夜霓虹电影级推镜头 5s 演示成片", runMs: 31200 }],
          },
        ],
        connections: [
          { id: "vc_1", from: "v_img_1", to: "v_llm_1" },
          { id: "vc_2", from: "v_prompt_1", to: "v_llm_1" },
          { id: "vc_3", from: "v_img_1", to: "v_video_1" },
          { id: "vc_4", from: "v_llm_1", to: "v_video_1" },
          { id: "vc_5", from: "v_video_1", to: "v_out_1" },
        ],
        logs: [],
      },
      {
        id: "canvas_multimodel_03",
        title: "多平台模型视觉方案对比",
        project: "default",
        kind: "classic",
        created_at: t0 - 24 * 3600000,
        updated_at: t0 - 3 * 3600000,
        viewport: { x: 60, y: 90, scale: 0.8 },
        nodes: [
          {
            id: "m_prompt_1",
            type: "prompt",
            x: 50,
            y: 230,
            text: "极简钛金属智能手表商业广告主图，深灰石材底座，精准轮廓高光，工业设计质感渲染。",
          },
          {
            id: "m_gen_1",
            type: "generator",
            x: 410,
            y: 70,
            apiProvider: "demo_cloud",
            model: "gpt-image-2",
            ratio: "square",
            resolution: "1k",
            count: 1,
          },
          {
            id: "m_ms_1",
            type: "msgen",
            x: 410,
            y: 410,
            msgenModel: "zimage",
            msRatio: "square",
            msResolution: "1k",
            count: 1,
          },
          {
            id: "m_out_1",
            type: "output",
            x: 790,
            y: 70,
            images: [{ url: ART.watchDesign, prompt: "云端模型平台 · gpt-image-2 输出方案", runMs: 14200 }],
          },
          {
            id: "m_out_2",
            type: "output",
            x: 790,
            y: 410,
            images: [{ url: ART.coffeePoster, prompt: "ModelScope · 商业主图渲染对比", runMs: 16800 }],
          },
        ],
        connections: [
          { id: "mc_1", from: "m_prompt_1", to: "m_gen_1" },
          { id: "mc_2", from: "m_prompt_1", to: "m_ms_1" },
          { id: "mc_3", from: "m_gen_1", to: "m_out_1" },
          { id: "mc_4", from: "m_ms_1", to: "m_out_2" },
        ],
        logs: [],
      },
    ];

    const assetLibrary = {
      active_library_id: "lib_brand",
      libraries: [
        {
          id: "lib_brand",
          name: "品牌视觉资产库",
          categories: [
            {
              id: "cat_character",
              name: "角色",
              type: "image",
              items: [
                { id: "ast_c1", name: "林知夏 · 都市女主", url: ART.char1, kind: "image" },
                { id: "ast_c2", name: "陈默 · 极客主理人", url: ART.char2, kind: "image" },
                { id: "ast_c3", name: "苏晚 · 品牌体验官", url: ART.char3, kind: "image" },
              ],
            },
            {
              id: "cat_product",
              name: "商品",
              type: "image",
              items: [
                { id: "ast_p1", name: "牛油果绿廓形卫衣", url: ART.hoodieBase, kind: "image" },
                { id: "ast_p2", name: "钛金属智能手表", url: ART.watchDesign, kind: "image" },
                { id: "ast_p3", name: "晨屿冷萃咖啡海报", url: ART.coffeePoster, kind: "image" },
              ],
            },
            {
              id: "cat_scene",
              name: "场景",
              type: "image",
              items: [
                { id: "ast_s1", name: "极简原木阳光展厅", url: ART.scene1, kind: "image" },
                { id: "ast_s2", name: "赛博霓虹都市夜景", url: ART.cinemaRef, kind: "image" },
              ],
            },
            {
              id: "cat_workflow",
              name: "常用工作流",
              type: "workflow",
              items: [
                {
                  id: "wf_ast_1",
                  name: "电商商品三屏详情套图流程",
                  kind: "workflow",
                  fileName: "ecommerce-3screen.json",
                  workflow: {
                    nodes: [
                      { id: "w_p1", type: "prompt", x: 0, y: 0, text: "极简棚拍商业视觉，突出面料质感与高级留白构图。" },
                      { id: "w_g1", type: "generator", x: 340, y: 0, apiProvider: "demo_cloud", model: "gpt-image-2", ratio: "square", resolution: "1k", count: 1 },
                    ],
                    connections: [{ id: "wc_1", from: "w_p1", to: "w_g1" }],
                  },
                },
              ],
            },
          ],
        },
      ],
    };

    const promptLibraries = {
      libraries: [
        {
          id: "system",
          name: "系统提示词库",
          readonly: false,
          items: [
            { id: "pt_1", category: "product", name: "电商详情页首屏卖点拆解", positive: "极简高街品牌棚拍风格，柔和自然侧逆光，突出 380G 重磅纯棉面料肌理，留白杂志感英文标题区，8K 商业摄影。" },
            { id: "pt_2", category: "product", name: "高端硬件工业设计渲染", positive: "哑光钛金属质感，深灰岩石纹理底座，精准冷色边缘轮廓高光，微距焦外虚化，苹果发布会视觉标准。" },
            { id: "pt_3", category: "storyboard", name: "电影级宽银幕分镜推镜头", positive: "35mm 变形宽银幕镜头，雨夜城市霓虹倒影，前景虚化光斑，镜头匀速向前推进，强烈电影情绪张力。" },
            { id: "pt_4", category: "character", name: "品牌主理人自然光人像", positive: "室内大面积落地窗自然漫射光，肤色通透真实，中近景半身人像，极简浅灰背景，高级知性杂志质感。" },
            { id: "pt_5", category: "lighting", name: "温暖黄昏胶片氛围光", positive: "黄金时刻低角度暖橙阳光，柔和长阴影，轻度 35mm 柯达胶片颗粒感，温暖治愈的生活方式画面。" },
            { id: "pt_6", category: "view", name: "九宫格多视角商品展示", positive: "3x3 均分网格排版，同一商品的正面、背面、45 度侧面及局部微距特写，统一浅灰棚拍背景，严密一致性。" },
            { id: "pt_7", category: "custom", name: "我的常用：小红书种草首图", positive: "清新明亮高颜值生活场景，自然俯拍构图，主体居中突出，干净奶油色调，高点击率封面视觉。" },
          ],
        },
      ],
    };

    return {
      seq: 100,
      providers,
      canvases,
      trash: [],
      assetLibrary,
      promptLibraries,
      comfyWorkflows: [
        { name: "SDXL_商业棚拍出图.json", path: "workflows/SDXL_商业棚拍出图.json" },
        { name: "Flux_电商换背景精修.json", path: "workflows/Flux_电商换背景精修.json" },
        { name: "人物一致性高清放大.json", path: "workflows/人物一致性高清放大.json" },
      ],
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.canvases) && parsed.canvases.length) return parsed;
      }
    } catch {}
    return createSeedState();
  }

  function persistState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch {}
  }

  let db = loadState();
  const liveTasks = new Map();

  function nextId(prefix) {
    db.seq = (db.seq || 100) + 1;
    return `${prefix}_${Date.now().toString(36)}_${db.seq}`;
  }

  function jsonRes(obj, status = 200) {
    return new Response(JSON.stringify(obj), {
      status,
      headers: { "Content-Type": "application/json; charset=utf-8" },
    });
  }

  async function readBody(init) {
    if (!init || !init.body) return {};
    if (typeof init.body === "string") {
      try {
        return JSON.parse(init.body);
      } catch {
        return {};
      }
    }
    if (init.body instanceof FormData) {
      const out = { _files: [] };
      for (const [k, v] of init.body.entries()) {
        if (v instanceof File || v instanceof Blob) out._files.push({ key: k, file: v });
        else out[k] = v;
      }
      return out;
    }
    return {};
  }

  function fileToDataUrl(file) {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ART.watchDesign));
      reader.onerror = () => resolve(ART.watchDesign);
      reader.readAsDataURL(file);
    });
  }

  function showDemoToast(msg) {
    const el = document.getElementById("demoToast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(showDemoToast._t);
    showDemoToast._t = setTimeout(() => el.classList.remove("show"), 2600);
  }
  window.showDemoToast = showDemoToast;

  function buildGeneratedImageForPrompt(prompt, modelName = "gpt-image-2") {
    const p = String(prompt || "多模态 AI 视觉生成").trim();
    const themes = ["cobalt", "avocado", "amber", "rose", "emerald", "studio"];
    const motifs = ["garment", "cinema", "abstract", "portrait", "fabric"];
    let h = 0;
    for (let i = 0; i < p.length; i += 1) h = (h * 31 + p.charCodeAt(i)) >>> 0;
    const theme = themes[h % themes.length];
    const motif = motifs[(h >>> 3) % motifs.length];
    const shortTitle = p.replace(/[#*\n]/g, " ").trim().slice(0, 22) || "AI 生成视觉成品";
    return makeArtSvg({
      title: shortTitle,
      subtitle: `${modelName} · 演示实时渲染结果`,
      badge: "AI OUTPUT",
      theme,
      motif,
    });
  }

  function aggregateConfig() {
    const imageModels = [];
    const chatModels = [];
    const videoModels = [];
    db.providers.forEach((p) => {
      if (!p.enabled) return;
      (p.image_models || []).forEach((m) => { if (!imageModels.includes(m)) imageModels.push(m); });
      (p.chat_models || []).forEach((m) => { if (!chatModels.includes(m)) chatModels.push(m); });
      (p.video_models || []).forEach((m) => { if (!videoModels.includes(m)) videoModels.push(m); });
    });
    const ms = db.providers.find((p) => p.id === "modelscope");
    return {
      ok: true,
      image_models: imageModels,
      chat_models: chatModels,
      video_models: videoModels,
      ms_chat_models: ms?.chat_models || [],
      image_model: imageModels[0] || "gpt-image-2",
      comfy_instances: [{ id: "local_demo_1", name: "本地演示 ComfyUI 实例", url: "demo://comfy-engine", enabled: true }],
      api_providers: db.providers,
    };
  }

  function findCanvas(id) {
    return db.canvases.find((c) => c.id === id);
  }

  function canvasSummary(c) {
    return {
      id: c.id,
      title: c.title,
      project: c.project || "default",
      kind: c.kind || "classic",
      icon: c.icon || "",
      created_at: c.created_at,
      updated_at: c.updated_at,
      node_count: (c.nodes || []).length,
    };
  }

  async function handleMockApi(urlObj, method, init) {
    const path = urlObj.pathname;
    const body = method === "GET" || method === "HEAD" ? {} : await readBody(init);

    // 1. Config & Workflows
    if (path === "/api/config") return jsonRes(aggregateConfig());
    if (path === "/api/workflows") return jsonRes({ ok: true, workflows: db.comfyWorkflows });
    const wfMatch = path.match(/^\/api\/workflows\/(.+)$/);
    if (wfMatch) {
      const name = decodeURIComponent(wfMatch[1]);
      return jsonRes({
        ok: true,
        name,
        workflow: {
          "3": { class_type: "KSampler", inputs: { seed: 42, steps: 20, cfg: 7.0 } },
          "6": { class_type: "CLIPTextEncode", inputs: { text: "studio photography" } },
        },
      });
    }

    // 2. Canvases CRUD + Trash
    if (path === "/api/canvases" && method === "GET") {
      return jsonRes({ ok: true, canvases: db.canvases.map(canvasSummary) });
    }
    if (path === "/api/canvases" && method === "POST") {
      const t = now();
      const c = {
        id: nextId("canvas"),
        title: String(body.title || `画布 ${new Date(t).toTimeString().slice(0, 5)}`).trim(),
        project: body.project || "default",
        kind: "classic",
        created_at: t,
        updated_at: t,
        viewport: { x: 80, y: 100, scale: 1 },
        nodes: Array.isArray(body.nodes) ? body.nodes : [],
        connections: Array.isArray(body.connections) ? body.connections : [],
        logs: [],
      };
      db.canvases.unshift(c);
      persistState();
      return jsonRes({ ok: true, canvas: c });
    }
    if (path === "/api/canvases/trash" && method === "GET") {
      return jsonRes({ ok: true, canvases: db.trash.map(canvasSummary) });
    }

    const canvasMetaMatch = path.match(/^\/api\/canvases\/([^/]+)\/meta$/);
    if (canvasMetaMatch) {
      const id = decodeURIComponent(canvasMetaMatch[1]);
      const c = findCanvas(id);
      if (!c) return jsonRes({ ok: false, error: "画布不存在" }, 404);
      if (method === "POST") {
        if (body.title !== undefined) c.title = String(body.title).trim() || c.title;
        if (body.icon !== undefined) c.icon = body.icon;
        c.updated_at = now();
        persistState();
      }
      return jsonRes({ ok: true, updated_at: c.updated_at, canvas: canvasSummary(c) });
    }
    const canvasTouchMatch = path.match(/^\/api\/canvases\/([^/]+)\/touch$/);
    if (canvasTouchMatch) {
      const id = decodeURIComponent(canvasTouchMatch[1]);
      const c = findCanvas(id);
      if (c) {
        c.updated_at = now();
        persistState();
      }
      return jsonRes({ ok: true, updated_at: c?.updated_at || now() });
    }
    const canvasRestoreMatch = path.match(/^\/api\/canvases\/([^/]+)\/restore$/);
    if (canvasRestoreMatch) {
      const id = decodeURIComponent(canvasRestoreMatch[1]);
      const idx = db.trash.findIndex((c) => c.id === id);
      if (idx >= 0) {
        const [item] = db.trash.splice(idx, 1);
        item.updated_at = now();
        db.canvases.unshift(item);
        persistState();
      }
      return jsonRes({ ok: true });
    }
    const canvasPurgeMatch = path.match(/^\/api\/canvases\/([^/]+)\/purge$/);
    if (canvasPurgeMatch) {
      const id = decodeURIComponent(canvasPurgeMatch[1]);
      db.trash = db.trash.filter((c) => c.id !== id);
      persistState();
      return jsonRes({ ok: true });
    }
    const canvasIdMatch = path.match(/^\/api\/canvases\/([^/]+)$/);
    if (canvasIdMatch) {
      const id = decodeURIComponent(canvasIdMatch[1]);
      if (method === "GET") {
        const c = findCanvas(id) || db.canvases[0];
        if (!c) return jsonRes({ ok: false, error: "画布不存在" }, 404);
        return jsonRes({ ok: true, canvas: c });
      }
      if (method === "PUT") {
        const c = findCanvas(id);
        if (!c) return jsonRes({ ok: false, error: "画布不存在" }, 404);
        if (body.title !== undefined) c.title = String(body.title).trim() || c.title;
        if (body.icon !== undefined) c.icon = body.icon;
        if (Array.isArray(body.nodes)) c.nodes = body.nodes;
        if (Array.isArray(body.connections)) c.connections = body.connections;
        if (body.viewport) c.viewport = body.viewport;
        if (Array.isArray(body.logs)) c.logs = body.logs;
        c.updated_at = now();
        persistState();
        return jsonRes({ ok: true, canvas: c, updated_at: c.updated_at });
      }
      if (method === "DELETE") {
        const idx = db.canvases.findIndex((c) => c.id === id);
        if (idx >= 0) {
          const [removed] = db.canvases.splice(idx, 1);
          db.trash.unshift(removed);
          persistState();
        }
        return jsonRes({ ok: true });
      }
    }

    // 3. LLM & Image / Video / Comfy / RunningHub / Midjourney Generation
    if (path === "/api/canvas-llm") {
      await sleep(520);
      const userPrompt = String(body.prompt || body.input || "").trim();
      const model = String(body.model || "gemini-3-flash-preview");
      const hasImg = Array.isArray(body.images) && body.images.length > 0;
      const text = [
        `【${model} 多模态分析结果（演示）】`,
        hasImg ? `- 已识别输入参考图（${body.images.length} 张），提取主色调与构图锚点。` : `- 已解析核心需求：「${userPrompt.slice(0, 48)}」`,
        "",
        "### 优化后视觉提示词方案",
        `商业级影棚摄影视觉，围绕「${userPrompt.slice(0, 32) || "核心产品卖点"}」构建高对比主视觉：柔光主灯搭配细腻边缘轮廓光，高级极简留白构图，清晰展现材质纹理与结构细节，8K 超清商业渲染。`,
      ].join("\n");
      return jsonRes({ ok: true, text, model });
    }

    if (path === "/api/canvas-image-tasks" && method === "POST") {
      const taskId = nextId("imgtask");
      const prompt = String(body.prompt || "AI 视觉方案");
      const model = String(body.model || "gpt-image-2");
      const task = {
        task_id: taskId,
        status: "running",
        created_at: now(),
        result: null,
      };
      liveTasks.set(taskId, task);
      setTimeout(() => {
        const imgUrl = buildGeneratedImageForPrompt(prompt, model);
        task.status = "succeeded";
        task.result = {
          images: [{ url: imgUrl, prompt, model }],
          model,
          provider_id: body.provider_id || "demo_cloud",
        };
      }, 1100);
      return jsonRes({ ok: true, task_id: taskId, status: "running" });
    }

    const imgTaskPoll = path.match(/^\/api\/canvas-image-tasks\/([^/]+)$/);
    if (imgTaskPoll) {
      const id = decodeURIComponent(imgTaskPoll[1]);
      const t = liveTasks.get(id);
      if (!t) {
        return jsonRes({
          ok: true,
          status: "succeeded",
          result: { images: [{ url: ART.detail2, prompt: "演示恢复结果" }] },
        });
      }
      return jsonRes({ ok: true, status: t.status, result: t.result });
    }

    if (path === "/api/online-image" || path === "/api/ms/generate" || path === "/api/angle/generate") {
      await sleep(750);
      const prompt = String(body.prompt || "ModelScope 生成方案");
      const imgUrl = buildGeneratedImageForPrompt(prompt, body.model || "ModelScope");
      return jsonRes({ ok: true, images: [{ url: imgUrl, prompt }], image: imgUrl });
    }

    if (path === "/api/image-task-query") {
      return jsonRes({ ok: true, status: "succeeded", images: [{ url: ART.detail1 }] });
    }

    if (path === "/api/canvas-video") {
      await sleep(950);
      return jsonRes({
        ok: true,
        url: DEMO_VIDEO_URL,
        video_url: DEMO_VIDEO_URL,
        videos: [{ url: DEMO_VIDEO_URL, kind: "video", prompt: body.prompt || "演示视频生成" }],
      });
    }

    if (path === "/api/canvas-comfy-tasks" && method === "POST") {
      const taskId = nextId("comfytask");
      const prompt = String(body.prompt || "ComfyUI 工作流生成");
      const t = { task_id: taskId, status: "running", result: null };
      liveTasks.set(taskId, t);
      setTimeout(() => {
        t.status = "succeeded";
        t.result = { images: [{ url: buildGeneratedImageForPrompt(prompt, "ComfyUI"), prompt }] };
      }, 900);
      return jsonRes({ ok: true, task_id: taskId, status: "running" });
    }
    const comfyTaskPoll = path.match(/^\/api\/canvas-comfy-tasks\/([^/]+)$/);
    if (comfyTaskPoll) {
      const t = liveTasks.get(decodeURIComponent(comfyTaskPoll[1]));
      return jsonRes({ ok: true, status: t?.status || "succeeded", result: t?.result || { images: [{ url: ART.watchDesign }] } });
    }

    if (path.startsWith("/api/runninghub/")) {
      await sleep(420);
      if (path.includes("upload-asset")) return jsonRes({ ok: true, success: true, data: { fileName: "demo_asset.png" } });
      if (path.includes("app-info") || path.includes("workflow-info") || path.includes("/workflows/")) {
        return jsonRes({
          ok: true,
          success: true,
          workflow: { id: "demo_rh_wf_01", name: "电商棚拍换景工作流（演示）", nodeInfoList: [] },
          data: { nodeInfoList: [] },
        });
      }
      return jsonRes({ ok: true, success: true, images: [{ url: buildGeneratedImageForPrompt(body.prompt || "RunningHub 工作流", "RunningHub") }] });
    }

    if (path.startsWith("/api/midjourney/")) {
      await sleep(650);
      return jsonRes({
        ok: true,
        task_id: nextId("mj"),
        status: "SUCCESS",
        images: [{ url: buildGeneratedImageForPrompt(body.prompt || "Midjourney V6.1", "Midjourney V6.1") }],
      });
    }

    // 4. Asset Library & Local Assets
    if (path === "/api/asset-library" && method === "GET") {
      return jsonRes({ ok: true, library: db.assetLibrary });
    }
    if (path === "/api/local-assets" && method === "GET") {
      const items = [
        { id: "loc_1", name: "avocado_hoodie.png", url: ART.hoodieBase, kind: "image" },
        { id: "loc_2", name: "watch_studio.png", url: ART.watchDesign, kind: "image" },
        { id: "loc_3", name: "coffee_kv.png", url: ART.coffeePoster, kind: "image" },
      ];
      return jsonRes({ ok: true, items, tree: { id: "__root__", name: "全部上传", items, children: [] } });
    }
    if (path === "/api/asset-library/libraries" && method === "POST") {
      const lib = {
        id: nextId("lib"),
        name: String(body.name || "新建资产库").trim(),
        categories: [{ id: nextId("cat"), name: "默认分组", type: "image", items: [] }],
      };
      db.assetLibrary.libraries.push(lib);
      persistState();
      return jsonRes({ ok: true, library: db.assetLibrary, asset_library: db.assetLibrary });
    }
    const libModMatch = path.match(/^\/api\/asset-library\/libraries\/([^/]+)$/);
    if (libModMatch) {
      const id = decodeURIComponent(libModMatch[1]);
      if (method === "PATCH") {
        const lib = db.assetLibrary.libraries.find((l) => l.id === id);
        if (lib && body.name) lib.name = String(body.name).trim();
      } else if (method === "DELETE") {
        db.assetLibrary.libraries = db.assetLibrary.libraries.filter((l) => l.id !== id);
      }
      persistState();
      return jsonRes({ ok: true, library: db.assetLibrary });
    }
    if (path === "/api/asset-library/categories" && method === "POST") {
      const lib = db.assetLibrary.libraries.find((l) => l.id === body.library_id) || db.assetLibrary.libraries[0];
      const cat = { id: nextId("cat"), name: String(body.name || "新分组").trim(), type: body.type || "image", items: [] };
      lib?.categories.push(cat);
      persistState();
      return jsonRes({ ok: true, category: cat, library: db.assetLibrary });
    }
    const catModMatch = path.match(/^\/api\/asset-library\/categories\/([^/]+)$/);
    if (catModMatch) {
      const id = decodeURIComponent(catModMatch[1]);
      db.assetLibrary.libraries.forEach((lib) => {
        if (method === "PATCH") {
          const cat = lib.categories.find((c) => c.id === id);
          if (cat && body.name) cat.name = String(body.name).trim();
        } else if (method === "DELETE") {
          lib.categories = lib.categories.filter((c) => c.id !== id);
        }
      });
      persistState();
      return jsonRes({ ok: true, library: db.assetLibrary });
    }
    if ((path === "/api/asset-library/items" || path === "/api/asset-library/items/batch") && method === "POST") {
      const lib = db.assetLibrary.libraries.find((l) => l.id === body.library_id) || db.assetLibrary.libraries[0];
      const cat = lib?.categories.find((c) => c.id === body.category_id) || lib?.categories[0];
      const list = Array.isArray(body.items) ? body.items : [body];
      list.forEach((it) => {
        if (!cat) return;
        cat.items.unshift({
          id: nextId("ast"),
          name: String(it.name || "保存的资产").trim(),
          url: it.url || ART.detail1,
          kind: it.kind || "image",
        });
      });
      persistState();
      return jsonRes({ ok: true, library: db.assetLibrary });
    }
    if (path === "/api/asset-library/items/delete" && method === "POST") {
      const ids = new Set(Array.isArray(body.ids) ? body.ids : []);
      db.assetLibrary.libraries.forEach((lib) => {
        lib.categories.forEach((cat) => {
          cat.items = (cat.items || []).filter((it) => !ids.has(it.id));
        });
      });
      persistState();
      return jsonRes({ ok: true, library: db.assetLibrary });
    }
    const assetItemMod = path.match(/^\/api\/asset-library\/items\/([^/]+)$/);
    if (assetItemMod) {
      const id = decodeURIComponent(assetItemMod[1]);
      db.assetLibrary.libraries.forEach((lib) => {
        lib.categories.forEach((cat) => {
          if (method === "PATCH") {
            const it = (cat.items || []).find((x) => x.id === id);
            if (it && body.name) it.name = String(body.name).trim();
          } else if (method === "DELETE") {
            cat.items = (cat.items || []).filter((x) => x.id !== id);
          }
        });
      });
      persistState();
      return jsonRes({ ok: true, library: db.assetLibrary });
    }

    // 5. Prompt Libraries
    if (path === "/api/prompt-libraries" && method === "GET") {
      return jsonRes({ ok: true, library: db.promptLibraries });
    }
    if (path === "/api/prompt-libraries" && method === "POST") {
      const lib = { id: nextId("plib"), name: String(body.name || "自定义提示词库").trim(), readonly: false, items: [] };
      db.promptLibraries.libraries.push(lib);
      persistState();
      return jsonRes({ ok: true, library: db.promptLibraries, prompt_library: db.promptLibraries });
    }
    if (path === "/api/prompt-libraries/items" && method === "POST") {
      const lib = db.promptLibraries.libraries.find((l) => l.id === body.library_id) || db.promptLibraries.libraries[0];
      const item = {
        id: nextId("pt"),
        category: body.category || "custom",
        name: String(body.name || "新建提示词模板").trim(),
        positive: String(body.positive || body.text || "").trim(),
      };
      lib?.items.unshift(item);
      persistState();
      return jsonRes({ ok: true, item, library: db.promptLibraries });
    }
    if (path === "/api/prompt-libraries/items/delete" && method === "POST") {
      const ids = new Set(Array.isArray(body.ids) ? body.ids : []);
      db.promptLibraries.libraries.forEach((lib) => {
        lib.items = (lib.items || []).filter((it) => !ids.has(it.id));
      });
      persistState();
      return jsonRes({ ok: true, library: db.promptLibraries });
    }
    const ptItemMod = path.match(/^\/api\/prompt-libraries\/items\/([^/]+)$/);
    if (ptItemMod) {
      const id = decodeURIComponent(ptItemMod[1]);
      db.promptLibraries.libraries.forEach((lib) => {
        if (method === "PATCH") {
          const it = (lib.items || []).find((x) => x.id === id);
          if (it) {
            if (body.name !== undefined) it.name = String(body.name).trim();
            if (body.positive !== undefined) it.positive = String(body.positive);
            if (body.category !== undefined) it.category = String(body.category);
          }
        } else if (method === "DELETE") {
          lib.items = (lib.items || []).filter((x) => x.id !== id);
        }
      });
      persistState();
      return jsonRes({ ok: true, library: db.promptLibraries });
    }
    if (path.startsWith("/api/prompt-libraries/categories")) {
      return jsonRes({ ok: true, category: { id: nextId("pcat"), name: body.name || "新分类" }, library: db.promptLibraries });
    }

    // 6. Uploads, Asset Checks, Downloads, Workflow Export/Import
    if (path === "/api/ai/upload" || path === "/api/upload" || path === "/api/ai/import-local-image" || path === "/api/cloud-video/upload") {
      const files = [];
      if (Array.isArray(body._files) && body._files.length) {
        for (const f of body._files) {
          const url = await fileToDataUrl(f.file);
          files.push({ name: f.file.name || "uploaded.png", url });
        }
      } else {
        files.push({ name: "demo_upload.png", url: ART.watchDesign });
      }
      return jsonRes({ ok: true, files, url: files[0].url, expires: now() + 86400000 });
    }
    if (path === "/api/canvas-assets/check") {
      const urls = Array.isArray(body.urls) ? body.urls : [];
      const exists = {};
      urls.forEach((u) => { exists[u] = true; });
      return jsonRes({ ok: true, exists });
    }
    if (path === "/api/canvas-assets/download" || path === "/api/download-output") {
      showDemoToast("演示模式：已生成本地示例文件下载");
      return new Response(new Blob([ART.detail1], { type: "text/plain;charset=utf-8" }), {
        status: 200,
        headers: { "Content-Type": "application/octet-stream" },
      });
    }
    if (path === "/api/canvas-workflows/export") {
      const payload = JSON.stringify({ exportedAt: new Date().toISOString(), demo: true, workflow: body }, null, 2);
      showDemoToast("演示模式：已导出选中工作流 JSON");
      return new Response(new Blob([payload], { type: "application/json" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }
    if (path === "/api/canvas-workflows/export-to-library") {
      const wfCat = db.assetLibrary.libraries[0]?.categories.find((c) => c.type === "workflow") || db.assetLibrary.libraries[0]?.categories[0];
      const item = {
        id: nextId("wf_ast"),
        name: String(body.name || "导出的演示工作流"),
        kind: "workflow",
        fileName: "exported-workflow.json",
        workflow: { nodes: body.nodes || [], connections: body.connections || [] },
      };
      wfCat?.items.unshift(item);
      persistState();
      showDemoToast("已保存工作流至资产库");
      return jsonRes({ ok: true, item, library: db.assetLibrary });
    }
    if (path === "/api/canvas-workflows/import") {
      return jsonRes({
        ok: true,
        nodes: [
          { id: nextId("imp_p"), type: "prompt", x: 120, y: 120, text: "导入的工作流示例提示词：高定极简视觉主图。" },
          { id: nextId("imp_g"), type: "generator", x: 460, y: 120, apiProvider: "demo_cloud", model: "gpt-image-2", ratio: "square", resolution: "1k", count: 1 },
        ],
        connections: [],
      });
    }

    // 7. Providers / API Settings
    if (path === "/api/providers" && method === "GET") return jsonRes({ ok: true, providers: db.providers });
    if (path === "/api/providers" && method === "POST") {
      if (Array.isArray(body.providers)) {
        db.providers = body.providers;
        persistState();
      }
      return jsonRes({ ok: true, providers: db.providers });
    }
    if (path === "/api/providers/test-connection") {
      await sleep(300);
      return jsonRes({ ok: true, message: "连通性校验通过（演示通道 36ms）", latency_ms: 36 });
    }
    if (path === "/api/providers/fetch-models") {
      await sleep(280);
      return jsonRes({ ok: true, models: UPSTREAM_CATALOG });
    }

    return jsonRes({ ok: true, demoFallback: true, path });
  }

  window.fetch = function (input, init) {
    const rawUrl = typeof input === "string" ? input : input?.url || "";
    try {
      const urlObj = new URL(rawUrl, window.location.href);
      if (urlObj.origin === window.location.origin && urlObj.pathname.startsWith("/api/")) {
        const method = String(init?.method || (typeof input !== "string" && input?.method) || "GET").toUpperCase();
        return handleMockApi(urlObj, method, init);
      }
    } catch {}
    return ORIG_FETCH(input, init);
  };

  // === Demo Shell UI Controllers (Left Rail, Canvas Manager Modal, API Settings & Model Pull Modal) ===
  function refreshLucide() {
    try { window.lucide?.createIcons?.(); } catch {}
  }

  function resetAllDemoData() {
    try {
      const keys = [];
      for (let i = 0; i < localStorage.length; i += 1) {
        const k = localStorage.key(i);
        if (k && (k.startsWith("wc_demo") || k.startsWith("canvas_") || k.startsWith("studio_"))) keys.push(k);
      }
      keys.forEach((k) => localStorage.removeItem(k));
    } catch {}
    db = createSeedState();
    persistState();
    window.location.href = window.location.pathname;
  }

  let cmTab = "active";
  function renderCanvasManager() {
    const grid = document.getElementById("demoCmGrid");
    const trashCount = document.getElementById("demoCmTrashCount");
    const tabActive = document.getElementById("demoCmTabActive");
    const tabTrash = document.getElementById("demoCmTabTrash");
    if (!grid) return;
    if (trashCount) trashCount.textContent = String(db.trash.length);
    tabActive?.classList.toggle("active", cmTab === "active");
    tabTrash?.classList.toggle("active", cmTab === "trash");

    const currentId = window.__WC_DEMO_BRIDGE__?.getCanvas?.()?.id || "";
    const list = cmTab === "trash" ? db.trash : db.canvases;
    if (!list.length) {
      grid.innerHTML = `<div style="grid-column:1/-1;text-align:center;padding:36px;color:var(--demo-muted);font-size:13px">${cmTab === "trash" ? "回收站为空" : "暂无画布，点击右上角新建"}</div>`;
      return;
    }
    const thumbs = [ART.detail2, ART.cinemaRef, ART.watchDesign];
    grid.innerHTML = list
      .map((c, idx) => {
        const isCurrent = c.id === currentId && cmTab === "active";
        const thumb = thumbs[idx % thumbs.length];
        const nodeCount = (c.nodes || []).length;
        const dt = new Date(c.updated_at || now()).toLocaleString("zh-CN", { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false });
        return `
          <div class="demo-cm-item ${isCurrent ? "is-current" : ""}" data-cm-id="${c.id}">
            <div class="demo-cm-thumb" data-cm-open="${c.id}">
              <img src="${thumb}" alt="${escSvg(c.title)}" />
            </div>
            <div class="demo-cm-meta">
              <div class="demo-cm-title">${escSvg(c.title)} ${isCurrent ? "· 当前" : ""}</div>
              <div class="demo-cm-sub">${nodeCount} 个节点 · 更新于 ${dt}</div>
              <div class="demo-cm-actions">
                ${
                  cmTab === "active"
                    ? `<button type="button" data-cm-open="${c.id}">打开</button>
                       <button type="button" data-cm-rename="${c.id}">重命名</button>
                       <button type="button" data-cm-delete="${c.id}">删除</button>`
                    : `<button type="button" data-cm-restore="${c.id}">恢复</button>`
                }
              </div>
            </div>
          </div>`;
      })
      .join("");

    grid.querySelectorAll("[data-cm-open]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        if (cmTab === "trash") return;
        const id = btn.getAttribute("data-cm-open");
        document.getElementById("demoCanvasManagerModal")?.classList.remove("open");
        await window.__WC_DEMO_BRIDGE__?.openCanvas?.(id);
        showDemoToast("已切换演示画布");
      });
    });
    grid.querySelectorAll("[data-cm-rename]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const id = btn.getAttribute("data-cm-rename");
        const c = findCanvas(id);
        const next = window.prompt("请输入新的画布名称：", c?.title || "");
        if (!next || !next.trim()) return;
        await window.__WC_DEMO_BRIDGE__?.renameCanvas?.(id, next.trim());
        renderCanvasManager();
        showDemoToast("已重命名画布");
      });
    });
    grid.querySelectorAll("[data-cm-delete]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        if (db.canvases.length <= 1) {
          showDemoToast("至少保留 1 个画布");
          return;
        }
        const id = btn.getAttribute("data-cm-delete");
        await window.__WC_DEMO_BRIDGE__?.deleteCanvas?.(id);
        renderCanvasManager();
        showDemoToast("已移入回收站");
      });
    });
    grid.querySelectorAll("[data-cm-restore]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const id = btn.getAttribute("data-cm-restore");
        await window.__WC_DEMO_BRIDGE__?.restoreCanvas?.(id);
        renderCanvasManager();
        showDemoToast("已从回收站恢复画布");
      });
    });
  }

  window.openDemoCanvasManager = function () {
    renderCanvasManager();
    document.getElementById("demoCanvasManagerModal")?.classList.add("open");
    refreshLucide();
  };

  // API Settings & Upstream Model Pull Modal
  let activeProviderId = db.providers[0]?.id || "demo_cloud";
  let upstreamFilter = "all";
  let upstreamSelected = new Set();

  function renderApiSettingsModal() {
    const listEl = document.getElementById("demoApiProviderList");
    const detailEl = document.getElementById("demoApiProviderDetail");
    if (!listEl || !detailEl) return;
    if (!db.providers.some((p) => p.id === activeProviderId)) activeProviderId = db.providers[0]?.id || "";

    listEl.innerHTML = db.providers
      .map(
        (p) => `
        <button type="button" class="demo-api-provider-btn ${p.id === activeProviderId ? "active" : ""}" data-provider-id="${p.id}">
          <strong>${escSvg(p.name)}</strong>
          <small>${escSvg(p.base_url)}</small>
        </button>`
      )
      .join("");

    listEl.querySelectorAll("[data-provider-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeProviderId = btn.getAttribute("data-provider-id");
        renderApiSettingsModal();
      });
    });

    const p = db.providers.find((x) => x.id === activeProviderId);
    if (!p) return;
    const renderChips = (arr) =>
      arr && arr.length
        ? arr.map((m) => `<span class="demo-model-chip">${escSvg(m)}</span>`).join("")
        : `<span style="font-size:11px;color:var(--demo-muted)">暂无模型（可点击上方“从上游拉取模型清单”添加）</span>`;

    detailEl.innerHTML = `
      <div class="demo-field-grid">
        <label class="demo-field">平台名称<input id="demoApiNameInput" value="${escSvg(p.name)}" /></label>
        <label class="demo-field">接口地址（Base URL）<input id="demoApiUrlInput" value="${escSvg(p.base_url)}" /></label>
        <label class="demo-field" style="grid-column:1/-1">API Key（脱敏占位值）<input id="demoApiKeyInput" type="password" value="${escSvg(p.api_key)}" /></label>
      </div>
      <div class="demo-model-group">
        <div class="demo-model-group-head"><span>生图模型（${(p.image_models || []).length}）</span></div>
        <div class="demo-model-chips">${renderChips(p.image_models)}</div>
      </div>
      <div class="demo-model-group">
        <div class="demo-model-group-head"><span>LLM 对话与视觉分析模型（${(p.chat_models || []).length}）</span></div>
        <div class="demo-model-chips">${renderChips(p.chat_models)}</div>
      </div>
      <div class="demo-model-group">
        <div class="demo-model-group-head"><span>视频生成模型（${(p.video_models || []).length}）</span></div>
        <div class="demo-model-chips">${renderChips(p.video_models)}</div>
      </div>
    `;
  }

  function renderUpstreamModal() {
    const listEl = document.getElementById("demoUpstreamList");
    const countEl = document.getElementById("demoUpstreamCount");
    const summaryEl = document.getElementById("demoUpstreamSummary");
    const search = String(document.getElementById("demoUpstreamSearchInput")?.value || "").trim().toLowerCase();
    if (!listEl) return;

    const filtered = UPSTREAM_CATALOG.filter((m) => {
      if (upstreamFilter !== "all" && m.kind !== upstreamFilter) return false;
      if (search && !m.id.toLowerCase().includes(search) && !m.desc.toLowerCase().includes(search)) return false;
      return true;
    });

    if (countEl) countEl.textContent = `共 ${UPSTREAM_CATALOG.length} 个模型 · 当前显示 ${filtered.length} 个`;
    const kindLabel = { image: "生图", chat: "LLM", video: "视频" };
    listEl.innerHTML = filtered
      .map(
        (m) => `
        <label class="demo-upstream-row">
          <input type="checkbox" data-up-model="${escSvg(m.id)}" ${upstreamSelected.has(m.id) ? "checked" : ""} />
          <code>${escSvg(m.id)}</code>
          <span style="font-size:11px;color:var(--demo-muted)">${escSvg(m.desc)}</span>
          <span class="demo-upstream-tag">${kindLabel[m.kind] || m.kind}</span>
        </label>`
      )
      .join("");

    listEl.querySelectorAll("[data-up-model]").forEach((cb) => {
      cb.addEventListener("change", () => {
        const id = cb.getAttribute("data-up-model");
        if (cb.checked) upstreamSelected.add(id);
        else upstreamSelected.delete(id);
        updateUpstreamSummary();
      });
    });
    updateUpstreamSummary();
  }

  function updateUpstreamSummary() {
    const summaryEl = document.getElementById("demoUpstreamSummary");
    if (!summaryEl) return;
    let img = 0, chat = 0, vid = 0;
    UPSTREAM_CATALOG.forEach((m) => {
      if (!upstreamSelected.has(m.id)) return;
      if (m.kind === "image") img += 1;
      else if (m.kind === "chat") chat += 1;
      else if (m.kind === "video") vid += 1;
    });
    summaryEl.textContent = `将应用：生图 ${img} · LLM ${chat} · 视频 ${vid}`;
  }

  window.openDemoApiSettings = function () {
    renderApiSettingsModal();
    document.getElementById("demoApiSettingsModal")?.classList.add("open");
    refreshLucide();
  };

  function syncThemeRailIcon() {
    const btn = document.getElementById("railThemeBtn");
    if (!btn) return;
    const isDark = document.documentElement.classList.contains("theme-dark") || document.documentElement.classList.contains("studio-theme-dark");
    btn.innerHTML = `<i data-lucide="${isDark ? "sun" : "moon"}" class="w-4 h-4"></i>`;
    refreshLucide();
  }

  document.addEventListener("DOMContentLoaded", () => {
    refreshLucide();
    syncThemeRailIcon();

    // Left rail wiring
    document.getElementById("railLogoBtn")?.addEventListener("click", () => window.openDemoCanvasManager());
    document.getElementById("railCanvasListBtn")?.addEventListener("click", () => window.openDemoCanvasManager());
    document.getElementById("railAssetMgrBtn")?.addEventListener("click", () => window.__WC_DEMO_BRIDGE__?.openAssetManager?.());
    document.getElementById("railApiSettingsBtn")?.addEventListener("click", () => window.openDemoApiSettings());
    document.getElementById("railFitViewBtn")?.addEventListener("click", () => {
      window.__WC_DEMO_BRIDGE__?.fitView?.();
      showDemoToast("已适应画布视图");
    });
    document.getElementById("railZoomInBtn")?.addEventListener("click", () => window.__WC_DEMO_BRIDGE__?.zoomBy?.(1.18));
    document.getElementById("railZoomOutBtn")?.addEventListener("click", () => window.__WC_DEMO_BRIDGE__?.zoomBy?.(0.84));
    document.getElementById("railThemeBtn")?.addEventListener("click", () => {
      const cur = window.StudioTheme?.get?.() || "light";
      window.StudioTheme?.set?.(cur === "dark" ? "light" : "dark");
      syncThemeRailIcon();
      showDemoToast(cur === "dark" ? "已切换浅色主题" : "已切换深色主题");
    });
    document.getElementById("railLangBtn")?.addEventListener("click", () => {
      window.StudioI18n?.toggle?.();
      showDemoToast(window.StudioI18n?.lang?.() === "en" ? "Switched to English" : "已切换中文界面");
    });
    document.getElementById("railResetDemoBtn")?.addEventListener("click", resetAllDemoData);
    document.getElementById("demoResetBtn")?.addEventListener("click", resetAllDemoData);

    // Canvas Manager modal wiring
    document.getElementById("demoCanvasManagerClose")?.addEventListener("click", () => {
      document.getElementById("demoCanvasManagerModal")?.classList.remove("open");
    });
    document.getElementById("demoCanvasManagerModal")?.addEventListener("click", (e) => {
      if (e.target.id === "demoCanvasManagerModal") e.target.classList.remove("open");
    });
    document.getElementById("demoCmTabActive")?.addEventListener("click", () => { cmTab = "active"; renderCanvasManager(); });
    document.getElementById("demoCmTabTrash")?.addEventListener("click", () => { cmTab = "trash"; renderCanvasManager(); });
    document.getElementById("demoCmCreateBtn")?.addEventListener("click", async () => {
      const title = `新建工作流画布 ${db.canvases.length + 1}`;
      await window.__WC_DEMO_BRIDGE__?.createCanvas?.(title);
      document.getElementById("demoCanvasManagerModal")?.classList.remove("open");
      showDemoToast(`已创建并打开「${title}」`);
    });

    // API Settings modal wiring
    document.getElementById("demoApiSettingsClose")?.addEventListener("click", () => {
      document.getElementById("demoApiSettingsModal")?.classList.remove("open");
    });
    document.getElementById("demoApiSettingsModal")?.addEventListener("click", (e) => {
      if (e.target.id === "demoApiSettingsModal") e.target.classList.remove("open");
    });
    document.getElementById("demoApiTestBtn")?.addEventListener("click", async () => {
      const st = document.getElementById("demoApiStatusText");
      if (st) st.textContent = "正在验证平台地址与连通性...";
      const res = await fetch("/api/providers/test-connection", { method: "POST" }).then((r) => r.json());
      if (st) st.textContent = res.message || "连通性校验通过";
      showDemoToast(res.message || "连通性校验通过");
    });
    document.getElementById("demoApiSaveBtn")?.addEventListener("click", async () => {
      const p = db.providers.find((x) => x.id === activeProviderId);
      if (p) {
        const nameEl = document.getElementById("demoApiNameInput");
        const urlEl = document.getElementById("demoApiUrlInput");
        const keyEl = document.getElementById("demoApiKeyInput");
        if (nameEl?.value.trim()) p.name = nameEl.value.trim();
        if (urlEl?.value.trim()) p.base_url = urlEl.value.trim();
        if (keyEl?.value.trim()) p.api_key = keyEl.value.trim();
        persistState();
      }
      await window.__WC_DEMO_BRIDGE__?.refreshConfig?.();
      try { new BroadcastChannel("studio-api").postMessage({ type: "providers-changed" }); } catch {}
      showDemoToast("API 配置已保存并同步到画布节点");
      document.getElementById("demoApiSettingsModal")?.classList.remove("open");
    });

    // Upstream Model Pull modal wiring
    document.getElementById("demoApiPullModelsBtn")?.addEventListener("click", async () => {
      const p = db.providers.find((x) => x.id === activeProviderId);
      upstreamSelected = new Set([...(p?.image_models || []), ...(p?.chat_models || []), ...(p?.video_models || [])]);
      upstreamFilter = "all";
      document.querySelectorAll("[data-upstream-filter]").forEach((b) => b.classList.toggle("active", b.getAttribute("data-upstream-filter") === "all"));
      const input = document.getElementById("demoUpstreamSearchInput");
      if (input) input.value = "";
      await fetch("/api/providers/fetch-models", { method: "POST" });
      renderUpstreamModal();
      document.getElementById("demoUpstreamModelsModal")?.classList.add("open");
      refreshLucide();
    });
    document.getElementById("demoUpstreamSearchInput")?.addEventListener("input", renderUpstreamModal);
    document.querySelectorAll("[data-upstream-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        upstreamFilter = btn.getAttribute("data-upstream-filter") || "all";
        document.querySelectorAll("[data-upstream-filter]").forEach((b) => b.classList.toggle("active", b === btn));
        renderUpstreamModal();
      });
    });
    const closeUpstream = () => document.getElementById("demoUpstreamModelsModal")?.classList.remove("open");
    document.getElementById("demoUpstreamClose")?.addEventListener("click", closeUpstream);
    document.getElementById("demoUpstreamCancel")?.addEventListener("click", closeUpstream);
    document.getElementById("demoUpstreamApply")?.addEventListener("click", async () => {
      const p = db.providers.find((x) => x.id === activeProviderId);
      if (p) {
        p.image_models = UPSTREAM_CATALOG.filter((m) => m.kind === "image" && upstreamSelected.has(m.id)).map((m) => m.id);
        p.chat_models = UPSTREAM_CATALOG.filter((m) => m.kind === "chat" && upstreamSelected.has(m.id)).map((m) => m.id);
        p.video_models = UPSTREAM_CATALOG.filter((m) => m.kind === "video" && upstreamSelected.has(m.id)).map((m) => m.id);
        persistState();
      }
      renderApiSettingsModal();
      await window.__WC_DEMO_BRIDGE__?.refreshConfig?.();
      closeUpstream();
      showDemoToast("已应用所选模型清单到当前平台");
    });

    // Expand quickToolbar on desktop by default (matches real software Screenshot 1)
    setTimeout(() => {
      try {
        if (window.innerWidth >= 1100) {
          const tb = document.getElementById("quickToolbar");
          if (tb && tb.classList.contains("collapsed") && typeof window.toggleQuickToolbar === "function") {
            window.toggleQuickToolbar();
          }
        }
        if (!localStorage.getItem("canvas_view_canvas_ecommerce_01")) {
          window.__WC_DEMO_BRIDGE__?.fitView?.();
        }
      } catch {}
    }, 650);
  });
})();
