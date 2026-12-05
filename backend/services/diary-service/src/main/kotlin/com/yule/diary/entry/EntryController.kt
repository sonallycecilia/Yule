package com.yule.diary.entry

import com.yule.common.security.userId
import com.yule.common.web.BadRequestException
import com.yule.common.web.PageResponse
import com.yule.lunar.MoonPhase
import io.swagger.v3.oas.annotations.Operation
import io.swagger.v3.oas.annotations.Parameter
import io.swagger.v3.oas.annotations.tags.Tag
import jakarta.validation.Valid
import org.springframework.beans.factory.annotation.Value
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
import java.time.LocalDate
import java.time.ZoneId
import java.util.UUID

@RestController
@RequestMapping("/entries")
@Tag(name = "Entradas do diário")
class EntryController(
    private val service: EntryService,
    @Value("\${yule.timezone}") timezone: String,
) {
    private val zone = ZoneId.of(timezone)

    @GetMapping
    @Operation(summary = "Lista as entradas (mais recentes primeiro), com filtros opcionais")
    fun list(
        @AuthenticationPrincipal jwt: Jwt,
        @Parameter(description = "Nome da tag, ex.: sonhos") @RequestParam(required = false) tag: String?,
        @Parameter(description = "Fase da Lua na entrada") @RequestParam(required = false) phase: MoonPhase?,
        @Parameter(description = "Data inicial (inclusiva), AAAA-MM-DD") @RequestParam(required = false) from: LocalDate?,
        @Parameter(description = "Data final (inclusiva), AAAA-MM-DD") @RequestParam(required = false) to: LocalDate?,
        @Parameter(description = "Só entradas que citam esta ficha do grimório") @RequestParam(required = false) grimoireItem: UUID?,
        @RequestParam(defaultValue = "0") page: Int,
        @RequestParam(defaultValue = "20") size: Int,
    ): PageResponse<EntryResponse> {
        if (page < 0 || size !in 1..100) throw BadRequestException("Use page ≥ 0 e size entre 1 e 100.")
        val filter = EntryFilter(
            tag = tag,
            phase = phase,
            from = from?.atStartOfDay(zone)?.toInstant(),
            to = to?.plusDays(1)?.atStartOfDay(zone)?.toInstant(),
            grimoireItem = grimoireItem,
        )
        return service.list(jwt.userId, filter, page, size)
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Cria uma entrada; fase, signo e iluminação da Lua são calculados a partir de entryDate")
    fun create(@AuthenticationPrincipal jwt: Jwt, @Valid @RequestBody req: EntryRequest) = service.create(jwt.userId, req)

    @GetMapping("/{id}")
    @Operation(summary = "Detalhe de uma entrada")
    fun get(@AuthenticationPrincipal jwt: Jwt, @PathVariable id: UUID) = service.get(jwt.userId, id)

    @PutMapping("/{id}")
    @Operation(summary = "Substitui os dados da entrada (a Lua é recalculada)")
    fun update(@AuthenticationPrincipal jwt: Jwt, @PathVariable id: UUID, @Valid @RequestBody req: EntryRequest) =
        service.update(jwt.userId, id, req)

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Apaga a entrada")
    fun delete(@AuthenticationPrincipal jwt: Jwt, @PathVariable id: UUID) = service.delete(jwt.userId, id)
}
