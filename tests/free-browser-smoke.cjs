const { chromium } = require("playwright");
const fs = require("node:fs");
const path = require("node:path");

const BASE = process.env.BASE_URL || "https://marv7280728-lang.github.io/niazmandi-marvdasht";
const artifacts = path.join(process.cwd(), "artifacts");
fs.mkdirSync(artifacts, { recursive: true });

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

const nativeSource = fs.readFileSync(
  path.join(process.cwd(), "android/app/src/main/java/ir/marvdasht/niazmandi/MainActivity.kt"),
  "utf8"
);
const adFormSource = fs.readFileSync(path.join(process.cwd(), "app.js"), "utf8");
const adFormHtml = fs.readFileSync(path.join(process.cwd(), "index.html"), "utf8");
const adFormCss = fs.readFileSync(path.join(process.cwd(), "app.css"), "utf8");
const adminSessionSource = fs.readFileSync(path.join(process.cwd(), "admin-session.js"), "utf8");
const adminAdvancedSource = fs.readFileSync(path.join(process.cwd(), "admin-advanced.js"), "utf8");
const adminSource = fs.readFileSync(path.join(process.cwd(), "admin.js"), "utf8");

assert(adFormSource.includes("async function fetchPrivateImagePayload(url,options,errorMessage,asBlob=false)") &&
  adFormSource.includes("window.setTimeout(()=>controller.abort(),20000)") &&
  adFormSource.includes('},"image access denied")') &&
  adFormSource.includes('},"image download failed",true)'),
  "Private image signing and download requests must have bounded timeouts, including response-body reads.");
const supabaseHelperStart = adFormSource.indexOf("async function sb(path,options={})");
const supabaseHelperEnd = adFormSource.indexOf("let pendingAdSubmission=", supabaseHelperStart);
const supabaseHelperSource = adFormSource.slice(supabaseHelperStart, supabaseHelperEnd);
assert(supabaseHelperStart >= 0 && supabaseHelperEnd > supabaseHelperStart &&
  supabaseHelperSource.includes("const text=await response.text()") &&
  supabaseHelperSource.indexOf("await response.text()") < supabaseHelperSource.indexOf("finally{clearTimeout(timeout)}"),
  "Supabase request timeouts must remain active until the complete response body has been read.");
const serviceWorkerSource = fs.readFileSync(path.join(process.cwd(), "sw.js"), "utf8");
const serviceIntentStart = adFormSource.indexOf('if(category==="خدمات"){');
const serviceIntentEnd = adFormSource.indexOf('if(explicit.includes("رایگان")', serviceIntentStart);
assert(serviceIntentStart >= 0 && serviceIntentEnd > serviceIntentStart &&
  adFormSource.slice(serviceIntentStart, serviceIntentEnd).includes('return "unknown";'),
  "Ambiguous legacy service listings must remain neutral instead of being assumed to offer services.");
assert(adFormSource.includes("function relatedAdRelevance(source,candidate)") &&
  adFormSource.includes("unique.sort((a,b)=>relatedAdRelevance(ad,b)-relatedAdRelevance(ad,a)"),
  "Seller's other approved ads must be ranked by intent, subtype, area, text relevance, comparable price and freshness.");
const sellerLookupStart = adFormSource.indexOf("async function loadSellerOtherAds(ad)");
const sellerLookupEnd = adFormSource.indexOf("let session=", sellerLookupStart);
const sellerLookupSource = adFormSource.slice(sellerLookupStart, sellerLookupEnd);
assert(sellerLookupStart >= 0 && sellerLookupEnd > sellerLookupStart &&
  !sellerLookupSource.includes("image_paths") && !sellerLookupSource.includes("hydratePrivateImages(") &&
  sellerLookupSource.includes('&category=eq."+encodeURIComponent(String(ad.category||""))'),
  "Seller recommendations must filter by category at the database, and avoid unused private image requests.");
assert(adFormHtml.includes('fonts.googleapis.com/css2?family=Vazirmatn') &&
  adFormHtml.includes("media=\"print\" onload=\"this.media='all'\"") &&
  adFormHtml.includes('<noscript><link rel="stylesheet"'),
  "Optional Persian web font must load without blocking first paint and retain a no-JavaScript fallback.");
assert(serviceWorkerSource.includes('const ASSET_TIMEOUT_MS = 6500;') &&
  serviceWorkerSource.includes("Promise.allSettled(SHELL.map(path =>") &&
  serviceWorkerSource.includes("updateCache(new Request(new URL(path, self.registration.scope)), ASSET_TIMEOUT_MS)"),
  "Service worker installation must bound each shell asset request on weak connections.");
assert(serviceWorkerSource.includes("const refresh = updateCache(request, NAVIGATION_TIMEOUT_MS);") &&
  serviceWorkerSource.includes("event.waitUntil(refresh);") &&
  serviceWorkerSource.includes("const cached = await cachedResponse(request);") &&
  serviceWorkerSource.includes("if (cached) return cached;"),
  "Returning visitors must receive cached navigation immediately while network refresh runs in the background.");
assert(adminSource.includes("String(row.id)===String(a.id)&&row.status===patch.status") && adminSource.includes("هیچ تغییری در وضعیت آگهی ثبت نشد") && adminSource.includes('"Prefer":"return=representation"'), "Single-ad moderation must verify the returned database row before reporting success.");
assert(adFormSource.includes("const MY_ADS_PAGE_SIZE=100;") &&
  adFormSource.includes("async function loadMoreMyAds()") &&
  adFormSource.includes("&offset=\"+myAdsNextOffset") &&
  adFormSource.includes("renderMyAdsMoreControl();host.dataset.loaded=\"true\"") &&
  adFormSource.includes("statusRows.push(...page)") &&
  adFormSource.includes("if(more)loadMoreMyAds();else if(edit)"),
  "My Ads must load the first 100 cards, fetch subsequent pages on demand, and calculate complete account stats.");
assert(adFormSource.includes("async function loadAccountStats()") &&
  adFormSource.includes("for(let offset=0;;offset+=500)") &&
  adFormSource.includes("&offset=\"+offset") &&
  !adFormSource.includes('&owner_id=eq."+encodeURIComponent(uid)+"&limit=500'),
  "Account dashboard statistics must page through every owned ad instead of silently truncating at 500.");
assert(adFormSource.includes("const APPROVED_AD_PAGE_SIZE=60;") &&
  adFormSource.includes("async function fetchApprovedAdsPage(offset=0)") &&
  adFormSource.includes("async function loadRemainingApprovedAds(offset)") &&
  adFormSource.includes("const firstPage=await fetchApprovedAdsPage(0)") &&
  adFormSource.includes("nm_ads_cache_v1") &&
  adFormSource.includes("privateImageLoadObserver") &&
  adFormSource.includes('&offset="+offset'),
  "Marketplace must render a cached first batch, progressively fetch older approved ads in ordered pages, and defer private image signing until cards approach the viewport.");
const draftSaverStart = adFormSource.indexOf("function savePostDraft()");
const draftSaverEnd = adFormSource.indexOf("function schedulePostDraftSave()", draftSaverStart);
assert(draftSaverStart >= 0 && draftSaverEnd > draftSaverStart &&
  adFormSource.includes('const POST_DRAFT_KEY="nm_post_draft_v1"') &&
  adFormSource.includes("function restorePostDraft()") &&
  adFormSource.includes("postDraftActive") &&
  adFormSource.includes("POST_DRAFT_TTL_MS") &&
  adFormSource.includes('localStorage.removeItem(POST_DRAFT_KEY)'),
  "Ad form must persist and restore expiring local drafts, then clear them after successful submission.");
const draftSaver = adFormSource.slice(draftSaverStart, draftSaverEnd);
assert(draftSaver.includes("phone|seller|company_site|form_started_at|password|email|otp|token|secret") &&
  adFormSource.includes('window.addEventListener("pagehide"') &&
  adFormHtml.includes("postDraftNote") &&
  adFormHtml.includes("شماره تماس"),
  "Local ad drafts must exclude contact credentials, flush on page exit, and explain the privacy behavior to users.");
assert(adFormSource.includes('const PRIVATE_IMAGE_DB="nm-approved-image-cache-v1"') &&
  adFormSource.includes("PRIVATE_IMAGE_CACHE_LIMIT=40") &&
  adFormSource.includes("async function readPrivateImageBlob") &&
  adFormSource.includes("async function trimPrivateImageCache") &&
  adFormSource.includes("async function prunePrivateImageCache") &&
  adFormSource.includes("if(isApprovedPublicImage(path)){try{blob=await readPrivateImageBlob(path)}catch(_){}}") &&
  adFormSource.includes("image_paths:safeImages(ad)"),
  "Offline image cache must be bounded, retain only currently approved ad images, and include safe image paths in the local public-ad cache.");
assert(adFormSource.includes("function privateImageRootMargin()") &&
  adFormSource.includes('["slow-2g","2g"].includes(connection?.effectiveType)') &&
  adFormSource.includes('rootMargin:privateImageRootMargin()'),
  "Image prefetch must stay close to the viewport on constrained connections while preserving normal prefetch on faster networks.");
assert(!/status=eq\\.approved&order=created_at\\.desc&limit=1000/.test(adFormSource),
  "The old single-page 1000-ad cap must not return.");
assert(adminAdvancedSource.includes("function stopPolling()") &&
  adminAdvancedSource.includes("if(document.hidden){stopPolling();return;}") &&
  adminAdvancedSource.includes("function startPolling()"),
  "Admin command-center polling must stop while the tab is hidden and resume when visible.");
assert(adminSource.includes("function stopAdminBackgroundPolling()") &&
  adminSource.includes("if(document.hidden){stopAdminBackgroundPolling();return;}") &&
  adminSource.includes("function startSyncStatusPolling()"),
  "Admin analytics and sync-status polling must stop while the tab is hidden and resume when visible.");
assert(adminSessionSource.includes("function formatCountdown(remaining)") &&
  adminSessionSource.includes("const minutes = Math.floor(seconds / 60)") &&
  adminSessionSource.includes("const rest = seconds % 60") &&
  adminSessionSource.includes("node.textContent = formatCountdown(remaining)"),
  "Admin idle warning countdown must use a proper MM:SS formatter.");
