// Divar city import control. Loaded after admin.js so it can use the admin session.
const divarSyncBtn = document.querySelector("#divarSyncBtn");
divarSyncBtn?.addEventListener("click", async () => {
  if (!token) { toast("ابتدا با حساب مدیر وارد شوید."); return; }
  if (!confirm("آگهی‌های عمومی دیوار شهر مرودشت دریافت و برای بررسی وارد پنل شوند؟")) return;
  divarSyncBtn.disabled = true;
  divarSyncBtn.textContent = "در حال دریافت…";
  const output = document.querySelector("#divarSyncResult");
  output.textContent = "در حال دریافت آگهی‌های شهر مرودشت…";
  try {
    const response = await fetch(URL + "/functions/v1/divar-marvdasht-sync", {
      method: "POST",
      headers: { apikey: KEY, Authorization: "Bearer " + token, "Content-Type": "application/json" },
      body: "{}"
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "HTTP " + response.status);
    output.textContent = "شهر: " + data.city +
      "\nآگهی‌های بررسی‌شده: " + data.scanned +
      "\nآگهی‌های تازه ثبت‌شده: " + data.inserted +
      "\nآگهی‌های به‌روزرسانی‌شده: " + (data.updated ?? 0) +
      "\nتوضیحات دریافت‌شده: " + (data.descriptions_fetched ?? 0) +
      "\nمشخصات اختصاصی دریافت‌شده: " + (data.specifications_fetched ?? 0) +
      "\nدسته‌بندی‌های تشخیص‌داده‌شده: " + (data.categories_mapped ?? 0) +
      "\nتکراری/بدون تغییر: " + (data.duplicates_or_existing ?? data.unchanged_or_non_pending ?? Math.max(0, (data.scanned || 0) - (data.inserted || 0) - (data.updated || 0))) +
      "\nعکس‌های ذخیره‌شده: " + (data.images_saved ?? 0) +
      "\nعکس‌های در دسترس نبود: " + (data.images_missing_or_unavailable ?? 0) +
      "\nدر انتظار بررسی: " + data.pending_divar_ads +
      (data.errors?.length ? "\nخطاها: " + data.errors.join(" | ") : "");
    toast("دریافت آگهی‌ها پایان یافت.");
    await load();
  } catch (error) {
    output.textContent = "دریافت انجام نشد: " + error.message;
    err("خطا در دریافت خودکار دیوار: " + error.message);
  } finally {
    divarSyncBtn.disabled = false;
    divarSyncBtn.textContent = "شروع دریافت آگهی‌های مرودشت";
  }
});