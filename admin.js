const URL="https://mtelrdfxpwokijvbijot.supabase.co",KEY="sb_publishable_tA3ifS2Y60Fjtv7ELWaGLg_R_0hwvW4",$=s=>document.querySelector(s),esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let token=null,ads=[],status="pending",busy=false,timer,syncStatusTimer,hasExtendedSchema=false;const selectedAds=new Set();
const hdr=()=>({apikey:KEY,Authorization:"Bearer "+token,"Content-Type":"application/json"});
async function api(path,opt={}){const r=await fetch(URL+path,{...opt,headers:{...hdr(),...(opt.headers||{})}}),t=await r.text();if(!r.ok)throw Error("HTTP "+r.status+" · "+t.slice(0,450));return t?JSON.parse(t):null}
function claims(t){try{return JSON.parse(decodeURIComponent(escape(atob(t.split(".")[1].replace(/-/g,"+").replace(/_/g,"/")))))}catch{return null}}
function toast(s){const e=$("#toast");e.textContent=s;e.classList.add("show");clearTimeout(timer);timer=setTimeout(()=>e.classList.remove("show"),2500)}
function err(s){$("#error").textContent=s;$("#error").classList.remove("hidden")}
function date(s){try{return new Intl.DateTimeFormat("fa-IR",{dateStyle:"medium",timeStyle:"short"}).format(new Date(s))}catch{return ""}}
function imageURL(p){return URL+"/storage/v1/object/public/ad-images/"+String(p).split("/").map(encodeURIComponent).join("/")}
function stats(){$("#nPending").textContent=ads.filter(a=>a.status==="pending").length;$("#nApproved").textContent=ads.filter(a=>a.status==="approved").length;$("#nRejected").textContent=ads.filter(a=>a.status==="rejected").length;$("#nTotal").textContent=ads.length}
function render(){
 const q=$("#q").value.trim().toLowerCase(),rows=ads.filter(a=>(status==="all"||a.status===status)&&[a.title,a.category,a.area,a.seller,a.phone,a.description,JSON.stringify(a.details||{})].join(" ").toLowerCase().includes(q));
 $("#summary").textContent=rows.length+" آگهی";
 const pendingRows=rows.filter(a=>a.status==="pending");
 $("#bulkToolbar").classList.toggle("hidden",status!=="pending"&&status!=="all");
 $("#bulkHint").textContent=status==="all"?"انتخاب گروهی فقط روی آگهی‌های در انتظار بررسی اعمال می‌شود.":"فقط آگهی‌های در انتظار بررسی قابل انتخاب هستند.";
 $("#selectAllPending").checked=pendingRows.length>0&&pendingRows.every(a=>selectedAds.has(a.id));
 $("#selectAllPending").indeterminate=pendingRows.some(a=>selectedAds.has(a.id))&&!$("#selectAllPending").checked;
 $("#selectedCount").textContent=selectedAds.size.toLocaleString("fa-IR")+" انتخاب‌شده";
 $("#approveSelected").disabled=selectedAds.size===0;
 if(!rows.length){$("#cards").innerHTML='<div class="empty">در این بخش آگهی‌ای برای نمایش وجود ندارد.</div>';return}
 const labels={pending:"در انتظار بررسی",approved:"منتشرشده",rejected:"ردشده",sold:"فروخته‌شده"};
 $("#cards").innerHTML=rows.map(a=>'<article class="card" data-id="'+esc(a.id)+'"><div class="ctop"><div class="card-title-wrap">'+(a.status==="pending"?'<label class="ad-select"><input type="checkbox" data-select-ad="'+esc(a.id)+'" '+(selectedAds.has(a.id)?"checked":"")+'><span>انتخاب</span></label>':"")+'<h3>'+esc(a.title)+'</h3></div><span class="pill '+esc(a.status)+'">'+labels[a.status]+'</span></div><div class="category">'+esc(a.icon||"📦")+' · '+esc(a.category)+(a.source==="divar"?' · <b>منبع: دیوار</b>':"")+'</div><div class="price">'+esc(a.price||"توافقی")+'</div><p class="desc">'+esc(a.description||"بدون توضیحات")+'</p>'+(a.details&&Object.keys(a.details).length?'<div class="desc"><b>مشخصات:</b> '+Object.entries(a.details).map(([k,v])=>esc(k)+': '+esc(v)).join(' · ')+'</div>':'')+(Array.isArray(a.image_paths)&&a.image_paths.length?'<div class="adminphotos">'+a.image_paths.slice(0,5).map(p=>'<img loading="lazy" src="'+esc(imageURL(p))+'" alt="تصویر آگهی">').join('')+'</div>':'')+'<div class="meta"><div>آگهی‌دهنده<b>'+esc(a.seller)+'</b></div><div>موبایل<b dir="ltr">'+(a.phone?esc(a.phone):"ثبت نشده")+'</b></div><div>محدوده<b>'+esc(a.area||"مرودشت")+'</b></div><div>ثبت<b>'+esc(date(a.created_at))+'</b></div></div><div class="actions">'+'<button class="btn ghost" data-act="edit">ویرایش</button>'+(a.status!=="approved"?'<button class="btn green" data-act="approve">تأیید و انتشار</button>':'<button class="btn amber" data-act="pending">بازگردانی</button>')+(a.status!=="rejected"?'<button class="btn red" data-act="reject">رد</button>':'<button class="btn amber" data-act="pending">بازگردانی</button>')+'<button class="btn ghost" data-act="delete">حذف</button></div></article>').join("");
}
async function load(){if(busy)return;busy=true;$("#cards").style.opacity=".55";$("#error").classList.add("hidden");try{try{ads=await api("/rest/v1/ads?select=id,title,category,price,area,description,seller,phone,icon,status,created_at,details,image_paths,source,external_id,source_url&order=created_at.desc&limit=500")||[];hasExtendedSchema=true}catch(x){if(!/details|image_paths|42703|PGRST/i.test(x.message))throw x;ads=await api("/rest/v1/ads?select=id,title,category,price,area,description,seller,phone,icon,status,created_at,source,external_id,source_url&order=created_at.desc&limit=500")||[];hasExtendedSchema=false}const pendingIds=new Set(ads.filter(a=>a.status==="pending").map(a=>a.id));selectedAds.forEach(id=>{if(!pendingIds.has(id))selectedAds.delete(id)});stats();render()}catch(e){err("دریافت آگهی‌ها ناموفق بود: "+e.message);$("#cards").innerHTML='<div class="empty">مجوزهای مدیریتی یا اتصال را بررسی کنید.</div>'}finally{busy=false;$("#cards").style.opacity="1"}}
async function loadDivarSyncStatus(){
 const box=$("#divarScheduleStatus");
 if(!box||!token)return;
 try{
  const r=await fetch(URL+"/functions/v1/divar-marvdasht-sync",{method:"POST",headers:hdr(),body:JSON.stringify({action:"status"})});
  const raw=await r.text();let d={};try{d=raw?JSON.parse(raw):{}}catch{d={error:raw.slice(0,200)}}
  if(!r.ok)throw Error(d.error||"HTTP "+r.status);
  if(!d.found){box.textContent="زمان‌بندی ساعتی آماده است؛ هنوز سابقه‌ای برای نمایش وجود ندارد.";return;}
  const when=new Intl.DateTimeFormat("fa-IR",{dateStyle:"medium",timeStyle:"short"}).format(new Date(d.started_at));
  const label=d.status==="completed"?"آخرین اجرا موفق":d.status==="failed"?"آخرین اجرا ناموفق": "آخرین اجرا ناتمام";
  box.textContent="برنامه: هر ساعت · "+label+" · شروع: "+when+" · دسته‌های کامل: "+d.completed_categories+"/۹ · آگهی‌های بررسی‌شده: "+Number(d.scanned||0).toLocaleString("fa-IR");
 }catch(e){box.textContent="وضعیت همگام‌سازی در دسترس نیست: "+e.message}
}
window.loadDivarSyncStatus=loadDivarSyncStatus;


