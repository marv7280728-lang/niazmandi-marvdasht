const SUPABASE_URL="https://mtelrdfxpwokijvbijot.supabase.co",KEY="sb_publishable_tA3ifS2Y60Fjtv7ELWaGLg_R_0hwvW4",$=s=>document.querySelector(s),esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let token=null,ads=[],status="pending",busy=false,timer,syncStatusTimer,overviewKpiTimer,hasExtendedSchema=false,editingAdSource="native";const selectedAds=new Set();const ADMIN_AD_PAGE_SIZE=500;let renderLimit=100;

/* Shared Persian text helpers used by moderation cards and edit views. */
function formatAdText(value){return window.PersianMarketplaceText?window.PersianMarketplaceText.formatAdText(value):String(value??"").trim()}
function formattedAdHTML(value){return esc(formatAdText(value)).replace(/\n/g,"<br>")}
function displayPrice(value){return window.PersianMarketplaceText?window.PersianMarketplaceText.displayPrice(value):(String(value??"").trim()||"توافقی")}

const hdr=()=>({apikey:KEY,Authorization:"Bearer "+token,"Content-Type":"application/json"});
async function api(path,opt={}){const r=await fetch(SUPABASE_URL+path,{...opt,headers:{...hdr(),...(opt.headers||{})}}),t=await r.text();if(!r.ok)throw Error("HTTP "+r.status+" · "+t.slice(0,450));return t?JSON.parse(t):null}
function claims(t){try{return JSON.parse(decodeURIComponent(escape(atob(t.split(".")[1].replace(/-/g,"+").replace(/_/g,"/")))))}catch{return null}}
function toast(s){const e=$("#toast");e.textContent=s;e.classList.add("show");clearTimeout(timer);timer=setTimeout(()=>e.classList.remove("show"),2500)}
function err(s){$("#error").textContent=s;$("#error").classList.remove("hidden")}
function date(s){try{return new Intl.DateTimeFormat("fa-IR",{dateStyle:"medium",timeStyle:"short"}).format(new Date(s))}catch{return ""}}
const PRIVATE_IMAGE_PLACEHOLDER="data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=";
const privateImageCache=new Map(),privateImageRequests=new Map();
function imageURL(){return PRIVATE_IMAGE_PLACEHOLDER}
async function resolvePrivateImage(path){
 const cached=privateImageCache.get(path);if(cached&&cached.expires>Date.now()+30000)return cached.url;
 if(privateImageRequests.has(path))return privateImageRequests.get(path);
 const task=(async()=>{
  const response=await fetch(SUPABASE_URL+"/functions/v1/ad-image-access",{method:"POST",headers:{apikey:KEY,"Authorization":"Bearer "+(token||KEY),"Content-Type":"application/json"},body:JSON.stringify({path})});
  if(!response.ok)throw Error("image access denied");
  const data=await response.json();if(typeof data.signedUrl!=="string")throw Error("signed image URL missing");
  privateImageCache.set(path,{url:data.signedUrl,expires:Date.now()+Math.max(60,Number(data.expiresIn)||3600)*1000});
  return data.signedUrl;
 })().finally(()=>privateImageRequests.delete(path));
 privateImageRequests.set(path,task);return task;
}
function hydratePrivateImages(root=document){
 const nodes=[];if(root instanceof HTMLImageElement&&root.hasAttribute("data-private-image"))nodes.push(root);
 if(root.querySelectorAll)nodes.push(...root.querySelectorAll("img[data-private-image]"));
 for(const img of nodes){
  const path=img.getAttribute("data-private-image");if(!path||img.dataset.privateImageLoading==="1")continue;
  const cached=privateImageCache.get(path);
  if(cached&&cached.expires>Date.now()+30000){img.src=cached.url;continue}
  img.dataset.privateImageLoading="1";
  resolvePrivateImage(path).then(url=>{
   document.querySelectorAll("img[data-private-image]").forEach(node=>{if(node.getAttribute("data-private-image")===path)node.src=url});
  }).catch(()=>{}).finally(()=>{
   document.querySelectorAll("img[data-private-image]").forEach(node=>{if(node.getAttribute("data-private-image")===path)delete node.dataset.privateImageLoading});
  });
 }
}
if(document.body){
 const privateImageObserver=new MutationObserver(records=>records.forEach(record=>record.addedNodes.forEach(node=>{if(node.nodeType===1)hydratePrivateImages(node)})));
 privateImageObserver.observe(document.body,{childList:true,subtree:true});hydratePrivateImages(document.body);
}
function stats(){$("#nPending").textContent=ads.filter(a=>a.status==="pending").length;$("#nApproved").textContent=ads.filter(a=>a.status==="approved").length;$("#nRejected").textContent=ads.filter(a=>a.status==="rejected").length;$("#nTotal").textContent=ads.length}

