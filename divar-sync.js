// Divar city import control. Progress advances only when a category request has completed.
const divarSyncBtn = document.querySelector("#divarSyncBtn");
const syncLabels = ["عمومی","املاک","خودرو","موبایل و دیجیتال","خانه و زندگی","خدمات","استخدام","خرید و فروش","سایر"];
const faNum = n => Number(n||0).toLocaleString("fa-IR");
function syncProgressInit(){
 const box=document.querySelector("#divarSyncProgress");
 box.classList.remove("hidden");
 document.querySelector("#syncCompletion").classList.add("hidden");
 document.querySelector("#syncSpinner").classList.remove("done");
 document.querySelector("#syncProgressTitle").textContent="دریافت آگهی‌های مرودشت آغاز شد";
 document.querySelector("#syncProgressSubtitle").textContent="پیشرفت بر اساس پایان واقعی هر مرحله محاسبه می‌شود.";
 document.querySelector("#syncCurrentLabel").textContent="در حال آماده‌سازی…";
 document.querySelector("#syncStages").innerHTML=syncLabels.map((x,i)=>'<div class="sync-stage" data-sync-stage="'+i+'"><i>'+faNum(i+1)+'</i><span>'+x+'</span></div>').join("");
 syncProgressSet(0,0,"آماده شروع");
 ["syncScanned","syncInserted","syncUpdated","syncImages"].forEach(id=>document.querySelector("#"+id).textContent="۰");
}
function syncProgressSet(done,total,label){
 const pct=total>0?Math.round(done/total*100):0;
 document.querySelector("#syncRing").style.setProperty("--progress",pct);
 document.querySelector("#syncPercent").textContent=faNum(pct)+"٪";
 document.querySelector("#syncBar").style.width=pct+"%";
 document.querySelector("#syncStageCount").textContent=faNum(done)+" از "+faNum(total)+" مرحله";
 document.querySelector("#syncCurrentLabel").textContent=label;
}
function syncStageState(index,state){
 const el=document.querySelector('[data-sync-stage="'+index+'"]');
 if(!el)return;
 el.classList.remove("active","ok","fail");el.classList.add(state);
 if(state==="ok")el.querySelector("i").textContent="✓";
 if(state==="fail")el.querySelector("i").textContent="!";
}
function syncCounters(t){
 document.querySelector("#syncScanned").textContent=faNum(t.scanned);
 document.querySelector("#syncInserted").textContent=faNum(t.inserted);
 document.querySelector("#syncUpdated").textContent=faNum(t.updated);
 document.querySelector("#syncImages").textContent=faNum(t.images_saved);
}
divarSyncBtn?.addEventListener("click", async () => {
 if (!token) { toast("ابتدا با حساب مدیر وارد شوید."); return; }
 if (!confirm("آگهی‌های عمومی دیوار شهر مرودشت دریافت و برای بررسی وارد پنل شوند؟")) return;
 divarSyncBtn.disabled=true;
 divarSyncBtn.innerHTML='<span class="sync-spinner"></span><span>دریافت در حال اجراست…</span>';
 const output=document.querySelector("#divarSyncResult");
 const totals={scanned:0,inserted:0,updated:0,unchanged_or_non_pending:0,descriptions_fetched:0,specifications_fetched:0,categories_mapped:0,images_saved:0,images_missing_or_unavailable:0,errors:[],pending_divar_ads:0};
 const pageCount=syncLabels.length;
 let completed=0;
 syncProgressInit();
 try{
  for(let pageIndex=0;pageIndex<pageCount;pageIndex++){
   syncStageState(pageIndex,"active");
   document.querySelector("#syncProgressTitle").textContent="در حال دریافت آگهی‌ها";
   document.querySelector("#syncProgressSubtitle").textContent="مرحله "+faNum(pageIndex+1)+" از "+faNum(pageCount)+" · دسته "+syncLabels[pageIndex];
   syncProgressSet(completed,pageCount,"در حال دریافت دسته «"+syncLabels[pageIndex]+"»…");
   output.textContent="در حال پردازش دسته «"+syncLabels[pageIndex]+"»؛ لطفاً صفحه را نبندید.";
   let data=null,lastError=null;
   for(let attempt=0;attempt<2;attempt++){
    try{
     const response=await fetch(URL+"/functions/v1/divar-marvdasht-sync",{method:"POST",headers:{apikey:KEY,Authorization:"Bearer "+token,"Content-Type":"application/json"},body:JSON.stringify({pageIndex})});
     const raw=await response.text();let parsed={};
     try{parsed=raw?JSON.parse(raw):{}}catch{parsed={error:raw.slice(0,250)}}
     if(!response.ok)throw new Error(parsed.error||"HTTP "+response.status);
     data=parsed;break;
    }catch(error){lastError=error;if(attempt===0)await new Promise(resolve=>setTimeout(resolve,1200))}
   }
   completed++;
   if(!data){
    totals.errors.push("مرحله "+(pageIndex+1)+" ("+syncLabels[pageIndex]+"): "+(lastError?.message||"خطای نامشخص"));
    syncStageState(pageIndex,"fail");
   }else{
    for(const key of ["scanned","inserted","updated","unchanged_or_non_pending","descriptions_fetched","specifications_fetched","categories_mapped","images_saved","images_missing_or_unavailable"])totals[key]+=Number(data[key]||0);
    totals.pending_divar_ads=data.pending_divar_ads??totals.pending_divar_ads;
    if(Array.isArray(data.errors))totals.errors.push(...data.errors.map(x=>syncLabels[pageIndex]+": "+x));
    syncStageState(pageIndex,Array.isArray(data.errors)&&data.errors.length?"fail":"ok");
   }
   syncCounters(totals);
   syncProgressSet(completed,pageCount,"مرحله «"+syncLabels[pageIndex]+"» "+(data?"پایان یافت.":"با خطا متوقف شد."));
  }
  const success=totals.errors.length===0;
  document.querySelector("#syncProgressTitle").textContent=success?"دریافت آگهی‌ها با موفقیت کامل شد":"دریافت پایان یافت؛ نیازمند بررسی خطاها";
  document.querySelector("#syncProgressSubtitle").textContent=success?"تمام دسته‌های شهر مرودشت بررسی شدند.":"همه مراحل تلاش شدند؛ بعضی موارد به‌درستی دریافت نشدند.";
  document.querySelector("#syncSpinner").classList.add("done");
  const completion=document.querySelector("#syncCompletion");
  completion.classList.remove("hidden","warn");
  if(!success)completion.classList.add("warn");
  completion.textContent=success?"✓ دریافت ۹ مرحله کامل شد؛ آگهی‌های جدید در صف بررسی مدیر قرار گرفتند.":"⚠ عملیات به پایان رسید، اما "+faNum(totals.errors.length)+" خطا ثبت شد. موارد خطادار را بررسی کنید؛ آگهی‌های موفق حفظ شده‌اند.";
  output.textContent="شهر: مرودشت"+
   "\nآگهی‌های بررسی‌شده: "+totals.scanned+
   "\nآگهی‌های تازه ثبت‌شده: "+totals.inserted+
   "\nآگهی‌های به‌روزرسانی‌شده: "+totals.updated+
   "\nتوضیحات دریافت‌شده: "+totals.descriptions_fetched+
   "\nمشخصات اختصاصی دریافت‌شده: "+totals.specifications_fetched+
   "\nدسته‌بندی‌های تشخیص‌داده‌شده: "+totals.categories_mapped+
   "\nتکراری/بدون تغییر: "+totals.unchanged_or_non_pending+
   "\nعکس‌های ذخیره‌شده: "+totals.images_saved+
   "\nعکس‌های در دسترس نبود: "+totals.images_missing_or_unavailable+
   "\nدر انتظار بررسی: "+totals.pending_divar_ads+
   (totals.errors.length?"\nخطاها: "+totals.errors.slice(0,20).join(" | "):"\nتمام ۹ مرحله با موفقیت پایان یافت.");
  toast(success?"دریافت آگهی‌ها کامل شد.":"دریافت با چند خطا پایان یافت.");
  await load();
 }catch(error){
  document.querySelector("#syncProgressTitle").textContent="عملیات متوقف شد";
  document.querySelector("#syncProgressSubtitle").textContent="ارتباط قطع شد یا خطای پیش‌بینی‌نشده رخ داد.";
  document.querySelector("#syncSpinner").classList.add("done");
  const completion=document.querySelector("#syncCompletion");completion.classList.remove("hidden");completion.classList.add("warn");completion.textContent="خطا: "+error.message;
  output.textContent="دریافت انجام نشد: "+error.message;
  err("خطا در دریافت خودکار دیوار: "+error.message);
 }finally{
  divarSyncBtn.disabled=false;
  divarSyncBtn.innerHTML='<span class="sync-start-icon">↻</span><span>شروع دریافت دوباره آگهی‌ها</span>';
 }
});
