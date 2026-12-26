// Divar city import control. Each category runs in its own short Edge Function request.
const divarSyncBtn = document.querySelector("#divarSyncBtn");
divarSyncBtn?.addEventListener("click", async () => {
  if (!token) { toast("ابتدا با حساب مدیر وارد شوید."); return; }
  if (!confirm("آگهی‌های عمومی دیوار شهر مرودشت دریافت و برای بررسی وارد پنل شوند؟")) return;
  divarSyncBtn.disabled = true;
  const output = document.querySelector("#divarSyncResult");
  const totals = {
    scanned: 0, inserted: 0, updated: 0, unchanged_or_non_pending: 0,
    descriptions_fetched: 0, specifications_fetched: 0, categories_mapped: 0,
    images_saved: 0, images_missing_or_unavailable: 0, errors: [], pending_divar_ads: 0
  };
  const pageCount = 9;
  const labels = ["عمومی", "املاک", "خودرو", "موبایل و دیجیتال", "خانه و زندگی", "خدمات", "استخدام", "خرید و فروش", "سایر"];
  try {
    for (let pageIndex = 0; pageIndex < pageCount; pageIndex++) {
      divarSyncBtn.textContent = "دریافت مرحله " + (pageIndex + 1) + " از " + pageCount;
      output.textContent = "در حال دریافت دسته «" + labels[pageIndex] + "» (" + (pageIndex + 1) + "/" + pageCount + ")…\nمراحل تکمیل‌شده حفظ می‌شوند و در صورت قطع ارتباط دوباره‌کاری نمی‌شوند.";
      let data = null, lastError = null;
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const response = await fetch(URL + "/functions/v1/divar-marvdasht-sync", {
            method: "POST",
            headers: { apikey: KEY, Authorization: "Bearer " + token, "Content-Type": "application/json" },
            body: JSON.stringify({ pageIndex })
          });
          const raw = await response.text();
          let parsed = {};
          try { parsed = raw ? JSON.parse(raw) : {}; } catch { parsed = { error: raw.slice(0, 250) }; }
          if (!response.ok) throw new Error(parsed.error || "HTTP " + response.status);
          data = parsed;
          break;
        } catch (error) {
          lastError = error;
          if (attempt === 0) await new Promise(resolve => setTimeout(resolve, 1200));
        }
      }
      if (!data) {
        totals.errors.push("مرحله " + (pageIndex + 1) + " (" + labels[pageIndex] + "): " + (lastError?.message || "خطای نامشخص"));
        continue;
      }
      for (const key of ["scanned","inserted","updated","unchanged_or_non_pending","descriptions_fetched","specifications_fetched","categories_mapped","images_saved","images_missing_or_unavailable"]) {
        totals[key] += Number(data[key] || 0);
      }
      totals.pending_divar_ads = data.pending_divar_ads ?? totals.pending_divar_ads;
      if (Array.isArray(data.errors)) totals.errors.push(...data.errors.map(x => labels[pageIndex] + ": " + x));
    }
    output.textContent = "شهر: مرودشت" +
      "\nآگهی‌های بررسی‌شده: " + totals.scanned +
      "\nآگهی‌های تازه ثبت‌شده: " + totals.inserted +
      "\nآگهی‌های به‌روزرسانی‌شده: " + totals.updated +
      "\nتوضیحات دریافت‌شده: " + totals.descriptions_fetched +
      "\nمشخصات اختصاصی دریافت‌شده: " + totals.specifications_fetched +
      "\nدسته‌بندی‌های تشخیص‌داده‌شده: " + totals.categories_mapped +
      "\nتکراری/بدون تغییر: " + totals.unchanged_or_non_pending +
      "\nعکس‌های ذخیره‌شده: " + totals.images_saved +
      "\nعکس‌های در دسترس نبود: " + totals.images_missing_or_unavailable +
      "\nدر انتظار بررسی: " + totals.pending_divar_ads +
      (totals.errors.length ? "\nخطاها: " + totals.errors.slice(0, 20).join(" | ") : "\nتمام ۹ مرحله با موفقیت پایان یافت.");
    toast(totals.errors.length ? "دریافت با چند خطا پایان یافت." : "دریافت آگهی‌ها کامل شد.");
    await load();
  } catch (error) {
    output.textContent = "دریافت انجام نشد: " + error.message;
    err("خطا در دریافت خودکار دیوار: " + error.message);
  } finally {
    divarSyncBtn.disabled = false;
    divarSyncBtn.textContent = "شروع دریافت آگهی‌های مرودشت";
  }
});
