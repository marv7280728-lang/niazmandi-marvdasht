import "jsr:@supabase/functions-js/edge-runtime.d.ts";
const corsHeaders = {"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin"};
const CITY_URL = "https://divar.ir/s/marvdasht";
const CATEGORIES = [
  {path:"",category:"سایر"},{path:"/real-estate",category:"املاک"},{path:"/vehicles",category:"خودرو و موتور"},
  {path:"/electronic-devices",category:"موبایل و دیجیتال"},{path:"/home-kitchen",category:"خانه و زندگی"},
  {path:"/services",category:"خدمات"},{path:"/jobs",category:"استخدام"},{path:"/personal-goods",category:"خرید و فروش"},{path:"/tools-materials-equipment",category:"سایر"}
];
const ALLOWED_CATEGORIES = new Set(["املاک","خودرو و موتور","استخدام","خانه و زندگی","موبایل و دیجیتال","خدمات","کشاورزی","خرید و فروش","سایر"]);
const headers = {"User-Agent":"Mozilla/5.0 (compatible; MarvdashtListingsBot/1.2; +https://github.com/marv7280728-lang/niazmandi-marvdasht)","Accept-Language":"fa-IR,fa;q=0.9","Referer":"https://divar.ir/"};
const RETRYABLE_UPSTREAM_STATUSES = new Set([408,425,500,502,503,504,520,521,522,524,546]);
async function fetchWithRetry(input:RequestInfo|URL,init:RequestInit={},options:{timeoutMs?:number;maxAttempts?:number}={}):Promise<Response>{
 const method=String(init.method||"GET").toUpperCase();
 const safeRead=method==="GET"||method==="HEAD";
 const timeoutMs=options.timeoutMs??(safeRead?8000:12000);
 const maxAttempts=safeRead?Math.max(1,Math.min(3,options.maxAttempts??2)):1;
 let lastError:unknown;
 for(let attempt=1;attempt<=maxAttempts;attempt++){
  try{
   const response=await fetch(input,{...init,signal:AbortSignal.timeout(timeoutMs)});
   if(!safeRead||!RETRYABLE_UPSTREAM_STATUSES.has(response.status)||attempt===maxAttempts)return response;
   try{await response.body?.cancel();}catch{}
   console.warn("Transient upstream HTTP "+response.status+"; retry "+(attempt+1)+"/"+maxAttempts+" after bounded delay.");
  }catch(error){
   lastError=error;
   if(!safeRead||attempt===maxAttempts)throw error;
   console.warn("Transient upstream network/timeout failure; retry "+(attempt+1)+"/"+maxAttempts+".");
  }
  await new Promise(resolve=>setTimeout(resolve,350*attempt));
 }
 if(lastError instanceof Error)throw lastError;
 throw new Error("Upstream request failed after bounded retries.");
}
function normalizeIranPhone(value:string):string|null {
 const digits=String(value||"")
  .replace(/[۰-۹]/g,c=>String("۰۱۲۳۴۵۶۷۸۹".indexOf(c)))
  .replace(/[٠-٩]/g,c=>String("٠١٢٣٤٥٦٧٨٩".indexOf(c)))
  .replace(/\D/g,"");
 let normalized=digits;
 if(normalized.startsWith("0098"))normalized="0"+normalized.slice(4);
 else if(normalized.startsWith("98")&&normalized.length===12)normalized="0"+normalized.slice(2);
 else if(normalized.length===10&&normalized.startsWith("9"))normalized="0"+normalized;
 return /^09[0-9]{9}$/.test(normalized)?normalized:null;
}

