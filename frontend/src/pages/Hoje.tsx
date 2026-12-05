import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { LogOut, Search } from 'lucide-react'
import Button from '../components/Button.tsx'
import Card from '../components/Card.tsx'
import EntryCard, { entryMeta } from '../components/EntryCard.tsx'
import MoonPhase from '../components/MoonPhase.tsx'
import { Carregando, ErroApi } from '../components/Status.tsx'
import Textarea from '../components/Textarea.tsx'
import ThemeToggle from '../components/ThemeToggle.tsx'
import { useEntries, useSaveEntry } from '../api/queries.ts'
import { EVENT_SHAPE, PHASE_NAMES, getMoonInfo, nextMoonEvents, nextSabbat } from '../lib/lunar.ts'
import { countdown, dayMonth, hourMinute, longDate, onWeekday, shortDate } from '../lib/format.ts'
import { useAuth } from '../state/AuthContext.tsx'

export default function Hoje() {
  // A Lua de hoje é calculada no próprio aparelho (mesmo algoritmo do backend): aparece na hora, mesmo offline.
  const now = useMemo(() => new Date(), [])
  const moon = useMemo(() => getMoonInfo(now), [now])
  const events = useMemo(() => nextMoonEvents(now, 4), [now])
  const sabbat = useMemo(() => nextSabbat(now), [now])
  const { logout } = useAuth()
  const recent = useEntries({ size: 3 })
  const entries = recent.data?.items ?? []

  const pct = Math.round(moon.illumination * 100)
  const phaseName = PHASE_NAMES[moon.phase]
  const moonLabel = `${phaseName}, ${pct}% iluminada`
  // A próxima fase principal que não seja a atual.
  const next = events.find((e) => e.phase !== moon.phase) ?? events[0]
  const nextName = PHASE_NAMES[next.phase]

  return (
    <>
      {/* ——— Celular ——— */}
      <main className="flex flex-col gap-6 px-4 pt-6 pb-4 md:hidden">
        <div className="flex items-center justify-between">
          <span className="font-serif text-[28px] font-semibold leading-8">Yule</span>
          <div className="flex">
            <ThemeToggle appearance="nu" />
            <Link to="/grimorio" aria-label="Buscar no grimório" className="flex h-11 w-11 items-center justify-center text-nevoa hover:text-luar">
              <Search size={22} strokeWidth={1.75} aria-hidden="true" />
            </Link>
            <button type="button" onClick={logout} aria-label="Sair" className="flex h-11 w-11 items-center justify-center text-nevoa hover:text-luar">
              <LogOut size={22} strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="flex flex-col items-center gap-3 text-center">
          <MoonPhase illumination={moon.illumination} waxing={moon.waxing} size={120} surface="noite" outline label={moonLabel} />
          <p className="rotulo">{longDate(now)}</p>
          <h1 className="font-serif text-titulo">
            {phaseName}
            <br />
            em {moon.sign}
          </h1>
          <p className="text-corpo-pequeno text-nevoa">
            {pct}% iluminada · {nextName} {onWeekday(next.date)}
          </p>
        </div>

        <Card className="flex items-center justify-between gap-3">
          <div>
            <p className="rotulo">Próximo sabbat</p>
            <p className="mt-1 font-serif text-subtitulo text-ouro">
              {sabbat.name} · {shortDate(sabbat.date)}
            </p>
          </div>
          <span className="whitespace-nowrap rounded-full bg-ametista-suave px-3 py-1 text-corpo-pequeno">
            {sabbat.daysLeft === 0 ? 'Hoje' : sabbat.daysLeft === 1 ? 'Amanhã' : `${sabbat.daysLeft} dias`}
          </span>
        </Card>

        <Link to="/nova-entrada" className="flex flex-col gap-2 rounded-md bg-noite-elevada p-4 text-luar">
          <span className="font-serif text-subtitulo">Como foi sua noite?</span>
          <span className="rounded-sm border border-contorno px-3 py-2.5 text-corpo-pequeno text-nevoa">Toque para escrever…</span>
        </Link>

        {entries[0] && (
          <div className="flex flex-col gap-2">
            <p className="rotulo">Última entrada</p>
            <Link to={`/diario/${entries[0].id}`} className="border-t border-linha pt-2 text-luar">
              <p className="font-semibold">{entries[0].title}</p>
              <p className="text-corpo-pequeno text-nevoa">{entryMeta(entries[0])}</p>
            </Link>
          </div>
        )}
        <ErroApi error={recent.error} />
      </main>

      {/* ——— Site ——— */}
      <main className="mx-auto hidden max-w-[1120px] flex-col gap-12 px-8 pt-12 pb-16 md:flex">
        <section className="flex flex-wrap items-stretch gap-8">
          <div className="flex min-w-0 flex-[999_1_560px] flex-wrap items-center gap-8">
            <MoonPhase illumination={moon.illumination} waxing={moon.waxing} size={160} surface="noite" outline label={moonLabel} />
            <div className="min-w-0 flex-[1_1_320px]">
              <p className="rotulo mb-2">{longDate(now)}</p>
              <h1 className="font-serif text-display">
                {phaseName} em {moon.sign}
              </h1>
              <p className="mt-3 text-nevoa">
                {pct}% iluminada · {nextName} {onWeekday(next.date)}, {dayMonth(next.date)}, às {hourMinute(next.date)}
              </p>
            </div>
          </div>
          <Card className="flex flex-[1_1_280px] flex-col gap-2 p-6">
            <p className="rotulo">Próximo sabbat</p>
            <p className="font-serif text-titulo text-ouro">{sabbat.name}</p>
            <p className="text-corpo-pequeno">
              {sabbat.description} · {dayMonth(sabbat.date)}
            </p>
            <p className="text-corpo-pequeno text-nevoa">{countdown(sabbat.daysLeft)}</p>
          </Card>
        </section>

        <QuickEntry />

        <section className="flex flex-col gap-4">
          <h2 className="font-serif text-titulo">Próximas fases</h2>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {events.map((ev) => {
              const full = ev.phase === 'cheia'
              return (
                <Card key={ev.date.toISOString()} tone={full ? 'destaque' : 'padrao'} className="flex items-center gap-3">
                  <MoonPhase {...EVENT_SHAPE[ev.phase]} size={32} surface={full ? 'ametista-suave' : 'noite-elevada'} goldFull />
                  <div>
                    <p className="font-semibold">{PHASE_NAMES[ev.phase]}</p>
                    <p className="text-corpo-pequeno text-nevoa">
                      {shortDate(ev.date)} · {ev.sign}
                    </p>
                  </div>
                </Card>
              )
            })}
          </div>
        </section>

        <section className="flex flex-col gap-4">
          <div className="flex flex-wrap items-baseline justify-between gap-4">
            <h2 className="font-serif text-titulo">Últimas entradas</h2>
            <Link to="/diario" className="text-corpo-pequeno font-semibold text-ametista hover:text-luar">
              Ver todo o diário
            </Link>
          </div>
          {recent.isPending && <Carregando />}
          <ErroApi error={recent.error} />
          {recent.isSuccess && entries.length === 0 && (
            <p className="text-nevoa">Seu diário ainda está em branco. A primeira entrada pode ser a de hoje.</p>
          )}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
            {entries.map((e) => (
              <EntryCard key={e.id} entry={e} />
            ))}
          </div>
        </section>
      </main>
    </>
  )
}

