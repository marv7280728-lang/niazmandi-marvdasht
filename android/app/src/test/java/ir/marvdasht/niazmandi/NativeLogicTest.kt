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
    fun savedSearchLimitKeepsNewestTenEntries() {
        val items = List(12) { index ->
            SavedSearch("جست‌وجو $index", "عبارت $index", "همه", "", "", "همه محدوده‌ها", emptyMap(), false, "جدیدترین")
        }
        assertEquals(10, limitSavedSearches(items).size)
        assertEquals(items.take(10), limitSavedSearches(items))
        assertTrue(limitSavedSearches(emptyList()).isEmpty())
    }

    @Test
    fun comparisonSelectionIsUniqueAndLimitedToThreeAds() {
        val first = toggleCompareSelection(emptyList(), "a")
        val second = toggleCompareSelection(first, "b")
        val third = toggleCompareSelection(second, "c")
        assertEquals(listOf("a", "b", "c"), third)
        assertEquals(third, toggleCompareSelection(third, "d"))
        assertEquals(listOf("a", "c"), toggleCompareSelection(third, "b"))
        assertEquals(listOf("a", "b", "c"), toggleCompareSelection(listOf("a", "b"), "c"))
    }

    @Test
    fun comparisonOnlyAllowsMatchingCategoriesAndSubtypes() {
        val propertySale = """{"نوع معامله":"فروش","نوع ملک":"آپارتمان"}"""
        val propertyRent = """{"نوع معامله":"رهن و اجاره","نوع ملک":"آپارتمان"}"""
        val propertyLand = """{"نوع معامله":"فروش","نوع ملک":"زمین"}"""
        val car = """{"نوع وسیله":"خودرو سواری"}"""
        val motorcycle = """{"نوع وسیله":"موتورسیکلت"}"""
        val phone = """{"نوع دستگاه":"گوشی موبایل"}"""
        assertTrue(areComparableAds("املاک",propertySale,"املاک",propertySale))
        assertEquals(false,areComparableAds("املاک",propertySale,"املاک",propertyRent))
        assertEquals(false,areComparableAds("املاک",propertySale,"املاک",propertyLand))
        assertEquals(false,areComparableAds("املاک","{}","املاک","{}"))
        assertEquals(false,areComparableAds("املاک",propertySale,"املاک","{}"))
        assertTrue(areComparableAds("خودرو و موتور",car,"خودرو و موتور",car))
        assertEquals(false,areComparableAds("خودرو و موتور",car,"خودرو و موتور",motorcycle))
        assertEquals(false,areComparableAds("خودرو و موتور","{}","خودرو و موتور","{}"))
        assertEquals(false,areComparableAds("خودرو و موتور",car,"موبایل و دیجیتال",phone))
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
        assertEquals(3, relatedAdScore("املاک", "مرودشت", "خودرو و موتور", "مرودشت"))
        assertEquals(0, relatedAdScore("املاک", "مرودشت", "خدمات", "سیدان"))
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
