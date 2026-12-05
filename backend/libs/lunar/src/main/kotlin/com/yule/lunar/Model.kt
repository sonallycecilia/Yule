package com.yule.lunar

import java.time.Instant

/** As 8 fases da Lua. `label` é o nome usado nos títulos, `short` nos metadados. */
enum class MoonPhase(val label: String, val short: String) {
    NOVA("Lua Nova", "Nova"),
    CRESCENTE("Lua Crescente", "Crescente"),
    QUARTO_CRESCENTE("Quarto Crescente", "Quarto Crescente"),
    GIBOSA_CRESCENTE("Lua Gibosa Crescente", "Gibosa Crescente"),
    CHEIA("Lua Cheia", "Cheia"),
    GIBOSA_MINGUANTE("Lua Gibosa Minguante", "Gibosa Minguante"),
    QUARTO_MINGUANTE("Quarto Minguante", "Quarto Minguante"),
    MINGUANTE("Lua Minguante", "Minguante"),
}

/** Signos tropicais, na ordem da eclíptica (cada um ocupa 30°). */
enum class ZodiacSign(val label: String) {
    ARIES("Áries"), TOURO("Touro"), GEMEOS("Gêmeos"), CANCER("Câncer"),
    LEAO("Leão"), VIRGEM("Virgem"), LIBRA("Libra"), ESCORPIAO("Escorpião"),
    SAGITARIO("Sagitário"), CAPRICORNIO("Capricórnio"), AQUARIO("Aquário"), PEIXES("Peixes");

    companion object {
        fun fromLongitude(longitudeDeg: Double): ZodiacSign = entries[(normalize(longitudeDeg) / 30).toInt() % 12]
    }
}

/** Estado da Lua num instante. */
data class MoonInfo(
    val instant: Instant,
    /** Elongação Lua–Sol em graus, 0–360 (0 = nova, 90 = quarto crescente, 180 = cheia, 270 = quarto minguante). */
    val angle: Double,
    /** Fração iluminada do disco, 0–1. */
    val illumination: Double,
    val waxing: Boolean,
    val phase: MoonPhase,
    val sign: ZodiacSign,
)

/** Uma das 4 fases principais acontecendo num instante exato. */
data class MoonEvent(val phase: MoonPhase, val instant: Instant, val sign: ZodiacSign)

internal fun normalize(deg: Double): Double = ((deg % 360.0) + 360.0) % 360.0
