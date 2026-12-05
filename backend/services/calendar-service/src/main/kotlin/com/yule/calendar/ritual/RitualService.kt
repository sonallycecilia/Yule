package com.yule.calendar.ritual

import com.yule.common.web.NotFoundException
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.time.Instant
import java.time.YearMonth
import java.util.UUID

@Service
class RitualService(private val rituals: RitualRepository) {

    @Transactional(readOnly = true)
    fun list(userId: UUID, month: YearMonth?): List<RitualResponse> =
        (if (month == null) rituals.findByUserIdOrderByRitualDateDesc(userId)
        else rituals.findByUserIdAndRitualDateBetweenOrderByRitualDate(userId, month.atDay(1), month.atEndOfMonth()))
            .map(RitualResponse::from)

    @Transactional(readOnly = true)
    fun get(userId: UUID, id: UUID) = RitualResponse.from(find(userId, id))

    @Transactional
    fun create(userId: UUID, req: RitualRequest) = RitualResponse.from(
        rituals.save(
            Ritual(
                userId = userId,
                name = req.name.trim(),
                ritualDate = req.ritualDate!!,
                intention = req.intention.trim(),
                materials = req.materials.trim(),
                notes = req.notes.trim(),
                entryId = req.entryId,
            ),
        ),
    )

    @Transactional
    fun update(userId: UUID, id: UUID, req: RitualRequest): RitualResponse {
        val r = find(userId, id).apply {
            name = req.name.trim()
            ritualDate = req.ritualDate!!
            intention = req.intention.trim()
            materials = req.materials.trim()
            notes = req.notes.trim()
            entryId = req.entryId
            updatedAt = Instant.now()
        }
        return RitualResponse.from(r)
    }

    @Transactional
    fun delete(userId: UUID, id: UUID) = rituals.delete(find(userId, id))

    private fun find(userId: UUID, id: UUID) = rituals.findByIdAndUserId(id, userId) ?: throw NotFoundException("Ritual não encontrado.")
}
