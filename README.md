# Site Cluis V3

Versão de demonstração do site da Cluis Representações (Roma Pincéis, Soprano,
Carbografite e Pabovi). Fica num endereço de teste do Cloudflare, separado do
site oficial cluisrepresentacao.com.br.

## Rodar no computador

```sh
npm install --legacy-peer-deps
npm run dev          # http://localhost:3000
```

Para o chat, crie um arquivo `.env` com `GEMINI_API_KEY=...` (veja `.env.example`).

## Publicar no Cloudflare

```sh
npx wrangler login   # só na primeira vez
npm run cf:deploy    # gera o site e publica em site-cluis-v3.silvaeduardo466.workers.dev
```

- O servidor de produção é `worker/index.ts`: busca de CNPJ e CEP, chat e PDF.
- A chave do chat fica no painel do Cloudflare: Worker `site-cluis-v3` > Settings >
  Variables and Secrets > `GEMINI_API_KEY`.
- O link do PDF no WhatsApp precisa de um KV com o binding `QUOTE_PDFS`
  (veja o comentário em `wrangler.jsonc`). Sem ele, o resto funciona normal.

## Estrutura

- `src/` site em React (componentes, dados das fábricas, utilitários e testes)
- `public/assets/cluis/` logos, fotos das fábricas, linhas e recortes da vitrine
- `server.ts` servidor local (Express) usado no `npm run dev`
- `worker/index.ts` servidor de produção (Cloudflare Workers)

Testes: `npx tsx --test src/utils/*.test.ts`
