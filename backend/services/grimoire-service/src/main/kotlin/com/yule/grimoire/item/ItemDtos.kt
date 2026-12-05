package com.yule.grimoire.item

import jakarta.validation.Valid
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.NotNull
import jakarta.validation.constraints.Size
import java.time.Instant
import java.util.UUID

data class PropertyDto(
    @field:NotBlank @field:Size(max = 40) val label: String,
    @field:Size(max = 120) val value: String,
)

/** Corpo de POST /grimoire e PUT /grimoire/{id}. */
data class ItemRequest(
    @field:NotNull val type: ItemType?,
    @field:NotBlank @field:Size(max = 120) val name: String,
    @field:Size(max = 300) val summary: String = "",
    @field:Size(max = 50_000) val notes: String = "",
    @field:Valid @field:Size(max = 12) val properties: List<PropertyDto> = emptyList(),
    /** Id devolvido por POST /files. */
    val imageFileId: UUID? = null,
)

/** Versão curta, usada em listas e em "Ligado a". */
data class ItemSummary(
    val id: UUID,
    val type: ItemType,
    val typeName: String,
    val name: String,
    val summary: String,
    val imageUrl: String?,
)

data class ItemDetail(
    val id: UUID,
    val type: ItemType,
    val typeName: String,
    val name: String,
    val summary: String,
    val notes: String,
    val properties: List<PropertyDto>,
    val imageFileId: UUID?,
    val imageUrl: String?,
    /** Fichas ligadas a esta (nos dois sentidos). */
    val links: List<ItemSummary>,
    val createdAt: Instant,
    val updatedAt: Instant,
)

data class LinkRequest(@field:NotNull val targetId: UUID?)

internal fun imageUrl(fileId: UUID?) = fileId?.let { "/api/files/$it" }

internal fun GrimoireItem.toSummary() = ItemSummary(id, type, type.label, name, summary, imageUrl(imageFileId))
