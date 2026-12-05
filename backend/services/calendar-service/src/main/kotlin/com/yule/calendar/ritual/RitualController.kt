package com.yule.calendar.ritual

import com.yule.calendar.today.parseMonth
import com.yule.common.security.userId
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
@RequestMapping("/rituals")
@Tag(name = "Rituais")
class RitualController(private val service: RitualService) {

    @GetMapping
    @Operation(summary = "Lista os rituais (todos, ou só os de um mês)")
    fun list(
        @AuthenticationPrincipal jwt: Jwt,
        @Parameter(description = "Mês no formato AAAA-MM") @RequestParam(required = false) month: String?,
    ) = service.list(jwt.userId, month?.let(::parseMonth))

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Registra um ritual")
    fun create(@AuthenticationPrincipal jwt: Jwt, @Valid @RequestBody req: RitualRequest) = service.create(jwt.userId, req)

    @GetMapping("/{id}")
    @Operation(summary = "Detalhe de um ritual")
    fun get(@AuthenticationPrincipal jwt: Jwt, @PathVariable id: UUID) = service.get(jwt.userId, id)

    @PutMapping("/{id}")
    @Operation(summary = "Substitui os dados do ritual")
    fun update(@AuthenticationPrincipal jwt: Jwt, @PathVariable id: UUID, @Valid @RequestBody req: RitualRequest) =
        service.update(jwt.userId, id, req)

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Apaga o ritual")
    fun delete(@AuthenticationPrincipal jwt: Jwt, @PathVariable id: UUID) = service.delete(jwt.userId, id)
}
