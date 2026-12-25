const URL="https://mtelrdfxpwokijvbijot.supabase.co",KEY="sb_publishable_tA3ifS2Y60Fjtv7ELWaGLg_R_0hwvW4",$=s=>document.querySelector(s),esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let token=null,ads=[],status="pending",busy=false,timer,hasExtendedSchema=false;
const hdr=()=>({apikey:KEY,Authorization:"Bearer "+token,"Content-Type":"application/json"});
async function api(path,opt={}){const r=await fetch(URL+path,{...opt,headers:{...hdr(),...(opt.headers||{})}}),t=await r.text();if(!r.ok)throw Error("HTTP "+r.status+" · "+t.slice(0,450));return t?JSON.parse(t):null}
function claims(t){try{return JSON.parse(decodeURIComponent(escape(atob(t.split(".")[1].replace(/-/g,"+").replace(/_/g,"/")))))}catch{return null}}
function toast(s){const e=$("#toast");e.textContent=s;e.classList.add("show");clearTimeout(timer);timer=setTimeout(()=>e.classList.remove("show"),2500)}
function err(s){$("#error").textContent=s;$("#error").classList.remove("hidden")}
function date(s){try{return new Intl.DateTimeFormat("fa-IR",{dateStyle:"medium",timeStyle:"short"}).format(new Date(s))}catch{return ""}}
function imageURL(p){return URL+"/storage/v1/object/public/ad-images/"+String(p).split("/").map(encodeURIComponent).join("/")}
function stats(){$("#nPending").textContent=ads.filter(a=>a.status==="pending").length;$("#nApproved").textContent=ads.filter(a=>a.status==="approved").length;$("#nRejected").textContent=ads.filter(a=>a.status==="rejected").length;$("#nTotal").textContent=ads.length}
function render(){const q=$("#q").value.trim().toLowerCase(),rows=ads.filter(a=>(status==="all"||a.status===status)&&[a.title,a.category,a.area,a.seller,a.phone,a.description,JSON.stringify(a.details||{})].join(" ").toLowerCase().includes(q));$("#summary").textContent=rows.length+" آگهی";if(!rows.length){$("#cards").innerHTML='<div class="empty">در این بخش آگهی‌ای برای نمایش وجود ندارد.</div>';return}const labels={pending:"در انتظار بررسی",approved:"منتشرشده",rejected:"ردشده",sold:"فروخته‌شده"};$("#cards").innerHTML=rows.map(a=>'<article class="card" data-id="'+esc(a.id)+'"><div class="ctop"><h3>'+esc(a.title)+'</h3><span class="pill '+esc(a.status)+'">'+labels[a.status]+'</span></div><div class="category">'+esc(a.icon||"📦")+' · '+esc(a.category)+(a.source==="divar"?' · <b>منبع: دیوار</b>':"")+'</div><div class="price">'+esc(a.price||"توافقی")+'</div><p class="desc">'+esc(a.description||"بدون توضیحات")+'</p>'+(a.details&&Object.keys(a.details).length?'<div class="desc"><b>مشخصات:</b> '+Object.entries(a.details).map(([k,v])=>esc(k)+': '+esc(v)).join(' · ')+'</div>':'')+(Array.isArray(a.image_paths)&&a.image_paths.length?'<div class="adminphotos">'+a.image_paths.slice(0,5).map(p=>'<img loading="lazy" src="'+esc(imageURL(p))+'" alt="تصویر آگهی">').join('')+'</div>':'')+'<div class="meta"><div>آگهی‌دهنده<b>'+esc(a.seller)+'</b></div><div>موبایل<b dir="ltr">'+esc(a.phone)+'</b></div><div>محدوده<b>'+esc(a.area||"مرودشت")+'</b></div><div>ثبت<b>'+esc(date(a.created_at))+'</b></div></div><div class="actions"><button class="btn ghost" data-act="edit">ویرایش</button>'+(a.status!=="approved"?'<button class="btn green" data-act="approve">تأیید و انتشار</button>':'<button class="btn amber" data-act="pending">بازگردانی</button>')+(a.status!=="rejected"?'<button class="btn red" data-act="reject">رد</button>':'<button class="btn amber" data-act="pending">بازگردانی</button>')+'<button class="btn ghost" data-act="delete">حذف</button></div></article>').join("")}
async function load(){if(busy)return;busy=true;$("#cards").style.opacity=".55";$("#error").classList.add("hidden");try{try{ads=await api("/rest/v1/ads?select=id,title,category,price,area,description,seller,phone,icon,status,created_at,details,image_paths,source&order=created_at.desc&limit=500")||[];hasExtendedSchema=true}catch(x){if(!/details|image_paths|42703|PGRST/i.test(x.message))throw x;ads=await api("/rest/v1/ads?select=id,title,category,price,area,description,seller,phone,icon,status,created_at&order=created_at.desc&limit=500")||[];hasExtendedSchema=false}stats();render()}catch(e){err("دریافت آگهی‌ها ناموفق بود: "+e.message);$("#cards").innerHTML='<div class="empty">مجوزهای مدیریتی یا اتصال را بررسی کنید.</div>'}finally{busy=false;$("#cards").style.opacity="1"}}
$("#loginForm").onsubmit=async e=>{e.preventDefault();const b=$("#loginBtn");b.disabled=true;b.textContent="در حال ورود…";$("#loginError").classList.add("hidden");try{const r=await fetch(URL+"/auth/v1/token?grant_type=password",{method:"POST",headers:{apikey:KEY,"Content-Type":"application/json"},body:JSON.stringify({email:$("#email").value.trim(),password:$("#password").value})}),d=await r.json();if(!r.ok)throw Error(d.msg||d.message||d.error_description||"ورود ناموفق بود");if(claims(d.access_token)?.app_metadata?.role!=="admin"){await fetch(URL+"/auth/v1/logout",{method:"POST",headers:{apikey:KEY,Authorization:"Bearer "+d.access_token}});throw Error("این حساب نقش مدیر ندارد. راه‌اندازی SQL مدیر را انجام دهید.")}token=d.access_token;$("#login").classList.add("hidden");$("#dashboard").classList.remove("hidden");$("#logout").classList.remove("hidden");$("#identity").textContent=d.user?.email||"";await load()}catch(x){$("#loginError").textContent=x.message;$("#loginError").classList.remove("hidden")}finally{b.disabled=false;b.textContent="ورود امن به پنل"}};
$("#logout").onclick=async()=>{if(token)await fetch(URL+"/auth/v1/logout",{method:"POST",headers:hdr()}).catch(()=>{});token=null;ads=[];$("#dashboard").classList.add("hidden");$("#login").classList.remove("hidden");$("#logout").classList.add("hidden")};
$("#refresh").onclick=load;$("#q").oninput=render;$("#tabs").onclick=e=>{const b=e.target.closest("[data-status]");if(!b)return;status=b.dataset.status;document.querySelectorAll(".tab").forEach(x=>x.classList.toggle("active",x===b));render()};
$("#cards").onclick=e=>{const b=e.target.closest("[data-act]");if(!b)return;const a=ads.find(x=>x.id===b.closest("[data-id]").dataset.id),act=b.dataset.act;if(act==="edit"){const f=$("#editForm");["id","title","category","price","area","description","seller","phone"].forEach(k=>f.elements[k].value=a[k]??"");if(f.elements.details_json)f.elements.details_json.value=JSON.stringify(a.details||{},null,2);$("#editModal").classList.add("show");return}if(act==="delete"&&!confirm("این آگهی برای همیشه حذف شود؟"))return;if(act!=="delete"&&!confirm("از انجام این عملیات مطمئن هستید؟"))return;const patch=act==="approve"?{status:"approved"}:act==="reject"?{status:"rejected"}:act==="pending"?{status:"pending"}:null;busy=true;const call=act==="delete"?api("/rest/v1/ads?id=eq."+encodeURIComponent(a.id),{method:"DELETE"}):api("/rest/v1/ads?id=eq."+encodeURIComponent(a.id),{method:"PATCH",headers:{"Prefer":"return=minimal"},body:JSON.stringify(patch)});call.then(()=>toast(act==="approve"?"آگهی منتشر شد.":act==="delete"?"آگهی حذف شد.":"وضعیت آگهی تغییر کرد.")).catch(x=>err("عملیات ناموفق بود: "+x.message)).finally(()=>{busy=false;load()})};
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


