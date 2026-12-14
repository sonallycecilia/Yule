#!/usr/bin/env node
// Teste de ponta a ponta da API pelo gateway. Pré-requisito: `docker compose up -d` rodando.
//   node scripts/smoke-test.mjs                 → usa http://localhost:8080
//   node scripts/smoke-test.mjs http://host:porta
//
// Cria um usuário descartável (e-mail aleatório) e passa por todos os serviços,
// imprimindo cada chamada e o que voltou. Serve também como exemplo vivo do fluxo da API.

const BASE = (process.argv[2] ?? 'http://localhost:8080').replace(/\/$/, '') + '/api'
let token = null
let failures = 0

async function call(method, path, { body, form, auth = true, expect } = {}) {
  const headers = {}
  if (auth && token) headers.Authorization = `Bearer ${token}`
  let payload
  if (form) payload = form
  else if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
    payload = JSON.stringify(body)
  }
  const res = await fetch(BASE + path, { method, headers, body: payload })
  const type = res.headers.get('content-type') ?? ''
  const data = type.includes('json') ? await res.json() : await res.arrayBuffer()
  const ok = expect ? res.status === expect : res.ok
  if (!ok) failures++
  console.log(`${ok ? '✔' : '✘'} ${method.padEnd(6)} ${path.padEnd(48)} → ${res.status}${expect && !ok ? ` (esperado ${expect})` : ''}`)
  if (!ok) console.log('   ', JSON.stringify(data))
  return data
}

function check(label, condition, detail = '') {
  if (!condition) failures++
  console.log(`  ${condition ? '✔' : '✘'} ${label}${detail ? ` — ${detail}` : ''}`)
}

const email = `teste-${Date.now()}@yule.test`
const password = `senha-${Math.random().toString(36).slice(2, 12)}`

console.log(`\nYule smoke test em ${BASE}\n`)

// ——— auth-service ———
console.log('auth-service')
const reg = await call('POST', '/auth/register', { body: { email, password, displayName: 'Teste' }, auth: false, expect: 201 })
token = reg.accessToken
check('register devolve access e refresh token', Boolean(reg.accessToken && reg.refreshToken))
await call('POST', '/auth/register', { body: { email, password, displayName: 'Teste' }, auth: false, expect: 409 })
await call('POST', '/auth/login', { body: { email, password: 'errada-123' }, auth: false, expect: 401 })
const login = await call('POST', '/auth/login', { body: { email, password }, auth: false })
const me = await call('GET', '/auth/me')
check('/auth/me é o usuário logado', me.email === email)
const refreshed = await call('POST', '/auth/refresh', { body: { refreshToken: login.refreshToken }, auth: false })
await call('POST', '/auth/refresh', { body: { refreshToken: login.refreshToken }, auth: false, expect: 401 })
check('refresh token só vale uma vez (rotação)', Boolean(refreshed.accessToken))
token = refreshed.accessToken

// ——— calendar-service (público) ———
console.log('\ncalendar-service')
const today = await call('GET', '/today', { auth: false })
check('Lua de hoje', Boolean(today.moon?.phaseName), `${today.moon.phaseName} em ${today.moon.signName}, ${Math.round(today.moon.illumination * 100)}%`)
check('próximo sabbat', Boolean(today.nextSabbat?.name), `${today.nextSabbat.name} em ${today.nextSabbat.date} (faltam ${today.nextSabbat.daysLeft} dias)`)
const sabbats = await call('GET', '/sabbats?year=2026', { auth: false })
check('8 sabbats no ano', sabbats.length === 8, sabbats.map((s) => `${s.name} ${s.date}`).join(', '))
check('GET /sabbats traz o slug', sabbats.every((s) => s.slug === s.name.toLowerCase()))
const litha = await call('GET', '/sabbats/litha?year=2026&hemisphere=SUL', { auth: false })
const cats = ['colors', 'herbs', 'crystals', 'symbols', 'practices']
check('sabbat pelo slug: data, significado e correspondências por categoria',
  litha.slug === 'litha' && litha.name === 'Litha' && litha.date === '2026-12-21' && litha.meaning.length >= 2 &&
    cats.every((c) => litha.correspondences[c]?.length > 0 && litha.correspondences[c].every((i) => i.name)),
  `${litha.date}, ${litha.meaning.length} parágrafos, ${cats.map((c) => `${c} ${litha.correspondences[c]?.length ?? 0}`).join(', ')}`)
