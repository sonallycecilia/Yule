package com.yule.diary.reading

import com.yule.diary.entry.MoonSnapshot
import jakarta.validation.Valid
import jakarta.validation.constraints.Max
import jakarta.validation.constraints.Min
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.NotEmpty
import jakarta.validation.constraints.Pattern
import jakarta.validation.constraints.Size
import java.time.Instant
import java.util.UUID

/** Código de uma das 78 cartas: ar00…ar21 (Arcanos Maiores) ou wa/cu/sw/pe + 01…14 (Menores). */
const val CARD_CODE = "^(ar(0\\d|1\\d|2[01])|(wa|cu|sw|pe)(0[1-9]|1[0-4]))$"

data class ReadingCardDto(
    /** Posição na tiragem, a partir de 1. */
    @field:Min(1) @field:Max(20) val position: Int,
    @field:Pattern(regexp = CARD_CODE, message = "não é o código de uma carta") val card: String,
    val reversed: Boolean = false,
)

/** Corpo de POST /readings. A Lua NÃO é enviada: o serviço calcula a partir de readingDate. */
data class ReadingRequest(
    /** Id da tiragem no frontend (ex.: cruz-celta). */
    @field:NotBlank @field:Size(max = 40) @field:Pattern(regexp = "^[a-z0-9-]+$", message = "use letras minúsculas, números e hífen")
    val spread: String,
    @field:Size(max = 500) val question: String = "",
    @field:Size(max = 20_000) val notes: String = "",
    /** Momento da tiragem. Se omitido, usa o instante do salvamento. */
    val readingDate: Instant? = null,
    val withReversed: Boolean = true,
    @field:Size(max = 80) val shuffles: List<ShuffleMethod> = emptyList(),
    @field:NotEmpty @field:Size(max = 20) @field:Valid val cards: List<ReadingCardDto>,
)

/** Corpo de PUT /readings/{id}: só a pergunta e as anotações mudam; as cartas ficam como saíram. */
data class ReadingUpdate(
    @field:Size(max = 500) val question: String = "",
    @field:Size(max = 20_000) val notes: String = "",
)

data class ReadingResponse(
    val id: UUID,
    val readingDate: Instant,
    val spread: String,
    val question: String,
    val notes: String,
    val withReversed: Boolean,
    val shuffles: List<ShuffleMethod>,
    val cards: List<ReadingCardDto>,
    val moon: MoonSnapshot,
    val createdAt: Instant,
    val updatedAt: Instant,
) {
    companion object {
        fun from(r: Reading) = ReadingResponse(
            id = r.id,
            readingDate = r.readingDate,
            spread = r.spread,
            question = r.question,
            notes = r.notes,
            withReversed = r.withReversed,
            shuffles = r.shuffles.split(',').filter { it.isNotBlank() }.map { ShuffleMethod.valueOf(it) },
            cards = r.cards.sortedBy { it.position }.map { ReadingCardDto(it.position, it.cardCode, it.reversed) },
            moon = MoonSnapshot(r.moonPhase, r.moonPhase.label, r.moonSign, r.moonSign.label, r.moonIllumination),
            createdAt = r.createdAt,
            updatedAt = r.updatedAt,
        )
    }
}