async function loadOverviewKpis(){
 const ids=["ccTotal","ccPending","ccApproved","ccRejected","ccNewAds","ccNewUsers","ccPageViews","ccAdViews"];
 if(!token||!document.getElementById("ccTotal"))return;
 const errorBox=document.getElementById("ccError");
 if(errorBox)errorBox.textContent="در حال دریافت آمار نمای کلی…";
 const to=new Date(),from=new Date(to);from.setDate(from.getDate()-29);
 async function counted(path){
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);
  try{
   const r=await fetch(SUPABASE_URL+path,{method:"HEAD",signal:controller.signal,headers:{...hdr(),Prefer:"count=exact",Range:"0-0"}});
   if(!r.ok)throw Error("HTTP "+r.status);
   const cr=r.headers.get("content-range")||"",m=cr.match(/\/(\d+)$/);
   if(!m)throw Error("پاسخ شمارش نامعتبر است: "+(cr||"Content-Range موجود نیست"));
   return Number(m[1]);
  }finally{clearTimeout(timer)}
 }
 const countJobs=[
  ["ccTotal","/rest/v1/ads?select=id"],
  ["ccPending","/rest/v1/ads?select=id&status=eq.pending"],
  ["ccApproved","/rest/v1/ads?select=id&status=eq.approved"],
  ["ccRejected","/rest/v1/ads?select=id&status=eq.rejected"],
  ["ccNewAds","/rest/v1/ads?select=id&created_at=gte."+encodeURIComponent(from.toISOString())]
 ];
 const errors=[];
 const tasks=countJobs.map(([id,path])=>counted(path).then(n=>{const el=document.getElementById(id);if(el)el.textContent=n.toLocaleString("fa-IR")}).catch(e=>{const el=document.getElementById(id);if(el)el.textContent="خطا";errors.push(id+": "+e.message)}));
 const analyticsController=new AbortController(),analyticsTimer=setTimeout(()=>analyticsController.abort(),12000);
 tasks.push(fetch(SUPABASE_URL+"/rest/v1/rpc/admin_analytics",{method:"POST",signal:analyticsController.signal,headers:hdr(),body:JSON.stringify({p_from:from.toISOString(),p_to:to.toISOString(),p_bucket:"day"})}).then(async r=>{if(!r.ok)throw Error("HTTP "+r.status+" · "+(await r.text()).slice(0,250));return r.json()}).then(d=>{
  const t=d?.totals||{};
  for(const [id,key] of [["ccNewUsers","registered_users"],["ccPageViews","page_views"],["ccAdViews","ad_views"]]){
   const el=document.getElementById(id);if(el)el.textContent=Number(t[key]||0).toLocaleString("fa-IR");
  }
 }).catch(e=>{
  for(const id of ["ccNewUsers","ccPageViews","ccAdViews"]){const el=document.getElementById(id);if(el)el.textContent="خطا"}
  errors.push("admin_analytics: "+(e.name==="AbortError"?"مهلت پاسخ ۱۲ ثانیه‌ای تمام شد":e.message));
 }).finally(()=>clearTimeout(analyticsTimer)));
 await Promise.allSettled(tasks);
 if(errorBox)errorBox.textContent=errors.length?"خطا در دریافت بعضی شاخص‌ها: "+errors.join(" | "):"آمار نمای کلی با موفقیت بروزرسانی شد.";
}
function render(){
 const q=$("#q").value.trim().toLowerCase(),rows=ads.filter(a=>(status==="all"||a.status===status)&&[a.title,a.category,a.area,a.seller,a.phone,a.description,JSON.stringify(a.details||{})].join(" ").toLowerCase().includes(q));
 $("#summary").textContent=Math.min(rows.length,renderLimit).toLocaleString("fa-IR")+" از "+rows.length.toLocaleString("fa-IR")+" آگهی";
 const pendingRows=rows.filter(a=>a.status==="pending");
 $("#bulkToolbar").classList.toggle("hidden",status!=="pending"&&status!=="all");
 $("#bulkHint").textContent=status==="all"?"انتخاب گروهی فقط روی آگهی‌های در انتظار بررسی اعمال می‌شود.":"فقط آگهی‌های در انتظار بررسی قابل انتخاب هستند.";
 $("#selectAllPending").checked=pendingRows.length>0&&pendingRows.every(a=>selectedAds.has(a.id));
 $("#selectAllPending").indeterminate=pendingRows.some(a=>selectedAds.has(a.id))&&!$("#selectAllPending").checked;
 $("#selectedCount").textContent=selectedAds.size.toLocaleString("fa-IR")+" انتخاب‌شده";
 $("#approveSelected").disabled=selectedAds.size===0;
 if(!rows.length){$("#cards").innerHTML='<div class="empty">در این بخش آگهی‌ای برای نمایش وجود ندارد.</div>';return}
 const labels={pending:"در انتظار بررسی",approved:"منتشرشده",rejected:"ردشده",sold:"فروخته‌شده"};
 $("#cards").innerHTML=rows.slice(0,renderLimit).map(a=>'<article class="card" data-id="'+esc(a.id)+'"><div class="ctop"><div class="card-title-wrap">'+(a.status==="pending"?'<label class="ad-select"><input type="checkbox" data-select-ad="'+esc(a.id)+'" '+(selectedAds.has(a.id)?"checked":"")+'><span>انتخاب</span></label>':"")+'<h3>'+formattedAdHTML(a.title)+'</h3></div><span class="pill '+esc(a.status)+'">'+labels[a.status]+'</span></div><div class="category">'+esc(a.icon||"📦")+' · '+esc(a.category)+(a.source==="divar"?' · <b>منبع: دیوار</b>':"")+'</div><div class="price">'+esc(displayPrice(a.price))+'</div><p class="desc">'+formattedAdHTML(a.description||"بدون توضیحات")+'</p>'+(a.details&&Object.keys(a.details).length?'<div class="desc"><b>مشخصات:</b> '+Object.entries(a.details).map(([k,v])=>esc(k)+': '+esc(v)).join(' · ')+'</div>':'')+(Array.isArray(a.image_paths)&&a.image_paths.length?'<div class="adminphotos">'+a.image_paths.slice(0,5).map(p=>'<img loading="lazy" src="'+PRIVATE_IMAGE_PLACEHOLDER+'" data-private-image="'+esc(p)+'" alt="تصویر آگهی">').join('')+'</div>':'')+'<div class="meta"><div>آگهی‌دهنده<b>'+esc(a.seller)+'</b></div><div>موبایل<b dir="ltr">'+(a.phone?esc(a.phone):"ثبت نشده")+'</b></div><div>محدوده<b>'+esc(a.area||"مرودشت")+'</b></div><div>ثبت<b>'+esc(date(a.created_at))+'</b></div></div><div class="actions">'+'<button class="btn ghost" data-act="edit">ویرایش</button>'+(a.status!=="approved"?'<button class="btn green" data-act="approve">تأیید و انتشار</button>':'<button class="btn amber" data-act="pending">بازگردانی</button>')+(a.status!=="rejected"?'<button class="btn red" data-act="reject">رد</button>':'<button class="btn amber" data-act="pending">بازگردانی</button>')+'<button class="btn ghost" data-act="delete">حذف</button></div></article>').join("")+(rows.length>renderLimit?'<div style="display:flex;justify-content:center;padding:18px"><button id="loadMoreAds" class="btn ghost" type="button">نمایش آگهی‌های بیشتر · '+Math.min(100,rows.length-renderLimit).toLocaleString("fa-IR")+'</button></div>':"");
}
async function fetchAllAdminAds(includeExtended=true){
 const fields=includeExtended?"id,title,category,price,area,description,seller,phone,icon,status,created_at,details,image_paths,source,external_id,source_url,contact_consent,contact_consent_at,contact_consent_source":"id,title,category,price,area,description,seller,phone,icon,status,created_at,source,external_id,source_url,contact_consent,contact_consent_at,contact_consent_source";
 const all=[];
 for(let offset=0;offset<25000;offset+=ADMIN_AD_PAGE_SIZE){
  const page=await api("/rest/v1/ads?select="+fields+"&order=created_at.desc,id.desc&limit="+ADMIN_AD_PAGE_SIZE+"&offset="+offset);
  if(!Array.isArray(page))throw Error("پاسخ فهرست آگهی‌ها معتبر نیست.");
  all.push(...page);
  if(page.length<ADMIN_AD_PAGE_SIZE)return all;
 }
 throw Error("تعداد آگهی‌ها از سقف ایمن بارگذاری پنل بیشتر است.");
}
async function load(){
 if(busy)return;
 busy=true;renderLimit=100;$("#cards").style.opacity=".55";$("#error").classList.add("hidden");
 try{
  try{ads=await fetchAllAdminAds(true);hasExtendedSchema=true}
  catch(x){if(!/details|image_paths|42703|PGRST/i.test(x.message))throw x;ads=await fetchAllAdminAds(false);hasExtendedSchema=false}
  const pendingIds=new Set(ads.filter(a=>a.status==="pending").map(a=>a.id));
  selectedAds.forEach(id=>{if(!pendingIds.has(id))selectedAds.delete(id)});
  stats();render();
 }catch(e){err("دریافت آگهی‌ها ناموفق بود: "+e.message);$("#cards").innerHTML='<div class="empty">دریافت کامل فهرست انجام نشد؛ مجوزهای مدیریتی یا اتصال را بررسی کنید.</div>'}
 finally{busy=false;$("#cards").style.opacity="1"}
}
async function loadDivarSyncStatus(){
 if(document.hidden)return;
 const box=$("#divarScheduleStatus");
 if(!box||!token)return;
 try{
  const r=await fetch(SUPABASE_URL+"/functions/v1/divar-marvdasht-sync",{method:"POST",headers:hdr(),body:JSON.stringify({action:"status"})});
  const raw=await r.text();let d={};try{d=raw?JSON.parse(raw):{}}catch{d={error:raw.slice(0,200)}}
  if(!r.ok)throw Error(d.error||"HTTP "+r.status);
  if(!d.found){box.textContent="زمان‌بندی ساعتی آماده است؛ هنوز سابقه‌ای برای نمایش وجود ندارد.";return;}
  const when=new Intl.DateTimeFormat("fa-IR",{dateStyle:"medium",timeStyle:"short"}).format(new Date(d.started_at));
  const cleanupNote=d.cleanup_skipped_reason?" · پاک‌سازی متوقف شد: "+d.cleanup_skipped_reason:"";
  const label=d.status==="completed"?(d.cleanup_skipped_reason?"همگام‌سازی کامل؛ پاک‌سازی ایمن متوقف شد":"آخرین اجرا موفق"):d.status==="failed"?"آخرین اجرا ناموفق":"آخرین اجرا ناتمام";
  box.textContent="برنامه: هر ساعت · "+label+" · شروع: "+when+" · دسته‌های کامل: "+d.completed_categories+"/۹ · آگهی‌های بررسی‌شده: "+Number(d.scanned||0).toLocaleString("fa-IR")+cleanupNote;
 }catch(e){box.textContent="وضعیت همگام‌سازی در دسترس نیست: "+e.message}
}
window.loadDivarSyncStatus=loadDivarSyncStatus;


