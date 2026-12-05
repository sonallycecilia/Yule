package com.yule.calendar.today

import com.yule.calendar.MoonEventDto
import com.yule.calendar.MoonNow
import com.yule.calendar.ritual.RitualResponse
import com.yule.calendar.ritual.RitualService
import com.yule.calendar.sabbat.Hemisphere
import com.yule.calendar.sabbat.NextSabbat
import com.yule.calendar.sabbat.SabbatDate
import com.yule.calendar.sabbat.SabbatService
import com.yule.common.security.userId
import com.yule.common.web.BadRequestException
import com.yule.lunar.Lunar
import io.swagger.v3.oas.annotations.Operation
import io.swagger.v3.oas.annotations.Parameter
import io.swagger.v3.oas.annotations.security.SecurityRequirements
import io.swagger.v3.oas.annotations.tags.Tag
import org.springframework.beans.factory.annotation.Value
import org.springframework.security.core.annotation.AuthenticationPrincipal
import org.springframework.security.oauth2.jwt.Jwt
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.RequestParam
import org.springframework.web.bind.annotation.RestController
import java.time.Instant
import java.time.LocalDate
import java.time.YearMonth
import java.time.ZoneId
import java.time.format.DateTimeParseException

data class TodayResponse(
    val date: LocalDate,
    val timezone: String,
    val moon: MoonNow,
    /** As próximas 4 fases principais. */
    val nextMoonEvents: List<MoonEventDto>,
    val nextSabbat: NextSabbat,
)

data class CalendarMonthResponse(
    /** AAAA-MM */
    val month: String,
    val hemisphere: Hemisphere,
    val moonEvents: List<MoonEventDto>,
    val sabbats: List<SabbatDate>,
    val rituals: List<RitualResponse>,
)

fun parseMonth(value: String): YearMonth = try {
    YearMonth.parse(value)
} catch (e: DateTimeParseException) {
    throw BadRequestException("Mês inválido: '$value'. Use AAAA-MM, ex.: 2026-12.")
}

@RestController
@Tag(name = "Hoje e calendário")
class TodayController(
    private val sabbats: SabbatService,
    private val rituals: RitualService,
    @Value("\${yule.timezone}") private val timezone: String,
) {
    private val zone = ZoneId.of(timezone)

    @GetMapping("/today")
    @SecurityRequirements
    @Operation(summary = "Dados da tela Hoje: Lua agora, próximas fases e próximo sabbat (público)")
    fun today(@RequestParam(defaultValue = "SUL") hemisphere: Hemisphere): TodayResponse {
        val now = Instant.now()
        return TodayResponse(
            date = LocalDate.now(zone),
            timezone = timezone,
            moon = MoonNow.from(Lunar.moonInfo(now)),
            nextMoonEvents = Lunar.nextMoonEvents(now, 4).map(MoonEventDto::from),
            nextSabbat = sabbats.next(LocalDate.now(zone), hemisphere),
        )
    }

    @GetMapping("/calendar")
    @Operation(
        summary = "Calendário de um mês: fases da Lua, sabbats e rituais do usuário. " +
            "As entradas do diário do mês vêm de GET /entries?from=…&to=…",
    )
    fun month(
        @AuthenticationPrincipal jwt: Jwt,
        @Parameter(description = "AAAA-MM, ex.: 2026-12") @RequestParam month: String,
        @RequestParam(defaultValue = "SUL") hemisphere: Hemisphere,
    ): CalendarMonthResponse {
        val ym = parseMonth(month)
        val start = ym.atDay(1)
        val end = ym.plusMonths(1).atDay(1)
        return CalendarMonthResponse(
            month = ym.toString(),
            hemisphere = hemisphere,
            moonEvents = Lunar.moonEventsBetween(start.atStartOfDay(zone).toInstant(), end.atStartOfDay(zone).toInstant())
                .map(MoonEventDto::from),
            sabbats = sabbats.between(start, end, hemisphere),
            rituals = rituals.list(jwt.userId, ym),
        )
    }
}
