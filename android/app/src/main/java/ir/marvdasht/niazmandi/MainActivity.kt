package ir.marvdasht.niazmandi

import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.net.Uri
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AccountCircle
import androidx.compose.material.icons.filled.AddCircle
import androidx.compose.material.icons.filled.ArrowBack
import androidx.compose.material.icons.filled.Favorite
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.Send
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.draw.clip
import androidx.compose.ui.layout.ContentScale
import coil.compose.AsyncImage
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
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.Executors

private const val API = "https://mtelrdfxpwokijvbijot.supabase.co"
private const val KEY = "sb_publishable_tA3ifS2Y60Fjtv7ELWaGLg_R_0hwvW4"
private val Green = Color(0xFF126B50)
private val Pale = Color(0xFFF3F7F4)
private val Dark = Color(0xFF17372C)
private val Cats = listOf("همه", "املاک", "خودرو و موتور", "استخدام", "خانه و زندگی", "موبایل و دیجیتال", "خدمات", "کشاورزی", "خرید و فروش", "سایر")

private data class Ad(val id:String, val title:String, val category:String, val price:String, val area:String, val description:String, val seller:String, val phone:String, val details:String, val status:String, val ownerId:String, val imageUrl:String)
private data class Session(val access:String, val refresh:String, val email:String, val userId:String)
private data class Conversation(val id:String,val adId:String,val title:String,val peer:String)
private data class ChatMessage(val id:String,val senderId:String,val body:String,val createdAt:String)

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.statusBarColor = android.graphics.Color.rgb(14,89,68)
        window.navigationBarColor = android.graphics.Color.rgb(14,89,68)
        setContent { Marketplace(this) }
    }
}

private fun api(context:Context, path:String, method:String="GET", body:String?=null, token:String?=null):String {
    fun request(bearer:String):Pair<Int,String> {
        val connection=URL(API+path).openConnection() as HttpURLConnection
        connection.requestMethod=method
        connection.connectTimeout=15000
        connection.readTimeout=20000
        connection.setRequestProperty("apikey",KEY)
        connection.setRequestProperty("Authorization","Bearer "+bearer)
        connection.setRequestProperty("Content-Type","application/json")
        if(body!=null){connection.doOutput=true;connection.outputStream.use{it.write(body.toByteArray(Charsets.UTF_8))}}
        val code=connection.responseCode
        val stream=if(code in 200..299)connection.inputStream else connection.errorStream
        val response=stream?.bufferedReader()?.use{it.readText()} ?: ""
        connection.disconnect()
        return code to response
    }
    val current=if(token==null)null else saved(context)
    var bearer=current?.access ?: token ?: KEY
    var (code,response)=request(bearer)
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
            context.getSharedPreferences("native_account",0).edit().putString("session",refreshed).apply()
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
        val firstPath=if(paths!=null && paths.length()>0) paths.optString(0) else ""
        val imageUrl=if(firstPath.isNotBlank()) API+"/storage/v1/object/public/ad-images/"+firstPath else ""
        Ad(o.optString("id"), o.optString("title","آگهی بدون عنوان"), o.optString("category","سایر"),
            o.optString("price","توافقی"), o.optString("area","مرودشت"), o.optString("description",""),
            o.optString("seller",""), o.optString("phone",""), details, o.optString("status","approved"),o.optString("owner_id",""),imageUrl)
    }
}

private fun saved(context:Context):Session? = try {
    val o = JSONObject(context.getSharedPreferences("native_account",0).getString("session","") ?: "")
    Session(o.getString("access_token"),o.optString("refresh_token"),o.optJSONObject("user")?.optString("email") ?: "",o.optJSONObject("user")?.optString("id") ?: "")
} catch (_:Exception) { null }

