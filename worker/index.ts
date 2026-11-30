/**
 * Servidor da Cluis no Cloudflare Workers.
 *
 * Faz o mesmo que o server.ts (Express) faz no computador:
 *   GET  /api/cnpj/:cnpj      consulta CNPJ (BrasilAPI, com ReceitaWS de reserva)
 *   GET  /api/cep/:cep        consulta CEP (ViaCEP, com BrasilAPI de reserva)
 *   GET  /api/chat/status     informa que o assistente está disponível
 *   POST /api/chat            assistente: respostas padrão + IA do Cloudflare
 *   POST /api/quote-pdf       guarda o PDF do orçamento por 24 h (KV)
 *   GET  /api/quote-pdf/:id   abre o PDF guardado
 * Todo o resto é o site (pasta dist), servido pelo binding ASSETS.
 */
import { CLUIS_SYSTEM_INSTRUCTION } from '../src/utils/chatSystemPrompt';
import { sanitizeChatHistory } from '../src/utils/chatLogic';
import { FAQ_FALLBACK, matchFaq } from '../src/utils/chatFaq';

interface KvNamespace {
  get(key: string, type: 'arrayBuffer'): Promise<ArrayBuffer | null>;
  getWithMetadata<M>(
    key: string,
    type: 'arrayBuffer',
  ): Promise<{ value: ArrayBuffer | null; metadata: M | null }>;
  put(
    key: string,
    value: ArrayBuffer | Uint8Array,
    options?: { expirationTtl?: number; metadata?: unknown },
  ): Promise<void>;
}

interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  /** IA do Cloudflare (Workers AI), sem chave: cota grátis diária */
  AI?: { run(model: string, input: unknown): Promise<unknown> };
  /** opcional: sem ele o site funciona, só o link do PDF no WhatsApp fica de fora */
  QUOTE_PDFS?: KvNamespace;
}

const GEMINI_MODEL = 'gemini-4-hydrogen';
const MAX_PDF_BYTES = 2.5 * 1024 * 1024;
const PDF_TTL_SECONDS = 24 * 60 * 60;

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}

async function fetchJson<T>(url: string, timeoutMs: number, headers: Record<string, string> = {}) {
  const response = await fetch(url, {
    headers: { Accept: 'application/json', 'User-Agent': 'cluis-web/1.0', ...headers },
    signal: AbortSignal.timeout(timeoutMs),
  });
  return { response, data: response.ok ? ((await response.json()) as T) : null };
}

/* ---------------- CNPJ ---------------- */

async function handleCnpj(raw: string): Promise<Response> {
  const digits = raw.replace(/\D/g, '');
  if (digits.length !== 14) {
    return json({ error: 'Informe um CNPJ válido com 14 dígitos.' }, 400);
  }

  try {
    const { response, data } = await fetchJson<{
      cnpj?: string;
      razao_social?: string;
      nome_fantasia?: string;
      municipio?: string;
      uf?: string;
      cep?: string;
      bairro?: string;
      email?: string | null;
      ddd_telefone_1?: string | null;
      descricao_situacao_cadastral?: string;
    }>(`https://brasilapi.com.br/api/cnpj/v1/${digits}`, 6500);
    if (data) {
      return json({
        cnpj: data.cnpj || digits,
        razaoSocial: (data.razao_social || '').trim(),
        nomeFantasia: (data.nome_fantasia || '').trim(),
        municipio: (data.municipio || '').trim(),
        uf: (data.uf || '').trim(),
        cep: String(data.cep || '').replace(/\D/g, ''),
        bairro: (data.bairro || '').trim(),
        email: (data.email || '').trim().toLowerCase(),
        telefone: String(data.ddd_telefone_1 || '').replace(/\D/g, ''),
        situacao: (data.descricao_situacao_cadastral || '').trim(),
      });
    }
    if (response.status === 404) {
      return json({ error: 'CNPJ não encontrado na Receita Federal.' }, 404);
    }
  } catch {
    // BrasilAPI fora do ar: tenta a ReceitaWS abaixo.
  }

  try {
    const { data } = await fetchJson<{
      status?: string;
      nome?: string;
      fantasia?: string;
      municipio?: string;
      uf?: string;
      cep?: string;
      bairro?: string;
      email?: string;
      telefone?: string;
      situacao?: string;
    }>(`https://receitaws.com.br/v1/cnpj/${digits}`, 6500);
    if (data && data.status !== 'ERROR') {
      return json({
        cnpj: digits,
        razaoSocial: (data.nome || '').trim(),
        nomeFantasia: (data.fantasia || '').trim(),
        municipio: (data.municipio || '').trim(),
        uf: (data.uf || '').trim(),
        cep: String(data.cep || '').replace(/\D/g, ''),
        bairro: (data.bairro || '').trim(),
        email: (data.email || '').trim().toLowerCase(),
        telefone: String(data.telefone || '').split('/')[0].replace(/\D/g, ''),
        situacao: (data.situacao || '').trim(),
      });
    }
  } catch {
    // Os dois serviços falharam.
  }

  return json(
    { error: 'Não foi possível consultar o CNPJ agora. Preencha os dados manualmente.' },
    502,
  );
}