const lithaNorte = await call('GET', '/sabbats/Litha?year=2026&hemisphere=NORTE', { auth: false })
check('slug em qualquer caixa e hemisfério norte', lithaNorte.slug === 'litha' && lithaNorte.date === '2026-06-21', lithaNorte.date)
await call('GET', '/sabbats/natal', { auth: false, expect: 404 })
const content = await call('GET', '/sabbats/content', { auth: false })
check('conteúdo dos 8 sabbats', content.length === 8 && content.every((c) => c.meaning.length >= 2 && c.meaning.length <= 4 && c.colors.length && c.herbs.length && c.crystals.length && c.symbols.length && c.practices.length),
  content.map((c) => `${c.name} (${c.meaning.length} parágrafos)`).join(', '))
await call('GET', '/sabbats/notes', { auth: false, expect: 401 })
await call('PUT', '/sabbats/notes/litha', { body: { text: 'Primeira percepção' } })
const note = await call('PUT', '/sabbats/notes/Litha', { body: { text: '  Senti o sol forte.  ' } })
check('nota do sabbat (nome em qualquer caixa, sem espaços nas pontas)', note.sabbat === 'Litha' && note.text === 'Senti o sol forte.', JSON.stringify(note))
const notes = await call('GET', '/sabbats/notes')
check('uma nota por sabbat', notes.length === 1, notes.map((n) => n.sabbat).join(', '))
await call('PUT', '/sabbats/notes/Natal', { body: { text: 'x' }, expect: 404 })
await call('PUT', '/sabbats/notes/Litha', { body: { text: '   ' }, expect: 400 })
await call('DELETE', '/sabbats/notes/Litha', { expect: 204 })
await call('DELETE', '/sabbats/notes/Litha', { expect: 404 })
await call('GET', '/calendar/items?month=2026-12', { auth: false, expect: 401 })

// ——— grimoire-service ———
console.log('\ngrimoire-service')
// PNG 1×1 transparente
const png = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII='), (c) => c.charCodeAt(0))
const form = new FormData()
form.append('file', new Blob([png], { type: 'image/png' }), 'selenita.png')
const file = await call('POST', '/files', { form, expect: 201 })
const selenita = await call('POST', '/grimoire', {
  expect: 201,
  body: {
    type: 'CRISTAL',
    name: 'Selenita',
    summary: 'Para limpar outros cristais e trazer clareza antes de dormir.',
    notes: 'Não molhar.',
    properties: [{ label: 'Elemento', value: 'Ar' }, { label: 'Chakra', value: 'Coronário' }],
    imageFileId: file.id,
  },
})
const luaCheia = await call('POST', '/grimoire', { expect: 201, body: { type: 'CORRESPONDENCIA', name: 'Lua Cheia' } })
await call('POST', `/grimoire/${selenita.id}/links`, { body: { targetId: luaCheia.id }, expect: 201 })
await call('POST', `/grimoire/${luaCheia.id}/links`, { body: { targetId: selenita.id }, expect: 409 })
const luaDetail = await call('GET', `/grimoire/${luaCheia.id}`)
check('ligação aparece nos dois sentidos', luaDetail.links.some((l) => l.id === selenita.id))
const cristais = await call('GET', '/grimoire?type=CRISTAL&q=selen')
check('busca por tipo e texto', cristais.length === 1 && cristais[0].name === 'Selenita')
const img = await call('GET', `/files/${file.id}`)
check('imagem baixada', img.byteLength === png.length, `${img.byteLength} bytes`)
await call('POST', '/grimoire', { body: { type: 'CRISTAL', name: '' }, expect: 400 })

// Fichas do grimório nos dias do calendário (calendar-service guarda só o id da ficha)
const pin = await call('POST', '/calendar/items', { body: { day: '2026-12-23', itemId: selenita.id, note: '  Lua cheia  ' }, expect: 201 })
check('ficha no dia (nota sem espaços nas pontas)', pin.day === '2026-12-23' && pin.itemId === selenita.id && pin.note === 'Lua cheia', JSON.stringify(pin))
await call('POST', '/calendar/items', { body: { day: '2026-12-23', itemId: selenita.id }, expect: 409 })
await call('POST', '/calendar/items', { body: { itemId: selenita.id }, expect: 400 })
const pins = await call('GET', '/calendar/items?month=2026-12')
check('fichas do mês', pins.length === 1 && pins[0].id === pin.id, pins.map((p) => p.day).join(', '))
check('outro mês vem vazio', (await call('GET', '/calendar/items?month=2027-01')).length === 0)
await call('GET', '/calendar/items?month=dezembro', { expect: 400 })
await call('DELETE', `/calendar/items/${pin.id}`, { expect: 204 })
await call('DELETE', `/calendar/items/${pin.id}`, { expect: 404 })