const fmtN=n=>Number(n||0).toLocaleString("fa-IR");
const faDate=s=>{try{return new Intl.DateTimeFormat("fa-IR",{month:"short",day:"numeric",hour:$("#analyticsRange").value==="today"?"2-digit":undefined}).format(new Date(s))}catch{return ""}};
function drawAnalyticsTrend(rows){const el=$("#analyticsTrend");if(!rows?.length){el.textContent="هنوز رویدادی در این بازه ثبت نشده است.";return}const W=720,H=220,L=38,R=12,T=16,B=32,vals=rows.flatMap(x=>[+x.page_views,+x.ad_views,+x.contact_clicks]),max=Math.max(1,...vals),x=i=>L+(W-L-R)*(rows.length===1?.5:i/(rows.length-1)),y=v=>T+(H-T-B)*(1-v/max),path=k=>rows.map((r,i)=>(i?"L":"M")+x(i).toFixed(1)+" "+y(+r[k]).toFixed(1)).join(" "),grid=[0,.25,.5,.75,1].map(v=>{const yy=y(max*v);return '<line x1="'+L+'" y1="'+yy+'" x2="'+(W-R)+'" y2="'+yy+'" stroke="#e9f0ec"/><text x="'+(L-7)+'" y="'+(yy+4)+'" text-anchor="end" fill="#91a198" font-size="10">'+fmtN(Math.round(max*v))+'</text>'}).join(""),labels=rows.map((r,i)=>i===0||i===rows.length-1||i%Math.ceil(rows.length/5)===0?'<text x="'+x(i)+'" y="'+(H-8)+'" text-anchor="middle" fill="#829087" font-size="10">'+faDate(r.bucket)+'</text>':"").join("");el.innerHTML='<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="نمودار آمار">'+grid+'<path d="'+path("page_views")+'" fill="none" stroke="#7186f5" stroke-width="3"/><path d="'+path("ad_views")+'" fill="none" stroke="#14a879" stroke-width="3"/><path d="'+path("contact_clicks")+'" fill="none" stroke="#f0a33b" stroke-width="3"/>'+labels+'</svg>'}
async function loadAnalytics(){const range=$("#analyticsRange").value,to=new Date(),from=new Date(to);if(range==="today")from.setHours(0,0,0,0);else from.setDate(from.getDate()-(range==="30d"?29:range==="90d"?89:6));try{const d=await api("/rest/v1/rpc/admin_analytics",{method:"POST",body:JSON.stringify({p_from:from.toISOString(),p_to:to.toISOString(),p_bucket:range==="today"?"hour":"day"})}),t=d.totals||{};for(const [id,key] of [["anPageViews","page_views"],["anAdViews","ad_views"],["anVisitors","unique_visitors"],["anActive","active_now"],["anContacts","contact_clicks"],["anWhatsapp","whatsapp_clicks"],["anSearches","searches"],["anFavorites","favorites"],["anRegistered","registered_users"]])$("#"+id).textContent=fmtN(t[key]);drawAnalyticsTrend(d.series||[]);const top=d.top_ads||[];$("#analyticsTopAds").innerHTML=top.length?top.map((a,i)=>'<div class="analytics-topad"><span class="top-rank">'+(i+1).toLocaleString("fa-IR")+'</span><div><b>'+esc(a.title)+'</b><small>'+esc(a.category)+'</small></div><strong>'+fmtN(a.views)+' <small>بازدید</small><em>'+fmtN(a.contacts)+' تماس</em></strong></div>').join(""):'<div class="analytics-empty">در این بازه بازدیدی ثبت نشده است.</div>';const cats=d.categories||[],sum=cats.reduce((n,x)=>n+(+x.views||0),0);$("#analyticsCategories").innerHTML=cats.length?cats.map(c=>'<div class="analytics-cat"><div><span>'+esc(c.category)+'</span><b>'+fmtN(c.views)+'</b></div><i><span style="width:'+Math.max(2,Math.round((+c.views/Math.max(1,sum))*100))+'%"></span></i></div>').join(""):'<div class="analytics-empty">داده‌ای موجود نیست.</div>';$("#analyticsUpdated").textContent="آخرین بروزرسانی: "+date(new Date().toISOString());$("#analyticsPeriod").textContent=({today:"امروز","7d":"۷ روز اخیر","30d":"۳۰ روز اخیر","90d":"۹۰ روز اخیر"})[range]}catch(e){$("#analyticsTrend").textContent="خطا در دریافت آمار: "+e.message;$("#analyticsUpdated").textContent="خطا در دریافت آمار"}}
let analyticsTimer=null;function startAnalytics(){loadAnalytics();clearInterval(analyticsTimer);analyticsTimer=setInterval(loadAnalytics,30000)}$("#analyticsRefresh")?.addEventListener("click",loadAnalytics);$("#analyticsRange")?.addEventListener("change",loadAnalytics);

