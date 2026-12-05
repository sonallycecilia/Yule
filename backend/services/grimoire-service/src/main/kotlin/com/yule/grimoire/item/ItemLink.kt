package com.yule.grimoire.item

import jakarta.persistence.Column
import jakarta.persistence.Entity
import jakarta.persistence.Id
import jakarta.persistence.Table
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.Query
import java.time.Instant
import java.util.UUID

@Entity
@Table(name = "item_links")
class ItemLink(
    @Id val id: UUID = UUID.randomUUID(),
    @Column(name = "user_id", nullable = false) val userId: UUID,
    @Column(name = "from_item_id", nullable = false) val fromItemId: UUID,
    @Column(name = "to_item_id", nullable = false) val toItemId: UUID,
    @Column(name = "created_at", nullable = false, updatable = false) val createdAt: Instant = Instant.now(),
)

interface ItemLinkRepository : JpaRepository<ItemLink, UUID> {
    /** Ligações nos dois sentidos. */
    @Query("SELECT l FROM ItemLink l WHERE l.fromItemId = :itemId OR l.toItemId = :itemId")
    fun findAllTouching(itemId: UUID): List<ItemLink>

    @Query(
        """SELECT l FROM ItemLink l
           WHERE (l.fromItemId = :a AND l.toItemId = :b) OR (l.fromItemId = :b AND l.toItemId = :a)""",
    )
    fun findBetween(a: UUID, b: UUID): List<ItemLink>
}