/* ---------------- CEP ---------------- */

async function handleCep(raw: string): Promise<Response> {
  const digits = raw.replace(/\D/g, '');
  if (digits.length !== 8) {
    return json({ error: 'Informe um CEP válido com 8 dígitos.' }, 400);
  }

  try {
    const { data } = await fetchJson<{
      erro?: boolean;
      cep?: string;
      logradouro?: string;
      bairro?: string;
      localidade?: string;
      uf?: string;
    }>(`https://viacep.com.br/ws/${digits}/json/`, 5500);
    if (data) {
      if (data.erro) return json({ error: 'CEP não encontrado.' }, 404);
      return json({
        cep: (data.cep || digits).trim(),
        logradouro: (data.logradouro || '').trim(),
        bairro: (data.bairro || '').trim(),
        localidade: (data.localidade || '').trim(),
        uf: (data.uf || '').trim(),
      });
    }
  } catch {
    // ViaCEP fora do ar: tenta a BrasilAPI abaixo.
  }

  try {
    const { response, data } = await fetchJson<{
      cep?: string;
      street?: string;
      neighborhood?: string;
      city?: string;
      state?: string;
    }>(`https://brasilapi.com.br/api/cep/v2/${digits}`, 5500);
    if (response.status === 404) return json({ error: 'CEP não encontrado.' }, 404);
    if (data) {
      return json({
        cep: (data.cep || digits).trim(),
        logradouro: (data.street || '').trim(),
        bairro: (data.neighborhood || '').trim(),
        localidade: (data.city || '').trim(),
        uf: (data.state || '').trim(),
      });
    }
  } catch {
    // Os dois serviços falharam.
  }

  return json({ error: 'Não foi possível consultar o CEP agora.' }, 502);
}

/* ---------------- Chat: respostas padrão + IA do Cloudflare ---------------- */

/** Modelos gratuitos, na ordem de tentativa (se um falhar, tenta o próximo). */
const AI_MODELS = [
  '@cf/meta/llama-3.1-8b-instruct-fast',
  '@cf/meta/llama-3.1-8b-instruct',
  '@cf/zai-org/glm-4.7-flash',
  '@cf/google/gemma-4-26b-a4b-it',
];

function chatReply(
  answer: string,
  whatsapp: boolean,
  source: 'faq' | 'ia' | 'reserva',
  aiNote?: string,
) {
  const response = json({ reply: answer, whatsapp, source, mapsSources: [] });
  // diagnóstico discreto (não aparece para o cliente)
  if (aiNote) response.headers.set('x-cluis-ia', aiNote.slice(0, 300));
  return response;
}

/** Extrai o texto da resposta, aceitando os formatos dos modelos do Workers AI. */
function extractAiText(result: unknown): string {
  const r = result as {
    response?: unknown;
    choices?: { message?: { content?: unknown } }[];
    output_text?: unknown;
  };
  const candidates = [r?.response, r?.choices?.[0]?.message?.content, r?.output_text];
  for (const c of candidates) {
    if (typeof c === 'string' && c.trim()) return c.trim();
  }
  return '';
}

/** Tira trechos de raciocínio que alguns modelos devolvem. */
function cleanAiText(text: string): string {
  return text.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
}

async function handleChat(request: Request, env: Env): Promise<Response> {
  let body: { messages?: unknown };
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Envie uma mensagem válida para iniciar o atendimento.' }, 400);
  }

  const history = sanitizeChatHistory(body?.messages);
  const last = history[history.length - 1];
  if (!last || last.role !== 'user') {
    return json({ error: 'Envie uma mensagem válida para iniciar o atendimento.' }, 400);
  }

  // 1. resposta padrão (grátis e sem limite)
  const faq = matchFaq(last.text);
  if (faq) return chatReply(faq.answer, Boolean(faq.whatsapp), 'faq');

  // 2. IA do Cloudflare
  const notes: string[] = [];
  if (!env.AI) {
    notes.push('sem binding AI');
  } else {
    const messages = [
      { role: 'system', content: CLUIS_SYSTEM_INSTRUCTION },
      ...history.slice(-8).map((turn) => ({
        role: turn.role === 'model' ? 'assistant' : 'user',
        content: turn.text,
      })),
    ];
    for (const model of AI_MODELS) {
      try {
        const result = await env.AI.run(model, { messages, max_tokens: 220, temperature: 0.2 });
        const reply = cleanAiText(extractAiText(result));
        if (reply) {
          return chatReply(reply, /whatsapp/i.test(reply), 'ia', model);
        }
        notes.push(`${model}: vazio`);
      } catch (error) {
        // cota do dia esgotada, modelo indisponível ou instabilidade: tenta o próximo
        const msg = error instanceof Error ? error.message : String(error);
        notes.push(`${model}: ${msg}`);
        console.error('Workers AI error', model, msg);
      }
    }
  }

  // 3. WhatsApp
  return chatReply(FAQ_FALLBACK.answer, true, 'reserva', notes.join(' | '));
}

