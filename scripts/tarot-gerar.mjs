#!/usr/bin/env node
// Gera frontend/src/data/tarot.json a partir de docs/conteudo/tarot.md.
//   node scripts/tarot-gerar.mjs            → valida o .md e reescreve o JSON
//   node scripts/tarot-gerar.mjs --check    → só valida (o .md, as imagens e se o JSON está em dia), sem escrever
//
// Fluxo para mudar o texto: edite o .md, rode este script e reconstrua o front
// (`docker compose up -d --build web`). O conteúdo é o mesmo para todo mundo e não muda com o uso,
// então fica no front (e vai junto no app, sem rede), não no banco.
// As imagens ficam em frontend/public/img/tarot/<código>.webp; o script confere se cada uma existe.

import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const SOURCE = join(ROOT, 'docs/conteudo/tarot.md')
const OUTPUT = join(ROOT, 'frontend/src/data/tarot.json')
const IMAGES = join(ROOT, 'frontend/public/img/tarot')
const SUITS = { wa: 'paus', cu: 'copas', sw: 'espadas', pe: 'ouros' }

// A ordem esperada: os 22 Maiores, depois cada naipe do Ás (01) ao Rei (14).
const CODES = [
  ...Array.from({ length: 22 }, (_, i) => `ar${String(i).padStart(2, '0')}`),
  ...Object.keys(SUITS).flatMap((s) => Array.from({ length: 14 }, (_, i) => `${s}${String(i + 1).padStart(2, '0')}`)),
]

const errors = []

function parseCard(name, body) {
  const field = (label) => body.match(new RegExp(`^\\*\\*${label}:\\*\\*\\s*(.+)$`, 'm'))?.[1].trim() ?? ''
  const section = (title) => {
    const m = body.match(new RegExp(`^### ${title}\\s*$([\\s\\S]*?)(?=^### |(?![\\s\\S]))`, 'm'))
    if (!m) return ''
    return m[1]
      .replace(/^---\s*$/gm, '')
      .split(/\n\s*\n/)
      .map((p) => p.replace(/\s*\n\s*/g, ' ').trim())
      .filter(Boolean)
      .join('\n\n')
  }

  const code = field('Código')
  const keywords = field('Palavras-chave').split(',').map((k) => k.trim()).filter(Boolean)
  const card = {
    code,
    name,
    arcana: code.startsWith('ar') ? 'maior' : 'menor',
    number: Number(code.slice(2)),
    suit: SUITS[code.slice(0, 2)] ?? null,
    keywords,
    scene: section('Na imagem'),
    upright: section('Significado'),
    reversed: section('Invertida'),
  }

  if (!/^(ar|wa|cu|sw|pe)\d\d$/.test(code)) errors.push(`${name}: código "${code}" fora do formato`)
  if (keywords.length < 3 || keywords.length > 6) errors.push(`${name}: ${keywords.length} palavras-chave (precisa de 3 a 6)`)
  for (const k of ['scene', 'upright', 'reversed']) if (!card[k]) errors.push(`${name}: seção "${k}" vazia ou fora do formato`)
  if (!existsSync(join(IMAGES, `${code}.webp`))) errors.push(`${name}: falta a imagem frontend/public/img/tarot/${code}.webp`)
  return card
}

const md = readFileSync(SOURCE, 'utf8').replace(/\r\n/g, '\n')
// As cartas começam depois do primeiro "---"; as seções "## " antes dele são a introdução do arquivo.
const cardsPart = md.slice(md.indexOf('\n---\n'))
const cards = cardsPart.split(/^## /m).slice(1).map((p) => {
  const nl = p.indexOf('\n')
  return parseCard(p.slice(0, nl).trim(), p.slice(nl + 1))
})

const codes = cards.map((c) => c.code)
if (codes.join() !== CODES.join()) {
  const missing = CODES.filter((c) => !codes.includes(c))
  const extra = codes.filter((c) => !CODES.includes(c))
  const dup = codes.filter((c, i) => codes.indexOf(c) !== i)
  if (missing.length) errors.push(`faltam as cartas ${missing.join(', ')}`)
  if (extra.length) errors.push(`códigos desconhecidos: ${extra.join(', ')}`)
  if (dup.length) errors.push(`códigos repetidos: ${dup.join(', ')}`)
  if (!missing.length && !extra.length && !dup.length) errors.push('as cartas estão fora de ordem (Maiores 0–21, depois Paus, Copas, Espadas, Ouros, do Ás ao Rei)')
}
const names = cards.map((c) => c.name)
const dupNames = names.filter((n, i) => names.indexOf(n) !== i)
if (dupNames.length) errors.push(`nomes repetidos: ${dupNames.join(', ')}`)

if (errors.length) {
  console.error(`✘ ${SOURCE} tem problemas:\n  ${errors.join('\n  ')}`)
  process.exit(1)
}

const json = `${JSON.stringify(cards, null, 2)}\n`
const current = existsSync(OUTPUT) ? readFileSync(OUTPUT, 'utf8') : ''
console.log(`✔ ${cards.length} cartas lidas de docs/conteudo/tarot.md, todas com imagem`)

if (process.argv.includes('--check')) {
  if (current !== json) {
    console.error('✘ frontend/src/data/tarot.json está desatualizado. Rode `npm run tarot:gerar`.')
    process.exit(1)
  }
  process.exit(0)
}
if (current === json) {
  console.log('= frontend/src/data/tarot.json já estava em dia, nada mudou')
} else {
  writeFileSync(OUTPUT, json)
  console.log('✔ frontend/src/data/tarot.json reescrito')
}
