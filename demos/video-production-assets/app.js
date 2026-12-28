const steps = [
  { id: "brief", title: "行业输入", hint: "板块和提示词" },
  { id: "topics", title: "文案生成", hint: "选题和文案" },
  { id: "video", title: "视频生成", hint: "口播/PPT/德鲁克" },
  { id: "publish", title: "发布设置", hint: "账号授权" },
  { id: "results", title: "任务结果", hint: "进度和产物" },
];

const systemStep = { id: "system", title: "系统自检", hint: "交付验收" };
const analyticsStep = { id: "analytics", title: "数据分析", hint: "账号和作品表现" };
const PUBLISH_HISTORY_PAGE_SIZE = 5;

const state = {
  stepIndex: 0,
  systemViewActive: false,
  analyticsViewActive: false,
  topics: [],
  scripts: [],
  running: false,
  topicsGenerating: false,
  topicGenerationTitle: "",
  topicGenerationDetail: "",
  topicGenerationError: "",
  scriptsGenerating: false,
  hotspots: {
    items: [],
    lastItems: [],
    autoFetch: false,
    fetching: false,
    count: 10,
    status: "尚未抓取热点；不影响手动生成。",
    source: "今日热榜综合",
    fetchedAt: "",
  },
  benchmarkReference: {
    running: false,
    loading: false,
    accountsLoading: false,
    savingAccount: false,
    importingAccounts: false,
    collectingAccountId: "",
    accounts: [],
    allData: false,
    accountCount: 0,
    videoCount: 0,
    latestCollectedAt: 0,
    status: "正在读取对标账号数据状态...",
  },
  progress: 0,
  config: {},
  runninghubTaskCount: {
    token: 0,
    value: null,
    error: "",
  },
  v12: {
    ok: false,
    checking: false,
    serviceUrl: "demo-video-engine://local-mock",
  },
  druckerJob: {
    id: null,
    status: "idle",
    pollTimer: null,
    outputDir: "",
    jobs: {},
  },
  publish: {
    auth: [],
    jobId: "",
    pollTimer: null,
    autoSubmitted: false,
    selectedScriptId: "",
    activeScriptId: "",
    activePayload: null,
    targetsByScript: {},
    authRefreshTimer: null,
    authRefreshRemaining: 0,
    loginOpening: {},
    loginRequestToken: 0,
    loginGuide: {
      active: false,
      index: 0,
    },
    accountFilters: {
      platform: "all",
      status: "all",
      search: "",
    },
    queue: [],
    queueRunning: false,
    history: [],
    historyLoading: false,
    historyFilter: "all",
    historyTodayOnly: false,
    historyVisibleCount: PUBLISH_HISTORY_PAGE_SIZE,
    localVideo: {
      lastSelectedPath: "",
    },
    metadataLoading: false,
    presets: {
      defaultMeta: {},
      tagLibrary: [],
      categories: [],
      templates: [],
    },
    capabilities: {
      douyin: { modes: ["draft", "schedule", "direct"], note: "支持保存草稿、定时发布、直接发布。" },
      xhs: { modes: ["draft", "schedule", "direct"], note: "支持保存草稿、定时发布、直接发布；真实执行需要平台页面验证。" },
      wxsph: { modes: ["draft", "schedule", "direct"], note: "支持保存草稿、定时发布、直接发布；真实执行需要平台页面验证。" },
    },
  },
  projectQueue: {
    items: [],
    running: false,
    activeProjectId: "",
    currentProjectId: "",
    scheduledAt: "",
    scheduleTimer: null,
    message: "未开始",
  },
  videoWorkspaceTab: "single",
  activeVideoType: "口播视频",
  videoTaskFilter: "all",
  developerVideoConfigOpen: false,
  spokenAiEditDrawerOpen: false,
  spokenAiEditExpandedScriptId: "",
  aiEditPreflightError: "",
  resultProjectTasksExpanded: false,
  queueProjectTasksExpanded: {},
  videoTaskHistory: {
    items: [],
    loading: false,
    error: "",
    loadedAt: 0,
    expanded: {},
    expandedItems: {},
    historyExpanded: false,
    filter: "all",
    dateRange: "recent",
    search: "",
    sort: "latest",
    interactionHoldUntil: 0,
    selectedIds: [],
    hiddenIds: [],
    hiddenItemIds: [],
    deletedRecords: [],
    refreshedKey: "",
    autoRefreshTimer: null,
    autoRefreshInFlight: false,
  },
  taskTextExpanded: {},
  videoSettings: {},
  videoSettingsSavedAt: 0,
  pptResources: {
    defaults: { styleKey: "default" },
    styles: [{ key: "default", value: "default", name: "DefaultPPT", description: "沿用当前默认提示词。" }],
  },
  coverResources: {
    defaults: { aspectRatios: ["3:4"], styles: [{ id: "demo_spoken_presenter_cover", count: 1 }] },
    styles: [],
  },
  knowledge: {
    topicEnabled: false,
    scriptEnabled: true,
    enhanced: false,
    path: "",
    indexing: false,
    clearing: false,
    testing: false,
    testResult: null,
    status: {
      indexed: false,
      rootPath: "",
      rootName: "",
      updatedAt: "",
      fileCount: 0,
      chunkCount: 0,
      failureCount: 0,
      failures: [],
    },
  },
  systemCheck: {
    loading: false,
    checkedAt: 0,
    summary: null,
    items: [],
    acceptanceSteps: [],
    filter: "all",
    error: "",
  },
  coverModalOpen: false,
};

const videoTypes = ["口播视频", "PPT 风格", "德鲁克", "仿真混剪"];
const upcomingVideoTypes = ["新闻体"];
const PROJECT_QUEUE_STORAGE_KEY = "autoflow-demo-project-queue";
const VIDEO_HISTORY_HIDDEN_STORAGE_KEY = "autoflow-demo-video-history-hidden";
const VIDEO_HISTORY_HIDDEN_ITEM_STORAGE_KEY = "autoflow-demo-video-history-hidden-items";
const VIDEO_HISTORY_DELETED_STORAGE_KEY = "autoflow-demo-video-history-deleted-records";
const VIDEO_HISTORY_DATE_RANGE_STORAGE_KEY = "autoflow-demo-video-history-date-range";
const RECENT_EVENT_CLEARED_AT_STORAGE_KEY = "autoflow-demo-recent-event-cleared-at";
const VIDEO_HISTORY_RECENT_DAYS = 7;
const VIDEO_HISTORY_AUTO_REFRESH_MS = 2000;
const VIDEO_HISTORY_INTERACTION_HOLD_MS = 4000;
const renderedHtmlByElement = new WeakMap();
const VIDEO_HISTORY_INTERACTION_SELECTOR = [
  "[data-video-history-filter-select]",
  "[data-video-history-date-select]",
  "[data-video-history-sort]",
  "[data-script-publish-target]",
  ".result-row-more",
  ".script-publish-targets-fold",
].join(",");
const VIDEO_HISTORY_FOCUSED_CONTROL_SELECTOR = [
  "[data-video-history-filter-select]",
  "[data-video-history-date-select]",
  "[data-video-history-sort]",
  "[data-script-publish-target]",
].join(",");
const DEFAULT_DRUCKER_AUDIO_WORKFLOW = {
  workflowId: "demo_workflow_20260805",
  taskType: "ai_app",
  textNodeId: "33",
  textFieldName: "prompt",
  audioNodeId: "32",
  audioFieldName: "audio",
};
const videoTypeToSettingsKey = {
  "口播视频": "spoken",
  "PPT 风格": "ppt",
  "德鲁克": "drucker",
  "仿真混剪": "mix",
};
const videoModeMeta = {
  "口播视频": {
    tag: "人物口播",
    title: "口播视频",
    desc: "使用默认形象图和参考音频，适合专家讲解、观点表达和短视频口播。",
    params: ["默认形象图：low_image.png", "默认参考音频：base_voice1.mp3", "默认比例：9:16", "默认封面：关闭"],
  },
  "PPT 风格": {
    tag: "知识演示",
    title: "PPT 风格",
    desc: "把文案拆成讲解页，适合清单、流程、合规知识和偏课程化内容。",
    params: ["图片模型：按 V12 配置", "目标时长：60 秒", "每页要点：4 条以内", "参考音频：base_voice1.mp3"],
  },
  "德鲁克": {
    tag: "版式视频",
    title: "德鲁克",
    desc: "生成固定版式、字幕和手绘图，适合金句、管理洞察和强观点内容。",
    params: ["默认 IP：@示例品牌", "字幕：语音识别", "图片模型：gpt-image-2", "封面：默认跳过"],
  },
  "仿真混剪": {
    tag: "仿真混剪",
    title: "仿真混剪",
    desc: "按仿真混剪流程生成配音、英文字幕、图片视频素材，并合成为混剪视频。",
    params: ["默认 BGM：仿真混剪_BMG.mp3", "默认比例：4:6", "图片模型：gpt-image-2", "视频模型：doubao-seedance"],
  },
};
const defaultVideoSettings = {
  spoken: {
    maxConcurrency: 5,
    actualConcurrency: 4,
    mediaPath: "assets/default_media/low_image.png",
    referenceAudioPath: "assets/default_media/base_voice1.mp3",
    aspectRatio: "9:16",
    talkingPrompt: "A man was talking calmly",
    imageWidth: "1280",
    videoWidth: "1024",
    videoPositivePrompt: "She was speaking directly into the camera, maintaining eye contact with the lens the entire time.",
    videoStepEnabled: false,
    coverText: "",
    coverAspectRatios: ["3:4"],
    coverStyles: [{ id: "demo_spoken_presenter_cover", count: 1 }],
    coverEnabled: false,
    enhanceEnabled: false,
    aiEdit: {
      enabled: false,
      styleMode: "auto",
      styleId: "finance-business",
      bgmMode: "none",
      bgmAssetId: "",
      bgmPath: "",
      bgmName: "",
      bgmVolume: 0.46,
    },
  },
  ppt: {
    styleKey: "default",
    targetSeconds: 180,
    maxBulletsPerSlide: 4,
    taskConcurrency: 4,
    generateScriptWithLlm: false,
    referenceAudioPath: "assets/default_media/base_voice1.mp3",
    imageModel: "gpt-image-2",
    imageSize: "1024x576",
    resolution: "2k",
    subtitleStyle: "yellow_black_outline",
    subtitleSize: 30,
    coverText: "",
    coverAspectRatios: ["3:4"],
    coverStyles: [{ id: "demo_ppt_card_cover", count: 1 }],
    coverEnabled: false,
  },
  drucker: {
    theme: "",
    ipName: "",
    subtitle: "",
    imageModel: "gpt-image-2",
    imageSize: "1024x576",
    subtitleColor: "#111111",
    backgroundPath: "assets/default_media/low_image.png",
    referenceAudioPath: "assets/default_media/base_voice1.mp3",
    coverText: "",
    coverAspectRatios: ["3:4"],
    coverStyles: [{ id: "demo_drucker_lineart_cover", count: 1 }],
    coverEnabled: false,
    actualConcurrency: 1,
  },
  mix: {
    mixInputMode: "wenan",
    actualConcurrency: 1,
    dryRun: false,
    coverText: "",
    coverAspectRatios: ["3:4"],
    coverStyles: [{ id: "demo_ppt_card_cover", count: 1 }],
    coverEnabled: false,
    defaultImgVideoRatio: "4:6",
    subtitleMaxChars: 25,
    outputDir: "outputs",
    targetWidth: 1280,
    targetHeight: 720,
    fps: 30,
    voiceVolume: 1,
    narrationLoudnessNormalize: true,
    narrationLoudnessTargetLufs: -16,
    narrationLoudnessTruePeak: -1.5,
    bgmVolume: 0.9,
    bgmFadeOutSeconds: 1.5,
    finalLoudnessNormalize: true,
    finalLoudnessTargetLufs: -16,
    finalLoudnessTruePeak: -1,
    defaultBgm: "services/video_service/mix_video/uploads/bgm/20260618_113731_仿真混剪_BMG.mp3",
    enableEnglishSubtitles: true,
    filmGrain: true,
    contrastBoost: true,
    vignette: false,
    filmFrameEnabled: true,
    matteTextureEnabled: true,
    screenNoiseEnabled: true,
    effectContrast: 1.15,
    effectSaturation: 0.88,
    matteNoiseStrength: 12,
    screenNoiseStrength: 22,
    imageCutSfxEnabled: true,
    imageCutSfxPath: "services/video_service/mix_video/uploads/sfx/咔嚓音效.mp3",
    imageCutSfxVolume: 0.85,
    imageSlideEnabled: true,
    imageSlideDuration: 0.25,
    imageSlideDistance: 0.65,
    imageMotionEnabled: true,
    imageMotionZoom: 1.2,
    runninghubAppId: "demo_workflow_20260805",
    runninghubReferenceAudio: "demo/reference_voice_01.mp3",
    runninghubAudioNodeId: "32",
    runninghubAudioFieldName: "audio",
    runninghubPromptNodeId: "33",
    runninghubPromptFieldName: "prompt",
    runninghubPromptJsonString: false,
    runninghubVoiceConcurrency: null,
    runninghubQueueRetryWaitSeconds: 45,
    runninghubQueueRetryMaxSeconds: 600,
    runninghubPollInterval: 3,
    runninghubMaxWaitSeconds: 900,
    apimartBaseUrl: "https://api.demo-media.example/v1",
    apimartLlmModel: "gemini-3.5-flash",
    apimartImageModel: "gpt-image-2",
    apimartImageSize: "16:9",
    apimartImageResolution: "1k",
    apimartVideoModel: "doubao-seedance-1-0-pro-fast",
    apimartVideoDuration: 5,
    apimartVideoAspectRatio: "16:9",
    apimartVideoResolution: "480p",
    apimartMediaConcurrency: 10,
    apimartPollInterval: 5,
    apimartMaxWaitSeconds: 1800,
    promptMode1Script: "prompts/20260618_164053_模式一：输入主题_生成文案_提示词工程_6.18.txt",
    promptMode2Split: "prompts/mode2_split.txt",
    promptStoryboard: "prompts/storyboard.txt",
    promptOptimizer: "prompts/prompt_optimizer.txt",
    promptEnglishTranslate: "prompts/english_translate.txt",
  },
};
const TASK_SEPARATOR = "\n\n---\n\n";
const platformLabels = {
  douyin: "抖音",
  xhs: "小红书",
  wxsph: "视频号",
};
const SUPPORTED_PUBLISH_PLATFORMS = ["douyin", "xhs", "wxsph"];

const defaults = {
  topicPrompt:
    "请根据下面输入生成短视频选题：\n\n{{user_input}}",
  scriptPrompt:
    "请根据下面输入生成短视频口播文案：\n\n{{user_input}}",
};

const topicSeeds = [
  "老板最容易忽略的合规成本",
  "这个操作省钱但后面风险更高",
  "新公司刚起步先别急着做这步",
  "很多人以为简单其实卡在资料",
  "同样是合规处理结果差别很大",
  "这个时间点处理会更稳",
  "看似流程问题本质是责任问题",
  "企业少走弯路先看这三点",
  "客户最常问但没人讲透的问题",
  "一旦做错后面补救更麻烦",
  "适合中小企业的低风险路径",
  "选错主体会影响后续经营",
];

const $ = (id) => document.getElementById(id);
const INPUT_DRAFT_STORAGE_KEY = "autoflow-demo-input-draft";
const UI_STATE_STORAGE_KEY = "autoflow-demo-ui-state";
const FLOW_STATE_STORAGE_KEY = "autoflow-demo-flow-state";
const TEXTAREA_SIZE_STORAGE_KEY = "autoflow-demo-textarea-sizes";
const VIDEO_DEFAULTS_STORAGE_KEY = "autoflow-demo-video-defaults";
const VIDEO_DEFAULTS_META_STORAGE_KEY = "autoflow-demo-video-defaults-meta";
const VIDEO_GROUP_STATE_STORAGE_KEY = "autoflow-demo-video-group-state";
const THEME_STORAGE_KEY = "autoflow-demo-theme";
const KNOWLEDGE_STORAGE_KEY = "autoflow-demo-knowledge";
let textareaSizeObserver = null;
let configReturnFocus = null;
let configOriginalParent = null;
let configNextSibling = null;
let spokenAiEditReturnFocus = null;
let spokenAiEditAudio = null;
const inputDraftFieldIds = [
  "industryInput",
  "topicCountInput",
  "scriptStyleInput",
  "scriptLengthInput",
  "topicPromptInput",
  "scriptPromptInput",
];
let lastUserActionAt = 0;
let toastDismissTimer = 0;
const videoFailureEventKeys = new Set();

function init() {
  restoreTheme();
  repairStoredVideoPathCaches();
  state.videoSettings = getVideoDefaultSettings();
  state.videoSettingsSavedAt = readVideoDefaultsSavedAt();
  $("topicPromptInput").value = defaults.topicPrompt;
  $("scriptPromptInput").value = defaults.scriptPrompt;
  const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
  tomorrow.setHours(10, 0, 0, 0);
  $("publishTimeInput").value = toLocalDateTime(tomorrow);
  restoreInputDraft();
  restoreKnowledgeSettings();
  restoreUiState();
  restoreFlowState();
  restoreVideoTaskHistoryState();
  restoreRecentEventClearedAt();
  renderSteps();
  loadVideoTaskHistory({ silent: true });
  renderAll();
  updateProgress(state.progress);
  bindEvents();
  logEvent("系统就绪", "已按 V12 模型配置运行；真实发布需要先完成账号授权并二次确认。", { skipRecentEvent: true });
  loadConfig();
  loadPptResources();
  loadCoverResources();
  loadPrompts();
  loadKnowledgeStatus();
  loadBenchmarkReferenceStatus();
  loadBenchmarkAccounts();
  loadPublishAuth();
  loadPublishPresets();
  loadPublishQueue();
  loadPublishJobs();
  loadProjectQueue();
  checkV12Health({ silent: true });
  restoreLatestDruckerJob();
  resumeSavedVideoJobs();
  recoverRecentVideoJobs();
}

function bindEvents() {
  $("configTopBtn").addEventListener("click", () => setConfigPanel(true));
  $("themeToggleBtn")?.addEventListener("click", toggleTheme);
  $("closeConfigBtn").addEventListener("click", () => setConfigPanel(false));
  $("configBackdrop")?.addEventListener("click", () => setConfigPanel(false));
  document.querySelector('[data-view="config"]')?.addEventListener("keydown", trapConfigFocus);
  document.addEventListener("keydown", (event) => {
    if (handleAiEditStyleMenuKeydown(event)) return;
    if (state.spokenAiEditDrawerOpen && trapSpokenAiEditDrawerFocus(event, document.querySelector(".ai-edit-item-drawer"))) return;
    if (event.key === "Escape" && state.spokenAiEditDrawerOpen) {
      closeSpokenAiEditDrawer();
      return;
    }
    if (event.key === "Escape" && document.querySelector('[data-view="config"]')?.classList.contains("is-open")) {
      setConfigPanel(false);
    }
  });
  $("quickRunBtn").addEventListener("click", generateTopics);
  $("confirmIndustryBtn").addEventListener("click", confirmIndustryAndGenerateTopics);
  $("generateTopicsBtn").addEventListener("click", generateTopics);
  $("fetchHotspotsBtn")?.addEventListener("click", () => fetchHotspots({ manual: true }));
  $("clearHotspotsBtn")?.addEventListener("click", clearHotspots);
  $("generateBenchmarkTopicsBtn")?.addEventListener("click", generateBenchmarkReferenceTopics);
  $("addBenchmarkAccountBtn")?.addEventListener("click", addBenchmarkAccountFromMain);
  $("importBenchmarkAccountsBtn")?.addEventListener("click", () => $("benchmarkAccountFileInput")?.click());
  $("benchmarkAccountFileInput")?.addEventListener("change", (event) => {
    importBenchmarkAccountsFromMain(event.target?.files?.[0]);
  });
  $("benchmarkAccountList")?.addEventListener("click", (event) => {
    const collectButton = event.target.closest("[data-benchmark-collect]");
    if (collectButton) {
      collectBenchmarkAccountFromMain(collectButton.dataset.benchmarkCollect || "");
      return;
    }
    const archiveButton = event.target.closest("[data-benchmark-archive]");
    if (archiveButton) {
      archiveBenchmarkAccountFromMain(archiveButton.dataset.benchmarkArchive || "");
    }
  });
  $("benchmarkReferenceAllInput")?.addEventListener("change", () => {
    state.benchmarkReference.allData = Boolean($("benchmarkReferenceAllInput").checked);
    renderBenchmarkReferenceStatus();
  });
  $("hotspotCountInput")?.addEventListener("change", () => {
    state.hotspots.count = currentHotspotCount();
    renderHotspots();
    saveFlowState();
  });
  $("hotspotAutoInput")?.addEventListener("change", () => {
    state.hotspots.autoFetch = Boolean($("hotspotAutoInput").checked);
    state.hotspots.status = state.hotspots.autoFetch ? "已开启：生成选题前会先抓取行业热点。" : "已关闭自动抓取；可手动抓取热点。";
    saveFlowState();
    renderHotspots();
  });
  $("generateScriptsBtn").addEventListener("click", generateScripts);
  $("selectionGenerateScriptsBtn")?.addEventListener("click", generateScripts);
  $("sendToVideoBtn").addEventListener("click", sendScriptsToVideo);
  $("sendVideoTypeSelect").addEventListener("change", () => {
    state.activeVideoType = selectedSendVideoType();
    saveUiState();
    saveFlowState();
  });
  $("saveConfigBtn").addEventListener("click", saveConfig);
  $("importCompanyConfigBtn")?.addEventListener("click", () => $("companyConfigFileInput")?.click());
  $("companyConfigFileInput")?.addEventListener("change", (event) => importCompanyConfigFromFile(event.target?.files?.[0]));
  $("exportCompanyConfigBtn")?.addEventListener("click", exportCompanyConfig);
  $("testAiEditConfigBtn")?.addEventListener("click", testAiEditConfig);
  $("configRunninghubAccount")?.addEventListener("change", handleRunninghubAccountChange);
  $("configRunninghubEnabled")?.addEventListener("change", handleRunninghubEnabledChange);
  $("configRunninghubTaskRefreshBtn")?.addEventListener("click", () => refreshRunninghubTaskCount());
  $("savePromptsBtn").addEventListener("click", savePrompts);
  $("knowledgeTopicEnabledInput")?.addEventListener("change", () => {
    state.knowledge.topicEnabled = Boolean($("knowledgeTopicEnabledInput").checked);
    saveKnowledgeSettings();
    renderKnowledgeStatus();
  });
  $("knowledgeScriptEnabledInput")?.addEventListener("change", () => {
    state.knowledge.scriptEnabled = Boolean($("knowledgeScriptEnabledInput").checked);
    saveKnowledgeSettings();
    renderKnowledgeStatus();
  });
  $("knowledgeEnhancedInput")?.addEventListener("change", () => {
    state.knowledge.enhanced = Boolean($("knowledgeEnhancedInput").checked);
    saveKnowledgeSettings();
    renderKnowledgeStatus();
  });
  $("knowledgePathInput")?.addEventListener("input", () => {
    state.knowledge.path = $("knowledgePathInput").value;
    saveKnowledgeSettings();
    renderKnowledgeStatus();
  });
  $("selectKnowledgePathBtn")?.addEventListener("click", selectKnowledgePath);
  $("indexKnowledgeBtn")?.addEventListener("click", indexKnowledge);
  $("clearKnowledgeBtn")?.addEventListener("click", clearKnowledge);
  $("testKnowledgeBtn")?.addEventListener("click", testKnowledgeSearch);
  document.querySelectorAll("[data-video-workspace]").forEach((button) => {
    button.addEventListener("click", () => {
      state.videoWorkspaceTab = button.dataset.videoWorkspace || "single";
      saveUiState();
      renderVideoRows();
    });
  });
  $("queueSaveProjectBtn").addEventListener("click", saveCurrentProjectToQueue);
  $("queueStartBtn").addEventListener("click", startProjectQueue);
  $("queueScheduleBtn").addEventListener("click", scheduleProjectQueue);
  $("queueCancelScheduleBtn").addEventListener("click", () => {
    cancelProjectQueueSchedule();
    setQueueMessage("已取消定时");
  });
  $("openTotalOutputBtn")?.addEventListener("click", openTotalOutputDir);
  $("runSystemCheckBtn")?.addEventListener("click", () => runSystemCheck("all"));
  $("showAcceptanceStepsBtn")?.addEventListener("click", () => {
    state.systemCheck.filter = "all";
    renderSystemCheck();
    logEvent("已打开验收步骤", "请按右侧端到端验收清单逐步检查。");
  });
  $("showDeliveryRisksBtn")?.addEventListener("click", () => {
    state.systemCheck.filter = "交付风险";
    renderSystemCheck();
    logEvent("已筛选交付风险", "重点检查真实 Key、登录资料、历史输出、日志和缓存。");
  });
  $("refreshAuthBtn").addEventListener("click", loadPublishAuth);
  $("addPublishAccountBtn")?.addEventListener("click", addPublishAccount);
  $("importPublishAccountsBtn")?.addEventListener("click", importPublishAccounts);
  $("loginGuideStartBtn")?.addEventListener("click", startLoginGuide);
  $("loginGuidePrevBtn")?.addEventListener("click", () => moveLoginGuide(-1));
  $("loginGuideOpenBtn")?.addEventListener("click", openLoginGuideCurrent);
  $("loginGuideRefreshBtn")?.addEventListener("click", loadPublishAuth);
  $("loginGuideNextBtn")?.addEventListener("click", () => moveLoginGuide(1));
  $("publishAccountSearchInput")?.addEventListener("input", (event) => {
    state.publish.accountFilters.search = event.target.value || "";
    renderPublishAuth();
  });
  $("submitPublishBtn").addEventListener("click", addSelectedPublishQueueItem);
  $("submitDouyinNowBtn")?.addEventListener("click", submitSelectedDouyinJob);
  $("prepareAndSubmitDouyinBtn")?.addEventListener("click", prepareAndSubmitDouyinJob);
  $("generatePublishMetaBtn")?.addEventListener("click", generatePublishMetadata);
  $("generatePublishCoverBtn")?.addEventListener("click", generatePublishCover);
  $("retryPublishMetaBtn")?.addEventListener("click", generatePublishMetadata);
  $("retryPublishCoverBtn")?.addEventListener("click", generatePublishCover);
  document.querySelectorAll("[data-publish-cover-upload]").forEach((input) => {
    input.addEventListener("change", () => uploadManualPublishCover(input));
  });
  $("publishTemplateSelect")?.addEventListener("change", applySelectedPublishTemplate);
  $("savePublishTemplateBtn")?.addEventListener("click", saveCurrentPublishTemplate);
  $("managePublishTemplatesBtn")?.addEventListener("click", managePublishTemplates);
  publishMetaFieldIds().forEach((id) => {
    $(id)?.addEventListener("input", renderPublishSelectionPreview);
    $(id)?.addEventListener("change", renderPublishSelectionPreview);
  });
  $("localPublishSelectVideoBtn")?.addEventListener("click", selectLocalPublishVideo);
  $("publishSelectFromResultsBtn")?.addEventListener("click", () => viewVideoResults("success"));
  $("publishSelectFromResultsMainBtn")?.addEventListener("click", () => viewVideoResults("success"));
  $("localPublishAddQueueBtn")?.addEventListener("click", addLocalPublishQueueItem);
  $("localPublishSubmitBtn")?.addEventListener("click", submitLocalPublishJob);
  ["localPublishVideoPathInput", "localPublishTitleInput", "localPublishContentInput"].forEach((id) => {
    $(id)?.addEventListener("input", () => {
      state.publish.activePayload = null;
      renderPublishSelectionPreview();
    });
  });
  $("startPublishQueueBtn")?.addEventListener("click", startPublishQueue);
  $("clearPublishQueueBtn")?.addEventListener("click", clearPublishQueue);
  $("refreshPublishJobsBtn")?.addEventListener("click", loadPublishJobs);
  $("publishJobFilter")?.addEventListener("change", (event) => {
    state.publish.historyFilter = event.target.value || "all";
    resetPublishHistoryVisibleCount();
    renderPublishJobs();
  });
  $("publishJobTodayOnly")?.addEventListener("change", (event) => {
    state.publish.historyTodayOnly = Boolean(event.target.checked);
    resetPublishHistoryVisibleCount();
    renderPublishJobs();
  });
  $("clearPublishJobFiltersBtn")?.addEventListener("click", () => {
    state.publish.historyFilter = "all";
    state.publish.historyTodayOnly = false;
    if ($("publishJobFilter")) $("publishJobFilter").value = "all";
    if ($("publishJobTodayOnly")) $("publishJobTodayOnly").checked = false;
    resetPublishHistoryVisibleCount();
    renderPublishJobs();
  });
  $("publishModeSelect")?.addEventListener("change", () => {
    renderPublishCapabilityHint();
    renderResults();
  });
  $("autoPublishSelect")?.addEventListener("change", renderAutoPublishStatus);
  $("publishTimeInput")?.addEventListener("input", renderPublishSelectionPreview);
  $("publishTimeInput")?.addEventListener("change", renderPublishSelectionPreview);
  $("clearLogBtn").addEventListener("click", clearRecentEvents);
  $("toggleRecentEventsBtn")?.addEventListener("click", toggleRecentEvents);
  $("resetBtn").addEventListener("click", resetFlow);
  $("checkV12Btn").addEventListener("click", () => checkV12Health());
  inputDraftFieldIds.forEach((id) => {
    const field = $(id);
    if (field) field.addEventListener("input", saveInputDraft);
  });
  $("industryInput").addEventListener("input", updateSummary);
  $("topicCountInput").addEventListener("input", updateSummary);
  document.addEventListener("pointerdown", (event) => markVideoHistoryInteraction(event.target));
  document.addEventListener("focusin", (event) => markVideoHistoryInteraction(event.target));
  document.addEventListener("toggle", (event) => {
    const fold = event.target;
    if (!fold?.matches?.(".script-publish-targets-fold")) return;
    window.requestAnimationFrame(() => positionScriptPublishTargetsPopover(fold));
  }, true);
  window.addEventListener("resize", () => {
    document.querySelectorAll(".script-publish-targets-fold[open]").forEach((fold) => positionScriptPublishTargetsPopover(fold));
  });
  document.addEventListener("change", (event) => {
    const target = event.target;
    if (target?.matches?.("[data-ai-edit-item-mode]")) {
      const script = state.scripts.find((item) => item.id === target.dataset.aiEditItemMode);
      if (script) script.aiEditOverride = target.value === "custom" ? { ...resolvedScriptAiEditSettings(script, currentModeSettings().aiEdit), mode: "custom" } : { mode: "inherit" };
      saveFlowState(); renderSpokenAiEditDrawerHost(); return;
    }
    if (target?.matches?.("[data-ai-edit-item-enabled]")) {
      const script = state.scripts.find((item) => item.id === target.dataset.aiEditItemEnabled);
      if (script) script.aiEditOverride = { ...resolvedScriptAiEditSettings(script, currentModeSettings().aiEdit), mode: "custom", enabled: target.checked };
      return;
    }
    if (target?.matches?.("[data-ai-edit-item-style-mode]")) {
      const script = state.scripts.find((item) => item.id === target.dataset.aiEditItemStyleMode);
      if (script) script.aiEditOverride = { ...resolvedScriptAiEditSettings(script, currentModeSettings().aiEdit), mode: "custom", styleMode: target.value };
      return;
    }
    if (target?.matches?.("[data-video-history-filter-select]")) {
      setVideoHistoryFilter(target.value);
      return;
    }
    if (target?.matches?.("[data-video-history-date-select]")) {
      setVideoHistoryDateRange(target.value);
      return;
    }
    if (target?.matches?.("[data-video-history-sort]")) {
      setVideoHistorySort(target.value);
      return;
    }
    if (target?.matches?.("[data-script-publish-target]")) {
      updateScriptPublishTargets(target.dataset.scriptPublishTarget);
    }

    if (target?.matches?.("[data-video-history-select]")) {
      setVideoHistorySelection(target.dataset.videoHistorySelect, target.checked);
    }
    if (target?.matches?.("[data-publish-target]")) {
      renderPublishAccountSummary(publishAccountsForDisplay());
      renderPublishCapabilityHint();
      renderPublishSelectionPreview();
      renderResults();
    }
  });
  document.addEventListener("input", (event) => {
    const target = event.target;
    if (target?.matches?.("[data-ai-edit-item-volume]")) {
      const script = state.scripts.find((item) => item.id === target.dataset.aiEditItemVolume);
      if (script) script.aiEditOverride = { ...resolvedScriptAiEditSettings(script, currentModeSettings().aiEdit), mode: "custom", bgmVolume: Number(target.value) };
      return;
    }
    if (!target?.matches?.("[data-video-history-search]")) return;
    state.videoTaskHistory.search = target.value || "";
    renderResultsPreservingSearchFocus(target.selectionStart);
  });
  document.addEventListener("click", (event) => {

    const clickedButton = event.target.closest("button");
    if (clickedButton && !clickedButton.disabled) lastUserActionAt = Date.now();

    if (event.target.closest("[data-open-ai-edit-drawer]")) { openSpokenAiEditDrawer(event.target.closest("[data-open-ai-edit-drawer]")); return; }
    if (event.target.closest("button[data-close-ai-edit-drawer]") || shouldCloseAiEditDrawerFromClick(event.target)) { closeSpokenAiEditDrawer(); return; }
    if (event.target.closest("[data-toggle-ai-edit-style]")) {
      const popover = event.target.closest(".ai-edit-setting-row")?.querySelector(".ai-edit-style-popover");
      if (popover) { popover.hidden = !popover.hidden; event.target.closest("[data-toggle-ai-edit-style]")?.setAttribute("aria-expanded", String(!popover.hidden)); }
      return;
    }
    const styleButton = event.target.closest("[data-ai-edit-style]");
    if (styleButton) {
      const scope = styleButton.dataset.aiEditScope || "global";
      if (scope === "global") updateSpokenAiEdit({ styleMode: "manual", styleId: styleButton.dataset.aiEditStyle });
      else {
        const script = state.scripts.find((item) => item.id === scope);
        if (script) script.aiEditOverride = { ...resolvedScriptAiEditSettings(script, currentModeSettings().aiEdit), mode: "custom", styleMode: "manual", styleId: styleButton.dataset.aiEditStyle };
        saveFlowState(); renderSpokenAiEditDrawerHost();
      }
      return;
    }
    if (event.target.closest("[data-select-ai-edit-bgm]")) { chooseManagedAiEditBgm(); return; }
    if (event.target.closest("[data-preview-ai-edit-bgm]")) { previewManagedAiEditBgm(); return; }
    const itemPreview = event.target.closest("[data-preview-ai-edit-item-bgm]");
    if (itemPreview) {
      const script = state.scripts.find((item) => item.id === itemPreview.dataset.previewAiEditItemBgm);
      const preview = aiEditPreviewForScript(script, currentModeSettings().aiEdit);
      if (preview) previewManagedAiEditBgm(preview.assetId, preview.name);
      return;
    }
    if (event.target.closest("[data-remove-ai-edit-bgm]")) { updateSpokenAiEdit({ bgmMode: "none", bgmAssetId: "", bgmPath: "", bgmName: "" }); return; }
    const expandAiEdit = event.target.closest("[data-expand-ai-edit-item]");
    if (expandAiEdit) { state.spokenAiEditExpandedScriptId = state.spokenAiEditExpandedScriptId === expandAiEdit.dataset.expandAiEditItem ? "" : expandAiEdit.dataset.expandAiEditItem; renderSpokenAiEditDrawerHost(); return; }
    const itemBgm = event.target.closest("[data-select-ai-edit-item-bgm]");
    if (itemBgm) { chooseManagedAiEditBgm(itemBgm.dataset.selectAiEditItemBgm); return; }
    const removeItemBgm = event.target.closest("[data-remove-ai-edit-item-bgm]");
    if (removeItemBgm) {
      const script = state.scripts.find((item) => item.id === removeItemBgm.dataset.removeAiEditItemBgm);
      if (script) script.aiEditOverride = { ...resolvedScriptAiEditSettings(script, currentModeSettings().aiEdit), mode: "custom", bgmMode: "none", bgmAssetId: "", bgmPath: "", bgmName: "" };
      saveFlowState(); renderSpokenAiEditDrawerHost(); return;
    }
    const saveAiEditItem = event.target.closest("[data-save-ai-edit-item]");
    if (saveAiEditItem) { saveFlowState(); renderVideoModePanel(); showActionToast("单条 AI 精剪设置已保存"); return; }
    if (event.target.closest("[data-reset-ai-edit-overrides]")) {
      if (window.confirm("确认让全部口播视频恢复跟随全局设置吗？")) {
        state.scripts.filter((script) => settingsKeyForVideoType(script.videoType) === "spoken").forEach((script) => { script.aiEditOverride = { mode: "inherit" }; });
        saveFlowState(); renderVideoModePanel();
      }
      return;
    }
    if (event.target.closest("[data-open-ai-edit-config]")) { closeSpokenAiEditDrawer(); setConfigPanel(true); $("configAiEditBaseUrl")?.focus(); return; }
    if (event.target.closest("[data-disable-ai-edit]")) { updateSpokenAiEdit({ enabled: false }); return; }

    const loginButton = event.target.closest("[data-open-login]");
    if (loginButton) {
      openPublishLogin(loginButton.dataset.openLogin, loginButton.dataset.accountId);
      return;
    }
    const toggleAccountButton = event.target.closest("[data-toggle-publish-account]");
    if (toggleAccountButton) {
      togglePublishAccount(
        toggleAccountButton.dataset.togglePublishAccount,
        toggleAccountButton.dataset.accountId,
        toggleAccountButton.dataset.enabled === "1",
      );
      return;
    }
    const editAccountButton = event.target.closest("[data-edit-publish-account]");
    if (editAccountButton) {
      editPublishAccountName(editAccountButton.dataset.editPublishAccount, editAccountButton.dataset.accountId);
      return;
    }
    const deleteAccountButton = event.target.closest("[data-delete-publish-account]");
    if (deleteAccountButton) {
      deletePublishAccount(deleteAccountButton.dataset.deletePublishAccount, deleteAccountButton.dataset.accountId);
      return;
    }
    const platformFilterButton = event.target.closest("[data-publish-platform-filter]");
    if (platformFilterButton) {
      state.publish.accountFilters.platform = platformFilterButton.dataset.publishPlatformFilter || "all";
      renderPublishAuth();
      return;
    }
    const statusFilterButton = event.target.closest("[data-publish-status-filter]");
    if (statusFilterButton) {
      state.publish.accountFilters.status = statusFilterButton.dataset.publishStatusFilter || "all";
      renderPublishAuth();
      return;
    }
    const retryButton = event.target.closest("[data-retry-video]");
    if (retryButton) {
      retryVideoTask(retryButton.dataset.retryVideo);
      return;
    }
    const publishScriptButton = event.target.closest("[data-publish-script]");
    if (publishScriptButton) {
      openPublishSetupForScript(publishScriptButton.dataset.publishScript);
      return;
    }
    const addPublishQueueButton = event.target.closest("[data-add-publish-queue]");
    if (addPublishQueueButton) {
      addPublishQueueItem(addPublishQueueButton.dataset.addPublishQueue);
      return;
    }
    const removePublishQueueButton = event.target.closest("[data-remove-publish-queue]");
    if (removePublishQueueButton) {
      removePublishQueueItem(removePublishQueueButton.dataset.removePublishQueue);
      return;
    }
    const retryPublishQueueButton = event.target.closest("[data-retry-publish-queue]");
    if (retryPublishQueueButton) {
      retryPublishQueueItem(retryPublishQueueButton.dataset.retryPublishQueue);
      return;
    }
    const loadMorePublishJobsButton = event.target.closest("[data-load-more-publish-jobs]");
    if (loadMorePublishJobsButton) {
      state.publish.historyVisibleCount += PUBLISH_HISTORY_PAGE_SIZE;
      renderPublishJobs();
      return;
    }
    const retryPublishJobButton = event.target.closest("[data-retry-publish-job]");
    if (retryPublishJobButton) {
      retryPublishJob(retryPublishJobButton.dataset.retryPublishJob);
      return;
    }
    const openPublishPathButton = event.target.closest("[data-open-publish-path]");
    if (openPublishPathButton) {
      openPublishPath(openPublishPathButton.dataset.openPublishPath);
      return;
    }
    const openKnowledgeFileButton = event.target.closest("[data-open-knowledge-file]");
    if (openKnowledgeFileButton) {
      openKnowledgeFile(openKnowledgeFileButton.dataset.openKnowledgeFile);
      return;
    }
    const cancelButton = event.target.closest("[data-cancel-video]");
    if (cancelButton) {
      cancelVideoTask(cancelButton.dataset.cancelVideo);
      return;
    }
    const cancelItemButton = event.target.closest("[data-cancel-video-item]");
    if (cancelItemButton) {
      cancelVideoItemTask(cancelItemButton);
      return;
    }
    const cancelActiveButton = event.target.closest("[data-cancel-active-video]");
    if (cancelActiveButton) {
      cancelActiveVideoJobs();
      return;
    }
    const viewRunningButton = event.target.closest("[data-view-running-video]");
    if (viewRunningButton) {
      viewRunningVideoJobs();
      return;
    }
    const viewVideoResultsButton = event.target.closest("[data-view-video-results]");
    if (viewVideoResultsButton) {
      viewVideoResults(viewVideoResultsButton.dataset.viewVideoResults || "all");
      return;
    }
    const queueActionButton = event.target.closest("[data-queue-action]");
    if (queueActionButton) {
      handleQueueAction(queueActionButton);
      return;
    }
    const restoreDefaultsButton = event.target.closest("[data-restore-video-defaults]");
    if (restoreDefaultsButton) {
      applyVideoDefaults();
      return;
    }
    const saveVideoDefaultsButton = event.target.closest("[data-save-video-defaults]");
    if (saveVideoDefaultsButton) {
      saveVideoDefaults();
      return;
    }
    const openDeveloperConfigButton = event.target.closest("[data-open-developer-video-config]");
    if (openDeveloperConfigButton) {
      state.developerVideoConfigOpen = true;
      saveUiState();
      renderVideoRows();
      return;
    }
    const openMainConfigButton = event.target.closest("[data-open-main-config]");
    if (openMainConfigButton) {
      state.developerVideoConfigOpen = false;
      saveUiState();
      renderVideoRows();
      setConfigPanel(true);
      return;
    }
    const closeDeveloperConfigButton = event.target.closest("[data-close-developer-video-config]");
    if (closeDeveloperConfigButton) {
      state.developerVideoConfigOpen = false;
      saveUiState();
      renderVideoRows();
      return;
    }
    const openCoverModalButton = event.target.closest("[data-open-cover-modal]");
    if (openCoverModalButton) {
      openCoverModal();
      return;
    }
    const saveCoverModalButton = event.target.closest("[data-save-cover-modal]");
    if (saveCoverModalButton) {
      saveCoverModal();
      return;
    }
    const closeCoverModalButton = event.target.closest("[data-close-cover-modal]");
    if (closeCoverModalButton && (event.target === closeCoverModalButton || event.target.closest("button"))) {
      closeCoverModal();
      return;
    }
    const pathOpenButton = event.target.closest("[data-path-open]");
    if (pathOpenButton) {
      openPathFromButton(pathOpenButton);
      return;
    }
    const pathSelectButton = event.target.closest("[data-path-select]");
    if (pathSelectButton) {
      selectPathFromButton(pathSelectButton);
      return;
    }
    const saveToQueueButton = event.target.closest("[data-save-to-queue]");
    if (saveToQueueButton) {
      saveCurrentProjectToQueue();
      return;
    }
    const generateCurrentButton = event.target.closest("[data-generate-current-video]");
    if (generateCurrentButton) {
      submitCurrentModeJobs(generateCurrentButton);
      return;
    }
    const resultProjectToggle = event.target.closest("[data-result-project-toggle]");
    if (resultProjectToggle) {
      toggleResultProjectTasks(resultProjectToggle);
      return;
    }
    const resultProjectButton = event.target.closest("[data-result-project-action]");
    if (resultProjectButton) {
      handleResultProjectAction(resultProjectButton.dataset.resultProjectAction, resultProjectButton);
      return;
    }
    const historyActionButton = event.target.closest("[data-video-history-action]");
    if (historyActionButton) {
      handleVideoHistoryAction(historyActionButton.dataset.videoHistoryAction, historyActionButton);
      return;
    }
    const copyVideoTaskIdButton = event.target.closest("[data-copy-video-task-id]");
    if (copyVideoTaskIdButton) {
      copyVideoTaskId(copyVideoTaskIdButton);
      return;
    }
    const historyOpenButton = event.target.closest("[data-video-history-open]");
    if (historyOpenButton) {
      openVideoHistoryPath([
        historyOpenButton.dataset.videoHistoryOpen,
        ...(historyOpenButton.dataset.videoHistoryOpenFallback || "").split("\n"),
      ]);
      return;
    }
    const historyRefreshButton = event.target.closest("[data-video-history-refresh]");
    if (historyRefreshButton) {
      refreshVideoTaskResults(historyRefreshButton);
      return;
    }
    const historyClearSearchButton = event.target.closest("[data-video-history-clear-search]");
    if (historyClearSearchButton) {
      state.videoTaskHistory.search = "";
      renderResults();
      document.querySelector("[data-video-history-search]")?.focus();
      return;
    }
    const locateLatestResultButton = event.target.closest("[data-locate-latest-result]");
    if (locateLatestResultButton) {
      locateLatestResultCard();
      return;
    }
    const historyDateRangeButton = event.target.closest("[data-video-history-date-range]");
    if (historyDateRangeButton) {
      setVideoHistoryDateRange(historyDateRangeButton.dataset.videoHistoryDateRange);
      return;
    }
    const historyFilterButton = event.target.closest("[data-video-history-filter]");
    if (historyFilterButton) {
      setVideoHistoryFilter(historyFilterButton.dataset.videoHistoryFilter);
      return;
    }
    const historySelectVisibleButton = event.target.closest("[data-video-history-select-visible]");
    if (historySelectVisibleButton) {
      selectVisibleVideoHistoryRecords();
      return;
    }
    const historyClearSelectionButton = event.target.closest("[data-video-history-clear-selection]");
    if (historyClearSelectionButton) {
      clearVideoHistorySelection();
      return;
    }
    const historyDeleteSelectedButton = event.target.closest("[data-video-history-delete-selected]");
    if (historyDeleteSelectedButton) {
      hideSelectedVideoHistoryRecords();
      return;
    }
    const restoreDeletedHistoryButton = event.target.closest("[data-restore-deleted-video-history]");
    if (restoreDeletedHistoryButton) {
      restoreDeletedVideoHistoryRecord(restoreDeletedHistoryButton.dataset.restoreDeletedVideoHistory || "");
      return;
    }
    const historyToggleButton = event.target.closest("[data-video-history-toggle]");
    if (historyToggleButton) {
      toggleVideoHistoryRecord(historyToggleButton.dataset.videoHistoryToggle, historyToggleButton);
      return;
    }
    const historyItemsToggleButton = event.target.closest("[data-video-history-items-toggle]");
    if (historyItemsToggleButton) {
      toggleVideoHistoryRecordItems(historyItemsToggleButton.dataset.videoHistoryItemsToggle);
      return;
    }
    const historyShowAllButton = event.target.closest("[data-video-history-show-all]");
    if (historyShowAllButton) {
      state.videoTaskHistory.historyExpanded = !state.videoTaskHistory.historyExpanded;
      renderResults();
      return;
    }
    const taskTextButton = event.target.closest("[data-toggle-task-text]");
    if (taskTextButton) {
      toggleTaskText(taskTextButton.dataset.toggleTaskText);
      return;
    }
    const taskFilterButton = event.target.closest("[data-video-task-filter]");
    if (taskFilterButton) {
      state.videoTaskFilter = taskFilterButton.dataset.videoTaskFilter || "all";
      if (videoTypes.includes(state.videoTaskFilter)) {
        state.activeVideoType = state.videoTaskFilter;
      }
      saveUiState();
      renderVideoRows();
      return;
    }
    const modeButton = event.target.closest("[data-video-mode]");
    if (modeButton) {
      state.activeVideoType = modeButton.dataset.videoMode;
      saveUiState();
      renderVideoRows();
      return;
    }
    const oneButton = event.target.closest("[data-generate-one]");
    if (oneButton) {
      generateOneVideoTask(oneButton.dataset.generateOne, oneButton);
      return;
    }
  });
}

function restoreTheme() {
  let theme = "light";
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === "dark" || saved === "light") theme = saved;
  } catch {
    // Browser storage can be unavailable in privacy modes.
  }
  applyTheme(theme);
}

function toggleTheme() {
  const nextTheme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  applyTheme(nextTheme);
  try {
    localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
  } catch {
    // Browser storage can be unavailable in privacy modes.
  }
}

function applyTheme(theme) {
  const normalized = theme === "dark" ? "dark" : "light";
  document.documentElement.dataset.theme = normalized;
  const button = $("themeToggleBtn");
  if (!button) return;
  button.textContent = normalized === "dark" ? "浅色" : "深色";
  button.setAttribute("aria-pressed", normalized === "dark" ? "true" : "false");
  button.title = normalized === "dark" ? "切换到浅色主题" : "切换到深色主题";
}

async function loadConfig() {
  try {
    const response = await fetch("/api/config", { cache: "no-store" });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.ok) throw new Error(data.error || `HTTP ${response.status}`);
    state.config = data.config || {};
    state.aiEditPreflightError = "";
    applyConfigToForm(data.config || {});
    if (applyServerVideoDefaults(data.config || {})) {
      renderVideoRows();
    }
    setConfigStatus("已读取本地配置。");
  } catch (error) {
    setConfigStatus(error.message || "读取配置失败。", true);
    logEvent("配置读取失败", error.message || "无法读取本地配置。");
  }
}

function normalizePptResources(data) {
  const fallback = {
    defaults: { styleKey: "default" },
    styles: [{ key: "default", value: "default", name: "DefaultPPT", description: "沿用当前默认提示词。" }],
  };
  const styles = Array.isArray(data?.styles)
    ? data.styles
        .map((style) => {
          const key = clean(style?.key || style?.value || style?.name);
          if (!key) return null;
          return {
            key,
            value: clean(style?.value || key),
            name: clean(style?.name || key),
            description: clean(style?.description),
          };
        })
        .filter(Boolean)
    : [];
  return {
    defaults: {
      styleKey: clean(data?.defaults?.styleKey) || fallback.defaults.styleKey,
    },
    styles: styles.length ? styles : fallback.styles,
    path: clean(data?.path),
  };
}

async function loadPptResources() {
  try {
    const response = await fetch("/api/ppt/resources", { cache: "no-store" });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || `HTTP ${response.status}`);
    state.pptResources = normalizePptResources(data);
    renderVideoRows();
    logEvent("PPT 模板已读取", `已加载 ${state.pptResources.styles.length} 个 PPT 风格模板。`);
  } catch (error) {
    logEvent("PPT 模板读取失败", error.message || "将暂时只显示默认模板。");
  }
}

function normalizeCoverResources(data) {
  const fallback = {
    defaults: { aspectRatios: ["3:4"], styles: [{ id: "demo_spoken_presenter_cover", count: 1 }] },
    styles: [],
  };
  const styles = Array.isArray(data?.styles)
    ? data.styles
        .map((style) => {
          const id = clean(style?.id);
          if (!id) return null;
          return {
            id,
            name: clean(style?.name || style?.style_name || id),
            previewUrl: clean(style?.previewUrl),
          };
        })
        .filter(Boolean)
    : [];
  const defaults = data?.defaults && typeof data.defaults === "object" ? data.defaults : fallback.defaults;
  return {
    defaults: {
      aspectRatios: normalizeCoverRatios(defaults.aspectRatios),
      styles: normalizeCoverStyles(defaults.styles),
    },
    styles,
    path: clean(data?.path),
    previewRoot: clean(data?.previewRoot),
  };
}

async function loadCoverResources() {
  try {
    const response = await fetch("/api/cover/resources", { cache: "no-store" });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || `HTTP ${response.status}`);
    state.coverResources = normalizeCoverResources(data);
    renderVideoRows();
    logEvent("封面素材已读取", `已加载 ${state.coverResources.styles.length} 个封面风格参考。`);
  } catch (error) {
    logEvent("封面素材读取失败", error.message || "封面风格图片暂时不可用。");
  }
}

async function saveConfig() {
  try {
    setConfigStatus("正在保存配置...");
    const response = await fetch("/api/config", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ config: collectConfigFromForm() }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.ok) throw new Error(data.error || `HTTP ${response.status}`);
    state.config = data.config || {};
    state.aiEditPreflightError = "";
    applyConfigToForm(data.config || {});
    setConfigStatus("配置已保存到本地 data/config.json。");
    logEvent("配置已保存", "模型、RunningHub、图片和字幕配置已写入本地文件。");
    checkV12Health({ silent: true });
  } catch (error) {
    setConfigStatus(error.message || "保存配置失败。", true);
    logEvent("配置保存失败", error.message || "请检查填写内容。");
  }
}

function readCompanyConfigFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(reader.error || new Error("配置文件读取失败。"));
    reader.readAsText(file, "utf-8");
  });
}

async function exportCompanyConfig() {
  const button = $("exportCompanyConfigBtn");
  if (!button) return;
  button.disabled = true;
  setConfigStatus("正在导出公司配置...");
  try {
    const response = await fetch("/api/config/export", { cache: "no-store" });
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      throw new Error(data.error || `HTTP ${response.status}`);
    }
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "Video_AutoFlow_演示配置.json";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
    setConfigStatus("已导出公司配置。文件包含 API Key，请只交给公司可信同事。");
    logEvent("公司配置已导出", "已下载公司内部完整配置 JSON 文件，请妥善保管。");
  } catch (error) {
    setConfigStatus(error.message || "导出配置失败。", true);
    logEvent("公司配置导出失败", error.message || "无法导出公司配置文件。");
  } finally {
    button.disabled = false;
  }
}

async function importCompanyConfigFromFile(file) {
  const input = $("companyConfigFileInput");
  const button = $("importCompanyConfigBtn");
  if (!file) return;
  if (button) button.disabled = true;
  setConfigStatus("正在导入公司配置...");
  try {
    const raw = await readCompanyConfigFile(file);
    const packageData = JSON.parse(raw);
    const response = await fetch("/api/config/import", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ package: packageData }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.ok) throw new Error(data.error || `HTTP ${response.status}`);
    state.config = data.config || {};
    state.aiEditPreflightError = "";
    applyConfigToForm(state.config);
    if (applyServerVideoDefaults(state.config)) {
      renderVideoRows();
    }
    await loadConfig();
    const summary = data.summary || {};
    setConfigStatus(`导入完成：补充 ${summary.filled || 0} 个空白项，新增 ${summary.addedAccounts || 0} 个账号；已有内容未覆盖。`);
    logEvent("公司配置已导入", `补充 ${summary.filled || 0} 个空白项，新增 ${summary.addedAccounts || 0} 个账号。`);
    checkV12Health({ silent: true });
  } catch (error) {
    const message = error instanceof SyntaxError ? "配置文件不是正确的 JSON 格式。" : error.message || "导入配置失败。";
    setConfigStatus(message, true);
    logEvent("公司配置导入失败", message);
  } finally {
    if (input) input.value = "";
    if (button) button.disabled = false;
  }
}

function setConfigPanel(open) {
  const panel = document.querySelector('[data-view="config"]');
  const backdrop = $("configBackdrop");
  if (!panel) return;
  const shouldOpen = Boolean(open);
  if (shouldOpen && panel.parentElement !== document.body) {
    configOriginalParent = panel.parentElement;
    configNextSibling = panel.nextSibling;
    document.body.appendChild(panel);
  }
  panel.classList.toggle("is-open", shouldOpen);
  document.body.classList.toggle("modal-open", shouldOpen);
  if (backdrop) backdrop.hidden = !shouldOpen;
  if (shouldOpen) {
    void loadConfig();
    if (!panel.contains(document.activeElement)) {
      configReturnFocus = document.activeElement;
    }
    window.setTimeout(() => {
      const target = panel.querySelector("input, select, textarea, button");
      target?.focus();
    }, 0);
    return;
  }
  if (configReturnFocus && typeof configReturnFocus.focus === "function") {
    configReturnFocus.focus();
  }
  configReturnFocus = null;
  if (configOriginalParent && panel.parentElement === document.body) {
    configOriginalParent.insertBefore(panel, configNextSibling);
  }
  configOriginalParent = null;
  configNextSibling = null;
}

function configFocusableElements(panel) {
  return Array.from(panel.querySelectorAll("button, input, select, textarea, a[href], [tabindex]:not([tabindex='-1'])"))
    .filter((element) => !element.disabled && element.offsetParent !== null);
}

function trapConfigFocus(event) {
  if (event.key !== "Tab") return;
  const panel = event.currentTarget;
  const focusable = configFocusableElements(panel);
  if (!focusable.length) return;
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
    return;
  }
  if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

async function loadPrompts() {
  try {
    const response = await fetch("/api/prompts", { cache: "no-store" });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.ok) throw new Error(data.error || `HTTP ${response.status}`);
    $("topicPromptInput").value = data.prompts?.topic || defaults.topicPrompt;
    $("scriptPromptInput").value = data.prompts?.script || defaults.scriptPrompt;
    restoreInputDraft();
    logEvent("提示词已读取", "已加载 data/prompts 里的选题和文案提示词模板。");
  } catch (error) {
    logEvent("提示词读取失败", error.message || "使用页面默认提示词。");
  }
}

async function savePrompts() {
  try {
    const response = await fetch("/api/prompts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        prompts: {
          topic: $("topicPromptInput").value,
          script: $("scriptPromptInput").value,
        },
      }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.ok) throw new Error(data.error || `HTTP ${response.status}`);
    $("topicPromptInput").value = data.prompts?.topic || $("topicPromptInput").value;
    $("scriptPromptInput").value = data.prompts?.script || $("scriptPromptInput").value;
    saveInputDraft();
    logEvent("提示词已保存", "两个提示词模板已保存，每个模板保留一个 {{user_input}} 变量。");
  } catch (error) {
    logEvent("提示词保存失败", error.message || "请确认每个模板只有一个 {{user_input}}。");
  }
}

function defaultKnowledgeStatus() {
  return {
    indexed: false,
    rootPath: "",
    rootName: "",
    updatedAt: "",
    fileCount: 0,
    chunkCount: 0,
    failureCount: 0,
    failures: [],
  };
}

function normalizeKnowledgeStatus(value) {
  const status = value && typeof value === "object" ? value : {};
  return {
    indexed: Boolean(status.indexed),
    rootPath: clean(status.rootPath),
    rootName: clean(status.rootName),
    updatedAt: clean(status.updatedAt),
    fileCount: Number(status.fileCount || 0),
    chunkCount: Number(status.chunkCount || 0),
    failureCount: Number(status.failureCount || 0),
    failures: Array.isArray(status.failures) ? status.failures : [],
  };
}

function restoreKnowledgeSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(KNOWLEDGE_STORAGE_KEY) || "{}");
    if (saved && typeof saved === "object") {
      state.knowledge.topicEnabled = Boolean(saved.topicEnabled);
      state.knowledge.scriptEnabled = Object.prototype.hasOwnProperty.call(saved, "scriptEnabled")
        ? Boolean(saved.scriptEnabled)
        : Object.prototype.hasOwnProperty.call(saved, "enabled")
          ? Boolean(saved.enabled)
          : true;
      state.knowledge.enhanced = Boolean(saved.enhanced);
      state.knowledge.path = clean(saved.path);
    }
  } catch {
    state.knowledge.topicEnabled = false;
    state.knowledge.scriptEnabled = true;
    state.knowledge.enhanced = false;
    state.knowledge.path = "";
  }
  if ($("knowledgeTopicEnabledInput")) $("knowledgeTopicEnabledInput").checked = state.knowledge.topicEnabled;
  if ($("knowledgeScriptEnabledInput")) $("knowledgeScriptEnabledInput").checked = state.knowledge.scriptEnabled;
  if ($("knowledgeEnhancedInput")) $("knowledgeEnhancedInput").checked = state.knowledge.enhanced;
  if ($("knowledgePathInput")) $("knowledgePathInput").value = state.knowledge.path;
  renderKnowledgeStatus();
}

function saveKnowledgeSettings() {
  try {
    localStorage.setItem(
      KNOWLEDGE_STORAGE_KEY,
      JSON.stringify({
        topicEnabled: state.knowledge.topicEnabled,
        scriptEnabled: state.knowledge.scriptEnabled,
        enhanced: state.knowledge.enhanced,
        path: state.knowledge.path,
      })
    );
  } catch {
    // Browser storage can be unavailable in privacy modes.
  }
}

function knowledgeEnabledForTopicRequest() {
  return Boolean(state.knowledge.topicEnabled);
}

function knowledgeEnabledForScriptRequest() {
  return Boolean(state.knowledge.scriptEnabled);
}

function knowledgeEnhancedForRequest() {
  return Boolean((state.knowledge.topicEnabled || state.knowledge.scriptEnabled) && state.knowledge.enhanced);
}

function knowledgeFailureDetailsHtml(status) {
  const failures = Array.isArray(status?.failures) ? status.failures.filter(Boolean) : [];
  if (!failures.length) return "";
  const visible = failures.slice(0, 5);
  const extraCount = Math.max(0, failures.length - visible.length);
  return `
    <div class="knowledge-failure-list">
      <strong>未读取成功的文件：</strong>
      <ul>
        ${visible.map((item) => {
          const name = clean(item.name || item.path) || "未命名文件";
          const error = clean(item.error) || "未知原因";
          return `<li><b>${escapeHtml(name)}</b>：${escapeHtml(error)}</li>`;
        }).join("")}
      </ul>
      ${extraCount ? `<small>还有 ${extraCount} 个失败文件未显示。</small>` : ""}
    </div>`;
}

function renderKnowledgeStatus() {
  const topicEnabledInput = $("knowledgeTopicEnabledInput");
  const scriptEnabledInput = $("knowledgeScriptEnabledInput");
  const enhancedInput = $("knowledgeEnhancedInput");
  const pathInput = $("knowledgePathInput");
  const statusNode = $("knowledgeStatus");
  const indexButton = $("indexKnowledgeBtn");
  const clearButton = $("clearKnowledgeBtn");
  const selectButton = $("selectKnowledgePathBtn");
  const testButton = $("testKnowledgeBtn");
  if (topicEnabledInput) topicEnabledInput.checked = state.knowledge.topicEnabled;
  if (scriptEnabledInput) scriptEnabledInput.checked = state.knowledge.scriptEnabled;
  if (enhancedInput) {
    enhancedInput.checked = state.knowledge.enhanced;
    enhancedInput.disabled = state.knowledge.indexing || state.knowledge.clearing;
  }
  if (pathInput && pathInput.value !== state.knowledge.path) pathInput.value = state.knowledge.path;
  if (indexButton) {
    indexButton.disabled = state.knowledge.indexing || state.knowledge.clearing || !clean(state.knowledge.path);
    indexButton.textContent = state.knowledge.indexing ? "建立索引中..." : "建立/更新索引";
  }
  if (clearButton) {
    clearButton.disabled = state.knowledge.indexing || state.knowledge.clearing || !state.knowledge.status.indexed;
    clearButton.textContent = state.knowledge.clearing ? "清空中..." : "清空索引";
  }
  if (selectButton) selectButton.disabled = state.knowledge.indexing || state.knowledge.clearing;
  if (testButton) {
    testButton.disabled = state.knowledge.indexing || state.knowledge.clearing || state.knowledge.testing || !state.knowledge.status.indexed;
    testButton.textContent = state.knowledge.testing ? "检索中..." : "测试检索";
  }
  renderKnowledgeTestResult();
  if (!statusNode) return;

  const status = state.knowledge.status || defaultKnowledgeStatus();
  if (state.knowledge.indexing) {
    statusNode.textContent = "正在建立知识库索引，文件较多时可能需要等待。";
    return;
  }
  if (!state.knowledge.topicEnabled && !state.knowledge.scriptEnabled) {
    statusNode.innerHTML = `知识库未启用，不会影响当前生成。${knowledgeFailureDetailsHtml(status)}`;
    return;
  }
  if (!status.indexed) {
    const message = status.failureCount
      ? "知识库已启用，但没有读到可用资料。请查看下面的失败原因。"
      : "知识库已启用，但还没有可用索引。请选择文件夹并点击“建立/更新索引”。";
    statusNode.innerHTML = `${escapeHtml(message)}${knowledgeFailureDetailsHtml(status)}`;
    return;
  }
  const failureText = status.failureCount ? `，${status.failureCount} 个文件未读取` : "";
  const updatedText = status.updatedAt ? `，更新于 ${status.updatedAt}` : "";
  const enhancedText = state.knowledge.enhanced ? "，AI 增强检索已开启" : "";
  const usageText = [
    state.knowledge.topicEnabled ? "选题参考" : "",
    state.knowledge.scriptEnabled ? "文案参考" : "",
  ].filter(Boolean).join("、");
  statusNode.innerHTML = `${escapeHtml(`知识库已启用：${usageText || "未选择用途"}，${status.rootName || "本地资料"}，${status.fileCount} 个文件，${status.chunkCount} 个资料片段${failureText}${updatedText}${enhancedText}。`)}${knowledgeFailureDetailsHtml(status)}`;
}

function renderBenchmarkReferenceStatus() {
  const allInput = $("benchmarkReferenceAllInput");
  const statusNode = $("benchmarkReferenceStatus");
  const metaNode = $("benchmarkReferenceMeta");
  renderBenchmarkAccountList();
  updateBenchmarkAccountControls();
  if (allInput) allInput.checked = Boolean(state.benchmarkReference.allData);
  if (metaNode) {
    metaNode.textContent = state.benchmarkReference.allData
      ? "当前会使用全部历史对标数据"
      : "默认使用最近 7 天对标数据";
  }
  if (!statusNode) return;
  if (state.benchmarkReference.running) {
    statusNode.textContent = "正在根据对标账号生成候选选题，请稍等。";
    statusNode.classList.remove("is-failed");
    updateActionAvailability();
    return;
  }
  if (state.benchmarkReference.loading) {
    statusNode.textContent = "正在读取对标账号数据状态...";
    statusNode.classList.remove("is-failed");
    updateActionAvailability();
    return;
  }
  const status = clean(state.benchmarkReference.status);
  statusNode.textContent = status || "尚未读取对标账号数据状态。";
  statusNode.classList.toggle("is-failed", Boolean(state.benchmarkReference.error));
  updateActionAvailability();
}

function updateBenchmarkAccountControls() {
  const saving = Boolean(state.benchmarkReference.savingAccount);
  const importing = Boolean(state.benchmarkReference.importingAccounts);
  const busy = saving || importing || Boolean(state.benchmarkReference.collectingAccountId);
  const addButton = $("addBenchmarkAccountBtn");
  const importButton = $("importBenchmarkAccountsBtn");
  if (addButton) {
    addButton.disabled = busy;
    addButton.textContent = saving ? "添加中..." : "添加账号";
  }
  if (importButton) {
    importButton.disabled = busy;
    importButton.textContent = importing ? "导入中..." : "导入账号表格";
  }
}

function benchmarkAccountStatusText(account = {}) {
  const status = clean(account.status || "");
  if (status === "collecting") return "采集中";
  if (status === "ready") return "可用";
  if (status === "failed") return "采集失败";
  if (status === "completed") return "已采集";
  if (status === "unsupported") return "暂不支持";
  if (status === "idle") return "待采集";
  if (status === "archived") return "已删除";
  return status || "已保存";
}

function safeBenchmarkAccountUrl(value) {
  const url = clean(value);
  if (!url) return "";
  if (url.startsWith("import://")) return "";
  try {
    const parsed = new URL(url);
    return parsed.protocol === "http:" || parsed.protocol === "https:" ? url : "";
  } catch {
    return "";
  }
}

function renderBenchmarkAccountList() {
  const list = $("benchmarkAccountList");
  if (!list) return;
  const accounts = Array.isArray(state.benchmarkReference.accounts) ? state.benchmarkReference.accounts : [];
  if (state.benchmarkReference.accountsLoading) {
    list.innerHTML = '<div class="empty-state">正在读取对标账号...</div>';
    return;
  }
  if (!accounts.length) {
    list.innerHTML = '<div class="empty-state">还没有对标账号。可以先添加账号，或导入账号表格。</div>';
    return;
  }
  list.innerHTML = accounts.map((account) => {
    const id = clean(account.id);
    const name = clean(account.name || "未命名账号");
    const platform = clean(account.platform);
    const platformLabel = platformLabels[platform] || platform || "未知平台";
    const url = clean(account.homepageUrl || account.homepage_url || account.url || account.profileUrl || "");
    const safeUrl = safeBenchmarkAccountUrl(url);
    const videoCount = Number(account.videoCount || account.video_count || 0);
    const transcriptCount = Number(account.transcriptCount || account.transcript_count || 0);
    const isCollecting = state.benchmarkReference.collectingAccountId === id || account.status === "collecting";
    const disabledAttr = state.benchmarkReference.savingAccount || state.benchmarkReference.importingAccounts ? " disabled" : "";
    const collectDisabled = isCollecting ? " disabled" : disabledAttr;
    const urlHtml = safeUrl
      ? `<a href="${escapeHtml(safeUrl)}" target="_blank" rel="noopener noreferrer">主页链接</a>`
      : url
        ? '<span>链接不可打开</span>'
      : '<span>未填写链接</span>';
    return `
      <div class="benchmark-account-item">
        <div class="benchmark-account-main">
          <strong>${escapeHtml(name)}</strong>
          <div class="benchmark-account-meta">
            <span>${escapeHtml(platformLabel)}</span>
            <span>${escapeHtml(benchmarkAccountStatusText(account))}</span>
            <span>${videoCount} 条视频</span>
            <span>${transcriptCount} 条文案</span>
            ${urlHtml}
          </div>
        </div>
        <div class="benchmark-account-actions">
          <button class="ghost-btn" type="button" data-benchmark-collect="${escapeHtml(id)}"${collectDisabled}>${isCollecting ? "采集中..." : "采集"}</button>
          <button class="ghost-btn danger" type="button" data-benchmark-archive="${escapeHtml(id)}"${disabledAttr}>删除</button>
        </div>
      </div>
    `;
  }).join("");
}

async function loadBenchmarkReferenceStatus() {
  state.benchmarkReference.loading = true;
  state.benchmarkReference.error = "";
  renderBenchmarkReferenceStatus();
  try {
    const response = await fetch("/api/topics/benchmark-reference/status", { cache: "no-store" });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.ok) throw new Error(data.error || `HTTP ${response.status}`);
    state.benchmarkReference.accountCount = Number(data.accountCount || 0);
    state.benchmarkReference.videoCount = Number(data.videoCount || 0);
    state.benchmarkReference.latestCollectedAt = Number(data.latestCollectedAt || 0);
    state.benchmarkReference.status = state.benchmarkReference.videoCount
      ? `已读取 ${state.benchmarkReference.accountCount} 个启用账号、${state.benchmarkReference.videoCount} 条对标视频。`
      : "还没有可用对标视频。请先在这里添加或采集对标账号。";
  } catch (error) {
    state.benchmarkReference.error = error.message || "读取对标账号状态失败。";
    state.benchmarkReference.status = state.benchmarkReference.error;
  } finally {
    state.benchmarkReference.loading = false;
    renderBenchmarkReferenceStatus();
  }
}

async function loadBenchmarkAccounts() {
  state.benchmarkReference.accountsLoading = true;
  renderBenchmarkAccountList();
  try {
    const response = await fetch("/api/benchmark/accounts", { cache: "no-store" });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.ok) throw new Error(data.error || `HTTP ${response.status}`);
    state.benchmarkReference.accounts = Array.isArray(data.items) ? data.items : [];
  } catch (error) {
    state.benchmarkReference.error = error.message || "读取对标账号失败。";
    state.benchmarkReference.status = state.benchmarkReference.error;
  } finally {
    state.benchmarkReference.accountsLoading = false;
    renderBenchmarkReferenceStatus();
  }
}

async function addBenchmarkAccountFromMain() {
  if (state.benchmarkReference.savingAccount) return;
  const platform = clean($("benchmarkPlatformInput")?.value || "douyin");
  const name = clean($("benchmarkNameInput")?.value);
  const homepageUrl = clean($("benchmarkUrlInput")?.value);
  if (!name) {
    state.benchmarkReference.error = "请输入账号名称。";
    state.benchmarkReference.status = state.benchmarkReference.error;
    renderBenchmarkReferenceStatus();
    return;
  }
  if (!homepageUrl) {
    state.benchmarkReference.error = "请输入主页链接或视频链接。";
    state.benchmarkReference.status = state.benchmarkReference.error;
    renderBenchmarkReferenceStatus();
    return;
  }
  state.benchmarkReference.savingAccount = true;
  state.benchmarkReference.error = "";
  state.benchmarkReference.status = "正在添加对标账号...";
  renderBenchmarkReferenceStatus();
  try {
    const response = await fetch("/api/benchmark/accounts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ platform, name, homepageUrl }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.ok) throw new Error(data.error || `HTTP ${response.status}`);
    state.benchmarkReference.accounts = Array.isArray(data.items) ? data.items : state.benchmarkReference.accounts;
    $("benchmarkNameInput").value = "";
    $("benchmarkUrlInput").value = "";
    logEvent("已添加对标账号", name);
    await loadBenchmarkReferenceStatus();
    state.benchmarkReference.status = `已添加对标账号：${name}。可以继续采集视频数据。`;
  } catch (error) {
    state.benchmarkReference.error = error.message || "添加对标账号失败。";
    state.benchmarkReference.status = state.benchmarkReference.error;
  } finally {
    state.benchmarkReference.savingAccount = false;
    renderBenchmarkReferenceStatus();
  }
}

function readBenchmarkFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(reader.error || new Error("表格读取失败。"));
    reader.readAsDataURL(file);
  });
}

async function importBenchmarkAccountsFromMain(file) {
  if (!file || state.benchmarkReference.importingAccounts) return;
  state.benchmarkReference.importingAccounts = true;
  state.benchmarkReference.error = "";
  state.benchmarkReference.status = "正在导入对标账号表格...";
  renderBenchmarkReferenceStatus();
  try {
    const dataUrl = await readBenchmarkFileAsDataUrl(file);
    const response = await fetch("/api/benchmark/import-accounts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fileName: file.name, dataUrl }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.ok) throw new Error(data.error || `HTTP ${response.status}`);
    state.benchmarkReference.accounts = Array.isArray(data.items) ? data.items : state.benchmarkReference.accounts;
    const skipped = Number(data.skippedCount || 0);
    const message = data.message || `已导入 ${data.savedCount || 0} 个对标账号${skipped ? `，跳过 ${skipped} 行` : ""}。`;
    logEvent("已导入对标账号", message);
    await loadBenchmarkReferenceStatus();
    state.benchmarkReference.status = message;
  } catch (error) {
    state.benchmarkReference.error = error.message || "导入对标账号失败。";
    state.benchmarkReference.status = state.benchmarkReference.error;
  } finally {
    const input = $("benchmarkAccountFileInput");
    if (input) input.value = "";
    state.benchmarkReference.importingAccounts = false;
    renderBenchmarkReferenceStatus();
  }
}

async function collectBenchmarkAccountFromMain(accountId) {
  const id = clean(accountId);
  if (!id || state.benchmarkReference.collectingAccountId) return;
  const account = state.benchmarkReference.accounts.find((item) => clean(item.id) === id);
  state.benchmarkReference.collectingAccountId = id;
  state.benchmarkReference.error = "";
  state.benchmarkReference.status = `正在采集${account?.name ? `“${account.name}”` : "这个账号"}的视频数据...`;
  renderBenchmarkReferenceStatus();
  try {
    const response = await fetch(`/api/benchmark/accounts/${encodeURIComponent(id)}/collect`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.ok) throw new Error(data.error || `HTTP ${response.status}`);
    state.benchmarkReference.accounts = Array.isArray(data.items) ? data.items : state.benchmarkReference.accounts;
    const message = data.message || `采集完成，已入库 ${data.savedCount || 0} 条。`;
    logEvent("对标账号采集完成", message);
    await loadBenchmarkReferenceStatus();
    state.benchmarkReference.status = message;
  } catch (error) {
    state.benchmarkReference.error = error.message || "采集对标账号失败。";
    state.benchmarkReference.status = state.benchmarkReference.error;
  } finally {
    state.benchmarkReference.collectingAccountId = "";
    renderBenchmarkReferenceStatus();
  }
}

async function archiveBenchmarkAccountFromMain(accountId) {
  const id = clean(accountId);
  if (!id) return;
  const account = state.benchmarkReference.accounts.find((item) => clean(item.id) === id);
  const name = account?.name || "这个账号";
  if (!window.confirm(`删除“${name}”？账号会从当前账号库隐藏，已有备份记录仍保留。`)) return;
  state.benchmarkReference.error = "";
  state.benchmarkReference.status = "正在删除对标账号...";
  renderBenchmarkReferenceStatus();
  try {
    const response = await fetch(`/api/benchmark/accounts/${encodeURIComponent(id)}/archive`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.ok) throw new Error(data.error || `HTTP ${response.status}`);
    state.benchmarkReference.accounts = Array.isArray(data.items) ? data.items : state.benchmarkReference.accounts.filter((item) => clean(item.id) !== id);
    logEvent("已删除对标账号", name);
    await loadBenchmarkReferenceStatus();
    state.benchmarkReference.status = `已删除对标账号：${name}。`;
  } catch (error) {
    state.benchmarkReference.error = error.message || "删除对标账号失败。";
    state.benchmarkReference.status = state.benchmarkReference.error;
  } finally {
    renderBenchmarkReferenceStatus();
  }
}

function benchmarkReferenceTopicReason(topic) {
  const reason = clean(topic.reason || topic.angle || "基于对标账号生成");
  const sourceAccount = clean(topic.sourceAccount || topic.source_account);
  const sourceTitle = clean(topic.sourceVideoTitle || topic.source_video_title);
  const parts = [reason];
  if (sourceAccount && !reason.includes(sourceAccount)) parts.push(`来源：${sourceAccount}`);
  if (sourceTitle && !reason.includes(sourceTitle)) parts.push(`参考视频：${sourceTitle}`);
  return parts.join("；");
}

async function generateBenchmarkReferenceTopics() {
  if (state.running || state.topicsGenerating || state.benchmarkReference.running) return;
  const industry = clean($("industryInput")?.value) || "财税合规";
  const count = clamp(Number($("topicCountInput")?.value || 5), 1, 30);
  state.topicGenerationTitle = "正在根据对标账号生成选题";
  state.topicGenerationDetail = state.benchmarkReference.allData
    ? "系统正在读取全部历史对标数据。"
    : "系统正在读取最近 7 天对标数据。";
  state.topicGenerationError = "";
  state.topicsGenerating = true;
  state.benchmarkReference.running = true;
  renderBenchmarkReferenceStatus();
  renderTopics();
  goStep(1);
  logEvent("正在生成对标选题", `把“${industry}”和对标账号数据提交给大语言模型。`);
  try {
    const response = await fetch("/api/topics/benchmark-reference", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        industry,
        count,
        benchmarkDataAll: state.benchmarkReference.allData,
      }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.ok) throw new Error(data.error || `HTTP ${response.status}`);
    state.topics = (data.topics || []).map((topic, index) => ({
      id: topic.id || `benchmark_topic_${index + 1}`,
      title: topic.title || `对标选题 ${index + 1}`,
      angle: topic.angle || "对标账号生成",
      reason: benchmarkReferenceTopicReason(topic),
      audience: topic.audience || "",
      selected: index === 0,
      heat: topic.heat || topic.heatScore || Math.max(60, 90 - index * 3),
      hotspot: null,
      hotspotSummary: "",
      sourcePlatform: topic.sourcePlatform || "对标账号",
      sourceAccount: topic.sourceAccount || "",
      sourceVideoId: topic.sourceVideoId || "",
      sourceVideoUrl: topic.sourceVideoUrl || "",
      sourceVideoTitle: topic.sourceVideoTitle || "",
      raw: topic.raw || topic.title || "",
    }));
    state.scripts = [];
    state.topicGenerationError = "";
    state.benchmarkReference.error = "";
    state.benchmarkReference.status = data.message || `已根据对标账号生成 ${state.topics.length} 个候选选题。`;
    updateProgress(18);
    saveFlowState();
    logEvent("已生成对标选题", state.benchmarkReference.status);
    renderAll();
    goStep(1);
  } catch (error) {
    state.topicGenerationError = error.message || "对标账号生成选题失败。";
    state.benchmarkReference.error = state.topicGenerationError;
    state.benchmarkReference.status = state.topicGenerationError;
    logEvent("对标选题生成失败", state.topicGenerationError);
    renderTopics();
    renderBenchmarkReferenceStatus();
  } finally {
    state.topicsGenerating = false;
    state.benchmarkReference.running = false;
    renderTopics();
    renderBenchmarkReferenceStatus();
  }
}

async function loadKnowledgeStatus() {
  try {
    const response = await fetch("/api/knowledge/status", { cache: "no-store" });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.ok) throw new Error(data.error || `HTTP ${response.status}`);
    state.knowledge.status = normalizeKnowledgeStatus(data.knowledge);
    renderKnowledgeStatus();
  } catch (error) {
    logEvent("知识库状态读取失败", error.message || "暂时无法读取本地知识库状态。");
  }
}

async function selectKnowledgePath() {
  const button = $("selectKnowledgePathBtn");
  const originalText = button?.textContent || "选择文件夹";
  try {
    if (button) {
      button.disabled = true;
      button.textContent = "选择中...";
    }
    const response = await fetch("/api/local-path/select", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        path: state.knowledge.path || "",
        kind: "directory",
        category: "knowledge",
      }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.ok) throw new Error(data.error || `HTTP ${response.status}`);
    if (data.cancelled || !data.path) return;
    state.knowledge.path = data.path;
    if ($("knowledgePathInput")) $("knowledgePathInput").value = data.path;
    saveKnowledgeSettings();
    renderKnowledgeStatus();
    logEvent("知识库文件夹已选择", data.path);
  } catch (error) {
    logEvent("知识库文件夹选择失败", error.message || "无法打开本地文件夹选择窗口。");
  } finally {
    if (button) {
      button.disabled = false;
      button.textContent = originalText;
    }
    renderKnowledgeStatus();
  }
}

async function indexKnowledge() {
  const path = clean($("knowledgePathInput")?.value || state.knowledge.path);
  if (!path) {
    window.alert("请先选择知识库文件夹。");
    return;
  }
  state.knowledge.path = path;
  state.knowledge.indexing = true;
  saveKnowledgeSettings();
  renderKnowledgeStatus();
  logEvent("正在建立知识库索引", "会读取所选文件夹里的常见文档，并生成本地检索索引。");
  try {
    const response = await fetch("/api/knowledge/index", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.ok) throw new Error(data.error || `HTTP ${response.status}`);
    state.knowledge.status = normalizeKnowledgeStatus(data.knowledge);
    logEvent(
      "知识库索引已建立",
      `已读取 ${state.knowledge.status.fileCount} 个文件，生成 ${state.knowledge.status.chunkCount} 个资料片段。`
    );
  } catch (error) {
    logEvent("知识库索引建立失败", error.message || "请检查文件夹路径和文档格式。");
  } finally {
    state.knowledge.indexing = false;
    renderKnowledgeStatus();
  }
}

async function clearKnowledge() {
  if (!window.confirm("只清空本地生成的知识库索引，不会删除你的原始资料文件。是否继续？")) {
    return;
  }
  state.knowledge.clearing = true;
  renderKnowledgeStatus();
  try {
    const response = await fetch("/api/knowledge/clear", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.ok) throw new Error(data.error || `HTTP ${response.status}`);
    state.knowledge.status = normalizeKnowledgeStatus(data.knowledge);
    logEvent("知识库索引已清空", "原始资料文件没有被删除。");
  } catch (error) {
    logEvent("知识库索引清空失败", error.message || "请稍后重试。");
  } finally {
    state.knowledge.clearing = false;
    renderKnowledgeStatus();
  }
}

function renderKnowledgeTestResult() {
  const target = $("knowledgeTestResult");
  if (!target) return;
  const result = state.knowledge.testResult;
  if (!result) {
    target.hidden = true;
    target.innerHTML = "";
    return;
  }
  target.hidden = false;
  if (result.error) {
    target.innerHTML = `<div class="knowledge-test-summary">测试检索失败：${escapeHtml(result.error)}</div>`;
    return;
  }
  const items = Array.isArray(result.items) ? result.items : [];
  const enhancement = result.enhancement || {};
  const summaryParts = [
    `命中 ${items.length} 条资料`,
    enhancement.enabled ? (enhancement.applied ? "AI 已完成二次筛选" : "AI 增强未生效，已显示普通检索结果") : "普通检索结果",
    clean(result.enhancementWarning),
    clean(enhancement.summary),
  ].filter(Boolean);
  target.innerHTML = `
    <div class="knowledge-test-summary">${escapeHtml(summaryParts.join("；"))}</div>
    <div class="knowledge-hit-list">
      ${items.length ? items.map((item) => {
        const sourceName = clean(item.sourceName) || "未命名资料";
        const openId = clean(item.openId || item.fileId);
        const sourcePath = clean(item.sourcePath);
        const chunkIndex = clean(item.chunkIndex) || "1";
        const score = typeof item.score === "number" ? item.score : clean(item.score);
        const reason = clean(item.selectionReason);
        const excerpt = clean(item.excerpt || item.text);
        return `
          <article class="knowledge-hit">
            <strong>${renderKnowledgeFileName(sourceName, openId)}</strong>
            <small>${escapeHtml([sourcePath, `片段 ${chunkIndex}`, score ? `相关度 ${score}` : ""].filter(Boolean).join(" · "))}</small>
            ${reason ? `<p>AI 选择理由：${escapeHtml(reason)}</p>` : ""}
            ${excerpt ? `<p>${escapeHtml(excerpt)}</p>` : ""}
          </article>`;
      }).join("") : `<div class="knowledge-test-summary">没有检索到相关资料。</div>`}
    </div>`;
}

function renderKnowledgeFileName(sourceName, openId) {
  const label = escapeHtml(sourceName || "未命名资料");
  const id = clean(openId);
  if (!id) return label;
  return `<button class="knowledge-file-link" data-open-knowledge-file="${escapeHtml(id)}" type="button" title="打开原文件">${label}</button>`;
}

async function openKnowledgeFile(openId) {
  const fileId = clean(openId);
  if (!fileId) {
    logEvent("知识库文件无法打开", "缺少文件标识，请重新建立索引。");
    return;
  }
  try {
    const response = await fetch("/api/knowledge/open", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fileId }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.ok) throw new Error(data.error || `HTTP ${response.status}`);
    logEvent("已打开知识库原文件", data.path || fileId);
  } catch (error) {
    const message = error.message || "原文件不存在或无法打开，请重新建立索引。";
    logEvent("知识库文件打开失败", message);
    window.alert(message);
  }
}

async function testKnowledgeSearch() {
  const query = clean($("knowledgeTestInput")?.value || "");
  if (!query) {
    window.alert("请先输入要测试的问题。");
    return;
  }
  if (!state.knowledge.status.indexed) {
    window.alert("请先建立知识库索引。");
    return;
  }
  state.knowledge.testing = true;
  state.knowledge.testResult = null;
  renderKnowledgeStatus();
  try {
    const response = await fetch("/api/knowledge/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        query,
        limit: 5,
        enhanced: knowledgeEnhancedForRequest(),
        purpose: "测试检索",
      }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.ok) throw new Error(data.error || `HTTP ${response.status}`);
    state.knowledge.testResult = data;
    if (data.enhancementWarning) logEvent("知识库提示", data.enhancementWarning);
    logEvent("知识库测试检索完成", `命中 ${(data.items || []).length} 条资料。`);
  } catch (error) {
    state.knowledge.testResult = { error: error.message || "请检查知识库索引和 LLM 配置。" };
    logEvent("知识库测试检索失败", state.knowledge.testResult.error);
  } finally {
    state.knowledge.testing = false;
    renderKnowledgeStatus();
  }
}

async function loadPublishAuth() {
  try {
    const response = await fetch("/api/publish/auth", { cache: "no-store" });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.ok) throw new Error(data.error || `HTTP ${response.status}`);
    state.publish.auth = Array.isArray(data.accounts) ? data.accounts : [];
    if (data.capabilities && typeof data.capabilities === "object") {
      state.publish.capabilities = data.capabilities;
    }
    renderPublishAuth();
    renderPublishCapabilityHint();
    renderLoginGuide();
    renderResults();
    return state.publish.auth;
  } catch (error) {
    logEvent("授权状态读取失败", error.message || "无法读取账号授权状态。");
    return null;
  }
}

function publishAccountKey(platform, accountId) {
  return `${String(platform || "").trim()}:${String(accountId || "").trim()}`;
}

function isPublishLoginOpening(target = {}) {
  const key = publishAccountKey(target.platform, target.accountId);
  return Boolean(key && state.publish.loginOpening?.[key]);
}

function setPublishLoginOpening(target = {}, opening = false) {
  const key = publishAccountKey(target.platform, target.accountId);
  if (!key) return;
  if (!state.publish.loginOpening || typeof state.publish.loginOpening !== "object") {
    state.publish.loginOpening = {};
  }
  if (opening) {
    state.publish.loginOpening[key] = true;
  } else {
    delete state.publish.loginOpening[key];
  }
}

function clearPublishLoginOpening() {
  state.publish.loginOpening = {};
}

function publishAccountDisplayName(account = {}) {
  return String(account.displayName || account.label || account.accountId || "").trim();
}

function publishAccountLabel(account = {}) {
  const platform = String(account.platform || "").trim();
  const accountId = String(account.accountId || "").trim();
  const platformLabel = platformLabels[platform] || platform || "未知平台";
  const name = publishAccountDisplayName(account) || accountId || "未命名账号";
  return `${platformLabel}-${name}`;
}

function publishAccountByTarget(target = {}) {
  const key = publishAccountKey(target.platform, target.accountId);
  return state.publish.auth.find((account) => publishAccountKey(account.platform, account.accountId) === key);
}

function normalizePublishTargets(targets = []) {
  const normalized = [];
  const seen = new Set();
  const values = Array.isArray(targets) ? targets : [];
  values.forEach((target) => {
    if (typeof target === "string") {
      const platform = target.trim();
      target = { platform, accountId: `${platform}_primary` };
    }
    if (!target || typeof target !== "object") return;
    const platform = String(target.platform || "").trim();
    const accountId = String(target.accountId || target.account_id || "").trim();
    if (!SUPPORTED_PUBLISH_PLATFORMS.includes(platform) || !accountId) return;
    const key = publishAccountKey(platform, accountId);
    if (seen.has(key)) return;
    seen.add(key);
    normalized.push({ platform, accountId });
  });
  return normalized;
}

function publishPlatformsFromTargets(targets = []) {
  return normalizePublishTargets(targets)
    .map((target) => target.platform)
    .filter((platform, index, values) => values.indexOf(platform) === index);
}

function selectedPublishTargets() {
  return Array.from(document.querySelectorAll("[data-publish-target]:checked"))
    .map((input) => ({
      platform: input.dataset.platform,
      accountId: input.dataset.accountId,
    }))
    .filter((target) => target.platform && target.accountId);
}

function selectedPublishTargetLabels(targets = []) {
  return normalizePublishTargets(targets)
    .map((target) => {
      const account = publishAccountByTarget(target);
      return publishAccountLabel(account || target);
    })
    .join("、");
}

function selectedPublishPlatformLabels(platforms) {
  return platforms.map((item) => platformLabels[item] || item).join("、");
}

async function openPublishLogin(platform, accountId) {
  const account = publishAccountByTarget({ platform, accountId }) || { platform, accountId };
  const label = publishAccountLabel(account);
  const confirmed = window.confirm(`确认打开 ${label} 登录窗口吗？这会使用本地浏览器保存这个账号的登录状态。`);
  if (!confirmed) return;
  const requestToken = (state.publish.loginRequestToken || 0) + 1;
  state.publish.loginRequestToken = requestToken;
  clearPublishLoginOpening();
  setPublishLoginOpening({ platform, accountId }, true);
  renderPublishAuth();
  try {
    const response = await fetch("/api/publish/auth/open", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ platform, accountId }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.ok) throw new Error(data.error || `HTTP ${response.status}`);
    setPublishStatus(`${label} 已请求打开登录窗口，请在浏览器中完成登录。`);
    logEvent("已打开登录窗口", `${label}：请在弹出的浏览器中完成登录。`);
    if (state.publish.loginRequestToken === requestToken) {
      startPublishAuthAutoRefresh({ platform, accountId }, requestToken);
    }
  } catch (error) {
    setPublishStatus(`${label} 打开登录失败：${error.message || "请检查本地登录工具。"}`, true);
    logEvent("打开登录失败", `${label}；${error.message || "请检查本地登录工具。"}`);
    if (state.publish.loginRequestToken === requestToken) {
      setPublishLoginOpening({ platform, accountId }, false);
      renderPublishAuth();
    }
  }
}

function stopPublishAuthAutoRefresh() {
  if (state.publish.authRefreshTimer) {
    window.clearInterval(state.publish.authRefreshTimer);
    state.publish.authRefreshTimer = null;
  }
  state.publish.authRefreshRemaining = 0;
}

function startPublishAuthAutoRefresh(target, requestToken = state.publish.loginRequestToken) {
  stopPublishAuthAutoRefresh();
  state.publish.authRefreshRemaining = 20;
  const tick = async () => {
    if (state.publish.loginRequestToken !== requestToken) {
      stopPublishAuthAutoRefresh();
      return;
    }
    state.publish.authRefreshRemaining -= 1;
    const accounts = await loadPublishAuth();
    if (state.publish.loginRequestToken !== requestToken) {
      stopPublishAuthAutoRefresh();
      return;
    }
    const account = Array.isArray(accounts)
      ? accounts.find((item) => publishAccountKey(item.platform, item.accountId) === publishAccountKey(target.platform, target.accountId))
      : null;
    if (account?.ready) {
      setPublishLoginOpening(target, false);
      setPublishStatus(`${publishAccountLabel(account)} 已授权。`);
      renderPublishAuth();
      stopPublishAuthAutoRefresh();
      return;
    }
    if (state.publish.authRefreshRemaining <= 0) {
      setPublishLoginOpening(target, false);
      renderPublishAuth();
      stopPublishAuthAutoRefresh();
      setPublishStatus("自动刷新已结束，如果刚完成登录，请再点一次刷新授权状态。");
    }
  };
  window.setTimeout(tick, 1500);
  state.publish.authRefreshTimer = window.setInterval(tick, 3000);
}

async function savePublishAccount(account) {
  const response = await fetch("/api/publish/accounts", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(account),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.ok) throw new Error(data.error || `HTTP ${response.status}`);
  state.publish.auth = Array.isArray(data.accounts) ? data.accounts : state.publish.auth;
  renderPublishAuth();
  renderPublishCapabilityHint();
  renderResults();
  return data;
}

function publishPlatformFromText(value) {
  const text = String(value || "").trim().toLowerCase();
  const aliases = {
    douyin: "douyin",
    dy: "douyin",
    抖音: "douyin",
    xhs: "xhs",
    xiaohongshu: "xhs",
    小红书: "xhs",
    wxsph: "wxsph",
    shipinhao: "wxsph",
    视频号: "wxsph",
    微信视频号: "wxsph",
  };
  return aliases[text] || text;
}

function parsePublishAccountImport(text) {
  const lines = String(text || "").split(/\r?\n/);
  const accounts = [];
  const errors = [];
  lines.forEach((line, index) => {
    const raw = line.trim();
    if (!raw) return;
    const parts = raw.split(/[\t,，]/).map((item) => item.trim()).filter(Boolean);
    if (parts.length < 2) {
      errors.push(`第 ${index + 1} 行格式不对`);
      return;
    }
    const platform = publishPlatformFromText(parts[0]);
    const displayName = parts.length >= 3 ? parts[1] : parts[1];
    const accountId = parts.length >= 3 ? parts[2] : parts[1];
    if (!SUPPORTED_PUBLISH_PLATFORMS.includes(platform)) {
      errors.push(`第 ${index + 1} 行平台不支持：${parts[0]}`);
      return;
    }
    if (!accountId) {
      errors.push(`第 ${index + 1} 行账号 ID 为空`);
      return;
    }
    accounts.push({ platform, displayName, accountId, enabled: true });
  });
  return { accounts, errors };
}

async function importPublishAccounts() {
  const input = $("publishAccountBulkInput");
  const { accounts, errors } = parsePublishAccountImport(input?.value || "");
  if (errors.length) {
    setPublishStatus(errors.slice(0, 3).join("；"), true);
    return;
  }
  if (!accounts.length) {
    setPublishStatus("请先粘贴要导入的账号。", true);
    return;
  }
  try {
    const response = await fetch("/api/publish/accounts/import", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ accounts }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.ok) throw new Error(data.error || `HTTP ${response.status}`);
    state.publish.auth = Array.isArray(data.accounts) ? data.accounts : state.publish.auth;
    if (input) input.value = "";
    renderPublishAuth();
    renderPublishCapabilityHint();
    renderLoginGuide();
    renderResults();
    setPublishStatus(`已导入 ${data.imported || accounts.length} 个账号${data.skipped?.length ? `，跳过 ${data.skipped.length} 个` : ""}。`);
  } catch (error) {
    setPublishStatus(error.message || "批量导入账号失败。", true);
  }
}

function enabledPublishAccounts() {
  return state.publish.auth.filter((account) => account.enabled !== false);
}

function loginGuideAccounts() {
  return enabledPublishAccounts();
}

function currentLoginGuideAccount() {
  const accounts = loginGuideAccounts();
  if (!accounts.length) return null;
  const index = clamp(state.publish.loginGuide.index, 0, accounts.length - 1);
  state.publish.loginGuide.index = index;
  return accounts[index] || null;
}

function renderLoginGuide() {
  const accounts = loginGuideAccounts();
  const progress = $("loginGuideProgress");
  const summary = $("loginGuideSummary");
  const current = $("loginGuideCurrent");
  const guide = current?.closest(".publish-login-guide");
  const buttons = ["loginGuidePrevBtn", "loginGuideOpenBtn", "loginGuideRefreshBtn", "loginGuideNextBtn"];
  const total = accounts.length;
  if (state.publish.loginGuide.index >= total) state.publish.loginGuide.index = Math.max(0, total - 1);
  const account = currentLoginGuideAccount();
  const readyCount = accounts.filter((item) => item.ready).length;
  const allReady = total > 0 && readyCount === total;
  guide?.classList.toggle("is-complete", allReady);
  if (progress) progress.textContent = total ? `${state.publish.loginGuide.index + 1} / ${total}` : "0 / 0";
  if (summary) {
    summary.textContent = total ? `已授权 ${readyCount} / ${total}，建议按顺序登录未授权账号。` : "先添加或导入账号，再开始登录向导。";
    if (allReady) summary.textContent = "全部启用账号都已授权，日常无需打开登录向导。";
  }
  if (current) {
    current.innerHTML = allReady
      ? `
        <strong>全部已授权</strong>
        <span class="state-badge done">完成</span>
        <small>需要换号或重新授权时，再点击刷新状态或账号列表里的登录按钮。</small>
      `
      : account
      ? `
        <strong>${escapeHtml(publishAccountLabel(account))}</strong>
        <span class="state-badge ${account.ready ? "done" : "warning"}">${account.ready ? "已授权" : "未授权"}</span>
        <small>${escapeHtml(`账号ID：${account.accountId || ""}`)}</small>
      `
      : "暂无待登录账号";
  }
  buttons.forEach((id) => {
    const button = $(id);
    if (button) button.disabled = !total;
  });
}

function startLoginGuide() {
  const accounts = loginGuideAccounts();
  if (!accounts.length) {
    setPublishStatus("请先添加或导入发布账号。", true);
    renderLoginGuide();
    return;
  }
  const firstPending = accounts.findIndex((account) => !account.ready);
  state.publish.loginGuide.active = true;
  state.publish.loginGuide.index = firstPending >= 0 ? firstPending : 0;
  renderLoginGuide();
  const current = currentLoginGuideAccount();
  setPublishStatus(`登录向导已定位到：${publishAccountLabel(current)}`);
}

function moveLoginGuide(step) {
  const accounts = loginGuideAccounts();
  if (!accounts.length) return;
  state.publish.loginGuide.index = clamp(state.publish.loginGuide.index + step, 0, accounts.length - 1);
  renderLoginGuide();
}

function openLoginGuideCurrent() {
  const account = currentLoginGuideAccount();
  if (!account) {
    setPublishStatus("暂无可登录账号。", true);
    return;
  }
  openPublishLogin(account.platform, account.accountId);
}

async function addPublishAccount() {
  const platform = String($("publishAccountPlatform")?.value || "").trim();
  const displayName = String($("publishAccountName")?.value || "").trim();
  const accountId = String($("publishAccountId")?.value || "").trim();
  if (!SUPPORTED_PUBLISH_PLATFORMS.includes(platform)) {
    setPublishStatus("请选择发布平台。", true);
    return;
  }
  if (!accountId) {
    setPublishStatus("请填写账号 ID。", true);
    return;
  }
  try {
    await savePublishAccount({ platform, accountId, displayName, enabled: true });
    if ($("publishAccountName")) $("publishAccountName").value = "";
    if ($("publishAccountId")) $("publishAccountId").value = "";
    renderLoginGuide();
    setPublishStatus(`发布账号已添加：${platformLabels[platform] || platform}-${displayName || accountId}`);
  } catch (error) {
    setPublishStatus(error.message || "发布账号保存失败。", true);
  }
}

async function togglePublishAccount(platform, accountId, enabled) {
  const account = publishAccountByTarget({ platform, accountId });
  if (!account) {
    setPublishStatus("没有找到这个发布账号。", true);
    return;
  }
  try {
    await savePublishAccount({
      platform,
      accountId,
      displayName: account.displayName || "",
      enabled,
    });
    renderLoginGuide();
    setPublishStatus(`${publishAccountLabel(account)} 已${enabled ? "启用" : "停用"}`);
  } catch (error) {
    setPublishStatus(error.message || "发布账号状态保存失败。", true);
  }
}

async function editPublishAccountName(platform, accountId) {
  const account = publishAccountByTarget({ platform, accountId });
  if (!account) {
    setPublishStatus("没有找到这个发布账号。", true);
    return;
  }
  const currentName = publishAccountDisplayName(account) || account.accountId || "";
  const nextName = window.prompt("请输入新的账号名称。只改显示名称，不会改账号 ID 或登录资料。", currentName);
  if (nextName === null) return;
  const displayName = String(nextName || "").trim();
  if (!displayName) {
    setPublishStatus("账号名称不能为空。", true);
    return;
  }
  try {
    await savePublishAccount({
      platform,
      accountId,
      displayName,
      enabled: publishAccountEnabled(account),
    });
    renderLoginGuide();
    setPublishStatus(`账号名称已更新：${platformLabels[platform] || platform}-${displayName}`);
  } catch (error) {
    setPublishStatus(error.message || "账号名称保存失败。", true);
  }
}

async function deletePublishAccount(platform, accountId) {
  const account = publishAccountByTarget({ platform, accountId });
  if (!account) {
    setPublishStatus("没有找到这个发布账号。", true);
    return;
  }
  const confirmed = window.confirm(`确认删除 ${publishAccountLabel(account)} 吗？这只会从账号列表移除，不会删除视频、发布历史或登录文件。`);
  if (!confirmed) return;
  try {
    const params = new URLSearchParams({ platform, accountId });
    const response = await fetch(`/api/publish/accounts?${params.toString()}`, { method: "DELETE" });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.ok) throw new Error(data.error || `HTTP ${response.status}`);
    state.publish.auth = Array.isArray(data.accounts) ? data.accounts : state.publish.auth.filter((item) => publishAccountKey(item.platform, item.accountId) !== publishAccountKey(platform, accountId));
    setPublishLoginOpening({ platform, accountId }, false);
    renderPublishAuth();
    renderPublishCapabilityHint();
    renderLoginGuide();
    renderResults();
    setPublishStatus(`${publishAccountLabel(account)} 已删除。`);
  } catch (error) {
    setPublishStatus(error.message || "发布账号删除失败。", true);
  }
}

function publishAccountsForDisplay() {
  return state.publish.auth.length
    ? state.publish.auth
    : SUPPORTED_PUBLISH_PLATFORMS.map((platform) => ({
        platform,
        accountId: `${platform}_primary`,
        displayName: "主账号",
        status: "not_started",
        message: "尚未授权",
        ready: false,
        enabled: true,
      }));
}

function publishAccountEnabled(account = {}) {
  return account.enabled !== false;
}

function publishAccountStatusGroup(account = {}) {
  if (!publishAccountEnabled(account)) return "disabled";
  if (account.ready) return "ready";
  return "pending";
}

function publishAccountStatusLabel(account = {}) {
  if (isPublishLoginOpening(account)) return "重新登录中";
  const group = publishAccountStatusGroup(account);
  if (group === "disabled") return "已停用";
  if (group === "ready") return "已授权";
  if (String(account.status || "") === "login_ready") return "已授权";
  return "待处理";
}

function publishAccountStatusClass(account = {}) {
  if (isPublishLoginOpening(account)) return "warning";
  const group = publishAccountStatusGroup(account);
  if (group === "ready") return "done";
  if (group === "disabled") return "waiting";
  return "warning";
}

function publishAccountLastChecked(account = {}) {
  if (isPublishLoginOpening(account)) return "正在检测";
  const timestamp = Number(account.updatedAt || account.checkedAt || account.createdAt || 0);
  if (!timestamp) return "未检查";
  return formatPublishJobTime(timestamp);
}

function publishAccountCapabilityText(account = {}) {
  if (!publishAccountEnabled(account)) return "停用中";
  if (!account.ready) return "不可发布";
  return "允许选择发布";
}

function publishAccountInitial(account = {}) {
  const label = platformLabels[account.platform] || account.platform || "?";
  return label.slice(0, 1);
}

function filteredPublishAccounts(accounts = []) {
  const filters = state.publish.accountFilters || {};
  const platform = filters.platform || "all";
  const status = filters.status || "all";
  const term = String(filters.search || "").trim().toLowerCase();
  return accounts.filter((account) => {
    const platformMatched = platform === "all" || account.platform === platform;
    const statusMatched = status === "all" || publishAccountStatusGroup(account) === status;
    const text = [
      account.platform,
      platformLabels[account.platform],
      account.accountId,
      publishAccountDisplayName(account),
      account.message,
    ].join(" ").toLowerCase();
    return platformMatched && statusMatched && (!term || text.includes(term));
  });
}

function syncPublishAccountFilterButtons() {
  const filters = state.publish.accountFilters || {};
  document.querySelectorAll("[data-publish-platform-filter]").forEach((button) => {
    button.classList.toggle("is-active", (button.dataset.publishPlatformFilter || "all") === (filters.platform || "all"));
  });
  document.querySelectorAll("[data-publish-status-filter]").forEach((button) => {
    button.classList.toggle("is-active", (button.dataset.publishStatusFilter || "all") === (filters.status || "all"));
  });
}

function renderPublishAccountSummary(accounts = []) {
  const target = $("publishAccountSummary");
  const visibleTarget = $("publishAccountVisibleSummary");
  const enabled = accounts.filter(publishAccountEnabled);
  const ready = enabled.filter((account) => account.ready);
  const pending = enabled.filter((account) => !account.ready);
  const selected = selectedPublishTargets().filter((target) => {
    const account = publishAccountByTarget(target);
    return account?.ready && publishAccountEnabled(account);
  });
  const metrics = [
    { label: "全部账号", value: accounts.length, note: "支持继续增加账号", tone: "total" },
    { label: "已授权可发布", value: ready.length, note: "这些账号可以被选择", tone: "ready" },
    { label: "待处理账号", value: pending.length, note: "需要登录或刷新状态", tone: pending.length ? "warning" : "ready" },
    { label: "当前已选", value: selected.length, note: selected.length ? "提交前会再次确认" : "还未选择发布账号", tone: selected.length ? "selected" : "empty" },
  ];
  const metricsHtml = metrics.map((item) => `
    <div class="publish-account-metric is-${escapeHtml(item.tone)}">
      <span class="publish-account-metric-label">${escapeHtml(item.label)}</span>
      <strong>${escapeHtml(String(item.value))}</strong>
      <small>${escapeHtml(item.note)}</small>
    </div>
  `).join("");
  if (target) target.innerHTML = metricsHtml;
  if (visibleTarget) {
    const nextPending = pending[0];
    const selectedText = selected.length ? selectedPublishTargetLabels(selected) : "未选择发布账号";
    visibleTarget.innerHTML = `
      <div class="publish-account-visible-title">
        <strong>账号列表 / 登录向导摘要</strong>
        <span>展开下方区域后可管理账号、登录授权和查看完整提交前确认。</span>
      </div>
      <div class="publish-account-visible-metrics">${metricsHtml}</div>
      <div class="publish-account-visible-note ${pending.length ? "is-warning" : "is-ready"}">
        <strong>${pending.length ? `还有 ${pending.length} 个账号待登录` : "已授权账号可直接发布"}</strong>
        <span>${escapeHtml(pending.length && nextPending ? `建议先处理：${publishAccountLabel(nextPending)}，可展开登录向导操作。` : `当前选择：${selectedText}`)}</span>
      </div>
    `;
  }
}

function renderPublishAuth() {
  const grid = $("publishAuthGrid");
  const accounts = publishAccountsForDisplay();
  renderPublishAccountSummary(accounts);
  syncPublishAccountFilterButtons();
  if (grid) {
    const filtered = filteredPublishAccounts(accounts);
    grid.innerHTML = filtered.length ? `
      <div class="publish-account-table-wrap">
        <table class="publish-account-table">
          <thead>
            <tr>
              <th>账号</th>
              <th>平台</th>
              <th>状态</th>
              <th>最后检查</th>
              <th>发布权限</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            ${filtered.map((account) => {
              const platform = account.platform;
              const label = publishAccountDisplayName(account) || account.accountId || "未命名账号";
              const ready = Boolean(account.ready);
              const enabled = publishAccountEnabled(account);
              const opening = isPublishLoginOpening(account);
              const loginButtonLabel = opening ? "正在打开..." : ready ? "重新登录" : "打开登录";
              return `
                <tr class="${enabled ? "" : "is-disabled"}">
                  <td>
                    <div class="publish-account-main">
                      <span class="publish-account-avatar ${escapeHtml(platform)}">${escapeHtml(publishAccountInitial(account))}</span>
                      <span>
                        <strong>${escapeHtml(label)}</strong>
                        <small>${escapeHtml(account.accountId || "")}</small>
                      </span>
                    </div>
                  </td>
                  <td><span class="publish-platform-badge ${escapeHtml(platform)}">${escapeHtml(platformLabels[platform] || platform)}</span></td>
                  <td><span class="state-badge ${publishAccountStatusClass(account)}">${escapeHtml(publishAccountStatusLabel(account))}</span></td>
                  <td>${escapeHtml(publishAccountLastChecked(account))}</td>
                  <td>${escapeHtml(publishAccountCapabilityText(account))}</td>
                  <td>
                    <div class="publish-account-row-actions">
                      <button class="ghost-btn" data-edit-publish-account="${escapeHtml(platform)}" data-account-id="${escapeHtml(account.accountId || "")}" type="button">改名</button>
                      <button class="ghost-btn" data-open-login="${escapeHtml(platform)}" data-account-id="${escapeHtml(account.accountId || "")}" type="button" ${enabled && !opening ? "" : "disabled"}>${escapeHtml(loginButtonLabel)}</button>
                      <button class="ghost-btn" data-toggle-publish-account="${escapeHtml(platform)}" data-account-id="${escapeHtml(account.accountId || "")}" data-enabled="${enabled ? "0" : "1"}" type="button">${enabled ? "停用" : "启用"}</button>
                      <button class="ghost-btn danger-btn" data-delete-publish-account="${escapeHtml(platform)}" data-account-id="${escapeHtml(account.accountId || "")}" type="button" ${opening ? "disabled" : ""}>删除</button>
                    </div>
                  </td>
                </tr>`;
            }).join("")}
          </tbody>
        </table>
      </div>
    ` : '<div class="empty-state">没有匹配的账号。请调整筛选或搜索内容。</div>';
  }
  renderPublishTargets();
  renderPublishAccountSummary(accounts);
  renderLoginGuide();
  renderPublishSelectionPreview();
}

function publishModeValue() {
  return String($("publishModeSelect")?.value || "draft").trim();
}

function normalizePublishPlatforms(platforms = []) {
  return (Array.isArray(platforms) ? platforms : [])
    .map((platform) => String(platform || "").trim())
    .filter((platform, index, values) => SUPPORTED_PUBLISH_PLATFORMS.includes(platform) && values.indexOf(platform) === index);
}

function platformSupportsMode(platform, mode = publishModeValue()) {
  const modes = state.publish.capabilities?.[platform]?.modes;
  return Array.isArray(modes) ? modes.includes(mode) : mode === "draft";
}

function unsupportedPublishPlatforms(platforms, mode = publishModeValue()) {
  return normalizePublishPlatforms(platforms).filter((platform) => !platformSupportsMode(platform, mode));
}

function renderPublishCapabilityHint() {
  const hint = $("publishCapabilityHint");
  if (!hint) return;
  const mode = publishModeValue();
  const targets = selectedPublishTargets();
  const platforms = targets.length ? publishPlatformsFromTargets(targets) : SUPPORTED_PUBLISH_PLATFORMS;
  const unsupported = unsupportedPublishPlatforms(platforms, mode);
  if (!unsupported.length) {
    hint.textContent = "当前发布方式支持已选择账号对应的平台。";
    hint.classList.remove("is-warning");
    renderPublishSelectionPreview();
    renderAutoPublishStatus();
    return;
  }
  hint.textContent = `${selectedPublishPlatformLabels(unsupported)} 当前不支持“${publishModeLabel(mode)}”，选择后会被拦截。`;
  hint.classList.add("is-warning");
  renderPublishSelectionPreview();
  renderAutoPublishStatus();
}

function renderAutoPublishStatus() {
  const autoSelect = $("autoPublishSelect");
  if (!autoSelect) return;
  let target = $("autoPublishStatus");
  if (!target) {
    target = document.createElement("small");
    target.id = "autoPublishStatus";
    target.className = "auto-publish-status";
    autoSelect.insertAdjacentElement("afterend", target);
  }
  const autoEnabled = $("autoPublishSelect")?.value === "on";
  const selectedTargets = selectedPublishTargets();
  const readyTargets = selectedTargets.filter((publishTarget) => {
    const account = publishAccountByTarget(publishTarget);
    return account?.ready && account.enabled !== false;
  });
  const candidates = publishableScripts();
  const mode = publishModeLabel(publishModeValue());
  const accountText = readyTargets.length
    ? selectedPublishTargetLabels(readyTargets)
    : (selectedTargets.length ? "已选账号未授权" : "未选择账号");
  const videoText = candidates.length === 1
    ? `当前可发布视频：${candidates[0].title || publishVideoPathForScript(candidates[0])}`
    : `当前可发布视频：${candidates.length} 条`;
  const fullMessage = autoEnabled
    ? `自动发布：已开启；方式：${mode}；账号：${accountText}；${videoText}。视频生成完成后会自动加入发布队列。`
    : `自动发布：已关闭；方式：${mode}；账号：${accountText}；${videoText}。需要手动点击“加入发布队列”或“一键执行抖音”。`;
  const shortMessage = autoEnabled
    ? `已开启，完成后自动加入发布队列`
    : `已关闭，手动确认后发布`;
  target.textContent = shortMessage;
  target.title = fullMessage;
  target.classList.toggle("is-failed", autoEnabled && (!readyTargets.length || candidates.length !== 1));
}

function renderPublishTargets() {
  const list = $("publishTargetList");
  if (!list) return;
  const selected = new Set(selectedPublishTargets().map((target) => publishAccountKey(target.platform, target.accountId)));
  const accounts = state.publish.auth.filter((account) => account.enabled !== false);
  if (!accounts.length) {
    list.innerHTML = '<div class="empty-state">请先添加或启用发布账号。</div>';
    renderPublishSelectionPreview();
    return;
  }
  list.innerHTML = SUPPORTED_PUBLISH_PLATFORMS.map((platform) => {
    const platformAccounts = accounts.filter((account) => account.platform === platform);
    if (!platformAccounts.length) return "";
    return `
      <section class="publish-target-group">
        <strong>${escapeHtml(platformLabels[platform] || platform)}</strong>
        <div>
          ${platformAccounts.map((account) => {
    const key = publishAccountKey(account.platform, account.accountId);
    const selectable = Boolean(account.ready);
    return `
      <label class="${selectable ? "" : "is-not-ready"}" title="${escapeHtml(publishAccountLabel(account))}">
        <input data-publish-target type="checkbox" data-platform="${escapeHtml(account.platform)}" data-account-id="${escapeHtml(account.accountId)}" ${selectable && selected.has(key) ? "checked" : ""} ${selectable ? "" : "disabled"} />
        <span>${escapeHtml(publishAccountLabel(account))}</span>
        <small>${escapeHtml(selectable ? "可发布" : "需登录")}</small>
      </label>
    `;
          }).join("")}
        </div>
      </section>`;
  }).join("");
  renderPublishSelectionPreview();
}

function renderPublishSelectionPreview() {
  const target = $("publishSelectionPreview");
  const executeTarget = $("publishExecuteConfirm");
  const selectedTargets = selectedPublishTargets();
  const selectedLabels = selectedPublishTargetLabels(selectedTargets) || "未选择账号";
  const mode = publishModeValue();
  const scheduledAt = String($("publishTimeInput")?.value || "").trim();
  const source = activePublishSource({ preferLocal: true });
  const meta = currentPublishMetaFromForm(source.fallback || {});
  const allTags = splitPublishTags([
    ...meta.commonTags,
    ...Object.values(meta.platformTags || {}).flat(),
  ]);
  const visibilityLabel = meta.visibility === "private" ? "仅自己" : meta.visibility === "friends" ? "好友可见" : "公开";
  const videoTitle = source.type === "local"
    ? (source.fallback.title || source.fallback.videoPath || "本地视频")
    : source.fallback?.title || source.script?.title || (source.error ? "尚未选择可发布视频" : "当前这条视频");
  renderPublishSelectedVideoCard(source, videoTitle);
  renderPublishVideoPreview(source, videoTitle);
  const fullHtml = `
    <div><span>视频</span><strong>${escapeHtml(videoTitle)}</strong></div>
    <div><span>发布方式</span><strong>${escapeHtml(publishModeLabel(mode))}</strong></div>
    <div><span>发布时间</span><strong>${escapeHtml(mode === "schedule" ? scheduledAt || "未填写" : "提交后进入队列")}</strong></div>
    <div><span>目标账号</span><strong>${escapeHtml(selectedLabels)}</strong></div>
    <div><span>内部分类/备注</span><strong>${escapeHtml(meta.contentCategory || "未填写")}</strong></div>
    <div><span>标签</span><strong>${escapeHtml(allTags.length ? allTags.slice(0, 8).join(" / ") : "未填写")}</strong></div>
    <div><span>权限</span><strong>${escapeHtml(`${visibilityLabel} · ${meta.allowSave ? "允许保存" : "不允许保存"}`)}</strong></div>
    <div><span>封面</span><strong>${escapeHtml(`${meta.coverRatio || "3:4"} · ${meta.cover.verticalPath || meta.cover.horizontalPath || "未指定"}`)}</strong></div>
  `;
  if (target) target.innerHTML = fullHtml;
  if (executeTarget) {
    executeTarget.innerHTML = `
      <div class="publish-execute-confirm-head">
        <strong>提交前确认</strong>
      </div>
      <div class="publish-execute-confirm-line" title="${escapeHtml(videoTitle)}">
        <span>视频：${escapeHtml(videoTitle)}</span>
        <span>方式：${escapeHtml(publishModeLabel(mode))}${mode === "schedule" ? ` · ${escapeHtml(scheduledAt || "未填写时间")}` : ""}</span>
        <span>账号：${escapeHtml(selectedLabels)}</span>
        <span>封面：${escapeHtml(meta.cover.verticalPath && meta.cover.horizontalPath ? "已准备" : "待补齐")}</span>
      </div>
    `;
  }
  renderPublishReadiness();
}

function publishVideoPreviewUrl(videoPath = "", titleHint = "") {
  const path = String(videoPath || "").trim();
  if (!localPublishPathHasVideoExtension(path)) return "";
  if (window.__AUTOFLOW_DEMO__?.getVideoThumbDataUrl) {
    return window.__AUTOFLOW_DEMO__.getVideoThumbDataUrl(path, titleHint);
  }
  return "";
}

function renderPublishSelectedVideoCard(source = activePublishSource({ preferLocal: true }), title = "") {
  const card = $("publishSelectedVideoCard");
  if (!card) return;
  const fallback = source.fallback || {};
  const script = source.script || {};
  const videoPath = String(
    fallback.videoPath ||
    script.videoPath ||
    publishVideoPathForScript(script) ||
    "",
  ).trim();
  const content = String(fallback.content || script.content || script.text || "").trim();
  const titleTarget = $("publishSelectedVideoTitle");
  const pathTarget = $("publishSelectedVideoPath");
  const drawer = $("publishSourceCopyDrawer");
  const copyTarget = $("publishSourceCopyPreview");
  const drawerSummary = drawer?.querySelector("summary");
  const isLocal = source.type === "local";
  const displayTitle = title || fallback.title || script.title || (videoPath ? compactPathLabel(videoPath) : "尚未选择可发布视频");
  card.classList.toggle("has-selected-video", Boolean(videoPath));
  card.classList.toggle("is-local-source", isLocal);
  if (titleTarget) {
    titleTarget.innerHTML = `
      <span>${escapeHtml(isLocal ? "本地备用视频" : "任务结果视频")}</span>
      <strong>${escapeHtml(displayTitle)}</strong>
    `;
  }
  if (pathTarget) {
    pathTarget.textContent = videoPath
      ? `视频路径：${videoPath}`
      : "请先从任务结果选择已生成的视频。";
    pathTarget.title = videoPath || "";
  }
  if (drawer) {
    drawer.hidden = !content;
    drawer.open = Boolean(content);
  }
  if (drawerSummary) {
    drawerSummary.textContent = content ? `完整来源文案（${content.length} 字）` : "查看完整来源文案";
  }
  if (copyTarget) {
    copyTarget.textContent = content || "";
  }
}

function renderPublishVideoPreview(source = activePublishSource({ preferLocal: true }), title = "") {
  const target = $("publishVideoPreview");
  if (!target) return;
  const fallback = source.fallback || {};
  const script = source.script || {};
  const videoPath = String(
    fallback.videoPath ||
    script.videoPath ||
    publishVideoPathForScript(script) ||
    "",
  ).trim();
  const hasVideo = Boolean(videoPath);
  const previewUrl = publishVideoPreviewUrl(videoPath);
  const displayTitle = title || fallback.title || script.title || (hasVideo ? compactPathLabel(videoPath) : "未选择视频");
  target.classList.toggle("has-video", hasVideo);
  target.classList.toggle("has-playable-video", Boolean(previewUrl));
  target.innerHTML = `
    <div class="publish-video-preview-frame">
      ${previewUrl
        ? `<button type="button" class="demo-publish-video-card" data-demo-play-video="${escapeHtml(videoPath)}" data-demo-play-title="${escapeHtml(displayTitle)}" title="点击播放模拟成片"><img src="${escapeHtml(previewUrl)}" alt="${escapeHtml(displayTitle)}" /><span class="demo-publish-play-badge">▶ 播放模拟成片</span></button>`
        : `
          <span>${escapeHtml(hasVideo ? "已选择视频" : "未选择视频")}</span>
          <strong>${escapeHtml(displayTitle)}</strong>
        `}
    </div>
    <small title="${escapeHtml(videoPath)}">${escapeHtml(hasVideo ? compactPathLabel(videoPath) : "选择视频后，这里会显示发布对象和路径摘要。")}</small>
  `;
}

function publishReadinessState() {
  const source = activePublishSource({ preferLocal: true });
  const fallback = source.fallback || {};
  const meta = currentPublishMetaFromForm(fallback);
  const targets = normalizePublishTargets(selectedPublishTargets());
  const selectedAccountText = selectedPublishTargetLabels(targets) || "未选择";
  const douyinReady = targets.length === 1 && targets[0].platform === "douyin" && !unavailablePublishTargets(targets).length;
  const videoPath = String(fallback.videoPath || "").trim();
  const videoReady = source.type === "local" ? localPublishPathHasVideoExtension(videoPath) : Boolean(videoPath);
  const titleReady = Boolean(meta.title);
  const douyinTags = splitPublishTags(meta.platformTags?.douyin || []);
  const metaReady = titleReady;
  const coverReady = Boolean(meta.cover.verticalPath && meta.cover.horizontalPath);
  return {
    source,
    meta,
    targets,
    selectedAccountText,
    checks: [
      { key: "video", label: "视频", ok: videoReady, detail: videoReady ? "已选择" : "未选择视频" },
      { key: "account", label: "账号", ok: douyinReady, detail: douyinReady ? selectedAccountText : "请选择 1 个已授权抖音账号" },
      {
        key: "meta",
        label: "资料",
        ok: metaReady,
        detail: metaReady ? `标题已填，作品简介留空${douyinTags.length ? ` · ${douyinTags.length} 个标签` : ""}` : "缺发布标题",
      },
      { key: "cover", label: "封面", ok: coverReady, detail: coverReady ? "横竖封面已准备" : "缺横封面或竖封面" },
    ],
  };
}

function renderPublishReadiness() {
  const stateInfo = publishReadinessState();
  const missing = stateInfo.checks.filter((item) => !item.ok);
  const accountTarget = $("publishSelectedAccountText");
  if (accountTarget) {
    accountTarget.textContent = missing.length
      ? `发布前检查：还差 ${missing.length} 项`
      : `发布前检查：已就绪`;
  }
  const checklist = $("publishReadinessChecklist");
  if (checklist) {
    checklist.innerHTML = `
      <div class="publish-readiness-summary ${missing.length ? "is-missing" : "is-ready"}">
        <strong>${missing.length ? `还差 ${missing.length} 项` : "发布前检查通过"}</strong>
        <span>${escapeHtml(missing.length ? missing.map((item) => item.label).join("、") : "视频、账号、资料和封面已满足提交条件")}</span>
      </div>
    `;
  }
  const permissionSummary = $("publishPermissionSummary");
  if (permissionSummary) {
    const visibilityLabel = stateInfo.meta.visibility === "private" ? "仅自己" : stateInfo.meta.visibility === "friends" ? "好友可见" : "公开";
    permissionSummary.textContent = `${visibilityLabel} · ${stateInfo.meta.allowSave ? "允许保存" : "不允许保存"} · ${publishDeclarationLabel(stateInfo.meta.originalDeclaration)}`;
  }
  const advancedSummary = $("publishAdvancedSummary");
  if (advancedSummary) {
    const commonCount = splitPublishTags(stateInfo.meta.commonTags).length;
    const hasPrompt = Boolean(stateInfo.meta.coverPrompt);
    const hasCoverPath = Boolean(stateInfo.meta.cover.verticalPath || stateInfo.meta.cover.horizontalPath);
    advancedSummary.textContent = [
      stateInfo.meta.contentCategory || "未填内部分类",
      `${commonCount} 个通用标签`,
      hasPrompt ? "有封面提示词" : "无封面提示词",
      hasCoverPath ? "有封面路径" : "无封面路径",
    ].join(" · ");
  }
}

function cssEscape(value) {
  return window.CSS?.escape ? CSS.escape(String(value || "")) : String(value || "").replace(/["\\]/g, "\\$&");
}

function defaultScriptPublishTargets() {
  return normalizePublishTargets(selectedPublishTargets());
}

function scriptPublishTargets(scriptId) {
  const key = String(scriptId || "").trim();
  const saved = normalizePublishTargets(state.publish.targetsByScript[key] || []);
  return Object.prototype.hasOwnProperty.call(state.publish.targetsByScript, key)
    ? saved
    : defaultScriptPublishTargets();
}

function updateScriptPublishTargets(scriptId) {
  const key = String(scriptId || "").trim();
  if (!key) return;
  const targets = Array.from(document.querySelectorAll(`[data-script-publish-target="${cssEscape(key)}"]:checked`))
    .map((input) => ({
      platform: input.dataset.platform,
      accountId: input.dataset.accountId,
    }));
  state.publish.targetsByScript[key] = normalizePublishTargets(targets);
  document.querySelectorAll(`[data-script-publish-summary="${cssEscape(key)}"]`).forEach((summary) => {
    summary.textContent = `选择发布账号${targets.length ? ` · 已选 ${targets.length}` : ""}`;
  });
  document.querySelectorAll(`[data-script-publish-footer="${cssEscape(key)}"]`).forEach((footer) => {
    const count = footer.querySelector(".script-publish-targets-count");
    const action = footer.querySelector('[data-video-history-action="publish"]');
    if (count) count.textContent = `已选 ${targets.length} 个账号`;
    if (action) action.disabled = targets.length === 0;
  });
  renderPublishQueue();
}

function scriptPublishTargetsPopoverAvailableSpace(summaryRect = {}, boundaryRect = {}) {
  const summaryTop = Number(summaryRect?.top) || 0;
  const summaryBottom = Number(summaryRect?.bottom) || summaryTop;
  const boundaryTop = Number(boundaryRect?.top) || 0;
  const boundaryBottom = Math.max(Number(boundaryRect?.bottom) || boundaryTop, boundaryTop);
  return {
    availableAbove: Math.max(summaryTop - boundaryTop, 0),
    availableBelow: Math.max(boundaryBottom - summaryBottom, 0),
  };
}

function scriptPublishTargetsPopoverMaxHeight({ availableSpace = 0, preferredHeight = 270, gap = 4 } = {}) {
  const space = Math.max(Number(availableSpace) || 0, 0);
  const preferred = Math.max(Number(preferredHeight) || 0, 0);
  const safeGap = Math.max(Number(gap) || 0, 0);
  return Math.min(preferred, Math.max(space - safeGap, 0));
}

function shouldOpenScriptPublishTargetsUpward({ availableAbove = 0, availableBelow = 0, popoverHeight = 0 } = {}) {
  const above = Math.max(Number(availableAbove) || 0, 0);
  const below = Math.max(Number(availableBelow) || 0, 0);
  const height = Math.max(Number(popoverHeight) || 0, 0);
  return below < height && above > below;
}

function positionScriptPublishTargetsPopover(fold) {
  if (!fold?.matches?.(".script-publish-targets-fold")) return;
  if (!fold.open) {
    fold.classList.remove("opens-upward");
    return;
  }
  const summary = fold.querySelector("summary");
  const popover = fold.querySelector(".script-publish-targets-popover");
  if (!summary || !popover) return;
  fold.classList.remove("opens-upward");
  const summaryRect = summary.getBoundingClientRect();
  const popoverHeight = popover.getBoundingClientRect().height;
  const stagePanelRect = fold.closest(".stage-panel")?.getBoundingClientRect();
  const availableSpace = scriptPublishTargetsPopoverAvailableSpace(summaryRect, {
    top: Math.max(Number(stagePanelRect?.top) || 0, 0),
    bottom: Math.min(Number(stagePanelRect?.bottom) || window.innerHeight, window.innerHeight),
  });
  const openUpward = shouldOpenScriptPublishTargetsUpward({
    ...availableSpace,
    popoverHeight,
  });
  fold.classList.toggle("opens-upward", openUpward);
  fold.style.setProperty("--script-publish-targets-popover-max-height", `${scriptPublishTargetsPopoverMaxHeight({
    availableSpace: openUpward ? availableSpace.availableAbove : availableSpace.availableBelow,
    preferredHeight: popoverHeight,
  })}px`);
}

function renderScriptPublishPlatformControls(script, options = {}) {
  const selected = new Set(scriptPublishTargets(script.id).map((target) => publishAccountKey(target.platform, target.accountId)));
  const accounts = state.publish.auth.filter((account) => account.enabled !== false);
  if (!accounts.length) return '<div class="script-publish-targets-empty">请先添加发布账号</div>';
  return `
    <details class="script-publish-targets-fold">
      <summary data-script-publish-summary="${escapeHtml(script.id)}">选择发布账号${selected.size ? ` · 已选 ${selected.size}` : ""}</summary>
      <div class="script-publish-targets-popover">
        <div class="script-publish-targets" aria-label="发布账号">
          ${accounts.map((account) => {
            const key = publishAccountKey(account.platform, account.accountId);
            const selectable = Boolean(account.ready);
            return `
            <label class="${selectable ? "" : "is-not-ready"}">
              <input data-script-publish-target="${escapeHtml(script.id)}" type="checkbox" data-platform="${escapeHtml(account.platform)}" data-account-id="${escapeHtml(account.accountId)}" ${selectable && selected.has(key) ? "checked" : ""} ${selectable ? "" : "disabled"} />
              ${escapeHtml(publishAccountLabel(account))}
            </label>
          `; }).join("")}
        </div>
        ${options.footerHtml || ""}
      </div>
    </details>`;
}

function publishVideoPathForScript(script = {}) {
  const job = currentVideoJobForScript(script) || {};
  return String(script.outputPath || job.outputPath || "").trim();
}

function publishableScripts() {
  return state.scripts.filter((script) => publishVideoPathForScript(script));
}

function publishMetaFieldIds() {
  return [
    "publishContentCategoryInput",
    "publishCommonTagsInput",
    "publishDouyinTagsInput",
    "publishXhsTagsInput",
    "publishWxsphTagsInput",
    "publishCoverRatioSelect",
    "publishCoverPromptInput",
    "publishVisibilitySelect",
    "publishAllowSaveSelect",
    "publishOriginalDeclarationSelect",
    "publishMetaTitleInput",
    "publishMetaDescriptionInput",
    "publishVerticalCoverInput",
    "publishHorizontalCoverInput",
  ];
}

function splitPublishTags(value) {
  return String(Array.isArray(value) ? value.join(" ") : value || "")
    .split(/[\s,，、;；#]+/)
    .map((item) => item.trim().replace(/^#/, ""))
    .filter(Boolean)
    .filter((item, index, list) => list.findIndex((value) => value.toLowerCase() === item.toLowerCase()) === index)
    .slice(0, 20);
}

function tagsToText(tags = []) {
  return splitPublishTags(tags).join(" ");
}

function normalizePublishMeta(meta = {}, fallback = {}) {
  const platformTags = meta.platformTags && typeof meta.platformTags === "object" ? meta.platformTags : {};
  const visibility = ["public", "friends", "private"].includes(meta.visibility) ? meta.visibility : "public";
  const coverRatio = ["3:4", "4:3", "9:16", "1:1", "16:9"].includes(meta.coverRatio) ? meta.coverRatio : "3:4";
  const originalDeclaration = ["none", "ai_generated", "discomfort", "fictional", "dangerous"].includes(meta.originalDeclaration) ? meta.originalDeclaration : "ai_generated";
  const allowSaveValue = String(meta.allowSave ?? "").trim().toLowerCase();
  const cover = meta.cover && typeof meta.cover === "object" ? meta.cover : {};
  const hasDescription = Object.prototype.hasOwnProperty.call(meta, "description");
  return {
    categoryMode: String(meta.categoryMode || "auto"),
    contentCategory: String(meta.contentCategory || "").trim(),
    commonTags: splitPublishTags(meta.commonTags),
    platformTags: {
      douyin: splitPublishTags(platformTags.douyin),
      xhs: splitPublishTags(platformTags.xhs),
      wxsph: splitPublishTags(platformTags.wxsph),
    },
    coverPrompt: String(meta.coverPrompt || "").trim(),
    coverTextMode: "follow",
    coverRatio,
    visibility,
    allowSave: meta.allowSave === true || ["1", "true", "yes", "allow", "allowed"].includes(allowSaveValue),
    originalDeclaration,
    title: String(meta.title || fallback.title || "").trim().slice(0, 30),
    description: hasDescription
      ? String(meta.description || "").trim()
      : String(fallback.content || "").trim(),
    cover: {
      verticalPath: String(cover.verticalPath || "").trim(),
      horizontalPath: String(cover.horizontalPath || "").trim(),
      previewUrl: String(cover.previewUrl || "").trim(),
    },
    templateId: String(meta.templateId || "").trim(),
  };
}

function publishMetaFallbackFromResolved(script = null, videoPath = "") {
  if (script) {
    return {
      title: script.title || "",
      content: script.content || "",
      videoPath: videoPath || publishVideoPathForScript(script),
    };
  }
  const localDraft = localPublishDraftValues();
  return {
    title: localDraft.title,
    content: localDraft.content,
    videoPath: localDraft.videoPath,
  };
}

function localPublishDraftHasInput(draft = localPublishDraftValues()) {
  return Boolean(draft.videoPath || draft.title || draft.content);
}

function activePublishSource(options = {}) {
  const localDraft = localPublishDraftValues();
  const activePayload = state.publish.activePayload && typeof state.publish.activePayload === "object"
    ? state.publish.activePayload
    : null;
  if (activePayload && options.preferActive !== false) {
    return {
      type: activePayload.source?.sourceType === "local_video" ? "local" : "payload",
      script: null,
      fallback: {
        title: activePayload.title || activePayload.publishMeta?.title || "",
        content: activePayload.content || activePayload.publishMeta?.description || "",
        videoPath: activePayload.videoPath || "",
      },
    };
  }
  const activeScriptId = String(options.scriptId || state.publish.activeScriptId || "").trim();
  if (activeScriptId && options.preferActive !== false) {
    const activeResolved = resolvePublishScript({ ...options, scriptId: activeScriptId });
    if (activeResolved.script) {
      return {
        type: "script",
        script: activeResolved.script,
        fallback: publishMetaFallbackFromResolved(activeResolved.script),
      };
    }
  }
  if (options.preferLocal !== false && localPublishDraftHasInput(localDraft)) {
    return {
      type: "local",
      script: null,
      fallback: {
        title: localDraft.title,
        content: localDraft.content,
        videoPath: localDraft.videoPath,
      },
    };
  }
  const resolved = resolvePublishScript(options);
  if (resolved.script) {
    return {
      type: "script",
      script: resolved.script,
      fallback: publishMetaFallbackFromResolved(resolved.script),
    };
  }
  if (localPublishDraftHasInput(localDraft)) {
    return {
      type: "local",
      script: null,
      fallback: {
        title: localDraft.title,
        content: localDraft.content,
        videoPath: localDraft.videoPath,
      },
    };
  }
  return {
    type: "",
    script: null,
    fallback: publishMetaFallbackFromResolved(null),
    error: resolved.error,
  };
}

function currentPublishMetaFromForm(fallback = {}) {
  return normalizePublishMeta(
    {
      contentCategory: $("publishContentCategoryInput")?.value || "",
      commonTags: $("publishCommonTagsInput")?.value || "",
      platformTags: {
        douyin: $("publishDouyinTagsInput")?.value || "",
        xhs: $("publishXhsTagsInput")?.value || "",
        wxsph: $("publishWxsphTagsInput")?.value || "",
      },
      coverPrompt: $("publishCoverPromptInput")?.value || "",
      coverRatio: $("publishCoverRatioSelect")?.value || "3:4",
      visibility: $("publishVisibilitySelect")?.value || "public",
      allowSave: $("publishAllowSaveSelect")?.value === "1",
      originalDeclaration: $("publishOriginalDeclarationSelect")?.value || "ai_generated",
      title: $("publishMetaTitleInput")?.value || "",
      description: $("publishMetaDescriptionInput")?.value || "",
      cover: {
        verticalPath: $("publishVerticalCoverInput")?.value || "",
        horizontalPath: $("publishHorizontalCoverInput")?.value || "",
      },
      templateId: $("publishTemplateSelect")?.value || "",
    },
    fallback,
  );
}

function setPublishMetaForm(meta = {}, fallback = {}) {
  const normalized = normalizePublishMeta(meta, fallback);
  if ($("publishContentCategoryInput")) $("publishContentCategoryInput").value = normalized.contentCategory;
  if ($("publishCommonTagsInput")) $("publishCommonTagsInput").value = tagsToText(normalized.commonTags);
  if ($("publishDouyinTagsInput")) $("publishDouyinTagsInput").value = tagsToText(normalized.platformTags.douyin);
  if ($("publishXhsTagsInput")) $("publishXhsTagsInput").value = tagsToText(normalized.platformTags.xhs);
  if ($("publishWxsphTagsInput")) $("publishWxsphTagsInput").value = tagsToText(normalized.platformTags.wxsph);
  if ($("publishCoverPromptInput")) $("publishCoverPromptInput").value = normalized.coverPrompt;
  if ($("publishCoverRatioSelect")) $("publishCoverRatioSelect").value = normalized.coverRatio;
  if ($("publishVisibilitySelect")) $("publishVisibilitySelect").value = normalized.visibility;
  if ($("publishAllowSaveSelect")) $("publishAllowSaveSelect").value = normalized.allowSave ? "1" : "0";
  if ($("publishOriginalDeclarationSelect")) $("publishOriginalDeclarationSelect").value = normalized.originalDeclaration;
  if ($("publishMetaTitleInput")) $("publishMetaTitleInput").value = normalized.title;
  if ($("publishMetaDescriptionInput")) $("publishMetaDescriptionInput").value = normalized.description;
  if ($("publishVerticalCoverInput")) $("publishVerticalCoverInput").value = normalized.cover.verticalPath;
  if ($("publishHorizontalCoverInput")) $("publishHorizontalCoverInput").value = normalized.cover.horizontalPath;
  renderPublishCoverPreview(normalized.cover.verticalPath, normalized.cover.horizontalPath, normalized.cover.previewUrl || "");
  renderPublishSelectionPreview();
}

function setPublishAiActionFeedback(message, failed = false, stateName = "") {
  const target = $("publishAiActionFeedback");
  if (!target) return;
  target.textContent = message;
  target.classList.toggle("is-failed", failed);
  target.classList.toggle("is-running", stateName === "running");
  target.classList.toggle("is-success", stateName === "success");
}

function setPublishMetaStatus(message, failed = false, stateName = "", recovery = "") {
  setPublishAiActionFeedback(message, failed, stateName);
  const target = $("publishMetaStatus");
  if (!target) return;
  target.textContent = message;
  target.classList.toggle("is-failed", failed);
  target.classList.toggle("is-running", stateName === "running");
  target.classList.toggle("is-success", stateName === "success");
  const recoveryBox = $("publishMetaRecoveryActions");
  if (recoveryBox) {
    recoveryBox.hidden = !failed || !recovery;
    recoveryBox.dataset.recovery = recovery || "";
  }
}

function setPublishAiBusy(loading, activeId = "", loadingText = "生成中...") {
  ["generatePublishMetaBtn", "generatePublishCoverBtn", "prepareAndSubmitDouyinBtn", "submitDouyinNowBtn"].forEach((id) => {
    const button = $(id);
    if (!button) return;
    if (!button.dataset.defaultText) button.dataset.defaultText = button.textContent || "";
    button.disabled = Boolean(loading);
    button.classList.toggle("is-loading", Boolean(loading && id === activeId));
    button.textContent = loading && id === activeId ? loadingText : button.dataset.defaultText;
  });
}

function pulsePublishMetaFields(ids = []) {
  ids.forEach((id) => {
    const node = $(id);
    const target = node?.closest(".field-card") || node;
    if (!target) return;
    target.classList.remove("publish-field-updated");
    window.setTimeout(() => target.classList.add("publish-field-updated"), 20);
    window.setTimeout(() => target.classList.remove("publish-field-updated"), 2200);
  });
}

function publishCoverPreviewUrl(path = "", explicitUrl = "") {
  if (explicitUrl && explicitUrl.startsWith("data:")) return explicitUrl;
  const value = String(path || "").trim();
  if (!value && !explicitUrl) return "";
  if (window.__AUTOFLOW_DEMO__?.getCoverPreviewUrl) {
    return window.__AUTOFLOW_DEMO__.getCoverPreviewUrl(value || explicitUrl);
  }
  return "";
}

function renderPublishCoverPreview(verticalPath = "", horizontalPath = "", explicitUrl = "") {
  const target = $("publishCoverPreview");
  if (!target) return;
  const verticalUrl = publishCoverPreviewUrl(verticalPath, explicitUrl && verticalPath ? explicitUrl : "");
  const horizontalUrl = publishCoverPreviewUrl(horizontalPath, explicitUrl && !verticalPath && horizontalPath ? explicitUrl : "");
  target.innerHTML = `
    <div class="publish-cover-preview-item is-horizontal ${horizontalUrl ? "has-image" : "is-empty"}">
        <strong>横封面 4:3</strong>
      <div class="publish-cover-frame">
        ${horizontalUrl ? `<img src="${escapeHtml(horizontalUrl)}" alt="抖音横封面预览" />` : `<span>未生成</span>`}
      </div>
      <small title="${escapeHtml(horizontalPath)}">${escapeHtml(horizontalPath ? compactPathLabel(horizontalPath) : "生成后显示横封面")}</small>
    </div>
    <div class="publish-cover-preview-item is-vertical ${verticalUrl ? "has-image" : "is-empty"}">
        <strong>竖封面 3:4</strong>
      <div class="publish-cover-frame">
        ${verticalUrl ? `<img src="${escapeHtml(verticalUrl)}" alt="抖音竖封面预览" />` : `<span>未生成</span>`}
      </div>
      <small title="${escapeHtml(verticalPath)}">${escapeHtml(verticalPath ? compactPathLabel(verticalPath) : "生成后显示竖封面")}</small>
    </div>
  `;
}

function publishCoverSlotLabel(slot = "") {
  return slot === "horizontal" ? "横封面 4:3" : "竖封面 3:4";
}

function setManualCoverUploadBusy(loading, activeInput = null) {
  document.querySelectorAll("[data-publish-cover-upload]").forEach((input) => {
    input.disabled = Boolean(loading);
    const label = input.closest("label");
    if (!label) return;
    if (!label.dataset.defaultText) label.dataset.defaultText = label.childNodes[0]?.textContent?.trim() || label.textContent.trim();
    label.classList.toggle("is-loading", Boolean(loading && input === activeInput));
    label.childNodes[0].textContent = loading && input === activeInput ? "上传中..." : `${label.dataset.defaultText} `;
  });
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("读取图片失败，请重新选择。"));
    reader.readAsDataURL(file);
  });
}

async function uploadManualPublishCover(input) {
  const slot = input?.dataset.publishCoverUpload || "";
  const file = input?.files?.[0];
  if (!file) return;
  const label = publishCoverSlotLabel(slot);
  const allowedTypes = ["image/png", "image/jpeg", "image/webp"];
  const allowedExtensions = [".png", ".jpg", ".jpeg", ".webp"];
  const lowerName = String(file.name || "").toLowerCase();
  const hasAllowedType = allowedTypes.includes(file.type);
  const hasAllowedExtension = allowedExtensions.some((suffix) => lowerName.endsWith(suffix));
  if (!hasAllowedType && !hasAllowedExtension) {
    setPublishMetaStatus("封面图片仅支持 png、jpg、jpeg、webp。", true);
    input.value = "";
    return;
  }
  if (file.size > 20 * 1024 * 1024) {
    setPublishMetaStatus("封面图片不能超过 20MB。", true);
    input.value = "";
    return;
  }
  try {
    setManualCoverUploadBusy(true, input);
    setPublishMetaStatus(`正在上传${label}...`, false, "running");
    const dataUrl = await readFileAsDataUrl(file);
    const response = await fetch("/api/publish/cover/upload", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        slot,
        fileName: file.name,
        dataUrl,
      }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.ok) throw new Error(data.error || `HTTP ${response.status}`);

    const meta = currentPublishMetaFromForm();
    const nextCover = {
      ...meta.cover,
      previewUrl: data.coverUrl || "",
    };
    if (slot === "horizontal") {
      nextCover.horizontalPath = data.coverPath || "";
    } else {
      nextCover.verticalPath = data.coverPath || "";
    }
    setPublishMetaForm({
      ...meta,
      coverRatio: slot === "horizontal" ? "4:3" : "3:4",
      cover: nextCover,
    });
    pulsePublishMetaFields([
      "publishCoverPreview",
      slot === "horizontal" ? "publishHorizontalCoverInput" : "publishVerticalCoverInput",
    ]);
    setPublishMetaStatus(`${label}已上传；发布时只会上传已填写路径的封面。`, false, "success");
    renderPublishReadiness();
  } catch (error) {
    setPublishMetaStatus(error.message || `${label}上传失败。`, true);
  } finally {
    setManualCoverUploadBusy(false);
    input.value = "";
  }
}

function publishDeclarationLabel(value = "none") {
  return {
    none: "无声明",
    ai_generated: "内容由AI生成",
    discomfort: "可能引人不适",
    fictional: "虚构演绎",
    dangerous: "危险行为",
  }[value] || "无声明";
}

function publishMetaSummary(meta = {}) {
  const normalized = normalizePublishMeta(meta);
  const visibilityLabel = normalized.visibility === "private" ? "仅自己" : normalized.visibility === "friends" ? "好友可见" : "公开";
  const declarationLabel = publishDeclarationLabel(normalized.originalDeclaration);
  const tags = splitPublishTags([
    ...normalized.commonTags,
    ...normalized.platformTags.douyin,
    ...normalized.platformTags.xhs,
    ...normalized.platformTags.wxsph,
  ]).slice(0, 8);
  return [
    normalized.contentCategory ? `分类：${normalized.contentCategory}` : "",
    tags.length ? `标签：${tags.join(" ")}` : "",
    `权限：${visibilityLabel}`,
    `声明：${declarationLabel}`,
    `封面：${normalized.coverRatio || "3:4"}`,
  ].filter(Boolean).join("；");
}

function renderPublishTemplateOptions() {
  const select = $("publishTemplateSelect");
  if (!select) return;
  const templates = Array.isArray(state.publish.presets.templates) ? state.publish.presets.templates : [];
  const current = select.value || "";
  select.innerHTML = `<option value="">套用模板</option>${templates
    .map((item) => `<option value="${escapeHtml(item.id)}">${escapeHtml(item.name || item.id)}</option>`)
    .join("")}`;
  if (templates.some((item) => item.id === current)) select.value = current;
}

async function loadPublishPresets() {
  try {
    const response = await fetch("/api/publish/presets", { cache: "no-store" });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.ok) throw new Error(data.error || `HTTP ${response.status}`);
    state.publish.presets = data.presets || state.publish.presets;
    renderPublishTemplateOptions();
  } catch (error) {
    setPublishMetaStatus(error.message || "发布模板读取失败。", true);
  }
}

async function savePublishPresetsToServer(presets = state.publish.presets) {
  const response = await fetch("/api/publish/presets", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ presets }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.ok) throw new Error(data.error || `HTTP ${response.status}`);
  state.publish.presets = data.presets || presets;
  renderPublishTemplateOptions();
  return state.publish.presets;
}

function applySelectedPublishTemplate() {
  const templateId = $("publishTemplateSelect")?.value || "";
  if (!templateId) return;
  const template = (state.publish.presets.templates || []).find((item) => item.id === templateId);
  if (!template) {
    setPublishMetaStatus("没有找到这个发布模板。", true);
    return;
  }
  setPublishMetaForm({ ...(template.meta || {}), templateId });
  setPublishMetaStatus(`已套用模板：${template.name || templateId}`);
}

async function saveCurrentPublishTemplate() {
  const name = window.prompt("请输入模板名称。", "发布模板");
  if (name === null) return;
  const templateName = String(name || "").trim();
  if (!templateName) {
    setPublishMetaStatus("模板名称不能为空。", true);
    return;
  }
  const template = {
    id: `tpl_${Date.now()}`,
    name: templateName,
    meta: currentPublishMetaFromForm(),
    updatedAt: Date.now(),
  };
  const presets = {
    ...state.publish.presets,
    templates: [template, ...(state.publish.presets.templates || [])].slice(0, 100),
  };
  try {
    await savePublishPresetsToServer(presets);
    if ($("publishTemplateSelect")) $("publishTemplateSelect").value = template.id;
    setPublishMetaStatus(`已保存模板：${templateName}`);
  } catch (error) {
    setPublishMetaStatus(error.message || "模板保存失败。", true);
  }
}

async function managePublishTemplates() {
  const templates = state.publish.presets.templates || [];
  if (!templates.length) {
    window.alert("当前还没有保存模板。");
    return;
  }
  const text = templates.map((item, index) => `${index + 1}. ${item.name || item.id}`).join("\n");
  const rawIndex = window.prompt(`输入要删除的模板序号，留空则不删除：\n\n${text}`, "");
  if (rawIndex === null || !String(rawIndex).trim()) return;
  const index = Number(rawIndex) - 1;
  if (!Number.isInteger(index) || index < 0 || index >= templates.length) {
    setPublishMetaStatus("模板序号不正确。", true);
    return;
  }
  const removed = templates[index];
  const presets = {
    ...state.publish.presets,
    templates: templates.filter((_, itemIndex) => itemIndex !== index),
  };
  try {
    await savePublishPresetsToServer(presets);
    setPublishMetaStatus(`已删除模板：${removed.name || removed.id}`);
  } catch (error) {
    setPublishMetaStatus(error.message || "模板删除失败。", true);
  }
}

function publishMetadataSourceContent(fallbackContent = "") {
  return String(fallbackContent || "").trim();
}

async function generatePublishMetadata(options = {}) {
  const source = activePublishSource({ preferLocal: true });
  const fallback = source.fallback || {};
  const payload = {
    title: fallback.title,
    content: publishMetadataSourceContent(fallback.content),
    keepDescriptionEmpty: true,
    videoPath: fallback.videoPath,
    coverRatio: $("publishCoverRatioSelect")?.value || "3:4",
  };
  if (!payload.title && !payload.content && !payload.videoPath) {
    setPublishMetaStatus("请先选择一条已生成视频，或填写本地视频标题和描述。", true);
    return false;
  }
  state.publish.metadataLoading = true;
  if (!options.skipBusy) setPublishAiBusy(true, "generatePublishMetaBtn", "正在生成资料...");
  setPublishMetaStatus("正在调用 AI 生成标题、标签和封面提示词；作品简介会保持为空...", false, "running");
  try {
    const response = await fetch("/api/publish/metadata/ai", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.ok) throw new Error(data.error || `HTTP ${response.status}`);
    setPublishMetaForm(data.publishMeta || {}, fallback);
    pulsePublishMetaFields([
      "publishMetaTitleInput",
      "publishMetaDescriptionInput",
      "publishDouyinTagsInput",
      "publishContentCategoryInput",
      "publishCommonTagsInput",
    ]);
    setPublishMetaStatus("发布资料已生成，可以继续手动调整。", false, "success");
    renderPublishReadiness();
    return true;
  } catch (error) {
    setPublishMetaStatus(error.message || "发布资料生成失败。", true, "", "meta");
    return false;
  } finally {
    state.publish.metadataLoading = false;
    if (!options.skipBusy) setPublishAiBusy(false);
  }
}

async function generatePublishCover(options = {}) {
  const source = activePublishSource({ preferLocal: true });
  const fallback = source.fallback || {};
  const meta = currentPublishMetaFromForm(fallback);
  if (!meta.title && !meta.description && !meta.coverPrompt) {
    setPublishMetaStatus("请先填写标题、作品简介或封面提示词。", true);
    return false;
  }
  if (!options.skipBusy) setPublishAiBusy(true, "generatePublishCoverBtn", "正在生成封面...");
  setPublishMetaStatus("正在生成抖音横封面 4:3 和竖封面 3:4...", false, "running");
  try {
    const requestCover = async (ratio) => {
      const response = await fetch("/api/publish/cover/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          publishMeta: { ...meta, coverRatio: ratio },
          title: meta.title,
          description: meta.description,
          sourceContent: fallback.content,
          coverPrompt: meta.coverPrompt,
          coverRatio: ratio,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.ok) throw new Error(data.error || `HTTP ${response.status}`);
      return data;
    };
    const horizontal = await requestCover("4:3");
    setPublishMetaStatus("横封面 4:3 已生成，正在生成竖封面 3:4...", false, "running");
    const vertical = await requestCover("3:4");
    setPublishMetaForm({
      ...meta,
      cover: {
        ...meta.cover,
        horizontalPath: horizontal.coverPath || meta.cover.horizontalPath,
        verticalPath: vertical.coverPath || meta.cover.verticalPath,
        previewUrl: vertical.coverUrl || "",
      },
      coverRatio: "3:4",
    });
    pulsePublishMetaFields(["publishCoverPreview", "publishVerticalCoverInput", "publishHorizontalCoverInput"]);
    setPublishMetaStatus(`封面已生成：横封面 ${horizontal.coverPath || ""}；竖封面 ${vertical.coverPath || ""}`, false, "success");
    renderPublishReadiness();
    return true;
  } catch (error) {
    setPublishMetaStatus(error.message || "封面生成失败。", true, "", "cover");
    return false;
  } finally {
    if (!options.skipBusy) setPublishAiBusy(false);
  }
}

function publishModeLabel(mode) {
  return mode === "direct" ? "直接发布" : mode === "schedule" ? "定时发布" : "保存草稿";
}

function resolvePublishScript(options = {}) {
  const explicitId = String(options.scriptId || state.publish.selectedScriptId || "").trim();
  if (explicitId) {
    const script = state.scripts.find((item) => item.id === explicitId);
    if (!script) return { error: "没有找到要发布的视频任务，请刷新页面后重试。" };
    if (!publishVideoPathForScript(script)) return { error: "这条任务还没有可发布的视频文件。" };
    return { script };
  }
  const candidates = publishableScripts();
  if (!candidates.length) {
    return { error: "还没有可发布的视频文件。请先完成视频生成，并等任务结果里出现视频路径。" };
  }
  if (candidates.length === 1) {
    return { script: candidates[0] };
  }
  return { error: "有多条可发布视频，请先在任务结果里点击某一条的“加入发布队列”。" };
}

function unavailablePublishTargets(targets) {
  return normalizePublishTargets(targets).filter((target) => {
    const account = publishAccountByTarget(target);
    return !account || account.enabled === false || !account.ready;
  });
}

function buildPublishConfirmMessage({ script, videoPath, targets, mode, scheduledAt, publishMeta }) {
  const metaSummary = publishMetaSummary(publishMeta);
  return [
    "确认提交发布任务吗？",
    `视频：${script.title || "未命名视频"}`,
    `路径：${videoPath}`,
    `账号：${selectedPublishTargetLabels(targets)}`,
    `方式：${publishModeLabel(mode)}`,
    mode === "schedule" ? `时间：${scheduledAt}` : "",
    metaSummary ? `资料：${metaSummary}` : "",
    "",
    "确认后会启动本地浏览器发布流程。",
  ].filter((line) => line !== "").join("\n");
}

function buildPublishPayload(script, options = {}) {
  const videoPath = publishVideoPathForScript(script);
  const mode = String(options.mode || publishModeValue() || "draft").trim();
  const scheduledAt = String(options.scheduledAt ?? $("publishTimeInput").value ?? "").trim();
  const targets = normalizePublishTargets(options.targets || scriptPublishTargets(script.id));
  const platforms = publishPlatformsFromTargets(targets);
  const publishMeta = normalizePublishMeta(
    options.publishMeta || currentPublishMetaFromForm(publishMetaFallbackFromResolved(script, videoPath)),
    publishMetaFallbackFromResolved(script, videoPath),
  );
  return {
    scriptId: script.id,
    targets,
    platforms,
    mode,
    scheduledAt,
    videoPath,
    title: publishMeta.title || script.title,
    content: publishMeta.description,
    publishMeta,
    source: {
      scriptId: script.id,
      videoType: script.videoType || state.activeVideoType,
      projectName: currentResultProjectName(),
    },
    dryRun: false,
  };
}

function localPublishFieldValue(id) {
  return String($(id)?.value || "").trim();
}

function localPublishDraftValues() {
  const videoPath = localPublishFieldValue("localPublishVideoPathInput");
  return {
    videoPath,
    title: localPublishFieldValue("localPublishTitleInput"),
    content: localPublishFieldValue("localPublishContentInput"),
  };
}

function localPublishTitleFromPath(path) {
  const fileName = String(path || "").split(/[\\/]/).filter(Boolean).pop() || "";
  return fileName.replace(/\.[^.]+$/, "").trim();
}

function localPublishPathHasVideoExtension(path) {
  return [".mp4", ".mov", ".avi", ".mkv"].some((suffix) => String(path || "").trim().toLowerCase().endsWith(suffix));
}

function localPublishScriptId() {
  return `local_${Date.now()}_${Math.random().toString(16).slice(2, 8)}`;
}

function setLocalPublishStatus(message, failed = false) {
  const target = $("localPublishStatus");
  if (!target) return;
  target.textContent = message;
  target.classList.toggle("is-failed", failed);
}

function buildLocalPublishPayload() {
  const draft = localPublishDraftValues();
  const scriptId = localPublishScriptId();
  const mode = publishModeValue();
  const scheduledAt = String($("publishTimeInput")?.value || "").trim();
  const targets = normalizePublishTargets(selectedPublishTargets());
  const platforms = publishPlatformsFromTargets(targets);
  const publishMeta = currentPublishMetaFromForm({
    title: draft.title,
    content: draft.content,
    videoPath: draft.videoPath,
  });
  return {
    scriptId,
    targets,
    platforms,
    mode,
    scheduledAt,
    videoPath: draft.videoPath,
    title: publishMeta.title || draft.title,
    content: publishMeta.description,
    publishMeta,
    source: {
      scriptId,
      videoType: "本地视频",
      projectName: "本地视频发布",
      sourceType: "local_video",
    },
    dryRun: false,
  };
}

function validateLocalPublishPayload(payload) {
  const validation = validatePublishPayload(payload);
  if (validation) return validation;
  if (!localPublishPathHasVideoExtension(payload.videoPath)) return "请选择 mp4、mov、avi 或 mkv 视频文件。";
  return "";
}

async function selectLocalPublishVideo() {
  const button = $("localPublishSelectVideoBtn");
  const input = $("localPublishVideoPathInput");
  const titleInput = $("localPublishTitleInput");
  const originalText = button?.textContent || "选择本地视频";
  try {
    if (button) {
      button.disabled = true;
      button.textContent = "选择中...";
    }
    const response = await fetch("/api/local-path/select", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        path: input?.value || state.publish.localVideo.lastSelectedPath || "",
        kind: "file",
        category: "video",
      }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.ok) throw new Error(data.error || `HTTP ${response.status}`);
    if (data.cancelled || !data.path) {
      setLocalPublishStatus("已取消选择。");
      return;
    }
    if (input) input.value = data.path;
    state.publish.localVideo.lastSelectedPath = data.path;
    if (titleInput && !String(titleInput.value || "").trim()) {
      titleInput.value = localPublishTitleFromPath(data.path);
    }
    setLocalPublishStatus(`已选择视频：${data.path}`);
    renderPublishSelectionPreview();
  } catch (error) {
    setLocalPublishStatus(error.message || "选择本地视频失败。", true);
  } finally {
    if (button) {
      button.disabled = false;
      button.textContent = originalText;
    }
  }
}

function addLocalPublishQueueItem() {
  const payload = buildLocalPublishPayload();
  const validation = validateLocalPublishPayload(payload);
  if (validation) {
    setLocalPublishStatus(validation, true);
    setPublishStatus(validation, true);
    return;
  }
  const exists = state.publish.queue.some((item) => item.videoPath === payload.videoPath && ["queued", "running"].includes(item.status));
  if (exists) {
    const message = "这个本地视频已经在发布队列中。";
    setLocalPublishStatus(message, true);
    setPublishStatus(message, true);
    return;
  }
  state.publish.queue.push({
    id: `pq_${Date.now()}_${Math.random().toString(16).slice(2, 8)}`,
    scriptId: payload.scriptId,
    title: payload.title,
    videoPath: payload.videoPath,
    targets: payload.targets,
    platforms: payload.platforms,
    mode: payload.mode,
    scheduledAt: payload.scheduledAt,
    content: payload.content,
    publishMeta: payload.publishMeta,
    source: payload.source,
    status: "queued",
    jobId: "",
    runDir: "",
    error: "",
    createdAt: Date.now(),
  });
  const message = `已加入发布队列：${payload.title || payload.videoPath}`;
  setLocalPublishStatus(message);
  setPublishStatus(message);
  renderPublishQueue();
  savePublishQueue();
}

async function submitLocalPublishJob() {
  const payload = buildLocalPublishPayload();
  const validation = validateLocalPublishPayload(payload);
  if (validation) {
    setLocalPublishStatus(validation, true);
    setPublishStatus(validation, true);
    return;
  }
  const confirmed = window.confirm(buildPublishConfirmMessage({
    script: { title: payload.title },
    videoPath: payload.videoPath,
    targets: payload.targets,
    mode: payload.mode,
    scheduledAt: payload.scheduledAt,
    publishMeta: payload.publishMeta,
  }));
  if (!confirmed) return;
  try {
    setLocalPublishStatus(`正在提交发布任务：${payload.title || payload.videoPath}`);
    setPublishStatus(`正在提交发布任务：${payload.title || payload.videoPath}`);
    const data = await submitPublishPayload(payload);
    state.publish.jobId = data.id || "";
    setLocalPublishStatus(`发布任务已提交：${state.publish.jobId}`);
    setPublishStatus(`发布任务已提交：${state.publish.jobId}；视频：${payload.title || payload.videoPath}`);
    logEvent("本地视频发布任务已提交", `视频：${payload.videoPath}；账号：${selectedPublishTargetLabels(payload.targets)}；任务目录：${data.runDir || "本地发布目录"}`);
  } catch (error) {
    const message = error.message || "本地视频发布任务提交失败。";
    setLocalPublishStatus(message, true);
    setPublishStatus(message, true);
    logEvent("本地视频发布任务失败", message);
  }
}

function publishPayloadAllowsEmptyDouyinDescription(payload = {}) {
  const targets = normalizePublishTargets(payload.targets || payload.platforms || []);
  const meta = payload.publishMeta && typeof payload.publishMeta === "object" ? payload.publishMeta : {};
  return targets.length === 1
    && targets[0].platform === "douyin"
    && Object.prototype.hasOwnProperty.call(meta, "description")
    && !String(meta.description || "").trim();
}

function validatePublishPayload(payload) {
  if (!payload.videoPath) return "缺少视频文件路径。";
  if (!payload.title) return "缺少发布标题。";
  const targets = normalizePublishTargets(payload.targets || payload.platforms || []);
  if (!payload.content && !publishPayloadAllowsEmptyDouyinDescription(payload)) return "缺少发布正文。";
  const platforms = publishPlatformsFromTargets(targets);
  if (!targets.length) return "请至少选择一个发布账号。";
  if (payload.mode === "schedule" && !payload.scheduledAt) return "选择定时发布时，必须先填写发布时间。";
  const unsupported = unsupportedPublishPlatforms(platforms, payload.mode);
  if (unsupported.length) return `${selectedPublishPlatformLabels(unsupported)} 当前不支持“${publishModeLabel(payload.mode)}”，请改为保存草稿或取消这些平台。`;
  const unavailable = unavailablePublishTargets(targets);
  if (unavailable.length) return `以下账号尚未授权或已停用，不能发布：${selectedPublishTargetLabels(unavailable)}`;
  return "";
}

async function submitPublishPayload(payload, options = {}) {
  const validation = validatePublishPayload(payload);
  if (validation) throw new Error(validation);
  const response = await fetch("/api/publish/jobs", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.ok) throw new Error(data.error || `HTTP ${response.status}`);
  if (options.trackActive !== false) {
    state.publish.jobId = data.id || "";
    state.publish.activeScriptId = payload.scriptId || "";
    startPublishPolling();
  }
  await loadPublishJobs();
  return data;
}

function publishStepIndex() {
  return steps.findIndex((step) => step.id === "publish");
}

function setPublishTargetCheckboxes(targets = []) {
  const selected = new Set(normalizePublishTargets(targets).map((target) => publishAccountKey(target.platform, target.accountId)));
  document.querySelectorAll("[data-publish-target]").forEach((input) => {
    const key = publishAccountKey(input.dataset.platform, input.dataset.accountId);
    input.checked = !input.disabled && selected.has(key);
  });
  renderPublishAccountSummary(publishAccountsForDisplay());
  renderPublishCapabilityHint();
  renderPublishSelectionPreview();
  renderResults();
}

function openPublishMetaConfigArea() {
  const localPanel = $("localPublishPanel");
  if (localPanel) localPanel.open = false;
  window.setTimeout(() => {
    const panel = $("publishSelectedVideoCard") || document.querySelector(".publish-meta-panel") || $("publishMetaTitleInput");
    panel?.scrollIntoView({ block: "start", behavior: "smooth" });
    panel?.classList?.add("publish-focus-ring");
    window.setTimeout(() => panel?.classList?.remove("publish-focus-ring"), 2400);
  }, 80);
}

function openPublishSetupForPayload(payload, options = {}) {
  const videoPath = String(payload?.videoPath || "").trim();
  if (!videoPath) {
    setPublishStatus("没有读取到视频文件路径，暂时不能进入发布设置。", true);
    return false;
  }
  const fallback = {
    title: String(payload.title || "").trim(),
    content: String(payload.content || "").trim(),
    videoPath,
  };
  const publishIndex = publishStepIndex();
  if (publishIndex >= 0) {
    setConfigPanel(false);
    state.systemViewActive = false;
    state.analyticsViewActive = false;
    state.stepIndex = publishIndex;
    saveUiState();
    renderAll();
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }
  state.publish.selectedScriptId = "";
  state.publish.activeScriptId = String(payload.scriptId || "");
  state.publish.activePayload = {
    ...payload,
    title: fallback.title,
    content: fallback.content,
    videoPath,
  };
  if ($("localPublishVideoPathInput")) $("localPublishVideoPathInput").value = videoPath;
  if ($("localPublishTitleInput")) $("localPublishTitleInput").value = fallback.title;
  if ($("localPublishContentInput")) $("localPublishContentInput").value = fallback.content;
  setPublishMetaForm(payload.publishMeta || {}, fallback);
  setPublishTargetCheckboxes(payload.targets || payload.platforms || []);
  const title = fallback.title || videoPath;
  const message = `${options.label || "已选择视频"}：${title}。下一步可生成抖音标题、简介、标签和双封面。`;
  setLocalPublishStatus(message);
  setPublishStatus(message);
  setPublishMetaStatus("视频和文案已带入发布设置，可点 AI 生成抖音发布资料或 AI 生成并执行抖音。", false, "success");
  openPublishMetaConfigArea();
  return true;
}

function openPublishSetupForScript(scriptId) {
  const resolved = resolvePublishScript({ scriptId });
  if (resolved.error) {
    setPublishStatus(resolved.error, true);
    return false;
  }
  const script = resolved.script;
  const videoPath = publishVideoPathForScript(script);
  const fallback = publishMetaFallbackFromResolved(script, videoPath);
  return openPublishSetupForPayload({
    scriptId: script.id,
    videoPath,
    title: fallback.title,
    content: fallback.content,
    targets: scriptPublishTargets(script.id),
    platforms: publishPlatformsFromTargets(scriptPublishTargets(script.id)),
    publishMeta: normalizePublishMeta({
      visibility: $("publishVisibilitySelect")?.value || "public",
      allowSave: $("publishAllowSaveSelect")?.value === "1",
      originalDeclaration: $("publishOriginalDeclarationSelect")?.value || "ai_generated",
      coverRatio: "3:4",
    }, fallback),
    source: {
      scriptId: script.id,
      videoType: script.videoType || state.activeVideoType,
      projectName: currentResultProjectName(),
    },
  }, { label: "已选择已生成视频" });
}

async function submitPublishJob(options = {}) {
  const skipConfirm = Boolean(options.skipConfirm);
  const resolved = resolvePublishScript(options);
  if (resolved.error) {
    setPublishStatus(resolved.error, true);
    return;
  }
  const script = resolved.script;
  const payload = buildPublishPayload(script, options);
  const validation = validatePublishPayload(payload);
  if (validation) {
    setPublishStatus(validation, true);
    return;
  }
  if (!skipConfirm) {
    const confirmed = window.confirm(buildPublishConfirmMessage({
      script,
      videoPath: payload.videoPath,
      targets: payload.targets,
      mode: payload.mode,
      scheduledAt: payload.scheduledAt,
      publishMeta: payload.publishMeta,
    }));
    if (!confirmed) return;
  }
  try {
    state.publish.selectedScriptId = script.id;
    state.publish.activeScriptId = script.id;
    setPublishStatus(`正在提交发布任务：${script.title || payload.videoPath}`);
    const data = await submitPublishPayload(payload);
    state.publish.jobId = data.id || "";
    state.publish.autoSubmitted = true;
    setPublishStatus(`发布任务已提交：${state.publish.jobId}；视频：${script.title || payload.videoPath}`);
    logEvent("发布任务已提交", `视频：${payload.videoPath}；账号：${selectedPublishTargetLabels(payload.targets)}；任务目录：${data.runDir || "本地发布目录"}`);
  } catch (error) {
    setPublishStatus(error.message || "发布任务提交失败。", true);
    logEvent("发布任务失败", error.message || "请检查账号授权和视频路径。");
  }
}

function publishReadinessError() {
  const stateInfo = publishReadinessState();
  const missing = stateInfo.checks.filter((item) => !item.ok);
  return missing.length ? `还不能执行：${missing.map((item) => `${item.label}未准备好`).join("、")}。` : "";
}

async function prepareAndSubmitDouyinJob() {
  const initial = publishReadinessState();
  const videoCheck = initial.checks.find((item) => item.key === "video");
  const accountCheck = initial.checks.find((item) => item.key === "account");
  if (!videoCheck?.ok || !accountCheck?.ok) {
    const message = [videoCheck, accountCheck].filter((item) => item && !item.ok).map((item) => `${item.label}：${item.detail}`).join("；");
    setPublishMetaStatus(message || "请先准备视频和抖音账号。", true);
    setPublishStatus(message || "请先准备视频和抖音账号。", true);
    return;
  }
  setPublishAiBusy(true, "prepareAndSubmitDouyinBtn", "准备中...");
  try {
    setPublishMetaStatus("正在自动准备：先生成发布资料...", false, "running");
    const metaOk = await generatePublishMetadata({ skipBusy: true });
    if (!metaOk) return;
    setPublishMetaStatus("发布资料已生成，继续生成双封面...", false, "running");
    const coverOk = await generatePublishCover({ skipBusy: true });
    if (!coverOk) return;
    const readinessError = publishReadinessError();
    if (readinessError) {
      setPublishMetaStatus(readinessError, true);
      setPublishStatus(readinessError, true);
      return;
    }
    setPublishMetaStatus("AI 已准备完成，请确认弹窗后执行抖音发布。", false, "success");
    await submitSelectedDouyinJob();
  } finally {
    setPublishAiBusy(false);
    renderPublishReadiness();
  }
}

async function submitSelectedDouyinJob() {
  if (localPublishDraftHasInput()) {
    const payload = buildLocalPublishPayload();
    const platforms = publishPlatformsFromTargets(payload.targets);
    if (platforms.length !== 1 || platforms[0] !== "douyin") {
      setPublishStatus("一键执行抖音时，只能选择一个已授权的抖音账号。", true);
      return;
    }
    const validation = validateLocalPublishPayload(payload);
    if (validation) {
      setLocalPublishStatus(validation, true);
      setPublishStatus(validation, true);
      return;
    }
    const confirmed = window.confirm(buildPublishConfirmMessage({
      script: { title: payload.title || "本地视频" },
      videoPath: payload.videoPath,
      targets: payload.targets,
      mode: payload.mode,
      scheduledAt: payload.scheduledAt,
      publishMeta: payload.publishMeta,
    }));
    if (!confirmed) return;
    try {
      state.publish.activeScriptId = payload.scriptId;
      setLocalPublishStatus(`正在一键执行抖音：${payload.title || payload.videoPath}`);
      setPublishStatus(`正在一键执行抖音：${payload.title || payload.videoPath}`);
      const data = await submitPublishPayload(payload);
      state.publish.jobId = data.id || "";
      setLocalPublishStatus(`抖音发布任务已提交：${state.publish.jobId}`);
      setPublishStatus(`抖音发布任务已提交：${state.publish.jobId}`);
      logEvent("本地视频抖音一键执行已提交", `视频：${payload.videoPath}；账号：${selectedPublishTargetLabels(payload.targets)}；任务目录：${data.runDir || "本地发布目录"}`);
    } catch (error) {
      const message = error.message || "本地视频抖音一键执行失败。";
      setLocalPublishStatus(message, true);
      setPublishStatus(message, true);
      logEvent("本地视频抖音一键执行失败", message);
    }
    return;
  }
  const resolved = resolvePublishScript();
  if (resolved.error) {
    setPublishStatus(resolved.error, true);
    return;
  }
  const payload = buildPublishPayload(resolved.script);
  const platforms = publishPlatformsFromTargets(payload.targets);
  if (platforms.length !== 1 || platforms[0] !== "douyin") {
    setPublishStatus("一键执行抖音时，只能选择已授权的抖音账号。", true);
    return;
  }
  const validation = validatePublishPayload(payload);
  if (validation) {
    setPublishStatus(validation, true);
    return;
  }
  const confirmed = window.confirm(buildPublishConfirmMessage({
    script: resolved.script,
    videoPath: payload.videoPath,
    targets: payload.targets,
    mode: payload.mode,
    scheduledAt: payload.scheduledAt,
    publishMeta: payload.publishMeta,
  }));
  if (!confirmed) return;
  try {
    state.publish.selectedScriptId = resolved.script.id;
    state.publish.activeScriptId = resolved.script.id;
    setPublishStatus(`正在一键执行抖音：${payload.title || payload.videoPath}`);
    const data = await submitPublishPayload(payload);
    state.publish.jobId = data.id || "";
    setPublishStatus(`抖音发布任务已提交：${state.publish.jobId}`);
    logEvent("抖音一键执行已提交", `视频：${payload.videoPath}；账号：${selectedPublishTargetLabels(payload.targets)}；任务目录：${data.runDir || "本地发布目录"}`);
  } catch (error) {
    setPublishStatus(error.message || "抖音一键执行失败。", true);
    logEvent("抖音一键执行失败", error.message || "请检查账号授权和视频路径。");
  }
}

function maybeAutoSubmitPublish() {
  if ($("autoPublishSelect")?.value !== "on") return;
  if (state.publish.autoSubmitted) return;
  const readyTargets = selectedPublishTargets().filter((target) => {
    const account = publishAccountByTarget(target);
    return account?.ready && account.enabled !== false;
  });
  if (!readyTargets.length) {
    setPublishStatus("自动发布已开启，但所选账号还没有授权。", true);
    return;
  }
  const candidates = publishableScripts();
  if (candidates.length !== 1) {
    setPublishStatus("自动发布已开启，但当前不是唯一可发布视频。请手动点击某条视频的“加入发布队列”。", true);
    return;
  }
  logEvent("自动发布触发", `视频已完成，正在加入发布队列：${candidates[0].title || publishVideoPathForScript(candidates[0])}`);
  addPublishQueueItem(candidates[0].id);
  state.publish.autoSubmitted = true;
}

function setPublishStatus(message, failed = false) {
  const target = $("publishStatus");
  if (!target) return;
  target.textContent = message;
  target.classList.toggle("is-failed", failed);
}

function startPublishPolling() {
  if (state.publish.pollTimer) window.clearInterval(state.publish.pollTimer);
  pollPublishJob();
  state.publish.pollTimer = window.setInterval(pollPublishJob, 5000);
}

async function pollPublishJob() {
  if (!state.publish.jobId) return;
  try {
    const response = await fetch(`/api/publish/jobs/${encodeURIComponent(state.publish.jobId)}`, { cache: "no-store" });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.ok) throw new Error(data.error || `HTTP ${response.status}`);
    const status = data.status || "running";
    setPublishStatus(`发布任务状态：${status}`);
    if (["completed", "failed"].includes(status)) {
      window.clearInterval(state.publish.pollTimer);
      state.publish.pollTimer = null;
      if (status === "completed") {
        state.scripts.forEach((script) => {
          if (script.id === state.publish.activeScriptId) script.published = true;
        });
        logEvent("发布任务完成", data.runDir || state.publish.jobId);
      } else {
        logEvent("发布任务失败", data.result?.problems?.join("；") || "请查看发布任务结果。");
      }
      renderAll();
    }
  } catch (error) {
    setPublishStatus(error.message || "发布状态查询失败。", true);
  }
}

function publishQueueStatusLabel(status) {
  return {
    queued: "待发布",
    running: "发布中",
    completed: "已完成",
    failed: "失败",
  }[status] || status || "待发布";
}

function publishHistoryStatusLabel(status) {
  return {
    starting: "启动中",
    started: "已启动",
    running: "发布中",
    completed: "已完成",
    failed: "失败",
    validated: "已校验",
  }[status] || status || "--";
}

function publishHistoryStatusClass(status) {
  if (status === "completed" || status === "validated") return "done";
  if (status === "failed") return "failed";
  if (["starting", "started", "running"].includes(status)) return "running";
  return "waiting";
}

function publishHistoryFilterStatus(status) {
  if (status === "completed" || status === "validated") return "completed";
  if (status === "failed") return "failed";
  return "running";
}

function publishJobTimestamp(job = {}) {
  const manifest = job.manifest || {};
  const result = job.result || {};
  return Number(job.startedAt || result.startedAt || manifest.startedAt || manifest.createdAt || 0);
}

function formatPublishJobTime(timestamp) {
  if (!timestamp) return "--";
  const date = new Date(Number(timestamp));
  if (Number.isNaN(date.getTime())) return "--";
  const pad = (value) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function isTodayTimestamp(timestamp) {
  if (!timestamp) return false;
  const date = new Date(Number(timestamp));
  if (Number.isNaN(date.getTime())) return false;
  const now = new Date();
  return date.getFullYear() === now.getFullYear()
    && date.getMonth() === now.getMonth()
    && date.getDate() === now.getDate();
}

function publishJobProblem(job = {}) {
  const result = job.result || {};
  const manifest = job.manifest || {};
  const problems = Array.isArray(result.problems) ? result.problems : [];
  const candidates = [
    ...problems,
    result.error,
    result.message,
    job.error,
    job.message,
    manifest.error,
    manifest.message,
  ].map(cleanFailureText).filter(Boolean);
  if (candidates.length) return candidates[0];
  const status = job.status || result.status || manifest.status || "";
  if (status === "failed" && result.returnCode !== undefined) {
    return `发布脚本退出码 ${result.returnCode}，请查看错误日志。`;
  }
  return "";
}

function publishJobFailureInfo(job = {}, problem = "") {
  const text = cleanFailureText(problem || publishJobProblem(job));
  if (!text) return null;
  return {
    category: failureCategoryLabel(text),
    reason: text,
    advice: failureAdvice(text),
  };
}

function publishJobMatchesFilters(job = {}) {
  const manifest = job.manifest || {};
  const result = job.result || {};
  const status = job.status || result.status || manifest.status || "";
  const filter = state.publish.historyFilter || "all";
  if (filter !== "all" && publishHistoryFilterStatus(status) !== filter) return false;
  if (state.publish.historyTodayOnly && !isTodayTimestamp(publishJobTimestamp(job))) return false;
  return true;
}

function addPublishQueueItem(scriptId) {
  const resolved = resolvePublishScript({ scriptId });
  if (resolved.error) {
    setPublishStatus(resolved.error, true);
    return;
  }
  const script = resolved.script;
  const payload = buildPublishPayload(script);
  const validation = validatePublishPayload(payload);
  if (validation) {
    setPublishStatus(validation, true);
    return;
  }
  const exists = state.publish.queue.some((item) => item.scriptId === script.id && ["queued", "running"].includes(item.status));
  if (exists) {
    setPublishStatus("这条视频已经在发布队列中。", true);
    return;
  }
  state.publish.queue.push({
    id: `pq_${Date.now()}_${Math.random().toString(16).slice(2, 8)}`,
    scriptId: script.id,
    title: payload.title || script.title || "未命名视频",
    videoPath: payload.videoPath,
    targets: payload.targets,
    platforms: payload.platforms,
    mode: payload.mode,
    scheduledAt: payload.scheduledAt,
    content: payload.content,
    publishMeta: payload.publishMeta,
    source: payload.source,
    status: "queued",
    jobId: "",
    runDir: "",
    error: "",
    createdAt: Date.now(),
  });
  setPublishStatus(`已加入发布队列：${script.title || payload.videoPath}`);
  renderPublishQueue();
  savePublishQueue();
}

function addPublishPayloadToQueue(payload, options = {}) {
  const validation = validatePublishPayload(payload);
  if (validation) {
    setPublishStatus(validation, true);
    return false;
  }
  const exists = state.publish.queue.some((item) => item.videoPath === payload.videoPath && ["queued", "running"].includes(item.status));
  if (exists) {
    setPublishStatus(options.existsMessage || "这条视频已经在发布队列中。", true);
    return false;
  }
  state.publish.queue.push({
    id: `pq_${Date.now()}_${Math.random().toString(16).slice(2, 8)}`,
    scriptId: payload.scriptId,
    title: payload.title || payload.videoPath || "未命名视频",
    videoPath: payload.videoPath,
    targets: payload.targets,
    platforms: payload.platforms,
    mode: payload.mode,
    scheduledAt: payload.scheduledAt,
    content: payload.content,
    publishMeta: payload.publishMeta,
    source: payload.source,
    status: "queued",
    jobId: "",
    runDir: "",
    error: "",
    createdAt: Date.now(),
  });
  setPublishStatus(`已加入发布队列：${payload.title || payload.videoPath}`);
  renderPublishQueue();
  savePublishQueue();
  return true;
}

function addSelectedPublishQueueItem() {
  if (localPublishDraftHasInput()) {
    addLocalPublishQueueItem();
    return;
  }
  const resolved = resolvePublishScript();
  if (resolved.error) {
    setPublishStatus(resolved.error, true);
    return;
  }
  addPublishQueueItem(resolved.script.id);
}

function removePublishQueueItem(queueId) {
  const item = state.publish.queue.find((entry) => entry.id === queueId);
  if (item?.status === "running") {
    setPublishStatus("发布中的队列项不能移除。", true);
    return;
  }
  state.publish.queue = state.publish.queue.filter((entry) => entry.id !== queueId);
  renderPublishQueue();
  savePublishQueue();
}

function retryPublishQueueItem(queueId) {
  const item = state.publish.queue.find((entry) => entry.id === queueId);
  if (!item) return;
  item.status = "queued";
  item.error = "";
  item.jobId = "";
  item.runDir = "";
  renderPublishQueue();
  savePublishQueue();
}

function clearPublishQueue() {
  if (state.publish.queueRunning) {
    setPublishStatus("发布队列运行中，不能清空。", true);
    return;
  }
  if (!state.publish.queue.length) return;
  const confirmed = window.confirm("确认清空发布队列吗？不会删除已经生成的视频，也不会删除历史发布记录。");
  if (!confirmed) return;
  state.publish.queue = [];
  renderPublishQueue();
  savePublishQueue();
}

async function startPublishQueue() {
  if (state.publish.queueRunning) return;
  const runnable = state.publish.queue.filter((item) => item.status === "queued");
  const runnableIds = runnable.map((item) => item.id).filter(Boolean);
  if (!runnable.length) {
    setPublishStatus("发布队列里没有待发布的视频。", true);
    return;
  }
  const confirmed = window.confirm(`确认开始发布队列吗？\n将按顺序提交 ${runnable.length} 条视频。`);
  if (!confirmed) return;
  state.publish.queueRunning = true;
  renderPublishQueue();
  await savePublishQueue();
  try {
    for (const itemId of runnableIds) {
      await runPublishQueueItem(itemId);
    }
  } finally {
    state.publish.queueRunning = false;
    renderPublishQueue();
    await savePublishQueue();
    await loadPublishJobs();
  }
}

function publishQueueItemById(queueId) {
  return state.publish.queue.find((entry) => entry.id === queueId) || null;
}

function updatePublishQueueItem(queueId, changes) {
  const item = publishQueueItemById(queueId);
  if (!item) return null;
  Object.assign(item, changes);
  return item;
}

async function runPublishQueueItem(queueId) {
  let item = publishQueueItemById(queueId);
  if (!item || item.status !== "queued") return;
  updatePublishQueueItem(queueId, { status: "running", error: "" });
  renderPublishQueue();
  await savePublishQueue();
  item = publishQueueItemById(queueId);
  if (!item) throw new Error("发布队列项目不存在，请刷新页面后重试。");
  const payload = {
    scriptId: item.scriptId,
    targets: normalizePublishTargets(item.targets || item.platforms || []),
    platforms: normalizePublishPlatforms(item.platforms?.length ? item.platforms : publishPlatformsFromTargets(item.targets || [])),
    mode: item.mode,
    scheduledAt: item.scheduledAt,
    videoPath: item.videoPath,
    title: item.title,
    content: item.content,
    publishMeta: item.publishMeta,
    source: item.source || { scriptId: item.scriptId },
    dryRun: false,
  };
  try {
    setPublishStatus(`队列发布中：${item.title || item.videoPath}`);
    const data = await submitPublishPayload(payload, { trackActive: false });
    item = updatePublishQueueItem(queueId, {
      jobId: data.id || "",
      runDir: data.runDir || "",
    }) || item;
    renderPublishQueue();
    await savePublishQueue();
    const finalStatus = await waitPublishJobDone(data.id || item.jobId);
    item = updatePublishQueueItem(queueId, {
      status: finalStatus.status === "completed" ? "completed" : "failed",
      error: finalStatus.error || "",
    }) || item;
    const script = state.scripts.find((entry) => entry.id === item.scriptId);
    if (script && item.status === "completed") script.published = true;
    setPublishStatus(`队列任务${item.status === "completed" ? "完成" : "失败"}：${item.title || item.videoPath}`, item.status === "failed");
    await savePublishQueue();
  } catch (error) {
    const failedItem = updatePublishQueueItem(queueId, {
      status: "failed",
      error: error.message || "发布失败",
    });
    setPublishStatus(failedItem?.error || error.message || "发布失败", true);
    await savePublishQueue();
  } finally {
    renderPublishQueue();
    renderResults();
    updateMetrics();
  }
}

function publishDelay(ms) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

async function waitPublishJobDone(jobId) {
  if (!jobId) throw new Error("发布任务 ID 缺失。");
  for (let index = 0; index < 720; index += 1) {
    const response = await fetch(`/api/publish/jobs/${encodeURIComponent(jobId)}`, { cache: "no-store" });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.ok) throw new Error(data.error || `HTTP ${response.status}`);
    const status = data.status || "running";
    if (["completed", "failed"].includes(status)) {
      const problems = Array.isArray(data.result?.problems) ? data.result.problems : [];
      return { status, error: problems.join("；") };
    }
    await publishDelay(5000);
  }
  return { status: "failed", error: "发布任务等待超时。" };
}

async function fetchPublishJobStatus(jobId) {
  const response = await fetch(`/api/publish/jobs/${encodeURIComponent(jobId)}`, { cache: "no-store" });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.ok) throw new Error(data.error || `HTTP ${response.status}`);
  return data;
}

async function normalizeLoadedPublishQueue(items = []) {
  const queueItems = Array.isArray(items) ? items : [];
  const normalized = [];
  for (let item of queueItems) {
    const targets = normalizePublishTargets(item.targets || item.platforms || []);
    item = {
      ...item,
      targets,
      platforms: normalizePublishPlatforms(item.platforms?.length ? item.platforms : publishPlatformsFromTargets(targets)),
      publishMeta: normalizePublishMeta(item.publishMeta || {}, {
        title: item.title,
        content: item.content,
        videoPath: item.videoPath,
      }),
    };
    if (item.status !== "running") {
      normalized.push(item);
      continue;
    }
    if (!item.jobId) {
      normalized.push({
        ...item,
        status: "failed",
        error: item.error || "页面刷新或关闭导致队列中断，请重试。",
      });
      continue;
    }
    try {
      const data = await fetchPublishJobStatus(item.jobId);
      const status = data.status || "running";
      const problems = Array.isArray(data.result?.problems) ? data.result.problems : [];
      if (status === "completed") {
        normalized.push({
          ...item,
          status: "completed",
          error: "",
          runDir: data.runDir || item.runDir || "",
        });
        continue;
      }
      if (status === "failed") {
        normalized.push({
          ...item,
          status: "failed",
          error: problems.join("；") || item.error || "发布任务失败。",
          runDir: data.runDir || item.runDir || "",
        });
        continue;
      }
      normalized.push({
        ...item,
        status: "running",
        error: item.error || "后台发布任务仍在运行，请刷新任务查看最新状态。",
        runDir: data.runDir || item.runDir || "",
      });
    } catch (error) {
      normalized.push({
        ...item,
        status: "running",
        error: item.error || `后台状态暂时无法确认：${error.message || "请稍后刷新。"}`,
      });
    }
  }
  return normalized;
}

function publishQueueNeedsSave(beforeItems = [], afterItems = []) {
  return JSON.stringify(beforeItems || []) !== JSON.stringify(afterItems || []);
}

async function loadPublishQueue() {
  try {
    const response = await fetch("/api/publish/queue", { cache: "no-store" });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.ok) throw new Error(data.error || `HTTP ${response.status}`);
    const loadedItems = Array.isArray(data.items) ? data.items : [];
    state.publish.queue = await normalizeLoadedPublishQueue(loadedItems);
    renderPublishQueue();
    if (publishQueueNeedsSave(loadedItems, state.publish.queue)) {
      await savePublishQueue();
    }
  } catch (error) {
    logEvent("发布队列读取失败", error.message || "无法读取持久发布队列。");
  }
}

async function savePublishQueue() {
  try {
    const response = await fetch("/api/publish/queue", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items: state.publish.queue }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.ok) throw new Error(data.error || `HTTP ${response.status}`);
    state.publish.queue = Array.isArray(data.items) ? data.items : state.publish.queue;
    renderPublishQueue();
  } catch (error) {
    logEvent("发布队列保存失败", error.message || "队列仅保留在当前页面，刷新后可能丢失。");
  }
}

async function loadPublishJobs() {
  const list = $("publishJobList");
  if (list) list.innerHTML = '<div class="empty-state">正在读取发布任务...</div>';
  resetPublishHistoryVisibleCount();
  state.publish.historyLoading = true;
  try {
    const response = await fetch("/api/publish/jobs?limit=20", { cache: "no-store" });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.ok) throw new Error(data.error || `HTTP ${response.status}`);
    state.publish.history = Array.isArray(data.items) ? data.items : [];
  } catch (error) {
    state.publish.history = [];
    if (list) list.innerHTML = `<div class="empty-state is-error">${escapeHtml(error.message || "发布任务读取失败")}</div>`;
    logEvent("发布任务列表读取失败", error.message || "请检查后端接口。");
    return;
  } finally {
    state.publish.historyLoading = false;
  }
  renderPublishJobs();
}

function resetPublishHistoryVisibleCount() {
  state.publish.historyVisibleCount = PUBLISH_HISTORY_PAGE_SIZE;
}

async function retryPublishJob(jobId) {
  const job = state.publish.history.find((item) => item.id === jobId);
  const manifest = job?.manifest || {};
  if (!job || !manifest.videoPath) {
    setPublishStatus("没有找到可重试的发布任务记录。", true);
    return;
  }
  const payload = {
    scriptId: manifest.source?.scriptId || manifest.selectedVideo?.scriptId || "",
    targets: normalizePublishTargets(manifest.targets || manifest.platforms || []),
    platforms: normalizePublishPlatforms(manifest.platforms || []),
    mode: manifest.mode || "draft",
    scheduledAt: manifest.scheduledAt || "",
    videoPath: manifest.videoPath,
    title: manifest.title || manifest.selectedVideo?.title || "重试发布",
    content: manifest.content || "",
    publishMeta: normalizePublishMeta(manifest.publishMeta || {}, {
      title: manifest.title || manifest.selectedVideo?.title || "重试发布",
      content: manifest.content || "",
      videoPath: manifest.videoPath,
    }),
    source: manifest.source || {},
    dryRun: false,
  };
  const validation = validatePublishPayload(payload);
  if (validation) {
    setPublishStatus(validation, true);
    return;
  }
  const confirmed = window.confirm([
    "确认重试这个真实发布任务吗？",
    "",
    "重试会重新打开平台并提交发布流程。",
    payload.mode === "direct" ? "直接发布可能会真的发出去。" : "",
    payload.mode === "schedule" ? "定时发布可能会真的创建平台定时发布任务。" : "",
    "",
    `视频：${payload.title}`,
    `账号：${selectedPublishTargetLabels(payload.targets)}`,
    `方式：${publishModeLabel(payload.mode)}`,
    payload.scheduledAt ? `时间：${payload.scheduledAt}` : "",
  ].filter(Boolean).join("\n"));
  if (!confirmed) return;
  try {
    setPublishStatus(`正在重试发布：${payload.title}`);
    const data = await submitPublishPayload(payload);
    setPublishStatus(`重试任务已提交：${data.id || ""}`);
    logEvent("发布任务已重试", `原任务：${jobId}；新任务：${data.id || ""}`);
  } catch (error) {
    setPublishStatus(error.message || "发布重试失败。", true);
  }
}

function joinLocalPath(base, child) {
  const value = String(base || "").trim();
  if (!value) return "";
  const separator = value.includes("\\") ? "\\" : "/";
  return `${value.replace(/[\\/]+$/, "")}${separator}${child}`;
}

async function openPublishPath(path) {
  const targetPath = String(path || "").trim();
  if (!targetPath) {
    setPublishStatus("没有可打开的发布路径。", true);
    return;
  }
  try {
    const response = await fetch("/api/local-path/open", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path: targetPath, setting: "" }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.ok) throw new Error(data.error || `HTTP ${response.status}`);
    logEvent("已打开发布路径", data.path || data.folder || targetPath);
  } catch (error) {
    const message = error.message || "发布路径不存在或无法打开。";
    setPublishStatus(message, true);
    window.alert(message);
  }
}

function renderPublishQueue() {
  const list = $("publishQueueList");
  if (!list) return;
  if (!state.publish.queue.length) {
    list.innerHTML = '<div class="empty-state publish-empty-compact">暂无队列；在任务结果里点击“加入发布队列”。</div>';
    return;
  }
  list.innerHTML = state.publish.queue.map((item, index) => {
    const metaSummary = publishMetaSummary(item.publishMeta);
    return `
      <article class="publish-list-item">
        <span class="state-badge ${item.status === "completed" ? "done" : item.status === "failed" ? "failed" : item.status === "running" ? "running" : "waiting"}">${escapeHtml(publishQueueStatusLabel(item.status))}</span>
        <div class="publish-list-main">
          <strong>${index + 1}. ${escapeHtml(item.title || item.videoPath)}</strong>
          <p>${escapeHtml([`账号：${selectedPublishTargetLabels(item.targets || item.platforms || [])}`, `方式：${publishModeLabel(item.mode)}`, metaSummary ? `资料：${metaSummary}` : "", item.scheduledAt ? `时间：${item.scheduledAt}` : "", item.jobId ? `任务：${item.jobId}` : "", item.error ? `错误：${item.error}` : ""].filter(Boolean).join("；"))}</p>
        </div>
        <div class="result-actions">
          ${item.runDir ? `<button class="mini-btn" data-open-publish-path="${escapeHtml(item.runDir)}" type="button">目录</button>` : ""}
          ${item.status === "failed" ? `<button class="mini-btn" data-retry-publish-queue="${escapeHtml(item.id)}" type="button">重试</button>` : ""}
          ${item.status === "running" ? "" : `<button class="mini-btn" data-remove-publish-queue="${escapeHtml(item.id)}" type="button">移除</button>`}
        </div>
      </article>
    `;
  }).join("");
}

function renderPublishJobs() {
  const list = $("publishJobList");
  if (!list) return;
  const count = $("publishJobCount");
  if (state.publish.historyLoading) {
    list.innerHTML = '<div class="empty-state">正在读取发布任务...</div>';
    if (count) count.textContent = "";
    return;
  }
  if (!state.publish.history.length) {
    list.innerHTML = '<div class="empty-state">暂无发布任务</div>';
    if (count) count.textContent = "0 条";
    return;
  }
  const jobs = state.publish.history.filter(publishJobMatchesFilters);
  const visibleCount = Math.max(state.publish.historyVisibleCount || PUBLISH_HISTORY_PAGE_SIZE, PUBLISH_HISTORY_PAGE_SIZE);
  const visibleJobs = jobs.slice(0, visibleCount);
  const hiddenCount = Math.max(jobs.length - visibleJobs.length, 0);
  if (count) {
    count.textContent = hiddenCount
      ? `当前显示 ${visibleJobs.length} 条，共 ${jobs.length}/${state.publish.history.length} 条`
      : `${jobs.length}/${state.publish.history.length} 条`;
  }
  if (!jobs.length) {
    list.innerHTML = '<div class="empty-state">当前筛选下没有发布任务</div>';
    return;
  }
  list.innerHTML = `${visibleJobs.map((job) => {
    const manifest = job.manifest || {};
    const result = job.result || {};
    const status = job.status || result.status || manifest.status || "";
    const canRetry = status === "failed" && manifest.videoPath;
    const stderrPath = job.runDir ? joinLocalPath(job.runDir, "stderr.log") : "";
    const stdoutPath = job.runDir ? joinLocalPath(job.runDir, "stdout.log") : "";
    const targets = normalizePublishTargets(manifest.targets || manifest.platforms || []);
    const targetLabel = selectedPublishTargetLabels(targets) || "--";
    const platforms = selectedPublishPlatformLabels(normalizePublishPlatforms(manifest.platforms || [])) || "--";
    const title = manifest.title || manifest.selectedVideo?.title || job.id;
    const startedLabel = formatPublishJobTime(publishJobTimestamp(job));
    const updatedLabel = formatPublishJobTime(job.updatedAt || result.finishedAt || 0);
    const videoPath = manifest.videoPath || "";
    const publishMeta = normalizePublishMeta(manifest.publishMeta || {}, {
      title,
      content: manifest.content || "",
      videoPath,
    });
    const metaSummary = publishMetaSummary(publishMeta);
    const problem = publishJobProblem(job);
    const failureInfo = publishJobFailureInfo(job, problem);
    const details = [
      ["任务 ID", job.id],
      ["状态", publishHistoryStatusLabel(status)],
      ["账号", targetLabel],
      ["平台", platforms],
      ["方式", publishModeLabel(manifest.mode)],
      ["内容分类", publishMeta.contentCategory || ""],
      ["发布资料", metaSummary],
      ["创建时间", startedLabel],
      ["更新时间", updatedLabel],
      ["定时时间", manifest.scheduledAt || ""],
      ["视频路径", videoPath],
      ["运行目录", job.runDir || ""],
      ["返回码", result.returnCode === undefined ? "" : String(result.returnCode)],
      ["账号数", result.accountCount === undefined ? "" : String(result.accountCount)],
      ["Dry Run", manifest.dryRun || result.dryRun ? "是" : "否"],
    ].filter(([, value]) => String(value || "").trim());
    return `
      <article class="publish-list-item publish-history-card">
        <div class="publish-history-status">
          <span class="state-badge ${publishHistoryStatusClass(status)}">${escapeHtml(publishHistoryStatusLabel(status))}</span>
          ${status === "failed" ? '<span class="history-tag is-failed">历史失败</span>' : ""}
        </div>
        <div class="publish-list-main publish-history-main">
          <strong title="${escapeHtml(title)}">${escapeHtml(title)}</strong>
          <div class="publish-history-summary-line">
            <span>账号：${escapeHtml(targetLabel)}</span>
            <span>方式：${escapeHtml(publishModeLabel(manifest.mode))}</span>
            <span>创建：${escapeHtml(startedLabel)}</span>
          </div>
          ${failureInfo ? `
            <div class="publish-history-error" title="${escapeHtml(failureInfo.reason)}">
              <strong>${escapeHtml(failureInfo.category)}</strong>
              <span>${escapeHtml(failureInfo.reason)}</span>
              <small>${escapeHtml(failureInfo.advice)}</small>
            </div>
          ` : ""}
          <details class="publish-history-detail">
            <summary>详情</summary>
            <dl>
              ${details.map(([label, value]) => `
                <div>
                  <dt>${escapeHtml(label)}</dt>
                  <dd title="${escapeHtml(value)}">${escapeHtml(value)}</dd>
                </div>
              `).join("")}
            </dl>
            ${problem ? `<pre>${escapeHtml(problem)}</pre>` : ""}
          </details>
        </div>
        <div class="result-actions publish-history-actions">
          ${job.runDir ? `<button class="mini-btn" data-open-publish-path="${escapeHtml(job.runDir)}" type="button">目录</button>` : ""}
          ${stderrPath ? `<button class="mini-btn" data-open-publish-path="${escapeHtml(stderrPath)}" type="button">错误日志</button>` : ""}
          ${stdoutPath ? `<button class="mini-btn" data-open-publish-path="${escapeHtml(stdoutPath)}" type="button">运行日志</button>` : ""}
          ${canRetry ? `<button class="mini-btn" data-retry-publish-job="${escapeHtml(job.id)}" type="button">重试</button>` : ""}
        </div>
      </article>
    `;
  }).join("")}${hiddenCount ? `
    <button class="ghost-btn publish-history-load-more" data-load-more-publish-jobs type="button">
      加载更多（剩余 ${hiddenCount} 条）
    </button>
  ` : ""}`;
}

async function runSystemCheck(filter = "all") {
  state.systemCheck.loading = true;
  state.systemCheck.error = "";
  state.systemCheck.filter = filter || "all";
  renderSystemCheck();
  try {
    const response = await fetch("/api/system/check", { cache: "no-store" });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.ok) throw new Error(data.error || `HTTP ${response.status}`);
    state.systemCheck.summary = data.summary || null;
    state.systemCheck.items = Array.isArray(data.items) ? data.items : [];
    state.systemCheck.acceptanceSteps = Array.isArray(data.acceptanceSteps) ? data.acceptanceSteps : [];
    state.systemCheck.checkedAt = Number(data.checkedAt || Date.now());
    const summary = state.systemCheck.summary || {};
    logEvent("系统自检完成", `通过 ${summary.passed || 0} 项；风险 ${summary.warning || 0} 项；缺失 ${summary.missing || 0} 项。`);
  } catch (error) {
    state.systemCheck.error = error.message || "系统自检失败。";
    state.systemCheck.summary = { status: "failed", passed: 0, warning: 0, missing: 0, total: 0 };
    state.systemCheck.items = [];
    state.systemCheck.acceptanceSteps = [];
    state.systemCheck.checkedAt = 0;
    logEvent("系统自检失败", state.systemCheck.error);
  } finally {
    state.systemCheck.loading = false;
    renderSystemCheck();
  }
}

function systemCheckStatusLabel(status) {
  return {
    passed: "通过",
    warning: "风险",
    missing: "缺失",
    failed: "自检失败",
  }[status] || "待检查";
}

function systemCheckStatusClass(status) {
  return {
    passed: "done",
    warning: "warning",
    missing: "failed",
    failed: "failed",
  }[status] || "waiting";
}

function systemCheckPillClass(status) {
  return {
    passed: "is-ok",
    warning: "is-warning",
    missing: "is-missing",
    failed: "is-failed",
  }[status] || "is-waiting";
}

function systemCheckGroups(items) {
  const groups = {};
  items.forEach((item) => {
    const group = item.group || "其他";
    if (!groups[group]) groups[group] = [];
    groups[group].push(item);
  });
  return groups;
}

function renderSystemCheck() {
  const summaryNode = $("systemCheckSummary");
  const groupNode = $("systemCheckGroups");
  const stepsNode = $("acceptanceStepsList");
  const pillNode = $("systemCheckPill");
  if (!summaryNode || !groupNode || !stepsNode) return;
  const system = state.systemCheck;
  const summary = system.summary || { passed: 0, warning: 0, missing: 0, total: 0, status: system.error ? "failed" : "waiting" };
  const status = system.loading ? "checking" : summary.status;
  if (pillNode) {
    pillNode.textContent = system.loading ? "检查中" : system.error ? "自检失败" : system.checkedAt ? systemCheckStatusLabel(summary.status) : "未检查";
    pillNode.classList.remove("is-safe", "is-ok", "is-warning", "is-missing", "is-failed", "is-waiting");
    pillNode.classList.add(system.loading ? "is-waiting" : systemCheckPillClass(summary.status));
  }
  const checkedAt = system.checkedAt ? new Date(system.checkedAt).toLocaleString("zh-CN", { hour12: false }) : "尚未检查";
  summaryNode.innerHTML = `
    <div class="system-summary-card ${status === "failed" || status === "missing" ? "is-blocked" : status === "warning" ? "is-warning" : "is-ok"}">
      <div>
        <span>当前状态</span>
        <strong>${system.loading ? "正在检查..." : system.error ? "自检失败" : system.checkedAt ? systemCheckStatusLabel(summary.status) : "等待自检"}</strong>
        <p>${system.error ? escapeHtml(system.error) : `最近检查：${escapeHtml(checkedAt)}`}</p>
      </div>
      <div class="system-summary-metrics">
        <div><span>通过</span><strong>${Number(summary.passed || 0)}</strong></div>
        <div><span>风险</span><strong>${Number(summary.warning || 0)}</strong></div>
        <div><span>缺失</span><strong>${Number(summary.missing || 0)}</strong></div>
      </div>
    </div>`;
  const allItems = Array.isArray(system.items) ? system.items : [];
  const filteredItems = system.filter === "all" ? allItems : allItems.filter((item) => item.group === system.filter);
  if (system.loading) {
    groupNode.innerHTML = '<div class="empty-state">正在读取本地配置、服务和交付风险...</div>';
  } else if (system.error) {
    groupNode.innerHTML = `<div class="empty-state">自检失败：${escapeHtml(system.error)}</div>`;
  } else if (!allItems.length && !system.error) {
    groupNode.innerHTML = '<div class="empty-state">点击“开始系统自检”后，这里会显示检查结果。</div>';
  } else if (!filteredItems.length) {
    groupNode.innerHTML = '<div class="empty-state">当前筛选下没有检查项。</div>';
  } else {
    const groups = systemCheckGroups(filteredItems);
    groupNode.innerHTML = Object.entries(groups).map(([group, items]) => `
      <section class="system-check-card">
        <div class="system-check-card-head">
          <h4>${escapeHtml(group)}</h4>
          <p>${items.length} 项检查</p>
        </div>
        <div class="system-check-list">
          ${items.map((item) => `
            <article class="system-check-row">
              <span class="state-badge ${systemCheckStatusClass(item.status)}">${escapeHtml(systemCheckStatusLabel(item.status))}</span>
              <div>
                <strong>${escapeHtml(item.label)}</strong>
                <p>${escapeHtml(item.detail || "")}</p>
                ${item.action ? `<small>${escapeHtml(item.action)}</small>` : ""}
              </div>
            </article>
          `).join("")}
        </div>
      </section>
    `).join("");
  }
  const steps = system.acceptanceSteps.length ? system.acceptanceSteps : [
    { label: "生成选题", detail: "确认 LLM 配置后生成候选选题。" },
    { label: "生成文案", detail: "勾选选题后生成可编辑文案。" },
    { label: "生成 1 条视频", detail: "确认视频服务能接收任务。" },
    { label: "保存草稿", detail: "发布前核对视频、账号和方式。" },
    { label: "查看任务记录", detail: "确认状态、失败原因和日志入口可读。" },
  ];
  stepsNode.innerHTML = steps.map((step, index) => `
    <li>
      <span>${index + 1}</span>
      <div>
        <strong>${escapeHtml(step.label)}</strong>
        <p>${escapeHtml(step.detail || "")}</p>
      </div>
    </li>
  `).join("");
}

function runninghubConfig(config = state.config) {
  const models = config?.models || {};
  return models.runninghub || config?.runninghub || {};
}

function runninghubAccounts(config = state.config) {
  const accounts = runninghubConfig(config).accounts;
  return Array.isArray(accounts) ? accounts : [];
}

function selectedRunninghubAccount(config = state.config, accountId = "") {
  const runninghub = runninghubConfig(config);
  const accounts = runninghubAccounts(config);
  const selectedId = clean(accountId || $("configRunninghubAccount")?.value || runninghub.selectedAccountId || accounts[0]?.id);
  return accounts.find((account) => account.id === selectedId) || accounts[0] || {};
}

function renderRunninghubAccountSelect(config = state.config) {
  const select = $("configRunninghubAccount");
  if (!select) return;
  const runninghub = runninghubConfig(config);
  const accounts = runninghubAccounts(config);
  select.innerHTML = accounts
    .map((account) => {
      const id = clean(account.id);
      const label = clean(account.label || account.id || "RunningHub 账号");
      const status = account.enabled !== false ? "" : "（已暂停）";
      return `<option value="${escapeHtml(id)}">${escapeHtml(label + status)}</option>`;
    })
    .join("");
  select.value = runninghub.selectedAccountId || accounts[0]?.id || "";
}

function updateRunninghubEnabledStatus(account = selectedRunninghubAccount()) {
  const checkbox = $("configRunninghubEnabled");
  const hint = $("configRunninghubEnabledHint");
  const enabled = checkbox ? checkbox.checked : account.enabled !== false;
  if (hint) {
    hint.textContent = enabled ? "参与任务" : "已暂停";
    hint.classList.toggle("is-failed", !enabled);
  }
}

function updateVisibleRunninghubAccountInState() {
  const models = state.config.models || {};
  const runninghub = models.runninghub || {};
  const selectedId = clean(runninghub.selectedAccountId || $("configRunninghubAccount")?.value);
  if (!selectedId || !Array.isArray(runninghub.accounts)) return;
  runninghub.accounts = runninghub.accounts.map((account) => {
    if (account.id !== selectedId) return account;
    const actualConcurrency = clamp(Number($("configRunninghubConcurrency")?.value || account.actualConcurrency || 1), 1, 5);
    return {
      ...account,
      apiKey: clean($("configRunninghubApiKey")?.value || account.apiKey),
      actualConcurrency,
      enabled: $("configRunninghubEnabled")?.checked ?? (account.enabled !== false),
    };
  });
  runninghub.selectedAccountId = selectedId;
  models.runninghub = runninghub;
  state.config.models = models;
}

function applyRunninghubAccountFields(accountId = "") {
  const account = selectedRunninghubAccount(state.config, accountId);
  const runninghub = runninghubConfig(state.config);
  if ($("configRunninghubApiKey")) $("configRunninghubApiKey").value = account.apiKey || runninghub.selectedApiKey || "";
  if ($("configRunninghubConcurrency")) {
    $("configRunninghubConcurrency").value = account.actualConcurrency || runninghub.selectedActualConcurrency || 1;
  }
  if ($("configRunninghubEnabled")) $("configRunninghubEnabled").checked = account.enabled !== false;
  updateRunninghubEnabledStatus(account);
}

function setRunninghubTaskCountDisplay(value, hint, failed = false) {
  const input = $("configRunninghubTaskCount");
  const helper = $("configRunninghubTaskCountHint");
  if (input) input.value = value;
  if (helper) {
    helper.textContent = hint;
    helper.classList.toggle("is-failed", failed);
  }
}

async function refreshRunninghubTaskCount() {
  const accountId = clean($("configRunninghubAccount")?.value || runninghubConfig(state.config).selectedAccountId);
  const token = state.runninghubTaskCount.token + 1;
  state.runninghubTaskCount.token = token;
  const account = selectedRunninghubAccount(state.config, accountId);
  const apiKey = clean($("configRunninghubApiKey")?.value || account.apiKey);
  if (!accountId || !apiKey) {
    state.runninghubTaskCount.value = null;
    state.runninghubTaskCount.error = "请先选择并填写 RunningHub API Key。";
    setRunninghubTaskCountDisplay("--", state.runninghubTaskCount.error, true);
    return;
  }
  setRunninghubTaskCountDisplay("查询中...", "正在查询 RunningHub 当前任务数。");
  try {
    const response = await fetch("/api/runninghub/task-count", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ accountId, apiKey }),
    });
    const data = await response.json().catch(() => ({}));
    if (token !== state.runninghubTaskCount.token) return;
    if (!response.ok || !data.ok) throw new Error(data.error || `HTTP ${response.status}`);
    state.runninghubTaskCount.value = Number(data.count || 0);
    state.runninghubTaskCount.error = "";
    setRunninghubTaskCountDisplay(String(state.runninghubTaskCount.value), `已查询：${data.accountLabel || account.label || accountId}`);
  } catch (error) {
    if (token !== state.runninghubTaskCount.token) return;
    state.runninghubTaskCount.value = null;
    state.runninghubTaskCount.error = error.message || "任务数查询失败。";
    setRunninghubTaskCountDisplay("暂不可用", state.runninghubTaskCount.error, true);
  }
}

function handleRunninghubAccountChange() {
  updateVisibleRunninghubAccountInState();
  const selectedId = clean($("configRunninghubAccount")?.value);
  if (state.config.models?.runninghub) {
    state.config.models.runninghub.selectedAccountId = selectedId;
  }
  applyRunninghubAccountFields(selectedId);
  setConfigStatus("已切换 RunningHub 账号，保存配置后会作为默认账号。");
  refreshRunninghubTaskCount();
}

function handleRunninghubEnabledChange() {
  updateVisibleRunninghubAccountInState();
  const selectedId = clean($("configRunninghubAccount")?.value);
  renderRunninghubAccountSelect(state.config);
  if ($("configRunninghubAccount")) $("configRunninghubAccount").value = selectedId;
  updateRunninghubEnabledStatus();
  const enabled = $("configRunninghubEnabled")?.checked !== false;
  setConfigStatus(enabled ? "该 RunningHub 账号将参与新任务，保存配置后生效。" : "该 RunningHub 账号已设为暂停，保存配置后不再接收新任务。");
}

function druckerAudioWorkflowConfig(config) {
  const service = config?.videoService || {};
  const configured = service.druckerAudioWorkflow || {};
  return {
    ...DEFAULT_DRUCKER_AUDIO_WORKFLOW,
    ...configured,
  };
}

function setConfigFieldValue(id, value) {
  const target = $(id);
  if (target) target.value = value ?? "";
}

function applyConfigToForm(config) {
  const models = config.models || {};
  const aiEditService = config.aiEditService || {};
  const llm = models.llm || {};
  const image = models.image || {};
  const voice = models.voice || {};
  const runninghub = models.runninghub || {};
  const druckerAudio = druckerAudioWorkflowConfig(config);
  renderRunninghubAccountSelect(config);
  const account = selectedRunninghubAccount(config, runninghub.selectedAccountId);
  $("configLlmBaseUrl").value = llm.baseUrl || "";
  $("configLlmApiKey").value = llm.apiKey || "";
  $("configLlmModel").value = llm.model || "";
  setConfigFieldValue("configAiEditBaseUrl", aiEditService.baseUrl);
  setConfigFieldValue("configAiEditApiKey", aiEditService.apiKey);
  setConfigFieldValue("configAiEditChatModel", aiEditService.chatModel);
  setConfigFieldValue("configAiEditTranscriptionModel", aiEditService.transcriptionModel);
  setConfigFieldValue("configAiEditTranscriptionUrl", aiEditService.transcriptionUrl);
  setAiEditConfigTestStatus("尚未测试连接。");
  if ($("testAiEditConfigBtn")) $("testAiEditConfigBtn").textContent = "测试连接";
  $("configRunninghubApiKey").value = account.apiKey || runninghub.selectedApiKey || "";
  $("configRunninghubConcurrency").value = account.actualConcurrency || runninghub.selectedActualConcurrency || 1;
  if ($("configRunninghubEnabled")) $("configRunninghubEnabled").checked = account.enabled !== false;
  updateRunninghubEnabledStatus(account);
  setConfigFieldValue("configRhAudioConcurrency", runninghub.rhAudioConcurrency || 4);
  setConfigFieldValue("configDruckerAudioWorkflowId", druckerAudio.workflowId);
  setConfigFieldValue("configDruckerAudioTaskType", druckerAudio.taskType);
  setConfigFieldValue("configDruckerAudioTextNodeId", druckerAudio.textNodeId);
  setConfigFieldValue("configDruckerAudioTextFieldName", druckerAudio.textFieldName);
  setConfigFieldValue("configDruckerAudioAudioNodeId", druckerAudio.audioNodeId);
  setConfigFieldValue("configDruckerAudioAudioFieldName", druckerAudio.audioFieldName);
  $("configImageBaseUrl").value = image.baseUrl || "";
  $("configImageApiKey").value = image.apiKey || "";
  $("configImageModel").value = image.model || "";
  $("configImagePptModel").value = image.pptModel || "";
  $("configVoiceAppId").value = voice.appId || "";
  $("configVoiceAccessToken").value = voice.accessToken || "";
  $("configVoiceModel").value = voice.model || "";
  setRunninghubTaskCountDisplay("--", "选择 RunningHub 账号后自动查询。");
  refreshRunninghubTaskCount();
}

function collectConfigFromForm() {
  updateVisibleRunninghubAccountInState();
  const actualConcurrency = clamp(Number($("configRunninghubConcurrency").value || 1), 1, 5);
  const rhAudioConcurrency = clamp(Number($("configRhAudioConcurrency")?.value || 4), 1, 15);
  const currentModels = state.config.models || {};
  const currentVideoService = state.config.videoService || {};
  const currentRunninghub = currentModels.runninghub || {};
  const currentAccounts = Array.isArray(currentRunninghub.accounts) && currentRunninghub.accounts.length
    ? currentRunninghub.accounts
    : [{ id: "runninghub_primary", label: "主账号", maxConcurrency: 5, actualConcurrency, apiKey: "" }];
  const selectedAccountId = clean($("configRunninghubAccount")?.value || currentRunninghub.selectedAccountId || currentAccounts[0]?.id || "runninghub_primary");
  const selectedExists = currentAccounts.some((account) => account.id === selectedAccountId);
  const accounts = currentAccounts.map((account, index) => {
    const shouldUpdate = selectedExists ? account.id === selectedAccountId : index === 0;
    if (!shouldUpdate) return account;
    return {
      ...account,
      id: account.id || selectedAccountId,
      label: account.label || "主账号",
      maxConcurrency: Number(account.maxConcurrency || 5),
      actualConcurrency,
      apiKey: clean($("configRunninghubApiKey").value),
      enabled: $("configRunninghubEnabled").checked,
    };
  });
  const selectedAccount = accounts.find((account) => account.id === selectedAccountId) || accounts[0] || {};
  const druckerAudioWorkflow = {
    workflowId: clean($("configDruckerAudioWorkflowId")?.value) || DEFAULT_DRUCKER_AUDIO_WORKFLOW.workflowId,
    taskType: clean($("configDruckerAudioTaskType")?.value) || DEFAULT_DRUCKER_AUDIO_WORKFLOW.taskType,
    textNodeId: clean($("configDruckerAudioTextNodeId")?.value) || DEFAULT_DRUCKER_AUDIO_WORKFLOW.textNodeId,
    textFieldName: clean($("configDruckerAudioTextFieldName")?.value) || DEFAULT_DRUCKER_AUDIO_WORKFLOW.textFieldName,
    audioNodeId: clean($("configDruckerAudioAudioNodeId")?.value) || DEFAULT_DRUCKER_AUDIO_WORKFLOW.audioNodeId,
    audioFieldName: clean($("configDruckerAudioAudioFieldName")?.value) || DEFAULT_DRUCKER_AUDIO_WORKFLOW.audioFieldName,
  };
  return {
    aiEditService: {
      baseUrl: clean($("configAiEditBaseUrl")?.value),
      apiKey: clean($("configAiEditApiKey")?.value),
      chatModel: clean($("configAiEditChatModel")?.value),
      transcriptionModel: clean($("configAiEditTranscriptionModel")?.value),
      transcriptionUrl: clean($("configAiEditTranscriptionUrl")?.value),
    },
    models: {
      llm: {
        baseUrl: clean($("configLlmBaseUrl").value),
        apiKey: clean($("configLlmApiKey").value),
        model: clean($("configLlmModel").value),
        options: currentModels.llm?.options || [],
      },
      image: {
        baseUrl: clean($("configImageBaseUrl").value),
        apiKey: clean($("configImageApiKey").value),
        model: clean($("configImageModel").value),
        pptModel: clean($("configImagePptModel").value),
        options: currentModels.image?.options || [],
      },
      voice: {
        appId: clean($("configVoiceAppId").value),
        accessToken: clean($("configVoiceAccessToken").value),
        model: clean($("configVoiceModel").value),
        options: currentModels.voice?.options || [],
      },
      runninghub: {
        ...currentRunninghub,
        selectedAccountId,
        accounts,
        selectedApiKey: clean(selectedAccount.apiKey || $("configRunninghubApiKey").value),
        selectedActualConcurrency: selectedAccount.actualConcurrency || actualConcurrency,
        rhAudioConcurrency,
      },
    },
    videoService: {
      ...currentVideoService,
      druckerAudioWorkflow,
    },
  };
}

function setConfigStatus(message, failed = false) {
  const target = $("configStatus");
  if (!target) return;
  target.textContent = message;
  target.classList.toggle("is-failed", failed);
}

function setAiEditConfigTestStatus(message, failed = false) {
  const target = $("aiEditConfigTestStatus");
  if (!target) return;
  target.textContent = message;
  target.classList.toggle("is-failed", failed);
}

async function testAiEditConfig() {
  const button = $("testAiEditConfigBtn");
  if (!button) return;
  button.disabled = true;
  button.textContent = "测试中...";
  setAiEditConfigTestStatus("测试中...");
  try {
    const config = collectConfigFromForm().aiEditService;
    const response = await fetch("/api/ai-edit/config/test", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ config }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.ok) throw new Error(data.error || `HTTP ${response.status}`);
    state.aiEditPreflightError = "";
    button.textContent = "AI 精剪接口可用";
    setAiEditConfigTestStatus("AI 精剪接口可用");
  } catch (error) {
    button.textContent = "测试失败";
    setAiEditConfigTestStatus(error.message || "连接失败，请检查接口配置。", true);
  } finally {
    button.disabled = false;
  }
}

function cloneVideoSettings(settings) {
  return JSON.parse(JSON.stringify(settings || {}));
}

const pathSettingDefaults = {
  mediaPath: defaultVideoSettings.spoken.mediaPath,
  referenceAudioPath: defaultVideoSettings.spoken.referenceAudioPath,
  backgroundPath: defaultVideoSettings.drucker.backgroundPath,
};

const pathSettingExtensions = {
  mediaPath: /\.(png|jpe?g|webp|bmp|mp4|mov|avi|mkv)$/i,
  referenceAudioPath: /\.(mp3|wav|m4a|aac|flac)$/i,
  backgroundPath: /\.(png|jpe?g|webp|bmp)$/i,
};

function normalizeSavedPathSetting(name, value) {
  if (typeof value !== "string") return value;
  const text = value.trim();
  return text;
}

function sanitizeVideoSettings(settings) {
  const next = cloneVideoSettings(settings);
  Object.values(next).forEach((group) => {
    if (!group || typeof group !== "object" || Array.isArray(group)) return;
    Object.keys(pathSettingDefaults).forEach((name) => {
      if (Object.prototype.hasOwnProperty.call(group, name)) {
        group[name] = normalizeSavedPathSetting(name, group[name]);
      }
    });
  });
  return next;
}

function repairStoredVideoPathCaches() {
  try {
    const savedDefaults = JSON.parse(localStorage.getItem(VIDEO_DEFAULTS_STORAGE_KEY) || "{}");
    if (savedDefaults && typeof savedDefaults === "object") {
      const sanitizedDefaults = sanitizeVideoSettings(savedDefaults);
      if (JSON.stringify(savedDefaults) !== JSON.stringify(sanitizedDefaults)) {
        localStorage.setItem(VIDEO_DEFAULTS_STORAGE_KEY, JSON.stringify(sanitizedDefaults));
      }
    }

    const savedFlow = JSON.parse(localStorage.getItem(FLOW_STATE_STORAGE_KEY) || "{}");
    if (savedFlow && typeof savedFlow === "object" && savedFlow.videoSettings) {
      const sanitizedFlow = {
        ...savedFlow,
        videoSettings: sanitizeVideoSettings(savedFlow.videoSettings),
      };
      if (JSON.stringify(savedFlow) !== JSON.stringify(sanitizedFlow)) {
        localStorage.setItem(FLOW_STATE_STORAGE_KEY, JSON.stringify(sanitizedFlow));
      }
    }
  } catch {
    // Browser storage can be unavailable in privacy modes.
  }
}

function readSavedVideoDefaults() {
  try {
    const saved = JSON.parse(localStorage.getItem(VIDEO_DEFAULTS_STORAGE_KEY) || "{}");
    return saved && typeof saved === "object" ? sanitizeVideoSettings(saved) : {};
  } catch {
    return {};
  }
}

function videoSettingsTimestamp(value) {
  const timestamp = Number(value || 0);
  return Number.isFinite(timestamp) && timestamp > 0 ? timestamp : 0;
}

function readVideoDefaultsSavedAt() {
  try {
    const meta = JSON.parse(localStorage.getItem(VIDEO_DEFAULTS_META_STORAGE_KEY) || "{}");
    return videoSettingsTimestamp(meta?.savedAt);
  } catch {
    return 0;
  }
}

function writeVideoDefaultsSavedAt(savedAt) {
  try {
    localStorage.setItem(VIDEO_DEFAULTS_META_STORAGE_KEY, JSON.stringify({ savedAt: videoSettingsTimestamp(savedAt) || Date.now() }));
  } catch {
    // Browser storage can be unavailable in privacy modes.
  }
}

function getVideoDefaultSettings() {
  return sanitizeVideoSettings(mergePlainObjects(cloneVideoSettings(defaultVideoSettings), readSavedVideoDefaults()));
}

function mergeRestoredVideoSettings(savedVideoSettings = {}, options = {}) {
  const defaults = getVideoDefaultSettings();
  const saved = savedVideoSettings && typeof savedVideoSettings === "object" ? sanitizeVideoSettings(savedVideoSettings) : {};
  const defaultsSavedAt = videoSettingsTimestamp(options.defaultsSavedAt ?? readVideoDefaultsSavedAt());
  const flowSavedAt = videoSettingsTimestamp(options.flowSavedAt);
  if (defaultsSavedAt > flowSavedAt) {
    return sanitizeVideoSettings(mergePlainObjects(saved, defaults));
  }
  return sanitizeVideoSettings(mergePlainObjects(defaults, saved));
}

function videoDefaultsFromConfig(config) {
  const service = config?.videoService && typeof config.videoService === "object" ? config.videoService : {};
  const defaults = service.videoDefaults;
  return defaults && typeof defaults === "object" && !Array.isArray(defaults) ? sanitizeVideoSettings(defaults) : null;
}

function applyServerVideoDefaults(config) {
  const defaults = videoDefaultsFromConfig(config);
  if (!defaults) return false;
  const service = config?.videoService && typeof config.videoService === "object" ? config.videoService : {};
  const serverSavedAt = videoSettingsTimestamp(service.videoDefaultsSavedAt) || Date.now();
  if (readVideoDefaultsSavedAt() > serverSavedAt) return false;
  try {
    localStorage.setItem(VIDEO_DEFAULTS_STORAGE_KEY, JSON.stringify(defaults));
    writeVideoDefaultsSavedAt(serverSavedAt);
  } catch {
    // Browser storage can be unavailable in privacy modes.
  }
  state.videoSettings = mergeRestoredVideoSettings(state.videoSettings, {
    defaultsSavedAt: serverSavedAt,
    flowSavedAt: state.videoSettingsSavedAt,
  });
  state.videoSettingsSavedAt = Math.max(videoSettingsTimestamp(state.videoSettingsSavedAt), serverSavedAt);
  return true;
}

async function persistVideoDefaultsToServer(defaults, savedAt) {
  const response = await fetch("/api/config", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      config: {
        videoService: {
          videoDefaults: defaults,
          videoDefaultsSavedAt: savedAt,
        },
      },
    }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.ok) throw new Error(data.error || `HTTP ${response.status}`);
  state.config = data.config || state.config;
  return state.config;
}

function saveVideoDefaults() {
  const key = settingsKeyForVideoType(state.activeVideoType);
  collectVideoSettingsFromPanel();
  const defaults = sanitizeVideoSettings(mergePlainObjects(cloneVideoSettings(defaultVideoSettings), state.videoSettings));
  const savedAt = Date.now();
  try {
    localStorage.setItem(VIDEO_DEFAULTS_STORAGE_KEY, JSON.stringify(defaults));
    writeVideoDefaultsSavedAt(savedAt);
    state.videoSettingsSavedAt = savedAt;
    state.videoSettings = cloneVideoSettings(defaults);
    if (key === "drucker") {
      syncModeTextToScripts("德鲁克", scriptsToModeText("德鲁克"));
    }
    saveFlowState();
    logEvent("设置已保存", "以后刷新、重置流程会默认使用这套视频参数和模型选项。");
    renderVideoRows();
  } catch {
    logEvent("设置保存失败", "浏览器本地存储不可用，请检查隐私模式或浏览器权限。");
  }
  if (state.videoSettingsSavedAt !== savedAt) return;
  persistVideoDefaultsToServer(defaults, savedAt)
    .then(() => {
      logEvent("设置已同步", "已写入本地 data/config.json，下次打开会优先使用这套视频参数。");
    })
    .catch((error) => {
      logEvent("设置同步失败", error.message || "浏览器默认值已保存，但写入本地配置文件失败。");
    });
}

function clearSavedVideoDefaults() {
  try {
    localStorage.removeItem(VIDEO_DEFAULTS_STORAGE_KEY);
    localStorage.removeItem(VIDEO_DEFAULTS_META_STORAGE_KEY);
  } catch {
    // Browser storage can be unavailable in privacy modes.
  }
}

async function confirmIndustryAndGenerateTopics() {
  goStep(1);
  await generateTopics({ stayOnTopics: true });
}

function findFirstDruckerScript() {
  return modeScripts("德鲁克")[0];
}

function druckerScripts() {
  return modeScripts("德鲁克");
}

function settingsKeyForVideoType(videoType) {
  return videoTypeToSettingsKey[videoType] || "spoken";
}

function currentModeSettings() {
  const key = settingsKeyForVideoType(state.activeVideoType);
  state.videoSettings[key] = {
    ...(defaultVideoSettings[key] || {}),
    ...(state.videoSettings[key] || {}),
  };
  return state.videoSettings[key];
}

function ensureCoverDefaults(settings, videoType = state.activeVideoType) {
  const defaults = defaultCoverConfig(videoType);
  if (!Array.isArray(settings.coverAspectRatios) || !settings.coverAspectRatios.length) {
    settings.coverAspectRatios = defaults.aspectRatios;
  }
  if (!Array.isArray(settings.coverStyles) || !settings.coverStyles.length) {
    settings.coverStyles = defaults.styles;
  }
  return settings;
}

function openCoverModal() {
  collectVideoSettingsFromPanel();
  ensureCoverDefaults(currentModeSettings(), state.activeVideoType);
  state.coverModalOpen = true;
  renderVideoRows();
}

function closeCoverModal() {
  state.coverModalOpen = false;
  renderVideoRows();
}

function saveCoverModal() {
  const settings = currentModeSettings();
  const ratios = normalizeCoverRatios(Array.from(document.querySelectorAll("[data-cover-ratio]:checked")).map((input) => input.dataset.coverRatio));
  const styles = Array.from(document.querySelectorAll("[data-cover-style]:checked"))
    .map((input) => {
      const id = clean(input.dataset.coverStyle);
      const countInput = document.querySelector(`[data-cover-count="${CSS.escape(id)}"]`);
      const count = clamp(Number(countInput?.value || 1) || 1, 1, 20);
      return id ? { id, count } : null;
    })
    .filter(Boolean);
  settings.coverEnabled = true;
  settings.coverAspectRatios = ratios;
  settings.coverStyles = styles.length ? styles : defaultCoverConfig(state.activeVideoType).styles;
  state.coverModalOpen = false;
  saveFlowState();
  logEvent("封面风格已选择", coverSummary(settings));
  renderVideoRows();
}

function modeScripts(videoType = state.activeVideoType) {
  return state.scripts.filter((script) => script.videoType === videoType);
}

function scriptsToModeText(videoType = state.activeVideoType) {
  return modeScripts(videoType).map((script) => clean(script.content)).filter(Boolean).join(TASK_SEPARATOR);
}

function splitModeText(value) {
  return String(value || "")
    .split(/\n\s*---+\s*\n/g)
    .map((item) => clean(item))
    .filter(Boolean);
}

function refreshModeTextCount(textarea) {
  const count = splitModeText(textarea?.value || "").length;
  const countEl = textarea?.closest(".v12-text-panel")?.querySelector(".v12-count");
  if (countEl) countEl.textContent = countEl.textContent.replace(/^\d+/, String(count));
}

function prepareSeparatorInsertion(textarea) {
  if (!textarea?.dataset.cursorReady && textarea?.value && textarea.selectionStart === 0 && textarea.selectionEnd === 0) {
    textarea.setSelectionRange(textarea.value.length, textarea.value.length);
  }
}

function firstTitleFromText(text, fallback) {
  const firstLine = clean(text).split(/\n+/).find(Boolean) || fallback || "视频任务";
  return firstLine.replace(/^#+\s*/, "").slice(0, 42) || fallback || "视频任务";
}

function matchExistingModeScripts(items, existing) {
  const texts = Array.isArray(items) ? items.map((item) => clean(item)) : [];
  const scripts = Array.isArray(existing) ? existing : [];
  const matches = new Array(texts.length).fill(null);
  const usedIndexes = new Set();

  texts.forEach((text, itemIndex) => {
    const existingIndex = scripts.findIndex((script, scriptIndex) => (
      !usedIndexes.has(scriptIndex) && clean(script?.content) === text
    ));
    if (existingIndex < 0) return;
    matches[itemIndex] = scripts[existingIndex];
    usedIndexes.add(existingIndex);
  });

  texts.forEach((_text, itemIndex) => {
    if (matches[itemIndex]) return;
    const sameIndexScript = scripts[itemIndex];
    if (!sameIndexScript || usedIndexes.has(itemIndex)) return;
    matches[itemIndex] = sameIndexScript;
    usedIndexes.add(itemIndex);
  });

  return matches;
}

function resolveVideoGenerationTitle(videoType, script = {}, settings = {}, index = 1) {
  const type = clean(videoType);
  const isDrucker = type === "德鲁克" || type.toLowerCase().includes("drucker");
  const configuredTitle = isDrucker ? clean(settings?.theme) : "";
  if (configuredTitle) {
    return { title: configuredTitle, source: "画面主标题设置", error: "" };
  }
  const taskTitle = clean(script?.title);
  if (taskTitle) {
    return { title: taskTitle, source: "当前任务", error: "" };
  }
  return { title: "", source: "", error: `第 ${index} 条任务缺少主标题` };
}

function resolvedVideoTitleForScript(script = {}, index = 1) {
  const videoType = script.videoType || state.activeVideoType || "口播视频";
  const settingsKey = settingsKeyForVideoType(videoType);
  const settings = state.videoSettings?.[settingsKey] || {};
  return resolveVideoGenerationTitle(videoType, script, settings, index);
}

function syncModeTextToScripts(videoType, value) {
  const items = splitModeText(value);
  const existing = modeScripts(videoType);
  const matchedExisting = matchExistingModeScripts(items, existing);
  const otherScripts = state.scripts.filter((script) => script.videoType !== videoType);
  const key = settingsKeyForVideoType(videoType);
  const nextScripts = items.map((text, index) => {
    const previous = matchedExisting[index];
    const title = clean(previous?.title)
      || firstTitleFromText(text, `${videoType}任务 ${index + 1}`);
    return {
      ...(previous || {}),
      id: previous?.id || `manual_${key}_${Date.now()}_${index + 1}`,
      topicId: previous?.topicId || "",
      title,
      subtitle: previous?.subtitle || "",
      content: text,
      videoType,
      voice: previous?.voice || "默认知性男声",
      cover: previous?.cover || "商务可信封面",
      coverText: previous?.coverText || "",
      status: previous?.status || "waiting",
    };
  });
  state.scripts = [...otherScripts, ...nextScripts];
  updateSummary();
  updateMetrics();
  renderVideoModes();
  return nextScripts;
}

function insertAtCursor(textarea, text) {
  const start = textarea.selectionStart ?? textarea.value.length;
  const end = textarea.selectionEnd ?? textarea.value.length;
  textarea.value = `${textarea.value.slice(0, start)}${text}${textarea.value.slice(end)}`;
  textarea.focus();
  const cursor = start + text.length;
  textarea.setSelectionRange(cursor, cursor);
}

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(reader.error || new Error("读取文件失败"));
    reader.readAsDataURL(file);
  });
}

function druckerItemsToText(items) {
  return (Array.isArray(items) ? items : [])
    .map((item) => clean(item?.text))
    .filter(Boolean)
    .join(TASK_SEPARATOR);
}

function syncDruckerItemsToScripts(videoType, items) {
  const existing = modeScripts(videoType);
  const existingByIndex = new Map(existing.map((script, index) => [index, script]));
  const otherScripts = state.scripts.filter((script) => script.videoType !== videoType);
  const key = settingsKeyForVideoType(videoType);
  const nextScripts = (Array.isArray(items) ? items : [])
    .map((item, index) => {
      const text = clean(item?.text);
      if (!text) return null;
      const previous = existingByIndex.get(index);
      return {
        ...(previous || {}),
        id: previous?.id || `manual_${key}_${Date.now()}_${index + 1}`,
        topicId: previous?.topicId || "",
        title: clean(item?.title) || previous?.title || firstTitleFromText(text, `德鲁克任务 ${index + 1}`),
        subtitle: clean(item?.subtitle) || previous?.subtitle || "",
        content: text,
        videoType,
        voice: previous?.voice || "默认知性男声",
        cover: previous?.cover || "商务可信封面",
        status: previous?.status || "waiting",
      };
    })
    .filter(Boolean);
  state.scripts = [...otherScripts, ...nextScripts];
  updateSummary();
  updateMetrics();
  renderVideoModes();
  return nextScripts;
}

async function parseTextUpload(input) {
  const file = input.files?.[0];
  if (!file) return;
  const mode = input.dataset.uploadText || state.activeVideoType;
  const isDruckerUpload = settingsKeyForVideoType(mode) === "drucker";
  try {
    if (isDruckerUpload && !file.name.toLowerCase().endsWith(".xlsx")) {
      throw new Error("德鲁克批量上传仅支持 XLSX 表格");
    }
    const endpoint = isDruckerUpload ? "/api/text/parse-drucker-xlsx" : "/api/text/parse";
    const dataUrl = await fileToDataUrl(file);
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fileName: file.name, dataUrl }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.ok) throw new Error(data.error || `HTTP ${response.status}`);
    const textarea = document.querySelector(`[data-mode-text="${CSS.escape(mode)}"]`);
    if (isDruckerUpload) {
      const items = Array.isArray(data.items) ? data.items : [];
      if (textarea) textarea.value = druckerItemsToText(items);
      syncDruckerItemsToScripts(mode, items);
    } else {
      if (textarea) textarea.value = data.text || "";
      syncModeTextToScripts(mode, data.text || "");
    }
    logEvent("文案文件已导入", `${file.name} 已同步到 ${mode}。`);
    renderVideoRows();
  } catch (error) {
    logEvent("文案文件导入失败", error.message || "请检查文件格式，目前支持 TXT/XLSX/DOCX。");
  } finally {
    input.value = "";
  }
}

function activeModeJobs() {
  return activeVideoJobsForType(state.activeVideoType);
}

function jobVideoKind(job) {
  if (!job) return "";
  const explicitKind = normalizeRecordVideoKind(job.kind || "");
  if (explicitKind) return explicitKind;
  const script = state.scripts.find((item) => item.id === job.scriptId);
  return clientVideoKind(job.videoType || script?.videoType || "");
}

function activeVideoJobs() {
  return Object.values(state.druckerJob.jobs || {}).filter((job) => {
    if (!job?.jobId && job?.status !== "submitting" && job?.status !== "queued") return false;
    return !isDruckerDone(job.status) && !isDruckerFailed(job.status);
  });
}

function activeVideoJobsForKind(kind) {
  const targetKind = normalizeRecordVideoKind(kind || "");
  if (!targetKind) return [];
  return activeVideoJobs().filter((job) => jobVideoKind(job) === targetKind);
}

function activeVideoJobsForType(videoType) {
  return activeVideoJobsForKind(clientVideoKind(videoType));
}

function activeOtherVideoKinds(kind) {
  const targetKind = normalizeRecordVideoKind(kind || "");
  const kinds = new Set();
  activeVideoJobs().forEach((job) => {
    const jobKind = jobVideoKind(job);
    if (jobKind && jobKind !== targetKind) kinds.add(jobKind);
  });
  return Array.from(kinds);
}

async function loadProjectQueue() {
  try {
    const saved = JSON.parse(localStorage.getItem(PROJECT_QUEUE_STORAGE_KEY) || "{}");
    state.projectQueue.scheduledAt = String(saved.scheduledAt || "");
    const response = await fetch("/api/video-projects", { cache: "no-store" });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.ok) throw new Error(data.error || `HTTP ${response.status}`);
    state.projectQueue.items = (Array.isArray(data.projects) ? data.projects : []).map((item) => {
      const runtime = item.runtime && typeof item.runtime === "object" ? item.runtime : {};
      return {
        id: String(item.id || ""),
        projectName: String(item.projectName || item.id || "未命名项目"),
        taskCount: Number(item.taskCount || runtime.total || 0),
        activeVideoType: String(item.activeVideoType || ""),
        status: String(runtime.status || "queued"),
        message: String(runtime.message || "已保存"),
        jobId: String(runtime.jobId || ""),
        outputDir: String(runtime.outputDir || ""),
        outputCandidates: queueOutputCandidates({
          projectName: String(item.projectName || item.id || "未命名项目"),
          jobId: String(runtime.jobId || ""),
          outputDir: String(runtime.outputDir || ""),
        }),
        completed: Number(runtime.completed || 0),
        failed: Number(runtime.failed || 0),
        running: Number(runtime.running || 0),
        pending: Number(runtime.pending || 0),
        total: Number(runtime.total || item.taskCount || 0),
        startedAt: Number(runtime.startedAt || 0),
        finishedAt: Number(runtime.finishedAt || 0),
        tasks: Array.isArray(runtime.tasks) ? runtime.tasks.map(normalizeQueueProjectTask) : [],
      };
    }).filter((item) => item.id);
    await enrichProjectQueueTaskDetails();
    restoreProjectQueueSchedule();
    renderProjectQueue();
  } catch (error) {
    setQueueMessage(error.message || "读取项目队列失败");
  }
}

function persistProjectQueue() {
  localStorage.setItem(PROJECT_QUEUE_STORAGE_KEY, JSON.stringify({ scheduledAt: state.projectQueue.scheduledAt }));
}

async function enrichProjectQueueTaskDetails() {
  const hasItemsNeedingHistory = state.projectQueue.items.some((item) => {
    const jobIds = splitResultJobIds(item.jobId);
    return jobIds.length || ["queued", "pending"].includes(String(item.status || "").toLowerCase());
  });
  if (!hasItemsNeedingHistory) return;
  try {
    const response = await fetch(`/api/video/task-records?days=${VIDEO_HISTORY_RECENT_DAYS}`, { cache: "no-store" });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || `HTTP ${response.status}`);
    const records = Array.isArray(data.records) ? data.records : [];
    const recordsByJob = new Map(records.map((record) => [String(record?.jobId || ""), record]).filter(([jobId]) => jobId));
    const itemsWithJobs = state.projectQueue.items.filter((item) => splitResultJobIds(item.jobId).length);
    itemsWithJobs.forEach((item) => {
      const matchedRecords = splitResultJobIds(item.jobId).map((jobId) => recordsByJob.get(jobId)).filter(Boolean);
      const tasks = matchedRecords.flatMap((record) => queueTasksFromRecord(record));
      if (tasks.length) item.tasks = renumberDuplicateQueueTasks(tasks);
      if (matchedRecords.length) mergeQueueItemRuntimeFromRecords(item, matchedRecords);
    });
    const itemsWithoutJobs = state.projectQueue.items.filter((item) => {
      const status = String(item.status || "").toLowerCase();
      return !splitResultJobIds(item.jobId).length && ["queued", "pending"].includes(status);
    });
    for (const item of itemsWithoutJobs) {
      await backfillQueueItemRuntimeFromHistory(item, records);
    }
  } catch (error) {
    // The project summary still works if the detail endpoint is temporarily unavailable.
  }
}

function mergeQueueItemRuntimeFromRecords(item, records = []) {
  const uniqueRecords = [];
  const seen = new Set();
  records.forEach((record) => {
    const key = String(record?.jobId || record?.recordId || record?.id || "");
    if (key && seen.has(key)) return;
    if (key) seen.add(key);
    uniqueRecords.push(record);
  });
  if (!item || !uniqueRecords.length) return;
  const statuses = uniqueRecords.map((record) => String(record?.status || record?.snapshot?.status || "").toLowerCase());
  const activeStatuses = new Set(["queued", "pending", "submitting", "checking", "processing", "retrying", "syncing", "running"]);
  const cancelledStatuses = new Set(["cancelled", "canceled", "interrupted"]);
  if (statuses.some((status) => activeStatuses.has(status))) {
    item.status = "running";
  } else if (statuses.length && statuses.every((status) => ["completed", "finished", "done", "success"].includes(status))) {
    item.status = "completed";
  } else if (statuses.some((status) => cancelledStatuses.has(status))) {
    item.status = "cancelled";
  } else if (statuses.some(Boolean)) {
    item.status = "failed";
  }
  const messageRecord = uniqueRecords.find((record) => clean(record?.message || record?.snapshot?.message));
  if (messageRecord) item.message = String(messageRecord.message || messageRecord.snapshot?.message || item.message || "");
  const jobIds = uniqueStrings(uniqueRecords.map((record) => record?.jobId || record?.snapshot?.jobId).filter(Boolean));
  if (jobIds.length) item.jobId = jobIds.join(",");
  const outputRecord = uniqueRecords.find((record) => clean(record?.outputDir || record?.snapshot?.outputDir));
  if (outputRecord) item.outputDir = String(outputRecord.outputDir || outputRecord.snapshot?.outputDir || item.outputDir || "");
  if (Array.isArray(item.tasks) && item.tasks.length) {
    const runningStatuses = new Set(["submitting", "checking", "processing", "retrying", "syncing", "running"]);
    const cancelledQueueItem = ["cancelled", "canceled", "interrupted"].includes(String(item.status || "").toLowerCase());
    item.total = Math.max(Number(item.total || 0), item.tasks.length);
    item.completed = item.tasks.filter((task) => isDruckerDone(task.status)).length;
    item.failed = cancelledQueueItem
      ? Math.max(Number(item.failed || 0), ...uniqueRecords.map((record) => Number(record?.failed || record?.snapshot?.failed || 0)))
      : item.tasks.filter((task) => isDruckerFailed(task.status)).length;
    item.running = cancelledQueueItem ? 0 : item.tasks.filter((task) => runningStatuses.has(String(task.status || "").toLowerCase())).length;
    item.pending = cancelledQueueItem ? 0 : Math.max(item.total - item.completed - item.failed - item.running, 0);
    return;
  }
  item.total = Math.max(Number(item.total || 0), ...uniqueRecords.map((record) => Number(record?.total || record?.snapshot?.total || 0)));
  item.completed = Math.max(Number(item.completed || 0), ...uniqueRecords.map((record) => Number(record?.completed || record?.snapshot?.completed || 0)));
  item.failed = Math.max(Number(item.failed || 0), ...uniqueRecords.map((record) => Number(record?.failed || record?.snapshot?.failed || 0)));
  item.running = item.status === "running" ? Math.max(Number(item.running || 0), 1) : 0;
  item.pending = Math.max(item.total - item.completed - item.failed - item.running, 0);
}

async function loadQueueProjectPayloadForMatching(item) {
  if (!item?.id) return null;
  try {
    const response = await fetch(`/api/video-projects/${encodeURIComponent(item.id)}/payload`, { cache: "no-store" });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.ok) return null;
    return data.project || null;
  } catch {
    return null;
  }
}

function queueProjectMatchesRecordBySubmission(item, project, record) {
  const scripts = Array.isArray(project?.scripts) ? project.scripts : [];
  if (!item || !scripts.length || !record) return false;
  const submission = videoHistorySubmissionPayload(record);
  const recordProjectName = clean(submission.projectName || submission.title || "");
  if (recordProjectName && clean(item.projectName) && recordProjectName !== clean(item.projectName)) return false;
  const itemKind = clientVideoKind(item.activeVideoType || project.activeVideoType || "");
  const recordKind = normalizeRecordVideoKind(record.taskType || record.snapshot?.taskType || clientVideoKind(submission.videoType || ""));
  if (itemKind && recordKind && itemKind !== recordKind) return false;
  const rawItems = Array.isArray(submission.items) && submission.items.length
    ? submission.items
    : Array.isArray(record.snapshot?.items) ? record.snapshot.items : [];
  if (!rawItems.length || rawItems.length !== scripts.length) return false;
  return scripts.every((script, index) => {
    const rawItem = rawItems[index] || {};
    return normalizedContentFingerprint(script.content || script.text) === normalizedContentFingerprint(rawItem.text || rawItem.content || rawItem.wenan);
  });
}

async function backfillQueueItemRuntimeFromHistory(item, records = []) {
  if (!item || splitResultJobIds(item.jobId).length) return false;
  const project = await loadQueueProjectPayloadForMatching(item);
  if (!project) return false;
  const matched = records.filter((record) => queueProjectMatchesRecordBySubmission(item, project, record));
  if (!matched.length) return false;
  mergeQueueItemRuntimeFromRecords(item, [matched[0]]);
  await saveQueueRuntime(item);
  return true;
}

function queueTasksFromRecord(record = {}) {
  const snapshot = record.snapshot && typeof record.snapshot === "object" ? record.snapshot : {};
  const rawItems = Array.isArray(snapshot.items) ? snapshot.items : [];
  return rawItems.map((item, index) => {
    const status = item?.status || record.status || "pending";
    return normalizeQueueProjectTask({
      index: item?.index || index + 1,
      title: queueRecordItemTitle(item, index),
      status,
      message: item?.message || "",
      failureReason: isDruckerDone(status) ? "" : item?.error || "",
      currentStep: "",
      outputPath: queueRecordOutputPath(item),
      steps: Array.isArray(item?.steps) ? item.steps.map((step, stepIndex) => ({
        key: step?.key || `step_${stepIndex + 1}`,
        name: step?.name || `步骤 ${stepIndex + 1}`,
        status: queueStepStatus(step?.status),
        message: step?.error || step?.message || "",
      })) : [],
    }, index);
  });
}

function queueRecordItemTitle(item = {}, index = 0) {
  const raw = String(item.title || item.text || `任务 ${index + 1}`).replace(/\s+/g, " ").trim();
  return raw.slice(0, 90) || `任务 ${index + 1}`;
}

function queueStepStatus(status) {
  const value = String(status || "").toLowerCase();
  if (["completed", "complete", "finished", "done", "success"].includes(value)) return "done";
  if (["failed", "error", "cancelled", "canceled"].includes(value)) return "failed";
  if (["running", "processing", "retrying", "submitting", "checking", "syncing"].includes(value)) return "running";
  return "waiting";
}

function queueRecordOutputPath(item = {}) {
  const outputs = Array.isArray(item.outputs) ? item.outputs : [];
  for (const output of outputs) {
    const value = output?.path || output?.url || "";
    if (value) return String(value);
  }
  const steps = Array.isArray(item.steps) ? item.steps : [];
  for (const step of steps) {
    const stepOutputs = Array.isArray(step?.outputs) ? step.outputs : [];
    for (const output of stepOutputs) {
      const value = output?.path || output?.url || "";
      if (value) return String(value);
    }
  }
  return "";
}

function renumberDuplicateQueueTasks(tasks) {
  const indexes = tasks.map((task) => Number(task.index || 0));
  if (new Set(indexes).size === indexes.length) return tasks;
  return tasks.map((task, index) => ({ ...task, index: index + 1 }));
}

function captureCurrentProjectSnapshot(projectName) {
  collectVideoSettingsFromPanel();
  const selectedScripts = modeScripts(state.activeVideoType);
  return {
    projectName,
    activeVideoType: state.activeVideoType,
    videoSettings: {
      ...cloneVideoSettings(state.videoSettings),
      spoken: {
        ...cloneVideoSettings(state.videoSettings.spoken || {}),
        aiEdit: normalizeClientAiEditSettings(state.videoSettings.spoken?.aiEdit),
      },
    },
    scripts: selectedScripts.map((script) => ({
      id: script.id,
      topicId: script.topicId || "",
      title: script.title,
      subtitle: script.subtitle || "",
      content: script.content,
      videoType: script.videoType || state.activeVideoType,
      voice: script.voice || "默认知性男声",
      cover: script.cover || "商务可信封面",
      coverText: script.coverText || "",
      aiEditOverride: script.aiEditOverride?.mode === "custom" ? cloneVideoSettings(script.aiEditOverride) : { mode: "inherit" },
      status: "waiting",
      citations: Array.isArray(script.citations) ? script.citations : [],
    })),
  };
}

async function saveCurrentProjectToQueue() {
  const projectName = clean($("queueProjectNameSingle")?.value) || clean($("queueProjectName")?.value);
  const selectedScripts = modeScripts(state.activeVideoType);
  if (!projectName) {
    setQueueMessage("请先填写项目名");
    return;
  }
  if (!selectedScripts.length) {
    setQueueMessage(`当前没有${state.activeVideoType}任务，请先输入或生成对应文案`);
    return;
  }
  try {
    setQueueMessage("保存项目中...");
    const response = await fetch("/api/video-projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        projectName,
        project: captureCurrentProjectSnapshot(projectName),
      }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.ok) throw new Error(data.error || `HTTP ${response.status}`);
    if ($("queueProjectName")) $("queueProjectName").value = "";
    if ($("queueProjectNameSingle")) $("queueProjectNameSingle").value = "";
    await loadProjectQueue();
    state.videoWorkspaceTab = "queue";
    renderVideoRows();
    setQueueMessage(`项目已保存：${state.activeVideoType} ${selectedScripts.length} 条`);
    logEvent("项目已保存", `已保存到批量项目队列：${projectName}；类型：${state.activeVideoType}；任务 ${selectedScripts.length} 条。`);
  } catch (error) {
    setQueueMessage(error.message || "项目保存失败");
    logEvent("项目保存失败", error.message || "请检查当前文案任务。");
  }
}

function restoreProjectSnapshot(project, projectId = "") {
  state.activeVideoType = project.activeVideoType || "口播视频";
  state.videoSettings = cloneVideoSettings({
    ...defaultVideoSettings,
    ...(project.videoSettings || {}),
  });
  state.videoSettingsSavedAt = Date.now();
  state.videoSettings.spoken = {
    ...(defaultVideoSettings.spoken || {}),
    ...(state.videoSettings.spoken || {}),
    aiEdit: normalizeClientAiEditSettings(state.videoSettings.spoken?.aiEdit),
  };
  state.scripts = (Array.isArray(project.scripts) ? project.scripts : []).map((script, index) => ({
    id: script.id || `queue_script_${Date.now()}_${index + 1}`,
    topicId: script.topicId || "",
    title: script.title || `项目任务 ${index + 1}`,
    subtitle: script.subtitle || "",
    content: script.content || "",
    videoType: script.videoType || state.activeVideoType,
    voice: script.voice || "默认知性男声",
    cover: script.cover || "商务可信封面",
    coverText: script.coverText || "",
    aiEditOverride: script.aiEditOverride?.mode === "custom" ? cloneVideoSettings(script.aiEditOverride) : { mode: "inherit" },
    status: "waiting",
    citations: Array.isArray(script.citations) ? script.citations : [],
  }));
  state.druckerJob.jobs = {};
  state.druckerJob.id = null;
  state.druckerJob.outputDir = "";
  state.projectQueue.currentProjectId = projectId;
  state.publish.autoSubmitted = false;
}

function scriptVideoTypes(scripts) {
  return Array.from(new Set((Array.isArray(scripts) ? scripts : [])
    .map((script) => script?.videoType || state.activeVideoType || "口播视频")
    .filter(Boolean)));
}

function assertSingleVideoTypeBatch(scripts) {
  const types = scriptVideoTypes(scripts);
  if (types.length <= 1) return types[0] || state.activeVideoType || "口播视频";
  throw new Error(`一个项目不能混合多种视频形式：${types.join("、")}。请按视频形式分开保存项目后再生成。`);
}

function queueRuntimePayload(item) {
  return {
    status: item.status || "queued",
    message: item.message || "",
    jobId: item.jobId || "",
    outputDir: item.outputDir || "",
    completed: Number(item.completed || 0),
    failed: Number(item.failed || 0),
    running: Number(item.running || 0),
    pending: Number(item.pending || 0),
    total: Number(item.total || item.taskCount || 0),
    startedAt: Number(item.startedAt || 0),
    finishedAt: Number(item.finishedAt || 0),
  };
}

function syncQueueItemFromSubmittedJobs(item) {
  if (!item) return;
  const jobs = Object.values(state.druckerJob.jobs || {}).filter(Boolean);
  const jobIds = uniqueStrings([
    state.druckerJob.id,
    ...jobs.map((job) => job.jobId),
  ].filter(Boolean));
  if (jobIds.length) item.jobId = jobIds.join(",");
  const outputDir = state.druckerJob.outputDir || jobs.find((job) => job.outputDir)?.outputDir || "";
  if (outputDir) item.outputDir = outputDir;
  item.status = "running";
  item.completed = jobs.filter((job) => isDruckerDone(job.status)).length;
  item.failed = jobs.filter((job) => isDruckerFailed(job.status)).length;
  item.running = Math.max(1, jobs.filter((job) => !isDruckerDone(job.status) && !isDruckerFailed(job.status)).length || 1);
  item.total = Math.max(Number(item.total || 0), jobs.length || state.scripts.length || 0);
  item.pending = Math.max(item.total - item.completed - item.failed - item.running, 0);
  item.message = item.jobId ? `已提交生成任务：${item.jobId}` : (item.message || "已提交生成任务");
}

async function saveQueueRuntime(item) {
  if (!item?.id) return;
  await fetch(`/api/video-projects/${encodeURIComponent(item.id)}/runtime`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(queueRuntimePayload(item)),
  }).catch(() => {});
}

function canRunQueueItem(item) {
  return !["running", "completed", "paused"].includes(String(item.status || ""));
}

async function startProjectQueue() {
  if (state.projectQueue.running) return;
  const runnable = state.projectQueue.items.filter(canRunQueueItem);
  if (!runnable.length) {
    setQueueMessage("没有可运行项目");
    return;
  }
  const confirmed = window.confirm(`确认开始批量项目队列吗？\n将按顺序提交 ${runnable.length} 个项目到本地视频生成引擎，开始真实生成视频。`);
  if (!confirmed) return;
  state.projectQueue.running = true;
  state.projectQueue.activeProjectId = "";
  runnable.forEach((item) => {
    item.status = "queued";
    item.message = "等待中";
    item.jobId = "";
    item.outputDir = "";
    item.completed = 0;
    item.failed = 0;
    item.running = 0;
    item.total = item.taskCount || item.total || 0;
    item.pending = item.total;
    item.startedAt = 0;
    item.finishedAt = 0;
    saveQueueRuntime(item);
  });
  setQueueMessage("准备开始");
  renderProjectQueue();
  runNextProjectQueueItem();
}

async function runNextProjectQueueItem() {
  if (!state.projectQueue.running || state.projectQueue.activeProjectId) return;
  const next = state.projectQueue.items.find((item) => item.status === "queued");
  if (!next) {
    const pausedCount = state.projectQueue.items.filter((item) => String(item.status || "") === "paused").length;
    state.projectQueue.running = false;
    setQueueMessage(pausedCount ? `队列已停住，还有 ${pausedCount} 个项目已暂停` : "全部完成");
    renderProjectQueue();
    return;
  }
  try {
    const response = await fetch(`/api/video-projects/${encodeURIComponent(next.id)}/payload`, { cache: "no-store" });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.ok) throw new Error(data.error || `HTTP ${response.status}`);
    restoreProjectSnapshot(data.project || {}, next.id);
    const projectVideoType = assertSingleVideoTypeBatch(state.scripts);
    next.status = "running";
    next.message = `正在提交到 V12：${projectVideoType}`;
    next.startedAt = Date.now();
    next.finishedAt = 0;
    next.total = state.scripts.length;
    state.projectQueue.activeProjectId = next.id;
    setQueueMessage(`生成中：${next.projectName}`);
    await saveQueueRuntime(next);
    renderAll();
    const submitted = await submitVideoBatch(state.scripts, `${next.projectName} 项目`, { skipConfirm: true, fromQueue: true });
    if (!submitted) {
      finalizeActiveQueueProject({ failed: true, message: "项目提交失败" });
    } else {
      syncQueueItemFromSubmittedJobs(next);
      await saveQueueRuntime(next);
      renderProjectQueue();
    }
  } catch (error) {
    next.status = "failed";
    next.message = error.message || "项目运行失败";
    next.finishedAt = Date.now();
    state.projectQueue.activeProjectId = "";
    await saveQueueRuntime(next);
    renderProjectQueue();
    window.setTimeout(runNextProjectQueueItem, 800);
  }
}

function finalizeActiveQueueProject(options = {}) {
  const item = state.projectQueue.items.find((entry) => entry.id === state.projectQueue.activeProjectId);
  if (!item) return;
  const jobs = Object.values(state.druckerJob.jobs || {});
  const done = jobs.filter((job) => isDruckerDone(job.status)).length;
  const failed = jobs.filter((job) => isDruckerFailed(job.status)).length;
  item.completed = done;
  item.failed = options.failed ? Math.max(1, failed) : failed;
  item.total = jobs.length || item.total || item.taskCount || 0;
  item.running = 0;
  item.pending = 0;
  item.outputDir = jobs.find((job) => job.outputDir)?.outputDir || state.druckerJob.outputDir || item.outputDir || "";
  item.jobId = jobs.find((job) => job.jobId)?.jobId || item.jobId || "";
  item.finishedAt = Date.now();
  item.status = options.failed || item.failed > 0 ? "failed" : "completed";
  item.message = options.message || (item.status === "completed" ? "all items finished" : summarizeQueueFailureReason(jobs));
  state.projectQueue.activeProjectId = "";
  saveQueueRuntime(item);
  renderProjectQueue();
  if (state.projectQueue.running) {
    window.setTimeout(runNextProjectQueueItem, 900);
  }
}

function scheduleProjectQueue() {
  const value = $("queueScheduleAt")?.value || "";
  if (!value) {
    setQueueMessage("请先选择定时时间");
    return;
  }
  const when = new Date(value);
  const delay = when.getTime() - Date.now();
  if (!Number.isFinite(delay) || delay <= 0) {
    setQueueMessage("定时时间必须晚于当前时间");
    return;
  }
  cancelProjectQueueSchedule({ keepInput: true });
  state.projectQueue.scheduledAt = when.toISOString();
  state.projectQueue.scheduleTimer = window.setTimeout(() => {
    state.projectQueue.scheduledAt = "";
    state.projectQueue.scheduleTimer = null;
    persistProjectQueue();
    startProjectQueue();
  }, delay);
  persistProjectQueue();
  setQueueMessage("已设置定时");
  renderProjectQueue();
}

function cancelProjectQueueSchedule(options = {}) {
  if (state.projectQueue.scheduleTimer) {
    window.clearTimeout(state.projectQueue.scheduleTimer);
    state.projectQueue.scheduleTimer = null;
  }
  state.projectQueue.scheduledAt = "";
  if (!options.keepInput && $("queueScheduleAt")) $("queueScheduleAt").value = "";
  persistProjectQueue();
  renderProjectQueue();
}

function restoreProjectQueueSchedule() {
  if (!state.projectQueue.scheduledAt || state.projectQueue.scheduleTimer) return;
  const delay = new Date(state.projectQueue.scheduledAt).getTime() - Date.now();
  if (!Number.isFinite(delay) || delay <= 0) {
    state.projectQueue.scheduledAt = "";
    persistProjectQueue();
    return;
  }
  state.projectQueue.scheduleTimer = window.setTimeout(() => {
    state.projectQueue.scheduledAt = "";
    state.projectQueue.scheduleTimer = null;
    persistProjectQueue();
    startProjectQueue();
  }, delay);
}

function setQueueMessage(message) {
  state.projectQueue.message = message;
  const badge = $("queueStatusBadge");
  if (badge) badge.textContent = message || "未开始";
}

function formatQueueTime(timestamp) {
  const value = Number(timestamp || 0);
  if (!value) return "未开始";
  return new Date(value).toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit", hour12: false });
}

function formatQueueDuration(milliseconds) {
  const totalSeconds = Math.max(0, Math.floor(Number(milliseconds || 0) / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (hours > 0) return `${hours}小时${minutes}分${seconds}秒`;
  if (minutes > 0) return `${minutes}分${seconds}秒`;
  return `${seconds}秒`;
}

function queueStatusLabel(status) {
  return {
    queued: "排队中",
    paused: "已暂停",
    running: "生成中",
    completed: "已完成",
    cancelled: "已取消",
    canceled: "已取消",
    interrupted: "已中断",
    failed: "失败",
  }[String(status || "")] || "等待中";
}

function queueItemRunning(item) {
  const explicit = Number(item.running || 0);
  if (explicit > 0) return explicit;
  const status = String(item.status || "").toLowerCase();
  const total = queueItemTotal(item);
  const completed = queueItemCompleted(item);
  const failed = queueItemFailed(item);
  const explicitPending = Number(item.pending || 0);
  if (status === "running" && explicitPending > 0) {
    return Math.max(total - completed - failed - explicitPending, 0);
  }
  if (status === "running" && total > completed + failed) {
    return 1;
  }
  return 0;
}

function queueItemPending(item) {
  const explicit = Number(item.pending || 0);
  if (explicit > 0) return explicit;
  const total = queueItemTotal(item);
  return Math.max(total - queueItemCompleted(item) - queueItemFailed(item) - queueItemRunning(item), 0);
}

function queueProjectSummary(item) {
  const status = String(item.status || "queued").toLowerCase();
  let total = queueItemTotal(item);
  let completed = queueItemCompleted(item);
  let failed = queueItemFailed(item);
  let running = queueItemRunning(item);
  let pending = queueItemPending(item);
  if (status === "paused") {
    return { status: "paused", badge: "warning", label: "已暂停", total, completed, failed, running: 0, pending };
  }
  if (["cancelled", "canceled", "interrupted"].includes(status)) {
    return { status: "cancelled", badge: "failed", label: "已取消", total, completed, failed, running: 0, pending: 0 };
  }
  const liveCounts = currentQueueProjectLiveCounts(item);
  if (liveCounts) {
    total = Math.max(total, liveCounts.total);
    completed = Math.max(completed, liveCounts.completed);
    failed = Math.max(failed, liveCounts.failed);
    running = running || liveCounts.running;
    pending = Math.max(total - completed - failed - running, 0);
  }
  const hasStarted = Number(item.startedAt || 0) > 0;
  if (failed > 0 && completed + failed >= total && total > 0) {
    return { status: "failed", badge: "failed", label: failed === total ? "失败" : "部分失败", total, completed, failed, running: 0, pending: 0 };
  }
  if (completed >= total && total > 0 && failed === 0) {
    return { status: "completed", badge: "done", label: "已完成", total, completed, failed: 0, running: 0, pending: 0 };
  }
  if (running > 0 || (status === "running" && hasStarted)) {
    const safeRunning = running || 1;
    const safePending = Math.max(total - completed - failed - safeRunning, 0);
    return { status: "running", badge: "running", label: "生成中", total, completed, failed, running: safeRunning, pending: safePending };
  }
  if (status === "failed") {
    return { status: "failed", badge: "failed", label: "失败", total, completed, failed: failed || 1, running: 0, pending: Math.max(total - completed - (failed || 1), 0) };
  }
  return { status: "queued", badge: "waiting", label: "排队中", total, completed, failed, running: 0, pending };
}

function currentQueueProjectLiveCounts(item) {
  if (!item || !state.scripts.length || !isSameAsCurrentResultProject(item)) return null;
  const statuses = state.scripts.map((script) => {
    const job = currentVideoJobForScript(script) || {};
    return String(job.status || script.status || "waiting").toLowerCase();
  });
  const completed = statuses.filter((status) => isDruckerDone(status)).length;
  const failed = statuses.filter((status) => isDruckerFailed(status)).length;
  const runningStatuses = ["running", "queued", "submitting", "checking", "processing", "retrying", "syncing"];
  const running = statuses.filter((status) => runningStatuses.includes(status)).length;
  return {
    total: Math.max(state.scripts.length, statuses.length),
    completed,
    failed,
    running,
  };
}

function queueTimeLabel(item, summary = queueProjectSummary(item)) {
  const startedAt = Number(item.startedAt || 0);
  if (!startedAt) return "未开始";
  const status = String(summary.status || item.status || "").toLowerCase();
  const endAt = Number(item.finishedAt || 0) || (status === "running" ? Date.now() : 0);
  if (!endAt) return `开始 ${formatQueueTime(startedAt)}`;
  const duration = formatQueueDuration(endAt - startedAt);
  const durationLabel = status === "completed" || status === "failed" ? "耗时" : status === "running" ? "已运行" : "等待中";
  return `开始 ${formatQueueTime(startedAt)} · ${durationLabel} ${duration}`;
}

function renderProjectQueue() {
  const list = $("queueList");
  if (!list) return;
  const hasRunnable = state.projectQueue.items.some(canRunQueueItem);
  $("queueStartBtn").disabled = state.projectQueue.running || !hasRunnable;
  $("queueCancelScheduleBtn").hidden = !state.projectQueue.scheduledAt;
  const hint = $("queueHint");
  if (hint) {
    hint.textContent = state.projectQueue.scheduledAt
      ? `已设置定时：${new Date(state.projectQueue.scheduledAt).toLocaleString("zh-CN", { hour12: false })}。到点自动开始，请保持电脑和本页面打开。`
      : "定时开始需保持本页打开。";
  }
  if (!state.projectQueue.items.length) {
    list.innerHTML = '<div class="queue-card">暂无项目。先配置好视频内容和参数，再填写项目名并保存。</div>';
    updateBatchGenerationSummary();
    renderResults();
    return;
  }
  list.innerHTML = state.projectQueue.items.map((item, index) => {
    const status = String(item.status || "queued");
    const summary = queueProjectSummary(item);
    const progress = `${summary.total || item.taskCount || 0} 条；已完成 ${summary.completed}；生成中 ${summary.running}；等待 ${summary.pending}；失败 ${summary.failed}`;
    const failureMessage = status === "failed" && item.message ? normalizeFailureReasonLabel(item.message) : "";
    const outputButton = item.outputDir
      ? `<button class="mini-btn" data-queue-action="open-output" data-queue-id="${escapeHtml(item.id)}" type="button">打开本项目输出</button>`
      : `<button class="mini-btn" type="button" disabled title="生成后可打开本项目输出目录">本项目输出</button>`;
    const viewSubmissionButton = `<button class="mini-btn" data-queue-action="view-submission" data-queue-id="${escapeHtml(item.id)}" type="button">查看提交内容</button>`;
    const pauseButton = renderQueuePauseButton(item, summary);
    const retryButton = status === "failed" ? `<button class="mini-btn" data-queue-action="retry" data-queue-id="${escapeHtml(item.id)}" type="button">重新排队</button>` : "";
    const removeButton = summary.status !== "running" ? `<button class="mini-btn danger-btn" data-queue-action="remove" data-queue-id="${escapeHtml(item.id)}" type="button">删除项目</button>` : "";
    return `
      <article class="queue-card ${summary.status === "completed" ? "is-completed" : summary.status === "failed" ? "is-failed" : summary.status === "running" ? "is-running" : ""}">
        <div class="queue-card-top">
          <strong>${index + 1}. ${escapeHtml(item.projectName)}</strong>
          <span class="state-badge ${summary.badge}">${escapeHtml(summary.label)}</span>
        </div>
        <p>${escapeHtml(item.activeVideoType || "视频项目")}　${escapeHtml(progress)}　${status !== "failed" ? escapeHtml(item.message || "") : ""}</p>
        ${failureMessage ? `<p class="failure-reason">${escapeHtml(failureMessage)}</p>` : ""}
        <div class="queue-card-bottom">
          <div class="queue-actions">${pauseButton}${viewSubmissionButton}${outputButton}${retryButton}${removeButton}</div>
          <small>${escapeHtml(queueTimeLabel(item, summary))}</small>
        </div>
      </article>`;
  }).join("");
  updateBatchGenerationSummary();
  renderResults();
}

function renderQueuePauseButton(item, summary = queueProjectSummary(item)) {
  if (!item?.id) return "";
  if (summary.status === "paused") {
    return `<button class="mini-btn" data-queue-action="toggle-pause" data-queue-id="${escapeHtml(item.id)}" type="button">继续项目</button>`;
  }
  if (summary.status === "queued") {
    return `<button class="mini-btn" data-queue-action="toggle-pause" data-queue-id="${escapeHtml(item.id)}" type="button">暂停项目</button>`;
  }
  return "";
}

async function handleQueueAction(button) {
  const action = button.dataset.queueAction;
  const id = button.dataset.queueId;
  const item = state.projectQueue.items.find((entry) => entry.id === id);
  if (!item) return;
  if (action === "toggle-pause") {
    await toggleQueueProjectPaused(item);
    return;
  }
  if (action === "toggle-tasks") {
    state.queueProjectTasksExpanded[id] = !state.queueProjectTasksExpanded[id];
    renderResults();
    return;
  }
  if (action === "open-config" || action === "open-output") {
    const folders = action === "open-output" ? (item.outputCandidates?.length ? item.outputCandidates : [item.outputDir].filter(Boolean)) : [""];
    if (action === "open-output" && !folders.length) {
      setQueueMessage("这个项目还没有可打开的输出目录");
      return;
    }
    let lastMessage = "";
    for (const folder of folders) {
      const response = await fetch(`/api/video-projects/${encodeURIComponent(id)}/open`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ folder }),
      });
      const data = await response.json().catch(() => ({}));
      if (response.ok && data.ok) {
        setQueueMessage(action === "open-output" ? "已打开项目输出目录" : "已打开项目配置目录");
        return;
      }
      lastMessage = data.error || "打开文件夹失败";
    }
    setQueueMessage(lastMessage || "打开文件夹失败");
    return;
  }
  if (action === "regenerate") {
    await restoreQueueProjectForRegeneration(item);
    return;
  }
  if (action === "view-submission") {
    await restoreQueueProjectForRegeneration(item, { intent: "view-submission" });
    return;
  }
  if (action === "retry") {
    item.status = "queued";
    item.completed = 0;
    item.failed = 0;
    item.running = 0;
    item.pending = item.total || item.taskCount || 0;
    item.startedAt = 0;
    item.finishedAt = 0;
    item.message = "已重新加入队列";
    await saveQueueRuntime(item);
    renderProjectQueue();
    setQueueMessage("失败项目已重新排队");
    return;
  }
  if (action === "remove") {
    const confirmed = window.confirm(`确认删除项目“${item.projectName}”吗？\n只删除 AutoFlow 保存的项目包，不删除原始素材，也不删除已经生成的视频结果。`);
    if (!confirmed) return;
    const response = await fetch(`/api/video-projects/${encodeURIComponent(id)}`, { method: "DELETE" });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.ok) {
      setQueueMessage(data.error || "删除项目失败");
      return;
    }
    await loadProjectQueue();
    setQueueMessage("项目已删除");
  }
}

async function toggleQueueProjectPaused(item) {
  const status = String(item.status || "queued").toLowerCase();
  if (status === "paused") {
    item.status = "queued";
    item.message = "已继续，等待开始";
    item.finishedAt = 0;
    item.total = item.total || item.taskCount || 0;
    item.pending = Math.max(Number(item.pending || 0), Math.max(Number(item.total || item.taskCount || 0) - Number(item.completed || 0) - Number(item.failed || 0), 0));
    await saveQueueRuntime(item);
    setQueueMessage(`已继续项目：${item.projectName}`);
    logEvent("项目已继续", `${item.projectName} 已恢复到队列中，等待开始生成。`);
    renderProjectQueue();
    if (state.projectQueue.running && !state.projectQueue.activeProjectId) {
      window.setTimeout(runNextProjectQueueItem, 300);
    }
    return;
  }
  if (status === "running") {
    setQueueMessage("项目已提交生成，不能暂停；可在单条任务里取消。");
    logEvent("无法暂停项目", `${item.projectName} 已提交到本地视频引擎，不能用项目暂停冻结。`);
    return;
  }
  item.status = "paused";
  item.message = "已暂停，不会自动开始";
  item.total = item.total || item.taskCount || 0;
  item.running = 0;
  item.pending = Math.max(Number(item.pending || 0), Math.max(Number(item.total || item.taskCount || 0) - Number(item.completed || 0) - Number(item.failed || 0), 0));
  item.finishedAt = 0;
  await saveQueueRuntime(item);
  setQueueMessage(`已暂停项目：${item.projectName}`);
  logEvent("项目已暂停", `${item.projectName} 不会继续提交未开始的视频；已提交的视频任务不受影响。`);
  renderProjectQueue();
}

function queueOutputCandidates(item) {
  const outputDir = clean(item.outputDir);
  const candidates = [];
  const summaryDir = queueSummaryOutputPath(item);
  if (summaryDir) candidates.push(summaryDir);
  if (outputDir) candidates.push(outputDir);
  return uniqueStrings(candidates);
}

function queueSummaryOutputPath(item) {
  const outputDir = clean(item.outputDir);
  const jobIds = String(item.jobId || "").split(",").map((value) => value.trim()).filter(Boolean);
  if (!outputDir || jobIds.length <= 1) return "";
  const separator = outputDir.includes("\\") ? "\\" : "/";
  const parts = outputDir.replaceAll("/", separator).replaceAll("\\", separator).split(separator);
  if (parts[parts.length - 1] !== "video") return "";
  const stamp = jobIds[0].match(/^\d{8}_\d{4}/)?.[0] || "";
  if (!stamp) return "";
  return parts.slice(0, -1).concat(["video_projects", `${safeFolderName(item.projectName || "当前项目")}_${stamp}`]).join(separator);
}

async function restoreQueueProjectForRegeneration(item, options = {}) {
  if (!item?.id) return;
  const isViewSubmission = options.intent === "view-submission";
  try {
    setQueueMessage(isViewSubmission ? "正在打开提交内容..." : "正在恢复项目参数...");
    const response = await fetch(`/api/video-projects/${encodeURIComponent(item.id)}/payload`, { cache: "no-store" });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.ok) throw new Error(data.error || `HTTP ${response.status}`);
    restoreProjectSnapshot(data.project || {}, item.id);
    const restoredVideoTypes = state.scripts.map((script) => script.videoType).filter(Boolean);
    if (restoredVideoTypes.length && !state.scripts.some((script) => script.videoType === state.activeVideoType)) {
      state.activeVideoType = restoredVideoTypes[0];
    }
    state.videoTaskFilter = state.activeVideoType;
    state.videoWorkspaceTab = "single";
    const videoStepIndex = steps.findIndex((step) => step.id === "video");
    if (videoStepIndex >= 0) state.stepIndex = videoStepIndex;
    state.systemViewActive = false;
    state.analyticsViewActive = false;
    saveFlowState();
    saveUiState();
    renderAll();
    setQueueMessage(isViewSubmission ? "已打开提交内容，可在视频生成页查看。" : "已恢复项目参数，请确认后手动生成。");
    logEvent(
      isViewSubmission ? "已打开提交内容" : "已恢复再次生成参数",
      isViewSubmission
        ? `${item.projectName || "项目"} 已回到视频生成页，可查看当时提交的标题、文案和参数。`
        : `${item.projectName || "项目"} 已回到视频生成页，未自动开始生成。`,
    );
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  } catch (error) {
    setQueueMessage(error.message || (isViewSubmission ? "打开提交内容失败" : "恢复项目参数失败"));
    logEvent(isViewSubmission ? "打开提交内容失败" : "恢复项目参数失败", error.message || "请检查这个批量项目是否仍存在。");
  }
}

function collectVideoSettingsFromPanel() {
  const key = settingsKeyForVideoType(state.activeVideoType);
  const next = { ...(state.videoSettings[key] || {}) };
  document.querySelectorAll("[data-video-setting]").forEach((input) => {
    const name = input.dataset.videoSetting;
    if (!name) return;
    if (input.type === "checkbox") {
      next[name] = input.checked;
    } else if (input.type === "radio") {
      if (input.checked) next[name] = input.value;
    } else if (input.type === "number") {
      next[name] = Number(input.value || 0);
    } else {
      next[name] = input.value;
    }
  });
  if (next.coverEnabled) {
    ensureCoverDefaults(next, state.activeVideoType);
  }
  state.videoSettings[key] = next;
  state.videoSettingsSavedAt = Date.now();
  return next;
}

function buildDruckerPayload(script, clientTask = null) {
  const settingsKey = settingsKeyForVideoType(script.videoType || state.activeVideoType);
  const videoSettings = {
    ...(defaultVideoSettings[settingsKey] || {}),
    ...(state.videoSettings[settingsKey] || {}),
  };
  const titleResolution = resolvedVideoTitleForScript(script, 1);
  const cleanTitle = titleResolution.title;
  const cleanSubtitle = clean(script.subtitle).slice(0, 42) || clean(videoSettings.subtitle).slice(0, 42);
  const queueProjectName = currentQueueProjectName();
  const videoType = script.videoType || state.activeVideoType || "口播视频";
  const kind = clientVideoKind(videoType);
  const payload = {
    projectName: queueProjectName ? `AutoFlow-${queueProjectName}` : cleanTitle ? `AutoFlow-${cleanTitle}` : "AutoFlow",
    title: cleanTitle,
    subtitle: cleanSubtitle,
    text: clean(script.content),
    coverText: clean(script.coverText),
    videoType,
    kind,
    ipName: clean(videoSettings.ipName),
    videoSettings,
  };
  if (clientTask) payload.clientTask = clientTask;
  const singleItems = singleVideoAiEditItems(script, kind);
  if (singleItems) payload.items = singleItems;
  return payload;
}

function currentQueueProjectName() {
  if (!state.projectQueue.activeProjectId) return "";
  const item = state.projectQueue.items.find((entry) => entry.id === state.projectQueue.activeProjectId);
  return clean(item?.projectName || "");
}

function clientVideoKind(videoType) {
  const value = String(videoType || "").toLowerCase();
  if (value.includes("ppt")) return "ppt";
  if (value.includes("drucker") || value.includes("德鲁克")) return "drucker";
  if (value.includes("mix") || value.includes("仿真") || value.includes("混剪")) return "mix";
  return "spoken";
}

function createVideoDraftBatchId() {
  return `draft_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function videoScriptFingerprint(script = {}) {
  const source = [script.title, script.subtitle, script.content]
    .map((value) => clean(value).replace(/\s+/g, " "))
    .join("\n")
    .trim();
  let hash = 2166136261;
  for (let index = 0; index < source.length; index += 1) {
    hash ^= source.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return `copy_${(hash >>> 0).toString(36)}_${source.length}`;
}

function initializeVideoDraftScripts(scripts = [], draftBatchId = createVideoDraftBatchId()) {
  const batchId = clean(draftBatchId) || createVideoDraftBatchId();
  return scripts.map((script) => {
    const next = { ...script, draftBatchId: batchId };
    next.contentFingerprint = videoScriptFingerprint(next);
    next.status = "waiting";
    next.jobId = "";
    next.outputPath = "";
    next.failureReason = "";
    return next;
  });
}

function videoJobMatchesScript(job = {}, script = {}) {
  if (!job || !script) return false;
  const jobKind = clean(job.kind) || clientVideoKind(job.videoType);
  const scriptKind = clientVideoKind(script.videoType);
  return Boolean(
    clean(job.draftBatchId)
    && clean(script.draftBatchId)
    && clean(job.contentFingerprint)
    && clean(script.contentFingerprint)
    && clean(job.draftBatchId) === clean(script.draftBatchId)
    && clean(job.contentFingerprint) === clean(script.contentFingerprint)
    && jobKind === scriptKind
  );
}

function currentVideoJobForScript(script = {}) {
  const job = state.druckerJob.jobs?.[script.id] || null;
  return videoJobMatchesScript(job, script) ? job : null;
}

function videoRecordSubmission(record = {}) {
  return record.submission
    || record.snapshot?.submission
    || record.snapshot?.config?.submission
    || record.config?.submission
    || {};
}

function videoRecordMatchesDraft(record = {}, script = {}, itemIndex = 0) {
  const submission = videoRecordSubmission(record);
  const clientTask = submission?.clientTask;
  if (!clientTask || typeof clientTask !== "object") return false;
  const recordKind = normalizeRecordVideoKind(record.taskType || record.kind || clientTask.kind);
  const fingerprints = Array.isArray(clientTask.itemFingerprints) ? clientTask.itemFingerprints : [];
  return recordKind === clientVideoKind(script.videoType)
    && clean(clientTask.draftBatchId) === clean(script.draftBatchId)
    && clean(fingerprints[itemIndex]) === clean(script.contentFingerprint);
}

function buildVideoClientTaskMetadata(scripts = [], launchSource = "generate-current") {
  const first = scripts[0] || {};
  return {
    draftBatchId: clean(first.draftBatchId),
    itemFingerprints: scripts.map((script) => clean(script.contentFingerprint) || videoScriptFingerprint(script)),
    launchSource: clean(launchSource) || "generate-current",
    requestedAt: Date.now(),
    kind: clientVideoKind(first.videoType || state.activeVideoType),
  };
}

function resetVideoRunStateForNewDraft() {
  stopDruckerPolling();
  state.druckerJob.id = null;
  state.druckerJob.status = "idle";
  state.druckerJob.outputDir = "";
  state.druckerJob.latestProgressJob = null;
  state.druckerJob.jobs = {};
}

function videoTaskLaunchSourceText(launchSource = "") {
  const labels = {
    "generate-one": "生成本条视频",
    "generate-current": "生成当前视频",
    "generate-batch": "批量生成视频",
    "generate-all": "生成全部视频",
  };
  return labels[clean(launchSource)] || "视频生成";
}

function renderVideoTaskLaunchSource(job = {}) {
  if (!job?.jobId) return "";
  const startedAt = Number(job.launchedAt || 0);
  const timeText = startedAt > 0
    ? new Date(startedAt).toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" })
    : "";
  return `<small class="video-task-launch-source">启动：${escapeHtml(videoTaskLaunchSourceText(job.launchSource))}${timeText ? ` · ${escapeHtml(timeText)}` : ""}</small>`;
}

function cleanVideoTaskTitle(title, fallback = "", index = 1) {
  const cleaned = clean(title)
    .replace(/\s+/g, " ")
    .replace(/(?:[\s，,、]*(?:等|共)\s*\d+\s*条)+\s*$/g, "")
    .replace(/^[\s，,、]+|[\s，,、]+$/g, "");
  if (cleaned) return cleaned.slice(0, 90);
  const fallbackLine = clean(fallback).split(/\r?\n/)[0] || `任务 ${index}`;
  return fallbackLine.slice(0, 90);
}

function buildBatchVideoPayload(scripts, label = "", clientTask = null) {
  const first = scripts[0];
  const payload = buildDruckerPayload(first, clientTask);
  const isDruckerBatch = payload.kind === "drucker";
  payload.projectName = clean(currentResultProjectName()) || clean(currentQueueProjectName()) || clean(label) || payload.projectName;
  payload.title = isDruckerBatch ? payload.title : clean(label) || payload.title;
  payload.text = clean(first.content);
  payload.videoType = first.videoType || state.activeVideoType || "口播视频";
  payload.kind = clientVideoKind(payload.videoType);
  if (payload.kind === "spoken") payload.videoSettings.aiEdit = normalizeClientAiEditSettings(payload.videoSettings.aiEdit);
  payload.items = scripts.map((script, index) => {
    const titleResolution = resolvedVideoTitleForScript(script, index + 1);
    return {
      title: titleResolution.title,
      subtitle: isDruckerBatch
        ? clean(script.subtitle) || clean(state.videoSettings[settingsKeyForVideoType(script.videoType || state.activeVideoType)]?.subtitle) || payload.subtitle
        : clean(script.subtitle) || clean(script.title) || clean(script.content),
      text: clean(script.content),
      coverText: clean(script.coverText),
      videoType: script.videoType || state.activeVideoType || "口播视频",
      kind: clientVideoKind(script.videoType || state.activeVideoType || "口播视频"),
      ...(clientVideoKind(script.videoType || state.activeVideoType || "口播视频") === "spoken" ? {
        aiEditOverride: script.aiEditOverride?.mode === "custom"
          ? cloneVideoSettings(script.aiEditOverride)
          : { mode: "inherit" },
      } : {}),
    };
  });
  return payload;
}

async function createSingleVideoJob(script, launchSource = "generate-current") {
  const clientTask = buildVideoClientTaskMetadata([script], launchSource);
  const response = await fetch("/api/video/jobs", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(buildDruckerPayload(script, clientTask)),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `HTTP ${response.status}`);
  const job = state.druckerJob.jobs[script.id] || {
    scriptId: script.id,
    title: script.title,
  };
  job.itemIndex = 1;
  job.jobId = data.id || "";
  job.kind = data.kind || clientVideoKind(script.videoType);
  job.videoType = data.videoType || script.videoType || "";
  job.draftBatchId = clientTask.draftBatchId;
  job.contentFingerprint = clientTask.itemFingerprints[0] || "";
  job.launchSource = clientTask.launchSource;
  job.launchedAt = clientTask.requestedAt;
  job.status = data.status || "queued";
  job.label = "已提交";
  job.detail = `类型：${job.videoType || job.kind}；任务 ID：${job.jobId}`;
  job.failureReason = "";
  job.steps = [];
  job.outputDir = data.outputDir || "";
  state.druckerJob.jobs[script.id] = job;
  script.status = "running";
  script.jobId = job.jobId;
  script.failureReason = "";
  return job;
}

async function createBatchVideoJob(scripts, label = "", launchSource = "generate-batch") {
  const clientTask = buildVideoClientTaskMetadata(scripts, launchSource);
  const response = await fetch("/api/video/jobs", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(buildBatchVideoPayload(scripts, label, clientTask)),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `HTTP ${response.status}`);
  scripts.forEach((script, index) => {
    const job = state.druckerJob.jobs[script.id] || {
      scriptId: script.id,
      title: script.title,
    };
    const item = Array.isArray(data.items) ? data.items.find((entry) => Number(entry.index) === index + 1) : null;
    job.itemIndex = index + 1;
    job.jobId = data.id || "";
    job.kind = data.kind || clientVideoKind(script.videoType);
    job.videoType = data.videoType || script.videoType || "";
    job.draftBatchId = clientTask.draftBatchId;
    job.contentFingerprint = clientTask.itemFingerprints[index] || "";
    job.launchSource = clientTask.launchSource;
    job.launchedAt = clientTask.requestedAt;
    job.status = item?.status || data.status || "queued";
    job.label = "已提交";
    job.detail = `类型：${job.videoType || job.kind}；任务 ID：${job.jobId}；第 ${job.itemIndex} 条`;
    job.failureReason = "";
    job.steps = [];
    job.outputDir = data.outputDir || "";
    job.outputPath = findDruckerOutputPath(data, job.itemIndex) || "";
    state.druckerJob.jobs[script.id] = job;
    script.status = "running";
    script.jobId = job.jobId;
    script.failureReason = "";
  });
  return {
    jobId: data.id || "",
    outputDir: data.outputDir || "",
    kind: data.kind || clientVideoKind(scripts[0]?.videoType),
    videoType: data.videoType || scripts[0]?.videoType || "",
    count: scripts.length,
  };
}

async function submitDruckerJob() {
  await submitVideoBatch(druckerScripts(), "全部视频任务");
}

async function submitCurrentModeJobs(triggerButton) {
  const scripts = state.scripts.filter((script) => script.videoType === state.activeVideoType);
  await submitVideoBatch(scripts, `${state.activeVideoType}任务`, { triggerButton });
}

async function generateOneVideoTask(scriptId, triggerButton) {
  const script = state.scripts.find((item) => item.id === scriptId);
  if (!script) return;
  await submitVideoBatch([script], `单条视频：${script.title}`, { triggerButton });
}

function batchNeedsAiEditPreflight(scripts, batchVideoType) {
  if (settingsKeyForVideoType(batchVideoType) !== "spoken") return false;
  const projectSettings = normalizeClientAiEditSettings(state.videoSettings?.spoken?.aiEdit);
  return scripts.some((script) => resolvedScriptAiEditSettings(script, projectSettings).enabled);
}

async function preflightAiEditBeforeSubmit(scripts, batchVideoType, triggerButton = null) {
  if (!batchNeedsAiEditPreflight(scripts, batchVideoType)) {
    state.aiEditPreflightError = "";
    return true;
  }
  const oldText = triggerButton?.textContent || "生成当前视频";
  if (triggerButton) {
    triggerButton.disabled = true;
    triggerButton.textContent = "正在检查 AI 精剪接口...";
  }
  try {
    const config = state.config?.aiEditService || {};
    const response = await fetch("/api/ai-edit/config/test", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ config }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.ok) throw new Error(data.error || `HTTP ${response.status}`);
    state.aiEditPreflightError = "";
    return true;
  } catch (error) {
    const message = error.message || "AI 精剪接口连接失败，请检查地址、模型或网络。";
    state.aiEditPreflightError = message;
    updateDruckerJobStatus("failed", "AI 精剪预检失败", message);
    logEvent("AI 精剪预检失败", message);
    showActionToast("AI 精剪暂时不能生成", message);
    renderVideoRows();
    return false;
  } finally {
    if (triggerButton) {
      triggerButton.disabled = false;
      triggerButton.textContent = oldText;
    }
  }
}

async function submitVideoBatch(scripts, label, options = {}) {
  if (!options.fromQueue) collectVideoSettingsFromPanel();
  if (!scripts.length) {
    updateDruckerJobStatus("failed", "缺少视频内容", "请先生成文案，并在视频设置里选择视频形式。");
    logEvent("无法提交视频", `没有找到可提交的${label || "视频任务"}。`);
    return false;
  }
  let batchVideoType = "";
  try {
    batchVideoType = assertSingleVideoTypeBatch(scripts);
  } catch (error) {
    updateDruckerJobStatus("failed", "视频形式混合", error.message || "请按视频形式分开生成。");
    logEvent("无法提交视频", error.message || "视频形式混合。");
    return false;
  }
  const batchKind = clientVideoKind(batchVideoType);
  const launchSource = clean(options.launchSource) || (scripts.length > 1 ? "generate-batch" : "generate-current");
  const emptyScript = scripts.find((script) => !clean(script.content));
  if (emptyScript) {
    updateDruckerJobStatus("failed", "文案为空", `“${emptyScript.title}”还没有完整文案，请先补齐。`);
    return false;
  }
  const missingTitle = scripts
    .map((script, index) => resolvedVideoTitleForScript(script, index + 1))
    .find((result) => result.error);
  if (missingTitle) {
    updateDruckerJobStatus("failed", "缺少主标题", missingTitle.error);
    logEvent("无法提交视频", missingTitle.error);
    showActionToast("缺少主标题", missingTitle.error);
    return false;
  }
  if (!options.skipConfirm) {
    const otherKinds = activeOtherVideoKinds(batchKind);
    const otherKindText = otherKinds.length
      ? `\n\n注意：当前还有 ${otherKinds.map(videoTypeFromRecordKind).join("、")} 任务在运行中，本次会同时占用本机资源和 API 额度。`
      : "";
    const confirmed = window.confirm(`确认提交 ${scripts.length} 条${label || "视频任务"}到本地视频引擎吗？这会开始真实生成视频。${otherKindText}`);
    if (!confirmed) {
      logEvent("已取消视频提交", "用户取消了本次真实视频生成。");
      return false;
    }
  }
  const aiEditReady = await preflightAiEditBeforeSubmit(scripts, batchVideoType, options.triggerButton || null);
  if (!aiEditReady) return false;
  await checkV12Health({ silent: true });
  if (!state.v12.ok) {
    updateDruckerJobStatus("failed", "本地引擎未连接", "请先确认右侧本地视频引擎状态为已连接。");
    return false;
  }
  showActionToast("任务已开始提交", "右侧任务事件会继续记录进度。");
  state.druckerJob.status = "submitting";
  state.druckerJob.jobs = state.druckerJob.jobs || {};
  scripts.forEach((script, index) => {
    script.status = "running";
    state.druckerJob.jobs[script.id] = {
      scriptId: script.id,
      title: script.title,
      itemIndex: index + 1,
      status: "queued",
      label: "等待提交",
      detail: "排队等待提交到本地视频引擎",
      kind: clientVideoKind(script.videoType || state.activeVideoType || "口播视频"),
      videoType: script.videoType || "口播视频",
      draftBatchId: script.draftBatchId || "",
      contentFingerprint: script.contentFingerprint || videoScriptFingerprint(script),
      launchSource,
      launchedAt: Date.now(),
      jobId: "",
      outputDir: "",
      outputPath: "",
      steps: [],
    };
  });
  saveFlowState();
  updateDruckerJobStatus("checking", "批量提交中", `准备提交 ${scripts.length} 条${label || "视频任务"}。`);
  renderDruckerJobList();
  renderResults();
  updateMetrics();

  let submitted = 0;
  scripts.forEach((script) => {
    const job = state.druckerJob.jobs[script.id];
    job.status = "submitting";
    job.label = "提交中";
    job.detail = "正在创建本地视频任务";
  });
  updateDruckerBatchSummary();
  renderDruckerJobList();
  logEvent("提交视频任务", `正在提交 ${scripts.length} 条${label || "视频任务"}；类型：${batchVideoType}。`);
  try {
    const dataJob = scripts.length > 1
      ? await createBatchVideoJob(scripts, label, launchSource)
      : await createSingleVideoJob(scripts[0], launchSource);
    submitted = scripts.length;
    state.druckerJob.id = dataJob.jobId;
    state.druckerJob.outputDir = dataJob.outputDir;
    logEvent("视频已提交", `${label || "视频任务"}；${dataJob.videoType || dataJob.kind}；任务 ID：${dataJob.jobId}`);
  } catch (error) {
    scripts.forEach((script) => {
      const job = state.druckerJob.jobs[script.id];
      script.status = "failed";
      if (job) {
        job.status = "failed";
        job.label = "提交失败";
        job.detail = error.message || "提交本地视频任务失败。";
        job.failureReason = job.detail;
      }
      script.failureReason = error.message || "提交本地视频任务失败。";
    });
    logEvent("视频提交失败", `${label || "视频任务"}；${error.message || "请检查本地视频引擎。"}`);
  }
  saveFlowState();
  updateDruckerBatchSummary();
  renderDruckerJobList();
  renderResults();
  updateMetrics();

  if (submitted > 0) {
    state.druckerJob.status = "running";
    updateDruckerJobStatus("checking", "批量生成中", `已提交 ${submitted}/${scripts.length} 条视频任务，正在查询进度。`);
    startDruckerPolling();
    state.videoWorkspaceTab = "single";
    saveFlowState();
    saveUiState();
    renderAll();
    return true;
  } else {
    state.druckerJob.status = "failed";
    updateDruckerJobStatus("failed", "批量提交失败", "所有视频任务都没有成功提交。");
    saveFlowState();
    return false;
  }
}

async function retryVideoTask(scriptId) {
  const script = state.scripts.find((item) => item.id === scriptId);
  if (!script) return;
  const job = state.druckerJob.jobs[scriptId];
  try {
    script.status = "running";
    logEvent("正在重试视频", script.title);
    if (job?.jobId) {
      const kind = job.kind || clientVideoKind(script.videoType);
      let retryPayload = retryPayloadForJob(job);
      if (!retryPayload) {
        const latestData = await syncDruckerJobFromServer(job, script);
        retryPayload = retryPayloadForJob(job);
        if (!retryPayload) {
          if (isDruckerDone(latestData?.status) && Number(latestData?.failed || 0) === 0) {
            logEvent("视频重试已跳过", `${script.title}：当前任务已完成，已刷新为真实状态。`);
            saveFlowState();
            renderAll();
            return;
          }
          throw new Error("无法判断要重试第几条失败任务，请刷新页面后再试。");
        }
      }
      const response = await fetch(`/api/video/jobs/${encodeURIComponent(kind)}/${encodeURIComponent(job.jobId)}/retry`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(retryPayload),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        if (String(data.error || "").includes("only failed items can be retried")) {
          await syncDruckerJobFromServer(job, script);
          logEvent("视频重试已跳过", `${script.title}：当前任务已不是失败状态，已刷新为真实状态。`);
          saveFlowState();
          renderAll();
          return;
        }
        throw new Error(data.error || `HTTP ${response.status}`);
      }
      job.status = data.status || "queued";
      job.label = "已重试";
      job.detail = `已提交重试；任务 ID：${job.jobId}`;
    } else {
      await createSingleVideoJob(script);
    }
    state.druckerJob.status = "running";
    updateDruckerJobStatus("checking", "重试生成中", `正在重试：${script.title}`);
    startDruckerPolling();
    saveFlowState();
    renderAll();
  } catch (error) {
    script.status = "failed";
    if (job) {
      job.status = "failed";
      job.label = "重试失败";
      job.detail = error.message || "重试失败。";
    }
    saveFlowState();
    logEvent("视频重试失败", `${script.title}；${error.message || "请检查本地视频引擎。"}`);
    renderAll();
  }
}

async function syncDruckerJobFromServer(job, script = null) {
  if (!job?.jobId) return null;
  const kind = job.kind || clientVideoKind(script?.videoType) || "drucker";
  const response = await fetch(`/api/video/jobs/${encodeURIComponent(kind)}/${encodeURIComponent(job.jobId)}`, {
    cache: "no-store",
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `HTTP ${response.status}`);
  applyDruckerJobDataToMatchingJobs(job, data);
  return data;
}

async function cancelVideoTask(scriptId, options = {}) {
  const script = state.scripts.find((item) => item.id === scriptId);
  const job = state.druckerJob.jobs?.[scriptId];
  if (!script || !job?.jobId) {
    logEvent("无法取消任务", "没有找到正在运行的视频任务。");
    return;
  }
  if (!options.skipConfirm) {
    const confirmed = window.confirm(`确认取消这个视频任务吗？\n${script.title}`);
    if (!confirmed) return;
  }
  try {
    const kind = job.kind || clientVideoKind(script.videoType);
    const response = await fetch(`/api/video/jobs/${encodeURIComponent(kind)}/${encodeURIComponent(job.jobId)}/cancel`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || `HTTP ${response.status}`);
    job.status = data.status || "cancelled";
    job.label = "已取消";
    job.detail = data.message || `已请求取消；任务 ID：${job.jobId}`;
    script.status = "failed";
    logEvent("视频任务已取消", script.title);
    saveFlowState();
    renderAll();
  } catch (error) {
    logEvent("取消视频失败", `${script.title}；${error.message || "本地视频引擎未返回成功。"}`);
  }
}

async function cancelVideoItemTask(button) {
  const kind = button.dataset.videoKind || "mix";
  const jobId = button.dataset.jobId || "";
  const itemIndex = Number(button.dataset.itemIndex || 0);
  const scriptId = button.dataset.scriptId || "";
  if (!jobId || !itemIndex) {
    logEvent("无法取消本条", "没有找到这条视频对应的任务 ID。");
    return;
  }
  const title = button.dataset.title || `第 ${itemIndex} 条`;
  const confirmed = window.confirm(`确认只取消这一条视频吗？\n${title}`);
  if (!confirmed) return;
  try {
    button.disabled = true;
    button.textContent = "取消中";
    const response = await fetch(`/api/video/jobs/${encodeURIComponent(kind)}/${encodeURIComponent(jobId)}/items/${encodeURIComponent(itemIndex)}/cancel`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || `HTTP ${response.status}`);
    const script = state.scripts.find((item) => item.id === scriptId);
    const job = scriptId ? state.druckerJob.jobs?.[scriptId] : null;
    if (job) {
      job.status = "cancelled";
      job.label = "已取消本条";
      job.detail = `已请求取消第 ${itemIndex} 条；任务 ID：${jobId}`;
    }
    if (script) {
      script.status = "failed";
      script.failureReason = "本条任务已取消";
    }
    applyDruckerJobDataToMatchingJobs({ jobId, kind, itemIndex, scriptId }, data);
    saveFlowState();
    renderAll();
    logEvent("已取消本条视频", title);
  } catch (error) {
    button.disabled = false;
    button.textContent = "取消本条";
    logEvent("取消本条失败", `${title}；${error.message || "本地视频引擎未返回成功。"}`);
  }
}

async function cancelActiveVideoJobs() {
  const jobs = activeModeJobs();
  if (!jobs.length) {
    logEvent("没有可取消任务", `${state.activeVideoType} 当前没有运行中的任务。`);
    return;
  }
  const confirmed = window.confirm(`确认取消 ${jobs.length} 个${state.activeVideoType}运行中任务吗？`);
  if (!confirmed) return;
  for (const job of jobs) {
    await cancelVideoTask(job.scriptId, { skipConfirm: true });
  }
}

function viewRunningVideoJobs() {
  const jobs = activeModeJobs();
  logEvent(
    "正在打开运行中任务",
    jobs.length ? `正在查询 ${jobs.length} 个${state.activeVideoType}运行中任务。` : "正在打开任务结果页。",
  );
  viewVideoResults("running");
}

function viewVideoResults(filter = "all") {
  const allowed = new Set(["all", "success", "running", "interrupted", "failed"]);
  state.videoTaskHistory.filter = allowed.has(filter) ? filter : "all";
  state.resultProjectTasksExpanded = true;
  const resultsIndex = steps.findIndex((step) => step.id === "results");
  if (resultsIndex >= 0) {
    goStep(resultsIndex, { refreshResults: true });
  }
}

async function restoreLatestDruckerJob() {
  try {
    const response = await fetch("/api/v12/drucker/latest", { cache: "no-store" });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.record || !data.record.jobId) return;
    const record = data.record;
    state.druckerJob.id = record.jobId;
    state.druckerJob.status = record.status || "idle";
    state.druckerJob.outputDir = record.outputDir || "";
    const detail = `任务 ID：${record.jobId}；进度：${Number(record.completed || 0) + Number(record.failed || 0)}/${Number(record.total || 0) || 1}`;
    if (record.status === "running" || record.status === "queued") {
      updateDruckerJobStatus("checking", "发现运行中任务", detail);
      startDruckerPolling();
    } else if (isDruckerDone(record.status)) {
      updateDruckerJobStatus("ok", "最近任务已完成", detail);
    } else if (record.status) {
      updateDruckerJobStatus("failed", "最近任务异常", detail);
    }
  } catch {
    // 最近任务只是辅助信息，失败时不影响主流程。
  }
}

function startDruckerPolling() {
  stopDruckerPolling();
  const poll = () => refreshDruckerJob({ deferResultsRender: isResultsViewActive() });
  poll();
  state.druckerJob.pollTimer = window.setInterval(poll, 5000);
}

function stopDruckerPolling() {
  if (state.druckerJob.pollTimer) {
    window.clearInterval(state.druckerJob.pollTimer);
    state.druckerJob.pollTimer = null;
  }
}

function userFriendlyVideoQueryError(error) {
  const message = String(error?.message || "").trim();
  if (!message || /failed to fetch/i.test(message)) {
    return "本地任务查询接口没有返回结果。请刷新任务结果页查看最新状态。";
  }
  if (/404|not found/i.test(message)) {
    return "本地视频服务已找不到原任务，可能是服务重启或任务已结束。";
  }
  return message;
}

async function refreshDruckerJob(options = {}) {
  const jobs = Object.values(state.druckerJob.jobs || {}).filter((job) => job.jobId);
  if (!jobs.length && state.druckerJob.id) {
    const latestJob = ensureLatestDruckerProgressJob();
    if (latestJob?.jobId) jobs.push(latestJob);
  }
  if (!jobs.length) return;

  for (const job of uniqueDruckerJobsForPolling(jobs)) {
    if (isDruckerDone(job.status)) continue;
    try {
      const kind = job.kind || "drucker";
      const response = await fetch(`/api/video/jobs/${encodeURIComponent(kind)}/${encodeURIComponent(job.jobId)}`, {
        cache: "no-store",
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || `HTTP ${response.status}`);
      applyDruckerJobDataToMatchingJobs(job, data);
    } catch (error) {
      job.status = "failed";
      job.label = "查询失败";
      job.detail = userFriendlyVideoQueryError(error);
      job.failureReason = job.detail;
      const script = state.scripts.find((item) => item.id === job.scriptId);
      if (script) {
        script.status = "failed";
        script.failureReason = job.detail;
      }
      if (shouldLogVideoFailureEvent(job, "query", job.detail)) {
        logEvent("视频查询失败", [`任务：${job.title}`, `原因：${job.detail}`].join("\n"));
      }
    }
  }

  updateDruckerBatchSummary();
  saveFlowState();
  renderDruckerJobList();
  if (!options.deferResultsRender && (options.forceResultsRender || !isVideoHistoryInteractionActive())) renderResults();
  updateMetrics();

  if (!hasActiveDruckerJobs()) {
    stopDruckerPolling();
  }
}

function ensureLatestDruckerProgressJob() {
  const jobId = String(state.druckerJob.id || "").trim();
  if (!jobId) return null;
  const latest = state.druckerJob.latestProgressJob || {};
  latest.scriptId = latest.scriptId || "";
  latest.title = latest.title || "最近视频任务";
  latest.kind = latest.kind || "drucker";
  latest.jobId = jobId;
  latest.status = latest.status || state.druckerJob.status || "running";
  latest.outputDir = latest.outputDir || state.druckerJob.outputDir || "";
  state.druckerJob.latestProgressJob = latest;
  return latest;
}

function activeDruckerProgressJobs() {
  const jobs = Object.values(state.druckerJob.jobs || {}).filter(Boolean);
  const latest = ensureLatestDruckerProgressJob();
  if (latest?.jobId && !jobs.some((job) => String(job?.jobId || "").trim() === String(latest.jobId || "").trim())) {
    jobs.push(latest);
  }
  return jobs;
}

function uniqueDruckerJobsForPolling(jobs = []) {
  const byKey = new Map();
  jobs.forEach((job, index) => {
    if (!job) return;
    const jobId = String(job.jobId || "").trim();
    const key = jobId || `local:${job.scriptId || index}`;
    const existing = byKey.get(key);
    if (!existing || (isDruckerDone(existing.status) && !isDruckerDone(job.status))) {
      byKey.set(key, job);
    }
  });
  return Array.from(byKey.values());
}

function effectiveVideoJobData(data = {}) {
  const snapshot = data?.snapshot && typeof data.snapshot === "object" ? data.snapshot : {};
  const merged = Object.keys(snapshot).length ? { ...data, ...snapshot } : { ...data };
  const total = Number(merged.total || 0);
  const completed = Number(merged.completed || 0);
  const failed = Number(merged.failed || 0);
  if (total > 0 && completed >= total && failed === 0) {
    merged.status = "completed";
    if (!merged.message || /服务已重启/.test(String(merged.message))) {
      merged.message = "任务已完成。";
    }
  }
  return merged;
}

function friendlyVideoTaskEvent(job = {}, data = {}, item = {}, status = "", failedStatus = false, failureReason = "") {
  const rawTaskTitle = String(job.title || item.title || "当前视频").replace(/\s+/g, " ").trim();
  const taskTitle = rawTaskTitle.length > 28 ? `${rawTaskTitle.slice(0, 28)}…` : rawTaskTitle;
  const rawStatus = String(status || item.status || data.status || "").toLowerCase();
  const rawMessage = [data.message, item.message, failureReason, item.aiEditError].filter(Boolean).join(" ");
  const cancelled = ["cancelled", "canceled", "interrupted"].includes(rawStatus) || /job cancelled|\bcancelled\b|\bcanceled\b/i.test(rawMessage);
  const originalPath = String(item.originalVideoPath || item.videoPath || job.outputPath || "").trim();
  const aiEditFailed = String(item.aiEditStatus || "").toLowerCase() === "failed" || /AI\s*精剪失败|transcription failed/i.test(rawMessage);

  if (cancelled) {
    return {
      title: "任务已取消",
      detail: originalPath
        ? `${taskTitle}；任务已停止，已经生成的原始视频仍可使用。`
        : `${taskTitle}；任务在生成过程中被取消，未生成视频。`,
    };
  }

  if (originalPath && aiEditFailed) {
    const reason = /transcription|语音转写|HTTP\s*500/i.test(rawMessage)
      ? "语音转写服务暂时不可用"
      : "AI 精剪服务暂时没有完成处理";
    return {
      title: "原始视频已生成，AI 精剪失败",
      detail: `${taskTitle}；${reason}，可以先使用原始视频，稍后重新精剪。`,
    };
  }

  const coverError = String(item.coverError || "").trim();
  if (!failedStatus && rawStatus === "completed" && coverError) {
    return {
      title: "视频已生成，封面生成失败",
      detail: `${taskTitle}；${coverError}。视频可正常使用，可稍后单独补生成封面。`,
    };
  }

  const cleanReason = String(failureReason || item.message || data.message || "").trim();
  return {
    title: failedStatus ? "视频生成失败" : "视频任务完成",
    detail: failedStatus
      ? `${taskTitle}；${cleanReason && !/^(failed|error)$/i.test(cleanReason) ? cleanReason : "生成过程没有完成，请打开任务详情查看。"}`
      : `${taskTitle}；视频和相关文件已经生成。`,
  };
}

function recentEventTimestamp(event = {}) {
  return Number(event.videoCompletedAt || event.finishedAt || event.updatedAt || event.startedAt || event.createdAt || 0);
}

function shouldDisplayRecentEvent(timestamp, clearedAt = 0) {
  const cleared = Math.max(0, Number(clearedAt || 0));
  if (!cleared) return true;
  const value = Number(timestamp || 0);
  return value > cleared;
}

function formatRecentEventTime(timestamp) {
  const value = Number(timestamp || 0);
  if (!value) return "--";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "--";
  const pad = (item) => String(item).padStart(2, "0");
  const today = new Date();
  const sameDay = date.getFullYear() === today.getFullYear()
    && date.getMonth() === today.getMonth()
    && date.getDate() === today.getDate();
  const time = `${pad(date.getHours())}:${pad(date.getMinutes())}`;
  return sameDay ? time : `${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${time}`;
}

function readRecentEventClearedAt() {
  try {
    return Math.max(0, Number(localStorage.getItem(RECENT_EVENT_CLEARED_AT_STORAGE_KEY) || 0));
  } catch {
    return 0;
  }
}

function restoreRecentEventClearedAt() {
  return readRecentEventClearedAt();
}

function persistRecentEventClearedAt(timestamp) {
  const value = Math.max(0, Number(timestamp || 0));
  try {
    localStorage.setItem(RECENT_EVENT_CLEARED_AT_STORAGE_KEY, String(value));
  } catch {
    // Browser storage can be unavailable in privacy modes.
  }
  return value;
}

function renderRecentEventItem({ title = "", detail = "", timestamp = 0, historyEvent = false } = {}) {
  return `<div class="event-item" data-event-time="${Number(timestamp || 0)}"${historyEvent ? ' data-video-history-event="1"' : ""}>
    <strong>${escapeHtml(title)}</strong>
    <span>${escapeHtml(detail)}</span>
    <time>${escapeHtml(formatRecentEventTime(timestamp))}</time>
  </div>`;
}

function recentVideoHistoryEvents(records = [], limit = 3) {
  const events = [];
  const allRecords = Array.isArray(records) ? records : [];
  [...allRecords]
    .filter((record) => !isInternalDruckerAudioRecord(record, allRecords))
    .sort((left, right) => Number(right.finishedAt || right.updatedAt || right.startedAt || right.createdAt || 0) - Number(left.finishedAt || left.updatedAt || left.startedAt || left.createdAt || 0))
    .forEach((record) => {
      const recordStatus = String(record?.status || "").toLowerCase();
      const items = Array.isArray(record?.items) && record.items.length ? record.items : [{}];
      items.forEach((item) => {
        if (events.length >= limit) return;
        const itemStatus = String(item?.status || recordStatus || "").toLowerCase();
        const cancelled = ["cancelled", "canceled", "interrupted"].includes(recordStatus) || ["cancelled", "canceled", "interrupted"].includes(itemStatus) || /job cancelled/i.test(String(item?.message || ""));
        const aiEditFailed = String(item?.aiEditStatus || "").toLowerCase() === "failed" || /AI\s*精剪失败|transcription failed/i.test([item?.message, item?.aiEditError].filter(Boolean).join(" "));
        const failed = ["failed", "error", "finished_with_errors"].includes(recordStatus) || ["failed", "error"].includes(itemStatus);
        if (!cancelled && !aiEditFailed && !failed) return;
        const failureReason = String(item?.aiEditError || item?.error || item?.message || record?.message || "");
        const event = friendlyVideoTaskEvent(
          { title: item?.title || record?.summary || record?.title || "当前视频", outputPath: item?.originalVideoPath || item?.videoPath || "" },
          record,
          item,
          cancelled ? "cancelled" : itemStatus,
          true,
          failureReason,
        );
        events.push({
          ...event,
          timestamp: recentEventTimestamp(item) || recentEventTimestamp(record),
        });
      });
    });
  return events.slice(0, Math.max(0, Number(limit) || 0));
}

function videoHistoryEventsSignature(events = []) {
  return JSON.stringify((Array.isArray(events) ? events : []).map((event) => [
    String(event?.title || ""),
    String(event?.detail || ""),
  ]));
}

function syncRecentVideoHistoryEvents(records = []) {
  const log = $("eventLog");
  if (!log) return;
  const events = recentVideoHistoryEvents(records)
    .filter((event) => shouldDisplayRecentEvent(event.timestamp, readRecentEventClearedAt()));
  const nextSignature = videoHistoryEventsSignature(events);
  const existingSignature = String(log.dataset.videoHistoryEventsSignature || "");
  const existingHistoryEventCount = log.querySelectorAll(".event-item[data-video-history-event]").length;
  if (existingSignature === nextSignature && existingHistoryEventCount === events.length) return;
  log.dataset.videoHistoryEventsSignature = nextSignature;
  log.querySelectorAll(".event-item[data-video-history-event]").forEach((node) => node.remove());
  log.querySelectorAll(".event-item").forEach((node) => {
    const title = String(node.querySelector("strong")?.textContent || "").trim();
    if (title === "视频任务异常") node.remove();
  });
  [...events].reverse().forEach((event) => {
    log.insertAdjacentHTML("afterbegin", renderRecentEventItem({ ...event, historyEvent: true }));
  });
  syncRecentEventEmptyState();
  updateRecentEventPreview();
}

function applyDruckerJobData(job, data) {
  const boundScript = state.scripts.find((item) => item.id === job.scriptId);
  if (boundScript && !videoJobMatchesScript(job, boundScript)) return;
  data = effectiveVideoJobData(data);
  const item = findVideoJobItem(data, job.itemIndex);
  const status = String(item?.status || data.status || job.status || "running");
  const total = Number(data.total || 0);
  const completed = Number(data.completed || 0);
  const failed = Number(data.failed || 0);
  const failedStatus = isDruckerFailed(status) || itemLooksFailed(item) || (!item && failed > 0);
  const failureReason = extractVideoFailureReason(data);
  job.status = status;
  job.jobId = data.id || job.jobId;
  job.outputDir = data.outputDir || job.outputDir || "";
  job.outputPath = findDruckerOutputPath(data, job.itemIndex) || job.outputPath || "";
  job.steps = extractVideoStepTimeline(data, job);
  job.recentSteps = extractVideoRecentSteps(data, job);
  job.failureReason = failedStatus ? failureReason : "";
  const retryTarget = failedStatus ? findRetryTargetFromVideoJob(data, job.itemIndex) : null;
  job.retryPayload = retryTarget ? { itemIndex: retryTarget.itemIndex, stepKey: retryTarget.stepKey } : null;
  job.retryHint = retryTarget ? retryTarget.label : "";
  job.detail = [
    job.videoType ? `类型：${job.videoType}` : "",
    job.jobId ? `任务 ID：${job.jobId}` : "",
    job.itemIndex ? `第 ${job.itemIndex} 条` : "",
    data.message ? `阶段：${data.message}` : "",
    total ? `总进度：${completed + failed}/${total}` : "",
    item?.message ? `当前条目：${item.message}` : "",
    failedStatus && failureReason ? normalizeFailureReasonLabel(failureReason) : "",
    job.outputPath ? "视频已生成" : compactOutputNotice(job.outputDir),
  ].filter(Boolean).join("；");
  const friendlyEvent = friendlyVideoTaskEvent(job, data, item || {}, status, failedStatus, failureReason);

  const script = boundScript;
  if (isDruckerDone(status)) {
    job.label = "已完成";
    job.status = "completed";
    if (script) {
      script.status = "done";
      script.outputPath = job.outputPath;
      script.jobId = job.jobId;
      script.failureReason = "";
    }
    logEvent(friendlyEvent.title, friendlyEvent.detail);
  } else if (failedStatus) {
    job.label = "有失败";
    job.status = "failed";
    if (script) {
      script.status = "failed";
      script.failureReason = failureReason || job.detail || "本地视频引擎返回失败状态";
    }
    if (shouldLogVideoFailureEvent(job, status, failureReason)) {
      logEvent(friendlyEvent.title, friendlyEvent.detail, {
        toastDetail: buildVideoTaskFailureToastDetail({ failed, total, failureReason }),
      });
    }
  } else {
    job.label = "生成中";
    job.status = status || "running";
    if (script) {
      script.status = "running";
      script.failureReason = "";
    }
  }
}

function applyDruckerJobDataToMatchingJobs(job, data) {
  const jobId = String(job?.jobId || data?.id || "").trim();
  const matchingJobs = Object.values(state.druckerJob.jobs || {}).filter((entry) => {
    if (!jobId) return entry === job;
    const script = state.scripts.find((item) => item.id === entry?.scriptId);
    return String(entry?.jobId || "").trim() === jobId && (!script || videoJobMatchesScript(entry, script));
  });
  const targets = matchingJobs.length ? matchingJobs : [job].filter(Boolean);
  targets.forEach((target) => applyDruckerJobData(target, data));
}

function extractVideoFailureReason(data) {
  const reasons = [];
  collectFailureText(reasons, data?.error);
  const statusLooksFailed = isDruckerFailed(data?.status) || Number(data?.failed || 0) > 0;
  if (statusLooksFailed) collectFailureText(reasons, data?.message);
  const items = Array.isArray(data?.items) ? data.items : [];
  items.forEach((item) => {
    if (!itemLooksFailed(item)) return;
    const prefix = item.index ? `第 ${item.index} 条` : "失败条目";
    const before = reasons.length;
    collectFailureText(reasons, item.error, prefix);
    collectFailureText(reasons, item.message, prefix);
    const steps = Array.isArray(item.steps) ? item.steps : [];
    steps.forEach((step) => {
      if (!stepLooksFailed(step)) return;
      const stepName = step.name || step.key || "失败节点";
      collectFailureText(reasons, step.error, `${prefix} ${stepName}`);
      collectFailureText(reasons, step.message, `${prefix} ${stepName}`);
    });
    if (reasons.length === before && item.status) {
      collectFailureText(reasons, `状态：${item.status}`, prefix);
    }
  });
  return uniqueStrings(reasons).slice(0, 3).join("；");
}

function buildVideoTaskFailureToastDetail({ failed = 0, total = 0, failureReason = "" } = {}) {
  const failedCount = Number(failed || 0);
  const totalCount = Number(total || 0);
  const count = totalCount || failedCount || 1;
  const countText = totalCount && failedCount && failedCount < totalCount
    ? `本次 ${totalCount} 条视频中有 ${failedCount} 条生成失败。`
    : `本次 ${count} 条视频生成失败。`;
  return `${countText}\n主要原因：${conciseVideoFailureReason(failureReason)}`;
}

function conciseVideoFailureReason(reason = "") {
  const text = String(reason || "");
  if (/文案断句/.test(text) && /(网络请求失败|UNEXPECTED_EOF|SSL|EOF|ECONN|timeout|fetch|api\.)/i.test(text)) {
    return "文案断句接口连接失败，请检查模型接口或稍后重试。";
  }
  if (/(网络请求失败|UNEXPECTED_EOF|SSL|EOF|ECONN|timeout|fetch|api\.)/i.test(text)) {
    return "模型接口连接失败，请检查模型接口或稍后重试。";
  }
  const normalized = normalizeFailureReasonLabel(text) || "本地视频引擎返回失败状态，请查看任务详情。";
  return normalized.length > 80 ? `${normalized.slice(0, 80)}...` : normalized;
}

function videoFailureEventKey(job = {}, status = "", failureReason = "") {
  return [
    String(job.kind || job.videoType || "video").trim(),
    String(job.jobId || job.scriptId || "unknown").trim(),
    String(job.itemIndex || "").trim(),
    String(status || "failed").trim().toLowerCase(),
    conciseVideoFailureReason(failureReason),
  ].join("|");
}

function shouldLogVideoFailureEvent(job = {}, status = "", failureReason = "") {
  const key = videoFailureEventKey(job, status, failureReason);
  if (videoFailureEventKeys.has(key)) return false;
  videoFailureEventKeys.add(key);
  return true;
}

function extractVideoStepTimeline(data, job = {}) {
  const items = Array.isArray(data?.items) ? data.items : [];
  const selectedItem = findVideoJobItem(data, job.itemIndex)
    || items.find(itemLooksFailed)
    || items.find((item) => itemLooksRunning(item))
    || items[0];
  const rawSteps = Array.isArray(selectedItem?.steps) ? selectedItem.steps : [];
  if (rawSteps.length) {
    return rawSteps.map((step, index) => ({
      name: cleanFailureText(step?.name || step?.key || `步骤 ${index + 1}`),
      status: normalizeTaskStepStatus(step?.status),
      message: cleanFailureText(step?.error || step?.message || ""),
    }));
  }
  const message = cleanFailureText(data?.message || job.detail || "");
  if (!message) return [];
  return [{
    name: message,
    status: normalizeTaskStepStatus(data?.status || job.status),
    message: "",
  }];
}

function extractVideoRecentSteps(data, job = {}) {
  const items = Array.isArray(data?.items) ? data.items : [];
  const selectedItem = findVideoJobItem(data, job.itemIndex)
    || items.find(itemLooksRunning)
    || items[0];
  const rawSteps = Array.isArray(selectedItem?.recentSteps)
    ? selectedItem.recentSteps
    : (Array.isArray(selectedItem?.recent_steps) ? selectedItem.recent_steps : []);
  return normalizeRecentTaskSteps(rawSteps);
}

function normalizeRecentTaskSteps(rawSteps = []) {
  return (Array.isArray(rawSteps) ? rawSteps : []).map((step) => ({
    time: cleanFailureText(step?.time || ""),
    sceneIndex: Number(step?.sceneIndex || step?.scene_index || 0),
    type: cleanFailureText(step?.type || step?.kind || "step"),
    durationSeconds: Number(step?.durationSeconds ?? step?.duration_seconds ?? 0),
    message: cleanFailureText(step?.message || ""),
  })).filter((step) => step.time || step.sceneIndex || step.type || step.message).slice(-10);
}

function itemLooksRunning(item) {
  const status = String(item?.status || "").toLowerCase();
  if (["running", "processing", "queued", "pending"].includes(status)) return true;
  const steps = Array.isArray(item?.steps) ? item.steps : [];
  return steps.some((step) => normalizeTaskStepStatus(step?.status) === "running");
}

function normalizeTaskStepStatus(status) {
  const value = String(status || "").toLowerCase();
  if (["completed", "complete", "finished", "done", "success"].includes(value)) return "done";
  if (["failed", "error", "cancelled", "canceled"].includes(value)) return "failed";
  if (["running", "processing", "retrying", "submitting", "checking"].includes(value)) return "running";
  return "waiting";
}

function taskStepSearchText(step = {}) {
  return cleanFailureText([step.key, step.name, step.message].filter(Boolean).join(" ")).toLowerCase();
}

function isInternalDruckerStepList(steps = []) {
  const text = steps.map(taskStepSearchText).join(" ");
  return /结构拆解|分镜生成|画面制作|outline|storyboard|images/.test(text);
}

function stepBelongsToGroup(step = {}, group) {
  const text = taskStepSearchText(step);
  if (group === "script") return /文案|结构|script|outline/.test(text);
  if (group === "audio") return /音频|字幕|audio|narration|subtitle/.test(text);
  if (group === "image") return /分镜|画面|图片|插画|storyboard|image|images/.test(text);
  if (group === "video") return /视频合成|合成|video|render/.test(text);
  return false;
}

function aggregateDisplayStep(label, items = [], fallbackStatus = "waiting") {
  const relevant = items.filter(Boolean);
  let status = fallbackStatus;
  if (relevant.some((step) => step.status === "failed")) status = "failed";
  else if (relevant.some((step) => step.status === "running")) status = "running";
  else if (relevant.length && relevant.every((step) => step.status === "done")) status = "done";
  else if (relevant.some((step) => step.status === "done")) status = "waiting";

  const active = relevant.find((step) => step.status === "failed")
    || relevant.find((step) => step.status === "running");
  const message = active ? cleanFailureText(active.message || "") : "";
  return { name: label, status, message };
}

function taskStepRawText(step = {}) {
  return cleanFailureText([step.key, step.name, step.type, step.message].filter(Boolean).join(" "));
}

function humanTaskStepBase(step = {}) {
  const text = taskStepRawText(step).toLowerCase();
  if (/断句|split|segment|chunk/.test(text)) return "文案断句";
  if (/reuse|逐句|sentence|chunk|clip/.test(text) && /narration|voice|audio|配音|音频/.test(text)) return "逐句配音";
  if (/account|voice|audio|narration|配音|音频|字幕|subtitle/.test(text)) return "配音";
  if (/narration|voice|audio|配音|音频|字幕|subtitle/.test(text)) return "配音";
  if (/script|outline|split|text|文案|断句|结构/.test(text)) return "文案";
  if (/storyboard|image|images|media|素材|画面|图片|插画|分镜/.test(text)) return "素材";
  if (/video|render|compose|merge|合成|渲染/.test(text)) return "视频";
  if (/cover|封面/.test(text)) return "封面";
  const name = cleanFailureText(step.name || step.key || "");
  if (!name || /^[a-z0-9]+(?:[_-][a-z0-9]+)+$/i.test(name)) return "任务";
  return name;
}

function humanTaskStepShortName(step = {}) {
  const base = humanTaskStepBase(step);
  if (base === "文案断句" || base === "逐句配音") return base;
  if (["文案", "配音", "素材", "视频", "封面"].includes(base)) return `${base}生成`;
  return base;
}

function humanTaskStepStatusText(step = {}) {
  const status = normalizeTaskStepStatus(step.status);
  const base = humanTaskStepBase(step);
  if (status === "running") {
    if (base === "逐句配音") return "正在逐句配音";
    if (base === "视频") return "正在合成视频";
    if (base === "任务") return "正在处理任务";
    return `正在生成${base}`;
  }
  if (status === "waiting") {
    if (base === "逐句配音") return "等待逐句配音";
    if (base === "视频") return "等待合成视频";
    if (base === "任务") return "等待处理";
    return `等待生成${base}`;
  }
  if (status === "failed") {
    if (base === "逐句配音") return "逐句配音失败";
    if (base === "视频") return "视频合成失败";
    if (base === "任务") return "任务处理失败";
    return `${base}生成失败`;
  }
  if (status === "done") {
    if (base === "逐句配音") return "逐句配音完成";
    if (base === "视频") return "视频已合成";
    if (base === "任务") return "已完成";
    return `${base}已完成`;
  }
  return humanTaskStepShortName(step);
}

function visibleTaskSteps(steps = []) {
  const visible = [];
  const seen = new Set();
  steps.forEach((step) => {
    const label = humanTaskStepShortName(step);
    if (!label || seen.has(label)) {
      return;
    }
    seen.add(label);
    visible.push({
      ...step,
      displayName: label,
      status: normalizeTaskStepStatus(step.status),
    });
  });
  return visible.slice(0, 6);
}

function displayTaskSteps(job = {}) {
  const steps = Array.isArray(job.steps) ? job.steps : [];
  if (!steps.length || !isInternalDruckerStepList(steps)) return steps;
  const isMixJob = clientVideoKind(job.videoType || job.kind || job.taskType || "") === "mix";
  const byGroup = (group) => steps.filter((step) => stepBelongsToGroup(step, group));
  const videoSteps = byGroup("video");
  const videoDone = videoSteps.length && videoSteps.every((step) => step.status === "done");
  const anyFailed = steps.some((step) => step.status === "failed");
  const doneStatus = isDruckerDone(job.status) || videoDone ? "done" : (anyFailed ? "failed" : "waiting");
  return [
    aggregateDisplayStep("1. 文案准备", byGroup("script")),
    aggregateDisplayStep("2. 音频生成", byGroup("audio")),
    aggregateDisplayStep(isMixJob ? "3. 素材生成" : "3. 插画生成", byGroup("image")),
    aggregateDisplayStep("4. 视频合成", videoSteps),
    { name: "5. 完成", status: doneStatus, message: "" },
  ];
}

function taskStepSummary(job = {}, options = {}) {
  const steps = displayTaskSteps(job);
  if (!steps.length) return "";
  const stepSummaryText = (prefix, step) => {
    const name = humanTaskStepStatusText(step);
    const message = options.includeStepMessage ? cleanFailureText(step?.message || "") : "";
    if (message && message !== name) return `${prefix}${name}：${message}`;
    return `${prefix}${name}`;
  };
  const failed = steps.find((step) => step.status === "failed");
  if (failed) return stepSummaryText("失败步骤：", failed);
  const running = steps.find((step) => step.status === "running");
  if (running) return stepSummaryText("当前步骤：", running);
  const waiting = steps.find((step) => step.status === "waiting");
  if (waiting && !isDruckerDone(job.status)) return stepSummaryText("等待步骤：", waiting);
  return "当前步骤：已完成";
}

function renderTaskStepProgress(job = {}, options = {}) {
  const steps = displayTaskSteps(job);
  const recentSteps = Array.isArray(job.recentSteps) ? job.recentSteps : [];
  const showStepPills = options.showStepPills !== false;
  const showRecentSteps = options.showRecentSteps === true;
  if (!steps.length && (!recentSteps.length || !showRecentSteps)) return "";
  const summary = taskStepSummary(job, options);
  const visibleSteps = visibleTaskSteps(steps);
  return `
    <div class="task-step-panel">
      ${summary ? `<div class="task-step-summary">${escapeHtml(summary)}</div>` : ""}
      ${showStepPills && visibleSteps.length ? `
        <div class="task-step-list">
          ${visibleSteps.map((step) => `
            <span class="task-step-pill is-${escapeHtml(step.status)}" title="${escapeHtml(step.message || step.displayName || humanTaskStepShortName(step))}">
              ${escapeHtml(step.displayName || humanTaskStepShortName(step))}
            </span>
          `).join("")}
        </div>` : ""}
      ${showRecentSteps ? renderRecentTaskSteps(recentSteps) : ""}
    </div>`;
}

function renderRecentTaskSteps(recentSteps = []) {
  const visible = recentSteps.slice(-8);
  if (!visible.length) return "";
  return `
    <div class="recent-step-log">
      <strong>最近步骤：</strong>
      ${visible.map((step) => {
        const index = Number(step.sceneIndex || 0);
        const type = cleanFailureText(step.type || "step");
        const duration = Number(step.durationSeconds || 0);
        const durationText = Number.isFinite(duration) && duration > 0 ? `，${duration.toFixed(2)}s` : "";
        const message = cleanFailureText(step.message || "");
        const detail = message || (index ? `第 ${index} 个分镜完成：${type}${durationText}` : `${type}${durationText}`);
        return `<span>${escapeHtml(`${step.time || ""} ${detail}`.trim())}</span>`;
      }).join("")}
    </div>`;
}

function itemLooksFailed(item) {
  const status = String(item?.status || "").toLowerCase();
  if (isDruckerDone(status)) return false;
  return ["failed", "error", "cancelled", "canceled", "finished_with_errors"].includes(status) || Boolean(item?.error);
}

function stepLooksFailed(step) {
  const status = String(step?.status || "").toLowerCase();
  if (isDruckerDone(status)) return false;
  return ["failed", "error", "cancelled", "canceled"].includes(status) || Boolean(step?.error);
}

function collectFailureText(target, value, prefix = "") {
  const text = cleanFailureText(value);
  if (!text) return;
  target.push(prefix ? `${prefix}：${text}` : text);
}

function cleanFailureText(value) {
  if (value == null) return "";
  if (typeof value === "object") {
    return cleanFailureText(value.message || value.error || value.msg || JSON.stringify(value));
  }
  return String(value).replace(/\s+/g, " ").trim().slice(0, 360);
}

function failureCategoryLabel(message) {
  const text = cleanFailureText(message).toLowerCase();
  if (!text) return "未知原因";
  if (text.includes("cover") || text.includes("封面")) {
    return "封面上传失败";
  }
  if (text.includes("account identity") || text.includes("账号身份") || text.includes("missing bound account")) {
    return "账号身份不匹配";
  }
  if (text.includes("topic add") || text.includes("话题") || text.includes("标签")) {
    return "标签添加失败";
  }
  if (text.includes("schedule") || text.includes("scheduledat") || text.includes("定时") || text.includes("发布时间")) {
    return "定时时间失败";
  }
  if (text.includes("upload failed") || text.includes("上传失败") || text.includes("视频未绑定")) {
    return "视频上传失败";
  }
  if (text.includes("button not found") || text.includes("option not found") || text.includes("confirmation not detected") || text.includes("页面") || text.includes("点击")) {
    return "平台页面操作失败";
  }
  if (text.includes("missing") || text.includes("缺少") || text.includes("未填写") || text.includes("api key") || text.includes("baseurl") || text.includes("model is missing")) {
    return "配置缺失";
  }
  if (text.includes("llm") || text.includes("chat/completions") || text.includes("模型") || text.includes("openai") || text.includes("大语言")) {
    return "模型调用失败";
  }
  if (text.includes("video service") || text.includes("本地视频") || text.includes("8430") || text.includes("runninghub") || text.includes("视频引擎")) {
    return "视频服务失败";
  }
  if (text.includes("尚未授权") || text.includes("login") || text.includes("授权") || text.includes("扫码")) {
    return "平台未授权";
  }
  if (text.includes("publish") || text.includes("runner") || text.includes("playwright") || text.includes("button not found") || text.includes("页面")) {
    return "发布脚本失败";
  }
  if (text.includes("path") || text.includes("file") || text.includes("目录") || text.includes("路径") || text.includes("不存在")) {
    return "文件路径错误";
  }
  return "流程执行失败";
}

function uniqueStrings(items) {
  const seen = new Set();
  return items.filter((item) => {
    const value = String(item || "").trim();
    if (!value || seen.has(value)) return false;
    seen.add(value);
    return true;
  });
}

function summarizeQueueFailureReason(jobs) {
  const failedJob = jobs.find((job) => isDruckerFailed(job.status) && (job.failureReason || job.detail))
    || jobs.find((job) => isDruckerFailed(job.status));
  if (!failedJob) return "项目有失败项";
  const reason = cleanFailureText(failedJob.failureReason || failedJob.detail || "本地视频引擎返回失败状态");
  return `${failedJob.title || "视频任务"}：${reason}`;
}

function normalizeFailureReasonLabel(message) {
  const text = cleanFailureText(message);
  if (!text) return "";
  const normalized = text.startsWith("失败原因：") ? text.replace(/^失败原因：/, "") : text;
  return `失败原因（${failureCategoryLabel(normalized)}）：${normalized}`;
}

function failureAdvice(message) {
  const category = failureCategoryLabel(message);
  const advice = {
    封面上传失败: "下一步：先确认横封面和竖封面文件存在，再重试；如果平台封面弹窗改版，需要重新做页面定位。",
    账号身份不匹配: "下一步：重新打开该账号登录页，确认页面显示的是目标账号，再刷新授权状态。",
    标签添加失败: "下一步：减少标签数量或先手动确认抖音话题下拉是否能选中。",
    定时时间失败: "下一步：确认发布时间晚于当前时间，并重新选择定时时间。",
    视频上传失败: "下一步：确认视频文件存在、格式正确，平台页面没有提示上传失败。",
    平台页面操作失败: "下一步：打开错误日志和运行目录截图，确认平台页面是否改版或按钮文案变化。",
    配置缺失: "下一步：到配置中心补齐对应 Key、模型或接口地址。",
    模型调用失败: "下一步：检查模型 Key、baseUrl 和额度；必要时先手动生成资料。",
    视频服务失败: "下一步：检测本地视频引擎，再确认任务记录是否仍可跟踪。",
    平台未授权: "下一步：重新登录账号并刷新授权状态。",
    文件路径错误: "下一步：确认视频、封面或运行目录路径仍存在。",
  };
  return advice[category] || "下一步：打开错误日志查看原始报错；不要连续盲目重试真实发布。";
}

function findVideoJobItem(data, itemIndex) {
  const index = Number(itemIndex || 0);
  if (!index) return null;
  const items = Array.isArray(data?.items) ? data.items : [];
  return items.find((item) => Number(item?.index || 0) === index) || null;
}

function findRetryTargetFromVideoJob(data, preferredItemIndex = 0) {
  const items = Array.isArray(data?.items) ? data.items : [];
  const preferred = findVideoJobItem(data, preferredItemIndex);
  const candidates = [preferred, ...items].filter(Boolean);
  const selectedItem = candidates.find(itemLooksFailed) || null;
  if (!selectedItem) return null;
  const itemIndex = Number(selectedItem.index || preferredItemIndex || 0);
  if (!Number.isFinite(itemIndex) || itemIndex <= 0) return null;
  const steps = Array.isArray(selectedItem.steps) ? selectedItem.steps : [];
  const failedStep = steps.find(stepLooksFailed);
  const stepKey = String(failedStep?.key || "").trim();
  const stepName = cleanFailureText(failedStep?.name || failedStep?.key || "");
  return {
    itemIndex,
    stepKey,
    label: stepName ? `从第 ${itemIndex} 条「${stepName}」继续` : `从第 ${itemIndex} 条失败处继续`,
  };
}

function retryPayloadForJob(job = {}) {
  const retryPayload = job.retryPayload && typeof job.retryPayload === "object" ? job.retryPayload : {};
  const rawItemIndex = Number(retryPayload.itemIndex || job.itemIndex || 0);
  const itemIndex = Number.isFinite(rawItemIndex) && rawItemIndex > 0 ? rawItemIndex : 0;
  if (!itemIndex) return null;
  const payload = { itemIndex };
  const stepKey = String(retryPayload.stepKey || "").trim();
  if (stepKey) payload.stepKey = stepKey;
  return payload;
}

function retryButtonText(job = {}) {
  return "继续生成";
}

function retryButtonTitle(job = {}) {
  return job.retryHint || (job.retryPayload?.itemIndex ? `接着第 ${job.retryPayload.itemIndex} 条失败处继续生成` : "复用已生成文件继续生成");
}

function isRecoverableVideoStatus(status) {
  return ["failed", "error", "interrupted", "cancelled", "canceled", "finished_with_errors", "finished_with_cancelled"].includes(
    String(status || "").toLowerCase(),
  );
}

function findDruckerOutputPath(data, itemIndex = 0) {
  const items = Array.isArray(data.items) ? data.items : [];
  const targetItems = itemIndex ? items.filter((item) => Number(item?.index || 0) === Number(itemIndex)) : items;
  for (const item of targetItems) {
    const outputs = Array.isArray(item.outputs) ? item.outputs : [];
    const video = outputs.find((output) => String(output.fileType || "").toLowerCase() === "mp4" || String(output.path || "").toLowerCase().endsWith(".mp4"));
    if (video?.path) return video.path;
  }
  return "";
}

function hasActiveDruckerJobs() {
  return activeVideoJobs().length > 0;
}

function isDruckerDone(status) {
  return ["completed", "finished", "done", "success"].includes(String(status || "").toLowerCase());
}

function isDruckerFailed(status) {
  return isRecoverableVideoStatus(status);
}

function updateDruckerBatchSummary() {
  const jobs = Object.values(state.druckerJob.jobs || {});
  if (!jobs.length) return;
  syncActiveQueueProjectProgress(jobs);
  const done = jobs.filter((job) => isDruckerDone(job.status)).length;
  const failed = jobs.filter((job) => isDruckerFailed(job.status)).length;
  const active = jobs.length - done - failed;
  if (failed && done + failed === jobs.length) {
    updateDruckerJobStatus("failed", "批量完成，有失败", `成功 ${done} 条，失败 ${failed} 条。`);
    finalizeActiveQueueProject();
    refreshVideoTaskHistoryForJobs(jobs);
  } else if (done === jobs.length) {
    updateDruckerJobStatus("ok", "批量已完成", `成功 ${done}/${jobs.length} 条。`);
    maybeAutoSubmitPublish();
    finalizeActiveQueueProject();
    refreshVideoTaskHistoryForJobs(jobs);
  } else {
    updateDruckerJobStatus("checking", "批量生成中", `生成中 ${active} 条，成功 ${done} 条，失败 ${failed} 条。`);
  }
  updateProgress(Math.max(state.progress, 60 + Math.round(((done + failed) / jobs.length) * 40)));
}

function syncActiveQueueProjectProgress(jobs) {
  if (!state.projectQueue.activeProjectId) return;
  const item = state.projectQueue.items.find((entry) => entry.id === state.projectQueue.activeProjectId);
  if (!item) return;
  const total = jobs.length || item.total || item.taskCount || 0;
  const done = jobs.filter((job) => isDruckerDone(job.status)).length;
  const failed = jobs.filter((job) => isDruckerFailed(job.status)).length;
  const runningStatuses = ["running", "processing", "submitting", "checking", "retrying", "syncing"];
  const running = jobs.filter((job) => {
    const status = String(job.status || "").toLowerCase();
    return runningStatuses.includes(status) && !isDruckerDone(status) && !isDruckerFailed(status);
  }).length;
  const pending = Math.max(total - done - failed - running, 0);
  const activeJob = jobs.find((job) => !isDruckerDone(job.status) && !isDruckerFailed(job.status))
    || jobs.find((job) => isDruckerFailed(job.status));
  const activeIndex = activeJob ? Math.max(jobs.indexOf(activeJob), 0) + 1 : Math.min(done + failed, total || jobs.length);
  const stepText = activeJob ? taskStepSummary(activeJob) : "";
  item.status = "running";
  item.completed = done;
  item.failed = failed;
  item.running = running;
  item.pending = pending;
  item.total = total;
  item.outputDir = jobs.find((job) => job.outputDir)?.outputDir || state.druckerJob.outputDir || item.outputDir || "";
  item.jobId = jobs.find((job) => job.jobId)?.jobId || item.jobId || "";
  item.message = [
    total ? `当前：第 ${activeIndex || 1}/${total} 条` : "",
    stepText,
    failed ? `失败：${failed}` : "",
  ].filter(Boolean).join("；") || "生成中";
  renderProjectQueue();
  saveQueueRuntime(item);
}

function updateDruckerJobStatus(status, label, detail) {
  const dot = $("druckerJobDot");
  dot.className = `service-dot ${status === "ok" ? "ok" : status === "failed" ? "failed" : status === "checking" ? "checking" : "waiting"}`;
  $("druckerJobStatusText").textContent = label;
  $("druckerJobTitle").textContent = label;
  $("druckerJobDetail").textContent = detail;
  updateBatchGenerationSummary();
}

function renderDruckerJobList() {
  const list = $("druckerJobList");
  if (!list) return;
  const jobs = Object.values(state.druckerJob.jobs || {});
  if (!jobs.length) {
    list.innerHTML = "";
    updateBatchGenerationSummary();
    return;
  }
  list.innerHTML = jobs
    .map((job) => {
      const badge = isDruckerDone(job.status) ? "done" : isDruckerFailed(job.status) ? "failed" : "running";
      const retryLabel = retryButtonText(job);
      const retryTitle = retryButtonTitle(job);
      return `
        <article class="drucker-job-item">
          <span class="state-badge ${badge}">${escapeHtml(job.label || statusLabel(job.status))}</span>
          <div>
            <strong>${escapeHtml(job.title)}</strong>
            <p>${escapeHtml(job.detail || `类型：${job.videoType || job.kind || "视频"}；等待本地视频引擎返回状态`)}</p>
            ${renderTaskStepProgress(job)}
            ${job.jobId && !isDruckerDone(job.status) && !isDruckerFailed(job.status) ? `<button class="mini-btn" data-cancel-video="${escapeHtml(job.scriptId)}" type="button">取消</button>` : ""}
            ${isDruckerFailed(job.status) ? `<button class="mini-btn" data-retry-video="${escapeHtml(job.scriptId)}" title="${escapeHtml(retryTitle)}" type="button">${escapeHtml(retryLabel)}</button>` : ""}
          </div>
        </article>`;
    })
    .join("");
  updateBatchGenerationSummary();
}

function statusLabel(status) {
  return {
    queued: "等待",
    paused: "已暂停",
    submitting: "提交中",
    running: "生成中",
    completed: "成功",
    finished: "成功",
    failed: "失败",
    interrupted: "已中断",
  }[String(status || "").toLowerCase()] || "等待";
}

function statusClass(status) {
  const value = String(status || "").toLowerCase();
  if (["completed", "finished", "done", "success"].includes(value)) return "done";
  if (["failed", "error", "cancelled", "canceled", "interrupted", "finished_with_errors", "finished_with_cancelled"].includes(value)) return "failed";
  if (["running", "queued", "submitting", "checking"].includes(value)) return "running";
  if (value === "paused") return "warning";
  return "waiting";
}

async function checkV12Health(options = {}) {
  if (state.v12.checking) return;
  const silent = Boolean(options.silent);
  state.v12.checking = true;
  updateV12Status("checking", "检测中", "正在检查本地视频引擎连接...");
  try {
    const response = await fetch("/api/v12/health", {
      method: "GET",
      cache: "no-store",
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.ok) {
      throw new Error(data.error || `HTTP ${response.status}`);
    }
    state.v12.ok = true;
    state.v12.serviceUrl = data.videoUrl || data.v12Url || state.v12.serviceUrl;
    updateV12Status("ok", "已连接", `本地视频引擎在线：${state.v12.serviceUrl}`);
    if (!silent) logEvent("本地视频引擎已连接", `视频服务在线：${state.v12.serviceUrl}`);
  } catch (error) {
    state.v12.ok = false;
    const detail = location.protocol === "file:"
      ? "请用 AutoFlow 本地服务打开页面，否则浏览器会拦截本地接口检测。"
      : (error.message || "本地视频引擎未连接。");
    updateV12Status("failed", "未连接", detail);
    if (!silent) logEvent("本地视频引擎未连接", detail);
  } finally {
    state.v12.checking = false;
  }
}

function updateV12Status(status, label, detail) {
  const dot = $("v12StatusDot");
  dot.className = `service-dot ${status}`;
  $("v12StatusText").textContent = label;
  $("v12ServiceTitle").textContent = status === "ok" ? "本地视频引擎可用" : status === "checking" ? "正在检测本地视频引擎" : "本地视频引擎不可用";
  $("v12ServiceDetail").textContent = detail;
}

function renderSteps() {
  const productionButtons = steps
    .map(
      (step, index) => `
      <button class="step-button ${!state.systemViewActive && !state.analyticsViewActive && index === state.stepIndex ? "is-active" : ""}" type="button" data-step="${index}" ${!state.systemViewActive && !state.analyticsViewActive && index === state.stepIndex ? 'aria-current="step"' : ""}>
        <span class="step-index">${String(index + 1).padStart(2, "0")}</span>
        <span class="step-main">
          <strong>${step.title}</strong>
          <span>${step.hint}</span>
        </span>
      </button>`
    )
    .join("");
  $("stepList").innerHTML = `
    ${productionButtons}
    <div class="step-separator" aria-hidden="true"></div>
    <button class="step-button system-step-button ${state.systemViewActive ? "is-active" : ""}" type="button" data-system-step ${state.systemViewActive ? 'aria-current="page"' : ""}>
      <span class="step-index system-step-icon">检</span>
      <span class="step-main">
        <strong>${systemStep.title}</strong>
        <span>${systemStep.hint}</span>
      </span>
    </button>
    <button class="step-button analytics-step-button ${state.analyticsViewActive ? "is-active" : ""}" type="button" data-analytics-step ${state.analyticsViewActive ? 'aria-current="page"' : ""}>
      <span class="step-index system-step-icon">数</span>
      <span class="step-main">
        <strong>${analyticsStep.title}</strong>
        <span>${analyticsStep.hint}</span>
      </span>
    </button>`;
  document.querySelectorAll("[data-step]").forEach((button) => {
    button.addEventListener("click", () => {
      const stepIndex = Number(button.dataset.step);
      goStep(stepIndex, { refreshResults: steps[stepIndex]?.id === "results" });
    });
  });
  document.querySelector("[data-system-step]")?.addEventListener("click", goSystemStep);
  document.querySelector("[data-analytics-step]")?.addEventListener("click", goAnalyticsStep);
}

function renderAll() {
  renderSteps();
  renderView();
  renderTopics();
  renderSendVideoTypeSelect();
  renderScripts();
  renderVideoRows();
  renderResults();
  renderDruckerJobList();
  renderPublishAuth();
  renderPublishCapabilityHint();
  renderPublishQueue();
  renderPublishJobs();
  renderProjectQueue();
  renderHotspots();
  renderBenchmarkReferenceStatus();
  renderKnowledgeStatus();
  renderSystemCheck();
  updateSummary();
  updateMetrics();
  bindTextareaPersistence();
  updateActionAvailability();
}

function renderView() {
  const current = state.analyticsViewActive ? analyticsStep : state.systemViewActive ? systemStep : steps[state.stepIndex];
  document.querySelectorAll(".step-view").forEach((view) => {
    view.classList.toggle("is-active", view.dataset.view === current.id);
  });
  $("stageEyebrow").textContent = state.analyticsViewActive ? "数据中心" : state.systemViewActive ? "系统检查" : `步骤 ${String(state.stepIndex + 1).padStart(2, "0")}`;
  $("stageTitle").textContent = current.title;
  $("stagePill").textContent = current.hint;
  $("stepCounter").textContent = state.systemViewActive || state.analyticsViewActive ? `${steps.length} / ${steps.length}` : `${state.stepIndex + 1} / ${steps.length}`;
  $("topStatusText").textContent = current.title;
  document.body.classList.toggle("system-view-active", state.systemViewActive);
  document.body.classList.toggle("analytics-view-active", state.analyticsViewActive);
  document.body.classList.toggle("video-view-active", !state.systemViewActive && !state.analyticsViewActive && current.id === "video");
  document.body.classList.toggle("publish-view-active", !state.systemViewActive && !state.analyticsViewActive && current.id === "publish");
  document.body.classList.toggle("results-view-active", !state.systemViewActive && !state.analyticsViewActive && current.id === "results");
  if (state.analyticsViewActive) window.AutoFlowAnalytics?.activate();
  updateInsightPanelMode();
  updateVideoHistoryAutoRefresh();
}

function updateActionAvailability() {
  const selectedCount = selectedTopics().length;
  const hasScripts = state.scripts.length > 0;
  const canGenerateTopics = !state.running && !state.topicsGenerating;
  const topicReason = state.topicsGenerating ? "正在生成选题" : "运行中，暂不能生成选题";
  ["quickRunBtn", "confirmIndustryBtn", "generateTopicsBtn"].forEach((id) => {
    const button = $(id);
    if (!button) return;
    button.disabled = !canGenerateTopics;
    button.title = canGenerateTopics ? "" : topicReason;
  });
  const quickRunBtn = $("quickRunBtn");
  if (quickRunBtn) quickRunBtn.textContent = state.topicsGenerating ? "生成选题中..." : "生成选题";
  const confirmIndustryBtn = $("confirmIndustryBtn");
  if (confirmIndustryBtn) confirmIndustryBtn.textContent = state.topicsGenerating ? "生成选题中..." : "生成选题";
  const generateTopicsBtn = $("generateTopicsBtn");
  if (generateTopicsBtn) generateTopicsBtn.textContent = state.topicsGenerating ? "生成选题中..." : "生成选题";
  const generateBenchmarkTopicsBtn = $("generateBenchmarkTopicsBtn");
  if (generateBenchmarkTopicsBtn) {
    generateBenchmarkTopicsBtn.disabled = !canGenerateTopics || state.benchmarkReference.running;
    generateBenchmarkTopicsBtn.textContent = state.benchmarkReference.running ? "对标生成中..." : "根据对标账号生成选题";
    generateBenchmarkTopicsBtn.title = canGenerateTopics ? "" : topicReason;
  }

  const generateScriptsBtn = $("generateScriptsBtn");
  const selectionGenerateScriptsBtn = $("selectionGenerateScriptsBtn");
  const scriptsDisabled = !selectedCount || state.scriptsGenerating || state.topicsGenerating;
  if (generateScriptsBtn) {
    generateScriptsBtn.disabled = scriptsDisabled;
    generateScriptsBtn.textContent = state.scriptsGenerating ? "生成文案中..." : "生成文案";
    generateScriptsBtn.title = !selectedCount
      ? "请先选择候选选题"
      : state.scriptsGenerating
        ? "正在生成文案"
        : state.topicsGenerating
          ? "请等选题生成完成"
          : "";
  }
  if (selectionGenerateScriptsBtn) {
    selectionGenerateScriptsBtn.disabled = scriptsDisabled;
    selectionGenerateScriptsBtn.textContent = state.scriptsGenerating ? "生成文案中..." : "生成文案";
    selectionGenerateScriptsBtn.title = generateScriptsBtn?.title || "";
  }

  const sendButton = $("sendToVideoBtn");
  const sendTypeSelect = $("sendVideoTypeSelect");
  const videoSendDisabled = !hasScripts || state.scriptsGenerating || state.topicsGenerating;
  if (sendButton) {
    sendButton.disabled = videoSendDisabled;
    sendButton.title = !hasScripts
      ? "请先生成文案"
      : state.scriptsGenerating
        ? "文案正在重新生成，完成后再发送"
        : state.topicsGenerating
          ? "选题正在重新生成，完成后再发送"
          : "";
  }
  if (sendTypeSelect) sendTypeSelect.disabled = videoSendDisabled;

  document.querySelectorAll("[data-generate-current-video], [data-generate-one]").forEach((button) => {
    const scriptId = button.dataset.generateOne || "";
    const script = scriptId ? state.scripts.find((item) => item.id === scriptId) : null;
    const targetType = script?.videoType || state.activeVideoType;
    const targetScripts = script ? [script] : modeScripts(targetType);
    const sameTypeRunning = activeVideoJobsForType(targetType).length > 0;
    const configIssue = videoConfigIssue(targetType, videoConfigSummary());
    const actionState = videoModeActionState(targetType, targetScripts.length, configIssue);
    button.disabled = actionState.generateDisabled;
    button.title = actionState.generateTitle || (sameTypeRunning ? `${targetType}已有任务运行中` : "");
  });

  document.querySelectorAll("[data-save-to-queue]").forEach((button) => {
    const targetType = state.activeVideoType;
    const actionState = videoModeActionState(targetType, modeScripts(targetType).length, "");
    button.disabled = actionState.saveDisabled;
    button.title = actionState.saveTitle;
  });

  const openTotalOutputBtn = $("openTotalOutputBtn");
  if (openTotalOutputBtn) {
    openTotalOutputBtn.disabled = false;
    openTotalOutputBtn.title = "打开所有视频成品所在的总输出目录";
  }
}

function goStep(nextIndex, options = {}) {
  setConfigPanel(false);
  state.systemViewActive = false;
  state.analyticsViewActive = false;
  state.stepIndex = Math.max(0, Math.min(steps.length - 1, nextIndex));
  saveUiState();
  renderAll();
  window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  if (options.refreshResults) {
    refreshVideoTaskResults();
  } else {
    refreshResultsViewIfNeeded();
  }
}

function refreshResultsViewIfNeeded() {
  if (steps[state.stepIndex]?.id !== "results") return;
  if (state.videoTaskHistory.resultsRefreshInFlight) return;
  state.videoTaskHistory.resultsRefreshInFlight = true;
  Promise.resolve()
    .then(() => {
      if (hasRefreshableDruckerJob()) return refreshDruckerJob();
      return null;
    })
    .then(() => loadVideoTaskHistory({ silent: true }))
    .catch((error) => {
      logEvent("任务结果刷新失败", error.message || "请稍后再试。");
    })
    .finally(() => {
      state.videoTaskHistory.resultsRefreshInFlight = false;
    });
}

function isResultsViewActive() {
  return !state.systemViewActive && !state.analyticsViewActive && steps[state.stepIndex]?.id === "results";
}

function hasRunningVideoHistoryRecords() {
  return dateRangeVisibleVideoHistoryRecords().some((record) => videoHistoryStatusKey(record) === "running");
}

function shouldPauseVideoHistoryAutoRefresh(options = {}) {
  if (!options.viewActive) return false;
  if (options.focusedControl || options.openPopover) return true;
  return Number(options.interactionUntil || 0) > Number(options.now || 0);
}

function markVideoHistoryInteraction(target) {
  if (!isResultsViewActive() || !target?.closest?.(VIDEO_HISTORY_INTERACTION_SELECTOR)) return;
  state.videoTaskHistory.interactionHoldUntil = Date.now() + VIDEO_HISTORY_INTERACTION_HOLD_MS;
}

function isVideoHistoryInteractionActive() {
  const activeElement = document.activeElement;
  return shouldPauseVideoHistoryAutoRefresh({
    viewActive: isResultsViewActive(),
    focusedControl: Boolean(activeElement?.matches?.(VIDEO_HISTORY_FOCUSED_CONTROL_SELECTOR)),
    openPopover: Boolean(document.querySelector(".result-row-more[open], .script-publish-targets-fold[open]")),
    interactionUntil: state.videoTaskHistory.interactionHoldUntil,
    now: Date.now(),
  });
}

function videoHistoryAutoRefreshRenderKey(records = [], jobs = []) {
  const recordKeys = (Array.isArray(records) ? records : []).map((record) => [
    String(record?.id || record?.recordId || record?.jobId || record?.createdAt || ""),
    String(record?.status || "").toLowerCase(),
    String(record?.message || ""),
    String(record?.currentStep || ""),
    Number(record?.total || 0),
    Number(record?.completed || 0),
    Number(record?.failed || 0),
    (Array.isArray(record?.items) ? record.items : []).map((item, index) => [
      String(item?.id || item?.itemId || item?.index || index),
      String(item?.status || "").toLowerCase(),
      String(item?.message || ""),
      String(item?.currentStep || ""),
      String(item?.videoPath || item?.originalVideoPath || item?.aiEditedVideoPath || item?.outputPath || ""),
      String(item?.aiEditStatus || "").toLowerCase(),
      (Array.isArray(item?.steps) ? item.steps : []).map((step) => [
        String(step?.key || ""),
        String(step?.status || "").toLowerCase(),
        String(step?.message || ""),
      ]),
    ]),
  ]).sort((left, right) => String(left[0]).localeCompare(String(right[0])));
  const jobKeys = (Array.isArray(jobs) ? jobs : []).map((job, index) => [
    String(job?.jobId || job?.scriptId || index),
    String(job?.status || "").toLowerCase(),
    String(job?.outputPath || job?.originalVideoPath || job?.aiEditedVideoPath || ""),
  ]).sort((left, right) => String(left[0]).localeCompare(String(right[0])));
  return JSON.stringify([recordKeys, jobKeys]);
}

function updateVideoHistoryAutoRefresh() {
  const shouldRefresh = isResultsViewActive() && hasRunningVideoHistoryRecords();
  if (!shouldRefresh) {
    stopVideoHistoryAutoRefresh();
    return;
  }
  if (state.videoTaskHistory.autoRefreshTimer) return;
  state.videoTaskHistory.autoRefreshTimer = window.setInterval(runVideoHistoryAutoRefreshTick, VIDEO_HISTORY_AUTO_REFRESH_MS);
}

function stopVideoHistoryAutoRefresh() {
  if (!state.videoTaskHistory.autoRefreshTimer) return;
  window.clearInterval(state.videoTaskHistory.autoRefreshTimer);
  state.videoTaskHistory.autoRefreshTimer = null;
}

async function runVideoHistoryAutoRefreshTick() {
  if (!isResultsViewActive() || !hasRunningVideoHistoryRecords()) {
    stopVideoHistoryAutoRefresh();
    return;
  }
  if (isVideoHistoryInteractionActive()) return;
  if (state.videoTaskHistory.autoRefreshInFlight) return;
  state.videoTaskHistory.autoRefreshInFlight = true;
  const renderKeyBefore = videoHistoryAutoRefreshRenderKey(
    state.videoTaskHistory.items,
    Object.values(state.druckerJob.jobs || {}),
  );
  try {
    if (hasRefreshableDruckerJob()) {
      await refreshDruckerJob({ deferResultsRender: true });
    }
    await loadVideoTaskHistory({ silent: true, deferResultsRender: true });
    const renderKeyAfter = videoHistoryAutoRefreshRenderKey(
      state.videoTaskHistory.items,
      Object.values(state.druckerJob.jobs || {}),
    );
    if (renderKeyBefore !== renderKeyAfter) {
      renderResults();
    } else {
      updateResultsSidebar();
    }
  } catch (error) {
    logEvent("任务结果自动刷新失败", error.message || "请稍后再试。");
  } finally {
    state.videoTaskHistory.autoRefreshInFlight = false;
    updateVideoHistoryAutoRefresh();
  }
}

function goSystemStep() {
  setConfigPanel(false);
  state.analyticsViewActive = false;
  state.systemViewActive = true;
  saveUiState();
  renderAll();
  window.scrollTo({ top: 0, left: 0, behavior: "auto" });
}

function goAnalyticsStep() {
  setConfigPanel(false);
  state.systemViewActive = false;
  state.analyticsViewActive = true;
  saveUiState();
  renderAll();
  window.scrollTo({ top: 0, left: 0, behavior: "auto" });
}

function normalizeHotspot(item, index = 0) {
  if (!item || typeof item !== "object") return null;
  const title = clean(item.title);
  if (!title) return null;
  return {
    title,
    source: clean(item.source) || "今日热榜",
    rank: clean(item.rank) || String(index + 1),
    heat: clean(item.heat),
    heatScore: Number.isFinite(Number(item.heatScore)) ? Number(item.heatScore) : Math.max(40, 92 - index * 3),
    url: clean(item.url),
    reason: clean(item.reason),
    capturedAt: clean(item.capturedAt || item.captured_at),
  };
}

function normalizeHotspots(items) {
  const seen = new Set();
  return (Array.isArray(items) ? items : [])
    .map(normalizeHotspot)
    .filter(Boolean)
    .filter((item) => {
      if (seen.has(item.title)) return false;
      seen.add(item.title);
      return true;
    })
    .slice(0, 30);
}

function currentHotspotCount() {
  const value = Number($("hotspotCountInput")?.value || state.hotspots.count || 10);
  return clamp(Number.isFinite(value) ? value : 10, 3, 20);
}

function rememberedHotspots() {
  return normalizeHotspots(state.hotspots.lastItems?.length ? state.hotspots.lastItems : state.hotspots.items);
}

function hotspotPayloadForTopic(topic = null) {
  if (topic?.hotspot && typeof topic.hotspot === "object") {
    return normalizeHotspots([topic.hotspot]);
  }
  return normalizeHotspots(state.hotspots.items).slice(0, 10);
}

function renderHotspots() {
  const autoInput = $("hotspotAutoInput");
  const fetchButton = $("fetchHotspotsBtn");
  const clearButton = $("clearHotspotsBtn");
  const status = $("hotspotStatus");
  const list = $("hotspotList");
  const sourceText = $("hotspotSourceText");
  if (autoInput) autoInput.checked = Boolean(state.hotspots.autoFetch);
  if (fetchButton) {
    fetchButton.disabled = state.hotspots.fetching || state.topicsGenerating || state.scriptsGenerating;
    fetchButton.textContent = state.hotspots.fetching ? "抓取中..." : "抓取热点";
  }
  if (clearButton) clearButton.disabled = state.hotspots.fetching || !state.hotspots.items.length;
  if (sourceText) sourceText.textContent = `来源：${state.hotspots.source || "今日热榜综合"}`;
  if (status) {
    status.textContent = state.hotspots.status || "尚未抓取热点；不影响手动生成。";
    status.classList.toggle("is-failed", /失败|错误|无法|未配置/.test(status.textContent));
  }
  if (!list) return;
  const countInput = $("hotspotCountInput");
  if (countInput) countInput.value = String(currentHotspotCount());
  const items = normalizeHotspots(state.hotspots.items).slice(0, currentHotspotCount());
  list.hidden = !items.length;
  list.innerHTML = items
    .map((item, index) => {
      const meta = [
        item.source,
        item.rank ? `第 ${item.rank} 位` : "",
        item.heat,
        item.capturedAt ? `抓取：${item.capturedAt}` : "",
      ].filter(Boolean).join(" · ");
      return `
        <article class="hotspot-card">
          <span>${String(index + 1).padStart(2, "0")}</span>
          <div>
            <strong>${escapeHtml(item.title)}</strong>
            <small>${escapeHtml(meta || "今日热榜")}</small>
            ${item.reason ? `<p>${escapeHtml(item.reason)}</p>` : ""}
            <div class="hotspot-card-actions">
              <button class="mini-btn" type="button" data-hotspot-topic="${index}">用它生成选题</button>
              ${item.url ? `<a href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer">查看来源</a>` : ""}
            </div>
          </div>
        </article>
      `;
    })
    .join("");
  document.querySelectorAll("[data-hotspot-topic]").forEach((button) => {
    button.disabled = state.topicsGenerating || state.scriptsGenerating;
    button.addEventListener("click", () => {
      const index = Number(button.dataset.hotspotTopic);
      const hotspot = normalizeHotspots(state.hotspots.items)[index];
      if (!hotspot) {
        logEvent("热点不可用", "请重新抓取热点后再生成选题。");
        return;
      }
      generateTopics({
        hotspots: [hotspot],
        skipAutoFetch: true,
        pendingTitle: "正在基于该热点生成选题",
        pendingDetail: `热点：${hotspot.title}`,
        jumpImmediately: true,
      });
    });
  });
}

async function fetchHotspots(options = {}) {
  if (state.hotspots.fetching) return normalizeHotspots(state.hotspots.items);
  const industry = clean($("industryInput")?.value) || "财税合规";
  const count = currentHotspotCount();
  state.hotspots.fetching = true;
  state.hotspots.count = count;
  state.hotspots.status = `正在从今日热榜抓取，并按“${industry}”筛选 ${count} 条热点...`;
  renderHotspots();
  try {
    const response = await fetch("/api/hotspots/fetch", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ industry, count }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.ok) throw new Error(data.error || `HTTP ${response.status}`);
    const items = normalizeHotspots(data.items).slice(0, count);
    state.hotspots.items = items;
    state.hotspots.lastItems = items;
    state.hotspots.source = data.source || "今日热榜";
    state.hotspots.fetchedAt = items[0]?.capturedAt || "";
    state.hotspots.status = data.message || `已抓取 ${items.length} 条热点。`;
    saveFlowState();
    if (options.manual) logEvent("热点抓取完成", state.hotspots.status);
    renderHotspots();
    return items;
  } catch (error) {
    const fallback = rememberedHotspots().slice(0, count);
    state.hotspots.status = fallback.length
      ? `热点抓取失败：${error.message || "请稍后重试。"} 已保留上次 ${fallback.length} 条热点，可继续使用或稍后重试。`
      : `热点抓取失败：${error.message || "请稍后重试。"} 请检查网络、LLM 配置或今日热榜访问状态。`;
    if (fallback.length) state.hotspots.items = fallback;
    saveFlowState();
    renderHotspots();
    logEvent("热点抓取失败", error.message || "请检查 LLM 配置或今日热榜访问状态。");
    if (fallback.length) return fallback;
    throw error;
  } finally {
    state.hotspots.fetching = false;
    renderHotspots();
  }
}

function clearHotspots() {
  state.hotspots.items = [];
  state.hotspots.lastItems = [];
  state.hotspots.fetchedAt = "";
  state.hotspots.status = state.hotspots.autoFetch ? "已清空热点；生成选题前会重新抓取。" : "已清空热点；不影响手动生成。";
  saveFlowState();
  renderHotspots();
}

async function generateTopics(options = {}) {
  if (state.running || state.topicsGenerating) return;
  const industry = clean($("industryInput").value) || "财税合规";
  const count = clamp(Number($("topicCountInput").value || 5), 1, 30);
  const fixedHotspots = normalizeHotspots(options.hotspots).slice(0, 10);
  state.topicGenerationTitle = clean(options.pendingTitle) || "";
  state.topicGenerationDetail = clean(options.pendingDetail) || "";
  state.topicGenerationError = "";
  state.topicsGenerating = true;
  if (!fixedHotspots.length && state.hotspots.autoFetch && !state.hotspots.fetching) {
    state.hotspots.status = "生成选题前正在自动抓取热点...";
  }
  renderTopics();
  renderScripts();
  renderHotspots();
  if (options.jumpImmediately) goStep(1);
  logEvent("正在生成选题", fixedHotspots.length ? `正在围绕热点“${fixedHotspots[0].title}”生成选题。` : `把“${industry}”和选题提示词提交给大语言模型。`);
  try {
    let hotspots = fixedHotspots.length ? fixedHotspots : normalizeHotspots(state.hotspots.items).slice(0, 10);
    if (!fixedHotspots.length && state.hotspots.autoFetch && !options.skipAutoFetch) {
      hotspots = await fetchHotspots({ manual: false });
      if (!hotspots.length) throw new Error("自动抓取没有返回可用热点。");
      logEvent("自动热点已准备", `已把 ${hotspots.length} 条热点作为选题变量。`);
    }
    const response = await fetch("/api/topics/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userInput: industry,
        count,
        prompt: $("topicPromptInput").value,
        hotspots,
        knowledgeEnabled: knowledgeEnabledForTopicRequest(),
        knowledgeEnhanced: knowledgeEnhancedForRequest(),
      }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.ok) throw new Error(data.error || `HTTP ${response.status}`);
    state.topics = (data.topics || []).map((topic, index) => ({
      id: topic.id || `topic_${index + 1}`,
      title: topic.title || `选题 ${index + 1}`,
      angle: topic.angle || "大语言模型生成",
      reason: topic.reason || topic.angle || "大语言模型生成",
      audience: topic.audience || "",
      selected: index === 0,
      heat: topic.heat || Math.max(60, 90 - index * 3),
      hotspot: normalizeHotspot(topic.hotspot, index),
      hotspotSummary: clean(topic.hotspotSummary),
      raw: topic.raw || topic.title || "",
    }));
    state.scripts = [];
    state.topicGenerationError = "";
    updateProgress(18);
    saveFlowState();
    if (data.knowledgeWarning) logEvent("知识库提示", data.knowledgeWarning);
    logEvent("已生成选题", fixedHotspots.length ? `已基于热点“${fixedHotspots[0].title}”生成 ${state.topics.length} 个候选选题。` : `根据“${industry}”生成 ${state.topics.length} 个候选选题，默认选中第 1 个。`);
    renderAll();
    if (options.stayOnTopics !== false) goStep(1);
  } catch (error) {
    goStep(1);
    state.topicGenerationError = error.message || "请先在配置中心检查 LLM Base URL、API Key 和模型名。";
    logEvent("选题生成失败", state.topicGenerationError);
    renderTopics();
  } finally {
    state.topicsGenerating = false;
    renderTopics();
    renderScripts();
    renderHotspots();
  }
}

function renderTopics() {
  const grid = $("topicGrid");
  const pendingTitle = clean(state.topicGenerationTitle) || "正在重新生成选题";
  const pendingDetail = clean(state.topicGenerationDetail) || "生成完成后会显示在这里；已有文案暂时保留。";
  const statusHtml = state.topicsGenerating
    ? generationStatusHtml(pendingTitle, pendingDetail)
    : "";
  if (!state.topics.length) {
    if (!state.topicsGenerating && clean(state.topicGenerationError)) {
      grid.innerHTML = emptyState("选题生成失败", state.topicGenerationError, "失败", "failed");
      updateActionAvailability();
      return;
    }
    grid.innerHTML = statusHtml + emptyState(
      state.topicsGenerating ? "正在生成候选选题" : "还没有候选选题",
      state.topicsGenerating ? (clean(state.topicGenerationDetail) || "请稍候，生成完成后会显示在这里。") : "点击“生成 5 个选题”后会显示在这里。",
      state.topicsGenerating ? "生成中..." : "空状态",
      state.topicsGenerating ? "running" : "waiting"
    );
    updateActionAvailability();
    return;
  }
  const scriptStatusHtml = state.scriptsGenerating
      ? generationStatusHtml("正在基于已选选题生成文案", "当前选中的选题会作为文案生成依据，请稍候。")
      : "";
  grid.innerHTML = statusHtml + scriptStatusHtml + state.topics
    .map(
      (topic) => `
      <article class="topic-card ${topic.selected ? "is-selected" : ""} ${state.topicsGenerating ? "is-regenerating" : ""} ${state.scriptsGenerating && topic.selected ? "is-source-generating" : ""}">
        <label>
          <input type="checkbox" ${topic.selected ? "checked" : ""} data-topic-check="${topic.id}" />
          <span class="topic-copy">
            <p><strong>标题：</strong>${escapeHtml(topic.title)}</p>
            <p><strong>推荐理由：</strong>${escapeHtml(topic.reason || topic.angle || "大语言模型生成")}</p>
            ${clean(topic.hotspotSummary) ? `<p><strong>热点变量：</strong>${escapeHtml(topic.hotspotSummary)}</p>` : ""}
            ${clean(topic.audience) ? `<p><strong>适合人群：</strong>${escapeHtml(topic.audience)}</p>` : ""}
          </span>
        </label>
        ${state.scriptsGenerating && topic.selected ? `<span class="floating-status">生成文案中...</span>` : ""}
      </article>`
    )
    .join("");
  document.querySelectorAll("[data-topic-check]").forEach((input) => {
    input.addEventListener("change", () => {
      const topic = state.topics.find((item) => item.id === input.dataset.topicCheck);
      if (topic) topic.selected = input.checked;
      saveFlowState();
      renderTopics();
      renderVideoRows();
      updateSummary();
      updateMetrics();
      updateActionAvailability();
    });
  });
  updateActionAvailability();
}

function generationStatusHtml(title, detail) {
  return `
    <div class="generation-status">
      <span class="status-spinner" aria-hidden="true"></span>
      <strong>${escapeHtml(title)}</strong>
      <small>${escapeHtml(detail)}</small>
    </div>`;
}

async function generateScripts() {
  const selected = selectedTopics();
  if (!selected.length) {
    logEvent("缺少选题", "请先至少勾选一个候选选题。");
    return;
  }
  const scripts = [];
  state.scriptsGenerating = true;
  renderTopics();
  renderScripts();
  logEvent("正在生成文案", `准备为 ${selected.length} 个选题逐条调用大语言模型。`);
  for (const [index, topic] of selected.entries()) {
    try {
      const response = await fetch("/api/scripts/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: topic.raw || topic.title,
          style: clean($("scriptStyleInput").value),
          length: clean($("scriptLengthInput").value) || "300字",
          prompt: $("scriptPromptInput").value,
          hotspots: hotspotPayloadForTopic(topic),
          knowledgeEnabled: knowledgeEnabledForScriptRequest(),
          knowledgeEnhanced: knowledgeEnhancedForRequest(),
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.ok) throw new Error(data.error || `HTTP ${response.status}`);
      scripts.push({
        id: `script_${topic.id}`,
        topicId: topic.id,
        title: topic.title,
        content: data.script || "",
        citations: Array.isArray(data.citations) ? data.citations : [],
        hotspot: topic.hotspot || null,
        hotspotSummary: clean(topic.hotspotSummary),
        videoType: selectedSendVideoType(),
        voice: "默认知性男声",
        cover: "商务可信封面",
        status: "waiting",
      });
      if (data.knowledgeWarning) logEvent("知识库提示", data.knowledgeWarning);
      logEvent("文案已生成", topic.title);
      updateProgress(20 + Math.round(((index + 1) / selected.length) * 24));
    } catch (error) {
      logEvent("文案生成失败", `${topic.title}；${error.message || "请检查 LLM 配置。"}`);
    }
  }
  state.scriptsGenerating = false;
  renderTopics();
  if (!scripts.length) {
    renderScripts();
    return;
  }
  resetVideoRunStateForNewDraft();
  state.scripts = initializeVideoDraftScripts(scripts);
  updateProgress(44);
  saveFlowState();
  logEvent("已生成文案", `成功生成 ${state.scripts.length}/${selected.length} 条文案。`);
  renderAll();
}

function renderCitationList(citations) {
  const items = Array.isArray(citations) ? citations.filter(Boolean) : [];
  if (!items.length) return "";
  return `
    <div class="citation-list">
      <strong>引用来源</strong>
      <ol>
        ${items
          .map((item) => {
            const sourceName = clean(item.sourceName) || "未命名资料";
            const openId = clean(item.openId || item.fileId);
            const sourcePath = clean(item.sourcePath);
            const chunkIndex = clean(item.chunkIndex) || "1";
            const excerpt = clean(item.excerpt);
            const reason = clean(item.selectionReason);
            return `
              <li>
                <b>${renderKnowledgeFileName(sourceName, openId)}</b>
                ${sourcePath ? `（${escapeHtml(sourcePath)}，片段 ${escapeHtml(chunkIndex)}）` : ""}
                ${reason ? `；AI 选择理由：${escapeHtml(reason)}` : ""}
                ${excerpt ? `：${escapeHtml(excerpt)}` : ""}
              </li>`;
          })
          .join("")}
      </ol>
    </div>`;
}

function renderScripts() {
  const list = $("scriptList");
  const sendButton = $("sendToVideoBtn");
  const sendTypeSelect = $("sendVideoTypeSelect");
  if (sendButton) sendButton.disabled = !state.scripts.length;
  if (sendTypeSelect) sendTypeSelect.disabled = !state.scripts.length;
  updateActionAvailability();
  if (!state.scripts.length) {
    list.innerHTML = emptyState(
      state.scriptsGenerating ? "正在生成文案" : "还没有文案",
      state.scriptsGenerating ? "请稍候，生成完成后会显示在这里。" : "选中选题后点击“生成文案”。",
      state.scriptsGenerating ? "生成中..." : "空状态",
      state.scriptsGenerating ? "running" : "waiting"
    );
    return;
  }
  const statusHtml = state.scriptsGenerating
    ? generationStatusHtml("正在重新生成文案", "旧文案会暂时保留，完成后会替换当前成稿。")
    : "";
  list.innerHTML = statusHtml + state.scripts
    .map(
      (script) => `
      <article class="script-card ${state.scriptsGenerating ? "is-regenerating" : ""} ${state.topicsGenerating ? "is-topic-refreshing" : ""}">
        <div class="script-card-head">
          <strong>${escapeHtml(script.title)}</strong>
          <span class="state-badge ${state.scriptsGenerating ? "running" : "waiting"}">${state.scriptsGenerating ? "重新生成中..." : "待审核"}</span>
        </div>
        ${clean(script.hotspotSummary) ? `<div class="script-hotspot">使用热点：${escapeHtml(script.hotspotSummary)}</div>` : ""}
        <textarea data-script-edit="${script.id}" data-auto-expand="script">${escapeHtml(script.content)}</textarea>
        ${renderCitationList(script.citations)}
      </article>`
    )
    .join("");
  document.querySelectorAll("[data-script-edit]").forEach((textarea) => {
    textarea.addEventListener("input", () => {
      const script = state.scripts.find((item) => item.id === textarea.dataset.scriptEdit);
      if (script) {
        script.content = textarea.value;
        script.contentFingerprint = videoScriptFingerprint(script);
        if (state.druckerJob.jobs?.[script.id]) {
          delete state.druckerJob.jobs[script.id];
          script.status = "waiting";
          script.jobId = "";
          script.outputPath = "";
          script.failureReason = "";
        }
      }
      expandTextareaToContent(textarea);
      saveTextareaSize(textarea);
      saveFlowState();
    });
  });
}

function renderSendVideoTypeSelect() {
  const select = $("sendVideoTypeSelect");
  if (!select) return;
  const currentValue = videoTypes.includes(select.value)
    ? select.value
    : videoTypes.includes(state.activeVideoType)
      ? state.activeVideoType
      : videoTypes[0];
  select.innerHTML = videoTypes.map((type) => `<option value="${escapeHtml(type)}">${escapeHtml(type)}</option>`).join("");
  select.value = videoTypes.includes(currentValue) ? currentValue : videoTypes[0];
}

function selectedSendVideoType() {
  const select = $("sendVideoTypeSelect");
  const value = clean(select?.value);
  return videoTypes.includes(value) ? value : videoTypes[0];
}

function sendScriptsToVideo() {
  if (!state.scripts.length) {
    logEvent("还没有文案", "请先生成或填写文案，再发送到视频生成。");
    return;
  }
  const targetVideoType = selectedSendVideoType();
  state.scripts.forEach((script) => {
    script.videoType = targetVideoType;
    if (!script.aiEditOverride || typeof script.aiEditOverride !== "object") script.aiEditOverride = { mode: "inherit" };
  });
  state.activeVideoType = targetVideoType;
  state.videoTaskFilter = targetVideoType;
  state.videoWorkspaceTab = "single";
  saveUiState();
  saveFlowState();
  renderAll();
  goStep(2);
  scrollToVideoTextInput(targetVideoType);
  logEvent("已发送到视频生成", `已把 ${state.scripts.length} 条文案发送到「${targetVideoType}」，正在查看对应文案输入。`);
}

function scrollToVideoTextInput(videoType) {
  window.setTimeout(() => {
    const selector = `[data-mode-text="${CSS.escape(videoType)}"]`;
    const textarea = document.querySelector(selector);
    const target = textarea?.closest(".v12-text-panel") || textarea;
    if (!target) return;
    target.scrollIntoView({ behavior: "smooth", block: "start" });
    textarea?.focus({ preventScroll: true });
  }, 80);
}

function renderVideoRows() {
  document.body.classList.toggle("modal-open", Boolean(state.coverModalOpen));
  renderVideoWorkspaceTabs();
  renderVideoModes();
  renderVideoModePanel();
  renderCoverModalPortal();
  renderVideoTaskTable();
  updateActionAvailability();
}

function renderCoverModalPortal() {
  let portal = $("coverModalPortal");
  if (!portal) {
    portal = document.createElement("div");
    portal.id = "coverModalPortal";
    document.body.appendChild(portal);
  }
  portal.innerHTML = renderCoverStyleModal();
}

function renderVideoWorkspaceTabs() {
  const isQueue = state.videoWorkspaceTab === "queue";
  const singleButton = $("videoSingleTabBtn");
  const queueButton = $("videoQueueTabBtn");
  if (singleButton) {
    singleButton.hidden = false;
    singleButton.textContent = "生成视频";
    singleButton.classList.toggle("is-active", !isQueue);
  }
  if (queueButton) {
    queueButton.hidden = false;
    queueButton.textContent = "批量项目";
    queueButton.classList.remove("view-link-btn");
    queueButton.classList.toggle("is-active", isQueue);
  }
  const queuePanel = $("projectQueuePanel");
  const singleTargets = [$("videoSingleWorkspace") || $("videoModeSelector"), $("videoModePanel"), $("videoTable")];
  if (queuePanel) queuePanel.hidden = !isQueue;
  singleTargets.forEach((target) => {
    if (target) target.hidden = isQueue;
  });
}

function renderVideoTaskTable() {
  const table = $("videoTable");
  if (!state.scripts.length) {
    table.innerHTML = emptyState("还没有可配置的视频任务", "先生成文案，再进入视频生成选择模式。");
    return;
  }
  const currentScripts = state.scripts.filter((script) => script.videoType === state.activeVideoType);
  const currentList = currentScripts.length
    ? currentScripts.map(renderCurrentModeVideoCard).join("")
    : emptyState(`当前没有${state.activeVideoType}任务`, "可以在下方全部任务总览里把文案切换到这个模式。");
  const overview = state.scripts.map(renderVideoOverviewRow).join("");
  table.innerHTML = `
    <section class="mode-task-section">
      <div class="mode-section-head">
        <div>
          <h4>当前模式任务</h4>
          <p>${escapeHtml(state.activeVideoType)}：${currentScripts.length} 条</p>
        </div>
      </div>
      <div class="mode-task-list">${currentList}</div>
    </section>
    <section class="mode-task-section">
      <div class="mode-section-head">
        <div>
          <h4>全部任务总览</h4>
          <p>这里可以给每条文案改视频模式，也可以单独生成。</p>
        </div>
      </div>
      <div class="video-overview-list">${overview}</div>
    </section>`;
  bindVideoRowEvents();
}

function renderVideoModes() {
  const target = $("videoModeSelector");
  if (!target) return;
  target.innerHTML = videoTypes.map((type) => {
    const meta = videoModeMeta[type];
    const count = state.scripts.filter((script) => script.videoType === type).length;
    return `
      <button class="video-mode-card ${state.activeVideoType === type ? "is-active" : ""}" data-video-mode="${escapeHtml(type)}" type="button">
        <span>${escapeHtml(meta.tag)}</span>
        <strong>${escapeHtml(type)}</strong>
        <small>${count} 条任务</small>
      </button>`;
  }).join("");
}

function videoConfigSummary() {
  const models = state.config.models || {};
  const llm = models.llm || {};
  const image = models.image || {};
  const voice = models.voice || {};
  const runninghub = models.runninghub || {};
  const runninghubAccount = selectedRunninghubAccount(state.config, runninghub.selectedAccountId);
  return {
    llmModel: llm.model || "gpt-5.4",
    imageModel: image.model || "gpt-image-2",
    pptImageModel: image.pptModel || image.model || "gpt-image-2",
    runninghubConcurrency: runninghub.selectedActualConcurrency || 4,
    rhAudioConcurrency: runninghub.rhAudioConcurrency || 4,
    voiceModel: voice.model || "doubao-voice",
    hasSubtitleAppId: Boolean(voice.appId),
    hasSubtitleToken: Boolean(voice.accessToken),
    hasLlmApiKey: Boolean(clean(llm.apiKey)),
    hasImageApiKey: Boolean(clean(image.apiKey)),
    hasRunninghubApiKey: Boolean(clean(runninghubAccount?.apiKey || runninghub.selectedApiKey)),
  };
}

function fieldHtml(label, name, value, type = "text", extra = "") {
  if (type === "text" && isPathSetting(name, label)) {
    return pathFieldHtml(label, name, value, extra);
  }
  return `
    <label class="field-card">
      <span>${escapeHtml(label)}</span>
      <input data-video-setting="${escapeHtml(name)}" type="${type}" value="${escapeHtml(value ?? "")}" ${extra} />
    </label>`;
}

function pathFieldHtml(label, name, value, extra = "") {
  const category = pathCategoryForSetting(name, label);
  const kind = pathKindForSetting(name, label);
  return `
    <label class="field-card path-field-card">
      <span>${escapeHtml(label)}</span>
      <div class="path-input-row">
        <button class="path-icon-btn" data-path-open type="button" title="定位当前文件/目录" aria-label="定位当前文件/目录">📁</button>
        <input data-video-setting="${escapeHtml(name)}" type="text" value="${escapeHtml(value ?? "")}" ${extra} />
        <button class="mini-btn path-select-btn" data-path-select data-path-kind="${escapeHtml(kind)}" data-path-category="${escapeHtml(category)}" type="button">选择</button>
      </div>
    </label>`;
}

function compactPathSettingHtml(label, name, value) {
  const category = pathCategoryForSetting(name, label);
  const kind = pathKindForSetting(name, label);
  return `
    <div class="setting-line compact-path-setting path-input-row">
      <span class="setting-line-label">${escapeHtml(label)}</span>
      <input class="setting-line-value" data-video-setting="${escapeHtml(name)}" type="text" value="${escapeHtml(value ?? "")}" title="${escapeHtml(value || "")}" />
      <div class="setting-line-actions">
        <button class="mini-btn" data-path-open type="button">打开</button>
        <button class="mini-btn" data-path-select data-path-kind="${escapeHtml(kind)}" data-path-category="${escapeHtml(category)}" type="button">更换</button>
      </div>
    </div>`;
}

function compactTextSettingHtml(label, name, value, placeholder = "", className = "") {
  return `
    <label class="setting-line compact-text-setting ${escapeHtml(className)}">
      <span class="setting-line-label">${escapeHtml(label)}</span>
      <input class="setting-line-value" data-video-setting="${escapeHtml(name)}" type="text" value="${escapeHtml(value ?? "")}" placeholder="${escapeHtml(placeholder)}" />
    </label>`;
}

function compactSelectSettingHtml(label, name, value, options, className = "") {
  return `
    <label class="setting-line compact-select-setting ${escapeHtml(className)}">
      <span class="setting-line-label">${escapeHtml(label)}</span>
      <select class="setting-line-value" data-video-setting="${escapeHtml(name)}">
        ${options.map((option) => `<option value="${escapeHtml(option)}" ${String(option) === String(value) ? "selected" : ""}>${escapeHtml(optionLabel(name, option))}</option>`).join("")}
      </select>
    </label>`;
}

function compactSegmentedSettingHtml(label, name, value, options) {
  return `
    <div class="setting-line compact-segmented-setting">
      <span class="setting-line-label">${escapeHtml(label)}</span>
      <div class="compact-segmented-control" role="radiogroup" aria-label="${escapeHtml(label)}">
        ${options.map((option) => `
          <label class="${String(option) === String(value) ? "is-active" : ""}">
            <input data-video-setting="${escapeHtml(name)}" type="radio" name="${escapeHtml(name)}" value="${escapeHtml(option)}" ${String(option) === String(value) ? "checked" : ""} />
            <span>${escapeHtml(optionLabel(name, option))}</span>
          </label>`).join("")}
      </div>
    </div>`;
}

function compactCheckboxSettingHtml(label, name, checked, onText = "开启", offText = "关闭", className = "") {
  return `
    <label class="setting-line compact-toggle-setting ${checked ? "is-on" : ""} ${escapeHtml(className)}">
      <span class="setting-line-label">${escapeHtml(label)}</span>
      <span class="compact-toggle-control">
        <input data-video-setting="${escapeHtml(name)}" type="checkbox" ${checked ? "checked" : ""} />
        <span class="compact-toggle-track" aria-hidden="true"></span>
        <strong>${escapeHtml(checked ? onText : offText)}</strong>
      </span>
    </label>`;
}

function compactCoverSettingHtml(settings) {
  return `
    <div class="setting-line compact-cover-setting ${settings.coverEnabled ? "is-on" : ""}">
      <span class="setting-line-label">封面</span>
      <label class="compact-toggle-control">
        <input data-video-setting="coverEnabled" type="checkbox" ${settings.coverEnabled ? "checked" : ""} />
        <span class="compact-toggle-track" aria-hidden="true"></span>
        <strong>${settings.coverEnabled ? "生成" : "不生成"}</strong>
      </label>
      <button class="mini-btn" data-open-cover-modal type="button">选择风格</button>
    </div>`;
}

function isPathSetting(name, label = "") {
  const key = `${name || ""} ${label || ""}`.toLowerCase();
  return key.includes("path") || key.includes("dir") || key.includes("folder") || key.includes("路径") || key.includes("目录");
}

function pathKindForSetting(name, label = "") {
  const key = `${name || ""} ${label || ""}`.toLowerCase();
  return key.includes("dir") || key.includes("folder") || key.includes("目录") ? "directory" : "file";
}

function pathCategoryForSetting(name, label = "") {
  const key = `${name || ""} ${label || ""}`.toLowerCase();
  if (key.includes("audio") || key.includes("音频")) return "audio";
  if (key.includes("background") || key.includes("底图")) return "image";
  if (key.includes("media") || key.includes("素材") || key.includes("视频")) return "media";
  return "file";
}

function pathInputFromButton(button) {
  return button.closest(".path-input-row")?.querySelector("[data-video-setting]");
}

async function openPathFromButton(button) {
  const input = pathInputFromButton(button);
  const originalPath = input?.value || "";
  const path = clean(originalPath);
  if (!clean(path)) {
    logEvent("路径为空", "请先填写或选择一个路径。");
    return;
  }
  try {
    const response = await fetch("/api/local-path/open", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path, setting: input?.dataset.videoSetting || "" }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.ok) throw new Error(data.error || `HTTP ${response.status}`);
    logEvent("已打开当前位置", data.path || data.folder || path);
  } catch (error) {
    const message = error.message || "路径不存在或无法打开。";
    logEvent("打开路径失败", message);
    window.alert(message);
  }
}

async function openTotalOutputDir() {
  try {
    const response = await fetch("/api/local-path/open", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path: "outputs", setting: "" }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.ok) throw new Error(data.error || `HTTP ${response.status}`);
    logEvent("已打开总输出目录", data.folder || data.path || "outputs");
  } catch (error) {
    const message = error.message || "总输出目录不存在或无法打开。";
    logEvent("打开总输出目录失败", message);
    window.alert(message);
  }
}

async function selectPathFromButton(button) {
  const input = pathInputFromButton(button);
  if (!input) return;
  const originalText = button.textContent;
  try {
    const correctedPath = normalizeSavedPathSetting(input.dataset.videoSetting, input.value || "");
    if (correctedPath !== input.value) {
      input.value = correctedPath;
      input.dispatchEvent(new Event("input", { bubbles: true }));
      input.dispatchEvent(new Event("change", { bubbles: true }));
    }
    button.disabled = true;
    button.textContent = "选择中...";
    logEvent("正在选择路径", "如果没有看到窗口，请查看任务栏，或按 Alt+Tab 切换到“AutoFlow 路径选择”。");
    const response = await fetch("/api/local-path/select", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        path: input.value || "",
        kind: button.dataset.pathKind || "file",
        category: button.dataset.pathCategory || "file",
      }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.ok) throw new Error(data.error || `HTTP ${response.status}`);
    if (data.cancelled || !data.path) return;
    input.value = data.path;
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.dispatchEvent(new Event("change", { bubbles: true }));
    logEvent("路径已选择", data.path);
  } catch (error) {
    logEvent("选择路径失败", error.message || "无法打开系统选择窗口。");
  } finally {
    button.disabled = false;
    button.textContent = originalText;
  }
}

function checkboxHtml(label, name, checked, hint = "") {
  return `
    <label class="field-card checkbox-setting">
      <span>${escapeHtml(label)}</span>
      <div class="check-row">
        <label><input data-video-setting="${escapeHtml(name)}" type="checkbox" ${checked ? "checked" : ""} />开启</label>
      </div>
      ${hint ? `<small>${escapeHtml(hint)}</small>` : ""}
    </label>`;
}

function coverSettingHtml(settings) {
  return `
    <div class="field-card checkbox-setting cover-setting-card">
      <span>封面生成</span>
      <div class="check-row">
        <label><input data-video-setting="coverEnabled" type="checkbox" ${settings.coverEnabled ? "checked" : ""} />开启</label>
      </div>
      <input data-video-setting="coverText" type="text" value="${escapeHtml(settings.coverText || "")}" placeholder="封面文字：不填则 AI 总结，失败时兜底" />
      <small>${escapeHtml(coverSummary(settings))}</small>
      <button class="mini-btn cover-config-btn" data-open-cover-modal type="button">选择封面风格</button>
    </div>`;
}

function selectHtml(label, name, value, options) {
  return `
    <label class="field-card">
      <span>${escapeHtml(label)}</span>
      <select data-video-setting="${escapeHtml(name)}">
        ${options.map((option) => `<option value="${escapeHtml(option)}" ${String(option) === String(value) ? "selected" : ""}>${escapeHtml(optionLabel(name, option))}</option>`).join("")}
      </select>
    </label>`;
}

function optionLabel(name, value) {
  const labels = {
    subtitleStyle: {
      yellow_black_outline: "黄字黑描边",
      white_black_outline: "白字黑描边",
      black_white_outline: "黑字白描边",
      red_white_outline: "红字白描边",
      sky_blue_white_outline: "天蓝字白描边",
      green_dark_outline: "绿色深色描边",
    },
    subtitleColor: {
      "#111111": "黑色",
      "#ffffff": "白色",
      "#facc15": "黄色",
      "#ef4444": "红色",
      "#f97316": "橙色",
      "#22c55e": "绿色",
      "#06b6d4": "青色",
      "#3b82f6": "蓝色",
      "#8b5cf6": "紫色",
      "#ec4899": "粉色",
      "#94a3b8": "灰蓝色",
    },
    mixInputMode: {
      wenan: "输入完整文案（模式二）",
      subject: "输入主题生成文案（模式一）",
    },
  };
  return labels[name]?.[String(value)] || value;
}

function pptStyleOptions() {
  const styles = Array.isArray(state.pptResources?.styles) ? state.pptResources.styles : [];
  return styles.length ? styles : [{ key: "default", value: "default", name: "DefaultPPT", description: "沿用当前默认提示词。" }];
}

function normalizePptStyleKey(value) {
  const raw = clean(value);
  const styles = pptStyleOptions();
  const matched = styles.find((style) => {
    const candidates = [style.key, style.value, style.name].map((item) => clean(item).toLowerCase());
    return candidates.includes(raw.toLowerCase());
  });
  return matched?.key || raw || state.pptResources?.defaults?.styleKey || "default";
}

function pptStyleDisplayLabel(value) {
  const selectedKey = normalizePptStyleKey(value);
  const style = pptStyleOptions().find((item) => clean(item.key) === selectedKey);
  return style?.name || selectedKey || "默认";
}

function pptStyleSelectHtml(label, name, value) {
  const selectedKey = normalizePptStyleKey(value);
  const styles = pptStyleOptions();
  const activeStyle = styles.find((style) => clean(style.key) === selectedKey) || styles[0];
  return `
    <label class="field-card">
      <span>${escapeHtml(label)}</span>
      <select data-video-setting="${escapeHtml(name)}">
        ${styles.map((style) => {
          const key = clean(style.key || style.value || style.name);
          return `<option value="${escapeHtml(key)}" ${key === selectedKey ? "selected" : ""}>${escapeHtml(style.name || key)}</option>`;
        }).join("")}
      </select>
      ${activeStyle?.description ? `<small>${escapeHtml(activeStyle.description)}</small>` : ""}
    </label>`;
}

function renderCoverStyleModal() {
  if (!state.coverModalOpen) return "";
  const settings = currentModeSettings();
  const config = coverConfigFromSettings(settings);
  const selectedStyles = new Map(config.styles.map((item) => [item.id, item.count]));
  const ratios = ["1:1", "3:4", "4:3", "16:9", "9:16"];
  const styles = coverStyleOptions();
  const cards = styles.length
    ? styles.map((style) => {
        const selected = selectedStyles.has(style.id);
        const count = selectedStyles.get(style.id) || 1;
        return `
          <article class="cover-style-card ${selected ? "is-active" : ""}">
            <label class="cover-preview" style="${style.previewUrl ? `background-image: url('${escapeHtml(style.previewUrl)}')` : ""}">
              <input data-cover-style="${escapeHtml(style.id)}" type="checkbox" ${selected ? "checked" : ""} />
              <span>${escapeHtml(style.name || style.id)}</span>
            </label>
            <label class="cover-count">数量 <input data-cover-count="${escapeHtml(style.id)}" type="number" min="1" max="20" value="${escapeHtml(count)}" /></label>
          </article>`;
      }).join("")
    : `<p class="cover-empty">没有读取到封面风格素材，请检查 services/video_service/data/cover_styles.json 和 preview_assets/cover_style。</p>`;
  return `
    <div class="modal-backdrop cover-modal-backdrop" data-close-cover-modal>
      <section class="cover-modal" role="dialog" aria-modal="true" aria-label="封面生成风格">
        <div class="cover-modal-head">
          <div>
            <h3>封面生成风格</h3>
            <p>所有封面生成都使用这里选择的比例、图片参考和数量。</p>
          </div>
          <button class="ghost-btn" data-close-cover-modal type="button">关闭</button>
        </div>
        <div class="cover-modal-body">
          <div class="cover-ratio-row">
            ${ratios.map((ratio) => `
              <label class="cover-ratio">
                <input data-cover-ratio="${escapeHtml(ratio)}" type="checkbox" ${config.aspectRatios.includes(ratio) ? "checked" : ""} />
                <span>${escapeHtml(ratio)}</span>
              </label>`).join("")}
          </div>
          <div class="cover-style-grid">${cards}</div>
        </div>
        <div class="cover-modal-foot">
          <span>${escapeHtml(styles.length ? `已读取 ${styles.length} 个封面图片参考` : "未读取到封面图片参考")}</span>
          <button class="primary-btn" data-save-cover-modal type="button">确定</button>
        </div>
      </section>
    </div>`;
}

function advancedSettingsHtml(hint, fieldsHtml) {
  return `
    <details class="advanced-settings">
      <summary>
        <span>高级设置</span>
        <small>${escapeHtml(hint)}</small>
      </summary>
      <div class="mode-config-grid advanced-settings-grid">
        ${fieldsHtml}
      </div>
    </details>`;
}

function uploadTextButton(type, accept = ".txt,.xlsx,.docx") {
  return `
    <label class="ghost-btn upload-inline">
      上传 ${accept.includes("txt") ? "TXT/XLSX/DOCX" : "XLSX"}
      <input data-upload-text="${escapeHtml(type)}" type="file" accept="${escapeHtml(accept)}" />
    </label>`;
}

function renderTextInputBlock(type, title, placeholder, uploadAccept = ".txt,.xlsx,.docx") {
  const text = scriptsToModeText(type);
  const count = splitModeText(text).length;
  return `
    <section class="v12-work-panel v12-text-panel">
      <div class="v12-panel-head">
        <div>
          <h4>${escapeHtml(title)}</h4>
          <p>${type === "PPT 风格" ? "每段文案会生成一个 PPT 视频任务。" : "可手动输入文案，也可上传文件批量导入。"}</p>
        </div>
        <div class="v12-toolbar">
          <button class="ghost-btn" data-insert-separator="${escapeHtml(type)}" type="button">添加任务分隔符</button>
          ${uploadTextButton(type, uploadAccept)}
        </div>
      </div>
      <textarea class="v12-textarea" data-mode-text="${escapeHtml(type)}" placeholder="${escapeHtml(placeholder)}">${escapeHtml(text)}</textarea>
      <p class="v12-count">${count} 条待处理（文本框整体作为 1 条任务；用 --- 分隔可拆成多条）</p>
    </section>`;
}

function renderMaterialBlock(settings) {
  return `
    <section class="v12-work-panel">
      <div class="v12-panel-head">
        <div>
          <h4>任务素材</h4>
          <p>视频引擎需要读取本地文件路径；如果每条任务不单独指定，会使用这里的统一素材。</p>
        </div>
      </div>
      <div class="v12-material-grid">
        ${fieldHtml("统一图片/视频路径", "mediaPath", settings.mediaPath)}
        ${fieldHtml("统一参考音频路径", "referenceAudioPath", settings.referenceAudioPath)}
      </div>
    </section>`;
}

function renderDruckerTopFields(settings, summary) {
  return `
    <section class="v12-work-panel">
      <div class="v12-panel-head">
        <div>
          <h4>德鲁克视频配置</h4>
          <p>德鲁克视频必须提交完整文案；画面主标题和画面副标题会显示在视频里，不会生成或改写文案。</p>
        </div>
        <span class="state-badge waiting">独立任务链路</span>
      </div>
      <div class="mode-config-grid">
        ${fieldHtml("画面主标题", "theme", settings.theme)}
        ${fieldHtml("画面副标题", "subtitle", settings.subtitle)}
        ${fieldHtml("账号昵称", "ipName", settings.ipName)}
        ${fieldHtml("上传底图/底图路径", "backgroundPath", settings.backgroundPath)}
        ${coverSettingHtml(settings)}
      </div>
      <div class="v12-token-row">
        <span>字幕 AppID：${summary.hasSubtitleAppId ? "已从配置中心读取" : "未配置"}</span>
        <span>Access Token：${summary.hasSubtitleToken ? "已从配置中心读取（隐藏）" : "未配置"}</span>
      </div>
    </section>`;
}

function renderModeStatusBlock(type) {
  const jobs = modeScripts(type).map(currentVideoJobForScript).filter(Boolean);
  const running = jobs.filter((job) => !isDruckerDone(job.status) && !isDruckerFailed(job.status)).length;
  const done = jobs.filter((job) => isDruckerDone(job.status)).length;
  const failed = jobs.filter((job) => isDruckerFailed(job.status)).length;
  return `
    <section class="v12-work-panel v12-status-panel">
      <div class="v12-panel-head">
        <div>
          <h4>${type === "德鲁克" ? "德鲁克运行状态" : "运行状态"}</h4>
          <p>运行中 ${running}，成功 ${done}，失败 ${failed}。</p>
        </div>
        <div class="v12-toolbar">
          <button class="ghost-btn view-link-btn is-running-view" data-view-running-video type="button">运行中任务${running ? ` ${running}` : ""}</button>
          ${running ? `<button class="ghost-btn danger-btn" data-cancel-active-video type="button">取消任务</button>` : ""}
        </div>
      </div>
    </section>`;
}

function renderModeWorkflowBlocks(type, settings, summary) {
  if (type === "仿真混剪") {
    const subjectMode = (settings.mixInputMode || "wenan") === "subject";
    return `
      <div class="v12-feature-grid">
        ${renderMixModeSwitch(settings)}
        ${renderTextInputBlock(
          type,
          subjectMode ? "仿真混剪主题输入" : "仿真混剪文案输入",
          subjectMode
            ? "输入主题或选题关键词；用 --- 分隔可批量生成多个主题。系统会先生成文案，再继续生成视频。"
            : "输入完整仿真混剪文案；用 --- 分隔可批量生成多个混剪视频。",
        )}
      </div>`;
  }
  if (type === "德鲁克") {
    return `
      <div class="v12-feature-grid">
        ${renderTextInputBlock(type, "德鲁克文案输入", "请填写完整文案；支持用任务分隔符拆成多条任务批量执行。画面标题只控制视频里显示的标题，不会生成或改写文案。", ".xlsx")}
      </div>`;
  }
  if (type === "PPT 风格") {
    return `
      <div class="v12-feature-grid">
        ${renderTextInputBlock(type, "PPT 文案输入", "输入 PPT 视频讲解文案；用 --- 分隔可批量生成多个 PPT 视频。")}
      </div>`;
  }
  return `
    <div class="v12-feature-grid">
      ${renderTextInputBlock(type, "文案输入", "手动输入文案，或上传 TXT/XLSX/DOCX 文件。XLSX 默认读取第一张表第一列。")}
    </div>`;
}

function renderUserVideoSettingsBlock(type, settings) {
  const settingItems = userVideoSettingItems(type, settings);
  if (!settingItems) return "";
  return `
    <section class="user-video-settings">
      <div class="user-video-settings-head">
        <div>
          <strong>本次生成设置</strong>
          <span>常用项放这里，高级参数仍在右侧开发者配置里。</span>
        </div>
      </div>
      <div class="user-video-settings-grid">
        ${settingItems}
      </div>
    </section>`;
}

const AI_EDIT_STYLES = [
  ["finance-business", "财经商务风"], ["clean-explainer", "清爽讲解风"],
  ["news-fast", "新闻快剪风"], ["knowledge-card", "知识卡片风"],
  ["warm-story", "温暖叙事风"], ["minimal-professional", "极简专业风"],
];

function aiEditEscape(value) {
  return String(value || "").replaceAll("&", "&amp;").replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#039;");
}

function normalizeClientAiEditSettings(value = {}) {
  const source = value && typeof value === "object" ? value : {};
  const volume = Number(source.bgmVolume);
  return {
    enabled: Boolean(source.enabled),
    styleMode: source.styleMode === "manual" ? "manual" : "auto",
    styleId: AI_EDIT_STYLES.some(([id]) => id === source.styleId) ? source.styleId : "finance-business",
    bgmMode: (source.bgmMode === "managed" || source.bgmMode === "local") && (source.bgmAssetId || source.bgmPath || source.bgmName) ? "managed" : "none",
    bgmAssetId: String(source.bgmAssetId || ""),
    bgmPath: String(source.bgmPath || ""),
    bgmName: String(source.bgmName || ""),
    bgmVolume: Math.max(0, Math.min(1, Number.isFinite(volume) ? volume : 0.46)),
  };
}

function resolvedScriptAiEditSettings(script = {}, projectSettings = {}) {
  const globalSettings = normalizeClientAiEditSettings(projectSettings);
  const override = script.aiEditOverride && typeof script.aiEditOverride === "object" ? script.aiEditOverride : { mode: "inherit" };
  return override.mode === "custom" ? normalizeClientAiEditSettings({ ...globalSettings, ...override }) : globalSettings;
}

function aiEditStyleLabel(settings) {
  const normalized = normalizeClientAiEditSettings(settings);
  const label = AI_EDIT_STYLES.find(([id]) => id === normalized.styleId)?.[1] || "财经商务风";
  return normalized.styleMode === "auto" ? `AI 推荐 · ${label}` : label;
}

function renderAiEditStyleOptions(selectedId, scope = "global") {
  return AI_EDIT_STYLES.map(([id, label]) => `<button class="ai-edit-style-option ${id === selectedId ? "is-active" : ""}" ${scope === "global" ? `role="menuitem" aria-current="${id === selectedId}"` : ""} data-ai-edit-focus-key="style-${aiEditEscape(scope)}-${id}" data-ai-edit-style="${id}" data-ai-edit-scope="${scope}" type="button">${aiEditEscape(label)}</button>`).join("");
}

function handleAiEditStyleMenuKeydown(event) {
  const menuItem = event.target?.closest?.('[role="menuitem"]');
  if (!menuItem || !["ArrowDown", "ArrowUp", "Escape"].includes(event.key)) return false;
  const menu = menuItem.closest?.('[role="menu"]');
  if (!menu) return false;
  event.preventDefault();
  if (event.key === "Escape") { menu.hidden = true; document.querySelector?.(`[aria-controls="${CSS.escape(menu.id)}"]`)?.focus(); return true; }
  const items = Array.from(menu.querySelectorAll('[role="menuitem"]')); const offset = event.key === "ArrowDown" ? 1 : -1;
  items[(items.indexOf(menuItem) + offset + items.length) % items.length]?.focus();
  return true;
}

function shouldCloseAiEditDrawerFromClick(target) {
  return Boolean(target?.matches?.(".ai-edit-drawer-backdrop"));
}

function renderSpokenAiEditSettings(settings = {}) {
  const value = normalizeClientAiEditSettings(settings);
  return `<div class="spoken-ai-edit-settings ${value.enabled ? "is-enabled" : ""}">
    <label class="ai-edit-switch-row"><span><strong>AI 精剪</strong><small>生成后继续智能剪辑</small></span><input data-ai-edit-enabled type="checkbox" ${value.enabled ? "checked" : ""} role="switch" /></label>
    ${value.enabled ? `<div class="ai-edit-expanded-rows">
      <div class="ai-edit-setting-row"><span>默认风格</span><button class="ai-edit-value-button" data-ai-edit-focus-key="global-style" data-toggle-ai-edit-style aria-expanded="false" aria-controls="aiEditGlobalStyleMenu" type="button">${aiEditEscape(aiEditStyleLabel(value))}</button><div id="aiEditGlobalStyleMenu" class="ai-edit-style-popover" role="menu" hidden>${renderAiEditStyleOptions(value.styleId)}</div></div>
      <div class="ai-edit-setting-row ai-edit-bgm-row"><span>默认 BGM</span><strong>${aiEditEscape(value.bgmMode === "managed" ? value.bgmName || "已选择本地 BGM" : "不使用 BGM")}</strong><div class="ai-edit-inline-actions">${value.bgmMode === "managed" ? `<button class="mini-btn" data-preview-ai-edit-bgm type="button">试听</button><button class="mini-btn" data-select-ai-edit-bgm type="button">更换</button><button class="mini-btn" data-remove-ai-edit-bgm type="button">移除</button>` : `<button class="mini-btn" data-select-ai-edit-bgm type="button">选择本地 BGM</button>`}<label class="ai-edit-inline-volume"><span>音量</span><input data-ai-edit-volume type="range" min="0" max="1" step="0.01" value="${value.bgmVolume}" /><strong>${Math.round(value.bgmVolume * 100)}%</strong></label></div></div>
    </div>` : ""}
  </div>`;
}

function spokenAiEditSummary(scripts = [], settings = {}) {
  const value = normalizeClientAiEditSettings(settings);
  if (!value.enabled) return "AI 精剪 未开启 · 将仅保留原始版";
  const custom = scripts.filter((script) => script?.aiEditOverride?.mode === "custom").length;
  return `已开启 · ${Math.max(scripts.length - custom, 0)} 条跟随全局 · ${custom} 条单独设置 · ${aiEditStyleLabel(value)} · ${value.bgmMode === "managed" ? value.bgmName || "本地 BGM" : "无 BGM"}`;
}

function renderAiEditItemDrawer(scripts = [], settings = {}) {
  const rows = scripts.map((script, index) => {
    const resolved = resolvedScriptAiEditSettings(script, settings); const custom = script.aiEditOverride?.mode === "custom"; const expanded = Boolean(script.aiEditExpanded);
    const triggerId = `aiEditTrigger-${aiEditEscape(script.id)}`; const panelId = `aiEditPanel-${aiEditEscape(script.id)}`;
    const preview = resolved.enabled && resolved.bgmMode === "managed" && resolved.bgmAssetId ? `<button data-ai-edit-focus-key="preview-${index}" data-preview-ai-edit-item-bgm="${aiEditEscape(script.id)}" type="button">试听 ${aiEditEscape(resolved.bgmName)}</button>` : "";
    const customBody = custom ? `<label><input data-ai-edit-focus-key="enabled-${index}" data-ai-edit-item-enabled="${aiEditEscape(script.id)}" type="checkbox" ${resolved.enabled ? "checked" : ""}/>本条开启 AI 精剪</label><select data-ai-edit-focus-key="style-mode-${index}" data-ai-edit-item-style-mode="${aiEditEscape(script.id)}"><option value="auto">AI 推荐</option><option value="manual" ${resolved.styleMode === "manual" ? "selected" : ""}>手动选择</option></select><div class="ai-edit-item-styles">${renderAiEditStyleOptions(resolved.styleId, script.id)}</div><button data-ai-edit-focus-key="bgm-${index}" data-select-ai-edit-item-bgm="${aiEditEscape(script.id)}" type="button">选择/更换 BGM</button><button data-ai-edit-focus-key="remove-${index}" data-remove-ai-edit-item-bgm="${aiEditEscape(script.id)}" type="button">移除 BGM</button><input data-ai-edit-focus-key="volume-${index}" data-ai-edit-item-volume="${aiEditEscape(script.id)}" type="range" min="0" max="1" step=".01" value="${resolved.bgmVolume}"/><button data-ai-edit-focus-key="save-${index}" data-save-ai-edit-item="${aiEditEscape(script.id)}" type="button">保存本条设置</button>` : "";
    return `<article class="ai-edit-item"><button class="ai-edit-item-head" id="${triggerId}" data-ai-edit-focus-key="item-${index}" data-expand-ai-edit-item="${aiEditEscape(script.id)}" aria-expanded="${expanded}" aria-controls="${panelId}" type="button"><span class="ai-edit-item-index">${index + 1}</span><span class="ai-edit-item-title">${aiEditEscape(script.title)}</span></button>${expanded ? `<div class="ai-edit-item-body" id="${panelId}" role="region" aria-labelledby="${triggerId}"><select data-ai-edit-focus-key="mode-${index}" data-ai-edit-item-mode="${aiEditEscape(script.id)}"><option value="inherit" ${custom ? "" : "selected"}>跟随全局</option><option value="custom" ${custom ? "selected" : ""}>单独设置</option></select>${preview}${customBody}</div>` : ""}</article>`;
  }).join("");
  return `<div class="ai-edit-drawer-backdrop" data-close-ai-edit-drawer></div><aside class="ai-edit-item-drawer" role="dialog" aria-modal="true" aria-labelledby="aiEditDrawerTitle"><header><h3 id="aiEditDrawerTitle">每条视频的 AI 精剪</h3><button data-ai-edit-focus-key="close" data-close-ai-edit-drawer type="button">关闭</button></header><div class="ai-edit-item-list">${rows}</div><footer><button data-ai-edit-focus-key="reset" data-reset-ai-edit-overrides type="button">全部恢复全局设置</button></footer></aside>`;
}

function singleVideoAiEditItems(script = {}, kind = "spoken") {
  if (kind !== "spoken") return null;
  return [{ title: script.title || "", text: script.content || "", coverText: script.coverText || "", aiEditOverride: script.aiEditOverride?.mode === "custom" ? { ...script.aiEditOverride } : { mode: "inherit" } }];
}

function managedAiEditBgmPatch(asset = {}) {
  return { bgmMode: "managed", bgmAssetId: asset.id || "", bgmPath: asset.path || "", bgmName: asset.name || asset.fileName || "本地 BGM" };
}

function aiEditPreviewForScript(script, settings) {
  const resolved = resolvedScriptAiEditSettings(script, settings);
  return resolved.enabled && resolved.bgmMode === "managed" && /^bgm_[0-9a-f]{16}$/.test(resolved.bgmAssetId) ? { assetId: resolved.bgmAssetId, name: resolved.bgmName } : null;
}

function trapSpokenAiEditDrawerFocus(event, drawer) {
  if (event.key !== "Tab" || !drawer) return false;
  const focusable = Array.from(drawer.querySelectorAll('button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'))
    .filter((element) => !element.closest?.("[hidden]") && (typeof element.offsetParent === "undefined" || element.offsetParent !== null));
  if (!focusable.length) { event.preventDefault(); return true; }
  const first = focusable[0]; const last = focusable[focusable.length - 1];
  if (!drawer.contains?.(event.target)) { event.preventDefault(); (event.shiftKey ? last : first).focus(); return true; }
  if (event.shiftKey && event.target === first) { event.preventDefault(); last.focus(); return true; }
  if (!event.shiftKey && event.target === last) { event.preventDefault(); first.focus(); return true; }
  return false;
}

function openSpokenAiEditDrawer(trigger = document.activeElement) {
  spokenAiEditReturnFocus = trigger || document.activeElement;
  state.spokenAiEditDrawerOpen = true;
  renderSpokenAiEditDrawerHost();
  document.querySelector(".ai-edit-item-drawer [data-close-ai-edit-drawer]")?.focus();
}

function closeSpokenAiEditDrawer() {
  state.spokenAiEditDrawerOpen = false;
  renderSpokenAiEditDrawerHost();
  const fallback = document.querySelector("[data-open-ai-edit-drawer]");
  const target = spokenAiEditReturnFocus?.isConnected ? spokenAiEditReturnFocus : fallback;
  spokenAiEditReturnFocus = null;
  target?.focus?.();
}

function renderSpokenAiEditDrawerHost() {
  const host = $("spokenAiEditDrawerHost");
  if (!host) return;
  const focusKey = document.activeElement?.closest?.(".ai-edit-item-drawer") ? document.activeElement.dataset.aiEditFocusKey : "";
  const scripts = modeScripts("口播视频").map((script) => ({ ...script, aiEditExpanded: script.id === state.spokenAiEditExpandedScriptId }));
  host.innerHTML = state.spokenAiEditDrawerOpen && state.activeVideoType === "口播视频" ? renderAiEditItemDrawer(scripts, currentModeSettings().aiEdit) : "";
  if (state.spokenAiEditDrawerOpen) {
    const target = focusKey ? host.querySelector(`[data-ai-edit-focus-key="${CSS.escape(focusKey)}"]`) : null;
    (target || host.querySelector('[data-ai-edit-focus-key="close"]') || host.querySelector("button, input, select"))?.focus?.();
  }
}

function updateSpokenAiEdit(next) {
  const settings = currentModeSettings();
  settings.aiEdit = normalizeClientAiEditSettings({ ...settings.aiEdit, ...next });
  state.aiEditPreflightError = "";
  state.videoSettings.spoken = settings;
  state.videoSettingsSavedAt = Date.now();
  saveFlowState();
  renderVideoRows();
}

async function chooseManagedAiEditBgm(scriptId = "") {
  try {
    const selectedResponse = await fetch("/api/local-path/select", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "file", category: "audio" }),
    });
    const selected = await selectedResponse.json().catch(() => ({}));
    if (!selectedResponse.ok || !selected.ok) throw new Error(selected.error || `HTTP ${selectedResponse.status}`);
    if (selected.cancelled || !selected.path) return false;
    const importResponse = await fetch("/api/ai-edit/bgm/import", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ path: selected.path }),
    });
    const imported = await importResponse.json().catch(() => ({}));
    if (!importResponse.ok || !imported.ok || !imported.asset) throw new Error(imported.error || `HTTP ${importResponse.status}`);
    const managed = managedAiEditBgmPatch(imported.asset);
    if (scriptId) {
      const script = state.scripts.find((item) => item.id === scriptId);
      if (script) script.aiEditOverride = { ...resolvedScriptAiEditSettings(script, currentModeSettings().aiEdit), ...managed, mode: "custom" };
      renderSpokenAiEditDrawerHost();
      saveFlowState();
    } else updateSpokenAiEdit(managed);
    return true;
  } catch (error) {
    showActionToast("BGM 导入失败", error.message || "请选择有效音频文件");
    return false;
  }
}

async function previewManagedAiEditBgm(assetId = normalizeClientAiEditSettings(currentModeSettings().aiEdit).bgmAssetId, name = "") {
  if (!/^bgm_[0-9a-f]{16}$/.test(String(assetId || ""))) return false;
  try {
    spokenAiEditAudio?.pause?.();
    if (window.__AUTOFLOW_DEMO__?.playDemoAudio) {
      spokenAiEditAudio = window.__AUTOFLOW_DEMO__.playDemoAudio(assetId, name || "演示配乐");
      showActionToast("正在模拟试听 BGM", `${name || assetId}（前端 WebAudio 合成演示音频）`);
      return true;
    }
    return false;
  } catch (error) {
    showActionToast("BGM 试听失败", error.message || `${name || "受管音频"}无法打开`);
    return false;
  }
}

function userVideoSettingItems(type, settings) {
  if (type === "PPT 风格") {
    return `
      ${compactSelectSettingHtml("PPT 风格", "styleKey", normalizePptStyleKey(settings.styleKey), pptStyleOptions().map((style) => clean(style.key || style.value || style.name)), "ppt-style-setting")}
      ${compactCheckboxSettingHtml("讲解稿", "generateScriptWithLlm", settings.generateScriptWithLlm, "LLM 生成", "手动文案", "ppt-script-setting")}
      ${compactCoverSettingHtml(settings)}
      ${compactPathSettingHtml("参考音频", "referenceAudioPath", settings.referenceAudioPath)}`;
  }
  if (type === "德鲁克") {
    return `
      ${compactTextSettingHtml("画面主标题", "theme", settings.theme, "不填则使用当前任务标题", "drucker-title-setting")}
      ${compactTextSettingHtml("画面副标题", "subtitle", settings.subtitle, "不填则不额外显示副标题", "drucker-subtitle-setting")}
      ${compactTextSettingHtml("账号昵称", "ipName", settings.ipName, "例如 示例品牌", "drucker-nickname-setting")}
      ${compactCoverSettingHtml(settings)}
      ${compactPathSettingHtml("参考音频", "referenceAudioPath", settings.referenceAudioPath)}`;
  }
  if (type === "仿真混剪") {
    return `
      ${compactPathSettingHtml("参考音频", "runninghubReferenceAudio", settings.runninghubReferenceAudio)}
      ${compactCoverSettingHtml(settings)}`;
  }
  return `
    ${compactPathSettingHtml("默认素材", "mediaPath", settings.mediaPath)}
    ${compactPathSettingHtml("参考音频", "referenceAudioPath", settings.referenceAudioPath)}
    ${compactSegmentedSettingHtml("视频比例", "aspectRatio", settings.aspectRatio, ["9:16", "16:9", "1:1"])}
    ${compactCoverSettingHtml(settings)}
    ${renderSpokenAiEditSettings(settings.aiEdit)}`;
}

function renderMixModeSwitch(settings) {
  const activeMode = settings.mixInputMode || "wenan";
  const modes = [
    {
      value: "subject",
      title: "模式一：输入主题生成文案",
      desc: "只填主题或选题关键词，系统先生成文案，再继续生成视频。",
    },
    {
      value: "wenan",
      title: "模式二：输入完整文案",
      desc: "直接使用你输入的文案，进入断句、配音、分镜和合成。",
    },
  ];
  return `
    <section class="v12-work-panel mix-mode-panel">
      <div class="v12-panel-head">
        <div>
          <h4>仿真混剪模式</h4>
          <p>先选择输入内容的类型，再填写下面的主题或文案。</p>
        </div>
      </div>
      <div class="mix-mode-switch">
        ${modes.map((mode) => `
          <label class="mix-mode-option ${activeMode === mode.value ? "is-active" : ""}">
            <input data-video-setting="mixInputMode" type="radio" name="mixInputMode" value="${escapeHtml(mode.value)}" ${activeMode === mode.value ? "checked" : ""} />
            <span>
              <strong>${escapeHtml(mode.title)}</strong>
              <small>${escapeHtml(mode.desc)}</small>
            </span>
          </label>
        `).join("")}
      </div>
    </section>`;
}

function loadVideoGroupState() {
  try {
    const saved = JSON.parse(localStorage.getItem(VIDEO_GROUP_STATE_STORAGE_KEY) || "{}");
    return saved && typeof saved === "object" ? saved : {};
  } catch {
    return {};
  }
}

function saveVideoGroupState(key, open) {
  try {
    const saved = loadVideoGroupState();
    saved[key] = Boolean(open);
    localStorage.setItem(VIDEO_GROUP_STATE_STORAGE_KEY, JSON.stringify(saved));
  } catch {
    // Browser storage can be unavailable in privacy modes.
  }
}

function settingsGroupKey(type, title) {
  return `${settingsKeyForVideoType(type)}:${title}`;
}

function settingsGroupOpen(type, title, defaultOpen) {
  const key = settingsGroupKey(type, title);
  const saved = loadVideoGroupState();
  return typeof saved[key] === "boolean" ? saved[key] : Boolean(defaultOpen);
}

function compactPathLabel(value) {
  const text = clean(value);
  if (!text) return "未设置";
  const parts = text.replaceAll("\\", "/").split("/").filter(Boolean);
  if (parts.length <= 1) return text;
  return parts.at(-1);
}

function onOffLabel(value) {
  return value ? "开启" : "关闭";
}

function settingsGroupHtml({ type, title, hint, summary, fieldsHtml, extraHtml = "", defaultOpen = false }) {
  const key = settingsGroupKey(type, title);
  const open = settingsGroupOpen(type, title, defaultOpen);
  return `
    <details class="settings-group" data-settings-group="${escapeHtml(key)}" ${open ? "open" : ""}>
      <summary class="settings-group-head">
        <span class="settings-group-title">
          <span class="settings-group-chevron" aria-hidden="true"></span>
          <strong>${escapeHtml(title)}</strong>
        </span>
        <span class="settings-group-meta">
          ${summary ? `<span>${escapeHtml(summary)}</span>` : ""}
        </span>
      </summary>
      <div class="settings-group-body">
        ${hint ? `<p class="settings-group-hint">${escapeHtml(hint)}</p>` : ""}
        <div class="mode-config-grid">
          ${fieldsHtml}
        </div>
        ${extraHtml}
      </div>
    </details>`;
}

function renderDeveloperModeConfigFields(type, settings, summary) {
  if (type === "仿真混剪") {
    return `
      <section class="mode-settings-card">
        <div class="mode-settings-head">
          <div>
            <strong>仿真混剪参数</strong>
            <span>这些参数会提交给仿真混剪流程，用于配音、素材生成、画面动效、BGM 和最终合成。</span>
          </div>
          <div class="mode-settings-actions">
            <button class="ghost-btn" data-restore-video-defaults type="button">恢复初始参数</button>
            <button class="ghost-btn" data-save-video-defaults type="button">保存设置</button>
          </div>
        </div>
        <div class="mode-settings-grid">
          ${settingsGroupHtml({
            type,
            title: "基础参数",
            hint: "控制输出尺寸、帧率、字幕长度、默认比例和测试模式。",
            summary: `${optionLabel("mixInputMode", settings.mixInputMode || "wenan")} · ${settings.targetWidth || 1280}x${settings.targetHeight || 720} · ${settings.fps || 30}fps · dry-run ${onOffLabel(settings.dryRun)}`,
            defaultOpen: true,
            fieldsHtml: `
            ${fieldHtml("实际并发", "actualConcurrency", settings.actualConcurrency, "number", 'min="1" max="10"')}
            ${checkboxHtml("dry-run 测试模式", "dryRun", settings.dryRun, "开启后只跑流程检查，不真实调用生成。")}
            ${selectHtml("默认图生视频比例", "defaultImgVideoRatio", settings.defaultImgVideoRatio, ["4:6", "9:16", "16:9", "1:1"])}
            ${fieldHtml("字幕每行最大字数", "subtitleMaxChars", settings.subtitleMaxChars, "number", 'min="8" max="80"')}
            ${fieldHtml("输出目录", "outputDir", settings.outputDir)}
            ${fieldHtml("目标宽度", "targetWidth", settings.targetWidth, "number", 'min="360" max="3840"')}
            ${fieldHtml("目标高度", "targetHeight", settings.targetHeight, "number", 'min="360" max="3840"')}
            ${fieldHtml("帧率", "fps", settings.fps, "number", 'min="12" max="60"')}
            ${checkboxHtml("生成英文字幕", "enableEnglishSubtitles", settings.enableEnglishSubtitles)}
          `})}
          ${settingsGroupHtml({
            type,
            title: "封面生成",
            hint: "控制仿真混剪是否生成封面；不勾选开启时不会生成封面图。",
            summary: coverSummary(settings, type),
            fieldsHtml: coverSettingHtml(settings),
          })}
          ${settingsGroupHtml({
            type,
            title: "音量参数",
            hint: "控制人声响度、最终响度和峰值限制。",
            summary: `人声 ${settings.voiceVolume ?? 1} · 人声响度${onOffLabel(settings.narrationLoudnessNormalize)} · 最终响度${onOffLabel(settings.finalLoudnessNormalize)}`,
            fieldsHtml: `
            ${fieldHtml("人声音量", "voiceVolume", settings.voiceVolume, "number", 'min="0" max="3" step="0.05"')}
            ${checkboxHtml("人声响度标准化", "narrationLoudnessNormalize", settings.narrationLoudnessNormalize)}
            ${fieldHtml("人声目标 LUFS", "narrationLoudnessTargetLufs", settings.narrationLoudnessTargetLufs, "number", 'min="-40" max="0" step="0.5"')}
            ${fieldHtml("人声 True Peak", "narrationLoudnessTruePeak", settings.narrationLoudnessTruePeak, "number", 'min="-10" max="0" step="0.1"')}
            ${checkboxHtml("最终响度标准化", "finalLoudnessNormalize", settings.finalLoudnessNormalize)}
            ${fieldHtml("最终目标 LUFS", "finalLoudnessTargetLufs", settings.finalLoudnessTargetLufs, "number", 'min="-40" max="0" step="0.5"')}
            ${fieldHtml("最终 True Peak", "finalLoudnessTruePeak", settings.finalLoudnessTruePeak, "number", 'min="-10" max="0" step="0.1"')}
          `})}
          ${settingsGroupHtml({
            type,
            title: "BGM 参数",
            hint: "默认 BGM 已复制进当前项目；如果替换文件，可以在这里改路径。",
            summary: `${compactPathLabel(settings.defaultBgm)} · 音量 ${settings.bgmVolume ?? 0.9} · 淡出 ${settings.bgmFadeOutSeconds ?? 1.5}s`,
            fieldsHtml: `
            ${fieldHtml("默认 BGM 路径", "defaultBgm", settings.defaultBgm)}
            ${fieldHtml("BGM 音量", "bgmVolume", settings.bgmVolume, "number", 'min="0" max="3" step="0.05"')}
            ${fieldHtml("BGM 淡出秒数", "bgmFadeOutSeconds", settings.bgmFadeOutSeconds, "number", 'min="0" max="10" step="0.1"')}
          `})}
          ${settingsGroupHtml({
            type,
            title: "视觉特效",
            hint: "控制胶片颗粒、对比度、暗角、边框和噪声。",
            summary: `颗粒${onOffLabel(settings.filmGrain)} · 边框${onOffLabel(settings.filmFrameEnabled)} · 屏幕噪声${onOffLabel(settings.screenNoiseEnabled)}`,
            fieldsHtml: `
            ${checkboxHtml("胶片颗粒", "filmGrain", settings.filmGrain)}
            ${checkboxHtml("增强对比", "contrastBoost", settings.contrastBoost)}
            ${checkboxHtml("暗角", "vignette", settings.vignette)}
            ${checkboxHtml("胶片边框", "filmFrameEnabled", settings.filmFrameEnabled)}
            ${checkboxHtml("遮罩纹理", "matteTextureEnabled", settings.matteTextureEnabled)}
            ${checkboxHtml("屏幕噪声", "screenNoiseEnabled", settings.screenNoiseEnabled)}
            ${fieldHtml("特效对比度", "effectContrast", settings.effectContrast, "number", 'min="0.5" max="2" step="0.01"')}
            ${fieldHtml("特效饱和度", "effectSaturation", settings.effectSaturation, "number", 'min="0" max="2" step="0.01"')}
            ${fieldHtml("遮罩噪声强度", "matteNoiseStrength", settings.matteNoiseStrength, "number", 'min="0" max="100"')}
            ${fieldHtml("屏幕噪声强度", "screenNoiseStrength", settings.screenNoiseStrength, "number", 'min="0" max="100"')}
          `})}
          ${settingsGroupHtml({
            type,
            title: "图片动效",
            hint: "控制图片滑动和缩放动效。",
            summary: `滑动${onOffLabel(settings.imageSlideEnabled)} · 缩放${onOffLabel(settings.imageMotionEnabled)} · zoom ${settings.imageMotionZoom ?? 1.2}`,
            fieldsHtml: `
            ${checkboxHtml("图片滑动", "imageSlideEnabled", settings.imageSlideEnabled)}
            ${fieldHtml("滑动时长", "imageSlideDuration", settings.imageSlideDuration, "number", 'min="0" max="5" step="0.05"')}
            ${fieldHtml("滑动距离", "imageSlideDistance", settings.imageSlideDistance, "number", 'min="0" max="2" step="0.05"')}
            ${checkboxHtml("图片缩放动效", "imageMotionEnabled", settings.imageMotionEnabled)}
            ${fieldHtml("图片缩放倍率", "imageMotionZoom", settings.imageMotionZoom, "number", 'min="1" max="3" step="0.01"')}
          `})}
          ${settingsGroupHtml({
            type,
            title: "图片切换音效",
            hint: "原流程里的切换音效是本机绝对路径；当前默认不填，避免引用旧目录。",
            summary: `切换音效${onOffLabel(settings.imageCutSfxEnabled)} · 音量 ${settings.imageCutSfxVolume ?? 0.85}`,
            fieldsHtml: `
            ${checkboxHtml("图片切换音效", "imageCutSfxEnabled", settings.imageCutSfxEnabled)}
            ${fieldHtml("切换音效路径", "imageCutSfxPath", settings.imageCutSfxPath)}
            ${fieldHtml("切换音效音量", "imageCutSfxVolume", settings.imageCutSfxVolume, "number", 'min="0" max="3" step="0.05"')}
          `})}
          ${settingsGroupHtml({
            type,
            title: "RunningHub 参数",
            hint: "API Key 从配置中心当前 RunningHub 账号读取；这里配置工作流和节点参数。",
            summary: `App ${settings.runninghubAppId || "未填"} · 配音并发 ${settings.runninghubVoiceConcurrency || summary.rhAudioConcurrency || 4}`,
            fieldsHtml: `
            ${fieldHtml("App ID", "runninghubAppId", settings.runninghubAppId)}
            ${fieldHtml("参考音频", "runninghubReferenceAudio", settings.runninghubReferenceAudio)}
            ${fieldHtml("音频节点 ID", "runninghubAudioNodeId", settings.runninghubAudioNodeId)}
            ${fieldHtml("音频字段名", "runninghubAudioFieldName", settings.runninghubAudioFieldName)}
            ${fieldHtml("提示词节点 ID", "runninghubPromptNodeId", settings.runninghubPromptNodeId)}
            ${fieldHtml("提示词字段名", "runninghubPromptFieldName", settings.runninghubPromptFieldName)}
            ${checkboxHtml("提示词按 JSON 字符串提交", "runninghubPromptJsonString", settings.runninghubPromptJsonString)}
            ${fieldHtml("配音并发", "runninghubVoiceConcurrency", settings.runninghubVoiceConcurrency || summary.rhAudioConcurrency || 4, "number", 'min="1" max="15"')}
            ${fieldHtml("队列重试等待秒数", "runninghubQueueRetryWaitSeconds", settings.runninghubQueueRetryWaitSeconds, "number", 'min="1" max="600"')}
            ${fieldHtml("队列最长重试秒数", "runninghubQueueRetryMaxSeconds", settings.runninghubQueueRetryMaxSeconds, "number", 'min="1" max="3600"')}
            ${fieldHtml("轮询间隔秒数", "runninghubPollInterval", settings.runninghubPollInterval, "number", 'min="1" max="60"')}
            ${fieldHtml("最长等待秒数", "runninghubMaxWaitSeconds", settings.runninghubMaxWaitSeconds, "number", 'min="60" max="7200"')}
          `})}
          ${settingsGroupHtml({
            type,
            title: "APIMart 参数",
            hint: "API Key 从配置中心图片或大模型配置读取；这里配置模型、比例、清晰度和等待时间。",
            summary: `${settings.apimartImageModel || "图片模型"} · ${settings.apimartVideoModel || "视频模型"} · 媒体并发 ${settings.apimartMediaConcurrency || 10}`,
            fieldsHtml: `
            ${fieldHtml("Base URL", "apimartBaseUrl", settings.apimartBaseUrl)}
            ${fieldHtml("LLM 模型", "apimartLlmModel", settings.apimartLlmModel)}
            ${selectHtml("图片模型", "apimartImageModel", settings.apimartImageModel, ["gpt-image-2", "gemini-3-pro-image-preview", "gemini-3.1-flash-image-preview", "Doubao-Seedream-4.0", "doubao-seedream-5-0-lite"])}
            ${fieldHtml("图片尺寸", "apimartImageSize", settings.apimartImageSize)}
            ${fieldHtml("图片清晰度", "apimartImageResolution", settings.apimartImageResolution)}
            ${fieldHtml("视频模型", "apimartVideoModel", settings.apimartVideoModel)}
            ${fieldHtml("视频时长", "apimartVideoDuration", settings.apimartVideoDuration, "number", 'min="1" max="30"')}
            ${selectHtml("视频比例", "apimartVideoAspectRatio", settings.apimartVideoAspectRatio, ["16:9", "9:16", "1:1", "4:3", "3:4"])}
            ${selectHtml("视频清晰度", "apimartVideoResolution", settings.apimartVideoResolution, ["480p", "720p", "1080p"])}
            ${fieldHtml("媒体并发", "apimartMediaConcurrency", settings.apimartMediaConcurrency, "number", 'min="1" max="30"')}
            ${fieldHtml("轮询间隔秒数", "apimartPollInterval", settings.apimartPollInterval, "number", 'min="1" max="60"')}
            ${fieldHtml("最长等待秒数", "apimartMaxWaitSeconds", settings.apimartMaxWaitSeconds, "number", 'min="60" max="7200"')}
          `})}
          ${settingsGroupHtml({
            type,
            title: "提示词路径",
            hint: "提示词文件已复制到当前项目的视频服务目录。",
            summary: `${compactPathLabel(settings.promptMode1Script)} · ${compactPathLabel(settings.promptStoryboard)}`,
            fieldsHtml: `
            ${fieldHtml("模式一文案提示词", "promptMode1Script", settings.promptMode1Script)}
            ${fieldHtml("模式二拆分提示词", "promptMode2Split", settings.promptMode2Split)}
            ${fieldHtml("分镜提示词", "promptStoryboard", settings.promptStoryboard)}
            ${fieldHtml("提示词优化", "promptOptimizer", settings.promptOptimizer)}
            ${fieldHtml("英文翻译提示词", "promptEnglishTranslate", settings.promptEnglishTranslate)}
          `})}
        </div>
      </section>`;
  }
  if (type === "PPT 风格") {
    return `
      <section class="mode-settings-card">
        <div class="mode-settings-head">
          <div>
            <strong>V12 PPT 参数</strong>
            <span>默认复用配置中心模型：${escapeHtml(summary.llmModel)} / ${escapeHtml(summary.pptImageModel)}</span>
          </div>
          <div class="mode-settings-actions">
            <button class="ghost-btn" data-restore-video-defaults type="button">恢复初始参数</button>
            <button class="ghost-btn" data-save-video-defaults type="button">保存设置</button>
          </div>
        </div>
        <div class="mode-settings-grid">
          ${settingsGroupHtml({
            type,
            title: "基础设置",
            hint: "控制 PPT 结构、时长和封面。",
            summary: `${pptStyleDisplayLabel(settings.styleKey)} · ${settings.targetSeconds || 180} 秒 · 封面${onOffLabel(settings.coverEnabled)}`,
            defaultOpen: true,
            fieldsHtml: `
            ${pptStyleSelectHtml("PPT 风格选择", "styleKey", settings.styleKey)}
            ${fieldHtml("最长时长（秒）", "targetSeconds", settings.targetSeconds, "number", 'min="15" max="180"')}
            ${checkboxHtml("LLM 生成讲解稿", "generateScriptWithLlm", settings.generateScriptWithLlm, "默认关闭，直接使用文案。")}
            ${coverSettingHtml(settings)}
          `})}
          ${settingsGroupHtml({
            type,
            title: "生成模型",
            hint: "图片模型、清晰度和并发一般保存一次即可。",
            summary: `${settings.imageModel || summary.pptImageModel} · ${settings.imageSize || "默认尺寸"} · 并发 ${settings.taskConcurrency || 4}`,
            fieldsHtml: `
            ${fieldHtml("每页要点上限", "maxBulletsPerSlide", settings.maxBulletsPerSlide, "number", 'min="1" max="8"')}
            ${fieldHtml("任务并发", "taskConcurrency", settings.taskConcurrency, "number", 'min="1" max="5"')}
            ${selectHtml("图片模型", "imageModel", settings.imageModel || summary.pptImageModel, ["gpt-image-2", "gemini-3-pro-image-preview", "gemini-3.1-flash-image-preview", "Doubao-Seedream-4.0", "doubao-seedream-5-0-lite"])}
            ${fieldHtml("图片尺寸", "imageSize", settings.imageSize)}
            ${fieldHtml("图片清晰度", "resolution", settings.resolution)}
          `})}
          ${settingsGroupHtml({
            type,
            title: "声音与字幕",
            hint: "参考音频、字幕样式和字号。",
            summary: `${compactPathLabel(settings.referenceAudioPath)} · ${optionLabel("subtitleStyle", settings.subtitleStyle)} · ${settings.subtitleSize || 30}px`,
            fieldsHtml: `
            ${fieldHtml("参考音频路径", "referenceAudioPath", settings.referenceAudioPath)}
            ${selectHtml("字幕样式", "subtitleStyle", settings.subtitleStyle, ["yellow_black_outline", "white_black_outline", "black_white_outline", "red_white_outline", "sky_blue_white_outline", "green_dark_outline"])}
            ${fieldHtml("字幕字号", "subtitleSize", settings.subtitleSize, "number", 'min="20" max="100"')}
          `})}
        </div>
      </section>`;
  }
  if (type === "德鲁克") {
    return `
      <section class="mode-settings-card">
        <div class="mode-settings-head">
          <div>
            <strong>德鲁克视频配置</strong>
            <span>德鲁克视频必须提交完整文案；画面主标题和画面副标题会显示在视频里。</span>
          </div>
          <div class="mode-settings-actions">
            <button class="ghost-btn" data-restore-video-defaults type="button">恢复初始参数</button>
            <button class="ghost-btn" data-save-video-defaults type="button">保存设置</button>
          </div>
        </div>
        <div class="mode-settings-grid">
          ${settingsGroupHtml({
            type,
            title: "基础信息",
            hint: "画面标题只控制视频里显示的标题，不会生成或改写文案。",
            summary: `${clean(settings.theme) || "未填画面主标题"} · ${clean(settings.ipName) || "未填账号"}`,
            defaultOpen: true,
            fieldsHtml: `
            ${fieldHtml("画面主标题", "theme", settings.theme)}
            ${fieldHtml("画面副标题", "subtitle", settings.subtitle)}
            ${fieldHtml("账号昵称", "ipName", settings.ipName)}
          `})}
          ${settingsGroupHtml({
            type,
            title: "素材与封面",
            hint: "底图和封面风格在这里统一设置。",
            summary: `${compactPathLabel(settings.backgroundPath)} · 封面${onOffLabel(settings.coverEnabled)}`,
            fieldsHtml: `
            ${fieldHtml("上传底图/底图路径", "backgroundPath", settings.backgroundPath)}
            ${coverSettingHtml(settings)}
          `})}
          ${settingsGroupHtml({
            type,
            title: "生成参数",
            hint: "图片模型、尺寸、并发和参考音频。",
            summary: `${settings.imageModel || summary.imageModel} · ${settings.imageSize || "默认尺寸"} · 并发 ${settings.actualConcurrency || 1}`,
            fieldsHtml: `
            ${selectHtml("图片模型", "imageModel", settings.imageModel || summary.imageModel, ["gpt-image-2", "gemini-3-pro-image-preview", "gemini-3.1-flash-image-preview", "Doubao-Seedream-4.0", "doubao-seedream-5-0-lite"])}
            ${fieldHtml("图片尺寸", "imageSize", settings.imageSize)}
            ${fieldHtml("实际并发", "actualConcurrency", settings.actualConcurrency, "number", 'min="1" max="5"')}
            ${fieldHtml("参考音频路径", "referenceAudioPath", settings.referenceAudioPath)}
          `})}
          ${settingsGroupHtml({
            type,
            title: "字幕状态",
            hint: "字幕密钥仍从配置中心读取，这里只改显示颜色。",
            summary: `${optionLabel("subtitleColor", settings.subtitleColor)} · ${summary.hasSubtitleAppId && summary.hasSubtitleToken ? "密钥已配置" : "密钥未完整"}`,
            fieldsHtml: `
            ${selectHtml("字幕颜色", "subtitleColor", settings.subtitleColor, ["#111111", "#ffffff", "#facc15", "#ef4444", "#f97316", "#22c55e", "#06b6d4", "#3b82f6", "#8b5cf6", "#ec4899", "#94a3b8"])}
          `,
            extraHtml: `
            <div class="v12-token-row">
              <span>字幕 AppID：${summary.hasSubtitleAppId ? "已从配置中心读取" : "未配置"}</span>
              <span>Access Token：${summary.hasSubtitleToken ? "已从配置中心读取（隐藏）" : "未配置"}</span>
            </div>
          `})}
        </div>
      </section>`;
  }
  return `
    <section class="mode-settings-card">
      <div class="mode-settings-head">
        <div>
          <strong>V12 口播参数</strong>
          <span>音频克隆、图片口播、视频口播和高清化参数统一放在这里。</span>
        </div>
        <div class="mode-settings-actions">
          <button class="ghost-btn" data-restore-video-defaults type="button">恢复初始参数</button>
          <button class="ghost-btn" data-save-video-defaults type="button">保存设置</button>
        </div>
      </div>
      <div class="mode-settings-grid">
        ${settingsGroupHtml({
          type,
          title: "基础设置",
          hint: "视频比例、高清化和封面。",
          summary: `比例 ${settings.aspectRatio || "9:16"} · 高清化${onOffLabel(settings.enhanceEnabled)} · 封面${onOffLabel(settings.coverEnabled)}`,
          defaultOpen: true,
          fieldsHtml: `
          ${selectHtml("视频比例", "aspectRatio", settings.aspectRatio, ["9:16", "16:9", "1:1"])}
          ${checkboxHtml("视频高清化", "enhanceEnabled", settings.enhanceEnabled, "对应 V12 第 4 步，默认关闭。")}
          ${coverSettingHtml(settings)}
        `})}
        ${settingsGroupHtml({
          type,
          title: "素材与并发",
          hint: "素材路径和并发通常保存为默认即可。",
          summary: `最大 ${settings.maxConcurrency || 5} · 实际 ${settings.actualConcurrency || summary.runninghubConcurrency} · ${compactPathLabel(settings.mediaPath)}`,
          fieldsHtml: `
          ${fieldHtml("最大并发", "maxConcurrency", settings.maxConcurrency, "number", 'min="1" max="5"')}
          ${fieldHtml("实际并发", "actualConcurrency", settings.actualConcurrency || summary.runninghubConcurrency, "number", 'min="1" max="5"')}
          ${fieldHtml("默认图片/视频素材路径", "mediaPath", settings.mediaPath)}
          ${fieldHtml("参考音频路径", "referenceAudioPath", settings.referenceAudioPath)}
        `})}
        ${settingsGroupHtml({
          type,
          title: "口播步骤",
          hint: "图片口播和视频口播的宽度、Prompt 与开关。",
          summary: `图片宽 ${settings.imageWidth || 1280} · 视频宽 ${settings.videoWidth || 1024} · 视频步骤${onOffLabel(settings.videoStepEnabled)}`,
          fieldsHtml: `
          ${fieldHtml("图片口播宽度", "imageWidth", settings.imageWidth)}
          ${fieldHtml("图片口播 Prompt", "talkingPrompt", settings.talkingPrompt)}
          ${fieldHtml("视频口播宽度", "videoWidth", settings.videoWidth)}
          ${fieldHtml("视频口播正向 Prompt", "videoPositivePrompt", settings.videoPositivePrompt)}
          ${checkboxHtml("视频口播步骤", "videoStepEnabled", settings.videoStepEnabled, "默认关闭；当素材是视频时再打开。")}
        `})}
      </div>
    </section>`;
}

function videoRatioSummary(type, settings) {
  if (type === "仿真混剪") return settings.defaultImgVideoRatio || "4:6";
  if (type === "PPT 风格") return "PPT 画面";
  if (type === "德鲁克") return settings.imageSize || "固定版式";
  return settings.aspectRatio || "9:16 竖屏";
}

function videoConfigIssue(type, summary) {
  if (!summary.hasRunninghubApiKey) return "缺少 RunningHub API Key";
  if ((type === "PPT 风格" || type === "德鲁克" || type === "仿真混剪") && !summary.hasImageApiKey) return "缺少图片模型 API Key";
  if (type === "仿真混剪" && !summary.hasLlmApiKey) return "缺少 LLM API Key";
  return "";
}

function aiEditServiceIssue(type, settings) {
  if (settingsKeyForVideoType(type) !== "spoken" || !normalizeClientAiEditSettings(settings?.aiEdit).enabled) return "";
  const service = state.config?.aiEditService || {};
  const livePreflightError = String(state.aiEditPreflightError || "").trim();
  if (livePreflightError) return livePreflightError;
  const missing = [
    ["baseUrl", "Base URL"], ["apiKey", "API Key"], ["chatModel", "对话模型"], ["transcriptionModel", "转写模型"],
  ].filter(([key]) => !clean(service[key])).map(([, label]) => label);
  return missing.length ? `AI 精剪服务缺少：${missing.join("、")}` : "";
}

function videoConfigSummaryRows(type, settings, summary) {
  const issue = videoConfigIssue(type, summary);
  return [
    {
      label: "配置状态",
      value: issue ? "需要处理" : "已配置",
      state: issue ? "warn" : "ok",
      detail: issue || "开发者参数已加载",
    },
    {
      label: "封面",
      value: settings.coverEnabled ? "生成封面" : "不生成封面",
      state: settings.coverEnabled ? "ok" : "",
      detail: settings.coverEnabled ? coverSummary(settings, type) : "当前生成不会产出封面",
    },
    {
      label: "视频比例",
      value: videoRatioSummary(type, settings),
      detail: "普通用户无需修改",
    },
    {
      label: "生成服务",
      value: summary.hasRunninghubApiKey ? "已连接" : "未配置",
      state: summary.hasRunninghubApiKey ? "ok" : "warn",
      detail: summary.hasRunninghubApiKey ? "可以提交视频生成任务" : "需要开发者补充 Key",
    },
  ];
}

function renderDeveloperVideoConfigDrawer(type, settings, summary) {
  if (!state.developerVideoConfigOpen) return "";
  const categories = videoTypes.map((item) => `
    <button class="developer-config-nav-item ${item === type ? "is-active" : ""}" data-video-task-filter="${escapeHtml(item)}" type="button">
      ${escapeHtml(item)}
    </button>`).join("");
  return `
    <div class="developer-config-backdrop" data-close-developer-video-config></div>
    <aside class="developer-config-drawer" role="dialog" aria-modal="true" aria-label="开发者配置中心">
      <div class="developer-config-head">
        <div>
          <span>开发者配置中心</span>
          <strong>${escapeHtml(type)}</strong>
        </div>
        <button class="mini-btn" data-close-developer-video-config type="button">关闭</button>
      </div>
      <div class="developer-config-layout">
        <nav class="developer-config-nav" aria-label="视频形式配置分类">
          <strong>视频形式</strong>
          ${categories}
          <button class="developer-config-nav-item" data-open-main-config type="button">全局模型配置</button>
        </nav>
        <div class="developer-config-body">
          ${renderDeveloperModeConfigFields(type, settings, summary)}
        </div>
      </div>
    </aside>`;
}

function updateVideoModeLiveState(videoType) {
  if (videoType !== state.activeVideoType) return;
  const scripts = modeScripts(videoType);
  const total = scripts.length;
  const hasTasks = total > 0;
  const firstScript = scripts[0] || {};
  const selectedTitle = clean(firstScript.title) || clean(firstScript.content).slice(0, 56) || "还没有选择文案";
  const selectedChars = scripts.reduce((sum, script) => sum + textCharCount(script.content), 0);
  const readinessCard = document.querySelector("[data-video-readiness-scripts]");
  if (readinessCard) {
    readinessCard.classList.toggle("is-ok", hasTasks);
    readinessCard.classList.toggle("is-warn", !hasTasks);
  }
  const readinessLabel = document.querySelector("[data-video-readiness-label]");
  if (readinessLabel) readinessLabel.textContent = hasTasks ? "已选文案" : "缺少文案";
  const readinessCount = document.querySelector("[data-video-readiness-count]");
  if (readinessCount) readinessCount.textContent = `${total} 条 · ${selectedChars} 字`;
  const readinessTitle = document.querySelector("[data-video-readiness-title]");
  if (readinessTitle) readinessTitle.textContent = selectedTitle;
  const generationTotal = document.querySelector("[data-video-generation-total]");
  if (generationTotal) generationTotal.textContent = `${total} 个视频`;
  const statusSlot = $("videoGenerationStatusStrip");
  if (statusSlot) statusSlot.innerHTML = renderVideoGenerationStatusStrip(videoType);
  updateActionAvailability();
}

function bindModeConfigEvents() {
  document.querySelector("[data-ai-edit-enabled]")?.addEventListener("change", (event) => updateSpokenAiEdit({ enabled: event.target.checked }));
  document.querySelector("[data-ai-edit-volume]")?.addEventListener("input", (event) => updateSpokenAiEdit({ bgmVolume: Number(event.target.value) }));

  document.querySelectorAll("[data-video-setting]").forEach((input) => {
    const syncAndCollect = () => {
      document.querySelectorAll(`[data-video-setting="${CSS.escape(input.dataset.videoSetting)}"]`).forEach((peer) => {
        if (peer === input) return;
        if (peer.type === "checkbox") peer.checked = input.checked;
        else if (peer.type === "radio") peer.checked = peer.value === input.value;
        else peer.value = input.value;
      });
      collectVideoSettingsFromPanel();
      saveFlowState();
      if (input.dataset.videoSetting === "styleKey" && state.activeVideoType === "PPT 风格") {
        renderVideoRows();
      }
      if (["aspectRatio", "coverEnabled", "generateScriptWithLlm"].includes(input.dataset.videoSetting)) {
        renderVideoRows();
      }
      if (input.dataset.videoSetting === "mixInputMode" && state.activeVideoType === "仿真混剪") {
        renderVideoRows();
      }
    };
    input.addEventListener("input", syncAndCollect);
    input.addEventListener("change", syncAndCollect);
  });
  document.querySelectorAll("[data-settings-group]").forEach((details) => {
    details.addEventListener("toggle", () => {
      saveVideoGroupState(details.dataset.settingsGroup, details.open);
    });
  });
  document.querySelectorAll("[data-mode-text]").forEach((textarea) => {
    const markCursorReady = () => {
      textarea.dataset.cursorReady = "1";
    };
    textarea.addEventListener("focus", markCursorReady);
    textarea.addEventListener("click", markCursorReady);
    textarea.addEventListener("keyup", markCursorReady);
    textarea.addEventListener("select", markCursorReady);
    textarea.addEventListener("input", () => {
      markCursorReady();
      const mode = textarea.dataset.modeText || state.activeVideoType;
      syncModeTextToScripts(mode, textarea.value);
      refreshModeTextCount(textarea);
      renderVideoTaskTable();
      updateVideoModeLiveState(mode);
    });
    textarea.addEventListener("change", () => {
      const mode = textarea.dataset.modeText || state.activeVideoType;
      syncModeTextToScripts(mode, textarea.value);
      refreshModeTextCount(textarea);
      renderVideoTaskTable();
      updateVideoModeLiveState(mode);
    });
  });
  document.querySelectorAll("[data-insert-separator]").forEach((button) => {
    button.addEventListener("click", () => {
      const mode = button.dataset.insertSeparator || state.activeVideoType;
      const textarea = document.querySelector(`[data-mode-text="${CSS.escape(mode)}"]`);
      if (!textarea) return;
      prepareSeparatorInsertion(textarea);
      insertAtCursor(textarea, TASK_SEPARATOR);
      syncModeTextToScripts(mode, textarea.value);
      refreshModeTextCount(textarea);
      renderVideoTaskTable();
      updateVideoModeLiveState(mode);
    });
  });
  document.querySelectorAll("[data-upload-text]").forEach((input) => {
    input.addEventListener("change", () => parseTextUpload(input));
  });
}

function renderCurrentModeVideoCard(script) {
  const job = state.druckerJob.jobs?.[script.id] || {};
  const status = script.status || "waiting";
  const statusText = statusLabel(status);
  const badge = statusClass(status);
  return `
    <article class="mode-task-card">
      <div>
        <div class="task-title-line">
          <strong>${escapeHtml(script.title)}</strong>
          <span class="state-badge ${badge}">${escapeHtml(job.label || statusText)}</span>
        </div>
        <p>${escapeHtml(script.content.slice(0, 120))}...</p>
        <small>${escapeHtml(job.detail || `状态：${statusText}`)}</small>
        ${renderTaskStepProgress(job)}
      </div>
      <div class="mode-task-actions">
        <button class="primary-btn" data-generate-one="${escapeHtml(script.id)}" type="button">生成视频</button>
        ${job.jobId && !isDruckerDone(job.status) && !isDruckerFailed(job.status) ? `<button class="mini-btn" data-cancel-video="${escapeHtml(script.id)}" type="button">取消</button>` : ""}
        ${script.status === "failed" ? `<button class="mini-btn" data-retry-video="${escapeHtml(script.id)}" type="button">重试</button>` : ""}
      </div>
    </article>`;
}

function renderVideoOverviewRow(script) {
  return `
    <article class="video-row">
      <div>
        <h4>${escapeHtml(script.title)}</h4>
        <p>${escapeHtml(script.content.slice(0, 82))}...</p>
      </div>
      <label>
        <span>视频模式</span>
        <select data-video-type="${escapeHtml(script.id)}">
          ${videoTypes.map((type) => `<option ${script.videoType === type ? "selected" : ""}>${type}</option>`).join("")}
        </select>
      </label>
      <div class="video-row-note">
        <span>封面设置</span>
        <strong>${escapeHtml(coverSummary(state.videoSettings[settingsKeyForVideoType(script.videoType)] || {}, script.videoType))}</strong>
      </div>
      <div class="video-row-actions">
        <button class="mini-btn" data-generate-one="${escapeHtml(script.id)}" type="button">生成本条</button>
        ${script.status === "failed" ? `<button class="mini-btn" data-retry-video="${escapeHtml(script.id)}" type="button">重试</button>` : ""}
      </div>
    </article>`;
}

function bindVideoRowEvents() {
  document.querySelectorAll("[data-video-type]").forEach((select) => {
    select.addEventListener("change", () => {
      const script = state.scripts.find((item) => item.id === select.dataset.videoType);
      if (script && script.videoType !== select.value) {
        script.videoType = select.value;
        script.contentFingerprint = videoScriptFingerprint(script);
        script.status = "waiting";
        script.jobId = "";
        script.outputPath = "";
        script.failureReason = "";
        delete state.druckerJob.jobs?.[script.id];
      }
      state.activeVideoType = select.value;
      saveFlowState();
      logEvent("已调整视频模式", `${script?.title || "内容"} 设置为 ${select.value}。`);
      renderVideoRows();
      renderResults();
      updateSummary();
    });
  });
  document.querySelectorAll("[data-video-cover]").forEach((select) => {
    select.addEventListener("change", () => {
      const script = state.scripts.find((item) => item.id === select.dataset.videoCover);
      if (script) script.cover = select.value;
      saveFlowState();
    });
  });
  document.querySelectorAll("[data-script-cover-text]").forEach((input) => {
    input.addEventListener("input", () => {
      const script = state.scripts.find((item) => item.id === input.dataset.scriptCoverText);
      if (!script) return;
      script.coverText = input.value;
      saveFlowState();
    });
    input.addEventListener("change", () => {
      const script = state.scripts.find((item) => item.id === input.dataset.scriptCoverText);
      if (!script) return;
      script.coverText = clean(input.value);
      input.value = script.coverText;
      saveFlowState();
    });
  });
}

function renderLegacyVideoRows() {
  const table = $("videoTable");
  table.innerHTML = state.scripts
    .map(
      (script) => `
      <article class="video-row">
        <div>
          <h4>${escapeHtml(script.title)}</h4>
          <p>${escapeHtml(script.content.slice(0, 82))}...</p>
        </div>
        <label>
          <span>视频形式</span>
          <select data-video-type="${script.id}">
            ${videoTypes.map((type) => `<option ${script.videoType === type ? "selected" : ""}>${type}</option>`).join("")}
          </select>
        </label>
        <div class="video-row-note">
          <span>封面设置</span>
          <strong>${escapeHtml(coverSummary(state.videoSettings[settingsKeyForVideoType(script.videoType)] || {}, script.videoType))}</strong>
        </div>
        <div class="video-row-actions">
          ${script.status === "failed" ? `<button class="mini-btn" data-retry-video="${script.id}" type="button">重试</button>` : ""}
        </div>
      </article>`
    )
    .join("");
  document.querySelectorAll("[data-video-type]").forEach((select) => {
    select.addEventListener("change", () => {
      const script = state.scripts.find((item) => item.id === select.dataset.videoType);
      if (script) script.videoType = select.value;
      logEvent("已调整视频形式", `${script?.title || "内容"} 设置为 ${select.value}。`);
      renderResults();
      updateSummary();
    });
  });
}

function applyVideoDefaults() {
  clearSavedVideoDefaults();
  state.videoSettings = cloneVideoSettings(defaultVideoSettings);
  state.videoSettingsSavedAt = Date.now();
  state.scripts.forEach((script) => {
    script.voice = "默认知性男声";
    script.cover = "商务可信封面";
  });
  updateProgress(Math.max(state.progress, 52));
  saveFlowState();
  logEvent("已恢复初始参数", "三种视频模式已恢复 AutoFlow 自带素材路径和默认参数。");
  renderVideoRows();
}

async function loadVideoTaskHistory(options = {}) {
  const history = state.videoTaskHistory;
  if (history.loading) return;
  history.loading = true;
  if (!options.silent) renderResults();
  try {
    const response = await fetch(videoTaskHistoryApiUrl(), { cache: "no-store" });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || `HTTP ${response.status}`);
    history.items = await enrichRunningVideoTaskHistory(normalizeVideoTaskHistory(data.records));
    migrateLegacyDeletedVideoHistoryRecords();
    syncRecentVideoHistoryEvents(history.items);
    history.error = "";
    history.loadedAt = Date.now();
  } catch (error) {
    history.error = error.message || "读取视频记录失败。";
  } finally {
    history.loading = false;
    if (!options.deferResultsRender && (options.forceResultsRender || !isVideoHistoryInteractionActive())) renderResults();
  }
}

async function refreshVideoTaskResults(button = null) {
  const originalText = button?.textContent || "";
  if (button) {
    button.disabled = true;
    button.textContent = "刷新中";
  }
  try {
    if (hasRefreshableDruckerJob()) {
      await refreshDruckerJob({ forceResultsRender: true });
    }
    await loadVideoTaskHistory({ forceResultsRender: true });
  } catch (error) {
    logEvent("任务结果刷新失败", error.message || "请稍后再试。");
  } finally {
    if (button) {
      button.disabled = false;
      button.textContent = originalText || "刷新";
    }
  }
}

function hasRefreshableDruckerJob() {
  if (state.druckerJob.id) return true;
  return Object.values(state.druckerJob.jobs || {}).some((job) => job?.jobId);
}

async function enrichRunningVideoTaskHistory(records = []) {
  const runningRecords = records.filter((record) => record?.jobId && videoHistoryStatusKey(record) === "running").slice(0, 5);
  if (!runningRecords.length) return records;
  const liveById = new Map();
  await Promise.all(runningRecords.map(async (record) => {
    try {
      const kind = normalizeRecordVideoKind(record.taskType || record.snapshot?.taskType || "");
      const response = await fetch(`/api/video/jobs/${encodeURIComponent(kind)}/${encodeURIComponent(record.jobId)}`, {
        cache: "no-store",
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) return;
      liveById.set(record.id, data);
    } catch {
      // 实时详情只是增强显示，失败时继续使用历史简略记录。
    }
  }));
  if (!liveById.size) return records;
  return records.map((record) => {
    const live = liveById.get(record.id);
    return live ? mergeVideoHistoryLiveDetail(record, live) : record;
  });
}

function mergeVideoHistoryLiveDetail(record = {}, live = {}) {
  live = effectiveVideoJobData(live);
  const items = normalizeVideoHistoryItems({
    ...record,
    outputDir: live.outputDir || record.outputDir,
    items: Array.isArray(live.items) ? live.items : record.items,
  });
  const liveSteps = extractVideoStepTimeline(live, {});
  const liveRecentSteps = extractVideoRecentSteps(live, {});
  if (String(live.id || "") === String(state.druckerJob.id || "")) {
    const latest = ensureLatestDruckerProgressJob();
    if (latest) {
      latest.status = live.status || latest.status;
      latest.outputDir = live.outputDir || latest.outputDir;
      latest.steps = liveSteps;
      latest.recentSteps = liveRecentSteps;
      latest.detail = live.message || latest.detail || "";
    }
  }
  return {
    ...record,
    status: String(live.status || record.status || "waiting"),
    message: String(live.message || record.message || ""),
    outputDir: String(live.outputDir || record.outputDir || ""),
    summaryPath: String(live.summaryPath || record.summaryPath || ""),
    completed: Number(live.completed ?? record.completed ?? 0),
    failed: Number(live.failed ?? record.failed ?? 0),
    total: Number(live.total ?? record.total ?? 0),
    steps: liveSteps.length ? liveSteps : record.steps,
    recentSteps: liveRecentSteps.length ? liveRecentSteps : record.recentSteps,
    items: items.length ? items : record.items,
    snapshot: {
      ...(record.snapshot || {}),
      ...live,
    },
  };
}

function videoHistoryDateRangeValue(value = state.videoTaskHistory.dateRange) {
  return ["today", "recent", "all"].includes(value) ? value : "recent";
}

function videoTaskHistoryApiUrl() {
  const range = videoHistoryDateRangeValue();
  if (range === "today") return "/api/video/task-records?today=1";
  if (range === "all") return "/api/video/task-records";
  return `/api/video/task-records?days=${VIDEO_HISTORY_RECENT_DAYS}`;
}

function videoHistorySubmissionFromRecord(record = {}, snapshot = {}) {
  const direct = record.submission && typeof record.submission === "object" ? record.submission : null;
  if (direct) return direct;
  const snapshotSubmission = snapshot.submission && typeof snapshot.submission === "object" ? snapshot.submission : null;
  if (snapshotSubmission) return snapshotSubmission;
  const config = snapshot.config && typeof snapshot.config === "object" ? snapshot.config : {};
  return config.submission && typeof config.submission === "object" ? config.submission : null;
}

function isSyntheticVideoHistoryRecord(record = {}) {
  if (String(record?.jobId || "").trim() !== "spoken-job") return false;
  const outputDir = String(record?.outputDir || "").replace(/\\/g, "/").toLowerCase();
  return outputDir.includes("/appdata/local/temp/tmp");
}

function normalizeVideoTaskHistory(records) {
  return (Array.isArray(records) ? records : [])
    .filter((record) => record && typeof record === "object" && (record.jobId || record.outputDir || record.summaryPath) && !isSyntheticVideoHistoryRecord(record))
    .map((record, index) => {
      const snapshot = record.snapshot && typeof record.snapshot === "object" ? record.snapshot : {};
      const items = normalizeVideoHistoryItems(record);
      return {
        id: videoHistoryRecordId(record, index),
        jobId: String(record.jobId || ""),
        taskType: String(record.taskType || ""),
        workflowOrigin: String(record.workflowOrigin || ""),
        title: String(record.title || ""),
        summary: String(record.summary || ""),
        status: String(record.status || "waiting"),
        message: String(record.message || ""),
        currentStep: String(record.currentStep || snapshot.currentStep || ""),
        steps: normalizeVideoHistorySteps(record.steps || snapshot.steps || []),
        recentSteps: normalizeRecentTaskSteps(
          record.recentSteps || record.recent_steps || snapshot.recentSteps || snapshot.recent_steps || items.flatMap((item) => item.recentSteps || [])
        ),
        outputDir: String(record.outputDir || ""),
        summaryPath: String(record.summaryPath || ""),
        snapshot,
        config: record.config && typeof record.config === "object" ? record.config : (snapshot.config || {}),
        submission: videoHistorySubmissionFromRecord(record, snapshot),
        createdAt: Number(record.createdAt || 0),
        startedAt: Number(record.startedAt || 0),
        finishedAt: Number(record.finishedAt || 0),
        updatedAt: Number(record.updatedAt || 0),
        completed: Number(record.completed || 0),
        failed: Number(record.failed || 0),
        total: Number(record.total || 0),
        items,
      };
    })
    .sort((a, b) => videoHistoryTimestamp(b) - videoHistoryTimestamp(a));
}

function isInternalDruckerAudioRecord(record = {}, allRecords = []) {
  const config = record.config && typeof record.config === "object"
    ? record.config
    : (record.snapshot?.config || {});
  if (String(config.internalTask || "").trim() === "drucker_audio") return true;
  if (String(record.taskType || "") !== "spoken" || !config.skipCoverGeneration || !config.audioTaskPool) return false;
  const steps = Array.isArray(config.steps) ? config.steps : [];
  if (!steps.length || !steps.every((step) => String(step?.key || "") === "audio")) return false;
  const compactText = (value) => clean(value).replace(/[\s,，、。.!！?？:：;；"“”'‘’()（）\[\]【】]/g, "");
  const childText = compactText(record.items?.[0]?.text);
  if (!childText) return false;
  const childCreatedAt = Number(record.createdAt || 0);
  return (Array.isArray(allRecords) ? allRecords : []).some((parent) => {
    if (parent === record || !["druckerVideo", "ppt"].includes(String(parent?.taskType || ""))) return false;
    if (childCreatedAt && Number(parent.createdAt || 0) > childCreatedAt) return false;
    return (Array.isArray(parent.items) ? parent.items : []).some((item) => compactText(item?.text).startsWith(childText));
  });
}

function restoreVideoTaskHistoryState() {
  try {
    const saved = JSON.parse(localStorage.getItem(VIDEO_HISTORY_HIDDEN_STORAGE_KEY) || "[]");
    state.videoTaskHistory.hiddenIds = Array.isArray(saved) ? uniqueStrings(saved) : [];
  } catch {
    state.videoTaskHistory.hiddenIds = [];
  }
  try {
    const savedItems = JSON.parse(localStorage.getItem(VIDEO_HISTORY_HIDDEN_ITEM_STORAGE_KEY) || "[]");
    state.videoTaskHistory.hiddenItemIds = Array.isArray(savedItems) ? uniqueStrings(savedItems) : [];
  } catch {
    state.videoTaskHistory.hiddenItemIds = [];
  }
  try {
    const savedDeleted = JSON.parse(localStorage.getItem(VIDEO_HISTORY_DELETED_STORAGE_KEY) || "[]");
    state.videoTaskHistory.deletedRecords = Array.isArray(savedDeleted) ? savedDeleted.filter((entry) => entry && typeof entry === "object") : [];
  } catch {
    state.videoTaskHistory.deletedRecords = [];
  }
  state.videoTaskHistory.dateRange = videoHistoryDateRangeValue(localStorage.getItem(VIDEO_HISTORY_DATE_RANGE_STORAGE_KEY) || "recent");
}

function persistVideoTaskHistoryHidden() {
  localStorage.setItem(VIDEO_HISTORY_HIDDEN_STORAGE_KEY, JSON.stringify(uniqueStrings(state.videoTaskHistory.hiddenIds)));
}

function persistVideoTaskHistoryHiddenItems() {
  localStorage.setItem(VIDEO_HISTORY_HIDDEN_ITEM_STORAGE_KEY, JSON.stringify(uniqueStrings(state.videoTaskHistory.hiddenItemIds)));
}

function persistVideoHistoryDeletedRecords() {
  localStorage.setItem(VIDEO_HISTORY_DELETED_STORAGE_KEY, JSON.stringify(state.videoTaskHistory.deletedRecords || []));
}

function videoHistoryDeletedEntryKey(entry = {}) {
  return `${entry.kind === "item" ? "item" : "record"}:${String(entry.recordId || "")}:${String(entry.itemId || "")}`;
}

function videoHistoryDeletedTitle(record = {}, item = null) {
  return clean(item?.title || item?.summary || record.projectName || record.summary || record.title || record.jobId) || "已删除任务";
}

function rememberDeletedVideoHistoryRecord(record, item = null) {
  if (!record?.id) return;
  const entry = {
    kind: item ? "item" : "record",
    recordId: String(record.id),
    itemId: item ? videoHistoryItemId(record, item) : "",
    title: videoHistoryDeletedTitle(record, item),
    videoType: videoHistoryRecordVideoType(record) || "视频任务",
    deletedAt: Date.now(),
  };
  const key = videoHistoryDeletedEntryKey(entry);
  state.videoTaskHistory.deletedRecords = [
    ...(state.videoTaskHistory.deletedRecords || []).filter((candidate) => videoHistoryDeletedEntryKey(candidate) !== key),
    entry,
  ];
  persistVideoHistoryDeletedRecords();
}

function migrateLegacyDeletedVideoHistoryRecords() {
  const records = state.videoTaskHistory.items || [];
  let changed = false;
  (state.videoTaskHistory.hiddenIds || []).forEach((recordId) => {
    const record = records.find((item) => item.id === recordId);
    if (!record) return;
    const entry = { kind: "record", recordId, itemId: "", title: videoHistoryDeletedTitle(record), videoType: videoHistoryRecordVideoType(record) || "视频任务", deletedAt: Date.now() };
    if ((state.videoTaskHistory.deletedRecords || []).some((candidate) => videoHistoryDeletedEntryKey(candidate) === videoHistoryDeletedEntryKey(entry))) return;
    state.videoTaskHistory.deletedRecords.push(entry);
    changed = true;
  });
  (state.videoTaskHistory.hiddenItemIds || []).forEach((itemId) => {
    const record = records.find((candidate) => (candidate.items || []).some((item, index) => videoHistoryItemId(candidate, item, index) === itemId));
    if (!record) return;
    const item = (record.items || []).find((candidate, index) => videoHistoryItemId(record, candidate, index) === itemId);
    const entry = { kind: "item", recordId: record.id, itemId, title: videoHistoryDeletedTitle(record, item), videoType: videoHistoryRecordVideoType(record) || "视频任务", deletedAt: Date.now() };
    if ((state.videoTaskHistory.deletedRecords || []).some((candidate) => videoHistoryDeletedEntryKey(candidate) === videoHistoryDeletedEntryKey(entry))) return;
    state.videoTaskHistory.deletedRecords.push(entry);
    changed = true;
  });
  if (changed) persistVideoHistoryDeletedRecords();
}

function isVideoHistoryDeletedToday(entry = {}, now = Date.now()) {
  const timestamp = Number(entry.deletedAt || 0);
  if (!timestamp) return false;
  const deletedAt = new Date(timestamp);
  const current = new Date(now);
  return deletedAt.getFullYear() === current.getFullYear()
    && deletedAt.getMonth() === current.getMonth()
    && deletedAt.getDate() === current.getDate();
}

function todayDeletedVideoHistoryRecords() {
  return (state.videoTaskHistory.deletedRecords || [])
    .filter((entry) => isVideoHistoryDeletedToday(entry))
    .sort((left, right) => Number(right.deletedAt || 0) - Number(left.deletedAt || 0));
}

function renderDeletedVideoHistoryPanel() {
  const panel = $("deletedVideoHistoryPanel");
  if (!panel) return;
  const entries = todayDeletedVideoHistoryRecords();
  panel.hidden = entries.length === 0;
  if (!entries.length) {
    panel.innerHTML = "";
    return;
  }
  panel.innerHTML = `
    <details class="deleted-history-dock">
      <summary>已删除记录 <strong>${entries.length}</strong></summary>
      <div class="deleted-history-popover">
        <div class="deleted-history-head"><strong>今天已删除的项目</strong><span>恢复不会重新生成视频</span></div>
        <div class="deleted-history-list">
          ${entries.map((entry) => `
            <div class="deleted-history-item">
              <div><strong>${escapeHtml(entry.title || "已删除任务")}</strong><span>${escapeHtml(entry.videoType || "视频任务")} · ${entry.kind === "item" ? "单条视频" : "项目"} · ${escapeHtml(formatRecentEventTime(entry.deletedAt))}</span></div>
              <button class="mini-btn" data-restore-deleted-video-history="${escapeHtml(videoHistoryDeletedEntryKey(entry))}" type="button">恢复</button>
            </div>`).join("")}
        </div>
      </div>
    </details>`;
}

function restoreDeletedVideoHistoryRecord(entryKey) {
  const entry = (state.videoTaskHistory.deletedRecords || []).find((candidate) => videoHistoryDeletedEntryKey(candidate) === entryKey);
  if (!entry) return;
  if (entry.kind === "item") {
    state.videoTaskHistory.hiddenItemIds = (state.videoTaskHistory.hiddenItemIds || []).filter((itemId) => itemId !== entry.itemId);
    persistVideoTaskHistoryHiddenItems();
  } else {
    state.videoTaskHistory.hiddenIds = (state.videoTaskHistory.hiddenIds || []).filter((recordId) => recordId !== entry.recordId);
    persistVideoTaskHistoryHidden();
  }
  state.videoTaskHistory.deletedRecords = (state.videoTaskHistory.deletedRecords || []).filter((candidate) => videoHistoryDeletedEntryKey(candidate) !== entryKey);
  persistVideoHistoryDeletedRecords();
  pruneVideoHistorySelection();
  logEvent("已恢复任务记录", `${entry.title || "项目"} 已恢复到任务结果。`);
  renderResults();
}

function persistVideoTaskHistoryDateRange() {
  localStorage.setItem(VIDEO_HISTORY_DATE_RANGE_STORAGE_KEY, videoHistoryDateRangeValue());
}

function videoHistoryRecordId(record, index = 0) {
  return String(record.recordId || record.jobId || record.summaryPath || record.outputDir || `record_${index}`);
}

function videoHistoryItemId(record, item = {}, index = 0) {
  const recordId = typeof record === "string" ? record : record?.id;
  const itemKey = [
    item.index || item.taskIndex || index + 1,
    item.videoPath || item.folder || item.title || item.text || "",
  ].join(":");
  return `${recordId || "record"}::${itemKey}`;
}

function visibleVideoHistoryItems(record = {}) {
  const hiddenItems = new Set(state.videoTaskHistory.hiddenItemIds || []);
  const items = Array.isArray(record.items) ? record.items : [];
  return items.filter((item, index) => !hiddenItems.has(videoHistoryItemId(record, item, index)));
}

function normalizeVideoHistorySteps(steps = []) {
  return (Array.isArray(steps) ? steps : [])
    .filter((step) => step && typeof step === "object")
    .map((step, index) => {
      const progress = step.progress && typeof step.progress === "object" ? step.progress : {};
      return {
        key: String(step.key || `step_${index + 1}`),
        name: cleanFailureText(step.name || step.title || step.key || `步骤 ${index + 1}`),
        status: normalizeTaskStepStatus(step.status),
        message: cleanFailureText(step.error || step.message || ""),
        progress: {
          completed: Math.max(Number(progress.completed || 0), 0),
          total: Math.max(Number(progress.total || 0), 0),
          failed: Math.max(Number(progress.failed || 0), 0),
        },
      };
    });
}

function defaultVideoHistoryStepNames(entry = {}) {
  const typeText = String(entry.taskType || entry.videoType || entry.source?.videoType || "").toLowerCase();
  if (typeText.includes("ppt")) return ["文案准备", "页面生成", "音频生成", "视频合成", "完成"];
  if (typeText.includes("spoken") || typeText.includes("口播")) return ["文案准备", "音频生成", "口播生成", "视频合成", "完成"];
  if (typeText.includes("mix") || typeText.includes("仿真") || typeText.includes("混剪")) return ["文案准备", "音频生成", "素材生成", "视频合成", "完成"];
  return ["文案准备", "音频生成", "插画生成", "视频合成", "完成"];
}

function inferredVideoHistoryActiveStepIndex(entry = {}, stepNames = []) {
  const text = cleanFailureText([entry.currentStep, entry.message, entry.error, entry.status].filter(Boolean).join(" ")).toLowerCase();
  const matchedIndex = stepNames.findIndex((name) => text.includes(String(name || "").toLowerCase()));
  if (matchedIndex >= 0) return matchedIndex;
  if (text.includes("文案") || text.includes("script")) return 0;
  if (text.includes("音频") || text.includes("旁白") || text.includes("audio") || text.includes("voice")) return stepNames.findIndex((name) => name.includes("音频"));
  if (text.includes("插画") || text.includes("图片") || text.includes("image")) return stepNames.findIndex((name) => name.includes("插画") || name.includes("页面"));
  if (text.includes("口播")) return stepNames.findIndex((name) => name.includes("口播"));
  if (text.includes("合成") || text.includes("视频") || text.includes("render")) return stepNames.findIndex((name) => name.includes("合成"));
  if (text.includes("排队") || text.includes("等待") || text.includes("提交")) return 0;
  return Math.max(stepNames.length - 2, 0);
}

function videoHistoryProgressStatusClass(entry = {}) {
  const statusClass = videoHistoryStatusClass(entry.status);
  const total = Number(entry.total || 0);
  const completed = Number(entry.completed || 0);
  const failed = Number(entry.failed || 0);
  const text = cleanFailureText([entry.message, entry.error].filter(Boolean).join(" "));
  if (failed > 0 && (!total || completed + failed >= total)) return "failed";
  if (statusClass === "running" && /失败|取消|中断|failed|cancel/i.test(text)) return "failed";
  return statusClass;
}

function inferredVideoHistorySteps(entry = {}) {
  const stepNames = defaultVideoHistoryStepNames(entry);
  const statusClass = videoHistoryProgressStatusClass(entry);
  if (statusClass === "done") {
    return stepNames.map((name) => ({ name, status: "done", message: "" }));
  }
  const activeIndex = Math.max(0, inferredVideoHistoryActiveStepIndex(entry, stepNames));
  const failureText = cleanFailureText(entry.error || entry.message || "");
  return stepNames.map((name, index) => {
    let status = "waiting";
    if (index < activeIndex) status = "done";
    if (index === activeIndex) status = statusClass === "failed" ? "failed" : statusClass === "running" ? "running" : "waiting";
    return {
      name,
      status,
      message: index === activeIndex ? failureText : "",
    };
  });
}

function videoHistoryProgressSteps(entry = {}) {
  const realSteps = normalizeVideoHistorySteps(entry.steps || []);
  return realSteps.length ? realSteps : inferredVideoHistorySteps(entry);
}

function activeDruckerJobForHistoryEntry(entry = {}) {
  const jobs = activeDruckerProgressJobs();
  if (!jobs.length) return null;
  const entryJobId = String(entry.jobId || "").trim();
  if (entryJobId) {
    const matched = jobs.find((job) => String(job?.jobId || "").trim() === entryJobId);
    if (matched) return matched;
  }
  const entryOutput = normalizedResultPath(entry.outputDir || entry.snapshot?.outputDir || "");
  if (!entryOutput) return null;
  return jobs.find((job) => {
    const jobOutput = normalizedResultPath(job?.outputDir || job?.outputPath || "");
    return jobOutput && (jobOutput === entryOutput || jobOutput.startsWith(entryOutput) || entryOutput.startsWith(jobOutput));
  }) || null;
}

function videoHistoryRecentSteps(entry = {}) {
  const direct = normalizeRecentTaskSteps(entry.recentSteps || []);
  if (direct.length) return direct;
  const itemSteps = (Array.isArray(entry.items) ? entry.items : []).flatMap((item) => item.recentSteps || []);
  return normalizeRecentTaskSteps(itemSteps).slice(-10);
}

function videoHistoryProgressEntry(entry = {}) {
  const liveJob = activeDruckerJobForHistoryEntry(entry);
  if (!liveJob) return entry;
  const liveSteps = Array.isArray(liveJob.steps) && liveJob.steps.length ? liveJob.steps : entry.steps;
  const liveRecentSteps = Array.isArray(liveJob.recentSteps) && liveJob.recentSteps.length ? liveJob.recentSteps : videoHistoryRecentSteps(entry);
  return {
    ...entry,
    status: liveJob.status || entry.status,
    steps: liveSteps,
    recentSteps: liveRecentSteps,
    message: entry.message || liveJob.detail || "",
  };
}

function videoHistoryOutputVideoPath(item = {}) {
  const directPath = [
    item?.videoPath,
    item?.preferredVideoPath,
    item?.aiEditedVideoPath,
    item?.originalVideoPath,
  ].map((value) => String(value || "").trim()).find(Boolean);
  if (directPath) return directPath;

  const isVideoOutput = (output = {}) => {
    const fileType = String(output?.fileType || "").trim().toLowerCase();
    const path = String(output?.path || output?.url || "").trim();
    return Boolean(path) && (
      ["mp4", "mov", "avi", "mkv", "webm"].includes(fileType)
      || /\.(mp4|mov|avi|mkv|webm)(?:$|[?#])/i.test(path)
    );
  };
  const outputs = [
    ...(Array.isArray(item?.outputs) ? item.outputs : []),
    ...(Array.isArray(item?.steps) ? item.steps.flatMap((step) => step?.outputs || []) : []),
  ];
  const output = outputs.find(isVideoOutput);
  return String(output?.path || output?.url || "").trim();
}

function normalizeVideoHistoryItems(record = {}) {
  const snapshot = record.snapshot && typeof record.snapshot === "object" ? record.snapshot : {};
  const rawItems = Array.isArray(record.items) ? record.items : (Array.isArray(snapshot.items) ? snapshot.items : []);
  return rawItems.filter((item) => item && typeof item === "object").map((item, index) => {
    const videoPath = videoHistoryOutputVideoPath(item);
    const folder = String(item?.folder || localParentPath(videoPath) || record.outputDir || "").trim();
    return {
      index: Number(item?.index || item?.taskIndex || index + 1),
      title: String(item?.title || record.summary || record.title || `视频 ${index + 1}`),
      subtitle: String(item?.subtitle || ""),
      text: String(item?.text || item?.content || ""),
      fullText: String(item?.fullText || item?.fullContent || item?.script || ""),
      coverTitle: String(item?.coverTitle || ""),
      status: String(item?.status || record.status || "waiting"),
      message: String(item?.message || ""),
      error: String(item?.error || ""),
      currentStep: String(item?.currentStep || ""),
      steps: normalizeVideoHistorySteps(item?.steps || []),
      recentSteps: normalizeRecentTaskSteps(item?.recentSteps || item?.recent_steps || []),
      createdAt: Number(item?.createdAt || 0),
      startedAt: Number(item?.startedAt || 0),
      finishedAt: Number(item?.finishedAt || 0),
      updatedAt: Number(item?.updatedAt || 0),
      videoCompletedAt: Number(item?.videoCompletedAt || 0),
      originalVideoPath: String(item?.originalVideoPath || "").trim(),
      aiEditedVideoPath: String(item?.aiEditedVideoPath || "").trim(),
      preferredVideoPath: String(item?.preferredVideoPath || "").trim(),
      preferredVideoVariant: String(item?.preferredVideoVariant || "").trim(),
      aiEditStatus: String(item?.aiEditStatus || "").trim(),
       aiEditAttempts: Number(item?.aiEditAttempts || 0),
       aiEditError: String(item?.aiEditError || "").trim(),
       aiEditSettings: item?.aiEditSettings && typeof item.aiEditSettings === "object" ? { ...item.aiEditSettings } : {},
       coverError: String(item?.coverError || "").trim(),
       videoPath,
      folder,
    };
  });
}

function videoHistoryTimestamp(record = {}) {
  return Number(record.finishedAt || record.updatedAt || record.startedAt || record.createdAt || 0);
}

function videoHistoryItemTimestamp(item = {}) {
  return Number(item.videoCompletedAt || item.finishedAt || item.updatedAt || item.startedAt || item.createdAt || 0);
}

function sortedVideoHistoryItems(items = []) {
  return [...items].sort((a, b) => {
    return Number(a.index || 0) - Number(b.index || 0);
  });
}

function isRecentTimestamp(timestamp, days = VIDEO_HISTORY_RECENT_DAYS) {
  const value = Number(timestamp || 0);
  if (!value) return false;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return false;
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const targetStart = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const deltaDays = Math.floor((todayStart - targetStart) / 86400000);
  return deltaDays >= 0 && deltaDays < days;
}

function recentDateStamps(days = VIDEO_HISTORY_RECENT_DAYS) {
  const stamps = new Set();
  const pad = (value) => String(value).padStart(2, "0");
  const cursor = new Date();
  cursor.setHours(0, 0, 0, 0);
  for (let offset = 0; offset < days; offset += 1) {
    const date = new Date(cursor);
    date.setDate(cursor.getDate() - offset);
    stamps.add(`${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}`);
  }
  return stamps;
}

function videoHistoryDateRangeDays(range = videoHistoryDateRangeValue()) {
  if (range === "today") return 1;
  if (range === "recent") return VIDEO_HISTORY_RECENT_DAYS;
  return 0;
}

function videoHistoryDateRangeLabel(range = videoHistoryDateRangeValue()) {
  if (range === "today") return "今天";
  if (range === "all") return "全部";
  return `最近 ${VIDEO_HISTORY_RECENT_DAYS} 天`;
}

function resultTextMatchesDateRange(value) {
  const range = videoHistoryDateRangeValue();
  if (range === "all") return true;
  const text = String(value || "");
  if (!text) return false;
  const stamps = recentDateStamps(videoHistoryDateRangeDays(range));
  const matches = text.match(/20\d{6}/g) || [];
  return matches.some((stamp) => stamps.has(stamp));
}

function timestampMatchesVideoHistoryDateRange(timestamp) {
  const range = videoHistoryDateRangeValue();
  if (range === "all") return true;
  return isRecentTimestamp(timestamp, videoHistoryDateRangeDays(range));
}

function isVideoRecordInDateRange(record = {}) {
  const range = videoHistoryDateRangeValue();
  if (range === "all") return true;
  const days = videoHistoryDateRangeDays(range);
  const primary = [record.createdAt, record.startedAt, record.finishedAt].map(Number).filter(Boolean);
  if (primary.length) return primary.some((timestamp) => isRecentTimestamp(timestamp, days));
  return isRecentTimestamp(record.updatedAt, days);
}

function videoHistoryAiEditIsRunning(entry = {}) {
  const items = Array.isArray(entry?.items) ? entry.items : [entry];
  return items.some((item) => ["queued", "running", "retrying", "processing"].includes(
    String(item?.aiEditStatus || "").trim().toLowerCase(),
  ));
}

function videoHistoryDisplayStatus(entry = {}) {
  return videoHistoryAiEditIsRunning(entry) ? "ai_edit_running" : String(entry?.status || "");
}

function videoHistoryStatusKey(record = {}) {
  if (videoHistoryAiEditIsRunning(record)) return "running";
  const value = String(record.status || "").toLowerCase();
  if (["completed", "finished", "done", "success"].includes(value)) return "success";
  if (["interrupted", "cancelled", "canceled"].includes(value)) return "interrupted";
  if (["failed", "error", "finished_with_errors", "finished_with_cancelled"].includes(value)) return "failed";
  if (["running", "queued", "pending", "submitting", "checking", "processing", "retrying", "syncing"].includes(value)) return "running";
  if (value === "waiting") return "waiting";
  return "running";
}

function videoHistoryFilterOptions(records = []) {
  const counts = { all: records.length, success: 0, running: 0, interrupted: 0, failed: 0 };
  records.forEach((record) => {
    const key = videoHistoryStatusKey(record);
    if (Object.prototype.hasOwnProperty.call(counts, key)) counts[key] += 1;
  });
  return [
    { key: "all", label: "全部", count: counts.all },
    { key: "success", label: "已成功", count: counts.success },
    { key: "running", label: "生成中", count: counts.running },
    { key: "interrupted", label: "已中断", count: counts.interrupted },
    { key: "failed", label: "失败", count: counts.failed },
    { key: "anomaly", label: "异常", count: counts.failed + counts.interrupted },
  ];
}

function videoHistoryDateRangeOptions() {
  return [
    { key: "today", label: "今天" },
    { key: "recent", label: `最近 ${VIDEO_HISTORY_RECENT_DAYS} 天` },
    { key: "all", label: "全部" },
  ];
}

function dateRangeVisibleVideoHistoryRecords() {
  const hidden = new Set(state.videoTaskHistory.hiddenIds || []);
  const records = state.videoTaskHistory.items || [];
  return records
    .filter((record) => isVideoRecordInDateRange(record) && !hidden.has(record.id) && !isInternalDruckerAudioRecord(record, records))
    .map((record) => {
      const originalItemCount = Array.isArray(record.items) ? record.items.length : 0;
      return { ...record, originalItemCount, items: visibleVideoHistoryItems(record) };
    })
    .filter((record) => record.items.length || !record.originalItemCount);
}

function videoHistorySearchText(record = {}) {
  const recordItems = Array.isArray(record.items) ? record.items : [];
  const submission = record.submission && typeof record.submission === "object" ? record.submission : {};
  const submissionItems = Array.isArray(submission.items)
    ? submission.items
    : Array.isArray(submission.scripts) ? submission.scripts : [];
  const snapshot = record.snapshot && typeof record.snapshot === "object" ? record.snapshot : {};
  const values = [
    record.projectName,
    record.title,
    record.summary,
    snapshot.projectName,
    snapshot.title,
    submission.projectName,
    submission.title,
  ];
  [...recordItems, ...submissionItems].forEach((item) => {
    if (!item || typeof item !== "object") return;
    values.push(item.title, item.subtitle, item.text, item.content, item.fullText, item.fullContent, item.coverTitle);
    if (item.script && typeof item.script === "object") {
      values.push(item.script.title, item.script.text, item.script.content, item.script.fullText);
    } else {
      values.push(item.script);
    }
  });
  return values.map((value) => clean(value)).filter(Boolean).join("\n").toLowerCase();
}

function videoHistoryRecordMatchesSearch(record = {}, query = "") {
  const keyword = clean(query).toLowerCase();
  if (!keyword) return true;
  return videoHistorySearchText(record).includes(keyword);
}

function filteredVideoHistoryRecords() {
  const filter = state.videoTaskHistory.filter || "all";
  const query = state.videoTaskHistory.search || "";
  const sort = state.videoTaskHistory.sort === "oldest" ? "oldest" : "latest";
  return dateRangeVisibleVideoHistoryRecords()
    .filter((record) => {
      const status = videoHistoryStatusKey(record);
      return filter === "all" || (filter === "anomaly" ? ["failed", "interrupted"].includes(status) : status === filter);
    })
    .filter((record) => videoHistoryRecordMatchesSearch(record, query))
    .sort((a, b) => sort === "oldest"
      ? videoHistoryTimestamp(a) - videoHistoryTimestamp(b)
      : videoHistoryTimestamp(b) - videoHistoryTimestamp(a));
}

function pruneVideoHistorySelection() {
  const visibleIds = new Set(filteredVideoHistoryRecords().map((record) => record.id));
  state.videoTaskHistory.selectedIds = uniqueStrings(state.videoTaskHistory.selectedIds || []).filter((id) => visibleIds.has(id));
}

function formatVideoHistoryTime(timestamp) {
  const value = Number(timestamp || 0);
  return value ? formatPublishJobTime(value) : "--";
}

function formatVideoHistoryShortTime(timestamp) {
  const value = Number(timestamp || 0);
  if (!value) return "--";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "--";
  const pad = (item) => String(item).padStart(2, "0");
  const today = new Date();
  const sameDay = date.getFullYear() === today.getFullYear()
    && date.getMonth() === today.getMonth()
    && date.getDate() === today.getDate();
  const time = `${pad(date.getHours())}:${pad(date.getMinutes())}`;
  return sameDay ? time : `${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${time}`;
}

function formatVideoHistoryDuration(durationMs) {
  const value = Math.max(0, Number(durationMs || 0));
  const minutes = Math.floor(value / 60000);
  if (minutes < 1) return "不到 1 分钟";
  if (minutes < 60) return `${minutes} 分钟`;
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  if (hours < 24) return remainingMinutes ? `${hours} 小时 ${remainingMinutes} 分钟` : `${hours} 小时`;
  const days = Math.floor(hours / 24);
  const remainingHours = hours % 24;
  return remainingHours ? `${days} 天 ${remainingHours} 小时` : `${days} 天`;
}

function formatVideoHistoryPreciseDuration(durationMs) {
  const value = Number(durationMs);
  if (!Number.isFinite(value) || value < 0) return "--";
  const totalSeconds = Math.floor(value / 1000);
  if (totalSeconds < 1) return "不到1秒";
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (part) => String(part).padStart(2, "0");
  if (hours > 0) return `${hours}小时${pad(minutes)}分${pad(seconds)}秒`;
  if (minutes > 0) return `${minutes}分${pad(seconds)}秒`;
  return `${seconds}秒`;
}

function videoHistoryTimingDisplay(record = {}, now = Date.now()) {
  const status = videoHistoryStatusKey(record);
  const rawStatus = String(record.status || "").toLowerCase();
  const createdAt = Number(record.createdAt || 0);
  const startedAt = Number(record.startedAt || 0);
  const finishedAt = Number(record.finishedAt || 0);
  const updatedAt = Number(record.updatedAt || 0);
  const waiting = ["queued", "pending", "waiting"].includes(rawStatus);
  const displayDuration = (startAt, endAt) => (
    startAt > 0 && endAt >= startAt
      ? formatVideoHistoryPreciseDuration(endAt - startAt)
      : "--"
  );

  if (videoHistoryAiEditIsRunning(record)) {
    return {
      primary: "精剪中",
      secondary: updatedAt ? `${formatVideoHistoryShortTime(updatedAt)} 开始` : "AI 精剪处理中",
    };
  }

  if (waiting) {
    return {
      primary: createdAt ? `等待 ${displayDuration(createdAt, now)}` : "等待中",
      secondary: createdAt ? `${formatVideoHistoryShortTime(createdAt)} 提交` : "",
    };
  }
  if (status === "running") {
    const startAt = startedAt || createdAt;
    return {
      primary: startAt ? `已运行 ${displayDuration(startAt, now)}` : "已运行 --",
      secondary: startAt ? `${formatVideoHistoryShortTime(startAt)} 开始` : "",
    };
  }

  const endAt = finishedAt || updatedAt;
  const startAt = startedAt || createdAt;
  if (status === "success") {
    return {
      primary: displayDuration(startAt, endAt),
      secondary: endAt ? `${formatVideoHistoryShortTime(endAt)} 完成` : "已完成",
    };
  }
  if (status === "failed" || status === "interrupted") {
    const label = status === "interrupted" ? "中断" : "失败";
    const duration = displayDuration(startAt, endAt || now);
    return {
      primary: duration === "--" ? "--" : `运行 ${duration}`,
      secondary: endAt ? `${formatVideoHistoryShortTime(endAt)} ${label}` : label,
    };
  }
  return {
    primary: "--",
    secondary: videoHistoryTimestamp(record) ? formatVideoHistoryShortTime(videoHistoryTimestamp(record)) : "",
  };
}

function videoHistoryRuntimeLabel(record = {}) {
  const status = videoHistoryStatusKey(record);
  const rawStatus = String(record.status || "").toLowerCase();
  const createdAt = Number(record.createdAt || 0);
  const startedAt = Number(record.startedAt || 0);
  const finishedAt = Number(record.finishedAt || 0);
  const updatedAt = Number(record.updatedAt || 0);
  const now = Date.now();
  const waiting = ["queued", "pending", "waiting"].includes(rawStatus);

  if (waiting) {
    return createdAt ? `等待 ${formatVideoHistoryDuration(now - createdAt)} · 提交 ${formatVideoHistoryShortTime(createdAt)}` : "等待中";
  }

  if (status === "running") {
    if (startedAt) return `已运行 ${formatVideoHistoryDuration(now - startedAt)} · 开始 ${formatVideoHistoryShortTime(startedAt)}`;
    if (createdAt) return `等待 ${formatVideoHistoryDuration(now - createdAt)} · 提交 ${formatVideoHistoryShortTime(createdAt)}`;
    return "已运行 --";
  }

  if (status === "success") {
    const endAt = finishedAt || updatedAt;
    const startAt = startedAt || createdAt;
    if (startAt && endAt) return `用时 ${formatVideoHistoryDuration(endAt - startAt)} · 完成 ${formatVideoHistoryShortTime(endAt)}`;
    return endAt ? `完成 ${formatVideoHistoryShortTime(endAt)}` : "已完成";
  }

  if (status === "failed" || status === "interrupted") {
    const endAt = finishedAt || updatedAt || now;
    const startAt = startedAt || createdAt;
    const statusLabel = status === "interrupted" ? "中断" : "失败";
    if (startAt && endAt) return `运行 ${formatVideoHistoryDuration(endAt - startAt)}后${statusLabel}`;
    return statusLabel;
  }

  return formatVideoHistoryTime(videoHistoryTimestamp(record));
}

function localParentPath(value) {
  const text = String(value || "").trim();
  if (!text) return "";
  const separator = text.includes("\\") ? "\\" : "/";
  const parts = text.replaceAll("/", separator).replaceAll("\\", separator).split(separator).filter(Boolean);
  if (parts.length <= 1) return "";
  const prefix = text.match(/^[A-Za-z]:[\\/]/) ? `${parts.shift()}${separator}` : "";
  return `${prefix}${parts.slice(0, -1).join(separator)}`;
}

function finalVideosDirFromOutputDir(outputDir) {
  const value = String(outputDir || "").trim();
  return value ? joinLocalPath(value, "videos") : "";
}

function videoHistoryOpenPaths(record = {}, item = null) {
  const cleanDir = finalVideosDirFromOutputDir(record.outputDir);
  const videoParent = localParentPath(item?.videoPath || "");
  return uniqueStrings([
    cleanDir,
    videoParent,
    item?.folder,
    record.outputDir,
  ].filter(Boolean));
}

function videoHistoryOpenButton(label, paths = []) {
  const candidates = uniqueStrings(paths).filter(Boolean);
  if (!candidates.length) return `<button class="mini-btn" type="button" disabled>打开输出目录</button>`;
  const fallback = candidates.slice(1).join("\n");
  return `<button class="mini-btn" data-video-history-open="${escapeHtml(candidates[0])}" data-video-history-open-fallback="${escapeHtml(fallback)}" type="button">${escapeHtml(label)}</button>`;
}

function compactOutputNotice(value, label = "输出目录") {
  return cleanFailureText(value) ? `${label}已生成` : "";
}

function videoHistoryStatusLabel(status) {
  const value = String(status || "").toLowerCase();
  if (value === "ai_edit_running") return "精剪中";
  if (value === "interrupted") return "已中断";
  if (value === "cancelled" || value === "canceled") return "已取消";
  return statusLabel(status);
}

function videoHistoryStatusClass(status) {
  const value = String(status || "").toLowerCase();
  if (value === "ai_edit_running") return "running";
  if (["interrupted", "cancelled", "canceled"].includes(value)) return "failed";
  return statusClass(status);
}

function renderVideoTaskHistoryToolbar() {
  const history = state.videoTaskHistory;
  const rangeLabel = videoHistoryDateRangeLabel();
  const rangeRecords = dateRangeVisibleVideoHistoryRecords();
  const records = filteredVideoHistoryRecords();
  pruneVideoHistorySelection();
  const selectedCount = (history.selectedIds || []).length;
  const videoCount = rangeRecords.reduce((sum, record) => sum + (record.items.length || (!record.originalItemCount ? Math.max(Number(record.total || 0), 1) : 0)), 0);
  const filterOptions = videoHistoryFilterOptions(rangeRecords);
  const filterSelectOptions = filterOptions.map((option) => `
    <option value="${escapeHtml(option.key)}" ${history.filter === option.key ? "selected" : ""}>${escapeHtml(option.label)} ${option.count}</option>
  `).join("");
  const dateSelectOptions = videoHistoryDateRangeOptions().map((option) => `
    <option value="${escapeHtml(option.key)}" ${history.dateRange === option.key ? "selected" : ""}>${escapeHtml(option.label)}</option>
  `).join("");
  const bulkActions = [
    records.length ? `<button class="mini-btn" data-video-history-select-visible type="button">全选当前</button>` : "",
    selectedCount ? `<button class="mini-btn" data-video-history-clear-selection type="button">取消选择</button>` : "",
    selectedCount ? `<button class="mini-btn danger-btn" data-video-history-delete-selected type="button">批量删除</button>` : "",
  ].filter(Boolean).join("");
  const counts = Object.fromEntries(filterOptions.map((option) => [option.key, option.count]));
  const statusText = history.loading
    ? `正在读取${rangeLabel}的历史视频记录...`
    : history.error
      ? history.error
      : `${rangeLabel}共 ${rangeRecords.length} 个生成批次，约 ${videoCount} 条视频；当前显示 ${records.length} 个${selectedCount ? `，已选择 ${selectedCount} 个` : ""}。`;
  return `
    <div class="result-history-toolbar">
      <div class="result-overview-grid" aria-label="任务概览">
        <div><span>全部任务</span><strong>${counts.all || 0}</strong></div>
        <div class="is-success"><span>已完成</span><strong>${counts.success || 0}</strong></div>
        <div class="is-running"><span>进行中</span><strong>${counts.running || 0}</strong></div>
        <div class="is-failed"><span>失败</span><strong>${counts.failed || 0}</strong></div>
        <div><span>已中断</span><strong>${counts.interrupted || 0}</strong></div>
      </div>
      <div class="result-history-toolbar-controls">
        <label class="result-filter-control">
          <span>状态</span>
          <select data-video-history-filter-select aria-label="筛选任务状态">${filterSelectOptions}</select>
        </label>
        <label class="result-filter-control">
          <span>日期</span>
          <select data-video-history-date-select aria-label="筛选任务日期">${dateSelectOptions}</select>
        </label>
        <label class="result-filter-control result-sort-control">
          <span>排序</span>
          <select data-video-history-sort aria-label="任务排序">
            <option value="latest" ${history.sort !== "oldest" ? "selected" : ""}>最新任务优先</option>
            <option value="oldest" ${history.sort === "oldest" ? "selected" : ""}>最早任务优先</option>
          </select>
        </label>
        <div class="result-history-toolbar-spacer"></div>
        <label class="result-history-search">
          <span class="sr-only">搜索任务</span>
          <input data-video-history-search type="search" value="${escapeHtml(history.search || "")}" placeholder="搜索任务..." autocomplete="off" />
          ${history.search ? `<button data-video-history-clear-search type="button" aria-label="清空搜索">清空</button>` : ""}
        </label>
        <button class="mini-btn result-refresh-btn" data-video-history-refresh type="button">刷新</button>
        <div class="result-history-bulk-actions">${bulkActions}</div>
      </div>
      <div class="result-history-toolbar-summary">
        <p class="${history.error ? "failure-reason" : ""}">${escapeHtml(statusText)}</p>
        ${history.search ? `<span>正在搜索：${escapeHtml(history.search)}</span>` : ""}
      </div>
    </div>`;
}

function renderVideoTaskHistoryResults() {
  const history = state.videoTaskHistory;
  const rangeRecords = dateRangeVisibleVideoHistoryRecords();
  const records = filteredVideoHistoryRecords();
  if (!rangeRecords.length && history.loading) {
    return "";
  }
  if (!rangeRecords.length && history.error) {
    return "";
  }
  if (!records.length) {
    return `<div class="result-task-empty">${videoHistoryDateRangeLabel()}没有符合这个筛选条件的视频。</div>`;
  }
  const latestRecords = records.slice(0, 5);
  const historyRecords = records.slice(5);
  const visibleHistoryRecords = history.historyExpanded ? historyRecords : historyRecords.slice(0, 2);
  const latestRows = latestRecords.map((record, index) => renderVideoHistoryFlatRecord(record, index)).join("");
  const historyRows = visibleHistoryRecords.map((record, index) => renderVideoHistoryFlatRecord(record, index + 5, { compact: state.videoTaskHistory.expanded[record.id] !== true })).join("");
  const historyToggle = historyRecords.length > 2
    ? `<button class="result-history-show-all" data-video-history-show-all type="button">${history.historyExpanded ? "收起历史任务" : `查看全部历史任务（${historyRecords.length}）`}</button>`
    : "";
  return `
    <section class="result-latest-section">
      <div class="result-section-head">
        <div><strong>最新任务</strong><span>优先显示最近的生成项目和视频</span></div>
      </div>
      <div class="result-history-table">
        <div class="result-history-table-head"><span>项目 / 视频</span><span>状态</span><span>用时 / 完成</span><span>操作</span></div>
        ${latestRows}
      </div>
    </section>
    ${historyRecords.length ? `
      <section class="result-archive-section">
        <div class="result-section-head"><div><strong>历史任务</strong><span>更早的任务记录</span></div></div>
        <div class="result-history-table result-history-table-compact">${historyRows}</div>
        ${historyToggle}
      </section>` : ""}`;
}

function videoHistoryRecordCounts(record = {}) {
  const items = Array.isArray(record.items) ? record.items : [];
  if (!items.length) {
    const completed = Number(record.completed || 0);
    const failed = Number(record.failed || 0);
    const total = Number(record.total || 0);
    const status = videoHistoryStatusKey(record);
    const interrupted = status === "interrupted" ? Math.max(total - completed - failed, 1) : 0;
    const running = status === "running" ? Math.max(total - completed - failed, 0) : 0;
    const waiting = Math.max(total - completed - failed - interrupted - running, 0);
    return { completed, failed, interrupted, running, waiting };
  }
  return items.reduce((counts, item) => {
    const status = videoHistoryStatusKey(item);
    if (status === "success") counts.completed += 1;
    else if (status === "failed") counts.failed += 1;
    else if (status === "interrupted") counts.interrupted += 1;
    else if (status === "running") {
      const raw = String(item.status || "").toLowerCase();
      if (["queued", "pending", "waiting"].includes(raw)) counts.waiting += 1;
      else counts.running += 1;
    }
    return counts;
  }, { completed: 0, failed: 0, interrupted: 0, running: 0, waiting: 0 });
}

function videoHistoryRecordSummaryText(total, counts = {}, runtimeLabel = "", message = "") {
  const parts = [
    `${total || 1} 条视频`,
    `已完成 ${counts.completed || 0}`,
  ];
  if (counts.failed) parts.push(`失败 ${counts.failed}`);
  if (counts.interrupted) parts.push(`中断 ${counts.interrupted}`);
  if (counts.running) parts.push(`生成中 ${counts.running}`);
  if (counts.waiting) parts.push(`等待 ${counts.waiting}`);
  if (!counts.failed && !counts.interrupted && !counts.running && !counts.waiting) parts.push("失败 0");
  parts.push(runtimeLabel || "时间 --");
  return `${parts.join("；")}${message}`;
}

function videoHistoryServiceRestarted(record = {}) {
  return /服务已重启|无法继续跟踪|当前进程中没有|404|not found/i.test(cleanFailureText(record.message || record.error || ""));
}

function videoHistoryStateNote(record = {}, counts = {}) {
  if (videoHistoryAiEditIsRunning(record)) return "AI 精剪处理中，原始版仍可正常使用。";
  if (videoHistoryStatusKey(record) === "running") return "任务正在生成中，可以点击“取消生成”请求停止。";
  if (videoHistoryServiceRestarted(record)) {
    return "任务已中断，不能取消；可以先尝试“继续生成”，如果服务已找不到原任务，再重新生成。";
  }
  if (counts.interrupted) return "任务已中断，不能取消；可尝试“继续生成”。";
  if (counts.failed) return "任务有失败项；可尝试“继续生成”。";
  return "";
}

function videoHistoryRetryTarget(record = {}, targetItem = null) {
  const items = Array.isArray(record.items) ? record.items : [];
  const target = targetItem || items.find((item) => ["failed", "interrupted", "running"].includes(videoHistoryStatusKey(item))) || null;
  if (!target) return null;
  const failedStep = (target.steps || []).find((step) => ["failed", "running"].includes(normalizeTaskStepStatus(step.status))) || null;
  return {
    itemIndex: Number(target.index || target.taskIndex || 0),
    stepKey: String(failedStep?.key || "").trim(),
  };
}

function videoHistoryRetryNodeButton(record = {}, actionAttrs = "", targetItem = null) {
  return "";
}

function videoHistoryContinueButton(record = {}, actionAttrs = "", targetItem = null) {
  const retryableStatus = targetItem ? videoHistoryStatusKey(targetItem) : videoHistoryStatusKey(record);
  if (!record.jobId || !["failed", "interrupted", "cancelled", "canceled"].includes(retryableStatus)) return "";
  const label = targetItem ? "只重试本条" : "只重试一条失败任务";
  return `<button class="mini-btn primary-mini-btn" data-video-history-action="continue" ${actionAttrs} type="button">${label}</button>`;
}

function videoHistoryProjectName(record = {}) {
  const submission = videoHistorySubmissionPayload(record);
  return clean(submission?.projectName || record.projectName || "");
}

function videoHistoryRecordTitle(record = {}, index = 0, total = 1) {
  const isBatch = Number(total || 0) > 1;
  const projectName = videoHistoryProjectName(record);
  if (isBatch && projectName) return projectName;
  return record.summary || record.title || record.jobId || `生成记录 ${index + 1}`;
}

function videoHistoryBatchLabel(record = {}, total = 1) {
  if (Number(total || 0) <= 1) return "";
  const videoType = videoHistoryRecordVideoType(record);
  return `${videoType || "视频"}批量任务 · ${total} 条视频`;
}

function videoHistoryTaskReference(value = "") {
  const taskId = String(value || "").trim();
  if (!taskId) return "";
  if (!taskId.includes("_") && taskId.length <= 12) return taskId;
  const tail = taskId.split("_").filter(Boolean).pop() || taskId;
  return tail.length > 6 ? tail.slice(-6) : tail;
}

async function copyVideoTaskId(button) {
  const taskId = String(button?.dataset?.copyVideoTaskId || "").trim();
  if (!taskId) return;
  try {
    await navigator.clipboard.writeText(taskId);
    showActionToast("任务编号已复制", taskId);
  } catch {
    window.prompt("请复制任务编号", taskId);
  }
}

function videoHistoryBatchProgressText(record = {}, total = 1, counts = {}) {
  if (Number(total || 0) <= 1) return "";
  const done = Number(counts.completed || 0);
  const running = Number(counts.running || 0);
  const interrupted = Number(counts.interrupted || 0);
  const failed = Number(counts.failed || 0);
  const waiting = Number(counts.waiting || 0);
  const target = videoHistoryRetryTarget(record);
  if (running && target?.itemIndex) return `当前生成到第 ${target.itemIndex} 个任务；已完成 ${done}/${total}`;
  if (interrupted && target?.itemIndex) return `当前进度：已完成 ${done}/${total}；第 ${target.itemIndex} 条已中断`;
  if (failed && target?.itemIndex) return `当前进度：已完成 ${done}/${total}；第 ${target.itemIndex} 条失败`;
  if (waiting) return `当前进度：已完成 ${done}/${total}；还有 ${waiting} 条等待生成`;
  return `当前进度：已完成 ${done}/${total}`;
}

function videoHistoryQueueStatusText(record = {}, item = {}) {
  const detail = [item?.message, record?.message, record?.currentStep]
    .map((value) => clean(value))
    .filter(Boolean)
    .join(" ");
  if (/排队中|等待空位|并发.*(已满|用完|繁忙)|RunningHub.*并发/i.test(detail)) {
    return "正在排队，等待生成名额";
  }
  return "正在等待前一条视频完成";
}

function videoHistoryProgressStepText(value = "", record = {}, item = {}) {
  const raw = clean(value);
  const normalized = raw.toLowerCase();
  if (!raw || raw === "等待进度同步") return videoHistoryQueueStatusText(record, item);
  if (normalized === "narration_retry") return "正在重新生成配音";
  if (normalized === "narration_reuse") return "正在准备配音";
  if (normalized === "narration_account") return "正在等待配音账号";
  if (/^[a-z0-9]+(?:[_-][a-z0-9]+)+$/i.test(raw)) return "正在处理任务";
  return raw;
}

function videoHistoryItemRuntimeDetail(record = {}, item = {}) {
  const steps = Array.isArray(item?.steps) ? item.steps : [];
  const activeStep = [...steps].reverse().find((step) => String(step?.status || "").trim().toLowerCase() === "running") || null;
  if (!activeStep) return videoHistoryQueueStatusText(record, item);
  const progress = activeStep.progress && typeof activeStep.progress === "object" ? activeStep.progress : {};
  const completed = Math.max(Number(progress.completed || 0), 0);
  const total = Math.max(Number(progress.total || 0), 0);
  if (String(activeStep.key || "") === "audio" && total > 0) {
    return `音频生成中 · 已完成 ${Math.min(completed, total)}/${total} 段`;
  }
  return `当前步骤：${videoHistoryProgressStepText(activeStep.name || activeStep.title || activeStep.key, record, item)}`;
}

function videoHistoryFlatProgressData(record = {}, total = 1, counts = {}) {
  const items = Array.isArray(record.items) ? record.items : [];
  const runningStatuses = new Set(["running", "processing", "in_progress", "active"]);
  const runningItem = items.find((item) => runningStatuses.has(String(item?.status || "").trim().toLowerCase())) || null;
  const completed = Number(counts.completed || 0);
  const currentIndex = Number(runningItem?.index || runningItem?.taskIndex || (runningItem ? items.indexOf(runningItem) + 1 : completed + 1));
  const steps = Array.isArray(runningItem?.steps) ? runningItem.steps : [];
  const activeStep = [...steps].reverse().find((step) => String(step?.status || "").trim().toLowerCase() === "running") || null;
  const rawCurrentStep = String(runningItem?.currentStep || activeStep?.name || activeStep?.title || record.currentStep || "等待进度同步").trim();
  const currentStep = videoHistoryProgressStepText(rawCurrentStep, record, runningItem || {});
  const completedSteps = steps.filter((step) => ["done", "success", "completed"].includes(String(step?.status || "").trim().toLowerCase())).length;
  const hasActiveStep = Boolean(activeStep);
  const currentItemFraction = steps.length
    ? Math.min((completedSteps + (hasActiveStep ? 0.5 : 0)) / steps.length, 0.99)
    : runningItem ? 0.25 : 0;
  const running = Number(counts.running || (runningItem ? 1 : 0));
  const waiting = Number(counts.waiting || 0);
  const waitingForStart = !runningItem && running === 0 && waiting > 0;
  const failed = Number(counts.failed || 0) + Number(counts.interrupted || 0);
  const safeTotal = Math.max(Number(total || 0), 1);
  const percent = Math.max(0, Math.min(Math.round(((completed + currentItemFraction) / safeTotal) * 100), 99));
  const summaryParts = [
    `已完成 ${completed} 条`,
    `${running} 条生成中`,
    `${waiting} 条等待`,
  ];
  if (failed) summaryParts.push(`${failed} 条异常`);
  return {
    currentIndex: Math.max(currentIndex, 1),
    currentStep,
    waitingForStart,
    percent,
    itemPercent: Math.max(0, Math.min(Math.round(currentItemFraction * 100), 99)),
    summary: summaryParts.join(" · "),
  };
}

function videoHistorySidebarProgressSummary(record = {}, total = 1, counts = {}) {
  const progress = videoHistoryFlatProgressData(record, total, counts);
  const running = Number(counts.running || 0);
  const done = Number(counts.completed || 0);
  const failed = Number(counts.failed || 0) + Number(counts.interrupted || 0);
  const pending = Number(counts.waiting || 0);
  return {
    running,
    done,
    failed,
    pending,
    completion: progress.percent,
    state: "active",
    label: "生成中",
    detail: `正在生成第 ${progress.currentIndex}/${Math.max(Number(total || 0), 1)} 条；当前步骤：${progress.currentStep}。`,
  };
}

function renderResultRowMoreMenu(buttons = "") {
  if (!clean(buttons)) return "";
  return `
    <details class="result-row-more">
      <summary>更多</summary>
      <div class="result-row-more-menu">${buttons}</div>
    </details>`;
}

function renderVideoHistoryFlatRecord(record, index, options = {}) {
  const compact = Boolean(options.compact);
  const items = Array.isArray(record.items) ? sortedVideoHistoryItems(record.items) : [];
  const hasMultipleItems = items.length > 1;
  const expanded = !compact && hasMultipleItems && (
    state.videoTaskHistory.expanded[record.id] === true
    || (index === 0 && state.videoTaskHistory.expanded[record.id] !== false)
  );
  const selected = (state.videoTaskHistory.selectedIds || []).includes(record.id);
  const selectionMode = (state.videoTaskHistory.selectedIds || []).length > 0;
  const total = items.length || Math.max(Number(record.total || 0), 1);
  const counts = videoHistoryRecordCounts(record);
  const title = videoHistoryRecordTitle(record, index, total);
  const type = videoHistoryRecordVideoType(record) || "视频任务";
  const displayStatus = videoHistoryDisplayStatus(record);
  const waitingForStart = Number(counts.running || 0) === 0 && Number(counts.waiting || 0) > 0;
  const status = waitingForStart ? "排队中" : videoHistoryStatusLabel(displayStatus);
  const statusClassName = videoHistoryStatusClass(displayStatus);
  const metaParts = [total > 1 ? `${type} · ${total} 条视频` : type];
  if (record.jobId && ["failed", "interrupted"].includes(videoHistoryStatusKey(record))) {
    metaParts.push(`排查编号：${videoHistoryTaskReference(record.jobId)}`);
  }
  const isRunning = statusClassName === "running" || Number(counts.running || 0) > 0;
  const progress = isRunning ? videoHistoryFlatProgressData(record, total, counts) : null;
  const timing = videoHistoryTimingDisplay(record);
  const actionAttrs = `data-video-history-record="${escapeHtml(record.id)}"`;
  const viewSubmissionButton = `<button class="mini-btn" data-video-history-action="view-submission" ${actionAttrs} type="button">查看内容</button>`;
  const regenerateButton = `<button class="mini-btn" data-video-history-action="regenerate" ${actionAttrs} type="button">再次生成</button>`;
  const cancelButton = !videoHistoryAiEditIsRunning(record) && videoHistoryStatusKey(record) === "running" && record.jobId
    ? `<button class="mini-btn danger-btn" data-video-history-action="cancel" ${actionAttrs} type="button">取消生成</button>`
    : "";
  const continueButton = videoHistoryContinueButton(record, actionAttrs);
  const openButton = videoHistoryOpenButton(
    total > 1 ? "打开批次目录" : "打开视频目录",
    videoHistoryOpenPaths(record, total <= 1 ? (items[0] || null) : null),
  );
  const deleteButton = `<button class="mini-btn danger-btn" data-video-history-action="delete" ${actionAttrs} type="button">删除记录</button>`;
  const toggleButton = hasMultipleItems
    ? `<button class="result-row-toggle" data-video-history-toggle="${escapeHtml(record.id)}" type="button" aria-expanded="${expanded ? "true" : "false"}">${expanded ? "收起" : isRunning ? "查看详细进度" : "展开"}</button>`
    : "";
  const publishControls = total <= 1 && items[0] && videoHistoryStatusKey(items[0]) === "success"
    ? renderVideoHistoryPublishControls(record, items[0], 0)
    : "";
  const versionBadges = total <= 1 && items[0] ? renderVideoHistoryVersionBadges(record, items[0]) : "";
  const versionActions = total <= 1 && items[0] ? renderVideoHistoryVersionActions(record, items[0], 0) : "";
  const retryAiEditButton = total <= 1 && items[0] ? renderVideoHistoryRetryAiEditButton(record, items[0], 0) : "";
  const taskIdDetail = record.jobId ? `<div class="result-task-id-detail"><span>任务详情</span><code>${escapeHtml(record.jobId)}</code><button class="mini-btn" data-copy-video-task-id="${escapeHtml(record.jobId)}" type="button">复制编号</button></div>` : "";
  const moreMenu = renderResultRowMoreMenu(`${taskIdDetail}${versionActions}${viewSubmissionButton}${cancelButton}${continueButton}${regenerateButton}${openButton}${deleteButton}`);
  const visibleItems = state.videoTaskHistory.expandedItems[record.id] ? items : items.slice(0, 2);
  const childRows = expanded ? visibleItems.map((item, itemIndex) => renderVideoHistoryFlatItemRow(record, item, itemIndex)).join("") : "";
  const hiddenItemCount = Math.max(items.length - visibleItems.length, 0);
  const itemToggle = expanded && items.length > 2
    ? `<button class="result-history-row result-history-more-row" data-video-history-items-toggle="${escapeHtml(record.id)}" type="button">${state.videoTaskHistory.expandedItems[record.id] ? "收起到前 2 条" : `展开其余 ${hiddenItemCount} 条视频`}</button>`
    : "";
  const progressHtml = progress ? `
    <div class="result-history-project-progress" aria-label="当前任务生成进度">
      <div class="result-history-progress-copy">
        <strong>${escapeHtml(progress.waitingForStart ? progress.currentStep : `正在生成第 ${progress.currentIndex} / ${total} 条`)}</strong>
        <span>${escapeHtml(progress.waitingForStart ? "生成名额可用后会自动开始" : `当前步骤：${progress.currentStep}`)}</span>
        <span>${escapeHtml(progress.summary)}</span>
        <em>${progress.percent}%</em>
      </div>
      <div class="result-history-progress-track"><i style="width: ${progress.percent}%"></i></div>
    </div>` : "";
  return `
    <div class="result-history-record ${expanded ? "is-expanded" : ""}">
      <div class="result-history-row result-history-project-row">
        <div class="result-history-title-cell">
          ${selectionMode ? `<label class="result-history-check"><input aria-label="选择这条视频记录" data-video-history-select="${escapeHtml(record.id)}" type="checkbox" ${selected ? "checked" : ""}></label>` : ""}
          <span class="result-history-folder-mark">项目</span>
          <div><strong>${escapeHtml(title)}</strong><span>${escapeHtml(metaParts.join(" · "))}</span>${versionBadges}</div>
        </div>
        <span class="state-badge ${statusClassName}">${escapeHtml(status)}</span>
        <span class="result-history-time">
          <strong class="result-history-duration">${escapeHtml(timing.primary)}</strong>
          ${timing.secondary ? `<small class="result-history-completed-at">${escapeHtml(timing.secondary)}</small>` : ""}
        </span>
        <div class="result-history-row-actions">${publishControls}${retryAiEditButton}${toggleButton}${moreMenu}</div>
      </div>
      ${progressHtml}
      ${childRows}
      ${itemToggle}
    </div>`;
}

function renderVideoHistoryFlatItemRow(record, item, index) {
  const status = videoHistoryDisplayStatus(item) || record.status || "waiting";
  const statusKey = videoHistoryStatusKey(item);
  const rawStatus = String(item.status || "").trim().toLowerCase();
  const isActivelyRunning = statusKey === "running" && !["queued", "pending", "waiting"].includes(rawStatus);
  const itemId = videoHistoryItemId(record, item, index);
  const actionAttrs = `data-video-history-record="${escapeHtml(record.id)}" data-video-history-item="${escapeHtml(itemId)}"`;
  const viewSubmissionButton = `<button class="mini-btn" data-video-history-action="view-submission" ${actionAttrs} type="button">查看内容</button>`;
  const continueButton = ["failed", "interrupted"].includes(videoHistoryStatusKey(item))
    ? videoHistoryContinueButton(record, actionAttrs, item)
    : "";
  const regenerateButton = `<button class="mini-btn" data-video-history-action="regenerate" ${actionAttrs} type="button">再次生成</button>`;
  const openButton = videoHistoryOpenButton("打开视频", videoHistoryOpenPaths(record, item));
  const deleteButton = `<button class="mini-btn danger-btn" data-video-history-action="delete" ${actionAttrs} type="button">删除记录</button>`;
  const publishControls = statusKey === "success" ? renderVideoHistoryPublishControls(record, item, index) : "";
  const versionBadges = renderVideoHistoryVersionBadges(record, item);
  const versionActions = renderVideoHistoryVersionActions(record, item, index);
  const retryAiEditButton = renderVideoHistoryRetryAiEditButton(record, item, index);
  const moreMenu = renderResultRowMoreMenu(`${versionActions}${viewSubmissionButton}${continueButton}${regenerateButton}${openButton}${deleteButton}`);
  const progress = isActivelyRunning
    ? videoHistoryFlatProgressData({ ...record, currentStep: item.currentStep, items: [item] }, 1, { completed: 0, running: 1, waiting: 0, failed: 0, interrupted: 0 })
    : null;
  const runtimeDetail = isActivelyRunning ? videoHistoryItemRuntimeDetail(record, item) : "";
  const waitingForStart = ["queued", "pending", "waiting"].includes(rawStatus);
  const meta = [
    item.subtitle,
    item.videoPath ? "视频已生成" : runtimeDetail || (progress ? `当前步骤：${progress.currentStep}` : waitingForStart ? videoHistoryQueueStatusText(record, item) : "等待生成结果"),
  ].filter(Boolean).join(" · ");
  const previewUrl = item.videoPath ? publishVideoPreviewUrl(item.videoPath, item.title || record.summary || "") : "";
  const thumb = previewUrl
    ? `<button type="button" class="demo-thumb-btn" data-demo-play-video="${escapeHtml(item.videoPath)}" data-demo-play-title="${escapeHtml(item.title || record.summary || `视频 ${index + 1}`)}" data-demo-play-text="${escapeHtml(item.fullText || item.text || item.subtitle || "")}" aria-label="播放 ${escapeHtml(item.title || `视频 ${index + 1}`)}"><img class="result-history-thumb" src="${escapeHtml(previewUrl)}" alt="${escapeHtml(item.title || `视频 ${index + 1}`)}预览" /><span class="demo-thumb-play">▶</span></button>`
    : `<span class="result-history-item-index">${item.index || index + 1}</span>`;
  return `
    <div class="result-history-row result-history-item-row">
      <div class="result-history-title-cell">
        ${thumb}
        <div>
          <strong>${escapeHtml(item.title || record.summary || `视频 ${index + 1}`)}</strong>
          <span>${escapeHtml(meta)}</span>
          ${versionBadges}
          ${progress ? `<div class="result-history-item-progress" aria-label="当前视频进度"><i style="width: ${progress.itemPercent}%"></i></div>` : ""}
        </div>
      </div>
      <span class="state-badge ${videoHistoryStatusClass(status)}">${escapeHtml(videoHistoryStatusLabel(status))}</span>
      <span class="result-history-time">${escapeHtml(formatVideoHistoryShortTime(videoHistoryItemTimestamp(item)))}</span>
      <div class="result-history-row-actions">${publishControls}${retryAiEditButton}${moreMenu}</div>
    </div>`;
}

function renderVideoHistoryRecord(record, index) {
  const hasMultipleItems = record.items.length > 1;
  const expanded = hasMultipleItems && (
    state.videoTaskHistory.expanded[record.id] === true
    || (index === 0 && state.videoTaskHistory.expanded[record.id] !== false)
  );
  const selected = (state.videoTaskHistory.selectedIds || []).includes(record.id);
  const selectionMode = (state.videoTaskHistory.selectedIds || []).length > 0;
  const displayItems = hasMultipleItems ? sortedVideoHistoryItems(record.items) : record.items;
  const showAllItems = Boolean(state.videoTaskHistory.expandedItems[record.id]);
  const visibleItems = showAllItems ? displayItems : displayItems.slice(0, 2);
  const itemRows = hasMultipleItems ? visibleItems.map((item, itemIndex) => renderVideoHistoryItemRow(record, item, itemIndex)).join("") : "";
  const hiddenItemCount = Math.max(displayItems.length - visibleItems.length, 0);
  const itemsToggleHtml = displayItems.length > 2
    ? `<button class="mini-btn result-items-toggle" data-video-history-items-toggle="${escapeHtml(record.id)}" type="button">${showAllItems ? "收起到前 2 条" : `展开其余 ${hiddenItemCount} 条`}</button>`
    : "";

  const total = record.items.length || Math.max(record.total || 0, 1);
  const counts = videoHistoryRecordCounts(record);
  const completed = counts.completed;
  const failed = counts.failed;
  const outputButton = videoHistoryOpenButton(
    record.items.length <= 1 ? "打开视频目录" : "打开批次目录",
    videoHistoryOpenPaths(record, record.items.length <= 1 ? (record.items[0] || null) : null),
  );
  const actionAttrs = `data-video-history-record="${escapeHtml(record.id)}"`;
  const singleItem = record.items.length <= 1 ? (record.items[0] || null) : null;
  const publishControls = singleItem ? renderVideoHistoryPublishControls(record, singleItem, 0) : "";
  const viewSubmissionButton = `<button class="mini-btn" data-video-history-action="view-submission" ${actionAttrs} type="button">查看提交内容</button>`;
  const regenerateButton = `<button class="mini-btn primary-mini-btn" data-video-history-action="regenerate" ${actionAttrs} type="button">再次生成</button>`;
  const cancelButton = !videoHistoryAiEditIsRunning(record) && videoHistoryStatusKey(record) === "running" && record.jobId
    ? `<button class="mini-btn danger-btn" data-video-history-action="cancel" ${actionAttrs} type="button">取消生成</button>`
    : "";
  const continueButton = videoHistoryContinueButton(record, actionAttrs);
  const deleteButton = `<button class="mini-btn danger-btn" data-video-history-action="delete" ${actionAttrs} type="button">删除记录</button>`;
  const toggleButton = hasMultipleItems
    ? `<button class="mini-btn" data-video-history-toggle="${escapeHtml(record.id)}" type="button" aria-expanded="${expanded ? "true" : "false"}">${expanded ? "收起视频" : "展开视频"}</button>`
    : "";
  const runtimeLabel = videoHistoryRuntimeLabel(record);
  const title = videoHistoryRecordTitle(record, index, total);
  const batchLabel = videoHistoryBatchLabel(record, total);
  const message = record.message ? `；${record.message}` : "";
  const batchProgressText = videoHistoryBatchProgressText(record, total, counts);
  const progressHtml = hasMultipleItems ? "" : renderVideoHistoryProgress(record);
  const summaryText = videoHistoryRecordSummaryText(total, counts, runtimeLabel, message);
  const stateNote = videoHistoryStateNote(record, counts);
  return `
    <article class="result-project-card ${hasMultipleItems && !expanded ? "is-collapsed" : ""}">
      <div class="result-project-head">
        <div class="result-history-status-cell">
          ${selectionMode ? `<label class="result-history-check" title="勾选后可以批量从页面删除">
            <input aria-label="选择这条视频记录" data-video-history-select="${escapeHtml(record.id)}" type="checkbox" ${selected ? "checked" : ""}>
          </label>` : ""}
          <span class="state-badge ${videoHistoryStatusClass(videoHistoryDisplayStatus(record))}">${escapeHtml(videoHistoryStatusLabel(videoHistoryDisplayStatus(record)))}</span>
        </div>
        <div class="result-project-title">
          <strong>${escapeHtml(title)}</strong>
          ${batchLabel ? `<p>${escapeHtml(batchLabel)}</p>` : ""}
          ${batchProgressText ? `<p>${escapeHtml(batchProgressText)}</p>` : ""}
          <p>${escapeHtml(summaryText)}</p>
          ${record.outputDir ? `<p>${escapeHtml(compactOutputNotice(record.outputDir))}</p>` : ""}
          ${stateNote ? `<p class="failure-reason">${escapeHtml(stateNote)}</p>` : ""}
          ${progressHtml}
          ${publishControls}
        </div>
        <div class="result-actions">
          ${toggleButton}
          ${viewSubmissionButton}
          ${cancelButton}
          ${continueButton}
          ${regenerateButton}
          ${outputButton}
          ${deleteButton}
        </div>
      </div>
      ${hasMultipleItems ? `<div class="result-task-list">${itemRows}${itemsToggleHtml}</div>` : ""}
    </article>`;
}

function renderVideoHistoryItemRow(record, item, index) {
  const status = item.status || record.status || "waiting";
  const detailParts = [];
  if (item.subtitle) detailParts.push(`副标题：${item.subtitle}`);
  if (item.videoPath) detailParts.push("视频已生成");
  if (!item.videoPath && item.folder) detailParts.push(compactOutputNotice(item.folder));
  const reason = cleanFailureText(item.error || item.message);
  if (videoHistoryStatusClass(status) === "failed" && reason) detailParts.push(normalizeFailureReasonLabel(reason));
  const progressHtml = renderVideoHistoryProgress({
    ...item,
    taskType: record.taskType,
    workflowOrigin: record.workflowOrigin,
  });
  const openPaths = videoHistoryOpenPaths(record, item);
  const itemId = videoHistoryItemId(record, item, index);
  const itemActionAttrs = `data-video-history-record="${escapeHtml(record.id)}" data-video-history-item="${escapeHtml(itemId)}"`;
  const viewSubmissionButton = `<button class="mini-btn" data-video-history-action="view-submission" ${itemActionAttrs} type="button">查看提交内容</button>`;
  const continueButton = ["failed", "interrupted"].includes(videoHistoryStatusKey(item))
    ? videoHistoryContinueButton(record, itemActionAttrs, item)
    : "";
  const regenerateButton = `<button class="mini-btn primary-mini-btn" data-video-history-action="regenerate" ${itemActionAttrs} type="button">再次生成</button>`;
  const publishControls = renderVideoHistoryPublishControls(record, item, index);
  const openButton = videoHistoryOpenButton("打开视频目录", openPaths);
  const deleteButton = `<button class="mini-btn danger-btn" data-video-history-action="delete" ${itemActionAttrs} type="button">删除记录</button>`;
  return `
    <div class="result-task-row">
      <span class="result-task-index">${item.index || index + 1}</span>
      <span class="state-badge ${videoHistoryStatusClass(status)}">${escapeHtml(videoHistoryStatusLabel(status))}</span>
      <div class="result-task-main">
        <strong>${escapeHtml(item.title || record.summary || `视频 ${index + 1}`)}</strong>
        ${detailParts.length ? `<p>${escapeHtml(detailParts.join("；"))}</p>` : ""}
        ${progressHtml}
        ${publishControls}
      </div>
      <div class="result-actions">${viewSubmissionButton}${continueButton}${regenerateButton}${openButton}${deleteButton}</div>
    </div>`;
}

function videoHistoryProgressText(entry = {}) {
  const statusClass = videoHistoryProgressStatusClass(entry);
  const currentStep = cleanFailureText(entry.currentStep || "");
  if (currentStep) return `当前步骤：${humanTaskStepStatusText({ name: currentStep, status: entry.status || "running" })}`;
  const message = cleanFailureText(entry.error || entry.message || "");
  if (message) {
    if (statusClass === "failed") return normalizeFailureReasonLabel(message);
    return `当前状态：${message}`;
  }
  if (statusClass === "running") return "当前状态：生成中，正在等待任务进度同步。";
  if (statusClass === "waiting") return "当前状态：等待生成。";
  return "";
}

function renderVideoHistoryProgress(entry = {}) {
  const progressEntry = videoHistoryProgressEntry(entry);
  const steps = videoHistoryProgressSteps(progressEntry);
  const recentSteps = videoHistoryRecentSteps(progressEntry);
  if (steps.length || recentSteps.length) {
    return renderTaskStepProgress({ status: progressEntry.status, steps, recentSteps }, { includeStepMessage: true });
  }
  const text = videoHistoryProgressText(progressEntry);
  if (!text) return "";
  const badgeClass = videoHistoryProgressStatusClass(progressEntry);
  return `
    <div class="history-progress-panel is-${escapeHtml(badgeClass)}">
      <span>${escapeHtml(text)}</span>
    </div>`;
}

function videoHistoryPublishScriptId(record, item = null, index = 0) {
  return `history_${videoHistoryItemId(record, item || {}, index)}`;
}

function videoHistoryVersionData(item = {}) {
  const hasStructuredVersions = Boolean(item?.originalVideoPath || item?.aiEditedVideoPath);
  const legacy = String(item?.videoPath || item?.preferredVideoPath || "").trim();
  const original = String(item?.originalVideoPath || (!hasStructuredVersions ? legacy : "")).trim();
  const edited = String(item?.aiEditedVideoPath || "").trim();
  const editStatus = String(item?.aiEditStatus || (edited ? "completed" : "disabled")).trim().toLowerCase();
  const storedVariant = String(item?.preferredVideoVariant || "").trim();
  let preferredVariant = "original";
  let preferredPath = original || legacy;
  if (storedVariant === "original" && original) {
    preferredVariant = "original";
    preferredPath = original;
  } else if (storedVariant === "aiEdited" && editStatus === "completed" && edited) {
    preferredVariant = "aiEdited";
    preferredPath = edited;
  } else if (editStatus === "completed" && edited) {
    preferredVariant = "aiEdited";
    preferredPath = edited;
  }
  return { original, edited, preferredVariant, preferredPath, editStatus };
}

function videoHistorySupportsAiEditVersions(record = {}, item = {}) {
  if (videoHistoryRecordVideoType(record) !== "口播视频") return false;
  const status = String(item?.aiEditStatus || "").trim().toLowerCase();
  if (["queued", "running", "retrying", "completed", "failed", "cancelled"].includes(status)) return true;
  if (String(item?.aiEditedVideoPath || "").trim()) return true;
  return item?.aiEditSettings?.enabled === true;
}

function videoHistoryPublishVariantLabel(record = {}, item = {}) {
  if (!videoHistorySupportsAiEditVersions(record, item)) return "视频";
  return videoHistoryVersionData(item).preferredVariant === "aiEdited" ? "AI 精剪版" : "原始版";
}

function renderVideoHistoryVersionBadges(record = {}, item = {}) {
  if (!videoHistorySupportsAiEditVersions(record, item)) return "";
  const version = videoHistoryVersionData(item);
  if (version.editStatus === "completed" && version.edited) {
    const original = version.preferredVariant === "original" ? "原始版 ✓ · 当前" : "原始版 ✓";
    const edited = version.preferredVariant === "aiEdited" ? "AI 精剪版 ✓ · 当前" : "AI 精剪版 ✓";
    return `<div class="result-version-badges"><span class="${version.preferredVariant === "original" ? "is-current" : ""}">${original}</span><span class="${version.preferredVariant === "aiEdited" ? "is-current" : ""}">${edited}</span></div>`;
  }
  if (version.editStatus === "failed") {
    return '<div class="result-version-badges"><span class="is-current">原始版 · 当前</span><span class="is-failed">精剪失败</span></div>';
  }
  if (["queued", "running", "retrying", "processing"].includes(version.editStatus) && version.original) {
    return '<div class="result-version-badges"><span class="is-current">原始版 · 当前</span><span>精剪中</span></div>';
  }
  if (version.original) return '<div class="result-version-badges"><span class="is-current">原始版 · 当前</span></div>';
  return "";
}

function renderVideoHistoryVersionActions(record, item = {}, index = 0) {
  const version = videoHistoryVersionData(item);
  if (!version.original && !version.edited) return "";
  if (!videoHistorySupportsAiEditVersions(record, item)) {
    return videoHistoryOpenButton("打开视频", [version.preferredPath || version.original || version.edited]);
  }
  const viewLabel = version.original && version.edited ? '<span class="result-version-menu-label">查看两个版本</span>' : "";
  const originalButton = version.original ? videoHistoryOpenButton("打开原始版", [version.original]) : "";
  const editedButton = version.edited ? videoHistoryOpenButton("打开精剪版", [version.edited]) : "";
  const itemId = videoHistoryItemId(record, item, index);
  const selectAttrs = `data-video-history-action="select-publish-variant" data-video-history-record="${escapeHtml(record.id)}" data-video-history-item="${escapeHtml(itemId)}" data-video-history-index="${index}"`;
  const selectOriginal = version.original && version.preferredVariant !== "original"
    ? `<button class="mini-btn" ${selectAttrs} data-video-history-variant="original" type="button">设为发布版本：原始版</button>`
    : "";
  const selectEdited = version.edited && version.editStatus === "completed" && version.preferredVariant !== "aiEdited"
    ? `<button class="mini-btn" ${selectAttrs} data-video-history-variant="aiEdited" type="button">设为发布版本：AI 精剪版</button>`
    : "";
  return `${viewLabel}${originalButton}${editedButton}${selectOriginal}${selectEdited}`;
}

function renderVideoHistoryRetryAiEditButton(record, item = {}, index = 0) {
  if (!videoHistorySupportsAiEditVersions(record, item)) return "";
  const version = videoHistoryVersionData(item);
  if (version.editStatus !== "failed" || !version.original || !record?.jobId) return "";
  const itemId = videoHistoryItemId(record, item, index);
  return `<button class="mini-btn result-ai-edit-retry" data-video-history-action="retry-ai-edit" data-video-history-record="${escapeHtml(record.id)}" data-video-history-item="${escapeHtml(itemId)}" data-video-history-index="${index}" type="button">重新精剪</button>`;
}

function videoHistoryPublishPath(record = {}, item = null) {
  const itemPath = videoHistoryVersionData(item || {}).preferredPath;
  if (itemPath) return itemPath;
  const output = String(record.outputDir || "").trim();
  return localPublishPathHasVideoExtension(output) ? output : "";
}

function renderVideoHistoryPublishControls(record, item = null, index = 0) {
  const videoPath = videoHistoryPublishPath(record, item);
  const scriptId = videoHistoryPublishScriptId(record, item, index);
  const itemId = item ? videoHistoryItemId(record, item, index) : "";
  const actionAttrs = [
    `data-video-history-record="${escapeHtml(record.id)}"`,
    itemId ? `data-video-history-item="${escapeHtml(itemId)}"` : "",
    `data-video-history-index="${index}"`,
  ].filter(Boolean).join(" ");
  if (!videoPath) {
    return '<button class="mini-btn history-publish-unavailable" type="button" disabled title="这条历史记录没有读取到视频文件路径">暂无可发布视频</button>';
  }
  const selectedCount = scriptPublishTargets(scriptId).length;
  const variantLabel = videoHistoryPublishVariantLabel(record, item || {});
  const versionSummary = videoHistorySupportsAiEditVersions(record, item || {})
    ? `<span class="history-publish-version">当前发布版本：${escapeHtml(variantLabel)}</span>`
    : "";
  const publishFooter = `
    <div class="script-publish-targets-footer" data-script-publish-footer="${escapeHtml(scriptId)}">
      <div>
        <strong class="script-publish-targets-count">已选 ${selectedCount} 个账号</strong>
        <span>下一步：去发布（进入设置后不会立即发布）</span>
      </div>
      <button class="mini-btn primary-mini-btn" data-video-history-action="publish" ${actionAttrs} type="button" ${selectedCount ? "" : "disabled"}>下一步：发布${escapeHtml(variantLabel)}</button>
    </div>`;
  const controls = renderScriptPublishPlatformControls({ id: scriptId }, { footerHtml: publishFooter });
  return `
    <div class="history-publish-controls">
      ${versionSummary}
      ${controls}
    </div>`;
}

function toggleVideoHistoryRecord(recordId, button = null) {
  if (!recordId) return;
  const currentlyExpanded = button
    ? button.getAttribute("aria-expanded") === "true"
    : state.videoTaskHistory.expanded[recordId] === true;
  state.videoTaskHistory.expanded[recordId] = !currentlyExpanded;
  renderResults();
}

function toggleVideoHistoryRecordItems(recordId) {
  if (!recordId) return;
  state.videoTaskHistory.expandedItems[recordId] = !state.videoTaskHistory.expandedItems[recordId];
  renderResults();
}

function setVideoHistoryFilter(filter) {

  const allowed = new Set(["all", "success", "running", "interrupted", "failed", "anomaly"]);
  state.videoTaskHistory.filter = allowed.has(filter) ? filter : "all";
  if (state.videoTaskHistory.filter === "anomaly") state.videoTaskHistory.search = "";
  pruneVideoHistorySelection();
  renderResults();
}

function setVideoHistoryDateRange(range) {
  const nextRange = videoHistoryDateRangeValue(range);
  if (state.videoTaskHistory.dateRange === nextRange) return;
  state.videoTaskHistory.dateRange = nextRange;
  state.videoTaskHistory.selectedIds = [];
  persistVideoTaskHistoryDateRange();
  loadVideoTaskHistory();
}

function setVideoHistorySort(sort) {
  state.videoTaskHistory.sort = sort === "oldest" ? "oldest" : "latest";
  renderResults();
}

function renderResultsPreservingSearchFocus(cursorPosition = null) {
  renderResults();
  const input = document.querySelector("[data-video-history-search]");
  if (!input) return;
  input.focus();
  const cursor = Number.isFinite(cursorPosition) ? cursorPosition : input.value.length;
  input.setSelectionRange(cursor, cursor);
}

function locateLatestResultCard() {
  const target = document.querySelector("#resultBoard .result-project-card, #resultBoard .result-item");
  if (!target) {
    logEvent("暂时没有任务结果", "生成视频后可以在这里定位最新任务。", { toastDetail: "还没有任务结果。" });
    return;
  }
  target.scrollIntoView({ behavior: "smooth", block: "start" });
  target.classList.add("is-located");
  window.setTimeout(() => target.classList.remove("is-located"), 1600);
}

function setVideoHistorySelection(recordId, selected) {
  const id = String(recordId || "").trim();
  if (!id) return;
  const current = new Set(state.videoTaskHistory.selectedIds || []);
  if (selected) {
    current.add(id);
  } else {
    current.delete(id);
  }
  state.videoTaskHistory.selectedIds = Array.from(current);
  renderResults();
}

function selectVisibleVideoHistoryRecords() {
  state.videoTaskHistory.selectedIds = filteredVideoHistoryRecords().map((record) => record.id);
  renderResults();
}

function clearVideoHistorySelection() {
  state.videoTaskHistory.selectedIds = [];
  renderResults();
}

function hideSelectedVideoHistoryRecords() {
  pruneVideoHistorySelection();
  const selected = uniqueStrings(state.videoTaskHistory.selectedIds || []);
  if (!selected.length) return;
  const confirmed = window.confirm(`确认从任务结果里删除 ${selected.length} 条记录吗？\n这只会隐藏页面记录，不会删除硬盘里的视频文件。`);
  if (!confirmed) return;
  selected.forEach((recordId) => rememberDeletedVideoHistoryRecord(findVideoHistoryRecord(recordId)));
  state.videoTaskHistory.hiddenIds = uniqueStrings([...(state.videoTaskHistory.hiddenIds || []), ...selected]);
  state.videoTaskHistory.selectedIds = [];
  persistVideoTaskHistoryHidden();
  logEvent("已批量删除任务结果记录", `已从页面隐藏 ${selected.length} 条记录；本地视频文件没有删除。`);
  renderResults();
}

async function handleVideoHistoryAction(action, button) {
  const recordId = String(button?.dataset?.videoHistoryRecord || "").trim();
  const itemId = String(button?.dataset?.videoHistoryItem || "").trim();
  if (!recordId) return;
  if (action === "publish") {
    await openVideoHistoryPublishSetup(recordId, itemId, Number(button?.dataset?.videoHistoryIndex || 0));
    return;
  }
  if (action === "view-submission") {
    await restoreVideoHistorySubmission(recordId, itemId);
    return;
  }
  if (action === "regenerate") {
    await regenerateVideoHistorySubmission(recordId, itemId);
    return;
  }
  if (action === "cancel") {
    await cancelVideoHistoryRecord(recordId);
    return;
  }
  if (action === "continue") {
    await continueVideoHistoryGeneration(recordId, itemId);
    return;
  }
  if (action === "retry-node") {
    await retryVideoHistoryNode(recordId, itemId);
    return;
  }
  if (action === "retry-ai-edit") {
    await retryVideoHistoryAiEdit(recordId, itemId, button);
    return;
  }
  if (action === "select-publish-variant") {
    await selectVideoHistoryPublishVariant(
      recordId,
      itemId,
      String(button?.dataset?.videoHistoryVariant || ""),
      button,
    );
    return;
  }
  if (action === "delete") {
    hideVideoHistoryRecord(recordId, itemId);
  }
}

async function retryVideoHistoryAiEdit(recordId, itemId = "", button = null) {
  const record = findVideoHistoryRecord(recordId);
  const item = itemId ? findVideoHistoryItem(record, itemId) : (record?.items?.[0] || null);
  if (!record?.jobId || !item) {
    window.alert("没有找到可重新精剪的任务，请刷新任务结果后再试。");
    return false;
  }
  const itemIndex = Number(item.index || item.taskIndex || 0);
  if (!Number.isFinite(itemIndex) || itemIndex < 1) {
    window.alert("没有找到这条视频在任务中的序号，暂时无法重新精剪。");
    return false;
  }
  const oldText = button?.textContent || "重新精剪";
  if (button) {
    button.disabled = true;
    button.textContent = "正在重新精剪...";
  }
  try {
    const response = await fetch(`/api/video/jobs/${encodeURIComponent(record.jobId)}/retry-ai-edit`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ itemIndex }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || data.ok === false) throw new Error(data.error || `HTTP ${response.status}`);
    item.aiEditStatus = "queued";
    item.aiEditAttempts = 0;
    item.aiEditError = "";
    record.updatedAt = Date.now();
    if (state.videoTaskHistory.dateRange === "today") {
      state.videoTaskHistory.dateRange = "recent";
      persistVideoTaskHistoryDateRange();
    }
    state.videoTaskHistory.filter = "all";
    state.videoTaskHistory.sort = "latest";
    if (button) button.textContent = "正在精剪…";
    logEvent("已重新提交 AI 精剪", item.title || record.summary || record.jobId);
    renderResults();
    await loadVideoTaskHistory({ silent: true });
    renderResults();
    return true;
  } catch (error) {
    if (button) {
      button.disabled = false;
      button.textContent = oldText;
    }
    logEvent("重新精剪失败", friendlyAiEditRetryError(error));
    return false;
  }
}

function friendlyAiEditRetryError(error) {
  const message = String(error?.message || error || "").trim();
  if (/job not found/i.test(message)) return "历史任务已经失效，无法恢复原始视频。请刷新任务结果后再试。";
  if (/stored original video|required|原始视频.*不存在|原始视频.*已不存在/i.test(message)) return "原始视频文件已不存在，无法重新精剪。";
  if (/transcription|语音转写|HTTP\s*500/i.test(message)) return "语音转写服务暂时不可用，原始视频仍可正常使用。";
  if (/接口尚未配置|missing.*api|api.*missing/i.test(message)) return "AI 精剪接口尚未配置，请先到配置中心检查。";
  return "AI 精剪暂时无法启动，请稍后重试。";
}

async function selectVideoHistoryPublishVariant(recordId, itemId, variant, button = null) {
  const record = findVideoHistoryRecord(recordId);
  const item = itemId ? findVideoHistoryItem(record, itemId) : null;
  if (!record?.jobId || !item || !["original", "aiEdited"].includes(variant)) {
    window.alert("没有找到可切换的发布版本，请刷新任务结果后再试。");
    return false;
  }
  const itemIndex = Number(item.index || item.taskIndex || 0);
  if (!Number.isFinite(itemIndex) || itemIndex < 1) {
    window.alert("没有找到这条视频在任务中的序号，暂时无法切换发布版本。");
    return false;
  }
  const oldText = button?.textContent || "设为发布版本";
  if (button) {
    button.disabled = true;
    button.textContent = "正在切换...";
  }
  try {
    const response = await fetch(`/api/video/jobs/${encodeURIComponent(record.jobId)}/publish-variant`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ itemIndex, variant }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || data.ok === false) throw new Error(data.error || `HTTP ${response.status}`);
    if (button) button.textContent = "已切换发布版本";
    logEvent("已切换发布版本", `${item.title || record.summary || record.jobId} · ${variant === "aiEdited" ? "AI 精剪版" : "原始版"}`);
    await loadVideoTaskHistory({ silent: true });
    renderResults();
    return true;
  } catch (error) {
    if (button) {
      button.disabled = false;
      button.textContent = oldText;
    }
    window.alert(`切换发布版本失败：${error.message || "本地视频服务没有返回成功。"}`);
    return false;
  }
}

async function cancelVideoHistoryRecord(recordId) {
  const record = findVideoHistoryRecord(recordId);
  if (!record?.jobId) {
    window.alert("没有找到可取消的视频任务，请刷新记录后再试。");
    return;
  }
  const confirmed = window.confirm(`确认取消这个视频生成任务吗？\n${record.summary || record.title || record.jobId}`);
  if (!confirmed) return;
  try {
    const kind = clientVideoKind(videoHistoryRecordVideoType(record));
    const response = await fetch(`/api/video/jobs/${encodeURIComponent(kind)}/${encodeURIComponent(record.jobId)}/cancel`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || `HTTP ${response.status}`);
    record.status = data.status || "cancelled";
    record.message = data.message || "已请求取消生成。";
    logEvent("历史视频任务已取消", record.summary || record.title || record.jobId);
    await loadVideoTaskHistory({ silent: true });
    await loadProjectQueue();
    renderResults();
  } catch (error) {
    window.alert(`取消生成失败：${error.message || "本地视频引擎没有返回成功。"}`);
  }
}

async function retryVideoHistoryNode(recordId, itemId = "") {
  const record = await findDetailedVideoHistoryRecord(recordId);
  if (!record?.jobId) {
    window.alert("没有找到可重试的视频任务，请刷新记录后再试。");
    return;
  }
  const item = itemId ? findVideoHistoryItem(record, itemId) : null;
  const target = videoHistoryRetryTarget(record, item);
  if (!target?.itemIndex) {
    window.alert("没有找到失败节点，暂时只能重新生成。");
    return;
  }
  const confirmed = window.confirm(`确认从第 ${target.itemIndex} 条失败节点继续重试吗？`);
  if (!confirmed) return;
  try {
    const kind = clientVideoKind(videoHistoryRecordVideoType(record));
    const payload = { itemIndex: target.itemIndex };
    if (target.stepKey) payload.stepKey = target.stepKey;
    const response = await fetch(`/api/video/jobs/${encodeURIComponent(kind)}/${encodeURIComponent(record.jobId)}/retry`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || `HTTP ${response.status}`);
    logEvent("历史视频节点已重试", `任务：${record.summary || record.title || record.jobId}；第 ${target.itemIndex} 条`);
    await loadVideoTaskHistory({ silent: true });
  } catch (error) {
    window.alert(`重试节点失败：${error.message || "本地视频引擎没有返回成功。"}\n如果提示 404，说明服务重启后原任务已经找不到，只能重新生成。`);
  }
}

async function continueVideoHistoryGeneration(recordId, itemId = "") {
  const record = await findDetailedVideoHistoryRecord(recordId);
  if (!record?.jobId) {
    window.alert("没有找到可继续的视频任务。");
    return;
  }
  const item = itemId ? findVideoHistoryItem(record, itemId) : null;
  const targetStatus = item ? videoHistoryStatusKey(item) : videoHistoryStatusKey(record);
  if (!["failed", "interrupted", "cancelled", "canceled"].includes(targetStatus)) {
    window.alert("当前任务不需要继续生成。");
    return;
  }
  const target = videoHistoryRetryTarget(record, item);
  if (!target?.itemIndex) {
    window.alert("没有找到失败节点，暂时不能只重试这一条。");
    return;
  }
  try {
    const kind = clientVideoKind(videoHistoryRecordVideoType(record));
    const payload = { itemIndex: target.itemIndex };
    if (target.stepKey) payload.stepKey = target.stepKey;
    const response = await fetch(`/api/video/jobs/${encodeURIComponent(kind)}/${encodeURIComponent(record.jobId)}/retry`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || `HTTP ${response.status}`);
    logEvent("本条失败任务已重试", `任务：${record.summary || record.title || record.jobId}；第 ${target.itemIndex} 条`);
    await loadVideoTaskHistory({ silent: true });
    startDruckerPolling();
    renderResults();
  } catch (error) {
    logEvent("继续生成失败", `${record.summary || record.title || record.jobId}；${error.message || "本地视频引擎没有返回成功。"}`);
    window.alert(`继续生成失败：${error.message || "请检查本地视频引擎。"}`);
  }
}

function videoHistoryPublishTargetItem(record, itemId = "", itemIndex = 0) {
  if (!record) return null;
  if (itemId) return findVideoHistoryItem(record, itemId);
  if (record.items.length <= 1) return record.items[0] || null;
  return record.items[Number.isFinite(itemIndex) ? itemIndex : 0] || null;
}

function buildVideoHistoryPublishPayload(record, item = null, itemIndex = 0) {
  const scriptId = videoHistoryPublishScriptId(record, item, itemIndex);
  const videoPath = videoHistoryPublishPath(record, item);
  const fallback = {
    title: videoHistoryItemTitle(record, item, itemIndex),
    content: videoHistoryItemContent(record, item) || videoHistoryItemTitle(record, item, itemIndex),
    videoPath,
  };
  const currentMeta = currentPublishMetaFromForm(fallback);
  const publishMeta = normalizePublishMeta({
    visibility: currentMeta.visibility,
    allowSave: currentMeta.allowSave,
    originalDeclaration: currentMeta.originalDeclaration,
    coverRatio: currentMeta.coverRatio,
    coverPrompt: currentMeta.coverPrompt,
    title: fallback.title,
    description: fallback.content,
  }, fallback);
  const targets = normalizePublishTargets(scriptPublishTargets(scriptId));
  const platforms = publishPlatformsFromTargets(targets);
  return {
    scriptId,
    targets,
    platforms,
    mode: publishModeValue(),
    scheduledAt: String($("publishTimeInput")?.value || "").trim(),
    videoPath,
    title: fallback.title,
    content: fallback.content,
    publishMeta,
    source: {
      scriptId,
      videoType: videoHistoryRecordVideoType(record),
      projectName: record.summary || record.title || record.jobId || "历史视频记录",
      sourceType: "video_history",
      recordId: record.id,
      itemId: item ? videoHistoryItemId(record, item, itemIndex) : "",
      jobId: record.jobId,
      videoVariant: videoHistoryPublishVariantLabel(record, item || {}),
    },
    dryRun: false,
  };
}

function addVideoHistoryPublishQueueItem(recordId, itemId = "", itemIndex = 0) {
  const record = findVideoHistoryRecord(recordId);
  if (!record) {
    setPublishStatus("没有找到这条历史记录，请刷新记录后再试。", true);
    return;
  }
  const item = videoHistoryPublishTargetItem(record, itemId, itemIndex);
  const payload = buildVideoHistoryPublishPayload(record, item, itemIndex);
  const added = addPublishPayloadToQueue(payload, { existsMessage: "这条历史视频已经在发布队列中。" });
  if (added) {
    logEvent("历史视频已加入发布队列", `视频：${payload.videoPath}；账号：${selectedPublishTargetLabels(payload.targets)}`);
  }
}

async function openVideoHistoryPublishSetup(recordId, itemId = "", itemIndex = 0) {
  const record = findVideoHistoryRecord(recordId);
  if (!record) {
    setPublishStatus("没有找到这条历史记录，请刷新记录后再试。", true);
    return false;
  }
  setPublishStatus("正在读取历史视频文案...");
  setPublishMetaStatus("正在读取历史视频文案...");
  const detailedRecord = await findDetailedVideoHistoryRecord(recordId);
  const sourceRecord = detailedRecord || record;
  const item = videoHistoryPublishTargetItem(sourceRecord, itemId, itemIndex);
  const payload = buildVideoHistoryPublishPayload(sourceRecord, item, itemIndex);
  const fallback = {
    title: payload.title,
    content: payload.content,
    videoPath: payload.videoPath,
  };
  payload.publishMeta = normalizePublishMeta({
    visibility: $("publishVisibilitySelect")?.value || "public",
    allowSave: $("publishAllowSaveSelect")?.value === "1",
    originalDeclaration: $("publishOriginalDeclarationSelect")?.value || "ai_generated",
    coverRatio: "3:4",
  }, fallback);
  return openPublishSetupForPayload(payload, { label: `已选择历史视频 · ${payload.source.videoVariant}` });
}

async function loadVideoHistoryRecordDetail(recordId) {
  const id = String(recordId || "").trim();
  if (!id) return null;
  const response = await fetch(`/api/video/task-records/${encodeURIComponent(id)}`, { cache: "no-store" });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `HTTP ${response.status}`);
  const normalized = normalizeVideoTaskHistory([data])[0] || null;
  if (!normalized) return null;
  state.videoTaskHistory.items = (state.videoTaskHistory.items || []).map((record) => (
    record.id === id ? normalized : record
  ));
  return normalized;
}

async function findDetailedVideoHistoryRecord(recordId) {
  const current = findVideoHistoryRecord(recordId);
  if (current?.submission || current?.snapshot?.submission || current?.snapshot?.config?.submission) return current;
  try {
    return await loadVideoHistoryRecordDetail(recordId);
  } catch (error) {
    logEvent("读取历史提交详情失败", error.message || "请刷新记录后再试。");
    return current;
  }
}

function findVideoHistoryRecord(recordId) {
  const id = String(recordId || "").trim();
  return (state.videoTaskHistory.items || []).find((record) => record.id === id) || null;
}

function findVideoHistoryItem(record, itemId) {
  const id = String(itemId || "").trim();
  if (!id || !record) return null;
  return (record.items || []).find((item, index) => videoHistoryItemId(record, item, index) === id) || null;
}

function videoHistoryRecordVideoType(record = {}) {
  return videoTypeFromRecordKind(normalizeRecordVideoKind(record.taskType || record.snapshot?.taskType || ""));
}

function videoHistoryProjectSettings(record = {}, videoType = "口播视频") {
  const settings = cloneVideoSettings(defaultVideoSettings);
  const key = settingsKeyForVideoType(videoType);
  const snapshot = record.snapshot && typeof record.snapshot === "object" ? record.snapshot : {};
  const config = snapshot.config && typeof snapshot.config === "object" ? snapshot.config : {};
  if (Object.keys(config).length) {
    settings[key] = {
      ...(settings[key] || {}),
      ...config,
    };
  }
  return sanitizeVideoSettings(settings);
}

function videoHistoryProjectSettingsFromSubmission(submission = {}, videoType = "口播视频") {
  const settings = cloneVideoSettings(defaultVideoSettings);
  const key = settingsKeyForVideoType(videoType);
  const rawSettings = submission.videoSettings && typeof submission.videoSettings === "object" ? submission.videoSettings : {};
  const hasGroupedSettings = ["spoken", "ppt", "drucker"].some((group) => rawSettings[group] && typeof rawSettings[group] === "object");
  if (hasGroupedSettings) {
    return sanitizeVideoSettings(mergePlainObjects(settings, rawSettings));
  }
  settings[key] = {
    ...(settings[key] || {}),
    ...rawSettings,
  };
  if (submission.ipName && key === "drucker") {
    settings[key].ipName = submission.ipName;
  }
  return sanitizeVideoSettings(settings);
}

function videoHistoryItemTitle(record, item, index = 0) {
  const rawTitle = clean(item?.title || item?.coverTitle || record?.summary || record?.title);
  if (rawTitle) return rawTitle;
  const text = clean(item?.text || "");
  return text ? text.replace(/\s+/g, " ").slice(0, 80) : `历史视频 ${index + 1}`;
}

function videoHistorySubmissionPayload(record = {}) {
  return record?.submission || record?.snapshot?.submission || record?.snapshot?.config?.submission || {};
}

function videoHistorySubmissionItem(record = {}, item = null) {
  const submission = videoHistorySubmissionPayload(record);
  const items = Array.isArray(submission?.items) ? submission.items : [];
  if (!items.length) return null;
  const index = Number(item?.index || item?.taskIndex || 0);
  if (index > 0 && items[index - 1]) return items[index - 1];
  const title = clean(item?.title || item?.coverTitle || "");
  if (title) {
    const matched = items.find((entry) => clean(entry?.title || entry?.coverTitle || "") === title);
    if (matched) return matched;
  }
  return items.length === 1 ? items[0] : null;
}

function videoHistoryItemContent(record, item) {
  const submission = videoHistorySubmissionPayload(record);
  const submissionItem = videoHistorySubmissionItem(record, item) || {};
  return clean(
    submissionItem.fullText ||
    submissionItem.fullContent ||
    submissionItem.script ||
    submissionItem.text ||
    submissionItem.content ||
    item?.fullText ||
    item?.fullContent ||
    item?.script ||
    item?.text ||
    item?.content ||
    item?.subtitle ||
    submission?.text ||
    submission?.content ||
    submission?.script ||
    submission?.copy ||
    item?.title ||
    record?.summary ||
    record?.title
  );
}

function buildVideoHistoryProjectFromSubmission(record, targetItem = null) {
  const submission = record?.submission && typeof record.submission === "object" ? record.submission : null;
  if (!submission) return null;
  const videoType = submission.videoType || videoHistoryRecordVideoType(record);
  const rawItems = Array.isArray(submission.items) && submission.items.length
    ? submission.items
    : [{
      title: submission.title || record.summary || record.title || "历史视频",
      subtitle: submission.subtitle || "",
      text: submission.text || "",
      videoType,
    }];
  let sourceItems = rawItems.filter((item) => item && typeof item === "object" && clean(item.text || item.content || submission.text));
  if (targetItem && sourceItems.length > 1) {
    const targetIndex = Number(targetItem.index || targetItem.taskIndex || 0);
    if (targetIndex > 0 && sourceItems[targetIndex - 1]) {
      sourceItems = [sourceItems[targetIndex - 1]];
    }
  }
  if (!sourceItems.length) return null;
  return {
    projectName: submission.projectName || record.summary || record.title || record.jobId || "历史视频记录",
    activeVideoType: videoType,
    videoSettings: videoHistoryProjectSettingsFromSubmission(submission, videoType),
    scripts: sourceItems.map((item, index) => ({
      id: `history_script_${Date.now()}_${index + 1}`,
      topicId: "",
      title: clean(item.title || item.coverTitle || submission.title || record.summary || record.title) || `历史视频 ${index + 1}`,
      subtitle: clean(item.subtitle || submission.subtitle || targetItem?.subtitle || ""),
      content: clean(item.fullText || item.fullContent || item.script || item.text || item.content || submission.text || submission.content || ""),
      videoType: item.videoType || videoType,
      voice: item.voice || "默认知性男声",
      cover: item.cover || "商务可信封面",
      status: "waiting",
      citations: [],
    })),
  };
}

function buildVideoHistoryProject(record, targetItem = null) {
  const submissionProject = buildVideoHistoryProjectFromSubmission(record, targetItem);
  if (submissionProject) return submissionProject;
  const videoType = videoHistoryRecordVideoType(record);
  const items = targetItem ? [targetItem] : visibleVideoHistoryItems(record);
  const sourceItems = items.length ? items : [{
    title: record.summary || record.title || "历史视频",
    text: record.summary || record.title || "",
  }];
  return {
    projectName: record.summary || record.title || record.jobId || "历史视频记录",
    activeVideoType: videoType,
    videoSettings: videoHistoryProjectSettings(record, videoType),
    scripts: sourceItems.map((item, index) => ({
      id: `history_script_${Date.now()}_${index + 1}`,
      topicId: "",
      title: videoHistoryItemTitle(record, item, index),
      subtitle: item?.subtitle || "",
      content: videoHistoryItemContent(record, item),
      videoType,
      voice: "默认知性男声",
      cover: "商务可信封面",
      status: "waiting",
      citations: [],
    })),
  };
}

async function restoreVideoHistorySubmission(recordId, itemId = "") {
  const record = await findDetailedVideoHistoryRecord(recordId);
  if (!record) {
    window.alert("没有找到这条历史记录，请刷新记录后再试。");
    return;
  }
  const item = itemId ? findVideoHistoryItem(record, itemId) : null;
  if (itemId && !item) {
    window.alert("没有找到这条视频记录，请刷新记录后再试。");
    return;
  }
  const project = buildVideoHistoryProject(record, item);
  if (!project.scripts.length) {
    window.alert("这条历史记录里没有可恢复的提交内容。");
    return;
  }
  restoreProjectSnapshot(project, "");
  state.videoTaskFilter = state.activeVideoType;
  state.videoWorkspaceTab = "single";
  const videoStepIndex = steps.findIndex((step) => step.id === "video");
  if (videoStepIndex >= 0) state.stepIndex = videoStepIndex;
  state.systemViewActive = false;
  state.analyticsViewActive = false;
  saveFlowState();
  saveUiState();
  const hasFullSubmission = Boolean(record.submission);
  logEvent(
    "已打开历史提交内容",
    hasFullSubmission
      ? "已回到视频生成页，并优先恢复当时提交的标题、文案、音频和视频设置。"
      : "已回到视频生成页；这条旧记录没有完整提交快照，音频等设置可能只能按默认值恢复。"
  );
  renderAll();
  window.scrollTo({ top: 0, left: 0, behavior: "auto" });
}

async function regenerateVideoHistorySubmission(recordId, itemId = "") {
  const record = await findDetailedVideoHistoryRecord(recordId);
  if (!record) {
    window.alert("没有找到这条历史记录，请刷新记录后再试。");
    return;
  }
  const item = itemId ? findVideoHistoryItem(record, itemId) : null;
  if (itemId && !item) {
    window.alert("没有找到这条视频记录，请刷新记录后再试。");
    return;
  }
  const project = buildVideoHistoryProject(record, item);
  if (!project.scripts.length) {
    window.alert("这条历史记录里没有可再次生成的提交内容。");
    return;
  }
  const hasFullSubmission = Boolean(record.submission);
  const confirmed = window.confirm(
    hasFullSubmission
      ? `确认按这条历史记录当时提交的内容再次生成 ${project.scripts.length} 条视频吗？这会调用真实生成接口。`
      : `确认再次生成 ${project.scripts.length} 条视频吗？这条旧记录没有完整提交快照，音频等设置可能按当前默认值生成。`
  );
  if (!confirmed) return;
  restoreProjectSnapshot(project, "");
  state.videoTaskFilter = state.activeVideoType;
  state.videoWorkspaceTab = "single";
  state.systemViewActive = false;
  state.analyticsViewActive = false;
  saveFlowState();
  saveUiState();
  await submitVideoBatch(state.scripts, `历史记录再次生成：${project.projectName || record.summary || record.title || record.jobId}`, {
    skipConfirm: true,
    fromQueue: true,
  });
}

function hideVideoHistoryRecord(recordId, itemId = "") {
  const record = findVideoHistoryRecord(recordId);
  if (!record) {
    window.alert("没有找到这条历史记录，请刷新记录后再试。");
    return;
  }
  const isSingleItemDelete = Boolean(itemId);
  const confirmed = window.confirm(
    isSingleItemDelete
      ? "确认从任务结果里删除这条视频记录吗？\n这只会隐藏页面记录，不会删除硬盘里的视频文件。"
      : "确认从任务结果里删除这条历史记录吗？\n这只会隐藏页面记录，不会删除硬盘里的视频文件。",
  );
  if (!confirmed) return;
  if (isSingleItemDelete && record.items.length > 1) {
    rememberDeletedVideoHistoryRecord(record, findVideoHistoryItem(record, itemId));
    state.videoTaskHistory.hiddenItemIds = uniqueStrings([...(state.videoTaskHistory.hiddenItemIds || []), itemId]);
    persistVideoTaskHistoryHiddenItems();
    logEvent("已删除单条视频记录", "已从页面隐藏这条视频记录；本地视频文件没有删除。");
  } else {
    rememberDeletedVideoHistoryRecord(record);
    state.videoTaskHistory.hiddenIds = uniqueStrings([...(state.videoTaskHistory.hiddenIds || []), record.id]);
    persistVideoTaskHistoryHidden();
    logEvent("已删除任务结果记录", "已从页面隐藏这条历史记录；本地视频文件没有删除。");
  }
  pruneVideoHistorySelection();
  renderResults();
}

async function openVideoHistoryPath(path) {
  const candidatePaths = uniqueStrings(Array.isArray(path) ? path : [path])
    .map((item) => String(item || "").trim())
    .filter(Boolean);
  if (!candidatePaths.length) {
    window.alert("没有可打开的输出目录。");
    return;
  }
  let lastMessage = "";
  for (const targetPath of candidatePaths) {
    try {
      const response = await fetch("/api/local-path/open", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path: targetPath, setting: "" }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.ok) throw new Error(data.error || `HTTP ${response.status}`);
      logEvent("已打开视频输出目录", data.folder || data.path || targetPath);
      return;
    } catch (error) {
      lastMessage = error.message || "输出目录不存在或无法打开。";
    }
  }
  const message = lastMessage || "输出目录不存在或无法打开。";
  logEvent("打开视频输出目录失败", message);
  window.alert(message);
}

function refreshVideoTaskHistoryForJobs(jobs = []) {
  const key = uniqueStrings(jobs.map((job) => job.jobId).filter(Boolean)).join(",");
  if (!key || state.videoTaskHistory.refreshedKey === key) return;
  state.videoTaskHistory.refreshedKey = key;
  loadVideoTaskHistory({ silent: true });
}

function renderQueueProjectResults() {
  const items = (state.projectQueue.items || []).filter((item) => {
    if (isSameAsCurrentResultProject(item)) return false;
    if (queueProjectCoveredByVideoHistory(item)) return false;
    if (!isRecentQueueProjectResult(item)) return false;
    if (!resultStatusMatchesVideoHistoryFilter(queueProjectSummary(item).status)) return false;
    if (!videoHistoryRecordMatchesSearch({
      projectName: item.projectName,
      title: item.projectName,
      items: Array.isArray(item.tasks) ? item.tasks : [],
    }, state.videoTaskHistory.search)) return false;
    const status = String(item.status || "queued");
    return status !== "queued" || queueItemCompleted(item) > 0 || queueItemFailed(item) > 0 || Boolean(item.outputDir);
  });
  if (!items.length) return "";
  return items.map((item, index) => renderQueueProjectResultItem(item, index)).join("");
}

function isRecentQueueProjectResult(item = {}) {
  const timestamps = [item.startedAt, item.finishedAt].map(Number).filter(Boolean);
  if (timestamps.length) return timestamps.some((timestamp) => timestampMatchesVideoHistoryDateRange(timestamp));
  if ([item.outputDir, item.jobId].some(resultTextMatchesDateRange)) return true;
  const status = String(item.status || "").toLowerCase();
  return ["running", "queued"].includes(status) && videoHistoryDateRangeValue() !== "today";
}

function currentResultQueueItem() {
  return (state.projectQueue.items || []).find((item) => isSameAsCurrentResultProject(item));
}

function normalizedResultPath(value) {
  return String(value || "").trim().replaceAll("/", "\\").toLowerCase();
}

function splitResultJobIds(value) {
  return String(value || "").split(",").map((jobId) => jobId.trim()).filter(Boolean);
}

function isSameAsCurrentResultProject(item) {
  if (!state.scripts.length || !item) return false;
  if (state.projectQueue.currentProjectId && item.id === state.projectQueue.currentProjectId) return true;
  if (state.projectQueue.activeProjectId && item.id === state.projectQueue.activeProjectId) return true;

  const itemOutputDir = normalizedResultPath(item.outputDir);
  const currentOutput = normalizedResultPath(currentProjectOutputPath());
  if (itemOutputDir && currentOutput && itemOutputDir === currentOutput) return true;

  const itemJobIds = splitResultJobIds(item.jobId);
  if (!itemJobIds.length) return false;
  const currentJobIds = Object.values(state.druckerJob.jobs || {})
    .map((job) => String(job.jobId || "").trim())
    .filter(Boolean);
  return currentJobIds.some((jobId) => itemJobIds.includes(jobId));
}

function queueProjectCoveredByVideoHistory(item) {
  if (!item) return false;
  const itemJobIds = splitResultJobIds(item.jobId);
  const itemOutputDir = normalizedResultPath(item.outputDir);
  if (!itemJobIds.length && !itemOutputDir) return false;
  return filteredVideoHistoryRecords().some((record) => {
    const recordJobIds = splitResultJobIds(record.jobId || record.snapshot?.jobId);
    if (itemJobIds.length && recordJobIds.some((jobId) => itemJobIds.includes(jobId))) return true;
    const recordOutputDir = normalizedResultPath(record.outputDir || record.snapshot?.outputDir);
    return Boolean(itemOutputDir && recordOutputDir && itemOutputDir === recordOutputDir);
  });
}

function renderQueueProjectResultItem(item, index) {
  const status = String(item.status || "queued");
  const badgeStatus = status === "completed" ? "done" : status === "failed" ? "failed" : status === "running" ? "running" : "waiting";
  const total = queueItemTotal(item);
  const completed = queueItemCompleted(item);
  const failed = queueItemFailed(item);
  const progressText = total ? `进度：${completed + failed}/${total}` : "进度：暂无明细";
  const detailParts = [
    `视频形式：${item.activeVideoType || "视频项目"}`,
    progressText,
    queueTimeLabel(item),
  ];
  if (item.jobId) detailParts.push(`任务 ID：${item.jobId}`);
  if (item.outputDir) detailParts.push(compactOutputNotice(item.outputDir));
  const failureMessage = status === "failed" && item.message ? normalizeFailureReasonLabel(item.message) : "";
  const outputButton = item.outputDir
    ? `<button class="mini-btn" data-queue-action="open-output" data-queue-id="${escapeHtml(item.id)}" type="button">打开本项目输出</button>`
    : "";
  const regenerateButton = `<button class="mini-btn" data-queue-action="regenerate" data-queue-id="${escapeHtml(item.id)}" type="button">再次生成</button>`;
  return `
    <article class="result-item queue-result-item">
      <span class="state-badge ${badgeStatus}">${escapeHtml(queueStatusLabel(status))}</span>
      <div>
        <strong>${escapeHtml(item.projectName)}</strong>
        <p>${escapeHtml(detailParts.join("；"))}</p>
        ${failureMessage ? `<p class="failure-reason">${escapeHtml(failureMessage)}</p>` : ""}
      </div>
      <div class="result-actions">${regenerateButton}${outputButton}</div>
    </article>`;
}

function replaceElementHtmlIfChanged(element, html) {
  if (!element) return false;
  const nextHtml = String(html || "");
  if (renderedHtmlByElement.get(element) === nextHtml) return false;
  renderedHtmlByElement.set(element, nextHtml);
  element.innerHTML = nextHtml;
  return true;
}

function shouldShowInitialVideoHistoryLoading(history = {}) {
  return Boolean(history.loading && !history.loadedAt && !history.error);
}

function renderResults(statusMap = {}) {
  const board = $("resultBoard");
  const history = state.videoTaskHistory;
  if (shouldShowInitialVideoHistoryLoading(history)) {
    replaceElementHtmlIfChanged(board, `${renderVideoTaskHistoryToolbar()}<div class="result-task-empty">正在读取任务记录...</div>`);
    renderDeletedVideoHistoryPanel();
    updateResultsSidebar();
    updateVideoHistoryAutoRefresh();
    return;
  }
  const historyToolbarHtml = renderVideoTaskHistoryToolbar();
  const historyHtml = renderVideoTaskHistoryResults();
  // 任务记录接口是任务结果页的唯一数据源。不要在刷新后根据 localStorage
  // 重新拼装旧的“当前项目”或项目队列卡片，否则会和新版任务列表并存并造成界面回退。
  replaceElementHtmlIfChanged(board, historyToolbarHtml + historyHtml || emptyState("还没有任务结果", "生成视频后，这里会显示项目和每条任务的进度、产物和错误。"));
  renderDeletedVideoHistoryPanel();
  updateResultsSidebar();
  updateVideoHistoryAutoRefresh();
}

function updateResultsSidebar() {
  const statusCard = $("resultsCompletionText");
  if (!statusCard) return;
  const rangeRecords = dateRangeVisibleVideoHistoryRecords();
  const runningRecord = rangeRecords.find((record) => {
    const counts = videoHistoryRecordCounts(record);
    return videoHistoryStatusKey(record) === "running" || counts.running > 0;
  }) || null;
  let summary = getBatchGenerationSummary();
  let completion;
  if (runningRecord) {
    const counts = videoHistoryRecordCounts(runningRecord);
    const total = (runningRecord.items || []).length || Math.max(Number(runningRecord.total || 0), 1);
    summary = videoHistorySidebarProgressSummary(runningRecord, total, counts);
    completion = summary.completion;
  } else {
    const total = Number(summary.running || 0) + Number(summary.done || 0) + Number(summary.failed || 0) + Number(summary.pending || 0);
    completion = total ? Math.round((Number(summary.done || 0) / total) * 100) : 0;
  }
  $("resultsCompletionText").textContent = `${completion}%`;
  $("resultsCompletionBar").style.width = `${completion}%`;
  $("resultsRunningMetric").textContent = summary.running || 0;
  $("resultsDoneMetric").textContent = summary.done || 0;
  $("resultsFailedMetric").textContent = summary.failed || 0;
  $("resultsPendingMetric").textContent = summary.pending || 0;
  $("resultsBatchState").textContent = summary.label;
  $("resultsBatchDetail").textContent = summary.detail;

  const filterOptions = videoHistoryFilterOptions(rangeRecords);
  const counts = Object.fromEntries(filterOptions.map((option) => [option.key, option.count]));
  const anomalies = Number(counts.failed || 0) + Number(counts.interrupted || 0);
  const alertCard = $("resultsAlertCard");
  alertCard.hidden = anomalies === 0;
  $("resultsAlertText").textContent = anomalies ? `${anomalies} 个异常任务待处理` : "没有异常任务";
}

function currentProjectCoveredByVideoHistory() {
  const jobs = Object.values(state.druckerJob.jobs || {});
  const jobIds = uniqueStrings([state.druckerJob.id, ...jobs.map((job) => job?.jobId)].filter(Boolean));
  const outputPaths = uniqueStrings([state.druckerJob.outputDir, currentProjectOutputPath(), ...jobs.flatMap((job) => [job?.outputDir, job?.outputPath])].map(normalizedResultPath).filter(Boolean));
  return filteredVideoHistoryRecords().some((record) => {
    const recordJobIds = splitResultJobIds(record.jobId);
    if (jobIds.some((jobId) => recordJobIds.includes(jobId))) return true;
    const recordOutputs = [record.outputDir, record.snapshot?.outputDir, record.summaryPath].map(normalizedResultPath).filter(Boolean);
    if (outputPaths.some((outputPath) => recordOutputs.some((recordOutput) => (
      recordOutput === outputPath || recordOutput.startsWith(outputPath) || outputPath.startsWith(recordOutput)
    )))) return true;
    return currentProjectMatchesHistorySubmission(record);
  });
}

function currentProjectMatchesHistorySubmission(record = {}) {
  if (!state.scripts.length) return false;
  const submission = videoHistorySubmissionPayload(record);
  const rawItems = Array.isArray(submission.items) && submission.items.length
    ? submission.items
    : Array.isArray(record.snapshot?.items) ? record.snapshot.items : [];
  if (!rawItems.length || rawItems.length !== state.scripts.length) return false;
  return state.scripts.every((script, index) => {
    const item = rawItems[index] || {};
    return normalizedContentFingerprint(script.content || script.text) === normalizedContentFingerprint(item.text || item.content || item.wenan);
  });
}

function normalizedContentFingerprint(value) {
  return clean(value).replace(/\s+/g, "");
}

function shouldRenderCurrentProjectResult(statusMap = {}, queueResultHtml = "") {
  if (!state.scripts.length) return false;
  if (!queueResultHtml) return true;
  const jobs = Object.values(state.druckerJob.jobs || {});
  if (jobs.length || currentProjectOutputPath()) return true;
  return state.scripts.some((script) => {
    const status = String(statusMap[script.id] || script.status || "waiting").toLowerCase();
    return status !== "waiting" || script.jobId || script.outputPath || script.failureReason;
  });
}

function resultStatusMatchesVideoHistoryFilter(status) {
  const filter = state.videoTaskHistory.filter || "all";
  if (filter === "all") return true;
  const value = String(status || "").toLowerCase();
  if (value === "paused") return false;
  if (value === "waiting") return false;
  return videoHistoryStatusKey({ status: value }) === filter;
}

function currentProjectMatchesVideoHistoryFilter(statusMap = {}) {
  return resultStatusMatchesVideoHistoryFilter(currentProjectStatusSummary(statusMap).status);
}

function isRecentCurrentProjectResult() {
  const jobs = Object.values(state.druckerJob.jobs || {});
  const timestamps = jobs.flatMap((job) => [job.startedAt, job.finishedAt, job.updatedAt]).map(Number).filter(Boolean);
  if (timestamps.length) return timestamps.some((timestamp) => timestampMatchesVideoHistoryDateRange(timestamp));
  const candidates = [
    state.druckerJob.id,
    state.druckerJob.outputDir,
    currentProjectOutputPath(),
    ...jobs.flatMap((job) => [job.jobId, job.outputDir, job.outputPath]),
  ];
  const hasResultPath = candidates.some((item) => String(item || "").trim());
  if (hasResultPath) return candidates.some(resultTextMatchesDateRange);
  return videoHistoryDateRangeValue() !== "today";
}

function currentResultProjectName() {
  const linkedQueueItem = currentResultQueueItem();
  return clean(linkedQueueItem?.projectName)
    || clean($("queueProjectNameSingle")?.value)
    || clean($("queueProjectName")?.value)
    || clean(currentQueueProjectName())
    || "当前项目";
}

function currentProjectOutputPath() {
  const jobs = Object.values(state.druckerJob.jobs || {});
  const outputDirs = uniqueStrings(jobs.map((job) => job.outputDir).filter(Boolean));
  if (outputDirs.length > 1) return commonParentPath(outputDirs) || outputDirs[0];
  if (outputDirs.length === 1) return outputDirs[0];
  if (state.druckerJob.outputDir) return state.druckerJob.outputDir;
  const output = jobs.find((job) => job.outputPath);
  return output?.outputPath || "";
}

function currentProjectOutputCandidates() {
  const jobs = Object.values(state.druckerJob.jobs || {});
  const outputDirs = uniqueStrings(jobs.map((job) => job.outputDir).filter(Boolean));
  const summaryPath = currentProjectSummaryOutputPath(outputDirs);
  const currentOutput = currentProjectOutputPath();
  const cleanVideoDirs = uniqueStrings([
    ...outputDirs.map(finalVideosDirFromOutputDir),
    finalVideosDirFromOutputDir(state.druckerJob.outputDir),
    finalVideosDirFromOutputDir(currentOutput),
  ].filter(Boolean));
  return uniqueStrings([...cleanVideoDirs, summaryPath, ...outputDirs, currentOutput]).filter(Boolean);
}

function currentProjectSummaryOutputPath(outputDirs) {
  if (!Array.isArray(outputDirs) || outputDirs.length <= 1) return "";
  const parent = commonParentPath(outputDirs);
  if (!parent) return "";
  const separator = parent.includes("\\") ? "\\" : "/";
  const parts = parent.split(separator);
  if (parts[parts.length - 1] !== "video") return "";
  const firstOutputName = String(outputDirs[0] || "").replaceAll("/", separator).replaceAll("\\", separator).split(separator).filter(Boolean).pop() || "";
  const stamp = firstOutputName.match(/^\d{8}_\d{4}/)?.[0] || "";
  if (!stamp) return "";
  const projectName = safeFolderName(currentResultProjectName() || "当前项目");
  return parts.slice(0, -1).concat(["video_projects", `${projectName}_${stamp}`]).join(separator);
}

function safeFolderName(value) {
  return String(value || "")
    .trim()
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, "")
    .replace(/\s+/g, "_")
    .slice(0, 80) || "当前项目";
}

function commonParentPath(paths) {
  const normalized = paths.map((path) => String(path || "").trim()).filter(Boolean);
  if (!normalized.length) return "";
  const separator = normalized[0].includes("\\") ? "\\" : "/";
  const splitPaths = normalized.map((path) => path.replaceAll("/", separator).replaceAll("\\", separator).split(separator));
  const shortest = Math.min(...splitPaths.map((parts) => parts.length));
  const common = [];
  for (let index = 0; index < shortest; index += 1) {
    const part = splitPaths[0][index];
    if (splitPaths.every((parts) => parts[index] === part)) {
      common.push(part);
    } else {
      break;
    }
  }
  return common.length ? common.join(separator) : "";
}

function currentProjectStatusSummary(statusMap = {}) {
  const statuses = state.scripts.map((script) => {
    const job = currentVideoJobForScript(script) || {};
    return String(statusMap[script.id] || job.status || script.status || "waiting").toLowerCase();
  });
  const done = statuses.filter((status) => isDruckerDone(status)).length;
  const failed = statuses.filter((status) => isDruckerFailed(status)).length;
  const running = statuses.filter((status) => ["running", "queued", "submitting", "checking", "processing", "retrying", "syncing"].includes(status)).length;
  const waiting = Math.max(state.scripts.length - done - failed - running, 0);
  if (running > 0) return { status: "running", label: "生成中", done, failed, running, waiting };
  if (failed > 0) return { status: "failed", label: "部分失败", done, failed, running, waiting };
  if (done === state.scripts.length && state.scripts.length > 0) return { status: "done", label: "已完成", done, failed, running, waiting };
  return { status: "waiting", label: "等待生成", done, failed, running, waiting };
}

function renderCurrentProjectResult(statusMap = {}) {
  const summary = currentProjectStatusSummary(statusMap);
  const outputPath = currentProjectOutputPath();
  const taskRows = state.scripts.map((script, index) => renderProjectTaskResultRow(script, index, statusMap)).join("");
  const expanded = Boolean(state.resultProjectTasksExpanded);
  const outputButton = outputPath
    ? `<button class="mini-btn" data-result-project-action="open-output" type="button">打开输出目录</button>`
    : `<button class="mini-btn" type="button" disabled title="生成完成后可打开输出目录">打开输出目录</button>`;
  const generateButton = summary.status === "running"
    ? `<button class="primary-btn compact-btn is-generating" type="button" disabled>生成中</button>`
    : `<button class="primary-btn compact-btn" data-result-project-action="generate" type="button">${summary.status === "done" ? "再次生成" : summary.status === "failed" ? "重新生成" : "生成视频"}</button>`;
  const cancelButton = summary.status === "running"
    ? `<button class="mini-btn danger-btn" data-cancel-active-video type="button">取消生成</button>`
    : "";
  const deleteButton = summary.status === "running"
    ? ""
    : `<button class="mini-btn danger-btn" data-result-project-action="delete" type="button">删除项目</button>`;
  return `
    <article class="result-project-card ${expanded ? "" : "is-collapsed"}">
      <div class="result-project-head">
        <span class="state-badge ${summary.status}">${escapeHtml(summary.label)}</span>
        <div class="result-project-title">
          <strong>${escapeHtml(currentResultProjectName())}</strong>
          <p>${state.scripts.length} 条任务；已完成 ${summary.done}；生成中 ${summary.running}；失败 ${summary.failed}；等待 ${summary.waiting}</p>
        </div>
        <div class="result-actions">
          <button class="mini-btn" data-result-project-toggle type="button" aria-expanded="${expanded ? "true" : "false"}">${expanded ? "收起任务" : "展开任务"}</button>
          ${generateButton}
          ${cancelButton}
          <button class="mini-btn" data-result-project-action="view-submission" type="button">查看提交内容</button>
          ${outputButton}
          ${deleteButton}
        </div>
      </div>
      <div class="result-task-list">${taskRows}</div>
    </article>`;
}

function renderProjectTaskResultRow(script, index, statusMap = {}) {
  const job = currentVideoJobForScript(script) || {};
  const status = statusMap[script.id] || job.status || script.status || "waiting";
  const badgeClass = statusClass(status);
  const detailParts = [`视频形式：${script.videoType || state.activeVideoType}`, `发布方式：${$("publishModeSelect").value}`];
  if (script.jobId || job.jobId) detailParts.push(`任务 ID：${script.jobId || job.jobId}`);
  const reason = cleanFailureText(script.failureReason || job.failureReason || job.detail);
  if (badgeClass === "failed" && reason) detailParts.push(normalizeFailureReasonLabel(reason));
  if (script.outputPath || job.outputPath) detailParts.push("视频已生成");
  if (job.outputDir) detailParts.push(compactOutputNotice(job.outputDir));
  if (script.published) detailParts.push("发布：已提交");
  const retryLabel = retryButtonText(job);
  const retryTitle = retryButtonTitle(job);
  const retry = badgeClass === "failed" && !hasActiveDruckerJobs()
    ? `<button class="mini-btn" data-retry-video="${escapeHtml(script.id)}" title="${escapeHtml(retryTitle)}" type="button">${escapeHtml(retryLabel)}</button>`
    : "";
  const canCancelItem = job.jobId && job.itemIndex && (job.kind || clientVideoKind(script.videoType)) === "mix" && !isDruckerDone(status) && !isDruckerFailed(status);
  const cancelItemButton = canCancelItem
    ? `<button class="mini-btn danger-btn" data-cancel-video-item data-video-kind="${escapeHtml(job.kind || "mix")}" data-job-id="${escapeHtml(job.jobId)}" data-item-index="${escapeHtml(job.itemIndex)}" data-script-id="${escapeHtml(script.id)}" data-title="${escapeHtml(script.title)}" type="button">取消本条</button>`
    : "";
  const videoPath = publishVideoPathForScript(script);
  const platformControls = videoPath ? renderScriptPublishPlatformControls(script) : "";
  const addQueueButton = "";
  const publishButton = videoPath
    ? `<button class="mini-btn primary-mini-btn" data-publish-script="${escapeHtml(script.id)}" type="button">去发布设置</button>`
    : `<button class="mini-btn" type="button" disabled title="生成完成后才能进入发布设置">去发布设置</button>`;
  return `
    <div class="result-task-row">
      <span class="result-task-index">${index + 1}</span>
      <span class="state-badge ${badgeClass}">${escapeHtml(statusLabel(status))}</span>
      <div class="result-task-main">
        <strong>${escapeHtml(script.title)}</strong>
        <p>${escapeHtml(detailParts.join("；"))}</p>
        ${platformControls}
        ${renderTaskStepProgress(job)}
      </div>
      <div class="result-actions">${addQueueButton}${publishButton}${cancelItemButton}${retry}</div>
    </div>`;
}

function normalizeQueueProjectTask(task = {}, index = 0) {
  const steps = Array.isArray(task.steps) ? task.steps : [];
  return {
    index: Number(task.index || index + 1),
    title: String(task.title || `任务 ${index + 1}`),
    status: String(task.status || "pending"),
    message: String(task.message || ""),
    failureReason: String(task.failureReason || ""),
    currentStep: String(task.currentStep || ""),
    outputPath: String(task.outputPath || ""),
    steps: steps.map((step, stepIndex) => ({
      key: String(step.key || `step_${stepIndex + 1}`),
      name: String(step.name || `步骤 ${stepIndex + 1}`),
      status: String(step.status || "waiting"),
      message: String(step.message || ""),
    })),
  };
}

function queueProjectTaskRows(item) {
  const tasks = Array.isArray(item.tasks) ? item.tasks : [];
  if (!tasks.length) {
    return `<div class="result-task-empty">还没有读取到单条任务明细；项目总进度仍会继续同步。</div>`;
  }
  return tasks.map((task, index) => renderQueueProjectTaskRow(normalizeQueueProjectTask(task, index), index, item)).join("");
}

function queueTaskCurrentStepText(task) {
  if (task.currentStep) return `当前步骤：${humanTaskStepStatusText({ name: task.currentStep, status: task.status })}`;
  const running = task.steps.find((step) => step.status === "running");
  if (running) return `当前步骤：${humanTaskStepStatusText(running)}`;
  const waiting = task.steps.find((step) => step.status === "waiting");
  if (waiting && !isDruckerDone(task.status)) return `当前步骤：${humanTaskStepStatusText(waiting)}`;
  if (isDruckerDone(task.status)) return "当前步骤：已完成";
  return "";
}

function renderQueueProjectTaskRow(task, index, parentItem = {}) {
  const badgeClass = statusClass(task.status);
  const detailParts = [];
  const currentStep = queueTaskCurrentStepText(task);
  if (currentStep) detailParts.push(currentStep);
  if (task.message) detailParts.push(task.message);
  if (badgeClass === "failed" && task.failureReason) detailParts.push(normalizeFailureReasonLabel(task.failureReason));
  if (task.outputPath) detailParts.push("视频已生成");
  const jobIds = splitResultJobIds(parentItem.jobId);
  const itemKind = clientVideoKind(parentItem.videoType || state.activeVideoType);
  const canCancelItem = jobIds.length === 1 && itemKind === "mix" && !isDruckerDone(task.status) && !isDruckerFailed(task.status);
  const cancelItemButton = canCancelItem
    ? `<button class="mini-btn danger-btn" data-cancel-video-item data-video-kind="mix" data-job-id="${escapeHtml(jobIds[0])}" data-item-index="${escapeHtml(task.index || index + 1)}" data-title="${escapeHtml(task.title)}" type="button">取消本条</button>`
    : "";
  return `
    <div class="result-task-row">
      <span class="result-task-index">${task.index || index + 1}</span>
      <span class="state-badge ${badgeClass}">${escapeHtml(statusLabel(task.status))}</span>
      <div class="result-task-main">
        <strong>${escapeHtml(task.title)}</strong>
        ${detailParts.length ? `<p>${escapeHtml(detailParts.join("；"))}</p>` : ""}
        ${renderTaskStepProgress({ status: task.status, steps: task.steps })}
      </div>
      <div class="result-actions">${cancelItemButton}</div>
    </div>`;
}

function renderQueueProjectResultItem(item, index) {
  const summary = queueProjectSummary(item);
  const total = summary.total;
  const completed = summary.completed;
  const failed = summary.failed;
  const running = summary.running;
  const pending = summary.pending;
  const failureMessage = summary.status === "failed" && item.message ? normalizeFailureReasonLabel(item.message) : "";
  const expanded = Boolean(state.queueProjectTasksExpanded[item.id]);
  const taskRows = queueProjectTaskRows(item);
  const outputButton = item.outputDir
    ? `<button class="mini-btn" data-queue-action="open-output" data-queue-id="${escapeHtml(item.id)}" type="button">打开输出目录</button>`
    : `<button class="mini-btn" type="button" disabled title="生成完成后可打开输出目录">打开输出目录</button>`;
  const viewSubmissionButton = `<button class="mini-btn" data-queue-action="view-submission" data-queue-id="${escapeHtml(item.id)}" type="button">查看提交内容</button>`;
  const pauseButton = renderQueuePauseButton(item, summary);
  const regenerateButton = summary.status === "running"
    ? `<button class="primary-btn compact-btn is-generating" type="button" disabled>生成中</button>`
    : `<button class="primary-btn compact-btn" data-queue-action="regenerate" data-queue-id="${escapeHtml(item.id)}" type="button">${summary.status === "failed" ? "重新生成" : total > 0 && completed >= total ? "再次生成" : "生成视频"}</button>`;
  const deleteButton = summary.status !== "running"
    ? `<button class="mini-btn danger-btn" data-queue-action="remove" data-queue-id="${escapeHtml(item.id)}" type="button">删除项目</button>`
    : "";
  return `
    <article class="result-project-card queue-result-item ${expanded ? "" : "is-collapsed"}">
      <div class="result-project-head">
        <span class="state-badge ${summary.badge}">${escapeHtml(summary.label)}</span>
        <div class="result-project-title">
          <strong>${escapeHtml(item.projectName)}</strong>
          <p>${total || item.taskCount || 0} 条任务；已完成 ${completed}；生成中 ${running}；等待 ${pending}；失败 ${failed}；${escapeHtml(queueTimeLabel(item, summary))}</p>
          ${item.outputDir ? `<p>${escapeHtml(compactOutputNotice(item.outputDir))}</p>` : ""}
          ${failureMessage ? `<p class="failure-reason">${escapeHtml(failureMessage)}</p>` : ""}
        </div>
        <div class="result-actions">
          <button class="mini-btn" data-queue-action="toggle-tasks" data-queue-id="${escapeHtml(item.id)}" type="button" aria-expanded="${expanded ? "true" : "false"}">${expanded ? "收起任务" : "展开任务"}</button>
          ${pauseButton}${viewSubmissionButton}${regenerateButton}${outputButton}${deleteButton}
        </div>
      </div>
      <div class="result-task-list">${taskRows}</div>
    </article>`;
}

function toggleResultProjectTasks(button) {
  const card = button.closest(".result-project-card");
  if (!card) return;
  const collapsed = card.classList.toggle("is-collapsed");
  state.resultProjectTasksExpanded = !collapsed;
  button.textContent = collapsed ? "展开任务" : "收起任务";
  button.setAttribute("aria-expanded", String(!collapsed));
}

async function handleResultProjectAction(action, triggerButton) {
  if (action === "generate") {
    await submitVideoBatch(state.scripts, `${currentResultProjectName()}项目`, { triggerButton });
    return;
  }
  if (action === "view-submission") {
    viewCurrentProjectSubmission();
    return;
  }
  if (action === "regenerate") {
    restoreCurrentProjectForRegeneration();
    return;
  }
  if (action === "open-output") {
    await openCurrentProjectOutput();
    return;
  }
  if (action === "delete") {
    deleteCurrentResultProject();
  }
}

function viewCurrentProjectSubmission() {
  const restoredVideoTypes = state.scripts.map((script) => script.videoType).filter(Boolean);
  if (restoredVideoTypes.length && !state.scripts.some((script) => script.videoType === state.activeVideoType)) {
    state.activeVideoType = restoredVideoTypes[0];
  }
  state.videoTaskFilter = state.activeVideoType;
  state.videoWorkspaceTab = "single";
  state.resultProjectTasksExpanded = true;
  const videoStepIndex = steps.findIndex((step) => step.id === "video");
  if (videoStepIndex >= 0) state.stepIndex = videoStepIndex;
  state.systemViewActive = false;
  state.analyticsViewActive = false;
  saveFlowState();
  saveUiState();
  logEvent("已打开提交内容", `${currentResultProjectName()} 已回到视频生成页，可查看当时提交的标题、文案和参数。`);
  renderAll();
  window.scrollTo({ top: 0, left: 0, behavior: "auto" });
}

function restoreCurrentProjectForRegeneration() {
  state.scripts.forEach((script) => {
    script.status = "waiting";
    script.jobId = "";
    script.outputPath = "";
    script.failureReason = "";
  });
  state.druckerJob.jobs = {};
  state.druckerJob.id = null;
  state.druckerJob.outputDir = "";
  state.videoWorkspaceTab = "single";
  const videoStepIndex = steps.findIndex((step) => step.id === "video");
  if (videoStepIndex >= 0) state.stepIndex = videoStepIndex;
  state.systemViewActive = false;
  state.analyticsViewActive = false;
  saveFlowState();
  saveUiState();
  logEvent("已恢复再次生成", `${currentResultProjectName()} 已回到视频生成页，请确认后手动生成。`);
  renderAll();
  window.scrollTo({ top: 0, left: 0, behavior: "auto" });
}

async function openCurrentProjectOutput() {
  const candidates = currentProjectOutputCandidates();
  if (!candidates.length) {
    window.alert("这个项目还没有可打开的输出目录。");
    return;
  }
  let lastMessage = "";
  for (const path of candidates) {
    try {
      const response = await fetch("/api/local-path/open", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path, setting: "" }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.ok) throw new Error(data.error || `HTTP ${response.status}`);
      logEvent("已打开项目输出目录", data.folder || data.path || path);
      return;
    } catch (error) {
      lastMessage = error.message || "输出目录不存在或无法打开。";
    }
  }
  try {
    throw new Error(lastMessage || "输出目录不存在或无法打开。");
  } catch (error) {
    const message = error.message || "输出目录不存在或无法打开。";
    logEvent("打开项目输出目录失败", message);
    window.alert(message);
  }
}

function deleteCurrentResultProject() {
  const confirmed = window.confirm(`确认删除「${currentResultProjectName()}」吗？\n只会从当前页面移除这个项目和它的任务，不会删除配置，也不会删除已经生成的视频文件。`);
  if (!confirmed) return;
  state.scripts = [];
  state.druckerJob.jobs = {};
  state.druckerJob.id = null;
  state.druckerJob.outputDir = "";
  state.publish.autoSubmitted = false;
  state.publish.jobId = "";
  saveFlowState();
  logEvent("项目已删除", "已从当前页面移除这个项目；本地视频文件没有删除。");
  renderAll();
}

function updateMetrics() {
  const selected = selectedTopics().length;
  const scripts = state.scripts.length;
  const done = state.scripts.filter((item) => item.status === "done").length;
  const published = state.scripts.filter((item) => item.published).length;
  $("topicMetric").textContent = selected;
  $("scriptMetric").textContent = scripts;
  $("videoMetric").textContent = done;
  $("publishMetric").textContent = published;
  updateBatchGenerationSummary();
  updateBriefStepAssist();
  updateVideoStepAssist();
}

function updateInsightPanelMode() {
  const panel = $("insightPanel");
  if (!panel) return;
  const currentId = state.analyticsViewActive ? "analytics" : state.systemViewActive ? "system" : steps[state.stepIndex]?.id;
  const isBriefStep = currentId === "brief";
  const isCopyStep = currentId === "topics";
  const isVideoStep = currentId === "video";
  const isResultsStep = currentId === "results";
  panel.classList.toggle("is-brief-step", isBriefStep);
  panel.classList.toggle("is-copy-step", isCopyStep);
  panel.classList.toggle("is-video-step", isVideoStep);
  $("eventLogTitle").textContent = isBriefStep || isCopyStep
    ? "最近操作"
    : isVideoStep
      ? "视频任务事件"
      : isResultsStep ? "最近事件" : "任务事件";
  const eventCard = $("eventInsightCard");
  const toggleButton = $("toggleRecentEventsBtn");
  if (!isBriefStep && !isCopyStep && !isResultsStep) {
    eventCard?.classList.add("is-expanded");
    if (toggleButton) toggleButton.textContent = "收起";
  } else if (eventCard && !eventCard.dataset.userExpanded) {
    eventCard.classList.remove("is-expanded");
    if (toggleButton) toggleButton.textContent = "查看全部";
  }
  updateBriefStepAssist();
  updateVideoStepAssist();
  updateRecentEventPreview();
}

function toggleRecentEvents() {
  const eventCard = $("eventInsightCard");
  const toggleButton = $("toggleRecentEventsBtn");
  if (!eventCard) return;
  const expanded = !eventCard.classList.contains("is-expanded");
  eventCard.classList.toggle("is-expanded", expanded);
  eventCard.dataset.userExpanded = expanded ? "1" : "";
  if (toggleButton) toggleButton.textContent = expanded ? "收起" : "查看全部";
}

function clearRecentEvents() {
  if (!window.confirm("只清除右侧最近事件显示，不删除任务、视频或发布记录。")) return;
  persistRecentEventClearedAt(Date.now());
  const log = $("eventLog");
  if (!log) return;
  log.innerHTML = "";
  delete log.dataset.videoHistoryEventsSignature;
  syncRecentEventEmptyState();
  updateRecentEventPreview();
}

function updateBriefStepAssist() {
  const statusNode = $("briefStepStatus");
  const stateNode = $("briefStepStateText");
  const nextNode = $("briefStepNextAction");
  if (!statusNode || !stateNode || !nextNode) return;
  const currentId = state.analyticsViewActive ? "analytics" : state.systemViewActive ? "system" : steps[state.stepIndex]?.id;

  if (currentId === "topics") {
    const selectedCount = selectedTopics().length;

    if (state.scriptsGenerating) {
      statusNode.textContent = "正在生成文案";
      stateNode.textContent = `正在为 ${selectedCount || "已选"} 个选题生成文案，请稍等。`;
      nextNode.textContent = "生成完成后检查并修改文案";
      setBriefStepList(["等待文案生成完成", "检查文案是否准确", "确认后发送到视频生成"]);
      return;
    }

    if (state.scripts.length) {
      statusNode.textContent = "已生成文案";
      stateNode.textContent = `已生成 ${state.scripts.length} 条文案，可以直接修改。`;
      nextNode.textContent = "确认文案后发送到视频生成";
      setBriefStepList(["检查文案内容", "选择视频形式", "发送到视频生成"]);
      return;
    }

    if (selectedCount) {
      statusNode.textContent = "已选择选题";
      stateNode.textContent = `已选中 ${selectedCount} 个选题，可以开始生成文案。`;
      nextNode.textContent = "点击生成文案";
      setBriefStepList(["确认选中的候选选题", "点击生成文案", "生成后检查并修改文案"]);
      return;
    }

    statusNode.textContent = "文案生成";
    stateNode.textContent = state.topics.length ? "先勾选要继续生成文案的候选选题。" : "还没有候选选题，请先生成选题。";
    nextNode.textContent = state.topics.length ? "选择选题后生成文案" : "返回第 1 步生成选题";
    setBriefStepList(["先勾选要继续的候选选题", "点击生成文案后可直接编辑", "确认文案后再进入视频生成"]);
    return;
  }

  if (state.topicsGenerating) {
    statusNode.textContent = "正在生成";
    stateNode.textContent = "系统正在根据当前行业生成候选选题，请稍等。";
    nextNode.textContent = "生成完成后选择要继续的选题";
    setBriefStepList(["等待选题生成完成", "选择要继续的候选选题", "进入文案生成"]);
    return;
  }

  if (state.topicGenerationError) {
    statusNode.textContent = "生成失败";
    stateNode.textContent = normalizeFailureReasonLabel(state.topicGenerationError);
    nextNode.textContent = "按提示处理后重新生成选题";
    setBriefStepList(["查看失败原因", "处理缺失配置或输入", "重新生成选题"]);
    return;
  }

  if (state.topics.length) {
    statusNode.textContent = "已生成选题";
    stateNode.textContent = `已生成 ${state.topics.length} 个候选选题，已选中 ${selectedTopics().length} 个。`;
    nextNode.textContent = "确认选题后进入文案生成";
    setBriefStepList(["查看候选选题", "勾选要继续的选题", "进入文案生成"]);
    return;
  }

  statusNode.textContent = "未开始";
  stateNode.textContent = "先填写行业或主题，再确认选题数量、文案风格和字数。";
  nextNode.textContent = "填写后点击生成选题";
  setBriefStepList(["填写行业或主题", "确认选题数量、文案风格和字数", "需要参考资料时，再展开内容参考"]);
}

function setBriefStepList(items) {
  const list = document.querySelector(".brief-step-list");
  if (!list) return;
  list.innerHTML = items.map((item) => `<li>${escapeHtml(item)}</li>`).join("");
}

function updateVideoStepAssist() {
  const statusNode = $("videoStepStatus");
  const stateNode = $("videoStepStateText");
  const nextNode = $("videoStepNextAction");
  if (!statusNode || !stateNode || !nextNode) return;
  const type = state.activeVideoType || "口播视频";
  const currentScripts = modeScripts(type);
  const jobs = currentScripts.map(currentVideoJobForScript).filter(Boolean);
  const running = jobs.filter((job) => !isDruckerDone(job.status) && !isDruckerFailed(job.status)).length;
  const done = jobs.filter((job) => isDruckerDone(job.status)).length;
  const failed = jobs.filter((job) => isDruckerFailed(job.status)).length;
  const lastFailed = jobs.find((job) => isDruckerFailed(job.status));

  if (!state.scripts.length) {
    statusNode.textContent = "缺少文案";
    stateNode.textContent = "还没有可生成的视频文案，请先到第 2 步生成或填写文案。";
    nextNode.textContent = "返回文案生成";
    setVideoStepList(["先生成文案", "再选择视频形式", "最后生成视频"]);
    return;
  }

  if (!currentScripts.length) {
    statusNode.textContent = `当前：${type}`;
    stateNode.textContent = `当前没有${type}任务。可以点“查看全部任务”，把文案切换到这个视频形式。`;
    nextNode.textContent = "先分配文案到当前视频形式";
    setVideoStepList(["选择视频形式", "检查下方任务列表", "需要时把文案切换到当前形式"]);
    return;
  }

  if (running) {
    statusNode.textContent = "正在生成";
    stateNode.textContent = `${type}有 ${running} 条正在生成，成功 ${done} 条，失败 ${failed} 条。`;
    nextNode.textContent = "等待生成完成或查看任务事件";
    setVideoStepList(["查看当前进度", "失败时先看原因", "成功后进入准备发布"]);
    return;
  }

  if (failed) {
    statusNode.textContent = "有失败任务";
    stateNode.textContent = normalizeFailureReasonLabel(lastFailed?.message || lastFailed?.error || "视频生成失败，请查看任务事件。");
    nextNode.textContent = "处理失败原因后重试";
    setVideoStepList(["查看失败原因", "检查 API Key、素材或参数", "修正后重新生成"]);
    return;
  }

  statusNode.textContent = `${type}就绪`;
  stateNode.textContent = `已选 ${currentScripts.length} 条${type}文案。确认参数后，可以生成视频或保存到批量项目。`;
  nextNode.textContent = "点击生成当前视频";
  setVideoStepList(["确认文案内容", "检查当前视频形式参数", "生成视频或保存到批量项目"]);
}

function setVideoStepList(items) {
  const list = document.querySelector(".video-step-list");
  if (!list) return;
  list.innerHTML = items.map((item) => `<li>${escapeHtml(item)}</li>`).join("");
}

function updateBatchGenerationSummary() {
  const status = $("batchGenerationStatus");
  if (!status) return;
  const summary = getBatchGenerationSummary();
  $("batchRunningMetric").textContent = summary.running;
  $("batchDoneMetric").textContent = summary.done;
  $("batchFailedMetric").textContent = summary.failed;
  $("batchPendingMetric").textContent = summary.pending;
  $("batchCurrentTask").textContent = summary.detail;
  status.textContent = summary.label;
  const card = status.closest(".batch-generation-card");
  if (card) {
    card.classList.toggle("is-active", summary.state === "active");
    card.classList.toggle("is-failed", summary.state === "failed");
    card.classList.toggle("is-empty", summary.state === "empty");
  }
}

function getBatchGenerationSummary() {
  const jobs = Object.values(state.druckerJob.jobs || {});
  if (jobs.length) return summarizeVideoJobs(jobs);
  return summarizeProjectQueue();
}

function summarizeVideoJobs(jobs) {
  const total = jobs.length;
  const done = jobs.filter((job) => isDruckerDone(job.status)).length;
  const failed = jobs.filter((job) => isDruckerFailed(job.status)).length;
  const running = jobs.filter((job) => isActiveVideoJobStatus(job.status)).length;
  const pending = Math.max(total - done - failed, 0);
  const activeJob = jobs.find((job) => isActiveVideoJobStatus(job.status))
    || jobs.find((job) => !isDruckerDone(job.status) && !isDruckerFailed(job.status));
  if (pending > 0) {
    return {
      running,
      done,
      failed,
      pending,
      state: "active",
      label: `${pending} 个待完成`,
      detail: activeJob
        ? `当前任务：${activeJob.title}。${taskStepSummary(activeJob) || "等待进度"}。已完成 ${done}/${total}，还差 ${pending} 个。`
        : `已完成 ${done}/${total}，还差 ${pending} 个。`,
    };
  }
  if (failed > 0) {
    return {
      running: 0,
      done,
      failed,
      pending,
      state: "failed",
      label: "有失败",
      detail: `批量完成，成功 ${done} 个，失败 ${failed} 个。`,
    };
  }
  return {
    running: 0,
    done,
    failed: 0,
    pending: 0,
    state: "done",
    label: "已完成",
    detail: `全部完成，共 ${done} 个任务。`,
  };
}

function summarizeProjectQueue() {
  const items = state.projectQueue.items || [];
  if (!items.length) {
    return {
      running: 0,
      done: 0,
      failed: 0,
      pending: 0,
      state: "empty",
      label: "暂无任务",
      detail: "暂无批量生成任务。",
    };
  }
  const knownTotal = items.reduce((sum, item) => sum + queueItemTotal(item), 0);
  const runningProjects = items.filter((item) => String(item.status || "") === "running").length;
  const pausedProjects = items.filter((item) => String(item.status || "") === "paused").length;
  const done = items.reduce((sum, item) => sum + queueItemCompleted(item), 0);
  const failed = items.reduce((sum, item) => sum + queueItemFailed(item), 0);
  const itemRunning = items.reduce((sum, item) => sum + queueItemRunning(item), 0);
  const pending = knownTotal > 0
    ? Math.max(knownTotal - done - failed - itemRunning, 0)
    : items.filter((item) => !["completed", "failed"].includes(String(item.status || ""))).length;
  const running = itemRunning || runningProjects || (state.projectQueue.running && pending > 0 ? 1 : 0);
  const activeItem = items.find((item) => String(item.status || "") === "running")
    || items.find((item) => String(item.status || "") === "queued");
  if (!running && pausedProjects > 0 && pending > 0) {
    return {
      running: 0,
      done,
      failed,
      pending,
      state: "active",
      label: `${pausedProjects} 个已暂停`,
      detail: `还有 ${pausedProjects} 个项目已暂停，点击“继续项目”后才能继续生成。`,
    };
  }
  if (pending > 0 || running > 0) {
    return {
      running,
      done,
      failed,
      pending,
      state: "active",
      label: `${pending} 个待完成`,
      detail: activeItem
        ? `当前项目：${activeItem.projectName}。已完成 ${done}/${knownTotal || items.length}，还差 ${pending} 个。`
        : `项目队列中还有 ${pending} 个待完成。`,
    };
  }
  if (failed > 0) {
    return {
      running: 0,
      done,
      failed,
      pending: 0,
      state: "failed",
      label: "有失败",
      detail: `队列完成，成功 ${done} 个，失败 ${failed} 个。`,
    };
  }
  return {
    running: 0,
    done,
    failed: 0,
    pending: 0,
    state: "done",
    label: "已完成",
    detail: `队列已完成，共 ${done} 个任务。`,
  };
}

function isActiveVideoJobStatus(status) {
  return ["queued", "submitting", "running", "checking", "processing", "pending"].includes(String(status || "").toLowerCase());
}

function queueItemTotal(item) {
  return Math.max(
    Number(item.total || 0),
    Number(item.taskCount || 0),
    Number(item.completed || 0) + Number(item.failed || 0) + Number(item.running || 0) + Number(item.pending || 0),
  );
}

function queueItemCompleted(item) {
  const completed = Number(item.completed || 0);
  if (completed > 0) return completed;
  return String(item.status || "") === "completed" ? queueItemTotal(item) || 1 : 0;
}

function queueItemFailed(item) {
  const failed = Number(item.failed || 0);
  if (failed > 0) return failed;
  return String(item.status || "") === "failed" ? Math.max(1, queueItemTotal(item) - queueItemCompleted(item)) : 0;
}

function updateProgress(value) {
  state.progress = clamp(value, 0, 100);
  $("progressBar").style.width = `${state.progress}%`;
  $("progressText").textContent = `${state.progress}%`;
}

function updateSummary() {
  const selected = selectedTopics().length;
  const industry = clean($("industryInput").value) || "未填写板块";
  $("selectionSummary").textContent = selected ? `已选择 ${selected} 个选题` : "尚未选择选题";
  $("batchHint").textContent = `当前板块：${industry}`;
  const topicsSelectionStatus = $("topicsSelectionStatus");
  if (topicsSelectionStatus) {
    topicsSelectionStatus.textContent = selected ? `已选 ${selected} 个选题` : "尚未选择选题";
  }
  const floatNode = $("selectionFloat");
  if (floatNode) {
    const currentStep = steps[state.stepIndex]?.id || "";
    const shouldShow = selected > 0 && !state.systemViewActive && !state.analyticsViewActive && currentStep === "topics";
    floatNode.classList.toggle("is-hidden", !shouldShow);
  }
}

function readInputDraft() {
  try {
    const draft = JSON.parse(localStorage.getItem(INPUT_DRAFT_STORAGE_KEY) || "{}");
    return draft && typeof draft === "object" ? draft : {};
  } catch {
    return {};
  }
}

function restoreInputDraft() {
  const draft = readInputDraft();
  inputDraftFieldIds.forEach((id) => {
    const field = $(id);
    if (field && Object.prototype.hasOwnProperty.call(draft, id)) {
      if (id === "topicPromptInput" && isForcedJsonTopicPromptDraft(draft[id])) return;
      field.value = draft[id];
    }
  });
  updateSummary();
}

function isForcedJsonTopicPromptDraft(value) {
  const text = String(value || "");
  return text.includes("只输出 JSON") && text.includes("topics 数组") && text.includes("title：短视频选题标题");
}

function saveInputDraft() {
  try {
    const draft = {};
    inputDraftFieldIds.forEach((id) => {
      const field = $(id);
      if (field) draft[id] = field.value;
    });
    localStorage.setItem(INPUT_DRAFT_STORAGE_KEY, JSON.stringify(draft));
  } catch {
    // Browser storage can be unavailable in privacy modes.
  }
}

function restoreUiState() {
  try {
    const saved = JSON.parse(localStorage.getItem(UI_STATE_STORAGE_KEY) || "{}");
    if (!saved || typeof saved !== "object") return;
    const stepIndex = Number(saved.stepIndex);
    if (Number.isInteger(stepIndex)) {
      state.stepIndex = clamp(stepIndex, 0, steps.length - 1);
    }
    state.systemViewActive = saved.systemViewActive === true;
    state.analyticsViewActive = saved.analyticsViewActive === true;
    if (state.analyticsViewActive) state.systemViewActive = false;
    if (saved.videoWorkspaceTab === "single" || saved.videoWorkspaceTab === "queue") {
      state.videoWorkspaceTab = saved.videoWorkspaceTab;
    }
    if (videoTypes.includes(saved.activeVideoType)) {
      state.activeVideoType = saved.activeVideoType;
    }
    if (saved.videoTaskFilter === "all" || videoTypes.includes(saved.videoTaskFilter)) {
      state.videoTaskFilter = saved.videoTaskFilter;
    }
  } catch {
    // Browser storage can be unavailable in privacy modes.
  }
}

function saveUiState() {
  try {
    localStorage.setItem(
      UI_STATE_STORAGE_KEY,
      JSON.stringify({
        stepIndex: state.stepIndex,
        systemViewActive: state.systemViewActive,
        analyticsViewActive: state.analyticsViewActive,
        videoWorkspaceTab: state.videoWorkspaceTab,
        activeVideoType: state.activeVideoType,
        videoTaskFilter: state.videoTaskFilter,
      })
    );
  } catch {
    // Browser storage can be unavailable in privacy modes.
  }
}

function restoreFlowState() {
  try {
    const saved = JSON.parse(localStorage.getItem(FLOW_STATE_STORAGE_KEY) || "{}");
    if (!saved || typeof saved !== "object") return;
    if (Array.isArray(saved.topics)) {
      state.topics = saved.topics.map(normalizeStoredTopic).filter(Boolean);
    }
    if (Array.isArray(saved.scripts)) {
      state.scripts = saved.scripts.map(normalizeStoredScript).filter(Boolean);
    }
    if (saved.hotspots && typeof saved.hotspots === "object") {
      state.hotspots = {
        ...state.hotspots,
        items: normalizeHotspots(saved.hotspots.items),
        lastItems: normalizeHotspots(saved.hotspots.lastItems || saved.hotspots.items),
        autoFetch: Boolean(saved.hotspots.autoFetch),
        count: clamp(Number(saved.hotspots.count || 10), 3, 20),
        status: clean(saved.hotspots.status) || state.hotspots.status,
        source: clean(saved.hotspots.source) || state.hotspots.source,
        fetchedAt: clean(saved.hotspots.fetchedAt),
      };
    }
    const progress = Number(saved.progress);
    if (Number.isFinite(progress)) {
      state.progress = clamp(progress, 0, 100);
    }
    if (saved.videoSettings && typeof saved.videoSettings === "object") {
      const flowSavedAt = videoSettingsTimestamp(saved.videoSettingsSavedAt);
      state.videoSettings = mergeRestoredVideoSettings(saved.videoSettings, { flowSavedAt });
      state.videoSettingsSavedAt = Math.max(flowSavedAt, readVideoDefaultsSavedAt());
    }
    if (saved.druckerJob && typeof saved.druckerJob === "object") {
      restoreStoredDruckerJob(saved.druckerJob);
    }
  } catch {
    // Browser storage can be unavailable in privacy modes.
  }
}

function saveFlowState() {
  try {
    localStorage.setItem(
      FLOW_STATE_STORAGE_KEY,
      JSON.stringify({
        topics: state.topics,
        scripts: state.scripts,
        hotspots: {
          items: normalizeHotspots(state.hotspots.items),
          lastItems: normalizeHotspots(state.hotspots.lastItems),
          autoFetch: Boolean(state.hotspots.autoFetch),
          count: currentHotspotCount(),
          status: state.hotspots.status,
          source: state.hotspots.source,
          fetchedAt: state.hotspots.fetchedAt,
        },
        progress: state.progress,
        videoSettings: state.videoSettings,
        videoSettingsSavedAt: videoSettingsTimestamp(state.videoSettingsSavedAt),
        druckerJob: serializableDruckerJob(),
      })
    );
  } catch {
    // Browser storage can be unavailable in privacy modes.
  }
}

function serializableDruckerJob() {
  const jobs = {};
  Object.entries(state.druckerJob.jobs || {}).forEach(([scriptId, job]) => {
    if (!job || typeof job !== "object") return;
    jobs[scriptId] = {
      scriptId: String(job.scriptId || scriptId),
      title: String(job.title || ""),
      itemIndex: Number(job.itemIndex || 0),
      status: String(job.status || ""),
      label: String(job.label || ""),
      detail: String(job.detail || ""),
      kind: String(job.kind || ""),
      videoType: String(job.videoType || ""),
      draftBatchId: String(job.draftBatchId || ""),
      contentFingerprint: String(job.contentFingerprint || ""),
      launchSource: String(job.launchSource || ""),
      launchedAt: Number(job.launchedAt || 0),
      jobId: String(job.jobId || ""),
      outputDir: String(job.outputDir || ""),
      outputPath: String(job.outputPath || ""),
      failureReason: String(job.failureReason || ""),
      steps: Array.isArray(job.steps) ? job.steps : [],
    };
  });
  return {
    id: state.druckerJob.id || null,
    status: String(state.druckerJob.status || "idle"),
    outputDir: String(state.druckerJob.outputDir || ""),
    jobs,
  };
}

function restoreStoredDruckerJob(savedJob) {
  state.druckerJob.id = savedJob.id || null;
  state.druckerJob.status = String(savedJob.status || "idle");
  state.druckerJob.outputDir = String(savedJob.outputDir || "");
  state.druckerJob.jobs = {};
  Object.entries(savedJob.jobs || {}).forEach(([scriptId, job]) => {
    if (!job || typeof job !== "object") return;
    const id = String(job.scriptId || scriptId);
    const restored = {
      scriptId: id,
      title: String(job.title || ""),
      itemIndex: Number(job.itemIndex || 0),
      status: String(job.status || "waiting"),
      label: String(job.label || ""),
      detail: String(job.detail || ""),
      kind: String(job.kind || ""),
      videoType: String(job.videoType || ""),
      draftBatchId: String(job.draftBatchId || ""),
      contentFingerprint: String(job.contentFingerprint || ""),
      launchSource: String(job.launchSource || ""),
      launchedAt: Number(job.launchedAt || 0),
      jobId: String(job.jobId || ""),
      outputDir: String(job.outputDir || ""),
      outputPath: String(job.outputPath || ""),
      failureReason: String(job.failureReason || ""),
      steps: Array.isArray(job.steps) ? job.steps : [],
    };
    const script = state.scripts.find((item) => item.id === id);
    if (script && videoJobMatchesScript(restored, script)) {
      state.druckerJob.jobs[id] = restored;
    }
  });
  state.scripts.forEach((script) => {
    const job = state.druckerJob.jobs?.[script.id];
    if (!job || !videoJobMatchesScript(job, script)) return;
    script.jobId = job.jobId || script.jobId || "";
    script.outputPath = job.outputPath || script.outputPath || "";
    script.failureReason = job.failureReason || script.failureReason || "";
    if (isDruckerDone(job.status)) {
      script.status = "done";
    } else if (isDruckerFailed(job.status)) {
      script.status = "failed";
    } else if (job.status && job.status !== "waiting") {
      script.status = "running";
    }
  });
}

function resumeSavedVideoJobs() {
  const jobs = Object.values(state.druckerJob.jobs || {});
  if (!jobs.length) return;
  updateDruckerBatchSummary();
  renderDruckerJobList();
  renderResults();
  updateMetrics();
  const hasQueryableJob = jobs.some((job) => job.jobId && !isDruckerDone(job.status));
  if (hasQueryableJob) {
    updateDruckerJobStatus("checking", "恢复生成进度", "已从本地记录恢复任务，正在继续查询视频进度。");
    startDruckerPolling();
  }
}

async function recoverRecentVideoJobs() {
  if (!state.scripts.length || hasActiveDruckerJobs()) return;
  const currentJobs = Object.values(state.druckerJob.jobs || {});
  if (currentJobs.some((job) => job.jobId)) return;
  try {
    const response = await fetch("/api/video/task-records", { cache: "no-store" });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || `HTTP ${response.status}`);
    const records = Array.isArray(data.records) ? data.records : [];
    const matches = matchRecentVideoRecordsToScripts(records, state.scripts);
    const matchedCount = matches.filter(Boolean).length;
    const minimumMatches = state.scripts.length === 1 ? 1 : Math.min(2, state.scripts.length);
    if (matchedCount < minimumMatches) return;

    state.druckerJob.jobs = {};
    matches.forEach((record, index) => {
      if (!record) return;
      const script = state.scripts[index];
      const status = String(record.status || "running");
      const kind = normalizeRecordVideoKind(record.taskType || clientVideoKind(script.videoType));
      const submission = videoRecordSubmission(record);
      const clientTask = submission?.clientTask || {};
      const failed = isDruckerFailed(status);
      const done = isDruckerDone(status);
      state.druckerJob.jobs[script.id] = {
        scriptId: script.id,
        title: script.title,
        status,
        label: done ? "已完成" : failed ? "有失败" : "生成中",
        detail: record.message || "",
        kind,
        videoType: script.videoType || videoTypeFromRecordKind(kind),
        draftBatchId: clean(clientTask.draftBatchId),
        contentFingerprint: clean(clientTask.itemFingerprints?.[index]),
        launchSource: clean(clientTask.launchSource),
        launchedAt: Number(clientTask.requestedAt || 0),
        itemIndex: 1,
        jobId: String(record.jobId || ""),
        outputDir: String(record.outputDir || ""),
        outputPath: "",
        failureReason: failed ? cleanFailureText(record.message || "本地视频引擎返回失败状态") : "",
        steps: [],
      };
      script.status = done ? "done" : failed ? "failed" : "running";
      script.jobId = String(record.jobId || "");
      script.failureReason = failed ? cleanFailureText(record.message || "") : "";
    });
    const jobs = Object.values(state.druckerJob.jobs || {});
    const firstJob = jobs.find((job) => job.jobId) || jobs[0];
    state.druckerJob.id = firstJob?.jobId || null;
    state.druckerJob.outputDir = firstJob?.outputDir || "";
    state.druckerJob.status = jobs.some((job) => !isDruckerDone(job.status) && !isDruckerFailed(job.status)) ? "running" : "idle";
    saveFlowState();
    updateDruckerJobStatus("checking", "已恢复生成进度", `已从本地视频引擎恢复 ${matchedCount}/${state.scripts.length} 条任务。`);
    updateDruckerBatchSummary();
    renderDruckerJobList();
    renderResults();
    updateMetrics();
    if (jobs.some((job) => job.jobId && !isDruckerDone(job.status) && !isDruckerFailed(job.status))) {
      startDruckerPolling();
    }
    logEvent("已恢复视频任务", `从本地视频引擎记录恢复 ${matchedCount} 条任务。`);
  } catch (error) {
    logEvent("恢复视频任务失败", error.message || "没有读取到本地视频引擎任务记录。");
  }
}

function matchRecentVideoRecordsToScripts(records, scripts) {
  const candidates = records
    .filter((record) => record?.jobId && isRecoverableRecordStatus(record.status))
    .slice()
    .sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0));
  const used = new Set();
  return scripts.map((script) => {
    const scriptKind = clientVideoKind(script.videoType);
    const index = candidates.findIndex((record) => {
      if (used.has(record.recordId || record.jobId)) return false;
      if (normalizeRecordVideoKind(record.taskType) !== scriptKind) return false;
      return videoRecordMatchesDraft(record, script, scripts.indexOf(script));
    });
    if (index < 0) return null;
    const record = candidates[index];
    used.add(record.recordId || record.jobId);
    return record;
  });
}

function recordMatchesScript(record, script) {
  const haystack = normalizeMatchText(`${record.summary || ""} ${record.title || ""}`);
  const content = normalizeMatchText(script.content || "");
  const title = normalizeMatchText(script.title || "");
  const contentKey = content.slice(0, 36);
  const titleKey = title.slice(0, 24);
  if (contentKey.length >= 16 && haystack.includes(contentKey)) return true;
  if (titleKey.length >= 12 && haystack.includes(titleKey)) return true;
  return false;
}

function normalizeMatchText(value) {
  return String(value || "").replace(/\s+/g, "").trim();
}

function isRecoverableRecordStatus(status) {
  const value = String(status || "").toLowerCase();
  return ["queued", "running", "completed", "finished", "done", "success", "failed", "error", "finished_with_errors", "finished_with_cancelled"].includes(value);
}

function normalizeRecordVideoKind(taskType) {
  const value = String(taskType || "").toLowerCase();
  if (!value) return "";
  if (value.includes("mix") || value.includes("仿真") || value.includes("混剪")) return "mix";
  if (value.includes("ppt")) return "ppt";
  if (value.includes("drucker")) return "drucker";
  return "spoken";
}

function videoTypeFromRecordKind(kind) {
  if (kind === "ppt") return "PPT 风格";
  if (kind === "drucker") return "德鲁克";
  if (kind === "mix") return "仿真混剪";
  return "口播视频";
}

function normalizeStoredTopic(topic) {
  if (!topic || typeof topic !== "object") return null;
  return {
    id: String(topic.id || `topic_${Date.now()}`),
    title: String(topic.title || ""),
    angle: String(topic.angle || ""),
    reason: String(topic.reason || topic.angle || ""),
    audience: String(topic.audience || ""),
    selected: Boolean(topic.selected),
    heat: Number.isFinite(Number(topic.heat)) ? Number(topic.heat) : 80,
    hotspot: normalizeHotspot(topic.hotspot),
    hotspotSummary: String(topic.hotspotSummary || ""),
    raw: String(topic.raw || topic.title || ""),
  };
}

function normalizeStoredScript(script) {
  if (!script || typeof script !== "object") return null;
  const hasTaskIdentity = Boolean(clean(script.draftBatchId) && clean(script.contentFingerprint));
  const normalized = {
    ...script,
    title: String(script.title || ""),
    subtitle: String(script.subtitle || ""),
    content: String(script.content || ""),
  };
  const draftBatchId = hasTaskIdentity ? clean(script.draftBatchId) : createVideoDraftBatchId();
  const contentFingerprint = hasTaskIdentity ? clean(script.contentFingerprint) : videoScriptFingerprint(normalized);
  return {
    id: String(script.id || `script_${Date.now()}`),
    topicId: String(script.topicId || ""),
    title: normalized.title,
    subtitle: normalized.subtitle,
    content: normalized.content,
    videoType: videoTypes.includes(script.videoType) ? script.videoType : videoTypes[0],
    voice: String(script.voice || "默认知性男声"),
    cover: String(script.cover || "商务可信封面"),
    coverText: String(script.coverText || ""),
    aiEditOverride: script.aiEditOverride?.mode === "custom" ? cloneVideoSettings(script.aiEditOverride) : { mode: "inherit" },
    draftBatchId,
    contentFingerprint,
    status: hasTaskIdentity ? String(script.status || "waiting") : "waiting",
    jobId: hasTaskIdentity ? script.jobId || "" : "",
    outputPath: hasTaskIdentity ? script.outputPath || "" : "",
    citations: Array.isArray(script.citations) ? script.citations : [],
    hotspot: normalizeHotspot(script.hotspot),
    hotspotSummary: String(script.hotspotSummary || ""),
  };
}

function mergePlainObjects(base, saved) {
  const merged = { ...base };
  Object.entries(saved || {}).forEach(([key, value]) => {
    if (value && typeof value === "object" && !Array.isArray(value) && base[key] && typeof base[key] === "object") {
      merged[key] = { ...base[key], ...value };
      return;
    }
    merged[key] = value;
  });
  return merged;
}

function bindTextareaPersistence(root = document) {
  if (!textareaSizeObserver && window.ResizeObserver) {
    textareaSizeObserver = new ResizeObserver((entries) => {
      entries.forEach((entry) => saveTextareaSize(entry.target));
    });
  }
  root.querySelectorAll("textarea").forEach((textarea) => {
    restoreTextareaSize(textarea);
    expandTextareaToContent(textarea, { preserveCurrentHeight: true });
    if (textarea.dataset.textareaSizeBound === "1") return;
    textarea.dataset.textareaSizeBound = "1";
    textarea.addEventListener("input", () => {
      expandTextareaToContent(textarea);
      saveTextareaSize(textarea);
    });
    textarea.addEventListener("change", () => saveTextareaSize(textarea));
    textarea.addEventListener("mouseup", () => saveTextareaSize(textarea));
    textarea.addEventListener("pointerup", () => saveTextareaSize(textarea));
    textareaSizeObserver?.observe(textarea);
  });
}

function readTextareaSizes() {
  try {
    const sizes = JSON.parse(localStorage.getItem(TEXTAREA_SIZE_STORAGE_KEY) || "{}");
    return sizes && typeof sizes === "object" ? sizes : {};
  } catch {
    return {};
  }
}

function textareaSizeKey(textarea) {
  if (!textarea) return "";
  if (textarea.id) return `id:${textarea.id}`;
  if (textarea.dataset.scriptEdit) return `script:${textarea.dataset.scriptEdit}`;
  if (textarea.dataset.modeText) return `mode:${textarea.dataset.modeText}`;
  return "";
}

function restoreTextareaSize(textarea) {
  const key = textareaSizeKey(textarea);
  if (!key) return;
  const size = readTextareaSizes()[key];
  const height = Number(size?.height);
  const maxHeight = shouldAutoExpandTextarea(textarea) ? 20000 : 1600;
  if (Number.isFinite(height) && height >= 80 && height <= maxHeight) {
    textarea.style.height = `${height}px`;
  }
}

function shouldAutoExpandTextarea(textarea) {
  return textarea?.dataset?.autoExpand === "script";
}

function expandTextareaToContent(textarea, options = {}) {
  if (!shouldAutoExpandTextarea(textarea)) return;
  const currentHeight = options.preserveCurrentHeight ? textarea.getBoundingClientRect().height : 0;
  textarea.style.overflowY = "hidden";
  textarea.style.height = "auto";
  const nextHeight = Math.max(Math.ceil(textarea.scrollHeight) + 2, Math.ceil(currentHeight), 220);
  textarea.style.height = `${nextHeight}px`;
}

function saveTextareaSize(textarea) {
  const key = textareaSizeKey(textarea);
  if (!key) return;
  const height = Math.round(textarea.getBoundingClientRect().height);
  if (!Number.isFinite(height) || height < 80) return;
  try {
    const sizes = readTextareaSizes();
    sizes[key] = { height };
    localStorage.setItem(TEXTAREA_SIZE_STORAGE_KEY, JSON.stringify(sizes));
  } catch {
    // Browser storage can be unavailable in privacy modes.
  }
}

function focusEventLog(item) {
  const log = $("eventLog");
  if (!log || Date.now() - lastUserActionAt > 5000) return;
  log.scrollTo({ top: 0, behavior: "smooth" });
  const card = log.closest(".insight-card");
  card?.classList.remove("is-event-focus");
  requestAnimationFrame(() => card?.classList.add("is-event-focus"));
  window.setTimeout(() => card?.classList.remove("is-event-focus"), 1600);
  item.classList.add("is-new");
  window.setTimeout(() => item.classList.remove("is-new"), 1800);
}

function showActionToast(title, detail = "") {
  if (Date.now() - lastUserActionAt > 5000) return;
  let toast = document.querySelector(".action-toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.className = "action-toast";
    toast.setAttribute("role", "status");
    toast.setAttribute("aria-live", "polite");
    document.body.appendChild(toast);
  }
  toast.innerHTML = `<strong>${escapeHtml(title)}</strong>${detail ? `<span>${escapeHtml(detail)}</span>` : ""}`;
  toast.classList.remove("is-visible");
  window.clearTimeout(toastDismissTimer);
  requestAnimationFrame(() => toast.classList.add("is-visible"));
  toastDismissTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 2800);
}

function logEvent(title, detail, options = {}) {
  const log = $("eventLog");
  if (!options.skipRecentEvent && log) {
    log.insertAdjacentHTML("afterbegin", renderRecentEventItem({ title, detail, timestamp: Date.now() }));
    const item = log.querySelector(".event-item");
    syncRecentEventEmptyState();
    updateRecentEventPreview();
    if (item) focusEventLog(item);
  }
  const toastDetail = Object.prototype.hasOwnProperty.call(options, "toastDetail") ? options.toastDetail : detail;
  showActionToast(options.toastTitle || title, toastDetail);
}

function syncRecentEventEmptyState() {
  const log = $("eventLog");
  if (!log) return;
  const empty = log.querySelector(".event-log-empty");
  if (log.querySelector(".event-item")) {
    empty?.remove();
    return;
  }
  if (empty) return;
  const message = document.createElement("div");
  message.className = "event-log-empty";
  message.textContent = "暂无最近事件。";
  log.append(message);
}

function updateRecentEventPreview() {
  const preview = $("recentEventPreview");
  const log = $("eventLog");
  if (!preview || !log) return;
  const latest = log.querySelector(".event-item");
  preview.innerHTML = latest ? latest.innerHTML : "暂无最近事件。";
}

function selectedTopics() {
  return state.topics.filter((topic) => topic.selected);
}

function resetFlow() {
  state.stepIndex = 0;
  state.systemViewActive = false;
  state.analyticsViewActive = false;
  state.topics = [];
  state.scripts = [];
  state.videoSettings = getVideoDefaultSettings();
  state.videoSettingsSavedAt = readVideoDefaultsSavedAt();
  state.running = false;
  state.topicsGenerating = false;
  state.scriptsGenerating = false;
  state.hotspots.items = [];
  state.hotspots.lastItems = [];
  state.hotspots.fetching = false;
  state.hotspots.count = 10;
  state.hotspots.fetchedAt = "";
  state.hotspots.status = state.hotspots.autoFetch ? "已清空热点；生成选题前会重新抓取。" : "尚未抓取热点；不影响手动生成。";
  state.publish.autoSubmitted = false;
  state.publish.jobId = "";
  try {
    localStorage.removeItem(UI_STATE_STORAGE_KEY);
    localStorage.removeItem(FLOW_STATE_STORAGE_KEY);
    localStorage.removeItem(TEXTAREA_SIZE_STORAGE_KEY);
  } catch {
    // Browser storage can be unavailable in privacy modes.
  }
  updateProgress(0);
  logEvent("流程已重置", "已清空本次原型数据。");
  renderAll();
}

function emptyState(title, detail, badge = "空状态", badgeClass = "waiting") {
  return `
    <div class="script-card">
      <div class="script-card-head">
        <strong>${escapeHtml(title)}</strong>
        <span class="state-badge ${escapeHtml(badgeClass)}">${escapeHtml(badge)}</span>
      </div>
      <p>${escapeHtml(detail)}</p>
    </div>`;
}

function clean(value) {
  return String(value || "").trim();
}

function normalizeCoverRatios(raw) {
  const allowed = ["1:1", "3:4", "4:3", "16:9", "9:16"];
  const values = Array.isArray(raw) ? raw : [];
  const ratios = values.map((item) => clean(item)).filter((item, index, list) => allowed.includes(item) && list.indexOf(item) === index);
  return ratios.length ? ratios : ["9:16"];
}

function normalizeCoverStyles(raw) {
  const values = Array.isArray(raw) ? raw : [];
  return values
    .map((item) => {
      if (!item || typeof item !== "object") return null;
      const id = clean(item.id);
      if (!id) return null;
      const count = clamp(Number(item.count || 1) || 1, 1, 20);
      return { id, count };
    })
    .filter(Boolean);
}

function coverStyleOptions() {
  return Array.isArray(state.coverResources?.styles) ? state.coverResources.styles : [];
}

function defaultCoverConfig(videoType = state.activeVideoType) {
  const key = settingsKeyForVideoType(videoType);
  const modeDefaults = defaultVideoSettings[key] || {};
  const defaults = state.coverResources?.defaults || {};
  const styles = normalizeCoverStyles(modeDefaults.coverStyles || defaults.styles);
  const firstStyle = coverStyleOptions()[0];
  return {
    aspectRatios: normalizeCoverRatios(modeDefaults.coverAspectRatios || defaults.aspectRatios),
    styles: styles.length ? styles : (firstStyle ? [{ id: firstStyle.id, count: 1 }] : []),
  };
}

function coverConfigFromSettings(settings = {}, videoType = state.activeVideoType) {
  const defaults = defaultCoverConfig(videoType);
  const styles = normalizeCoverStyles(settings.coverStyles);
  return {
    enabled: Boolean(settings.coverEnabled),
    aspectRatios: normalizeCoverRatios(settings.coverAspectRatios || defaults.aspectRatios),
    styles: styles.length ? styles : defaults.styles,
    text: clean(settings.coverText || ""),
  };
}

function coverStyleName(styleId) {
  const style = coverStyleOptions().find((item) => clean(item.id) === clean(styleId));
  return style?.name || styleId || "封面风格";
}

function coverSummary(settings = {}, videoType = state.activeVideoType) {
  const config = coverConfigFromSettings(settings, videoType);
  if (!config.enabled) return "不生成封面";
  const ratios = config.aspectRatios.join(" / ");
  if (!config.styles.length) return `${ratios}，未选择风格`;
  const styleText = config.styles.map((item) => `${coverStyleName(item.id)} ${item.count}张`).join("；");
  const textHint = config.text ? `｜文字：${config.text}` : "";
  return `${styleText}｜${ratios}${textHint}`;
}

function renderTaskCoverSetting(script) {
  const settings = state.videoSettings[settingsKeyForVideoType(script.videoType)] || {};
  const config = coverConfigFromSettings(settings, script.videoType);
  if (!config.enabled) {
    return `
      <div class="video-row-note task-cover-note is-disabled">
        <span>封面设置</span>
        <strong>未开启封面，不生成</strong>
      </div>`;
  }
  const defaultText = config.text ? `默认：${config.text}` : "不填则 AI 总结本条封面文字";
  const styleText = config.styles.length
    ? `${config.styles.map((item) => `${coverStyleName(item.id)} ${item.count}张`).join("；")}｜${config.aspectRatios.join(" / ")}`
    : `${config.aspectRatios.join(" / ")}，未选择风格`;
  return `
    <label class="task-cover-field">
      <span>封面文字</span>
      <div class="task-cover-input-row">
        <input data-script-cover-text="${escapeHtml(script.id)}" type="text" value="${escapeHtml(script.coverText || "")}" placeholder="${escapeHtml(defaultText)}" />
        <small>${escapeHtml(styleText)}</small>
      </div>
    </label>`;
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function escapeHtml(value) {
  return String(value || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function toLocalDateTime(date) {
  const offset = date.getTimezoneOffset();
  const local = new Date(date.getTime() - offset * 60 * 1000);
  return local.toISOString().slice(0, 16);
}

function renderVideoModes() {
  const target = $("videoModeSelector");
  if (!target) return;
  const activeItems = videoTypes.map((type) => {
    const meta = videoModeMeta[type] || {};
    const count = state.scripts.filter((script) => script.videoType === type).length;
    return `
      <button class="video-type-option ${state.activeVideoType === type ? "is-active" : ""}" data-video-task-filter="${escapeHtml(type)}" type="button">
        <span>${escapeHtml(meta.tag || "视频")}</span>
        <strong>${escapeHtml(type)}</strong>
        <small>${count} 条待生成</small>
      </button>`;
  }).join("");
  const comingSoonItems = upcomingVideoTypes.map((type) => `
      <button class="video-type-option is-coming-soon" disabled aria-disabled="true" type="button">
        <span>待开发</span>
        <strong>${escapeHtml(type)}</strong>
        <small>暂不支持生成</small>
      </button>`).join("");
  target.innerHTML = `
    <aside class="video-type-panel">
      <div class="video-type-head">
        <strong>视频形式</strong>
        <span>选择一种形式后，中间只显示它需要的输入和配置。</span>
      </div>
      <div class="video-type-list">
        ${activeItems}
        ${comingSoonItems}
      </div>
      <button class="video-task-all-button ${state.videoTaskFilter === "all" ? "is-active" : ""}" data-video-task-filter="all" type="button">
        查看全部任务 <strong>${state.scripts.length}</strong>
      </button>
    </aside>`;
}

function videoGenerationCountText(total, done, failed, running) {
  const safeTotal = Math.max(Number(total || 0), 0);
  const safeDone = Math.max(Number(done || 0), 0);
  const safeFailed = Math.max(Number(failed || 0), 0);
  const safeRunning = Math.max(Number(running || 0), 0);
  if (safeRunning) {
    const currentIndex = Math.min(safeDone + safeFailed + 1, safeTotal);
    return `正在生成 ${Math.max(currentIndex, 1)} / ${safeTotal} 条`;
  }
  if (safeFailed) return `${safeFailed} 条生成异常`;
  if (safeTotal && safeDone >= safeTotal) return `${safeDone} 条已完成`;
  if (!safeTotal) return "暂无待生成任务";
  const waiting = Math.max(safeTotal - safeDone - safeFailed, 0);
  if (safeDone) return `已完成 ${safeDone} · 待生成 ${waiting}`;
  return `等待生成 ${waiting} 条`;
}

function videoGenerationStepFallback(job = {}, type = "视频", statusKey = "waiting") {
  const currentStep = String(job?.currentStep || "").trim();
  const label = String(job?.label || "").trim();
  const detail = String(job?.detail || "").trim();
  const jobHint = currentStep || (label && label !== "生成中" ? label : detail || label);
  if (jobHint) return jobHint.startsWith("当前步骤：") ? jobHint : `当前步骤：${jobHint}`;
  if (statusKey === "running") return `当前步骤：${type}`;
  if (statusKey === "failed") return "当前步骤：查看失败详情";
  if (statusKey === "success") return "当前步骤：已完成";
  return "当前步骤：等待开始";
}

function videoCoverReadinessDisplay(config = {}) {
  if (!config.enabled) {
    return { state: "未开启", style: "不生成", count: "0 张", ratio: "—" };
  }
  return {
    state: "已开启",
    style: config.styleText || "未选择",
    count: `${Math.max(Number(config.count || 0), 0)} 张`,
    ratio: config.ratio || "未设置",
  };
}

function videoModeActionState(type, taskCount, configIssue = "") {
  const hasTasks = Math.max(Number(taskCount || 0), 0) > 0;
  return {
    generateDisabled: !hasTasks || Boolean(configIssue),
    saveDisabled: false,
    generateTitle: !hasTasks
      ? `当前没有${type}任务，请先输入文案`
      : configIssue
        ? `${configIssue}，请先到开发者配置补充`
        : "",
    saveTitle: hasTasks ? "" : `当前没有${type}任务，点击后会提示补充文案`,
  };
}

function videoJobProgressFraction(job = {}) {
  if (isDruckerDone(job.status)) return 1;
  const explicitProgress = [job.progress, job.percent, job.percentage]
    .map((value) => Number.parseFloat(value))
    .find((value) => Number.isFinite(value));
  if (Number.isFinite(explicitProgress)) {
    return clamp(explicitProgress > 1 ? explicitProgress / 100 : explicitProgress, 0, 1);
  }
  const steps = displayTaskSteps(job);
  if (!steps.length) return 0;
  const doneSteps = steps.filter((step) => step.status === "done").length;
  const runningWeight = steps.some((step) => step.status === "running") ? 0.5 : 0;
  return clamp((doneSteps + runningWeight) / steps.length, 0, 1);
}

function renderVideoGenerationStatusStrip(type) {
  const currentScripts = modeScripts(type);
  const jobs = currentScripts.map((script) => {
    const job = state.druckerJob.jobs?.[script.id] || {};
    return videoJobMatchesScript(job, script) ? job : {};
  });
  const runningJobs = jobs.filter((job) => job.status && !isDruckerDone(job.status) && !isDruckerFailed(job.status));
  const done = jobs.filter((job) => isDruckerDone(job.status)).length;
  const failedJobs = jobs.filter((job) => isDruckerFailed(job.status));
  const failed = failedJobs.length;
  const running = runningJobs.length;
  const total = currentScripts.length;
  const progress = total
    ? Math.round(currentScripts.reduce((sum, script) => {
      const job = state.druckerJob.jobs?.[script.id] || {};
      return sum + videoJobProgressFraction(videoJobMatchesScript(job, script) ? job : {});
    }, 0) / total * 100)
    : 0;
  const focusJob = runningJobs[0] || failedJobs[0] || jobs.find((job) => isDruckerDone(job.status));
  const currentStep = focusJob ? taskStepSummary(focusJob) : "";
  const statusKey = running ? "running" : failed ? "failed" : total && done >= total ? "success" : "waiting";
  const statusLabel = running ? "生成中" : failed ? "有异常" : statusKey === "success" ? "已完成" : "待生成";
  const countText = videoGenerationCountText(total, done, failed, running);
  const stepText = currentStep || videoGenerationStepFallback(focusJob, type, statusKey);
  const resultFilter = running ? "running" : failed ? "failed" : statusKey === "success" ? "success" : "all";
  const resultButtonLabel = running ? "查看详细进度" : failed ? "查看失败详情" : statusKey === "success" ? "查看生成结果" : "查看任务结果";
  return `
    <section class="video-generation-status-strip is-${statusKey}" aria-label="当前视频生成状态">
      <div class="video-generation-status-main">
        <div class="video-generation-status-copy">
          <span class="video-generation-state is-${statusKey}">${escapeHtml(statusLabel)}</span>
          <strong>${escapeHtml(countText)}</strong>
          <span class="video-generation-current-step">${escapeHtml(stepText)}</span>
          <b>${progress}%</b>
          <span>已完成 ${done}</span>
          <span>失败 ${failed}</span>
        </div>
        <div class="video-generation-strip-actions">
          <button class="ghost-btn" data-view-video-results="${escapeHtml(resultFilter)}" type="button">${escapeHtml(resultButtonLabel)}</button>
          ${running ? `<button class="ghost-btn danger-btn" data-cancel-active-video type="button">取消生成</button>` : ""}
        </div>
      </div>
      <div class="video-progress-bar"><span style="width:${progress}%"></span></div>
    </section>`;
}

function renderVideoGenerateAside(type, meta, settings) {
  const summary = videoConfigSummary();
  const configIssue = videoConfigIssue(type, summary);
  const editIssue = aiEditServiceIssue(type, settings);
  const currentScripts = modeScripts(type);
  const total = currentScripts.length;
  const hasTasks = total > 0;
  const actionState = videoModeActionState(type, total, configIssue || editIssue);
  const firstScript = currentScripts[0] || {};
  const selectedTitle = clean(firstScript.title) || clean(firstScript.content).slice(0, 56) || "还没有选择文案";
  const selectedChars = currentScripts.reduce((sum, script) => sum + textCharCount(script.content), 0);
  const videoRatio = clean(settings.aspectRatio) || (["PPT 风格", "德鲁克"].includes(type) ? "16:9" : clean(settings.defaultImgVideoRatio) || "按任务设置");
  const materialPath = clean(settings.mediaPath || settings.backgroundPath);
  const materialState = materialPath ? "已选择" : type === "PPT 风格" ? "自动生成" : type === "仿真混剪" ? "按任务配置" : "未选择";
  const audioPath = clean(settings.referenceAudioPath || settings.runninghubReferenceAudio);
  const coverConfig = coverConfigFromSettings(settings, type);
  const coverStyleText = coverConfig.styles.length
    ? coverConfig.styles.map((item) => coverStyleName(item.id)).join(" / ")
    : "未选择";
  const coverCount = coverConfig.styles.reduce((sum, item) => sum + Number(item.count || 1), 0);
  const coverRatio = coverConfig.aspectRatios.join(" / ") || "未设置";
  const coverDisplay = videoCoverReadinessDisplay({
    enabled: coverConfig.enabled,
    styleText: coverStyleText,
    count: coverCount,
    ratio: coverRatio,
  });

  return `
    <aside class="video-generate-aside">
      <section class="video-run-card">
        <div class="video-run-head">
          <span class="stage-pill">${escapeHtml(meta.tag || "视频")}</span>
          <strong>生成前检查</strong>
          <p>${escapeHtml(type)}：确认文案、配置和封面后再生成。</p>
        </div>
        <div class="video-readiness-list">
          <div class="video-readiness-item ${hasTasks ? "is-ok" : "is-warn"}" data-video-readiness-scripts>
            <div class="video-readiness-heading">
              <span data-video-readiness-label>${hasTasks ? "已选文案" : "缺少文案"}</span>
              <strong data-video-readiness-count>${total} 条 · ${selectedChars} 字</strong>
            </div>
            <p class="video-readiness-title" data-video-readiness-title>${escapeHtml(selectedTitle)}</p>
          </div>
          <div class="video-readiness-item video-readiness-config ${configIssue ? "is-warn" : "is-ok"}">
            <div>
              <span>配置</span>
              <strong>${configIssue ? "需要处理" : "已加载"}</strong>
              ${configIssue ? `<small>${escapeHtml(configIssue)}</small>` : `
                <div class="video-readiness-detail-grid">
                  <span><small>视频形式</small><strong>${escapeHtml(type)}</strong></span>
                  <span><small>视频比例</small><strong>${escapeHtml(videoRatio)}</strong></span>
                  <span><small>默认素材</small><strong>${escapeHtml(materialState)}</strong></span>
                  <span><small>参考音频</small><strong>${audioPath ? "已选择" : "未选择"}</strong></span>
                </div>`}
            </div>
            <button class="mini-btn" data-open-developer-video-config type="button">开发者配置</button>
          </div>
          ${settingsKeyForVideoType(type) === "spoken" ? `<button class="video-readiness-item ai-edit-readiness-summary ${normalizeClientAiEditSettings(settings.aiEdit).enabled ? "is-ok" : ""}" data-open-ai-edit-drawer type="button"><span>AI 精剪</span><strong>${aiEditEscape(spokenAiEditSummary(currentScripts, settings.aiEdit))}</strong><small>设置每一条 ›</small></button>` : ""}
          <div class="video-readiness-item">
            <span>封面</span>
            <div class="video-readiness-detail-grid">
              <span><small>封面生成</small><strong>${coverDisplay.state}</strong></span>
              <span><small>风格</small><strong>${escapeHtml(coverDisplay.style)}</strong></span>
              <span><small>数量</small><strong>${escapeHtml(coverDisplay.count)}</strong></span>
              <span><small>比例</small><strong>${escapeHtml(coverDisplay.ratio)}</strong></span>
            </div>
          </div>
        </div>
        ${editIssue ? `<section class="ai-edit-preflight-block" role="alert"><strong>AI 精剪暂时不能生成</strong><p>${aiEditEscape(editIssue)}</p><div><button class="mini-btn" data-open-ai-edit-config type="button">去配置</button><button class="ghost-btn" data-disable-ai-edit type="button">关闭 AI 精剪并继续生成原始版</button></div></section>` : ""}
        <div class="video-generation-summary">
          <span>本次生成摘要</span>
          <div><small>预计生成</small><strong data-video-generation-total>${total} 个视频</strong></div>
          <p>完成后可在“任务结果”查看</p>
        </div>
        <label class="field-card single-project-name video-batch-project-name">
          <span>批量项目名称</span>
          <input id="queueProjectNameSingle" placeholder="例如 口播-跨境电商选题" />
          <small>需要批量跑多个项目时，先保存到批量项目。</small>
        </label>
        <div class="single-action-buttons video-primary-actions">
          <button class="primary-btn" data-generate-current-video type="button" ${actionState.generateDisabled ? "disabled" : ""} title="${escapeHtml(actionState.generateTitle)}">生成当前视频</button>
          <button class="ghost-btn" data-save-to-queue type="button" ${actionState.saveDisabled ? "disabled" : ""} title="${escapeHtml(actionState.saveTitle)}">保存到批量项目</button>
        </div>
      </section>
    </aside>`;
}

function renderVideoModePanel() {
  const panel = $("videoModePanel");
  if (!panel) return;
  const statusSlot = $("videoGenerationStatusStrip");
  const meta = videoModeMeta[state.activeVideoType] || videoModeMeta["口播视频"] || {};
  const settings = currentModeSettings();
  const configSummary = videoConfigSummary();
  if (statusSlot) statusSlot.innerHTML = renderVideoGenerationStatusStrip(state.activeVideoType);
  panel.innerHTML = `
    <div class="video-mode-board">

      <div class="mode-config-panel">
        ${renderUserVideoSettingsBlock(state.activeVideoType, settings)}
        ${renderModeWorkflowBlocks(state.activeVideoType, settings, configSummary)}
      </div>
      ${renderVideoGenerateAside(state.activeVideoType, meta, settings)}
    </div>
    ${renderDeveloperVideoConfigDrawer(state.activeVideoType, settings, configSummary)}`;
  bindModeConfigEvents();
  renderSpokenAiEditDrawerHost();
}

function renderVideoTaskTable() {
  const table = $("videoTable");
  if (!table) return;
  if (!state.scripts.length) {
    table.innerHTML = emptyState("还没有可配置的视频任务", "先生成文案，再进入视频生成选择模式。");
    return;
  }
  const savedFilter = state.videoTaskFilter || state.activeVideoType;
  const filter = savedFilter === "all" ? "all" : state.activeVideoType;
  if (state.videoTaskFilter !== filter) state.videoTaskFilter = filter;
  const filteredScripts = filter === "all" ? state.scripts : state.scripts.filter((script) => script.videoType === filter);
  const filterLabel = filter === "all" ? "全部任务" : `${filter}任务`;
  const list = filteredScripts.length
    ? filteredScripts.map(renderVideoOverviewRow).join("")
    : `<p class="task-filter-empty">当前没有${escapeHtml(filter)}任务，可以切到“全部”查看，或在任务里把视频形式改成这个模式。</p>`;
  table.innerHTML = `
    <section class="mode-task-section">
      <div class="mode-section-head">
        <div>
          <h4>视频任务列表</h4>
          <p>${escapeHtml(filterLabel)}：${filteredScripts.length}/${state.scripts.length} 条。每条文案可单独设置视频形式和封面风格。</p>
        </div>
      </div>
      <div class="video-overview-list">${list}</div>
    </section>`;
  bindVideoRowEvents();
}

function toggleTaskText(scriptId) {
  const id = clean(scriptId);
  if (!id) return;
  state.taskTextExpanded[id] = !state.taskTextExpanded[id];
  renderVideoRows();
}

function textCharCount(text) {
  return clean(text).replace(/\s+/g, "").length;
}

function renderStructuredTaskContent(script, options = {}) {
  const text = clean(script.content);
  const expanded = Boolean(state.taskTextExpanded[script.id]);
  const canToggle = text.length > 80;
  const showSubtitle = Boolean(options.showSubtitle);
  const displaySubtitle = clean(script.subtitle) || clean(options.subtitleFallback);
  const displayTitle = clean(options.displayTitle) || clean(script.title) || "未填写主标题";
  const titleLabel = clean(options.titleLabel) || "主标题";
  const titleSource = clean(options.titleSource);
  return `
    <div class="structured-task-fields">
      <div class="structured-task-field">
        <span class="structured-field-label">${escapeHtml(titleLabel)}</span>
        <strong class="structured-field-title">${escapeHtml(displayTitle)}</strong>
        ${titleSource ? `<small class="structured-field-source">来自${escapeHtml(titleSource)}</small>` : ""}
      </div>
      ${showSubtitle && displaySubtitle ? `
        <div class="structured-task-field">
          <span class="structured-field-label">副标题</span>
          <div class="structured-field-subtitle">${escapeHtml(displaySubtitle)}</div>
        </div>` : ""}
      <div class="structured-task-field">
        <div class="structured-body-head">
          <span class="structured-field-label">正文 · ${textCharCount(text)} 字</span>
          ${canToggle ? `<button class="mini-btn structured-expand-btn" data-toggle-task-text="${escapeHtml(script.id)}" type="button">${expanded ? "收起正文" : "展开全文"}</button>` : ""}
        </div>
        <p class="structured-body-preview ${expanded ? "is-expanded" : ""}">${escapeHtml(text || "未填写正文")}</p>
      </div>
    </div>`;
}

function renderVideoOverviewRow(script) {
  const storedJob = state.druckerJob.jobs?.[script.id] || {};
  const job = videoJobMatchesScript(storedJob, script) ? storedJob : {};
  const status = job.jobId ? script.status || "waiting" : "waiting";
  const settingsKey = settingsKeyForVideoType(script.videoType);
  const isDrucker = settingsKey === "drucker";
  const isSpoken = settingsKey === "spoken";
  const videoSettings = state.videoSettings[settingsKey] || {};
  const useStructuredContent = isDrucker || isSpoken;
  const scriptIndex = state.scripts.indexOf(script) + 1;
  const titleResolution = resolvedVideoTitleForScript(script, Math.max(scriptIndex, 1));
  return `
    <article class="video-row ${useStructuredContent ? "is-structured-row" : ""}">
      <div class="video-row-main">
        <div class="task-title-line">
          ${useStructuredContent ? "" : `<h4>${escapeHtml(script.title)}</h4>`}
          <span class="state-badge ${statusClass(status)}">${escapeHtml(job.label || statusLabel(status))}</span>
        </div>
        ${useStructuredContent ? renderStructuredTaskContent(script, {
          showSubtitle: isDrucker,
          subtitleFallback: isDrucker ? videoSettings.subtitle : "",
          displayTitle: isDrucker ? titleResolution.title : script.title,
          titleLabel: isDrucker ? "实际画面标题" : "主标题",
          titleSource: isDrucker ? titleResolution.source : "",
        }) : `<p>${escapeHtml(script.content.slice(0, 120))}${script.content.length > 120 ? "..." : ""}</p>`}
        ${renderTaskStepProgress(job, { includeStepMessage: true })}
        ${renderVideoTaskLaunchSource(job)}
      </div>
      <div class="video-row-controls">
        <label>
          <span>视频形式</span>
          <select data-video-type="${escapeHtml(script.id)}">
            ${videoTypes.map((type) => `<option ${script.videoType === type ? "selected" : ""}>${type}</option>`).join("")}
          </select>
        </label>
        ${renderTaskCoverSetting(script)}
        ${script.status === "failed" ? `
          <div class="video-row-actions">
            <button class="mini-btn" data-retry-video="${escapeHtml(script.id)}" type="button">重试</button>
          </div>` : ""}
      </div>
    </article>`;
}

init();
