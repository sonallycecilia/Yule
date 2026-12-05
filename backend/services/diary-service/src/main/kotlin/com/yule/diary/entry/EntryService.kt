package com.yule.diary.entry

import com.yule.common.web.NotFoundException
import com.yule.common.web.PageResponse
import com.yule.diary.tag.Tag
import com.yule.diary.tag.TagRepository
import com.yule.lunar.Lunar
import jakarta.persistence.criteria.Predicate
import org.springframework.data.domain.PageRequest
import org.springframework.data.domain.Sort
import org.springframework.data.jpa.domain.Specification
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.time.Instant
import java.util.UUID

@Service
class EntryService(
    private val entries: EntryRepository,
    private val tags: TagRepository,
) {
    @Transactional(readOnly = true)
    fun list(userId: UUID, filter: EntryFilter, page: Int, size: Int): PageResponse<EntryResponse> {
        val pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "entryDate"))
        return PageResponse.from(entries.findAll(spec(userId, filter), pageable), EntryResponse::from)
    }

    @Transactional(readOnly = true)
    fun get(userId: UUID, id: UUID) = EntryResponse.from(find(userId, id))

    @Transactional
    fun create(userId: UUID, req: EntryRequest): EntryResponse {
        val date = req.entryDate ?: Instant.now()
        val moon = Lunar.moonInfo(date)
        val entry = Entry(
            userId = userId,
            entryDate = date,
            title = req.title.trim(),
            content = req.content.trim(),
            mood = req.mood,
            moonPhase = moon.phase,
            moonSign = moon.sign,
            moonIllumination = moon.illumination,
            tags = resolveTags(userId, req.tags),
            grimoireRefs = req.grimoireRefs.toMutableSet(),
        )
        return EntryResponse.from(entries.save(entry))
    }

    @Transactional
    fun update(userId: UUID, id: UUID, req: EntryRequest): EntryResponse {
        val entry = find(userId, id)
        entry.entryDate = req.entryDate ?: entry.entryDate
        val moon = Lunar.moonInfo(entry.entryDate)
        entry.apply {
            title = req.title.trim()
            content = req.content.trim()
            mood = req.mood
            moonPhase = moon.phase
            moonSign = moon.sign
            moonIllumination = moon.illumination
            tags = resolveTags(userId, req.tags)
            grimoireRefs = req.grimoireRefs.toMutableSet()
            updatedAt = Instant.now()
        }
        return EntryResponse.from(entry)
    }

    @Transactional
    fun delete(userId: UUID, id: UUID) = entries.delete(find(userId, id))

    private fun find(userId: UUID, id: UUID) =
        entries.findByIdAndUserId(id, userId) ?: throw NotFoundException("Entrada não encontrada.")

    /** Normaliza os nomes (minúsculas, sem espaços nas pontas) e cria as tags que ainda não existem. */
    private fun resolveTags(userId: UUID, names: List<String>): MutableSet<Tag> {
        val wanted = names.map { it.trim().lowercase() }.filter { it.isNotEmpty() }.toSet()
        if (wanted.isEmpty()) return mutableSetOf()
        val existing = tags.findByUserIdAndNameIn(userId, wanted)
        val created = (wanted - existing.map { it.name }.toSet()).map { tags.save(Tag(userId = userId, name = it)) }
        return (existing + created).toMutableSet()
    }

    private fun spec(userId: UUID, f: EntryFilter) = Specification<Entry> { root, _, cb ->
        val p = mutableListOf<Predicate>(cb.equal(root.get<UUID>("userId"), userId))
        f.phase?.let { p += cb.equal(root.get<Any>("moonPhase"), it) }
        f.from?.let { p += cb.greaterThanOrEqualTo(root.get("entryDate"), it) }
        f.to?.let { p += cb.lessThan(root.get("entryDate"), it) }
        f.tag?.let { p += cb.equal(root.join<Entry, Tag>("tags").get<String>("name"), it.trim().lowercase()) }
        f.grimoireItem?.let { p += cb.equal(root.join<Entry, UUID>("grimoireRefs"), it) }
        cb.and(*p.toTypedArray())
    }
}
