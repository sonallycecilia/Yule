package com.yule.lunar

import java.time.Duration
import java.time.OffsetDateTime
import kotlin.math.abs
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

/**
 * Valores de referência calculados com a lib `astronomy-engine` (a mesma do frontend),
 * para garantir que backend e frontend mostram a mesma Lua.
 */
class LunarTest {
    private fun at(iso: String) = OffsetDateTime.parse(iso).toInstant()

    private fun assertClose(expectedIso: String, actual: java.time.Instant, toleranceMinutes: Long) {
        val diff = abs(Duration.between(at(expectedIso), actual).toMinutes())
        assertTrue(diff <= toleranceMinutes, "esperado $expectedIso, obtido $actual (diferença de $diff min)")
    }

    @Test
    fun `lua de 5 de dezembro de 2026 é minguante em Escorpião, 12 por cento iluminada`() {
        val info = Lunar.moonInfo(at("2026-12-05T07:08:27-03:00"))
        assertTrue(abs(info.angle - 319.6) < 0.5, "ângulo ${info.angle}")
        assertTrue(abs(info.illumination - 0.121) < 0.01, "iluminação ${info.illumination}")
        assertEquals(MoonPhase.MINGUANTE, info.phase)
        assertEquals(ZodiacSign.ESCORPIAO, info.sign)
        assertEquals(false, info.waxing)
    }

    @Test
    fun `próximas quatro fases principais de dezembro de 2026`() {
        val events = Lunar.nextMoonEvents(at("2026-12-05T07:08:27-03:00"), 4)

        assertEquals(
            listOf(MoonPhase.NOVA, MoonPhase.QUARTO_CRESCENTE, MoonPhase.CHEIA, MoonPhase.QUARTO_MINGUANTE),
            events.map { it.phase },
        )
        assertEquals(
            listOf(ZodiacSign.SAGITARIO, ZodiacSign.PEIXES, ZodiacSign.CANCER, ZodiacSign.LIBRA),
            events.map { it.sign },
        )
        assertClose("2026-12-08T21:52:31-03:00", events[0].instant, 10)
        assertClose("2026-12-17T02:43:14-03:00", events[1].instant, 10)
        assertClose("2026-12-23T22:28:45-03:00", events[2].instant, 10)
        assertClose("2026-12-30T16:00:07-03:00", events[3].instant, 10)
    }

    @Test
    fun `solstício de dezembro de 2026`() {
        assertClose("2026-12-21T17:50:22-03:00", Lunar.solarLongitudeCrossing(2026, 270.0), 15)
    }

    @Test
    fun `fases dentro de um mês`() {
        val events = Lunar.moonEventsBetween(at("2026-12-01T00:00:00-03:00"), at("2027-01-01T00:00:00-03:00"))
        // Dezembro de 2026: quarto minguante (1º), nova (8), crescente (17), cheia (23), minguante (30)
        assertEquals(5, events.size)
        assertEquals(MoonPhase.QUARTO_MINGUANTE, events.first().phase)
        assertEquals(MoonPhase.QUARTO_MINGUANTE, events.last().phase)
    }
}
