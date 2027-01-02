package ir.marvdasht.niazmandi

import android.Manifest
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.pm.PackageManager
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.net.Uri
import android.net.ConnectivityManager
import android.net.Network
import android.net.NetworkCapabilities
import android.net.NetworkRequest
import android.os.Bundle
import android.os.Build
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.Base64
import androidx.activity.ComponentActivity
import androidx.biometric.BiometricManager
import androidx.biometric.BiometricPrompt
import androidx.core.content.ContextCompat
import androidx.fragment.app.FragmentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.border
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.ui.graphics.Brush
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AccountCircle
import androidx.compose.material.icons.filled.Article
import androidx.compose.material.icons.filled.Report
import androidx.compose.material.icons.filled.AddCircle
import androidx.compose.material.icons.filled.ArrowBack
import androidx.compose.material.icons.filled.Favorite
import androidx.compose.material.icons.filled.Fingerprint
import androidx.compose.material.icons.filled.FilterList
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.Send
import androidx.compose.material.icons.filled.Share
import androidx.compose.material.icons.filled.Security
import androidx.compose.material.icons.filled.WifiOff
import androidx.compose.material3.*
import androidx.compose.material3.pulltorefresh.PullToRefreshBox
import androidx.compose.material3.pulltorefresh.rememberPullToRefreshState
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Shadow
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.draw.scale
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.animation.animateContentSize
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import kotlinx.coroutines.delay
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.coroutines.awaitCancellation
import kotlinx.coroutines.CancellationException
import androidx.compose.ui.layout.ContentScale
import coil.compose.AsyncImage
import androidx.compose.ui.res.painterResource
import androidx.compose.foundation.Image
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import org.json.JSONArray
import org.json.JSONObject
import java.io.ByteArrayOutputStream
import java.io.File
import java.security.MessageDigest
import java.net.HttpURLConnection
import java.net.URL
import java.security.KeyStore
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec
import java.util.concurrent.Executors

private const val API = "https://mtelrdfxpwokijvbijot.supabase.co"
private const val KEY = "sb_publishable_tA3ifS2Y60Fjtv7ELWaGLg_R_0hwvW4"
private const val AUTH_REDIRECT = "ir.marvdasht.niazmandi://auth-callback"
private const val AD_MESSAGE_NOTIFICATION_CHANNEL = "ad_messages"
private const val AD_MESSAGE_NOTIFICATION_ID = 4101

private fun ensureAdMessageNotificationChannel(context:Context) {
    if(Build.VERSION.SDK_INT>=Build.VERSION_CODES.O) {
        val manager=context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        val channel=NotificationChannel(AD_MESSAGE_NOTIFICATION_CHANNEL,"پیام‌های آگهی",NotificationManager.IMPORTANCE_HIGH).apply {
            description="اعلان پیام‌های جدید درباره آگهی‌های شما"
            lockscreenVisibility=Notification.VISIBILITY_PRIVATE
        }
        manager.createNotificationChannel(channel)
    }
}

private fun showAdMessageNotification(context:Context) {
    if(Build.VERSION.SDK_INT>=33 && ContextCompat.checkSelfPermission(context,Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED) return
    ensureAdMessageNotificationChannel(context)
    val openApp=Intent(context,MainActivity::class.java).apply { flags=Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP }
    val pending=PendingIntent.getActivity(context,AD_MESSAGE_NOTIFICATION_ID,openApp,PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
    val builder=if(Build.VERSION.SDK_INT>=Build.VERSION_CODES.O) Notification.Builder(context,AD_MESSAGE_NOTIFICATION_CHANNEL) else Notification.Builder(context)
    builder.setSmallIcon(android.R.drawable.ic_dialog_email)
        .setContentTitle("پیام جدید درباره آگهی")
        .setContentText("در نیازمندی‌های مرودشت پیام تازه‌ای دریافت کردید.")
        .setContentIntent(pending)
        .setAutoCancel(true)
        .setVisibility(Notification.VISIBILITY_PRIVATE)
    if(Build.VERSION.SDK_INT<Build.VERSION_CODES.O) builder.setPriority(Notification.PRIORITY_HIGH)
    (context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager).notify(AD_MESSAGE_NOTIFICATION_ID,builder.build())
}
private val GoldPrimary = Color(0xFFD4AF37)
private val GoldLight = Color(0xFFFFF1C2)
private val GoldDeep = Color(0xFF8B5E14)
private val SurfaceBlack = Color(0xFF111111)
private val SurfaceRaised = Color(0xFF191919)
private val BorderGold = Color(0xFF6B4D1A)
private val Pale = Color(0xFF080808)
private val Dark = Color(0xFFF5F0E3)
private val Ink = Color(0xFFD2CCBD)
private val Mint = Color(0xFF211807)
private val Amber = Color(0xFFB8860B)
private val GoldMetal = Brush.horizontalGradient(colorStops = arrayOf(0.00f to Color(0xFF70430B), 0.16f to Color(0xFFB8860B), 0.34f to Color(0xFFE6C65A), 0.48f to Color(0xFFFFF4C2), 0.58f to Color(0xFFD4AF37), 0.78f to Color(0xFFB8860B), 1.00f to Color(0xFF6E4B12)))
private val Cats = listOf("همه", "املاک", "خودرو و موتور", "استخدام", "خانه و زندگی", "موبایل و دیجیتال", "خدمات", "کشاورزی", "خرید و فروش", "سایر")

private data class Ad(val id:String, val title:String, val category:String, val price:String, val area:String, val description:String, val seller:String, val phone:String, val details:String, val detailsJson:String, val contactConsent:Boolean, val source:String, val sourceSyncManaged:Boolean, val status:String, val ownerId:String, val imageUrl:String, val imageUrls:List<String> = if(imageUrl.isBlank()) emptyList() else listOf(imageUrl), val imagePaths:List<String> = emptyList(), val imageUrlMap:Map<String,String> = emptyMap())
internal fun canDisplayPublicPhone(phone:String, consent:Boolean):Boolean =
    consent && phone.matches(Regex("09[0-9]{9}"))
internal fun hasAdPhoto(imagePaths:List<String>):Boolean = imagePaths.any { it.isNotBlank() }

private data class Session(val access:String, val refresh:String, val email:String, val userId:String)
private data class Conversation(val id:String,val adId:String,val title:String,val peer:String)
private data class ChatMessage(val id:String,val senderId:String,val body:String,val createdAt:String,val readAt:String)
private data class AdminReport(val id:String,val adId:String,val title:String,val category:String,val reason:String,val description:String,val createdAt:String)
internal fun suggestedQuestionsForCategory(category:String):List<String> = when(category) {
    "املاک" -> listOf("سند و وضعیت مالکیت ملک چگونه است؟","چه زمانی امکان بازدید حضوری وجود دارد؟","قیمت قابل مذاکره است؟")
    "خودرو و موتور" -> listOf("وضعیت بیمه و معاینه فنی چگونه است؟","امکان کارشناسی حضوری وجود دارد؟","سابقه تصادف یا رنگ‌شدگی دارد؟")
    "استخدام" -> listOf("شرح وظایف و ساعت کاری چیست؟","حقوق و مزایا چگونه محاسبه می‌شود؟","برای درخواست همکاری چه شرایطی لازم است؟")
    "خانه و زندگی","موبایل و دیجیتال","خرید و فروش" -> listOf("وضعیت سلامت و ایرادهای احتمالی کالا چیست؟","امکان بررسی حضوری قبل از خرید وجود دارد؟","قیمت نهایی قابل مذاکره است؟")
    "کشاورزی" -> listOf("برند، رقم یا مشخصات دقیق محصول چیست؟","تاریخ تولید و شرایط نگهداری چگونه است؟","امکان بازدید یا تحویل حضوری در مرودشت وجود دارد؟")
    "خدمات" -> listOf("محدوده و زمان ارائه خدمت کجاست؟","هزینه نهایی بر چه اساسی محاسبه می‌شود؟","نمونه‌کار یا سابقه مرتبط دارید؟")
    else -> listOf("آیا آگهی هنوز موجود است؟","امکان بررسی حضوری وجود دارد؟","قیمت نهایی قابل مذاکره است؟")
}

internal fun relatedAdScore(category:String,area:String,candidateCategory:String,candidateArea:String):Int {
    if(category.isBlank() || category!=candidateCategory) return 0
    return 5 + if(area.isNotBlank() && normalizeSearch(area)==normalizeSearch(candidateArea)) 3 else 0
}

internal fun classifyAdIntent(category:String,title:String,description:String,detailsJson:String):String {
    val details=runCatching { JSONObject(detailsJson) }.getOrDefault(JSONObject())
    val values=details.keys().asSequence().map { key -> key to normalizeSearch(details.optString(key,"")) }.toList()
    fun value(vararg keys:String)=values.firstOrNull { (key,_) -> keys.any { normalizeSearch(it)==normalizeSearch(key) } }?.second.orEmpty()
    val explicit=value("نوع آگهی","نوع درخواست","نوع فعالیت","نوع معامله","جهت آگهی")
    val text=normalizeSearch(listOf(title,description).joinToString(" "))
    fun has(vararg words:String)=words.any { normalizeSearch(it) in text }
    val deal=value("نوع معامله","deal")
    if(category=="املاک") {
        if(deal.contains("فروش")) return "sale"
        if(deal.contains("اجاره") || deal.contains("رهن")) return "rent"
        val rentEvidence=listOf("ودیعه","اجارهٔ ماهانه","ودیعه و اجاره").any { details.optString(it,"").isNotBlank() } || has("اجاره","رهن")
        val saleEvidence=listOf("قیمت کل","قیمت هر متر","قیمت کل ملک").any { details.optString(it,"").isNotBlank() } || has("فروش")
        if(rentEvidence && !saleEvidence) return "rent"
        if(saleEvidence && !rentEvidence) return "sale"
        return "unknown"
    }
    if(category=="استخدام") return when {
        explicit.contains("جویای کار") || has("جویای کار","متقاضی کار","آماده به کار","به دنبال کار","رزومه") -> "job_seeker"
        explicit.contains("استخدام") || has("استخدام","نیازمند نیرو","دعوت به همکاری","جذب نیرو","کارگر میپذیریم") || details.has("عنوان شغلی") || details.has("دستمزد") -> "hiring"
        else -> "unknown"
    }
    if(category=="خدمات") return when {
        explicit.contains("درخواست") || has("نیازمند خدمات","درخواست خدمات","به دنبال تعمیرکار","دنبال استادکار") -> "service_request"
        explicit.contains("ارائه") || has("ارائه خدمات","انجام خدمات","پذیرش سفارش","خدمات انجام میدهم") || details.has("نوع خدمت") || details.has("نوع خدمت آموزشی") -> "service_offer"
        else -> "service_offer"
    }
    return when {
        explicit.contains("رایگان") || has("رایگان","مجانی","بلاعوض") -> "free"
        explicit.contains("معاوضه") || has("معاوضه","تهاتر") -> "barter"
        explicit.contains("خرید") || has("خریدار","به دنبال خرید","خریداری میکنم","نیاز به خرید") -> "buy_request"
        explicit.contains("فروش") || has("فروشی","به فروش میرسد","فروشنده") -> "sell_offer"
        category in listOf("خرید و فروش","خودرو و موتور","خانه و زندگی","موبایل و دیجیتال","کشاورزی") -> "sell_offer"
        else -> "unknown"
    }
}

internal fun compatibleAdIntent(intent:String,candidateIntent:String):Boolean = intent==candidateIntent

internal fun relatedAdScore(
    category:String,title:String,description:String,detailsJson:String,area:String,price:String,
    candidateCategory:String,candidateTitle:String,candidateDescription:String,candidateDetailsJson:String,candidateArea:String,candidatePrice:String
):Int {
    if(category.isBlank() || category!=candidateCategory) return 0
    val intent=classifyAdIntent(category,title,description,detailsJson)
    val otherIntent=classifyAdIntent(candidateCategory,candidateTitle,candidateDescription,candidateDetailsJson)
    if(!compatibleAdIntent(intent,otherIntent)) return 0
    val a=runCatching{JSONObject(detailsJson)}.getOrDefault(JSONObject())
    val b=runCatching{JSONObject(candidateDetailsJson)}.getOrDefault(JSONObject())
    val subtypeKeys=when(category) {
        "املاک" -> listOf("نوع ملک")
        "خودرو و موتور" -> listOf("نوع وسیله","نوع خودرو")
        "خانه و زندگی" -> listOf("نوع کالا")
        "موبایل و دیجیتال" -> listOf("نوع دستگاه")
        "کشاورزی" -> listOf("گروه محصول","محصول یا نهاده")
        "خرید و فروش" -> listOf("گروه کالا")
        "خدمات" -> listOf("نوع خدمت")
        "استخدام" -> listOf("عنوان شغلی")
        else -> emptyList()
    }
    for(key in subtypeKeys) {
        val left=normalizeSearch(a.optString(key,"")); val right=normalizeSearch(b.optString(key,""))
        if(left.isNotBlank() && right.isNotBlank() && left!=right) return 0
    }
    var score=10
    if(area.isNotBlank() && normalizeSearch(area)==normalizeSearch(candidateArea)) score+=4
    val leftPrice=parseToman(price);val rightPrice=parseToman(candidatePrice)
    if(leftPrice!=null && rightPrice!=null && leftPrice>0 && rightPrice>0) {
        val ratio=maxOf(leftPrice,rightPrice).toDouble()/minOf(leftPrice,rightPrice).toDouble()
        if(ratio<=1.5) score+=3 else if(ratio<=2.5) score+=1
    }
    val leftTokens=normalizeSearch(listOf(title,description).joinToString(" ")).split(" ").filter{it.length>2}.toSet()
    val rightTokens=normalizeSearch(listOf(candidateTitle,candidateDescription).joinToString(" ")).split(" ").filter{it.length>2}.toSet()
    score+=(leftTokens intersect rightTokens).size.coerceAtMost(5)
    return score
}

internal fun displayAdPrice(price:String,category:String="",detailsJson:String=""):String {
    if(category=="استخدام") {
        val details=runCatching{JSONObject(detailsJson)}.getOrDefault(JSONObject())
        val salary=details.optString("دستمزد",details.optString("حقوق ماهانه (تومان)","")).trim()
        return if(salary.isNotBlank()) "حقوق: "+salary else "حقوق اعلام نشده"
    }
    val value=normalizeSearch(price).trim()
    return when {
        value.isBlank() || value=="قیمت ثبت نشده" -> "قیمت ثبت نشده"
        value in listOf("توافقی","قابل توافق") -> "توافقی"
        value in listOf("رایگان","مجانی") -> "رایگان"
        parseToman(price)==0L -> "قیمت ثبت نشده"
        else -> price+" تومان"
    }
}
internal fun adIntentLabel(category:String,title:String,description:String,detailsJson:String):String = when(classifyAdIntent(category,title,description,detailsJson)) {
    "sale","sell_offer" -> "برای فروش"
    "rent" -> "اجاره"
    "buy_request" -> "درخواست خرید"
    "free" -> "واگذاری رایگان"
    "barter" -> "معاوضه"
    "hiring" -> "استخدام نیرو"
    "job_seeker" -> "جویای کار"
    "service_offer" -> "ارائه خدمات"
    "service_request" -> "درخواست خدمات"
    else -> "آگهی"
}
internal data class SavedSearch(val name:String,val query:String,val category:String,val minPrice:String,val maxPrice:String,val area:String,val detailFilters:Map<String,String>,val onlyWithPhoto:Boolean,val sortOrder:String)
internal fun limitSavedSearches(items:List<SavedSearch>):List<SavedSearch> = items.take(10)
internal fun serializeSavedSearches(items:List<SavedSearch>):String {
    val array=JSONArray()
    limitSavedSearches(items).forEach { item ->
        val details=JSONObject()
        item.detailFilters.forEach { (key,value)->details.put(key,value) }
        array.put(JSONObject().put("name",item.name).put("query",item.query).put("category",item.category)
            .put("minPrice",item.minPrice).put("maxPrice",item.maxPrice).put("area",item.area)
            .put("detailFilters",details).put("onlyWithPhoto",item.onlyWithPhoto).put("sortOrder",item.sortOrder))
    }
    return array.toString()
}
internal fun parseSavedSearches(raw:String?):List<SavedSearch> = runCatching {
    if(raw.isNullOrBlank()) return@runCatching emptyList()
    val array=JSONArray(raw)
    (0 until minOf(array.length(),10)).mapNotNull { index ->
        val item=array.optJSONObject(index) ?: return@mapNotNull null
        val details=item.optJSONObject("detailFilters") ?: JSONObject()
        val filters=details.keys().asSequence().mapNotNull { key ->
            val value=details.optString(key,"")
            if(value.isBlank()) null else key to value
        }.toMap()
        val name=item.optString("name","جست‌وجوی ذخیره‌شده").take(48)
        SavedSearch(name,item.optString("query",""),item.optString("category","همه"),
            item.optString("minPrice",""),item.optString("maxPrice",""),
            item.optString("area","همه محدوده‌ها"),filters,item.optBoolean("onlyWithPhoto",false),
            item.optString("sortOrder","جدیدترین"))
    }
}.getOrDefault(emptyList())
internal data class DetailFieldSpec(val label:String,val kind:String="text",val options:List<String> = emptyList())

internal fun categoryDetailSpecs(category:String):List<DetailFieldSpec> = when(category) {
    "املاک" -> listOf(DetailFieldSpec("نوع معامله","select",listOf("فروش","رهن و اجاره","رهن کامل","اجاره")),DetailFieldSpec("نوع ملک","select",listOf("آپارتمان","خانه ویلایی","زمین","مغازه","باغ","باغچه","سوله","دفتر کار")),DetailFieldSpec("متراژ (متر مربع)","number"),DetailFieldSpec("تعداد اتاق","select",listOf("بدون اتاق","۱","۲","۳","۴","۵ یا بیشتر")),DetailFieldSpec("سن بنا","select",listOf("نوساز","۱ تا ۵ سال","۶ تا ۱۰ سال","۱۱ تا ۲۰ سال","بیش از ۲۰ سال")),DetailFieldSpec("طبقه"))
    "خودرو و موتور" -> listOf(DetailFieldSpec("نوع آگهی","select",listOf("فروش کالا","درخواست خرید","واگذاری رایگان","معاوضه")),DetailFieldSpec("نوع وسیله","select",listOf("خودرو سواری","موتورسیکلت","وانت","کامیون و کامیونت","سایر")),DetailFieldSpec("برند خودرو"),DetailFieldSpec("مدل خودرو"),DetailFieldSpec("سال ساخت","number"),DetailFieldSpec("کارکرد (کیلومتر)","number"),DetailFieldSpec("گیربکس","select",listOf("دنده‌ای","اتوماتیک","CVT")),DetailFieldSpec("وضعیت بدنه","select",listOf("سالم و بی‌رنگ","یک لکه رنگ","چند لکه رنگ","تمام‌رنگ","تصادفی")),DetailFieldSpec("نوع سوخت","select",listOf("بنزینی","دوگانه‌سوز","گازسوز","هیبریدی","برقی")))
    "استخدام" -> listOf(DetailFieldSpec("نوع آگهی","select",listOf("استخدام نیرو","جویای کار")),DetailFieldSpec("عنوان شغلی"),DetailFieldSpec("نوع همکاری","select",listOf("تمام‌وقت","پاره‌وقت","پروژه‌ای","دورکاری")),DetailFieldSpec("حقوق ماهانه (تومان)"),DetailFieldSpec("سابقه موردنیاز","select",listOf("بدون سابقه","کمتر از ۲ سال","۲ تا ۵ سال","بیش از ۵ سال")))
    "خانه و زندگی" -> listOf(DetailFieldSpec("نوع آگهی","select",listOf("فروش کالا","درخواست خرید","واگذاری رایگان","معاوضه")),DetailFieldSpec("نوع کالا","select",listOf("لوازم آشپزخانه","مبلمان و دکوراسیون","لوازم خانگی برقی","فرش و موکت","ابزار و تجهیزات","ظروف و لوازم پذیرایی","کالای خواب","سایر")),DetailFieldSpec("وضعیت کالا","select",listOf("نو","در حد نو","کارکرده")),DetailFieldSpec("برند"),DetailFieldSpec("مدل"),DetailFieldSpec("گارانتی","select",listOf("دارای گارانتی","بدون گارانتی","گارانتی منقضی شده")))
    "موبایل و دیجیتال" -> listOf(DetailFieldSpec("نوع آگهی","select",listOf("فروش کالا","درخواست خرید","واگذاری رایگان","معاوضه")),DetailFieldSpec("نوع دستگاه","select",listOf("گوشی موبایل","تبلت","لپ‌تاپ","کامپیوتر و قطعات","ساعت هوشمند","کنسول بازی","لوازم جانبی")),DetailFieldSpec("برند"),DetailFieldSpec("مدل"),DetailFieldSpec("حافظه داخلی","select",listOf("۳۲","۶۴","۱۲۸","۲۵۶","۵۱۲ گیگابایت","۱ ترابایت")),DetailFieldSpec("حافظه RAM","select",listOf("۲","۳","۴","۶","۸","۱۲","۱۶","۳۲ گیگابایت")),DetailFieldSpec("وضعیت","select",listOf("آکبند","در حد نو","کارکرده")),DetailFieldSpec("گارانتی","select",listOf("دارای گارانتی","بدون گارانتی","گارانتی منقضی شده")))
    "خدمات" -> listOf(DetailFieldSpec("نوع آگهی","select",listOf("ارائه خدمات","درخواست خدمات")),DetailFieldSpec("نوع خدمت"),DetailFieldSpec("محدوده ارائه خدمت","select",listOf("مرودشت","شهرک‌ها و روستاهای اطراف","تمام شهرستان")),DetailFieldSpec("زمان ارائه","select",listOf("همه‌روزه","روزهای کاری","آخر هفته","با هماهنگی")),DetailFieldSpec("سابقه کار","select",listOf("تازه‌کار","۱ تا ۳ سال","۳ تا ۵ سال","بیش از ۵ سال")))
    "کشاورزی" -> listOf(DetailFieldSpec("نوع آگهی","select",listOf("فروش کالا","درخواست خرید","واگذاری رایگان","معاوضه")),DetailFieldSpec("گروه محصول","select",listOf("بذر","کود","سم و آفت‌کش","ابزار و ادوات","ماشین‌آلات","محصولات کشاورزی","آبیاری و تجهیزات")),DetailFieldSpec("محصول یا نهاده"),DetailFieldSpec("رقم یا نوع"),DetailFieldSpec("مقدار","number"),DetailFieldSpec("واحد","select",listOf("کیلوگرم","گرم","لیتر","تن","عدد","بسته","هکتار")),DetailFieldSpec("کیفیت یا وضعیت","select",listOf("نو","کارکرده سالم","کارکرده نیازمند تعمیر")))
    "خرید و فروش" -> listOf(DetailFieldSpec("نوع آگهی","select",listOf("فروش کالا","درخواست خرید","واگذاری رایگان","معاوضه")),DetailFieldSpec("گروه کالا","select",listOf("پوشاک و کیف و کفش","وسایل نقلیه","لوازم شخصی","کتاب و لوازم‌التحریر","ورزش و سرگرمی","ابزار و تجهیزات","سایر")),DetailFieldSpec("وضعیت کالا","select",listOf("نو","در حد نو","کارکرده")),DetailFieldSpec("برند"),DetailFieldSpec("تحویل","select",listOf("حضوری در مرودشت","ارسال با هماهنگی")))
    else -> listOf(DetailFieldSpec("نوع آگهی","select",listOf("فروش کالا","درخواست خرید","واگذاری رایگان","معاوضه","ارائه خدمات","درخواست خدمات")),DetailFieldSpec("وضعیت","select",listOf("نو","کارکرده","سایر")))
}


private fun authCallbackParameters(uri:Uri):Map<String,String> {
    val values=linkedMapOf<String,String>()
    for(name in uri.queryParameterNames) values[name]=uri.getQueryParameter(name).orEmpty()
    uri.fragment.orEmpty().split("&").forEach { part ->
        val index=part.indexOf("=")
        if(index>0) values[Uri.decode(part.substring(0,index))]=Uri.decode(part.substring(index+1))
    }
    return values
}

class MainActivity : FragmentActivity() {
    companion object { @Volatile var isAppInForeground:Boolean=false }
    var foregroundForCompose by mutableStateOf(false)
        private set
    private var authCallbackUri by mutableStateOf<Uri?>(null)
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        ensureAdMessageNotificationChannel(this)
        authCallbackUri=intent?.data
        window.statusBarColor = android.graphics.Color.rgb(8,8,8)
        window.navigationBarColor = android.graphics.Color.rgb(8,8,8)
        setContent { Marketplace(this,authCallbackUri) }
    }
    override fun onStart() { super.onStart();isAppInForeground=true;foregroundForCompose=true }
    override fun onStop() { isAppInForeground=false;foregroundForCompose=false;super.onStop() }
    override fun onNewIntent(intent:Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        authCallbackUri=intent.data
    }
}


private fun promptForBiometric(activity: FragmentActivity, onSuccess: () -> Unit, onFailure: (String) -> Unit) {
    val manager = BiometricManager.from(activity)
    val availability = manager.canAuthenticate(BiometricManager.Authenticators.BIOMETRIC_STRONG)
    if (availability != BiometricManager.BIOMETRIC_SUCCESS) {
        onFailure(when (availability) {
            BiometricManager.BIOMETRIC_ERROR_NO_HARDWARE -> "این دستگاه حسگر اثر انگشت سازگار ندارد."
            BiometricManager.BIOMETRIC_ERROR_HW_UNAVAILABLE -> "حسگر اثر انگشت فعلاً در دسترس نیست."
            BiometricManager.BIOMETRIC_ERROR_NONE_ENROLLED -> "ابتدا اثر انگشت را در تنظیمات گوشی ثبت کنید."
            else -> "ورود بیومتریک روی این دستگاه در دسترس نیست."
        })
        return
    }
    val prompt = BiometricPrompt(
        activity,
        ContextCompat.getMainExecutor(activity),
        object : BiometricPrompt.AuthenticationCallback() {
            override fun onAuthenticationSucceeded(result: BiometricPrompt.AuthenticationResult) {
                onSuccess()
            }
            override fun onAuthenticationError(errorCode: Int, errString: CharSequence) {
                onFailure(errString.toString())
            }
        }
    )
    val info = BiometricPrompt.PromptInfo.Builder()
        .setTitle("ورود امن به نیازمندی‌های مرودشت")
        .setSubtitle("برای ادامه، اثر انگشت خود را تأیید کنید.")
        .setNegativeButtonText("لغو")
        .setAllowedAuthenticators(BiometricManager.Authenticators.BIOMETRIC_STRONG)
        .build()
    prompt.authenticate(info)
}

private fun api(context:Context, path:String, method:String="GET", body:String?=null, token:String?=null, prefer:String?=null):String {
    fun request(bearer:String):Pair<Int,String> {
        val connection=URL(API+path).openConnection() as HttpURLConnection
        try {
            connection.requestMethod=method
            connection.connectTimeout=12000
            connection.readTimeout=20000
            connection.setRequestProperty("apikey",KEY)
            connection.setRequestProperty("Authorization","Bearer "+bearer)
            connection.setRequestProperty("Content-Type","application/json")
            if(prefer!=null)connection.setRequestProperty("Prefer",prefer)
            if(body!=null){connection.doOutput=true;connection.outputStream.use{it.write(body.toByteArray(Charsets.UTF_8))}}
            val code=connection.responseCode
            val stream=if(code in 200..299)connection.inputStream else connection.errorStream
            val response=stream?.bufferedReader()?.use{it.readText()} ?: ""
            return code to response
        } finally {
            connection.disconnect()
        }
    }
    val current=if(token==null)null else saved(context)?.takeIf{it.access==token}
    var bearer=token ?: KEY
    var (code,response)=try {
        request(bearer)
    } catch(first:Exception) {
        // Retry idempotent reads only. Never replay writes after an uncertain network failure.
        if(method!="GET") throw first
        try {
            Thread.sleep(650)
            request(bearer)
        } catch(second:Exception) {
            second.addSuppressed(first)
            throw second
        }
    }
    if(code==401 && current?.refresh?.isNotBlank()==true){
        val refreshConnection=URL(API+"/auth/v1/token?grant_type=refresh_token").openConnection() as HttpURLConnection
        refreshConnection.requestMethod="POST"
        refreshConnection.connectTimeout=15000
        refreshConnection.readTimeout=20000
        refreshConnection.setRequestProperty("apikey",KEY)
        refreshConnection.setRequestProperty("Content-Type","application/json")
        refreshConnection.doOutput=true
        val payload=JSONObject().put("refresh_token",current.refresh).toString()
        refreshConnection.outputStream.use{it.write(payload.toByteArray(Charsets.UTF_8))}
        val refreshCode=refreshConnection.responseCode
        val refreshStream=if(refreshCode in 200..299)refreshConnection.inputStream else refreshConnection.errorStream
        val refreshed=refreshStream?.bufferedReader()?.use{it.readText()} ?: ""
        refreshConnection.disconnect()
        if(refreshCode in 200..299){
            val obj=JSONObject(refreshed)
            bearer=obj.optString("access_token",bearer)
            saveSession(context,refreshed)
            val retry=request(bearer)
            code=retry.first
            response=retry.second
        }
    }
    if(code !in 200..299)throw IllegalStateException("خطای "+code+": "+response.take(240))
    return response
}

private fun compressPhoto(context:Context, uri:Uri):ByteArray {
    val bounds=BitmapFactory.Options().apply{inJustDecodeBounds=true}
    context.contentResolver.openInputStream(uri).use{BitmapFactory.decodeStream(it,null,bounds)}
    var sample=1
    while(maxOf(bounds.outWidth,bounds.outHeight)/sample>1600) sample*=2
    val options=BitmapFactory.Options().apply{inSampleSize=sample}
    val bitmap=context.contentResolver.openInputStream(uri).use{BitmapFactory.decodeStream(it,null,options)}
        ?: throw IllegalStateException("خواندن یکی از تصاویر ناموفق بود.")
    val output=ByteArrayOutputStream()
    bitmap.compress(Bitmap.CompressFormat.WEBP,82,output)
    bitmap.recycle()
    return output.toByteArray()
}

// Explicit marker used by repository integrity checks to distinguish the Compose APK from legacy web wrappers.
private fun isNativeApp(): Boolean = true

internal fun normalizeSearch(value:String):String = value
    .map { ch -> when(ch) {
        in '۰'..'۹' -> ('0'.code + (ch.code - '۰'.code)).toChar()
        in '٠'..'٩' -> ('0'.code + (ch.code - '٠'.code)).toChar()
        else -> ch
    } }.joinToString("")
    .replace('ي','ی').replace('ك','ک').replace('أ','ا').replace('إ','ا').replace('آ','ا')
    .replace("ـ","").replace("\u200c"," ")
    .replace(Regex("[\\u064B-\\u065F\\u0670]"),"")
    .replace(Regex("\\s+")," ").trim().lowercase()

internal fun parseToman(value:String):Long? {
    val digits=normalizeSearch(value).replace(",","").replace("٬","")
        .replace("تومان","").filter { it.isDigit() }
    return digits.toLongOrNull()
}

private fun categoryIcon(category:String):String = when(category) {
    "املاک" -> "🏠"
    "خودرو و موتور" -> "🚗"
    "استخدام" -> "💼"
    "خانه و زندگی" -> "🛋️"
    "موبایل و دیجیتال" -> "📱"
    "خدمات" -> "🧰"
    "کشاورزی" -> "🌱"
    "خرید و فروش" -> "🛍️"
    else -> "📦"
}

private fun readAds(raw:String):List<Ad> {
    val a = JSONArray(raw)
    return (0 until a.length()).map { i ->
        val o = a.getJSONObject(i)
        val d = o.optJSONObject("details")
        val details = if (d == null) "" else d.keys().asSequence().mapNotNull { k ->
            val v = d.optString(k, "")
            if (v.isBlank() || v == "null") null else k + ": " + v
        }.joinToString(" • ")
        val paths=o.optJSONArray("image_paths")
        val imagePaths=if(paths!=null) (0 until paths.length()).mapNotNull { index ->
            val path=paths.optString(index)
            if(path.isBlank() || path=="null") null else path
        } else emptyList()
        Ad(o.optString("id"), o.optString("title","آگهی بدون عنوان"), o.optString("category","سایر"),
            o.optString("price","توافقی"), o.optString("area","مرودشت"), o.optString("description",""),
            o.optString("seller",""), o.optString("phone",""), details, d?.toString() ?: "{}", o.optBoolean("contact_consent",false), o.optString("source","owner"), o.optBoolean("source_sync_managed",false), o.optString("status","approved"),o.optString("owner_id",""),"",emptyList(),imagePaths)
    }
}

private const val SESSION_KEY_ALIAS = "niazmandi_native_session_v1"

private fun sessionEncryptionKey():SecretKey {
    val store=KeyStore.getInstance("AndroidKeyStore").apply{load(null)}
    val existing=store.getKey(SESSION_KEY_ALIAS,null)
    if(existing is SecretKey)return existing
    val generator=KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES,"AndroidKeyStore")
    generator.init(KeyGenParameterSpec.Builder(SESSION_KEY_ALIAS,KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT)
        .setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
        .setRandomizedEncryptionRequired(true).build())
    return generator.generateKey()
}

