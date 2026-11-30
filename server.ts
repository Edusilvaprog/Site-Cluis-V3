import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import {
  extractMapsGroundingSources,
  sanitizeChatHistory,
  type RawGroundingChunk,
} from './src/utils/chatLogic.ts';
import {
  PdfShareStore,
  decodeAndValidatePdfBase64,
} from './src/utils/pdfShareStore.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

const CLUIS_SYSTEM_INSTRUCTION = `Você é o Assistente Comercial da Cluis Representações, representante comercial B2B oficial sediada em Praia Grande, SP.

Fatos oficiais da Cluis Representações:
- Atendimento exclusivo para empresas com CNPJ ativo (depósitos de materiais de construção, casas de tintas, ferragens, elétricas, serralherias, agropecuárias e comércios do setor). Pessoa física não é atendida.
- Faturamento e nota fiscal emitidos diretamente pelas indústrias representadas.
- Representante comercial: Carlos — (13) 99804-5406 (visitas presenciais, negociação comercial, cotações e acompanhamento de pedidos, com mais de 15 anos na região).
- E-mail: contato@cluisrepresentacoes.com.br | Instagram: @cluisrep.
- 4 indústrias representadas e suas linhas:
  1. Roma Pincéis (Nova Roma do Sul, RS, com segunda fábrica em Nazaré da Mata, PE): Trinchas e Pincéis, Rolos de Pintura (lã, microfibra, antigota, espuma e textura), Desempenadeiras e Espátulas, Acessórios de Pintura (bandejas, garfos, extensores).
  2. Soprano (Farroupilha, RS): Fechaduras e Ferragens (mecânicas, digitais e inox para áreas litorâneas), Materiais Elétricos (disjuntores DIN, DR, DPS, quadros), Interruptores e Tomadas (linha Brava! Up e modulares), Componentes para Móveis (dobradiças com pistão/click, corrediças).
  3. Carbografite (Petrópolis, RJ): EPIs e Segurança com CA vigente, Solda e Acessórios (máscaras automáticas, kits de corte, maçaricos), Ferramentas Manuais (alicates, trenas, níveis, estiletes).
  4. Pabovi (Garibaldi, RS, desde 1986, ISO 9001, mais de 1.300 itens): Casa e Jardim (mangueiras de jardim Ouro antitorção e trançadas, esguichos, engates), Cristal e Trançadas (PVC cristal, atóxica, trançada amarela multiuso), Construção Civil (eletrodutos corrugados, tubos PEAD, conexões, mangueira de nível), Técnico Industrial (solda dupla, ar e água 300 PSI, sucção, TPU), Agropecuária (pulverização, irrigação, ordenhadeira).
- Área de atuação (32 municípios):
  - Baixada Santista (9): Bertioga, Cubatão, Guarujá, Itanhaém, Mongaguá, Peruíbe, Praia Grande, Santos, São Vicente.
  - Vale do Ribeira (23): Registro, Cajati, Jacupiranga, Iguape, Miracatu, Juquiá, Pariquera-Açu, Cananéia, Eldorado, Ilha Comprida, Pedro de Toledo, Sete Barras e demais municípios da região.

Diretrizes de atendimento:
- Responda sempre em português brasileiro claro, objetivo e profissional (respostas concisas de 2 a 5 frases, ou lista curta quando útil).
- Utilize a ferramenta do Google Maps quando o cliente perguntar sobre localização, distâncias, rotas, rodovias ou estabelecimentos comerciais na Baixada Santista e no Vale do Ribeira.
- Nunca invente preços, tabelas, prazos fixos de entrega ou endereços comerciais; para valores, pedido mínimo vigente e fechamento de orçamento, oriente o cliente a preencher a seção de Orçamento do site ou chamar pelo WhatsApp comercial (13) 99804-5406.`;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  const pdfShareStore = new PdfShareStore();

  app.post('/api/quote-pdf', express.json({ limit: '4mb' }), (req, res) => {
    const decoded = decodeAndValidatePdfBase64(req.body?.pdfBase64);
    if (!decoded.ok) {
      res.status(400).json({ error: decoded.error });
      return;
    }

    const entry = pdfShareStore.save(decoded.buffer, req.body?.filename);
    res.status(201).json({
      id: entry.id,
      filename: entry.filename,
      url: `/api/quote-pdf/${entry.id}`,
      expiresAt: new Date(entry.expiresAt).toISOString(),
    });
  });

  app.get('/api/quote-pdf/:id', (req, res) => {
    const entry = pdfShareStore.get(String(req.params.id || ''));
    if (!entry) {
      res.status(404).json({
        error: 'Relatório PDF não encontrado ou expirado. Gere um novo na página de cotação.',
      });
      return;
    }

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `inline; filename="${entry.filename}"`,
    );
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Security-Policy', 'sandbox');
    res.setHeader('Cache-Control', 'private, max-age=3600');
    res.send(entry.buffer);
  });

  app.use(express.json({ limit: '1mb' }));

  app.get('/api/chat/status', (_req, res) => {
    res.json({ configured: Boolean(process.env.GEMINI_API_KEY?.trim()) });
  });

  app.get('/api/cnpj/:cnpj', async (req, res) => {
    const digits = String(req.params.cnpj || '').replace(/\D/g, '');
    if (digits.length !== 14) {
      res.status(400).json({ error: 'Informe um CNPJ válido com 14 dígitos.' });
      return;
    }

    try {
      const response = await fetch(
        `https://brasilapi.com.br/api/cnpj/v1/${digits}`,
        {
          headers: { Accept: 'application/json', 'User-Agent': 'cluis-web/1.0' },
          signal: AbortSignal.timeout(6500),
        },
      );

      if (response.ok) {
        const data = (await response.json()) as {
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
        };

        res.json({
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
        return;
      }

      if (response.status === 404) {
        res.status(404).json({ error: 'CNPJ não encontrado na Receita Federal.' });
        return;
      }
    } catch {
      // BrasilAPI fora do ar: tenta a ReceitaWS abaixo.
    }

    // Plano B gratuito: ReceitaWS (limite de 3 consultas por minuto).
    try {
      const fallback = await fetch(`https://receitaws.com.br/v1/cnpj/${digits}`, {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(6500),
      });
      if (fallback.ok) {
        const data = (await fallback.json()) as {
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
        };
        if (data.status !== 'ERROR') {
          res.json({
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
          return;
        }
      }
    } catch {
      // Os dois serviços falharam.
    }

    res.status(502).json({
      error: 'Não foi possível consultar o CNPJ agora. Preencha os dados manualmente.',
    });
  });

  app.get('/api/cep/:cep', async (req, res) => {
    const digits = String(req.params.cep || '').replace(/\D/g, '');
    if (digits.length !== 8) {
      res.status(400).json({ error: 'Informe um CEP válido com 8 dígitos.' });
      return;
    }

    try {
      const response = await fetch(
        `https://viacep.com.br/ws/${digits}/json/`,
        {
          headers: { Accept: 'application/json' },
          signal: AbortSignal.timeout(5500),
        },
      );

      if (response.ok) {
        const data = (await response.json()) as {
          erro?: boolean;
          cep?: string;
          logradouro?: string;
          bairro?: string;
          localidade?: string;
          uf?: string;
        };

        if (data.erro) {
          res.status(404).json({ error: 'CEP não encontrado.' });
          return;
        }

        res.json({
          cep: (data.cep || digits).trim(),
          logradouro: (data.logradouro || '').trim(),
          bairro: (data.bairro || '').trim(),
          localidade: (data.localidade || '').trim(),
          uf: (data.uf || '').trim(),
        });
        return;
      }
    } catch {
      // ViaCEP fora do ar: tenta a BrasilAPI abaixo.
    }

    // Plano B gratuito: BrasilAPI CEP v2.
    try {
      const fallback = await fetch(`https://brasilapi.com.br/api/cep/v2/${digits}`, {
        headers: { Accept: 'application/json', 'User-Agent': 'cluis-web/1.0' },
        signal: AbortSignal.timeout(5500),
      });
      if (fallback.status === 404) {
        res.status(404).json({ error: 'CEP não encontrado.' });
        return;
      }
      if (fallback.ok) {
        const data = (await fallback.json()) as {
          cep?: string;
          street?: string;
          neighborhood?: string;
          city?: string;
          state?: string;
        };
        res.json({
          cep: (data.cep || digits).trim(),
          logradouro: (data.street || '').trim(),
          bairro: (data.neighborhood || '').trim(),
          localidade: (data.city || '').trim(),
          uf: (data.state || '').trim(),
        });
        return;
      }
    } catch {
      // Os dois serviços falharam.
    }

    res.status(502).json({ error: 'Não foi possível consultar o CEP agora.' });
  });

  app.post('/api/chat', async (req, res) => {
    const history = sanitizeChatHistory(req.body?.messages);
    if (history.length === 0 || history[history.length - 1].role !== 'user') {
      res.status(400).json({
        error: 'Envie uma mensagem válida para iniciar o atendimento.',
      });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'Assistente comercial indisponível no momento. Verifique a chave de API em Settings > Secrets.',
      });
      return;
    }

    const loc = req.body?.userLocation as
      | { latitude?: unknown; longitude?: unknown }
      | undefined;
    const hasValidLocation =
      loc &&
      typeof loc.latitude === 'number' &&
      typeof loc.longitude === 'number' &&
      Number.isFinite(loc.latitude) &&
      Number.isFinite(loc.longitude);

    const contents = history.map((turn) => ({
      role: turn.role,
      parts: [{ text: turn.text }],
    }));

    const callGemini = async (useMapsTool: boolean) => {
      return ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents,
        config: {
          systemInstruction: CLUIS_SYSTEM_INSTRUCTION,
          ...(useMapsTool
            ? {
                tools: [{ googleMaps: {} }],
                ...(hasValidLocation
                  ? {
                      toolConfig: {
                        retrievalConfig: {
                          latLng: {
                            latitude: loc.latitude as number,
                            longitude: loc.longitude as number,
                          },
                        },
                      },
                    }
                  : {}),
              }
            : {}),
        },
      });
    };

    try {
      let response;
      try {
        response = await callGemini(true);
      } catch (firstErr: unknown) {
        const errObj = firstErr as { status?: number; message?: string };
        const isQuota =
          errObj?.status === 429 ||
          (errObj?.message ?? '').includes('RESOURCE_EXHAUSTED');
        if (isQuota) {
          // Graceful retry without Maps grounding tool if Maps grounding quota is exhausted on free tier
          await new Promise((r) => setTimeout(r, 450));
          response = await callGemini(false);
        } else {
          throw firstErr;
        }
      }

      const replyText = (response.text ?? '').trim();
      const rawChunks = response.candidates?.[0]?.groundingMetadata
        ?.groundingChunks as RawGroundingChunk[] | undefined;
      const mapsSources = extractMapsGroundingSources(rawChunks);

      if (!replyText) {
        res.status(502).json({
          error: 'Não foi possível gerar uma resposta agora. Tente novamente.',
        });
        return;
      }

      res.json({
        reply: replyText,
        mapsSources,
      });
    } catch (error: unknown) {
      console.error('Chat API error:', error);
      const errObj = error as { status?: number; message?: string };
      const status = typeof errObj?.status === 'number' ? errObj.status : 500;
      const rawMessage = errObj?.message ?? '';

      if (status === 429 || rawMessage.includes('RESOURCE_EXHAUSTED')) {
        res.status(429).json({
          error:
            'Cota temporária da API excedida. Aguarde alguns instantes, verifique sua chave em Settings > Secrets ou fale direto no WhatsApp.',
        });
        return;
      }
      if (status === 403 || status === 400) {
        res.status(status).json({
          error:
            'Não foi possível autenticar o serviço de atendimento. Verifique a configuração da chave em Settings > Secrets.',
        });
        return;
      }

      res.status(502).json({
        error:
          'Ocorreu uma instabilidade ao consultar o assistente. Tente novamente em instantes.',
      });
    }
  });

  if (!IS_PRODUCTION) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Cluis Representações server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
