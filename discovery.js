/* Local marketplace enhancements.
 * Fuse.js v7.1.0 (Apache-2.0) powers typo-tolerant Persian search.
 * QRCode.js (MIT) creates downloadable listing QR codes.
 */
"use strict";
(function () {
  const $ = (selector) => document.querySelector(selector);
  if (typeof Fuse === "undefined" || typeof render !== "function") return;

  const normalizeFa = (value) => String(window.PersianMarketplaceText?.formatAdText(value) ?? value ?? "")
    .normalize("NFKC")
    .replace(/[يى]/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[\u064B-\u065F\u0670]/g, "")
    .replace(/[\u200c\u200d\u200e\u200f]/g, " ")
    .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)))
    .replace(/[^\u0600-\u06FFa-zA-Z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

  const baseRender = render;
  let indexedAds = null;
  let searchIndex = null;

  function rebuildIndex() {
    const records = ads.map((ad) => ({
      ad,
      title: normalizeFa(ad.title),
      category: normalizeFa(ad.category),
      area: normalizeFa(ad.area),
      description: normalizeFa(ad.description),
      seller: normalizeFa(ad.seller),
      price: normalizeFa(ad.price),
      details: normalizeFa(JSON.stringify(ad.details || {}))
    }));
    searchIndex = new Fuse(records, {
      keys: [
        { name: "title", weight: 2.5 },
        { name: "category", weight: 1.6 },
        { name: "area", weight: 1.25 },
        { name: "details", weight: 1.1 },
        { name: "description", weight: 0.8 },
        { name: "seller", weight: 0.55 },
        { name: "price", weight: 0.9 }
      ],
      threshold: 0.38,
      ignoreLocation: true,
      minMatchCharLength: 2,
      includeScore: true,
      shouldSort: true
    });
    indexedAds = ads;
  }

  // Preserve all existing category, price, location and saved-search filters.
  render = function enhancedRender() {
    const input = $("#q");
    const query = input?.value?.trim() || "";
    if (!query || query.length < 2 || !Array.isArray(ads) || ads.length === 0) {
      return baseRender();
    }
    if (indexedAds !== ads || !searchIndex) rebuildIndex();

    const matches = searchIndex.search(normalizeFa(query), { limit: 160 });
    if (!matches.length) return baseRender();

    const originalAds = ads;
    const originalQuery = input.value;
    ads = matches.map((match) => match.item.ad);
    input.value = "";
    try {
      baseRender();
      const count = $("#count");
      if (count) count.textContent += " · جست‌وجوی هوشمند";
    } finally {
      ads = originalAds;
      input.value = originalQuery;
    }
  };

  // Rebind handlers that the legacy script assigned before this wrapper existed.
  const searchInput = $("#q");
  const searchButton = $("#search");
  if (searchInput) searchInput.oninput = () => { render(); renderSearchSuggestions(); };
  if (searchButton) searchButton.onclick = () => { closeSearchSuggestions(); render(); };

  // "/" focuses search; Escape clears it. Do not hijack typing in form fields.
  document.addEventListener("keydown", (event) => {
    const target = event.target;
    const editing = target && (target.isContentEditable || /INPUT|TEXTAREA|SELECT/.test(target.tagName));
    if (event.key === "/" && !editing && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault();
      $("#q")?.focus();
    } else if (event.key === "Escape" && target?.id === "q" && target.value) {
      target.value = "";
      render();
    }
  });

  // QR share is added to each listing detail view without changing listing data.
  const detail = $("#detail");
  if (!detail || typeof QRCode === "undefined") return;

  const overlay = document.createElement("div");
  overlay.className = "qr-share-overlay";
  overlay.hidden = true;
  overlay.innerHTML = `
    <section class="qr-share-card" role="dialog" aria-modal="true" aria-labelledby="qrShareTitle">
      <button type="button" class="qr-share-close" aria-label="بستن">×</button>
      <div class="qr-share-brand">نیازمندی‌های مرودشت</div>
      <h3 id="qrShareTitle">اشتراک‌گذاری با کد QR</h3>
      <p class="qr-share-caption">با دوربین گوشی اسکن کنید تا صفحه همین آگهی باز شود.</p>
      <div class="qr-share-code" id="qrShareCode"></div>
      <div class="qr-share-url" id="qrShareUrl" dir="ltr"></div>
      <div class="qr-share-actions">
        <button type="button" class="primary" id="qrDownload">ذخیره تصویر QR</button>
        <button type="button" class="secondary" id="qrCopy">کپی لینک آگهی</button>
      </div>
      <small class="qr-share-note">کد QR فقط لینک عمومی آگهی را در خود دارد؛ اطلاعات خصوصی داخل آن ذخیره نمی‌شود.</small>
    </section>`;
  document.body.appendChild(overlay);

  let currentUrl = "";
  let currentAdId = "";
  const codeBox = () => $("#qrShareCode");

  function closeQr() {
    overlay.hidden = true;
    document.body.classList.remove("qr-share-open");
  }
  function openQr(adId, title) {
    currentAdId = String(adId || "listing").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 40);
    currentUrl = new URL(location.pathname, location.origin);
    currentUrl.searchParams.set("ad", String(adId));
    currentUrl = currentUrl.href;
    $("#qrShareTitle").textContent = title ? "کد QR · " + title.slice(0, 52) : "اشتراک‌گذاری با کد QR";
    $("#qrShareUrl").textContent = currentUrl;
    $("#qrCopy").textContent = "کپی لینک آگهی";
    codeBox().replaceChildren();
    try {
      new QRCode(codeBox(), {
        text: currentUrl,
        width: 232,
        height: 232,
        colorDark: "#075b43",
        colorLight: "#ffffff",
        correctLevel: QRCode.CorrectLevel.H
      });
    } catch (error) {
      codeBox().textContent = "ساخت کد QR ممکن نشد. لینک را کپی کنید.";
      console.error("QR generation failed:", error);
    }
    overlay.hidden = false;
    document.body.classList.add("qr-share-open");
    overlay.querySelector(".qr-share-close")?.focus();
  }

  const observer = new MutationObserver(() => {
    const share = $("#shareAd");
    if (share && !$("#qrShareAd")) {
      const button = document.createElement("button");
      button.type = "button";
      button.id = "qrShareAd";
      button.className = "secondary qr-share-trigger";
      button.textContent = "▦ کد QR";
      button.setAttribute("aria-label", "ساخت کد QR برای این آگهی");
      share.insertAdjacentElement("afterend", button);
    }
  });
  observer.observe(detail, { childList: true, subtree: true });

  detail.addEventListener("click", (event) => {
    if (!event.target.closest("#qrShareAd")) return;
    const id = window.__analyticsCurrentAdId;
    const title = detail.querySelector(".detail-heading h2, h2")?.textContent?.trim() || "";
    if (id) openQr(id, title);
  });

  overlay.addEventListener("click", async (event) => {
    if (event.target === overlay || event.target.closest(".qr-share-close")) {
      closeQr();
      return;
    }
    if (event.target.closest("#qrCopy")) {
      try {
        await navigator.clipboard.writeText(currentUrl);
        $("#qrCopy").textContent = "لینک کپی شد ✓";
      } catch (_) {
        $("#qrShareUrl").focus?.();
      }
    }
    if (event.target.closest("#qrDownload")) {
      const canvas = codeBox().querySelector("canvas");
      const image = codeBox().querySelector("img");
      const data = canvas?.toDataURL("image/png") || image?.src;
      if (!data) return;
      const link = document.createElement("a");
      link.href = data;
      link.download = "niazmandi-marvdasht-" + (currentAdId || "listing") + "-qr.png";
      link.click();
    }
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !overlay.hidden) closeQr();
  });
})();