const fmtN=n=>Number(n||0).toLocaleString("fa-IR");
const analyticsExactDate=s=>s?new Intl.DateTimeFormat("fa-IR",{calendar:"persian",numberingSystem:"arabext",dateStyle:"medium",timeStyle:"medium",timeZone:"Asia/Tehran",hourCycle:"h23"}).format(new Date(s)):"ثبت نشده";
const faDate=s=>{try{return new Intl.DateTimeFormat("fa-IR",{month:"short",day:"numeric",hour:$("#analyticsRange").value==="today"?"2-digit":undefined}).format(new Date(s))}catch{return ""}};
function drawAnalyticsTrend(rows){const el=$("#analyticsTrend");if(!rows?.length){el.textContent="هنوز رویدادی در این بازه ثبت نشده است.";return}const W=720,H=220,L=38,R=12,T=16,B=32,vals=rows.flatMap(x=>[+x.page_views,+x.ad_impressions,+x.ad_views,+x.contact_clicks]),max=Math.max(1,...vals),x=i=>L+(W-L-R)*(rows.length===1?.5:i/(rows.length-1)),y=v=>T+(H-T-B)*(1-v/max),path=k=>rows.map((r,i)=>(i?"L":"M")+x(i).toFixed(1)+" "+y(+r[k]).toFixed(1)).join(" "),grid=[0,.25,.5,.75,1].map(v=>{const yy=y(max*v);return '<line x1="'+L+'" y1="'+yy+'" x2="'+(W-R)+'" y2="'+yy+'" stroke="#e9f0ec"/><text x="'+(L-7)+'" y="'+(yy+4)+'" text-anchor="end" fill="#91a198" font-size="10">'+fmtN(Math.round(max*v))+'</text>'}).join(""),labels=rows.map((r,i)=>i===0||i===rows.length-1||i%Math.ceil(rows.length/5)===0?'<text x="'+x(i)+'" y="'+(H-8)+'" text-anchor="middle" fill="#829087" font-size="10">'+faDate(r.bucket)+'</text>':"").join("");el.innerHTML='<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="نمودار آمار">'+grid+'<path d="'+path("page_views")+'" fill="none" stroke="#7186f5" stroke-width="3"/><path d="'+path("ad_impressions")+'" fill="none" stroke="#9b6eea" stroke-width="3"/><path d="'+path("ad_views")+'" fill="none" stroke="#14a879" stroke-width="3"/><path d="'+path("contact_clicks")+'" fill="none" stroke="#f0a33b" stroke-width="3"/>'+labels+'</svg>'}
let analyticsBusy=false;async function loadAnalytics(){if(document.hidden||analyticsBusy)return;analyticsBusy=true;const range=$("#analyticsRange").value,to=new Date(),from=new Date(to);if(range==="today")from.setHours(0,0,0,0);else from.setDate(from.getDate()-(range==="30d"?29:range==="90d"?89:6));try{const d=await api("/rest/v1/rpc/admin_analytics",{method:"POST",body:JSON.stringify({p_from:from.toISOString(),p_to:to.toISOString(),p_bucket:range==="today"?"hour":"day"})}),t=d.totals||{};for(const [id,key] of [["anPageViews","page_views"],["anAdImpressions","ad_impressions"],["anAdViews","ad_views"],["anVisitors","unique_visitors"],["anActive","active_now"],["anContacts","contact_clicks"],["anWhatsapp","whatsapp_clicks"],["anSearches","searches"],["anFavorites","favorites"],["anRegistered","registered_users"]])$("#"+id).textContent=fmtN(t[key]);drawAnalyticsTrend(d.series||[]);const top=d.top_ads||[];let topTimes={};if(top.length){try{const timed=await api("/rest/v1/rpc/admin_analytics_top_ad_times",{method:"POST",body:JSON.stringify({p_from:from.toISOString(),p_to:to.toISOString(),p_ad_ids:top.map(a=>a.id)})});topTimes=Object.fromEntries((timed||[]).map(x=>[x.ad_id,x]));}catch(e){console.warn("دریافت زمان دقیق آگهی‌های پربازدید ناموفق بود:",e)}}$("#analyticsTopAds").innerHTML=top.length?top.map((a,i)=>{const tm=topTimes[a.id]||{};return '<div class="analytics-topad"><span class="top-rank">'+(i+1).toLocaleString("fa-IR")+'</span><div><b>'+esc(a.title)+'</b><small>'+esc(a.category)+'</small><em>آخرین نمایش: '+esc(analyticsExactDate(tm.last_impression_at))+'</em><em>آخرین بازشدن: '+esc(analyticsExactDate(tm.last_view_at))+'</em></div><strong>'+fmtN(a.impressions)+' <small>نمایش</small><em>'+fmtN(a.views)+' بازکردن · '+fmtN(a.contacts)+' تماس</em></strong></div>'}).join(""):'<div class="analytics-empty">در این بازه بازدیدی ثبت نشده است.</div>';const cats=d.categories||[],sum=cats.reduce((n,x)=>n+(+x.views||0),0);$("#analyticsCategories").innerHTML=cats.length?cats.map(c=>'<div class="analytics-cat"><div><span>'+esc(c.category)+'</span><b>'+fmtN(c.views)+'</b></div><i><span style="width:'+Math.max(2,Math.round((+c.views/Math.max(1,sum))*100))+'%"></span></i></div>').join(""):'<div class="analytics-empty">داده‌ای موجود نیست.</div>';$("#analyticsUpdated").textContent="آخرین بروزرسانی: "+date(new Date().toISOString());$("#analyticsPeriod").textContent=({today:"امروز","7d":"۷ روز اخیر","30d":"۳۰ روز اخیر","90d":"۹۰ روز اخیر"})[range]}catch(e){$("#analyticsTrend").textContent="خطا در دریافت آمار: "+e.message;$("#analyticsUpdated").textContent="خطا در دریافت آمار"}finally{analyticsBusy=false}}
let analyticsTimer=null;
function startAnalytics(){
 clearInterval(analyticsTimer);analyticsTimer=null;
 if(document.hidden||!token)return;
 void loadAnalytics();
 analyticsTimer=setInterval(loadAnalytics,120000);
}
function startSyncStatusPolling(){
 clearInterval(syncStatusTimer);syncStatusTimer=null;
 if(document.hidden||!token)return;
 syncStatusTimer=setInterval(loadDivarSyncStatus,300000);
}
function stopAdminBackgroundPolling(){
 clearInterval(analyticsTimer);analyticsTimer=null;
 clearInterval(syncStatusTimer);syncStatusTimer=null;
}
$("#analyticsRefresh")?.addEventListener("click",loadAnalytics);
$("#analyticsRange")?.addEventListener("change",loadAnalytics);
document.addEventListener("visibilitychange",()=>{
 if(document.hidden){stopAdminBackgroundPolling();return;}
 if(token){startAnalytics();startSyncStatusPolling();void loadDivarSyncStatus();}
});

