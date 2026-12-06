package com.yule.calendar.sabbat

import jakarta.persistence.Column
import jakarta.persistence.Embeddable
import jakarta.persistence.EmbeddedId
import jakarta.persistence.Entity
import jakarta.persistence.Table
import org.springframework.data.jpa.repository.JpaRepository
import java.io.Serializable
import java.time.LocalDate

/** Chave de sabbat_correspondences: um item por (slug, categoria, posição). */
@Embeddable
data class SabbatCorrespondenceId(
    @Column(nullable = false) val slug: String,
    @Column(nullable = false) val category: String,
    @Column(nullable = false) val position: Short,
) : Serializable

/** Um item de correspondência de um sabbat (derivado de sabbat_content pelas migrations). Somente leitura. */
@Entity
@Table(name = "sabbat_correspondences")
class SabbatCorrespondence(
    @EmbeddedId val id: SabbatCorrespondenceId,
    @Column(nullable = false) val value: String,
)

interface SabbatCorrespondenceRepository : JpaRepository<SabbatCorrespondence, SabbatCorrespondenceId> {
    fun findByIdSlug(slug: String): List<SabbatCorrespondence>
}

/** Um sabbat com a data no ano pedido, o significado e as correspondências por categoria (`GET /sabbats/{slug}`). */
data class SabbatDetailResponse(
    val slug: String,
    val name: String,
    val description: String,
    val hemisphere: Hemisphere,
    val kind: SabbatKind,
    val date: LocalDate,
    /** Parágrafos, em ordem. */
    val meaning: List<String>,
    /** Categoria (colors, herbs, crystals, symbols, practices) → itens em ordem. */
    val correspondences: Map<String, List<Correspondence>>,
) {
    companion object {
        /** Ordem das categorias na resposta; uma categoria desconhecida vai para o fim. */
        val CATEGORIES = listOf("colors", "herbs", "crystals", "symbols", "practices")

        fun of(s: Sabbat, date: LocalDate, items: List<SabbatCorrespondence>) = SabbatDetailResponse(
            slug = s.slug,
            name = s.name,
            description = s.description,
            hemisphere = s.hemisphere,
            kind = s.kind,
            date = date,
            meaning = s.meaning.split(Regex("""\n\s*\n""")).map { it.trim() }.filter { it.isNotEmpty() },
            correspondences = items
                .sortedWith(compareBy({ CATEGORIES.indexOf(it.id.category).let { i -> if (i < 0) Int.MAX_VALUE else i } }, { it.id.category }, { it.id.position }))
                .groupBy({ it.id.category }, { Correspondence.parse(it.value) }),
        )
    }
}
