package com.yule.calendar.sabbat

import com.yule.lunar.Lunar
import org.springframework.beans.factory.annotation.Value
import org.springframework.stereotype.Service
import java.time.LocalDate
import java.time.ZoneId
import java.time.temporal.ChronoUnit

/** Um sabbat com a data concreta num ano. */
data class SabbatDate(val name: String, val description: String, val date: LocalDate, val kind: SabbatKind)

data class NextSabbat(val name: String, val description: String, val date: LocalDate, val daysLeft: Long)

@Service
class SabbatService(
    private val sabbats: SabbatRepository,
    @Value("\${yule.timezone}") timezone: String,
) {
    private val zone = ZoneId.of(timezone)

    fun ofYear(year: Int, hemisphere: Hemisphere): List<SabbatDate> =
        sabbats.findByHemisphere(hemisphere).map { SabbatDate(it.name, it.description, dateIn(it, year), it.kind) }.sortedBy { it.date }

    fun between(from: LocalDate, toExclusive: LocalDate, hemisphere: Hemisphere): List<SabbatDate> =
        (from.year..toExclusive.year).flatMap { ofYear(it, hemisphere) }.filter { !it.date.isBefore(from) && it.date.isBefore(toExclusive) }

    /** Próximo sabbat a partir de [today] (inclusive). */
    fun next(today: LocalDate, hemisphere: Hemisphere): NextSabbat {
        val s = (ofYear(today.year, hemisphere) + ofYear(today.year + 1, hemisphere)).first { !it.date.isBefore(today) }
        return NextSabbat(s.name, s.description, s.date, ChronoUnit.DAYS.between(today, s.date))
    }

    private fun dateIn(s: Sabbat, year: Int): LocalDate = when (s.kind) {
        SabbatKind.FIXO -> LocalDate.of(year, s.month!!.toInt(), s.day!!.toInt())
        SabbatKind.SOLAR -> Lunar.solarLongitudeCrossing(year, s.solarLongitude!!).atZone(zone).toLocalDate()
    }
}