$("#loginForm").onsubmit=async e=>{e.preventDefault();const b=$("#loginBtn");b.disabled=true;b.textContent="در حال ورود…";$("#loginError").classList.add("hidden");try{const r=await fetch(URL+"/auth/v1/token?grant_type=password",{method:"POST",headers:{apikey:KEY,"Content-Type":"application/json"},body:JSON.stringify({email:$("#email").value.trim(),password:$("#password").value})}),d=await r.json();if(!r.ok)throw Error(d.msg||d.message||d.error_description||"ورود ناموفق بود");if(claims(d.access_token)?.app_metadata?.role!=="admin"){await fetch(URL+"/auth/v1/logout",{method:"POST",headers:{apikey:KEY,Authorization:"Bearer "+d.access_token}});throw Error("این حساب نقش مدیر ندارد. راه‌اندازی SQL مدیر را انجام دهید.")}token=d.access_token;$("#login").classList.add("hidden");$("#dashboard").classList.remove("hidden");$("#logout").classList.remove("hidden");$("#identity").textContent=d.user?.email||"";await load();await loadDivarSyncStatus();startAnalytics();window.dispatchEvent(new Event("admin:ready"));clearInterval(syncStatusTimer);syncStatusTimer=setInterval(loadDivarSyncStatus,60000)}catch(x){$("#loginError").textContent=x.message;$("#loginError").classList.remove("hidden")}finally{b.disabled=false;b.textContent="ورود امن به پنل"}};
$("#logout").onclick=async()=>{if(token)await fetch(URL+"/auth/v1/logout",{method:"POST",headers:hdr()}).catch(()=>{});token=null;ads=[];clearInterval(analyticsTimer);clearInterval(syncStatusTimer);window.dispatchEvent(new Event("admin:logout"));$("#dashboard").classList.add("hidden");$("#login").classList.remove("hidden");$("#logout").classList.add("hidden")};
$("#refresh").onclick=()=>{load();loadDivarSyncStatus()};$("#q").oninput=render;$("#tabs").onclick=e=>{const b=e.target.closest("[data-status]");if(!b)return;status=b.dataset.status;document.querySelectorAll(".tab").forEach(x=>x.classList.toggle("active",x===b));render()};
$("#cards").onclick=e=>{const b=e.target.closest("[data-act]");if(!b)return;const a=ads.find(x=>x.id===b.closest("[data-id]").dataset.id),act=b.dataset.act;if(act==="edit"){const f=$("#editForm");["id","title","category","price","area","description","seller","phone"].forEach(k=>f.elements[k].value=a[k]??"");if(f.elements.details_json)f.elements.details_json.value=JSON.stringify(a.details||{},null,2);$("#editModal").classList.add("show");return}if(act==="delete"&&!confirm("این آگهی برای همیشه حذف شود؟"))return;if(act!=="delete"&&!confirm("از انجام این عملیات مطمئن هستید؟"))return;const patch=act==="approve"?{status:"approved"}:act==="reject"?{status:"rejected"}:act==="pending"?{status:"pending"}:null;busy=true;const call=act==="delete"?api("/rest/v1/ads?id=eq."+encodeURIComponent(a.id),{method:"DELETE"}):api("/rest/v1/ads?id=eq."+encodeURIComponent(a.id),{method:"PATCH",headers:{"Prefer":"return=minimal"},body:JSON.stringify(patch)});call.then(()=>toast(act==="approve"?"آگهی منتشر شد.":act==="delete"?"آگهی حذف شد.":"وضعیت آگهی تغییر کرد.")).catch(x=>err("عملیات ناموفق بود: "+x.message)).finally(()=>{busy=false;load()})};
window.onDivarPhoneCaptured=async(externalId,rawPhone)=>{
 if(!token){toast("نشست مدیر معتبر نیست؛ دوباره وارد پنل شوید.");return}
 const phone=String(rawPhone||"").replace(/[۰-۹]/g,ch=>String("۰۱۲۳۴۵۶۷۸۹".indexOf(ch))).replace(/\D/g,"");
 if(!/^09[0-9]{9}$/.test(phone)){toast("شماره دریافت‌شده معتبر نیست.");return}
 const ad=ads.find(x=>x.source==="divar"&&String(x.external_id)===String(externalId));
 if(!ad){toast("آگهی متناظر در پایگاه داده پیدا نشد.");return}
 try{
  const rows=await api("/rest/v1/ads?id=eq."+encodeURIComponent(ad.id)+"&source=eq.divar&external_id=eq."+encodeURIComponent(externalId),{method:"PATCH",headers:{"Prefer":"return=representation"},body:JSON.stringify({phone})});
  if(!Array.isArray(rows)||!rows.length)throw Error("هیچ ردیفی به‌روزرسانی نشد؛ دسترسی مدیر را بررسی کنید.");
  toast("شماره تماس با موفقیت در آگهی ذخیره شد.");await load();
 }catch(e){err("ذخیره شماره ناموفق بود: "+e.message)}
};

