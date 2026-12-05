package com.yule.diary.entry

import com.yule.lunar.MoonPhase
import com.yule.lunar.ZodiacSign
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.Size
import java.time.Instant
import java.util.UUID

/** Corpo de POST /entries e PUT /entries/{id}. A Lua NÃO é enviada: o serviço calcula. */
data class EntryRequest(
    @field:NotBlank @field:Size(max = 200) val title: String,
    @field:Size(max = 50_000) val content: String = "",
    val mood: Mood? = null,
    /** Momento a que a entrada se refere. Se omitido, usa o instante do salvamento. */
    val entryDate: Instant? = null,
    @field:Size(max = 20) val tags: List<@Size(min = 1, max = 40) String> = emptyList(),
    @field:Size(max = 50) val grimoireRefs: List<UUID> = emptyList(),
)

/** Lua no momento da entrada. Os campos *Name trazem o texto pronto para a interface. */
data class MoonSnapshot(
    val phase: MoonPhase,
    val phaseName: String,
    val sign: ZodiacSign,
    val signName: String,
    /** 0 a 1 */
    val illumination: Double,
)

data class EntryResponse(
    val id: UUID,
    val entryDate: Instant,
    val title: String,
    val content: String,
    val mood: Mood?,
    val tags: List<String>,
    val grimoireRefs: List<UUID>,
    val moon: MoonSnapshot,
    val createdAt: Instant,
    val updatedAt: Instant,
) {
    companion object {
        fun from(e: Entry) = EntryResponse(
            id = e.id,
            entryDate = e.entryDate,
            title = e.title,
            content = e.content,
            mood = e.mood,
            tags = e.tags.map { it.name }.sorted(),
            grimoireRefs = e.grimoireRefs.toList(),
            moon = MoonSnapshot(e.moonPhase, e.moonPhase.label, e.moonSign, e.moonSign.label, e.moonIllumination),
            createdAt = e.createdAt,
            updatedAt = e.updatedAt,
        )
    }
}

/** Filtros de GET /entries. Todos opcionais e combináveis. */
data class EntryFilter(
    val tag: String? = null,
    val phase: MoonPhase? = null,
    val from: Instant? = null,
    val to: Instant? = null,
    val grimoireItem: UUID? = null,
)
