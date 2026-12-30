(() => {
  "use strict";
  const $ = (s, r=document) => r.querySelector(s);
  const fa = n => Number(n || 0).toLocaleString("fa-IR");
  const safe = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const root = document.createElement("section");
  root.id = "adminCommandCenter";
  root.className = "command-center";
  const analytics = $("#analyticsPanel");
  if (!analytics) return;
  analytics.parentNode.insertBefore(root, analytics);
  root.innerHTML = [
    '<div class="cc-head"><div><span class="cc-eyebrow">MARVDASHT · ADMIN INTELLIGENCE</span><h2>مرکز فرماندهی مدیریت</h2><p>نمای زنده سلامت بازار، عملکرد آگهی‌ها و کیفیت خدمات</p></div><div class="cc-head-actions"><span id="ccUpdated">در انتظار داده‌ها…</span><button id="ccRefresh" type="button">بروزرسانی</button><button id="ccExport" type="button">خروجی CSV آگهی‌ها</button></div></div>',
    '<nav class="cc-tabs" aria-label="بخش‌های داشبورد"><button class="active" data-cc-tab="overview">نمای کلی</button><button data-cc-tab="visitors">رفتار بازدیدکنندگان</button><button data-cc-tab="market">عملکرد بازار</button><button data-cc-tab="quality">کیفیت و اعتماد</button><button data-cc-tab="operations">عملیات و همگام‌سازی</button></nav>',
    '<div class="cc-pane active" data-cc-pane="overview"><div class="cc-kpis"><article><small>کل آگهی‌ها</small><b id="ccTotal">—</b><span>موجود در پایگاه داده</span></article><article class="cc-pending"><small>در انتظار بررسی</small><b id="ccPending">—</b><span>نیازمند اقدام مدیر</span></article><article class="cc-approved"><small>منتشرشده</small><b id="ccApproved">—</b><span>آگهی‌های فعال در بازار</span></article><article class="cc-rejected"><small>ردشده</small><b id="ccRejected">—</b><span>آگهی‌های ردشده</span></article><article><small>ثبت آگهی در ۳۰ روز</small><b id="ccNewAds">—</b><span>ورودی جدید بازار</span></article><article><small>کاربران ثبت‌نامی در ۳۰ روز</small><b id="ccNewUsers">—</b><span>بر اساس رویداد ثبت‌نام</span></article><article><small>بازدید صفحه در ۳۰ روز</small><b id="ccPageViews">—</b><span>Page views</span></article><article><small>بازدید آگهی در ۳۰ روز</small><b id="ccAdViews">—</b><span>Ad detail views</span></article></div><div class="cc-grid"><article class="cc-card cc-span"><div class="cc-card-title"><div><b>نبض بازار در ۳۰ روز اخیر</b><small>روند بازدید صفحه، بازدید آگهی و تماس</small></div><span>داده ثبت‌شده</span></div><div id="ccTrend" class="cc-trend"><div class="cc-empty">در حال دریافت…</div></div><div class="cc-legend"><i class="l-page"></i>صفحه <i class="l-ad"></i>آگهی <i class="l-contact"></i>تماس</div></article><article class="cc-card"><div class="cc-card-title"><div><b>قیف تعامل کاربران</b><small>از بازدید تا اقدام تماس</small></div></div><div id="ccFunnel" class="cc-funnel"><div class="cc-empty">در حال دریافت…</div></div></article><article class="cc-card"><div class="cc-card-title"><div><b>صف رسیدگی مدیر</b><small>مواردی که اولویت اقدام دارند</small></div></div><div id="ccAttention" class="cc-list"></div></article></div></div>',
    '<div class="cc-pane" data-cc-pane="visitors"><div class="cc-visitors-toolbar"><div><b>ردیابی نشست‌ها و مسیر بازدید</b><small>شناسه مستعار؛ بدون IP، نام، شماره تماس یا متن جست‌وجو</small></div><select id="ccVisitorRange"><option value="7">۷ روز اخیر</option><option value="30" selected>۳۰ روز اخیر</option><option value="90">۹۰ روز اخیر</option></select><input id="ccVisitorSearch" type="search" placeholder="جست‌وجوی شناسه نشست"></div><div class="cc-kpis cc-kpis-small"><article><small>بازدیدکننده تقریبی</small><b id="ccVVisitors">—</b><span>شناسه مرورگر مستعار</span></article><article><small>نشست‌ها</small><b id="ccVSessions">—</b><span>تب‌ها و نشست‌های مرور</span></article><article><small>بازدید صفحه</small><b id="ccVPageViews">—</b><span>Page views</span></article><article><small>نمایش کارت آگهی</small><b id="ccVAdImpressions">—</b><span>Ad impressions</span></article><article><small>بازکردن جزئیات آگهی</small><b id="ccVAdViews">—</b><span>Detail opens</span></article><article><small>تعامل‌ها و کلیک‌ها</small><b id="ccVActions">—</b><span>ثبت رویداد تعامل</span></article></div><div class="cc-visitors-grid"><article class="cc-card"><div class="cc-card-title"><div><b>بازدیدکنندگان و نشست‌های اخیر</b><small>برای مشاهده مسیر، یک نشست را انتخاب کنید</small></div></div><div id="ccSessions" class="cc-session-list"><div class="cc-empty">در حال دریافت…</div></div></article><article class="cc-card"><div class="cc-card-title"><div><b>مسیر و جزئیات نشست انتخاب‌شده</b><small>ترتیب رویدادهای ثبت‌شده</small></div></div><div id="ccJourney" class="cc-journey"><div class="cc-empty">یک نشست را انتخاب کنید.</div></div></article><article class="cc-card"><div class="cc-card-title"><div><b>صفحه‌های پربازدید</b><small>بر اساس مسیر صفحه</small></div></div><div id="ccPages" class="cc-bars"></div></article><article class="cc-card"><div class="cc-card-title"><div><b>کلیک‌ها و تعاملات</b><small>حتی کلیک اتفاقی نیز به‌عنوان رویداد ثبت می‌شود</small></div></div><div id="ccActions" class="cc-bars"></div></article></div><p class="cc-note">این شناسه‌ها نام یا هویت واقعی افراد نیستند و ممکن است با پاک‌کردن داده مرورگر یا تعویض دستگاه تغییر کنند. کلیک ثبت‌شده لزوماً به معنی تماس موفق یا قصد قطعی کاربر نیست. اطلاعات تاریخی قبل از فعال‌شدن این نسخه، مسیر صفحه و مشخصات دستگاه را ندارند.</p></div>',
    '<div class="cc-pane" data-cc-pane="market"><div class="cc-grid"><article class="cc-card cc-span"><div class="cc-card-title"><div><b>ورودی و اثربخشی کمپین‌ها</b><small>تشخیص بازدیدهای کانال تلگرام، گوگل و سایر منابع؛ بر پایه نشست‌های ثبت‌شده</small></div></div><div class="cc-campaign-tools"><input id="ccTelegramLink" type="text" readonly aria-label="لینک ردیابی کانال تلگرام"><button id="ccCopyTelegram" type="button">کپی لینک مخصوص کانال تلگرام</button><span id="ccCampaignCopyStatus" role="status"></span></div><div id="ccCampaigns" class="cc-campaign-list"><div class="cc-empty">در انتظار داده‌ها…</div></div></article><article class="cc-card"><div class="cc-card-title"><div><b>ترکیب آگهی‌ها بر اساس منبع</b><small>نمونه ۱۰۰۰ آگهی تازه‌تر</small></div></div><div id="ccSources" class="cc-bars"></div></article><article class="cc-card"><div class="cc-card-title"><div><b>دسته‌بندی‌های بازار</b><small>نمونه آگهی‌های تازه‌تر</small></div></div><div id="ccCategories" class="cc-bars"></div></article><article class="cc-card cc-span"><div class="cc-card-title"><div><b>آگهی‌های پربازدید</b><small>۳۰ روز اخیر</small></div></div><div id="ccTopAds" class="cc-topads"></div></article></div></div>',
    '<div class="cc-pane" data-cc-pane="quality"><div class="cc-kpis cc-kpis-small"><article><small>گزارش‌های در انتظار</small><b id="ccReportsPending">—</b><span>نیازمند رسیدگی</span></article><article><small>گزارش‌های بررسی‌شده</small><b id="ccReportsDone">—</b><span>رسیدگی تکمیل‌شده</span></article><article><small>آگهی‌های منقضی</small><b id="ccExpired">—</b><span>در نمونه آگهی‌های تازه‌تر</span></article><article><small>آگهی‌های بدون تصویر</small><b id="ccNoImage">—</b><span>در نمونه آگهی‌های تازه‌تر</span></article></div><div class="cc-grid"><article class="cc-card"><div class="cc-card-title"><div><b>شاخص‌های کیفیت داده</b><small>بررسی نمونه ۱۰۰۰ آگهی تازه‌تر</small></div></div><div id="ccDataQuality" class="cc-list"></div></article><article class="cc-card"><div class="cc-card-title"><div><b>راهنمای تفسیر آمار</b><small>برای تصمیم‌گیری درست</small></div></div><p class="cc-note">کلیک تماس نشان‌دهنده قصد تماس است، نه تماس موفق. شناسه نشست معادل شخص یکتا نیست. آمار نمونه‌ای از آگهی‌ها با برچسب نمونه نمایش داده می‌شود و به کل پایگاه تعمیم داده نمی‌شود.</p><p class="cc-note">اگر رویدادی ثبت نشده باشد، عدد صفر نمایش داده می‌شود؛ خطای دریافت داده با پیام خطا مشخص خواهد شد.</p></article></div></div>',
    '<div class="cc-pane" data-cc-pane="operations"><div class="cc-kpis cc-kpis-small"><article><small>آخرین اجرای همگام‌سازی</small><b id="ccSyncState">—</b><span id="ccSyncTime">—</span></article><article><small>دسته‌های تکمیل‌شده</small><b id="ccSyncCategories">—</b><span>از ۹ دسته</span></article><article><small>آگهی بررسی‌شده در اجرا</small><b id="ccSyncScanned">—</b><span>طبق گزارش اجرای آخر</span></article><article><small>خطای اجرا</small><b id="ccSyncError">—</b><span>وضعیت کنترل‌شده</span></article></div><div class="cc-grid"><article class="cc-card cc-span"><div class="cc-card-title"><div><b>جزئیات آخرین اجرای دیوار</b><small>وضعیت پردازش دسته‌ها و ایمنی پاک‌سازی</small></div></div><div id="ccSyncDetail" class="cc-list"></div></article></div></div>',
    '<div id="ccError" class="cc-error" role="status" aria-live="polite"></div>'
  ].join("");

  function bridge() { return window.__adminConsole || null; }
  async function request(path, options={}) {
    const b=bridge(); if(!b || !b.getToken()) throw new Error("نشست مدیر فعال نیست.");
    const controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),15000);
    try {
      const response=await fetch(b.baseUrl+path,{...options,signal:controller.signal,headers:{...b.headers(),...(options.headers||{})}});
      const body=await response.text();
      if(!response.ok) throw new Error("HTTP "+response.status+" · "+body.slice(0,220));
      return {body:body?JSON.parse(body):null,headers:response.headers};
    } catch(error) {
      if(error?.name==="AbortError") throw new Error("مهلت پاسخ سرور برای "+path.split("?")[0]+" به پایان رسید (۱۵ ثانیه).");
      throw error;
    } finally {
      clearTimeout(timeout);
    }
  }
  async function exactCount(path) {
    const r=await request(path,{method:"HEAD",headers:{"Prefer":"count=exact","Range":"0-0"}});
    const cr=r.headers.get("content-range")||"";
    const m=cr.match(/\/(\d+)$/);
    return m?Number(m[1]):0;
  }
  async function sampleAds() {
    const r=await request("/rest/v1/ads?select=id,title,category,status,source,created_at,expires_at,image_paths,phone,seller,area&order=created_at.desc&limit=1000");
    return Array.isArray(r.body)?r.body:[];
  }
  function put(id,value){const el=$("#"+id,root);if(el)el.textContent=value;}
  function barList(id,items,labelKey,valueKey) {
    const el=$("#"+id,root); if(!el)return;
    if(!items.length){el.innerHTML='<div class="cc-empty">داده‌ای برای نمایش موجود نیست.</div>';return;}
    const max=Math.max(1,...items.map(x=>Number(x[valueKey]||0)));
    el.innerHTML=items.map(x=>'<div class="cc-bar-row"><div><span>'+safe(x[labelKey])+'</span><b>'+fa(x[valueKey])+'</b></div><i><span style="width:'+Math.max(2,Math.round(Number(x[valueKey]||0)/max*100))+'%"></span></i></div>').join("");
  }
  function trend(rows) {
    const el=$("#ccTrend",root); if(!rows.length){el.innerHTML='<div class="cc-empty">هنوز رویدادی در این بازه ثبت نشده است.</div>';return;}
    const W=700,H=190,L=35,R=10,T=12,B=28;
    const vals=rows.flatMap(x=>[+x.page_views||0,+x.ad_views||0,+x.contact_clicks||0]),max=Math.max(1,...vals);
    const x=i=>L+(W-L-R)*(rows.length===1?.5:i/(rows.length-1)),y=v=>T+(H-T-B)*(1-v/max);
    const path=k=>rows.map((r,i)=>(i?"L":"M")+x(i).toFixed(1)+" "+y(+r[k]||0).toFixed(1)).join(" ");
    const lines=[["page_views","#667eea"],["ad_views","#12a77a"],["contact_clicks","#e6a23c"]].map(([k,c])=>'<path d="'+path(k)+'" fill="none" stroke="'+c+'" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>').join("");
    const grid=[0,.25,.5,.75,1].map(v=>'<line x1="'+L+'" y1="'+y(max*v)+'" x2="'+(W-R)+'" y2="'+y(max*v)+'" stroke="#e8eeeb"/>').join("");
    el.innerHTML='<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="روند تعامل بازار">'+grid+lines+'</svg>';
  }
  function renderFunnel(t) {
    const views=Number(t.page_views||0),ad=Number(t.ad_views||0),contact=Number(t.contact_clicks||0),pct=(n,d)=>d?Math.min(100,Math.round(n/d*100)):0;
    $("#ccFunnel",root).innerHTML=[
      ["بازدید صفحه",views,100],["بازدید جزئیات آگهی",ad,pct(ad,views)],["کلیک تماس",contact,pct(contact,ad)]
    ].map(x=>'<div class="cc-funnel-row"><div><span>'+x[0]+'</span><b>'+fa(x[1])+'</b></div><i><span style="width:'+Math.max(x[1]?2:0,x[2])+'%"></span></i><small>'+fa(x[2])+'٪ نسبت به مرحله قبل</small></div>').join("");
  }
  let visitorData={sessions:[],events:[],pages:[],actions:[]};
  let selectedVisitorSession=null;
  const eventLabels={page_view:"بازدید صفحه",ad_impression:"نمایش کارت آگهی",ad_view:"بازکردن جزئیات آگهی",contact_click:"کلیک تماس",whatsapp_click:"کلیک واتساپ",search:"جست‌وجو",favorite:"علاقه‌مندی",heartbeat:"فعالیت دوره‌ای",nav_click:"کلیک ناوبری",category_click:"انتخاب دسته",share_click:"اشتراک‌گذاری",post_form_open:"باز کردن ثبت آگهی",account_open:"باز کردن حساب",filter_change:"تغییر فیلتر",sort_change:"تغییر مرتب‌سازی",compare_add:"مقایسه آگهی",report_open:"گزارش آگهی",chat_open:"شروع گفت‌وگو",account_action:"اقدام در حساب",ui_click:"کلیک رابط کاربری"};
  const stamp=s=>{try{return new Intl.DateTimeFormat("fa-IR",{dateStyle:"short",timeStyle:"short"}).format(new Date(s))}catch(_){return "—"}};
  function renderVisitorJourney(){
    const el=$("#ccJourney",root);if(!el)return;
    const s=visitorData.sessions.find(x=>x.session_id===selectedVisitorSession);
    if(!s){el.innerHTML='<div class="cc-empty">نشستی برای نمایش انتخاب نشده است.</div>';return;}
    const device={mobile:"موبایل",tablet:"تبلت",desktop:"رایانه",unknown:"نامشخص"}[s.device_type]||"نامشخص";
    const specs=[device,s.browser,s.os].filter(Boolean).join(" · ")||"مشخصات دستگاه ثبت نشده";
    const events=(visitorData.events||[]).filter(x=>x.session_id===selectedVisitorSession&&x.event_type!=="heartbeat").sort((a,b)=>new Date(a.created_at)-new Date(b.created_at));
    const screenEvent=events.find(x=>x.viewport_width&&x.viewport_height);
    const screen=screenEvent?screenEvent.viewport_width+" × "+screenEvent.viewport_height:"ثبت نشده";
    const timeline=events.length?events.slice(-100).map(e=>'<div class="cc-event-row"><time>'+safe(stamp(e.created_at))+'</time><b>'+safe(eventLabels[e.event_type]||e.event_type)+'</b><span>'+safe(e.action_label||e.page_path||"رویداد ثبت‌شده")+'</span><small>'+safe([e.page_title,e.page_path,e.ad_title?"آگهی: "+e.ad_title:"",e.metadata?.link_host?"مقصد: "+e.metadata.link_host:"",e.metadata?.utm_campaign?"کمپین: "+e.metadata.utm_campaign:"",e.metadata?.utm_source?"منبع کمپین: "+e.metadata.utm_source:""].filter(Boolean).join(" · ")||"مسیر قدیمی ثبت نشده")+'</small></div>').join(""):'<div class="cc-empty">برای این نشست رویداد جزئیات دیگری ثبت نشده است.</div>';
    el.innerHTML='<div class="cc-session-meta"><b>شناسه نشست: <code>'+safe(String(s.session_id||""))+'</code></b><span>دستگاه: '+safe(specs)+'</span><span>ورود: '+safe(stamp(s.first_seen))+' · آخرین فعالیت: '+safe(stamp(s.last_seen))+'</span><span>صفحه آغازین: '+safe(s.landing_path||"در داده‌های قدیمی ثبت نشده")+'</span><span>ارجاع‌دهنده: '+safe(s.referrer_host||"نامشخص")+'</span><span>اندازه صفحه: '+screen+'</span></div><div class="cc-event-list">'+timeline+'</div>';
  }
  function renderVisitorSessions(){
    const el=$("#ccSessions",root);if(!el)return;
    const q=String($("#ccVisitorSearch",root)?.value||"").trim().toLowerCase();
    const rows=(visitorData.sessions||[]).filter(s=>!q||String(s.session_id||"").toLowerCase().includes(q)||String(s.visitor_id||"").toLowerCase().includes(q));
    if(!rows.length){el.innerHTML='<div class="cc-empty">نشستی با این شناسه پیدا نشد.</div>';selectedVisitorSession=null;renderVisitorJourney();return;}
    if(!selectedVisitorSession||!rows.some(s=>s.session_id===selectedVisitorSession))selectedVisitorSession=rows[0].session_id;
    el.innerHTML=rows.map(s=>{
      const device={mobile:"موبایل",tablet:"تبلت",desktop:"رایانه",unknown:"نامشخص"}[s.device_type]||"دستگاه نامشخص";
      const short=String(s.session_id||"").slice(0,8);
      return '<button type="button" class="cc-session-row '+(s.session_id===selectedVisitorSession?"active":"")+'" data-session="'+safe(s.session_id)+'"><b>نشست '+safe(short)+'</b><span>'+safe([device,s.browser,s.os].filter(Boolean).join(" · ")||"مشخصات قدیمی ثبت نشده")+'</span><small>'+fa(s.page_views)+' صفحه · '+fa(s.ad_impressions)+' نمایش کارت · '+fa(s.ad_views)+' بازکردن · '+fa(s.actions)+' تعامل</small><time>'+safe(stamp(s.last_seen))+'</time><em>'+safe(s.landing_path||"مسیر قدیمی نامشخص")+'</em></button>';
    }).join("");
    renderVisitorJourney();
  }
  function renderVisitorAnalytics(data){
    visitorData=data||{sessions:[],events:[],pages:[],actions:[]};
    const t=visitorData.totals||{};
    put("ccVVisitors",fa(t.visitors));put("ccVSessions",fa(t.sessions));put("ccVPageViews",fa(t.page_views));put("ccVAdImpressions",fa(t.ad_impressions));put("ccVAdViews",fa(t.ad_views));put("ccVActions",fa(t.actions));
    renderVisitorSessions();
    renderCampaignAnalytics(visitorData);
    barList("ccPages",visitorData.pages||[],"page_path","views");
    barList("ccActions",(visitorData.actions||[]).map(x=>({event_type:eventLabels[x.event_type]||x.event_type,events:x.events})),"event_type","events");
  }
  function renderCampaignAnalytics(data){
    const el=$("#ccCampaigns",root);if(!el)return;
    const sessions=data.sessions||[],events=data.events||[],bySession=new Map();
    events.forEach(e=>{const id=e.session_id;if(!id)return;if(!bySession.has(id))bySession.set(id,[]);bySession.get(id).push(e)});
    const groups=new Map();
    sessions.forEach(s=>{
      const rows=(bySession.get(s.session_id)||[]).slice().sort((a,b)=>new Date(a.created_at)-new Date(b.created_at));
      const first=rows.find(e=>e.event_type==="page_view")||rows[0]||{};
      const m=first.metadata&&typeof first.metadata==="object"?first.metadata:{};
      const source=String(m.utm_source||"").slice(0,80),medium=String(m.utm_medium||"").slice(0,80),campaign=String(m.utm_campaign||"").slice(0,80),content=String(m.utm_content||"").slice(0,80);
      const ref=String(first.referrer_host||s.referrer_host||"").slice(0,120);
      const label=source?[source,medium,campaign,content].filter(Boolean).join(" / "):ref||"مستقیم / بدون برچسب کمپین";
      const key=source?[source,medium,campaign,content].join("|"):ref||"direct";
      if(!groups.has(key))groups.set(key,{label,sessions:0,page_views:0,ad_impressions:0,ad_views:0,contact_clicks:0,whatsapp_clicks:0});
      const g=groups.get(key);g.sessions++;
      rows.forEach(e=>{if(Object.prototype.hasOwnProperty.call(g,e.event_type))g[e.event_type]++});
    });
    const rows=[...groups.values()].sort((a,b)=>b.sessions-a.sessions).slice(0,12);
    if(!rows.length){el.innerHTML='<div class="cc-empty">هنوز نشست قابل‌تحلیلی در این بازه ثبت نشده است.</div>';return;}
    const max=Math.max(1,...rows.map(x=>x.sessions));
    el.innerHTML='<div class="cc-campaign-sample">تحلیل '+fa(sessions.length)+' نشست اخیرِ برگشتی از گزارش جزئیات؛ این جدول آمار کل سایت نیست.</div>'+rows.map(x=>'<div class="cc-campaign-row"><div class="cc-campaign-heading"><b>'+safe(x.label)+'</b><strong>'+fa(x.sessions)+' نشست</strong></div><i><span style="width:'+Math.max(2,Math.round(x.sessions/max*100))+'%"></span></i><small>'+fa(x.page_views)+' صفحه · '+fa(x.ad_impressions)+' نمایش کارت · '+fa(x.ad_views)+' جزئیات · '+fa(x.contact_clicks+x.whatsapp_clicks)+' کلیک تماس/واتساپ</small></div>').join("");
  }
  let refreshInFlight=false;
  async function refresh() {
    const b=bridge(); if(!b || !b.getToken() || document.hidden || refreshInFlight) return;
    refreshInFlight=true;
    const refreshBtn=$("#ccRefresh",root); if(refreshBtn){refreshBtn.disabled=true;refreshBtn.textContent="در حال بروزرسانی…";}
    $("#ccError",root).textContent="";
    try {
      const to=new Date(),from=new Date(to);from.setDate(from.getDate()-29);const visitorDays=Number($("#ccVisitorRange",root)?.value||30);const visitorFrom=new Date(to);visitorFrom.setDate(visitorFrom.getDate()-(visitorDays-1));
      const jobs=await Promise.allSettled([
        exactCount("/rest/v1/ads?select=id"),
        exactCount("/rest/v1/ads?select=id&status=eq.pending"),
        exactCount("/rest/v1/ads?select=id&status=eq.approved"),
        exactCount("/rest/v1/ads?select=id&status=eq.rejected"),
        exactCount("/rest/v1/ads?select=id&created_at=gte."+encodeURIComponent(from.toISOString())),
        request("/rest/v1/rpc/admin_analytics",{method:"POST",body:JSON.stringify({p_from:from.toISOString(),p_to:to.toISOString(),p_bucket:"day"})}),
        request("/rest/v1/rpc/admin_analytics_detail",{method:"POST",body:JSON.stringify({p_from:visitorFrom.toISOString(),p_to:to.toISOString(),p_limit:80})}),
        exactCount("/rest/v1/ad_reports?select=id&status=eq.pending"),
        exactCount("/rest/v1/ad_reports?select=id&status=in.(reviewed,dismissed)"),
        sampleAds(),
        request("/functions/v1/divar-marvdasht-sync",{method:"POST",body:JSON.stringify({action:"status"})})
      ]);
      const failed=[];
      const val=(i,fallback)=>{const x=jobs[i];if(x.status==="fulfilled")return x.value;failed.push("درخواست "+(i+1)+": "+String(x.reason?.message||x.reason||"خطای نامشخص").slice(0,180));return fallback;};
      const total=val(0,0),pending=val(1,0),approved=val(2,0),rejected=val(3,0),newAds=val(4,0);
      const analytics=val(5,{body:{totals:{},series:[],top_ads:[]}});
      const visitorAnalytics=val(6,{body:{totals:{},sessions:[],events:[],pages:[],actions:[]}});
      const reportsPending=val(7,0),reportsDone=val(8,0),ads=val(9,[]),sync=val(10,{body:{found:false}});
      const requiredFailed=jobs.slice(0,5).some(x=>x.status==="rejected");
      const analyticsFailed=jobs[5].status==="rejected";
      const detailFailed=jobs[6].status==="rejected";
      if(requiredFailed||analyticsFailed||detailFailed||jobs[9].status==="rejected"){
        $("#ccError",root).textContent="برخی داده‌ها دریافت نشدند: "+failed.join(" | ");
      } else {
        $("#ccError",root).textContent="";
      }
      const d=analytics.body||{},t=d.totals||{};
      put("ccTotal",fa(total));put("ccPending",fa(pending));put("ccApproved",fa(approved));put("ccRejected",fa(rejected));put("ccNewAds",fa(newAds));
      put("ccNewUsers",fa(t.registered_users));put("ccPageViews",fa(t.page_views));put("ccAdViews",fa(t.ad_views));
      [[0,"ccTotal"],[1,"ccPending"],[2,"ccApproved"],[3,"ccRejected"],[4,"ccNewAds"]].forEach(([i,id])=>{if(jobs[i].status==="rejected")put(id,"خطا")});
      if(analyticsFailed)["ccNewUsers","ccPageViews","ccAdViews"].forEach(id=>put(id,"خطا"));

      trend(d.series||[]);renderFunnel(t);renderVisitorAnalytics(visitorAnalytics.body||{});
      const attention=[];
      if(pending)attention.push("تعداد "+fa(pending)+" آگهی در صف بررسی است.");
      if(reportsPending)attention.push("تعداد "+fa(reportsPending)+" گزارش تخلف باز است.");
      if(!pending&&!reportsPending)attention.push("در حال حاضر صف رسیدگی باز گزارش نشده است.");
      $("#ccAttention",root).innerHTML=attention.map(x=>'<div class="cc-list-item">'+safe(x)+'</div>').join("");
      const src=[{name:"ثبت مستقیم",count:ads.filter(a=>a.source!=="divar").length},{name:"دیوار",count:ads.filter(a=>a.source==="divar").length}];
      barList("ccSources",src,"name","count");
      const cats={};ads.forEach(a=>{cats[a.category||"بدون دسته"]=(cats[a.category||"بدون دسته"]||0)+1;});
      barList("ccCategories",Object.entries(cats).map(([category,count])=>({category,count})).sort((a,b)=>b.count-a.count).slice(0,9),"category","count");
      const tops=d.top_ads||[];
      $("#ccTopAds",root).innerHTML=tops.length?tops.slice(0,8).map((a,i)=>'<div class="cc-top-row"><b>'+fa(i+1)+'</b><span>'+safe(a.title)+'</span><strong>'+fa(a.views)+' بازدید</strong><small>'+fa(a.contacts)+' کلیک تماس</small></div>').join(""):'<div class="cc-empty">در این بازه آگهی پربازدیدی ثبت نشده است.</div>';
      put("ccReportsPending",fa(reportsPending));put("ccReportsDone",fa(reportsDone));
      const now=Date.now(),expired=ads.filter(a=>a.expires_at&&new Date(a.expires_at).getTime()<now).length,noImage=ads.filter(a=>!Array.isArray(a.image_paths)||!a.image_paths.length).length;
      put("ccExpired",fa(expired));put("ccNoImage",fa(noImage));
      $("#ccDataQuality",root).innerHTML=[
        "فاقد تصویر: "+fa(noImage)+" مورد در نمونه",
        "بدون شماره تماس: "+fa(ads.filter(a=>!a.phone).length)+" مورد در نمونه",
        "بدون محدوده: "+fa(ads.filter(a=>!a.area).length)+" مورد در نمونه",
        "تعداد آگهی بررسی‌شده در نمونه: "+fa(ads.length)
      ].map(x=>'<div class="cc-list-item">'+safe(x)+'</div>').join("");
      const run=sync.body?.found?sync.body:null;
      if(run){
        const done=Number(run.completed_categories||0);
        const scanned=Number(run.scanned||0);
        const stateLabel=run.status==="completed"?(run.cleanup_skipped_reason?"کامل؛ پاک‌سازی متوقف شد":"موفق"):run.status==="failed"?"ناموفق":"ناتمام";
        put("ccSyncState",stateLabel);
        put("ccSyncTime",new Intl.DateTimeFormat("fa-IR",{dateStyle:"medium",timeStyle:"short"}).format(new Date(run.started_at)));
        put("ccSyncCategories",fa(done));put("ccSyncScanned",fa(scanned));put("ccSyncError",run.has_errors?"دارد":"ندارد");
        $("#ccSyncDetail",root).innerHTML='<div class="cc-list-item">دسته‌های کامل: '+fa(done)+' از ۹</div><div class="cc-list-item">آگهی‌های بررسی‌شده: '+fa(scanned)+'</div><div class="cc-list-item">'+(run.cleanup_skipped_reason?"پاک‌سازی ایمن متوقف شد: "+safe(run.cleanup_skipped_reason):run.finalized_at?"پایان اجرا ثبت شده است.":"پایان نهایی ثبت نشده؛ پاک‌سازی خودکار نباید انجام شود.")+'</div>';
      } else {
        ["ccSyncState","ccSyncTime","ccSyncCategories","ccSyncScanned","ccSyncError"].forEach(id=>put(id,"داده موجود نیست"));
        $("#ccSyncDetail",root).textContent="سابقه اجرای همگام‌سازی در دسترس نیست.";
      }
      put("ccUpdated","آخرین بروزرسانی: "+new Intl.DateTimeFormat("fa-IR",{hour:"2-digit",minute:"2-digit",second:"2-digit"}).format(new Date()));
    } catch(e) {
      $("#ccError",root).textContent="بخشی از آمار دریافت نشد: "+e.message;
    } finally {
      refreshInFlight=false;
      if(refreshBtn){refreshBtn.disabled=false;refreshBtn.textContent="بروزرسانی";}
    }
  }
  root.addEventListener("click",e=>{
    const sessionButton=e.target.closest("[data-session]");
    if(sessionButton){selectedVisitorSession=sessionButton.dataset.session;renderVisitorSessions();return;}
    const tab=e.target.closest("[data-cc-tab]");
    if(tab){
      root.querySelectorAll("[data-cc-tab]").forEach(x=>x.classList.toggle("active",x===tab));
      root.querySelectorAll("[data-cc-pane]").forEach(x=>x.classList.toggle("active",x.dataset.ccPane===tab.dataset.ccTab));
    }
  });
  const telegramLink=new URL("./",location.href);telegramLink.search="";telegramLink.hash="";telegramLink.searchParams.set("utm_source","telegram");telegramLink.searchParams.set("utm_medium","owned_channel");telegramLink.searchParams.set("utm_campaign","marvdasht_ads_channel");telegramLink.searchParams.set("utm_content","channel_post");$("#ccTelegramLink",root).value=telegramLink.href;
  $("#ccCopyTelegram",root).addEventListener("click",async()=>{const status=$("#ccCampaignCopyStatus",root);try{await navigator.clipboard.writeText(telegramLink.href);status.textContent="لینک کپی شد؛ آن را در پست کانال قرار بده.";}catch(_){const input=$("#ccTelegramLink",root);input.focus();input.select();status.textContent="لینک انتخاب شد؛ آن را کپی کن.";}});
  $("#ccRefresh",root).addEventListener("click",refresh);
  $("#ccVisitorSearch",root).addEventListener("input",renderVisitorSessions);
  $("#ccVisitorRange",root).addEventListener("change",refresh);
  $("#ccExport",root).addEventListener("click",async()=>{
    try{
      const rows=await sampleAds();
      const cols=["title","category","status","source","price","area","seller","phone","created_at"];
      const csv=[cols.join(","),...rows.map(a=>cols.map(k=>'"'+String(a[k]??"").replace(/"/g,'""')+'"').join(","))].join("\r\n");
      const blob=new Blob(["\ufeff"+csv],{type:"text/csv;charset=utf-8"});
      const url=window.URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="niazmandi-marvdasht-ads-sample.csv";a.click();window.URL.revokeObjectURL(url);
    }catch(e){$("#ccError",root).textContent="خروجی آماده نشد: "+e.message;}
  });
  let interval=null,startupTimer=null;
  function stopPolling(){
    clearInterval(interval);
    interval=null;
  }
  function startPolling(){
    if(document.hidden||!bridge()?.getToken())return;
    stopPolling();
    interval=setInterval(refresh,300000);
  }
  function startWhenReady(){
    if(!bridge()?.getToken()) return false;
    if(document.hidden)stopPolling();
    else {void refresh();startPolling();}
    return true;
  }
  window.addEventListener("admin:ready",()=>{
    if(startWhenReady()){clearInterval(startupTimer);startupTimer=null;}
  });
  document.addEventListener("visibilitychange",()=>{
    if(document.hidden){stopPolling();return;}
    if(bridge()?.getToken()){void refresh();startPolling();}
  });
  window.addEventListener("admin:logout",()=>{
    stopPolling();
    clearInterval(startupTimer);
    startupTimer=null;
  });
  if(!startWhenReady()){
    startupTimer=setInterval(()=>{
      if(startWhenReady()){clearInterval(startupTimer);startupTimer=null;}
    },1000);
  }
})();