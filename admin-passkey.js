import { createClient } from "https://esm.sh/@supabase/supabase-js@2.118.0";

const SUPABASE_URL = "https://mtelrdfxpwokijvbijot.supabase.co";
const SUPABASE_KEY = "sb_publishable_tA3ifS2Y60Fjtv7ELWaGLg_R_0hwvW4";
const client = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: {
    experimental: { passkey: true },
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false
  }
});

const $ = (selector) => document.querySelector(selector);
const loginButton = $("#passkeyLoginBtn");
const registerButton = $("#registerPasskeyBtn");
const managePanel = $("#passkeyManage");
const manageStatus = $("#passkeyManageStatus");
const loginError = $("#loginError");

// Restore the authenticated admin session after a full page reload and keep
// the dashboard token synchronized when Supabase refreshes the access token.
client.auth.onAuthStateChange((event, session) => {
  // INITIAL_SESSION is handled by the explicit getSession() call below. This
  // listener only keeps the dashboard token current after automatic refresh.
  if (event !== "TOKEN_REFRESHED" || !session) return;
  if (session.user?.app_metadata?.role === "admin") {
    window.dispatchEvent(new CustomEvent("admin:session-restored", { detail: { session } }));
  } else {
    queueMicrotask(() => client.auth.signOut({ scope: "local" }).catch(() => {}));
  }
});

// Do not depend on the timing of Supabase's INITIAL_SESSION notification.
// Read the persisted session directly after registering the auth listener.
async function restorePersistedAdminSession() {
  try {
    const { data, error } = await client.auth.getSession();
    if (error) throw error;
    const session = data?.session;
    if (!session) return;
    if (session.user?.app_metadata?.role === "admin") {
      window.dispatchEvent(new CustomEvent("admin:session-restored", { detail: { session } }));
    } else {
      await client.auth.signOut({ scope: "local" });
    }
  } catch (error) {
    console.warn("Persisted admin session could not be restored:", error);
  }
}
void restorePersistedAdminSession();

function showLoginError(message) {
  if (!loginError) return;
  loginError.textContent = message;
  loginError.classList.remove("hidden");
}

function readableError(error) {
  const message = String(error?.message || error || "");
  if (/passkey_disabled/i.test(message)) {
    return "ورود با اثر انگشت هنوز در تنظیمات Supabase فعال نشده است. ابتدا Authentication → Passkeys را فعال کنید.";
  }
  if (/not supported|publickeycredential|secure context/i.test(message)) {
    return "این مرورگر از Passkey پشتیبانی نمی‌کند یا صفحه در اتصال امن باز نشده است. لطفاً سایت را در Chrome و با HTTPS باز کنید.";
  }
  if (/cancel|abort/i.test(message)) return "درخواست اثر انگشت لغو شد؛ می‌توانید دوباره تلاش کنید یا با رمز وارد شوید.";
  return message || "عملیات Passkey انجام نشد. ورود با ایمیل و گذرواژه همچنان فعال است.";
}

function supported() {
  return window.isSecureContext &&
    "PublicKeyCredential" in window &&
    !!navigator.credentials;
}

if (!supported() && loginButton) {
  loginButton.disabled = true;
  loginButton.title = "برای Passkey از Chrome به‌روز و HTTPS استفاده کنید.";
}

loginButton?.addEventListener("click", async () => {
  if (!supported()) {
    showLoginError(readableError("WebAuthn not supported in this browser"));
    return;
  }
  loginButton.disabled = true;
  loginButton.textContent = "در حال تأیید اثر انگشت…";
  if (loginError) loginError.classList.add("hidden");
  try {
    const { data, error } = await client.auth.signInWithPasskey();
    if (error) throw error;
    const session = data?.session;
    if (!session?.access_token || session.user?.app_metadata?.role !== "admin") {
      await client.auth.signOut({ scope: "local" }).catch(() => {});
      throw new Error("این Passkey به حساب دارای نقش مدیر متصل نیست.");
    }
    if (typeof window.__adminAcceptPasskeySession !== "function") {
      throw new Error("پنل مدیریت هنوز آماده دریافت نشست امن نیست؛ صفحه را تازه‌سازی کنید.");
    }
    await window.__adminAcceptPasskeySession(session);
  } catch (error) {
    showLoginError(readableError(error));
  } finally {
    loginButton.disabled = false;
    loginButton.innerHTML = '<span aria-hidden="true">◉</span> ورود با اثر انگشت این گوشی';
  }
});

window.addEventListener("admin:password-session", async (event) => {
  const { access_token, refresh_token } = event.detail || {};
  if (!access_token || !refresh_token) return;
  try {
    const { error } = await client.auth.setSession({ access_token, refresh_token });
    if (error) throw error;
    if (managePanel) managePanel.classList.remove("hidden");
    if (manageStatus) manageStatus.textContent = "این گوشی را یک‌بار ثبت کنید تا دفعات بعد با اثر انگشت وارد شوید.";
  } catch (error) {
    if (manageStatus) manageStatus.textContent = "برای ثبت Passkey دوباره با ایمیل و گذرواژه وارد شوید.";
    console.warn("Passkey enrollment session could not be initialized:", error);
  }
});

registerButton?.addEventListener("click", async () => {
  if (!supported()) {
    if (manageStatus) manageStatus.textContent = readableError("WebAuthn not supported in this browser");
    return;
  }
  registerButton.disabled = true;
  registerButton.textContent = "در انتظار تأیید گوشی…";
  if (manageStatus) manageStatus.textContent = "در پنجره گوشی، Google Password Manager و اثر انگشت را تأیید کنید.";
  try {
    const { data, error } = await client.auth.registerPasskey();
    if (error) throw error;
    const label = data?.friendly_name || "این دستگاه";
    if (manageStatus) manageStatus.textContent = "Passkey با موفقیت ثبت شد (" + label + "). از دفعه بعد می‌توانید با اثر انگشت وارد شوید.";
    registerButton.textContent = "اثر انگشت ثبت شد ✓";
  } catch (error) {
    if (manageStatus) manageStatus.textContent = readableError(error);
    registerButton.textContent = "تلاش دوباره برای ثبت اثر انگشت";
  } finally {
    registerButton.disabled = false;
  }
});

window.addEventListener("admin:logout", () => {
  client.auth.signOut({ scope: "local" }).catch(() => {});
  if (managePanel) managePanel.classList.add("hidden");
});
