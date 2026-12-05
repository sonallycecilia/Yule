package com.yule.calendar

import com.yule.lunar.MoonEvent
import com.yule.lunar.MoonInfo
import com.yule.lunar.MoonPhase
import com.yule.lunar.ZodiacSign
import java.time.Instant

/** Lua num instante. Os campos *Name trazem o texto pronto para a interface. */
data class MoonNow(
    val phase: MoonPhase,
    val phaseName: String,
    val sign: ZodiacSign,
    val signName: String,
    /** 0 a 1 */
    val illumination: Double,
    /** true = crescendo (luz à direita no hemisfério norte) */
    val waxing: Boolean,
    /** Elongação Lua–Sol em graus (0 nova, 90 quarto crescente, 180 cheia, 270 quarto minguante) */
    val angle: Double,
) {
    companion object {
        fun from(m: MoonInfo) = MoonNow(m.phase, m.phase.label, m.sign, m.sign.label, m.illumination, m.waxing, m.angle)
    }
}

/** Uma fase principal (nova, quartos, cheia) com o instante exato. */
data class MoonEventDto(
    val phase: MoonPhase,
    val phaseName: String,
    val at: Instant,
    val sign: ZodiacSign,
    val signName: String,
) {
    companion object {
        fun from(e: MoonEvent) = MoonEventDto(e.phase, e.phase.label, e.instant, e.sign, e.sign.label)
    }
}
