package com.yule.diary.reading

import com.yule.lunar.MoonPhase
import com.yule.lunar.ZodiacSign
import jakarta.persistence.CollectionTable
import jakarta.persistence.Column
import jakarta.persistence.ElementCollection
import jakarta.persistence.Embeddable
import jakarta.persistence.Entity
import jakarta.persistence.EnumType
import jakarta.persistence.Enumerated
import jakarta.persistence.Id
import jakarta.persistence.JoinColumn
import jakarta.persistence.OrderBy
import jakarta.persistence.Table
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.JpaSpecificationExecutor
import java.time.Instant
import java.util.UUID

/** Os jeitos de embaralhar do frontend (Aleatório, Intercalar, Por cima, Cortar, Lavar na mesa). */
enum class ShuffleMethod { ALEATORIO, INTERCALAR, POR_CIMA, CORTAR, LAVAR }

/** Uma tiragem de tarô guardada no diário do tarô. As cartas não mudam depois de salvas. */
@Entity
@Table(name = "readings")
class Reading(
    @Id val id: UUID = UUID.randomUUID(),
    @Column(name = "user_id", nullable = false) val userId: UUID,
    @Column(name = "reading_date", nullable = false) val readingDate: Instant,
    @Column(nullable = false) val spread: String,
    @Column(nullable = false) var question: String = "",
    @Column(nullable = false) var notes: String = "",
    @Column(name = "with_reversed", nullable = false) val withReversed: Boolean,
    /** Jeitos de embaralhar, em ordem, separados por vírgula (ex.: "INTERCALAR,INTERCALAR,CORTAR"). */
    @Column(nullable = false) val shuffles: String = "",
    @Enumerated(EnumType.STRING) @Column(name = "moon_phase", nullable = false) val moonPhase: MoonPhase,
    @Enumerated(EnumType.STRING) @Column(name = "moon_sign", nullable = false) val moonSign: ZodiacSign,
    @Column(name = "moon_illumination", nullable = false) val moonIllumination: Double,

    @ElementCollection
    @CollectionTable(name = "reading_cards", joinColumns = [JoinColumn(name = "reading_id")])
    @OrderBy("position")
    val cards: MutableList<ReadingCard> = mutableListOf(),

    @Column(name = "created_at", nullable = false, updatable = false) val createdAt: Instant = Instant.now(),
    @Column(name = "updated_at", nullable = false) var updatedAt: Instant = Instant.now(),
)

/** A carta de uma posição da tiragem. */
@Embeddable
class ReadingCard(
    @Column(nullable = false) val position: Int,
    @Column(name = "card_code", nullable = false) val cardCode: String,
    @Column(nullable = false) val reversed: Boolean,
)

interface ReadingRepository : JpaRepository<Reading, UUID>, JpaSpecificationExecutor<Reading> {
    fun findByIdAndUserId(id: UUID, userId: UUID): Reading?
}
