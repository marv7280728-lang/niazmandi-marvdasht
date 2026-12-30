(() => {
  "use strict";

  // Admin idle policy: 15 minutes without interaction, with a 60-second warning.
  const IDLE_LIMIT_MS = 15 * 60 * 1000;
  const WARNING_MS = 60 * 1000;
  const CHANNEL_NAME = "marvdasht-admin-session-v1";
  const $ = (selector) => document.querySelector(selector);

  let lastActivity = 0;
  let active = false;
  let warningVisible = false;
  let lastBroadcast = 0;
  let channel = null;
  let tickHandle = null;
  let overlay = null;
  let handlingRemoteLogout = false;
  let timerElement = null;
  let timerValue = null;

  try {
    if ("BroadcastChannel" in window) {
      channel = new BroadcastChannel(CHANNEL_NAME);
      channel.addEventListener("message", (event) => receive(event.data));
    }
  } catch (_) {
    channel = null;
  }

  function broadcast(message) {
    const payload = { ...message, at: Date.now() };
    if (channel) {
      try { channel.postMessage(payload); } catch (_) {}
    }
    try {
      localStorage.setItem("marvdasht-admin-session-event", JSON.stringify(payload));
    } catch (_) {}
  }

  function receive(message) {
    if (!message || typeof message !== "object") return;
    if (message.type === "activity" && active && Number.isFinite(message.at)) {
      lastActivity = Math.max(lastActivity, message.at);
      if (warningVisible) hideWarning();
    }
    if (message.type === "logout" && active) {
      handlingRemoteLogout = true;
      endSession("remote");
    }
  }

  window.addEventListener("storage", (event) => {
    if (event.key !== "marvdasht-admin-session-event" || !event.newValue) return;
    try { receive(JSON.parse(event.newValue)); } catch (_) {}
  });

  function buildTopTimer() {
    timerElement = $("#adminSessionTimer");
    timerValue = $("#adminSessionRemaining");
    return !!(timerElement && timerValue);
  }

  function formatCountdown(remaining) {
    const seconds = Math.max(0, Math.ceil(remaining / 1000));
    const minutes = Math.floor(seconds / 60);
    const rest = seconds % 60;
    const fa = value => String(value).padStart(2, "0").replace(/\d/g, d => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]);
    return fa(minutes) + ":" + fa(rest);
  }

  function renderTopTimer(remaining) {
    if (!timerElement || !timerValue) buildTopTimer();
    if (!timerElement || !timerValue) return;
    const seconds = Math.max(0, Math.ceil(remaining / 1000));
    timerValue.textContent = formatCountdown(remaining);
    timerElement.classList.toggle("is-warning", seconds <= 60);
    timerElement.classList.toggle("is-critical", seconds <= 20);
  }

  function buildWarning() {
    if (overlay) return overlay;
    overlay = document.createElement("div");
    overlay.id = "adminIdleWarning";
    overlay.setAttribute("role", "alertdialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-labelledby", "adminIdleTitle");
    overlay.innerHTML = `
      <div class="admin-idle-card">
        <div class="admin-idle-icon" aria-hidden="true">⏳</div>
        <h2 id="adminIdleTitle">نشست مدیریت در آستانه پایان است</h2>
        <p>به‌دلیل عدم فعالیت، برای حفظ امنیت تا یک دقیقه دیگر از پنل خارج می‌شوید.</p>
        <div class="admin-idle-count" id="adminIdleCountdown">۰۰:۶۰</div>
        <div class="admin-idle-actions">
          <button type="button" id="adminIdleContinue">ادامه کار در پنل</button>
          <button type="button" id="adminIdleLogout">خروج امن</button>
        </div>
      </div>`;
    const style = document.createElement("style");
    style.textContent = `
      #adminIdleWarning{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;padding:20px;background:rgba(8,25,19,.68);backdrop-filter:blur(7px)}
      #adminIdleWarning[hidden]{display:none}
      .admin-idle-card{width:min(100%,390px);padding:26px 22px;border:1px solid rgba(255,255,255,.5);border-radius:24px;background:#fff;color:#183b30;text-align:center;box-shadow:0 24px 80px rgba(0,0,0,.28);font-family:inherit}
      .admin-idle-icon{width:54px;height:54px;margin:0 auto 14px;display:grid;place-items:center;border-radius:18px;background:#fff4df;font-size:27px}
      .admin-idle-card h2{margin:0 0 10px;font-size:19px}
      .admin-idle-card p{margin:0;color:#63756d;font-size:13px;line-height:1.9}
      .admin-idle-count{margin:14px 0;color:#bd741d;font-size:30px;font-weight:800;font-variant-numeric:tabular-nums;direction:ltr}
      .admin-idle-actions{display:grid;gap:9px;margin-top:18px}
      .admin-idle-actions button{min-height:46px;border:0;border-radius:13px;font:inherit;font-weight:700;cursor:pointer}
      #adminIdleContinue{background:#176b4c;color:white}
      #adminIdleLogout{background:#f1f4f2;color:#385247}
    `;
    document.head.appendChild(style);
    document.body.appendChild(overlay);
    $("#adminIdleContinue").addEventListener("click", () => {
      registerActivity(true);
      hideWarning();
    });
    $("#adminIdleLogout").addEventListener("click", () => endSession("local"));
    overlay.hidden = true;
    return overlay;
  }

  function showWarning(remaining) {
    buildWarning();
    warningVisible = true;
    overlay.hidden = false;
    updateCountdown(remaining);
  }

  function updateCountdown(remaining) {
    const seconds = Math.max(0, Math.ceil(remaining / 1000));
    const node = $("#adminIdleCountdown");
    if (node) node.textContent = formatCountdown(remaining);
  }

  function hideWarning() {
    warningVisible = false;
    if (overlay) overlay.hidden = true;
  }

  function registerActivity(shouldBroadcast = false) {
    if (!active) return;
    lastActivity = Date.now();
    if (warningVisible) hideWarning();
    if (shouldBroadcast || lastActivity - lastBroadcast > 2000) {
      lastBroadcast = lastActivity;
      broadcast({ type: "activity" });
    }
  }

  function endSession(reason) {
    if (!active) return;
    active = false;
    clearInterval(tickHandle);
    tickHandle = null;
    hideWarning();
    if (reason !== "remote" && !handlingRemoteLogout) {
      broadcast({ type: "logout" });
    }
    window.__adminLogoutReason = reason === "idle" ? "idle" : reason === "remote" ? "remote" : "manual";
    const logoutButton = $("#logout");
    if (logoutButton) logoutButton.click();
    const message = reason === "idle"
      ? "به‌دلیل ۱۵ دقیقه عدم فعالیت، برای حفظ امنیت از پنل خارج شدید."
      : reason === "remote"
        ? "نشست مدیریت در یک تب دیگر بسته شد."
        : "";
    if (message) {
      const loginError = $("#loginError");
      if (loginError) {
        loginError.textContent = message;
        loginError.classList.remove("hidden");
      }
    }
    handlingRemoteLogout = false;
  }

  function checkIdle() {
    if (!active) return;
    const elapsed = Date.now() - lastActivity;
    const remaining = IDLE_LIMIT_MS - elapsed;
    renderTopTimer(remaining);
    if (remaining <= 0) {
      endSession("idle");
      return;
    }
    if (remaining <= WARNING_MS) showWarning(remaining);
    else if (warningVisible) hideWarning();
  }

  const activityEvents = ["pointerdown", "keydown", "touchstart", "wheel", "scroll", "click"];
  activityEvents.forEach((name) => {
    document.addEventListener(name, () => registerActivity(false), { passive: true, capture: true });
  });

  window.addEventListener("admin:ready", () => {
    active = true;
    lastActivity = Date.now();
    lastBroadcast = 0;
    hideWarning();
    buildTopTimer();
    if (timerElement) timerElement.classList.remove("hidden");
    renderTopTimer(IDLE_LIMIT_MS);
    clearInterval(tickHandle);
    tickHandle = setInterval(checkIdle, 1000);
    broadcast({ type: "activity" });
  });

  $("#logout")?.addEventListener("click", () => {
    if (active && !handlingRemoteLogout) broadcast({ type: "logout" });
  }, true);

  window.addEventListener("admin:logout", () => {
    active = false;
    clearInterval(tickHandle);
    tickHandle = null;
    hideWarning();
    if (timerElement) timerElement.classList.add("hidden");
  });
})();
