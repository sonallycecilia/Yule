package com.yule.lunar

import java.time.Duration
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneOffset
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.floor
import kotlin.math.sin

/**
 * Efemérides simplificadas da Lua e do Sol (Jean Meeus, *Astronomical Algorithms*, cap. 25 e 47).
 *
 * Precisão: ~0,05° na longitude da Lua e ~0,01° na do Sol, o que dá horários de fase
 * com erro de poucos minutos — o mesmo resultado da lib `astronomy-engine` usada no frontend.
 */
object Lunar {
    private const val RAD = PI / 180.0

    /** ΔT ≈ TT − UT (segundos), suficiente para as décadas atuais. */
    private const val DELTA_T_SECONDS = 69.0

    /** Janela, em graus de elongação, em que dizemos que a Lua "está" numa fase principal (~meio dia). */
    private const val PHASE_WINDOW = 7.0

    /** Velocidade média da elongação Lua–Sol, em graus por dia. */
    private const val SYNODIC_RATE = 360.0 / 29.530588

    /** Velocidade média do Sol na eclíptica, em graus por dia. */
    private const val SOLAR_RATE = 360.0 / 365.2422

    // ——— API pública ———

    fun moonInfo(instant: Instant): MoonInfo {
        val angle = elongation(instant)
        return MoonInfo(
            instant = instant,
            angle = angle,
            illumination = (1 - cos(angle * RAD)) / 2,
            waxing = angle < 180,
            phase = phaseFromAngle(angle),
            sign = ZodiacSign.fromLongitude(moonLongitude(instant)),
        )
    }

    /** As próximas [count] fases principais (nova, quartos, cheia) a partir de [from]. */
    fun nextMoonEvents(from: Instant, count: Int = 4): List<MoonEvent> {
        val events = mutableListOf<MoonEvent>()
        var quarter = (floor(elongation(from) / 90).toInt() + 1) % 4
        var start = from
        while (events.size < count) {
            val instant = findCrossing(start, quarter * 90.0, SYNODIC_RATE, ::elongation)
            events += MoonEvent(QUARTERS[quarter], instant, ZodiacSign.fromLongitude(moonLongitude(instant)))
            start = instant.plus(Duration.ofDays(1))
            quarter = (quarter + 1) % 4
        }
        return events
    }

    /** Fases principais dentro do intervalo [from, to). */
    fun moonEventsBetween(from: Instant, to: Instant): List<MoonEvent> =
        generateSequence(nextMoonEvents(from, 1).first()) { nextMoonEvents(it.instant.plusSeconds(3600), 1).first() }
            .takeWhile { it.instant.isBefore(to) }
            .toList()

    /** Instante em que o Sol atinge a longitude [targetDeg] no ano dado (0 = equinócio de março, 90 = solstício de junho…). */
    fun solarLongitudeCrossing(year: Int, targetDeg: Double): Instant {
        val month = (normalize(targetDeg) / 90).toInt() * 3 + 3 // 0°→março, 90°→junho, 180°→setembro, 270°→dezembro
        val start = LocalDate.of(year, month, 10).atStartOfDay().toInstant(ZoneOffset.UTC)
        return findCrossing(start, targetDeg, SOLAR_RATE, ::sunLongitude)
    }

    /** Longitude eclíptica aparente da Lua (graus, equinócio da data). */
    fun moonLongitude(instant: Instant): Double {
        val t = centuries(instant)
        val lp = 218.3164477 + 481267.88123421 * t
        val d = 297.8501921 + 445267.1114034 * t
        val m = 357.5291092 + 35999.0502909 * t
        val mp = 134.9633964 + 477198.8675055 * t
        val f = 93.2720950 + 483202.0175233 * t
        val e = 1 - 0.002516 * t

        var sum = 0.0
        for (term in MOON_TERMS) {
            val arg = (term.d * d + term.m * m + term.mp * mp + term.f * f) * RAD
            val eFactor = when (abs(term.m)) { 1 -> e; 2 -> e * e; else -> 1.0 }
            sum += term.coeff * eFactor * sin(arg)
        }
        val a1 = (119.75 + 131.849 * t) * RAD
        val a2 = (53.09 + 479264.290 * t) * RAD
        sum += 3958 * sin(a1) + 1962 * sin((lp - f) * RAD) + 318 * sin(a2)

        return normalize(lp + sum / 1_000_000 + nutationInLongitude(t))
    }

    /** Longitude eclíptica aparente do Sol (graus, equinócio da data). */
    fun sunLongitude(instant: Instant): Double {
        val t = centuries(instant)
        val l0 = 280.46646 + 36000.76983 * t + 0.0003032 * t * t
        val m = (357.52911 + 35999.05029 * t - 0.0001537 * t * t) * RAD
        val c = (1.914602 - 0.004817 * t - 0.000014 * t * t) * sin(m) +
            (0.019993 - 0.000101 * t) * sin(2 * m) +
            0.000289 * sin(3 * m)
        val aberration = -0.00569
        return normalize(l0 + c + aberration + nutationInLongitude(t))
    }

    // ——— Internos ———

    private val QUARTERS = listOf(MoonPhase.NOVA, MoonPhase.QUARTO_CRESCENTE, MoonPhase.CHEIA, MoonPhase.QUARTO_MINGUANTE)

