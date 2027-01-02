"use strict";
const SB_URL="https://mtelrdfxpwokijvbijot.supabase.co";
const SB_KEY="sb_publishable_tA3ifS2Y60Fjtv7ELWaGLg_R_0hwvW4";
const VAPID_PUBLIC_KEY="BBvzoA5cPKYWaie2QwHp9YKiLa4-cBAqOUO42hW1tAsirxl52LcCwFCH43lQijVf7sgpyggUfUJh7faD_FH9Fp0";
let renderLimit=24;
const C=[["املاک","🏠"],["خودرو و موتور","🚗"],["استخدام","💼"],["خانه و زندگی","🛋️"],["موبایل و دیجیتال","📱"],["خدمات","🧰"],["کشاورزی","🌱"],["خرید و فروش","🛍️"],["سایر","📦"]];
const FIELDS={
"املاک":[["deal","نوع معامله","select","فروش,رهن و اجاره,رهن کامل,اجاره"],["property","نوع ملک","select","آپارتمان,خانه ویلایی,زمین,مغازه,باغ,باغچه,سوله,دفتر کار"],["area_m2","متراژ (متر مربع)","number"],["rooms","تعداد اتاق","select","بدون اتاق,۱,۲,۳,۴,۵ یا بیشتر"],["age","سن بنا","select","نوساز,۱ تا ۵ سال,۶ تا ۱۰ سال,۱۱ تا ۲۰ سال,بیش از ۲۰ سال"],["floor","طبقه","text"]],
"خودرو و موتور":[["listing_direction","نوع آگهی","select","فروش کالا,درخواست خرید,واگذاری رایگان,معاوضه"],["brand","برند خودرو","vehicle-brand"],["model","مدل خودرو","vehicle-model"],["year","سال ساخت","number"],["mileage","کارکرد (کیلومتر)","number"],["transmission","گیربکس","select","دنده‌ای,اتوماتیک,CVT"],["body","وضعیت بدنه","select","سالم و بی‌رنگ,یک لکه رنگ,چند لکه رنگ,تمام‌رنگ,تصادفی"],["fuel","نوع سوخت","select","بنزینی,دوگانه‌سوز,گازسوز,هیبریدی,برقی"]],
"استخدام":[["listing_direction","نوع آگهی","select","استخدام نیرو,جویای کار"],["job","عنوان شغلی","text"],["employment","نوع همکاری","select","تمام‌وقت,پاره‌وقت,پروژه‌ای,دورکاری"],["salary","حقوق ماهانه (تومان)","text"],["experience","سابقه موردنیاز","select","بدون سابقه,کمتر از ۲ سال,۲ تا ۵ سال,بیش از ۵ سال"]],
"خانه و زندگی":[["listing_direction","نوع آگهی","select","فروش کالا,درخواست خرید,واگذاری رایگان,معاوضه"],["product_type","نوع کالا","select","لوازم آشپزخانه,مبلمان و دکوراسیون,لوازم خانگی برقی,فرش و موکت,ابزار و تجهیزات,ظروف و لوازم پذیرایی,کالای خواب,سایر"],["condition","وضعیت کالا","select","نو,در حد نو,کارکرده"],["brand","برند","home-brand"],["model","مدل","home-model"],["warranty","گارانتی","select","دارای گارانتی,بدون گارانتی,گارانتی منقضی شده"]],
"موبایل و دیجیتال":[["listing_direction","نوع آگهی","select","فروش کالا,درخواست خرید,واگذاری رایگان,معاوضه"],["device_type","نوع دستگاه","select","گوشی موبایل,تبلت,لپ‌تاپ,کامپیوتر و قطعات,ساعت هوشمند,کنسول بازی,لوازم جانبی"],["brand","برند","mobile-brand"],["model","مدل","mobile-model"],["storage","حافظه داخلی","select","۳۲,۶۴,۱۲۸,۲۵۶,۵۱۲ گیگابایت,۱ ترابایت"],["ram","حافظه RAM","select","۲,۳,۴,۶,۸,۱۲,۱۶,۳۲ گیگابایت"],["condition","وضعیت","select","آکبند,در حد نو,کارکرده"],["warranty","گارانتی","select","دارای گارانتی,بدون گارانتی,گارانتی منقضی شده"]],
"خدمات":[["listing_direction","نوع آگهی","select","ارائه خدمات,درخواست خدمات"],["service","نوع خدمت","service-type"],["coverage","محدوده ارائه خدمت","select","مرودشت,شهرک‌ها و روستاهای اطراف,تمام شهرستان"],["availability","زمان ارائه","select","همه‌روزه,روزهای کاری,آخر هفته,با هماهنگی"],["experience","سابقه کار","select","تازه‌کار,۱ تا ۳ سال,۳ تا ۵ سال,بیش از ۵ سال"]],
"کشاورزی":[["listing_direction","نوع آگهی","select","فروش کالا,درخواست خرید,واگذاری رایگان,معاوضه"],["product_type","گروه محصول","select","بذر,کود,سم و آفت‌کش,ابزار و ادوات,ماشین‌آلات,محصولات کشاورزی,آبیاری و تجهیزات"],["product","محصول یا نهاده","agri-product"],["variety","رقم یا نوع","text"],["quantity","مقدار","number"],["unit","واحد","select","کیلوگرم,گرم,لیتر,تن,عدد,بسته,هکتار"],["quality","کیفیت یا وضعیت","select","نو,کارکرده سالم,کارکرده نیازمند تعمیر"]],
"خرید و فروش":[["listing_direction","نوع آگهی","select","فروش کالا,درخواست خرید,واگذاری رایگان,معاوضه"],["product_group","گروه کالا","select","پوشاک و کیف و کفش,وسایل نقلیه,لوازم شخصی,کتاب و لوازم‌التحریر,ورزش و سرگرمی,ابزار و تجهیزات,سایر"],["condition","وضعیت کالا","select","نو,در حد نو,کارکرده"],["brand","برند","trade-brand"],["delivery","تحویل","select","حضوری در مرودشت,ارسال با هماهنگی"]],
"سایر":[["listing_direction","نوع آگهی","select","فروش کالا,درخواست خرید,واگذاری رایگان,معاوضه,ارائه خدمات,درخواست خدمات"],["condition","وضعیت","select","نو,کارکرده,سایر"]]
};
const $=s=>document.querySelector(s),esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const digits=s=>String(s??"").replace(/[۰-۹٠-٩]/g,c=>{const p="۰۱۲۳۴۵۶۷۸۹".indexOf(c);return String(p<0?"٠١٢٣٤٥٦٧٨٩".indexOf(c):p)});
const money=n=>n?Number(n).toLocaleString("fa-IR")+" تومان":"توافقی";
function readLocalJSON(key,fallback){
 try{const raw=localStorage.getItem(key);return raw===null?fallback:JSON.parse(raw)}
 catch(_){try{localStorage.removeItem(key)}catch(__){}return fallback}
}
function readLocalArray(key){
 const value=readLocalJSON(key,[]);
 if(Array.isArray(value))return value;
 try{localStorage.removeItem(key)}catch(_){}
 return [];
}

/* Shared Persian text helpers used by cards, details, and submission. */
function formatAdText(value){return window.PersianMarketplaceText?window.PersianMarketplaceText.formatAdText(value):String(value??"").trim()}
function formattedAdHTML(value){return esc(formatAdText(value)).replace(/\n/g,"<br>")}
function displayPrice(value,ad){if(ad?.category==="استخدام"){const details=ad.details&&typeof ad.details==="object"?ad.details:{};const salary=String(details["دستمزد"]||details["حقوق ماهانه (تومان)"]||"").trim();return salary?"حقوق: "+salary:"حقوق اعلام نشده"}return window.PersianMarketplaceText?window.PersianMarketplaceText.displayPrice(value):(String(value??"").trim()||"قیمت ثبت نشده")}
function listingPriceLabel(value,ad){
 const raw=String(value??"").trim(),normalized=normalizeSearchText(raw);
 if(!raw)return "قیمت ثبت نشده";
 if(["رایگان","مجانی","بلاعوض"].includes(normalized))return "رایگان";
 if(["توافقی","قابل توافق"].includes(normalized))return "توافقی";
 return displayPrice(raw,ad);
}
function listingIntent(ad){
 const category=String(ad?.category||""),details=ad?.details&&typeof ad.details==="object"?ad.details:{};
 const entries=Object.entries(details).map(([key,value])=>[normalizeSearchText(key),normalizeSearchText(value)]);
 const get=(...keys)=>entries.find(([key])=>keys.some(k=>key===normalizeSearchText(k)))?.[1]||"";
 const explicit=get("نوع آگهی","نوع درخواست","نوع فعالیت","نوع معامله","جهت آگهی");
 const text=normalizeSearchText([ad?.title,ad?.description].join(" "));
 const has=(...words)=>words.some(word=>text.includes(normalizeSearchText(word)));
 if(category==="املاک"){
  const deal=get("نوع معامله","deal");
  if(deal.includes("فروش"))return "sale";
  if(deal.includes("اجاره")||deal.includes("رهن"))return "rent";
  const rentEvidence=["ودیعه","اجارهٔ ماهانه","ودیعه و اجاره"].some(key=>String(details[key]??"").trim())||has("اجاره","رهن");
  const saleEvidence=["قیمت کل","قیمت هر متر","قیمت کل ملک"].some(key=>String(details[key]??"").trim())||has("فروش");
  if(rentEvidence&&!saleEvidence)return "rent";
  if(saleEvidence&&!rentEvidence)return "sale";
  return "unknown";
 }
 if(category==="استخدام"){
  if(explicit.includes("جویای کار")||has("جویای کار","متقاضی کار","آماده به کار","به دنبال کار","رزومه"))return "job_seeker";
  if(explicit.includes("استخدام")||has("استخدام","نیازمند نیرو","دعوت به همکاری","جذب نیرو","کارگر میپذیریم")||details["عنوان شغلی"]||details["دستمزد"])return "hiring";
  return "unknown";
 }
 if(category==="خدمات"){
  if(explicit.includes("درخواست")||has("نیازمند خدمات","درخواست خدمات","به دنبال تعمیرکار","دنبال استادکار"))return "service_request";
  if(explicit.includes("ارائه")||has("ارائه خدمات","انجام خدمات","پذیرش سفارش","خدمات انجام میدهم")||details["نوع خدمت"]||details["نوع خدمت آموزشی"])return "service_offer";
  return "unknown";
 }
 if(explicit.includes("رایگان")||has("رایگان","مجانی","بلاعوض"))return "free";
 if(explicit.includes("معاوضه")||has("معاوضه","تهاتر"))return "barter";
 if(explicit.includes("خرید")||has("خریدارم","خریدار هستم","خریداری میکنم","نیاز به خرید"))return "buy_request";
 if(explicit.includes("فروش")||has("فروشی","به فروش میرسد","فروشنده"))return "sell_offer";
 if(["خرید و فروش","خودرو و موتور","خانه و زندگی","موبایل و دیجیتال","کشاورزی"].includes(category))return "sell_offer";
 return "unknown";
}
function listingIntentLabel(intent){
 return ({sale:"برای فروش",sell_offer:"برای فروش",rent:"اجاره",buy_request:"درخواست خرید",free:"واگذاری رایگان",barter:"معاوضه",hiring:"استخدام نیرو",job_seeker:"جویای کار",service_offer:"ارائه خدمات",service_request:"درخواست خدمات"})[intent]||"آگهی";
}
function listingSubtype(ad){
 const details=ad?.details&&typeof ad.details==="object"?ad.details:{};
 const keys={"املاک":["نوع ملک"],"خودرو و موتور":["نوع وسیله","نوع خودرو"],"خانه و زندگی":["نوع کالا"],"موبایل و دیجیتال":["نوع دستگاه"],"کشاورزی":["گروه محصول","محصول یا نهاده"],"خرید و فروش":["گروه کالا"],"خدمات":["نوع خدمت"],"استخدام":["عنوان شغلی"]}[ad?.category]||[];
 for(const key of keys){const value=String(details[key]??"").trim();if(value)return normalizeSearchText(value)}
 return "";
}
function relatedAdRelevance(source,candidate){
 if(!source||!candidate||String(source.id)===String(candidate.id)||source.category!==candidate.category)return 0;
 const leftIntent=listingIntent(source),rightIntent=listingIntent(candidate);
 if(leftIntent!==rightIntent)return 0;
 const leftSubtype=listingSubtype(source),rightSubtype=listingSubtype(candidate);
 if(leftSubtype&&rightSubtype&&leftSubtype!==rightSubtype)return 0;
 let score=40;
 if(leftIntent!=="unknown"&&leftIntent===rightIntent)score+=18;
 if(leftSubtype&&leftSubtype===rightSubtype)score+=16;
 if(normalizeSearchText(source.area)===normalizeSearchText(candidate.area))score+=10;
 const tokens=value=>[...new Set(normalizeSearchText([value.title,value.description].join(" ")).split(" ").filter(t=>t.length>2))];
 const target=new Set(tokens(candidate));
 score+=Math.min(10,tokens(source).filter(t=>target.has(t)).length*2);
 const amount=value=>{const digits=String(value??"").replace(/[^0-9۰-۹٠-٩]/g,"").replace(/[۰-۹]/g,c=>String("۰۱۲۳۴۵۶۷۸۹".indexOf(c))).replace(/[٠-٩]/g,c=>String("٠١٢٣٤٥٦٧٨٩".indexOf(c)));const n=Number(digits);return Number.isFinite(n)&&n>0?n:null};
 const p1=amount(source.price),p2=amount(candidate.price);
 if(p1&&p2){const ratio=Math.max(p1,p2)/Math.min(p1,p2);if(ratio<=1.5)score+=8;else if(ratio<=2.5)score+=3}
 const date=a=>Date.parse(a?.published_at||a?.created_at||a?.date)||0;
 score+=Math.max(0,6-Math.floor(Math.max(0,Date.now()-date(candidate))/86400000/30));
 return score;
}
function sellerOtherAdsMarkup(items,total,loading=false){
 const host=$("#sellerOtherAds");if(!host)return;
 if(loading&&!items.length){host.innerHTML='<section class="related-ads"><div class="related-head"><div><span>پروفایل آگهی‌دهنده</span><h3>آگهی‌های دیگر این آگهی‌دهنده</h3></div></div><p class="description">در حال بررسی آگهی‌های منتشرشده این آگهی‌دهنده…</p></section>';return}
 if(!items.length){host.innerHTML="";return}
 host.innerHTML='<section class="related-ads" aria-label="آگهی‌های دیگر آگهی‌دهنده"><div class="related-head"><div><span>آگهی‌دهنده</span><h3>آگهی‌های دیگر این آگهی‌دهنده</h3></div><small>'+total.toLocaleString("fa-IR")+' آگهی منتشرشده</small></div><div class="related-list">'+items.map(ad=>'<button type="button" class="related-item" data-seller-ad="'+esc(ad.id)+'"><span class="related-icon">'+esc(ad.icon||"📦")+'</span><span class="related-copy"><b>'+esc(ad.title)+'</b><small>'+esc(ad.area||"مرودشت")+' · '+esc(ad.category)+' · '+esc(listingIntentLabel(listingIntent(ad)))+'</small></span><strong>'+esc(listingPriceLabel(ad.price,ad))+'</strong><span class="related-arrow">←</span></button>').join("")+'</div></section>';
 host.querySelectorAll("[data-seller-ad]").forEach(button=>button.addEventListener("click",()=>{const next=items.find(item=>String(item.id)===button.dataset.sellerAd)||ads.find(item=>String(item.id)===button.dataset.sellerAd);if(next)showDetails(next)}));
}
async function loadSellerOtherAds(ad){
 const host=$("#sellerOtherAds");if(!host)return;
 const owner=String(ad?.owner_id||"");if(!owner){host.innerHTML="";return}
 sellerOtherAdsMarkup([],0,true);
 try{
  const all=[];let offset=0;
  while(true){
   const page=await sb("ads?select=id,title,category,price,area,description,details,icon,created_at,published_at,status&owner_id=eq."+encodeURIComponent(owner)+"&category=eq."+encodeURIComponent(String(ad.category||""))+"&status=eq.approved&order=created_at.desc,id.desc&limit=500&offset="+offset);
   if(!Array.isArray(page))throw Error("پاسخ آگهی‌های آگهی‌دهنده معتبر نیست");
   all.push(...page.filter(item=>String(item.id)!==String(ad.id)&&item.status==="approved"));
   offset+=page.length;if(page.length<500)break;
  }
  if($("#detail")?.dataset.currentAd!==String(ad.id))return;
  const unique=[...new Map(all.map(item=>[String(item.id),item])).values()];
  unique.sort((a,b)=>relatedAdRelevance(ad,b)-relatedAdRelevance(ad,a)||(Date.parse(b.published_at||b.created_at||0)||0)-(Date.parse(a.published_at||a.created_at||0)||0));
  const visible=unique.slice(0,6);
  sellerOtherAdsMarkup(visible,unique.length);
 }catch(error){if($("#detail")?.dataset.currentAd===String(ad.id))host.innerHTML='<section class="related-ads"><div class="related-head"><div><span>آگهی‌دهنده</span><h3>آگهی‌های دیگر این آگهی‌دهنده</h3></div></div><p class="description">دریافت فهرست کامل آگهی‌های این آگهی‌دهنده در حال حاضر ممکن نشد.</p></section>';console.warn("seller ads lookup failed:",error)}
}


let session=readLocalJSON("nm_session",null);
const headers={"apikey":SB_KEY,"Authorization":"Bearer "+(session?.access_token||SB_KEY)};
let refreshPromise=null;
async function refreshSession(){
 if(!session?.refresh_token)return false;
 if(refreshPromise)return refreshPromise;
 refreshPromise=(async()=>{
  try{
   const r=await fetch(SB_URL+"/auth/v1/token?grant_type=refresh_token",{method:"POST",headers:{"apikey":SB_KEY,"Content-Type":"application/json"},body:JSON.stringify({refresh_token:session.refresh_token})});
   const data=await r.json().catch(()=>null);
   if(!r.ok||!data?.access_token){saveSession(null);return false}
   saveSession(data);return true;
  }catch(_){saveSession(null);return false}
 })().finally(()=>{refreshPromise=null});
 return refreshPromise;
}
async function sb(path,options={}){
 const method=String(options.method||"GET").toUpperCase(),safeRead=method==="GET";
 const request=async()=>{
  const controller=new AbortController(),timeout=window.setTimeout(()=>controller.abort(),safeRead?10000:20000);
  try{
   const response=await fetch(SB_URL+"/rest/v1/"+path,{...options,signal:controller.signal,headers:{...headers,"Authorization":"Bearer "+(session?.access_token||SB_KEY),"Content-Type":"application/json",...(options.headers||{})}});
   const text=await response.text();
   return {response,text};
  }finally{clearTimeout(timeout)}
 };
 let result;
 try{result=await request()}catch(error){
  if(!safeRead)throw error;
  await new Promise(resolve=>setTimeout(resolve,500));
  result=await request();
 }
 if(result.response.status===401&&session?.access_token){
  const refreshed=await refreshSession();
  if(refreshed)result=await request();
  else throw Error("نشست حساب کاربری منقضی یا نامعتبر شده است؛ لطفاً دوباره وارد حساب شوید.");
 }
 const {response,text}=result;
 if(!response.ok)throw Error("HTTP "+response.status+" · "+text.slice(0,350));
 return text?JSON.parse(text):null;
}
let pendingAdSubmission=null,pendingSubmissionRestorePromise=null,pendingSubmissionRestoreError=null;
const PENDING_SUBMISSION_DB="nm-pending-ad-submission-v1";
function openPendingSubmissionDb(){
 return new Promise((resolve,reject)=>{
  if(!("indexedDB" in window)){reject(Error("ذخیره وضعیت بازیابی در این مرورگر پشتیبانی نمی‌شود."));return}
  const request=indexedDB.open(PENDING_SUBMISSION_DB,1);
  request.onupgradeneeded=()=>{const db=request.result;if(!db.objectStoreNames.contains("pending"))db.createObjectStore("pending")};
  request.onsuccess=()=>resolve(request.result);
  request.onerror=()=>reject(request.error||Error("بازکردن فضای بازیابی ناموفق بود."));
 });
}
async function savePendingSubmissionRecord(submission){
 const db=await openPendingSubmissionDb();
 await new Promise((resolve,reject)=>{
  const tx=db.transaction("pending","readwrite");
  const record={key:submission.key,id:submission.id||null,ownerId:submission.ownerId??null,
   photoBlobs:Array.isArray(submission.photoBlobs)?submission.photoBlobs:[],
   uploadedPaths:Array.isArray(submission.uploadedPaths)?submission.uploadedPaths:[],
   nextPhoto:Number(submission.nextPhoto)||0,createdAt:Number(submission.createdAt)||Date.now(),
   status:submission.status||"uploading"};
  tx.objectStore("pending").put(record,"active");
  tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error||Error("ذخیره وضعیت بازیابی ناموفق بود."));
  tx.onabort=()=>reject(tx.error||Error("ذخیره وضعیت بازیابی لغو شد."));
 });
 db.close();
}
async function loadPendingSubmissionRecord(){
 const db=await openPendingSubmissionDb();
 const value=await new Promise((resolve,reject)=>{
  const tx=db.transaction("pending","readonly"),request=tx.objectStore("pending").get("active");
  request.onsuccess=()=>resolve(request.result||null);
  request.onerror=()=>reject(request.error||Error("خواندن وضعیت بازیابی ناموفق بود."));
 });
 db.close();return value;
}
async function deletePendingSubmissionRecord(){
 const db=await openPendingSubmissionDb();
 await new Promise((resolve,reject)=>{
  const tx=db.transaction("pending","readwrite");tx.objectStore("pending").delete("active");
  tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error||Error("پاک‌سازی وضعیت بازیابی ناموفق بود."));
 });
 db.close();
}
function currentSubmissionOwner(){return session?.user?.id||null}
async function lookupPendingSubmission(key){return sb("rpc/lookup_ad_submission",{method:"POST",body:JSON.stringify({p_idempotency_key:key})})}
async function restorePendingAdSubmission(){
 try{
  const saved=await loadPendingSubmissionRecord();if(!saved?.key)return null;
  pendingAdSubmission={...saved,payload:null,status:saved.id?"uploading":"unknown"};
  if(saved.ownerId!==currentSubmissionOwner()){pendingSubmissionRestoreError="برای ادامه تکمیل این آگهی، ابتدا با همان حساب قبلی وارد شوید.";return pendingAdSubmission}
  if(!pendingAdSubmission.id){const id=await lookupPendingSubmission(saved.key);if(id){pendingAdSubmission.id=id;pendingAdSubmission.status="uploading";await savePendingSubmissionRecord(pendingAdSubmission)}}
  photos=(pendingAdSubmission.photoBlobs||[]).map(blob=>({blob,url:URL.createObjectURL(blob)}));
  renderPreviews();setPendingAdSubmissionUI(true);
  setPhotoStatus(pendingAdSubmission.id?"یک آگهی ثبت‌شده از نشست قبلی بازیابی شد؛ تصاویر باقی‌مانده را می‌توان ادامه داد.":"وضعیت ارسال قبلی هنوز از سرور تأیید نشده است؛ برای جلوگیری از آگهی تکراری، ابتدا وضعیت آن بررسی می‌شود.");
  return pendingAdSubmission;
 }catch(error){pendingSubmissionRestoreError=error;console.warn("Pending ad submission restore:",error);return null}
}

let ads=[],active="همه",sort="new",favorites=new Set(readLocalArray("nm_favorites").filter(x=>typeof x==="string")),photos=[],deferredPrompt=null;
let compareIds=readLocalArray("nm_compare").filter(x=>typeof x==="string").slice(0,3);
let recentIds=readLocalArray("nm_recent").filter(x=>typeof x==="string").slice(0,12),recentOnly=false;

