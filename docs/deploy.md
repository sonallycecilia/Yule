# Deploy: site no GitHub Pages, API na VM

```text
navegador ──► https://<usuário>.github.io/Yule/        (GitHub Pages: só o React estático)
     │
     └──────► https://<API_DOMAIN>/api/...             (VM: Caddy → gateway nginx → serviços → Postgres)
```

- O **site** é publicado pelo workflow [`.github/workflows/pages.yml`](../.github/workflows/pages.yml) a cada push em `main` que mexa em `frontend/`. Ele builda com `--base=/<repositório>/` e `VITE_API_URL` = variável `YULE_API_URL`, e copia `index.html` para `404.html`, para que recarregar uma rota como `/Yule/diario` funcione.
- A **API** roda na VM com `docker-compose.yml` + [`docker-compose.prod.yml`](../docker-compose.prod.yml). O Caddy ([`backend/gateway/Caddyfile`](../backend/gateway/Caddyfile)) faz o HTTPS com Let's Encrypt e repassa para o gateway. O gateway e o Postgres deixam de ter porta publicada.
- O site e a API ficam em origens diferentes, então os serviços aceitam CORS só das origens em `CORS_ALLOWED_ORIGINS`. Localmente essa variável fica vazia e nada muda.
- Em produção o **Swagger fica fechado**: os serviços desligam o springdoc e o Caddy responde 404 em `/api/docs`. Para consultar a API, use o Swagger local (`npm start`, <http://localhost:8080/api/docs/>).
- **Login e cadastro têm limite de tentativas por IP** no gateway nginx (`limit_req`): 5 por minuto com folga de 5 seguidas, depois **429**. O IP real vem do `X-Forwarded-For` montado pelo Caddy. Localmente o limite é alto (`AUTH_RATE_LIMIT`/`AUTH_RATE_BURST` no `docker-compose.yml`), porque os testes fazem centenas de logins.
- A API **precisa** ser HTTPS: uma página do GitHub Pages (HTTPS) não pode chamar `http://`.

## 1. VM (uma vez)

1. Instale Docker e o plugin compose (`docker compose version`).
2. Abra as portas **80** e **443** (TCP; 443/UDP opcional) no firewall da VM e no painel do provedor. Não abra 8080 nem 5432/5433.
3. Tenha um nome que aponte para o IP público da VM:
   - domínio próprio: registro `A` `api.seudominio.com` → IP da VM;
   - sem domínio: use `<ip-com-hífens>.sslip.io` (ex.: `203-0-113-10.sslip.io`), que já resolve para o IP.
4. Clone o repositório e crie o `.env` a partir do `.env.example`:

   ```bash
   git clone https://github.com/<usuário>/Yule.git && cd Yule
   cp .env.example .env
   ```

   Troque **todas** as senhas e o `JWT_SECRET` (`openssl rand -base64 48`) e preencha:

   ```dotenv
   API_DOMAIN=api.seudominio.com
   CORS_ALLOWED_ORIGINS=https://<usuário>.github.io
   ```

   As senhas do banco valem só na **primeira** subida (é quando o Postgres cria os usuários). Defina-as antes do primeiro `up`.

5. Suba:

   ```bash
   docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build
   ```

   A primeira compilação do backend é pesada (Gradle + 4 JVMs). Com menos de 2 GB de RAM, crie um swap antes.

6. Confira: `curl https://api.seudominio.com/api/today` deve responder JSON e `https://api.seudominio.com/api/docs/` deve dar 404. Os logs do certificado ficam em `docker compose -f docker-compose.yml -f docker-compose.prod.yml logs caddy`.

## 2. GitHub (uma vez)

1. **Settings → Pages → Build and deployment → Source: GitHub Actions.** No plano gratuito, o Pages exige repositório público.
2. **Settings → Secrets and variables → Actions → Variables → New repository variable:** `YULE_API_URL` = `https://api.seudominio.com` (sem `/api` e sem barra no fim).
3. Rode o workflow em **Actions → Deploy do site (GitHub Pages) → Run workflow**, ou faça push em `main`.

O site fica em `https://<usuário>.github.io/Yule/`.

## Atualizar

- **Site:** push em `main` com mudança em `frontend/`, e o workflow publica sozinho.
- **API:** na VM, `git pull` e o mesmo `docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build`. As migrações Flyway rodam na subida.

## Backup

Os dados estão nos volumes `yule_pgdata` (banco) e `yule_files` (imagens do grimório). Um dump simples:

```bash
docker compose exec postgres pg_dump -U yule_admin yule > yule-$(date +%F).sql
```

Não apague o volume `yule_caddy_data`: ele guarda os certificados, e o Let's Encrypt limita quantos você pode pedir por semana.
