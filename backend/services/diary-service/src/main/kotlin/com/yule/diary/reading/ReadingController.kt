package com.yule.diary.reading

import com.yule.common.security.userId
import com.yule.common.web.BadRequestException
import com.yule.common.web.PageResponse
import io.swagger.v3.oas.annotations.Operation
import io.swagger.v3.oas.annotations.Parameter
import io.swagger.v3.oas.annotations.tags.Tag
import jakarta.validation.Valid
import org.springframework.http.HttpStatus
import org.springframework.security.core.annotation.AuthenticationPrincipal
import org.springframework.security.oauth2.jwt.Jwt
import org.springframework.web.bind.annotation.DeleteMapping
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.PutMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RequestParam
import org.springframework.web.bind.annotation.ResponseStatus
import org.springframework.web.bind.annotation.RestController
import java.util.UUID

@RestController
@RequestMapping("/readings")
@Tag(name = "Tiragens de tarô")
class ReadingController(private val service: ReadingService) {

    @GetMapping
    @Operation(summary = "Lista as tiragens salvas (mais recentes primeiro), com filtros opcionais")
    fun list(
        @AuthenticationPrincipal jwt: Jwt,
        @Parameter(description = "Id da tiragem, ex.: cruz-celta") @RequestParam(required = false) spread: String?,
        @Parameter(description = "Só tiragens em que esta carta saiu, ex.: ar17") @RequestParam(required = false) card: String?,
        @RequestParam(defaultValue = "0") page: Int,
        @RequestParam(defaultValue = "20") size: Int,
    ): PageResponse<ReadingResponse> {
        if (page < 0 || size !in 1..100) throw BadRequestException("Use page ≥ 0 e size entre 1 e 100.")
        if (card != null && !Regex(CARD_CODE).matches(card)) throw BadRequestException("card não é o código de uma carta.")
        return service.list(jwt.userId, spread, card, page, size)
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Salva uma tiragem; fase, signo e iluminação da Lua são calculados a partir de readingDate")
    fun create(@AuthenticationPrincipal jwt: Jwt, @Valid @RequestBody req: ReadingRequest) = service.create(jwt.userId, req)

    @GetMapping("/{id}")
    @Operation(summary = "Detalhe de uma tiragem")
    fun get(@AuthenticationPrincipal jwt: Jwt, @PathVariable id: UUID) = service.get(jwt.userId, id)

    @PutMapping("/{id}")
    @Operation(summary = "Muda a pergunta e as anotações (as cartas não mudam)")
    fun update(@AuthenticationPrincipal jwt: Jwt, @PathVariable id: UUID, @Valid @RequestBody req: ReadingUpdate) =
        service.update(jwt.userId, id, req)

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Apaga a tiragem")
    fun delete(@AuthenticationPrincipal jwt: Jwt, @PathVariable id: UUID) = service.delete(jwt.userId, id)
}
