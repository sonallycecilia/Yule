package com.yule.calendar.sabbat

import jakarta.persistence.Column
import jakarta.persistence.Entity
import jakarta.persistence.EnumType
import jakarta.persistence.Enumerated
import jakarta.persistence.Id
import jakarta.persistence.Table
import org.springframework.data.jpa.repository.JpaRepository

enum class Hemisphere { SUL, NORTE }

enum class SabbatKind { FIXO, SOLAR }

/** Regra de um sabbat (linha da tabela semeada pela migration). Somente leitura. */
@Entity
@Table(name = "sabbats")
class Sabbat(
    @Id val id: Short,
    @Column(nullable = false) val slug: String,
    @Column(nullable = false) val name: String,
    @Enumerated(EnumType.STRING) @Column(nullable = false) val hemisphere: Hemisphere,
    @Enumerated(EnumType.STRING) @Column(nullable = false) val kind: SabbatKind,
    val month: Short?,
    val day: Short?,
    @Column(name = "solar_longitude") val solarLongitude: Double?,
    @Column(nullable = false) val description: String,
    /** Parágrafos separados por linha em branco. Cópia de sabbat_content.meaning, mantida pelas migrations. */
    @Column(nullable = false) val meaning: String,
)

interface SabbatRepository : JpaRepository<Sabbat, Short> {
    fun findByHemisphere(hemisphere: Hemisphere): List<Sabbat>
    fun findBySlugAndHemisphere(slug: String, hemisphere: Hemisphere): Sabbat?
}
