package ir.marvdasht.niazmandi

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class NativeLogicTest {
    @Test
    fun normalizesPersianAndArabicDigitsAndLetters() {
        assertEquals("مرودشت 123", normalizeSearch("مَرودشت ۱۲۳"))
        assertEquals("ی ک 45", normalizeSearch("ي ك ٤٥"))
    }

    @Test
    fun parsesPersianTomanAmountsAndAgreedPrice() {
        assertEquals(1_234_567L, parseToman("۱٬۲۳۴٬۵۶۷ تومان"))
        assertNull(parseToman("توافقی"))
    }

    @Test
    fun publicPhoneRequiresExplicitConsentAndValidMobile() {
        assertTrue(canDisplayPublicPhone("09123456789", true))
        assertEquals(false, canDisplayPublicPhone("09123456789", false))
        assertEquals(false, canDisplayPublicPhone("12345", true))
    }

    @Test
    fun photoFilterUsesKnownImagePathsBeforeLazyImageResolution() {
        assertTrue(hasAdPhoto(listOf("ad-id/photo.webp")))
        assertEquals(false, hasAdPhoto(emptyList()))
        assertEquals(false, hasAdPhoto(listOf("", "   ")))
    }


    @Test
    fun savedSearchLimitKeepsNewestTenEntries() {
        val items = List(12) { index ->
            SavedSearch("جست‌وجو $index", "عبارت $index", "همه", "", "", "همه محدوده‌ها", emptyMap(), false, "جدیدترین")
        }
        assertEquals(10, limitSavedSearches(items).size)
        assertEquals(items.take(10), limitSavedSearches(items))
        assertTrue(limitSavedSearches(emptyList()).isEmpty())
    }

    @Test
    fun suggestedQuestionsAreRelevantToListingCategory() {
        val property = suggestedQuestionsForCategory("املاک")
        val vehicle = suggestedQuestionsForCategory("خودرو و موتور")
        val agriculture = suggestedQuestionsForCategory("کشاورزی")
        assertTrue(property.any { it.contains("سند") })
        assertTrue(vehicle.any { it.contains("کارشناسی") })
        assertTrue(agriculture.any { it.contains("تولید") })
        assertEquals(3, suggestedQuestionsForCategory("دسته ناشناخته").size)
    }

    @Test
    fun relatedAdsPreferSameCategoryAndArea() {
        assertEquals(8, relatedAdScore("املاک", "مرودشت", "املاک", "مرودشت"))
        assertEquals(5, relatedAdScore("املاک", "مرودشت", "املاک", "سیدان"))
        assertEquals(0, relatedAdScore("املاک", "مرودشت", "خودرو و موتور", "مرودشت"))
        assertEquals(0, relatedAdScore("املاک", "مرودشت", "خدمات", "سیدان"))
    }

    @Test
    fun listingIntentSeparatesSellingBuyingServicesAndEmployment() {
        assertEquals("sale", classifyAdIntent("املاک","فروش آپارتمان","", """{"نوع معامله":"فروش"}"""))
        assertEquals("rent", classifyAdIntent("املاک","اجاره آپارتمان","", """{"نوع معامله":"رهن و اجاره"}"""))
        assertEquals("buy_request", classifyAdIntent("خرید و فروش","خریدار گوشی هستم","به دنبال خرید گوشی", "{}"))
        assertEquals("free", classifyAdIntent("خرید و فروش","میز رایگان","واگذاری رایگان", "{}"))
        assertEquals("barter", classifyAdIntent("خرید و فروش","معاوضه موتور با خودرو","", "{}"))
        assertEquals("service_offer", classifyAdIntent("خدمات","ارائه خدمات تعمیر کولر","", "{}"))
        assertEquals("service_request", classifyAdIntent("خدمات","نیازمند خدمات تعمیرکار","", "{}"))
        assertEquals("hiring", classifyAdIntent("استخدام","استخدام نیروی فروش","", "{}"))
        assertEquals("job_seeker", classifyAdIntent("استخدام","جویای کار","آماده به کار", "{}"))
    }

    @Test
    fun legacyListingsUseCategoryEvidenceWithoutInventingPropertyDealType() {
        assertEquals("sell_offer", classifyAdIntent("خرید و فروش","میز چوبی","","{}"))
        assertEquals("service_offer", classifyAdIntent("خدمات","تعمیر کولر","","{}"))
        assertEquals("hiring", classifyAdIntent("استخدام","کارگر ساده","", """{"عنوان شغلی":"کارگر ساده"}"""))
        assertEquals("rent", classifyAdIntent("املاک","آپارتمان","", """{"ودیعه":"500000000","اجارهٔ ماهانه":"15000000"}"""))
        assertEquals("sale", classifyAdIntent("املاک","زمین","", """{"قیمت کل":"5000000000"}"""))
        assertEquals("unknown", classifyAdIntent("املاک","ملک","", "{}"))
    }

    @Test
    fun categoryFormsExposeExplicitListingDirection() {
        assertEquals("نوع آگهی", categoryDetailSpecs("خدمات").first().label)
        assertEquals(listOf("ارائه خدمات","درخواست خدمات"), categoryDetailSpecs("خدمات").first().options)
        assertEquals(listOf("استخدام نیرو","جویای کار"), categoryDetailSpecs("استخدام").first().options)
        assertEquals(listOf("فروش کالا","درخواست خرید","واگذاری رایگان","معاوضه"), categoryDetailSpecs("خرید و فروش").first().options)
        assertEquals("service_request", classifyAdIntent("خدمات","تعمیرکار کولر","", """{"نوع آگهی":"درخواست خدمات"}"""))
        assertEquals("job_seeker", classifyAdIntent("استخدام","نیروی فروش","", """{"نوع آگهی":"جویای کار"}"""))
    }

    @Test
    fun similarAdsNeverCrossPrimaryCategoriesOrConflictingDealTypes() {
        assertEquals(0, relatedAdScore("املاک","فروش آپارتمان","","""{"نوع معامله":"فروش","نوع ملک":"آپارتمان"}""","مرودشت","5000000000",
            "خودرو و موتور","فروش خودرو","","{}","مرودشت","5000000000"))
        assertEquals(0, relatedAdScore("املاک","فروش آپارتمان","","""{"نوع معامله":"فروش","نوع ملک":"آپارتمان"}""","مرودشت","5000000000",
            "املاک","اجاره آپارتمان","","""{"نوع معامله":"اجاره","نوع ملک":"آپارتمان"}""","مرودشت","50000000"))
        assertTrue(relatedAdScore("املاک","فروش آپارتمان","","""{"نوع معامله":"فروش","نوع ملک":"آپارتمان"}""","مرودشت","5000000000",
            "املاک","فروش آپارتمان دیگر","","""{"نوع معامله":"فروش","نوع ملک":"آپارتمان"}""","مرودشت","5200000000")>0)
    }

    @Test
    fun priceLabelsDistinguishMissingNegotiableAndFree() {
        assertEquals("قیمت ثبت نشده", displayAdPrice(""))
        assertEquals("قیمت ثبت نشده", displayAdPrice("قیمت ثبت نشده"))
        assertEquals("قیمت ثبت نشده", displayAdPrice("0 تومان"))
        assertEquals("توافقی", displayAdPrice("توافقی"))
        assertEquals("رایگان", displayAdPrice("رایگان"))
        assertEquals("حقوق: ۱۵ میلیون تومان", displayAdPrice("0 تومان","استخدام", """{"دستمزد":"۱۵ میلیون تومان"}"""))
        assertEquals("حقوق اعلام نشده", displayAdPrice("0 تومان","استخدام","{}"))
    }

    @Test
    fun everyListingCategoryHasSpecializedFields() {
        val categories = listOf(
            "املاک", "خودرو و موتور", "استخدام", "خانه و زندگی",
            "موبایل و دیجیتال", "خدمات", "کشاورزی", "خرید و فروش", "سایر"
        )
        categories.forEach { category ->
            assertTrue("$category باید فیلد تخصصی داشته باشد", categoryDetailSpecs(category).isNotEmpty())
        }
        assertTrue(categoryDetailSpecs("املاک").any { it.label == "متراژ (متر مربع)" })
        assertTrue(categoryDetailSpecs("کشاورزی").any { it.label == "محصول یا نهاده" })
    }
}
