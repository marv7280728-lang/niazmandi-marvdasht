/* Shared Persian marketplace text normalization. Keep display logic identical in public and admin views. */
(function (root) {
  "use strict";
  const WORDS = new Set(("به نام خدا با سلام و عرض ادب خدمت همشهریان عزیز مرودشتی مرودشت و حومه تعدادی فرش موجود است توجه داشته باشید قیمت قبل از خرید تمام فرش ها متری طرح شانه تراکم سبک سنگین وزن کیلو نخ تاب شفاف خواب بلند گوشتی ضخیم بدون پرز دهی ریز بافت صد درصد آکریلیک بایر آلمان برجسته ضمانت ساله فقط نقدی می باشد آدرس مغازه روبروی استخر کوثر همشهریان عزیزان متری های ها هایی روبروی مغازه دیگر سربزنید تشریف بیارید پرزدهی میباشد قبل از خرید همجا سربزنید تشریف بیایید فرش کاشان فروش خرید اجاره رهن ملک خانه زمین آپارتمان خودرو ماشین موتور موبایل گوشی نو کارکرده سالم تمیز فوری توافقی تومان میلیون هزار مناسب ارسال رایگان تماس شماره فروشنده خریدار تولید کننده کشاورزی خدمات استخدام کارگر کارمند شرکت روز ماه هفته امروز فردا بازدید لطفا امکان دارد دارد ندارد موجود موجودی ارسال شود ثبت آگهی توضیحات مشخصات بیشتر اطلاعات عکس تصویر رنگ مدل ساخت کارکرد کیلومتر متر مربع اتاق طبقه سند پارکینگ آسانسور انباری خیابان بلوار میدان مرکز شهر روستا محله نزدیک دارای مجهز مجهز به بهترین کیفیت عالی شیک زیبا ایرانی خارجی اصل درجه یک با کیفیت و مناسب برای مشتریان محترم عزیزان مرغداری زیر اقتصادی ترین قیمتی تخفیفی نژاد پاکشتی ساینا سفید میز تحریر تحریر میز تابلو شنی آیفون پرومکس پرو مکس متری از به بالا قیمتی مقطوع تیپ مدل پراید پلی استیشن KMC T8").split(/\s+/));
  function segmentRun(run) {
    const chars = Array.from(run), n = chars.length, dp = Array(n + 1).fill(null);
    dp[n] = { score: 0, parts: [] };
    for (let i = n - 1; i >= 0; i--) {
      let best = null;
      for (let j = i + 1; j <= Math.min(n, i + 16); j++) {
        const word = chars.slice(i, j).join("");
        if (!WORDS.has(word) || !dp[j]) continue;
        const len = j - i, score = dp[j].score + len * len + 2;
        if (!best || score > best.score) best = { score, parts: [word, ...dp[j].parts] };
      }
      dp[i] = best;
    }
    if (!dp[0] || dp[0].parts.length < 2) return run;
    const coverage = dp[0].parts.join("").length / n;
    return coverage >= 0.92 ? dp[0].parts.join(" ") : run;
  }
  function formatAdText(value) {
    let text = String(value ?? "").normalize("NFC").replace(/[يى]/g, "ی").replace(/ك/g, "ک")
      .replace(/پلستیشن/g, "پلی استیشن").replace(/پرومکس/g, "پرو مکس")
      .replace(/پاید(?=[ \u06f0-\u06f9\u0660-\u0669\d])/g, "پراید")
      .replace(/\bKMC(?=T\d)/gi, "KMC ");
    text = text.replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, "")
      .replace(/([۰-۹٠-٩0-9])(?=[آ-ی])/g, "$1 ")
      .replace(/([آ-ی])(?=[۰-۹٠-٩0-9])/g, "$1 ")
      .replace(/([،؛:!?؟.])(?=[^\s\n])/g, "$1 ");
    text = text.split(/(\s+)/).map(part =>
      /^\s+$/.test(part) || !/[آ-ی]{6,}/.test(part) ? part : part.replace(/[آ-ی]{6,}/g, segmentRun)
    ).join("");
    return text.replace(/[ \t]+/g, " ").replace(/ *\n */g, "\n").replace(/\n{3,}/g, "\n\n").trim()
      .replace(/\s*(✔️|✅|🔹|🔸|▪️|•)\s*/g, "\n$1 ")
      .replace(/([.!؟])\s+(?=[آ-ی])/g, "$1\n");
  }
  function displayPrice(value) {
    const raw = String(value ?? "").trim();
    if (!raw) return "قیمت ثبت نشده";
    const numeric = raw.replace(/[۰-۹]/g, d => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
      .replace(/[٠-٩]/g, d => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/[^0-9]/g, "");
    return numeric && Number(numeric) === 0 ? "قیمت ثبت نشده" : raw;
  }
  root.PersianMarketplaceText = Object.freeze({ formatAdText, displayPrice });
})(window);
