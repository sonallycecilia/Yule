#!/usr/bin/env node
// Sobe o Yule inteiro com um comando e abre o navegador.
//
//   npm start          (ou: node scripts/yule.mjs)   sobe tudo, espera ficar pronto e abre o site
//   npm stop           (ou: node scripts/yule.mjs parar)   para tudo (os dados continuam salvos)
//   npm run status     estado de cada serviço
//   npm run logs       acompanha os logs (Ctrl+C para sair)
//
// Só precisa do Docker Desktop e do Node 18+. Não instala nada.

import { spawn, spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const PORT = readEnv('GATEWAY_PORT') ?? '8080'
const SITE = `http://localhost:${PORT}`
const command = process.argv[2] ?? 'subir'

const say = (msg) => console.log(`\n\x1b[35m☾\x1b[0m ${msg}`)
const fail = (msg) => {
  console.error(`\n\x1b[31m✗\x1b[0m ${msg}`)
  process.exit(1)
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

/** Lê uma variável do .env da raiz, se o arquivo existir. */
function readEnv(name) {
  const file = join(ROOT, '.env')
  if (!existsSync(file)) return null
  const line = readFileSync(file, 'utf8')
    .split(/\r?\n/)
    .find((l) => l.startsWith(`${name}=`))
  return line ? line.slice(name.length + 1).trim() : null
}

/** Roda um comando mostrando a saída no terminal. Devolve o código de saída. */
function run(cmd, args) {
  return spawnSync(cmd, args, { cwd: ROOT, stdio: 'inherit' }).status ?? 1
}

const dockerRunning = () => spawnSync('docker', ['info'], { stdio: 'ignore' }).status === 0

/** Garante que o Docker está no ar. Se não estiver, tenta abrir o Docker Desktop e espera. */
async function ensureDocker() {
  if (spawnSync('docker', ['--version'], { stdio: 'ignore' }).error) {
    fail('Docker não encontrado. Instale o Docker Desktop: https://www.docker.com/products/docker-desktop/')
  }
  if (dockerRunning()) return

  say('O Docker não está aberto. Abrindo o Docker Desktop…')
  const desktop = 'C:\\Program Files\\Docker\\Docker\\Docker Desktop.exe'
  if (process.platform === 'win32' && existsSync(desktop)) {
    spawn(desktop, [], { detached: true, stdio: 'ignore' }).unref()
  } else if (process.platform === 'darwin') {
    spawn('open', ['-a', 'Docker'], { detached: true, stdio: 'ignore' }).unref()
  } else {
    fail('Inicie o Docker (ex.: sudo systemctl start docker) e rode o comando de novo.')
  }

  for (let i = 0; i < 60; i++) {
    await sleep(3000)
    if (dockerRunning()) return
    process.stdout.write('.')
  }
  fail('O Docker demorou demais para abrir. Abra o Docker Desktop, espere ele terminar de iniciar e rode o comando de novo.')
}

/** Espera o site e a API responderem pelo gateway. */
async function waitUntilReady() {
  say('Esperando os serviços ficarem prontos (na primeira vez leva alguns minutos)…')
  const ok = async (path) => {
    try {
      return (await fetch(SITE + path, { signal: AbortSignal.timeout(3000) })).ok
    } catch {
      return false
    }
  }
  const started = Date.now()
  while (Date.now() - started < 5 * 60_000) {
    // /api/today é público e só responde quando o gateway e o calendar-service estão no ar.
    if ((await ok('/')) && (await ok('/api/today'))) return
    process.stdout.write('.')
    await sleep(3000)
  }
  run('docker', ['compose', 'ps'])
  fail('Os serviços não ficaram prontos em 5 minutos. Veja acima qual não está "healthy" e rode: npm run logs')
}

function openBrowser(url) {
  const [cmd, args] =
    process.platform === 'win32'
      ? ['cmd', ['/c', 'start', '', url]]
      : process.platform === 'darwin'
        ? ['open', [url]]
        : ['xdg-open', [url]]
  spawn(cmd, args, { detached: true, stdio: 'ignore' }).unref()
}

async function subir() {
  await ensureDocker()
  say('Subindo banco, serviços e site (recompila só o que mudou)…')
  if (run('docker', ['compose', 'up', '-d', '--build']) !== 0) fail('O docker compose falhou. Veja a mensagem acima.')
  await waitUntilReady()
  say(`Pronto. Abrindo ${SITE}`)
  console.log(`   Swagger da API: ${SITE}/api/docs/`)
  console.log('   Para parar: npm stop   ·   Logs: npm run logs\n')
  openBrowser(SITE)
}

switch (command) {
  case 'subir':
    await subir()
    break
  case 'parar':
    await ensureDocker()
    say('Parando tudo (os dados continuam salvos)…')
    process.exit(run('docker', ['compose', 'down']))
  case 'status':
    await ensureDocker()
    process.exit(run('docker', ['compose', 'ps']))
  case 'logs':
    await ensureDocker()
    process.exit(run('docker', ['compose', 'logs', '-f', '--tail', '50']))
  default:
    fail(`Comando desconhecido: "${command}". Use: subir, parar, status ou logs.`)
}