async function activateAdminDashboard(d){
 token=d.access_token;
 if(d.auditEvent)void window.__adminLogSecurityEvent?.(d.auditEvent,{authMethod:d.authMethod});
 $("#login").classList.add("hidden");
 $("#dashboard").classList.remove("hidden");
 $("#logout").classList.remove("hidden");
 $("#identity").textContent=d.user?.email||"";
 window.dispatchEvent(new Event("admin:ready"));
 await load();
 await loadDivarSyncStatus();
 startAnalytics();
 startSyncStatusPolling();
}
window.__adminAcceptPasskeySession=async session=>{
 if(!session?.access_token||claims(session.access_token)?.app_metadata?.role!=="admin")throw Error("این Passkey به حساب دارای نقش مدیر تعلق ندارد.");
 await activateAdminDashboard({access_token:session.access_token,user:session.user,auditEvent:"login_success",authMethod:"passkey"});
};
window.addEventListener("admin:session-restored",async event=>{
 const session=event.detail?.session;
 if(!session?.access_token||claims(session.access_token)?.app_metadata?.role!=="admin")return;
 try{await activateAdminDashboard({access_token:session.access_token,user:session.user,auditEvent:"session_restored"})}
 catch(error){console.error("Admin session restoration failed:",error);token=null}
});
window.addEventListener("admin:token-refreshed",event=>{const session=event.detail?.session;if(session?.access_token&&claims(session.access_token)?.app_metadata?.role==="admin")token=session.access_token});
$("#loginForm").onsubmit=async e=>{
 e.preventDefault();
 const b=$("#loginBtn");
 b.disabled=true;b.textContent="در حال ورود…";
 $("#loginError").classList.add("hidden");
 try{
  const r=await fetch(SUPABASE_URL+"/auth/v1/token?grant_type=password",{method:"POST",headers:{apikey:KEY,"Content-Type":"application/json"},body:JSON.stringify({email:$("#email").value.trim(),password:$("#password").value})});
  const d=await r.json();
  if(!r.ok)throw Error(d.msg||d.message||d.error_description||"ورود ناموفق بود");
  if(claims(d.access_token)?.app_metadata?.role!=="admin"){
   await fetch(SUPABASE_URL+"/auth/v1/logout",{method:"POST",headers:{apikey:KEY,Authorization:"Bearer "+d.access_token}});
   throw Error("این حساب نقش مدیر ندارد. راه‌اندازی SQL مدیر را انجام دهید.");
  }
  if (typeof window.__adminPersistPasswordSession !== "function") throw Error("ماژول نشست امن هنوز آماده نیست؛ صفحه را تازه‌سازی کنید.");
  const persistedSession = await window.__adminPersistPasswordSession({access_token:d.access_token,refresh_token:d.refresh_token});
  await activateAdminDashboard({access_token:persistedSession.access_token,user:persistedSession.user,auditEvent:"login_success",authMethod:"password"});
 }catch(x){$("#loginError").textContent=x.message;$("#loginError").classList.remove("hidden")}
 finally{b.disabled=false;b.textContent="ورود"}
};
window.__adminLogoutReason=window.__adminLogoutReason||"manual";$("#logout").onclick=async()=>{const auditReason=window.__adminLogoutReason||"manual";window.__adminLogoutReason=null;if(token)await window.__adminLogSecurityEvent?.("logout",{reason:auditReason});if(token)await fetch(SUPABASE_URL+"/auth/v1/logout",{method:"POST",headers:hdr()}).catch(()=>{});token=null;ads=[];stopAdminBackgroundPolling();clearInterval(overviewKpiTimer);window.dispatchEvent(new Event("admin:logout"));$("#dashboard").classList.add("hidden");$("#login").classList.remove("hidden");$("#logout").classList.add("hidden")};
$("#refresh").onclick=()=>{load();loadDivarSyncStatus()};$("#q").oninput=()=>{renderLimit=100;render()};$("#tabs").onclick=e=>{const b=e.target.closest("[data-status]");if(!b)return;status=b.dataset.status;renderLimit=100;document.querySelectorAll(".tab").forEach(x=>x.classList.toggle("active",x===b));render()};
$("#cards").onclick=e=>{const more=e.target.closest("#loadMoreAds");if(more){renderLimit+=100;render();return}const b=e.target.closest("[data-act]");if(!b)return;const a=ads.find(x=>x.id===b.closest("[data-id]").dataset.id),act=b.dataset.act;if(act==="edit"){const f=$("#editForm");editingAdSource=a.source||"native";["id","title","category","price","area","description","seller","phone"].forEach(k=>f.elements[k].value=a[k]??"");if(f.elements.details_json)f.elements.details_json.value=JSON.stringify(a.details||{},null,2);const consent=$("#divarConsentField");if(consent){consent.classList.toggle("hidden",editingAdSource!=="divar");f.elements.contact_consent.checked=a.contact_consent===true;}$("#editModal").classList.add("show");return}if(act==="delete"&&!confirm("این آگهی برای همیشه حذف شود؟"))return;if(act!=="delete"&&!confirm("از انجام این عملیات مطمئن هستید؟"))return;const patch=act==="approve"?{status:"approved"}:act==="reject"?{status:"rejected"}:act==="pending"?{status:"pending"}:null;busy=true;const call=act==="delete"?api("/rest/v1/ads?id=eq."+encodeURIComponent(a.id),{method:"DELETE",headers:{"Prefer":"return=representation"}}).then(rows=>{if(!Array.isArray(rows)||!rows.some(row=>String(row.id)===String(a.id)))throw Error("آگهی حذف نشد؛ ممکن است قبلاً حذف شده یا دسترسی تغییر کرده باشد.");return rows;}):api("/rest/v1/ads?id=eq."+encodeURIComponent(a.id),{method:"PATCH",headers:{"Prefer":"return=representation"},body:JSON.stringify(patch)}).then(rows=>{if(!Array.isArray(rows)||!rows.some(row=>String(row.id)===String(a.id)&&row.status===patch.status))throw Error("هیچ تغییری در وضعیت آگهی ثبت نشد؛ فهرست را تازه‌سازی و دوباره بررسی کنید.");return rows;});call.then(()=>{toast(act==="approve"?"آگهی منتشر شد.":act==="delete"?"آگهی حذف شد.":"وضعیت آگهی تغییر کرد.");busy=false;return load()}).catch(x=>{busy=false;return load().finally(()=>err("عملیات ناموفق بود: "+x.message))})};

