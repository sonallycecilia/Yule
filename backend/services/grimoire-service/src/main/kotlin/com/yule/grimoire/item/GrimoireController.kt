package com.yule.grimoire.item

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
@RequestMapping("/grimoire")
@Tag(name = "Grimório")
class GrimoireController(private val service: GrimoireService) {

    @GetMapping
    @Operation(summary = "Lista as fichas em ordem alfabética, com filtro por tipo e busca por texto")
    fun search(
        @AuthenticationPrincipal jwt: Jwt,
        @RequestParam(required = false) type: ItemType?,
        @Parameter(description = "Busca no nome e no resumo") @RequestParam(required = false) q: String?,
    ) = service.search(jwt.userId, type, q)

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Cria uma ficha")
    fun create(@AuthenticationPrincipal jwt: Jwt, @Valid @RequestBody req: ItemRequest) = service.create(jwt.userId, req)

    @GetMapping("/{id}")
    @Operation(summary = "Ficha completa, com as fichas ligadas. \"Citado no diário\" vem de GET /entries?grimoireItem={id}")
    fun get(@AuthenticationPrincipal jwt: Jwt, @PathVariable id: UUID) = service.get(jwt.userId, id)

    @PutMapping("/{id}")
    @Operation(summary = "Substitui os dados da ficha")
    fun update(@AuthenticationPrincipal jwt: Jwt, @PathVariable id: UUID, @Valid @RequestBody req: ItemRequest) =
        service.update(jwt.userId, id, req)

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Apaga a ficha e as ligações dela")
    fun delete(@AuthenticationPrincipal jwt: Jwt, @PathVariable id: UUID) = service.delete(jwt.userId, id)

    @PostMapping("/{id}/links")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Liga esta ficha a outra (a ligação vale nos dois sentidos)")
    fun link(@AuthenticationPrincipal jwt: Jwt, @PathVariable id: UUID, @Valid @RequestBody req: LinkRequest) =
        service.link(jwt.userId, id, req.targetId!!)

    @DeleteMapping("/{id}/links/{targetId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Desfaz a ligação entre duas fichas")
    fun unlink(@AuthenticationPrincipal jwt: Jwt, @PathVariable id: UUID, @PathVariable targetId: UUID) =
        service.unlink(jwt.userId, id, targetId)
}
