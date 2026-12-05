import type { CapacitorConfig } from '@capacitor/cli'

/**
 * O app usa o MESMO código do site: o Capacitor copia o build de ../frontend/dist
 * para dentro do projeto nativo (mobile/android) a cada `npm run sync`.
 */
const config: CapacitorConfig = {
  appId: 'com.yule.app',
  appName: 'Yule',
  webDir: '../frontend/dist',
  backgroundColor: '#12101f',
  android: {
    // Em desenvolvimento a API roda em http://; em produção, use HTTPS e remova esta linha.
    allowMixedContent: true,
  },
}

export default config
