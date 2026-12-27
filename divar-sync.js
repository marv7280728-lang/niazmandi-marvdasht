// Divar city import control. Progress advances only when a category request has completed.
const divarSyncBtn = document.querySelector("#divarSyncBtn");
const syncLabels = ["عمومی","املاک","خودرو","موبایل و دیجیتال","خانه و زندگی","خدمات","استخدام","خرید و فروش","سایر"];
const faNum = n => Number(n||0).toLocaleString("fa-IR");
function syncProgressInit(){
 const box=document.querySelector("#divarSyncProgress");
 box.classList.remove("hidden");
 document.querySelector("#syncCompletion").classList.add("hidden");
 document.querySelector("#syncSpinner").classList.remove("done");
 document.querySelector("#syncProgressTitle").textContent="بروزرسانی آگهی‌های مرودشت آغاز شد";
 document.querySelector("#syncProgressSubtitle").textContent="آگهی‌های جدید، تغییرات و آگهی‌های حذف‌شده دیوار بررسی می‌شوند.";
 document.querySelector("#syncCurrentLabel").textContent="در حال آماده‌سازی…";
 document.querySelector("#syncStages").innerHTML=syncLabels.map((x,i)=>'<div class="sync-stage" data-sync-stage="'+i+'"><i>'+faNum(i+1)+'</i><span>'+x+'</span></div>').join("");
 syncProgressSet(0,0,"آماده شروع");
 ["syncScanned","syncInserted","syncUpdated","syncRemoved","syncImages"].forEach(id=>document.querySelector("#"+id).textContent="۰");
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
 document.querySelector("#syncRemoved").textContent=faNum(t.removed);
 document.querySelector("#syncImages").textContent=faNum(t.images_saved);
}
divarSyncBtn?.addEventListener("click", async () => {
 if (!token) { toast("ابتدا با حساب مدیر وارد شوید."); return; }
 if (!confirm("آگهی‌های جدید و تغییرکرده دریافت و آگهی‌های حذف‌شده دیوار پس از بررسی کامل از نیازمندی‌ها پاک شوند؟")) return;
 divarSyncBtn.disabled=true;
 divarSyncBtn.innerHTML='<span class="sync-spinner"></span><span>بروزرسانی در حال اجراست…</span>';
 const output=document.querySelector("#divarSyncResult");
 const totals={scanned:0,inserted:0,updated:0,removed:0,unchanged_or_non_pending:0,descriptions_fetched:0,specifications_fetched:0,categories_mapped:0,images_saved:0,images_missing_or_unavailable:0,errors:[],pending_divar_ads:0};
 const pageCount=syncLabels.length,runId=crypto.randomUUID(),runStartedAt=new Date().toISOString();
 let completed=0;
 syncProgressInit();
 try{
  for(let pageIndex=0;pageIndex<pageCount;pageIndex++){
   syncStageState(pageIndex,"active");
   document.querySelector("#syncProgressTitle").textContent="در حال بروزرسانی آگهی‌ها";
   document.querySelector("#syncProgressSubtitle").textContent="مرحله "+faNum(pageIndex+1)+" از "+faNum(pageCount)+" · دسته "+syncLabels[pageIndex];
   syncProgressSet(completed,pageCount,"در حال دریافت دسته «"+syncLabels[pageIndex]+"»…");
   output.textContent="در حال پردازش دسته «"+syncLabels[pageIndex]+"»؛ لطفاً صفحه را نبندید.";
   let categoryComplete=false;
   let categoryFailed=false;
   for(let chunkIndex=0;chunkIndex<80;chunkIndex++){
    try{
     const response=await fetch(URL+"/functions/v1/divar-marvdasht-sync",{method:"POST",headers:{apikey:KEY,Authorization:"Bearer "+token,"Content-Type":"application/json"},body:JSON.stringify({pageIndex,runId,runStartedAt})});
     const raw=await response.text();let data={};
     try{data=raw?JSON.parse(raw):{}}catch{data={error:raw.slice(0,250)}}
     if(!response.ok)throw new Error(data.error||"HTTP "+response.status);
     for(const key of ["scanned","inserted","updated","unchanged_or_non_pending","descriptions_fetched","specifications_fetched","categories_mapped","images_saved","images_missing_or_unavailable"])totals[key]+=Number(data[key]||0);
     totals.pending_divar_ads=data.pending_divar_ads??totals.pending_divar_ads;
     if(Array.isArray(data.errors)&&data.errors.length){
      totals.errors.push(...data.errors.map(x=>syncLabels[pageIndex]+": "+x));
      categoryFailed=true;
      break;
     }
     syncCounters(totals);
     if(data.complete===true){categoryComplete=true;break;}
     if(!Number.isInteger(data.next_offset)||data.next_offset<0){
      throw new Error("وضعیت ادامه دسته معتبر نیست.");
     }
     document.querySelector("#syncProgressSubtitle").textContent="مرحله "+faNum(pageIndex+1)+" از "+faNum(pageCount)+" · "+syncLabels[pageIndex]+" · "+faNum(data.next_offset)+" از "+faNum(data.total_items||0)+" آگهی";
     await new Promise(resolve=>setTimeout(resolve,300));
    }catch(error){
     totals.errors.push("مرحله "+(pageIndex+1)+" ("+syncLabels[pageIndex]+"): "+(error?.message||"خطای نامشخص"));
     categoryFailed=true;
     break;
    }
   }
   completed++;
   if(categoryComplete&&!categoryFailed){
    syncStageState(pageIndex,"ok");
    syncProgressSet(completed,pageCount,"مرحله «"+syncLabels[pageIndex]+"» کامل شد.");
   }else{
    syncStageState(pageIndex,"fail");
    if(!categoryFailed)totals.errors.push("دسته «"+syncLabels[pageIndex]+"» به سقف امن ۸۰ بخش رسید و کامل نشد.");
    syncProgressSet(completed,pageCount,"دسته «"+syncLabels[pageIndex]+"» ناقص ماند؛ عملیات متوقف شد.");
    break;
   }
   syncCounters(totals);
  }
  let success=totals.errors.length===0;
  if(success){
   document.querySelector("#syncProgressTitle").textContent="در حال نهایی‌سازی و تطبیق آگهی‌ها";
   document.querySelector("#syncProgressSubtitle").textContent="۹ دسته با موفقیت بررسی شدند؛ در حال حذف آگهی‌هایی که دیگر در دیوار نیستند…";
   syncProgressSet(pageCount,pageCount,"در حال تطبیق و پاک‌سازی آگهی‌های حذف‌شده…");
   const finalizeResponse=await fetch(URL+"/functions/v1/divar-marvdasht-sync",{method:"POST",headers:{apikey:KEY,Authorization:"Bearer "+token,"Content-Type":"application/json"},body:JSON.stringify({action:"finalize",runId,runStartedAt})});
   const finalizeRaw=await finalizeResponse.text();let finalizeData={};try{finalizeData=finalizeRaw?JSON.parse(finalizeRaw):{}}catch{finalizeData={error:finalizeRaw.slice(0,250)}}
   if(!finalizeResponse.ok)throw new Error(finalizeData.error||"نهایی‌سازی ناموفق بود: HTTP "+finalizeResponse.status);
   totals.removed=Number(finalizeData.removed||0);
   if(Number(finalizeData.image_cleanup_errors||0))totals.errors.push("پاک‌سازی "+finalizeData.image_cleanup_errors+" تصویر قدیمی با خطا روبه‌رو شد.");
  }
  if(!success){try{await fetch(URL+"/functions/v1/divar-marvdasht-sync",{method:"POST",headers:{apikey:KEY,Authorization:"Bearer "+token,"Content-Type":"application/json"},body:JSON.stringify({action:"abort",runId,runStartedAt})})}catch(_){}}
  document.querySelector("#syncProgressTitle").textContent=success?"بروزرسانی آگهی‌ها با موفقیت کامل شد":"بروزرسانی پایان یافت؛ پاک‌سازی انجام نشد";
  document.querySelector("#syncProgressSubtitle").textContent=success?"آگهی‌های جدید، تغییرات و موارد حذف‌شده دیوار همگام شدند.":"به‌دلیل خطا، هیچ آگهی قدیمی به‌صورت خودکار حذف نشد.";
  document.querySelector("#syncSpinner").classList.add("done");
  const completion=document.querySelector("#syncCompletion");
  completion.classList.remove("hidden","warn");
  if(!success)completion.classList.add("warn");
  completion.textContent=success?"✓ ۹ دسته کامل شد؛ "+faNum(totals.inserted)+" آگهی جدید، "+faNum(totals.updated)+" بروزرسانی و "+faNum(totals.removed)+" آگهی حذف‌شده از دیوار پاک‌سازی شد.":"⚠ "+faNum(totals.errors.length)+" خطا ثبت شد؛ برای جلوگیری از حذف اشتباهی، پاک‌سازی آگهی‌های قدیمی انجام نشد.";
  output.textContent="شهر: مرودشت"+
   "\nآگهی‌های بررسی‌شده: "+totals.scanned+
   "\nآگهی‌های تازه ثبت‌شده: "+totals.inserted+
   "\nآگهی‌های به‌روزرسانی‌شده: "+totals.updated+
   "\nآگهی‌های حذف‌شده از دیوار و پاک‌سازی‌شده: "+totals.removed+
   "\nتوضیحات دریافت‌شده: "+totals.descriptions_fetched+
   "\nمشخصات اختصاصی دریافت‌شده: "+totals.specifications_fetched+
   "\nدسته‌بندی‌های تشخیص‌داده‌شده: "+totals.categories_mapped+
   "\nتکراری/بدون تغییر: "+totals.unchanged_or_non_pending+
   "\nعکس‌های ذخیره‌شده: "+totals.images_saved+
   "\nعکس‌های در دسترس نبود: "+totals.images_missing_or_unavailable+
   "\nدر انتظار بررسی: "+totals.pending_divar_ads+
   (totals.errors.length?"\nخطاها: "+totals.errors.slice(0,20).join(" | "):"\nتمام ۹ مرحله با موفقیت پایان یافت.");
  toast(success?"بروزرسانی آگهی‌ها کامل شد.":"بروزرسانی ناقص بود؛ پاک‌سازی انجام نشد.");
  await load();
  if(success&&typeof window.startDivarBatchPhoneSync==="function"){
   document.querySelector("#divarContactBatchProgress").classList.remove("hidden");
   document.querySelector("#divarContactBatchProgress").textContent=success
    ?"همگام‌سازی آگهی‌ها کامل شد؛ دریافت گروهی شماره تماس‌ها آغاز می‌شود…"
    :"همگام‌سازی آگهی‌ها با چند خطا پایان یافت؛ آگهی‌های موجود مرودشت همچنان برای دریافت شماره بررسی می‌شوند…";
   setTimeout(()=>window.startDivarBatchPhoneSync(),350);
  }
 }catch(error){
  try{await fetch(URL+"/functions/v1/divar-marvdasht-sync",{method:"POST",headers:{apikey:KEY,Authorization:"Bearer "+token,"Content-Type":"application/json"},body:JSON.stringify({action:"abort",runId,runStartedAt})})}catch(_){}
  document.querySelector("#syncProgressTitle").textContent="عملیات متوقف شد";
  document.querySelector("#syncProgressSubtitle").textContent="ارتباط قطع شد یا خطای پیش‌بینی‌نشده رخ داد.";
  document.querySelector("#syncSpinner").classList.add("done");
  const completion=document.querySelector("#syncCompletion");completion.classList.remove("hidden");completion.classList.add("warn");completion.textContent="خطا: "+error.message;
  output.textContent="بروزرسانی انجام نشد: "+error.message;
  err("خطا در بروزرسانی خودکار دیوار: "+error.message);
 }finally{
  divarSyncBtn.disabled=false;
  divarSyncBtn.innerHTML='<span class="sync-start-icon">↻</span><span>بروزرسانی دوباره آگهی‌ها</span>';
 }
});