async function authRequest(path,body){const r=await fetch(SB_URL+"/auth/v1/"+path,{method:"POST",headers:{"apikey":SB_KEY,"Content-Type":"application/json"},body:JSON.stringify(body)});const data=await r.json();if(!r.ok)throw Error(data.msg||data.message||data.error_description||"ورود یا ثبت‌نام انجام نشد");return data}
function saveSession(data){if(data?.access_token){session=data;localStorage.setItem("nm_session",JSON.stringify(data));}else if(data===null){const previousToken=session?.access_token;if(previousToken)detachPushSubscription(previousToken);session=null;localStorage.removeItem("nm_session")}updateAccountUI()}
function updateAccountUI(){const u=session?.user,logged=Boolean(u),meta=u?.user_metadata||{};$("#accountButton").textContent=logged?"حساب من":"ورود / ثبت‌نام";$("#myAdsButton").hidden=!logged;$("#accountAuth").hidden=logged;$("#accountDashboard").hidden=!logged;$("#accountEmail").textContent=u?.email||"حساب کاربری";$("#accountAvatar").textContent=(meta.full_name||u?.email||"م").trim().charAt(0).toLocaleUpperCase("fa");const form=$("#accountProfileForm");if(form&&!form.dataset.initialized){form.elements.full_name.value=meta.full_name||"";form.elements.city.value=meta.city||"مرودشت";form.elements.area.value=meta.area||"";form.dataset.initialized="1"}if(logged){refreshPushButton();loadAccountStats().catch(()=>{})}}
async function loadAccountStats(){if(!session?.access_token)return;const uid=session.user.id,rows=[];for(let offset=0;;offset+=500){const page=await sb("ads?select=status&owner_id=eq."+encodeURIComponent(uid)+"&order=id.asc&limit=500&offset="+offset);rows.push(...page);if(page.length<500)break}const count=s=>rows.filter(a=>a.status===s).length;$("#accountStatPublished").textContent=count("approved").toLocaleString("fa-IR");$("#accountStatPending").textContent=count("pending").toLocaleString("fa-IR");$("#accountStatSold").textContent=count("sold").toLocaleString("fa-IR")}
async function saveAccountProfile(e){e.preventDefault();if(!session?.access_token)return;const f=e.currentTarget,btn=$("#accountProfileSave"),body={data:{...(session.user.user_metadata||{}),full_name:String(f.elements.full_name.value||"").trim().slice(0,60),city:String(f.elements.city.value||"مرودشت").trim().slice(0,40),area:String(f.elements.area.value||"").trim().slice(0,60)}};if(!body.data.full_name){alert("لطفاً نام نمایشی را وارد کنید.");return}btn.disabled=true;try{const r=await fetch(SB_URL+"/auth/v1/user",{method:"PUT",headers:{apikey:SB_KEY,Authorization:"Bearer "+session.access_token,"Content-Type":"application/json"},body:JSON.stringify({data:body.data})});const data=await r.json();if(!r.ok)throw Error(data.msg||data.message||"ذخیره اطلاعات ناموفق بود.");session.user=data;localStorage.setItem("nm_session",JSON.stringify(session));$("#accountAvatar").textContent=body.data.full_name.charAt(0);f.hidden=true;f.dataset.initialized="";updateAccountUI();alert("اطلاعات پایه حساب ذخیره شد.")}catch(err){alert("ذخیره انجام نشد: "+err.message)}finally{btn.disabled=false}}
async function requestPasswordRecovery(){const email=String($("#accountForm").elements.email.value||session?.user?.email||"").trim();if(!email){alert("ابتدا ایمیل حساب خود را وارد کنید.");$("#accountForm").elements.email.focus();return}const b=$("#accountForgotPassword");b.disabled=true;try{await authRequest("recover",{email,redirect_to:location.origin+location.pathname});alert("اگر این ایمیل در سامانه ثبت شده باشد، لینک بازیابی گذرواژه برای آن ارسال می‌شود. صندوق ورودی و هرزنامه را بررسی کنید.")}catch(err){alert("ارسال لینک بازیابی ناموفق بود: "+err.message)}finally{b.disabled=false}}
async function accountSubmit(e){e.preventDefault();const fd=new FormData(e.currentTarget),email=String(fd.get("email")||"").trim(),password=String(fd.get("password")||"");const mode=fd.get("mode");if(password.length<8){alert("گذرواژه باید حداقل ۸ نویسه باشد.");return}const b=$("#accountSubmit");b.disabled=true;try{const data=mode==="signup"?await authRequest("signup",{email,password}):await authRequest("token?grant_type=password",{email,password});if(data.access_token){saveSession(data);$("#accountModal").classList.remove("show");alert("ورود موفق بود.");}else alert("ثبت‌نام انجام شد. اگر تأیید ایمیل فعال باشد، لینک تأیید را از ایمیل خود باز کنید؛ سپس از بخش ورود وارد شوید.");}catch(err){alert(err.message)}finally{b.disabled=false}}
async function showMyAds(){if(!session?.access_token){$("#accountModal").classList.add("show");return}$("#myAdsList").textContent="در حال دریافت آگهی‌های شما…";$("#myAdsModal").classList.add("show");try{const rows=await sb("ads?select=id,title,category,price,area,status,created_at&owner_id=eq."+encodeURIComponent(session.user.id)+"&order=created_at.desc&limit=100");$("#myAdsList").innerHTML=rows.length?rows.map(a=>'<article class="mine" data-mine="'+esc(a.id)+'"><b>'+esc(a.title)+'</b><span>'+esc(a.category)+' · '+esc(displayPrice(a.price,a))+'</span><small>وضعیت: '+({pending:"در انتظار بررسی",approved:"منتشرشده",rejected:"نیازمند اصلاح"}[a.status]||"نامشخص")+'</small><button class="secondary" data-delete-mine="'+esc(a.id)+'">حذف آگهی</button></article>').join(""):"هنوز آگهی‌ای با این حساب ثبت نکرده‌اید.";}catch(err){$("#myAdsList").textContent="دریافت آگهی‌ها ناموفق بود. احتمالاً مهاجرت حساب کاربری هنوز در Supabase اجرا نشده است. "+err.message}}
async function deleteMyAd(id){if(!confirm("این آگهی حذف شود؟"))return;try{await sb("ads?id=eq."+encodeURIComponent(id)+"&owner_id=eq."+encodeURIComponent(session.user.id),{method:"DELETE"});await showMyAds();await loadAds()}catch(err){alert("حذف انجام نشد: "+err.message)}}