// Accept a phone number only when the public Divar post response explicitly renders
// it as a visible contact row. Never inspect private/authenticated contact endpoints.
function extractPublicDivarPhone(data:any):string|null {
 const sections=Array.isArray(data?.sections)?data.sections:[];
 const publicLabels=new Set(["شماره تماس","شماره تلفن","شماره موبایل","شماره همراه","موبایل","تلفن"]);
 for(const section of sections){
  const widgets=Array.isArray(section?.widgets)?section.widgets:[];
  for(const widget of widgets){
   if(widget?.widget_type!=="UNEXPANDABLE_ROW")continue;
   const row=widget?.data||{};
   const label=clean(String(row.title||""));
   if(!publicLabels.has(label))continue;
   const phone=normalizeIranPhone(String(row.value||""));
   if(phone)return phone;
  }
 }
 return null;
}
function decodeEntities(value:string):string {
 const named:Record<string,string>={nbsp:" ",amp:"&",quot:'"',apos:"'",lt:"<",gt:">",zwnj:"\u200c",zwj:"\u200d"};
 return value.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi,(whole,entity:string)=>{
  if(entity[0]==="#"){const hex=entity[1]?.toLowerCase()==="x";const n=Number.parseInt(entity.slice(hex?2:1),hex?16:10);return Number.isFinite(n)&&n>=0&&n<=0x10ffff?String.fromCodePoint(n):" ";}
  return named[entity.toLowerCase()]??" ";
 });
}
function clean(value:string):string {
 return decodeEntities(String(value||"")).replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi," ").replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi," ").replace(/<[^>]*>/g," ").replace(/[\u200b\u200d\u200e\u200f\uFEFF]/g,"").replace(/\s+/g," ").trim();
}
function safeDetails(input:Record<string,string>):Record<string,string> {
 const out:Record<string,string>={};
 for(const [key,value] of Object.entries(input||{}).slice(0,20)){
  const k=clean(String(key)).slice(0,80),v=clean(String(value)).slice(0,300);
  if(k&&v)out[k]=v;
 }
 while(Object.keys(out).length&&new TextEncoder().encode(JSON.stringify(out)).length>7800){const last=Object.keys(out).pop();if(last)delete out[last];}
 return out;
}
function categoryFor(text:string,fallback:string):string {
 const t=text.toLocaleLowerCase("fa");
 if(/استخدام|کارمند|نیروى? کار|نیروی کار|شغل|منشی|کارگر|همکار|حقوق ماهانه/.test(t))return "استخدام";
 if(/پراید|پژو|سمند|دنا|تارا|تیبا|ساینا|شاهین|خودرو|موتورسیکلت|موتور سیکلت|مینی کراس|لنت ترمز|قطعات خودرو|یدکى خودرو|یدکی خودرو|لاستیک خودرو|باتری خودرو/.test(t))return "خودرو و موتور";
 if(/موبایل|گوشی|لپ.?تاپ|کامپیوتر|رایانه|پرینتر|اسکنر|چاپگر|کپی|فکس|تبلت|مانیتور|پلی.?استیشن|ایکس.?باکس|قطعات کامپیوتر|تجهیزات شبکه/.test(t))return "موبایل و دیجیتال";
 if(/آپارتمان|ویلا|زمین مسکونی|زمین تجاری|مغازه|ملک|مسکن|رهن|اجاره|دفتر کار|خانه ویلایی|باغچه|سوله/.test(t))return "املاک";
 if(/کود|سم کشاورزی|بذر|تراکتور|کمباین|ادوات کشاورزی|نهاده کشاورزی|محصول کشاورزی|پیاز|گندم|جو|ذرت|چغندر|باگاس|کاه/.test(t))return "کشاورزی";
 if(/مبل|یخچال|فرش|اجاق|ظرف|آشپزخانه|ماشین لباسشویی|جاروبرقی|تلویزیون|میز ناهارخورى|سرویس خواب/.test(t))return "خانه و زندگی";
 if(/تعمیر|نصب|جوشکارى|جوشکاری|لوله.?کشی|برقکار|قالیشویی|باربری|خدمات فنی|سرویس کولر/.test(t))return "خدمات";
 if(/لوازم آرایشی|پوشاک|لباس|کفش|کیف|زیورآلات|طلا|النگو|ساعت|اسباب.?بازی/.test(t))return "خرید و فروش";
 return fallback;
}
function categoryFromDivar(data:any,fallback:string,title:string):string {
 const slug=String(data.category||data.seo?.post_seo_schema?.category||"").toLowerCase();
 const crumbs=(data.seo?.bread_crumb||[]).map((x:any)=>clean(x.name||"")).join(" ");
 const s=slug+" "+crumbs+" "+title;
 if(/real[-_ ]?estate|property|املاک|مسکن|آپارتمان|زمین/.test(s))return "املاک";
 if(/vehicles|vehicle|cars|car-|motorcycle|motorbike|خودرو|موتور سیکلت/.test(s))return "خودرو و موتور";
 if(/jobs|employment|job-|استخدام|شغل/.test(s))return "استخدام";
 if(/services|service-|خدمات/.test(s))return "خدمات";
 if(/agri|farm|agriculture|کشاورزی|نهاده/.test(s))return "کشاورزی";
 if(/electronic-devices|mobile|computer|printer|scaner|scanner|digital|موبایل|رایانه|پرینتر|اسکنر/.test(s))return "موبایل و دیجیتال";
 if(/home-kitchen|home-appliance|furniture|خانه و زندگی|لوازم خانه/.test(s))return "خانه و زندگی";
 if(/personal|fashion|clothing|personal-goods|خرید و فروش|پوشاک/.test(s))return "خرید و فروش";
 return categoryFor(s,fallback);
}
function imageCandidate(chunk:string):string|null {
 const tags=chunk.match(/<img\b[^>]*>/gi)||[];
 for(const tag of tags){
  const values:string[]=[];
  for(const key of ["data-src","data-lazy-src","data-original","src"]){
   const m=tag.match(new RegExp("\\b"+key+"\\s*=\\s*([\"'])(.*?)\\1","i"));
   if(m?.[2])values.push(m[2]);
  }
  const ss=tag.match(/\bsrcset\s*=\s*(["'])(.*?)\1/i);
  if(ss?.[2])values.push(...ss[2].split(",").map(x=>x.trim().split(/\s+/)[0]).reverse());
  for(let raw of values){
   raw=decodeEntities(raw).replace(/\\\//g,"/").trim();
   if(!raw||raw.startsWith("data:")||raw.startsWith("blob:"))continue;
   try{
    const u=new URL(raw,CITY_URL);
    if(u.protocol!=="https:")continue;
    const host=u.hostname.toLowerCase();
    if(!(host==="divarcdn.com"||host.endsWith(".divarcdn.com")||host==="divar.ir"||host.endsWith(".divar.ir")))continue;
    return u.toString();
   }catch{}
  }
 }
 return null;
}
async function saveImageUrl(src:string,adId:string,externalId:string,index:number,baseUrl:string,service:string):Promise<string|null>{
 if(!src)return null;
 try{
  const u=new URL(src);const host=u.hostname.toLowerCase();
  if(u.protocol!=="https:"||!(host==="divarcdn.com"||host.endsWith(".divarcdn.com")))return null;
  const r=await fetchWithRetry(u.toString(),{headers},{timeoutMs:5000,maxAttempts:2});
  if(r.status===429)throw new Error("DIVAR_RATE_LIMIT_429");
  if(!r.ok)return null;
  const mime=(r.headers.get("content-type")||"").split(";")[0].toLowerCase();
  const ext=mime==="image/webp"?"webp":mime==="image/png"?"png":mime==="image/jpeg"?"jpg":null;
  if(!ext)return null;
  const bytes=new Uint8Array(await r.arrayBuffer());
  if(!bytes.length||bytes.length>5*1024*1024)return null;
  const path=adId+"/"+externalId+"-"+index+"."+ext;
  const put=await fetchWithRetry(baseUrl+"/storage/v1/object/ad-images/"+path,{method:"POST",headers:{apikey:service,Authorization:"Bearer "+service,"Content-Type":mime,"x-upsert":"true","cache-control":"31536000"},body:bytes},{timeoutMs:12000,maxAttempts:1});
  if(!put.ok)throw new Error("storage "+put.status+" "+(await put.text()).slice(0,120));
  return path;
 }catch(e){if(e instanceof Error&&e.message==="DIVAR_RATE_LIMIT_429")throw e;return null;}
}
async function fetchDivarDetail(token:string):Promise<{title:string;description:string;price:string;area:string;category:string;details:Record<string,string>;images:string[];phone:string|null}|null>{
 try{
  const r=await fetchWithRetry("https://api.divar.ir/v8/posts-v2/web/"+encodeURIComponent(token),{headers},{timeoutMs:7000,maxAttempts:2});
  if(r.status===429)throw new Error("DIVAR_RATE_LIMIT_429");
  if(!r.ok)return null;
  const data=await r.json();const out={title:"",description:"",price:"",area:"",category:"",details:{} as Record<string,string>,images:[] as string[],phone:null as string|null};let pendingKey:string|undefined;
  for(const section of (data.sections||[])){
   for(const widget of (section.widgets||[])){
    const d=widget.data||{};
    if(widget.widget_type==="LEGEND_TITLE_ROW"&&d.title)out.title=clean(d.title).slice(0,70);
    if(widget.widget_type==="EXPANDABLE_SECTION"&&d.title&&!out.area){
     const m=clean(d.title).match(/در\s+مرودشت[،,]?\s*(.+?)(?:\s*·|$)/);
     if(m)out.area=clean(m[1]).slice(0,80);
    }
    if(widget.widget_type==="DESCRIPTION_ROW"&&section.section_name==="DESCRIPTION"&&d.text)out.description=clean(d.text).slice(0,700);
    if(widget.widget_type==="IMAGE_CAROUSEL"&&Array.isArray(d.items)){
     for(const item of d.items){const u=item?.image?.url;if(typeof u==="string"&&u.startsWith("https://")&&!out.images.includes(u))out.images.push(u);}
    }
    if(section.section_name==="LIST_DATA"){
     if(widget.widget_type==="UNEXPANDABLE_ROW"&&d.title&&d.value){
      const k=clean(d.title),v=clean(d.value);
      if(k==="قیمت")out.price=v;
      else out.details[k]=v;
     }
     if(widget.widget_type==="DESCRIPTION_ROW"&&d.text)pendingKey=clean(d.text);
     if(widget.widget_type==="WRAPPER_ROW"&&pendingKey&&Array.isArray(d.chip_list?.chips)){
      const vals=d.chip_list.chips.map((x:any)=>clean(x.text)).filter(Boolean);
      if(vals.length)out.details[pendingKey]=vals.join("، ");
      pendingKey=undefined;
     }
    }
   }
  }
  // The source is the unauthenticated public post response; absent public rows mean no phone.
  out.phone=extractPublicDivarPhone(data);
  const seo=data.seo?.post_seo_schema||{};
  if(!out.title)out.title=clean(seo.name||"");
  if(!out.description)out.description=clean(seo.description||"").slice(0,700);
  out.category=categoryFromDivar(data,"",out.title);
  if(!out.price&&seo.offers?.price)out.price=Number(seo.offers.price).toLocaleString("en-US")+" تومان";
  if(!out.area)out.area=clean(data.seo?.web_info?.district_persian||"");
  if(!out.images.length&&seo.image)out.images.push(seo.image);
  out.images=out.images.filter((u:string)=>{try{const x=new URL(u);return x.protocol==="https:"&&(x.hostname==="divarcdn.com"||x.hostname.endsWith(".divarcdn.com"));}catch{return false;}}).slice(0,5);
  return out;
 }catch(e){if(e instanceof Error&&e.message==="DIVAR_RATE_LIMIT_429")throw e;return null;}
}
Deno.serve(async(req:Request)=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:corsHeaders});
 if(req.method!=="POST")return new Response("Method not allowed",{status:405,headers:corsHeaders});
 const auth=req.headers.get("Authorization")||"",key=req.headers.get("apikey")||"",url=Deno.env.get("SUPABASE_URL")!,service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
 if(!auth.startsWith("Bearer ")||!key)return Response.json({error:"Unauthorized"},{status:401,headers:corsHeaders});
 let payload:any;
 try{payload=JSON.parse(atob(auth.slice(7).split(".")[1].replace(/-/g,"+").replace(/_/g,"/")));}
 catch{return Response.json({error:"Invalid session"},{status:401,headers:corsHeaders});}
 // Browser admins retain their existing session flow. Scheduled jobs must present the exact
 // service-role JWT held in GitHub Actions secrets; never accept a caller-supplied role claim alone.
 const isAdmin=payload.role==="authenticated"&&payload.app_metadata?.role==="admin";
 const isInternal=payload.role==="service_role"; // verify_jwt=true validates the JWT signature at the Supabase gateway.
 if(!isAdmin&&!isInternal)return Response.json({error:"Admin or trusted scheduler authorization required"},{status:403,headers:corsHeaders});
 const client=(path:string,init:RequestInit={})=>fetchWithRetry(url+"/rest/v1/"+path,{...init,headers:{apikey:service,Authorization:"Bearer "+service,"Content-Type":"application/json",...(init.headers||{})}},{timeoutMs:String(init.method||"GET").toUpperCase()==="GET"?8000:12000,maxAttempts:2});
 const body=await req.json().catch(()=>({}));
 if(body?.action==="status"){
  const latest=await client("divar_sync_runs?select=started_at,completed_categories,category_scanned,has_errors,finalized_at,cleanup_skipped_reason&order=started_at.desc&limit=1");
  if(!latest.ok)return Response.json({error:"خواندن آخرین وضعیت همگام‌سازی ناموفق بود."},{status:500,headers:corsHeaders});
  const rows=await latest.json(),run=rows[0]||null;
  if(!run)return Response.json({found:false},{headers:corsHeaders});
  const completed=Array.isArray(run.completed_categories)?run.completed_categories:[];
  const scanned=Array.isArray(run.category_scanned)?run.category_scanned.reduce((sum:number,n:number)=>sum+Number(n||0),0):0;
  return Response.json({found:true,started_at:run.started_at,completed_categories:completed.length,scanned,has_errors:Boolean(run.has_errors),finalized_at:run.finalized_at,cleanup_skipped_reason:run.cleanup_skipped_reason||null,status:run.has_errors?"failed":run.finalized_at?"completed":"running"},{headers:corsHeaders});
 }
 const runId=String(body?.runId||"");
 const runStartedAt=String(body?.runStartedAt||"");
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(runId))return Response.json({error:"شناسه اجرای همگام‌سازی نامعتبر است."},{status:400,headers:corsHeaders});
 const startedMs=Date.parse(runStartedAt),age=Date.now()-startedMs;
 if(!Number.isFinite(startedMs)||age < -60000||age > 4*60*60*1000)return Response.json({error:"زمان اجرای همگام‌سازی معتبر نیست یا منقضی شده است."},{status:400,headers:corsHeaders});
 if(body?.action==="abort"){
  const abortLookup=await client("divar_sync_runs?select=run_id,finalized_at&run_id=eq."+runId+"&limit=1");
  if(!abortLookup.ok)return Response.json({error:"خواندن اجرای همگام‌سازی برای توقف ناموفق بود."},{status:500,headers:corsHeaders});
  const abortRows=await abortLookup.json();
  if(!abortRows[0])return Response.json({aborted:true,found:false},{headers:corsHeaders});
  if(!abortRows[0].finalized_at){
   const abortPatch=await client("divar_sync_runs?run_id=eq."+runId,{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify({has_errors:true,finalized_at:new Date().toISOString()})});
   if(!abortPatch.ok)return Response.json({error:"ثبت توقف همگام‌سازی ناموفق بود."},{status:500,headers:corsHeaders});
  }
  return Response.json({aborted:true},{headers:corsHeaders});
 }
 if(body?.action==="finalize"){
  const runRes=await client("divar_sync_runs?select=run_id,started_at,completed_categories,category_scanned,has_errors,finalized_at&run_id=eq."+runId+"&limit=1");
  if(!runRes.ok)return Response.json({error:"خواندن وضعیت همگام‌سازی ناموفق بود."},{status:500,headers:corsHeaders});
  const runRows=await runRes.json(),run=runRows[0];
  if(!run)return Response.json({error:"اجرای همگام‌سازی پیدا نشد."},{status:404,headers:corsHeaders});
  if(run.finalized_at)return Response.json({error:"این اجرا قبلاً نهایی شده است."},{status:409,headers:corsHeaders});
  if(Math.abs(Date.parse(run.started_at)-startedMs)>1000)return Response.json({error:"زمان شروع با شناسه اجرا مطابقت ندارد."},{status:409,headers:corsHeaders});
  const completed=new Set(Array.isArray(run.completed_categories)?run.completed_categories:[]);
  if(run.has_errors||CATEGORIES.some((_,i)=>!completed.has(i)))return Response.json({error:"همه ۹ دسته با موفقیت بررسی نشده‌اند؛ پاک‌سازی لغو شد.",completed_categories:[...completed],has_errors:run.has_errors},{status:409,headers:corsHeaders});
  const categoryScanned=Array.isArray(run.category_scanned)?run.category_scanned:Array(9).fill(0);
  const scannedTotal=categoryScanned.reduce((sum:number,n:number)=>sum+Number(n||0),0);
  const directCategoryIndexes=[1,2,3,4,5,6,7];
  const existingCategoriesRes=await client("ads?select=category&source_sync_managed=eq.true&limit=5000");
  if(!existingCategoriesRes.ok)return Response.json({error:"بررسی ایمنی دسته‌بندی‌ها ناموفق بود؛ پاک‌سازی لغو شد."},{status:500,headers:corsHeaders});
  const existingCategoryCounts=new Map<string,number>();
  for(const row of await existingCategoriesRes.json())existingCategoryCounts.set(String(row.category||""),(existingCategoryCounts.get(String(row.category||""))||0)+1);
  const emptyCategories=directCategoryIndexes.filter(i=>Number(categoryScanned[i]||0)===0&&(existingCategoryCounts.get(CATEGORIES[i].category)||0)>0).map(i=>CATEGORIES[i].category);
  if(emptyCategories.length){
   const reason="پاک‌سازی به‌علت دریافت صفر آگهی در دسته‌های دارای سابقه متوقف شد: "+[...new Set(emptyCategories)].join("، ");
   const safeFinalize=await client("divar_sync_runs?run_id=eq."+runId,{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify({finalized_at:new Date().toISOString(),cleanup_skipped_reason:reason})});
   if(!safeFinalize.ok)return Response.json({error:"ثبت توقف ایمن پاک‌سازی ناموفق بود."},{status:500,headers:corsHeaders});
   return Response.json({finalized:true,removed:0,cleanup_skipped:true,cleanup_skipped_reason:reason},{headers:corsHeaders});
  }
  const managedCountRes=await client("ads?select=id&source_sync_managed=eq.true&limit=5000");
  if(!managedCountRes.ok)return Response.json({error:"بررسی تعداد آگهی‌های قبلی ناموفق بود."},{status:500,headers:corsHeaders});
  const managedCount=(await managedCountRes.json()).length;
  const minimumExpected=Math.max(10,Math.ceil(managedCount*0.2));
  if(scannedTotal<minimumExpected)return Response.json({error:"تعداد آگهی‌های شناسایی‌شده غیرعادی کم است؛ برای جلوگیری از حذف اشتباهی پاک‌سازی لغو شد.",scanned_total:scannedTotal,minimum_expected:minimumExpected},{status:409,headers:corsHeaders});
  const cutoff=encodeURIComponent(run.started_at);
  const staleRes=await client("ads?select=id,image_paths&source_sync_managed=eq.true&source_updated_at=lt."+cutoff+"&limit=5000");
  if(!staleRes.ok)return Response.json({error:"شناسایی آگهی‌های حذف‌شده ناموفق بود: "+staleRes.status},{status:500,headers:corsHeaders});
  const stale=await staleRes.json();
  let removed=0,imagesRemoved=0,imageCleanupErrors=0;
  if(stale.length){
   const del=await client("ads?source_sync_managed=eq.true&source_updated_at=lt."+cutoff,{method:"DELETE",headers:{Prefer:"return=representation"}});
   if(!del.ok)return Response.json({error:"حذف آگهی‌های منقضی ناموفق بود: "+del.status+" "+(await del.text()).slice(0,180)},{status:500,headers:corsHeaders});
   const deletedRows=await del.json();removed=Array.isArray(deletedRows)?deletedRows.length:stale.length;
   for(const row of stale){
    for(const path of (Array.isArray(row.image_paths)?row.image_paths:[])){
     const safePath=String(path).split("/").map(encodeURIComponent).join("/");
     const imageDel=await fetch(url+"/storage/v1/object/ad-images/"+safePath,{method:"DELETE",headers:{apikey:service,Authorization:"Bearer "+service}});
     if(imageDel.ok||imageDel.status===404)imagesRemoved++;else imageCleanupErrors++;
    }
   }
  }
  const done=await client("divar_sync_runs?run_id=eq."+runId,{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify({finalized_at:new Date().toISOString()})});
  if(!done.ok)return Response.json({error:"ثبت پایان همگام‌سازی ناموفق بود."},{status:500,headers:corsHeaders});
  return Response.json({finalized:true,removed,images_removed:imagesRemoved,image_cleanup_errors:imageCleanupErrors},{headers:corsHeaders});
 }
 const pageIndex=Number.isInteger(body?.pageIndex)?Number(body.pageIndex):-1;
 if(pageIndex<0||pageIndex>=CATEGORIES.length)return Response.json({error:"pageIndex نامعتبر است."},{status:400,headers:corsHeaders});
 const runLookup=await client("divar_sync_runs?select=run_id,started_at,completed_categories,has_errors,finalized_at&run_id=eq."+runId+"&limit=1");
 if(!runLookup.ok)return Response.json({error:"خواندن وضعیت اجرای همگام‌سازی ناموفق بود."},{status:500,headers:corsHeaders});
 let runRows=await runLookup.json(),run=runRows[0];
 if(!run){
  if(pageIndex!==0)return Response.json({error:"اجرای همگام‌سازی باید از مرحله اول آغاز شود."},{status:409,headers:corsHeaders});
  const activeRes=await client("divar_sync_runs?select=run_id&finalized_at=is.null&has_errors=eq.false&started_at=gt."+encodeURIComponent(new Date(Date.now()-45*60*1000).toISOString())+"&limit=20");
  if(!activeRes.ok)return Response.json({error:"بررسی اجرای همگام‌سازی قبلی ناموفق بود."},{status:500,headers:corsHeaders});
  const active=await activeRes.json();
  if(active.some((x:any)=>x.run_id!==runId))return Response.json({error:"یک همگام‌سازی دیگر هنوز باز است؛ ابتدا همان اجرا را کامل کنید."},{status:409,headers:corsHeaders});
  const created=await client("divar_sync_runs",{method:"POST",headers:{Prefer:"return=minimal"},body:JSON.stringify({run_id:runId,started_at:new Date(startedMs).toISOString()})});
  if(!created.ok)return Response.json({error:"ثبت شروع همگام‌سازی ناموفق بود."},{status:500,headers:corsHeaders});
  run={run_id:runId,started_at:new Date(startedMs).toISOString(),completed_categories:[],has_errors:false,finalized_at:null};
 }else if(run.finalized_at)return Response.json({error:"این اجرای همگام‌سازی قبلاً بسته شده است."},{status:409,headers:corsHeaders});
 if(Math.abs(Date.parse(run.started_at)-startedMs)>1000)return Response.json({error:"زمان شروع با شناسه اجرا مطابقت ندارد."},{status:409,headers:corsHeaders});
 const page=CATEGORIES[pageIndex];
 const progressLookup=await client("divar_sync_category_progress?select=items,next_offset,scanned_count,complete&run_id=eq."+runId+"&page_index=eq."+pageIndex+"&limit=1");
 if(!progressLookup.ok)return Response.json({error:"خواندن پیشرفت دسته ناموفق بود."},{status:500,headers:corsHeaders});
 let progressRows=await progressLookup.json(),progress=progressRows[0];
 if(!progress){
  const listing=await fetchWithRetry(CITY_URL+page.path,{headers},{timeoutMs:10000,maxAttempts:2});
  if(listing.status===429)return Response.json({error:"DIVAR_RATE_LIMIT_429"},{status:429,headers:corsHeaders});
  if(!listing.ok)return Response.json({error:page.path+": HTTP "+listing.status},{status:502,headers:corsHeaders});
  const html=await listing.text();
  const anchors=html.split(/<a\b/i).slice(1).map(part=>{
   const close=part.search(/<\/a\s*>/i),chunk=close>=0?part.slice(0,close):part;
   const m=chunk.match(/\bhref\s*=\s*["']([^"']+)["']/i);
   return {chunk,href:decodeEntities(m?.[1]||"")};
  }).filter(x=>x.href.includes("/v/"));
  const items:any[]=[],seenTokens=new Set<string>();
  for(const item of anchors){
   const match=item.href.match(/\/v\/([^/?#]+)\/([A-Za-z0-9_-]{5,})/);
   if(!match)continue;
   const externalId=match[2];
   if(seenTokens.has(externalId))continue;
   seenTokens.add(externalId);
   const fullText=clean(item.chunk).slice(0,500);
   const h2=item.chunk.match(/<h2\b[^>]*>([\s\S]*?)<\/h2\s*>/i);
   const title=clean(h2?.[1]||fullText).slice(0,70);
   if(title.length<3)continue;
   const canonicalPath=item.href.startsWith("http")?new URL(item.href).pathname:item.href.split("?")[0];
   items.push({externalId,href:canonicalPath,title,fullText,imageCandidate:imageCandidate(item.chunk)});
  }
  const createProgress=await client("divar_sync_category_progress",{method:"POST",headers:{Prefer:"return=minimal"},body:JSON.stringify({
   run_id:runId,page_index:pageIndex,items,next_offset:0,scanned_count:0,complete:false
  })});
  if(!createProgress.ok)return Response.json({error:"ذخیره فهرست ثابت آگهی‌های دسته ناموفق بود: "+createProgress.status},{status:500,headers:corsHeaders});
  progress={items,next_offset:0,scanned_count:0,complete:false};
 }
 const allItems=Array.isArray(progress.items)?progress.items:[];
 const offset=Number(progress.next_offset||0);
 const CHUNK_SIZE=4;
 const chunk=allItems.slice(offset,offset+CHUNK_SIZE);
 let inserted=0,updated=0,unchanged=0,scanned=0,imagesSaved=0,imagesMissing=0,descriptionsFetched=0,specificationsFetched=0,categoriesMapped=0,contactsFound=0;
 const errors:string[]=[];
 try{
  for(const item of chunk){
   const externalId=String(item.externalId||"");
   const fullText=String(item.fullText||"");
   const title=String(item.title||"");
   if(!externalId||!item.href)continue;
   scanned++;
   const category=categoryFor(title+" "+fullText,page.category);
   const pm=fullText.match(/([۰-۹٠-٩0-9,٬.]+\s*(?:تومان|میلیارد|میلیون|هزار\s*تومان))/);
   const price=(pm?.[1]||"توافقی").slice(0,32);
   const am=fullText.match(/(?:در|محله)\s+([^·|]{2,30})/);
   const area=clean(am?.[1]||"مرودشت").slice(0,80);
   const detail=await fetchDivarDetail(externalId);
   const finalTitle=clean(detail?.title||title).slice(0,70);
   const finalPrice=clean(detail?.price||price).slice(0,32);
   const finalArea=clean(detail?.area||area).slice(0,80);
   const categoryCandidate=detail?.category||categoryFor(finalTitle+" "+fullText,page.category);
   const finalCategory=ALLOWED_CATEGORIES.has(categoryCandidate)?categoryCandidate:(ALLOWED_CATEGORIES.has(page.category)?page.category:"سایر");
   const finalDescription=clean(detail?.description||"آگهی عمومی منتشرشده در دیوار مرودشت.").slice(0,700);
   const rawDetails=detail?.details&&Object.keys(detail.details).length?detail.details:{"منبع آگهی":"دیوار","شهر منبع":"مرودشت"};
   const finalDetails=safeDetails(rawDetails);
   if(detail?.description&&detail.description.length>15)descriptionsFetched++;
   if(detail?.details&&Object.keys(detail.details).length)specificationsFetched++;
   if(finalCategory!==page.category)categoriesMapped++;
   // Reconcile contact data only after a successful public-detail response.
   // A successful response without a visible phone clears stale contact data; a fetch
   // failure is inconclusive and must preserve the last verified public number.
   const contactPatch=detail?{phone:detail.phone,contact_consent:Boolean(detail.phone),contact_consent_at:detail.phone?new Date().toISOString():null,contact_consent_by:null,contact_consent_source:detail.phone?"divar_support_authorization":null}:{};
   if(detail?.phone)contactsFound++;
   const patch={title:finalTitle,category:finalCategory,price:finalPrice,area:finalArea,description:finalDescription,details:finalDetails,source_updated_at:new Date(startedMs).toISOString(),expires_at:new Date(Date.now()+30*86400000).toISOString(),...contactPatch};
   const existingResponse=await client("ads?select=id,status,image_paths,source_sync_managed&source=eq.divar&external_id=eq."+encodeURIComponent(externalId)+"&limit=1");
   if(!existingResponse.ok)throw new Error(externalId+": lookup "+existingResponse.status+" "+(await existingResponse.text()).slice(0,120));
   const existing=await existingResponse.json();
   let adId:string|null=null,shouldSave=false;
   if(Array.isArray(existing)&&existing.length){
    adId=existing[0].id;
    if(existing[0].status==="pending"){
     const u=await client("ads?source=eq.divar&external_id=eq."+encodeURIComponent(externalId)+"&status=eq.pending",{method:"PATCH",headers:{Prefer:"return=representation"},body:JSON.stringify(patch)});
     if(u.ok){const rows=await u.json();if(Array.isArray(rows)&&rows.length)updated++;else unchanged++;}
     else throw new Error(externalId+": update "+u.status+" "+(await u.text()).slice(0,120));
    }else{
     const u=await client("ads?id=eq."+encodeURIComponent(adId),{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify(patch)});
     if(u.ok)updated++;else throw new Error(externalId+": metadata update "+u.status+" "+(await u.text()).slice(0,120));
    }
    shouldSave=!Array.isArray(existing[0].image_paths)||existing[0].image_paths.length===0;
   }else{
    const row={...patch,seller:"آگهی‌دهنده دیوار",phone:detail?.phone||null,icon:"📦",image_paths:[],status:"pending",source:"divar",source_sync_managed:true,external_id:externalId,source_url:"https://divar.ir"+String(item.href).split("?")[0]};
    const ins=await client("ads?select=id",{method:"POST",headers:{Prefer:"return=representation"},body:JSON.stringify([row])});
    if(ins.ok){const rows=await ins.json();if(Array.isArray(rows)&&rows.length){inserted++;adId=rows[0].id;shouldSave=true;}else unchanged++;}
    else{const raw=await ins.text();let msg=raw;try{const e=JSON.parse(raw);msg=[e.code,e.message,e.details].filter(Boolean).join(" | ")||raw;}catch{}throw new Error(externalId+": insert "+ins.status+" "+msg.slice(0,260));}
   }
   if(adId&&shouldSave){
    const sources=(detail?.images?.length?detail.images:[item.imageCandidate].filter(Boolean)).slice(0,5);
    const paths:string[]=[];
    for(let i=0;i<sources.length;i++){const p=await saveImageUrl(sources[i],adId,externalId,i,url,service);if(p)paths.push(p);}
    if(paths.length){const upd=await client("ads?id=eq."+encodeURIComponent(adId),{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify({image_paths:paths})});if(upd.ok)imagesSaved+=paths.length;else throw new Error(externalId+": image db "+upd.status);}
    else imagesMissing++;
   }
   await new Promise(resolve=>setTimeout(resolve,900));
  }
 }catch(e){
  errors.push(String(e).slice(0,220));
 }
 if(errors.length){
  const failedPatch=await client("divar_sync_runs?run_id=eq."+runId,{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify({has_errors:true})});
  if(!failedPatch.ok)return Response.json({error:"ثبت خطای دسته در دفتر همگام‌سازی ناموفق بود."},{status:500,headers:corsHeaders});
  return Response.json({city:"مرودشت",page_index:pageIndex,complete:false,next_offset:offset,total_items:allItems.length,scanned,inserted,updated,errors:errors.slice(0,12),note:"دسته متوقف شد؛ اجرا باید متوقف شود و پاک‌سازی انجام نمی‌شود."},{status:502,headers:corsHeaders});
 }
 const nextOffset=Math.min(offset+chunk.length,allItems.length);
 const isComplete=nextOffset>=allItems.length;
 const progressPatch=await client("divar_sync_category_progress?run_id=eq."+runId+"&page_index=eq."+pageIndex,{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify({
  next_offset:nextOffset,scanned_count:nextOffset,complete:isComplete,updated_at:new Date().toISOString()
 })});
 if(!progressPatch.ok)return Response.json({error:"ذخیره نقطه ادامه دسته ناموفق بود: "+progressPatch.status},{status:500,headers:corsHeaders});
 const runStateRes=await client("divar_sync_runs?select=completed_categories,category_scanned,has_errors&run_id=eq."+runId+"&limit=1");
 if(!runStateRes.ok)return Response.json({error:"خواندن وضعیت اجرای همگام‌سازی ناموفق بود."},{status:500,headers:corsHeaders});
 const runStateRows=await runStateRes.json(),runState=runStateRows[0]||{completed_categories:[],category_scanned:Array(9).fill(0),has_errors:false};
 const completedSet=new Set(Array.isArray(runState.completed_categories)?runState.completed_categories:[]);
 if(isComplete)completedSet.add(pageIndex);
 const categoryScanned=Array.isArray(runState.category_scanned)?[...runState.category_scanned]:Array(9).fill(0);
 categoryScanned[pageIndex]=nextOffset;
 const runPatch=await client("divar_sync_runs?run_id=eq."+runId,{method:"PATCH",headers:{Prefer:"return=minimal"},body:JSON.stringify({
  completed_categories:[...completedSet].sort((a,b)=>a-b),category_scanned:categoryScanned,has_errors:Boolean(runState.has_errors)
 })});
 if(!runPatch.ok)return Response.json({error:"ثبت وضعیت نهایی دسته ناموفق بود."},{status:500,headers:corsHeaders});
 const count=await client("ads?select=id&source=eq.divar&status=eq.pending&limit=1000");let pending:number|null=null;
 if(count.ok)pending=(await count.json()).length;else errors.push("pending count "+count.status);
 return Response.json({city:"مرودشت",page_index:pageIndex,page_count:CATEGORIES.length,page_path:page.path,complete:isComplete,next_offset:nextOffset,total_items:allItems.length,scanned,inserted,updated,unchanged_or_non_pending:unchanged,descriptions_fetched:descriptionsFetched,specifications_fetched:specificationsFetched,categories_mapped:categoriesMapped,images_saved:imagesSaved,images_missing_or_unavailable:imagesMissing,contacts_found:contactsFound,pending_divar_ads:pending,errors:errors.slice(0,12),note:"شماره فقط از فیلد تماس صریحاً درج‌شده در پاسخ عمومی آگهی خوانده می‌شود؛ داده پنهان یا نیازمند ورود دریافت نمی‌شود."},{headers:corsHeaders});
});