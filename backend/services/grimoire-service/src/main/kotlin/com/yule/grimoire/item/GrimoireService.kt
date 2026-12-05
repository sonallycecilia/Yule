package com.yule.grimoire.item

import com.yule.common.web.BadRequestException
import com.yule.common.web.ConflictException
import com.yule.common.web.NotFoundException
import com.yule.grimoire.file.StoredFileRepository
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.time.Instant
import java.util.UUID

@Service
class GrimoireService(
    private val items: GrimoireItemRepository,
    private val links: ItemLinkRepository,
    private val files: StoredFileRepository,
) {
    @Transactional(readOnly = true)
    fun search(userId: UUID, type: ItemType?, q: String?) = items.search(userId, type, q?.trim().orEmpty()).map { it.toSummary() }

    @Transactional(readOnly = true)
    fun get(userId: UUID, id: UUID) = detail(find(userId, id))

    @Transactional
    fun create(userId: UUID, req: ItemRequest): ItemDetail {
        checkImage(userId, req.imageFileId)
        val item = items.save(
            GrimoireItem(
                userId = userId,
                type = req.type!!,
                name = req.name.trim(),
                summary = req.summary.trim(),
                notes = req.notes.trim(),
                properties = req.properties.map { Property(it.label.trim(), it.value.trim()) },
                imageFileId = req.imageFileId,
            ),
        )
        return detail(item)
    }

    @Transactional
    fun update(userId: UUID, id: UUID, req: ItemRequest): ItemDetail {
        checkImage(userId, req.imageFileId)
        val item = find(userId, id).apply {
            type = req.type!!
            name = req.name.trim()
            summary = req.summary.trim()
            notes = req.notes.trim()
            properties = req.properties.map { Property(it.label.trim(), it.value.trim()) }
            imageFileId = req.imageFileId
            updatedAt = Instant.now()
        }
        return detail(item)
    }

    @Transactional
    fun delete(userId: UUID, id: UUID) = items.delete(find(userId, id))

    @Transactional
    fun link(userId: UUID, id: UUID, targetId: UUID): ItemDetail {
        if (id == targetId) throw BadRequestException("Uma ficha não pode ser ligada a ela mesma.")
        val item = find(userId, id)
        find(userId, targetId)
        if (links.findBetween(id, targetId).isNotEmpty()) throw ConflictException("Essas fichas já estão ligadas.")
        links.save(ItemLink(userId = userId, fromItemId = id, toItemId = targetId))
        return detail(item)
    }

    @Transactional
    fun unlink(userId: UUID, id: UUID, targetId: UUID) {
        find(userId, id)
        val existing = links.findBetween(id, targetId)
        if (existing.isEmpty()) throw NotFoundException("Essas fichas não estão ligadas.")
        links.deleteAll(existing)
    }

    private fun find(userId: UUID, id: UUID) = items.findByIdAndUserId(id, userId) ?: throw NotFoundException("Ficha não encontrada.")

    private fun checkImage(userId: UUID, fileId: UUID?) {
        if (fileId != null && files.findByIdAndUserId(fileId, userId) == null) throw BadRequestException("Imagem $fileId não encontrada.")
    }

    private fun detail(item: GrimoireItem): ItemDetail {
        val otherIds = links.findAllTouching(item.id).map { if (it.fromItemId == item.id) it.toItemId else it.fromItemId }
        val linked = items.findAllById(otherIds).sortedBy { it.name }.map { it.toSummary() }
        return ItemDetail(
            id = item.id,
            type = item.type,
            typeName = item.type.label,
            name = item.name,
            summary = item.summary,
            notes = item.notes,
            properties = item.properties.map { PropertyDto(it.label, it.value) },
            imageFileId = item.imageFileId,
            imageUrl = imageUrl(item.imageFileId),
            links = linked,
            createdAt = item.createdAt,
            updatedAt = item.updatedAt,
        )
    }
}
