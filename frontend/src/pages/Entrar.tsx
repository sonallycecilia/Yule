import { useState, type FormEvent } from 'react'
import { Navigate, useSearchParams } from 'react-router'
import Button from '../components/Button.tsx'
import Input from '../components/Input.tsx'
import MoonPhase from '../components/MoonPhase.tsx'
import { ErroApi } from '../components/Status.tsx'
import ThemeToggle from '../components/ThemeToggle.tsx'
import { getMoonInfo } from '../lib/lunar.ts'
import { useAuth } from '../state/AuthContext.tsx'

type Mode = 'entrar' | 'criar'

/** /entrar: login e criação de conta na mesma tela. */
export default function Entrar() {
  const { status, login, register } = useAuth()
  const [params] = useSearchParams()
  const back = params.get('volta')
  const [mode, setMode] = useState<Mode>('entrar')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<unknown>(null)
  const [sending, setSending] = useState(false)
  const moon = getMoonInfo()

  // Só aceita voltar para caminhos do próprio site.
  if (status === 'dentro') return <Navigate to={back?.startsWith('/') && !back.startsWith('//') ? back : '/'} replace />

  async function submit(e: FormEvent) {
    e.preventDefault()
    setSending(true)
    setError(null)
    try {
      if (mode === 'entrar') await login({ email, password })
      else await register({ email, password, displayName: name })
    } catch (err) {
      setError(err)
    } finally {
      setSending(false)
    }
  }

  const criar = mode === 'criar'

  return (
    <main className="relative flex min-h-screen items-center justify-center bg-noite px-4 py-12 text-luar">
      <div className="absolute right-4 top-4">
        <ThemeToggle />
      </div>
      <div className="flex w-full max-w-[400px] flex-col gap-8">
        <div className="flex flex-col items-center gap-4 text-center">
          <MoonPhase illumination={moon.illumination} waxing={moon.waxing} size={96} surface="noite" outline />
          <h1 className="font-serif text-display">Yule</h1>
          <p className="text-nevoa">{criar ? 'Crie seu diário sob a Lua.' : 'Que bom ver você de volta.'}</p>
        </div>

        <form onSubmit={submit} className="flex flex-col gap-4">
          {criar && (
            <div className="flex flex-col gap-1">
              <label htmlFor="nome" className="rotulo">
                Seu nome
              </label>
              <Input id="nome" autoComplete="nickname" required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />
            </div>
          )}
          <div className="flex flex-col gap-1">
            <label htmlFor="email" className="rotulo">
              E-mail
            </label>
            <Input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="senha" className="rotulo">
              Senha
            </label>
            <Input
              id="senha"
              type="password"
              autoComplete={criar ? 'new-password' : 'current-password'}
              required
              minLength={criar ? 8 : undefined}
              maxLength={72}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            {criar && <p className="text-corpo-pequeno text-nevoa">Pelo menos 8 caracteres.</p>}
          </div>

          <ErroApi error={error} />

          <Button type="submit" variant="primario" disabled={sending}>
            {sending ? 'Um momento…' : criar ? 'Criar conta' : 'Entrar'}
          </Button>
        </form>

        <p className="text-center text-corpo-pequeno text-nevoa">
          {criar ? 'Já tem conta?' : 'Ainda não tem conta?'}{' '}
          <button
            type="button"
            className="min-h-11 font-semibold text-ametista hover:text-luar"
            onClick={() => {
              setMode(criar ? 'entrar' : 'criar')
              setError(null)
            }}
          >
            {criar ? 'Entrar' : 'Criar uma conta'}
          </button>
        </p>
      </div>
    </main>
  )
}