/* ---------------- PDF do orçamento ---------------- */

function sanitizePdfFilename(raw?: unknown): string {
  const base = String(raw || '')
    .trim()
    .replace(/^.*[\\/]/, '')
    .replace(/[^a-zA-Z0-9._-]/g, '')
    .replace(/^\.+/, '');
  if (!base) return 'Cotacao-Cluis.pdf';
  return (base.toLowerCase().endsWith('.pdf') ? base : `${base}.pdf`).slice(0, 84);
}

function randomId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  return [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function handlePdfUpload(request: Request, env: Env): Promise<Response> {
  if (!env.QUOTE_PDFS) {
    return json({ error: 'Link do PDF indisponível.' }, 503);
  }
  let body: { pdfBase64?: unknown; filename?: unknown };
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Conteúdo do PDF ausente.' }, 400);
  }
  if (typeof body.pdfBase64 !== 'string' || !body.pdfBase64.trim()) {
    return json({ error: 'Conteúdo do PDF ausente.' }, 400);
  }
  const cleaned = body.pdfBase64
    .trim()
    .replace(/^data:application\/pdf;base64,/i, '')
    .replace(/\s+/g, '');
  if (cleaned.length > Math.ceil((MAX_PDF_BYTES * 4) / 3) + 16 || !/^[A-Za-z0-9+/]+={0,2}$/.test(cleaned)) {
    return json({ error: 'Arquivo PDF inválido.' }, 400);
  }
  let bytes: Uint8Array;
  try {
    const bin = atob(cleaned);
    bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  } catch {
    return json({ error: 'Arquivo PDF inválido.' }, 400);
  }
  if (bytes.length < 16 || bytes.length > MAX_PDF_BYTES || String.fromCharCode(...bytes.slice(0, 5)) !== '%PDF-') {
    return json({ error: 'Arquivo PDF inválido.' }, 400);
  }

  const id = randomId();
  const filename = sanitizePdfFilename(body.filename);
  await env.QUOTE_PDFS.put(`pdf:${id}`, bytes, {
    expirationTtl: PDF_TTL_SECONDS,
    metadata: { filename },
  });
  return json(
    {
      id,
      filename,
      url: `/api/quote-pdf/${id}`,
      expiresAt: new Date(Date.now() + PDF_TTL_SECONDS * 1000).toISOString(),
    },
    201,
  );
}

async function handlePdfGet(id: string, env: Env): Promise<Response> {
  const notFound = () =>
    json({ error: 'Relatório PDF não encontrado ou expirado. Gere um novo na página de cotação.' }, 404);
  if (!/^[a-f0-9]{24}$/.test(id) || !env.QUOTE_PDFS) return notFound();
  const { value, metadata } = await env.QUOTE_PDFS.getWithMetadata<{ filename?: string }>(
    `pdf:${id}`,
    'arrayBuffer',
  );
  if (!value) return notFound();
  return new Response(value, {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="${sanitizePdfFilename(metadata?.filename)}"`,
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': 'sandbox',
      'Cache-Control': 'private, max-age=3600',
    },
  });
}

/* ---------------- Roteamento ---------------- */

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const { pathname } = url;
    const method = request.method;

    if (pathname.startsWith('/api/')) {
      let match: RegExpMatchArray | null;
      if (method === 'GET' && (match = pathname.match(/^\/api\/cnpj\/([^/]+)$/))) {
        return handleCnpj(decodeURIComponent(match[1]));
      }
      if (method === 'GET' && (match = pathname.match(/^\/api\/cep\/([^/]+)$/))) {
        return handleCep(decodeURIComponent(match[1]));
      }
      if (method === 'GET' && pathname === '/api/chat/status') {
        return json({ configured: true });
      }
      if (method === 'POST' && pathname === '/api/chat') {
        return handleChat(request, env);
      }
      if (method === 'POST' && pathname === '/api/quote-pdf') {
        return handlePdfUpload(request, env);
      }
      if (method === 'GET' && (match = pathname.match(/^\/api\/quote-pdf\/([^/]+)$/))) {
        return handlePdfGet(match[1], env);
      }
      return json({ error: 'Rota não encontrada.' }, 404);
    }

    return env.ASSETS.fetch(request);
  },
};
