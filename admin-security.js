(() => {
  "use strict";
  const URL = "https://mtelrdfxpwokijvbijot.supabase.co/functions/v1/admin-security-events";
  const KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im10ZWxyZGZ4cHdva2lqdmJpam90Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc5NTA2NTAsImV4cCI6MjExMzUyNjY1MH0.V2Y_LVBFTJrO0CoWZ1vRWTpZciv_e3_9bfsDJg99yx0";
  const panel = document.getElementById("securityPanel");
  const tab = document.getElementById("securityTab");
  const labels = { login_success: "ورود موفق مدیر", session_restored: "بازیابی نشست مدیر", logout: "خروج از پنل" };
  const methods = { password: "ایمیل و گذرواژه", passkey: "اثر انگشت / Passkey" };
  const reasons = { manual: "خروج دستی", idle: "خروج خودکار پس از بی‌فعالیتی", remote: "خروج از تب دیگر" };
  const faDate = value => { try { return new Intl.DateTimeFormat("fa-IR", { dateStyle: "medium", timeStyle: "medium", timeZone: "Asia/Tehran" }).format(new Date(value)); } catch { return "—"; } };
  async function request(method, body) {
    const token = window.__adminConsole?.getToken?.();
    if (!token) throw new Error("نشست مدیر معتبر نیست.");
    const response = await fetch(URL, { method, headers: { apikey: KEY, Authorization: "Bearer " + token, "Content-Type": "application/json" }, ...(body ? { body: JSON.stringify(body) } : {}) });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || "دریافت گزارش امنیتی ناموفق بود.");
    return data;
  }
  window.__adminLogSecurityEvent = async (eventType, options = {}) => {
    try { await request("POST", { event_type: eventType, auth_method: options.authMethod || null, reason: options.reason || null }); }
    catch (error) { console.warn("Admin security event was not recorded:", error.message); }
  };
  async function load() {
    if (!panel) return;
    panel.innerHTML = '<div class="empty">در حال دریافت گزارش امنیتی…</div>';
    try {
      const data = await request("GET"), rows = Array.isArray(data.events) ? data.events : [];
      panel.innerHTML = '<div class="card"><div class="ctop"><h3>گزارش امنیتی پنل مدیریت</h3><button id="adminSecurityRefresh" class="btn ghost" type="button">بروزرسانی</button></div><p class="desc">۱۰۰ رویداد اخیر نشست مدیر؛ بدون ذخیره رمز، IP، ایمیل یا اطلاعات Passkey.</p>' +
        (rows.length ? rows.map(row => '<article class="analytics-topad"><div><b>' + (labels[row.event_type] || "رویداد") + '</b><small>' + faDate(row.created_at) + '</small><em>' + (methods[row.auth_method] || reasons[row.reason] || "") + '</em></div></article>').join("") : '<div class="analytics-empty">هنوز رویدادی ثبت نشده است.</div>') +
        '<p class="analytics-footnote">این گزارش از زمان فعال‌سازی قابلیت ثبت می‌شود. رخدادهای قدیمی در لاگ‌های داخلی Supabase نگهداری می‌شوند و در این فهرست جدید نمایش داده نمی‌شوند.</p></div>';
      document.getElementById("adminSecurityRefresh")?.addEventListener("click", load);
    } catch (error) {
      panel.innerHTML = '<div class="empty">گزارش امنیتی فعلاً در دسترس نیست: ' + String(error.message).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])) + '</div>';
    }
  }
  tab?.addEventListener("click", () => {
    document.querySelectorAll("#tabs .tab").forEach(item => item.classList.toggle("active", item === tab));
    document.getElementById("cards")?.classList.add("hidden");
    document.getElementById("reportsPanel")?.classList.add("hidden");
    panel?.classList.remove("hidden");
    void load();
  });
  document.getElementById("tabs")?.addEventListener("click", event => {
    if (event.target.closest("[data-status]")) { panel?.classList.add("hidden"); document.getElementById("cards")?.classList.remove("hidden"); }
    if (event.target.closest("#reportsTab")) panel?.classList.add("hidden");
  });
  window.addEventListener("admin:ready", () => { if (tab?.classList.contains("active")) void load(); });
})();
