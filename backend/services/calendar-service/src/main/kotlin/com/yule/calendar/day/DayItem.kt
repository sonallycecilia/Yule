package com.yule.calendar.day

import com.yule.calendar.today.parseMonth
import com.yule.common.security.userId
import com.yule.common.web.ConflictException
import com.yule.common.web.NotFoundException
import io.swagger.v3.oas.annotations.Operation
import io.swagger.v3.oas.annotations.Parameter
import io.swagger.v3.oas.annotations.tags.Tag
import jakarta.persistence.Column
import jakarta.persistence.Entity
import jakarta.persistence.Id
import jakarta.persistence.Table
import jakarta.validation.Valid
import jakarta.validation.constraints.NotNull
import jakarta.validation.constraints.Size
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.http.HttpStatus
import org.springframework.security.core.annotation.AuthenticationPrincipal
import org.springframework.security.oauth2.jwt.Jwt
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import org.springframework.web.bind.annotation.DeleteMapping
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RequestParam
import org.springframework.web.bind.annotation.ResponseStatus
import org.springframework.web.bind.annotation.RestController
import java.time.Instant
import java.time.LocalDate
import java.util.UUID

/** Uma ficha do grimório colocada num dia do calendário. */
@Entity
@Table(name = "day_items")
class DayItem(
    @Id val id: UUID = UUID.randomUUID(),
    @Column(name = "user_id", nullable = false) val userId: UUID,
    @Column(nullable = false) val day: LocalDate,
    /** Id da ficha no grimoire-service (sem FK). */
    @Column(name = "item_id", nullable = false) val itemId: UUID,
    @Column(nullable = false) val note: String = "",
    @Column(name = "created_at", nullable = false, updatable = false) val createdAt: Instant = Instant.now(),
)

interface DayItemRepository : JpaRepository<DayItem, UUID> {
    fun findByIdAndUserId(id: UUID, userId: UUID): DayItem?
    fun findByUserIdAndDayBetweenOrderByDayAscCreatedAtAsc(userId: UUID, from: LocalDate, to: LocalDate): List<DayItem>
    fun existsByUserIdAndDayAndItemId(userId: UUID, day: LocalDate, itemId: UUID): Boolean
}

/** Corpo de POST /calendar/items. */
data class DayItemRequest(
    @field:NotNull val day: LocalDate?,
    @field:NotNull val itemId: UUID?,
    @field:Size(max = 300) val note: String = "",
)

data class DayItemResponse(val id: UUID, val day: LocalDate, val itemId: UUID, val note: String, val createdAt: Instant) {
    companion object {
        fun from(d: DayItem) = DayItemResponse(d.id, d.day, d.itemId, d.note, d.createdAt)
    }
}

@Service
class DayItemService(private val items: DayItemRepository) {

    @Transactional(readOnly = true)
    fun month(userId: UUID, month: String): List<DayItemResponse> {
        val ym = parseMonth(month)
        return items.findByUserIdAndDayBetweenOrderByDayAscCreatedAtAsc(userId, ym.atDay(1), ym.atEndOfMonth()).map(DayItemResponse::from)
    }

    @Transactional
    fun add(userId: UUID, req: DayItemRequest): DayItemResponse {
        if (items.existsByUserIdAndDayAndItemId(userId, req.day!!, req.itemId!!)) {
            throw ConflictException("Essa ficha já está neste dia.")
        }
        return DayItemResponse.from(items.save(DayItem(userId = userId, day = req.day, itemId = req.itemId, note = req.note.trim())))
    }

    @Transactional
    fun remove(userId: UUID, id: UUID) =
        items.delete(items.findByIdAndUserId(id, userId) ?: throw NotFoundException("Essa ficha não está no calendário."))
}

@RestController
@RequestMapping("/calendar/items")
@Tag(name = "Hoje e calendário")
class DayItemController(private val service: DayItemService) {

    @GetMapping
    @Operation(summary = "Fichas do grimório colocadas nos dias de um mês")
    fun month(
        @AuthenticationPrincipal jwt: Jwt,
        @Parameter(description = "AAAA-MM, ex.: 2026-12") @RequestParam month: String,
    ) = service.month(jwt.userId, month)

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Coloca uma ficha do grimório num dia")
    fun add(@AuthenticationPrincipal jwt: Jwt, @Valid @RequestBody req: DayItemRequest) = service.add(jwt.userId, req)

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Tira a ficha do dia (a ficha continua no grimório)")
    fun remove(@AuthenticationPrincipal jwt: Jwt, @PathVariable id: UUID) = service.remove(jwt.userId, id)
}
