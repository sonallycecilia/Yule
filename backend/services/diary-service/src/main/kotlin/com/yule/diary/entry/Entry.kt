package com.yule.diary.entry

import com.yule.diary.tag.Tag
import com.yule.lunar.MoonPhase
import com.yule.lunar.ZodiacSign
import jakarta.persistence.CollectionTable
import jakarta.persistence.Column
import jakarta.persistence.ElementCollection
import jakarta.persistence.Entity
import jakarta.persistence.EnumType
import jakarta.persistence.Enumerated
import jakarta.persistence.Id
import jakarta.persistence.JoinColumn
import jakarta.persistence.JoinTable
import jakarta.persistence.ManyToMany
import jakarta.persistence.Table
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.JpaSpecificationExecutor
import java.time.Instant
import java.util.UUID

enum class Mood { CALMA, INTUITIVA, CANSADA, INQUIETA, RADIANTE }

@Entity
@Table(name = "entries")
class Entry(
    @Id val id: UUID = UUID.randomUUID(),
    @Column(name = "user_id", nullable = false) val userId: UUID,
    @Column(name = "entry_date", nullable = false) var entryDate: Instant,
    @Column(nullable = false) var title: String,
    @Column(nullable = false) var content: String,
    @Enumerated(EnumType.STRING) var mood: Mood? = null,
    @Enumerated(EnumType.STRING) @Column(name = "moon_phase", nullable = false) var moonPhase: MoonPhase,
    @Enumerated(EnumType.STRING) @Column(name = "moon_sign", nullable = false) var moonSign: ZodiacSign,
    @Column(name = "moon_illumination", nullable = false) var moonIllumination: Double,

    @ManyToMany
    @JoinTable(
        name = "entry_tags",
        joinColumns = [JoinColumn(name = "entry_id")],
        inverseJoinColumns = [JoinColumn(name = "tag_id")],
    )
    var tags: MutableSet<Tag> = mutableSetOf(),

    @ElementCollection
    @CollectionTable(name = "entry_grimoire_refs", joinColumns = [JoinColumn(name = "entry_id")])
    @Column(name = "grimoire_item_id")
    var grimoireRefs: MutableSet<UUID> = mutableSetOf(),

    @Column(name = "created_at", nullable = false, updatable = false) val createdAt: Instant = Instant.now(),
    @Column(name = "updated_at", nullable = false) var updatedAt: Instant = Instant.now(),
)

interface EntryRepository : JpaRepository<Entry, UUID>, JpaSpecificationExecutor<Entry> {
    fun findByIdAndUserId(id: UUID, userId: UUID): Entry?
}
