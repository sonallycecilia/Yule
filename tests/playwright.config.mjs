import { defineConfig } from '@playwright/test'

// Usa o Chrome instalado na máquina (channel: 'chrome'), então não é preciso baixar navegador.
// Cada critério roda em quatro projetos:
// - site e app: as telas de referência de docs/telas (arquivos, sem servidor);
// - web-site e web-app: a página real em YULE_URL (padrão http://localhost:8080; precisa do `npm start`).
const SITE = { width: 1280, height: 900 }
const APP = { width: 440, height: 900 }

export default defineConfig({
  testDir: '.',
  testMatch: '**/*.spec.mjs',
  fullyParallel: true,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: { channel: 'chrome', baseURL: process.env.YULE_URL ?? 'http://localhost:8080' },
  projects: [
    { name: 'site', use: { viewport: SITE, formato: 'site' } },
    { name: 'app', use: { viewport: APP, formato: 'app' } },
    { name: 'web-site', use: { viewport: SITE, formato: 'web' } },
    { name: 'web-app', use: { viewport: APP, formato: 'web', isMobile: true, hasTouch: true } },
  ],
})
