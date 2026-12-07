package com.yule.grimoire.item

import jakarta.persistence.AttributeConverter
import jakarta.persistence.Column
import jakarta.persistence.Convert
import jakarta.persistence.Converter
import jakarta.persistence.Entity
import jakarta.persistence.EnumType
import jakarta.persistence.Enumerated
import jakarta.persistence.Id
import jakarta.persistence.Table
import org.hibernate.annotations.ColumnTransformer
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.Query
import tools.jackson.module.kotlin.jacksonObjectMapper
import tools.jackson.module.kotlin.readValue
import java.time.Instant
import java.util.UUID

enum class ItemType(val label: String) {
    CRISTAL("Cristal"), ERVA("Erva"), TAROT("Tarô"), DEIDADE("Deidade"), RITUAL("Ritual"), CORRESPONDENCIA("Correspondência"), CROCHE("Crochê")
}

/** Um card de propriedade da ficha: rótulo + valor ("Elemento" → "Ar"). */
data class Property(val label: String, val value: String)

@Entity
@Table(name = "items")
class GrimoireItem(
    @Id val id: UUID = UUID.randomUUID(),
    @Column(name = "user_id", nullable = false) val userId: UUID,
    @Enumerated(EnumType.STRING) @Column(nullable = false) var type: ItemType,
    @Column(nullable = false) var name: String,
    @Column(nullable = false) var summary: String = "",
    @Column(nullable = false) var notes: String = "",

    @Convert(converter = PropertiesConverter::class)
    @ColumnTransformer(write = "?::jsonb")
    @Column(nullable = false, columnDefinition = "jsonb")
    var properties: List<Property> = emptyList(),

    @Column(name = "image_file_id") var imageFileId: UUID? = null,
    @Column(name = "created_at", nullable = false, updatable = false) val createdAt: Instant = Instant.now(),
    @Column(name = "updated_at", nullable = false) var updatedAt: Instant = Instant.now(),
)

/** Guarda a lista de propriedades como JSON na coluna jsonb. */
@Converter
class PropertiesConverter : AttributeConverter<List<Property>, String> {
    override fun convertToDatabaseColumn(attribute: List<Property>?): String = mapper.writeValueAsString(attribute ?: emptyList<Property>())
    override fun convertToEntityAttribute(dbData: String?): List<Property> = if (dbData.isNullOrBlank()) emptyList() else mapper.readValue(dbData)

    private companion object {
        val mapper = jacksonObjectMapper()
    }
}

interface GrimoireItemRepository : JpaRepository<GrimoireItem, UUID> {
    fun findByIdAndUserId(id: UUID, userId: UUID): GrimoireItem?

    @Query(
        """
        SELECT i FROM GrimoireItem i
        WHERE i.userId = :userId
          AND (:type IS NULL OR i.type = :type)
          AND (:q = '' OR LOWER(i.name) LIKE LOWER(CONCAT('%', :q, '%')) OR LOWER(i.summary) LIKE LOWER(CONCAT('%', :q, '%')))
        ORDER BY i.name
        """,
    )
    fun search(userId: UUID, type: ItemType?, q: String): List<GrimoireItem>
}
