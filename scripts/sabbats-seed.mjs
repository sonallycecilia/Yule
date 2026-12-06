#!/usr/bin/env node
// Gera a migration que semeia o conteúdo dos sabbats a partir de docs/conteudo/sabbats.md.
//   node scripts/sabbats-seed.mjs            → cria V<próximo>__sabbat_content.sql no calendar-service
//   node scripts/sabbats-seed.mjs --check    → só valida o .md, sem escrever nada
//
// Fluxo para mudar o texto: edite o .md, rode este script e suba o calendar-service
// (`docker compose up -d --build calendar-service`). A migration usa INSERT … ON CONFLICT DO UPDATE,
// então cada nova versão substitui o conteúdo anterior. Migrations já aplicadas nunca são editadas.
// Depois do upsert, a migration ressincroniza sabbats.meaning e sabbat_correspondences (derivados de
// sabbat_content, usados por GET /sabbats/{slug}) com o mesmo bloco SQL da V6.
// Se o .md não mudou desde a última migration gerada, nada é escrito.

import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const SOURCE = join(ROOT, 'docs/conteudo/sabbats.md')
const MIGRATIONS = join(ROOT, 'backend/services/calendar-service/src/main/resources/db/migration')
const SABBATS = ['Samhain', 'Yule', 'Imbolc', 'Ostara', 'Beltane', 'Litha', 'Lughnasadh', 'Mabon']
const CATEGORIES = { Cores: 'colors', Ervas: 'herbs', Cristais: 'crystals', 'Símbolos': 'symbols', 'Práticas': 'practices' }

const errors = []

function parseSabbat(name, body) {
  const field = (label) => body.match(new RegExp(`^\\*\\*${label}:\\*\\*\\s*(.+)$`, 'm'))?.[1].trim() ?? ''
  const section = (title) => {
    const m = body.match(new RegExp(`^### ${title}\\s*$([\\s\\S]*?)(?=^### |(?![\\s\\S]))`, 'm'))
    return m ? m[1].replace(/^---\s*$/gm, '').trim() : ''
  }

  const meaning = section('Significado').split(/\n\s*\n/).map((p) => p.replace(/\s*\n\s*/g, ' ').trim()).filter(Boolean)
  const row = {
    name,
    also_called: field('Também chamado'),
    themes: field('Temas'),
    meaning: meaning.join('\n\n'),
    journal_prompt: section('Para o diário').replace(/\s*\n\s*/g, ' '),
  }
  const corr = section('Correspondências')
  for (const [label, column] of Object.entries(CATEGORIES)) {
    const block = corr.match(new RegExp(`^\\*\\*${label}\\*\\*\\s*$([\\s\\S]*?)(?=^\\*\\*|(?![\\s\\S]))`, 'm'))?.[1] ?? ''
    row[column] = block.split('\n').map((l) => l.match(/^\s*-\s+(.+)$/)?.[1].trim()).filter(Boolean).join('\n')
  }

  if (meaning.length < 2 || meaning.length > 4) errors.push(`${name}: o significado tem ${meaning.length} parágrafos (precisa de 2 a 4)`)
  for (const [column, value] of Object.entries(row)) if (!value) errors.push(`${name}: "${column}" está vazio ou fora do formato`)
  return row
}

const md = readFileSync(SOURCE, 'utf8').replace(/\r\n/g, '\n')
const parts = md.split(/^## /m).slice(1).map((p) => {
  const nl = p.indexOf('\n')
  return { title: p.slice(0, nl).trim(), body: p.slice(nl + 1) }
})
const rows = SABBATS.map((name) => {
  const part = parts.find((p) => p.title === name)
  if (!part) { errors.push(`${name}: seção "## ${name}" não encontrada`); return null }
  return parseSabbat(name, part.body)
})

if (errors.length) {
  console.error(`✘ ${SOURCE} tem problemas:\n  ${errors.join('\n  ')}`)
  process.exit(1)
}
console.log(`✔ 8 sabbats lidos de docs/conteudo/sabbats.md`)
if (process.argv.includes('--check')) process.exit(0)

const sql = (s) => `'${s.replace(/'/g, "''")}'`
const columns = ['name', 'also_called', 'themes', 'meaning', 'colors', 'herbs', 'crystals', 'symbols', 'practices', 'journal_prompt']
const values = rows.map((r) => `    (${columns.map((c) => sql(r[c])).join(',\n     ')})`).join(',\n')
const body = `INSERT INTO sabbat_content (${columns.join(', ')}) VALUES\n${values}\nON CONFLICT (name) DO UPDATE SET\n${columns
  .slice(1).map((c) => `    ${c} = EXCLUDED.${c}`).join(',\n')};\n`

// Mesmo bloco da V6__sabbat_slug_and_correspondences.sql: mantém os derivados iguais a sabbat_content.
const sync = String.raw`
-- sincroniza sabbats.meaning e sabbat_correspondences a partir de sabbat_content
UPDATE sabbats s SET meaning = c.meaning FROM sabbat_content c WHERE c.name = s.name;
DELETE FROM sabbat_correspondences;
INSERT INTO sabbat_correspondences (slug, category, value, position)
SELECT lower(c.name), x.category, trim(t.value), t.ord::SMALLINT
FROM sabbat_content c
CROSS JOIN LATERAL (VALUES ('colors', c.colors), ('herbs', c.herbs), ('crystals', c.crystals),
                           ('symbols', c.symbols), ('practices', c.practices)) AS x(category, list)
CROSS JOIN LATERAL unnest(string_to_array(x.list, E'\n')) WITH ORDINALITY AS t(value, ord)
WHERE trim(t.value) <> '';
`

const files = readdirSync(MIGRATIONS).filter((f) => /^V\d+__.*\.sql$/.test(f))
const version = (f) => Number(f.match(/^V(\d+)__/)[1])
const lastContent = files.filter((f) => f.includes('sabbat_content_seed')).sort((a, b) => version(a) - version(b)).at(-1)
if (lastContent && readFileSync(join(MIGRATIONS, lastContent), 'utf8').replace(/\r\n/g, '\n').includes(body)) {
  console.log(`= O conteúdo não mudou desde ${lastContent}; nenhuma migration nova.`)
  process.exit(0)
}

const next = Math.max(0, ...files.map(version)) + 1
const file = `V${next}__sabbat_content_seed.sql`
const header = `-- calendar-service · schema "calendar"\n-- GERADO por scripts/sabbats-seed.mjs a partir de docs/conteudo/sabbats.md. Não edite à mão.\n\n`
writeFileSync(join(MIGRATIONS, file), header + body + sync)
console.log(`✔ Criada ${file}`)