@Composable
private fun Marketplace(context:Context) {
    val pool = remember { Executors.newSingleThreadExecutor() }
    var ads by remember { mutableStateOf<List<Ad>>(emptyList()) }
    var myAds by remember { mutableStateOf<List<Ad>>(emptyList()) }
    var myAdsLoading by remember { mutableStateOf(false) }
    var myAdsError by remember { mutableStateOf("") }
    var conversations by remember { mutableStateOf<List<Conversation>>(emptyList()) }
    var messages by remember { mutableStateOf<List<ChatMessage>>(emptyList()) }
    var selectedConversation by remember { mutableStateOf<Conversation?>(null) }
    var chatBody by remember { mutableStateOf("") }
    var chatBusy by remember { mutableStateOf(false) }
    var chatError by remember { mutableStateOf("") }
    var reportTarget by remember { mutableStateOf<Ad?>(null) }
    var pendingChatAd by remember { mutableStateOf<Ad?>(null) }
    var reportReason by remember { mutableStateOf("اطلاعات نادرست") }
    var reportDescription by remember { mutableStateOf("") }
    var loading by remember { mutableStateOf(true) }
    var error by remember { mutableStateOf("") }
    var query by remember { mutableStateOf("") }
    var category by remember { mutableStateOf("همه") }
    var postCategory by remember { mutableStateOf("املاک") }
    var postOpenedAt by remember { mutableStateOf(System.currentTimeMillis()) }
    var tab by remember { mutableStateOf("خانه") }
    var detail by remember { mutableStateOf<Ad?>(null) }
    var session by remember { mutableStateOf(saved(context)) }
    var favorites by remember { mutableStateOf(context.getSharedPreferences("native_favorites",0).getStringSet("ids", emptySet())?.toSet() ?: emptySet()) }
    fun toggleFavorite(id:String) {
        val updated = if (favorites.contains(id)) favorites - id else favorites + id
        favorites = updated
        context.getSharedPreferences("native_favorites",0).edit().putStringSet("ids", updated).apply()
    }
    var email by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    var authMode by remember { mutableStateOf("ورود") }
    var busy by remember { mutableStateOf(false) }
    var message by remember { mutableStateOf("") }
    var title by remember { mutableStateOf("") }
    var price by remember { mutableStateOf("") }
    var area by remember { mutableStateOf("مرودشت") }
    var seller by remember { mutableStateOf("") }
    var phone by remember { mutableStateOf("") }
    var description by remember { mutableStateOf("") }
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
    val photoPicker=rememberLauncherForActivityResult(ActivityResultContracts.OpenMultipleDocuments()) { uris ->
        if(uris.isNotEmpty()){
            val merged=(photoUris+uris).distinct().take(5)
            uris.forEach{uri->try{context.contentResolver.takePersistableUriPermission(uri,Intent.FLAG_GRANT_READ_URI_PERMISSION)}catch(_:Exception){}}
            photoUris=merged
            context.getSharedPreferences("native_pending_ad",0).edit().putString("photo_uris",JSONArray(merged.map{it.toString()}).toString()).apply()
        }
    }

    fun load() {
        loading = true; error = ""
        pool.execute {
            try {
                val result = readAds(api(context,"/rest/v1/ads?select=*&status=eq.approved&order=created_at.desc,id.desc&limit=200"))
                (context as ComponentActivity).runOnUiThread { ads = result; loading = false }
            } catch (e:Exception) {
                (context as ComponentActivity).runOnUiThread { error = e.message ?: "خطای ارتباط"; loading = false }
            }
        }
    }
    LaunchedEffect(Unit) { load() }
    fun loadConversations() {
        val current=session
        if(current==null){tab="حساب";return}
        chatBusy=true;chatError=""
        pool.execute {
            try {
                val raw=api(context,"/rest/v1/ad_conversations?select=id,ad_id,buyer_id,seller_id,ads(title)&or=(buyer_id.eq."+Uri.encode(current.userId)+",seller_id.eq."+Uri.encode(current.userId)+")&order=last_message_at.desc&limit=50",token=current.access)
                val arr=JSONArray(raw)
                val result=(0 until arr.length()).map{i->
                    val o=arr.getJSONObject(i);val ad=o.optJSONObject("ads")
                    val buyer=o.optString("buyer_id");val peer=if(buyer==current.userId)"فروشنده" else "خریدار"
                    Conversation(o.optString("id"),o.optString("ad_id"),ad?.optString("title") ?: "گفت‌وگو درباره آگهی",peer)
                }
                (context as ComponentActivity).runOnUiThread{conversations=result;chatBusy=false}
            }catch(e:Exception){(context as ComponentActivity).runOnUiThread{chatError=e.message ?: "دریافت گفتگوها ناموفق بود";chatBusy=false}}
        }
    }
    fun loadMessages(conversation:Conversation) {
        selectedConversation=conversation;chatBusy=true;chatError="";messages=emptyList();tab="گفتگو"
        pool.execute {
            try {
                val raw=api(context,"/rest/v1/ad_messages?select=id,sender_id,body,created_at,read_at&conversation_id=eq."+Uri.encode(conversation.id)+"&order=created_at.asc&limit=200",token=session?.access)
                val arr=JSONArray(raw)
                val result=(0 until arr.length()).map{i->val o=arr.getJSONObject(i);ChatMessage(o.optString("id"),o.optString("sender_id"),o.optString("body"),o.optString("created_at"))}
                try{api(context,"/rest/v1/rpc/mark_ad_messages_read","POST",JSONObject().put("p_conversation_id",conversation.id).toString(),session?.access)}catch(_:Exception){}
                (context as ComponentActivity).runOnUiThread{messages=result;chatBusy=false}
            }catch(e:Exception){(context as ComponentActivity).runOnUiThread{chatError=e.message ?: "دریافت پیام‌ها ناموفق بود";chatBusy=false}}
        }
    }
    fun startConversation(ad:Ad) {
        val current=session
        if(current==null){pendingChatAd=ad;detail=null;tab="حساب";message="برای ارسال پیام ابتدا وارد حساب شوید.";return}
        if(ad.ownerId.isBlank() || ad.ownerId==current.userId){message="امکان شروع گفت‌وگو با آگهی خودتان وجود ندارد.";return}
        chatBusy=true
        pool.execute {
            try {
                val raw=api(context,"/rest/v1/rpc/open_ad_conversation","POST",JSONObject().put("p_ad_id",ad.id).toString(),current.access)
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
                api(context,"/rest/v1/rpc/send_ad_message","POST",JSONObject().put("p_conversation_id",conversation.id).put("p_body",body.take(2000)).toString(),current.access)
                val raw=api(context,"/rest/v1/ad_messages?select=id,sender_id,body,created_at,read_at&conversation_id=eq."+Uri.encode(conversation.id)+"&order=created_at.asc&limit=200",token=current.access)
                val arr=JSONArray(raw);val result=(0 until arr.length()).map{i->val o=arr.getJSONObject(i);ChatMessage(o.optString("id"),o.optString("sender_id"),o.optString("body"),o.optString("created_at"))}
                (context as ComponentActivity).runOnUiThread{messages=result;chatBody="";chatBusy=false}
            }catch(e:Exception){(context as ComponentActivity).runOnUiThread{chatError=e.message ?: "ارسال پیام ناموفق بود";chatBusy=false}}
        }
    }
    fun loadMyAds() {
        val current = session
        if(current == null || current.userId.isBlank()) { myAdsError="برای مشاهده آگهی‌های خود وارد حساب شوید."; return }
        myAdsLoading=true; myAdsError=""
        pool.execute {
            try {
                val result=readAds(api(context,"/rest/v1/ads?select=*&owner_id=eq."+Uri.encode(current.userId)+"&order=created_at.desc&limit=100",token=current.access))
                (context as ComponentActivity).runOnUiThread { myAds=result; myAdsLoading=false }
            } catch(e:Exception) {
                (context as ComponentActivity).runOnUiThread { myAdsError=e.message ?: "دریافت آگهی‌ها ناموفق بود"; myAdsLoading=false }
            }
        }
    }
    val sourceAds = if(tab=="آگهی‌های من") myAds else ads
    val visible = sourceAds.filter { a ->
        (category == "همه" || a.category == category) &&
        (query.isBlank() || (a.title + " " + a.description + " " + a.area + " " + a.details).contains(query.trim(),true)) &&
        (tab != "علاقه‌مندی" || favorites.contains(a.id))
    }

    MaterialTheme(colorScheme = lightColorScheme(primary=Green, background=Pale, surface=Color.White, onSurface=Dark)) {
        CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Rtl) {
        Surface(Modifier.fillMaxSize(), color=Pale) {
            when {
                detail != null -> DetailPage(detail!!, { detail=null }, {
                    toggleFavorite(detail!!.id)
                }, { startConversation(detail!!) }, {
                    reportTarget=detail;detail=null;if(session==null){tab="حساب";message="برای ثبت گزارش محرمانه ابتدا وارد حساب شوید."}else{reportReason="اطلاعات نادرست";reportDescription="";tab="گزارش"}
                })
                tab == "حساب" && session == null -> Column(Modifier.fillMaxSize().padding(24.dp), verticalArrangement=Arrangement.Center) {
                    Text("حساب کاربری", fontSize=25.sp, fontWeight=FontWeight.ExtraBold, color=Green)
                    Text("برای ثبت آگهی وارد حساب شوید.", color=Color.Gray)
                    Spacer(Modifier.height(16.dp))
                    OutlinedTextField(email,{email=it},Modifier.fillMaxWidth(),label={Text("ایمیل")},singleLine=true,keyboardOptions=KeyboardOptions(keyboardType=KeyboardType.Email))
                    Spacer(Modifier.height(8.dp))
                    OutlinedTextField(password,{password=it},Modifier.fillMaxWidth(),label={Text("گذرواژه")},singleLine=true,visualTransformation=PasswordVisualTransformation())
                    if(message.isNotBlank()) Text(message,color=MaterialTheme.colorScheme.error)
                    Button(onClick={
                        if(email.isBlank() || password.length<8){message="ایمیل و گذرواژه معتبر را وارد کنید.";return@Button}
                        busy=true;message=""
                        pool.execute {
                            try {
                                val path=if(authMode=="ثبت‌نام") "/auth/v1/signup" else "/auth/v1/token?grant_type=password"
                                val raw=api(context,"/auth/v1/"+path.removePrefix("/auth/v1/"),"POST",JSONObject().put("email",email.trim()).put("password",password).toString())
                                val o=JSONObject(raw)
                                if(o.has("access_token")){
                                    context.getSharedPreferences("native_account",0).edit().putString("session",raw).apply()
                                    val s=Session(o.getString("access_token"),o.optString("refresh_token"),email.trim(),o.optJSONObject("user")?.optString("id") ?: "")
                                    (context as ComponentActivity).runOnUiThread{session=s;busy=false;message="";if(pendingChatAd!=null){val target=pendingChatAd!!;pendingChatAd=null;startConversation(target)}else if(reportTarget!=null){detail=null;tab="گزارش"}}
                                } else (context as ComponentActivity).runOnUiThread{busy=false;message="ثبت‌نام انجام شد؛ ایمیل را تأیید کنید و سپس وارد شوید."}
                            } catch(e:Exception){(context as ComponentActivity).runOnUiThread{busy=false;message=e.message ?: "ورود ناموفق بود"}}
                        }
                    },Modifier.fillMaxWidth(),enabled=!busy){Text(if(busy)"در حال انجام…" else authMode)}
                    TextButton(onClick={authMode=if(authMode=="ورود")"ثبت‌نام" else "ورود"}){Text(if(authMode=="ورود")"ساخت حساب جدید" else "بازگشت به ورود")}
                }
                tab == "گزارش" && reportTarget != null -> Column(Modifier.fillMaxSize().background(Pale).padding(16.dp),verticalArrangement=Arrangement.spacedBy(10.dp)) {
                    Row(verticalAlignment=Alignment.CenterVertically){IconButton(onClick={tab="خانه";detail=reportTarget}){Icon(Icons.Default.ArrowBack,"بازگشت")};Text("گزارش آگهی",fontSize=22.sp,fontWeight=FontWeight.ExtraBold,color=Green)}
                    Text(reportTarget!!.title,fontWeight=FontWeight.Bold,color=Dark,maxLines=2)
                    Text("چه مشکلی مشاهده کردی؟",fontWeight=FontWeight.Bold,color=Dark)
                    listOf("اطلاعات نادرست","آگهی تکراری","کلاهبرداری یا مورد مشکوک","محتوای نامناسب","سایر").forEach{reason->
                        Row(Modifier.fillMaxWidth().clickable{reportReason=reason}.background(Color.White,RoundedCornerShape(12.dp)).padding(10.dp),verticalAlignment=Alignment.CenterVertically){
                            RadioButton(selected=reportReason==reason,onClick={reportReason=reason})
                            Text(reason,color=Dark,modifier=Modifier.padding(start=8.dp))
                        }
                    }
                    OutlinedTextField(reportDescription,{reportDescription=it.take(500)},Modifier.fillMaxWidth(),label={Text("توضیحات بیشتر (اختیاری)")},minLines=3,maxLines=5)
                    Text("گزارش شما محرمانه است و برای بررسی مدیر ارسال می‌شود.",fontSize=12.sp,color=Color.Gray)
                    Button(onClick={
                        val target=reportTarget;val current=session
                        if(target==null || current==null){tab="حساب";return@Button}
                        if(chatBusy)return@Button
                        chatBusy=true;chatError=""
                        pool.execute {
                            try{
                                api(context,"/rest/v1/rpc/submit_ad_report","POST",JSONObject().put("p_ad_id",target.id).put("p_reason",reportReason).put("p_description",reportDescription.trim()).toString(),current.access)
                                (context as ComponentActivity).runOnUiThread{chatBusy=false;reportTarget=null;reportDescription="";detail=null;tab="خانه";message="گزارش محرمانه ثبت شد و برای بررسی مدیر ارسال شد."}
                            }catch(e:Exception){(context as ComponentActivity).runOnUiThread{chatBusy=false;chatError=e.message ?: "ثبت گزارش ناموفق بود"}}
                        }
                    },Modifier.fillMaxWidth(),enabled=!chatBusy){Text(if(chatBusy)"در حال ارسال…" else "ارسال گزارش برای بررسی")}
                    if(chatError.isNotBlank())Text(chatError,color=MaterialTheme.colorScheme.error)
                }
                tab == "پیام‌ها" -> Column(Modifier.fillMaxSize().background(Pale)) {
                    Row(Modifier.fillMaxWidth().background(Color.White).padding(12.dp),verticalAlignment=Alignment.CenterVertically){IconButton(onClick={tab="حساب"}){Icon(Icons.Default.ArrowBack,"بازگشت")};Text("پیام‌های من",fontSize=20.sp,fontWeight=FontWeight.Bold,color=Green);Spacer(Modifier.weight(1f));IconButton(onClick={loadConversations()}){Icon(Icons.Default.Refresh,"بروزرسانی")}}
                    when{chatBusy->Box(Modifier.fillMaxSize(),contentAlignment=Alignment.Center){CircularProgressIndicator(color=Green)};chatError.isNotBlank()->BlankState(chatError,"تلاش دوباره"){loadConversations()};conversations.isEmpty()->BlankState("هنوز گفت‌وگویی ندارید.","بازگشت به آگهی‌ها"){tab="خانه"};else->LazyColumn(contentPadding=PaddingValues(12.dp),verticalArrangement=Arrangement.spacedBy(8.dp)){items(conversations,key={it.id}){conversation->Card(Modifier.fillMaxWidth().clickable{loadMessages(conversation)},colors=CardDefaults.cardColors(containerColor=Color.White)){Column(Modifier.padding(15.dp)){Text(conversation.title,fontWeight=FontWeight.Bold,color=Dark);Text("گفت‌وگو با "+conversation.peer,fontSize=12.sp,color=Color.Gray)}}}}}
                }
                tab == "گفتگو" && selectedConversation != null -> Column(Modifier.fillMaxSize().background(Pale)) {
                    Row(Modifier.fillMaxWidth().background(Color.White).padding(10.dp),verticalAlignment=Alignment.CenterVertically){IconButton(onClick={tab="پیام‌ها";loadConversations()}){Icon(Icons.Default.ArrowBack,"بازگشت")};Column{Text(selectedConversation!!.peer,fontWeight=FontWeight.Bold,color=Green);Text(selectedConversation!!.title,fontSize=11.sp,color=Color.Gray,maxLines=1)};Spacer(Modifier.weight(1f));IconButton(onClick={loadMessages(selectedConversation!!)}){Icon(Icons.Default.Refresh,"بروزرسانی پیام‌ها")}}
                    if(chatBusy && messages.isEmpty()) Box(Modifier.weight(1f).fillMaxWidth(),contentAlignment=Alignment.Center){CircularProgressIndicator(color=Green)} else LazyColumn(Modifier.weight(1f).fillMaxWidth(),contentPadding=PaddingValues(12.dp),verticalArrangement=Arrangement.spacedBy(8.dp)){items(messages,key={it.id}){msg->Row(Modifier.fillMaxWidth(),horizontalArrangement=if(msg.senderId==session?.userId)Arrangement.End else Arrangement.Start){Surface(color=if(msg.senderId==session?.userId)Color(0xFFDDF2E6) else Color.White,shape=RoundedCornerShape(14.dp)){Text(msg.body,Modifier.widthIn(max=290.dp).padding(12.dp),color=Dark)}}}}
                    if(chatError.isNotBlank())Text(chatError,color=MaterialTheme.colorScheme.error,modifier=Modifier.padding(horizontal=12.dp))
                    Row(Modifier.fillMaxWidth().background(Color.White).padding(8.dp),verticalAlignment=Alignment.CenterVertically){OutlinedTextField(chatBody,{chatBody=it},Modifier.weight(1f),placeholder={Text("پیام خود را بنویسید…")},maxLines=4);IconButton(onClick={sendMessage()},enabled=!chatBusy && chatBody.isNotBlank()){Icon(Icons.Default.Send,"ارسال",tint=Green)}}
                }
                tab == "آگهی‌های من" -> Column(Modifier.fillMaxSize().background(Pale)) {
                    Row(Modifier.fillMaxWidth().background(Color.White).padding(12.dp),verticalAlignment=Alignment.CenterVertically){ IconButton(onClick={tab="حساب"}){Icon(Icons.Default.ArrowBack,"بازگشت")}; Text("آگهی‌های من",fontSize=20.sp,fontWeight=FontWeight.Bold,color=Green); Spacer(Modifier.weight(1f)); IconButton(onClick={loadMyAds()}){Icon(Icons.Default.Refresh,"بروزرسانی")} }
                    when { myAdsLoading -> Box(Modifier.fillMaxSize(),contentAlignment=Alignment.Center){CircularProgressIndicator(color=Green)}; myAdsError.isNotBlank() -> BlankState(myAdsError,"تلاش دوباره"){loadMyAds()}; myAds.isEmpty() -> BlankState("هنوز آگهی ثبت نکرده‌اید.","ثبت آگهی"){tab="ثبت آگهی"}; else -> LazyColumn(contentPadding=PaddingValues(13.dp),verticalArrangement=Arrangement.spacedBy(9.dp)){ items(myAds,key={it.id}){ad->AdCard(ad,favorites.contains(ad.id),{detail=ad},{toggleFavorite(ad.id)})} } }
                }
                tab == "حساب" -> Column(Modifier.fillMaxSize().padding(24.dp),verticalArrangement=Arrangement.Center,horizontalAlignment=Alignment.CenterHorizontally) {
                    Icon(Icons.Default.AccountCircle,null,tint=Green,modifier=Modifier.size(70.dp))
                    Text("حساب کاربری",fontSize=23.sp,fontWeight=FontWeight.Bold,color=Green)
                    Text(session!!.email,color=Color.Gray)
                    Button(onClick={context.getSharedPreferences("native_account",0).edit().clear().apply();session=null}){Text("خروج از حساب")}
                }
                tab == "ثبت آگهی" && session == null -> Column(Modifier.fillMaxSize().padding(24.dp),verticalArrangement=Arrangement.Center,horizontalAlignment=Alignment.CenterHorizontally) {
                    Text("برای ثبت آگهی، ابتدا وارد حساب شوید.",fontWeight=FontWeight.Bold)
                    Button(onClick={tab="حساب"}){Text("ورود یا ثبت‌نام")}
                }
                tab == "ثبت آگهی" -> LazyColumn(Modifier.fillMaxSize().padding(16.dp),verticalArrangement=Arrangement.spacedBy(9.dp)) {
                    item { Text("ثبت آگهی رایگان",fontSize=24.sp,fontWeight=FontWeight.ExtraBold,color=Green) }
                    item { OutlinedTextField(title,{title=it},Modifier.fillMaxWidth(),label={Text("عنوان آگهی")}) }
                    item { Text("دسته‌بندی") }
                    item { CategoryChips(postCategory,{postCategory=it},Cats.drop(1)) }
                    item { OutlinedTextField(price,{price=it},Modifier.fillMaxWidth(),label={Text("قیمت (تومان)، خالی = توافقی")},keyboardOptions=KeyboardOptions(keyboardType=KeyboardType.Number)) }
                    item { OutlinedTextField(area,{area=it},Modifier.fillMaxWidth(),label={Text("محدوده")}) }
                    item { OutlinedTextField(seller,{seller=it},Modifier.fillMaxWidth(),label={Text("نام آگهی‌دهنده")}) }
                    item { OutlinedTextField(phone,{phone=it},Modifier.fillMaxWidth(),label={Text("شماره موبایل")},keyboardOptions=KeyboardOptions(keyboardType=KeyboardType.Phone)) }
                    item { OutlinedTextField(description,{description=it},Modifier.fillMaxWidth(),label={Text("توضیحات")},minLines=4) }
                    item { OutlinedButton(onClick={photoPicker.launch(arrayOf("image/*"))},modifier=Modifier.fillMaxWidth(),enabled=pendingAdId.isBlank()){Text("انتخاب تصاویر آگهی ("+photoUris.size+"/۵)") } }
                    if(photoUris.isNotEmpty()) item { Text(photoUris.size.toString()+" تصویر انتخاب شده؛ تصاویر پیش از بارگذاری فشرده می‌شوند.",fontSize=12.sp,color=Color.Gray) }
                    item { Text("آگهی پس از تأیید مدیر منتشر می‌شود.",fontSize=12.sp,color=Color.Gray) }
                    if(message.isNotBlank()) item { Text(message,color=if(message.contains("ناموفق"))MaterialTheme.colorScheme.error else Green) }
                    item { Button(onClick={
                        if(pendingAdId.isBlank() && (title.trim().length<3 || seller.trim().length<2 || !phone.matches(Regex("09[0-9]{9}")))){message="عنوان، نام و شماره موبایل معتبر را کامل کنید.";return@Button}
                        busy=true;message=""
                        pool.execute {
                            try {
                                var adId=pendingAdId
                                if(adId.isBlank()){
                                    context.getSharedPreferences("native_pending_ad",0).edit().putString("key",submissionKey).apply()
                                    val p=JSONObject().put("p_title",title.trim()).put("p_category",postCategory)
                                        .put("p_price",price.filter{it.isDigit()}.ifBlank{"توافقی"})
                                        .put("p_area",area.trim().ifBlank{"مرودشت"}).put("p_description",description.trim().take(700))
                                        .put("p_seller",seller.trim()).put("p_phone",phone).put("p_icon",categoryIcon(postCategory))
                                        .put("p_details",JSONObject()).put("p_website","").put("p_form_started_at",java.text.SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSSXXX",java.util.Locale.US).format(java.util.Date(postOpenedAt)))
                                        .put("p_idempotency_key",submissionKey)
                                    val raw=api(context,"/rest/v1/rpc/submit_ad_guarded","POST",p.toString(),session!!.access)
                                    adId=raw.trim().trim('"')
                                    if(adId.isBlank())throw IllegalStateException("شناسه آگهی از سرور دریافت نشد.")
                                    context.getSharedPreferences("native_pending_ad",0).edit().putString("ad_id",adId).putString("key",submissionKey).apply()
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
                                context.getSharedPreferences("native_pending_ad",0).edit().clear().apply()
                                (context as ComponentActivity).runOnUiThread{busy=false;message="آگهی و تصاویر برای بررسی مدیر ارسال شد.";title="";price="";description="";photoUris=emptyList();uploadedPaths=emptyList();photoIndex=0;pendingAdId="";submissionKey=java.util.UUID.randomUUID().toString();load()}
                            } catch(e:Exception){(context as ComponentActivity).runOnUiThread{busy=false;message=(if(pendingAdId.isNotBlank())"آگهی ثبت شده؛ برای تکمیل بارگذاری تصاویر دوباره تلاش کنید. " else "")+(e.message ?: "ثبت آگهی ناموفق بود")}}
                        }
                    },Modifier.fillMaxWidth(),enabled=!busy){Text(if(busy)"در حال ثبت و بارگذاری…" else if(pendingAdId.isNotBlank())"ادامه تکمیل آگهی" else "ارسال آگهی برای بررسی")}
                    }
                }
                else -> Scaffold(
                    topBar={Column(Modifier.background(Color.White).padding(horizontal=16.dp,vertical=10.dp)){
                        Row(verticalAlignment=Alignment.CenterVertically){
                            Column(Modifier.weight(1f)){Text("نیازمندی‌های مرودشت",fontSize=21.sp,fontWeight=FontWeight.ExtraBold,color=Green);Text("بازار آگهی‌های محلی",fontSize=11.sp,color=Color.Gray)}
                            IconButton(onClick={load()}){Icon(Icons.Default.Refresh,"بروزرسانی",tint=Green)}
                        }
                        OutlinedTextField(query,{query=it},Modifier.fillMaxWidth(),singleLine=true,placeholder={Text("جست‌وجوی آگهی‌ها…")},leadingIcon={Icon(Icons.Default.Search,null)},shape=RoundedCornerShape(15.dp))
                    }},
                    bottomBar={NavigationBar(containerColor=Color.White){
                        listOf(Triple("خانه",Icons.Default.Home,"خانه"),Triple("علاقه‌مندی",Icons.Default.Favorite,"علاقه‌مندی"),Triple("ثبت آگهی",Icons.Default.AddCircle,"ثبت آگهی"),Triple("حساب",Icons.Default.AccountCircle,"حساب")).forEach{(label,icon,key)->
                            NavigationBarItem(selected=tab==key,onClick={if(key=="ثبت آگهی")postOpenedAt=System.currentTimeMillis();tab=key},icon={Icon(icon,null)},label={Text(label,fontSize=10.sp)})
                        }
                    }}
                ){ padding ->
                    Column(Modifier.padding(padding)){
                        CategoryChips(category,{category=it})
                        when {
                            loading -> Box(Modifier.fillMaxSize(),contentAlignment=Alignment.Center){CircularProgressIndicator(color=Green)}
                            error.isNotBlank() -> BlankState(error,"تلاش دوباره"){load()}
                            visible.isEmpty() -> BlankState("آگهی‌ای پیدا نشد","پاک‌کردن فیلترها"){query="";category="همه";tab="خانه"}
                            else -> LazyColumn(contentPadding=PaddingValues(horizontal=13.dp,vertical=8.dp),verticalArrangement=Arrangement.spacedBy(9.dp)){
                                item{Text(visible.size.toString()+" آگهی منتشرشده",color=Color.Gray,fontSize=12.sp)}
                                items(visible,key={it.id}){ad->AdCard(ad,favorites.contains(ad.id),{detail=ad},{toggleFavorite(ad.id)})}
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
private fun CategoryChips(selected:String,onSelect:(String)->Unit,options:List<String> = Cats){
    LazyRow(contentPadding=PaddingValues(horizontal=12.dp,vertical=9.dp),horizontalArrangement=Arrangement.spacedBy(6.dp)){
        items(options){c->FilterChip(selected==c,{onSelect(c)},label={Text(c,fontSize=11.sp)})}
    }
}

@Composable
private fun AdCard(ad:Ad,favorite:Boolean,onOpen:()->Unit,onFavorite:()->Unit){
    Card(Modifier.fillMaxWidth().clickable{onOpen()},shape=RoundedCornerShape(17.dp),colors=CardDefaults.cardColors(containerColor=Color.White),elevation=CardDefaults.cardElevation(1.dp)){
        Column(Modifier.padding(12.dp)){
            if(ad.imageUrl.isNotBlank()) AsyncImage(model=ad.imageUrl,contentDescription=ad.title,modifier=Modifier.fillMaxWidth().height(155.dp).clip(RoundedCornerShape(13.dp)),contentScale=ContentScale.Crop)
            Row(verticalAlignment=Alignment.CenterVertically){
                Text(ad.category,color=Green,fontSize=11.sp,fontWeight=FontWeight.Bold,modifier=Modifier.background(Color(0xFFEAF4EE),RoundedCornerShape(8.dp)).padding(horizontal=8.dp,vertical=5.dp))
                Spacer(Modifier.weight(1f))
                Text(ad.area.ifBlank{"مرودشت"},color=Color.Gray,fontSize=11.sp)
                IconButton(onClick=onFavorite,modifier=Modifier.size(34.dp)){Icon(Icons.Default.Favorite,null,tint=if(favorite)Color(0xFFE34D68) else Color.LightGray)}
            }
            Text(ad.title,fontSize=17.sp,fontWeight=FontWeight.Bold,color=Dark,maxLines=2,overflow=TextOverflow.Ellipsis)
            if(ad.status!="approved") Text(when(ad.status){"pending"->"در انتظار بررسی مدیر";"rejected"->"رد شده";"sold"->"فروخته‌شده";else->ad.status},fontSize=11.sp,color=Color(0xFF9A6A16),modifier=Modifier.padding(top=4.dp))
            Spacer(Modifier.height(7.dp))
            Text(if(ad.price.isBlank() || ad.price=="توافقی")"توافقی" else ad.price+" تومان",color=Green,fontWeight=FontWeight.ExtraBold)
            Text("جزئیات و اطلاعات آگهی ←",fontSize=11.sp,color=Color.Gray,modifier=Modifier.padding(top=6.dp))
        }
    }
}

@Composable
private fun DetailPage(ad:Ad,onBack:()->Unit,onFavorite:()->Unit,onChat:()->Unit,onReport:()->Unit){
    val ctx= LocalContext.current
    Column(Modifier.fillMaxSize().background(Pale)){
        Row(Modifier.fillMaxWidth().background(Color.White).padding(10.dp),verticalAlignment=Alignment.CenterVertically){
            IconButton(onClick=onBack){Icon(Icons.Default.ArrowBack,"بازگشت")}
            Text("جزئیات آگهی",fontSize=18.sp,fontWeight=FontWeight.Bold,color=Green)
        }
        LazyColumn(Modifier.weight(1f),contentPadding=PaddingValues(16.dp),verticalArrangement=Arrangement.spacedBy(12.dp)){
            item{
                Card(shape=RoundedCornerShape(18.dp),colors=CardDefaults.cardColors(containerColor=Color.White)){
                    Column(Modifier.padding(17.dp)){
                        if(ad.imageUrl.isNotBlank()) AsyncImage(model=ad.imageUrl,contentDescription=ad.title,modifier=Modifier.fillMaxWidth().height(220.dp).clip(RoundedCornerShape(14.dp)),contentScale=ContentScale.Crop)
                        Text(ad.category,color=Green,fontWeight=FontWeight.Bold)
                        Text(ad.title,fontSize=22.sp,fontWeight=FontWeight.ExtraBold,color=Dark)
                        Text(if(ad.price=="توافقی")"توافقی" else ad.price+" تومان",fontSize=18.sp,color=Green,fontWeight=FontWeight.Bold)
                        Text("محدوده: "+ad.area,color=Color.Gray)
                        HorizontalDivider(Modifier.padding(vertical=10.dp))
                        Text(ad.description.ifBlank{"توضیحی ثبت نشده است."},lineHeight=24.sp)
                        if(ad.details.isNotBlank())Text(ad.details,modifier=Modifier.padding(top=10.dp),lineHeight=22.sp)
                        if(ad.seller.isNotBlank())Text("آگهی‌دهنده: "+ad.seller,color=Color.Gray,modifier=Modifier.padding(top=10.dp))
                    }
                }
            }
            item{
                Row(horizontalArrangement=Arrangement.spacedBy(8.dp)){
                    Button(onClick=onFavorite,modifier=Modifier.weight(1f)){Icon(Icons.Default.Favorite,null);Text("ذخیره")}
                    if(ad.ownerId.isNotBlank())OutlinedButton(onClick=onChat,modifier=Modifier.weight(1f)){Text("پیام")}
                    OutlinedButton(onClick=onReport,modifier=Modifier.weight(1f)){Text("گزارش")}
                    if(ad.phone.matches(Regex("09[0-9]{9}")))OutlinedButton(onClick={ctx.startActivity(Intent(Intent.ACTION_DIAL,Uri.parse("tel:"+ad.phone)))},modifier=Modifier.weight(1f)){Text("تماس")}
                }
            }
            item{Text("پیش از پرداخت یا بیعانه، کالا و مدارک را حضوری بررسی کنید. رمز یک‌بارمصرف و اطلاعات بانکی را در اختیار دیگران نگذارید.",color=Color.Gray,fontSize=12.sp,lineHeight=20.sp)}
        }
    }
}

@Composable
private fun BlankState(text:String,action:String,onAction:()->Unit){
    Box(Modifier.fillMaxSize().padding(24.dp),contentAlignment=Alignment.Center){
        Column(horizontalAlignment=Alignment.CenterHorizontally){Text(text,color=Dark,fontWeight=FontWeight.Bold);Spacer(Modifier.height(10.dp));OutlinedButton(onClick=onAction){Text(action)}}
    }
}