window.startDivarBatchPhoneSync=async()=>{
 const panel=$("#divarContactBatchProgress");
 if(!token){toast("نشست مدیر معتبر نیست؛ دوباره وارد پنل شوید.");return}
 panel.classList.remove("hidden");panel.textContent="در حال اتصال به بخش اندروید…";
 // Android may expose the bridge just after the admin document is restored.
 let bridge=window.AndroidBridge||window.NiazmandiBridge||null;
 for(let attempt=0;!bridge||typeof bridge.startDivarBatchCapture!=="function";attempt++){
  if(attempt>=10)break;
  await new Promise(resolve=>setTimeout(resolve,300));
  bridge=window.AndroidBridge||window.NiazmandiBridge||null;
 }
 if(!bridge||typeof bridge.startDivarBatchCapture!=="function"){
  panel.textContent="اتصال اندروید برقرار نیست. پنل باید داخل اپ نصب‌شده باز باشد؛ از منوی برنامه خارج شو، دوباره با ۷ ضربه وارد پنل شو و این دکمه را بزن.";
  return
 }
 panel.classList.remove("hidden");panel.textContent="در حال شناسایی آگهی‌های دیوار مرودشت فاقد شماره…";
 try{
  const rows=await api("/rest/v1/ads?select=id,external_id,source_url,source,source_sync_managed,phone&source=eq.divar&source_sync_managed=eq.true&phone=is.null&order=created_at.asc&limit=500");
  const items=(Array.isArray(rows)?rows:[]).filter(a=>a.source==="divar"&&a.source_sync_managed===true&&!a.phone&&/^[A-Za-z0-9_-]{6,32}$/.test(String(a.external_id||""))).map(a=>({
   id:String(a.id),external_id:String(a.external_id),
   url:(a.source_url&&/^https:\/\/(www\.)?divar\.ir\//i.test(a.source_url)?a.source_url:"https://divar.ir/v/"+encodeURIComponent(a.external_id)).split("?")[0],
   source:"divar",source_sync_managed:true
  }));
  if(!items.length){panel.textContent="همه آگهی‌های همگام‌سازی‌شده مرودشت شماره دارند یا شماره‌ای برای دریافت باقی نمانده است.";return}
  panel.textContent="آماده‌سازی دریافت خودکار شماره‌ها برای "+items.length.toLocaleString("fa-IR")+" آگهی مرودشت…";
  bridge.startDivarBatchCapture(JSON.stringify(items),token);
 }catch(e){panel.textContent="آماده‌سازی دریافت شماره‌ها ناموفق بود: "+e.message;err("دریافت فهرست شماره‌ها ناموفق بود: "+e.message)}
};
window.onDivarBatchProgress=(index,total,externalId,state)=>{
 const panel=$("#divarContactBatchProgress");panel.classList.remove("hidden");
 const pct=total?Math.round(index/total*100):0;
 panel.textContent="دریافت گروهی شماره‌های دیوار مرودشت · "+pct.toLocaleString("fa-IR")+"٪ · "+index.toLocaleString("fa-IR")+" از "+total.toLocaleString("fa-IR")+" آگهی بررسی شد · "+(state==="captured"?"شماره ثبت شد":state==="skipped"?"شماره قابل دریافت نبود":"در حال بررسی");
};
window.onDivarBatchPhoneCaptured=async(adId,externalId,rawPhone)=>{
 try{
  const phone=String(rawPhone||"").replace(/[۰-۹]/g,ch=>String("۰۱۲۳۴۵۶۷۸۹".indexOf(ch))).replace(/\D/g,"");
  if(!/^09[0-9]{9}$/.test(phone))throw Error("شماره دریافت‌شده معتبر نیست.");
  const rows=await api("/rest/v1/ads?id=eq."+encodeURIComponent(adId)+"&source=eq.divar&source_sync_managed=eq.true&external_id=eq."+encodeURIComponent(externalId),{method:"PATCH",headers:{"Prefer":"return=representation"},body:JSON.stringify({phone})});
  if(!Array.isArray(rows)||!rows.length)throw Error("رکورد متناظر مرودشت به‌روزرسانی نشد.");
  toast("شماره آگهی ذخیره شد.");
  if(window.AndroidBridge&&typeof window.AndroidBridge.reportDivarBatchSaveResult==="function")window.AndroidBridge.reportDivarBatchSaveResult(externalId,true);
  return true;
 }catch(e){
  err("ذخیره شماره آگهی ناموفق بود: "+e.message);
  if(window.AndroidBridge&&typeof window.AndroidBridge.reportDivarBatchSaveResult==="function")window.AndroidBridge.reportDivarBatchSaveResult(externalId,false);
  return false;
 }
};
window.onDivarBatchFinished=(total,captured,skipped,cancelled)=>{
 const panel=$("#divarContactBatchProgress");panel.classList.remove("hidden");
 panel.textContent=(cancelled?"همگام‌سازی شماره‌ها متوقف شد. ":"بررسی شماره‌های دیوار پایان یافت. ")+
 "کل: "+Number(total||0).toLocaleString("fa-IR")+" · ثبت‌شده: "+Number(captured||0).toLocaleString("fa-IR")+" · غیرقابل‌دریافت/ردشده: "+Number(skipped||0).toLocaleString("fa-IR");
 load();
};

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
$("#editForm").onsubmit=async e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.target)),id=d.id;delete d.id;if(hasExtendedSchema){try{d.details=JSON.parse(d.details_json||"{}");if(!d.details||Array.isArray(d.details)||typeof d.details!=="object")throw Error("مشخصات باید یک شیء JSON باشد.");delete d.details_json}catch(x){toast("ساختار مشخصات معتبر نیست: "+x.message);return}}else delete d.details_json;if(!/^09[0-9]{9}$/.test(d.phone)){toast("شماره موبایل باید ۱۱ رقم باشد.");return}try{await api("/rest/v1/ads?id=eq."+encodeURIComponent(id),{method:"PATCH",headers:{"Prefer":"return=minimal"},body:JSON.stringify(d)});$("#editModal").classList.remove("show");toast("تغییرات ذخیره شد.");await load()}catch(x){err("ویرایش انجام نشد: "+x.message)}};
document.querySelectorAll("[data-close]").forEach(b=>b.onclick=()=>$("#editModal").classList.remove("show"));$("#editModal").onclick=e=>{if(e.target.id==="editModal")e.currentTarget.classList.remove("show")};
async function loadReports(){
 $("#cards").classList.add("hidden");$("#reportsPanel").classList.remove("hidden");$("#reportsPanel").innerHTML='<div class="empty">در حال دریافت گزارش‌ها…</div>';
 try{
  const rows=await api("/rest/v1/ad_reports?select=id,ad_id,reason,description,status,admin_note,created_at,ads(title,category)&order=created_at.desc&limit=200");
  $("#reportsPanel").innerHTML=rows.length?rows.map(r=>'<article class="card"><div class="ctop"><h3>'+esc(r.ads?.title||"آگهی حذف‌شده")+'</h3><span class="pill '+esc(r.status)+'">'+(r.status==="pending"?"در انتظار":r.status==="reviewed"?"رسیدگی‌شده":"مختومه")+'</span></div><p class="desc"><b>دلیل:</b> '+esc(r.reason)+'</p><p class="desc">'+esc(r.description||"بدون توضیح")+'</p><div class="meta"><div>ثبت گزارش<b>'+esc(date(r.created_at))+'</b></div><div>شناسه آگهی<b>'+esc(r.ad_id)+'</b></div></div><div class="actions"><button class="btn green" data-report-act="reviewed" data-report-id="'+esc(r.id)+'">رسیدگی شد</button><button class="btn ghost" data-report-act="dismissed" data-report-id="'+esc(r.id)+'">بستن گزارش</button></div></article>').join(""):'<div class="empty">گزارشی ثبت نشده است.</div>';
 }catch(e){$("#reportsPanel").innerHTML='<div class="empty">دریافت گزارش‌ها ناموفق بود: '+esc(e.message)+'</div>'}
}
$("#reportsTab")?.addEventListener("click",()=>{document.querySelectorAll(".tab").forEach(x=>x.classList.toggle("active",x.id==="reportsTab"));loadReports()});
$("#tabs")?.addEventListener("click",e=>{if(e.target.closest("[data-status]")){$("#reportsPanel").classList.add("hidden");$("#cards").classList.remove("hidden")}});
$("#reportsPanel")?.addEventListener("click",async e=>{
 const b=e.target.closest("[data-report-act]");if(!b)return;
 const note=prompt("یادداشت مدیر (اختیاری):")||"";
 try{await api("/rest/v1/rpc/admin_resolve_ad_report",{method:"POST",body:JSON.stringify({p_report_id:b.dataset.reportId,p_status:b.dataset.reportAct,p_note:note})});toast("وضعیت گزارش به‌روزرسانی شد.");await loadReports()}catch(x){err("ثبت نتیجه گزارش ناموفق بود: "+x.message)}
});


