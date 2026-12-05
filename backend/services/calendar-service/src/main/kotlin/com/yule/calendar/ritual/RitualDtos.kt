package com.yule.calendar.ritual

import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.NotNull
import jakarta.validation.constraints.Size
import java.time.Instant
import java.time.LocalDate
import java.util.UUID

/** Corpo de POST /rituals e PUT /rituals/{id}. */
data class RitualRequest(
    @field:NotBlank @field:Size(max = 120) val name: String,
    @field:NotNull val ritualDate: LocalDate?,
    @field:Size(max = 300) val intention: String = "",
    @field:Size(max = 5_000) val materials: String = "",
    @field:Size(max = 50_000) val notes: String = "",
    /** Entrada do diário relacionada (id do diary-service), opcional. */
    val entryId: UUID? = null,
)

data class RitualResponse(
    val id: UUID,
    val name: String,
    val ritualDate: LocalDate,
    val intention: String,
    val materials: String,
    val notes: String,
    val entryId: UUID?,
    val createdAt: Instant,
    val updatedAt: Instant,
) {
    companion object {
        fun from(r: Ritual) = RitualResponse(r.id, r.name, r.ritualDate, r.intention, r.materials, r.notes, r.entryId, r.createdAt, r.updatedAt)
    }
}
