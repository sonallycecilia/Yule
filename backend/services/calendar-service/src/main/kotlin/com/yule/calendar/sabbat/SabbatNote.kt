package com.yule.calendar.sabbat

import com.yule.common.security.userId
import com.yule.common.web.NotFoundException
import io.swagger.v3.oas.annotations.Operation
import io.swagger.v3.oas.annotations.tags.Tag
import jakarta.persistence.Column
import jakarta.persistence.Entity
import jakarta.persistence.Id
import jakarta.persistence.Table
import jakarta.validation.Valid
import jakarta.validation.constraints.NotBlank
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
import org.springframework.web.bind.annotation.PutMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.ResponseStatus
import org.springframework.web.bind.annotation.RestController
import java.time.Instant
import java.util.UUID

/** Nota pessoal de uma conta sobre um sabbat. Uma por conta e sabbat. */
@Entity
@Table(name = "sabbat_notes")
class SabbatNote(
    @Id val id: UUID = UUID.randomUUID(),
    @Column(name = "user_id", nullable = false) val userId: UUID,
    @Column(name = "sabbat_name", nullable = false) val sabbatName: String,
    @Column(nullable = false) var text: String,
    @Column(name = "created_at", nullable = false, updatable = false) val createdAt: Instant = Instant.now(),
    @Column(name = "updated_at", nullable = false) var updatedAt: Instant = Instant.now(),
)

interface SabbatNoteRepository : JpaRepository<SabbatNote, UUID> {
    fun findByUserId(userId: UUID): List<SabbatNote>
    fun findByUserIdAndSabbatName(userId: UUID, sabbatName: String): SabbatNote?
}

/** Corpo de PUT /sabbats/notes/{sabbat}. */
data class SabbatNoteRequest(@field:NotBlank @field:Size(max = 50_000) val text: String)

data class SabbatNoteResponse(val sabbat: String, val text: String, val createdAt: Instant, val updatedAt: Instant) {
    companion object {
        fun from(n: SabbatNote) = SabbatNoteResponse(n.sabbatName, n.text, n.createdAt, n.updatedAt)
    }
}

@Service
class SabbatNoteService(private val notes: SabbatNoteRepository, private val contents: SabbatContentRepository) {

    @Transactional(readOnly = true)
    fun list(userId: UUID) = notes.findByUserId(userId).map(SabbatNoteResponse::from)

    @Transactional
    fun save(userId: UUID, sabbat: String, req: SabbatNoteRequest): SabbatNoteResponse {
        val name = canonical(sabbat)
        val note = notes.findByUserIdAndSabbatName(userId, name)?.apply {
            text = req.text.trim()
            updatedAt = Instant.now()
        } ?: SabbatNote(userId = userId, sabbatName = name, text = req.text.trim())
        return SabbatNoteResponse.from(notes.save(note))
    }

    @Transactional
    fun delete(userId: UUID, sabbat: String) {
        val note = notes.findByUserIdAndSabbatName(userId, canonical(sabbat))
            ?: throw NotFoundException("Você ainda não tem nota sobre $sabbat.")
        notes.delete(note)
    }

    /** Aceita o nome em qualquer caixa ("litha") e devolve o nome oficial ("Litha"). */
    private fun canonical(sabbat: String): String =
        contents.findAll().firstOrNull { it.name.equals(sabbat, ignoreCase = true) }?.name
            ?: throw NotFoundException("Sabbat desconhecido: '$sabbat'.")
}

@RestController
@RequestMapping("/sabbats/notes")
@Tag(name = "Roda do Ano")
class SabbatNoteController(private val service: SabbatNoteService) {

    @GetMapping
    @Operation(summary = "Suas notas sobre os sabbats")
    fun list(@AuthenticationPrincipal jwt: Jwt) = service.list(jwt.userId)

    @PutMapping("/{sabbat}")
    @Operation(summary = "Cria ou substitui a sua nota sobre um sabbat")
    fun save(@AuthenticationPrincipal jwt: Jwt, @PathVariable sabbat: String, @Valid @RequestBody req: SabbatNoteRequest) =
        service.save(jwt.userId, sabbat, req)

    @DeleteMapping("/{sabbat}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Apaga a sua nota sobre um sabbat")
    fun delete(@AuthenticationPrincipal jwt: Jwt, @PathVariable sabbat: String) = service.delete(jwt.userId, sabbat)
}