// ——— diary-service ———
console.log('\ndiary-service')
const entry = await call('POST', '/entries', {
  expect: 201,
  body: {
    title: 'Cristais na janela',
    content: 'Deixei a selenita carregando sob a lua.',
    mood: 'RADIANTE',
    entryDate: '2026-12-05T10:08:27Z',
    tags: ['Cristais', ' lua minguante '],
    grimoireRefs: [selenita.id],
  },
})
check('Lua calculada ao salvar', entry.moon?.phase === 'MINGUANTE' && entry.moon?.sign === 'ESCORPIAO', `${entry.moon.phaseName} em ${entry.moon.signName}`)
check('tags normalizadas', JSON.stringify(entry.tags) === JSON.stringify(['cristais', 'lua minguante']))
const cited = await call('GET', `/entries?grimoireItem=${selenita.id}`)
check('"Citado no diário" da ficha', cited.totalItems === 1)
const byTag = await call('GET', '/entries?tag=cristais&phase=MINGUANTE&from=2026-12-01&to=2026-12-31')
check('filtros combinados', byTag.items.length === 1)
const tags = await call('GET', '/tags')
check('tags com contagem', tags.length === 2 && tags.every((t) => t.count === 1))
await call('PUT', `/entries/${entry.id}`, { body: { ...entry, entryDate: '2026-12-23T22:00:00-03:00', tags: ['cristais'] } })
const updated = await call('GET', `/entries/${entry.id}`)
check('Lua recalculada ao mudar a data', updated.moon.phase === 'CHEIA', `${updated.moon.phaseName} em ${updated.moon.signName}`)

// ——— diary-service: diário do tarô ———
console.log('\ndiary-service (tiragens)')
const reading = await call('POST', '/readings', {
  expect: 201,
  body: {
    spread: 'tres-cartas',
    question: 'O que pede atenção?',
    readingDate: '2026-12-23T22:00:00-03:00',
    withReversed: true,
    shuffles: ['INTERCALAR', 'CORTAR'],
    cards: [
      { position: 1, card: 'ar18', reversed: false },
      { position: 2, card: 'cu03', reversed: true },
      { position: 3, card: 'pe10', reversed: false },
      { position: 4, card: 'ar17', reversed: false },
    ],
  },
})
check('tiragem com Lua e cartas em ordem', reading.moon?.phase === 'CHEIA' && reading.cards?.map((c) => c.card).join() === 'ar18,cu03,pe10,ar17',
  `${reading.moon?.phaseName}, ${reading.cards?.length} cartas`)
await call('POST', '/readings', { expect: 400, body: { spread: 'tres-cartas', cards: [{ position: 1, card: 'ar18' }, { position: 1, card: 'cu03' }] } })
await call('POST', '/readings', { expect: 400, body: { spread: 'carta-do-dia', cards: [{ position: 1, card: 'xx99' }] } })
const byCard = await call('GET', '/readings?card=cu03')
check('histórico filtrado por carta', byCard.totalItems === 1)
await call('PUT', `/readings/${reading.id}`, { body: { question: 'O que pede atenção agora?', notes: 'A Lua apareceu de novo.' } })
const readingAgain = await call('GET', `/readings/${reading.id}`)
check('pergunta e anotações editadas', readingAgain.notes === 'A Lua apareceu de novo.' && readingAgain.cards.length === 4)
await call('DELETE', `/readings/${reading.id}`, { expect: 204 })
await call('GET', `/readings/${reading.id}`, { expect: 404 })

// ——— calendar-service (com login) ———
console.log('\ncalendar-service (rituais)')
await call('POST', '/rituals', { expect: 201, body: { name: 'Banho de limpeza', ritualDate: '2026-12-23', intention: 'Fechar o ano', entryId: entry.id } })
const month = await call('GET', '/calendar?month=2026-12')
check('mês tem fases, sabbat e ritual', month.moonEvents.length >= 4 && month.sabbats.some((s) => s.name === 'Litha') && month.rituals.length === 1,
  `${month.moonEvents.length} fases, ${month.sabbats.map((s) => s.name).join(', ')}, ${month.rituals.length} ritual`)
await call('GET', '/calendar?month=dezembro', { expect: 400 })

// ——— Erros e segurança ———
console.log('\nerros')
const saved = token
token = null
await call('GET', '/entries', { expect: 401 })
token = 'token-invalido'
await call('GET', '/entries', { expect: 401 })
token = saved
await call('GET', '/entries/00000000-0000-0000-0000-000000000000', { expect: 404 })
await call('GET', '/nao-existe', { expect: 404 })

// ——— Limpeza ———
await call('DELETE', `/entries/${entry.id}`, { expect: 204 })
await call('DELETE', `/grimoire/${selenita.id}`, { expect: 204 })
await call('POST', '/auth/logout', { body: { refreshToken: refreshed.refreshToken }, auth: false, expect: 204 })

console.log(failures === 0 ? '\nTudo certo.\n' : `\n${failures} verificação(ões) falharam.\n`)
process.exit(failures === 0 ? 0 : 1)