function categories(){const host=$("#cats");let buttons=host.querySelectorAll(".cat");if(buttons.length!==C.length+1){host.innerHTML=[["همه","▦"],...C].map(([n,i])=>'<button type="button" class="cat '+(active===n?"active":"")+'" data-cat="'+esc(n)+'" aria-pressed="'+String(active===n)+'"><span>'+i+"</span>"+esc(n)+"</button>").join("");buttons=host.querySelectorAll(".cat")}buttons.forEach(button=>{const selected=button.dataset.cat===active;button.classList.toggle("active",selected);button.setAttribute("aria-pressed",String(selected))});$("#category").innerHTML=C.map(x=>'<option>'+esc(x[0])+"</option>").join("")}
const VEHICLE_BRANDS=["ایران‌خودرو","سایپا","پارس‌خودرو","بهمن موتور","مدیران خودرو","کرمان موتور","فردا موتور","آرین موتور","تویوتا","هیوندای","کیا","نیسان","میتسوبیشی","مزدا","رنو","پژو","بنز","بی‌ام‌و","لکسوس","پورشه","جک","چری","ام‌وی‌ام","فونیکس","لاماری","دیگنیتی","فیدلیتی","هاوال","دانگ‌فنگ","برلیانس","لیفان","سایر برندها"];
const VEHICLE_MODELS={
"ایران‌خودرو":["پژو ۲۰۶","پژو ۲۰۷","پژو ۴۰۵","پژو پارس","سمند","سورن","دنا","دنا پلاس","رانا","تارا","ری‌را","آریسان"],
"سایپا":["پراید ۱۱۱","پراید ۱۳۱","تیبا","تیبا ۲","ساینا","ساینا S","کوییک","کوییک R","کوییک S","شاهین","اطلس","سهند"],
"پارس‌خودرو":["برلیانس H220","برلیانس H230","برلیانس H320","برلیانس H330","پارس تندر","رنو ساندرو"],
"بهمن موتور":["مزدا ۳","دیگنیتی پرایم","دیگنیتی پرستیژ","فیدلیتی پرایم","فیدلیتی پرستیژ","رسپکت","کاپرا"],
"مدیران خودرو":["ام‌وی‌ام ۱۱۰","ام‌وی‌ام ۳۱۵","ام‌وی‌ام X22","ام‌وی‌ام X33","ام‌وی‌ام X55","آریزو ۵","آریزو ۶","تیگو ۵","تیگو ۷","تیگو ۸","فونیکس FX"],
"کرمان موتور":["جک J3","جک J4","جک S3","جک S5","KMC J7","KMC T8","KMC K7","کی‌ام‌سی X5","لیفان ۶۲۰"],
"فردا موتور":["فردا SX5","فردا T5","فردا ۵۱۱","سوبا M4"],
"آرین موتور":["لاماری ایما","میتسوبیشی لنسر","میتسوبیشی ASX","میتسوبیشی اوتلندر"],
"تویوتا":["کرولا","کمری","یاریس","راو۴","پرادو","هایلوکس","لندکروزر","CHR","لوین"],
"هیوندای":["النترا","سوناتا","اکسنت","توسان","سانتافه","آزرا","i20","i30"],
"کیا":["سراتو","اپتیما","اسپورتیج","سورنتو","پیکانتو","موهاوی","ریو","K5"],
"نیسان":["ماکسیما","تیانا","قشقایی","جوک","پاترول","پیکاپ"],
"میتسوبیشی":["لنسر","ASX","اوتلندر","پاجرو","گالانت"],
"مزدا":["مزدا ۲","مزدا ۳","مزدا ۳ نیو","مزدا ۶"],
"رنو":["تندر ۹۰","ساندرو","مگان","کولیوس","فلوئنس","داستر"],
"پژو":["۲۰۶","۲۰۷","۲۰۸","۳۰۱","۴۰۵","۴۰۷","پارس","۵۰۸"],
"بنز":["C200","E200","E250","S کلاس","GLK","GLE"],
"بی‌ام‌و":["سری ۱","سری ۳","سری ۵","X1","X3","X4","X5"],
"لکسوس":["IS","ES","GS","RX","NX","LX"],
"پورشه":["ماکان","کاین","باکستر","پانامرا"],
"جک":["J3","J4","S3","S5","K7"],
"چری":["آریزو ۵","آریزو ۶","تیگو ۵","تیگو ۷","تیگو ۸"],
"ام‌وی‌ام":["۱۱۰","۳۱۵","X22","X33","X55"],
"فونیکس":["FX","آریزو ۶ پرو","تیگو ۷ پرو","تیگو ۸ پرو"],
"لاماری":["ایما","ایما HEV"],
"دیگنیتی":["پرایم","پرستیژ"],
"فیدلیتی":["پرایم ۵ نفره","پرایم ۷ نفره","پرستیژ"],
"هاوال":["H2","H6","H9"],
"دانگ‌فنگ":["H30 کراس","S30"],
"برلیانس":["H220","H230","H320","H330","C3"],
"لیفان":["۵۲۰","۶۲۰","X50","X60"]
};
function vehicleSelect(name,options,placeholder){return '<select name="'+name+'"><option value="">'+placeholder+'</option>'+options.map(x=>'<option value="'+esc(x)+'">'+esc(x)+'</option>').join("")+'</select>'}
const MOBILE_BRANDS=["اپل","سامسونگ","شیائومی","ردمی","پوکو","هواوی","آنر","نوکیا","موتورولا","وان‌پلاس","گوگل","ایسوس","لنوو","اچ‌پی","دل","ایسر","مایکروسافت","سونی","نینتندو","سایر برندها"];
const MOBILE_MODELS={"اپل":["iPhone 17 Pro Max","iPhone 17 Pro","iPhone 17","iPhone 16 Pro Max","iPhone 16 Pro","iPhone 16","iPhone 15 Pro Max","iPhone 15","iPhone 14","iPhone 13","iPhone 12","iPhone SE"],"سامسونگ":["Galaxy S25 Ultra","Galaxy S25+","Galaxy S25","Galaxy S24 Ultra","Galaxy S24","Galaxy A56","Galaxy A36","Galaxy A26","Galaxy A16","Galaxy A15","Galaxy Z Fold","Galaxy Z Flip"],"شیائومی":["Xiaomi 15","Xiaomi 14T Pro","Xiaomi 14T","Xiaomi 14","Xiaomi 13T Pro","Xiaomi 13T"],"ردمی":["Redmi Note 14 Pro+","Redmi Note 14 Pro","Redmi Note 14","Redmi Note 13 Pro","Redmi Note 13","Redmi 14C"],"پوکو":["Poco F7 Pro","Poco F7","Poco X7 Pro","Poco X7","Poco X6 Pro","Poco M7"],"هواوی":["Pura 70","Nova 12","Nova 11","Mate 50 Pro"],"آنر":["Magic 7 Pro","Magic 6 Pro","X9c","X9b","X8b","X7c","X6b"],"نوکیا":["G42","G22","C32","105"],"موتورولا":["Edge 50 Pro","Edge 50 Fusion","G85","G54"],"وان‌پلاس":["OnePlus 13","OnePlus 12","Nord 4","Nord CE 4"],"گوگل":["Pixel 9 Pro","Pixel 9","Pixel 8 Pro","Pixel 8"],"ایسوس":["Zenbook","Vivobook","ROG"],"لنوو":["ThinkPad","IdeaPad","Legion"],"اچ‌پی":["Pavilion","ProBook","EliteBook"],"دل":["Inspiron","Latitude","XPS"],"ایسر":["Aspire","Swift","Nitro"],"مایکروسافت":["Surface Pro","Surface Laptop"],"سونی":["PlayStation 5","PlayStation 4"],"نینتندو":["Switch OLED","Switch"]};
const HOME_BRANDS=["ال‌جی","سامسونگ","بوش","اسنوا","دوو","ایکس‌ویژن","پاکشوما","آبسال","امرسان","پارس‌خزر","توشیبا","فیلیپس","پاناسونیک","مولینکس","تفال","دلونگی","ایران‌شرق","فرش مشهد","فرش کاشان","سایر برندها"];
const HOME_MODELS={"ال‌جی":["یخچال ساید بای ساید","ماشین لباسشویی","تلویزیون","ظرفشویی","مایکروویو"],"سامسونگ":["یخچال","ماشین لباسشویی","تلویزیون","ظرفشویی","جاروبرقی"],"بوش":["ماشین لباسشویی","ظرفشویی","یخچال","جاروبرقی"],"اسنوا":["یخچال","ماشین لباسشویی","تلویزیون"],"دوو":["یخچال","ماشین لباسشویی","تلویزیون"],"پاکشوما":["ماشین لباسشویی","ظرفشویی","جاروبرقی"],"پارس‌خزر":["پنکه","جاروبرقی","پلوپز","بخاری برقی"],"فیلیپس":["سرخ‌کن","جاروبرقی","اتو","مخلوط‌کن"],"تفال":["سرخ‌کن","اتو","زودپز"],"مولینکس":["غذاساز","مخلوط‌کن","آبمیوه‌گیری"]};
const TRADE_BRANDS=["آدیداس","نایک","پوما","ریبوک","اسکیچرز","ال‌سی‌وایکیکی","جین‌وست","کاسیو","سواچ","سایر برندها"];
const SERVICE_TYPES=["تعمیرات لوازم خانگی","تعمیرات موبایل و کامپیوتر","خدمات خودرو","لوله‌کشی","برق‌کاری","نقاشی ساختمان","نجاری و کابینت","نظافت","حمل‌ونقل و باربری","آموزش خصوصی","طراحی و گرافیک","خدمات کامپیوتری","باغبانی و فضای سبز","خدمات ساختمانی","سایر خدمات"];
const AGRI_PRODUCTS=["بذر گندم","بذر جو","بذر ذرت","بذر یونجه","بذر پیاز","بذر چغندرقند","کود اوره","کود فسفاته","کود پتاسه","کود کامل","کود دامی","سم علف‌کش","سم قارچ‌کش","سم حشره‌کش","نوار تیپ","لوله و اتصالات آبیاری","محصولات زراعی","سایر"];
function dependentOptions(host,brand){const cat=host.id==="editDynamicFields"?$("#editCategory")?.value:$("#category")?.value;const maps=cat==="خودرو و موتور"?VEHICLE_MODELS:cat==="موبایل و دیجیتال"?MOBILE_MODELS:cat==="خانه و زندگی"?HOME_MODELS:cat==="خرید و فروش"?{}:{};return maps[brand]||[]}
function updateVehicleModelOptions(host){if(!host)return;const brand=host.querySelector('[name="brand"]'),model=host.querySelector('[name="model"]');if(!brand||!model)return;const current=model.value,options=dependentOptions(host,brand.value),custom=current&&!options.includes(current)&&current!=="سایر مدل‌ها";model.innerHTML='<option value="">ابتدا برند را انتخاب کنید</option>'+options.map(x=>'<option value="'+esc(x)+'">'+esc(x)+'</option>').join("")+(custom?'<option value="'+esc(current)+'">'+esc(current)+' · مقدار ثبت‌شده</option>':"")+'<option value="سایر مدل‌ها">سایر مدل‌ها (در توضیحات مشخص کنید)</option>';if(options.includes(current)||current==="سایر مدل‌ها"||custom)model.value=current;model.disabled=!brand.value}
function fieldMarkup(f){const [key,label,type,opts]=f;const brands=type==="vehicle-brand"?VEHICLE_BRANDS:type==="mobile-brand"?MOBILE_BRANDS:type==="home-brand"?HOME_BRANDS:type==="trade-brand"?TRADE_BRANDS:null;const models=["vehicle-model","mobile-model","home-model","trade-model"].includes(type);const selectOptions=type==="service-type"?SERVICE_TYPES:type==="agri-product"?AGRI_PRODUCTS:null;let control=type==="select"?'<select name="'+key+'"><option value="">انتخاب کنید</option>'+opts.split(",").map(x=>'<option>'+esc(x)+"</option>").join("")+"</select>":brands?vehicleSelect(key,brands,"انتخاب برند"):models?vehicleSelect(key,[],"ابتدا برند را انتخاب کنید"):selectOptions?vehicleSelect(key,selectOptions,"انتخاب کنید"):'<input name="'+key+'" type="'+(type==="number"?"number":"text")+'" '+(type==="number"?'min="0" max="999999999" inputmode="numeric"':'maxlength="80"')+'>';return '<label class="field"><span>'+esc(label)+'</span>'+control+'</label>'}
function renderFields(){$("#dynamicFields").innerHTML=(FIELDS[$("#category").value]||[]).map(fieldMarkup).join("");updateVehicleModelOptions($("#dynamicFields"))}
const PRIVATE_IMAGE_PLACEHOLDER="data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=";
const PRIVATE_IMAGE_DB="nm-approved-image-cache-v1",PRIVATE_IMAGE_CACHE_LIMIT=40,PRIVATE_IMAGE_CACHE_MAX_BYTES=35*1024*1024;
const privateImageCache=new Map(),privateImageRequests=new Map(),privateImageBlobRequests=new Map(),privateImageObjectUrls=new Map();
function photoUrl(){return PRIVATE_IMAGE_PLACEHOLDER}
function openPrivateImageDb(){
 return new Promise((resolve,reject)=>{
  if(!("indexedDB" in window)){reject(Error("image cache unavailable"));return}
  const request=indexedDB.open(PRIVATE_IMAGE_DB,1);
  request.onupgradeneeded=()=>{const db=request.result;if(!db.objectStoreNames.contains("images"))db.createObjectStore("images",{keyPath:"path"})};
  request.onsuccess=()=>resolve(request.result);
  request.onerror=()=>reject(request.error||Error("image cache open failed"));
 });
}
function isApprovedPublicImage(path){
 const adId=String(path||"").split("/")[0];
 return ads.some(ad=>String(ad.id)===adId&&ad.status==="approved"&&safeImages(ad).includes(path));
}
async function readPrivateImageBlob(path){
 const db=await openPrivateImageDb();
 const result=await new Promise((resolve,reject)=>{
  const tx=db.transaction("images","readwrite"),store=tx.objectStore("images"),request=store.get(path);let blob=null;
  request.onsuccess=()=>{const record=request.result;if(record?.blob instanceof Blob){blob=record.blob;record.lastUsed=Date.now();store.put(record)}};
  request.onerror=()=>reject(request.error||Error("image cache read failed"));
  tx.oncomplete=()=>resolve(blob);tx.onerror=()=>reject(tx.error||Error("image cache read failed"));
 });
 db.close();return result;
}
async function trimPrivateImageCache(allowed=null){
 const db=await openPrivateImageDb();
 await new Promise((resolve,reject)=>{
  const tx=db.transaction("images","readwrite"),store=tx.objectStore("images"),request=store.getAll();
  request.onsuccess=()=>{
   const records=(request.result||[]).sort((a,b)=>(Number(b.lastUsed)||0)-(Number(a.lastUsed)||0));
   let count=0,total=0;
   for(const item of records){
    const size=Number(item.size)||item.blob?.size||0;
    if((allowed&&!allowed.has(item.path))||count>=PRIVATE_IMAGE_CACHE_LIMIT||total+size>PRIVATE_IMAGE_CACHE_MAX_BYTES){store.delete(item.path);continue}
    count++;total+=size;
   }
  };
  request.onerror=()=>reject(request.error||Error("image cache cleanup failed"));
  tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error||Error("image cache cleanup failed"));
 });
 db.close();
}
async function prunePrivateImageCache(){
 const allowed=new Set(ads.filter(ad=>ad.status==="approved").flatMap(safeImages));
 await trimPrivateImageCache(allowed);
 for(const [path,url] of privateImageObjectUrls){
  if(!allowed.has(path)){URL.revokeObjectURL(url);privateImageObjectUrls.delete(path)}
 }
}
async function storePrivateImageBlob(path,blob){
 if(!isApprovedPublicImage(path)||!(blob instanceof Blob)||!blob.type.startsWith("image/")||blob.size>5*1024*1024)return;
 const db=await openPrivateImageDb();
 await new Promise((resolve,reject)=>{
  const tx=db.transaction("images","readwrite");
  tx.objectStore("images").put({path,blob,size:blob.size,lastUsed:Date.now()});
  tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error||Error("image cache write failed"));
 });
 db.close();await trimPrivateImageCache();
}
async function fetchPrivateImagePayload(url,options,errorMessage,asBlob=false){
 const controller=new AbortController(),timeout=window.setTimeout(()=>controller.abort(),20000);
 try{
  const response=await fetch(url,{...options,signal:controller.signal});
  if(!response.ok)throw Error(errorMessage);
  return asBlob?await response.blob():await response.json();
 }finally{clearTimeout(timeout)}
}
async function resolvePrivateImage(path){
 const cached=privateImageCache.get(path);if(cached&&cached.expires>Date.now()+30000)return cached.url;
 if(privateImageRequests.has(path))return privateImageRequests.get(path);
 const task=(async()=>{
  const data=await fetchPrivateImagePayload(SB_URL+"/functions/v1/ad-image-access",{method:"POST",headers:{apikey:SB_KEY,"Authorization":"Bearer "+(session?.access_token||SB_KEY),"Content-Type":"application/json"},body:JSON.stringify({path})},"image access denied");
  if(typeof data.signedUrl!=="string")throw Error("signed image URL missing");
  privateImageCache.set(path,{url:data.signedUrl,expires:Date.now()+Math.max(60,Number(data.expiresIn)||3600)*1000});
  return data.signedUrl;
 })().finally(()=>privateImageRequests.delete(path));
 privateImageRequests.set(path,task);return task;
}
async function loadPrivateImageObjectUrl(path){
 if(privateImageObjectUrls.has(path))return privateImageObjectUrls.get(path);
 if(privateImageBlobRequests.has(path))return privateImageBlobRequests.get(path);
 const task=(async()=>{
  let blob=null;
  if(isApprovedPublicImage(path)){try{blob=await readPrivateImageBlob(path)}catch(_){}}
  if(!blob){
   if(navigator.onLine===false)throw Error("image unavailable offline");
   const signedUrl=await resolvePrivateImage(path);
   blob=await fetchPrivateImagePayload(signedUrl,{},"image download failed",true);
   if(!blob.type.startsWith("image/"))throw Error("invalid image response");
   try{await storePrivateImageBlob(path,blob)}catch(_){}
  }
  const objectUrl=URL.createObjectURL(blob);privateImageObjectUrls.set(path,objectUrl);
  while(privateImageObjectUrls.size>PRIVATE_IMAGE_CACHE_LIMIT){
   const oldest=privateImageObjectUrls.keys().next().value,oldUrl=privateImageObjectUrls.get(oldest);
   URL.revokeObjectURL(oldUrl);privateImageObjectUrls.delete(oldest);
  }
  return objectUrl;
 })().finally(()=>privateImageBlobRequests.delete(path));
 privateImageBlobRequests.set(path,task);return task;
}
function requestPrivateImage(img){
 const path=img.getAttribute("data-private-image");if(!path||img.dataset.privateImageLoading==="1")return;
 const cached=privateImageObjectUrls.get(path);if(cached){img.src=cached;return}
 img.dataset.privateImageLoading="1";
 loadPrivateImageObjectUrl(path).then(url=>{
  document.querySelectorAll("img[data-private-image]").forEach(node=>{if(node.getAttribute("data-private-image")===path)node.src=url});
 }).catch(()=>{}).finally(()=>{
  document.querySelectorAll("img[data-private-image]").forEach(node=>{if(node.getAttribute("data-private-image")===path)delete node.dataset.privateImageLoading});
 });
}
function privateImageRootMargin(){
 const connection=navigator.connection||navigator.mozConnection||navigator.webkitConnection;
 return connection?.saveData||["slow-2g","2g"].includes(connection?.effectiveType)?"120px 0px":"420px 0px";
}
const privateImageLoadObserver="IntersectionObserver" in window?new IntersectionObserver(entries=>{
 entries.forEach(entry=>{if(!entry.isIntersecting)return;privateImageLoadObserver.unobserve(entry.target);requestPrivateImage(entry.target)});
},{rootMargin:privateImageRootMargin()}):null;
function hydratePrivateImages(root=document){
 const nodes=[];if(root instanceof HTMLImageElement&&root.hasAttribute("data-private-image"))nodes.push(root);
 if(root.querySelectorAll)nodes.push(...root.querySelectorAll("img[data-private-image]"));
 for(const img of nodes){
  const path=img.getAttribute("data-private-image");if(!path||img.dataset.privateImageLoading==="1")continue;
  const cached=privateImageObjectUrls.get(path);
  if(cached){img.src=cached;continue}
  if(privateImageLoadObserver)privateImageLoadObserver.observe(img);else requestPrivateImage(img);
 }
}
if(document.body){
 const privateImageObserver=new MutationObserver(records=>records.forEach(record=>record.addedNodes.forEach(node=>{if(node.nodeType===1)hydratePrivateImages(node)})));
 privateImageObserver.observe(document.body,{childList:true,subtree:true});
}
function safeImages(a){return Array.isArray(a.image_paths)?a.image_paths.filter(p=>typeof p==="string"&&/^[0-9a-f-]{36}\/[a-zA-Z0-9_-]+\.(webp|jpg|jpeg|png)$/i.test(p)):[]}
function render(){
 const q=$("#q").value.trim().toLocaleLowerCase("fa"),
 min=Number(digits($("#minPrice").value).replace(/\D/g,""))||0,
 max=Number(digits($("#maxPrice").value).replace(/\D/g,""))||Infinity,
 area=$("#areaFilter").value;
 let list=ads.filter(a=>{
  const price=Number(digits(a.price).replace(/\D/g,""))||0;
  const details=a.details&&typeof a.details==="object"?a.details:{};
  const categoryFields=FIELDS[a.category]||[];
  const categoryMatches=Object.entries(categoryFilterValues).every(([key,value])=>{
   const wanted=normalizeSearchText(value);if(!wanted)return true;
   const field=categoryFields.find(item=>item[0]===key);
   const actual=details[field?.[1]||key]??details[key]??"";
   return normalizeSearchText(actual).includes(wanted);
  });
  const searchable=normalizeSearchText([a.title,a.area,a.description,a.seller,a.category,...Object.entries(details).flat()].join(" "));
  return(!localAdsOnly||isLocalMarketplaceAd(a))&&(active==="همه"||a.category===active)&&(!q||searchable.includes(normalizeSearchText(q)))&&(!area||String(a.area||"").includes(area))&&(min===0||price>=min)&&(max===Infinity||price<=max)&&categoryMatches&&(!favoritesOnly||favorites.has(a.id))&&(!recentOnly||recentIds.includes(a.id));
 });
 if(sort==="cheap")list.sort((a,b)=>(Number(digits(a.price).replace(/\D/g,""))||Infinity)-(Number(digits(b.price).replace(/\D/g,""))||Infinity));
 else if(sort==="expensive")list.sort((a,b)=>(Number(digits(b.price).replace(/\D/g,""))||0)-(Number(digits(a.price).replace(/\D/g,""))||0));
 else list.sort((a,b)=>b.date-a.date);
 $("#count").textContent=list.length.toLocaleString("fa-IR")+(localAdsOnly?" آگهی ثبت‌شده در برنامه":" آگهی");
 $("#ads").innerHTML=list.length?list.map(a=>{
  const imgs=safeImages(a),cover=imgs[0]?'<img loading="lazy" decoding="async" src="'+PRIVATE_IMAGE_PLACEHOLDER+'" data-private-image="'+esc(imgs[0])+'" alt="'+esc(a.title)+'">':'<div class="photo-empty"><span>'+esc(a.icon||"📦")+'</span><small>بدون تصویر</small></div>';
  const phone=digits(a.phone).replace(/\D/g,"");
  const isDivar=a.source==="divar";
  const hasPhone=/^09\d{9}$/.test(phone)&&(!isDivar||a.contact_consent===true);
  const contactLabel=hasPhone?'<a class="ad-contact available" href="tel:'+esc(phone)+'">☎ '+esc(phone)+'</a>':a.source==="divar"?'<span class="ad-contact external">تماس در دیوار</span>':'<span class="ad-contact">جزئیات بیشتر</span>';
  return '<article class="ad" data-id="'+esc(a.id)+'"><div class="photo">'+cover+'<div class="photo-shade"></div><span class="ad-badge">'+esc(a.category)+'</span><button class="fav '+(favorites.has(a.id)?"on":"")+'" data-fav="'+esc(a.id)+'" aria-label="'+(favorites.has(a.id)?"حذف از نشان‌شده‌ها":"افزودن به نشان‌شده‌ها")+'" aria-pressed="'+String(favorites.has(a.id))+'">♥</button>'+(imgs.length>1?'<span class="photo-count">▧ '+imgs.length.toLocaleString("fa-IR")+'</span>':"")+'</div><div class="body"><div class="ad-title-row"><h3>'+formattedAdHTML(a.title)+'</h3></div><div class="price-row"><div class="price">'+esc(displayPrice(a.price,a))+'</div>'+(a.source==="divar"?'<span class="source-label">دیوار</span>':'<span class="source-label local-source-label">ثبت‌شده در برنامه</span>')+'</div><div class="meta"><span>⌖ '+esc(a.area||"مرودشت")+'</span><span>'+new Date(a.date).toLocaleDateString("fa-IR")+'</span></div><div class="ad-card-foot">'+contactLabel+'<button type="button" class="compare-toggle '+(compareIds.includes(a.id)?"selected":"")+'" data-compare="'+esc(a.id)+'">'+(compareIds.includes(a.id)?"✓ انتخاب شد":"＋ مقایسه")+'</button><span class="ad-open">مشاهده آگهی ←</span></div></div></article>';
 }).join(""):'<div class="empty"><span>🔎</span><b>'+(localAdsOnly?"هنوز آگهی ثبت‌شده‌ای در برنامه وجود ندارد":"آگهی‌ای پیدا نشد")+'</b><small>'+(localAdsOnly?"با ثبت آگهی مستقیم در نیازمندی مرودشت، اولین آگهی این بخش را ایجاد کن.":"فیلترها را تغییر بده یا عبارت دیگری جست‌وجو کن.")+'</small></div>';
 renderCompareDock();
}
function toggleCompare(id){
 if(compareIds.includes(id))compareIds=compareIds.filter(x=>x!==id);
 else{if(compareIds.length>=3){alert("حداکثر ۳ آگهی را می‌توانید هم‌زمان مقایسه کنید.");return}compareIds.push(id)}
 localStorage.setItem("nm_compare",JSON.stringify(compareIds));render();
}
function renderCompareDock(){
 const dock=$("#compareDock"),summary=$("#compareSummary"),open=$("#compareOpen");if(!dock||!summary||!open)return;
 compareIds=compareIds.filter(id=>ads.some(a=>a.id===id));localStorage.setItem("nm_compare",JSON.stringify(compareIds));
 dock.hidden=compareIds.length===0;summary.textContent=compareIds.length.toLocaleString("fa-IR")+" آگهی برای مقایسه انتخاب شده";open.disabled=compareIds.length<2;open.textContent=compareIds.length<2?"حداقل ۲ آگهی انتخاب کنید":"مقایسه آگهی‌ها";
}
function openCompare(){
 const selected=compareIds.map(id=>ads.find(a=>a.id===id)).filter(Boolean);if(selected.length<2){alert("برای مقایسه، دست‌کم دو آگهی انتخاب کنید.");return}
 const rows=[["عنوان",a=>a.title],["دسته‌بندی",a=>a.category],["قیمت",a=>displayPrice(a.price,a)],["محدوده",a=>a.area||"مرودشت"],["آگهی‌دهنده",a=>a.seller||"ثبت نشده"],["تاریخ انتشار",a=>new Date(a.date).toLocaleDateString("fa-IR")],["مشخصات",a=>Object.entries(a.details||{}).filter(x=>x[1]).map(([k,v])=>k+": "+v).join("، ")||"ثبت نشده"],["منبع",a=>a.source==="divar"?"دیوار":"نیازمندی مرودشت"]];
 $("#compareContent").innerHTML='<div class="compare-table-wrap"><table class="compare-table"><thead><tr><th>ویژگی</th>'+selected.map(a=>'<th>'+esc(a.title)+'</th>').join("")+'</tr></thead><tbody>'+rows.map(([label,get])=>'<tr><th>'+esc(label)+'</th>'+selected.map(a=>'<td>'+esc(String(get(a)))+'</td>').join("")+'</tr>').join("")+'</tbody></table></div>'+'<div class="compare-actions">'+selected.map(a=>'<button class="secondary" data-compare-remove="'+esc(a.id)+'">حذف '+esc(a.title.slice(0,24))+'</button>').join("")+'</div>';
 $("#compareModal").classList.add("show");
}
function isLocalMarketplaceAd(ad){return ad?.source==="native"}
let favoritesOnly=false;
let localAdsOnly=false;
document.addEventListener("click",event=>{const button=event.target instanceof Element?event.target.closest("#localAdsFilter"):null;if(!button)return;event.preventDefault();localAdsOnly=!localAdsOnly;favoritesOnly=false;recentOnly=false;$("#favoriteFilter")?.classList.remove("active");$("#recentFilter")?.classList.remove("active");button.classList.toggle("active",localAdsOnly);button.setAttribute("aria-pressed",String(localAdsOnly));render()},true);
const APPROVED_AD_PAGE_SIZE=60;
async function fetchApprovedAdsPage(offset=0){
 const page=await sb("ads?select=*&status=eq.approved&order=created_at.desc,id.desc&limit="+APPROVED_AD_PAGE_SIZE+"&offset="+offset);
 if(!Array.isArray(page))throw Error("پاسخ فهرست آگهی‌ها معتبر نیست.");
 return page;
}
function normalizeApprovedAds(rows){return rows.map(x=>({...x,date:Date.parse(x.published_at||x.created_at)||Date.now()}))}
function updateAdsAfterLoad(){
 updateSavedSearchAlerts();savedSearchRefresh();
 const areas=[...new Set(ads.map(x=>x.area).filter(Boolean))].sort();
 $("#areaFilter").innerHTML='<option value="">همه محدوده‌ها</option>'+areas.map(x=>'<option>'+esc(x)+"</option>").join("");
 render();renderSearchSuggestions();
}
function saveFastAdsCache(){
 try{
  const publicFields=["id","title","category","price","area","description","seller","details","source","status","published_at","created_at"];
  const safeAds=ads.slice(0,60).map(ad=>({...Object.fromEntries(publicFields.filter(key=>ad[key]!==undefined).map(key=>[key,ad[key]])),image_paths:safeImages(ad)}));
  localStorage.setItem("nm_ads_cache_v1",JSON.stringify(safeAds));
 }catch(_){}
}
let adsRefreshInFlight=false,adsBackfillInFlight=false;
async function loadRemainingApprovedAds(offset){
 if(adsBackfillInFlight)return;adsBackfillInFlight=true;
 try{
  while(true){
   const page=await fetchApprovedAdsPage(offset),known=new Set(ads.map(a=>String(a.id)));
   const fresh=normalizeApprovedAds(page.filter(row=>!known.has(String(row.id))));
   if(fresh.length){ads.push(...fresh);render()}
   offset+=page.length;
   if(page.length<APPROVED_AD_PAGE_SIZE)break;
  }
  saveFastAdsCache();updateSavedSearchAlerts();savedSearchRefresh();
  try{await prunePrivateImageCache()}catch(_){}
  $("#connection").textContent="✓ "+ads.length.toLocaleString("fa-IR")+" آگهی منتشرشده آماده است";
 }catch(error){console.warn("background ad loading:",error)}
 finally{adsBackfillInFlight=false}
}
async function loadAds(){
 if(adsRefreshInFlight)return;adsRefreshInFlight=true;renderLimit=24;
 const button=$("#refresh");button.disabled=true;
 const cached=readLocalJSON("nm_ads_cache_v1",[]);
 if(!ads.length&&Array.isArray(cached)&&cached.length){
  ads=normalizeApprovedAds(cached);updateAdsAfterLoad();
  $("#connection").textContent="نمایش سریع آگهی‌های ذخیره‌شده؛ در حال تازه‌سازی…";
 }
 if(navigator.onLine===false){
  $("#connection").textContent=ads.length?"حالت آفلاین؛ آگهی‌های ذخیره‌شده همین دستگاه نمایش داده می‌شوند.":"اینترنت در دسترس نیست؛ پس از اتصال دوباره تلاش کنید.";
  button.disabled=false;adsRefreshInFlight=false;return;
 }
 $("#connection").textContent=ads.length?$("#connection").textContent:"در حال دریافت تازه‌ترین آگهی‌ها…";
 try{
  const firstPage=await fetchApprovedAdsPage(0);
  ads=normalizeApprovedAds(firstPage);saveFastAdsCache();updateAdsAfterLoad();
  $("#connection").textContent=ads.length?"✓ تازه‌ترین "+ads.length.toLocaleString("fa-IR")+" آگهی نمایش داده شد؛ سایر آگهی‌ها در پس‌زمینه بارگذاری می‌شوند.":"فعلاً آگهی تأییدشده‌ای دریافت نشد.";
  if(firstPage.length===APPROVED_AD_PAGE_SIZE)void loadRemainingApprovedAds(firstPage.length);else void prunePrivateImageCache().catch(()=>{});
 }catch(error){
  $("#connection").textContent=ads.length?"اتصال برقرار نشد؛ آگهی‌های ذخیره‌شده نمایش داده می‌شوند.":"خطای دریافت آگهی: "+String(error.message||error).slice(0,180);
  console.error("loadAds failed:",error);
 }finally{button.disabled=false;adsRefreshInFlight=false}
}
const APPROVED_AD_POLL_INTERVAL=30000;
let approvedAdCheckInFlight=false,approvedAdPollTimer=null;
async function checkForNewApprovedAds(){
 if(document.visibilityState!=="visible"||navigator.onLine===false||adsRefreshInFlight||adsBackfillInFlight||approvedAdCheckInFlight)return;
 approvedAdCheckInFlight=true;
 try{
  const recent=await sb("ads?select=id&status=eq.approved&order=published_at.desc.nullslast,created_at.desc,id.desc&limit=20");
  if(!Array.isArray(recent))throw Error("پاسخ بررسی آگهی‌های تازه معتبر نیست.");
  if(recent.some(row=>!ads.some(ad=>String(ad.id)===String(row.id))))await loadAds();
 }catch(error){console.warn("approved ad refresh check failed:",error)}
 finally{approvedAdCheckInFlight=false}
}
function startApprovedAdAutoRefresh(){
 if(approvedAdPollTimer!==null)return;
 approvedAdPollTimer=setInterval(checkForNewApprovedAds,APPROVED_AD_POLL_INTERVAL);
 document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")checkForNewApprovedAds()});
 window.addEventListener("focus",checkForNewApprovedAds);
}
function showDetails(a){window.__analyticsCurrentAdId=a.id;window.__trackAnalyticsEvent?.("ad_view",a.id);recentIds=[a.id,...recentIds.filter(x=>x!==a.id)].slice(0,12);localStorage.setItem("nm_recent",JSON.stringify(recentIds));const recentButton=$("#recentFilter");if(recentButton)recentButton.textContent="◷ بازدیدهای اخیر ("+recentIds.length.toLocaleString("fa-IR")+")";const imgs=safeImages(a),gallery=imgs.length?'<div class="gallery">'+imgs.map(p=>'<img loading="lazy" src="'+PRIVATE_IMAGE_PLACEHOLDER+'" data-private-image="'+esc(p)+'" alt="'+esc(a.title)+'">').join("")+'</div>':'<div class="photo detail-placeholder">'+esc(a.icon||"📦")+'</div>';const details=a.details&&typeof a.details==="object"?Object.entries(a.details).filter(x=>x[1]).map(([k,v])=>'<div class="detailitem"><b>'+esc(k)+'</b><span>'+esc(v)+'</span></div>').join(""):"";const phone=digits(a.phone).replace(/\D/g,"");const isDivar=a.source==="divar";const divarUrl=/^https:\/\/(www\.)?divar\.ir\//i.test(a.source_url||"")?a.source_url:"";const validPhone=/^09\d{9}$/.test(phone)&&(!isDivar||a.contact_consent===true);const phoneRow=validPhone?'<div class="detailitem"><b>شماره تماس</b><span><a href="tel:'+esc(phone)+'" dir="ltr">'+esc(phone)+'</a></span></div>':"";const contact=validPhone?'<a class="primary" href="tel:'+esc(phone)+'">☎ تماس با آگهی‌دهنده · '+esc(phone)+'</a><a class="secondary" target="_blank" rel="noopener" href="https://wa.me/98'+esc(phone.replace(/^0/,""))+'">واتساپ</a>':isDivar&&divarUrl?'<a class="primary" target="_blank" rel="noopener noreferrer" href="'+esc(divarUrl)+'">مشاهده آگهی در دیوار</a>':isDivar?'<p class="description">برای مشاهده راه تماس، آگهی اصلی را در دیوار باز کنید.</p>':'<p class="description">شماره تماس برای این آگهی ثبت نشده است.</p>';$("#detail").innerHTML=gallery+'<h2>'+formattedAdHTML(a.title)+'</h2><div class="price big">'+esc(displayPrice(a.price,a))+'</div><p class="description">'+formattedAdHTML(a.description||"توضیحی ثبت نشده است.")+'</p><div class="detailgrid"><div class="detailitem"><b>دسته‌بندی</b><span>'+esc(a.category)+'</span></div><div class="detailitem"><b>محدوده</b><span>'+esc(a.area||"مرودشت")+'</span></div><div class="detailitem"><b>آگهی‌دهنده</b><span>'+esc(a.seller||"")+'</span></div>'+phoneRow+details+'</div><div class="actions">'+contact+'<button class="secondary" id="shareAd">اشتراک‌گذاری</button></div><details class="deal-safety"><summary><span aria-hidden="true">🛡️</span> راهنمای معامله امن</summary><ul><li>پیش از پرداخت یا بیعانه، کالا یا ملک را حضوری بررسی کن.</li><li>هویت آگهی‌دهنده و مالکیت یا مدارک را از مرجع معتبر و مستقل تطبیق بده.</li><li>رمز یک‌بارمصرف، اطلاعات بانکی یا تصویر مدارک شخصی را برای کسی ارسال نکن.</li></ul><p>نیازمندی‌های مرودشت واسطه پرداخت یا تضمین‌کننده معامله نیست.</p></details>';$("#detailModal").classList.add("show");$("#shareAd").onclick=async()=>{const url=location.origin+location.pathname+"?ad="+encodeURIComponent(a.id);if(navigator.share){try{await navigator.share({title:a.title,text:a.description||"آگهی در نیازمندی مرودشت",url})}catch(_){}}else{await navigator.clipboard.writeText(url);alert("لینک آگهی کپی شد.")}}}
function compress(file){return new Promise((resolve,reject)=>{const img=new Image(),url=URL.createObjectURL(file);img.onload=()=>{const scale=Math.min(1,1440/Math.max(img.width,img.height)),canvas=document.createElement("canvas");canvas.width=Math.round(img.width*scale);canvas.height=Math.round(img.height*scale);canvas.getContext("2d").drawImage(img,0,0,canvas.width,canvas.height);URL.revokeObjectURL(url);canvas.toBlob(blob=>blob?resolve(blob):reject(Error("فشرده‌سازی تصویر انجام نشد")),"image/webp",.82)};img.onerror=()=>{URL.revokeObjectURL(url);reject(Error("تصویر قابل خواندن نیست"))};img.src=url})}
function renderPreviews(){$("#previews").innerHTML=photos.map((p,i)=>'<div class="preview"><img src="'+p.url+'" alt="تصویر '+(i+1)+'"><button type="button" data-remove="'+i+'">×</button></div>').join("")}
function setPhotoStatus(message,percent=null){const box=$("#photoUploadStatus"),label=$("#photoUploadStatusText"),bar=$("#photoUploadProgress");if(!box||!label||!bar)return;box.hidden=!message;if(!message)return;label.textContent=message;const value=percent===null?null:Math.max(0,Math.min(100,percent));bar.hidden=value===null;if(value!==null)bar.firstElementChild.style.width=value+"%";}
let postStep=0;
function renderPostSummary(){
 const form=$("#form"),data=new FormData(form),category=String(data.get("category")||"—"),title=String(data.get("title")||"—").trim()||"—",rawPrice=digits(data.get("price")||"").replace(/\D/g,""),area=String(data.get("area")||"").trim()||"مرودشت";
 $("#postSummaryTitle").textContent=title;
 $("#postSummaryCategory").textContent=category;
 $("#postSummaryPrice").textContent=rawPrice?money(Number(rawPrice)): (normalizeSearchText(data.get("price"))||"قیمت ثبت نشده");
 $("#postSummaryArea").textContent=area;
 $("#postSummarySeller").textContent=String(data.get("seller")||"—").trim()||"—";
 const detailHost=$("#postSummaryDetails");detailHost.replaceChildren();
 for(const field of FIELDS[category]||[]){const value=String(form.elements[field[0]]?.value||"").trim();if(!value)continue;const item=document.createElement("div"),label=document.createElement("small"),content=document.createElement("strong");label.textContent=field[1];content.textContent=value;item.append(label,content);detailHost.append(item)}
 detailHost.hidden=!detailHost.childElementCount;
 const description=String(data.get("description")||"").trim(),descriptionBox=$("#postSummaryDescription"),descriptionText=$("#postSummaryDescriptionText");descriptionText.textContent=description;descriptionBox.hidden=!description;
 const photoHost=$("#postSummaryPhotos");photoHost.replaceChildren();
 for(const photo of photos){const image=document.createElement("img");image.src=photo.url;image.alt="پیش‌نمایش تصویر آگهی";image.loading="lazy";photoHost.append(image)}
 photoHost.hidden=!photos.length;
}
function updatePostWizard(){const titles=["اطلاعات اصلی آگهی","قیمت، توضیحات و تصاویر","اطلاعات تماس و مرور نهایی"];document.querySelectorAll("[data-post-step]").forEach((p,i)=>p.hidden=i!==postStep);const actionBar=$(".post-wizard-actions");const activePanel=document.querySelector(`[data-post-step="${postStep}"]`);if(actionBar&&activePanel)activePanel.append(actionBar);$("#postStepTitle").textContent=titles[postStep];$("#postStepCount").textContent="مرحله "+(postStep+1).toLocaleString("fa-IR")+" از ۳";$("#postProgressFill").style.width=((postStep+1)/3*100)+"%";const progress=$(".post-progress-track");progress.setAttribute("aria-valuenow",String(postStep+1));progress.setAttribute("aria-valuetext",titles[postStep]);$("#postBack").hidden=postStep===0;const action=$("#submitAd");action.hidden=false;action.innerHTML=postStep===2?"ثبت نهایی آگهی برای بررسی <span>✓</span>":"ادامه به مرحله بعد <span>←</span>";action.setAttribute("aria-label",postStep===2?"ثبت نهایی آگهی برای بررسی":"رفتن به مرحله بعد");document.querySelectorAll("[data-step-label]").forEach((el,i)=>{el.classList.toggle("active",i===postStep);el.classList.toggle("done",i<postStep);if(i===postStep)el.setAttribute("aria-current","step");else el.removeAttribute("aria-current")});if(postStep===2)renderPostSummary();$("#formModal .sheet").scrollTo({top:0,behavior:"smooth"})}
function validatePostStep(){const panel=document.querySelector('[data-post-step="'+postStep+'"]');for(const control of panel.querySelectorAll("input,select,textarea")){if(control.willValidate&&!control.checkValidity()){control.reportValidity();control.focus();return false}}return true}
function changePostStep(direction){if(direction>0&&!validatePostStep())return;postStep=Math.max(0,Math.min(2,postStep+direction));updatePostWizard()}
function closePostForm(){const modal=$("#formModal");if(!modal)return;if(postDraftSaveTimer!==null){clearTimeout(postDraftSaveTimer);postDraftSaveTimer=null}savePostDraft();modal.classList.remove("show");modal.setAttribute("aria-hidden","true")}
function closeNavigationOverlays(){if($("#editAdModal")?.classList.contains("show")&&!closeEditAd())return false;const chatWasOpen=$("#chatModal")?.classList.contains("show"),inboxWasOpen=$("#messagesModal")?.classList.contains("show");if(chatWasOpen){clearInterval(chatTimer);activeConversation=null}if(inboxWasOpen)clearInterval(inboxTimer);document.querySelectorAll(".modal").forEach(modal=>{modal.classList.remove("show");modal.setAttribute("aria-hidden","true")});return true}
function setPendingAdSubmissionUI(pending){
 const form=$("#form"),banner=$("#pendingAdSubmissionNotice"),button=$("#submitAd");if(!form||!button)return;
 if(banner){
  banner.hidden=!pending;
  const title=banner.querySelector("b"),copy=banner.querySelector("p"),icon=banner.querySelector(".pending-ad-notice-icon");
  const unknown=pending&&(!pendingAdSubmission?.id);
  if(title)title.textContent=unknown?"وضعیت ثبت قبلی در حال بررسی است":"آگهی ثبت شده؛ فقط تکمیل تصاویر باقی مانده";
  if(copy)copy.textContent=unknown?"برای جلوگیری از ثبت تکراری، ابتدا نتیجه ارسال قبلی از سرور بررسی می‌شود. اگر اینترنت قطع بوده، اتصال را برقرار و دوباره بررسی کن.":"اطلاعات این آگهی قفل شده است. با دکمه پایین، بارگذاری تصاویر همان آگهی را ادامه بده.";
  if(icon)icon.textContent=unknown?"↻":"✓";
 }
 if(pending){
  form.querySelectorAll("input,select,textarea,button:not(#submitAd):not(#discardPendingSubmission)").forEach(control=>{if(!control.disabled){control.dataset.pendingLocked="1";control.disabled=true}});
  button.textContent=pendingAdSubmission?.id?"تلاش دوباره برای تکمیل":"بررسی وضعیت ثبت قبلی";
  button.setAttribute("aria-label",pendingAdSubmission?.id?"ادامه بارگذاری تصاویر آگهی ثبت‌شده":"بررسی وضعیت ارسال قبلی");
 }else{
  form.querySelectorAll("[data-pending-locked]").forEach(control=>{control.disabled=false;delete control.dataset.pendingLocked});
  button.setAttribute("aria-label",postStep===2?"ثبت نهایی آگهی برای بررسی":"رفتن به مرحله بعد");
 }
}
const POST_DRAFT_KEY="nm_post_draft_v1";
const POST_DRAFT_TTL_MS=7*24*60*60*1000;
let postDraftSaveTimer=null,postDraftActive=false;
function savePostDraft(){
 if(pendingAdSubmission)return false;
 const form=$("#form");if(!form)return false;
 const values={};
 for(const control of form.querySelectorAll("input[name],select[name],textarea[name]")){
  const name=control.name;
  if(!name||/^(phone|seller|company_site|form_started_at|password|email|otp|token|secret)$/i.test(name))continue;
  if(control.type==="file"||control.type==="hidden"||control.disabled)continue;
  if(control.type==="checkbox"){values[name]=Boolean(control.checked);continue}
  if(control.type==="radio"){if(control.checked)values[name]=control.value;continue}
  values[name]=String(control.value??"");
 }
 const meaningful=Object.entries(values).some(([key,value])=>key!=="category"&&(typeof value==="boolean"?value:String(value).trim()!==""));
 if(!meaningful){try{localStorage.removeItem(POST_DRAFT_KEY)}catch(_){}postDraftActive=false;return false}
 try{localStorage.setItem(POST_DRAFT_KEY,JSON.stringify({version:1,savedAt:Date.now(),values}));postDraftActive=true;return true}catch(_){return false}
}
function schedulePostDraftSave(){
 if(pendingAdSubmission)return;
 if(postDraftSaveTimer!==null)clearTimeout(postDraftSaveTimer);
 postDraftSaveTimer=setTimeout(()=>{postDraftSaveTimer=null;savePostDraft()},350);
}
function restorePostDraft(){
 if(pendingAdSubmission||new URLSearchParams(location.search).has("cat"))return false;
 let draft;
 try{draft=JSON.parse(localStorage.getItem(POST_DRAFT_KEY)||"null")}catch(_){draft=null}
 if(!draft||draft.version!==1||!draft.values||typeof draft.values!=="object")return false;
 if(!Number.isFinite(draft.savedAt)||Date.now()-draft.savedAt>POST_DRAFT_TTL_MS){try{localStorage.removeItem(POST_DRAFT_KEY)}catch(_){}return false}
 const form=$("#form");if(!form||form.elements.title?.value||form.elements.description?.value)return false;
 const values=draft.values;
 if(typeof values.category==="string"&&[...$("#category").options].some(option=>option.value===values.category)){
  form.elements.category.value=values.category;renderFields();
 }
 const entries=Object.entries(values).filter(([name])=>name!=="category").sort(([a],[b])=>(a==="brand"?-1:b==="brand"?1:0));
 for(const [name,value] of entries){
  const field=form.elements.namedItem(name);if(!field)continue;
  const controls=typeof RadioNodeList!=="undefined"&&field instanceof RadioNodeList?[...field]:[field];
  for(const control of controls){
   if(control.type==="checkbox"){control.checked=Boolean(value);continue}
   if(control.type==="radio"){control.checked=control.value===String(value);continue}
   if("value" in control)control.value=String(value??"");
  }
 }
 updateVehicleModelOptions($("#dynamicFields"));
 $("#descriptionCount").textContent=(form.elements.description?.value||"").length.toLocaleString("fa-IR");
 postDraftActive=true;return true;
}
async function openPostForm(){
 if(pendingSubmissionRestorePromise)await pendingSubmissionRestorePromise;
 const restoredPostDraft=!pendingAdSubmission&&restorePostDraft();
 postStep=pendingAdSubmission?2:0;updatePostWizard();
 const started=$("#postStartedAt"),trap=$("#form")?.elements.company_site;
 if(!pendingAdSubmission&&started)started.value=new Date().toISOString();
 if(trap)trap.value="";
 if(pendingAdSubmission&&pendingAdSubmission.ownerId===currentSubmissionOwner()&&!photos.length&&(pendingAdSubmission.photoBlobs||[]).length){
  photos=pendingAdSubmission.photoBlobs.map(blob=>({blob,url:URL.createObjectURL(blob)}));renderPreviews();
 }
 setPendingAdSubmissionUI(Boolean(pendingAdSubmission));
 const modal=$("#formModal");modal.classList.add("show");modal.setAttribute("aria-hidden","false");
 if(restoredPostDraft)showAppToast("پیش‌نویس بازیابی شد","اطلاعات اصلی آگهی از همین دستگاه بازیابی شد؛ نام و شماره تماس ذخیره نمی‌شوند.","success");
 if(pendingSubmissionRestoreError)showAppToast("بازیابی نیازمند بررسی",String(pendingSubmissionRestoreError.message||pendingSubmissionRestoreError),"warning");
 $("#submitAd").disabled=Boolean(pendingAdSubmission&&pendingAdSubmission.ownerId!==currentSubmissionOwner());
}
async function submitAd(e){
 e.preventDefault();if(postStep<2){changePostStep(1);return}
 if(!session?.access_token){
  $("#formModal").classList.remove("show");$("#formModal").setAttribute("aria-hidden","true");
  $("#accountModal").classList.add("show");$("#accountModal").setAttribute("aria-hidden","false");
  showAppToast("برای ثبت آگهی حساب لازم است","برای ارسال آگهی، ابتدا حساب رایگان بسازید یا وارد حساب خود شوید.","info");
  return;
 }
 const form=e.currentTarget,button=$("#submitAd");if(button.disabled)return;
 if(!pendingAdSubmission&&!validatePostStep())return;
 let submission=pendingAdSubmission;
 if(submission&&submission.ownerId!==currentSubmissionOwner()){alert("برای ادامه این ثبت باید با همان حساب قبلی وارد شوید.");return}
 if(!submission){
  const d=Object.fromEntries(new FormData(form));d.title=d.title.trim();d.seller=d.seller.trim();d.phone=digits(d.phone).replace(/[\s-]/g,"");
  if(d.title.length<3||d.seller.length<2||!/^09\d{9}$/.test(d.phone)){alert("عنوان، نام آگهی‌دهنده یا شماره موبایل معتبر نیست.");return}
  const price=digits(d.price).replace(/\D/g,""),priceText=normalizeSearchText(d.price);if(d.price.trim()&&(!price&&!["توافقی","قابل توافق","رایگان","مجانی"].includes(priceText)||price&&Number(price)>999999999999)){alert("قیمت را به‌صورت مبلغ، «توافقی» یا «رایگان» وارد کن.");return}
  const details={};for(const f of FIELDS[d.category]||[]){const v=form.elements[f[0]]?.value?.trim();if(v)details[f[1]]=v}
  const payload={p_title:d.title,p_category:d.category,p_price:price?String(Number(price)):priceText==="رایگان"||priceText==="مجانی"?"رایگان":priceText==="توافقی"||priceText==="قابل توافق"?"توافقی":"قیمت ثبت نشده",p_area:(d.area||"مرودشت").trim().slice(0,80),p_description:formatAdText(d.description||"").slice(0,700),p_seller:d.seller,p_phone:d.phone,p_icon:(C.find(x=>x[0]===d.category)||["","📦"])[1],p_details:details,p_website:d.company_site||"",p_form_started_at:d.form_started_at||null};
  submission={key:crypto.randomUUID(),id:null,ownerId:currentSubmissionOwner(),photoBlobs:photos.map(p=>p.blob),uploadedPaths:[],nextPhoto:0,createdAt:Date.now(),status:"creating",payload};
  try{await savePendingSubmissionRecord(submission)}
  catch(err){alert("برای جلوگیری از ثبت تکراری، ابتدا فضای بازیابی مرورگر باید آماده باشد. هیچ آگهی‌ای ارسال نشد. "+String(err.message||err).slice(0,160));return}
  button.disabled=true;button.textContent="در حال ثبت آگهی…";
  try{
   const id=await sb("rpc/submit_ad_guarded",{method:"POST",body:JSON.stringify({...payload,p_idempotency_key:submission.key})});
   submission.id=id;submission.status="uploading";submission.payload=null;pendingAdSubmission=submission;
   await savePendingSubmissionRecord(submission);setPendingAdSubmissionUI(true);
  }catch(err){
   console.error(err);const message=String(err.message||err);
   if(message.includes("AD_RATE_LIMITED")||message.includes("AD_SUBMISSION_REJECTED")){
    await deletePendingSubmissionRecord().catch(()=>{});pendingAdSubmission=null;
    if(message.includes("AD_RATE_LIMITED"))alert("برای جلوگیری از ثبت آگهی‌های انبوه، تعداد ثبت‌ها موقتاً محدود شده است. کمی بعد دوباره تلاش کن.");
    else alert("فرم به‌درستی تکمیل نشد. اطلاعات را بررسی کن و دوباره ارسال کن.");
    button.disabled=false;button.textContent="ثبت نهایی آگهی برای بررسی";return;
   }
   let recovered=null;try{recovered=await lookupPendingSubmission(submission.key)}catch(_){}
   if(recovered){submission.id=recovered;submission.status="uploading";submission.payload=null;pendingAdSubmission=submission;await savePendingSubmissionRecord(submission).catch(()=>{});setPendingAdSubmissionUI(true)}
   else{submission.status="unknown";pendingAdSubmission=submission;setPendingAdSubmissionUI(true);await savePendingSubmissionRecord(submission).catch(()=>{});setPhotoStatus("پاسخ سرور دریافت نشد؛ کلید امن ثبت ذخیره شده است. برای ادامه، وضعیت را بررسی کن.")}
   button.disabled=false;button.textContent=recovered?"تلاش دوباره برای تکمیل":"بررسی وضعیت ثبت قبلی";
   if(!recovered)alert("نتیجه ارسال هنوز قطعی نیست. آگهی را دوباره از ابتدا ثبت نکن؛ دکمه «بررسی وضعیت ثبت قبلی» را بزن.\n"+message.slice(0,160));
   return;
  }
 }else{
  button.disabled=true;button.textContent="در حال بررسی و تکمیل ثبت قبلی…";
  if(!submission.id){
   let id=null;try{id=await lookupPendingSubmission(submission.key)}
   catch(err){button.disabled=false;button.textContent="بررسی وضعیت ثبت قبلی";alert("اتصال برای بررسی نتیجه برقرار نشد. پس از اتصال دوباره تلاش کن.");return}
   if(!id&&submission.payload){
    try{id=await sb("rpc/submit_ad_guarded",{method:"POST",body:JSON.stringify({...submission.payload,p_idempotency_key:submission.key})})}
    catch(err){button.disabled=false;button.textContent="بررسی وضعیت ثبت قبلی";alert("ثبت قبلی هنوز قابل تأیید نیست. همان کلید امن حفظ شده؛ دوباره بررسی کن. "+String(err.message||err).slice(0,140));return}
   }
   if(!id){button.disabled=false;button.textContent="بررسی وضعیت ثبت قبلی";setPhotoStatus("هنوز سابقه‌ای با این شناسه از سرور دریافت نشده است. برای جلوگیری از ثبت تکراری، ثبت جدید آغاز نشد.");return}
   submission.id=id;submission.status="uploading";submission.payload=null;await savePendingSubmissionRecord(submission);setPendingAdSubmissionUI(true);
  }
 }
 try{
  while(submission.nextPhoto<submission.photoBlobs.length){
   const index=submission.nextPhoto,blob=submission.photoBlobs[index],path=submission.id+"/"+crypto.randomUUID()+".webp";
   setPhotoStatus("در حال بارگذاری تصویر "+(index+1).toLocaleString("fa-IR")+" از "+submission.photoBlobs.length.toLocaleString("fa-IR")+"…",Math.round(index/submission.photoBlobs.length*100));
   const r=await fetch(SB_URL+"/storage/v1/object/ad-images/"+path,{method:"POST",headers:{...headers,"Authorization":"Bearer "+(session?.access_token||SB_KEY),"Content-Type":"image/webp","x-upsert":"false"},body:blob});
   if(!r.ok)throw Error("بارگذاری تصویر "+(index+1)+" ناموفق بود.");
   submission.uploadedPaths.push(path);submission.nextPhoto++;await savePendingSubmissionRecord(submission);
   setPhotoStatus("بارگذاری "+submission.nextPhoto.toLocaleString("fa-IR")+" از "+submission.photoBlobs.length.toLocaleString("fa-IR")+" تصویر تکمیل شد.",Math.round(submission.nextPhoto/submission.photoBlobs.length*100));
  }
  if(submission.uploadedPaths.length)await sb("rpc/attach_ad_images",{method:"POST",body:JSON.stringify({p_ad_id:submission.id,p_paths:submission.uploadedPaths})});
  await deletePendingSubmissionRecord();
  if(postDraftActive){try{localStorage.removeItem(POST_DRAFT_KEY)}catch(_){}postDraftActive=false}
  if(postDraftSaveTimer!==null){clearTimeout(postDraftSaveTimer);postDraftSaveTimer=null}
  pendingAdSubmission=null;setPendingAdSubmissionUI(false);setPhotoStatus("");
  form.reset();photos.forEach(p=>URL.revokeObjectURL(p.url));photos=[];renderPreviews();renderFields();postStep=0;updatePostWizard();
  $("#formModal").classList.remove("show");$("#formModal").setAttribute("aria-hidden","true");
  alert("آگهی با موفقیت ثبت شد و پس از تأیید مدیر منتشر می‌شود.");
 }catch(err){
  console.error(err);
  if(pendingAdSubmission){setPendingAdSubmissionUI(true);setPhotoStatus("بارگذاری متوقف شد؛ "+submission.nextPhoto.toLocaleString("fa-IR")+" از "+submission.photoBlobs.length.toLocaleString("fa-IR")+" تصویر بارگذاری شده. پیشرفت در این دستگاه ذخیره شد.",Math.round(submission.nextPhoto/Math.max(1,submission.photoBlobs.length)*100));button.textContent="تلاش دوباره برای تکمیل";alert("آگهی ثبت شده است؛ فقط تکمیل تصاویر باقی مانده. برای ادامه همان آگهی، همین دکمه را بزن.\n"+String(err.message||err).slice(0,180))}
  else alert("ثبت آگهی کامل نشد: "+String(err.message||err).slice(0,250));
 }finally{
  button.disabled=false;if(!pendingAdSubmission){setPendingAdSubmissionUI(false);button.textContent=postStep===2?"ثبت نهایی آگهی برای بررسی":"ادامه به مرحله بعد"}
 }
}
$("#discardPendingSubmission")?.addEventListener("click",async()=>{
 if(!pendingAdSubmission)return;
 const ok=confirm("این کار فقط اطلاعات بازیابی ذخیره‌شده روی همین دستگاه را پاک می‌کند. اگر آگهی قبلی در سرور ثبت شده باشد، ثبت دوباره می‌تواند آگهی تکراری بسازد. ابتدا بخش «آگهی‌های من» را بررسی کن. آیا مطمئنی؟");
 if(!ok)return;
 try{await deletePendingSubmissionRecord()}catch(err){alert("پاک‌سازی انجام نشد: "+String(err.message||err));return}
 photos.forEach(p=>{if(p.url)URL.revokeObjectURL(p.url)});photos=[];pendingAdSubmission=null;pendingSubmissionRestoreError=null;
 setPendingAdSubmissionUI(false);setPhotoStatus("");renderPreviews();$("#form").reset();renderFields();postStep=0;updatePostWizard();
});
$("#cats").addEventListener("click",e=>{const b=e.target.closest("[data-cat]");if(b){active=b.dataset.cat;categories();render()}});$("#form").addEventListener("input",schedulePostDraftSave);$("#form").addEventListener("change",schedulePostDraftSave);window.addEventListener("pagehide",()=>{if(postDraftSaveTimer!==null){clearTimeout(postDraftSaveTimer);postDraftSaveTimer=null}savePostDraft()});$("#category").addEventListener("change",renderFields);$("#dynamicFields").addEventListener("change",e=>{if(e.target.name==="brand")updateVehicleModelOptions($("#dynamicFields"))});$("#editDynamicFields")?.addEventListener("change",e=>{if(e.target.name==="brand")updateVehicleModelOptions($("#editDynamicFields"))});
$("#editCategory")?.addEventListener("change",e=>{const before=editCurrentAd?.category;$("#editDynamicFields").innerHTML=(FIELDS[e.target.value]||[]).map(fieldMarkup).join("");updateVehicleModelOptions($("#editDynamicFields"));if(before&&before!==e.target.value)showAppToast("دسته‌بندی تغییر کرد","مشخصات دسته قبلی جایگزین می‌شوند؛ فیلدهای جدید را تکمیل کنید.","info");if(editCurrentAd)editCurrentAd.category=e.target.value});
$("#editAdForm")?.addEventListener("input",()=>{editAdDirty=true;updateEditCounters()});$("#editAdForm")?.addEventListener("change",()=>{editAdDirty=true});$("#editAdForm")?.elements.title?.addEventListener("input",updateEditCounters);$("#editAdForm")?.elements.phone?.addEventListener("input",e=>{if(editCurrentAd?.source!=="divar"||editCurrentAd.source_sync_managed===true)return;const current=digits(e.target.value||"").replace(/\D/g,"");if(current!==e.target.dataset.originalPhone&&$("#editAdForm")?.elements.contact_consent)$("#editAdForm").elements.contact_consent.checked=false;});
$("#editAdForm")?.elements.description?.addEventListener("input",updateEditCounters);
$("#editPhotos")?.addEventListener("change",async e=>{if(!session?.access_token){showAppToast("ورود لازم است","برای افزودن تصویر ابتدا وارد حساب شوید.","error");e.target.value="";return}const files=[...e.target.files],remaining=5-editImagePaths.length-editNewPhotos.length;if(files.length>remaining){showAppToast("تعداد تصاویر بیش از حد مجاز است","فقط "+remaining+" تصویر دیگر می‌توانید اضافه کنید.","error");e.target.value="";return}for(const file of files){if(!/^image\/(jpeg|png|webp)$/.test(file.type)||file.size>8*1024*1024){showAppToast("فایل تصویر پذیرفته نشد","فقط JPG، PNG یا WEBP تا حجم ۸ مگابایت مجاز است.","error");continue}try{const blob=await compress(file);editNewPhotos.push({blob,url:URL.createObjectURL(blob),path:null})}catch(err){showAppToast("پردازش تصویر ناموفق بود",err.message,"error")}}if(editNewPhotos.length)editAdDirty=true;renderEditPhotoManager();e.target.value=""});
$("#editNewPreviews")?.addEventListener("click",e=>{const b=e.target.closest("[data-remove-edit-photo]");if(!b)return;const photo=editNewPhotos.splice(Number(b.dataset.removeEditPhoto),1)[0];if(photo?.url)URL.revokeObjectURL(photo.url);renderEditPhotoManager()});
 $("#editCurrentPhotos")?.addEventListener("click",e=>{const move=e.target.closest("[data-move-current-edit-photo]");if(move){const index=Number(move.dataset.moveCurrentEditPhoto),direction=Number(move.dataset.moveDirection),next=index+direction;if(!Number.isInteger(index)||![-1,1].includes(direction)||index<0||next<0||next>=editImagePaths.length)return;[editImagePaths[index],editImagePaths[next]]=[editImagePaths[next],editImagePaths[index]];editImageOrderChanged=true;editAdDirty=true;renderEditPhotoManager();return}const b=e.target.closest("[data-remove-current-edit-photo]");if(!b)return;const index=Number(b.dataset.removeCurrentEditPhoto);if(!Number.isInteger(index)||index<0||index>=editImagePaths.length)return;const [path]=editImagePaths.splice(index,1);if(path)editRemovedPaths.push(path);editAdDirty=true;renderEditPhotoManager()});
$("#form").addEventListener("submit",submitAd);$("#photos").addEventListener("change",async e=>{if(!session?.access_token){alert("برای بارگذاری تصویر ابتدا وارد حساب کاربری شوید.");e.target.value="";$("#accountModal").classList.add("show");return}const files=[...e.target.files];if(photos.length+files.length>5){alert("حداکثر ۵ تصویر انتخاب کنید.");e.target.value="";return}let accepted=0;for(let i=0;i<files.length;i++){const f=files[i];setPhotoStatus("در حال آماده‌سازی تصویر "+(i+1).toLocaleString("fa-IR")+" از "+files.length.toLocaleString("fa-IR")+"…",Math.round(i/files.length*100));if(!/^image\/(jpeg|png|webp)$/.test(f.type)||f.size>8*1024*1024){alert("فقط JPG، PNG یا WEBP تا حجم ۸ مگابایت پذیرفته می‌شود.");continue}try{const blob=await compress(f);photos.push({blob,url:URL.createObjectURL(blob)});accepted++}catch(err){alert(err.message)}}renderPreviews();setPhotoStatus(accepted?accepted.toLocaleString("fa-IR")+" تصویر آماده بارگذاری است.":photos.length?photos.length.toLocaleString("fa-IR")+" تصویر در فهرست باقی مانده.":"تصویر معتبری آماده نشد.");e.target.value=""});$("#previews").addEventListener("click",e=>{const b=e.target.closest("[data-remove]");if(b){const p=photos.splice(Number(b.dataset.remove),1)[0];URL.revokeObjectURL(p.url);renderPreviews()}});$("#ads").addEventListener("click",e=>{if(e.target.closest("a"))return;const cmp=e.target.closest("[data-compare]");if(cmp){e.stopPropagation();toggleCompare(cmp.dataset.compare);return}const fav=e.target.closest("[data-fav]");if(fav){const id=fav.dataset.fav;favorites.has(id)?favorites.delete(id):favorites.add(id);if(favorites.has(id))window.__trackAnalyticsEvent?.("favorite",id,{action_label:"افزودن به علاقه‌مندی"});localStorage.setItem("nm_favorites",JSON.stringify([...favorites]));render();return}const card=e.target.closest("[data-id]");if(card){const a=ads.find(x=>x.id===card.dataset.id);if(a)showDetails(a)}});$("#search").onclick=()=>{closeSearchSuggestions();render()};$("#q").oninput=()=>{render();renderSearchSuggestions()};$("#q").addEventListener("keydown",e=>{if(e.key==="Escape"){closeSearchSuggestions();return}if(e.key==="ArrowDown"&&!$("#searchSuggestions").hidden){e.preventDefault();$("#searchSuggestions").querySelector("button")?.focus()}});$("#searchSuggestions")?.addEventListener("click",e=>{const b=e.target.closest("[data-search-ad]");if(!b)return;const ad=ads.find(a=>String(a.id)===b.dataset.searchAd);if(ad){closeSearchSuggestions();showDetails(ad)}});$("#searchSuggestions")?.addEventListener("keydown",e=>{if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();const buttons=[...$("#searchSuggestions").querySelectorAll("button")],index=buttons.indexOf(e.target),next=e.key==="ArrowDown"?Math.min(buttons.length-1,index+1):index<=0?-1:index-1;if(next<0)$("#q").focus();else buttons[next]?.focus()}else if(e.key==="Escape"){closeSearchSuggestions();$("#q").focus()}});document.addEventListener("click",e=>{if(!e.target.closest(".search-wrap"))closeSearchSuggestions()});$("#refresh").onclick=loadAds;$("#recentFilter")&&( $("#recentFilter").textContent="◷ بازدیدهای اخیر ("+recentIds.length.toLocaleString("fa-IR")+")");$("#compareOpen")?.addEventListener("click",openCompare);$("#compareClear")?.addEventListener("click",()=>{compareIds=[];localStorage.removeItem("nm_compare");render()});$("#compareContent")?.addEventListener("click",e=>{const b=e.target.closest("[data-compare-remove]");if(b){toggleCompare(b.dataset.compareRemove);openCompare()}});$("#new").onclick=openPostForm;$("#nativeAdGrowthCta")?.addEventListener("click",openPostForm);$("#submitAd").addEventListener("click",e=>{if(postStep<2){e.preventDefault();changePostStep(1)}});$("#postBack").addEventListener("click",()=>changePostStep(-1));$("#postDescription").addEventListener("input",e=>$("#descriptionCount").textContent=e.target.value.length.toLocaleString("fa-IR"));$("#favoriteFilter").onclick=()=>{favoritesOnly=!favoritesOnly;recentOnly=false;$("#recentFilter")?.classList.remove("active");$("#favoriteFilter").classList.toggle("active",favoritesOnly);render()};$("#recentFilter")?.addEventListener("click",()=>{recentOnly=!recentOnly;favoritesOnly=false;$("#favoriteFilter").classList.remove("active");$("#recentFilter").classList.toggle("active",recentOnly);render()});["minPrice","maxPrice","areaFilter"].forEach(id=>$("#"+id).addEventListener("input",render));document.querySelectorAll("[data-close]").forEach(b=>b.onclick=()=>{if(b.dataset.close==="formModal"){closePostForm();return}if(b.dataset.close==="editAdModal"){closeEditAd();return}const modal=$("#"+b.dataset.close);modal?.classList.remove("show");modal?.setAttribute("aria-hidden","true")});$("#editAdModal")?.addEventListener("click",e=>{if(e.target.id==="editAdModal")closeEditAd()});document.querySelectorAll("[data-sort]").forEach(b=>b.onclick=()=>{sort=b.dataset.sort;document.querySelectorAll("[data-sort]").forEach(x=>x.classList.toggle("active",x===b));render()});$("#formModal").addEventListener("click",e=>{if(e.target.id==="formModal")closePostForm()});addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferredPrompt=e;$("#install").hidden=false});$("#install").onclick=async()=>{if(deferredPrompt){deferredPrompt.prompt();deferredPrompt=null}};if("serviceWorker"in navigator)addEventListener("load",()=>navigator.serviceWorker.register("./sw.js?v=142").catch(()=>{}));window.addEventListener("offline",()=>{$("#connection").textContent=ads.length?"اتصال اینترنت قطع شد؛ آگهی‌های ذخیره‌شده همین دستگاه در دسترس‌اند.":"اتصال اینترنت قطع است؛ پس از اتصال دوباره تلاش کنید."});window.addEventListener("online",()=>{$("#connection").textContent="اتصال برگشت؛ در حال تازه‌سازی آگهی‌ها…";loadAds()});const initialParams=new URLSearchParams(location.search);const initialCategory=initialParams.get("category");if(C.some(([name])=>name===initialCategory))active=initialCategory;categories();renderFields();const openFromCampaign=initialParams.get("post")==="1";if(openFromCampaign){openPostForm();Promise.resolve().then(()=>window.__trackAnalyticsEvent?.("post_form_open",null,{action_label:"باز کردن فرم از لینک کمپین",metadata:{entry_point:"direct_campaign_link"}}))}Promise.resolve().then(()=>loadAds()).then(()=>{startApprovedAdAutoRefresh();if(openFromCampaign)return;const deep=initialParams.get("ad");if(!deep)return;const a=ads.find(x=>String(x.id)===deep);if(a)showDetails(a)});

