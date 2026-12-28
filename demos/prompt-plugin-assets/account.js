const form = document.getElementById("accountForm");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const statusNode = document.getElementById("status");

initAccountPage();

async function initAccountPage() {
  const settings = await getSettings();
  emailInput.value = settings.syncEmail || "";
  renderInitialStatus(settings);

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    await loginAndSync();
  });

  document.getElementById("registerButton").addEventListener("click", registerAndSync);
}

async function registerAndSync() {
  await runAccountAction("正在注册并同步...", async ({ email, password }) => {
    await saveSettings({ syncEmail: email });
    await registerAccount(email, password);
    const meta = await syncAccountNow();
    return `注册成功，已同步 ${meta.itemCount || 0} 条内容。`;
  });
}

async function loginAndSync() {
  await runAccountAction("正在登录并同步...", async ({ email, password }) => {
    await saveSettings({ syncEmail: email });
    await loginAccount(email, password);
    const meta = await syncAccountNow();
    return `登录成功，已同步 ${meta.itemCount || 0} 条内容。`;
  });
}

async function runAccountAction(loadingText, action) {
  const email = emailInput.value.trim();
  const password = passwordInput.value;

  if (!email || !password) {
    setStatus("请填写邮箱和密码。", "error");
    return;
  }

  if (password.length < 6) {
    setStatus("密码至少 6 位。", "error");
    return;
  }

  setBusy(true);
  setStatus(loadingText, "");

  try {
    const message = await action({ email, password });
    setStatus(message, "ok");
    setTimeout(() => chrome.runtime.openOptionsPage(), 800);
  } catch (error) {
    setStatus(error.message || "账号同步失败，请稍后重试。", "error");
  } finally {
    setBusy(false);
  }
}

function renderInitialStatus(settings) {
  if (settings.syncToken) {
    setStatus(`当前已登录：${settings.syncEmail || "未知账号"}`, "ok");
    return;
  }
  setStatus("输入账号密码后即可同步。", "");
}

function setBusy(isBusy) {
  document.getElementById("loginButton").disabled = isBusy;
  document.getElementById("registerButton").disabled = isBusy;
}

function setStatus(text, type) {
  statusNode.textContent = text;
  statusNode.classList.toggle("is-error", type === "error");
  statusNode.classList.toggle("is-ok", type === "ok");
}