async function approveIds(ids,label){
 const unique=[...new Set(ids)].filter(Boolean);
 if(!unique.length){toast("آگهی در انتظار بررسی پیدا نشد.");return 0}
 let done=0;
 $("#bulkProgress").classList.remove("hidden");
 for(let i=0;i<unique.length;i+=40){
  const chunk=unique.slice(i,i+40),filter=chunk.join(",");
  const rows=await api("/rest/v1/ads?id=in.("+filter+")&status=eq.pending",{method:"PATCH",headers:{"Prefer":"return=representation"},body:JSON.stringify({status:"approved"})});
  done+=Array.isArray(rows)?rows.length:chunk.length;
  $("#bulkProgress").textContent=label+" · "+Math.min(i+chunk.length,unique.length).toLocaleString("fa-IR")+" از "+unique.length.toLocaleString("fa-IR")+" آگهی پردازش شد";
 }
 unique.forEach(id=>selectedAds.delete(id));
 toast(done.toLocaleString("fa-IR")+" آگهی منتشر شد.");
 await load();
 $("#bulkProgress").classList.add("hidden");
 return done;
}
$("#cards").addEventListener("change",e=>{
 const input=e.target.closest("[data-select-ad]");if(!input)return;
 if(input.checked)selectedAds.add(input.dataset.selectAd);else selectedAds.delete(input.dataset.selectAd);
 render();
});
$("#selectAllPending").addEventListener("change",e=>{
 const q=$("#q").value.trim().toLowerCase();
 const rows=ads.filter(a=>a.status==="pending"&&[a.title,a.category,a.area,a.seller,a.phone,a.description,JSON.stringify(a.details||{})].join(" ").toLowerCase().includes(q));
 rows.forEach(a=>e.target.checked?selectedAds.add(a.id):selectedAds.delete(a.id));render();
});
$("#approveSelected").addEventListener("click",async()=>{
 const ids=[...selectedAds];if(!ids.length)return;
 if(!confirm("تعداد "+ids.length.toLocaleString("fa-IR")+" آگهی انتخاب‌شده تأیید و منتشر شود؟"))return;
 $("#approveSelected").disabled=true;
 try{await approveIds(ids,"تأیید گروهی")}catch(e){err("تأیید گروهی کامل نشد: "+e.message);$("#bulkProgress").classList.remove("hidden")}
 finally{render()}
});
$("#approveAllPending").addEventListener("click",async()=>{
 if(!confirm("تمام آگهی‌های در انتظار بررسی، شامل آگهی‌های واردشده از دیوار، منتشر شوند؟ این عملیات روی همه آگهی‌های pending انجام می‌شود."))return;
 const b=$("#approveAllPending");b.disabled=true;b.textContent="در حال شناسایی آگهی‌ها…";
 try{
  const ids=[];let offset=0,chunkSize=500;
  while(true){
   const rows=await api("/rest/v1/ads?select=id&status=eq.pending&order=created_at.asc&limit="+chunkSize,{headers:{"Range":offset+"-"+(offset+chunkSize-1)}});
   if(!Array.isArray(rows)||!rows.length)break;
   ids.push(...rows.map(x=>x.id));offset+=rows.length;
   b.textContent="شناسایی "+ids.length.toLocaleString("fa-IR")+" آگهی…";
   if(rows.length<chunkSize)break;
  }
  if(!ids.length){toast("آگهی در انتظار بررسی وجود ندارد.");return}
  if(!confirm("تعداد "+ids.length.toLocaleString("fa-IR")+" آگهی در صف بررسی پیدا شد. همه تأیید و منتشر شوند؟"))return;
  await approveIds(ids,"انتشار همه آگهی‌ها");
 }catch(e){err("تأیید همه آگهی‌ها ناموفق بود: "+e.message);$("#bulkProgress").classList.remove("hidden")}
 finally{b.disabled=false;b.textContent="تأیید همه آگهی‌های در انتظار";render()}
});
$("#editForm").onsubmit=async e=>{e.preventDefault();const f=e.currentTarget,d=Object.fromEntries(new FormData(f)),id=d.id;delete d.id;const phone=String(d.phone||"").replace(/[۰-۹٠-٩]/g,ch=>{const p="۰۱۲۳۴۵۶۷۸۹".indexOf(ch);return String(p<0?"٠١٢٣٤٥٦٧٨٩".indexOf(ch):p)}).replace(/\D/g,"");delete d.contact_consent;if(hasExtendedSchema){try{d.details=JSON.parse(d.details_json||"{}");if(!d.details||Array.isArray(d.details)||typeof d.details!=="object")throw Error("مشخصات باید یک شیء JSON باشد.");delete d.details_json}catch(x){toast("ساختار مشخصات معتبر نیست: "+x.message);return}}else delete d.details_json;if(editingAdSource==="divar"){const allowed=f.elements.contact_consent.checked;if(phone&&!/^09[0-9]{9}$/.test(phone)){toast("شماره موبایل باید ۱۱ رقم باشد.");return}if(phone&&!allowed){toast("برای نمایش شماره دیوار، تأیید صریح اجازه صاحب آگهی الزامی است.");return}if(allowed&&!phone){toast("برای ثبت رضایت، ابتدا شماره معتبر را وارد کنید.");return}d.phone=phone||null;d.contact_consent=!!(phone&&allowed)}else{if(!/^09[0-9]{9}$/.test(phone)){toast("شماره موبایل باید ۱۱ رقم باشد.");return}d.phone=phone}try{await api("/rest/v1/ads?id=eq."+encodeURIComponent(id),{method:"PATCH",headers:{"Prefer":"return=minimal"},body:JSON.stringify(d)});$("#editModal").classList.remove("show");toast(editingAdSource==="divar"&&d.contact_consent?"شماره با ثبت اجازه صاحب آگهی ذخیره شد.":"تغییرات ذخیره شد.");await load()}catch(x){err("ویرایش انجام نشد: "+x.message)}};
document.querySelectorAll("[data-close]").forEach(b=>b.onclick=()=>$("#editModal").classList.remove("show"));$("#editModal").onclick=e=>{if(e.target.id==="editModal")e.currentTarget.classList.remove("show")};
let adminReportRows=[],reportSearchQuery="",reportStatusFilter="all";
function renderReports(){
 const panel=$("#reportsPanel"),q=reportSearchQuery.trim().toLocaleLowerCase("fa-IR"),filter=reportStatusFilter;
 const pending=adminReportRows.filter(r=>r.status==="pending").length,reviewed=adminReportRows.filter(r=>r.status==="reviewed").length,dismissed=adminReportRows.filter(r=>r.status==="dismissed").length;
 const tab=$("#reportsTab");if(tab)tab.textContent=pending?"گزارش تخلف · "+pending.toLocaleString("fa-IR"):"گزارش تخلف";
 const counts=new Map();adminReportRows.forEach(r=>counts.set(String(r.ad_id),(counts.get(String(r.ad_id))||0)+1));
 const rows=adminReportRows.filter(r=>(filter==="all"||r.status===filter)&&[r.reason,r.description,r.admin_note,r.ad_id,r.ads?.title,r.ads?.category].join(" ").toLocaleLowerCase("fa-IR").includes(q));
 const stats='<div class="report-kpis"><article><small>کل گزارش‌ها</small><b>'+adminReportRows.length.toLocaleString("fa-IR")+'</b></article><article class="is-pending"><small>نیازمند رسیدگی</small><b>'+pending.toLocaleString("fa-IR")+'</b></article><article class="is-reviewed"><small>رسیدگی‌شده</small><b>'+reviewed.toLocaleString("fa-IR")+'</b></article><article class="is-closed"><small>مختومه</small><b>'+dismissed.toLocaleString("fa-IR")+'</b></article></div>';
 const controls='<div class="reports-toolbar"><div><b>صندوق رسیدگی به تخلفات</b><small>گزارش‌ها را بررسی کن، آگهی مرتبط را ببین و نتیجه را ثبت کن.</small></div><input id="reportSearch" type="search" placeholder="جستجو در عنوان، دلیل یا شناسه آگهی…"><select id="reportStatusFilter" aria-label="فیلتر وضعیت"><option value="all">همه وضعیت‌ها</option><option value="pending">در انتظار رسیدگی</option><option value="reviewed">رسیدگی‌شده</option><option value="dismissed">مختومه</option></select><button class="btn ghost" id="refreshReports" type="button">↻ بروزرسانی</button></div><div class="reports-resultbar"><span>'+rows.length.toLocaleString("fa-IR")+' گزارش از '+adminReportRows.length.toLocaleString("fa-IR")+'</span><span>گزارش‌های جدیدتر در ابتدا</span></div>';
 const cards=rows.length?rows.map(r=>{
  const ad=ads.find(a=>String(a.id)===String(r.ad_id)),statusLabel=r.status==="pending"?"در انتظار رسیدگی":r.status==="reviewed"?"رسیدگی‌شده":"مختومه",duplicate=counts.get(String(r.ad_id))||1;
  const reason=String(r.reason||"نامشخص"),reportText=String(r.description||"توضیحی ثبت نشده است");
  return '<article class="report-card '+(r.status==="pending"?"report-open":"")+'"><div class="report-card-head"><div><span class="report-id">گزارش #'+esc(String(r.id).slice(0,8))+'</span><span class="pill '+(r.status==="pending"?"pending":r.status==="reviewed"?"approved":"rejected")+'">'+statusLabel+'</span></div><time>'+esc(date(r.created_at))+'</time></div><h3>'+esc(r.ads?.title||ad?.title||"آگهی حذف‌شده")+'</h3><div class="report-tags"><span>'+esc(r.ads?.category||ad?.category||"دسته نامشخص")+'</span><span>شناسه آگهی: '+esc(r.ad_id)+'</span>'+(duplicate>1?'<strong> '+duplicate.toLocaleString("fa-IR")+' گزارش برای این آگهی</strong>':"")+'</div><div class="report-reason"><small>دلیل گزارش</small><b>'+esc(reason)+'</b><p>'+esc(reportText)+'</p></div><div class="report-ad-facts"><div><small>قیمت</small><b>'+esc(ad?displayPrice(ad.price):"اطلاعات آگهی در دسترس نیست")+'</b></div><div><small>محدوده</small><b>'+esc(ad?.area||"ثبت نشده")+'</b></div><div><small>وضعیت آگهی</small><b>'+esc(ad?({pending:"در انتظار",approved:"منتشرشده",rejected:"ردشده",sold:"فروخته‌شده"}[ad.status]||ad.status):"آگهی یافت نشد")+'</b></div><div><small>آگهی‌دهنده</small><b>'+esc(ad?.seller||"ثبت نشده")+'</b></div></div>'+(r.admin_note?'<div class="report-admin-note"><small>آخرین یادداشت مدیر</small><p>'+esc(r.admin_note)+'</p></div>':"")+'<div class="report-actions">'+(ad?'<button class="btn ghost" data-report-ad="'+esc(r.ad_id)+'">مشاهده آگهی در پنل</button>':"")+(r.status==="pending"?'<button class="btn green" data-report-act="reviewed" data-report-id="'+esc(r.id)+'">ثبت رسیدگی</button><button class="btn red" data-report-act="dismissed" data-report-id="'+esc(r.id)+'">بستن گزارش</button>':'<span class="report-done">این گزارش تعیین‌تکلیف شده است</span>')+'</div></article>';
 }).join(""):'<div class="empty report-empty">'+(adminReportRows.length?"گزارشی با این فیلتر پیدا نشد.":"هنوز گزارشی ثبت نشده است.")+'</div>';
 panel.innerHTML=stats+controls+'<div class="reports-list">'+cards+'</div>';
 panel.querySelector("#reportSearch").value=reportSearchQuery;
 panel.querySelector("#reportStatusFilter").value=reportStatusFilter;
}
async function loadReports(){
 $("#cards").classList.add("hidden");$("#bulkToolbar").classList.add("hidden");$("#reportsPanel").classList.remove("hidden");$("#reportsPanel").innerHTML='<div class="empty">در حال دریافت و دسته‌بندی گزارش‌ها…</div>';
 try{
  adminReportRows=await api("/rest/v1/ad_reports?select=id,ad_id,reason,description,status,admin_note,created_at,ads(title,category)&order=created_at.desc&limit=500");
  if(!Array.isArray(adminReportRows))throw Error("ساختار پاسخ گزارش‌ها معتبر نیست.");
  renderReports();
 }catch(e){$("#reportsPanel").innerHTML='<div class="empty">دریافت گزارش‌ها ناموفق بود: '+esc(e.message)+'<br>اتصال و مجوز دسترسی مدیر را بررسی کن.</div>'}
}
$("#reportsTab")?.addEventListener("click",()=>{document.querySelectorAll(".tab").forEach(x=>x.classList.toggle("active",x.id==="reportsTab"));loadReports()});
$("#tabs")?.addEventListener("click",e=>{if(e.target.closest("[data-status]")){$("#reportsPanel").classList.add("hidden");$("#bulkToolbar").classList.remove("hidden");$("#cards").classList.remove("hidden")}});
$("#reportsPanel")?.addEventListener("input",e=>{if(e.target.id==="reportSearch"){reportSearchQuery=e.target.value;renderReports()}});
$("#reportsPanel")?.addEventListener("change",e=>{if(e.target.id==="reportStatusFilter"){reportStatusFilter=e.target.value;renderReports()}});
$("#reportsPanel")?.addEventListener("click",async e=>{
 const adButton=e.target.closest("[data-report-ad]");
 if(adButton){
  const ad=ads.find(a=>String(a.id)===String(adButton.dataset.reportAd));if(!ad){toast("آگهی در فهرست فعلی پیدا نشد.");return}
  status=ad.status||"all";document.querySelectorAll("#tabs [data-status]").forEach(x=>x.classList.toggle("active",x.dataset.status===status));
  $("#reportsPanel").classList.add("hidden");$("#bulkToolbar").classList.toggle("hidden",status!=="pending"&&status!=="all");$("#cards").classList.remove("hidden");render();
  requestAnimationFrame(()=>{const card=[...document.querySelectorAll("#cards [data-id]")].find(x=>x.dataset.id===String(ad.id));card?.scrollIntoView({behavior:"smooth",block:"center"});card?.classList.add("report-ad-highlight")});return;
 }
 const b=e.target.closest("[data-report-act]");if(!b)return;
 const action=b.dataset.reportAct,question=action==="reviewed"?"یادداشت رسیدگی مدیر (اختیاری):":"علت بستن گزارش (اختیاری):",note=prompt(question)||"";
 b.disabled=true;
 try{await api("/rest/v1/rpc/admin_resolve_ad_report",{method:"POST",body:JSON.stringify({p_report_id:b.dataset.reportId,p_status:action,p_note:note})});toast(action==="reviewed"?"رسیدگی گزارش ثبت شد.":"گزارش مختومه شد.");await loadReports()}catch(x){b.disabled=false;err("ثبت نتیجه گزارش ناموفق بود: "+x.message)}
});




// Read-only bridge for the separately loaded advanced dashboard module.
window.__adminConsole={api,getToken:()=>token,baseUrl:SUPABASE_URL,headers:hdr};
