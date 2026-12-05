package com.yule.calendar.ritual

import jakarta.persistence.Column
import jakarta.persistence.Entity
import jakarta.persistence.Id
import jakarta.persistence.Table
import org.springframework.data.jpa.repository.JpaRepository
import java.time.Instant
import java.time.LocalDate
import java.util.UUID

@Entity
@Table(name = "rituals")
class Ritual(
    @Id val id: UUID = UUID.randomUUID(),
    @Column(name = "user_id", nullable = false) val userId: UUID,
    @Column(nullable = false) var name: String,
    @Column(name = "ritual_date", nullable = false) var ritualDate: LocalDate,
    @Column(nullable = false) var intention: String = "",
    @Column(nullable = false) var materials: String = "",
    @Column(nullable = false) var notes: String = "",
    @Column(name = "entry_id") var entryId: UUID? = null,
    @Column(name = "created_at", nullable = false, updatable = false) val createdAt: Instant = Instant.now(),
    @Column(name = "updated_at", nullable = false) var updatedAt: Instant = Instant.now(),
)

interface RitualRepository : JpaRepository<Ritual, UUID> {
    fun findByIdAndUserId(id: UUID, userId: UUID): Ritual?
    fun findByUserIdOrderByRitualDateDesc(userId: UUID): List<Ritual>
    fun findByUserIdAndRitualDateBetweenOrderByRitualDate(userId: UUID, from: LocalDate, to: LocalDate): List<Ritual>
}