function resetAccountAuth(){const choices=$("#accountAuthChoices"),form=$("#accountForm");if(choices)choices.hidden=false;if(form){form.hidden=true;form.elements.mode.value="signup";form.elements.password.value="";}const title=$("#accountAuthSelectedTitle"),hint=$("#accountAuthSelectedHint"),icon=$("#accountAuthSelectedIcon"),submit=$("#accountSubmit"),password=$("#accountForm")?.elements.password;if(title)title.textContent="ساخت حساب رایگان";if(hint)hint.textContent="فقط ایمیل و یک گذرواژه نیاز داری.";if(icon)icon.textContent="＋";if(submit)submit.innerHTML='ساخت حساب رایگان <span>←</span>';if(password)password.autocomplete="new-password";}
function selectAccountAuthMode(mode){const signup=mode==="signup",choices=$("#accountAuthChoices"),form=$("#accountForm");if(!choices||!form)return;choices.hidden=true;form.hidden=false;form.elements.mode.value=signup?"signup":"login";$("#accountAuthSelectedTitle").textContent=signup?"ساخت حساب رایگان":"ورود به حساب";$("#accountAuthSelectedHint").textContent=signup?"فقط ایمیل و یک گذرواژه نیاز داری.":"با ایمیل و گذرواژه قبلی وارد شو.";$("#accountAuthSelectedIcon").textContent=signup?"＋":"↪";$("#accountSubmit").innerHTML=(signup?"ساخت حساب رایگان":"ورود به حساب")+' <span>←</span>';form.elements.password.autocomplete=signup?"new-password":"current-password";form.elements.password.placeholder=signup?"حداقل ۸ نویسه":"گذرواژه حساب خود را وارد کن";form.elements.password.focus();}
$("#accountButton").onclick=()=>{$("#accountModal").classList.add("show");$("#accountModal").setAttribute("aria-hidden","false");resetAccountAuth();updateAccountUI()};
$("#myAdsButton").onclick=showMyAds;
$("#accountForm").addEventListener("submit",accountSubmit);
$("#accountAuthChoices").addEventListener("click",e=>{const choice=e.target.closest("[data-auth-mode]");if(choice)selectAccountAuthMode(choice.dataset.authMode)});
$("#accountAuthBack").addEventListener("click",resetAccountAuth);
$("#accountDashboard").addEventListener("click",e=>{const b=e.target.closest("[data-account-action]");if(!b)return;const action=b.dataset.accountAction;$("#accountModal").classList.remove("show");$("#accountModal").setAttribute("aria-hidden","true");if(action==="myads")showMyAds();else if(action==="messages")loadConversations();else if(action==="favorites"){favoritesOnly=true;recentOnly=false;localAdsOnly=false;$("#favoriteFilter")?.classList.add("active");$("#recentFilter")?.classList.remove("active");render();$("#ads")?.scrollIntoView({behavior:"smooth",block:"start"})}else if(action==="saved"){const d=$(".advanced");if(d)d.open=true;$("#savedSearchSelect")?.focus();d?.scrollIntoView({behavior:"smooth",block:"center"})}});
$("#accountPushToggle").addEventListener("click",togglePushNotifications);
$("#accountEditProfileBtn").addEventListener("click",()=>{const f=$("#accountProfileForm");f.hidden=!f.hidden;if(!f.hidden)f.elements.full_name.focus()});
$("#accountProfileCancel").addEventListener("click",()=>{const f=$("#accountProfileForm");f.hidden=true;f.dataset.initialized="";updateAccountUI()});
$("#accountProfileForm").addEventListener("submit",saveAccountProfile);
$("#accountResetPasswordBtn").addEventListener("click",requestPasswordRecovery);
$("#accountForgotPassword").addEventListener("click",requestPasswordRecovery);
$("#accountLogoutDashboard").onclick=()=>{saveSession(null);$("#accountModal").classList.remove("show");$("#accountModal").setAttribute("aria-hidden","true");alert("از حساب خارج شدید.")};
$("#myAdsList").addEventListener("click",e=>{const more=e.target.closest("[data-load-more-mine]"),edit=e.target.closest("[data-edit-mine]"),sold=e.target.closest("[data-sold-mine]"),del=e.target.closest("[data-delete-mine]"),retry=e.target.closest("[data-reload-myads]"),create=e.target.closest("[data-new-myad]");if(more)loadMoreMyAds();else if(edit)openEditAd(edit.dataset.editMine);else if(sold)markMineSold(sold.dataset.soldMine);else if(del)deleteMyAd(del.dataset.deleteMine);else if(retry)showMyAds();else if(create){$("#myAdsModal").classList.remove("show");$("#myAdsModal").setAttribute("aria-hidden","true");openPostForm()}});
updateAccountUI();
pendingSubmissionRestorePromise=restorePendingAdSubmission();