private fun saveSession(context:Context,raw:String) {
    val cipher=Cipher.getInstance("AES/GCM/NoPadding")
    cipher.init(Cipher.ENCRYPT_MODE,sessionEncryptionKey())
    val encrypted=cipher.doFinal(raw.toByteArray(Charsets.UTF_8))
    val packed=cipher.iv+encrypted
    context.getSharedPreferences("native_account",0).edit()
        .putString("session_enc",Base64.encodeToString(packed,Base64.NO_WRAP)).remove("session").apply()
}

private fun loadSessionJson(context:Context):String? {
    val prefs=context.getSharedPreferences("native_account",0)
    val encrypted=prefs.getString("session_enc",null)
    if(!encrypted.isNullOrBlank()) {
        val packed=Base64.decode(encrypted,Base64.NO_WRAP)
        if(packed.size<=12)throw IllegalStateException("نشست ذخیره‌شده معتبر نیست.")
        val iv=packed.copyOfRange(0,12)
        val payload=packed.copyOfRange(12,packed.size)
        val cipher=Cipher.getInstance("AES/GCM/NoPadding")
        cipher.init(Cipher.DECRYPT_MODE,sessionEncryptionKey(),GCMParameterSpec(128,iv))
        return String(cipher.doFinal(payload),Charsets.UTF_8)
    }
    val legacy=prefs.getString("session",null)
    if(!legacy.isNullOrBlank()){saveSession(context,legacy);return legacy}
    return null
}

private fun countApprovedAds(context:Context):Int? {
    val connection=URL(API+"/rest/v1/ads?select=id&status=eq.approved").openConnection() as HttpURLConnection
    connection.requestMethod="GET"
    connection.connectTimeout=9000
    connection.readTimeout=12000
    connection.setRequestProperty("apikey",KEY)
    connection.setRequestProperty("Authorization","Bearer "+KEY)
    connection.setRequestProperty("Prefer","count=exact")
    connection.setRequestProperty("Range-Unit","items")
    connection.setRequestProperty("Range","0-0")
    return try {
        val code=connection.responseCode
        val stream=if(code in 200..299)connection.inputStream else connection.errorStream
        stream?.use { it.readBytes() }
        connection.getHeaderField("Content-Range")?.substringAfterLast('/')?.toIntOrNull()
    } finally { connection.disconnect() }
}

private const val APPROVED_IMAGE_CACHE_MAX_FILES=40
private const val APPROVED_IMAGE_CACHE_MAX_BYTES=35L*1024L*1024L

private fun approvedImageCacheFile(context:Context,path:String):File? {
    if(!Regex("^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}/[A-Za-z0-9_-]+\\.(?:webp|jpe?g|png)$",RegexOption.IGNORE_CASE).matches(path))return null
    val digest=MessageDigest.getInstance("SHA-256").digest(path.toByteArray(Charsets.UTF_8))
        .joinToString("") { "%02x".format(it) }
    val directory=File(context.cacheDir,"approved-ad-images")
    if(!directory.exists()&&!directory.mkdirs())return null
    return File(directory,digest+".img")
}

private fun pruneApprovedImageCache(context:Context) {
    val directory=File(context.cacheDir,"approved-ad-images")
    val files=directory.listFiles()?.filter{it.isFile}?.sortedBy{it.lastModified()} ?: return
    var count=files.size
    var total=files.sumOf{it.length()}
    for(file in files) {
        if(count<=APPROVED_IMAGE_CACHE_MAX_FILES && total<=APPROVED_IMAGE_CACHE_MAX_BYTES)break
        val size=file.length()
        if(file.delete()){count--;total-=size}
    }
}

private fun cachedApprovedImageUri(context:Context,path:String):String? {
    val file=approvedImageCacheFile(context,path) ?: return null
    if(!file.isFile||file.length()<=0L)return null
    file.setLastModified(System.currentTimeMillis())
    return Uri.fromFile(file).toString()
}

private fun cacheApprovedImage(context:Context,path:String,url:String):String? {
    val file=approvedImageCacheFile(context,path) ?: return null
    if(file.isFile&&file.length()>0L){file.setLastModified(System.currentTimeMillis());return Uri.fromFile(file).toString()}
    var connection:HttpURLConnection?=null
    return try {
        connection=URL(url).openConnection() as HttpURLConnection
        connection.connectTimeout=9000;connection.readTimeout=15000;connection.requestMethod="GET"
        connection.connect()
        if(connection.responseCode !in 200..299 || !connection.contentType.orEmpty().startsWith("image/"))return null
        val declared=connection.getHeaderField("Content-Length")?.toLongOrNull() ?: -1L
        if(declared>5L*1024L*1024L)return null
        val output=ByteArrayOutputStream()
        connection.inputStream.use { input ->
            val buffer=ByteArray(8192);var total=0
            while(true) {
                val read=input.read(buffer);if(read<0)break
                total+=read;if(total>5*1024*1024)throw IllegalStateException("image too large")
                output.write(buffer,0,read)
            }
        }
        val bytes=output.toByteArray();if(bytes.isEmpty())return null
        val temporary=File(file.parentFile,file.name+".tmp")
        temporary.writeBytes(bytes)
        if(file.exists())file.delete()
        if(!temporary.renameTo(file)){temporary.delete();return null}
        file.setLastModified(System.currentTimeMillis())
        pruneApprovedImageCache(context)
        Uri.fromFile(file).toString()
    } catch(_:Exception) {
        null
    } finally { connection?.disconnect() }
}

private fun attachCachedAdImages(context:Context,items:List<Ad>):List<Ad> = items.map { ad ->
    if(ad.status!="approved")ad else {
        val urls=ad.imagePaths.take(1).mapNotNull{cachedApprovedImageUri(context,it)}
        ad.copy(imageUrl=urls.firstOrNull() ?: "",imageUrls=urls,imageUrlMap=ad.imagePaths.take(1).mapNotNull{path->cachedApprovedImageUri(context,path)?.let{path to it}}.toMap())
    }
}

private fun resolveAdImages(context:Context,items:List<Ad>,token:String?=null,includeGallery:Boolean=false):List<Ad> {
    val selected=items.associate{ad->ad.id to (if(includeGallery)ad.imagePaths else ad.imagePaths.take(1))}
    val paths=selected.values.flatten().distinct()
    if(paths.isEmpty())return items
    val local=mutableMapOf<String,String>()
    items.filter{it.status=="approved"}.forEach{ad->
        (selected[ad.id]?:emptyList()).forEach{path->cachedApprovedImageUri(context,path)?.let{local[path]=it}}
    }
    val missing=paths.filterNot{local.containsKey(it)}
    val signed=mutableMapOf<String,String>()
    missing.chunked(50).forEach { batch ->
        try {
            val raw=api(context,"/functions/v1/ad-image-access","POST",JSONObject().put("paths",JSONArray(batch)).toString(),token)
            val rows=JSONObject(raw).optJSONArray("signedUrls") ?: JSONArray()
            for(index in 0 until rows.length()) {
                val row=rows.optJSONObject(index) ?: continue
                val path=row.optString("path")
                val url=row.optString("signedUrl")
                if(path.isNotBlank() && url.startsWith("https://"))signed[path]=url
            }
        } catch (_:Exception) { }
    }
    return items.map { ad ->
        val selectedPaths=selected[ad.id]?:emptyList()
        val resolved=selectedPaths.mapNotNull{path->
            val url=local[path] ?: signed[path]?.let{signedUrl->
                if(ad.status=="approved")cacheApprovedImage(context,path,signedUrl) ?: signedUrl else signedUrl
            }
            url?.let{path to it}
        }
        val urls=resolved.map{it.second}
        ad.copy(imageUrl=urls.firstOrNull() ?: "",imageUrls=urls,imageUrlMap=resolved.toMap())
    }
}

private fun saved(context:Context):Session? {
    return try {
        val raw=loadSessionJson(context) ?: return null
        val o=JSONObject(raw)
        Session(o.getString("access_token"),o.optString("refresh_token"),o.optJSONObject("user")?.optString("email") ?: "",o.optJSONObject("user")?.optString("id") ?: "")
    } catch (_:Exception) {
        context.getSharedPreferences("native_account",0).edit().remove("session").remove("session_enc").apply()
        null
    }
}

