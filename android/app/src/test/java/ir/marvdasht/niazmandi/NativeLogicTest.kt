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
    fun savedSearchesRoundTripAllFiltersAndLimitToTen() {
        val preset = SavedSearch(
            "آپارتمان مرودشت", "آپارتمان", "املاک", "1000000000", "3000000000",
            "مرودشت", mapOf("نوع معامله" to "فروش", "تعداد اتاق" to "۲"), true, "ارزان‌ترین"
        )
        val decoded = parseSavedSearches(serializeSavedSearches(listOf(preset)))
        assertEquals(listOf(preset), decoded)
        assertEquals(10, parseSavedSearches(serializeSavedSearches(List(12) { preset.copy(name = "جست‌وجو $it") })).size)
    }

    @Test
    fun invalidSavedSearchStorageFallsBackSafely() {
        assertTrue(parseSavedSearches("not-json").isEmpty())
        assertTrue(parseSavedSearches(null).isEmpty())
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
