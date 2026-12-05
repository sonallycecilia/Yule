# Yule — app mobile (Capacitor)

O app **não tem telas próprias**. O Capacitor pega o build do `../frontend` (`frontend/dist`) e o coloca dentro de um projeto Android nativo. Qualquer mudança de tela é feita em `frontend/`.

## Primeira vez

Pré-requisitos: Node 18+ e Android Studio (com o Android SDK).

```bash
cd mobile
npm install
npx cap add android      # gera a pasta mobile/android (projeto nativo; deve ir para o git)
npm run sync             # faz o build do frontend e copia para o Android
npm run android          # abre no Android Studio → Run ▶
```

## No dia a dia

```bash
npm run sync             # depois de mudar algo no frontend
npm run run:android      # sync + instala e abre no emulador ou no celular conectado
```

## Configuração

[capacitor.config.ts](capacitor.config.ts):
- `appId`: `com.yule.app`, o identificador do pacote Android.
- `webDir`: `../frontend/dist`.
- `android.allowMixedContent`: permite chamar a API por `http://` em desenvolvimento. **Remova** quando a API estiver em HTTPS.

## Ainda não feito

- A pasta `android/` ainda não foi gerada (rode `npx cap add android`).
- **Endereço da API:** dentro do celular, `localhost` é o próprio aparelho. Antes do `npm run sync`, gere o frontend com o endereço do servidor, por exemplo `VITE_API_URL=http://192.168.0.10:8080`. Esse endereço é o IP do computador na rede Wi-Fi.
- **CORS:** o app roda na origem `http://localhost` (Android), diferente do servidor. O gateway ainda não libera essa origem, então as chamadas do app vão ser bloqueadas até isso ser feito.
- Ícone, splash screen e assinatura do APK para publicação.