// Advanced marketplace UX (free tier).
let categoryFilterValues={};
let savedSearches=readLocalArray("nm_saved_searches");
let activeConversation=null;
let activeChatAdTitle="";
let inboxRows=[];
let inboxFilter="all";
let inboxTimer=null;
let chatTimer=null;
let chatRefreshBusy=false;
function clearBrowseFilters(){
 $("#q").value="";$("#minPrice").value="";$("#maxPrice").value="";$("#areaFilter").value="";
 active="همه";sort="new";favoritesOnly=false;recentOnly=false;localAdsOnly=false;categoryFilterValues={};
 $("#favoriteFilter")?.classList.remove("active");$("#recentFilter")?.classList.remove("active");$("#localAdsFilter")?.classList.remove("active");$("#localAdsFilter")?.setAttribute("aria-pressed","false");
 document.querySelectorAll("[data-sort]").forEach(b=>b.classList.toggle("active",b.dataset.sort==="new"));
 const saved=$("#savedSearchSelect");if(saved)saved.value="";categories();renderCategoryFilters();render();showAppToast("فیلترها پاک شدند","همه دسته‌بندی‌ها و محدوده‌ها دوباره نمایش داده می‌شوند.","success");
}
function renderCategoryFilters(){
 const host=$("#categoryFilterFields"); if(!host)return;
 const fields=FIELDS[active]||[];
 if(active==="همه"||!fields.length){host.innerHTML="";return}
 host.innerHTML=fields.map(f=>{
  const [key,label,type,opts]=f, value=categoryFilterValues[key]||"";
  const control=type==="select"?'<select data-cat-filter="'+esc(key)+'"><option value="">همه</option>'+opts.split(",").map(v=>'<option '+(value===v?'selected':'')+'>'+esc(v)+'</option>').join("")+'</select>':'<input data-cat-filter="'+esc(key)+'" type="text" value="'+esc(value)+'" placeholder="فیلتر '+esc(label)+'">';
  return '<label class="field"><span>'+esc(label)+'</span>'+control+'</label>';
 }).join("");
}
function savedSearchMatchesAd(ad,search){
 const price=Number(digits(ad.price).replace(/\D/g,""))||0;
 const min=Number(digits(search.min||"").replace(/\D/g,""))||0;
 const max=Number(digits(search.max||"").replace(/\D/g,""))||Infinity;
 const details=ad.details&&typeof ad.details==="object"?ad.details:{};
 const fields=FIELDS[ad.category]||[];
 const categoryMatches=Object.entries(search.filters||{}).every(([key,value])=>{
  const wanted=normalizeSearchText(value);if(!wanted)return true;
  const field=fields.find(item=>item[0]===key);
  const actual=details[field?.[1]||key]??details[key]??"";
  return normalizeSearchText(actual).includes(wanted);
 });
 const query=normalizeSearchText(search.q||"");
 const searchable=normalizeSearchText([ad.title,ad.area,ad.description,ad.seller,ad.category,...Object.entries(details).flat()].join(" "));
 return(!search.localAdsOnly||isLocalMarketplaceAd(ad))&&(!search.category||search.category==="همه"||ad.category===search.category)&&(!query||searchable.includes(query))&&(!search.area||normalizeSearchText(ad.area).includes(normalizeSearchText(search.area)))&&(min===0||price>=min)&&(max===Infinity||price<=max)&&categoryMatches&&(!search.favoritesOnly||favorites.has(ad.id))&&(!search.recentOnly||recentIds.includes(ad.id));
}
function updateSavedSearchAlerts(){
 let changed=false;
 savedSearches.forEach(search=>{
  const matches=ads.filter(ad=>savedSearchMatchesAd(ad,search)).map(ad=>String(ad.id));
  if(!Array.isArray(search.seenAdIds)){
   search.seenAdIds=matches.slice(-1000);search.newAdIds=[];changed=true;return;
  }
  const seen=new Set(search.seenAdIds.map(String));
  const pending=Array.isArray(search.newAdIds)?search.newAdIds.map(String):[];
  const current=new Set(matches);
  const nextPending=[...new Set([...pending.filter(id=>current.has(id)),...matches.filter(id=>!seen.has(id))])];
  const nextSeen=[...new Set([...search.seenAdIds.map(String),...matches])].slice(-1000);
  if(JSON.stringify(nextPending)!==JSON.stringify(search.newAdIds||[])||JSON.stringify(nextSeen)!==JSON.stringify(search.seenAdIds)){search.newAdIds=nextPending;search.seenAdIds=nextSeen;changed=true}
 });
 if(changed)localStorage.setItem("nm_saved_searches",JSON.stringify(savedSearches));
}
function savedSearchRefresh(){
 const sel=$("#savedSearchSelect"); if(!sel)return;
 const total=savedSearches.reduce((sum,item)=>sum+(Array.isArray(item.newAdIds)?item.newAdIds.length:0),0);
 sel.innerHTML='<option value="">جست‌وجوهای ذخیره‌شده</option>'+savedSearches.map((s,i)=>{
  const count=Array.isArray(s.newAdIds)?s.newAdIds.length:0;
  return '<option value="'+i+'">'+esc(s.name)+(count?' · '+count.toLocaleString("fa-IR")+' آگهی جدید':'')+'</option>';
 }).join("");
 const notice=$("#savedSearchNotice");
 if(notice){notice.hidden=!total;notice.textContent=total?("🔔 "+total.toLocaleString("fa-IR")+" آگهی تازه مطابق جست‌وجوهای ذخیره‌شده پیدا شد؛ برای مشاهده روی این اعلان بزن."): ""}
}
function saveCurrentSearch(){
 const nameInput=$("#savedSearchName"),name=nameInput?.value.trim();
 if(!name){showAppToast("نام جست‌وجو را وارد کن","برای دسترسی سریع بعدی، یک نام کوتاه بنویس.","info");nameInput?.focus();return}
 const s={name:name.slice(0,40),q:$("#q").value,category:active,min:$("#minPrice").value,max:$("#maxPrice").value,area:$("#areaFilter").value,filters:{...categoryFilterValues},sort,favoritesOnly,recentOnly,localAdsOnly};
 s.seenAdIds=ads.filter(ad=>savedSearchMatchesAd(ad,s)).map(ad=>String(ad.id)).slice(-1000);s.newAdIds=[];
 savedSearches.unshift(s);savedSearches=savedSearches.slice(0,20);
 localStorage.setItem("nm_saved_searches",JSON.stringify(savedSearches));savedSearchRefresh();$("#savedSearchSelect").value="0";nameInput.value="";
 showAppToast("جست‌وجو ذخیره شد","همه عبارت‌ها، فیلترها و ترتیب نمایش ذخیره شدند.","success");
}
function applySavedSearch(i){
 const s=savedSearches[Number(i)];if(!s)return;
 s.newAdIds=[];s.seenAdIds=[...new Set([...(s.seenAdIds||[]).map(String),...ads.filter(ad=>savedSearchMatchesAd(ad,s)).map(ad=>String(ad.id))])].slice(-1000);localStorage.setItem("nm_saved_searches",JSON.stringify(savedSearches));savedSearchRefresh();$("#savedSearchSelect").value=String(i);
 $("#q").value=s.q||"";active=s.category||"همه";$("#minPrice").value=s.min||"";$("#maxPrice").value=s.max||"";
 categories();$("#areaFilter").value=s.area||"";categoryFilterValues={...(s.filters||{})};
 sort=["new","cheap","expensive"].includes(s.sort)?s.sort:"new";
 favoritesOnly=Boolean(s.favoritesOnly);recentOnly=Boolean(s.recentOnly)&&!favoritesOnly;localAdsOnly=Boolean(s.localAdsOnly)&&!favoritesOnly&&!recentOnly;
 document.querySelectorAll("[data-sort]").forEach(b=>b.classList.toggle("active",b.dataset.sort===sort));
 $("#favoriteFilter")?.classList.toggle("active",favoritesOnly);$("#favoriteFilter")?.setAttribute("aria-pressed",String(favoritesOnly));
 $("#recentFilter")?.classList.toggle("active",recentOnly);$("#recentFilter")?.setAttribute("aria-pressed",String(recentOnly));
 $("#localAdsFilter")?.classList.toggle("active",localAdsOnly);$("#localAdsFilter")?.setAttribute("aria-pressed",String(localAdsOnly));
 renderCategoryFilters();render();
}
function formatAdDateTime(value){
 const d=new Date(value);
 return Number.isNaN(d.getTime())?"زمان ثبت نشده":d.toLocaleString("fa-IR",{timeZone:"Asia/Tehran",dateStyle:"medium",timeStyle:"short"});
}
function relativeAdTime(value){
 const d=new Date(value);if(Number.isNaN(d.getTime()))return "زمان نامشخص";
 const seconds=Math.round((d.getTime()-Date.now())/1000),abs=Math.abs(seconds);
 if(abs<45)return "همین الان";
 const units=[[31536000,"year"],[2592000,"month"],[86400,"day"],[3600,"hour"],[60,"minute"],[1,"second"]];
 const [size,unit]=units.find(([n])=>abs>=n)||units[units.length-1];
 return new Intl.RelativeTimeFormat("fa-IR",{numeric:"auto"}).format(Math.round(seconds/size),unit);
}
function normalizeSearchText(value){
 return String(value??"").normalize("NFKC").toLocaleLowerCase("fa")
  .replace(/[يى]/g,"ی").replace(/ك/g,"ک").replace(/[ۀة]/g,"ه")
  .replace(/[۰-۹٠-٩]/g,ch=>String("۰۱۲۳۴۵۶۷۸۹".indexOf(ch)>=0?"۰۱۲۳۴۵۶۷۸۹".indexOf(ch):"٠١٢٣٤٥٦٧٨٩".indexOf(ch)))
  .replace(/[\u064b-\u065f\u0670]/g,"").replace(/[\u200c\u200e\u200f\u202a-\u202e\u2066-\u2069]/g," ")
  .replace(/([0-9])(?=[آ-ی])/g,"$1 ").replace(/([آ-ی])(?=[0-9])/g,"$1 ")
  .replace(/[^a-z0-9آ-ی]+/g," ").replace(/\s+/g," ").trim();
}
function searchScore(ad,query,tokens){
 if(!query)return 0;
 const details=ad.details&&typeof ad.details==="object"?ad.details:{};
 const title=normalizeSearchText(ad.title),blob=normalizeSearchText([ad.title,ad.area,ad.description,ad.seller,ad.category,...Object.entries(details).flat()].join(" "));
 if(!tokens.every(token=>blob.includes(token)))return -1;
 if(title===query)return 1400;
 if(title.startsWith(query))return 1100;
 if(title.includes(query))return 850;
 if(tokens.every(token=>title.includes(token)))return 650;
 return 300+tokens.reduce((sum,token)=>sum+(title.includes(token)?35:0),0);
}
function closeSearchSuggestions(){
 const panel=$("#searchSuggestions"),input=$("#q");
 if(panel)panel.hidden=true;
 input?.setAttribute("aria-expanded","false");
}
// Prevent the page behind live suggestions from moving on touch devices.
document.addEventListener("touchmove",event=>{
 const panel=$("#searchSuggestions");
 if(panel&&!panel.hidden&&!event.target.closest("#searchSuggestions"))event.preventDefault();
},{capture:true,passive:false});
function renderSearchSuggestions(){
 const input=$("#q"),panel=$("#searchSuggestions");
 if(!input||!panel)return;
 const query=normalizeSearchText(input.value),tokens=query.split(" ").filter(Boolean);
 if(query.length<2||!ads.length){closeSearchSuggestions();return}
 const matches=ads
  .filter(ad=>(active==="همه"||ad.category===active)&&(!localAdsOnly||isLocalMarketplaceAd(ad)))
  .map(ad=>({ad,score:searchScore(ad,query,tokens)}))
  .filter(item=>item.score>=0)
  .sort((a,b)=>b.score-a.score||b.ad.date-a.ad.date)
  .slice(0,6);
 if(!matches.length){closeSearchSuggestions();return}
 panel.innerHTML=matches.map(({ad})=>'<button type="button" class="search-suggestion" role="option" data-search-ad="'+esc(ad.id)+'"><span class="search-suggestion-main"><b>'+formattedAdHTML(ad.title)+'</b><small>'+esc(ad.category)+' · '+esc(ad.area||"مرودشت")+'</small></span><strong>'+esc(displayPrice(ad.price,ad))+'</strong><span class="search-suggestion-arrow" aria-hidden="true">←</span></button>').join("");
 panel.hidden=false;
 input.setAttribute("aria-expanded","true");
}
function render(){
 const q=normalizeSearchText($("#q").value),tokens=q.split(" ").filter(token=>token.length>0),min=Number(digits($("#minPrice").value).replace(/\D/g,""))||0,max=Number(digits($("#maxPrice").value).replace(/\D/g,""))||Infinity,area=normalizeSearchText($("#areaFilter").value);
 let list=ads.filter(a=>{
  const price=Number(digits(a.price).replace(/\D/g,""))||0,details=a.details&&typeof a.details==="object"?a.details:{};
  const catOk=Object.entries(categoryFilterValues).every(([key,val])=>{if(!val)return true;const field=(FIELDS[a.category]||[]).find(f=>f[0]===key);if(!field)return true;const legacyLabel=field[0]==="brand"?"برند":field[0]==="model"?"مدل":field[1];return normalizeSearchText(details[field[1]]??details[legacyLabel]??"").includes(normalizeSearchText(val))});
  return(!localAdsOnly||isLocalMarketplaceAd(a))&&(active==="همه"||a.category===active)&&(!q||searchScore(a,q,tokens)>=0)&&(!area||normalizeSearchText(a.area).includes(area))&&(min===0||price>=min)&&(max===Infinity||price<=max)&&catOk&&(!favoritesOnly||favorites.has(a.id));
 });
 if(q&&sort==="new")list.sort((a,b)=>searchScore(b,q,tokens)-searchScore(a,q,tokens)||b.date-a.date);
 else if(sort==="cheap")list.sort((a,b)=>(Number(digits(a.price).replace(/\D/g,""))||Infinity)-(Number(digits(b.price).replace(/\D/g,""))||Infinity));
 else if(sort==="expensive")list.sort((a,b)=>(Number(digits(b.price).replace(/\D/g,""))||0)-(Number(digits(a.price).replace(/\D/g,""))||0));
 else list.sort((a,b)=>b.date-a.date);
 $("#count").textContent=list.length.toLocaleString("fa-IR")+(localAdsOnly?" آگهی مختص نیازمندی‌های مرودشت":" آگهی")+(q&&list.length?" · مرتب‌شده بر اساس ارتباط":"");
 const visibleList=list.slice(0,renderLimit);
 $("#ads").innerHTML=list.length?visibleList.map(a=>{
  const imgs=safeImages(a),cover=imgs[0]?'<img loading="lazy" src="'+PRIVATE_IMAGE_PLACEHOLDER+'" data-private-image="'+esc(imgs[0])+'" alt="'+esc(a.title)+'">':'<div class="photo-empty"><span>'+esc(a.icon||"📦")+'</span><small>تصویری ثبت نشده</small></div>';
  const publishedAt=a.published_at||a.created_at||a.date;
  const phone=digits(a.phone).replace(/\D/g,""),isDivar=a.source==="divar"&&/^https:\/\/(www\.)?divar\.ir\/v\//i.test(a.source_url||""),validPhone=/^09\d{9}$/.test(phone)&&(a.source!=="divar"||a.contact_consent===true);
  const contact=validPhone?'<a class="ad-contact available" href="tel:'+esc(phone)+'" aria-label="تماس با آگهی‌دهنده">☎ '+esc(phone.replace(/\d/g,d=>"۰۱۲۳۴۵۶۷۸۹"[Number(d)]))+'</a>':isDivar?'<a class="ad-contact external" href="'+esc(a.source_url)+'" target="_blank" rel="noopener noreferrer">☎ مشاهده شماره در دیوار ↗</a>':'<span class="ad-contact">اطلاعات تماس در جزئیات</span>';
  return '<article class="ad" data-id="'+esc(a.id)+'"><div class="photo">'+cover+'<div class="photo-shade"></div><span class="ad-badge">'+esc(a.category)+'</span><button class="fav '+(favorites.has(a.id)?"on":"")+'" data-fav="'+esc(a.id)+'" aria-label="نشان کردن">♥</button>'+(imgs.length>1?'<span class="photo-count">▧ '+imgs.length.toLocaleString("fa-IR")+' عکس</span>':"")+'</div><div class="body"><div class="ad-title-row"><h3>'+formattedAdHTML(a.title)+'</h3></div><div class="price-row"><div class="price">'+esc(displayPrice(a.price,a))+'</div>'+(a.source==="divar"?'<span class="source-label">آگهی دیوار</span>':'<span class="source-label native-label">مختص نیازمندی‌های مرودشت</span>')+'</div><div class="meta"><span>⌖ '+esc(a.area||"مرودشت")+'</span><time class="published-time" datetime="'+esc(publishedAt)+'" title="تاریخ و ساعت انتشار: '+esc(formatAdDateTime(publishedAt))+'">◷ '+esc(relativeAdTime(publishedAt))+'</time></div><div class="ad-card-foot">'+contact+'<span class="ad-open">جزئیات و تماس ←</span></div></div></article>';
 }).join(""):'<div class="empty"><span>🔎</span><b>'+(localAdsOnly?"هنوز آگهی مختص نیازمندی‌های مرودشت ثبت نشده است":"آگهی‌ای پیدا نشد")+'</b><small>'+(localAdsOnly?"اولین آگهی خودت را مستقیماً در نیازمندی‌های مرودشت ثبت کن.":"املای عبارت را تغییر بده، بخشی از عنوان را جست‌وجو کن یا فیلترها را پاک کن.")+'</small></div>';
 const moreButton=$("#loadMoreAds");
 if(moreButton){moreButton.hidden=list.length<=renderLimit;moreButton.textContent="نمایش "+Math.min(24,list.length-renderLimit).toLocaleString("fa-IR")+" آگهی دیگر";}
}
document.addEventListener("click",event=>{const button=event.target instanceof Element?event.target.closest("#loadMoreAds"):null;if(!button)return;renderLimit+=24;render();});
function renderMyAdCard(a){
 const labels={pending:"در انتظار بررسی",approved:"منتشرشده",rejected:"نیازمند اصلاح",sold:"فروخته‌شده"};
 const images=safeImages(a),image=images[0]?'<img src="'+PRIVATE_IMAGE_PLACEHOLDER+'" data-private-image="'+esc(images[0])+'" alt="'+esc(a.title)+'" loading="lazy">':'<div class="mine-card-placeholder"><span>'+esc(a.icon||"📦")+'</span><small>بدون تصویر</small></div>';
 const detailEntries=Object.entries(a.details||{}).filter(([,v])=>v!==null&&v!==undefined&&String(v).trim()).slice(0,3);
 const detailMarkup=detailEntries.length?'<div class="mine-card-details">'+detailEntries.map(([k,v])=>'<span><b>'+esc(k)+'</b> '+esc(String(v).slice(0,42))+'</span>').join("")+'</div>':"";
 const date=a.created_at&&!Number.isNaN(new Date(a.created_at).getTime())?new Intl.DateTimeFormat("fa-IR",{dateStyle:"medium"}).format(new Date(a.created_at)):"";
 const description=String(a.description||"").trim();
 const canEdit=a.status!=="sold",canDelete=["pending","rejected"].includes(a.status);
 return '<article class="mine-card" data-mine="'+esc(a.id)+'">'+
  '<div class="mine-card-media">'+image+(images.length>1?'<span class="mine-photo-count">+'+(images.length-1)+'</span>':"")+'</div>'+
  '<div class="mine-card-content">'+
   '<div class="mine-card-top"><span class="mine-status mine-status-'+esc(a.status)+'">'+esc(labels[a.status]||"در حال بررسی")+'</span><time>'+esc(date)+'</time></div>'+
   '<h3>'+esc(a.title||"آگهی بدون عنوان")+'</h3>'+
   '<div class="mine-card-price">'+esc(displayPrice(a.price,a))+'</div>'+
   '<div class="mine-card-meta"><span>▦ '+esc(a.category||"بدون دسته‌بندی")+'</span><span>⌖ '+esc(a.area||"مرودشت")+'</span></div>'+
   detailMarkup+
   (description?'<p class="mine-card-description">'+esc(description.slice(0,180))+(description.length>180?"…":"")+'</p>':"")+
   '<div class="mine-card-actions">'+
    (canEdit?'<button type="button" class="mine-action-edit" data-edit-mine="'+esc(a.id)+'">ویرایش آگهی</button>':"")+
    (a.status==="approved"?'<button type="button" class="mine-action-sold" data-sold-mine="'+esc(a.id)+'">ثبت فروش</button>':"")+
    (canDelete?'<button type="button" class="mine-action-delete" data-delete-mine="'+esc(a.id)+'">حذف</button>':"")+
   '</div>'+
  '</div>'+
 '</article>';
}
let myAdsNextOffset=0,myAdsHasMore=false,myAdsLoadingMore=false;
const MY_ADS_PAGE_SIZE=100;
function renderMyAdsMoreControl(){
 const host=$("#myAdsList"),old=host.querySelector("[data-myads-more-wrap]");if(old)old.remove();
 if(!myAdsHasMore)return;
 const wrap=document.createElement("div");wrap.dataset.myadsMoreWrap="true";wrap.className="mine-load-more-wrap";
 wrap.innerHTML='<button type="button" class="mine-load-more" data-load-more-mine>نمایش ۱۰۰ آگهی بعدی</button><small>برای سرعت بیشتر، آگهی‌ها به‌تدریج بارگذاری می‌شوند.</small>';
 host.append(wrap);
}
async function loadMoreMyAds(){
 if(myAdsLoadingMore||!myAdsHasMore||!session?.access_token)return;
 myAdsLoadingMore=true;
 const button=$("#myAdsList [data-load-more-mine]");if(button){button.disabled=true;button.textContent="در حال بارگذاری…"}
 try{
  const rows=await sb("ads?select=id,title,category,price,area,description,icon,status,created_at,details,image_paths&owner_id=eq."+encodeURIComponent(session.user.id)+"&order=created_at.desc,id.desc&limit="+MY_ADS_PAGE_SIZE+"&offset="+myAdsNextOffset);
  const cards=$("#myAdsList .mine-cards");
  if(rows.length&&cards)cards.insertAdjacentHTML("beforeend",rows.map(renderMyAdCard).join(""));
  myAdsNextOffset+=rows.length;myAdsHasMore=rows.length===MY_ADS_PAGE_SIZE;
  renderMyAdsMoreControl();
 }catch(err){
  if(button){button.disabled=false;button.textContent="دوباره تلاش کنید"}
  const note=document.createElement("p");note.className="mine-load-more-error";note.textContent="بارگذاری ادامه آگهی‌ها ناموفق بود: "+err.message;
  $("#myAdsList [data-myads-more-wrap]")?.append(note);
 }finally{myAdsLoadingMore=false}
}
async function showMyAds(){
 if(!session?.access_token){$("#accountModal").classList.add("show");$("#accountModal").setAttribute("aria-hidden","false");return}
 const host=$("#myAdsList");host.innerHTML='<div class="mine-loading"><span class="mine-spinner"></span><b>در حال دریافت آگهی‌های شما…</b><small>کمی صبر کنید</small></div>';
 $("#myAdsModal").classList.add("show");$("#myAdsModal").setAttribute("aria-hidden","false");
 myAdsNextOffset=0;myAdsHasMore=false;myAdsLoadingMore=false;
 try{
  const uid=encodeURIComponent(session.user.id),rows=await sb("ads?select=id,title,category,price,area,description,icon,status,created_at,details,image_paths&owner_id=eq."+uid+"&order=created_at.desc,id.desc&limit="+MY_ADS_PAGE_SIZE);
  const statusRows=[];
  for(let offset=0;;offset+=500){
   const page=await sb("ads?select=status&owner_id=eq."+uid+"&order=id.asc&limit=500&offset="+offset);
   statusRows.push(...page);if(page.length<500)break;
  }
  const count=status=>statusRows.filter(a=>a.status===status).length,total=statusRows.length;
  myAdsNextOffset=rows.length;myAdsHasMore=rows.length===MY_ADS_PAGE_SIZE;
  host.innerHTML='<section class="mine-overview"><div class="mine-overview-heading"><div><span>مرکز مدیریت آگهی</span><h3>همه آگهی‌های شما</h3><small>'+total.toLocaleString("fa-IR")+' آگهی ثبت‌شده در حساب شما</small></div><button type="button" class="mine-refresh" data-reload-myads aria-label="بارگذاری دوباره">↻</button></div><div class="mine-stats">'+
   '<div><b>'+total.toLocaleString("fa-IR")+'</b><small>همه</small></div>'+
   '<div><b>'+count("approved").toLocaleString("fa-IR")+'</b><small>منتشرشده</small></div>'+
   '<div><b>'+count("pending").toLocaleString("fa-IR")+'</b><small>در انتظار</small></div>'+
   '<div><b>'+count("rejected").toLocaleString("fa-IR")+'</b><small>نیازمند اصلاح</small></div>'+
   '<div><b>'+count("sold").toLocaleString("fa-IR")+'</b><small>فروخته‌شده</small></div>'+
  '</div></section>'+
  (total?'<div class="mine-list-heading"><b>فهرست آگهی‌ها</b><small>جدیدترین آگهی‌ها در ابتدا · ابتدا '+rows.length.toLocaleString("fa-IR")+' آگهی</small></div><div class="mine-cards">'+rows.map(renderMyAdCard).join("")+'</div>':'<div class="mine-empty"><span>▤</span><b>هنوز آگهی‌ای ثبت نکرده‌اید</b><small>اولین آگهی‌تان را ثبت کنید تا اینجا نمایش داده شود.</small><button type="button" data-new-myad>ثبت آگهی جدید</button></div>');
  renderMyAdsMoreControl();host.dataset.loaded="true";
 }catch(err){
  host.innerHTML='<div class="mine-error"><span>!</span><b>دریافت آگهی‌ها انجام نشد</b><p>'+esc(err.message)+'</p><small>اگر این خطا مربوط به ستون‌ها یا مجوزهاست، مهاجرت حساب کاربری در Supabase باید بررسی شود.</small><button type="button" data-reload-myads>تلاش دوباره</button></div>';
 }
}
let editNewPhotos=[],editImagePaths=[],editRemovedPaths=[],editImageOrderChanged=false,editCurrentAd=null,editAdDirty=false,editReturnFocus=null;
function clearEditNewPhotos(){editNewPhotos.forEach(p=>{if(p.url)URL.revokeObjectURL(p.url)});editNewPhotos=[]}
function restoreEditFocus(){const target=editReturnFocus;editReturnFocus=null;if(target?.isConnected)target.focus({preventScroll:true})}
function closeEditAd(){const modal=$("#editAdModal");if(!modal?.classList.contains("show"))return true;if($("#editSaveButton")?.disabled)return false;if(editAdDirty&&!confirm("تغییرات ذخیره‌نشده‌ای داری. اگر خارج شوی، این تغییرات از بین می‌روند. از ویرایش خارج می‌شوی؟"))return false;editAdDirty=false;clearEditNewPhotos();editImagePaths=[];editRemovedPaths=[];editImageOrderChanged=false;editCurrentAd=null;modal.classList.remove("show");modal.setAttribute("aria-hidden","true");restoreEditFocus();return true}
document.addEventListener("keydown",e=>{if(e.key!=="Escape"||!$("#editAdModal")?.classList.contains("show"))return;e.preventDefault();e.stopImmediatePropagation();closeEditAd()},true);
function renderEditPhotoManager(){
 const current=$("#editCurrentPhotos"),added=$("#editNewPreviews"),hint=$("#editPhotoHint");
 current.innerHTML=editImagePaths.length?editImagePaths.map((p,i)=>'<div class="edit-photo-card"><img src="'+PRIVATE_IMAGE_PLACEHOLDER+'" data-private-image="'+esc(p)+'" alt="'+(i===0?'تصویر اصلی آگهی':'تصویر '+(i+1)+' آگهی')+'"><button type="button" class="edit-remove-photo" data-remove-current-edit-photo="'+i+'" aria-label="حذف تصویر '+(i+1)+' از آگهی" title="حذف تصویر">×</button><div class="edit-photo-order"><button type="button" data-move-current-edit-photo="'+i+'" data-move-direction="-1" '+(i===0?'disabled':'')+' aria-label="انتقال تصویر '+(i+1)+' به جایگاه قبلی" title="انتقال به جایگاه قبلی">↑</button><button type="button" data-move-current-edit-photo="'+i+'" data-move-direction="1" '+(i===editImagePaths.length-1?'disabled':'')+' aria-label="انتقال تصویر '+(i+1)+' به جایگاه بعدی" title="انتقال به جایگاه بعدی">↓</button></div><span>'+(i===0?'تصویر اصلی':'تصویر '+(i+1))+'</span></div>').join(""):'<div class="edit-no-photos">هنوز تصویری برای این آگهی ثبت نشده است.</div>';
 added.innerHTML=editNewPhotos.map((p,i)=>'<div class="edit-photo-card edit-photo-new"><img src="'+esc(p.url)+'" alt="تصویر جدید '+(i+1)+'"><button type="button" data-remove-edit-photo="'+i+'" aria-label="حذف تصویر انتخاب‌شده">×</button><span>تصویر جدید</span></div>').join("");
 const total=editImagePaths.length+editNewPhotos.length;
 hint.textContent=total+' از ۵ تصویر · '+(editRemovedPaths.length?'حذف '+editRemovedPaths.length.toLocaleString('fa-IR')+' تصویر پس از ذخیره اعمال می‌شود.':'تصاویر انتخابی پس از ذخیره به‌روزرسانی می‌شوند.');
 $("#editPhotos").disabled=total>=5;
}
async function openEditAd(id){
 editReturnFocus=document.activeElement instanceof HTMLElement?document.activeElement:null;
 try{
  if(!session?.access_token)throw Error("برای ویرایش آگهی ابتدا وارد حساب شوید.");
  const rows=await sb("ads?select=id,title,category,price,area,description,seller,phone,details,status,image_paths,source,source_sync_managed,contact_consent&owner_id=eq."+encodeURIComponent(session.user.id)+"&id=eq."+encodeURIComponent(id)+"&limit=1");
  const a=rows[0];if(!a)throw Error("آگهی متعلق به حساب شما نیست.");
  if(a.status==="sold")throw Error("آگهی فروخته‌شده قابل ویرایش نیست.");
  const f=$("#editAdForm");f.reset();clearEditNewPhotos();editRemovedPaths=[];editImageOrderChanged=false;editCurrentAd=a;editImagePaths=safeImages(a);
  ["id","title","category","price","area","description","seller","phone"].forEach(k=>{if(f.elements[k])f.elements[k].value=a[k]??""});const divarConsent=$("#editDivarConsent"),ownerDivar=a.source==="divar"&&a.source_sync_managed!==true;if(divarConsent)divarConsent.hidden=!ownerDivar;if(f.elements.contact_consent)f.elements.contact_consent.checked=ownerDivar&&a.contact_consent===true;if(f.elements.phone)f.elements.phone.dataset.originalPhone=digits(a.phone||"").replace(/\D/g,"");
  $("#editCategory").innerHTML=C.map(x=>'<option value="'+esc(x[0])+'" '+(x[0]===a.category?"selected":"")+'>'+esc(x[0])+'</option>').join("");
  const vals=a.details&&typeof a.details==="object"?a.details:{},fields=FIELDS[a.category]||[];
  $("#editDynamicFields").innerHTML=fields.map(fieldMarkup).join("");
  const brandField=fields.find(x=>x[0]==="brand");
  if(brandField&&f.elements.brand){
   const brandValue=String(vals[brandField[1]]??vals["برند خودرو"]??vals["برند"]??"");
   if(brandValue&&![...f.elements.brand.options].some(o=>o.value===brandValue)){const opt=document.createElement("option");opt.value=brandValue;opt.textContent=brandValue+" · مقدار ثبت‌شده";f.elements.brand.add(opt)}
   f.elements.brand.value=brandValue;
  }
  updateVehicleModelOptions($("#editDynamicFields"));
  for(const field of fields){
   if(field[0]==="brand")continue;
   const el=f.elements[field[0]];
   if(!el)continue;
   const value=vals[field[1]]??(field[0]==="model"?(vals["مدل خودرو"]??vals["مدل"]):"")??"";
   const valueText=value==null?"":String(value);
   if(field[0]==="model"&&valueText&&![...el.options].some(o=>o.value===valueText)){const opt=document.createElement("option");opt.value=valueText;opt.textContent=valueText+" · مقدار ثبت‌شده";el.add(opt)}
   el.value=valueText;
  }
  updateEditCounters();renderEditPhotoManager();editAdDirty=false;
  const modal=$("#editAdModal");modal.classList.add("show");modal.setAttribute("aria-hidden","false");
  $("#editAdTitle")?.focus({preventScroll:true});
 }catch(e){showAppToast("بازکردن ویرایش ناموفق بود",e.message||"اطلاعات آگهی دریافت نشد.","error")}
}
function updateEditCounters(){
 const title=$("#editAdForm")?.elements.title,desc=$("#editAdForm")?.elements.description;
 if($("#editTitleCount")&&title)$("#editTitleCount").textContent=String(title.value.length)+"/70";
 if($("#editDescriptionCount")&&desc)$("#editDescriptionCount").textContent=String(desc.value.length)+"/700";
}
async function saveEditAd(e){
 e.preventDefault();const f=e.currentTarget,button=$("#editSaveButton");
 if(button.disabled)return;
 const d=Object.fromEntries(new FormData(f)),phone=digits(d.phone||"").replace(/[\s-]/g,""),priceDigits=digits(d.price||"").replace(/\D/g,""),priceText=String(d.price||"").trim();
 if(String(d.title||"").trim().length<3||String(d.title||"").trim().length>70){showAppToast("عنوان معتبر نیست","عنوان باید بین ۳ تا ۷۰ نویسه باشد.","error");f.elements.title.focus();return}
 if(String(d.seller||"").trim().length<2){showAppToast("نام آگهی‌دهنده ناقص است","نام باید حداقل ۲ نویسه داشته باشد.","error");f.elements.seller.focus();return}
 if(!/^09\d{9}$/.test(phone)){showAppToast("شماره موبایل معتبر نیست","شماره را به شکل 09xxxxxxxxx وارد کنید.","error");f.elements.phone.focus();return}
 if(priceText&&!priceDigits&&!["توافقی","قابل توافق","رایگان","مجانی","قیمت ثبت نشده"].includes(normalizeSearchText(priceText))){showAppToast("قیمت معتبر نیست","مبلغ، «توافقی» یا «رایگان» را وارد کنید.","error");f.elements.price.focus();return}
 if(priceDigits&&Number(priceDigits)>999999999999){showAppToast("قیمت بیش از حد مجاز است","مبلغ واردشده را بررسی کنید.","error");f.elements.price.focus();return}
 if(editImagePaths.length+editNewPhotos.length>5){showAppToast("تعداد تصاویر بیش از حد مجاز است","حداکثر ۵ تصویر برای هر آگهی مجاز است.","error");return}
 const details={};
 for(const field of FIELDS[d.category]||[]){const v=f.elements[field[0]]?.value?.trim();if(v)details[field[1]]=v}
 const payload={p_ad_id:d.id,p_title:formatAdText(d.title).slice(0,70),p_category:d.category,p_price:priceDigits?String(Number(priceDigits)):["رایگان","مجانی"].includes(normalizeSearchText(priceText))?"رایگان":["توافقی","قابل توافق"].includes(normalizeSearchText(priceText))?"توافقی":"قیمت ثبت نشده",p_area:(d.area||"مرودشت").trim().slice(0,80),p_description:formatAdText(d.description||"").slice(0,700),p_seller:d.seller.trim(),p_phone:phone,p_details:details,p_contact_consent:editCurrentAd?.source==="divar"&&editCurrentAd.source_sync_managed!==true&&f.elements.contact_consent?.checked===true};
 let textSaved=false;
 button.disabled=true;button.setAttribute("aria-busy","true");button.innerHTML='<span class="edit-button-spinner"></span> در حال ذخیره…';
 try{
  await sb("rpc/edit_own_ad_with_contact_consent",{method:"POST",body:JSON.stringify(payload)});textSaved=true;
  let paths=[...editImagePaths];
  for(const photo of editNewPhotos){
   if(!photo.path){
    const path=d.id+"/"+crypto.randomUUID()+".webp";
    const response=await fetch(SB_URL+"/storage/v1/object/ad-images/"+path,{method:"POST",headers:{...headers,"Authorization":"Bearer "+session.access_token,"Content-Type":"image/webp","x-upsert":"false"},body:photo.blob});
    if(!response.ok)throw Error("بارگذاری یکی از تصاویر جدید ناموفق بود؛ اطلاعات متنی ذخیره شده‌اند. دوباره ذخیره را بزنید تا بارگذاری تصویر ادامه پیدا کند.");
    photo.path=path;
   }
   if(!paths.includes(photo.path))paths.push(photo.path);
  }
  if(editNewPhotos.length||editRemovedPaths.length||editImageOrderChanged)await sb("rpc/attach_ad_images",{method:"POST",body:JSON.stringify({p_ad_id:d.id,p_paths:paths})});
  const removedPaths=[...editRemovedPaths];let storageCleanupWarning=false;
  if(removedPaths.length){
   try{
    const response=await fetch(SB_URL+"/storage/v1/object/ad-images",{method:"DELETE",headers:{...headers,"Authorization":"Bearer "+session.access_token,"Content-Type":"application/json"},body:JSON.stringify({prefixes:removedPaths})});
    if(!response.ok)storageCleanupWarning=true;
   }catch(_){storageCleanupWarning=true}
  }
  editImagePaths=paths;editRemovedPaths=[];editImageOrderChanged=false;clearEditNewPhotos();editCurrentAd=null;editAdDirty=false;
  const modal=$("#editAdModal");modal.classList.remove("show");modal.setAttribute("aria-hidden","true");restoreEditFocus();
  showAppToast("ویرایش آگهی ثبت شد",storageCleanupWarning?"تصاویر از آگهی برداشته شدند؛ پاک‌سازی فایل‌های ذخیره‌شده کامل نشد و نیازمند بررسی است.":"آگهی برای بررسی مجدد مدیر ارسال شد."+(removedPaths.length?" تصاویر انتخاب‌شده نیز حذف شدند.":""),"info");
  await showMyAds();await loadAds();
 }catch(err){
  showAppToast(textSaved?"اطلاعات ذخیره شد؛ تصاویر باقی مانده‌اند":"ذخیره ویرایش انجام نشد",err.message||"لطفاً دوباره تلاش کنید.","error");
 }finally{
  button.disabled=false;button.removeAttribute("aria-busy");button.textContent="ذخیره و ارسال برای بررسی";
 }
}
async function markMineSold(id){
 if(!confirm("این آگهی به‌عنوان فروخته‌شده علامت‌گذاری شود؟"))return;
 try{await sb("rpc/mark_own_ad_sold",{method:"POST",body:JSON.stringify({p_ad_id:id})});await showMyAds();await loadAds()}catch(e){alert("ثبت وضعیت فروخته‌شده انجام نشد: "+e.message)}
}
function showDetails(a){
 window.__analyticsCurrentAdId=a.id;
 window.__trackAnalyticsEvent?.("ad_view",a.id,{action_label:"مشاهده جزئیات آگهی"});
 const imgs=safeImages(a),gallery=imgs.length?'<div class="gallery">'+imgs.map(p=>'<img loading="lazy" src="'+PRIVATE_IMAGE_PLACEHOLDER+'" data-private-image="'+esc(p)+'" alt="'+esc(a.title)+'">').join("")+'</div>':'<div class="photo detail-placeholder"><div class="photo-empty"><span>'+esc(a.icon||"📦")+'</span><small>تصویری ثبت نشده</small></div></div>';
 const details=a.details&&typeof a.details==="object"?Object.entries(a.details).filter(x=>x[1]).map(([k,v])=>'<div class="detailitem"><b>'+esc(k)+'</b><span>'+esc(v)+'</span></div>').join(""):"";
 const phone=digits(a.phone).replace(/\D/g,""),validPhone=/^09\d{9}$/.test(phone)&&(a.source!=="divar"||a.contact_consent===true),isOwner=session?.user?.id&&a.owner_id===session.user.id;
 const isDivar=a.source==="divar"&&/^https:\/\/(www\.)?divar\.ir\//i.test(a.source_url||"");
 const publishedAt=a.published_at||a.created_at||a.date,createdAt=a.created_at;
 const phoneDisplay=phone.replace(/\d/g,d=>"۰۱۲۳۴۵۶۷۸۹"[Number(d)]),phoneRow=validPhone?'<div class="detailitem"><b>شماره تماس</b><span><a href="tel:'+esc(phone)+'" dir="ltr">'+esc(phoneDisplay)+'</a></span></div>':"";
  const contact=validPhone?'<a class="primary call-action" href="tel:'+esc(phone)+'">☎ تماس با آگهی‌دهنده · '+esc(phoneDisplay)+'</a><a class="secondary" target="_blank" rel="noopener noreferrer" href="https://wa.me/98'+esc(phone.replace(/^0/,""))+'">واتساپ</a>':isDivar?'<a class="secondary divar-contact-link" target="_blank" rel="noopener noreferrer" href="'+esc(a.source_url)+'">مشاهده آگهی در دیوار ↗</a>':'';
 const createdDiff=createdAt&&publishedAt&&Math.abs(new Date(createdAt)-new Date(publishedAt))>60000;
 const publicationInfo='<div class="detailitem"><b>زمان انتشار</b><span>'+esc(formatAdDateTime(publishedAt))+'</span><small>'+esc(relativeAdTime(publishedAt))+'</small></div>'+
  (createdDiff?'<div class="detailitem"><b>زمان ثبت آگهی</b><span>'+esc(formatAdDateTime(createdAt))+'</span></div>':"")+
  (a.expires_at?'<div class="detailitem"><b>اعتبار آگهی تا</b><span>'+esc(formatAdDateTime(a.expires_at))+'</span></div>':"")+
  (a.source_updated_at?'<div class="detailitem"><b>آخرین بروزرسانی منبع</b><span>'+esc(formatAdDateTime(a.source_updated_at))+'</span></div>':"")+
  '<div class="detailitem"><b>کد آگهی</b><span dir="ltr">'+esc(String(a.id||"").slice(0,8).toUpperCase())+'</span></div>';
 const sourceLink="";
 const related=ads.filter(x=>String(x.id)!==String(a.id)&&(!a.owner_id||x.owner_id!==a.owner_id)).map(x=>({ad:x,score:relatedAdRelevance(a,x)})).filter(x=>x.score>0).sort((x,y)=>y.score-x.score||new Date(y.ad.published_at||y.ad.created_at||y.ad.date)-new Date(x.ad.published_at||x.ad.created_at||x.ad.date)).slice(0,4);
 const relatedHtml=related.length?'<section class="related-ads" aria-label="آگهی‌های مشابه"><div class="related-head"><div><span>پیشنهادهای هوشمند</span><h3>آگهی‌های مشابه در همین دسته</h3></div><small>نوع آگهی، مشخصات، محدوده و قیمت</small></div><div class="related-list">'+related.map(({ad:r})=>'<button type="button" class="related-item" data-related-ad="'+esc(r.id)+'"><span class="related-icon">'+esc(r.icon||"📦")+'</span><span class="related-copy"><b>'+esc(r.title)+'</b><small>'+esc(r.area||"مرودشت")+' · '+esc(r.category)+' · '+esc(listingIntentLabel(listingIntent(r)))+'</small></span><strong>'+esc(listingPriceLabel(r.price,r))+'</strong><span class="related-arrow">←</span></button>').join("")+'</div></section>':"";

 $("#detailModal").classList.add("show");
 $("#detail").dataset.currentAd=String(a.id);$("#detail").innerHTML=gallery+'<div id="sellerOtherAds"></div><div class="detail-heading"><div><span class="detail-kicker">'+esc(a.category)+(a.source==="divar"?" · منبع دیوار":" · آگهی محلی")+'</span><h2>'+formattedAdHTML(a.title)+'</h2></div><div class="price big">'+esc(displayPrice(a.price,a))+'</div></div><p class="description">'+formattedAdHTML(a.description||"توضیحی ثبت نشده است.")+'</p><div class="detailgrid">'+publicationInfo+'<div class="detailitem"><b>دسته‌بندی</b><span>'+esc(a.category)+'</span></div><div class="detailitem"><b>محدوده</b><span>'+esc(a.area||"مرودشت")+'</span></div><div class="detailitem"><b>آگهی‌دهنده</b><span>'+esc(a.seller||"ثبت نشده")+'</span></div>'+phoneRow+details+'</div><section class="contact-panel"><b>ارتباط با آگهی‌دهنده</b><div class="actions">'+contact+sourceLink+'</div></section><div class="actions secondary-actions">'+(!isOwner&&a.owner_id&&a.source!=="divar"?'<button class="secondary" id="startChat">ارسال پیام</button>':'')+'<button class="secondary" id="reportAd">گزارش آگهی</button><button class="secondary" id="shareAd">اشتراک‌گذاری</button></div>'+relatedHtml;
 $("#detail").querySelectorAll("[data-related-ad]").forEach(button=>button.addEventListener("click",()=>{const next=ads.find(item=>String(item.id)===button.dataset.relatedAd);if(next)showDetails(next)}));
 $("#detail").querySelectorAll("[data-seller-ad]").forEach(button=>button.addEventListener("click",()=>{const next=ads.find(item=>String(item.id)===button.dataset.sellerAd);if(next)showDetails(next)}));
 void loadSellerOtherAds(a);
 if($("#startChat"))$("#startChat").onclick=async()=>{if(!session?.access_token){$("#accountModal").classList.add("show");return}try{const id=await sb("rpc/open_ad_conversation",{method:"POST",body:JSON.stringify({p_ad_id:a.id})});await openChat(id,a.title,a.id,a.seller||"فروشنده آگهی")}catch(e){alert("شروع گفت‌وگو ممکن نشد: "+e.message)}};
 $("#reportAd").onclick=()=>{if(!session?.access_token){alert("برای ثبت گزارش محرمانه ابتدا وارد حساب رایگان شوید.");$("#accountModal").classList.add("show");return}$("#reportForm").elements.ad_id.value=a.id;$("#reportModal").classList.add("show")};
 $("#shareAd").onclick=async()=>{const url=location.origin+location.pathname+"?ad="+encodeURIComponent(a.id);if(navigator.share){try{await navigator.share({title:a.title,text:a.description||"آگهی در نیازمندی مرودشت",url})}catch(_){}}else{try{await navigator.clipboard.writeText(url);alert("لینک آگهی کپی شد.")}catch(_){alert(url)}}};
}

