package com.yule.diary.tag

import jakarta.persistence.Column
import jakarta.persistence.Entity
import jakarta.persistence.Id
import jakarta.persistence.Table
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.Query
import java.util.UUID

@Entity
@Table(name = "tags")
class Tag(
    @Id val id: UUID = UUID.randomUUID(),
    @Column(name = "user_id", nullable = false) val userId: UUID,
    @Column(nullable = false) val name: String,
)

interface TagCountView {
    fun getName(): String
    fun getCount(): Long
}

interface TagRepository : JpaRepository<Tag, UUID> {
    fun findByUserIdAndNameIn(userId: UUID, names: Collection<String>): List<Tag>

    @Query(
        nativeQuery = true,
        value = """
            SELECT t.name AS name, COUNT(et.entry_id) AS count
            FROM tags t LEFT JOIN entry_tags et ON et.tag_id = t.id
            WHERE t.user_id = :userId
            GROUP BY t.name
            ORDER BY t.name
        """,
    )
    fun countByUser(userId: UUID): List<TagCountView>
}