/** “Como foi sua noite?”: escreve direto no diário sem sair da tela. */
function QuickEntry() {
  const save = useSaveEntry()
  const [text, setText] = useState('')
  const saved = save.isSuccess && !text

  function submit() {
    const content = text.trim()
    if (!content) return
    const firstWords = content.split(/\s+/).slice(0, 5).join(' ')
    const title = firstWords.length < content.length ? `${firstWords}…` : firstWords
    save.mutate({ body: { title: title.slice(0, 200), content } }, { onSuccess: () => setText('') })
  }

  return (
    <Card as="section" className="flex flex-col gap-4 p-6">
      <label htmlFor="rapida" className="font-serif text-subtitulo">
        Como foi sua noite?
      </label>
      <Textarea
        id="rapida"
        rows={3}
        surface="noite"
        className="resize-y"
        placeholder="Escreva o que sentiu, sonhou ou percebeu…"
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <div className="flex flex-wrap items-center justify-between gap-2">
        {save.isError ? (
          <ErroApi error={save.error} />
        ) : (
          <p className={saved ? 'text-corpo-pequeno text-salvia' : 'text-corpo-pequeno text-nevoa'} aria-live="polite">
            {saved ? 'Entrada salva no diário.' : 'A fase da lua e o signo entram sozinhos na entrada.'}
          </p>
        )}
        <Button onClick={submit} disabled={!text.trim() || save.isPending}>
          {save.isPending ? 'Salvando…' : 'Salvar no diário'}
        </Button>
      </div>
    </Card>
  )
}