assert(adFormSource.includes('class="deal-safety"'), "Safe-transaction guide is missing from ad details.");
assert(adFormSource.includes("const categoryMatches=") && adFormSource.includes("categoryMatches&&"), "Category-specific filters are not applied to marketplace results.");
assert(adFormSource.includes("...Object.entries(details).flat()"), "Global search does not include structured ad details.");
assert(adFormSource.includes('const details=$(".advanced");if(details)details.open=true'), "Saved-search alert does not open the advanced filter controls.");
assert(adFormSource.includes("پیش از پرداخت یا بیعانه"), "Safe-transaction guide must advise in-person inspection before payment.");
assert(adFormSource.includes("هویت آگهی‌دهنده و مالکیت یا مدارک"), "Safe-transaction guide must advise independent identity and document checks.");
assert(adFormSource.includes("رمز یک‌بارمصرف، اطلاعات بانکی"), "Safe-transaction guide must warn against sharing OTP and banking details.");
assert(adFormSource.includes("واسطه پرداخت یا تضمین‌کننده معامله نیست"), "Marketplace non-guarantee disclaimer is missing.");
assert(adFormCss.includes(".deal-safety summary") && adFormCss.includes(".deal-safety[open]"), "Safe-transaction guide disclosure styling is missing.");
assert(adFormSource.includes('trackEvent("native_post_cta_click"') && adFormSource.includes('trackEvent("site_share_click"'), "Seller acquisition and referral analytics are missing.");
assert(adFormSource.includes('metadata:{entry_point:"direct_campaign_link"}'), "Campaign form opens do not record their entry point.");
assert(adFormSource.includes('rpc/submit_ad_guarded'), "Ad form does not use the guarded submission RPC.");
assert(adFormSource.includes("p_form_started_at:d.form_started_at"), "Ad form start timestamp is not sent to the server.");
assert(adFormSource.includes('if(!session?.access_token){') && adFormSource.includes('برای ثبت آگهی حساب لازم است'), "Guest ad submission must be redirected to account signup/login before any RPC call.");
const authMigrationSource = fs.readFileSync(path.join(process.cwd(), "supabase/migrations/20261231_authenticated_ad_posting.sql"), "utf8");
assert(authMigrationSource.includes("before insert on public.ads") && authMigrationSource.includes("if auth.uid() is null") && authMigrationSource.includes("is_anonymous") && authMigrationSource.includes("from public, anon"), "Database must reject anonymous ad inserts and revoke anonymous submission RPC access.");
assert(adFormHtml.includes('name="company_site"'), "Ad form honeypot field is missing.");
assert(adFormHtml.includes('id="postStartedAt"'), "Ad form start timestamp field is missing.");

assert(nativeSource.includes("fun isNativeApp()"), "Native APK marker is missing.");
assert(
  !/openDivarContact|startDivarBatchCapture|extractVisiblePhone|batchRevealAttempts/.test(nativeSource),
  "Private Divar contact reveal/capture code must not ship in the APK."
);