const externalForm=$("#externalImportForm");
externalForm?.addEventListener("submit",async e=>{
 e.preventDefault();
 const form=e.currentTarget,d=Object.fromEntries(new FormData(form));
 const sourceUrl=(d.source_url||"").trim();
 if(!/^https:\/\/(www\.)?divar\.ir\//i.test(sourceUrl)){toast("لینک باید از دامنه رسمی divar.ir باشد.");return}
 const cleanUrl=sourceUrl.split("#")[0],parts=cleanUrl.split("?")[0].split("/").filter(Boolean),externalId=parts[parts.length-1]||"";
 if(!externalId||externalId.length>200){toast("شناسه آگهی از لینک استخراج نشد.");return}
 if(!/^09[0-9]{9}$/.test(d.phone||"")){toast("شماره تماس باید ۱۱ رقم باشد.");return}
 if(!d.consent){toast("تأیید اجازه صاحب آگهی الزامی است.");return}
 const b=$("#externalImportSubmit");b.disabled=true;b.textContent="در حال ثبت…";
 try{
  await api("/rest/v1/ads",{method:"POST",headers:{"Prefer":"return=minimal"},body:JSON.stringify({
   title:d.title.trim(),category:d.category,price:(d.price||"توافقی").trim(),area:(d.area||"مرودشت").trim(),
   description:d.description.trim(),seller:d.seller.trim(),phone:d.phone,details:{},
   source:"divar",external_id:externalId,source_url:cleanUrl,source_updated_at:new Date().toISOString(),status:"pending"
  })});
  form.reset();form.elements.area.value="مرودشت";toast("آگهی به صف بررسی اضافه شد.");await load();
 }catch(x){toast("ثبت انجام نشد: "+x.message)}
 finally{b.disabled=false;b.textContent="ثبت در صف بررسی"}
});


// Manual retry is available without repeating the 9-category import.
document.querySelector("#startDivarPhoneBatchBtn")?.addEventListener("click",()=>window.startDivarBatchPhoneSync());


// Read-only bridge for the separately loaded advanced dashboard module.
window.__adminConsole={api,getToken:()=>token,baseUrl:URL,headers:hdr};