function faMessageTime(value){if(!value)return "";const d=new Date(value);if(Number.isNaN(d.getTime()))return "";return new Intl.DateTimeFormat("fa-IR",{month:"short",day:"numeric",hour:"2-digit",minute:"2-digit"}).format(d)}
function setUnreadBadge(count){const n=Math.max(0,Number(count)||0),label=n>99?"۹۹+":n.toLocaleString("fa-IR");for(const el of [$("#messagesUnreadBadge"),$("#navMessagesBadge")]){if(!el)continue;el.textContent=label;el.hidden=n===0}const total=$("#unreadCount");if(total)total.textContent=n.toLocaleString("fa-IR")}
function urlBase64ToUint8Array(value){const padding="=".repeat((4-value.length%4)%4),base64=(value+"").replace(/-/g,"+").replace(/_/g,"/")+padding,raw=atob(base64),out=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)out[i]=raw.charCodeAt(i);return out}
async function pushApi(action,extra={}){const request=()=>fetch(SB_URL+"/functions/v1/webpush",{method:"POST",headers:{apikey:SB_KEY,Authorization:"Bearer "+(session?.access_token||""),"Content-Type":"application/json"},body:JSON.stringify({action,...extra})});let r=await request();if(r.status===401&&session?.refresh_token&&await refreshSession())r=await request();const data=await r.json().catch(()=>({}));if(!r.ok)throw Error(data.error||"ارتباط با سرویس اعلان برقرار نشد.");return data}
async function detachPushSubscription(token){
 if(!("serviceWorker"in navigator))return;
 try{
  const reg=await navigator.serviceWorker.ready,sub=await reg.pushManager?.getSubscription();
  if(!sub)return;
  fetch(SB_URL+"/functions/v1/webpush",{method:"POST",headers:{apikey:SB_KEY,Authorization:"Bearer "+token,"Content-Type":"application/json"},body:JSON.stringify({action:"unsubscribe",endpoint:sub.endpoint}),keepalive:true}).catch(()=>{});
  await sub.unsubscribe().catch(()=>{});
 }catch(_){}
}
function showAppToast(title,message,type="success"){
 let host=$("#appToastHost");
 if(!host){host=document.createElement("div");host.id="appToastHost";host.className="app-toast-host";host.setAttribute("aria-live","polite");host.setAttribute("aria-atomic","true");document.body.append(host)}
 clearTimeout(window.__appToastTimer);
 const toast=document.createElement("div");toast.className="app-toast app-toast-"+type;toast.setAttribute("role",type==="error"?"alert":"status");
 const icon=document.createElement("span");icon.className="app-toast-icon";icon.setAttribute("aria-hidden","true");icon.textContent=type==="success"?"✓":type==="error"?"!":"i";
 const copy=document.createElement("span");copy.className="app-toast-copy";
 const heading=document.createElement("b");heading.textContent=title;
 const detail=document.createElement("small");detail.textContent=message;
 copy.append(heading,detail);
 if(type==="success"){const tag=document.createElement("em");tag.className="app-toast-device";tag.textContent="همین دستگاه";copy.append(tag)}
 const close=document.createElement("button");close.type="button";close.className="app-toast-close";close.setAttribute("aria-label","بستن پیام");close.textContent="×";
 const dismiss=()=>{toast.classList.remove("is-visible");window.setTimeout(()=>toast.remove(),180)};
 close.addEventListener("click",dismiss);
 const progress=document.createElement("span");progress.className="app-toast-progress";
 toast.append(icon,copy,close,progress);host.replaceChildren(toast);
 requestAnimationFrame(()=>toast.classList.add("is-visible"));
 window.__appToastTimer=window.setTimeout(dismiss,4600);
}
async function refreshPushButton(){
 const buttons=[$("#pushToggle"),$("#accountPushToggle")].filter(Boolean);if(!buttons.length)return;
 const set=(label,disabled,enabled=false,blocked=false,hint="")=>buttons.forEach(b=>{
  b.disabled=disabled;b.dataset.enabled=enabled?"1":"0";b.classList.toggle("is-enabled",enabled);b.classList.toggle("is-blocked",blocked);
  b.setAttribute("aria-pressed",enabled?"true":"false");b.setAttribute("aria-busy","false");
  const state=b.querySelector(".account-push-state");if(state)state.textContent=label;else b.textContent=label;
  const helper=b.querySelector(".account-push-hint");if(helper&&hint)helper.textContent=hint;
 });
 if(!session?.access_token){set("ورود لازم است",false,false,false,"برای مدیریت اعلان‌ها ابتدا وارد حساب کاربری شوید.");return}
 if(!("serviceWorker"in navigator)||!("PushManager"in window)||!("Notification"in window)){set(window.AndroidBridge?"در APK پشتیبانی نمی‌شود":"پشتیبانی نمی‌شود",true,false,true,window.AndroidBridge?"نسخه APK فعلی اعلان وب را دریافت نمی‌کند؛ از PWA نصب‌شده در Chrome استفاده کنید.":"برای دریافت اعلان، Chrome یا مرورگر سازگار و به‌روز را باز کنید.");return}
 if(Notification.permission==="denied"){set("دسترسی مسدود است",true,false,true,"اجازه اعلان این سایت در تنظیمات مرورگر مسدود شده؛ ابتدا دسترسی را از تنظیمات سایت فعال کنید.");return}
 try{const reg=await navigator.serviceWorker.ready,sub=await reg.pushManager.getSubscription();set(sub?"روشن · خاموش‌کردن":"خاموش · فعال‌سازی",false,Boolean(sub),false,sub?"اعلان پیام‌های تازه روی این دستگاه روشن است.":"برای دریافت اعلان بیرون از برنامه، کلید را روشن کنید.");}
 catch(_){set("وضعیت نامشخص",true,false,true,"ارتباط با سرویس اعلان برقرار نشد؛ اتصال اینترنت را بررسی و دوباره تلاش کنید.")}
}
async function togglePushNotifications(event){
 const b=event?.currentTarget?.matches?.("#pushToggle,#accountPushToggle")?event.currentTarget:$("#pushToggle")||$("#accountPushToggle");if(!b)return;
 if(!session?.access_token){$("#accountModal").classList.add("show");return}
 if(!("serviceWorker"in navigator)||!("PushManager"in window)||!("Notification"in window)){showAppToast("این قابلیت در دسترس نیست",window.AndroidBridge?"نسخه APK فعلی اعلان وب را پشتیبانی نمی‌کند؛ از PWA نصب‌شده در Chrome استفاده کنید.":"برای اعلان‌ها از Chrome به‌روز یا PWA نصب‌شده استفاده کنید.","info");return}
 b.disabled=true;b.setAttribute("aria-busy","true");
 try{
  if(Notification.permission==="denied")throw Error("اجازه اعلان این سایت در تنظیمات مرورگر مسدود شده است؛ ابتدا دسترسی سایت را فعال کنید.");
  let permission=Notification.permission;
  if(permission!=="granted")permission=await Notification.requestPermission();
  if(permission!=="granted")throw Error("اجازه نمایش اعلان داده نشد.");
  const reg=await navigator.serviceWorker.ready,existing=await reg.pushManager.getSubscription();
  if(existing){
   await pushApi("unsubscribe",{endpoint:existing.endpoint});
   await existing.unsubscribe();
   showAppToast("اعلان‌ها خاموش شد","از این دستگاه دیگر اعلان پیام تازه دریافت نمی‌کنید.","info");
  }else{
   const subscription=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:urlBase64ToUint8Array(VAPID_PUBLIC_KEY)});
   try{await pushApi("subscribe",{subscription:subscription.toJSON()})}
   catch(err){await subscription.unsubscribe().catch(()=>{});throw err}
   showAppToast("اعلان پیام‌های تازه فعال شد","از این پس پیام‌های جدید را حتی بیرون از برنامه دریافت می‌کنی.","success");
  }
 }catch(err){showAppToast("تغییر اعلان انجام نشد",err.message||"لطفاً دوباره تلاش کنید.","error")}
 finally{await refreshPushButton()}
}
function conversationPreview(c){const m=c.latestMessage;return m?((m.sender_id===session?.user?.id?"شما: ":"")+m.body):"شروع گفت‌وگو؛ اولین پیام را بفرست."}
function renderConversations(){
 const host=$("#conversationList");if(!host)return;
 const q=($("#conversationSearch")?.value||"").trim().toLocaleLowerCase("fa");
 const rows=inboxRows.filter(c=>{if(inboxFilter==="unread"&&!(c.unreadCount>0))return false;const ad=c.ads||{};return !q||[ad.title||"",conversationPreview(c),ad.seller||""].join(" ").toLocaleLowerCase("fa").includes(q)});
 setUnreadBadge(inboxRows.reduce((n,c)=>n+(c.unreadCount||0),0));
 host.innerHTML=rows.length?rows.map(c=>{
  const ad=c.ads||{},peer=c.buyer_id===session.user.id?(ad.seller||"فروشنده آگهی"):"خریدار آگهی",image=safeImages(ad)[0],avatar=image?'<img src="'+PRIVATE_IMAGE_PLACEHOLDER+'" data-private-image="'+esc(image)+'" alt="">':'<span>'+esc((peer.trim()[0]||"گ"))+'</span>',unread=Number(c.unreadCount||0),latest=c.latestMessage;
  return '<button type="button" class="conversation-card '+(unread?"has-unread":"")+'" data-open-chat="'+esc(c.id)+'" data-chat-title="'+esc(ad.title||"گفت‌وگو")+'" data-peer="'+esc(peer)+'"><span class="conversation-avatar">'+avatar+'</span><span class="conversation-main"><span class="conversation-topline"><b>'+esc(peer)+'</b><time>'+esc(faMessageTime(latest?.created_at||c.last_message_at))+'</time></span><strong>'+esc(ad.title||"گفت‌وگوی آگهی")+'</strong><span class="conversation-preview">'+esc(conversationPreview(c))+'</span></span><span class="conversation-side">'+(unread?'<i class="conversation-unread">'+(unread>99?"۹۹+":unread.toLocaleString("fa-IR"))+'</i>':'<i class="conversation-readmark">✓</i>')+'<span class="conversation-arrow">‹</span></span></button>';
 }).join(""):'<div class="messages-empty"><span class="messages-empty-icon">✉</span><b>'+(q?"گفتگویی پیدا نشد":inboxFilter==="unread"?"پیام خوانده‌نشده‌ای نداری":"هنوز گفت‌وگویی نداری")+'</b><p>'+(q?"عبارت دیگری جست‌وجو کن.":"از صفحه جزئیات یک آگهی، گزینه «ارسال پیام» را بزن تا گفتگو شروع شود.")+'</p></div>';
}
async function loadConversations(){
 if(!session?.access_token){const modal=$("#accountModal");modal.classList.add("show");modal.setAttribute("aria-hidden","false");updateAccountUI();return}
 $("#messagesModal").classList.add("show");$("#messagesModal").setAttribute("aria-hidden","false");refreshPushButton();
 $("#conversationList").innerHTML='<div class="messages-loading">در حال دریافت گفتگوها…</div>';
 try{
  const uid=session.user.id,rows=await sb("ad_conversations?select=id,ad_id,buyer_id,seller_id,last_message_at,ads(title,price,area,image_paths,seller)&or=(buyer_id.eq."+uid+",seller_id.eq."+uid+")&order=last_message_at.desc&limit=50");
  let messages=[];if(rows.length){const ids=rows.map(c=>c.id);messages=await sb("ad_messages?select=id,conversation_id,sender_id,body,created_at,read_at&conversation_id=in.("+ids.join(",")+")&order=created_at.desc&limit=1000")}
  const map=new Map();for(const m of messages){let x=map.get(m.conversation_id);if(!x){x={latestMessage:m,unreadCount:0};map.set(m.conversation_id,x)}if(m.sender_id!==uid&&!m.read_at)x.unreadCount++}
  inboxRows=rows.map(c=>({...c,...(map.get(c.id)||{latestMessage:null,unreadCount:0})}));renderConversations();
  clearInterval(inboxTimer);inboxTimer=setInterval(()=>{if(document.visibilityState==="visible"&&$("#messagesModal")?.classList.contains("show"))loadConversationsQuietly()},20000);
 }catch(e){$("#conversationList").innerHTML='<div class="messages-error">دریافت گفتگوها ناموفق بود.<small>'+esc(e.message)+'</small><button type="button" class="secondary" id="retryConversations">تلاش دوباره</button></div>'}
}
async function loadConversationsQuietly(){
 if(!session?.access_token||!$("#messagesModal")?.classList.contains("show"))return;
 try{const uid=session.user.id,rows=await sb("ad_conversations?select=id,ad_id,buyer_id,seller_id,last_message_at,ads(title,price,area,image_paths,seller)&or=(buyer_id.eq."+uid+",seller_id.eq."+uid+")&order=last_message_at.desc&limit=50");let messages=[];if(rows.length){const ids=rows.map(c=>c.id);messages=await sb("ad_messages?select=id,conversation_id,sender_id,body,created_at,read_at&conversation_id=in.("+ids.join(",")+")&order=created_at.desc&limit=1000")}const map=new Map();for(const m of messages){let x=map.get(m.conversation_id);if(!x){x={latestMessage:m,unreadCount:0};map.set(m.conversation_id,x)}if(m.sender_id!==uid&&!m.read_at)x.unreadCount++}inboxRows=rows.map(c=>({...c,...(map.get(c.id)||{latestMessage:null,unreadCount:0})}));renderConversations()}catch(_){}
}
async function openChat(id,title,adId=null,peer=""){
 activeConversation=id;activeChatAdTitle=title||"گفت‌وگو";
 $("#chatTitle").textContent=peer||"گفت‌وگو";$("#chatSubtitle").textContent=peer?"گفت‌وگوی امن با "+peer:"گفت‌وگوی مربوط به آگهی";$("#chatAvatar").textContent=(peer||"گ")[0]||"گ";$("#chatAdTitle").textContent=activeChatAdTitle;
 $("#chatModal").classList.add("show");$("#chatModal").setAttribute("aria-hidden","false");$("#messagesModal").classList.remove("show");$("#messagesModal").setAttribute("aria-hidden","true");
 await refreshChat();clearInterval(chatTimer);chatTimer=setInterval(()=>{if(document.visibilityState==="visible"&&$("#chatModal")?.classList.contains("show"))refreshChat()},7000);
}
async function refreshChat(){
 if(!activeConversation||chatRefreshBusy)return;chatRefreshBusy=true;
 try{const host=$("#chatMessages"),nearBottom=host.scrollHeight-host.scrollTop-host.clientHeight<100,rows=await sb("ad_messages?select=id,sender_id,body,created_at,read_at&conversation_id=eq."+encodeURIComponent(activeConversation)+"&order=created_at.asc&limit=200");
 host.innerHTML=rows.map(m=>'<article class="chat-message '+(m.sender_id===session.user.id?"outgoing":"incoming")+'"><p>'+esc(m.body)+'</p><footer><time>'+esc(faMessageTime(m.created_at))+'</time>'+(m.sender_id===session.user.id?'<span class="message-status '+(m.read_at?"seen":"sent")+'">'+(m.read_at?"✓✓ دیده شد":"✓ ارسال شد")+'</span>':'')+'</footer></article>').join("")||'<div class="messages-empty chat-first-message"><span class="messages-empty-icon">✦</span><b>گفتگو را شروع کنید</b><p>با یک پیام کوتاه و محترمانه شروع کن.</p></div>';
 if(nearBottom)host.scrollTop=host.scrollHeight;await sb("rpc/mark_ad_messages_read",{method:"POST",body:JSON.stringify({p_conversation_id:activeConversation})}).catch(()=>{});
 }catch(e){$("#chatMessages").innerHTML='<div class="messages-error">دریافت پیام‌ها ناموفق بود.<small>'+esc(e.message)+'</small><button type="button" class="secondary" id="retryChat">تلاش دوباره</button></div>'}
 finally{chatRefreshBusy=false}
}
async function sendChat(e){
 e.preventDefault();const form=e.currentTarget,field=form.elements.body,body=field.value.trim();if(!body||!activeConversation)return;
 const b=form.querySelector("button[type=submit]");b.disabled=true;
 try{await sb("rpc/send_ad_message",{method:"POST",body:JSON.stringify({p_conversation_id:activeConversation,p_body:body})});form.reset();field.style.height="auto";await refreshChat()}
 catch(err){alert("ارسال پیام ناموفق بود: "+err.message)}finally{b.disabled=false;field.focus()}
}
async function submitReport(e){
 e.preventDefault();const form=e.currentTarget,d=Object.fromEntries(new FormData(form)),button=form.querySelector(".report-submit"),original=button.innerHTML;if(button.disabled)return;button.disabled=true;button.textContent="در حال ارسال گزارش…";
 try{await sb("rpc/submit_ad_report",{method:"POST",body:JSON.stringify({p_ad_id:d.ad_id,p_reason:d.reason,p_description:d.description||""})});$("#reportModal").classList.remove("show");form.reset();$("#reportCharCount").textContent="۰";alert("گزارش محرمانه ثبت شد و برای بررسی مدیر ارسال شد.")}catch(err){alert("ثبت گزارش انجام نشد: "+err.message)}finally{button.disabled=false;button.innerHTML=original}
}
$("#categoryFilterFields")?.addEventListener("input",e=>{const k=e.target.dataset.catFilter;if(k){categoryFilterValues[k]=e.target.value;render()}});
$("#categoryFilterFields")?.addEventListener("change",e=>{const k=e.target.dataset.catFilter;if(k){categoryFilterValues[k]=e.target.value;render()}});
$("#saveSearch")?.addEventListener("click",saveCurrentSearch);
$("#clearBrowseFilters")?.addEventListener("click",clearBrowseFilters);
$("#savedSearchSelect")?.addEventListener("change",e=>applySavedSearch(e.target.value));
$("#savedSearchNotice")?.addEventListener("click",()=>{const details=$(".advanced");if(details)details.open=true;$("#savedSearchSelect")?.focus()});
$("#deleteSavedSearch")?.addEventListener("click",()=>{const i=$("#savedSearchSelect").value;if(i==="")return;savedSearches.splice(Number(i),1);localStorage.setItem("nm_saved_searches",JSON.stringify(savedSearches));savedSearchRefresh()});
$("#cats")?.addEventListener("click",()=>{categoryFilterValues={};renderCategoryFilters();render()});

