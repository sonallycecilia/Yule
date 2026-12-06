package com.yule.calendar.sabbat

import jakarta.persistence.Column
import jakarta.persistence.Entity
import jakarta.persistence.Id
import jakarta.persistence.Table
import org.springframework.data.jpa.repository.JpaRepository

/** Texto e correspondências de um sabbat (tabela semeada a partir de docs/conteudo/sabbats.md). Somente leitura. */
@Entity
@Table(name = "sabbat_content")
class SabbatContent(
    @Id val name: String,
    @Column(name = "also_called", nullable = false) val alsoCalled: String,
    @Column(nullable = false) val themes: String,
    @Column(nullable = false) val meaning: String,
    @Column(nullable = false) val colors: String,
    @Column(nullable = false) val herbs: String,
    @Column(nullable = false) val crystals: String,
    @Column(nullable = false) val symbols: String,
    @Column(nullable = false) val practices: String,
    @Column(name = "journal_prompt", nullable = false) val journalPrompt: String,
)

interface SabbatContentRepository : JpaRepository<SabbatContent, String>

/** Um item de correspondência, com a observação opcional que vinha entre parênteses. */
data class Correspondence(val name: String, val note: String?) {
    companion object {
        private val NOTE = Regex("""^(.*?)\s*\(([^()]*)\)$""")

        /** "Artemísia (sonhos e intuição)" → name "Artemísia", note "sonhos e intuição". */
        fun parse(line: String): Correspondence =
            NOTE.matchEntire(line.trim())?.let { Correspondence(it.groupValues[1], it.groupValues[2]) } ?: Correspondence(line.trim(), null)
    }
}

data class SabbatContentResponse(
    val name: String,
    val alsoCalled: List<String>,
    val themes: List<String>,
    /** Parágrafos, em ordem. */
    val meaning: List<String>,
    val colors: List<Correspondence>,
    val herbs: List<Correspondence>,
    val crystals: List<Correspondence>,
    val symbols: List<Correspondence>,
    val practices: List<Correspondence>,
    val journalPrompt: String,
) {
    companion object {
        private fun commaList(s: String) = s.split(',').map { it.trim() }.filter { it.isNotEmpty() }

        private fun items(s: String) = s.lines().map { it.trim() }.filter { it.isNotEmpty() }.map(Correspondence::parse)

        fun of(c: SabbatContent) = SabbatContentResponse(
            name = c.name,
            alsoCalled = commaList(c.alsoCalled),
            themes = commaList(c.themes),
            meaning = c.meaning.split(Regex("""\n\s*\n""")).map { it.trim() }.filter { it.isNotEmpty() },
            colors = items(c.colors),
            herbs = items(c.herbs),
            crystals = items(c.crystals),
            symbols = items(c.symbols),
            practices = items(c.practices),
            journalPrompt = c.journalPrompt,
        )
    }
}