    private fun elongation(instant: Instant) = normalize(moonLongitude(instant) - sunLongitude(instant))

    private fun phaseFromAngle(a: Double): MoonPhase = when {
        a < PHASE_WINDOW || a >= 360 - PHASE_WINDOW -> MoonPhase.NOVA
        abs(a - 90) < PHASE_WINDOW -> MoonPhase.QUARTO_CRESCENTE
        abs(a - 180) < PHASE_WINDOW -> MoonPhase.CHEIA
        abs(a - 270) < PHASE_WINDOW -> MoonPhase.QUARTO_MINGUANTE
        a < 90 -> MoonPhase.CRESCENTE
        a < 180 -> MoonPhase.GIBOSA_CRESCENTE
        a < 270 -> MoonPhase.GIBOSA_MINGUANTE
        else -> MoonPhase.MINGUANTE
    }

    /** Séculos julianos desde J2000.0, em tempo terrestre. */
    private fun centuries(instant: Instant): Double {
        val jd = instant.toEpochMilli() / 86_400_000.0 + 2440587.5 + DELTA_T_SECONDS / 86_400
        return (jd - 2451545.0) / 36525.0
    }

    /** Termo principal da nutação em longitude (≈ −17,2″ · sen Ω). */
    private fun nutationInLongitude(t: Double) = -0.00478 * sin((125.04452 - 1934.136261 * t) * RAD)

    /**
     * Primeiro instante a partir de [start] em que `f(t)` passa por [target] graus.
     * Começa pela distância média ([ratePerDay]) e refina com iterações de Newton.
     */
    private fun findCrossing(start: Instant, target: Double, ratePerDay: Double, f: (Instant) -> Double): Instant {
        val ahead = normalize(target - f(start))
        var t = start.plusMillis((ahead / ratePerDay * 86_400_000).toLong())
        repeat(30) {
            var diff = normalize(target - f(t))
            if (diff > 180) diff -= 360
            if (abs(diff) < 1e-7) return t
            t = t.plusMillis((diff / ratePerDay * 86_400_000).toLong())
        }
        return t
    }

    private class Term(val d: Int, val m: Int, val mp: Int, val f: Int, val coeff: Double)

    /** Tabela 47.A de Meeus (termos maiores que ~0,002°), coeficientes em 1e-6 grau. */
    private val MOON_TERMS = listOf(
        Term(0, 0, 1, 0, 6288774.0), Term(2, 0, -1, 0, 1274027.0), Term(2, 0, 0, 0, 658314.0),
        Term(0, 0, 2, 0, 213618.0), Term(0, 1, 0, 0, -185116.0), Term(0, 0, 0, 2, -114332.0),
        Term(2, 0, -2, 0, 58793.0), Term(2, -1, -1, 0, 57066.0), Term(2, 0, 1, 0, 53322.0),
        Term(2, -1, 0, 0, 45758.0), Term(0, 1, -1, 0, -40923.0), Term(1, 0, 0, 0, -34720.0),
        Term(0, 1, 1, 0, -30383.0), Term(2, 0, 0, -2, 15327.0), Term(0, 0, 1, 2, -12528.0),
        Term(0, 0, 1, -2, 10980.0), Term(4, 0, -1, 0, 10675.0), Term(0, 0, 3, 0, 10034.0),
        Term(4, 0, -2, 0, 8548.0), Term(2, 1, -1, 0, -7888.0), Term(2, 1, 0, 0, -6766.0),
        Term(1, 0, -1, 0, -5163.0), Term(1, 1, 0, 0, 4987.0), Term(2, -1, 1, 0, 4036.0),
        Term(2, 0, 2, 0, 3994.0), Term(4, 0, 0, 0, 3861.0), Term(2, 0, -3, 0, 3665.0),
        Term(0, 1, -2, 0, -2689.0), Term(2, 0, -1, 2, -2602.0), Term(2, -1, -2, 0, 2390.0),
        Term(1, 0, 1, 0, -2348.0), Term(2, -2, 0, 0, 2236.0), Term(0, 1, 2, 0, -2120.0),
        Term(0, 2, 0, 0, -2069.0), Term(2, -2, -1, 0, 2048.0), Term(2, 0, 1, -2, -1773.0),
        Term(2, 0, 0, 2, -1595.0), Term(4, -1, -1, 0, 1215.0), Term(0, 0, 2, 2, -1110.0),
        Term(3, 0, -1, 0, -892.0), Term(2, 1, 1, 0, -810.0), Term(4, -1, -2, 0, 759.0),
        Term(0, 2, -1, 0, -713.0), Term(2, 2, -1, 0, -700.0), Term(2, 1, -2, 0, 691.0),
        Term(2, -1, 0, -2, 596.0), Term(4, 0, 1, 0, 549.0), Term(0, 0, 4, 0, 537.0),
        Term(4, -1, 0, 0, 520.0), Term(1, 0, -2, 0, -487.0), Term(2, 1, 0, -2, -399.0),
        Term(0, 0, 2, -2, -381.0), Term(1, 1, 1, 0, 351.0), Term(3, 0, -2, 0, -340.0),
        Term(4, 0, -3, 0, 330.0), Term(2, -1, 2, 0, 327.0), Term(0, 2, 1, 0, -323.0),
        Term(1, 1, -1, 0, 299.0), Term(2, 0, 3, 0, 294.0),
    )
}