$("#editCategory")?.addEventListener("change",()=>{$("#editDynamicFields").innerHTML=(FIELDS[$("#editCategory").value]||[]).map(fieldMarkup).join("");updateVehicleModelOptions($("#editDynamicFields"))});
$("#editAdForm")?.addEventListener("submit",saveEditAd);
$("#reportForm")?.addEventListener("submit",submitReport);
$("#reportDescription")?.addEventListener("input",e=>{$("#reportCharCount").textContent=(e.target.value.length).toLocaleString("fa-IR")});
$("#accountButton")?.insertAdjacentHTML("afterend",'<button id="messagesButton" class="chip message-top-button" hidden><span>پیام‌ها</span><i id="messagesUnreadBadge" class="top-unread" hidden>0</i></button>');
$("#messagesButton")?.addEventListener("click",loadConversations);
$("#pushToggle")?.addEventListener("click",togglePushNotifications);
navigator.serviceWorker?.addEventListener("message",e=>{if(e.data?.type==="marvdasht-push"){loadConversationsQuietly();if(activeConversation===e.data.conversationId)refreshChat()}});
$("#conversationList")?.addEventListener("click",e=>{const b=e.target.closest("[data-open-chat]");if(b)openChat(b.dataset.openChat,b.dataset.chatTitle,null,b.dataset.peer)});
$("#conversationSearch")?.addEventListener("input",renderConversations);
$("#messagesModal")?.addEventListener("click",e=>{const f=e.target.closest("[data-inbox-filter]");if(f){inboxFilter=f.dataset.inboxFilter;document.querySelectorAll("[data-inbox-filter]").forEach(x=>x.classList.toggle("active",x===f));renderConversations()}if(e.target.id==="retryConversations")loadConversations()});
$("#chatBack")?.addEventListener("click",()=>{clearInterval(chatTimer);activeConversation=null;$("#chatModal").classList.remove("show");$("#chatModal").setAttribute("aria-hidden","true");loadConversations()});
$("#chatModal")?.addEventListener("click",e=>{if(e.target.id==="retryChat")refreshChat()});
$("#chatForm")?.addEventListener("submit",sendChat);
$("#chatForm textarea")?.addEventListener("input",e=>{e.target.style.height="auto";e.target.style.height=Math.min(e.target.scrollHeight,120)+"px"});
$("#chatForm textarea")?.addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();$("#chatForm").requestSubmit()}});
$("#quickReplies")?.addEventListener("click",e=>{const b=e.target.closest("[data-quick-reply]");if(!b)return;const field=$("#chatForm textarea");field.value=(field.value?field.value+" ":"")+b.dataset.quickReply;field.focus();field.dispatchEvent(new Event("input",{bubbles:true}))});
$("#chatModal [data-close]")?.addEventListener("click",()=>{clearInterval(chatTimer);activeConversation=null;$("#chatModal").setAttribute("aria-hidden","true")});
$("#messagesModal [data-close]")?.addEventListener("click",()=>{clearInterval(inboxTimer);$("#messagesModal").setAttribute("aria-hidden","true")});
$("#photos")?.form?.addEventListener("submit",e=>{if(photos.length&&!session?.access_token){e.preventDefault();e.stopImmediatePropagation();alert("برای بارگذاری تصویر، ابتدا با حساب رایگان وارد شوید. ثبت آگهی بدون تصویر همچنان آزاد است.");$("#accountModal").classList.add("show")}},true);
const oldUpdateAccountUI=updateAccountUI;
updateAccountUI=function(){oldUpdateAccountUI();const b=$("#messagesButton");if(b)b.hidden=!session?.access_token;refreshPushButton();if(session?.access_token)loadConversationsQuietly();else{setUnreadBadge(0);inboxRows=[];clearInterval(inboxTimer);clearInterval(chatTimer)}};
renderCategoryFilters();savedSearchRefresh();updateAccountUI();
const pushParams=new URLSearchParams(location.search);
if(pushParams.get("openMessages")==="1"){
 setTimeout(()=>{
  if(!session?.access_token){$("#accountModal").classList.add("show");return}
  loadConversations().then(()=>{
   const id=pushParams.get("conversation"),c=inboxRows.find(x=>x.id===id);
   if(c)openChat(c.id,c.ads?.title||"گفت‌وگو",c.ad_id,c.peer||"");
  });
 },900);
}



