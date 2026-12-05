package com.yule.grimoire.file

import jakarta.persistence.Column
import jakarta.persistence.Entity
import jakarta.persistence.Id
import jakarta.persistence.Table
import org.springframework.data.jpa.repository.JpaRepository
import java.time.Instant
import java.util.UUID

@Entity
@Table(name = "files")
class StoredFile(
    @Id val id: UUID = UUID.randomUUID(),
    @Column(name = "user_id", nullable = false) val userId: UUID,
    @Column(name = "original_name", nullable = false) val originalName: String,
    @Column(name = "content_type", nullable = false) val contentType: String,
    @Column(name = "size_bytes", nullable = false) val sizeBytes: Long,
    @Column(name = "storage_path", nullable = false) val storagePath: String,
    @Column(name = "created_at", nullable = false, updatable = false) val createdAt: Instant = Instant.now(),
)

interface StoredFileRepository : JpaRepository<StoredFile, UUID> {
    fun findByIdAndUserId(id: UUID, userId: UUID): StoredFile?
}