/* Bulk CSV intake: only owner-authorized details are accepted; all records remain pending. */
let bulkRows=[];
function parseCSV(text){
 const rows=[];let row=[],cell="",quoted=false;
 for(let i=0;i<text.length;i++){
  const ch=text[i],next=text[i+1];
  if(quoted){if(ch==='"'&&next==='"'){cell+='"';i++}else if(ch==='"')quoted=false;else cell+=ch}
  else if(ch==='"')quoted=true;
  else if(ch===","){row.push(cell);cell=""}
  else if(ch==="\n"){row.push(cell.replace(/\r$/,""));if(row.some(v=>v.trim()))rows.push(row);row=[];cell=""}
  else cell+=ch;
 }
 if(quoted)throw Error("فایل CSV دارای کوتیشن بسته‌نشده است.");
 row.push(cell.replace(/\r$/,""));if(row.some(v=>v.trim()))rows.push(row);
 if(!rows.length)throw Error("فایل خالی است.");
 const headers=rows.shift().map(x=>x.trim().replace(/^\uFEFF/,"").toLowerCase());
 const required=["source_url","title","category","price","area","seller","phone","description","consent"];
 const missing=required.filter(x=>!headers.includes(x));if(missing.length)throw Error("ستون‌های لازم موجود نیست: "+missing.join(", "));
 return rows.map((r,i)=>{const o={};headers.forEach((h,j)=>o[h]=(r[j]||"").trim());o._line=i+2;return o}).filter(o=>Object.values(o).some(v=>String(v).trim()));
}
const bulkFile=$("#bulkCsvFile"),bulkButton=$("#bulkImportBtn"),bulkResult=$("#bulkImportResult");
bulkFile?.addEventListener("change",async()=>{
 bulkRows=[];bulkButton.disabled=true;bulkResult.textContent="";
 const file=bulkFile.files?.[0];if(!file)return;
 if(file.size>2*1024*1024){bulkResult.textContent="حداکثر حجم فایل ۲ مگابایت است.";return}
 try{bulkRows=parseCSV(await file.text());bulkButton.disabled=!bulkRows.length;bulkResult.textContent=bulkRows.length+" ردیف برای بررسی آماده است. هنوز چیزی ثبت نشده."}
 catch(e){bulkResult.textContent="خطا در خواندن فایل: "+e.message}
});
bulkButton?.addEventListener("click",async()=>{
 if(!bulkRows.length||busy)return;
 if(!confirm("فقط اطلاعات واقعیِ دارای اجازه صاحب آگهی ثبت می‌شوند. "+bulkRows.length+" ردیف بررسی شود؟"))return;
 bulkButton.disabled=true;bulkButton.textContent="در حال بررسی و ثبت…";
 let inserted=0,failed=0,details=[];
 const allowed=["املاک","خودرو و موتور","استخدام","خانه و زندگی","موبایل و دیجیتال","خدمات","کشاورزی","خرید و فروش","سایر"];
 for(const row of bulkRows){
  const url=(row.source_url||"").split("#")[0].split("?")[0];
  const tokenId=url.replace(/\/$/,"").split("/").pop();
  let issue="";
  if(!/^https:\/\/(www\.)?divar\.ir\/v\/.+/i.test(url)||!tokenId||tokenId.length>200)issue="لینک رسمی آگهی معتبر نیست";
  else if((row.consent||"").toLowerCase()!=="true")issue="اجازه صاحب آگهی تأیید نشده";
  else if(!row.title||row.title.length<3||row.title.length>70)issue="عنوان نامعتبر";
  else if(!allowed.includes(row.category))issue="دسته‌بندی نامعتبر";
  else if(!row.seller||row.seller.length<2||row.seller.length>60)issue="نام آگهی‌دهنده نامعتبر";
  else if(!/^09[0-9]{9}$/.test(row.phone))issue="شماره موبایل نامعتبر";
  else if(!row.description||row.description.length>700)issue="توضیحات خالی یا بیش از حد مجاز";
  if(issue){failed++;details.push("ردیف "+row._line+": "+issue);continue}
  try{
   await api("/rest/v1/ads",{method:"POST",headers:{"Prefer":"return=minimal"},body:JSON.stringify({
    title:row.title,category:row.category,price:(row.price||"توافقی").slice(0,32),area:(row.area||"مرودشت").slice(0,80),
    description:row.description,seller:row.seller,phone:row.phone,details:{},source:"divar",
    external_id:tokenId,source_url:url,source_updated_at:new Date().toISOString(),status:"pending"
   })});
   inserted++;
  }catch(e){failed++;details.push("ردیف "+row._line+": "+(e.message.includes("23505")?"آگهی تکراری است":e.message.slice(0,180)))}
 }
 bulkResult.textContent="نتیجه: "+inserted+" آگهی در صف بررسی ثبت شد؛ "+failed+" ردیف رد شد."+(details.length?"\n"+details.slice(0,30).join("\n"):"");
 bulkRows=[];bulkFile.value="";bulkButton.textContent="بررسی و ثبت گروهی";bulkButton.disabled=true;await load();
});