/* Unified bottom navigation: every destination dismisses the previous overlay first. */
(function(){
 const nav=$("#bottomNav");
 if(nav)nav.addEventListener("click",e=>{
  const b=e.target.closest("[data-nav]");if(!b||!nav.contains(b))return;
  const action=b.dataset.nav;
  if(!["home","favorites","post","messages","account"].includes(action))return;
  if(!closeNavigationOverlays())return;
  nav.querySelectorAll("[data-nav]").forEach(x=>{const selected=x===b;x.classList.toggle("active",selected);if(selected)x.setAttribute("aria-current","page");else x.removeAttribute("aria-current")});
  if(action==="home"){
   favoritesOnly=false;recentOnly=false;localAdsOnly=false;active="همه";categories();
   $("#favoriteFilter")?.classList.remove("active");$("#recentFilter")?.classList.remove("active");
   const local=$("#localAdsFilter");if(local){local.classList.remove("active");local.setAttribute("aria-pressed","false")}
   render();window.scrollTo({top:0,behavior:"smooth"});
  }else if(action==="favorites"){
   favoritesOnly=true;recentOnly=false;localAdsOnly=false;active="همه";categories();
   $("#favoriteFilter")?.classList.add("active");$("#recentFilter")?.classList.remove("active");
   const local=$("#localAdsFilter");if(local){local.classList.remove("active");local.setAttribute("aria-pressed","false")}
   render();document.querySelector("#ads")?.scrollIntoView({behavior:"smooth",block:"start"});
  }else if(action==="post")openPostForm();
  else if(action==="messages")loadConversations();
  else if(action==="account"){const modal=$("#accountModal");if(modal){modal.classList.add("show");modal.setAttribute("aria-hidden","false");updateAccountUI();}}
 });
 const quick=$("#quickSearch");
 if(quick)quick.addEventListener("click",e=>{
  const b=e.target.closest("[data-q]");if(!b)return;
  $("#q").value=b.dataset.q;closeSearchSuggestions();active="همه";favoritesOnly=false;categories();render();
  document.querySelector("#ads")?.scrollIntoView({behavior:"smooth",block:"start"});
 });

/* Anonymous first-party analytics: pseudonymous visitor/session IDs, no IP, names, phone numbers or search text. */
const analyticsVisitor=(()=>{try{let v=localStorage.getItem("nm_analytics_visitor")||localStorage.getItem("nm_analytics_session");if(!v)v=crypto.randomUUID();localStorage.setItem("nm_analytics_visitor",v);return v}catch(_){return null}})();
const analyticsSession=(()=>{try{let v=sessionStorage.getItem("nm_analytics_session");if(!v){v=crypto.randomUUID();sessionStorage.setItem("nm_analytics_session",v)}return v}catch(_){return analyticsVisitor}})();
const analyticsUA=navigator.userAgent||"";
const analyticsAutomated=Boolean(navigator.webdriver)||/HeadlessChrome|Playwright|Puppeteer/i.test(analyticsUA);
const analyticsDevice=/iPad|Tablet/i.test(analyticsUA)?"tablet":/Mobi|Android/i.test(analyticsUA)?"mobile":"desktop";
const analyticsBrowser=/SamsungBrowser/i.test(analyticsUA)?"Samsung Internet":/Edg\//i.test(analyticsUA)?"Edge":/Firefox\//i.test(analyticsUA)?"Firefox":/Chrome\//i.test(analyticsUA)?"Chrome":/Safari\//i.test(analyticsUA)?"Safari":"Other";
const analyticsOS=/Android/i.test(analyticsUA)?"Android":/iPhone|iPad|iPod/i.test(analyticsUA)?"iOS":/Windows/i.test(analyticsUA)?"Windows":/Mac OS/i.test(analyticsUA)?"macOS":/Linux/i.test(analyticsUA)?"Linux":"Other";
const analyticsCampaign=(()=>{try{const keys=["utm_source","utm_medium","utm_campaign","utm_content"],params=new URLSearchParams(location.search),incoming={};keys.forEach(k=>{const v=String(params.get(k)||"").trim().replace(/[^a-zA-Z0-9._-]/g,"").slice(0,80);if(v)incoming[k]=v});const saved=sessionStorage.getItem("nm_analytics_campaign");if(!saved&&Object.keys(incoming).length)sessionStorage.setItem("nm_analytics_campaign",JSON.stringify(incoming));return JSON.parse(sessionStorage.getItem("nm_analytics_campaign")||"{}")}catch(_){return {}}})();
function trackEvent(type,adId=null,extra={}) {
 if(!analyticsSession)return;
 let referrer="";
 try{referrer=document.referrer?new URL(document.referrer).hostname:""}catch(_){}
 const body={
  p_event_type:type,p_ad_id:adId,p_session_id:analyticsSession,p_visitor_id:analyticsVisitor||analyticsSession,
  p_page_path:location.pathname,p_page_title:document.title,p_referrer_host:referrer,
  p_device_type:analyticsDevice,p_browser:analyticsBrowser,p_os:analyticsOS,
  p_viewport_width:window.innerWidth,p_viewport_height:window.innerHeight,
  p_action_label:extra.action_label||null,p_metadata:{...analyticsCampaign,...(extra.metadata||{}),...(analyticsAutomated?{automated_test:true}:{})}
 };
 fetch(SB_URL+"/rest/v1/rpc/track_analytics_event_v2",{
  method:"POST",headers:{apikey:SB_KEY,Authorization:"Bearer "+SB_KEY,"Content-Type":"application/json"},
  body:JSON.stringify(body),keepalive:true
 }).catch(()=>{});
}
window.__trackAnalyticsEvent=trackEvent;
trackEvent("page_view",null,{action_label:"بارگذاری صفحه"});
setInterval(()=>trackEvent("heartbeat",null,{action_label:"حضور در سایت"}),60000);
const seenAdImpressions=new Set(),impressionTimers=new WeakMap();
const adsRoot=document.querySelector("#ads");
if(adsRoot&&"IntersectionObserver" in window){
 const impressionObserver=new IntersectionObserver(entries=>{
  entries.forEach(entry=>{
   const card=entry.target,id=card.dataset.id;
   if(!id||seenAdImpressions.has(id)){impressionObserver.unobserve(card);return;}
   if(entry.isIntersecting&&entry.intersectionRatio>=0.5){
    if(!impressionTimers.has(card))impressionTimers.set(card,setTimeout(()=>{
     impressionTimers.delete(card);
     if(!card.isConnected||seenAdImpressions.has(id))return;
     seenAdImpressions.add(id);
     trackEvent("ad_impression",id,{action_label:"نمایش کارت آگهی"});
     impressionObserver.unobserve(card);
    },1000));
   }else{
    const timer=impressionTimers.get(card);
    if(timer){clearTimeout(timer);impressionTimers.delete(card);}
   }
  });
 },{threshold:[0,0.5]});
 const observeAdCards=()=>adsRoot.querySelectorAll(".ad[data-id]").forEach(card=>{
  if(card.dataset.analyticsObserved==="1")return;
  card.dataset.analyticsObserved="1";impressionObserver.observe(card);
 });
 observeAdCards();
 new MutationObserver(observeAdCards).observe(adsRoot,{childList:true,subtree:true});
}
document.addEventListener("click",e=>{
 const target=e.target instanceof Element?e.target:e.target?.parentElement;
 if(!target)return;
 const tel=target.closest('a[href^="tel:"]'),wa=target.closest('a[href*="wa.me/"]');
 if(tel||wa){
  const id=target.closest(".ad")?.dataset?.id||window.__analyticsCurrentAdId||null;
  if(id)trackEvent(tel?"contact_click":"whatsapp_click",id,{action_label:tel?"کلیک روی تماس":"کلیک روی واتساپ"});
  return;
 }
 const cat=target.closest("[data-cat]");
 if(cat){trackEvent("category_click",null,{action_label:"انتخاب دسته",metadata:{category:String(cat.dataset.cat||"").slice(0,60)}});return;}
 if(target.closest("#nativeAdGrowthCta")){trackEvent("native_post_cta_click",null,{action_label:"کلیک روی ثبت آگهی از بنر صفحه اصلی",metadata:{entry_point:"home_growth_banner"}});return;}
 if(target.closest("#shareSiteNative")){trackEvent("site_share_click",null,{action_label:"اشتراک‌گذاری سایت از دکمه گوشی"});return;}
 const siteShareLink=target.closest(".seo-share-actions a");
 if(siteShareLink){const href=siteShareLink.getAttribute("href")||"";const channel=href.includes("t.me/")?"telegram":href.includes("wa.me/")?"whatsapp":"other";trackEvent("site_share_click",null,{action_label:"اشتراک‌گذاری سایت",metadata:{channel}});return;}
 if(target.closest("#new")){trackEvent("post_form_open",null,{action_label:"باز کردن ثبت آگهی"});return;}
 if(target.closest("#accountButton,#myAdsButton")){trackEvent("account_open",null,{action_label:"باز کردن حساب کاربری"});return;}
 if(target.closest("#search")){trackEvent("search",null,{action_label:"اجرای جست‌وجو"});return;}
 if(target.closest("#shareAd")){trackEvent("share_click",window.__analyticsCurrentAdId||null,{action_label:"اشتراک‌گذاری آگهی"});return;}
 if(target.closest("#reportAd")){trackEvent("report_open",window.__analyticsCurrentAdId||null,{action_label:"باز کردن گزارش آگهی"});return;}
 if(target.closest("#startChat")){trackEvent("chat_open",window.__analyticsCurrentAdId||null,{action_label:"شروع گفت‌وگو"});return;}
 const sort=target.closest("[data-sort]");
 if(sort){trackEvent("sort_change",null,{action_label:"تغییر مرتب‌سازی"});return;}
 const compare=target.closest("[data-compare]");
 if(compare){trackEvent("compare_add",null,{action_label:"مقایسه آگهی"});return;}
 const accountAction=target.closest("[data-account-action]");
 if(accountAction){trackEvent("account_action",null,{action_label:"اقدام در حساب کاربری",metadata:{action:String(accountAction.dataset.accountAction||"").slice(0,40)}});return;}
 if(target.closest("nav a,nav button,.bottom-nav a,.bottom-nav button,[data-nav]")){trackEvent("nav_click",null,{action_label:"کلیک ناوبری"});return;}
 const clickable=target.closest('button,a,input,select,[role="button"],[data-click-track]');
 if(clickable){let linkHost="";if(clickable.tagName==="A"){try{const u=new URL(clickable.href,location.href);if(u.origin!==location.origin)linkHost=u.hostname}catch(_){}}trackEvent("ui_click",target.closest(".ad")?.dataset?.id||window.__analyticsCurrentAdId||null,{action_label:"کلیک رابط کاربری",metadata:{element:clickable.tagName.toLowerCase(),element_id:String(clickable.id||"").slice(0,60),role:String(clickable.getAttribute("role")||"").slice(0,30),link_host:linkHost}});}
});
["#minPrice","#maxPrice","#areaFilter"].forEach(sel=>{
 const el=document.querySelector(sel);
 el?.addEventListener("change",()=>trackEvent("filter_change",null,{action_label:"تغییر فیلتر",metadata:{filter:sel.slice(1)}}));
});
const analyticsSearch=document.querySelector("#q");
if(analyticsSearch)analyticsSearch.addEventListener("keydown",e=>{
 if(e.key==="Enter"&&analyticsSearch.value.trim())trackEvent("search",null,{action_label:"جست‌وجو با کلید Enter"});
});


})();

/* Private native-app admin shortcut: seven quick taps on the brand. */
(function(){
 const brand=document.querySelector(".brand");
 if(!brand||!window.AndroidBridge)return;
 let taps=0,timer=null;
 brand.addEventListener("click",()=>{
  taps++;
  clearTimeout(timer);
  if(taps>=7){taps=0;window.location.href="./admin.html";return}
  timer=setTimeout(()=>{taps=0},3200);
 });
})();


/* Lock the document behind open dialogs and contain real touch gestures on mobile. */
(function(){
 const body=document.body,root=document.documentElement;
 if(!body||body.dataset.modalScrollLockInit==="1")return;
 body.dataset.modalScrollLockInit="1";
 let locked=false,scrollY=0,previousStyles=null,lastTouchY=null;
 const hasOpenModal=()=>Boolean(document.querySelector(".modal.show"));
 function syncModalScrollLock(){
  const shouldLock=hasOpenModal();
  if(shouldLock&&!locked){
   locked=true;scrollY=window.scrollY||window.pageYOffset||0;
   previousStyles={position:body.style.position,top:body.style.top,left:body.style.left,right:body.style.right,width:body.style.width,rootOverflow:root.style.overflow};
   root.style.overflow="hidden";
   body.style.position="fixed";body.style.top="-"+scrollY+"px";body.style.left="0";body.style.right="0";body.style.width="100%";
   root.classList.add("modal-scroll-locked");body.classList.add("modal-scroll-locked");
  }else if(!shouldLock&&locked){
   locked=false;const styles=previousStyles||{};
   body.style.position=styles.position||"";body.style.top=styles.top||"";body.style.left=styles.left||"";body.style.right=styles.right||"";body.style.width=styles.width||"";
   root.style.overflow=styles.rootOverflow||"";
   root.classList.remove("modal-scroll-locked");body.classList.remove("modal-scroll-locked");
   previousStyles=null;lastTouchY=null;window.scrollTo(0,scrollY);
  }
 }
 document.addEventListener("touchstart",event=>{if(hasOpenModal()&&event.touches?.length)lastTouchY=event.touches[0].clientY;},{capture:true,passive:true});
 document.addEventListener("touchmove",event=>{
  if(!hasOpenModal()||!event.cancelable||!event.touches?.length)return;
  const sheet=event.target instanceof Element?event.target.closest(".modal.show .sheet"):null;
  const currentY=event.touches[0].clientY,deltaY=lastTouchY===null?0:currentY-lastTouchY;lastTouchY=currentY;
  if(!sheet){event.preventDefault();return;}
  const canScroll=sheet.scrollHeight>sheet.clientHeight+1;
  const atTop=sheet.scrollTop<=0,atBottom=sheet.scrollTop+sheet.clientHeight>=sheet.scrollHeight-1;
  if(!canScroll||(deltaY>0&&atTop)||(deltaY<0&&atBottom))event.preventDefault();
 },{capture:true,passive:false});
 document.addEventListener("touchend",()=>{lastTouchY=null;},{capture:true,passive:true});
 document.addEventListener("wheel",event=>{
  if(!hasOpenModal()||!event.cancelable)return;
  const sheet=event.target instanceof Element?event.target.closest(".modal.show .sheet"):null;
  if(!sheet){event.preventDefault();return;}
  const atTop=sheet.scrollTop<=0,atBottom=sheet.scrollTop+sheet.clientHeight>=sheet.scrollHeight-1;
  if((event.deltaY<0&&atTop)||(event.deltaY>0&&atBottom))event.preventDefault();
 },{capture:true,passive:false});
 const observer=new MutationObserver(syncModalScrollLock);
 observer.observe(body,{subtree:true,childList:true,attributes:true,attributeFilter:["class"]});
 syncModalScrollLock();
})();