(async () => {
  const browser = await chromium.launch({ headless: true });
  const errors = [];
  const report = [];
  try {
    const desktop = await browser.newPage({ viewport: { width: 1365, height: 900 } });
    desktop.on("pageerror", error => errors.push("desktop: " + error.message));

    let homeResponse = null;
    for (let attempt = 0; attempt < 3; attempt++) {
      homeResponse = await desktop.goto(BASE + "/", { waitUntil: "domcontentloaded", timeout: 60000 });
      if (homeResponse && homeResponse.status() === 200) break;
      if (attempt < 2) await desktop.waitForTimeout(2500);
    }
    assert(homeResponse && homeResponse.status() === 200, "Homepage did not return HTTP 200 after 3 attempts; last status: " + (homeResponse?.status() ?? "no response"));
    const shellHtml = await homeResponse.text();
    assert(shellHtml.includes("href=\"#main-content\"") && shellHtml.includes("<main id=\"main-content\" tabindex=\"-1\">"), "Keyboard skip link or main-content target is missing.");
    await desktop.keyboard.press("Tab");
    assert(await desktop.evaluate(() => document.activeElement?.classList.contains("skip-link")), "The skip link is not the first keyboard focus target.");
    await desktop.keyboard.press("Enter");
    await desktop.waitForFunction(() => location.hash === "#main-content");
    assert(await desktop.locator("#main-content").evaluate(el => document.activeElement === el), "Activating the skip link did not move focus to main content.");
    report.push("Keyboard accessibility: first-tab skip link moves focus to main content.");
    await desktop.goto(BASE + "/", { waitUntil: "domcontentloaded", timeout: 60000 });
    assert(shellHtml.includes("app.css?v=20270101-gold-daric-speed2") &&
      shellHtml.includes("app.js?v=20270101-gold-daric-speed2"),
      "Ad form CSS/JS cache-busting versions are not current.");
    assert(await desktop.locator("#editDivarConsent").count() === 1,
      "Owner-consent reconfirmation control is missing from the edit form.");
    const canonical = await desktop.locator('link[rel="canonical"]').getAttribute("href");
    assert(canonical === BASE + "/", "Homepage canonical does not match GitHub Pages primary URL: " + canonical);
    const manifestResponse = await desktop.request.get(BASE + "/manifest.webmanifest");
    assert(manifestResponse.ok(), "PWA manifest did not load from GitHub Pages project path.");
    const manifest = await manifestResponse.json();
    assert(manifest.start_url === "./" && manifest.scope === "./", "PWA manifest must retain project-relative start_url and scope.");
    const swResponse = await desktop.request.get(BASE + "/sw.js");
    assert(swResponse.ok(), "Service worker did not load from GitHub Pages project path.");
    const swSource = await swResponse.text();
    assert(swSource.includes("ignoreSearch: true"), "Offline shell fallback must ignore cache-busting query strings.");
    assert(swSource.includes("niazmandi-marvdasht-v142"), "Service worker cache version was not refreshed.");
    const sitemapResponse = await desktop.request.get(BASE + "/sitemap.xml");
    assert(sitemapResponse.ok(), "Sitemap did not load from GitHub Pages project path.");
    const sitemap = await sitemapResponse.text();
    assert(sitemap.includes(BASE + "/seo/amlak/"), "Sitemap category URLs do not include the GitHub Pages project prefix.");
    assert(sitemap.includes(BASE + "/seo/submit-ad/"), "Sitemap does not include the free ad submission landing page.");
    assert(!sitemap.includes("pages.dev"), "Sitemap still contains the retired primary host.");
    const submitGuideResponse = await desktop.goto(BASE + "/seo/submit-ad/", { waitUntil: "domcontentloaded", timeout: 60000 });
    assert(submitGuideResponse && submitGuideResponse.status() === 200, "Free ad submission landing page did not return HTTP 200.");
    assert(await desktop.locator("h1").filter({ hasText: "آگهی خودت را رایگان به مردم مرودشت معرفی کن" }).count() === 1, "Free ad submission landing page heading is missing.");
    assert(await desktop.locator('link[rel="canonical"]').getAttribute("href") === BASE + "/seo/submit-ad/", "Free ad submission canonical is incorrect.");
    assert(await desktop.locator('a[href^="../../?post=1"]').count() >= 2, "Landing page does not link directly to the ad form.");
    assert(await desktop.locator(".submit-share-actions a[href*=\"t.me/share/url\"]").count() === 1, "Telegram referral sharing link is missing.");
    assert(await desktop.locator(".submit-share-actions a[href*=\"wa.me\"]").count() === 1, "WhatsApp referral sharing link is missing.");
    const categoryResponse = await desktop.goto(BASE + "/seo/amlak/", { waitUntil: "domcontentloaded", timeout: 60000 });
    assert(categoryResponse && categoryResponse.status() === 200, "SEO category page did not return HTTP 200.");
    const categoryCanonical = await desktop.locator('link[rel="canonical"]').getAttribute("href");
    assert(categoryCanonical === BASE + "/seo/amlak/", "SEO category canonical is incorrect: " + categoryCanonical);
    await desktop.goto(BASE + "/", { waitUntil: "domcontentloaded", timeout: 60000 });
    assert((await desktop.locator('link[rel="canonical"]').getAttribute("href")) === BASE + "/", "Homepage canonical changed after category-page test.");
    assert(await desktop.locator("#nativeAdGrowthCta").count() === 1, "Native seller acquisition CTA is missing.");
    assert(await desktop.locator("#shareSiteNative").count() === 1, "Native site sharing button is missing.");
    await desktop.locator("#connection").waitFor({ state: "visible", timeout: 30000 });
    await desktop.waitForFunction(() => {
      const text = document.querySelector("#connection")?.textContent || "";
      return !text.includes("در حال اتصال") && !text.includes("در حال دریافت");
    }, { timeout: 45000 });

    assert(await desktop.locator("h1").filter({ hasText: "نیازمندی‌های مرودشت؛ بازار آگهی‌های محلی" }).count() === 1, "Main Persian heading is missing.");
    assert(await desktop.locator(".seo-category-nav a").count() === 9, "Static SEO category links are missing.");
    assert(await desktop.locator("#shareSiteNative").count() === 1, "Native site sharing button is missing.");
    assert(await desktop.locator("#loadMoreAds").count() === 1, "Progressive ad loading button is missing.");
    assert(await desktop.locator("#cats .cat").count() >= 10, "Category buttons did not render.");
    const connection = (await desktop.locator("#connection").innerText()).trim();
    assert(!connection.includes("خطای دریافت آگهی"), "Ads API failed: " + connection);
    const initialCards = await desktop.locator("#ads .ad").count();
    assert(initialCards > 0 && initialCards <= 24, "Initial listing render should show between 1 and 24 cards. Status: " + connection + "; cards: " + initialCards);
    const privateListingImage = desktop.locator("#ads img[data-private-image]").first();
    assert(await privateListingImage.count() > 0, "No private-image listing thumbnail rendered.");
    await desktop.waitForFunction(() => {
      const img = document.querySelector("#ads img[data-private-image]");
      return !!img && img.complete && img.naturalWidth > 0;
    }, null, { timeout: 20000 });
    report.push("Private image delivery: listing thumbnail loaded through the access-controlled signed URL endpoint.");
    const loadMore = desktop.locator("#loadMoreAds");
    if (await loadMore.isVisible()) {
      await loadMore.click();
      await desktop.waitForFunction(before => document.querySelectorAll("#ads .ad").length > before, initialCards);
      const expandedCards = await desktop.locator("#ads .ad").count();
      assert(expandedCards <= initialCards + 24, "Load more rendered too many cards: " + expandedCards);
      report.push("Progressive listing render: " + initialCards + " initial cards, " + expandedCards + " after load more.");
    } else {
      report.push("Progressive listing render: " + initialCards + " cards; no additional page available.");
    }
    report.push("Homepage: HTTP 200; static SEO links and native sharing available.");

    // A guest may inspect the form, but final submission must route to account
    // signup/login and must not call the submission RPC.
    const guestPostPage = await browser.newPage({ viewport: { width: 390, height: 844 } });
    guestPostPage.on("pageerror", error => errors.push("guest-post: " + error.message));
    let guestSubmissionCalls = 0;
    guestPostPage.on("request", request => {
      if (request.url().includes("/rest/v1/rpc/submit_ad_guarded")) guestSubmissionCalls++;
    });
    await guestPostPage.goto(BASE + "/", { waitUntil: "domcontentloaded", timeout: 60000 });
    await guestPostPage.locator("#connection").waitFor({ state: "visible", timeout: 30000 });
    await guestPostPage.locator("#nativeAdGrowthCta").click();
    await guestPostPage.locator("#formModal.show").waitFor({ state: "visible" });
    await guestPostPage.locator('#form [name="title"]').fill("آگهی آزمایشی مهمان");
    await guestPostPage.locator('#form [name="category"]').selectOption({ index: 1 });
    await guestPostPage.locator("#submitAd").click();
    await guestPostPage.locator('[data-post-step="1"]').waitFor({ state: "visible" });
    await guestPostPage.locator("#submitAd").click();
    await guestPostPage.locator('[data-post-step="2"]').waitFor({ state: "visible" });
    await guestPostPage.locator('#form [name="seller"]').fill("کاربر آزمایشی");
    await guestPostPage.locator('#form [name="phone"]').fill("09123456789");
    await guestPostPage.locator("#submitAd").click();
    await guestPostPage.locator("#accountModal.show").waitFor({ state: "visible" });
    assert(await guestPostPage.locator("#formModal.show").count() === 0 &&
      guestSubmissionCalls === 0,
      "Guest final submission must open account signup/login without calling the submission RPC.");
    report.push("Guest posting gate: final submit redirects to account signup/login and makes no submission RPC request.");
    await guestPostPage.close();

    const desktopNavGeometry = await desktop.locator("#bottomNav").evaluate(nav => {
      const r = nav.getBoundingClientRect();
      const buttons = [...nav.querySelectorAll("button")].map(b => {
        const x = b.getBoundingClientRect();
        return { left: x.left, right: x.right, top: x.top, bottom: x.bottom };
      });
      return { left: r.left, right: r.right, center: (r.left + r.right) / 2,
        width: r.width, viewport: innerWidth, height: r.height, viewportHeight: innerHeight,
        buttons };
    });
    assert(Math.abs(desktopNavGeometry.center - desktopNavGeometry.viewport / 2) <= 1 &&
      desktopNavGeometry.left >= 0 && desktopNavGeometry.right <= desktopNavGeometry.viewport &&
      desktopNavGeometry.buttons.every(b => b.left >= 0 && b.right <= desktopNavGeometry.viewport &&
        b.top >= 0 && b.bottom <= desktopNavGeometry.viewportHeight),
      "Desktop bottom navigation is not centered or one or more buttons are outside the viewport: " +
      JSON.stringify(desktopNavGeometry));
    report.push("Desktop navigation geometry: centered dock; all five buttons inside viewport.");

    await desktop.locator("#q").fill("عبارت-ناموجود-برای-آزمون-۹۸۷۶");
    await desktop.waitForFunction(() => document.querySelectorAll("#ads .ad").length === 0);
    assert(await desktop.locator("#ads .empty").count() === 1, "No-results state did not render.");
    await desktop.locator("#q").fill("");
    await desktop.waitForFunction(() => document.querySelectorAll("#ads .ad").length > 0);
    const suggestionSeed = (await desktop.locator("#ads .ad h3").first().innerText()).trim();
    await desktop.locator("#q").fill(suggestionSeed);
    await desktop.locator("#searchSuggestions [data-search-ad]").first().waitFor({ state: "visible", timeout: 5000 });
    assert((await desktop.locator("#q").evaluate(el => el.oninput?.toString() || "")).includes("renderSearchSuggestions"),
      "Fuzzy-search integration replaced the live-suggestion input handler.");
    assert(await desktop.locator("#q").getAttribute("role") === "combobox" &&
      await desktop.locator("#q").getAttribute("aria-expanded") === "true" &&
      await desktop.locator("#searchSuggestions [role='option']").count() > 0,
      "Live search suggestions are missing or not exposed as an accessible combobox/listbox.");
    await desktop.locator("#q").press("ArrowDown");
    assert(await desktop.evaluate(() => document.activeElement?.classList.contains("search-suggestion")),
      "ArrowDown did not move keyboard focus to the first search suggestion.");
    await desktop.keyboard.press("Enter");
    await desktop.locator("#detailModal.show").waitFor({ state: "visible", timeout: 5000 });
    assert((await desktop.locator("#detail").innerText()).includes(suggestionSeed.slice(0, 20)),
      "Selecting a search suggestion did not open the matching listing.");
    await desktop.locator("#detailModal .close").click();
    await desktop.locator("#detailModal.show").waitFor({ state: "hidden" });
    report.push("Search: no-results/reset, live relevant-ad suggestions, accessible keyboard navigation and opening the selected listing passed.");

    await desktop.locator("#nativeAdGrowthCta").click();
    await desktop.locator("#formModal.show").waitFor({ state: "visible" });
    await desktop.locator("#formModal .close").click();
    await desktop.locator("#formModal.show").waitFor({ state: "hidden" });
    await desktop.goto(BASE + "/?post=1&utm_source=telegram&utm_medium=organic_social&utm_campaign=native_seller_growth&utm_content=channel_post", { waitUntil: "domcontentloaded", timeout: 60000 });
    await desktop.locator("#formModal.show").waitFor({ state: "visible", timeout: 30000 });
    await desktop.locator("#formModal .close").click();
    await desktop.locator("#formModal.show").waitFor({ state: "hidden" });
    await desktop.goto(BASE + "/", { waitUntil: "domcontentloaded", timeout: 60000 });
    await desktop.locator("#connection").waitFor({ state: "visible", timeout: 30000 });
    await desktop.locator('#bottomNav [data-nav="post"]').click();
    await desktop.locator("#formModal.show").waitFor({ state: "visible" });
    await desktop.locator("#formModal .close").click();
    await desktop.locator("#formModal.show").waitFor({ state: "hidden" });
    await desktop.locator('#bottomNav [data-nav="home"]').click();
    assert(await desktop.locator('#bottomNav [data-nav="home"]').getAttribute("aria-current") === "page",
      "Home navigation did not become current after closing the ad form.");
    report.push("Navigation: Home closes the ad form and returns to the home feed.");

    await desktop.locator('#bottomNav [data-nav="post"]').click();
    await desktop.locator("#formModal.show").waitFor({ state: "visible" });
    await desktop.locator("#formModal .close").click();
    await desktop.locator("#formModal.show").waitFor({ state: "hidden" });
    await desktop.locator('#bottomNav [data-nav="favorites"]').click();
    assert(await desktop.locator('#bottomNav [data-nav="favorites"]').getAttribute("aria-current") === "page" &&
      await desktop.locator("#favoriteFilter").evaluate(el => el.classList.contains("active")),
      "Favorites navigation did not close the ad form and activate the saved-ads filter.");
    report.push("Navigation: Favorites closes the ad form and activates saved ads.");

    await desktop.locator('#bottomNav [data-nav="post"]').click();
    await desktop.locator("#formModal.show").waitFor({ state: "visible" });
    await desktop.locator("#formModal .close").click();
    await desktop.locator("#formModal.show").waitFor({ state: "hidden" });
    await desktop.locator('#bottomNav [data-nav="messages"]').click();
    await desktop.locator("#accountModal.show").waitFor({ state: "visible" });
    assert(await desktop.locator('#bottomNav [data-nav="messages"]').getAttribute("aria-current") === "page",
      "Messages navigation did not switch away from the ad form.");
    report.push("Navigation: Messages dismisses the ad form and correctly gates guest access.");

    await desktop.locator('#accountModal [data-close="accountModal"]').click();
    await desktop.locator("#accountModal.show").waitFor({ state: "hidden" });
    await desktop.locator('#bottomNav [data-nav="account"]').click();
    await desktop.locator("#accountModal.show").waitFor({ state: "visible" });
    assert(await desktop.locator('#bottomNav [data-nav="account"]').getAttribute("aria-current") === "page",
      "Account navigation did not become current.");
    const signupCard = desktop.locator('#accountAuthChoices [data-auth-mode="signup"]');
    const loginCard = desktop.locator('#accountAuthChoices [data-auth-mode="login"]');
    assert(await signupCard.isVisible() && await loginCard.isVisible(),
      "Guest account screen must present distinct signup and login choice cards.");
    await signupCard.click();
    assert(await desktop.locator("#accountForm").isVisible() &&
      await desktop.locator('#accountForm input[name="mode"]').inputValue() === "signup" &&
      await desktop.locator("#accountAuthChoices").isHidden(),
      "Signup card did not open the dedicated free-registration form.");
    await desktop.locator("#accountAuthBack").click();
    assert(await signupCard.isVisible() && await loginCard.isVisible(),
      "Back action did not restore the account choice cards.");
    await loginCard.click();
    assert(await desktop.locator('#accountForm input[name="mode"]').inputValue() === "login" &&
      await desktop.locator('#accountForm input[name="password"]').getAttribute("autocomplete") === "current-password" &&
      await desktop.locator("#accountAuthSelectedTitle").textContent() === "ورود به حساب",
      "Login card did not open the existing-account form with login semantics.");
    report.push("Account entry: separate signup/login cards, back navigation and mode-specific password autocomplete pass.");
    await desktop.locator('#accountModal [data-close="accountModal"]').click();
    await desktop.locator("#accountModal.show").waitFor({ state: "hidden" });
    await desktop.locator('#bottomNav [data-nav="home"]').click();
    assert(await desktop.locator('#bottomNav [data-nav="home"]').getAttribute("aria-current") === "page",
      "Home navigation did not become current after closing the account modal.");
    report.push("Navigation: Account and Home switch cleanly without stacking dialogs.");

    await desktop.locator('#bottomNav [data-nav="post"]').click();
    await desktop.locator("#formModal.show").waitFor({ state: "visible" });
    const categoryTiles = desktop.locator("#postCategoryTiles [data-post-category]");
    const categoryNames = await categoryTiles.evaluateAll(elements => elements.map(element => element.dataset.postCategory));
    assert(categoryNames.length === 9, "Ad form should expose all nine marketplace categories: " + JSON.stringify(categoryNames));
    for (let index = 0; index < categoryNames.length; index++) {
      await categoryTiles.nth(index).click();
      const selectedCategory = await desktop.locator("#category").inputValue();
      assert(selectedCategory === categoryNames[index],
        "Selecting category did not update the form category: expected " + categoryNames[index] + ", got " + selectedCategory);
      const dynamicFields = await desktop.locator("#dynamicFields [name]").evaluateAll(elements =>
        elements.filter(element => !element.disabled).map(element => element.name));
      assert(dynamicFields.length > 0,
        "Category-specific form fields did not render for " + categoryNames[index]);
      report.push("Ad form category fields rendered: " + categoryNames[index] + " (" + dynamicFields.length + " fields).");
    }
    await desktop.locator('#postCategoryTiles [data-post-category="خودرو و موتور"]').click();
    const category = desktop.locator("#category");
    assert(await category.inputValue() === "خودرو و موتور", "Vehicle category tile did not update the form.");
    const brand = desktop.locator('#dynamicFields select[name="brand"]');
    const model = desktop.locator('#dynamicFields select[name="model"]');
    assert(await brand.count() === 1 && await model.count() === 1, "Vehicle brand/model selectors are missing.");
    await brand.selectOption({ label: "ایران‌خودرو" });
    assert(await model.isEnabled(), "Vehicle model selector did not enable after brand selection.");
    assert(await model.locator("option").count() > 2, "Vehicle models did not populate.");
    const postProgress = desktop.locator(".post-progress-track");
    assert(await postProgress.getAttribute("role") === "progressbar" &&
      await postProgress.getAttribute("aria-valuenow") === "1",
      "Ad wizard progress is not exposed accessibly to assistive technology.");
    await desktop.locator('#form [name="title"]').fill("تست مسیر ثبت آگهی");
    await desktop.locator("#submitAd").click();
    await desktop.waitForFunction(() => document.querySelector('[data-post-step="1"]')?.hidden === false);
    assert(await postProgress.getAttribute("aria-valuenow") === "2",
      "Ad wizard progress did not advance to step two.");
    await desktop.locator("#submitAd").click();
    await desktop.waitForFunction(() => document.querySelector('[data-post-step="2"]')?.hidden === false);
    assert(await postProgress.getAttribute("aria-valuenow") === "3" &&
      await desktop.locator("#submitAd").isVisible(),
      "Final review step or submit action is not visible.");
    const inlineAction = await desktop.locator(".post-wizard-actions").evaluate(el => ({
      position: getComputedStyle(el).position,
      insideActiveStep: el.parentElement?.matches(`[data-post-step="${document.querySelector("#postStepTitle")?.textContent === "اطلاعات اصلی آگهی" ? "0" : document.querySelector("#postStepTitle")?.textContent === "قیمت، توضیحات و تصاویر" ? "1" : "2"}"]`)
    }));
    assert(inlineAction.position === "static" && inlineAction.insideActiveStep,
      "Wizard action must sit at the end of the active step instead of a fixed bottom bar: " + JSON.stringify(inlineAction));
    await desktop.locator("#postBack").click();
    await desktop.waitForFunction(() => document.querySelector('[data-post-step="1"]')?.hidden === false);
    assert(await postProgress.getAttribute("aria-valuenow") === "2",
      "Ad wizard back action did not restore the correct progress.");
    await desktop.locator("#postBack").click();
    await desktop.waitForFunction(() => document.querySelector('[data-post-step="0"]')?.hidden === false);
    report.push("Ad form: continue/back actions sit at the end of the active step; three-step navigation and accessible progress passed.");

    await desktop.locator("#formModal .close").click();
    await desktop.locator("#formModal.show").waitFor({ state: "hidden" });
    await desktop.screenshot({ path: path.join(artifacts, "homepage-desktop.png"), fullPage: false });
    report.push("Desktop screenshot captured.");

    const mobilePostPage = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
    mobilePostPage.on("pageerror", error => errors.push("mobile-post: " + error.message));
    await mobilePostPage.goto(BASE + "/", { waitUntil: "domcontentloaded", timeout: 60000 });
    await mobilePostPage.locator('#bottomNav [data-nav="post"]').click();
    await mobilePostPage.locator("#formModal.show").waitFor({ state: "visible" });
    const mobileContinue = mobilePostPage.locator("#submitAd");
    await mobileContinue.scrollIntoViewIfNeeded();
    const mobileContinueRect = await mobileContinue.boundingBox();
    const mobileLayering = await mobilePostPage.evaluate(() => {
      const nav = document.querySelector("#bottomNav");
      const button = document.querySelector("#submitAd");
      const rect = button.getBoundingClientRect();
      const topElement = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
      return {
        formOpen: document.querySelector("#formModal").classList.contains("show"),
        navZ: Number(getComputedStyle(nav).zIndex),
        formZ: Number(getComputedStyle(document.querySelector("#formModal")).zIndex),
        buttonReceivesPointer: topElement === button || button.contains(topElement),
        actionPosition: getComputedStyle(document.querySelector(".post-wizard-actions")).position
      };
    });
    assert(mobileContinueRect && mobileContinueRect.y >= 0 &&
      mobileContinueRect.y + mobileContinueRect.height <= 844,
      "Mobile continue action is outside the visible viewport after scrolling to it: " + JSON.stringify(mobileContinueRect));
    assert(mobileLayering.formOpen && mobileLayering.formZ > mobileLayering.navZ,
      "Listing form must layer above the bottom navigation while open: " + JSON.stringify(mobileLayering));
    assert(mobileLayering.buttonReceivesPointer && mobileLayering.actionPosition === "static",
      "Listing continue action must be directly clickable at the end of the active step: " + JSON.stringify(mobileLayering));
    await mobilePostPage.locator('#form [name="title"]').fill("آگهی آزمایشی موبایل");
    await mobileContinue.click();
    await mobilePostPage.waitForFunction(() => document.querySelector('[data-post-step="1"]')?.hidden === false);
    assert(await mobilePostPage.locator("#postStepCount").innerText() === "مرحله ۲ از ۳",
      "Mobile continue action did not advance to the details step.");
    report.push("Mobile ad form: modal layers above navigation, continue action is clickable at the end of the active step, and advances to step two.");
    await mobilePostPage.close();

    // Category-specific filters must narrow results using the saved structured ad details.
    const filterPage = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
    filterPage.on("pageerror", error => errors.push("category-filters: " + error.message));
    await filterPage.route("https://mtelrdfxpwokijvbijot.supabase.co/rest/v1/ads**", route =>
      route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify([
        { id: "filter-tara-manual", title: "تارا دنده‌ای مدل ۱۴۰۲", category: "خودرو و موتور", price: "۱۲۰۰۰۰۰۰۰۰", area: "مرودشت", description: "خودرو سالم", seller: "آزمایشی", icon: "🚗", source: "local", status: "approved", created_at: "2026-12-29T10:00:00Z", published_at: "2026-12-29T10:00:00Z", details: { "برند خودرو": "ایران‌خودرو", "مدل خودرو": "تارا", "گیربکس": "دنده‌ای" }, image_paths: [] },
        { id: "filter-tara-auto", title: "تارا اتوماتیک مدل ۱۴۰۱", category: "خودرو و موتور", price: "۱۳۰۰۰۰۰۰۰۰", area: "مرودشت", description: "خودرو سالم", seller: "آزمایشی", icon: "🚗", source: "local", status: "approved", created_at: "2026-12-28T10:00:00Z", published_at: "2026-12-28T10:00:00Z", details: { "برند خودرو": "ایران‌خودرو", "مدل خودرو": "تارا", "گیربکس": "اتوماتیک" }, image_paths: [] }
      ]) })
    );
    await filterPage.addInitScript(() => { if (!localStorage.getItem("nm_saved_searches")) localStorage.setItem("nm_saved_searches", JSON.stringify([{ name: "تارای من", q: "تارا", category: "خودرو و موتور", min: "", max: "", area: "", filters: {}, sort: "new", favoritesOnly: false, recentOnly: false, localAdsOnly: false, seenAdIds: ["filter-tara-manual"], newAdIds: [] }])); if (!localStorage.getItem("nm_favorites")) localStorage.setItem("nm_favorites", JSON.stringify(["filter-tara-manual"])); });
    await filterPage.goto(BASE + "/", { waitUntil: "domcontentloaded", timeout: 60000 });
    await filterPage.waitForFunction(() => {
      const text = document.querySelector("#connection")?.textContent || "";
      return !text.includes("در حال اتصال") && !text.includes("در حال دریافت");
    }, { timeout: 30000 });
    const alertDebug = await filterPage.evaluate(() => ({ saved: JSON.parse(localStorage.getItem("nm_saved_searches") || "[]"), notice: document.querySelector("#savedSearchNotice")?.textContent, hidden: document.querySelector("#savedSearchNotice")?.hidden, options: [...document.querySelectorAll("#savedSearchSelect option")].map(o => o.textContent), connection: document.querySelector("#connection")?.textContent }));
    assert(await filterPage.locator("#savedSearchNotice").isVisible() && (await filterPage.locator("#savedSearchSelect option").filter({ hasText: "آگهی جدید" }).count()) === 1, "New published ads matching a saved search were not flagged: " + JSON.stringify(alertDebug));
    await filterPage.locator(".advanced summary").click();
    await filterPage.locator("#cats .cat").filter({ hasText: "خودرو و موتور" }).click();
    const transmission = filterPage.locator('[data-cat-filter="transmission"]');
    await transmission.waitFor({ state: "visible" });
    await transmission.selectOption({ label: "دنده‌ای" });
    assert(await filterPage.locator("#ads .ad").count() === 1,
      "Transmission filter did not reduce the two seeded vehicle ads to the manual listing.");
    await transmission.selectOption({ label: "اتوماتیک" });
    assert(await filterPage.locator("#ads .ad").count() === 1 &&
      (await filterPage.locator("#ads .ad h3").innerText()).includes("اتوماتیک"),
      "Changing the transmission filter did not show only the automatic listing.");
    await filterPage.locator("#q").fill("ایران خودرو");
    assert(await filterPage.locator("#ads .ad").count() === 1,
      "Main search did not include structured ad details.");
    // Saved searches preserve the complete browse state and use an inline name field.
    await filterPage.locator('[data-cat-filter="transmission"]').selectOption({ label: "دنده‌ای" });
    await filterPage.locator("#q").fill("ایران خودرو");
    await filterPage.locator("#minPrice").fill("۱۱۰۰۰۰۰۰۰۰");
    await filterPage.locator('[data-sort="cheap"]').click();
    await filterPage.locator("#savedSearchName").fill("تارای دنده‌ای");
    await filterPage.locator("#saveSearch").click();
    assert(await filterPage.locator("#savedSearchSelect option").count() === 3,
      "Saving a search did not add it to the saved-search list.");
    assert(await filterPage.evaluate(() => JSON.parse(localStorage.getItem("nm_saved_searches") || "[]")[0]?.sort) === "cheap",
      "Saved search did not persist the selected sort order.");
    await filterPage.locator("#q").fill("");
    await filterPage.locator('[data-cat-filter="transmission"]').selectOption({ label: "اتوماتیک" });
    await filterPage.locator('[data-sort="expensive"]').click();
    await filterPage.locator("#savedSearchSelect").selectOption("0");
    assert(await filterPage.locator("#ads .ad").count() === 1 &&
      (await filterPage.locator("#ads .ad h3").innerText()).includes("دنده‌ای"),
      "Applying a saved search did not restore its text and category-specific filters.");
    assert(await filterPage.locator('[data-sort="cheap"]').getAttribute("class").then(value => value.includes("active")),
      "Applying a saved search did not restore the selected sort order.");
    await filterPage.reload({ waitUntil: "domcontentloaded" });
    await filterPage.waitForFunction(() => {
      const text = document.querySelector("#connection")?.textContent || "";
      return !text.includes("در حال اتصال") && !text.includes("در حال دریافت");
    }, { timeout: 30000 });
    assert(await filterPage.locator("#savedSearchSelect option").count() === 3,
      "Saved searches did not survive a page reload on the same device.");
    await filterPage.locator("#savedSearchNotice").click();
    assert(await filterPage.locator(".advanced").evaluate(node => node.open), "Tapping the new-ad alert did not open saved-search controls.");
    await filterPage.locator("#savedSearchSelect").selectOption("1");
    assert(await filterPage.locator("#savedSearchNotice").isHidden(), "Opening a saved search did not clear its new-ad alert.");
    report.push("Saved search regression: inline naming, structured filters, sort restoration, same-device persistence and new-ad alerts all passed.");
    await filterPage.locator("#favoriteFilter").click();
    assert(await filterPage.locator("#ads .ad").count() === 1 &&
      (await filterPage.locator("#ads .ad h3").innerText()).includes("دنده‌ای"),
      "Favorites filter did not restrict results to the locally saved listing.");
    assert(await filterPage.locator("#favoriteFilter").getAttribute("class").then(value => value.includes("active")),
      "Favorites filter did not expose its active state.");
    await filterPage.locator("#favoriteFilter").click();
    await filterPage.locator('[data-cat-filter="transmission"]').selectOption("");
    assert(await filterPage.locator("#ads .ad").count() === 2,
      "Disabling the favorites filter did not restore the full result set.");
    report.push("Favorites: saved listing filter and active-state toggle passed with isolated local data.");
    report.push("Category-specific filter regression: transmission choices correctly narrow results; global search includes structured ad details.");
    await filterPage.close();

    // Authenticated My Ads UI regression test with a mocked owner-scoped Supabase response.
    const ownerPage = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
    ownerPage.on("pageerror", error => errors.push("my-ads: " + error.message));
    await ownerPage.addInitScript(() => {
      localStorage.setItem("nm_session", JSON.stringify({
        access_token: "browser-smoke-test-token",
        refresh_token: "",
        user: { id: "123e4567-e89b-12d3-a456-426614174000", email: "qa@example.test", user_metadata: { full_name: "کاربر آزمایشی" } }
      }));
    });
    const ownerAds = [
      { id: "ad-approved", title: "تارا دنده‌ای تمیز", category: "خودرو و موتور", price: "۱٬۲۵۰٬۰۰۰٬۰۰۰", area: "مرودشت", description: "بدون رنگ، آماده بازدید و کارشناسی.", seller: "آزمایشی", phone: "09123456789", icon: "🚗", status: "approved", created_at: "2026-12-28T10:00:00Z", details: { "برند خودرو": "ایران‌خودرو", "مدل خودرو": "تارا", "گیربکس": "دنده‌ای" }, image_paths: ["123e4567-e89b-12d3-a456-426614174000/123e4567-e89b-12d3-a456-426614174001.webp", "123e4567-e89b-12d3-a456-426614174000/123e4567-e89b-12d3-a456-426614174002.webp"] },
      { id: "ad-pending", title: "زمین مسکونی نزدیک شهر", category: "املاک", price: "توافقی", area: "مرودشت", description: "سند آماده انتقال.", icon: "🏠", status: "pending", created_at: "2026-12-27T10:00:00Z", details: { "نوع معامله": "فروش", "متراژ (متر مربع)": "۳۰۰" }, image_paths: [] },
      { id: "ad-sold", title: "یخچال سالم", category: "خانه و زندگی", price: "۱۸٬۰۰۰٬۰۰۰", area: "مرودشت", description: "", icon: "🧊", status: "sold", created_at: "2026-12-26T10:00:00Z", details: {}, image_paths: [] }
    ];
    await ownerPage.route("https://mtelrdfxpwokijvbijot.supabase.co/rest/v1/ads**", async route => {
      const url = new URL(route.request().url());
      if (!url.searchParams.has("owner_id")) return route.continue();
      const payload = (url.searchParams.get("select") || "") === "status" ? ownerAds.map(a => ({ status: a.status })) : ownerAds;
      return route.fulfill({ status: 200, contentType: "application/json",
        headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*" },
        body: JSON.stringify(payload) });
    });
    await ownerPage.route("https://mtelrdfxpwokijvbijot.supabase.co/storage/v1/object/public/ad-images/**", route =>
      route.fulfill({ status: 200, contentType: "image/png", body: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l9sAAAAASUVORK5CYII=", "base64") }));
    await ownerPage.goto(BASE + "/", { waitUntil: "domcontentloaded", timeout: 60000 });
    await ownerPage.locator("#myAdsButton").waitFor({ state: "visible", timeout: 15000 });
    await ownerPage.locator("#myAdsButton").click();
    await ownerPage.locator("#myAdsList .mine-card").first().waitFor({ state: "visible", timeout: 15000 });
    assert(await ownerPage.locator("#myAdsList .mine-card").count() === 3, "My Ads dashboard did not render all owner listings.");
    assert(await ownerPage.locator("#myAdsList .mine-stats > div").count() === 5, "My Ads status summary is incomplete.");
    assert(await ownerPage.locator("#myAdsList .mine-card-details span").count() >= 5, "Category-specific listing details are missing.");
    assert(await ownerPage.locator("#myAdsList .mine-card-media img").count() === 1, "Listing photo is not included in My Ads cards.");
    assert(await ownerPage.locator('[data-sold-mine="ad-approved"]').count() === 1 &&
      await ownerPage.locator('[data-delete-mine="ad-approved"]').count() === 0,
      "Published listing actions do not respect the allowed state transitions.");
    assert(await ownerPage.locator('[data-edit-mine="ad-pending"]').count() === 1 &&
      await ownerPage.locator('[data-delete-mine="ad-pending"]').count() === 1,
      "Pending listing edit/delete actions are missing.");
    assert(await ownerPage.locator('[data-edit-mine="ad-sold"],[data-delete-mine="ad-sold"],[data-sold-mine="ad-sold"]').count() === 0,
      "Sold listing exposes an unsupported action.");
    const myAdsLayout = await ownerPage.locator("#myAdsModal .myads-sheet").evaluate(sheet => ({
      width: sheet.getBoundingClientRect().width, scrollWidth: sheet.scrollWidth,
      viewport: innerWidth, cards: [...sheet.querySelectorAll(".mine-card")].map(card => {
        const r = card.getBoundingClientRect(); return { left: r.left, right: r.right, width: r.width };
      })
    }));
    assert(myAdsLayout.width <= myAdsLayout.viewport + 1 && myAdsLayout.cards.every(card =>
      card.left >= 0 && card.right <= myAdsLayout.viewport + 1),
      "My Ads cards overflow the mobile viewport: " + JSON.stringify(myAdsLayout));
    report.push("My Ads: mocked authenticated owner flow renders all listings, photos, details, status totals and valid actions without mobile overflow.");
    // Edit flow: verify stored category fields and current photos are restored, then submit a valid edit.
    const editPayloads = [], attachedImageSets = [], removedStoragePaths = [];
    await ownerPage.route("https://mtelrdfxpwokijvbijot.supabase.co/rest/v1/rpc/attach_ad_images", async route => {
      attachedImageSets.push(JSON.parse(route.request().postData() || "{}"));
      return route.fulfill({ status: 200, contentType: "application/json",
        headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*" }, body: "true" });
    });
    await ownerPage.route("https://mtelrdfxpwokijvbijot.supabase.co/storage/v1/object/ad-images", async route => {
      removedStoragePaths.push(JSON.parse(route.request().postData() || "{}").prefixes || []);
      return route.fulfill({ status: 200, contentType: "application/json",
        headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*" }, body: "{}" });
    });
    await ownerPage.route("https://mtelrdfxpwokijvbijot.supabase.co/rest/v1/rpc/edit_own_ad_with_contact_consent", async route => {
      editPayloads.push(JSON.parse(route.request().postData() || "{}"));
      return route.fulfill({ status: 200, contentType: "application/json",
        headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*" }, body: "true" });
    });
    await ownerPage.locator('[data-edit-mine="ad-approved"]').click();
    await ownerPage.locator("#editAdModal.show").waitFor({ state: "visible", timeout: 10000 });
    assert(await ownerPage.locator('#editAdForm [name="title"]').inputValue() === "تارا دنده‌ای تمیز",
      "Edit form did not restore the listing title.");
    assert(await ownerPage.locator("#editCurrentPhotos img").count() === 2,
      "Edit form did not restore all existing listing photos.");
    assert(await ownerPage.locator("#editCurrentPhotos [data-remove-current-edit-photo]").count() === 2 &&
      await ownerPage.locator("#editCurrentPhotos [data-move-current-edit-photo]").count() === 4,
      "Existing listing photos do not expose accessible remove and reorder controls.");
    await ownerPage.locator('#editCurrentPhotos [data-move-current-edit-photo="1"][data-move-direction="-1"]').click();
    assert((await ownerPage.locator("#editCurrentPhotos img").first().getAttribute("data-private-image")).includes("123e4567-e89b-12d3-a456-426614174002.webp") &&
      (await ownerPage.locator("#editCurrentPhotos .edit-photo-card span").first().textContent()).includes("اصلی"),
      "Moving a photo up did not change the cover image.");
    await ownerPage.locator('#editCurrentPhotos [data-remove-current-edit-photo="1"]').click();
    assert(await ownerPage.locator("#editCurrentPhotos img").count() === 1 &&
      (await ownerPage.locator("#editPhotoHint").textContent()).includes("حذف ۱ تصویر"),
      "Removing an existing photo did not update the pending edit preview.");
    assert(await ownerPage.locator('#editDynamicFields [name="brand"]').inputValue() === "ایران‌خودرو",
      "Edit form did not restore the saved vehicle brand.");
    assert(await ownerPage.locator('#editDynamicFields [name="model"]').inputValue() === "تارا",
      "Edit form did not restore the saved vehicle model.");
    await ownerPage.locator('#editAdForm [name="title"]').fill("تارا دنده‌ای تمیز و کارشناسی‌شده");
    await ownerPage.locator("#editAdForm").evaluate(form => form.requestSubmit());
    await ownerPage.waitForFunction(() => document.querySelector("#editAdModal")?.getAttribute("aria-hidden") === "true", { timeout: 15000 });
    assert(editPayloads.length === 1 && editPayloads[0].p_title === "تارا دنده‌ای تمیز و کارشناسی‌شده",
      "Edit form did not submit the updated listing payload.");
    assert(editPayloads[0].p_phone === "09123456789" && editPayloads[0].p_details["مدل خودرو"] === "تارا",
      "Edit form did not preserve required contact or category-specific fields.");
    assert(editPayloads[0].p_contact_consent === false,
      "Native listings must not inherit Divar phone-display consent.");
    assert(attachedImageSets.length === 1 && attachedImageSets[0].p_paths.length === 1 &&
      attachedImageSets[0].p_paths[0] === ownerAds[0].image_paths[1],
      "Reordered cover image was not persisted in the listing image path order.");
    assert(removedStoragePaths.length === 1 && removedStoragePaths[0][0] === ownerAds[0].image_paths[0],
      "Removed image object was not sent to the owner-scoped Storage delete endpoint.");
    report.push("Edit Ad: saved fields restore, photos can be removed and reordered, the cover image order persists, and Storage cleanup is requested.");

    await ownerPage.close();

    const mobile = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
    mobile.on("pageerror", error => errors.push("mobile: " + error.message));
    const mobileResponse = await mobile.goto(BASE + "/", { waitUntil: "domcontentloaded", timeout: 60000 });
    assert(mobileResponse && mobileResponse.status() === 200, "Mobile homepage did not return HTTP 200.");
    await mobile.locator("#connection").waitFor({ state: "visible", timeout: 30000 });
    await mobile.waitForFunction(() => {
      const text = document.querySelector("#connection")?.textContent || "";
      return !text.includes("در حال اتصال") && !text.includes("در حال دریافت");
    }, { timeout: 45000 });
    const dimensions = await mobile.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      document: document.documentElement.scrollWidth
    }));
    assert(dimensions.document <= dimensions.viewport + 1,
      "Horizontal overflow on mobile: viewport=" + dimensions.viewport + ", document=" + dimensions.document);
    const mobileSeed = (await mobile.locator("#ads .ad h3").first().innerText()).trim();
    await mobile.locator("#q").fill(mobileSeed);
    await mobile.locator("#searchSuggestions [data-search-ad]").first().waitFor({ state: "visible", timeout: 5000 });
    const touchScrollLock = await mobile.evaluate(() => {
      const outside = document.querySelector("#quickSearch");
      const inside = document.querySelector("#searchSuggestions button");
      const outsideMove = new Event("touchmove", { bubbles: true, cancelable: true });
      outside.dispatchEvent(outsideMove);
      const insideMove = new Event("touchmove", { bubbles: true, cancelable: true });
      inside.dispatchEvent(insideMove);
      return { outsidePrevented: outsideMove.defaultPrevented, insidePrevented: insideMove.defaultPrevented,
        bodyOverflow: getComputedStyle(document.body).overflow };
    });
    assert(touchScrollLock.outsidePrevented && !touchScrollLock.insidePrevented && touchScrollLock.bodyOverflow === "hidden",
      "Live search suggestions did not isolate touch scrolling from the page: " + JSON.stringify(touchScrollLock));
    report.push("Mobile live search: touch movement is blocked behind suggestions and remains available inside the suggestion panel.");
    await mobile.locator("#q").fill("");
    const mobileNavGeometry = await mobile.locator("#bottomNav").evaluate(nav => {
      const r = nav.getBoundingClientRect();
      const buttons = [...nav.querySelectorAll("button")].map(b => {
        const x = b.getBoundingClientRect();
        return { left: x.left, right: x.right, top: x.top, bottom: x.bottom };
      });
      return { left: r.left, right: r.right, center: (r.left + r.right) / 2,
        width: r.width, viewport: innerWidth, height: r.height, viewportHeight: innerHeight,
        buttons };
    });
    assert(Math.abs(mobileNavGeometry.center - mobileNavGeometry.viewport / 2) <= 1 &&
      mobileNavGeometry.left >= 0 && mobileNavGeometry.right <= mobileNavGeometry.viewport &&
      mobileNavGeometry.buttons.length === 5 &&
      mobileNavGeometry.buttons.every(b => b.left >= 0 && b.right <= mobileNavGeometry.viewport &&
        b.top >= 0 && b.bottom <= mobileNavGeometry.viewportHeight),
      "Mobile bottom navigation is not centered or one or more buttons are outside the viewport: " +
      JSON.stringify(mobileNavGeometry));
    report.push("Mobile navigation geometry: centered dock; all five buttons inside viewport.");
    const postLabelGeometry = await mobile.locator('#bottomNav [data-nav="post"]').evaluate(button => {
      const icon = button.querySelector(".nav-icon").getBoundingClientRect();
      const label = button.querySelector("small").getBoundingClientRect();
      return { iconBottom: icon.bottom, labelTop: label.top, iconHeight: icon.height,
        labelHeight: label.height, buttonHeight: button.getBoundingClientRect().height };
    });
    assert(postLabelGeometry.labelTop >= postLabelGeometry.iconBottom - 1 &&
      postLabelGeometry.labelHeight > 0,
      "Post label overlaps the icon: " + JSON.stringify(postLabelGeometry));
    report.push("Post action: label is fully below the raised icon with no overlap.");
    assert(await mobile.locator('#bottomNav [data-nav="post"]').isVisible(), "Mobile bottom navigation is not visible.");
    assert(await mobile.locator('#bottomNav [data-nav="messages"]').isVisible(), "Mobile messages navigation is not visible.");
    assert(await mobile.locator("#pushToggle").count() === 1, "Web Push opt-in control is missing from the inbox.");
    const appCss = await mobile.request.get(BASE + "/app.css?v=20261231-reduced-motion1");
    const appCssText = await appCss.text();
    assert(appCssText.includes("@media (prefers-reduced-motion: reduce)") && appCssText.includes("animation-duration:.01ms!important") && appCssText.includes("scroll-behavior:auto!important"), "Reduced-motion accessibility styles are missing from the deployed stylesheet.");
    assert(appCssText.includes(".app-toast-host") && appCssText.includes("width:max-content") && appCssText.includes(".app-toast-device"), "Compact notification switch or device-specific success toast styles are missing.");
    report.push("Notification UX: compact switch and custom toast styles passed.");
    const serviceWorkerReady = await mobile.evaluate(async () => {
      if (!("serviceWorker" in navigator)) return false;
      const registration = await Promise.race([
        navigator.serviceWorker.ready,
        new Promise(resolve => setTimeout(() => resolve(null), 12000))
      ]);
      return !!registration?.active && registration.scope.includes("/niazmandi-marvdasht/");
    });
    assert(serviceWorkerReady, "Messaging PWA service worker did not become active.");
    const accountAndWorker = await mobile.evaluate(async () => {
      const registration = await navigator.serviceWorker.getRegistration();
      const [workerResponse, appResponse, stylesResponse] = await Promise.all([
        fetch("./sw.js?v=140", { cache: "no-store" }),
        fetch("./app.js", { cache: "no-store" }),
        fetch("./app.css?v=20261231-reduced-motion1", { cache: "no-store" })
      ]);
      const [worker, app, styles] = await Promise.all([workerResponse.text(), appResponse.text(), stylesResponse.text()]);
      const ids = ["accountDashboard", "accountStats", "accountStatPublished", "accountStatPending",
        "accountStatSold", "accountProfileForm", "accountEditProfileBtn", "accountResetPasswordBtn"];
      return {
        activeScript: registration?.active?.scriptURL || "",
        workerStatus: workerResponse.status,
        appStatus: appResponse.status,
        cacheV140: worker.includes("niazmandi-marvdasht-v142"),
        bottomNavModern: styles.includes(".bottom-nav{position:fixed;z-index:130;left:50%;right:auto") && styles.includes("width:min(620px,calc(100% - 20px))") && styles.includes(".nav-icon") && styles.includes("aria-current"),
        noMissingAccountCss: !worker.includes('"./account.css"'),
        appRegistersV134: app.includes('sw.js?v=140'),
        accountMarkupPresent: ids.every(id => document.getElementById(id)),
        notificationMarkupPresent: !!document.querySelector("#accountPushToggle.account-push-toggle .account-push-switch") && !!document.querySelector(".account-notify-card .account-push-hint"),
        notificationStylesPresent: styles.includes(".account-notify-card") && styles.includes(".account-push-switch")
      };
    });
    assert(accountAndWorker.activeScript.includes("sw.js?v=140"),
      "Live site is not running the updated Service Worker v140: " + accountAndWorker.activeScript);
    assert(accountAndWorker.workerStatus === 200 && accountAndWorker.appStatus === 200 &&
      accountAndWorker.cacheV140 && accountAndWorker.noMissingAccountCss &&
      accountAndWorker.appRegistersV134 && accountAndWorker.accountMarkupPresent &&
      accountAndWorker.notificationMarkupPresent && accountAndWorker.notificationStylesPresent && accountAndWorker.bottomNavModern,
      "Live account center or Service Worker v140 / notification UI assets are incomplete: " + JSON.stringify(accountAndWorker));
    report.push("Account center: profile, statistics and recovery UI are present; live Service Worker v140 is active and its shell references only available assets.");
    report.push("Bottom navigation: modern dock, accessible active state and five-way modal switching verified in desktop journey.");
    report.push("Web Push: opt-in control is present; service worker is active; no permission is requested automatically.");
    await mobile.locator('#bottomNav [data-nav="messages"]').click();
    await mobile.locator("#accountModal.show").waitFor({ state: "visible", timeout: 5000 });
    report.push("Messaging: guest access is gated by sign-in before inbox access.");
    await mobile.locator('#accountModal [data-close="accountModal"]').click();
    await mobile.locator("#accountModal.show").waitFor({ state: "hidden" });
    await mobile.locator("#bottomNav [data-nav=\"home\"]").click();
    await mobile.screenshot({ path: path.join(artifacts, "homepage-mobile.png"), fullPage: false });
    report.push("Mobile: no horizontal overflow; bottom navigation visible.");

    const recovery = await browser.newPage({ viewport: { width: 390, height: 844 } });
    recovery.on("pageerror", error => errors.push("recovery: " + error.message));
    const recoveryResponse = await recovery.goto(BASE + "/", { waitUntil: "domcontentloaded", timeout: 60000 });
    assert(recoveryResponse && recoveryResponse.status() === 200, "Recovery test page did not return HTTP 200.");
    await recovery.locator("#bottomNav [data-nav='post']").waitFor({ state: "visible", timeout: 15000 });
    const seeded = await recovery.evaluate(async () => {
      if (typeof window.savePendingSubmissionRecord !== "function") return false;
      await window.savePendingSubmissionRecord({
        key: "f12a8b3e-94bd-4f0b-8ad3-62c1e57c3d71",
        id: "d2e8c8d7-ef15-4c4f-a4f5-4d6c8c9e1a31",
        ownerId: null,
        photoBlobs: [],
        uploadedPaths: [],
        nextPhoto: 0,
        createdAt: Date.now(),
        status: "uploading"
      });
      return true;
    });
    assert(seeded, "IndexedDB pending submission could not be saved.");
    await recovery.reload({ waitUntil: "domcontentloaded" });
    await recovery.locator("#bottomNav [data-nav='post']").click();
    await recovery.locator("#pendingAdSubmissionNotice").waitFor({ state: "visible", timeout: 10000 });
    assert((await recovery.locator("#submitAd").innerText()).includes("تلاش دوباره"),
      "Recovered submission did not restore the resume action.");
    const recoveryLocks = await recovery.locator("#form").evaluate(form => ({
      titleDisabled: !!form.elements.title?.disabled,
      phoneDisabled: !!form.elements.phone?.disabled,
      submitEnabled: !form.querySelector("#submitAd")?.disabled,
      discardEnabled: !form.querySelector("#discardPendingSubmission")?.disabled
    }));
    assert(recoveryLocks.titleDisabled && recoveryLocks.phoneDisabled &&
      recoveryLocks.submitEnabled && recoveryLocks.discardEnabled,
      "Recovered submission did not lock the original fields safely: " + JSON.stringify(recoveryLocks));
    recovery.once("dialog", dialog => dialog.accept());
    await recovery.locator("#discardPendingSubmission").click();
    await recovery.locator("#pendingAdSubmissionNotice").waitFor({ state: "hidden", timeout: 5000 });
    const recoveryCleared = await recovery.locator("#form").evaluate(form => !form.elements.title.disabled && !form.elements.phone.disabled);
    assert(recoveryCleared, "Clearing the test recovery record did not unlock the form.");
    report.push("Persistent recovery: IndexedDB state survived a page reload, restored the same pending ad, locked fields, and cleared only after confirmation.");
    await recovery.close();

    const admin = await browser.newPage({ viewport: { width: 1365, height: 900 } });
    admin.on("pageerror", error => errors.push("admin: " + error.message));
    const adminResponse = await admin.goto(BASE + "/admin.html", { waitUntil: "domcontentloaded", timeout: 60000 });
    assert(adminResponse && adminResponse.status() === 200, "Admin page did not return HTTP 200.");
    await admin.locator("#loginForm").waitFor({ state: "visible", timeout: 15000 });
    assert(await admin.locator("#email").count() === 1 && await admin.locator("#password").count() === 1,
      "Admin login fields are missing.");
    assert(await admin.locator("#passkeyLoginBtn").count() === 1,
      "Admin passkey login control is missing.");
    const adminListAsset = await admin.request.get(BASE + "/admin.js?v=20261230-verifiedpublish1");
    const adminListSource = await adminListAsset.text();
    assert(adminListAsset.status() === 200 && adminListSource.includes("async function fetchAllAdminAds") && adminListSource.includes('id="loadMoreAds"'),
      "Admin moderation list pagination is not deployed.");
    const sessionTimerAsset = await admin.request.get(BASE + "/admin-session.js?v=20261230-idle15m3");
    const sessionTimerSource = await sessionTimerAsset.text();
    assert(sessionTimerAsset.status() === 200 && sessionTimerSource.includes("function formatCountdown(remaining)") &&
      sessionTimerSource.includes("node.textContent = formatCountdown(remaining)"),
      "Admin session timer formatter was not deployed.");
    const passkeyAsset = await admin.request.get(BASE + "/admin-passkey.js?v=20261230-passkey1");
    assert(passkeyAsset.status() === 200 && (await passkeyAsset.text()).includes("signInWithPasskey"),
      "Admin passkey module was not deployed or does not expose passkey sign-in.");
    assert(await admin.locator("#dashboard").isHidden(), "Admin dashboard should remain protected before login.");
    await admin.screenshot({ path: path.join(artifacts, "admin-login.png"), fullPage: false });
    report.push("Admin: login page loads; dashboard remains hidden before authentication.");

    const syntheticAdminAds = Array.from({ length: 1200 }, (_, index) => ({
      id: "ci-admin-ad-" + String(index + 1).padStart(4, "0"),
      title: "آگهی آزمایشی پنل " + String(index + 1).padStart(4, "0"),
      category: "خرید و فروش",
      price: "توافقی",
      area: "مرودشت",
      description: "داده ساختگی برای آزمون صفحه‌بندی؛ هیچ داده واقعی تغییر نمی‌کند.",
      seller: "آزمون خودکار",
      phone: null,
      icon: "🧪",
      status: "pending",
      created_at: new Date(Date.now() - index * 1000).toISOString(),
      details: {},
      image_paths: [],
      source: "native",
      external_id: null,
      source_url: null,
      contact_consent: false,
      contact_consent_at: null,
      contact_consent_source: null
    }));
    const adminPageOffsets = [];
    let unexpectedAdminWrites = 0;
    let approvalAttempts = 0;
    let approvalChanges = 0;
    let forceNoopApproval = false;
    await admin.route("https://mtelrdfxpwokijvbijot.supabase.co/**", async route => {
      const request = route.request();
      const url = new URL(request.url());
      const method = request.method();
      if (url.pathname === "/rest/v1/ads" && method === "GET" && url.searchParams.has("offset")) {
        const offset = Number(url.searchParams.get("offset") || 0);
        const limit = Number(url.searchParams.get("limit") || 500);
        adminPageOffsets.push(offset);
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(syntheticAdminAds.slice(offset, offset + limit))
        });
        return;
      }
      if (url.pathname === "/rest/v1/ads" && method === "PATCH") {
        approvalAttempts++;
        const id = (url.searchParams.get("id") || "").replace(/^eq\./, "");
        const patch = JSON.parse(request.postData() || "{}");
        const target = syntheticAdminAds.find(ad => String(ad.id) === id);
        if (!forceNoopApproval && target && target.status === "pending" && patch.status === "approved") {
          target.status = "approved";
          approvalChanges++;
          await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify([{ ...target }]) });
        } else {
          await route.fulfill({ status: 200, contentType: "application/json", body: "[]" });
        }
        return;
      }
      if (url.pathname === "/rest/v1/ads" && method === "HEAD") {
        const filter = url.searchParams.get("status");
        const count = filter === "eq.pending" ? syntheticAdminAds.filter(ad => ad.status === "pending").length :
          filter === "eq.approved" ? syntheticAdminAds.filter(ad => ad.status === "approved").length :
          filter === "eq.rejected" ? syntheticAdminAds.filter(ad => ad.status === "rejected").length : syntheticAdminAds.length;
        await route.fulfill({ status: 200, headers: { "content-range": "0-0/" + count }, body: "" });
        return;
      }
      if (url.pathname === "/rest/v1/ads" && method === "GET") {
        const limit = Number(url.searchParams.get("limit") || 1000);
        await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(syntheticAdminAds.slice(0, limit)) });
        return;
      }
      if (url.pathname === "/rest/v1/ads" && method !== "GET" && method !== "HEAD") unexpectedAdminWrites++;
      if (url.pathname.endsWith("/functions/v1/divar-marvdasht-sync")) {
        await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ found: false }) });
        return;
      }
      if (url.pathname.endsWith("/rest/v1/rpc/admin_analytics")) {
        await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ totals: {}, series: [], top_ads: [], categories: [] }) });
        return;
      }
      if (url.pathname.endsWith("/rest/v1/rpc/admin_analytics_detail")) {
        await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ totals: {}, sessions: [], events: [], pages: [], actions: [] }) });
        return;
      }
      if (url.pathname.endsWith("/rest/v1/rpc/admin_analytics_top_ad_times")) {
        await route.fulfill({ status: 200, contentType: "application/json", body: "[]" });
        return;
      }
      await route.fulfill({ status: 200, contentType: "application/json", body: "{}" });
    });
    await admin.waitForFunction(() => typeof window.__adminAcceptPasskeySession === "function", null, { timeout: 10000 });
    await admin.evaluate(async () => {
      await window.__adminAcceptPasskeySession({
        access_token: "eyJhbGciOiJub25lIn0.eyJhcHBfbWV0YWRhdGEiOnsicm9sZSI6ImFkbWluIn19.synthetic-ci-signature",
        user: { email: "synthetic-admin@example.invalid" }
      });
    });
    await admin.locator("#dashboard").waitFor({ state: "visible", timeout: 15000 });
    await admin.locator("#summary").waitFor({ state: "visible" });
    const normalizeFaNumber = value => value.replace(/[٬,]/g, "");
    assert(normalizeFaNumber(await admin.locator("#summary").innerText()).includes("۱۰۰ از ۱۲۰۰"),
      "Synthetic authenticated admin did not load the complete 1,200-ad result set: " + await admin.locator("#summary").innerText());
    const parseFaNumber = value => Number(value.replace(/[۰-۹]/g, digit => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit))).replace(/[٠-٩]/g, digit => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit))).replace(/[^0-9]/g, ""));
    const totalKpiText = await admin.locator("#nTotal").innerText();
    const pendingKpiText = await admin.locator("#nPending").innerText();
    assert(parseFaNumber(totalKpiText) === 1200 && parseFaNumber(pendingKpiText) === 1200,
      "Admin KPIs did not use the full paginated result set: total=" + totalKpiText + ", pending=" + pendingKpiText);
    assert(JSON.stringify(adminPageOffsets) === JSON.stringify([0, 500, 1000]),
      "Admin did not request all pages in 500-row chunks: " + JSON.stringify(adminPageOffsets));
    assert(await admin.locator("#cards .card").count() === 100,
      "Admin should render only the first 100 cards for responsiveness.");
    await admin.locator("#loadMoreAds").click();
    const expandedSummary = await admin.locator("#summary").innerText();
    assert(normalizeFaNumber(expandedSummary).includes("۲۰۰ از ۱۲۰۰"),
      "Load-more did not advance the visible page to 200 of 1,200: " + expandedSummary);
    assert(await admin.locator("#cards .card").count() === 200,
      "Load-more did not render the next 100 moderation cards.");
    admin.once("dialog", dialog => dialog.accept());
    await admin.locator("#cards .card").first().locator('[data-act="approve"]').click();
    await admin.waitForFunction(() => {
      const number = value => Number((value || "").replace(/[۰-۹]/g, d => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d))).replace(/[^0-9]/g, ""));
      return number(document.querySelector("#nPending")?.textContent) === 1199 &&
        number(document.querySelector("#nApproved")?.textContent) === 1;
    }, null, { timeout: 10000 });
    assert(approvalAttempts === 1 && approvalChanges === 1 && syntheticAdminAds[0].status === "approved",
      "Admin did not verify and reflect the successful single-ad approval.");
    report.push("Single-ad approval: mocked database returned the changed row; admin verified it, showed success, and refreshed pending/approved KPIs.");

    forceNoopApproval = true;
    await admin.locator("#toast").evaluate(el => el.classList.remove("show"));
    admin.once("dialog", dialog => dialog.accept());
    await admin.locator("#cards .card").first().locator('[data-act="approve"]').click();
    await admin.locator("#error:not(.hidden)").waitFor({ state: "visible", timeout: 10000 });
    assert((await admin.locator("#error").innerText()).includes("هیچ تغییری در وضعیت آگهی ثبت نشد"),
      "A no-op approval must display a clear error instead of claiming success.");
    assert(!(await admin.locator("#toast").evaluate(el => el.classList.contains("show"))),
      "A no-op approval must not display a success toast.");
    assert(approvalAttempts === 2 && approvalChanges === 1,
      "The no-op approval test unexpectedly changed synthetic data.");
    assert(unexpectedAdminWrites === 0,
      "Synthetic admin pagination test unexpectedly attempted an unmocked write: " + unexpectedAdminWrites);
    report.push("No-op approval: empty database response produced a visible error and no success toast; all database traffic remained mocked.");



    // Registration and password-recovery journeys are isolated from production Auth.
    const authPage = await browser.newPage({ viewport: { width: 390, height: 844 } });
    authPage.on("pageerror", error => errors.push("auth: " + error.message));
    const authRequests = [];
    authPage.on("dialog", async dialog => { await dialog.accept(); });
    await authPage.route("https://mtelrdfxpwokijvbijot.supabase.co/auth/v1/**", async route => {
      const request = route.request();
      const url = new URL(request.url());
      const body = JSON.parse(request.postData() || "{}");
      authRequests.push({ path: url.pathname, body });
      if (url.pathname.endsWith("/signup")) {
        return route.fulfill({ status: 200, contentType: "application/json",
          body: JSON.stringify({ id: "synthetic-signup-user", email: body.email }) });
      }
      if (url.pathname.endsWith("/recover")) {
        return route.fulfill({ status: 200, contentType: "application/json", body: "{}" });
      }
      return route.fulfill({ status: 400, contentType: "application/json",
        body: JSON.stringify({ msg: "Unexpected synthetic Auth request." }) });
    });
    await authPage.goto(BASE + "/", { waitUntil: "domcontentloaded", timeout: 60000 });
    await authPage.locator('#bottomNav [data-nav="account"]').click();
    await authPage.locator("#accountModal.show").waitFor({ state: "visible" });
    await authPage.evaluate(() => {
      const filler=document.createElement("div");
      filler.dataset.scrollLockTestFiller="1";
      filler.style.height="1200px";
      document.querySelector("#accountModal .account-sheet").append(filler);
    });
    const pageScrollBeforeModalWheel=await authPage.evaluate(()=>window.scrollY);
    assert(await authPage.locator("body").evaluate(el=>getComputedStyle(el).position)==="fixed",
      "Opening an account modal did not lock the background document.");
    const touchBackdropResult=await authPage.evaluate(()=>{
      const modal=document.querySelector("#accountModal");
      const makeTouch=(target,y)=>new Touch({identifier:77,target,clientX:20,clientY:y});
      const start=makeTouch(modal,420);
      modal.dispatchEvent(new TouchEvent("touchstart",{bubbles:true,cancelable:true,touches:[start],targetTouches:[start],changedTouches:[start]}));
      const moved=makeTouch(modal,350);
      const move=new TouchEvent("touchmove",{bubbles:true,cancelable:true,touches:[moved],targetTouches:[moved],changedTouches:[moved]});
      modal.dispatchEvent(move);
      return move.defaultPrevented;
    });
    assert(touchBackdropResult,"A finger swipe on the modal backdrop was not prevented.");
    const touchSheetResult=await authPage.evaluate(()=>{
      const sheet=document.querySelector("#accountModal .account-sheet");
      sheet.scrollTop=100;
      const makeTouch=(target,y)=>new Touch({identifier:78,target,clientX:200,clientY:y});
      const start=makeTouch(sheet,420);
      sheet.dispatchEvent(new TouchEvent("touchstart",{bubbles:true,cancelable:true,touches:[start],targetTouches:[start],changedTouches:[start]}));
      const moved=makeTouch(sheet,380);
      const move=new TouchEvent("touchmove",{bubbles:true,cancelable:true,touches:[moved],targetTouches:[moved],changedTouches:[moved]});
      sheet.dispatchEvent(move);
      return {prevented:move.defaultPrevented,scrollTop:sheet.scrollTop};
    });
    assert(!touchSheetResult.prevented && touchSheetResult.scrollTop===100,
      "A finger swipe inside the account sheet was incorrectly blocked.");
    await authPage.mouse.move(12,28);
    await authPage.mouse.wheel(0,520);
    await authPage.waitForTimeout(120);
    assert(await authPage.evaluate(()=>window.scrollY)===pageScrollBeforeModalWheel,
      "Wheel scrolling over the modal backdrop moved the background page.");
    const accountSheet=authPage.locator("#accountModal .account-sheet");
    await authPage.mouse.move(190,620);
    await authPage.mouse.wheel(0,520);
    await authPage.waitForTimeout(120);
    assert(await accountSheet.evaluate(el=>el.scrollTop)>0 &&
      await authPage.evaluate(()=>window.scrollY)===pageScrollBeforeModalWheel,
      "The account sheet must scroll independently while the background remains fixed.");
    report.push("Modal scroll isolation: background page remains fixed on backdrop gestures while the account sheet scrolls independently.");
    await authPage.evaluate(()=>document.querySelector("[data-scroll-lock-test-filler]")?.remove());
    await authPage.locator('#accountModal [data-close="accountModal"]').click();
    await authPage.locator("#accountModal.show").waitFor({state:"hidden"});
    await authPage.waitForFunction(()=>getComputedStyle(document.body).position!=="fixed");
    assert(!await authPage.locator("html").evaluate(el=>el.classList.contains("modal-scroll-locked")) &&
      await authPage.evaluate(()=>window.scrollY)===pageScrollBeforeModalWheel,
      "Closing the final modal did not restore document scrolling at the original position.");
    await authPage.locator('#bottomNav [data-nav="account"]').click();
    await authPage.locator("#accountModal.show").waitFor({state:"visible"});
    await authPage.locator('#accountAuthChoices [data-auth-mode="signup"]').click();
    assert(await authPage.locator("#accountAuthChoices").isHidden() &&
      await authPage.locator("#accountForm").isVisible() &&
      await authPage.locator('#accountForm [name="mode"]').inputValue() === "signup" &&
      await authPage.locator("#accountAuthSelectedTitle").textContent().then(value => value.includes("ساخت حساب رایگان")),
      "Signup choice card did not open its dedicated registration form.");
    await authPage.locator("#accountAuthBack").click();
    assert(await authPage.locator("#accountAuthChoices").isVisible() &&
      await authPage.locator("#accountForm").isHidden(),
      "Back action did not return to the account choice cards.");
    await authPage.locator('#accountAuthChoices [data-auth-mode="login"]').click();
    assert(await authPage.locator('#accountForm [name="mode"]').inputValue() === "login" &&
      await authPage.locator("#accountAuthSelectedTitle").textContent().then(value => value.includes("ورود به حساب")),
      "Login choice card did not select the login form.");
    await authPage.locator("#accountAuthBack").click();
    await authPage.locator('#accountAuthChoices [data-auth-mode="signup"]').click();
    const accountLayers = await authPage.evaluate(() => ({
      account: Number.parseInt(getComputedStyle(document.querySelector("#accountModal")).zIndex, 10),
      bottomNav: Number.parseInt(getComputedStyle(document.querySelector("#bottomNav")).zIndex, 10)
    }));
    assert(accountLayers.account > accountLayers.bottomNav,
      "Account modal must render above the mobile bottom navigation.");
    await authPage.locator('#accountForm [name="email"]').fill("qa-signup@example.invalid");
    await authPage.locator('#accountForm [name="password"]').fill("short1");
    await authPage.locator("#accountSubmit").click();
    assert(authRequests.length === 0,
      "A password shorter than eight characters reached the Auth endpoint.");
    await authPage.locator('#accountForm [name="password"]').fill("safe-test-password-2026");
    await authPage.locator("#accountSubmit").click();
    assert(authRequests.length === 1 && authRequests[0].path.endsWith("/signup") &&
      authRequests[0].body.email === "qa-signup@example.invalid" &&
      authRequests[0].body.password === "safe-test-password-2026",
      "Free email registration did not send the expected isolated Auth payload.");
    assert(await authPage.locator("#accountModal.show").isVisible() &&
      await authPage.locator("#accountDashboard").isHidden(),
      "Email-confirmation signup should not create a logged-in client session without an access token.");
    await authPage.locator("#accountForgotPassword").click();
    assert(authRequests.length === 2 && authRequests[1].path.endsWith("/recover") &&
      authRequests[1].body.email === "qa-signup@example.invalid" &&
      authRequests[1].body.redirect_to === new URL(BASE + "/").origin + new URL(BASE + "/").pathname,
      "Password recovery did not send the entered email and same-site redirect.");
    await authPage.waitForFunction(() => !document.querySelector("#accountForgotPassword").disabled, null, { timeout: 5000 });
    assert(await authPage.locator("#accountForgotPassword").isEnabled(),
      "Password-recovery control remained disabled after the request completed.");
    report.push("Account Auth: short-password rejection, email signup, confirmation-required state and password recovery passed with mocked Auth; no real account was created.");
    await authPage.close();


    // Corrupted or wrong-shaped local browser storage must not crash the marketplace.
    const storageRecovery = await browser.newPage({ viewport: { width: 390, height: 844 } });
    const storageErrors = [];
    storageRecovery.on("pageerror", error => storageErrors.push(error.message));
    await storageRecovery.addInitScript(() => {
      localStorage.setItem("nm_session", "{broken-json");
      localStorage.setItem("nm_favorites", "{}");
      localStorage.setItem("nm_compare", "null");
      localStorage.setItem("nm_recent", "{");
      localStorage.setItem("nm_saved_searches", "{}");
    });
    const storageResponse = await storageRecovery.goto(BASE + "/", { waitUntil: "domcontentloaded", timeout: 60000 });
    assert(storageResponse && storageResponse.status() === 200,
      "Marketplace did not load with malformed local browser storage.");
    await storageRecovery.locator("#connection").waitFor({ state: "visible", timeout: 15000 });
    assert(await storageRecovery.locator("h1").count() === 1 && storageErrors.length === 0,
      "Malformed local storage caused an application crash: " + storageErrors.join(" | "));
    assert(await storageRecovery.evaluate(() =>
      ["nm_session","nm_favorites","nm_compare","nm_recent","nm_saved_searches"].every(key =>
        localStorage.getItem(key) === null || (() => { try { JSON.parse(localStorage.getItem(key)); return true; } catch { return false; } })())
    ), "Corrupt local storage values were not safely recovered.");
    report.push("Storage resilience: malformed and wrong-shaped session/favorites/recent/saved-search data no longer crashes the app.");
    await storageRecovery.close();

    assert(errors.length === 0, "Uncaught browser errors: " + errors.join(" | "));
    report.push("Uncaught JavaScript page errors: none.");
    fs.writeFileSync(path.join(artifacts, "report.txt"), report.join("\n") + "\n", "utf8");
    console.log(report.join("\n"));
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error.stack || error);
  process.exitCode = 1;
});
