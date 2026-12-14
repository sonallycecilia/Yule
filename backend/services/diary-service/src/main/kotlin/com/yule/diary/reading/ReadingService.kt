package com.yule.diary.reading

import com.yule.common.web.BadRequestException
import com.yule.common.web.NotFoundException
import com.yule.common.web.PageResponse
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
class ReadingService(private val readings: ReadingRepository) {

    @Transactional(readOnly = true)
    fun list(userId: UUID, spread: String?, card: String?, page: Int, size: Int): PageResponse<ReadingResponse> {
        val pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "readingDate"))
        return PageResponse.from(readings.findAll(spec(userId, spread, card), pageable), ReadingResponse::from)
    }

    @Transactional(readOnly = true)
    fun get(userId: UUID, id: UUID) = ReadingResponse.from(find(userId, id))

    @Transactional
    fun create(userId: UUID, req: ReadingRequest): ReadingResponse {
        // As posições vão de 1 a N, sem buraco, e nenhuma carta se repete numa tiragem.
        val positions = req.cards.map { it.position }.sorted()
        if (positions != (1..req.cards.size).toList()) throw BadRequestException("As posições das cartas devem ir de 1 a ${req.cards.size}, sem repetir.")
        if (req.cards.map { it.card }.toSet().size != req.cards.size) throw BadRequestException("Uma carta não pode sair duas vezes na mesma tiragem.")

        val date = req.readingDate ?: Instant.now()
        val moon = Lunar.moonInfo(date)
        val reading = Reading(
            userId = userId,
            readingDate = date,
            spread = req.spread,
            question = req.question.trim(),
            notes = req.notes.trim(),
            withReversed = req.withReversed,
            shuffles = req.shuffles.joinToString(",") { it.name },
            moonPhase = moon.phase,
            moonSign = moon.sign,
            moonIllumination = moon.illumination,
            // Sem invertidas, nenhuma carta fica marcada como invertida.
            cards = req.cards.sortedBy { it.position }.map { ReadingCard(it.position, it.card, req.withReversed && it.reversed) }.toMutableList(),
        )
        return ReadingResponse.from(readings.save(reading))
    }

    @Transactional
    fun update(userId: UUID, id: UUID, req: ReadingUpdate): ReadingResponse {
        val reading = find(userId, id)
        reading.question = req.question.trim()
        reading.notes = req.notes.trim()
        reading.updatedAt = Instant.now()
        return ReadingResponse.from(reading)
    }

    @Transactional
    fun delete(userId: UUID, id: UUID) = readings.delete(find(userId, id))

    private fun find(userId: UUID, id: UUID) =
        readings.findByIdAndUserId(id, userId) ?: throw NotFoundException("Tiragem não encontrada.")

    private fun spec(userId: UUID, spread: String?, card: String?) = Specification<Reading> { root, query, cb ->
        val p = mutableListOf<Predicate>(cb.equal(root.get<UUID>("userId"), userId))
        spread?.let { p += cb.equal(root.get<String>("spread"), it) }
        card?.let {
            p += cb.equal(root.join<Reading, ReadingCard>("cards").get<String>("cardCode"), it)
            query?.distinct(true)
        }
        cb.and(*p.toTypedArray())
    }
}
