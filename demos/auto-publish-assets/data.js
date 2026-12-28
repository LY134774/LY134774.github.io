(function () {
  function escXml(s) {
    return String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function makeVideoCoverSvg(title, badge, c1, c2, accent) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="200" viewBox="0 0 320 200">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${c1}"/>
          <stop offset="100%" stop-color="${c2}"/>
        </linearGradient>
      </defs>
      <rect width="320" height="200" fill="url(#g)"/>
      <circle cx="275" cy="36" r="56" fill="${accent}" opacity="0.22"/>
      <circle cx="38" cy="178" r="46" fill="#ffffff" opacity="0.08"/>
      <rect x="16" y="16" width="${Math.max(72, badge.length * 11 + 18)}" height="24" rx="12" fill="rgba(15,23,42,0.52)"/>
      <text x="26" y="32" fill="#ffffff" font-family="PingFang SC, Microsoft YaHei UI, sans-serif" font-size="11" font-weight="700">${escXml(badge)}</text>
      <text x="16" y="138" fill="#ffffff" font-family="PingFang SC, Microsoft YaHei UI, sans-serif" font-size="18" font-weight="800">${escXml(title.slice(0, 12))}</text>
      ${title.length > 12 ? `<text x="16" y="162" fill="rgba(255,255,255,0.88)" font-family="PingFang SC, Microsoft YaHei UI, sans-serif" font-size="14" font-weight="600">${escXml(title.slice(12, 26))}</text>` : ""}
      <circle cx="282" cy="162" r="18" fill="rgba(255,255,255,0.22)"/>
      <polygon points="278,154 291,162 278,170" fill="#ffffff"/>
    </svg>`;
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  }

  function makeQrSvg(seed) {
    const cells = [];
    for (let y = 0; y < 11; y++) {
      for (let x = 0; x < 11; x++) {
        const corner = (x < 3 && y < 3) || (x > 7 && y < 3) || (x < 3 && y > 7);
        const hash = ((x * 31 + y * 17 + seed * 13) % 7) < 3;
        if (corner || hash) {
          cells.push(`<rect x="${12 + x * 12}" y="${12 + y * 12}" width="10" height="10" rx="2" fill="#0f172a"/>`);
        }
      }
    }
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="156" height="156" viewBox="0 0 156 156">
      <rect width="156" height="156" rx="10" fill="#ffffff"/>
      ${cells.join("")}
      <rect x="61" y="61" width="34" height="34" rx="8" fill="#2563eb"/>
      <text x="78" y="83" text-anchor="middle" fill="#ffffff" font-family="Microsoft YaHei UI, sans-serif" font-size="14" font-weight="800">扫</text>
    </svg>`;
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  }

  const MATERIALS = [
    {
      id: "mat-1",
      title: "办公室效率翻倍的 5 个 AI 工具",
      fileName: "ai_office_efficiency_1080p.mp4",
      duration: "01:42",
      resolution: "1080×1920",
      size: "42.6 MB",
      tags: ["#效率工具", "#AI工作流", "#职场干货"],
      cover: makeVideoCoverSvg("办公室效率翻倍的 5 个 AI 工具", "效率测评", "#1e3a8a", "#2563eb", "#60a5fa")
    },
    {
      id: "mat-2",
      title: "通勤穿搭的 3 个轻盈公式",
      fileName: "commute_outfit_formula.mp4",
      duration: "01:18",
      resolution: "1080×1920",
      size: "31.8 MB",
      tags: ["#通勤穿搭", "#好物分享", "#生活美学"],
      cover: makeVideoCoverSvg("通勤穿搭的 3 个轻盈公式", "生活美学", "#881337", "#e11d48", "#fda4af")
    },
    {
      id: "mat-3",
      title: "夏日居家改造灵感清单",
      fileName: "home_makeover_checklist.mp4",
      duration: "02:05",
      resolution: "1080×1920",
      size: "54.2 MB",
      tags: ["#居家改造", "#好物分享", "#极简桌面"],
      cover: makeVideoCoverSvg("夏日居家改造灵感清单", "空间灵感", "#065f46", "#10b981", "#6ee7b7")
    },
    {
      id: "mat-4",
      title: "新手也能拍出电影感布光技巧",
      fileName: "cinematic_lighting_guide.mp4",
      duration: "01:55",
      resolution: "1080×1920",
      size: "48.9 MB",
      tags: ["#短视频运营", "#拍摄布光", "#新手教程"],
      cover: makeVideoCoverSvg("新手也能拍出电影感布光技巧", "拍摄教学", "#7c2d12", "#ea580c", "#fdba74")
    }
  ];

  const QUICK_HASHTAGS = ["#效率工具", "#AI工作流", "#职场干货", "#好物分享", "#短视频运营", "#极简桌面", "#生活美学"];

  function createInitialState() {
    const accounts = [
      {
        id: "acc-dy-1",
        platform: "douyin",
        name: "职场效率研究所",
        handle: "@efficiency_lab",
        group: "效率科技组",
        status: "healthy", // healthy | expiring | expired
        followers: "18.6万",
        videos: 142,
        lastSync: "2 分钟前",
        avatarChar: "职",
        avatarColor: "#1e293b"
      },
      {
        id: "acc-dy-2",
        platform: "douyin",
        name: "极简桌面改造局",
        handle: "@desk_minimal",
        group: "生活美学组",
        status: "healthy",
        followers: "12.4万",
        videos: 96,
        lastSync: "5 分钟前",
        avatarChar: "极",
        avatarColor: "#334155"
      },
      {
        id: "acc-dy-3",
        platform: "douyin",
        name: "AI 工具实战派",
        handle: "@ai_workflow_cn",
        group: "效率科技组",
        status: "expiring",
        followers: "9.8万",
        videos: 78,
        lastSync: "1 小时前",
        avatarChar: "A",
        avatarColor: "#2563eb"
      },
      {
        id: "acc-wx-1",
        platform: "shipinhao",
        name: "数字商业观察",
        handle: "@biz_insight_wx",
        group: "效率科技组",
        status: "healthy",
        followers: "8.2万",
        videos: 64,
        lastSync: "3 分钟前",
        avatarChar: "数",
        avatarColor: "#059669"
      },
      {
        id: "acc-wx-2",
        platform: "shipinhao",
        name: "每周效率精选",
        handle: "@weekly_picks_wx",
        group: "效率科技组",
        status: "healthy",
        followers: "5.4万",
        videos: 51,
        lastSync: "12 分钟前",
        avatarChar: "周",
        avatarColor: "#0d9488"
      },
      {
        id: "acc-xhs-1",
        platform: "xiaohongshu",
        name: "生活灵感手账",
        handle: "@life_notes_xhs",
        group: "生活美学组",
        status: "expired",
        followers: "14.3万",
        videos: 118,
        lastSync: "登录已失效 · 08:42",
        avatarChar: "生",
        avatarColor: "#e11d48"
      },
      {
        id: "acc-xhs-2",
        platform: "xiaohongshu",
        name: "通勤穿搭公式",
        handle: "@ootd_studio_xhs",
        group: "生活美学组",
        status: "healthy",
        followers: "11.2万",
        videos: 89,
        lastSync: "6 分钟前",
        avatarChar: "通",
        avatarColor: "#f43f5e"
      },
      {
        id: "acc-ks-1",
        platform: "kuaishou",
        name: "实用神器测评",
        handle: "@gear_review_ks",
        group: "好物测评组",
        status: "healthy",
        followers: "10.6万",
        videos: 103,
        lastSync: "4 分钟前",
        avatarChar: "实",
        avatarColor: "#ea580c"
      },
      {
        id: "acc-ks-2",
        platform: "kuaishou",
        name: "日常好物清单",
        handle: "@daily_list_ks",
        group: "好物测评组",
        status: "expiring",
        followers: "6.7万",
        videos: 62,
        lastSync: "48 分钟前",
        avatarChar: "好",
        avatarColor: "#f97316"
      }
    ];

    const tasks = [
      {
        id: "task-101",
        title: "通勤穿搭的 3 个轻盈公式",
        caption: "换季不知道怎么穿？记住这 3 套配色与版型组合，早起 5 分钟轻松出门。",
        tags: ["#通勤穿搭", "#好物分享", "#生活美学"],
        fileName: "commute_outfit_formula.mp4",
        cover: MATERIALS[1].cover,
        mode: "immediate",
        scheduledAt: "",
        scheduleTimeLabel: "09:30",
        createdAt: "2026-12-28 09:30",
        status: "completed", // completed | running | partial_failed | failed | scheduled
        stage: 4,
        progress: 100,
        accounts: [
          { accountId: "acc-dy-2", platform: "douyin", accountName: "极简桌面改造局", status: "completed", progress: 100, message: "发布成功", publishUrl: "https://demo.matrix.local/dy/v/882910" },
          { accountId: "acc-xhs-2", platform: "xiaohongshu", accountName: "通勤穿搭公式", status: "completed", progress: 100, message: "发布成功", publishUrl: "https://demo.matrix.local/xhs/n/661042" }
        ]
      },
      {
        id: "task-102",
        title: "办公室效率翻倍的 5 个 AI 工具",
        caption: "整理了近期高频使用的 5 款自动化效率工具，帮运营与内容团队每天省下 2 小时。",
        tags: ["#效率工具", "#AI工作流", "#职场干货"],
        fileName: "ai_office_efficiency_1080p.mp4",
        cover: MATERIALS[0].cover,
        mode: "immediate",
        scheduledAt: "",
        scheduleTimeLabel: "11:00",
        createdAt: "2026-12-28 11:00",
        status: "partial_failed",
        stage: 4,
        progress: 75,
        accounts: [
          { accountId: "acc-dy-1", platform: "douyin", accountName: "职场效率研究所", status: "completed", progress: 100, message: "发布成功", publishUrl: "https://demo.matrix.local/dy/v/883104" },
          { accountId: "acc-wx-1", platform: "shipinhao", accountName: "数字商业观察", status: "completed", progress: 100, message: "发布成功", publishUrl: "https://demo.matrix.local/wx/v/331920" },
          { accountId: "acc-xhs-1", platform: "xiaohongshu", accountName: "生活灵感手账", status: "failed", progress: 64, message: "发布失败：平台登录凭证已过期，请续期或点击重试", errorCode: "AUTH_EXPIRED_401" },
          { accountId: "acc-ks-1", platform: "kuaishou", accountName: "实用神器测评", status: "failed", progress: 82, message: "发布失败：平台审核队列响应超时（已记录日志）", errorCode: "GATEWAY_TIMEOUT_504" }
        ]
      },
      {
        id: "task-103",
        title: "夏日居家改造灵感清单",
        caption: "低成本软装与收纳动线升级，打造清爽通透的居家办公角落。",
        tags: ["#居家改造", "#好物分享", "#极简桌面"],
        fileName: "home_makeover_checklist.mp4",
        cover: MATERIALS[2].cover,
        mode: "scheduled",
        scheduledAt: "2026-12-28 15:30",
        scheduleTimeLabel: "15:30",
        createdAt: "2026-12-28 10:12",
        status: "scheduled",
        stage: 1,
        progress: 25,
        accounts: [
          { accountId: "acc-dy-2", platform: "douyin", accountName: "极简桌面改造局", status: "scheduled", progress: 25, message: "已排期 · 将于 15:30 自动发布" },
          { accountId: "acc-wx-2", platform: "shipinhao", accountName: "每周效率精选", status: "scheduled", progress: 25, message: "已排期 · 将于 15:30 自动发布" },
          { accountId: "acc-xhs-2", platform: "xiaohongshu", accountName: "通勤穿搭公式", status: "scheduled", progress: 25, message: "已排期 · 将于 15:30 自动发布" },
          { accountId: "acc-ks-1", platform: "kuaishou", accountName: "实用神器测评", status: "scheduled", progress: 25, message: "已排期 · 将于 15:30 自动发布" }
        ]
      },
      {
        id: "task-104",
        title: "新手也能拍出电影感布光技巧",
        caption: "一盏主灯加反光板就能拍出高级立体光影，手机和相机都适用。",
        tags: ["#短视频运营", "#拍摄布光", "#新手教程"],
        fileName: "cinematic_lighting_guide.mp4",
        cover: MATERIALS[3].cover,
        mode: "scheduled",
        scheduledAt: "2026-12-28 19:40",
        scheduleTimeLabel: "19:40",
        createdAt: "2026-12-28 10:45",
        status: "scheduled",
        stage: 1,
        progress: 25,
        accounts: [
          { accountId: "acc-dy-1", platform: "douyin", accountName: "职场效率研究所", status: "scheduled", progress: 25, message: "已排期 · 将于 19:40 自动发布" },
          { accountId: "acc-xhs-2", platform: "xiaohongshu", accountName: "通勤穿搭公式", status: "scheduled", progress: 25, message: "已排期 · 将于 19:40 自动发布" }
        ]
      },
      {
        id: "task-105",
        title: "AI 批量剪辑工作流拆解",
        caption: "从选题、脚本到多平台排期分发，一套标准化模板跑通矩阵日更。",
        tags: ["#AI工作流", "#短视频运营"],
        fileName: "ai_batch_pipeline.mp4",
        cover: makeVideoCoverSvg("AI 批量剪辑工作流拆解", "干货复盘", "#1e293b", "#3b82f6", "#38bdf8"),
        mode: "immediate",
        scheduledAt: "",
        scheduleTimeLabel: "昨日 18:15",
        createdAt: "2026-12-27 18:15",
        status: "completed",
        stage: 4,
        progress: 100,
        accounts: [
          { accountId: "acc-dy-1", platform: "douyin", accountName: "职场效率研究所", status: "completed", progress: 100, message: "发布成功", publishUrl: "https://demo.matrix.local/dy/v/881720" },
          { accountId: "acc-wx-1", platform: "shipinhao", accountName: "数字商业观察", status: "completed", progress: 100, message: "发布成功", publishUrl: "https://demo.matrix.local/wx/v/331105" },
          { accountId: "acc-ks-1", platform: "kuaishou", accountName: "实用神器测评", status: "completed", progress: 100, message: "发布成功", publishUrl: "https://demo.matrix.local/ks/v/519208" }
        ]
      }
    ];

    const loginLogs = [
      { id: "ll-1", time: "2026-12-28 14:10", account: "职场效率研究所", platform: "douyin", action: "心跳校验通过", status: "success" },
      { id: "ll-2", time: "2026-12-28 13:52", account: "数字商业观察", platform: "shipinhao", action: "凭证自动续签成功", status: "success" },
      { id: "ll-3", time: "2026-12-28 08:42", account: "生活灵感手账", platform: "xiaohongshu", action: "登录会话已过期，需扫码重连", status: "danger" },
      { id: "ll-4", time: "2026-12-27 21:15", account: "AI 工具实战派", platform: "douyin", action: "授权有效期不足 24 小时", status: "warning" }
    ];

    // Base dashboard datasets per date range (dynamically augmented by live task publishes & retries!)
    const dashboardRanges = {
      "7d": {
        label: "近 7 天",
        baseContentCount: 38,
        basePlatformPubs: 126,
        baseSuccessPubs: 123,
        views: 864320,
        viewsGrowth: "+18.4%",
        likes: 68420,
        likesGrowth: "+12.7%",
        comments: 12846,
        commentsGrowth: "+8.3%",
        shares: 8975,
        sharesGrowth: "+15.2%",
        series: [
          { label: "12/22", views: 89200, engagements: 7420, rate: 8.3 },
          { label: "12/23", views: 118400, engagements: 10120, rate: 8.5 },
          { label: "12/24", views: 104600, engagements: 9240, rate: 8.8 },
          { label: "12/25", views: 142800, engagements: 13650, rate: 9.6 },
          { label: "12/26", views: 126500, engagements: 11880, rate: 9.4 },
          { label: "12/27", views: 168420, engagements: 17180, rate: 10.2 },
          { label: "12/28", views: 114400, engagements: 11260, rate: 9.8 }
        ],
        platformBreakdown: {
          douyin: { pubs: 46, success: 45, views: 312900, likes: 25600, rate: 9.6, trend: "+19.2%" },
          shipinhao: { pubs: 28, success: 28, views: 185000, likes: 14820, rate: 8.8, trend: "+14.5%" },
          xiaohongshu: { pubs: 31, success: 30, views: 239420, likes: 19340, rate: 11.4, trend: "+21.8%" },
          kuaishou: { pubs: 21, success: 20, views: 127000, likes: 8660, rate: 7.9, trend: "+9.4%" }
        }
      },
      "30d": {
        label: "近 30 天",
        baseContentCount: 142,
        basePlatformPubs: 486,
        baseSuccessPubs: 476,
        views: 3428600,
        viewsGrowth: "+24.6%",
        likes: 274900,
        likesGrowth: "+19.1%",
        comments: 49320,
        commentsGrowth: "+14.8%",
        shares: 36480,
        sharesGrowth: "+21.3%",
        series: [
          { label: "W1", views: 682000, engagements: 58400, rate: 8.6 },
          { label: "W2", views: 796000, engagements: 71200, rate: 8.9 },
          { label: "W3", views: 912400, engagements: 86500, rate: 9.5 },
          { label: "W4", views: 1038200, engagements: 104200, rate: 10.0 }
        ],
        platformBreakdown: {
          douyin: { pubs: 174, success: 171, views: 1284000, likes: 104200, rate: 9.8, trend: "+26.1%" },
          shipinhao: { pubs: 108, success: 107, views: 742000, likes: 59800, rate: 9.1, trend: "+18.4%" },
          xiaohongshu: { pubs: 118, success: 115, views: 912600, likes: 74900, rate: 11.2, trend: "+28.5%" },
          kuaishou: { pubs: 86, success: 83, views: 490000, likes: 36000, rate: 8.2, trend: "+12.7%" }
        }
      },
      "90d": {
        label: "近 90 天",
        baseContentCount: 398,
        basePlatformPubs: 1360,
        baseSuccessPubs: 1332,
        views: 9842000,
        viewsGrowth: "+31.8%",
        likes: 792400,
        likesGrowth: "+27.4%",
        comments: 141200,
        commentsGrowth: "+22.1%",
        shares: 104800,
        sharesGrowth: "+29.0%",
        series: [
          { label: "10月", views: 2740000, engagements: 238000, rate: 8.7 },
          { label: "11月", views: 3290000, engagements: 304000, rate: 9.2 },
          { label: "12月", views: 3812000, engagements: 374000, rate: 9.8 }
        ],
        platformBreakdown: {
          douyin: { pubs: 488, success: 480, views: 3740000, likes: 302000, rate: 9.9, trend: "+33.4%" },
          shipinhao: { pubs: 302, success: 298, views: 2140000, likes: 171400, rate: 9.2, trend: "+24.2%" },
          xiaohongshu: { pubs: 334, success: 326, views: 2562000, likes: 215000, rate: 11.5, trend: "+36.0%" },
          kuaishou: { pubs: 236, success: 228, views: 1400000, likes: 104000, rate: 8.4, trend: "+18.9%" }
        }
      }
    };

    const topVideos = [
      { title: "AI 批量剪辑工作流拆解", platform: "douyin", views: "16.8万", likes: "1.4万", comments: "2,180", rate: "10.6%" },
      { title: "通勤穿搭的 3 个轻盈公式", platform: "xiaohongshu", views: "13.2万", likes: "1.2万", comments: "1,840", rate: "11.8%" },
      { title: "办公室效率翻倍的 5 个 AI 工具", platform: "shipinhao", views: "9.7万", likes: "8,640", comments: "1,290", rate: "9.4%" },
      { title: "极简桌面理线与灯光改造", platform: "kuaishou", views: "8.4万", likes: "6,920", comments: "940", rate: "8.7%" }
    ];

    return {
      accounts,
      tasks,
      loginLogs,
      dashboardRanges,
      topVideos,
      quotaUsed: 1360,
      quotaLimit: 2000,
      liveAddedPubs: { douyin: 0, shipinhao: 0, xiaohongshu: 0, kuaishou: 0 },
      liveAddedSuccess: { douyin: 0, shipinhao: 0, xiaohongshu: 0, kuaishou: 0 },
      liveAddedContents: 0
    };
  }

  window.AP_DATA = {
    MATERIALS,
    QUICK_HASHTAGS,
    createInitialState,
    makeVideoCoverSvg,
    makeQrSvg
  };
})();