@OptIn(androidx.compose.foundation.layout.ExperimentalLayoutApi::class, ExperimentalMaterial3Api::class)
@Composable
private fun Marketplace(context:Context,incomingAuthUri:Uri?=null) {
    val pool = remember { Executors.newFixedThreadPool(6) }
    val connectivityManager = remember { context.getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager }
    fun hasValidatedConnection():Boolean {
        val network=connectivityManager.activeNetwork ?: return false
        val capabilities=connectivityManager.getNetworkCapabilities(network) ?: return false
        return capabilities.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET) &&
            capabilities.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED)
    }
    var hasValidatedInternet by remember { mutableStateOf(hasValidatedConnection()) }
    DisposableEffect(connectivityManager) {
        val callback=object:ConnectivityManager.NetworkCallback() {
            override fun onAvailable(network:Network) {
                ContextCompat.getMainExecutor(context).execute { hasValidatedInternet=hasValidatedConnection() }
            }
            override fun onCapabilitiesChanged(network:Network,capabilities:NetworkCapabilities) {
                ContextCompat.getMainExecutor(context).execute {
                    hasValidatedInternet=capabilities.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET) &&
                        capabilities.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED)
                }
            }
            override fun onLost(network:Network) {
                ContextCompat.getMainExecutor(context).execute { hasValidatedInternet=hasValidatedConnection() }
            }
        }
        val request=NetworkRequest.Builder().addCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET).build()
        connectivityManager.registerNetworkCallback(request,callback)
        onDispose { runCatching { connectivityManager.unregisterNetworkCallback(callback) } }
    }
    val feedCachePrefs=remember { context.getSharedPreferences("native_feed_cache",0) }
    val cachedFeed=remember {
        runCatching {
            readAds(feedCachePrefs.getString("approved_ads_json",null) ?: "[]")
        }.getOrDefault(emptyList())
    }
    var ads by remember { mutableStateOf(attachCachedAdImages(context,cachedFeed)) }
    var totalAdsCount by remember { mutableIntStateOf(cachedFeed.size) }
    var myAds by remember { mutableStateOf<List<Ad>>(emptyList()) }
    var myAdsLoading by remember { mutableStateOf(false) }
    var myAdsError by remember { mutableStateOf("") }
    var conversations by remember { mutableStateOf<List<Conversation>>(emptyList()) }
    var messages by remember { mutableStateOf<List<ChatMessage>>(emptyList()) }
    val chatListState = rememberLazyListState()
    var selectedConversation by remember { mutableStateOf<Conversation?>(null) }
    var chatBody by remember { mutableStateOf("") }
    var chatBusy by remember { mutableStateOf(false) }
    var chatError by remember { mutableStateOf("") }
    var realtimeConnected by remember { mutableStateOf(false) }
    var unreadMessageCount by remember { mutableIntStateOf(0) }
    var incomingMessageAlert by remember { mutableStateOf(false) }
    var incomingMessageAlertConversationId by remember { mutableStateOf("") }
    var notificationPermissionAsked by remember { mutableStateOf(false) }
    val notificationPermissionLauncher=rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { }
    var reportTarget by remember { mutableStateOf<Ad?>(null) }
    var pendingChatAd by remember { mutableStateOf<Ad?>(null) }
    var reportReason by remember { mutableStateOf("اطلاعات نادرست") }
    var reportDescription by remember { mutableStateOf("") }
    var loading by remember { mutableStateOf(hasValidatedInternet && cachedFeed.isEmpty()) }
    var splashMinElapsed by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf("") }
    var query by remember { mutableStateOf("") }
    var category by remember { mutableStateOf("همه") }
    var filtersExpanded by remember { mutableStateOf(false) }
    var minPrice by remember { mutableStateOf("") }
    var maxPrice by remember { mutableStateOf("") }
    var areaFilter by remember { mutableStateOf("همه محدوده‌ها") }
    var detailFilters by remember { mutableStateOf<Map<String,String>>(emptyMap()) }
    var onlyWithPhoto by remember { mutableStateOf(false) }
    var sortOrder by remember { mutableStateOf("جدیدترین") }
    val searchPresetPrefs=remember { context.getSharedPreferences("native_saved_searches",0) }
    var savedSearches by remember { mutableStateOf(parseSavedSearches(searchPresetPrefs.getString("presets",null))) }
    var tab by remember { mutableStateOf(if(context.getSharedPreferences("native_account",0).getBoolean("recovery_pending",false)) "حساب" else "خانه") }
    var infoPage by remember { mutableStateOf("درباره ما") }
    var detail by remember { mutableStateOf<Ad?>(null) }
    var sellerAdsForDetail by remember { mutableStateOf<List<Ad>>(emptyList()) }
    var sellerAdsTotalCount by remember { mutableIntStateOf(0) }
    var sellerAdsLoading by remember { mutableStateOf(false) }
    var sellerAdsForId by remember { mutableStateOf("") }
    var soldConfirmation by remember { mutableStateOf<Ad?>(null) }
    var deleteConfirmation by remember { mutableStateOf<Ad?>(null) }
    var editingAd by remember { mutableStateOf<Ad?>(null) }
    var editTitle by remember { mutableStateOf("") }
    var editPrice by remember { mutableStateOf("") }
    var editArea by remember { mutableStateOf("مرودشت") }
    var editSeller by remember { mutableStateOf("") }
    var editPhone by remember { mutableStateOf("") }
    var editDescription by remember { mutableStateOf("") }
    var editConsent by remember { mutableStateOf(false) }
    var editCategory by remember { mutableStateOf("املاک") }
    var editDetailValues by remember { mutableStateOf<Map<String,String>>(emptyMap()) }
    var editImagePaths by remember { mutableStateOf<List<String>>(emptyList()) }
    var editRemovedPaths by remember { mutableStateOf<List<String>>(emptyList()) }
    var editNewPhotoUris by remember { mutableStateOf<List<Uri>>(emptyList()) }
    var editImageUrls by remember { mutableStateOf<Map<String,String>>(emptyMap()) }
    var editError by remember { mutableStateOf("") }
    var biometricEnabled by remember { mutableStateOf(context.getSharedPreferences("native_account",0).getBoolean("biometric_enabled",false)) }
    var biometricMessage by remember { mutableStateOf("") }
    var session by remember { mutableStateOf(if (biometricEnabled) null else saved(context)) }
    val postDraftPrefs=remember(session?.userId) { context.getSharedPreferences("native_post_draft_"+(session?.userId ?: "guest"),0) }
    val hasValidPostDraft=remember(session?.userId) {
        val savedAt=postDraftPrefs.getLong("saved_at",0L)
        val valid=savedAt>0L && System.currentTimeMillis()-savedAt<=7L*24L*60L*60L*1000L
        if(!valid)postDraftPrefs.edit().clear().apply()
        valid
    }
    var postCategory by remember(session?.userId) { mutableStateOf(if(hasValidPostDraft) postDraftPrefs.getString("category",null)?.takeIf{Cats.drop(1).contains(it)} ?: "املاک" else "املاک") }
    var postOpenedAt by remember(session?.userId) { mutableStateOf(System.currentTimeMillis()) }
    var isAdmin by remember { mutableStateOf(false) }
    var adminSection by remember { mutableStateOf("آگهی‌ها") }
    var adminPendingAds by remember { mutableStateOf<List<Ad>>(emptyList()) }
    var adminReports by remember { mutableStateOf<List<AdminReport>>(emptyList()) }
    var adminLoading by remember { mutableStateOf(false) }
    var adminError by remember { mutableStateOf("") }
    var adminActionId by remember { mutableStateOf("") }
    var logoTapCount by remember { mutableIntStateOf(0) }
    var logoLastTapAt by remember { mutableLongStateOf(0L) }
    var adminQuery by remember { mutableStateOf("") }
    fun favoritesStorageKey(userId:String?) = if(userId.isNullOrBlank()) "ids_guest" else "ids_user_$userId"
    fun loadLocalFavorites(userId:String?):Set<String> {
        val prefs=context.getSharedPreferences("native_favorites",0)
        val key=favoritesStorageKey(userId)
        val current=prefs.getStringSet(key,emptySet())?.toSet() ?: emptySet()
        val legacy=prefs.getStringSet("ids",emptySet())?.toSet() ?: emptySet()
        if(legacy.isNotEmpty()) {
            val merged=current+legacy
            prefs.edit().putStringSet(key,merged).remove("ids").apply()
            return merged
        }
        return current
    }
    var favorites by remember(session?.userId) { mutableStateOf(loadLocalFavorites(session?.userId)) }
    var favoritesSyncing by remember { mutableStateOf(false) }
    var favoritesSyncError by remember { mutableStateOf("") }
    fun syncFavorites() {
        val current=session ?: return
        if(!hasValidatedInternet || favoritesSyncing) return
        var token=saved(context)?.takeIf{it.userId==current.userId}?.access ?: current.access
        favoritesSyncing=true
        pool.execute {
            try {
                val prefs=context.getSharedPreferences("native_favorites",0)
                val userKey=favoritesStorageKey(current.userId)
                val pendingKey="pending_delete_"+current.userId
                val localIds=prefs.getStringSet(userKey,emptySet())?.toSet() ?: emptySet()
                val guestIds=prefs.getStringSet("ids_guest",emptySet())?.toSet() ?: emptySet()
                val pendingDeletes=prefs.getStringSet(pendingKey,emptySet())?.toSet() ?: emptySet()
                if(pendingDeletes.isNotEmpty()) {
                    val ids=pendingDeletes.joinToString(",")
                    api(context,"/rest/v1/ad_favorites?user_id=eq."+Uri.encode(current.userId)+"&ad_id=in.($ids)","DELETE",token=token)
                    token=saved(context)?.takeIf{it.userId==current.userId}?.access ?: token
                }
                val raw=api(context,"/rest/v1/ad_favorites?select=ad_id&user_id=eq."+Uri.encode(current.userId),token=token)
                token=saved(context)?.takeIf{it.userId==current.userId}?.access ?: token
                val serverArray=JSONArray(raw)
                val serverIds=(0 until serverArray.length()).map{serverArray.getJSONObject(it).optString("ad_id")}.filter{it.isNotBlank()}.toSet()
                val candidates=(serverIds+localIds+guestIds)-pendingDeletes
                val approvedIds=if(candidates.isEmpty()) emptySet() else {
                    val rawApproved=api(context,"/rest/v1/ads?select=id&status=eq.approved&id=in.("+candidates.joinToString(",")+")",token=token)
                    token=saved(context)?.takeIf{it.userId==current.userId}?.access ?: token
                    val approvedArray=JSONArray(rawApproved)
                    (0 until approvedArray.length()).map{approvedArray.getJSONObject(it).optString("id")}.filter{it.isNotBlank()}.toSet()
                }
                val staleServerIds=serverIds-approvedIds
                if(staleServerIds.isNotEmpty()) {
                    api(context,"/rest/v1/ad_favorites?user_id=eq."+Uri.encode(current.userId)+"&ad_id=in.("+staleServerIds.joinToString(",")+")","DELETE",token=token)
                    token=saved(context)?.takeIf{it.userId==current.userId}?.access ?: token
                }
                val toAdd=approvedIds-serverIds
                if(toAdd.isNotEmpty()) {
                    val payload=JSONArray()
                    toAdd.forEach{payload.put(JSONObject().put("ad_id",it))}
                    api(context,"/rest/v1/ad_favorites?on_conflict=user_id,ad_id","POST",payload.toString(),token,prefer="resolution=ignore-duplicates,return=minimal")
                    token=saved(context)?.takeIf{it.userId==current.userId}?.access ?: token
                }
                prefs.edit().putStringSet(userKey,approvedIds).remove(pendingKey).apply()
                (context as ComponentActivity).runOnUiThread {
                    if(session?.userId==current.userId) {
                        prefs.edit().remove("ids_guest").apply()
                        favorites=approvedIds
                    }
                    favoritesSyncError=""
                    favoritesSyncing=false
                    if(session?.userId!=current.userId && session!=null && hasValidatedInternet) syncFavorites()
                }
            }catch(e:Exception) {
                (context as ComponentActivity).runOnUiThread {
                    if(session?.userId==current.userId) favoritesSyncError=e.message ?: "همگام‌سازی علاقه‌مندی‌ها ناموفق بود"
                    favoritesSyncing=false
                    if(session?.userId!=current.userId && session!=null && hasValidatedInternet) syncFavorites()
                }
            }
        }
    }
    fun toggleFavorite(id:String) {
        val current=session
        val updated=if(favorites.contains(id)) favorites-id else favorites+id
        favorites=updated
        val prefs=context.getSharedPreferences("native_favorites",0)
        val userKey=favoritesStorageKey(current?.userId)
        prefs.edit().putStringSet(userKey,updated).apply()
        if(current!=null) {
            val token=saved(context)?.takeIf{it.userId==current.userId}?.access ?: current.access
            val pendingKey="pending_delete_"+current.userId
            if(updated.contains(id)) {
                val pending=(prefs.getStringSet(pendingKey,emptySet())?.toSet() ?: emptySet())-id
                prefs.edit().putStringSet(pendingKey,pending).apply()
                pool.execute {
                    try {
                        api(context,"/rest/v1/ad_favorites?on_conflict=user_id,ad_id","POST",JSONObject().put("ad_id",id).toString(),token,prefer="resolution=ignore-duplicates,return=minimal")
                    }catch(e:Exception) {
                        (context as ComponentActivity).runOnUiThread { favoritesSyncError=e.message ?: "ذخیره علاقه‌مندی ناموفق بود" }
                    }
                }
            } else {
                val pending=(prefs.getStringSet(pendingKey,emptySet())?.toSet() ?: emptySet())+id
                prefs.edit().putStringSet(pendingKey,pending).apply()
                pool.execute {
                    try {
                        api(context,"/rest/v1/ad_favorites?user_id=eq."+Uri.encode(current.userId)+"&ad_id=eq."+Uri.encode(id),"DELETE",token=token)
                        val remaining=(prefs.getStringSet(pendingKey,emptySet())?.toSet() ?: emptySet())-id
                        prefs.edit().putStringSet(pendingKey,remaining).apply()
                        (context as ComponentActivity).runOnUiThread { favoritesSyncError="" }
                    }catch(e:Exception) {
                        (context as ComponentActivity).runOnUiThread { favoritesSyncError=e.message ?: "حذف علاقه‌مندی ناموفق بود" }
                    }
                }
            }
        }
    }
    LaunchedEffect(session?.userId,hasValidatedInternet) {
        if(session!=null && hasValidatedInternet) syncFavorites()
    }
    LaunchedEffect(tab,session?.userId,hasValidatedInternet) {
        if(tab=="علاقه‌مندی" && session!=null && hasValidatedInternet) syncFavorites()
    }
    var email by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    var confirmPassword by remember { mutableStateOf("") }
    var displayName by remember { mutableStateOf("") }
    var authMode by remember { mutableStateOf("ورود") }
    var busy by remember { mutableStateOf(false) }
    var message by remember { mutableStateOf("") }
    var recoveryAccessToken by remember { mutableStateOf<String?>(if(context.getSharedPreferences("native_account",0).getBoolean("recovery_pending",false)) saved(context)?.access else null) }
    var recoveryRefreshToken by remember { mutableStateOf<String?>(if(context.getSharedPreferences("native_account",0).getBoolean("recovery_pending",false)) saved(context)?.refresh else null) }
    var newPassword by remember { mutableStateOf("") }
    var confirmNewPassword by remember { mutableStateOf("") }
    LaunchedEffect(incomingAuthUri) {
        val callback=incomingAuthUri
        if(callback!=null) {
            val params=authCallbackParameters(callback)
            val callbackError=params["error_description"] ?: params["error"]
            val access=params["access_token"]
            val refresh=params["refresh_token"]
            val type=params["type"]
            if(!callbackError.isNullOrBlank()) { message="تأیید پیوند ناموفق بود: "+callbackError.take(180);tab="حساب" }
            else if(!access.isNullOrBlank() && !refresh.isNullOrBlank()) {
                busy=true
                pool.execute {
                    try {
                        val user=JSONObject(api(context,"/auth/v1/user",token=access))
                        val sessionJson=JSONObject().put("access_token",access).put("refresh_token",refresh).put("user",user).toString()
                        saveSession(context,sessionJson)
                        val restored=Session(access,refresh,user.optString("email"),user.optString("id"))
                        (context as ComponentActivity).runOnUiThread {
                            if(type=="recovery") {
                                recoveryAccessToken=access;recoveryRefreshToken=refresh
                                context.getSharedPreferences("native_account",0).edit().putBoolean("recovery_pending",true).apply()
                                newPassword="";confirmNewPassword=""
                                message="ایمیل بازیابی تأیید شد؛ گذرواژه جدید را تعیین کن."
                                session=null
                            } else { session=restored;message="ایمیل تأیید شد؛ حساب کاربری فعال است." }
                            tab="حساب";busy=false
                        }
                    } catch(e:Exception) {
                        (context as ComponentActivity).runOnUiThread { busy=false;message=e.message ?: "تأیید پیوند انجام نشد.";tab="حساب" }
                    }
                }
            } else if(!params["code"].isNullOrBlank()) {
                message="پیوند تأیید با کد PKCE دریافت شد؛ تبادل کد در این مسیر پشتیبانی نمی‌شود.";tab="حساب"
            } else { message="پیوند تأیید ناقص یا منقضی شده است. دوباره درخواست بده.";tab="حساب" }
        }
    }
    var title by remember(session?.userId) { mutableStateOf(if(hasValidPostDraft)postDraftPrefs.getString("title","") ?: "" else "") }
    var price by remember(session?.userId) { mutableStateOf(if(hasValidPostDraft)postDraftPrefs.getString("price","") ?: "" else "") }
    var area by remember(session?.userId) { mutableStateOf(if(hasValidPostDraft)postDraftPrefs.getString("area","مرودشت") ?: "مرودشت" else "مرودشت") }
    var seller by remember(session?.userId) { mutableStateOf("") }
    var phone by remember(session?.userId) { mutableStateOf("") }
    var contactConsent by remember { mutableStateOf(context.getSharedPreferences("native_pending_ad",0).getBoolean("contact_consent",false)) }
    var description by remember(session?.userId) { mutableStateOf(if(hasValidPostDraft)postDraftPrefs.getString("description","") ?: "" else "") }
    var postDetailValues by remember(session?.userId) { mutableStateOf(run {
        if(!hasValidPostDraft) emptyMap() else runCatching {
            val json=JSONObject(postDraftPrefs.getString("details","{}") ?: "{}")
            val values=mutableMapOf<String,String>();val keys=json.keys()
            while(keys.hasNext()){val key=keys.next();val value=json.optString(key,"");if(value.isNotBlank()&&value!="null")values[key]=value}
            values.toMap()
        }.getOrDefault(emptyMap())
    }) }
    var photoUris by remember { mutableStateOf(run {
        val raw=context.getSharedPreferences("native_pending_ad",0).getString("photo_uris","[]") ?: "[]"
        val a=JSONArray(raw);(0 until a.length()).map{Uri.parse(a.getString(it))}
    }) }
    var pendingAdId by remember { mutableStateOf(context.getSharedPreferences("native_pending_ad",0).getString("ad_id","") ?: "") }
    var submissionKey by remember { mutableStateOf(context.getSharedPreferences("native_pending_ad",0).getString("key",java.util.UUID.randomUUID().toString()) ?: java.util.UUID.randomUUID().toString()) }
    var uploadedPaths by remember { mutableStateOf(run {
        val raw=context.getSharedPreferences("native_pending_ad",0).getString("uploaded_paths","[]") ?: "[]"
        val a=JSONArray(raw);(0 until a.length()).map{a.getString(it)}
    }) }
    var photoIndex by remember { mutableIntStateOf(context.getSharedPreferences("native_pending_ad",0).getInt("photo_index",0)) }
    LaunchedEffect(title,price,area,description,postDetailValues,postCategory,pendingAdId,session?.userId) {
        if(session?.userId.isNullOrBlank()||pendingAdId.isNotBlank()) return@LaunchedEffect
        val hasContent=title.isNotBlank()||price.isNotBlank()||description.isNotBlank()||postDetailValues.isNotEmpty()
        if(!hasContent){postDraftPrefs.edit().clear().apply();return@LaunchedEffect}
        val details=JSONObject().apply{postDetailValues.forEach{(key,value)->put(key,value)}}
        postDraftPrefs.edit().putString("title",title).putString("price",price).putString("area",area)
            .putString("description",description).putString("category",postCategory).putString("details",details.toString())
            .putLong("saved_at",System.currentTimeMillis()).apply()
    }
    val photoPicker=rememberLauncherForActivityResult(ActivityResultContracts.OpenMultipleDocuments()) { uris ->
        if(uris.isNotEmpty()){
            val merged=(photoUris+uris).distinct().take(5)
            uris.forEach{uri->try{context.contentResolver.takePersistableUriPermission(uri,Intent.FLAG_GRANT_READ_URI_PERMISSION)}catch(_:Exception){}}
            photoUris=merged
            context.getSharedPreferences("native_pending_ad",0).edit().putString("photo_uris",JSONArray(merged.map{it.toString()}).toString()).apply()
        }
    }
    val editPhotoPicker=rememberLauncherForActivityResult(ActivityResultContracts.OpenMultipleDocuments()) { uris ->
        if(uris.isNotEmpty()){
            val limit=(5-editImagePaths.size).coerceAtLeast(0)
            val merged=(editNewPhotoUris+uris).distinct().take(limit)
            uris.forEach{uri->try{context.contentResolver.takePersistableUriPermission(uri,Intent.FLAG_GRANT_READ_URI_PERMISSION)}catch(_:Exception){}}
            editNewPhotoUris=merged
        }
    }

    fun load() {
        if(!hasValidatedInternet) { loading=false; return }
        // Keep cached listings visible while a slow network refresh runs.
        loading = ads.isEmpty(); error = ""
        pool.execute {
            try {
                val raw=api(context,"/rest/v1/ads?select=id,title,category,price,area,description,seller,phone,details,contact_consent,source,source_sync_managed,status,owner_id,image_paths&status=eq.approved&order=created_at.desc,id.desc&limit=200")
                runCatching {
                    val source=JSONArray(raw)
                    val safe=JSONArray()
                    for(index in 0 until minOf(source.length(),50)) {
                        val item=source.optJSONObject(index) ?: continue
                        val publicAd=JSONObject()
                        listOf("id","title","category","price","area","description","seller","details","source","status","image_paths").forEach { key ->
                            if(item.has(key) && !item.isNull(key)) publicAd.put(key,item.get(key))
                        }
                        safe.put(publicAd)
                    }
                    feedCachePrefs.edit().putString("approved_ads_json",safe.toString()).apply()
                }
                val parsed=readAds(raw)
                val result=parsed
                (context as ComponentActivity).runOnUiThread { ads = result; totalAdsCount=maxOf(totalAdsCount,result.size); loading = false }
                pool.execute {
                    val accurateCount=runCatching { countApprovedAds(context) }.getOrNull()
                    if(accurateCount!=null) (context as ComponentActivity).runOnUiThread { totalAdsCount=accurateCount }
                }
            } catch (e:Exception) {
                (context as ComponentActivity).runOnUiThread { error = e.message ?: "خطای ارتباط"; loading = false }
            }
        }
    }
    fun openAdDetail(ad:Ad) {
        detail=ad
        sellerAdsForDetail=emptyList();sellerAdsTotalCount=0;sellerAdsLoading=ad.ownerId.isNotBlank();sellerAdsForId=ad.id
        if(ad.ownerId.isNotBlank()) {
            val owner=ad.ownerId
            pool.execute {
                try {
                    val all=mutableListOf<Ad>();var offset=0
                    while(true) {
                        val raw=api(context,"/rest/v1/ads?select=id,title,category,price,area,description,details,status,owner_id,image_paths&owner_id=eq."+Uri.encode(owner)+"&status=eq.approved&order=created_at.desc,id.desc&limit=500&offset="+offset)
                        val page=readAds(raw).filter{it.id!=ad.id && it.status=="approved" && it.ownerId==owner}
                        all.addAll(page);offset+=JSONArray(raw).length()
                        if(JSONArray(raw).length()<500)break
                    }
                    val count=all.size;val cards=runCatching{resolveAdImages(context,all.take(6),includeGallery=false)}.getOrDefault(all.take(6))
                    (context as ComponentActivity).runOnUiThread {
                        if(detail?.id==ad.id && sellerAdsForId==ad.id) { sellerAdsForDetail=cards;sellerAdsTotalCount=count;sellerAdsLoading=false }
                    }
                } catch(_:Exception) {
                    (context as ComponentActivity).runOnUiThread { if(detail?.id==ad.id && sellerAdsForId==ad.id) sellerAdsLoading=false }
                }
            }
        }
        if(ad.imagePaths.isEmpty() || ad.imageUrls.size>=ad.imagePaths.size) return
        val token=session?.access
        pool.execute {
            val full=runCatching { resolveAdImages(context,listOf(ad),token,includeGallery=true).firstOrNull() }.getOrNull()
            if(full!=null) (context as ComponentActivity).runOnUiThread { if(detail?.id==ad.id) detail=full }
        }
    }
    fun refreshConnection() {
        val connected=hasValidatedConnection()
        if(connected==hasValidatedInternet) {
            if(connected) load()
        } else {
            hasValidatedInternet=connected
        }
    }
    LaunchedEffect(hasValidatedInternet) {
        if(hasValidatedInternet) load()
    }
    LaunchedEffect(Unit) { kotlinx.coroutines.delay(2000); splashMinElapsed = true }
    fun loadUnreadMessageCount() {
        val current=session
        if(current==null){unreadMessageCount=0;incomingMessageAlert=false;return}
        pool.execute {
            try {
                val raw=api(context,"/rest/v1/ad_messages?select=id&sender_id=neq."+Uri.encode(current.userId)+"&read_at=is.null&limit=500",token=saved(context)?.access ?: current.access)
                val count=JSONArray(raw).length()
                (context as ComponentActivity).runOnUiThread { unreadMessageCount=count }
            }catch(_:Exception){}
        }
    }
    fun loadAdminData() {
        val current=session ?: return
        if(!isAdmin) return
        adminLoading=true;adminError=""
        pool.execute {
            try {
                val token=saved(context)?.access ?: current.access
                val adsRaw=api(context,"/rest/v1/ads?select=id,title,category,price,area,description,seller,phone,details,contact_consent,source,source_sync_managed,status,owner_id,image_paths&status=eq.pending&order=created_at.asc&limit=100",token=token)
                val reportsRaw=api(context,"/rest/v1/ad_reports?select=id,ad_id,reason,description,status,created_at,ads(title,category)&status=eq.pending&order=created_at.desc&limit=100",token=saved(context)?.access ?: token)
                val reportsArray=JSONArray(reportsRaw)
                val parsedReports=(0 until reportsArray.length()).map { index ->
                    val o=reportsArray.getJSONObject(index)
                    val ad=o.optJSONObject("ads")
                    AdminReport(o.optString("id"),o.optString("ad_id"),ad?.optString("title") ?: "آگهی حذف‌شده",ad?.optString("category") ?: "دسته نامشخص",o.optString("reason"),o.optString("description"),o.optString("created_at"))
                }
                (context as ComponentActivity).runOnUiThread {
                    adminPendingAds=readAds(adsRaw)
                    adminReports=parsedReports
                    adminLoading=false
                }
            }catch(e:Exception) {
                (context as ComponentActivity).runOnUiThread {
                    adminError=e.message ?: "دریافت اطلاعات مدیریت ناموفق بود"
                    adminLoading=false
                }
            }
        }
    }
    fun checkAdminAccess() {
        val current=session
        if(current==null) { isAdmin=false;return }
        isAdmin=false
        pool.execute {
            try {
                val raw=api(context,"/rest/v1/rpc/is_admin","POST","{}",saved(context)?.access ?: current.access)
                val allowed=raw.trim().trim('"').equals("true",ignoreCase=true)
                (context as ComponentActivity).runOnUiThread {
                    isAdmin=allowed
                    if(allowed && tab=="مدیریت") loadAdminData()
                    else if(!allowed && tab=="مدیریت") adminError="این حساب دسترسی مدیر ندارد. اگر نقش مدیر تازه فعال شده، دوباره بررسی کن."
                }
            }catch(_:Exception) {
                (context as ComponentActivity).runOnUiThread { isAdmin=false }
            }
        }
    }
    fun resolveAdminAd(ad:Ad,status:String) {
        val current=session ?: return
        if(!isAdmin || status !in listOf("approved","rejected")) return
        adminActionId=ad.id;adminError=""
        pool.execute {
            try {
                val raw=api(context,"/rest/v1/ads?id=eq."+Uri.encode(ad.id)+"&status=eq.pending","PATCH",JSONObject().put("status",status).toString(),saved(context)?.access ?: current.access,prefer="return=representation")
                val rows=JSONArray(raw)
                if(rows.length()==0 || rows.getJSONObject(0).optString("status")!=status) throw IllegalStateException("وضعیت آگهی تغییر نکرد؛ فهرست را تازه‌سازی کنید.")
                (context as ComponentActivity).runOnUiThread {
                    adminActionId=""
                    loadAdminData()
                    load()
                }
            }catch(e:Exception) {
                (context as ComponentActivity).runOnUiThread { adminActionId="";adminError=e.message ?: "تغییر وضعیت آگهی ناموفق بود" }
            }
        }
    }
    fun resolveAdminReport(report:AdminReport,status:String) {
        val current=session ?: return
        if(!isAdmin || status !in listOf("reviewed","dismissed")) return
        adminActionId=report.id;adminError=""
        pool.execute {
            try {
                api(context,"/rest/v1/rpc/admin_resolve_ad_report","POST",JSONObject().put("p_report_id",report.id).put("p_status",status).put("p_note","بررسی از اپلیکیشن اندروید").toString(),saved(context)?.access ?: current.access)
                (context as ComponentActivity).runOnUiThread { adminActionId="";loadAdminData() }
            }catch(e:Exception) {
                (context as ComponentActivity).runOnUiThread { adminActionId="";adminError=e.message ?: "ثبت نتیجه گزارش ناموفق بود" }
            }
        }
    }
    LaunchedEffect(session?.userId,hasValidatedInternet) {
        if(session!=null) {
            loadUnreadMessageCount()
            if(hasValidatedInternet) checkAdminAccess()
        } else { unreadMessageCount=0;incomingMessageAlert=false;isAdmin=false }
    }
    fun loadConversations(silent:Boolean=false) {
        if(!silent) { incomingMessageAlert=false;incomingMessageAlertConversationId="";loadUnreadMessageCount() }
        val current=session
        if(current==null){tab="حساب";return}
        if(!silent){chatBusy=true;chatError=""}
        pool.execute {
            try {
                val raw=api(context,"/rest/v1/ad_conversations?select=id,ad_id,buyer_id,seller_id,ads(title)&or=(buyer_id.eq."+Uri.encode(current.userId)+",seller_id.eq."+Uri.encode(current.userId)+")&order=last_message_at.desc&limit=50",token=saved(context)?.access ?: current.access)
                val arr=JSONArray(raw)
                val result=(0 until arr.length()).map{i->
                    val o=arr.getJSONObject(i);val ad=o.optJSONObject("ads")
                    val buyer=o.optString("buyer_id");val peer=if(buyer==current.userId)"فروشنده" else "خریدار"
                    Conversation(o.optString("id"),o.optString("ad_id"),ad?.optString("title") ?: "گفت‌وگو درباره آگهی",peer)
                }
                (context as ComponentActivity).runOnUiThread{conversations=result;if(!silent)chatBusy=false}
            }catch(e:Exception){(context as ComponentActivity).runOnUiThread{if(!silent){chatError=e.message ?: "دریافت گفتگوها ناموفق بود";chatBusy=false}}}
        }
    }
    fun loadMessages(conversation:Conversation,silent:Boolean=false) {
        if(!silent){incomingMessageAlert=false;incomingMessageAlertConversationId="";selectedConversation=conversation;chatBusy=true;chatError="";messages=emptyList();tab="گفتگو"}
        pool.execute {
            try {
                val raw=api(context,"/rest/v1/ad_messages?select=id,sender_id,body,created_at,read_at&conversation_id=eq."+Uri.encode(conversation.id)+"&order=created_at.asc&limit=200",token=saved(context)?.access ?: session?.access)
                val arr=JSONArray(raw)
                val result=(0 until arr.length()).map{i->val o=arr.getJSONObject(i);ChatMessage(o.optString("id"),o.optString("sender_id"),o.optString("body"),o.optString("created_at"),o.optString("read_at"))}
                try{api(context,"/rest/v1/rpc/mark_ad_messages_read","POST",JSONObject().put("p_conversation_id",conversation.id).toString(),saved(context)?.access ?: session?.access);loadUnreadMessageCount()}catch(_:Exception){}
                (context as ComponentActivity).runOnUiThread{messages=result;if(!silent)chatBusy=false}
            }catch(e:Exception){(context as ComponentActivity).runOnUiThread{if(!silent){chatError=e.message ?: "دریافت پیام‌ها ناموفق بود";chatBusy=false}}}
        }
    }
    fun startConversation(ad:Ad) {
        val current=session
        if(current==null){pendingChatAd=ad;detail=null;tab="حساب";message="برای ارسال پیام ابتدا وارد حساب شوید.";return}
        if(ad.ownerId.isBlank() || ad.ownerId==current.userId){message="امکان شروع گفت‌وگو با آگهی خودتان وجود ندارد.";return}
        chatBusy=true
        pool.execute {
            try {
                val raw=api(context,"/rest/v1/rpc/open_ad_conversation","POST",JSONObject().put("p_ad_id",ad.id).toString(),saved(context)?.access ?: current.access)
                val id=raw.trim().trim('"')
                val conversation=Conversation(id,ad.id,ad.title,ad.seller.ifBlank{"آگهی‌دهنده"})
                (context as ComponentActivity).runOnUiThread{detail=null;chatBusy=false;loadMessages(conversation)}
            }catch(e:Exception){(context as ComponentActivity).runOnUiThread{chatBusy=false;message=e.message ?: "شروع گفت‌وگو ناموفق بود"}}
        }
    }
    fun sendMessage() {
        val current=session;val conversation=selectedConversation;val body=chatBody.trim()
        if(current==null || conversation==null || body.isBlank() || chatBusy)return
        chatBusy=true;chatError=""
        pool.execute {
            try {
                api(context,"/rest/v1/rpc/send_ad_message","POST",JSONObject().put("p_conversation_id",conversation.id).put("p_body",body.take(2000)).toString(),saved(context)?.access ?: current.access)
                (context as ComponentActivity).runOnUiThread{chatBody="";chatBusy=false;loadMessages(conversation,true)}
            }catch(e:Exception){(context as ComponentActivity).runOnUiThread{chatError=e.message ?: "ارسال پیام ناموفق بود";chatBusy=false}}
        }
    }
    LaunchedEffect(tab) {
        if(tab=="پیام‌ها" && Build.VERSION.SDK_INT>=33 && !notificationPermissionAsked && ContextCompat.checkSelfPermission(context,Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED) {
            notificationPermissionAsked=true
            notificationPermissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
        }
    }
    LaunchedEffect(session?.access, hasValidatedInternet) {
        val current=session
        if(current==null || !hasValidatedInternet) {
            realtimeConnected=false
            if(current==null) { unreadMessageCount=0;incomingMessageAlert=false }
            return@LaunchedEffect
        }
        val socket=AdRealtimeSocket(
            API,
            KEY,
            accessTokenProvider={
                val token=saved(context)?.access?.takeIf{it.isNotBlank()} ?: current.access
                runCatching { api(context,"/rest/v1/ad_conversations?select=id&limit=1",token=token) }
                val latest=saved(context)?.takeIf{it.access.isNotBlank()} ?: current
                (context as ComponentActivity).runOnUiThread {
                    if(session?.userId==latest.userId && session?.access!=latest.access) session=latest
                }
                latest.access
            },
            userId=current.userId,
            conversationId=null,
            onEvent={record,eventType->
                (context as ComponentActivity).runOnUiThread {
                    val incoming=record.optString("sender_id")!=session?.userId
                    when(tab) {
                        "گفتگو" -> {
                            if(MainActivity.isAppInForeground && selectedConversation?.id==record.optString("conversation_id")) selectedConversation?.let{loadMessages(it,true)}
                            else if(eventType=="INSERT" && incoming) {
                                incomingMessageAlert=true
                                incomingMessageAlertConversationId=record.optString("conversation_id")
                            }
                        }
                        "پیام‌ها" -> loadConversations(true)
                        else -> if(eventType=="INSERT" && incoming) {
                            incomingMessageAlert=true
                            incomingMessageAlertConversationId=record.optString("conversation_id")
                        }
                    }
                    if(eventType=="INSERT" && incoming && !MainActivity.isAppInForeground) showAdMessageNotification(context)
                    loadUnreadMessageCount()
                }
            },
            onConnectionChanged={connected->
                (context as ComponentActivity).runOnUiThread { realtimeConnected=connected }
            }
        )
        socket.start()
        try {
            awaitCancellation()
        } catch(cancelled:CancellationException) {
            throw cancelled
        } finally {
            socket.close()
            realtimeConnected=false
        }
    }
    LaunchedEffect(messages.size, tab) {
        if(tab=="گفتگو" && messages.isNotEmpty()) chatListState.animateScrollToItem(messages.lastIndex)
    }
    LaunchedEffect((context as MainActivity).foregroundForCompose) {
        if(!(context as MainActivity).foregroundForCompose || session==null) return@LaunchedEffect
        kotlinx.coroutines.delay(350)
        if(tab=="گفتگو") {
            if(selectedConversation?.id==incomingMessageAlertConversationId) {
                incomingMessageAlert=false
                incomingMessageAlertConversationId=""
            }
            selectedConversation?.let{loadMessages(it,true)}
        } else if(tab=="پیام‌ها") {
            incomingMessageAlert=false
            incomingMessageAlertConversationId=""
            loadConversations(true)
        } else loadUnreadMessageCount()
    }
    LaunchedEffect(session?.access, hasValidatedInternet, realtimeConnected, tab, selectedConversation?.id, (context as MainActivity).foregroundForCompose) {
        if(session==null || !hasValidatedInternet || realtimeConnected || !(context as MainActivity).foregroundForCompose) return@LaunchedEffect
        while(!realtimeConnected) {
            kotlinx.coroutines.delay(12000)
            if(realtimeConnected) break
            if(tab=="گفتگو") selectedConversation?.let{loadMessages(it,true)}
            else if(tab=="پیام‌ها") loadConversations(true)
            else loadUnreadMessageCount()
        }
    }
    fun loadMyAds() {
        val current = session
        if(current == null || current.userId.isBlank()) { myAdsError="برای مشاهده آگهی‌های خود وارد حساب شوید."; return }
        myAdsLoading=true; myAdsError=""
        pool.execute {
            try {
                val result=resolveAdImages(context,readAds(api(context,"/rest/v1/ads?select=*&owner_id=eq."+Uri.encode(current.userId)+"&order=created_at.desc&limit=100",token=current.access)),current.access)
                (context as ComponentActivity).runOnUiThread { myAds=result; myAdsLoading=false }
            } catch(e:Exception) {
                (context as ComponentActivity).runOnUiThread { myAdsError=e.message ?: "دریافت آگهی‌ها ناموفق بود"; myAdsLoading=false }
            }
        }
    }
    fun openEditAd(ad:Ad) {
        editingAd=ad;editTitle=ad.title;editPrice=ad.price;editArea=ad.area
        editSeller=ad.seller;editPhone=ad.phone;editDescription=ad.description
        editConsent=ad.contactConsent;editCategory=ad.category
        val detailObject=try{JSONObject(ad.detailsJson)}catch(_:Exception){JSONObject()}
        editDetailValues=detailObject.keys().asSequence().associateWith{key->detailObject.optString(key,"")}
        editImagePaths=ad.imagePaths.toList();editRemovedPaths=emptyList();editNewPhotoUris=emptyList();editImageUrls=ad.imageUrlMap
        editError="";tab="ویرایش آگهی"
    }
    fun saveEditedAd() {
        val current=session ?: run { tab="حساب";message="برای ویرایش آگهی وارد حساب شوید.";return }
        val target=editingAd ?: return
        if(busy)return
        if(editTitle.trim().length !in 3..70 || editSeller.trim().length !in 2..60 || !Regex("^09[0-9]{9}$").matches(editPhone.trim())) {
            editError="عنوان، نام آگهی‌دهنده یا شماره موبایل معتبر نیست.";return
        }
        if(editImagePaths.size+editNewPhotoUris.size>5){editError="حداکثر ۵ تصویر برای هر آگهی مجاز است.";return}
        val detailsObject=JSONObject().apply{editDetailValues.forEach{(key,value)->put(key,value)}}
        val keptPaths=editImagePaths.toList()
        val removedPaths=editRemovedPaths.toList()
        val selectedUris=editNewPhotoUris.toList()
        val imagesChanged=keptPaths!=target.imagePaths || selectedUris.isNotEmpty()
        busy=true;editError=""
        pool.execute {
            var textSaved=false
            val uploadedThisAttempt=mutableListOf<String>()
            try {
                val payload=JSONObject().put("p_ad_id",target.id).put("p_title",editTitle.trim())
                    .put("p_category",editCategory).put("p_price",if(editPrice.isBlank())"قیمت ثبت نشده" else if(normalizeSearch(editPrice) in listOf("توافقی","قابل توافق","رایگان","مجانی")) if(normalizeSearch(editPrice) in listOf("رایگان","مجانی"))"رایگان" else "توافقی" else editPrice.filter{it.isDigit()})
                    .put("p_area",editArea.trim()).put("p_description",editDescription.trim())
                    .put("p_seller",editSeller.trim()).put("p_phone",editPhone.trim())
                    .put("p_details",detailsObject).put("p_contact_consent",editConsent)
                api(context,"/rest/v1/rpc/edit_own_ad_with_contact_consent","POST",payload.toString(),current.access)
                textSaved=true
                val finalPaths=keptPaths.toMutableList()
                for(uri in selectedUris){
                    val path=target.id+"/"+java.util.UUID.randomUUID().toString()+".webp"
                    val bytes=compressPhoto(context,uri)
                    val connection=URL(API+"/storage/v1/object/ad-images/"+path).openConnection() as HttpURLConnection
                    connection.requestMethod="POST";connection.connectTimeout=20000;connection.readTimeout=30000
                    connection.setRequestProperty("apikey",KEY)
                    connection.setRequestProperty("Authorization","Bearer "+(saved(context)?.access ?: current.access))
                    connection.setRequestProperty("Content-Type","image/webp")
                    connection.setRequestProperty("x-upsert","false")
                    connection.doOutput=true;connection.outputStream.use{it.write(bytes)}
                    val code=connection.responseCode
                    val response=(if(code in 200..299)connection.inputStream else connection.errorStream)?.bufferedReader()?.use{it.readText()} ?: ""
                    connection.disconnect()
                    if(code !in 200..299)throw IllegalStateException("بارگذاری تصویر جدید ناموفق بود: "+response.take(120))
                    uploadedThisAttempt.add(path);finalPaths.add(path)
                }
                if(imagesChanged){
                    api(context,"/rest/v1/rpc/attach_ad_images","POST",JSONObject().put("p_ad_id",target.id).put("p_paths",JSONArray(finalPaths)).toString(),current.access)
                }
                var cleanupWarning=false
                if(removedPaths.isNotEmpty()){
                    try{api(context,"/storage/v1/object/ad-images","DELETE",JSONObject().put("prefixes",JSONArray(removedPaths)).toString(),current.access)}
                    catch(_:Exception){cleanupWarning=true}
                }
                (context as ComponentActivity).runOnUiThread {
                    busy=false;editingAd=null;tab="آگهی‌های من"
                    editImagePaths=emptyList();editRemovedPaths=emptyList();editNewPhotoUris=emptyList();editImageUrls=emptyMap()
                    message=if(cleanupWarning)"ویرایش ثبت شد؛ تصاویر از آگهی برداشته شدند اما پاک‌سازی فایل‌های ذخیره‌شده کامل نشد." else "ویرایش و تصاویر ثبت شد و آگهی برای بررسی دوباره ارسال شد."
                    loadMyAds();load()
                }
            } catch(e:Exception) {
                if(uploadedThisAttempt.isNotEmpty()){
                    try{api(context,"/storage/v1/object/ad-images","DELETE",JSONObject().put("prefixes",JSONArray(uploadedThisAttempt)).toString(),current.access)}catch(_:Exception){}
                }
                (context as ComponentActivity).runOnUiThread {
                    busy=false
                    editError=(if(textSaved)"متن آگهی ذخیره شد، اما به‌روزرسانی تصاویر کامل نشد. دوباره تلاش کنید. " else "ذخیره ویرایش انجام نشد: ")+(e.message ?: "خطای ارتباط")
                }
            }
        }
    }
    fun markMineSold(ad:Ad) {
        val current=session ?: run { tab="حساب";message="برای تغییر وضعیت آگهی وارد حساب شوید.";return }
        if(busy)return
        busy=true;message=""
        pool.execute {
            try {
                api(context,"/rest/v1/rpc/mark_own_ad_sold","POST",JSONObject().put("p_ad_id",ad.id).toString(),current.access)
                (context as ComponentActivity).runOnUiThread {
                    busy=false;soldConfirmation=null
                    message="وضعیت آگهی به فروخته‌شده تغییر کرد."
                    loadMyAds();load()
                }
            } catch(e:Exception) {
                (context as ComponentActivity).runOnUiThread {
                    busy=false
                    message="تغییر وضعیت انجام نشد: "+(e.message ?: "خطای ارتباط")
                }
            }
        }
    }
    fun deleteMineAd(ad:Ad) {
        val current=session ?: run { tab="حساب";message="برای حذف آگهی وارد حساب شوید.";return }
        if(busy)return
        busy=true;message=""
        pool.execute {
            try {
                val deleted=api(context,"/rest/v1/ads?id=eq."+Uri.encode(ad.id)+"&owner_id=eq."+Uri.encode(current.userId),"DELETE",token=current.access,prefer="return=representation")
                if(JSONArray(deleted).length()==0)throw IllegalStateException("آگهی حذف نشد؛ ممکن است وضعیت آن قابل حذف نباشد یا به‌روزرسانی شده باشد.")
                (context as ComponentActivity).runOnUiThread {
                    busy=false;deleteConfirmation=null
                    message="آگهی حذف شد."
                    loadMyAds();load()
                }
            } catch(e:Exception) {
                (context as ComponentActivity).runOnUiThread {
                    busy=false
                    message="حذف آگهی انجام نشد: "+(e.message ?: "خطای ارتباط")
                }
            }
        }
    }
    fun persistSearchPresets(items:List<SavedSearch>) {
        savedSearches=items.take(10)
        searchPresetPrefs.edit().putString("presets",serializeSavedSearches(savedSearches)).apply()
    }
    fun saveCurrentSearch() {
        val name=when {
            query.isNotBlank()->query.trim().take(48)
            category!="همه"->category
            areaFilter!="همه محدوده‌ها"->areaFilter
            else->"جست‌وجوی مرودشت"
        }
        val preset=SavedSearch(name,query,category,minPrice,maxPrice,areaFilter,detailFilters.toMap(),onlyWithPhoto,sortOrder)
        persistSearchPresets((listOf(preset)+savedSearches.filterNot { it==preset }).take(10))
        message="جست‌وجو روی همین دستگاه ذخیره شد."
    }
    fun applySearchPreset(preset:SavedSearch) {
        query=preset.query;category=preset.category;minPrice=preset.minPrice;maxPrice=preset.maxPrice
        areaFilter=preset.area;detailFilters=preset.detailFilters;onlyWithPhoto=preset.onlyWithPhoto
        sortOrder=preset.sortOrder;tab="خانه";filtersExpanded=false;message="جست‌وجوی ذخیره‌شده اعمال شد."
    }
    val sourceAds = if(tab=="آگهی‌های من") myAds else ads
    val normalizedQuery=normalizeSearch(query)
    val minValue=parseToman(minPrice)
    val maxValue=parseToman(maxPrice)
    val homeRefreshState = rememberPullToRefreshState()
    val visible = remember(sourceAds, category, normalizedQuery, minValue, maxValue, areaFilter, detailFilters, onlyWithPhoto, favorites, tab, sortOrder) {
        sourceAds.filter { a ->
            val searchable=normalizeSearch(a.title + " " + a.description + " " + a.area + " " + a.details)
            val adPrice=parseToman(a.price)
            val structured=try { JSONObject(a.detailsJson) } catch(_:Exception) { JSONObject() }
            val structuredMatches=detailFilters.all { (key,value) -> structured.optString(key)==value }
            (category == "همه" || a.category == category) &&
            (normalizedQuery.isBlank() || searchable.contains(normalizedQuery)) &&
            (tab != "علاقه‌مندی" || favorites.contains(a.id)) &&
            (minValue == null || (adPrice != null && adPrice >= minValue)) &&
            (maxValue == null || (adPrice != null && adPrice <= maxValue)) &&
            (areaFilter == "همه محدوده‌ها" || normalizeSearch(a.area).contains(normalizeSearch(areaFilter))) &&
            (!onlyWithPhoto || hasAdPhoto(a.imagePaths)) && structuredMatches
        }.let { filtered ->
            when(sortOrder) {
                "ارزان‌ترین" -> filtered.sortedBy { parseToman(it.price) ?: Long.MAX_VALUE }
                "گران‌ترین" -> filtered.sortedByDescending { parseToman(it.price) ?: Long.MIN_VALUE }
                else -> filtered
            }
        }
    }

    MaterialTheme(colorScheme = darkColorScheme(primary=GoldPrimary, onPrimary=Color(0xFF090909), secondary=GoldLight, background=Pale, surface=SurfaceBlack, onSurface=Dark, onBackground=Dark), shapes=Shapes(small=RoundedCornerShape(11.dp),medium=RoundedCornerShape(16.dp),large=RoundedCornerShape(22.dp))) {
        CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Rtl) {
        Surface(Modifier.fillMaxSize(), color=Pale) {
            if(soldConfirmation!=null) {
                val target=soldConfirmation!!
                AlertDialog(
                    onDismissRequest={if(!busy)soldConfirmation=null},
                    title={Text("تأیید وضعیت آگهی")},
                    text={
                        Column(verticalArrangement=Arrangement.spacedBy(8.dp)) {
                            Text("«"+target.title+"» به‌عنوان فروخته‌شده علامت‌گذاری شود؟")
                            if(message.isNotBlank()) Text(message,color=MaterialTheme.colorScheme.error,fontSize=12.sp)
                        }
                    },
                    confirmButton={TextButton(onClick={markMineSold(target)},enabled=!busy){Text(if(busy)"در حال ثبت…" else "بله، فروخته شد",style=androidx.compose.ui.text.TextStyle(brush=GoldMetal))}},
                    dismissButton={TextButton(onClick={soldConfirmation=null},enabled=!busy){Text("انصراف")}}
                )
            }
            if(deleteConfirmation!=null) {
                val target=deleteConfirmation!!
                AlertDialog(
                    onDismissRequest={if(!busy)deleteConfirmation=null},
                    title={Text("حذف آگهی")},
                    text={
                        Column(verticalArrangement=Arrangement.spacedBy(8.dp)) {
                            Text("«"+target.title+"» برای همیشه حذف شود؟ این عملیات قابل بازگشت نیست.")
                            Text("حذف فقط برای آگهی‌های در انتظار بررسی، ردشده یا فروخته‌شده مجاز است.",fontSize=11.sp,color=Color(0xFFAAA28F))
                            if(message.startsWith("حذف آگهی انجام نشد")) Text(message,color=MaterialTheme.colorScheme.error,fontSize=12.sp)
                        }
                    },
                    confirmButton={TextButton(onClick={deleteMineAd(target)},enabled=!busy){Text(if(busy)"در حال حذف…" else "حذف قطعی",color=MaterialTheme.colorScheme.error)}},
                    dismissButton={TextButton(onClick={deleteConfirmation=null},enabled=!busy){Text("انصراف")}}
                )
            }
            BackHandler(enabled = detail != null || tab != "خانه" || soldConfirmation != null || deleteConfirmation != null) {
                when {
                    deleteConfirmation != null -> deleteConfirmation = null
                    soldConfirmation != null -> soldConfirmation = null
                    detail != null -> detail = null
                    tab == "گفتگو" -> { tab = "پیام‌ها"; selectedConversation = null; loadConversations() }
                    tab == "پیام‌ها" -> tab = "حساب"
                    tab == "مدیریت" -> tab = "حساب"
                    tab == "آگهی‌های من" || tab == "علاقه‌مندی" -> tab = "حساب"
                    tab == "ویرایش آگهی" -> { editingAd = null; tab = "آگهی‌های من" }
                    tab == "گزارش" -> { tab = "خانه"; detail = reportTarget }
                    tab == "حساب" && session == null && authMode == "ثبت‌نام" -> { authMode = "ورود"; message = "" }
                    tab == "حساب" -> { tab = "خانه"; authMode = "ورود"; message = "" }
                    tab == "ثبت آگهی" -> tab = "خانه"
                    else -> tab = "خانه"
                }
            }
            when {
                !splashMinElapsed && tab == "خانه" && detail == null -> LuxurySplashScreen()
                detail != null -> DetailPage(detail!!, favorites.contains(detail!!.id), ads.filter { it.id!=detail!!.id }.map { candidate -> candidate to relatedAdScore(detail!!.category,detail!!.title,detail!!.description,detail!!.detailsJson,detail!!.area,detail!!.price,candidate.category,candidate.title,candidate.description,candidate.detailsJson,candidate.area,candidate.price) }.filter { it.second>0 && it.first.id !in sellerAdsForDetail.map { seller -> seller.id } }.sortedWith(compareByDescending<Pair<Ad,Int>>{it.second}.thenByDescending{it.first.id}).take(6).map{it.first}, sellerAdsForDetail, sellerAdsTotalCount, sellerAdsLoading, { detail=null }, {
                    toggleFavorite(detail!!.id)
                }, { startConversation(detail!!) }, { question -> chatBody=question;startConversation(detail!!) }, {
                    reportTarget=detail;detail=null;if(session==null){tab="حساب";message="برای ثبت گزارش محرمانه ابتدا وارد حساب شوید."}else{reportReason="اطلاعات نادرست";reportDescription="";tab="گزارش"}
                }, { related -> openAdDetail(related) })
                tab == "حساب" && recoveryAccessToken != null -> Column(Modifier.fillMaxSize().background(Pale).verticalScroll(rememberScrollState()).padding(horizontal=22.dp,vertical=22.dp),verticalArrangement=Arrangement.spacedBy(14.dp)) {
                    Text("بازیابی گذرواژه",fontSize=22.sp,fontWeight=FontWeight.ExtraBold,style=androidx.compose.ui.text.TextStyle(brush=GoldMetal))
                    Text("پیوند ایمیل تأیید شد. گذرواژه جدید و امنی انتخاب کن.",fontSize=12.sp,color=Ink,lineHeight=20.sp)
                    OutlinedTextField(newPassword,{newPassword=it},Modifier.fillMaxWidth(),label={Text("گذرواژه جدید")},singleLine=true,visualTransformation=PasswordVisualTransformation(),keyboardOptions=KeyboardOptions(keyboardType=KeyboardType.Password),shape=RoundedCornerShape(14.dp),colors=OutlinedTextFieldDefaults.colors(focusedBorderColor=GoldLight,focusedLabelColor=GoldLight,unfocusedBorderColor=BorderGold,focusedTextColor=Dark,unfocusedTextColor=Dark))
                    OutlinedTextField(confirmNewPassword,{confirmNewPassword=it},Modifier.fillMaxWidth(),label={Text("تکرار گذرواژه جدید")},singleLine=true,visualTransformation=PasswordVisualTransformation(),keyboardOptions=KeyboardOptions(keyboardType=KeyboardType.Password),shape=RoundedCornerShape(14.dp),colors=OutlinedTextFieldDefaults.colors(focusedBorderColor=GoldLight,focusedLabelColor=GoldLight,unfocusedBorderColor=BorderGold,focusedTextColor=Dark,unfocusedTextColor=Dark))
                    if(message.isNotBlank()) Text(message,color=GoldLight,fontSize=12.sp,lineHeight=18.sp)
                    Button(onClick={
                        if(newPassword.length<8){message="گذرواژه باید حداقل ۸ نویسه داشته باشد.";return@Button}
                        if(newPassword!=confirmNewPassword){message="تکرار گذرواژه یکسان نیست.";return@Button}
                        val token=recoveryAccessToken ?: return@Button
                        busy=true;message=""
                        pool.execute {
                            try {
                                api(context,"/auth/v1/user","PUT",JSONObject().put("password",newPassword).toString(),token)
                                (context as ComponentActivity).runOnUiThread {
                                    recoveryAccessToken=null;recoveryRefreshToken=null;context.getSharedPreferences("native_account",0).edit().remove("recovery_pending").apply();newPassword="";confirmNewPassword=""
                                    session=saved(context);tab="خانه";busy=false;message="گذرواژه با موفقیت تغییر کرد. اکنون می‌توانی وارد حساب شوی."
                                }
                            } catch(e:Exception) { (context as ComponentActivity).runOnUiThread { busy=false;message=e.message ?: "تغییر گذرواژه ناموفق بود." } }
                        }
                    },Modifier.fillMaxWidth().height(54.dp).shadow(8.dp,RoundedCornerShape(15.dp)).clip(RoundedCornerShape(15.dp)).background(GoldMetal,RoundedCornerShape(15.dp)),enabled=!busy,shape=RoundedCornerShape(15.dp),colors=ButtonDefaults.buttonColors(containerColor=Color.Transparent,contentColor=Color(0xFF080808),disabledContainerColor=Color.Transparent)){Text(if(busy)"در حال ذخیره…" else "ثبت گذرواژه جدید",fontWeight=FontWeight.ExtraBold)}
                    TextButton(onClick={recoveryAccessToken=null;recoveryRefreshToken=null;context.getSharedPreferences("native_account",0).edit().remove("recovery_pending").remove("session_enc").remove("session").apply();session=null;tab="حساب";authMode="ورود";message=""}){Text("بازگشت به ورود",color=GoldLight)}
                }
                tab == "حساب" && session == null -> Column(Modifier.fillMaxSize().background(Pale).verticalScroll(rememberScrollState()).padding(horizontal=22.dp, vertical=18.dp), verticalArrangement=Arrangement.spacedBy(12.dp)) {
                    Row(Modifier.fillMaxWidth(), verticalAlignment=Alignment.CenterVertically) {
                        IconButton(onClick={if(authMode=="ثبت‌نام"){authMode="ورود";message=""}else{tab="خانه";message=""}}) { Icon(Icons.Default.ArrowBack,if(authMode=="ثبت‌نام")"بازگشت به ورود" else "بازگشت به خانه",tint=GoldLight) }
                        Text(if(authMode=="ثبت‌نام")"بازگشت به ورود" else "بازگشت به خانه",style=androidx.compose.ui.text.TextStyle(brush=GoldMetal),fontSize=13.sp,fontWeight=FontWeight.SemiBold)
                    }
                    Surface(Modifier.fillMaxWidth(),shape=RoundedCornerShape(25.dp),color=SurfaceRaised,border=BorderStroke(1.dp,BorderGold)) {
                        Column(Modifier.background(Brush.linearGradient(listOf(Color(0xFF080808),Color(0xFF21180D),Color(0xFF3B2A16)))).padding(22.dp),verticalArrangement=Arrangement.spacedBy(8.dp)) {
                            Text("✦",fontSize=22.sp,style=androidx.compose.ui.text.TextStyle(brush=GoldMetal))
                            Text(if(authMode=="ثبت‌نام")"حساب اختصاصی خودت را بساز" else "به جمع همشهری‌ها خوش آمدی",fontSize=20.sp,fontWeight=FontWeight.ExtraBold,style=androidx.compose.ui.text.TextStyle(brush=GoldMetal))
                            Text(if(authMode=="ثبت‌نام")"با چند مرحله ساده عضو بازار محلی مرودشت شو." else "وارد شو تا آگهی ثبت کنی، پیام بدهی و آگهی‌ها را ذخیره کنی.",fontSize=12.sp,color=Color.White.copy(alpha=.86f),lineHeight=20.sp)
                            Box(Modifier.fillMaxWidth(.34f).height(2.dp).background(GoldMetal))
                        }
                    }
                    Text(if(authMode=="ثبت‌نام")"ساخت حساب رایگان" else "ورود به حساب",fontSize=22.sp,fontWeight=FontWeight.ExtraBold,color=Dark)
                    Text(if(authMode=="ثبت‌نام")"اطلاعات را دقیق وارد کن؛ ایمیل برای تأیید حساب استفاده می‌شود." else "با ایمیل و گذرواژه حساب خود وارد شو.",fontSize=12.sp,color=Color(0xFFAAA28F),lineHeight=19.sp)
                    if(authMode=="ثبت‌نام") {
                        OutlinedTextField(displayName,{displayName=it.take(60)},Modifier.fillMaxWidth(),label={Text("نام و نام خانوادگی")},singleLine=true,shape=RoundedCornerShape(14.dp),colors=OutlinedTextFieldDefaults.colors(focusedBorderColor=GoldLight,focusedLabelColor=GoldLight,unfocusedBorderColor=BorderGold,focusedTextColor=Dark,unfocusedTextColor=Dark))
                    }
                    OutlinedTextField(email,{email=it.trimStart()},Modifier.fillMaxWidth(),label={Text("آدرس ایمیل")},singleLine=true,keyboardOptions=KeyboardOptions(keyboardType=KeyboardType.Email),shape=RoundedCornerShape(14.dp),colors=OutlinedTextFieldDefaults.colors(focusedBorderColor=GoldLight,focusedLabelColor=GoldLight,unfocusedBorderColor=BorderGold,focusedTextColor=Dark,unfocusedTextColor=Dark))
                    OutlinedTextField(password,{password=it},Modifier.fillMaxWidth(),label={Text("گذرواژه")},singleLine=true,visualTransformation=PasswordVisualTransformation(),keyboardOptions=KeyboardOptions(keyboardType=KeyboardType.Password),shape=RoundedCornerShape(14.dp),colors=OutlinedTextFieldDefaults.colors(focusedBorderColor=GoldLight,focusedLabelColor=GoldLight,unfocusedBorderColor=BorderGold,focusedTextColor=Dark,unfocusedTextColor=Dark))
                    if(authMode=="ثبت‌نام") {
                        OutlinedTextField(confirmPassword,{confirmPassword=it},Modifier.fillMaxWidth(),label={Text("تکرار گذرواژه")},singleLine=true,visualTransformation=PasswordVisualTransformation(),keyboardOptions=KeyboardOptions(keyboardType=KeyboardType.Password),shape=RoundedCornerShape(14.dp),colors=OutlinedTextFieldDefaults.colors(focusedBorderColor=GoldLight,focusedLabelColor=GoldLight,unfocusedBorderColor=BorderGold,focusedTextColor=Dark,unfocusedTextColor=Dark))
                        Surface(Modifier.fillMaxWidth(),shape=RoundedCornerShape(12.dp),color=SurfaceRaised,border=BorderStroke(1.dp,BorderGold)) {
                            Column(Modifier.padding(12.dp),verticalArrangement=Arrangement.spacedBy(4.dp)) {
                                Text("راهنمای گذرواژه امن",fontSize=11.sp,fontWeight=FontWeight.Bold,style=androidx.compose.ui.text.TextStyle(brush=GoldMetal))
                                Text("حداقل ۸ نویسه؛ ترکیبی از حروف و عدد انتخاب کن و گذرواژه را با دیگران به اشتراک نگذار.",fontSize=10.sp,color=Ink,lineHeight=17.sp)
                                Text(if(password.length>=8)"✓ طول گذرواژه مناسب است" else "• حداقل ۸ نویسه",fontSize=10.sp,color=if(password.length>=8)GoldLight else Ink)
                                Text(if(confirmPassword.isNotEmpty() && confirmPassword==password)"✓ تکرار گذرواژه مطابقت دارد" else "• تکرار گذرواژه باید دقیقاً یکسان باشد",fontSize=10.sp,color=if(confirmPassword.isNotEmpty() && confirmPassword==password)GoldLight else Ink)
                            }
                        }
                    }
                    if(message.isNotBlank()) Surface(Modifier.fillMaxWidth(),shape=RoundedCornerShape(12.dp),color=Color(0xFF2A1717),border=BorderStroke(1.dp,Color(0xFF6B3535))) { Text(message,Modifier.padding(12.dp),color=Color(0xFFFFB8B8),fontSize=12.sp,lineHeight=18.sp) }
                    Button(onClick={
                        val cleanEmail=email.trim()
                        if(!cleanEmail.matches(Regex("^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$"))){message="یک آدرس ایمیل معتبر وارد کن.";return@Button}
                        if(password.length<8){message="گذرواژه باید حداقل ۸ نویسه داشته باشد.";return@Button}
                        if(authMode=="ثبت‌نام" && displayName.trim().length<2){message="نام و نام خانوادگی را کامل وارد کن.";return@Button}
                        if(authMode=="ثبت‌نام" && password!=confirmPassword){message="گذرواژه و تکرار آن یکسان نیستند.";return@Button}
                        busy=true;message=""
                        pool.execute {
                            try {
                                val payload=JSONObject().put("email",cleanEmail).put("password",password)
                                if(authMode=="ثبت‌نام")payload.put("data",JSONObject().put("full_name",displayName.trim()))
                                val path=if(authMode=="ثبت‌نام") "/auth/v1/signup?redirect_to="+Uri.encode(AUTH_REDIRECT) else "/auth/v1/token?grant_type=password"
                                val raw=api(context,path,"POST",payload.toString())
                                val o=JSONObject(raw)
                                if(o.has("access_token")){
                                    saveSession(context,raw)
                                    val s=Session(o.getString("access_token"),o.optString("refresh_token"),cleanEmail,o.optJSONObject("user")?.optString("id") ?: "")
                                    (context as ComponentActivity).runOnUiThread{session=s;busy=false;message="";if(pendingChatAd!=null){val target=pendingChatAd!!;pendingChatAd=null;startConversation(target)}else if(reportTarget!=null){detail=null;tab="گزارش"}}
                                } else (context as ComponentActivity).runOnUiThread{busy=false;message="حساب ساخته شد. صندوق ایمیل را بررسی و ایمیل را تأیید کن؛ سپس وارد شو."}
                            } catch(e:Exception){(context as ComponentActivity).runOnUiThread{busy=false;message=e.message ?: "عملیات ناموفق بود. دوباره تلاش کن."}}
                        }
                    },Modifier.fillMaxWidth().height(54.dp)
                        .shadow(9.dp,RoundedCornerShape(15.dp))
                        .clip(RoundedCornerShape(15.dp))
                        .background(GoldMetal,RoundedCornerShape(15.dp))
                        .border(1.dp,GoldLight.copy(alpha=.82f),RoundedCornerShape(15.dp)),
                        enabled=!busy,
                        shape=RoundedCornerShape(15.dp),
                        elevation=ButtonDefaults.buttonElevation(defaultElevation=0.dp,pressedElevation=0.dp,disabledElevation=0.dp),
                        colors=ButtonDefaults.buttonColors(
                            containerColor=Color.Transparent,
                            contentColor=Color(0xFF080808),
                            disabledContainerColor=Color.Transparent,
                            disabledContentColor=Color(0xFF080808).copy(alpha=.72f)
                        )
                    ) {
                        Text(if(busy)"در حال انجام…" else if(authMode=="ثبت‌نام")"ساخت حساب کاربری" else "ورود امن",fontWeight=FontWeight.ExtraBold,fontSize=14.sp)
                    }
                    if(authMode=="ورود") TextButton(onClick={
                        val cleanEmail=email.trim()
                        if(!cleanEmail.matches(Regex("^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$"))){message="ابتدا ایمیل معتبر حساب خود را وارد کن.";return@TextButton}
                        busy=true;message=""
                        pool.execute {
                            try {
                                api(context,"/auth/v1/recover?redirect_to="+Uri.encode(AUTH_REDIRECT),"POST",JSONObject().put("email",cleanEmail).toString())
                                (context as ComponentActivity).runOnUiThread { busy=false;message="اگر این ایمیل ثبت شده باشد، لینک بازیابی ارسال می‌شود. صندوق ورودی و هرزنامه را بررسی کن." }
                            } catch(e:Exception) { (context as ComponentActivity).runOnUiThread { busy=false;message=e.message ?: "ارسال لینک بازیابی ناموفق بود." } }
                        }
                    },modifier=Modifier.fillMaxWidth(),enabled=!busy){Text("فراموشی گذرواژه؟",style=androidx.compose.ui.text.TextStyle(brush=GoldMetal),fontWeight=FontWeight.Bold)}
                    TextButton(onClick={authMode=if(authMode=="ورود")"ثبت‌نام" else "ورود";message="";confirmPassword="";displayName=""},modifier=Modifier.fillMaxWidth()) { Text(if(authMode=="ورود")"حساب نداری؟ ثبت‌نام رایگان" else "قبلاً حساب ساخته‌ای؟ ورود",style=androidx.compose.ui.text.TextStyle(brush=GoldMetal),fontWeight=FontWeight.Bold) }
                    if(authMode=="ثبت‌نام") Text("با ساخت حساب، موافقت می‌کنی از حساب فقط برای ثبت آگهی و ارتباط درباره آگهی‌ها استفاده شود. هیچ هزینه پیامکی یا اشتراکی دریافت نمی‌شود.",fontSize=10.sp,color=Color(0xFFAAA28F),lineHeight=17.sp)
                    if (authMode == "ورود" && biometricEnabled && saved(context) != null) {
                        Button(onClick = {
                            promptForBiometric(context as FragmentActivity, {
                                val restored = saved(context)
                                if (restored != null) { session=restored;biometricMessage="";tab="خانه" }
                                else { context.getSharedPreferences("native_account",0).edit().putBoolean("biometric_enabled",false).apply();biometricEnabled=false;biometricMessage="نشست ذخیره‌شده معتبر نیست؛ با ایمیل و گذرواژه وارد شوید." }
                            }, { biometricMessage=it })
                        },modifier=Modifier.fillMaxWidth().height(52.dp).shadow(8.dp,RoundedCornerShape(15.dp)).clip(RoundedCornerShape(15.dp)).background(GoldMetal,RoundedCornerShape(15.dp)).border(1.dp,GoldLight.copy(alpha=.8f),RoundedCornerShape(15.dp)),shape=RoundedCornerShape(15.dp),colors=ButtonDefaults.buttonColors(containerColor=Color.Transparent,contentColor=Color(0xFF080808))) {
                            Icon(Icons.Default.Fingerprint,null,modifier=Modifier.size(21.dp));Spacer(Modifier.width(8.dp));Text("ورود با اثر انگشت",fontWeight=FontWeight.ExtraBold)
                        }
                    }
                    if (biometricMessage.isNotBlank()) Text(biometricMessage,color=if(biometricEnabled)GoldLight else MaterialTheme.colorScheme.error,fontSize=12.sp)
                    Spacer(Modifier.height(16.dp))
                }
                tab == "گزارش" && reportTarget != null -> Column(Modifier.fillMaxSize().background(Pale).padding(18.dp),verticalArrangement=Arrangement.spacedBy(11.dp)) {
                    Row(verticalAlignment=Alignment.CenterVertically) {
                        IconButton(onClick={tab="خانه";detail=reportTarget}) { Icon(Icons.Default.ArrowBack,"بازگشت") }
                        Column { Text("گزارش آگهی",fontSize=21.sp,fontWeight=FontWeight.ExtraBold,color=Dark);Text("کمک کن فضای امن‌تری بسازیم",fontSize=11.sp,color=Color(0xFFAAA28F)) }
                    }
                    Surface(Modifier.fillMaxWidth(),shape=RoundedCornerShape(17.dp),color=SurfaceRaised,border=BorderStroke(1.dp,BorderGold)) {
                        Row(Modifier.padding(14.dp),verticalAlignment=Alignment.CenterVertically,horizontalArrangement=Arrangement.spacedBy(11.dp)) {
                            Box(Modifier.size(46.dp).background(Mint,RoundedCornerShape(12.dp)),contentAlignment=Alignment.Center) { Text(categoryIcon(reportTarget!!.category),fontSize=23.sp) }
                            Column(Modifier.weight(1f)) { Text("آگهی موردنظر",fontSize=10.sp,color=Color(0xFFAAA28F));Text(reportTarget!!.title,fontSize=13.sp,fontWeight=FontWeight.Bold,color=Dark,maxLines=2) }
                        }
                    }
                    Text("چه مشکلی مشاهده کردی؟",fontWeight=FontWeight.ExtraBold,color=Dark,fontSize=15.sp)
                    listOf("اطلاعات نادرست","آگهی تکراری","کلاهبرداری یا مورد مشکوک","محتوای نامناسب","سایر").forEach { reason ->
                        Surface(Modifier.fillMaxWidth().clickable{reportReason=reason},shape=RoundedCornerShape(13.dp),color=SurfaceRaised,border=BorderStroke(1.dp,if(reportReason==reason)GoldPrimary else BorderGold)) {
                            Row(Modifier.padding(horizontal=12.dp,vertical=5.dp),verticalAlignment=Alignment.CenterVertically) {
                                RadioButton(selected=reportReason==reason,onClick={reportReason=reason},colors=RadioButtonDefaults.colors(selectedColor=GoldPrimary))
                                Text(reason,color=Dark,modifier=Modifier.padding(start=7.dp),fontSize=13.sp,fontWeight=if(reportReason==reason)FontWeight.Bold else FontWeight.Normal)
                            }
                        }
                    }
                    OutlinedTextField(reportDescription,{reportDescription=it.take(500)},Modifier.fillMaxWidth(),label={Text("توضیحات بیشتر (اختیاری)")},minLines=3,maxLines=5,shape=RoundedCornerShape(14.dp))
                    Surface(color=Mint,shape=RoundedCornerShape(13.dp)) { Text("گزارش شما محرمانه است و فقط برای بررسی مدیر ارسال می‌شود.",Modifier.padding(12.dp),fontSize=11.sp,style=androidx.compose.ui.text.TextStyle(brush=GoldMetal)) }
                    if(chatError.isNotBlank()) Text(chatError,color=MaterialTheme.colorScheme.error)
                    Spacer(Modifier.weight(1f))
                    Button(onClick={
                        val target=reportTarget;val current=session
                        if(target==null || current==null){tab="حساب";return@Button}
                        if(chatBusy)return@Button
                        chatBusy=true;chatError=""
                        pool.execute {
                            try {
                                api(context,"/rest/v1/rpc/submit_ad_report","POST",JSONObject().put("p_ad_id",target.id).put("p_reason",reportReason).put("p_description",reportDescription.trim()).toString(),current.access)
                                (context as ComponentActivity).runOnUiThread{chatBusy=false;reportTarget=null;reportDescription="";detail=null;tab="خانه";message="گزارش محرمانه ثبت شد و برای بررسی مدیر ارسال شد."}
                            } catch(e:Exception) { (context as ComponentActivity).runOnUiThread{chatBusy=false;chatError=e.message ?: "ثبت گزارش ناموفق بود"} }
                        }
                    },Modifier.fillMaxWidth(),enabled=!chatBusy,shape=RoundedCornerShape(14.dp)) { Text(if(chatBusy)"در حال ارسال…" else "ارسال گزارش برای بررسی",fontWeight=FontWeight.Bold) }
                }
                tab == "پیام‌ها" -> Column(Modifier.fillMaxSize().background(Pale)) {
                    Row(Modifier.fillMaxWidth().background(SurfaceBlack).padding(horizontal=14.dp,vertical=13.dp),verticalAlignment=Alignment.CenterVertically) {
                        IconButton(onClick={tab="حساب"}) { Icon(Icons.Default.ArrowBack,"بازگشت") }
                        Column(Modifier.weight(1f)) { Text("گفت‌وگوهای من",fontSize=20.sp,fontWeight=FontWeight.ExtraBold,color=Dark);Text((if(unreadMessageCount>0) unreadMessageCount.toString()+" پیام خوانده‌نشده · " else "")+(if(realtimeConnected)"● پیام‌رسان زنده فعال" else "در حال اتصال پیام‌رسان…"),fontSize=11.sp,color=if(realtimeConnected)GoldLight else Color(0xFFAAA28F)) }
                        IconButton(onClick={loadConversations()}) { Icon(Icons.Default.Refresh,"بروزرسانی",tint=GoldPrimary) }
                    }
                    when {
                        chatBusy -> PremiumLoadingState("در حال دریافت گفت‌وگوها…",Modifier.fillMaxSize())
                        chatError.isNotBlank() -> BlankState(chatError,"تلاش دوباره") { loadConversations() }
                        conversations.isEmpty() -> BlankState("هنوز گفت‌وگویی ندارید.","دیدن آگهی‌ها") { tab="خانه" }
                        else -> LazyColumn(contentPadding=PaddingValues(14.dp),verticalArrangement=Arrangement.spacedBy(9.dp)) {
                            items(conversations,key={it.id}) { conversation ->
                                Surface(Modifier.fillMaxWidth().clickable{loadMessages(conversation)},shape=RoundedCornerShape(17.dp),color=SurfaceRaised,border=BorderStroke(1.dp,BorderGold)) {
                                    Row(Modifier.padding(13.dp),verticalAlignment=Alignment.CenterVertically,horizontalArrangement=Arrangement.spacedBy(12.dp)) {
                                        Box(Modifier.size(48.dp).background(Mint,CircleShape),contentAlignment=Alignment.Center) { Icon(Icons.Default.AccountCircle,null,tint=GoldPrimary,modifier=Modifier.size(28.dp)) }
                                        Column(Modifier.weight(1f),verticalArrangement=Arrangement.spacedBy(4.dp)) {
                                            Text(conversation.title,fontWeight=FontWeight.Bold,color=Dark,fontSize=13.sp,maxLines=1)
                                            Text("گفت‌وگو با "+conversation.peer,fontSize=11.sp,color=Color(0xFFAAA28F))
                                        }
                                        Text("‹",fontSize=25.sp,style=androidx.compose.ui.text.TextStyle(brush=GoldMetal))
                                    }
                                }
                            }
                        }
                    }
                }
                tab == "گفتگو" && selectedConversation != null -> Column(Modifier.fillMaxSize().background(Color(0xFF0C0C0C))) {
                    Row(Modifier.fillMaxWidth().background(SurfaceBlack).padding(horizontal=10.dp,vertical=9.dp),verticalAlignment=Alignment.CenterVertically) {
                        IconButton(onClick={tab="پیام‌ها";loadConversations()}) { Icon(Icons.Default.ArrowBack,"بازگشت") }
                        Box(Modifier.size(40.dp).background(Mint,CircleShape),contentAlignment=Alignment.Center) { Icon(Icons.Default.AccountCircle,null,tint=GoldPrimary,modifier=Modifier.size(25.dp)) }
                        Spacer(Modifier.width(9.dp))
                        Column(Modifier.weight(1f)) {
                            Text(selectedConversation!!.peer,fontWeight=FontWeight.ExtraBold,color=Dark,fontSize=14.sp)
                            Text(selectedConversation!!.title,fontSize=10.sp,color=Color(0xFFAAA28F),maxLines=1)
                            Text(if(incomingMessageAlert)"پیام جدید در گفت‌وگوی دیگر" else if(realtimeConnected)"● اتصال زنده" else "در حال اتصال…",fontSize=9.sp,color=if(incomingMessageAlert)GoldPrimary else if(realtimeConnected)GoldLight else Color(0xFFAAA28F))
                        }
                        IconButton(onClick={loadMessages(selectedConversation!!)}) { Icon(Icons.Default.Refresh,"بروزرسانی پیام‌ها",tint=GoldPrimary) }
                    }
                    if(chatBusy && messages.isEmpty()) {
                        PremiumLoadingState("در حال دریافت پیام‌ها…",Modifier.weight(1f).fillMaxWidth())
                    } else {
                        LazyColumn(state=chatListState,modifier=Modifier.weight(1f).fillMaxWidth(),contentPadding=PaddingValues(horizontal=13.dp,vertical=15.dp),verticalArrangement=Arrangement.spacedBy(9.dp)) {
                            items(messages,key={it.id}) { msg ->
                                val mine=msg.senderId==session?.userId
                                Row(Modifier.fillMaxWidth(),horizontalArrangement=if(mine)Arrangement.Start else Arrangement.End) {
                                    Column(horizontalAlignment=if(mine)Alignment.Start else Alignment.End) {
                                        Surface(color=if(mine)Color(0xFF302613) else SurfaceRaised,shape=RoundedCornerShape(16.dp),shadowElevation=1.dp) {
                                            Text(msg.body,Modifier.widthIn(max=290.dp).padding(horizontal=14.dp,vertical=11.dp),color=Dark,fontSize=13.sp,lineHeight=20.sp)
                                        }
                                        if(mine) Text(if(msg.readAt.isNotBlank())"✓✓ خوانده شد" else "✓ ارسال شد",Modifier.padding(horizontal=5.dp,vertical=2.dp),fontSize=9.sp,color=if(msg.readAt.isNotBlank())GoldLight else Color(0xFFAAA28F))
                                    }
                                }
                            }
                        }
                    }
                    if(chatError.isNotBlank()) Text(chatError,color=MaterialTheme.colorScheme.error,modifier=Modifier.padding(horizontal=12.dp))
                    Surface(color=SurfaceBlack,shadowElevation=8.dp) {
                        Row(Modifier.fillMaxWidth().padding(horizontal=10.dp,vertical=8.dp),verticalAlignment=Alignment.CenterVertically,horizontalArrangement=Arrangement.spacedBy(8.dp)) {
                            OutlinedTextField(chatBody,{chatBody=it},Modifier.weight(1f),placeholder={Text("پیام خود را بنویسید…",fontSize=12.sp)},maxLines=4,shape=RoundedCornerShape(22.dp))
                            IconButton(onClick={sendMessage()},enabled=!chatBusy && chatBody.isNotBlank(),modifier=Modifier.size(46.dp).then(if(chatBody.isNotBlank())Modifier.background(GoldMetal,CircleShape) else Modifier.background(Mint,CircleShape))) { Icon(Icons.Default.Send,"ارسال",tint=if(chatBody.isNotBlank())Color.White else GoldPrimary) }
                        }
                    }
                }
                tab == "ویرایش آگهی" && editingAd != null -> LazyColumn(Modifier.fillMaxSize().background(Pale).padding(horizontal=18.dp),contentPadding=PaddingValues(top=14.dp,bottom=28.dp),verticalArrangement=Arrangement.spacedBy(11.dp)) {
                    item {
                        Row(verticalAlignment=Alignment.CenterVertically) {
                            IconButton(onClick={editingAd=null;tab="آگهی‌های من"}){Icon(Icons.Default.ArrowBack,"بازگشت")}
                            Text("ویرایش آگهی",fontSize=20.sp,fontWeight=FontWeight.Bold,style=androidx.compose.ui.text.TextStyle(brush=GoldMetal))
                        }
                        Surface(Modifier.fillMaxWidth(),shape=RoundedCornerShape(18.dp),color=Mint) {
                            Column(Modifier.padding(14.dp),verticalArrangement=Arrangement.spacedBy(5.dp)) {
                                Text("اطلاعات آگهی را اصلاح کنید",fontWeight=FontWeight.Bold,color=Dark)
                                Text("پس از ذخیره، آگهی برای بررسی دوباره به صف مدیریت می‌رود. جزئیات تخصصی دسته‌بندی و تصاویر فعلی حفظ می‌شوند.",fontSize=11.sp,color=Ink)
                            }
                        }
                        Text("دسته‌بندی فعلی: "+editingAd!!.category,fontWeight=FontWeight.Bold,style=androidx.compose.ui.text.TextStyle(brush=GoldMetal),fontSize=12.sp)
                        OutlinedTextField(editTitle,{editTitle=it},modifier=Modifier.fillMaxWidth(),label={Text("عنوان آگهی")},singleLine=true)
                        OutlinedTextField(editPrice,{editPrice=it.take(30)},modifier=Modifier.fillMaxWidth(),label={Text("مبلغ، توافقی یا رایگان")},singleLine=true)
                        OutlinedTextField(editArea,{editArea=it},modifier=Modifier.fillMaxWidth(),label={Text("محدوده / محله")},singleLine=true)
                        OutlinedTextField(editSeller,{editSeller=it},modifier=Modifier.fillMaxWidth(),label={Text("نام آگهی‌دهنده")},singleLine=true)
                        OutlinedTextField(editPhone,{editPhone=it.filter{ch->ch.isDigit() || ch=='+'}.take(13)},modifier=Modifier.fillMaxWidth(),label={Text("شماره تماس")},singleLine=true,keyboardOptions=KeyboardOptions(keyboardType=KeyboardType.Phone))
                        OutlinedTextField(editDescription,{editDescription=it},modifier=Modifier.fillMaxWidth(),label={Text("توضیحات")},minLines=4,maxLines=8)
                        Text("دسته‌بندی آگهی",fontWeight=FontWeight.Bold,color=Dark,fontSize=13.sp)
                        CategoryChips(editCategory,{next->if(next!=editCategory){editCategory=next;val allowed=categoryDetailSpecs(next).map{it.label}.toSet();editDetailValues=editDetailValues.filterKeys{it in allowed}}},Cats.drop(1))
                        CategoryDetailEditor(editCategory,editDetailValues,{editDetailValues=it})
                        Surface(Modifier.fillMaxWidth(),shape=RoundedCornerShape(16.dp),color=SurfaceRaised,border=BorderStroke(1.dp,BorderGold)) {
                            Column(Modifier.padding(13.dp),verticalArrangement=Arrangement.spacedBy(9.dp)) {
                                Text("مدیریت تصاویر آگهی",fontSize=14.sp,fontWeight=FontWeight.Bold,color=Dark)
                                Text("می‌توانید تصاویر فعلی را حذف کنید یا عکس تازه اضافه کنید؛ حداکثر ۵ تصویر.",fontSize=10.sp,color=Color(0xFFAAA28F))
                                if(editImagePaths.isNotEmpty()) LazyRow(horizontalArrangement=Arrangement.spacedBy(8.dp)) {
                                    items(editImagePaths,key={it}) { path ->
                                        Column(horizontalAlignment=Alignment.CenterHorizontally,verticalArrangement=Arrangement.spacedBy(4.dp)) {
                                            AsyncImage(model=editImageUrls[path],contentDescription="تصویر فعلی آگهی",modifier=Modifier.size(82.dp).clip(RoundedCornerShape(11.dp)),contentScale=ContentScale.Crop)
                                            TextButton(onClick={editImagePaths=editImagePaths-path;editRemovedPaths=editRemovedPaths+path},enabled=!busy){Text("حذف",fontSize=10.sp,color=MaterialTheme.colorScheme.error)}
                                        }
                                    }
                                }
                                if(editNewPhotoUris.isNotEmpty()) LazyRow(horizontalArrangement=Arrangement.spacedBy(8.dp)) {
                                    items(editNewPhotoUris) { uri ->
                                        Column(horizontalAlignment=Alignment.CenterHorizontally,verticalArrangement=Arrangement.spacedBy(4.dp)) {
                                            AsyncImage(model=uri,contentDescription="تصویر جدید آگهی",modifier=Modifier.size(82.dp).clip(RoundedCornerShape(11.dp)),contentScale=ContentScale.Crop)
                                            TextButton(onClick={editNewPhotoUris=editNewPhotoUris-uri},enabled=!busy){Text("حذف",fontSize=10.sp,color=MaterialTheme.colorScheme.error)}
                                        }
                                    }
                                }
                                OutlinedButton(onClick={editPhotoPicker.launch(arrayOf("image/*"))},modifier=Modifier.fillMaxWidth(),enabled=!busy && editImagePaths.size+editNewPhotoUris.size<5,shape=RoundedCornerShape(12.dp)) {
                                    Icon(Icons.Default.AddCircle,null,tint=GoldPrimary);Spacer(Modifier.width(7.dp));Text("افزودن تصویر ("+(editImagePaths.size+editNewPhotoUris.size)+"/۵)")
                                }
                            }
                        }
                        if(editingAd!!.source=="divar" && !editingAd!!.sourceSyncManaged) {
                            Surface(Modifier.fillMaxWidth(),shape=RoundedCornerShape(15.dp),color=SurfaceRaised,border=BorderStroke(1.dp,BorderGold)) {
                                Column(Modifier.padding(12.dp),verticalArrangement=Arrangement.spacedBy(5.dp)) {
                                    Text("اجازه نمایش شماره تماس",fontWeight=FontWeight.Bold,color=Dark,fontSize=13.sp)
                                    Row(verticalAlignment=Alignment.CenterVertically) {
                                        Checkbox(checked=editConsent,onCheckedChange={editConsent=it},colors=CheckboxDefaults.colors(checkedColor=GoldPrimary))
                                        Text("صاحب آگهی اجازه انتشار عمومی این شماره را داده است.",fontSize=11.sp,color=Ink)
                                    }
                                    Text("اگر شماره تغییر کرده، فقط در صورت داشتن اجازه صریح مالک این گزینه را فعال نگه دارید.",fontSize=10.sp,color=Color(0xFFAAA28F))
                                }
                            }
                        }
                        if(editError.isNotBlank()) Text(editError,color=MaterialTheme.colorScheme.error,fontSize=12.sp)
                        Button(onClick={saveEditedAd()},enabled=!busy,modifier=Modifier.fillMaxWidth().background(GoldMetal,RoundedCornerShape(14.dp)),shape=RoundedCornerShape(14.dp),colors=ButtonDefaults.buttonColors(containerColor=Color.Transparent,contentColor=Color(0xFF080808))) {
                            Text(if(busy)"در حال ذخیره…" else "ذخیره و ارسال برای بررسی")
                        }
                        OutlinedButton(onClick={editingAd=null;tab="آگهی‌های من"},enabled=!busy,modifier=Modifier.fillMaxWidth(),shape=RoundedCornerShape(14.dp)) { Text("انصراف") }
                    }
                }
                tab == "آگهی‌های من" -> Column(Modifier.fillMaxSize().background(Pale)) {
                    Row(Modifier.fillMaxWidth().background(SurfaceBlack).padding(12.dp),verticalAlignment=Alignment.CenterVertically){ IconButton(onClick={tab="حساب"}){Icon(Icons.Default.ArrowBack,"بازگشت")}; Text("آگهی‌های من",fontSize=20.sp,fontWeight=FontWeight.Bold,style=androidx.compose.ui.text.TextStyle(brush=GoldMetal)); Spacer(Modifier.weight(1f)); IconButton(onClick={loadMyAds()}){Icon(Icons.Default.Refresh,"بروزرسانی")} }
                    when {
                        myAdsLoading -> PremiumLoadingState("در حال دریافت آگهی‌های شما…",Modifier.fillMaxSize())
                        myAdsError.isNotBlank() -> BlankState(myAdsError,"تلاش دوباره"){loadMyAds()}
                        myAds.isEmpty() -> BlankState("هنوز آگهی ثبت نکرده‌اید.","ثبت آگهی"){tab="ثبت آگهی"}
                        else -> LazyColumn(contentPadding=PaddingValues(13.dp),verticalArrangement=Arrangement.spacedBy(12.dp)){
                            items(myAds,key={it.id}){ad->
                                Column(verticalArrangement=Arrangement.spacedBy(6.dp)){
                                    AdCard(ad,favorites.contains(ad.id),{openAdDetail(ad)},{toggleFavorite(ad.id)})
                                    FlowRow(
                                        Modifier.fillMaxWidth().padding(horizontal=16.dp),
                                        horizontalArrangement=Arrangement.spacedBy(7.dp,Alignment.End),
                                        verticalArrangement=Arrangement.spacedBy(5.dp)
                                    ) {
                                        if(ad.status in listOf("pending","rejected","approved")) {
                                            OutlinedButton(onClick={openEditAd(ad)},enabled=!busy,shape=RoundedCornerShape(12.dp),colors=ButtonDefaults.outlinedButtonColors(contentColor=GoldPrimary)) { Text("ویرایش",fontSize=11.sp) }
                                        }
                                        if(ad.status=="approved") {
                                            OutlinedButton(
                                                onClick={soldConfirmation=ad},
                                                enabled=!busy,
                                                shape=RoundedCornerShape(12.dp),
                                                colors=ButtonDefaults.outlinedButtonColors(contentColor=GoldPrimary)
                                            ){Text("علامت‌گذاری به‌عنوان فروخته‌شده",fontSize=11.sp)}
                                        }
                                        if(ad.status in listOf("pending","rejected","sold")) {
                                            OutlinedButton(
                                                onClick={deleteConfirmation=ad;message=""},
                                                enabled=!busy,
                                                shape=RoundedCornerShape(12.dp),
                                                colors=ButtonDefaults.outlinedButtonColors(contentColor=MaterialTheme.colorScheme.error)
                                            ){Text("حذف آگهی",fontSize=11.sp)}
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
                tab == "حساب" -> Column(Modifier.fillMaxSize().background(Pale).verticalScroll(rememberScrollState()).padding(22.dp),verticalArrangement=Arrangement.spacedBy(14.dp)) {
                    Row(Modifier.fillMaxWidth(),verticalAlignment=Alignment.CenterVertically) {
                        IconButton(onClick={tab="خانه"}) { Icon(Icons.Default.ArrowBack,"بازگشت به خانه",tint=GoldPrimary) }
                        Text("بازگشت به خانه",style=androidx.compose.ui.text.TextStyle(brush=GoldMetal),fontSize=13.sp,fontWeight=FontWeight.SemiBold)
                    }
                    Surface(Modifier.fillMaxWidth(),shape=RoundedCornerShape(24.dp)) {
                        Column(Modifier.background(Brush.linearGradient(listOf(Color(0xFF080808),Color(0xFF2B2110)))).padding(22.dp),verticalArrangement=Arrangement.spacedBy(8.dp)) {
                            Icon(Icons.Default.AccountCircle,null,tint=Color.White,modifier=Modifier.size(52.dp))
                            Text("سلام، خوش برگشتی",fontSize=21.sp,fontWeight=FontWeight.ExtraBold,color=Color.White)
                            Text(session!!.email,fontSize=12.sp,color=Color.White.copy(alpha=.85f))
                        }
                    }
                    Text("حساب و فعالیت‌ها",fontSize=17.sp,fontWeight=FontWeight.ExtraBold,color=Dark)
                    listOf("آگهی‌های من","پیام‌ها","علاقه‌مندی‌ها").forEach { label ->
                        Surface(Modifier.fillMaxWidth().clickable { when(label){"آگهی‌های من"->{tab=label;loadMyAds()};"پیام‌ها"->{tab=label;loadConversations()};else->tab="علاقه‌مندی"} },shape=RoundedCornerShape(17.dp),color=SurfaceRaised,border=BorderStroke(1.dp,BorderGold)) {
                            Row(Modifier.padding(horizontal=15.dp,vertical=14.dp),verticalAlignment=Alignment.CenterVertically,horizontalArrangement=Arrangement.spacedBy(12.dp)) {
                                Box(Modifier.size(42.dp).background(Mint,RoundedCornerShape(13.dp)),contentAlignment=Alignment.Center) {
                                    Icon(when(label){"آگهی‌های من"->Icons.Default.FilterList;"پیام‌ها"->Icons.Default.Send;else->Icons.Default.Favorite},contentDescription=label,tint=GoldLight,modifier=Modifier.size(21.dp))
                                }
                                Text(if(label=="پیام‌ها" && unreadMessageCount>0)"پیام‌ها  •  "+unreadMessageCount else label,Modifier.weight(1f),fontWeight=FontWeight.SemiBold,color=Ink,fontSize=13.sp)
                                Text("‹",style=androidx.compose.ui.text.TextStyle(brush=GoldMetal),fontSize=25.sp)
                            }
                        }
                    }
                    Surface(Modifier.fillMaxWidth().clickable { tab="مدیریت";adminError="";if(isAdmin)loadAdminData() else checkAdminAccess() },shape=RoundedCornerShape(17.dp),color=SurfaceRaised,border=BorderStroke(1.dp,BorderGold)) {
                        Row(Modifier.padding(horizontal=15.dp,vertical=14.dp),verticalAlignment=Alignment.CenterVertically,horizontalArrangement=Arrangement.spacedBy(12.dp)) {
                            Box(Modifier.size(42.dp).background(Mint,RoundedCornerShape(13.dp)),contentAlignment=Alignment.Center) { Icon(Icons.Default.Security,null,tint=GoldLight,modifier=Modifier.size(21.dp)) }
                            Text("پنل مدیریت آگهی‌ها و گزارش‌ها",Modifier.weight(1f),fontWeight=FontWeight.SemiBold,color=Ink,fontSize=13.sp)
                            Text("‹",style=androidx.compose.ui.text.TextStyle(brush=GoldMetal),fontSize=25.sp)
                        }
                    }
                    Surface(Modifier.fillMaxWidth(),shape=RoundedCornerShape(17.dp),color=SurfaceRaised,border=BorderStroke(1.dp,BorderGold)) {
                        Column(Modifier.fillMaxWidth().padding(14.dp),verticalArrangement=Arrangement.spacedBy(7.dp)) {
                            Text("اطلاعات و راهنما",fontSize=14.sp,fontWeight=FontWeight.Bold,color=Dark)
                            listOf("درباره ما","تماس با ما","قوانین استفاده","حریم خصوصی","راهنمای معامله امن").forEach { page ->
                                Row(Modifier.fillMaxWidth().clickable { infoPage=page;tab="اطلاعات" }.padding(vertical=8.dp),verticalAlignment=Alignment.CenterVertically) {
                                    Text(page,Modifier.weight(1f),fontSize=12.sp,color=Ink)
                                    Text("‹",style=androidx.compose.ui.text.TextStyle(brush=GoldMetal),fontSize=22.sp)
                                }
                            }
                        }
                    }
                    Surface(Modifier.fillMaxWidth(),shape=RoundedCornerShape(17.dp),color=SurfaceRaised,border=BorderStroke(1.dp,BorderGold)) {
                        Column(Modifier.fillMaxWidth().padding(14.dp),verticalArrangement=Arrangement.spacedBy(7.dp)) {
                            Text("ورود سریع و امن",fontSize=14.sp,fontWeight=FontWeight.Bold,color=Dark)
                            Text(if (biometricEnabled) "ورود با اثر انگشت روی این دستگاه فعال است." else "برای ورود سریع در دفعات بعد، اثر انگشت را فعال کن.",fontSize=11.sp,color=Color(0xFFAAA28F))
                            Button(
                                onClick = {
                                    if (biometricEnabled) {
                                        context.getSharedPreferences("native_account",0).edit().putBoolean("biometric_enabled",false).apply()
                                        biometricEnabled = false
                                        biometricMessage = "ورود با اثر انگشت غیرفعال شد."
                                    } else {
                                        promptForBiometric(context as FragmentActivity, {
                                            context.getSharedPreferences("native_account",0).edit().putBoolean("biometric_enabled",true).apply()
                                            biometricEnabled = true
                                            biometricMessage = "ورود با اثر انگشت فعال شد."
                                        }, { biometricMessage = it })
                                    }
                                },
                                modifier = Modifier.fillMaxWidth().height(48.dp).shadow(6.dp,RoundedCornerShape(12.dp)).clip(RoundedCornerShape(12.dp)).background(GoldMetal,RoundedCornerShape(12.dp)).border(1.dp,GoldLight.copy(alpha=.8f),RoundedCornerShape(12.dp)),
                                shape = RoundedCornerShape(12.dp),
                                colors = ButtonDefaults.buttonColors(containerColor=Color.Transparent,contentColor=Color(0xFF080808))
                            ) { Icon(Icons.Default.Fingerprint,null,modifier=Modifier.size(18.dp));Spacer(Modifier.width(7.dp));Text(if (biometricEnabled) "غیرفعال‌سازی اثر انگشت" else "فعال‌سازی ورود با اثر انگشت",fontWeight=FontWeight.ExtraBold) }
                            if (biometricMessage.isNotBlank()) Text(biometricMessage,fontSize=11.sp,style=androidx.compose.ui.text.TextStyle(brush=GoldMetal))
                        }
                    }
                    Spacer(Modifier.height(4.dp))
                    OutlinedButton(onClick={context.getSharedPreferences("native_account",0).edit().clear().apply();session=null},modifier=Modifier.fillMaxWidth(),shape=RoundedCornerShape(14.dp)){Text("خروج از حساب")}
                }
                tab == "مدیریت" -> Column(Modifier.fillMaxSize().background(Pale)) {
                    Row(Modifier.fillMaxWidth().background(SurfaceBlack).padding(horizontal=12.dp,vertical=10.dp),verticalAlignment=Alignment.CenterVertically) {
                        IconButton(onClick={tab="خانه"}) { Icon(Icons.Default.ArrowBack,"بازگشت به خانه",tint=GoldPrimary) }
                        Column(Modifier.weight(1f),verticalArrangement=Arrangement.spacedBy(2.dp)) {
                            Text("مرکز مدیریت",fontSize=20.sp,fontWeight=FontWeight.Bold,style=androidx.compose.ui.text.TextStyle(brush=GoldMetal))
                            Text("نیازمندی‌های مرودشت",fontSize=10.sp,color=Color(0xFFB8AD96))
                        }
                        IconButton(onClick={adminQuery="";loadAdminData()}) { Icon(Icons.Default.Refresh,"بروزرسانی اطلاعات",tint=GoldPrimary) }
                    }
                    if(!isAdmin) {
                        BlankState("دسترسی مدیر برای این حساب فعال نیست.","بررسی دوباره دسترسی"){checkAdminAccess()}
                    } else if(adminLoading) {
                        PremiumLoadingState("در حال دریافت اطلاعات مدیریت…",Modifier.fillMaxSize())
                    } else {
                        val q=normalizeSearch(adminQuery)
                        val filteredAdminAds=adminPendingAds.filter { q.isBlank() || normalizeSearch(it.title+" "+it.category+" "+it.area+" "+it.seller+" "+it.description).contains(q) }
                        val filteredAdminReports=adminReports.filter { q.isBlank() || normalizeSearch(it.title+" "+it.category+" "+it.reason+" "+it.description+" "+it.adId).contains(q) }
                        LazyColumn(contentPadding=PaddingValues(bottom=22.dp),verticalArrangement=Arrangement.spacedBy(12.dp)) {
                            item {
                                Column(Modifier.fillMaxWidth().padding(horizontal=14.dp,vertical=8.dp),verticalArrangement=Arrangement.spacedBy(10.dp)) {
                                    Text("نمای کلی",fontSize=14.sp,fontWeight=FontWeight.Bold,color=Dark)
                                    Row(horizontalArrangement=Arrangement.spacedBy(8.dp)) {
                                        listOf(Triple("آگهی‌های منتظر",adminPendingAds.size,Icons.Default.Article),Triple("گزارش‌های باز",adminReports.size,Icons.Default.Report)).forEach { stat ->
                                            Surface(Modifier.weight(1f),shape=RoundedCornerShape(16.dp),color=SurfaceRaised,border=BorderStroke(1.dp,BorderGold)) {
                                                Column(Modifier.padding(13.dp),verticalArrangement=Arrangement.spacedBy(5.dp)) {
                                                    Icon(stat.third,null,tint=GoldPrimary,modifier=Modifier.size(20.dp))
                                                    Text(stat.second.toString(),fontSize=23.sp,fontWeight=FontWeight.ExtraBold,color=Dark)
                                                    Text(stat.first,fontSize=10.sp,color=Ink)
                                                }
                                            }
                                        }
                                    }
                                    OutlinedTextField(
                                        value=adminQuery,onValueChange={adminQuery=it},
                                        modifier=Modifier.fillMaxWidth(),singleLine=true,
                                        placeholder={Text("جست‌وجو در آگهی‌ها و گزارش‌ها…",fontSize=12.sp)},
                                        leadingIcon={Icon(Icons.Default.Search,null,tint=GoldPrimary)},
                                        trailingIcon={if(adminQuery.isNotBlank()) IconButton(onClick={adminQuery=""}){Icon(Icons.Default.Close,"پاک‌کردن",tint=Ink)}},
                                        shape=RoundedCornerShape(14.dp),
                                        colors=OutlinedTextFieldDefaults.colors(focusedBorderColor=GoldPrimary,unfocusedBorderColor=BorderGold,focusedTextColor=Dark,unfocusedTextColor=Dark)
                                    )
                                    Row(horizontalArrangement=Arrangement.spacedBy(8.dp)) {
                                        listOf("آگهی‌ها" to adminPendingAds.size,"گزارش‌ها" to adminReports.size).forEach { (label,count) ->
                                            Surface(Modifier.weight(1f).clickable { adminSection=label },shape=RoundedCornerShape(13.dp),color=if(adminSection==label)Mint else SurfaceRaised,border=BorderStroke(1.dp,if(adminSection==label)GoldPrimary else BorderGold)) {
                                                Row(Modifier.padding(horizontal=11.dp,vertical=12.dp),verticalAlignment=Alignment.CenterVertically,horizontalArrangement=Arrangement.spacedBy(6.dp)) {
                                                    Text(label,fontSize=12.sp,fontWeight=FontWeight.Bold,color=if(adminSection==label)GoldLight else Ink)
                                                    Spacer(Modifier.weight(1f))
                                                    Text(count.toString(),fontSize=12.sp,fontWeight=FontWeight.ExtraBold,color=if(adminSection==label)GoldLight else Ink)
                                                }
                                            }
                                        }
                                    }
                                    Text(if(adminSection=="آگهی‌ها")"صف بررسی و انتشار آگهی‌ها" else "مرکز رسیدگی به گزارش تخلفات",fontSize=13.sp,fontWeight=FontWeight.Bold,color=Dark)
                                }
                            }
                            if(adminSection=="آگهی‌ها") {
                                if(filteredAdminAds.isEmpty()) item { BlankState(if(adminQuery.isBlank())"آگهی در انتظار بررسی وجود ندارد." else "نتیجه‌ای برای جست‌وجو پیدا نشد.","پاک‌کردن جست‌وجو"){adminQuery=""} }
                                items(filteredAdminAds,key={it.id}) { ad ->
                                    Surface(Modifier.padding(horizontal=13.dp),shape=RoundedCornerShape(17.dp),color=SurfaceRaised,border=BorderStroke(1.dp,BorderGold)) {
                                        Column(Modifier.fillMaxWidth().padding(14.dp),verticalArrangement=Arrangement.spacedBy(8.dp)) {
                                            Row(verticalAlignment=Alignment.CenterVertically) {
                                                Text(ad.title,Modifier.weight(1f),fontSize=14.sp,fontWeight=FontWeight.Bold,color=Dark)
                                                Surface(shape=RoundedCornerShape(20.dp),color=Mint){Text("در انتظار بررسی",Modifier.padding(horizontal=8.dp,vertical=4.dp),fontSize=9.sp,color=GoldLight)}
                                            }
                                            Text(ad.category+"  ·  "+ad.area,fontSize=11.sp,color=GoldLight)
                                            Text(ad.price,fontSize=15.sp,fontWeight=FontWeight.ExtraBold,color=Dark)
                                            if(ad.description.isNotBlank()) Text(ad.description,fontSize=11.sp,color=Ink,maxLines=5,overflow=TextOverflow.Ellipsis)
                                            Divider(color=BorderGold)
                                            Text("آگهی‌دهنده: "+ad.seller,fontSize=10.sp,color=Ink)
                                            Row(horizontalArrangement=Arrangement.spacedBy(8.dp)) {
                                                Button(onClick={resolveAdminAd(ad,"approved")},enabled=adminActionId.isBlank(),modifier=Modifier.weight(1f),shape=RoundedCornerShape(11.dp),colors=ButtonDefaults.buttonColors(containerColor=GoldPrimary,contentColor=Color(0xFF080808))) { Text(if(adminActionId==ad.id)"در حال ثبت…" else "تأیید و انتشار",fontSize=11.sp) }
                                                OutlinedButton(onClick={resolveAdminAd(ad,"rejected")},enabled=adminActionId.isBlank(),modifier=Modifier.weight(1f),shape=RoundedCornerShape(11.dp),colors=ButtonDefaults.outlinedButtonColors(contentColor=MaterialTheme.colorScheme.error)) { Text("رد آگهی",fontSize=11.sp) }
                                            }
                                        }
                                    }
                                }
                            } else {
                                if(filteredAdminReports.isEmpty()) item { BlankState(if(adminQuery.isBlank())"گزارش باز برای رسیدگی وجود ندارد." else "نتیجه‌ای برای جست‌وجو پیدا نشد.","پاک‌کردن جست‌وجو"){adminQuery=""} }
                                items(filteredAdminReports,key={it.id}) { report ->
                                    Surface(Modifier.padding(horizontal=13.dp),shape=RoundedCornerShape(17.dp),color=SurfaceRaised,border=BorderStroke(1.dp,BorderGold)) {
                                        Column(Modifier.fillMaxWidth().padding(14.dp),verticalArrangement=Arrangement.spacedBy(8.dp)) {
                                            Text(report.title,fontSize=14.sp,fontWeight=FontWeight.Bold,color=Dark)
                                            Text(report.category+"  ·  "+report.reason,fontSize=11.sp,color=GoldLight)
                                            if(report.description.isNotBlank()) Text(report.description,fontSize=11.sp,color=Ink)
                                            Text("شناسه آگهی: "+report.adId,fontSize=9.sp,color=Color(0xFF8B806B))
                                            Row(horizontalArrangement=Arrangement.spacedBy(8.dp)) {
                                                Button(onClick={resolveAdminReport(report,"reviewed")},enabled=adminActionId.isBlank(),modifier=Modifier.weight(1f),shape=RoundedCornerShape(11.dp),colors=ButtonDefaults.buttonColors(containerColor=GoldPrimary,contentColor=Color(0xFF080808))) { Text(if(adminActionId==report.id)"در حال ثبت…" else "ثبت رسیدگی",fontSize=11.sp) }
                                                OutlinedButton(onClick={resolveAdminReport(report,"dismissed")},enabled=adminActionId.isBlank(),modifier=Modifier.weight(1f),shape=RoundedCornerShape(11.dp),colors=ButtonDefaults.outlinedButtonColors(contentColor=MaterialTheme.colorScheme.error)) { Text("بستن گزارش",fontSize=11.sp) }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                    if(adminError.isNotBlank()) Text(adminError,Modifier.fillMaxWidth().padding(12.dp),color=MaterialTheme.colorScheme.error,fontSize=11.sp)
                }
                tab == "اطلاعات" -> Column(Modifier.fillMaxSize().background(Pale).padding(20.dp),verticalArrangement=Arrangement.spacedBy(14.dp)) {
                    Row(verticalAlignment=Alignment.CenterVertically) {
                        IconButton(onClick={tab="حساب"}) { Icon(Icons.Default.ArrowBack,"بازگشت",tint=GoldPrimary) }
                        Text(infoPage,fontSize=20.sp,fontWeight=FontWeight.ExtraBold,style=androidx.compose.ui.text.TextStyle(brush=GoldMetal))
                    }
                    Surface(Modifier.fillMaxWidth(),shape=RoundedCornerShape(20.dp),color=SurfaceRaised,border=BorderStroke(1.dp,BorderGold)) {
                        Column(Modifier.padding(17.dp),verticalArrangement=Arrangement.spacedBy(11.dp)) {
                            Text(infoPage,fontSize=16.sp,fontWeight=FontWeight.Bold,color=Dark)
                            Text(when(infoPage) {
                                "درباره ما" -> "نیازمندی‌های مرودشت، بستری محلی برای خرید و فروش، معرفی خدمات، فرصت‌های شغلی و آگهی‌های شهر مرودشت و مناطق اطراف است. هدف ما فراهم‌کردن فضایی ساده، سریع و قابل‌اعتماد برای ارتباط مستقیم همشهریان است."
                                "تماس با ما" -> "برای ارتباط، پیشنهاد یا گزارش مشکل می‌توانید از کانال رسمی نیازمندی‌های مرودشت در تلگرام استفاده کنید. لطفاً اطلاعات حساس حساب یا رمز عبور خود را برای هیچ‌کس ارسال نکنید."
                                "قوانین استفاده" -> "ثبت آگهی باید با اطلاعات درست و واقعی انجام شود. انتشار محتوای غیرقانونی، گمراه‌کننده، تکراری، ناقض حقوق دیگران یا حاوی اطلاعات تماس بدون اجازه صاحب آن مجاز نیست. آگهی‌ها ممکن است برای بررسی و رعایت قوانین پلتفرم محدود یا رد شوند. مسئولیت صحت اطلاعات و انجام معامله بر عهده طرفین است."
                                "حریم خصوصی" -> "اطلاعات حساب برای ورود و ارائه امکانات برنامه استفاده می‌شود. شماره تماس فقط مطابق انتخاب و رضایت ثبت‌شده صاحب آگهی نمایش عمومی داده می‌شود. از ارسال رمز عبور، کد یک‌بارمصرف و اطلاعات بانکی در پیام‌ها خودداری کنید. داده‌های حساب و آگهی مطابق سیاست‌های دسترسی سامانه نگهداری و پردازش می‌شوند."
                                else -> "پیش از پرداخت یا بیعانه، کالا، مدارک و هویت طرف معامله را حضوری بررسی کنید. از پرداخت وجه پیش از مشاهده و اطمینان خودداری کنید. رمز یک‌بارمصرف، اطلاعات کارت و رمزهای بانکی را در اختیار دیگران قرار ندهید. در صورت مشاهده آگهی مشکوک از گزینه گزارش استفاده کنید."
                            },fontSize=13.sp,color=Ink,lineHeight=25.sp)
                            if(infoPage=="تماس با ما") {
                                Button(onClick={context.startActivity(Intent(Intent.ACTION_VIEW,Uri.parse("https://t.me/MarvdashtADS")))},modifier=Modifier.fillMaxWidth(),shape=RoundedCornerShape(13.dp),colors=ButtonDefaults.buttonColors(containerColor=GoldPrimary,contentColor=Color.Black)) {
                                    Text("ورود به کانال رسمی تلگرام",fontWeight=FontWeight.Bold)
                                }
                            }
                        }
                    }
                }
                tab == "ثبت آگهی" && session == null -> Box(Modifier.fillMaxSize().background(Brush.verticalGradient(listOf(Pale,SurfaceBlack,Color(0xFF241A0A)))).padding(22.dp),contentAlignment=Alignment.Center) {
                    Column(horizontalAlignment=Alignment.CenterHorizontally,verticalArrangement=Arrangement.spacedBy(15.dp),modifier=Modifier.fillMaxWidth()) {
                        Surface(Modifier.fillMaxWidth(),shape=RoundedCornerShape(26.dp),color=SurfaceRaised,border=BorderStroke(1.dp,BorderGold)) {
                            Column(Modifier.background(Brush.linearGradient(listOf(Color(0xFF080808),Color(0xFF21180D),Color(0xFF3B2A16)))).padding(horizontal=24.dp,vertical=30.dp),horizontalAlignment=Alignment.CenterHorizontally,verticalArrangement=Arrangement.spacedBy(13.dp)) {
                                Text("✦",fontSize=34.sp,style=androidx.compose.ui.text.TextStyle(brush=GoldMetal))
                                Text("ثبت آگهی در مرودشت",fontSize=22.sp,fontWeight=FontWeight.Black,style=androidx.compose.ui.text.TextStyle(brush=GoldMetal))
                                Text("برای ثبت آگهی رایگان و مدیریت آن، ابتدا وارد حساب کاربری‌ات شو یا یک حساب جدید بساز.",fontSize=13.sp,color=Ink,lineHeight=23.sp)
                                Box(Modifier.fillMaxWidth(.42f).height(2.dp).background(GoldMetal))
                                Button(onClick={tab="حساب"},modifier=Modifier.fillMaxWidth().height(52.dp).background(GoldMetal,RoundedCornerShape(15.dp)),shape=RoundedCornerShape(15.dp),colors=ButtonDefaults.buttonColors(containerColor=Color.Transparent,contentColor=Color(0xFF080808))) {
                                    Text("ورود یا ثبت‌نام",fontWeight=FontWeight.ExtraBold,fontSize=15.sp)
                                }
                                TextButton(onClick={tab="خانه"}) { Text("فعلاً بازگشت به آگهی‌ها",style=androidx.compose.ui.text.TextStyle(brush=GoldMetal),fontWeight=FontWeight.SemiBold) }
                            }
                        }
                    }
                }
                tab == "ثبت آگهی" -> LazyColumn(Modifier.fillMaxSize().background(Pale).padding(horizontal=16.dp),contentPadding=PaddingValues(top=16.dp,bottom=28.dp),verticalArrangement=Arrangement.spacedBy(11.dp)) {
                    item {
                        Row(verticalAlignment=Alignment.CenterVertically) {
                            IconButton(onClick={tab="خانه"}) { Icon(Icons.Default.ArrowBack,"بازگشت به خانه",tint=GoldPrimary) }
                            Text("بازگشت به خانه",style=androidx.compose.ui.text.TextStyle(brush=GoldMetal),fontSize=13.sp,fontWeight=FontWeight.SemiBold)
                        }
                    }
                    item {
                        Surface(Modifier.fillMaxWidth(),shape=RoundedCornerShape(22.dp)) {
                            Column(Modifier.background(Brush.linearGradient(listOf(Color(0xFF080808),Color(0xFF2B2110)))).padding(19.dp),verticalArrangement=Arrangement.spacedBy(6.dp)) {
                                Text("یک آگهی تازه در مرودشت",fontSize=20.sp,fontWeight=FontWeight.ExtraBold,color=Color.White)
                                Text("چند قدم ساده تا دیده‌شدن بین همشهری‌ها",fontSize=11.sp,color=Color.White.copy(alpha=.86f))
                                Text("ثبت آگهی رایگان  •  بررسی پیش از انتشار",fontSize=10.sp,style=androidx.compose.ui.text.TextStyle(brush=GoldMetal),fontWeight=FontWeight.Bold)
                            }
                        }
                    }
                    item {
                        Text("پیش‌نویس تا ۷ روز روی همین دستگاه ذخیره می‌شود؛ نام و شماره تماس ذخیره نمی‌شوند.",fontSize=10.sp,color=Color(0xFF8D8068),lineHeight=16.sp)
                    }
                    item {
                        FormSection("اطلاعات اصلی","عنوان و دسته‌بندی آگهی را مشخص کن.") {
                            OutlinedTextField(title,{title=it.take(90)},Modifier.fillMaxWidth(),label={Text("عنوان آگهی")},singleLine=true,shape=RoundedCornerShape(14.dp),colors=OutlinedTextFieldDefaults.colors(focusedBorderColor=GoldPrimary,focusedLabelColor=GoldPrimary),supportingText={Text(title.length.toString()+"/۹۰")})
                            Text("دسته‌بندی",fontSize=12.sp,fontWeight=FontWeight.Bold,color=Ink)
                            CategoryChips(postCategory,{next->if(next!=postCategory){postCategory=next;postDetailValues=emptyMap()}},Cats.drop(1))
                        }
                    }
                    item {
                        FormSection("مشخصات تخصصی","فیلدهای مرتبط با دسته انتخاب‌شده را تکمیل کن.") {
                            CategoryDetailEditor(postCategory,postDetailValues,{postDetailValues=it})
                        }
                    }
                    item {
                        FormSection("قیمت و موقعیت","مبلغ را وارد کن؛ برای قیمت نامشخص خالی بگذار و برای توافقی یا رایگان همان واژه را بنویس.") {
                            OutlinedTextField(price,{price=it.take(30)},Modifier.fillMaxWidth(),label={Text("مبلغ، توافقی یا رایگان")},singleLine=true,keyboardOptions=KeyboardOptions(keyboardType=KeyboardType.Text),shape=RoundedCornerShape(14.dp),colors=OutlinedTextFieldDefaults.colors(focusedBorderColor=GoldPrimary,focusedLabelColor=GoldPrimary))
                            OutlinedTextField(area,{area=it.take(80)},Modifier.fillMaxWidth(),label={Text("محدوده یا محله")},singleLine=true,shape=RoundedCornerShape(14.dp),colors=OutlinedTextFieldDefaults.colors(focusedBorderColor=GoldPrimary,focusedLabelColor=GoldPrimary))
                        }
                    }
                    item {
                        FormSection("راه ارتباطی","اطلاعات تماس برای هماهنگی معامله استفاده می‌شود.") {
                            OutlinedTextField(seller,{seller=it.take(60)},Modifier.fillMaxWidth(),label={Text("نام آگهی‌دهنده")},singleLine=true,shape=RoundedCornerShape(14.dp),colors=OutlinedTextFieldDefaults.colors(focusedBorderColor=GoldPrimary,focusedLabelColor=GoldPrimary))
                            OutlinedTextField(phone,{phone=it.filter{ch->ch.isDigit()}.take(11)},Modifier.fillMaxWidth(),label={Text("شماره موبایل")},singleLine=true,keyboardOptions=KeyboardOptions(keyboardType=KeyboardType.Phone),shape=RoundedCornerShape(14.dp),colors=OutlinedTextFieldDefaults.colors(focusedBorderColor=GoldPrimary,focusedLabelColor=GoldPrimary))
                            Row(verticalAlignment=Alignment.CenterVertically,horizontalArrangement=Arrangement.spacedBy(8.dp)) {
                                Checkbox(checked=contactConsent,onCheckedChange={contactConsent=it})
                                Column(Modifier.weight(1f)) {
                                    Text("با نمایش عمومی شماره موبایلم در این آگهی موافقم.",fontSize=12.sp,fontWeight=FontWeight.Bold,color=Ink)
                                    Text("این انتخاب اختیاری است؛ بدون آن، شماره عمومی نمی‌شود و آگهی برای بررسی مدیر می‌ماند.",fontSize=10.sp,color=Color(0xFFAAA28F),lineHeight=16.sp)
                                }
                            }
                        }
                    }
                    item {
                        FormSection("توضیحات آگهی","جزئیات مهم و وضعیت واقعی کالا یا خدمت را بنویس.") {
                            OutlinedTextField(description,{description=it.take(700)},Modifier.fillMaxWidth(),label={Text("توضیحات")},minLines=4,maxLines=8,shape=RoundedCornerShape(14.dp),colors=OutlinedTextFieldDefaults.colors(focusedBorderColor=GoldPrimary,focusedLabelColor=GoldPrimary),supportingText={Text(description.length.toString()+"/۷۰۰")})
                        }
                    }
                    item {
                        Surface(Modifier.fillMaxWidth(),shape=RoundedCornerShape(16.dp),color=SurfaceRaised,border=BorderStroke(1.dp,BorderGold)) {
                            Column(Modifier.padding(13.dp),verticalArrangement=Arrangement.spacedBy(9.dp)) {
                                Text("تصاویر آگهی",fontSize=14.sp,fontWeight=FontWeight.Bold,color=Dark)
                                Text("عکس‌های روشن و واقعی، اعتماد بیشتری می‌سازند. حداکثر ۵ تصویر.",fontSize=10.sp,color=Color(0xFFAAA28F))
                                if(photoUris.isNotEmpty()) LazyRow(horizontalArrangement=Arrangement.spacedBy(9.dp)) {
                                    items(photoUris) { uri ->
                                        Box {
                                            AsyncImage(model=uri,contentDescription="پیش‌نمایش تصویر آگهی",modifier=Modifier.size(82.dp).clip(RoundedCornerShape(13.dp)),contentScale=ContentScale.Crop)
                                            IconButton(onClick={photoUris=photoUris-uri;context.getSharedPreferences("native_pending_ad",0).edit().putString("photo_uris",JSONArray((photoUris-uri).map{it.toString()}).toString()).apply()},modifier=Modifier.align(Alignment.TopEnd).size(27.dp).background(Color.Black.copy(alpha=.72f),CircleShape),enabled=pendingAdId.isBlank()) {
                                                Icon(Icons.Default.Close,"حذف تصویر",tint=Color.White,modifier=Modifier.size(15.dp))
                                            }
                                        }
                                    }
                                }
                                OutlinedButton(onClick={photoPicker.launch(arrayOf("image/*"))},modifier=Modifier.fillMaxWidth(),enabled=pendingAdId.isBlank(),shape=RoundedCornerShape(12.dp)) {
                                    Icon(Icons.Default.AddCircle,null,tint=GoldPrimary)
                                    Spacer(Modifier.width(7.dp))
                                    Text("انتخاب تصویر  ("+photoUris.size+"/۵)")
                                }
                                if(photoUris.isNotEmpty()) Text("تصاویر پیش از بارگذاری فشرده می‌شوند.",fontSize=10.sp,style=androidx.compose.ui.text.TextStyle(brush=GoldMetal))
                            }
                        }
                    }
                    item { Text("با رضایت نمایش عمومی شماره، آگهی کامل ممکن است خودکار منتشر شود؛ در غیر این صورت برای بررسی مدیر می‌ماند.",fontSize=12.sp,color=Color(0xFFAAA28F)) }
                    if(message.isNotBlank()) item { Text(message,color=if(message.contains("ناموفق"))MaterialTheme.colorScheme.error else GoldPrimary) }
                    item { Button(onClick={
                        if(pendingAdId.isBlank() && (title.trim().length<3 || seller.trim().length<2 || !phone.matches(Regex("09[0-9]{9}")))){message="عنوان، نام و شماره موبایل معتبر را کامل کنید.";return@Button}
                        val consentForSubmission=contactConsent
                        busy=true;message=""
                        pool.execute {
                            try {
                                var adId=pendingAdId
                                if(adId.isBlank()){
                                    context.getSharedPreferences("native_pending_ad",0).edit().putString("key",submissionKey).apply()
                                    val p=JSONObject().put("p_title",title.trim()).put("p_category",postCategory)
                                        .put("p_price",if(price.isBlank())"قیمت ثبت نشده" else if(normalizeSearch(price) in listOf("توافقی","رایگان","مجانی")) if(normalizeSearch(price)=="مجانی")"رایگان" else price.trim() else price.filter{it.isDigit()})
                                        .put("p_area",area.trim().ifBlank{"مرودشت"}).put("p_description",description.trim().take(700))
                                        .put("p_seller",seller.trim()).put("p_phone",phone).put("p_icon",categoryIcon(postCategory))
                                        .put("p_details",JSONObject().apply{postDetailValues.forEach{(key,value)->put(key,value)}}).put("p_website","").put("p_form_started_at",java.text.SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSSZ",java.util.Locale.US).format(java.util.Date(postOpenedAt)))
                                        .put("p_idempotency_key",submissionKey)
                                    val raw=api(context,"/rest/v1/rpc/submit_ad_guarded","POST",p.toString(),session!!.access)
                                    adId=raw.trim().trim('"')
                                    if(adId.isBlank())throw IllegalStateException("شناسه آگهی از سرور دریافت نشد.")
                                    context.getSharedPreferences("native_pending_ad",0).edit().putString("ad_id",adId).putString("key",submissionKey).putBoolean("contact_consent",consentForSubmission).apply()
                                    pendingAdId=adId
                                }
                                for(index in photoIndex until photoUris.size){
                                    api(context,"/rest/v1/ads?select=id&id=eq."+Uri.encode(adId)+"&limit=1",token=session!!.access)
                                    val bytes=compressPhoto(context,photoUris[index])
                                    val path=adId+"/"+java.util.UUID.randomUUID().toString()+".webp"
                                    val connection=URL(API+"/storage/v1/object/ad-images/"+path).openConnection() as HttpURLConnection
                                    connection.requestMethod="POST";connection.connectTimeout=20000;connection.readTimeout=30000
                                    connection.setRequestProperty("apikey",KEY)
                                    connection.setRequestProperty("Authorization","Bearer "+(saved(context)?.access ?: session!!.access))
                                    connection.setRequestProperty("Content-Type","image/webp")
                                    connection.setRequestProperty("x-upsert","false")
                                    connection.doOutput=true;connection.outputStream.use{it.write(bytes)}
                                    val code=connection.responseCode
                                    val response=(if(code in 200..299)connection.inputStream else connection.errorStream)?.bufferedReader()?.use{it.readText()} ?: ""
                                    connection.disconnect()
                                    if(code !in 200..299)throw IllegalStateException("بارگذاری تصویر "+(index+1)+" ناموفق بود: "+response.take(120))
                                    val paths=uploadedPaths+path
                                    uploadedPaths=paths;photoIndex=index+1
                                    context.getSharedPreferences("native_pending_ad",0).edit().putString("uploaded_paths",JSONArray(paths).toString()).putInt("photo_index",index+1).apply()
                                }
                                if(uploadedPaths.isNotEmpty()){
                                    api(context,"/rest/v1/rpc/attach_ad_images","POST",JSONObject().put("p_ad_id",adId).put("p_paths",JSONArray(uploadedPaths)).toString(),session!!.access)
                                }
                                api(context,"/rest/v1/rpc/set_ad_contact_consent","POST",JSONObject().put("p_ad_id",adId).put("p_consent",consentForSubmission).toString(),session!!.access)
                                val moderationRaw=api(context,"/rest/v1/rpc/finalize_ad_submission","POST",JSONObject().put("p_ad_id",adId).toString(),session!!.access)
                                val moderation=JSONObject(moderationRaw)
                                val published=moderation.optString("status")=="approved"
                                context.getSharedPreferences("native_pending_ad",0).edit().clear().apply()
                                postDraftPrefs.edit().clear().apply()
                                (context as ComponentActivity).runOnUiThread{contactConsent=false;busy=false;message=if(published)"آگهی با موفقیت منتشر شد و در فهرست عمومی قرار گرفت." else "آگهی ثبت شد و برای بررسی مدیر در صف قرار گرفت. "+moderation.optString("reason_fa","نیازمند بررسی تکمیلی");title="";price="";description="";postDetailValues=emptyMap();photoUris=emptyList();uploadedPaths=emptyList();photoIndex=0;pendingAdId="";submissionKey=java.util.UUID.randomUUID().toString();load()}
                            } catch(e:Exception){(context as ComponentActivity).runOnUiThread{busy=false;message=(if(pendingAdId.isNotBlank())"آگهی ثبت شده؛ برای تکمیل بارگذاری تصاویر دوباره تلاش کنید. " else "")+(e.message ?: "ثبت آگهی ناموفق بود")}}
                        }
                    },Modifier.fillMaxWidth().height(54.dp).background(GoldMetal,RoundedCornerShape(15.dp)),enabled=!busy,shape=RoundedCornerShape(15.dp),colors=ButtonDefaults.buttonColors(containerColor=Color.Transparent,contentColor=Color(0xFF080808))){
                        if(busy) CircularProgressIndicator(Modifier.size(18.dp),strokeWidth=2.dp,color=Color(0xFF080808))
                        else Icon(Icons.Default.Send,null,modifier=Modifier.size(17.dp))
                        Spacer(Modifier.width(8.dp))
                        Text(if(busy)"در حال ثبت و بارگذاری…" else if(pendingAdId.isNotBlank())"ادامه تکمیل آگهی" else "ثبت نهایی و انتشار خودکار آگهی",fontWeight=FontWeight.ExtraBold)
                    }
                    }
                }
                else -> Scaffold(
                    containerColor=Pale,
                    bottomBar={
                        Surface(
                            color=SurfaceBlack,
                            shape=RoundedCornerShape(topStart=23.dp,topEnd=23.dp),
                            border=BorderStroke(1.dp,BorderGold),
                            shadowElevation=18.dp
                        ) {
                            Column {
                                Box(Modifier.fillMaxWidth().height(1.5.dp).background(GoldMetal))
                                Row(
                                    Modifier.fillMaxWidth().navigationBarsPadding().height(76.dp).padding(horizontal=9.dp,vertical=6.dp),
                                    verticalAlignment=Alignment.CenterVertically,
                                    horizontalArrangement=Arrangement.spacedBy(3.dp)
                                ) {
                                    PremiumNavItem("خانه",Icons.Default.Home,tab=="خانه",Modifier.weight(1f)) { tab="خانه" }
                                    PremiumNavItem("ذخیره‌ها",Icons.Default.Favorite,tab=="علاقه‌مندی",Modifier.weight(1f)) { tab="علاقه‌مندی" }
                                    PremiumNavItem("ثبت آگهی",Icons.Default.AddCircle,tab=="ثبت آگهی",Modifier.weight(1f)) { postOpenedAt=System.currentTimeMillis();tab="ثبت آگهی" }
                                    PremiumNavItem("حساب من",Icons.Default.AccountCircle,tab=="حساب",Modifier.weight(1f)) { tab="حساب" }
                                }
                            }
                        }
                    }
                ){ padding ->
                    PullToRefreshBox(
                        isRefreshing=loading,
                        onRefresh={load()},
                        modifier=Modifier.fillMaxSize().padding(padding),
                        state=homeRefreshState,
                        indicator={ LightningRefreshIndicator(homeRefreshState,loading) }
                    ) {
                    LazyColumn(
                        Modifier.fillMaxSize(),
                        contentPadding=PaddingValues(bottom=18.dp),
                        verticalArrangement=Arrangement.spacedBy(14.dp)
                    ){
                        item {
                            HomeHero(
                                query=query,
                                onQueryChange={query=it},
                                onPost={postOpenedAt=System.currentTimeMillis();tab="ثبت آگهی"},
                                onLogoTap={
                                    val now=System.currentTimeMillis()
                                    logoTapCount=if(now-logoLastTapAt<=2500L) logoTapCount+1 else 1
                                    logoLastTapAt=now
                                    if(logoTapCount>=7){
                                        logoTapCount=0
                                        adminError=""
                                        adminQuery=""
                                        if(session==null){tab="حساب";message="برای ورود به بخش مدیریت، ابتدا با حساب مدیر وارد شوید."}
                                        else {tab="مدیریت";checkAdminAccess()}
                                    }
                                }
                            )
                        }
                        if(!hasValidatedInternet) item {
                            Surface(
                                Modifier.fillMaxWidth().padding(horizontal=16.dp),
                                shape=RoundedCornerShape(14.dp),
                                color=Color(0xFF211B10),
                                border=BorderStroke(1.dp,BorderGold)
                            ) {
                                Row(
                                    Modifier.fillMaxWidth().padding(horizontal=12.dp,vertical=10.dp),
                                    verticalAlignment=Alignment.CenterVertically,
                                    horizontalArrangement=Arrangement.spacedBy(9.dp)
                                ) {
                                    Icon(Icons.Default.WifiOff,null,tint=GoldPrimary,modifier=Modifier.size(20.dp))
                                    Column(Modifier.weight(1f),verticalArrangement=Arrangement.spacedBy(2.dp)) {
                                        Text("حالت آفلاین",fontSize=11.sp,fontWeight=FontWeight.Bold,color=GoldLight)
                                        Text(
                                            if(ads.isNotEmpty()) "آگهی‌های ذخیره‌شده نمایش داده می‌شوند؛ امکانات آنلاین پس از اتصال فعال می‌شوند."
                                            else "اتصال اینترنت برقرار نیست؛ پس از اتصال، آگهی‌ها بارگذاری می‌شوند.",
                                            fontSize=10.sp,color=Ink,lineHeight=16.sp
                                        )
                                    }
                                    TextButton(onClick={refreshConnection()},contentPadding=PaddingValues(horizontal=7.dp,vertical=4.dp)) {
                                        Text("تلاش مجدد",fontSize=10.sp,fontWeight=FontWeight.Bold,color=GoldLight)
                                    }
                                }
                            }
                        }
                        if(unreadMessageCount>0 || incomingMessageAlert) item {
                            Surface(
                                Modifier.fillMaxWidth().padding(horizontal=16.dp).clickable {
                                    incomingMessageAlert=false
                                    tab="پیام‌ها"
                                    loadConversations()
                                },
                                shape=RoundedCornerShape(16.dp),
                                color=Mint,
                                border=BorderStroke(1.dp,GoldPrimary)
                            ) {
                                Row(Modifier.padding(horizontal=14.dp,vertical=12.dp),verticalAlignment=Alignment.CenterVertically,horizontalArrangement=Arrangement.spacedBy(10.dp)) {
                                    Icon(Icons.Default.Send,null,tint=GoldLight)
                                    Column(Modifier.weight(1f),verticalArrangement=Arrangement.spacedBy(2.dp)) {
                                        Text("پیام‌های مربوط به آگهی‌ها",fontWeight=FontWeight.Bold,color=GoldLight,fontSize=12.sp)
                                        Text(if(unreadMessageCount>0) unreadMessageCount.toString()+" پیام خوانده‌نشده" else "پیام جدید دریافت شد",fontSize=10.sp,color=Ink)
                                    }
                                    Text("مشاهده",fontWeight=FontWeight.Bold,color=GoldLight,fontSize=11.sp)
                                }
                            }
                        }
                        item {
                            Column(verticalArrangement=Arrangement.spacedBy(9.dp)) {
                                SectionHeading("دسته‌بندی‌ها","سریع‌تر به چیزی که می‌خواهی برس")
                                CategoryChips(category,{category=it;detailFilters=emptyMap()})
                            }
                        }
                        item {
                            val activeFilters=(if(minPrice.isNotBlank())1 else 0)+(if(maxPrice.isNotBlank())1 else 0)+(if(areaFilter!="همه محدوده‌ها")1 else 0)+detailFilters.size+(if(onlyWithPhoto)1 else 0)+(if(sortOrder!="جدیدترین")1 else 0)
                            val areaOptions=remember(sourceAds) { listOf("همه محدوده‌ها")+sourceAds.map{it.area.trim()}.filter{it.isNotBlank()}.distinct().sorted() }
                            val detailOptions=categoryDetailSpecs(category).filter{it.kind=="select" && it.options.isNotEmpty()}
                            Surface(Modifier.fillMaxWidth().padding(horizontal=16.dp),shape=RoundedCornerShape(20.dp),color=SurfaceRaised,border=BorderStroke(1.dp,BorderGold)) {
                                Column(Modifier.padding(14.dp).animateContentSize(),verticalArrangement=Arrangement.spacedBy(12.dp)) {
                                    Row(Modifier.fillMaxWidth().clickable { filtersExpanded=!filtersExpanded },verticalAlignment=Alignment.CenterVertically,horizontalArrangement=Arrangement.spacedBy(9.dp)) {
                                        Box(Modifier.size(38.dp).background(Brush.linearGradient(listOf(Color(0xFF3A2A10),Color(0xFF17130B))),RoundedCornerShape(12.dp)),contentAlignment=Alignment.Center) {
                                            Icon(Icons.Default.FilterList,null,tint=GoldLight,modifier=Modifier.size(20.dp))
                                        }
                                        Column(Modifier.weight(1f),verticalArrangement=Arrangement.spacedBy(2.dp)) {
                                            Text("فیلترهای پیشرفته",fontSize=13.sp,fontWeight=FontWeight.ExtraBold,color=Dark)
                                            Text(if(activeFilters==0)"محدوده، قیمت و ویژگی‌های اختصاصی آگهی" else activeFilters.toString()+" فیلتر فعال · "+visible.size+" نتیجه",fontSize=10.sp,color=Color(0xFFAAA28F))
                                        }
                                        if(activeFilters>0) Surface(color=Color(0xFF3A2A10),shape=CircleShape) { Text(activeFilters.toString(),Modifier.padding(horizontal=9.dp,vertical=5.dp),fontSize=11.sp,fontWeight=FontWeight.Bold,style=androidx.compose.ui.text.TextStyle(brush=GoldMetal)) }
                                        Text(if(filtersExpanded)"⌃" else "⌄",fontSize=22.sp,style=androidx.compose.ui.text.TextStyle(brush=GoldMetal))
                                    }
                                    if(filtersExpanded) {
                                        Divider(color=BorderGold.copy(alpha=.7f))
                                        Text("محدوده قیمت (تومان)",fontSize=11.sp,fontWeight=FontWeight.Bold,color=GoldLight)
                                        Row(horizontalArrangement=Arrangement.spacedBy(8.dp)) {
                                            OutlinedTextField(minPrice,{minPrice=it.filter(Char::isDigit).take(14)},Modifier.weight(1f),label={Text("از قیمت")},singleLine=true,keyboardOptions=KeyboardOptions(keyboardType=KeyboardType.Number),shape=RoundedCornerShape(12.dp))
                                            OutlinedTextField(maxPrice,{maxPrice=it.filter(Char::isDigit).take(14)},Modifier.weight(1f),label={Text("تا قیمت")},singleLine=true,keyboardOptions=KeyboardOptions(keyboardType=KeyboardType.Number),shape=RoundedCornerShape(12.dp))
                                        }
                                        Text("محدوده آگهی",fontSize=11.sp,fontWeight=FontWeight.Bold,color=GoldLight)
                                        var areaMenuOpen by remember { mutableStateOf(false) }
                                        Box(Modifier.fillMaxWidth()) {
                                            OutlinedButton(onClick={areaMenuOpen=true},modifier=Modifier.fillMaxWidth(),shape=RoundedCornerShape(12.dp),border=BorderStroke(1.dp,BorderGold),colors=ButtonDefaults.outlinedButtonColors(contentColor=Ink)) {
                                                Text(areaFilter,Modifier.weight(1f),textAlign=androidx.compose.ui.text.style.TextAlign.Start,fontSize=12.sp)
                                                Text("⌄",style=androidx.compose.ui.text.TextStyle(brush=GoldMetal))
                                            }
                                            DropdownMenu(expanded=areaMenuOpen,onDismissRequest={areaMenuOpen=false},modifier=Modifier.fillMaxWidth(.88f).background(SurfaceRaised)) {
                                                areaOptions.forEach { option -> DropdownMenuItem(text={Text(option)},onClick={areaFilter=option;areaMenuOpen=false}) }
                                            }
                                        }
                                        if(detailOptions.isNotEmpty()) {
                                            Text("ویژگی‌های اختصاصی "+category,fontSize=11.sp,fontWeight=FontWeight.Bold,color=GoldLight)
                                            detailOptions.forEach { spec ->
                                                var menuOpen by remember(category,spec.label) { mutableStateOf(false) }
                                                val selected=detailFilters[spec.label] ?: "همه"
                                                Box(Modifier.fillMaxWidth()) {
                                                    OutlinedButton(onClick={menuOpen=true},modifier=Modifier.fillMaxWidth(),shape=RoundedCornerShape(12.dp),border=BorderStroke(1.dp,if(selected=="همه")BorderGold else GoldPrimary),colors=ButtonDefaults.outlinedButtonColors(contentColor=Ink)) {
                                                        Text(spec.label+": "+selected,Modifier.weight(1f),textAlign=androidx.compose.ui.text.style.TextAlign.Start,fontSize=11.sp)
                                                        Text("⌄",style=androidx.compose.ui.text.TextStyle(brush=GoldMetal))
                                                    }
                                                    DropdownMenu(expanded=menuOpen,onDismissRequest={menuOpen=false},modifier=Modifier.fillMaxWidth(.88f).background(SurfaceRaised)) {
                                                        (listOf("همه")+spec.options).forEach { option -> DropdownMenuItem(text={Text(option)},onClick={detailFilters=if(option=="همه")detailFilters-spec.label else detailFilters+(spec.label to option);menuOpen=false}) }
                                                    }
                                                }
                                            }
                                        }
                                        Row(verticalAlignment=Alignment.CenterVertically) {
                                            Checkbox(checked=onlyWithPhoto,onCheckedChange={onlyWithPhoto=it},colors=CheckboxDefaults.colors(checkedColor=GoldPrimary,uncheckedColor=BorderGold,checkmarkColor=Color(0xFF080808)))
                                            Text("فقط آگهی‌های دارای تصویر",fontSize=11.sp,color=Ink)
                                        }
                                        Divider(color=BorderGold.copy(alpha=.7f))
                                        Row(verticalAlignment=Alignment.CenterVertically) {
                                            Text("ترتیب نمایش",fontSize=11.sp,color=Color(0xFFAAA28F))
                                            Spacer(Modifier.weight(1f))
                                            var sortMenuOpen by remember { mutableStateOf(false) }
                                            Box {
                                                TextButton(onClick={sortMenuOpen=true}) { Text(sortOrder,fontSize=12.sp,fontWeight=FontWeight.Bold,style=androidx.compose.ui.text.TextStyle(brush=GoldMetal)) }
                                                DropdownMenu(expanded=sortMenuOpen,onDismissRequest={sortMenuOpen=false}) {
                                                    listOf("جدیدترین","ارزان‌ترین","گران‌ترین").forEach { option -> DropdownMenuItem(text={Text(option)},onClick={sortMenuOpen=false;sortOrder=option}) }
                                                }
                                            }
                                        }
                                        Row(horizontalArrangement=Arrangement.spacedBy(9.dp)) {
                                            OutlinedButton(onClick={saveCurrentSearch()},modifier=Modifier.weight(1f),shape=RoundedCornerShape(12.dp),border=BorderStroke(1.dp,GoldPrimary),colors=ButtonDefaults.outlinedButtonColors(contentColor=GoldLight)) { Text("ذخیره جست‌وجو",fontSize=11.sp) }
                                            OutlinedButton(onClick={minPrice="";maxPrice="";areaFilter="همه محدوده‌ها";detailFilters=emptyMap();onlyWithPhoto=false;sortOrder="جدیدترین";query="";category="همه"},modifier=Modifier.weight(1f),shape=RoundedCornerShape(12.dp),border=BorderStroke(1.dp,BorderGold),colors=ButtonDefaults.outlinedButtonColors(contentColor=GoldLight)) { Text("پاک‌سازی",fontSize=11.sp) }
                                        }
                                        Button(onClick={filtersExpanded=false},modifier=Modifier.fillMaxWidth().background(GoldMetal,RoundedCornerShape(12.dp)),shape=RoundedCornerShape(12.dp),colors=ButtonDefaults.buttonColors(containerColor=Color.Transparent,contentColor=Color(0xFF080808))) { Text("نمایش "+visible.size+" آگهی",fontSize=11.sp,fontWeight=FontWeight.ExtraBold) }
                                        if(savedSearches.isNotEmpty()) {
                                            Text("جست‌وجوهای ذخیره‌شده",fontSize=11.sp,fontWeight=FontWeight.Bold,color=GoldLight)
                                            LazyRow(horizontalArrangement=Arrangement.spacedBy(8.dp)) {
                                                items(savedSearches,key={it.name+"|"+it.query+"|"+it.category+"|"+it.area}) { preset ->
                                                    Surface(shape=RoundedCornerShape(13.dp),color=Color(0xFF211807),border=BorderStroke(1.dp,BorderGold)) {
                                                        Row(Modifier.padding(start=10.dp,end=4.dp,top=5.dp,bottom=5.dp),verticalAlignment=Alignment.CenterVertically,horizontalArrangement=Arrangement.spacedBy(5.dp)) {
                                                            TextButton(onClick={applySearchPreset(preset)},contentPadding=PaddingValues(horizontal=7.dp,vertical=3.dp)) {
                                                                Text(preset.name,maxLines=1,overflow=TextOverflow.Ellipsis,fontSize=10.sp,color=GoldLight)
                                                            }
                                                            TextButton(onClick={persistSearchPresets(savedSearches.filterNot { it==preset })},contentPadding=PaddingValues(horizontal=5.dp,vertical=3.dp)) {
                                                                Text("×",fontSize=15.sp,color=Color(0xFFE5B7A8))
                                                            }
                                                        }
                                                    }
                                                }
                                            }
                                        }
                                        Text("آگهی‌های توافقی با تعیین بازه قیمت حذف می‌شوند؛ فیلتر ویژگی‌ها فقط روی اطلاعات ثبت‌شده اعمال می‌شود.",fontSize=10.sp,color=Color(0xFFAAA28F),lineHeight=16.sp)
                                    }
                                }
                            }
                        }
                        item {
                            Row(Modifier.fillMaxWidth().padding(horizontal=18.dp),verticalAlignment=Alignment.CenterVertically) {
                                Column(Modifier.weight(1f)) {
                                    Text(if(tab=="علاقه‌مندی")"آگهی‌های ذخیره‌شده" else "تازه‌های مرودشت",fontSize=19.sp,fontWeight=FontWeight.ExtraBold,color=Dark)
                                    Text(if(tab=="علاقه‌مندی") { if(favoritesSyncing)"در حال همگام‌سازی…" else if(favoritesSyncError.isNotBlank())favoritesSyncError else if(session==null)"ذخیره‌شده روی این دستگاه" else if(hasValidatedInternet)"همگام با حساب کاربری" else "ذخیره محلی؛ همگام‌سازی پس از اتصال" } else if(query.isBlank())"چیزهای تازه‌ای برای کشف کردن" else "نتایج جست‌وجوی «$query»",fontSize=11.sp,color=Color(0xFFAAA28F))
                                }
                                Surface(color=Mint,shape=RoundedCornerShape(30.dp)) {
                                    val exactBadgeCount=if(tab=="خانه" && query.isBlank() && category=="همه" && minPrice.isBlank() && maxPrice.isBlank() && areaFilter=="همه محدوده‌ها" && detailFilters.isEmpty() && !onlyWithPhoto) totalAdsCount else visible.size
                                    Text(exactBadgeCount.toString()+" آگهی",Modifier.padding(horizontal=12.dp,vertical=7.dp),style=androidx.compose.ui.text.TextStyle(brush=GoldMetal),fontSize=11.sp,fontWeight=FontWeight.Bold)
                                }
                            }
                        }
                        when {
                            !hasValidatedInternet && ads.isEmpty() -> item {
                                BlankState("برای دریافت آگهی‌های مرودشت اتصال اینترنت را برقرار کنید. با وصل‌شدن اینترنت، فهرست به‌صورت خودکار بارگذاری می‌شود.","تلاش دوباره"){refreshConnection()}
                            }
                            loading && ads.isEmpty() -> item { ListingSkeletons() }
                            error.isNotBlank() && ads.isEmpty() -> item { BlankState(error,"تلاش دوباره"){load()} }
                            visible.isEmpty() -> item { BlankState("با این جست‌وجو یا فیلتر، آگهی‌ای پیدا نشد.","پاک‌کردن فیلترها"){query="";category="همه";minPrice="";maxPrice="";areaFilter="همه محدوده‌ها";detailFilters=emptyMap();onlyWithPhoto=false;sortOrder="جدیدترین";filtersExpanded=false;tab="خانه"} }
                            else -> items(visible,key={it.id}){ad->AdCard(ad,favorites.contains(ad.id),{openAdDetail(ad)},{toggleFavorite(ad.id)})}
                        }
                    }
                    }
                }
            }
        }
    }
    }
}

@Composable
private fun TransparentMarvdashtLogo(modifier:Modifier=Modifier) {
    Image(
        painter=painterResource(R.drawable.ribbon_logo),
        contentDescription="نشان روبانی طلایی برنامه",
        contentScale=ContentScale.Fit,
        modifier=modifier
    )
}

@Composable
private fun WavingMetalLogo(
    modifier:Modifier=Modifier,
    description:String="نشان طلایی فلزی برنامه",
    waveDegrees:Float=17f
) {
    val transition=rememberInfiniteTransition(label="metalFlagMotion")
    val wave by transition.animateFloat(
        initialValue=-waveDegrees,targetValue=waveDegrees,
        animationSpec=infiniteRepeatable(animation=tween(1050),repeatMode=RepeatMode.Reverse),
        label="metalFlagWave"
    )
    val sway by transition.animateFloat(
        initialValue=-3.2f,targetValue=3.2f,
        animationSpec=infiniteRepeatable(animation=tween(1480),repeatMode=RepeatMode.Reverse),
        label="metalFlagSway"
    )
    val floatY by transition.animateFloat(
        initialValue=2.5f,targetValue=-3.5f,
        animationSpec=infiniteRepeatable(animation=tween(1180),repeatMode=RepeatMode.Reverse),
        label="metalFlagFloat"
    )
    Image(
        painter=painterResource(R.drawable.ribbon_logo),
        contentDescription=description,
        contentScale=ContentScale.Fit,
        modifier=modifier.graphicsLayer {
            rotationY=wave
            rotationZ=sway
            translationY=floatY
            cameraDistance=22f*density
            transformOrigin=androidx.compose.ui.graphics.TransformOrigin(0f,.5f)
        }
    )
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun androidx.compose.foundation.layout.BoxScope.LightningRefreshIndicator(
    state:androidx.compose.material3.pulltorefresh.PullToRefreshState,
    isRefreshing:Boolean
) {
    val distance=state.distanceFraction.coerceIn(0f,1f)
    val active=isRefreshing || distance>.015f
    val appear by animateFloatAsState(
        targetValue=if(isRefreshing)1f else distance,
        animationSpec=tween(180),
        label="ribbonRefreshAppear"
    )
    if(active) {
        Box(
            Modifier.align(Alignment.Center).size(82.dp)
                .shadow(20.dp,CircleShape)
                .background(Color(0xE8171108),CircleShape)
                .border(1.dp,GoldMetal,CircleShape),
            contentAlignment=Alignment.Center
        ) {
            WavingMetalLogo(
                modifier=Modifier.size(54.dp).graphicsLayer {
                    scaleX=.82f+.18f*appear
                    scaleY=.82f+.18f*appear
                    alpha=.72f+.28f*appear
                },
                description="نشان طلایی فلزی هنگام تازه‌سازی آگهی‌ها",
                waveDegrees=if(isRefreshing)17f else 17f*distance
            )
        }
    }
}

@Composable
private fun SectionHeading(title:String,subtitle:String){
    Column(Modifier.padding(horizontal=18.dp),verticalArrangement=Arrangement.spacedBy(2.dp)){
        Text(title,fontSize=18.sp,fontWeight=FontWeight.ExtraBold,color=Dark)
        Text(subtitle,fontSize=11.sp,color=Color(0xFFAAA28F))
    }
}

@Composable
private fun HomeHero(query:String,onQueryChange:(String)->Unit,onPost:()->Unit,onLogoTap:()->Unit){
    Box {
    Column(
        Modifier.fillMaxWidth().background(Brush.linearGradient(listOf(Color(0xFF080808),Color(0xFF1A160D),Color(0xFF3A2A10))))
            .padding(start=20.dp,end=20.dp,top=18.dp,bottom=22.dp),
        verticalArrangement=Arrangement.spacedBy(11.dp)
    ){
        Row(verticalAlignment=Alignment.CenterVertically,horizontalArrangement=Arrangement.spacedBy(9.dp)){
            TransparentMarvdashtLogo(Modifier.size(49.dp).clickable(onClick=onLogoTap))
            Column(Modifier.weight(1f),verticalArrangement=Arrangement.spacedBy(1.dp)){
                Text("نیازمندی‌های مرودشت",fontSize=18.sp,fontWeight=FontWeight.ExtraBold,style=androidx.compose.ui.text.TextStyle(brush=GoldMetal,shadow=Shadow(color=GoldPrimary.copy(alpha=.28f),offset=Offset(0f,2f),blurRadius=8f)))
                Row(verticalAlignment=Alignment.CenterVertically){Text("⌖",fontSize=15.sp,style=androidx.compose.ui.text.TextStyle(brush=GoldMetal));Text("مرودشت، فارس",fontSize=11.sp,color=Color.White.copy(alpha=.82f))}
            }
            Spacer(Modifier.width(2.dp))
        }
        OutlinedTextField(
            value=query,onValueChange=onQueryChange,
            modifier=Modifier.fillMaxWidth(),
            singleLine=true,
            placeholder={Text("چی لازم داری؟ جست‌وجو کن…",color=Color(0xFF9D9583),fontSize=13.sp)},
            leadingIcon={Icon(Icons.Default.Search,null,tint=GoldPrimary)},
            shape=RoundedCornerShape(17.dp),
            trailingIcon={ if(query.isNotBlank()) IconButton(onClick={onQueryChange("")}) { Icon(Icons.Default.Close,"پاک‌کردن جست‌وجو",tint=Ink) } },
            colors=OutlinedTextFieldDefaults.colors(
                focusedContainerColor=SurfaceRaised,unfocusedContainerColor=SurfaceRaised,
                focusedBorderColor=GoldPrimary,unfocusedBorderColor=BorderGold,
                focusedTextColor=Dark,unfocusedTextColor=Dark,cursorColor=GoldPrimary
            )
        )
        Row(Modifier.fillMaxWidth(),horizontalArrangement=Arrangement.End,verticalAlignment=Alignment.CenterVertically){
            Button(onClick=onPost,modifier=Modifier.background(GoldMetal,RoundedCornerShape(13.dp)),shape=RoundedCornerShape(13.dp),colors=ButtonDefaults.buttonColors(containerColor=Color.Transparent,contentColor=Color(0xFF080808)),contentPadding=PaddingValues(horizontal=15.dp,vertical=10.dp)){
                Icon(Icons.Default.AddCircle,null,modifier=Modifier.size(17.dp))
                Spacer(Modifier.width(5.dp))
                Text("ثبت آگهی",fontWeight=FontWeight.ExtraBold,fontSize=12.sp)
            }
        }
    }
    }
}

@Composable
private fun LuxurySplashScreen() {
    val glow by rememberInfiniteTransition(label="ribbonSplashGlow").animateFloat(
        initialValue=.78f,targetValue=1f,
        animationSpec=infiniteRepeatable(animation=tween(1450),repeatMode=RepeatMode.Reverse),
        label="ribbonSplashGlow"
    )
    Box(Modifier.fillMaxSize().background(Color(0xFF050505)),contentAlignment=Alignment.Center) {
        Box(Modifier.fillMaxSize().background(Brush.radialGradient(listOf(Color(0xFF49320D).copy(alpha=.48f),Color(0xFF171006).copy(alpha=.22f),Color(0xFF050505)),radius=820f)))
        Column(
            Modifier.fillMaxWidth().padding(horizontal=24.dp),
            horizontalAlignment=Alignment.CenterHorizontally,
            verticalArrangement=Arrangement.Center
        ) {
            WavingMetalLogo(
                modifier=Modifier.size(250.dp).graphicsLayer { alpha=glow },
                description="نشان طلایی فلزی نیازمندی‌های مرودشت"
            )
            Spacer(Modifier.height(14.dp))
            Text(
                "نیازمندی‌های مرودشت",
                fontSize=25.sp,
                style=androidx.compose.ui.text.TextStyle(
                    brush=GoldMetal,
                    shadow=Shadow(color=GoldPrimary.copy(alpha=.48f),offset=Offset(0f,3f),blurRadius=20f)
                ),
                fontWeight=FontWeight.ExtraBold,
                letterSpacing=.55.sp
            )
            Spacer(Modifier.height(11.dp))
            Box(Modifier.width(154.dp).height(2.dp).background(GoldMetal,RoundedCornerShape(50)))
        }
    }
}

@Composable
private fun CategoryChips(selected:String,onSelect:(String)->Unit,options:List<String> = Cats){
    LazyRow(contentPadding=PaddingValues(horizontal=16.dp),horizontalArrangement=Arrangement.spacedBy(8.dp)){
        items(options){c->
            FilterChip(
                selected=selected==c,onClick={onSelect(c)},
                label={Row(verticalAlignment=Alignment.CenterVertically,horizontalArrangement=Arrangement.spacedBy(5.dp)){Text(categoryIcon(c),fontSize=13.sp);Text(c,fontSize=12.sp,fontWeight=if(selected==c)FontWeight.Bold else FontWeight.Medium)}},
                shape=RoundedCornerShape(13.dp),
                border=FilterChipDefaults.filterChipBorder(enabled=true,selected=selected==c,borderColor=BorderGold,selectedBorderColor=GoldPrimary),
                colors=FilterChipDefaults.filterChipColors(selectedContainerColor=Mint,selectedLabelColor=GoldPrimary,containerColor=SurfaceBlack,labelColor=Ink)
            )
        }
    }
}

@Composable
private fun CategoryDetailEditor(category:String,values:Map<String,String>,onChange:(Map<String,String>)->Unit){
    val fields=categoryDetailSpecs(category)
    if(fields.isEmpty())return
    Column(verticalArrangement=Arrangement.spacedBy(8.dp)){
        Text("مشخصات تکمیلی",fontSize=14.sp,fontWeight=FontWeight.Bold,style=androidx.compose.ui.text.TextStyle(brush=GoldMetal))
        fields.forEach { field ->
            if(field.kind=="select") {
                var expanded by remember(category,field.label){mutableStateOf(false)}
                Box(Modifier.fillMaxWidth()) {
                    OutlinedButton(onClick={expanded=true},modifier=Modifier.fillMaxWidth(),shape=RoundedCornerShape(12.dp),colors=ButtonDefaults.outlinedButtonColors(contentColor=Ink)) {
                        Text(field.label+": "+(values[field.label]?.ifBlank{"انتخاب نشده"} ?: "انتخاب نشده"),modifier=Modifier.weight(1f),textAlign=androidx.compose.ui.text.style.TextAlign.Start)
                    }
                    DropdownMenu(expanded=expanded,onDismissRequest={expanded=false}) {
                        field.options.forEach { option -> DropdownMenuItem(text={Text(option)},onClick={onChange(values+(field.label to option));expanded=false}) }
                    }
                }
            } else {
                OutlinedTextField(value=values[field.label] ?: "",onValueChange={onChange(values+(field.label to it.take(80)))},modifier=Modifier.fillMaxWidth(),label={Text(field.label)},singleLine=true,keyboardOptions=if(field.kind=="number")KeyboardOptions(keyboardType=KeyboardType.Number) else KeyboardOptions.Default)
            }
        }
    }
}

@Composable
private fun FavoriteHeart(favorite:Boolean,onClick:()->Unit,modifier:Modifier=Modifier){
    var pulse by remember { mutableStateOf(0) }
    val selectedScale by animateFloatAsState(targetValue=if(favorite)1.14f else 1f,animationSpec=spring(dampingRatio=.42f,stiffness=420f),label="favoriteSelectedScale")
    val burst by animateFloatAsState(targetValue=if(pulse>0)1f else 0f,animationSpec=tween(durationMillis=150),label="favoriteBurst")
    LaunchedEffect(pulse) {
        if(pulse>0) {
            delay(420)
            pulse=0
        }
    }
    Box(modifier=modifier,contentAlignment=Alignment.Center) {
        if(burst>.01f) {
            Text("✦",modifier=Modifier.align(Alignment.TopEnd).offset(x=(-2).dp,y=1.dp).graphicsLayer {
                alpha=burst
                scaleX=.55f+burst*.7f
                scaleY=.55f+burst*.7f
                rotationZ=burst*28f
            },fontSize=13.sp,color=GoldLight)
            Text("✧",modifier=Modifier.align(Alignment.BottomStart).offset(x=3.dp,y=(-1).dp).graphicsLayer {
                alpha=burst*.9f
                scaleX=.5f+burst*.65f
                scaleY=.5f+burst*.65f
                rotationZ=-burst*24f
            },fontSize=11.sp,color=GoldPrimary)
        }
        IconButton(onClick={pulse++;onClick()},modifier=Modifier.fillMaxSize()) {
            Canvas(Modifier.size(20.dp).scale(selectedScale*(1f+burst*.34f)).rotate(burst*12f)) {
                val heart=androidx.compose.ui.graphics.Path().apply {
                    moveTo(size.width*.5f,size.height*.9f)
                    cubicTo(size.width*.38f,size.height*.78f,size.width*.06f,size.height*.52f,size.width*.06f,size.height*.30f)
                    cubicTo(size.width*.06f,size.height*.10f,size.width*.32f,size.height*.02f,size.width*.5f,size.height*.22f)
                    cubicTo(size.width*.68f,size.height*.02f,size.width*.94f,size.height*.10f,size.width*.94f,size.height*.30f)
                    cubicTo(size.width*.94f,size.height*.52f,size.width*.62f,size.height*.78f,size.width*.5f,size.height*.9f)
                    close()
                }
                if(favorite) drawPath(heart,GoldMetal) else drawPath(heart,Color(0xFFBBC5C0))
                if(favorite) drawPath(heart,Color(0xFFFFE9A0).copy(alpha=.85f),style=androidx.compose.ui.graphics.drawscope.Stroke(width=size.minDimension*.045f))
            }
        }
    }
}

@Composable
private fun AdCard(ad:Ad,favorite:Boolean,onOpen:()->Unit,onFavorite:()->Unit){
    val context=LocalContext.current
    var resolvedImageUrl by remember(ad.id,ad.imageUrl) { mutableStateOf(ad.imageUrl) }
    LaunchedEffect(ad.id,ad.status,ad.imageUrl,ad.imagePaths) {
        if(resolvedImageUrl.isBlank() && ad.status=="approved" && ad.imagePaths.isNotEmpty()) {
            val loaded=withContext(Dispatchers.IO) {
                runCatching { resolveAdImages(context,listOf(ad)).firstOrNull()?.imageUrl.orEmpty() }.getOrDefault("")
            }
            if(loaded.isNotBlank()) resolvedImageUrl=loaded
        }
    }
    Card(
        Modifier.fillMaxWidth().padding(horizontal=16.dp).clickable{onOpen()},
        shape=RoundedCornerShape(21.dp),
        colors=CardDefaults.cardColors(containerColor=SurfaceBlack),
        border=BorderStroke(1.dp,BorderGold.copy(alpha=.32f)),
        elevation=CardDefaults.cardElevation(defaultElevation=4.dp)
    ){
        Row(Modifier.padding(11.dp),horizontalArrangement=Arrangement.spacedBy(12.dp),verticalAlignment=Alignment.CenterVertically){
            Box(Modifier.size(width=116.dp,height=122.dp).clip(RoundedCornerShape(16.dp)).background(Mint),contentAlignment=Alignment.Center){
                if(resolvedImageUrl.isNotBlank()){
                    AsyncImage(model=resolvedImageUrl,contentDescription=ad.title,modifier=Modifier.fillMaxSize(),contentScale=ContentScale.Crop)
                }else{
                    Text(categoryIcon(ad.category),fontSize=35.sp)
                }
                if(ad.status!="approved"){
                    Surface(Modifier.align(Alignment.BottomCenter).padding(5.dp),color=Color(0xFF302613),shape=RoundedCornerShape(7.dp)){
                        Text(when(ad.status){"pending"->"در انتظار تأیید";"rejected"->"رد شده";"sold"->"فروخته‌شده";else->ad.status},Modifier.padding(horizontal=6.dp,vertical=3.dp),fontSize=8.sp,style=androidx.compose.ui.text.TextStyle(brush=GoldMetal))
                    }
                }
            }
            Column(Modifier.weight(1f),verticalArrangement=Arrangement.spacedBy(6.dp)){
                Row(verticalAlignment=Alignment.CenterVertically){
                    Surface(color=Mint,shape=RoundedCornerShape(7.dp)){Text(ad.category,Modifier.padding(horizontal=7.dp,vertical=4.dp),fontSize=9.sp,style=androidx.compose.ui.text.TextStyle(brush=GoldMetal),fontWeight=FontWeight.Bold)}
                    Spacer(Modifier.weight(1f))
                    FavoriteHeart(favorite=favorite,onClick=onFavorite,modifier=Modifier.size(34.dp))
                }
                Text(ad.title,fontSize=14.sp,fontWeight=FontWeight.Bold,color=Dark,maxLines=2,overflow=TextOverflow.Ellipsis,lineHeight=20.sp)
                Row(verticalAlignment=Alignment.CenterVertically){
                    Text("⌖",fontSize=14.sp,color=Color(0xFF8E8778))
                    Text(ad.area.ifBlank{"مرودشت"},fontSize=10.sp,color=Color(0xFFAAA28F),maxLines=1)
                }
                Spacer(Modifier.height(1.dp))
                Text(displayAdPrice(ad.price,ad.category,ad.detailsJson),fontSize=13.sp,style=androidx.compose.ui.text.TextStyle(brush=GoldMetal),fontWeight=FontWeight.ExtraBold)
            }
        }
    }
}

@Composable
@OptIn(ExperimentalLayoutApi::class)
private fun DetailPage(ad:Ad,favorite:Boolean,relatedAds:List<Ad>,sellerAds:List<Ad>,sellerAdsTotalCount:Int,sellerAdsLoading:Boolean,onBack:()->Unit,onFavorite:()->Unit,onChat:()->Unit,onSuggestedQuestion:(String)->Unit,onReport:()->Unit,onOpenRelatedAd:(Ad)->Unit){
    val ctx=LocalContext.current
    Column(Modifier.fillMaxSize().background(Pale)){
        val galleryState=rememberPagerState(pageCount={ad.imageUrls.size})
        Box(Modifier.fillMaxWidth().height(280.dp).background(Brush.linearGradient(listOf(Color(0xFF080808),Color(0xFF33250F))))){
            if(ad.imageUrls.isNotEmpty()) {
                HorizontalPager(state=galleryState,modifier=Modifier.fillMaxSize()) { page ->
                    AsyncImage(model=ad.imageUrls[page],contentDescription=ad.title+" - تصویر "+(page+1),modifier=Modifier.fillMaxSize(),contentScale=ContentScale.Crop)
                }
            } else Box(Modifier.fillMaxSize(),contentAlignment=Alignment.Center){Text(categoryIcon(ad.category),fontSize=76.sp)}
            Box(Modifier.fillMaxSize().background(Brush.verticalGradient(listOf(Color.Black.copy(alpha=.25f),Color.Transparent,Color.Black.copy(alpha=.30f)))))
            IconButton(onClick=onBack,modifier=Modifier.align(Alignment.TopStart).padding(10.dp).background(Color.Black.copy(alpha=.28f),CircleShape)){Icon(Icons.Default.ArrowBack,"بازگشت",tint=Color.White)}
            IconButton(
                onClick={
                    val shareUrl="https://marv7280728-lang.github.io/niazmandi-marvdasht/?ad="+Uri.encode(ad.id)
                    val shareText=buildString {
                        append(ad.title)
                        append("\nقیمت: ")
                        append(displayAdPrice(ad.price,ad.category,ad.detailsJson))
                        append("\nمحدوده: ")
                        append(ad.area.ifBlank{"مرودشت"})
                        if(ad.description.isNotBlank()) append("\n"+ad.description.take(350))
                        append("\n\\nمشاهده آگهی و جزئیات: ")
                        append(shareUrl)
                    }
                    val intent=Intent(Intent.ACTION_SEND).apply { type="text/plain";putExtra(Intent.EXTRA_TEXT,shareText) }
                    ctx.startActivity(Intent.createChooser(intent,"اشتراک‌گذاری آگهی"))
                },
                modifier=Modifier.align(Alignment.TopEnd).padding(10.dp).background(Color.Black.copy(alpha=.28f),CircleShape)
            ){Icon(Icons.Default.Share,"اشتراک‌گذاری آگهی",tint=Color.White)}
            Surface(Modifier.align(Alignment.BottomEnd).padding(16.dp),color=SurfaceRaised,shape=RoundedCornerShape(10.dp)){Text(ad.category,Modifier.padding(horizontal=11.dp,vertical=7.dp),fontSize=11.sp,style=androidx.compose.ui.text.TextStyle(brush=GoldMetal),fontWeight=FontWeight.Bold)}
            if(ad.imageUrls.size>1) Row(Modifier.align(Alignment.BottomCenter).padding(bottom=15.dp).background(Color.Black.copy(alpha=.28f),RoundedCornerShape(20.dp)).padding(horizontal=9.dp,vertical=6.dp),horizontalArrangement=Arrangement.spacedBy(5.dp),verticalAlignment=Alignment.CenterVertically) {
                ad.imageUrls.indices.forEach { page ->
                    Box(Modifier.size(if(galleryState.currentPage==page)16.dp else 6.dp,6.dp).clip(CircleShape).background(if(galleryState.currentPage==page)Color.White else GoldLight.copy(alpha=.55f)))
                }
            }
        }
        LazyColumn(Modifier.weight(1f),contentPadding=PaddingValues(start=18.dp,end=18.dp,top=18.dp,bottom=20.dp),verticalArrangement=Arrangement.spacedBy(13.dp)){
            item{
                Text(ad.title,fontSize=23.sp,fontWeight=FontWeight.ExtraBold,color=Dark,lineHeight=31.sp)
                Spacer(Modifier.height(8.dp))
                Row(verticalAlignment=Alignment.CenterVertically){Text("⌖",fontSize=17.sp,style=androidx.compose.ui.text.TextStyle(brush=GoldMetal));Text(ad.area.ifBlank{"مرودشت"},fontSize=12.sp,color=Color(0xFFAAA28F));Spacer(Modifier.weight(1f));Text("آگهی محلی",fontSize=10.sp,style=androidx.compose.ui.text.TextStyle(brush=GoldMetal),fontWeight=FontWeight.Bold)}
            }
            item{
                Surface(color=SurfaceRaised,shape=RoundedCornerShape(18.dp),border=BorderStroke(1.dp,BorderGold)){
                    Row(Modifier.fillMaxWidth().padding(16.dp),verticalAlignment=Alignment.CenterVertically){
                        Column(Modifier.weight(1f)){Text(if(ad.category=="استخدام")"حقوق و دستمزد" else "قیمت پیشنهادی",fontSize=11.sp,color=Color(0xFFAAA28F));Text(displayAdPrice(ad.price,ad.category,ad.detailsJson),fontSize=20.sp,style=androidx.compose.ui.text.TextStyle(brush=GoldMetal),fontWeight=FontWeight.Black)}
                        OutlinedButton(onClick=onFavorite,shape=RoundedCornerShape(12.dp),colors=ButtonDefaults.outlinedButtonColors(contentColor=GoldPrimary),border=BorderStroke(1.dp,BorderGold)){FavoriteHeart(favorite=favorite,onClick=onFavorite,modifier=Modifier.size(28.dp));Text(if(favorite)"ذخیره شد" else "ذخیره",style=androidx.compose.ui.text.TextStyle(brush=GoldMetal))}
                    }
                }
            }
            item{
                Surface(color=SurfaceRaised,shape=RoundedCornerShape(18.dp),border=BorderStroke(1.dp,BorderGold)){
                    Column(Modifier.fillMaxWidth().padding(16.dp),verticalArrangement=Arrangement.spacedBy(9.dp)){
                        Text("درباره این آگهی",fontSize=15.sp,fontWeight=FontWeight.ExtraBold,color=Dark)
                        Text(ad.description.ifBlank{"آگهی‌دهنده توضیحی اضافه نکرده است."},fontSize=13.sp,color=Ink,lineHeight=24.sp)
                        if(ad.details.isNotBlank())Text(ad.details,fontSize=12.sp,color=Color(0xFFAAA28F),lineHeight=22.sp)
                        Column(verticalArrangement=Arrangement.spacedBy(7.dp)) {
                            Text("سؤال‌های پیشنهادی برای این آگهی",fontSize=11.sp,fontWeight=FontWeight.Bold,color=GoldPrimary)
                            FlowRow(horizontalArrangement=Arrangement.spacedBy(6.dp),verticalArrangement=Arrangement.spacedBy(5.dp)) {
                                suggestedQuestionsForCategory(ad.category).forEach { question ->
                                    AssistChip(
                                        onClick={onSuggestedQuestion(question)},
                                        label={Text(question,fontSize=10.sp,maxLines=2,overflow=TextOverflow.Ellipsis)},
                                        colors=AssistChipDefaults.assistChipColors(containerColor=Color(0xFF211B10),labelColor=GoldLight),
                                        border=BorderStroke(1.dp,BorderGold)
                                    )
                                }
                            }
                        }
                        if(ad.seller.isNotBlank())Text("آگهی‌دهنده: "+ad.seller,fontSize=11.sp,color=Color(0xFFAAA28F))
                        if(!ad.contactConsent)Text("شماره تماس عمومی نشده است؛ برای ارتباط از پیام استفاده کنید.",fontSize=10.sp,color=Color(0xFFAAA28F),lineHeight=16.sp)
                    }
                }
            }
            item{Surface(color=Color(0xFF211B10),shape=RoundedCornerShape(14.dp)){Text("برای امنیت خود، پیش از پرداخت یا بیعانه کالا و مدارک را حضوری بررسی کن. رمز یک‌بارمصرف و اطلاعات بانکی را در اختیار دیگران نگذار.",Modifier.padding(13.dp),fontSize=11.sp,style=androidx.compose.ui.text.TextStyle(brush=GoldMetal),lineHeight=19.sp)}}
            if(sellerAds.isNotEmpty() || sellerAdsLoading) item {
                Column(verticalArrangement=Arrangement.spacedBy(9.dp)) {
                    Row(verticalAlignment=Alignment.CenterVertically) {
                        Text("آگهی‌های دیگر این آگهی‌دهنده",fontSize=15.sp,fontWeight=FontWeight.ExtraBold,color=Dark)
                        Spacer(Modifier.weight(1f))
                        Text("${sellerAdsTotalCount} آگهی منتشرشده",fontSize=10.sp,color=Color(0xFFAAA28F))
                    }
                    if(sellerAdsLoading && sellerAds.isEmpty()) Text("در حال بررسی آگهی‌های منتشرشده این آگهی‌دهنده…",fontSize=11.sp,color=Ink)
                    LazyRow(horizontalArrangement=Arrangement.spacedBy(10.dp)) {
                        items(sellerAds,key={it.id}) { sellerAd ->
                            Surface(
                                Modifier.width(190.dp).clickable { onOpenRelatedAd(sellerAd) },
                                color=SurfaceRaised,shape=RoundedCornerShape(15.dp),border=BorderStroke(1.dp,BorderGold)
                            ) {
                                Column(verticalArrangement=Arrangement.spacedBy(6.dp)) {
                                    if(sellerAd.imageUrl.isNotBlank()) {
                                        AsyncImage(model=sellerAd.imageUrl,contentDescription=sellerAd.title,modifier=Modifier.fillMaxWidth().height(94.dp),contentScale=ContentScale.Crop)
                                    } else {
                                        Box(Modifier.fillMaxWidth().height(64.dp).background(Color(0xFF211B10)),contentAlignment=Alignment.Center) {
                                            Text(categoryIcon(sellerAd.category),fontSize=28.sp)
                                        }
                                    }
                                    Column(Modifier.padding(horizontal=10.dp,vertical=5.dp),verticalArrangement=Arrangement.spacedBy(4.dp)) {
                                        Text(sellerAd.title,fontSize=12.sp,fontWeight=FontWeight.Bold,color=Dark,maxLines=2,overflow=TextOverflow.Ellipsis)
                                        Text(sellerAd.area.ifBlank{"مرودشت"},fontSize=10.sp,color=Color(0xFFAAA28F))
                                        Text(displayAdPrice(sellerAd.price,sellerAd.category,sellerAd.detailsJson),fontSize=11.sp,fontWeight=FontWeight.Bold,style=androidx.compose.ui.text.TextStyle(brush=GoldMetal))
                                        Text(adIntentLabel(sellerAd.category,sellerAd.title,sellerAd.description,sellerAd.detailsJson),fontSize=9.sp,color=GoldPrimary)
                                    }
                                }
                            }
                        }
                    }
                }
            }
            if(relatedAds.isNotEmpty()) item {
                Column(verticalArrangement=Arrangement.spacedBy(9.dp)) {
                    Text("آگهی‌های مشابه در همین دسته",fontSize=15.sp,fontWeight=FontWeight.ExtraBold,color=Dark)
                    LazyRow(horizontalArrangement=Arrangement.spacedBy(10.dp)) {
                        items(relatedAds,key={it.id}) { related ->
                            Surface(
                                Modifier.width(190.dp).clickable { onOpenRelatedAd(related) },
                                color=SurfaceRaised,shape=RoundedCornerShape(15.dp),border=BorderStroke(1.dp,BorderGold)
                            ) {
                                Column(Modifier.padding(11.dp),verticalArrangement=Arrangement.spacedBy(5.dp)) {
                                    Text(related.title,fontSize=12.sp,fontWeight=FontWeight.Bold,color=Dark,maxLines=2,overflow=TextOverflow.Ellipsis)
                                    Text(related.area.ifBlank{"مرودشت"},fontSize=10.sp,color=Color(0xFFAAA28F))
                                    Text(displayAdPrice(related.price,related.category,related.detailsJson),fontSize=11.sp,fontWeight=FontWeight.Bold,style=androidx.compose.ui.text.TextStyle(brush=GoldMetal))
                                }
                            }
                        }
                    }
                }
            }
        }
        Surface(color=SurfaceBlack,shadowElevation=12.dp){
            Row(Modifier.fillMaxWidth().padding(horizontal=14.dp,vertical=11.dp),horizontalArrangement=Arrangement.spacedBy(8.dp)){
                if(canDisplayPublicPhone(ad.phone,ad.contactConsent)) Button(onClick={ctx.startActivity(Intent(Intent.ACTION_DIAL,Uri.parse("tel:"+ad.phone)))},modifier=Modifier.weight(1.2f).background(GoldMetal,RoundedCornerShape(13.dp)),shape=RoundedCornerShape(13.dp),colors=ButtonDefaults.buttonColors(containerColor=Color.Transparent,contentColor=Color(0xFF080808))){Text("تماس با آگهی‌دهنده",fontWeight=FontWeight.Bold)}
                if(ad.ownerId.isNotBlank()) OutlinedButton(onClick=onChat,modifier=Modifier.weight(1f),shape=RoundedCornerShape(13.dp)){Text("پیام")}
                OutlinedButton(onClick=onReport,shape=RoundedCornerShape(13.dp)){Text("گزارش")}
            }
        }
    }
}
@Composable
private fun FormSection(title:String,subtitle:String,content:@Composable ColumnScope.()->Unit){
    Surface(
        Modifier.fillMaxWidth(),
        shape=RoundedCornerShape(19.dp),
        color=SurfaceBlack,
        border=BorderStroke(1.dp,BorderGold),
        shadowElevation=2.dp
    ) {
        Column(
            Modifier.fillMaxWidth().padding(14.dp).animateContentSize(),
            verticalArrangement=Arrangement.spacedBy(10.dp)
        ) {
            Column(verticalArrangement=Arrangement.spacedBy(3.dp)){
                Text(title,fontSize=14.sp,fontWeight=FontWeight.ExtraBold,color=Dark)
                Text(subtitle,fontSize=10.sp,color=Ink,lineHeight=16.sp)
            }
            content()
        }
    }
}

@Composable
private fun PremiumNavItem(label:String,icon:androidx.compose.ui.graphics.vector.ImageVector,selected:Boolean,modifier:Modifier=Modifier,onClick:()->Unit){
    val iconScale by animateFloatAsState(
        targetValue=if(selected)1.06f else 1f,
        animationSpec=spring(dampingRatio=.7f,stiffness=560f),
        label="navIconScale"
    )
    Column(
        modifier.fillMaxHeight().clickable(onClick=onClick).padding(vertical=3.dp),
        horizontalAlignment=Alignment.CenterHorizontally,
        verticalArrangement=Arrangement.Center
    ) {
        Box(
            Modifier
                .size(if(selected)39.dp else 35.dp)
                .graphicsLayer { scaleX=iconScale; scaleY=iconScale }
                .shadow(if(selected)5.dp else 1.dp,CircleShape)
                .background(brush=if(selected)GoldMetal else androidx.compose.ui.graphics.SolidColor(SurfaceRaised),shape=CircleShape)
                .border(1.dp,if(selected)GoldLight.copy(alpha=.88f) else BorderGold.copy(alpha=.72f),CircleShape),
            contentAlignment=Alignment.Center
        ) {
            Icon(icon,contentDescription=label,tint=if(selected)Color(0xFF080808) else GoldLight.copy(alpha=.9f),modifier=Modifier.size(if(selected)21.dp else 19.dp))
        }
        Spacer(Modifier.height(3.dp))
        Text(
            label,fontSize=9.sp,fontWeight=if(selected)FontWeight.ExtraBold else FontWeight.Medium,
            color=if(selected)GoldLight else Ink.copy(alpha=.82f)
        )
    }
}

@Composable
private fun PremiumLoadingState(label:String,modifier:Modifier=Modifier){
    Column(
        modifier.fillMaxWidth().padding(24.dp),
        horizontalAlignment=Alignment.CenterHorizontally,
        verticalArrangement=Arrangement.Center
    ) {
        Box(Modifier.size(58.dp).border(1.5.dp,GoldMetal,CircleShape).padding(10.dp),contentAlignment=Alignment.Center) {
            CircularProgressIndicator(Modifier.size(28.dp),color=GoldPrimary,trackColor=SurfaceRaised,strokeWidth=2.5.dp)
        }
        Spacer(Modifier.height(13.dp))
        Text(label,fontSize=12.sp,fontWeight=FontWeight.SemiBold,color=Ink)
        Spacer(Modifier.height(6.dp))
        Text("لطفاً چند لحظه صبر کن",fontSize=10.sp,color=Ink.copy(alpha=.62f))
    }
}

@Composable
private fun ListingSkeletons(){
    val transition=rememberInfiniteTransition(label="listingSkeleton")
    val shimmer by transition.animateFloat(
        initialValue=.28f,
        targetValue=.68f,
        animationSpec=infiniteRepeatable(animation=tween(850),repeatMode=RepeatMode.Reverse),
        label="listingSkeletonAlpha"
    )
    Column(Modifier.fillMaxWidth().padding(horizontal=16.dp),verticalArrangement=Arrangement.spacedBy(11.dp)){
        repeat(3){
            Surface(Modifier.fillMaxWidth(),shape=RoundedCornerShape(20.dp),color=SurfaceBlack,border=BorderStroke(1.dp,SurfaceRaised)){
                Row(Modifier.padding(11.dp),horizontalArrangement=Arrangement.spacedBy(12.dp),verticalAlignment=Alignment.CenterVertically){
                    Box(Modifier.size(108.dp,116.dp).clip(RoundedCornerShape(15.dp)).background(SurfaceRaised.copy(alpha=shimmer)))
                    Column(Modifier.weight(1f),verticalArrangement=Arrangement.spacedBy(10.dp)){
                        Box(Modifier.fillMaxWidth(.42f).height(13.dp).clip(RoundedCornerShape(8.dp)).background(Mint.copy(alpha=shimmer)))
                        Box(Modifier.fillMaxWidth(.88f).height(14.dp).clip(RoundedCornerShape(7.dp)).background(SurfaceRaised.copy(alpha=shimmer)))
                        Box(Modifier.fillMaxWidth(.62f).height(12.dp).clip(RoundedCornerShape(7.dp)).background(SurfaceRaised.copy(alpha=shimmer)))
                        Spacer(Modifier.height(4.dp))
                        Box(Modifier.fillMaxWidth(.52f).height(15.dp).clip(RoundedCornerShape(7.dp)).background(Mint.copy(alpha=shimmer)))
                    }
                }
            }
        }
    }
}

@Composable
private fun BlankState(text:String,action:String,onAction:()->Unit){
    Box(Modifier.fillMaxWidth().heightIn(min=250.dp).padding(horizontal=20.dp,vertical=28.dp),contentAlignment=Alignment.Center){
        Surface(Modifier.fillMaxWidth(),shape=RoundedCornerShape(23.dp),color=SurfaceBlack,border=BorderStroke(1.dp,BorderGold),shadowElevation=3.dp){
            Column(Modifier.fillMaxWidth().padding(horizontal=22.dp,vertical=25.dp),horizontalAlignment=Alignment.CenterHorizontally,verticalArrangement=Arrangement.spacedBy(11.dp)){
                Box(Modifier.size(58.dp).background(Mint,CircleShape),contentAlignment=Alignment.Center){
                    Icon(Icons.Default.Search,null,tint=GoldLight,modifier=Modifier.size(28.dp))
                }
                Text("اینجا هنوز نتیجه‌ای نیست",fontSize=15.sp,fontWeight=FontWeight.ExtraBold,color=Dark)
                Text(text,fontSize=12.sp,color=Ink,lineHeight=20.sp,textAlign=androidx.compose.ui.text.style.TextAlign.Center)
                Button(onClick=onAction,modifier=Modifier.fillMaxWidth(.78f).height(47.dp).background(GoldMetal,RoundedCornerShape(14.dp)),shape=RoundedCornerShape(14.dp),colors=ButtonDefaults.buttonColors(containerColor=Color.Transparent,contentColor=Color(0xFF080808))){
                    Text(action,fontWeight=FontWeight.Bold,fontSize=12.sp)
                }
            }
        }
    }
}
