package com.yule.calendar.sabbat

import io.swagger.v3.oas.annotations.Operation
import io.swagger.v3.oas.annotations.security.SecurityRequirements
import io.swagger.v3.oas.annotations.tags.Tag
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.RequestParam
import org.springframework.web.bind.annotation.RestController
import java.time.LocalDate

@RestController
@Tag(name = "Roda do Ano")
class SabbatController(private val service: SabbatService, private val contents: SabbatContentRepository) {

    /** Ordem da Roda, a partir do ano-novo das bruxas. */
    private val wheelOrder = listOf("Samhain", "Yule", "Imbolc", "Ostara", "Beltane", "Litha", "Lughnasadh", "Mabon")

    @GetMapping("/sabbats/content")
    @SecurityRequirements
    @Operation(summary = "Significado e correspondências dos 8 sabbats, iguais nos dois hemisférios (público)")
    fun content(): List<SabbatContentResponse> =
        contents.findAll().sortedBy { wheelOrder.indexOf(it.name) }.map(SabbatContentResponse::of)

    @GetMapping("/sabbats")
    @SecurityRequirements
    @Operation(summary = "Os 8 sabbats de um ano, com datas calculadas (público)")
    fun ofYear(
        @RequestParam(required = false) year: Int?,
        @RequestParam(defaultValue = "SUL") hemisphere: Hemisphere,
    ) = service.ofYear(year ?: LocalDate.now().year, hemisphere)
}
