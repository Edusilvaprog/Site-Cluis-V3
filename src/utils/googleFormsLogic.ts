import { BRANDS, PRIMARY_CONTACT, type BrandId } from '../data/cluisData';
import { buildWhatsAppUrl, type B2BQuoteDraft } from './quoteLogic';

export interface DriveFormSummary {
  id: string;
  name: string;
  modifiedTime?: string;
  webViewLink?: string;
}

export interface GoogleFormQuestionMeta {
  questionId: string;
  title: string;
}

export interface GoogleFormMetadata {
  formId: string;
  title: string;
  description: string;
  responderUri: string;
  questions: GoogleFormQuestionMeta[];
}

export interface GoogleFormRawAnswer {
  questionId?: string;
  textAnswers?: {
    answers?: Array<{ value?: string }>;
  };
}

export interface GoogleFormRawResponse {
  responseId: string;
  createTime?: string;
  lastSubmittedTime?: string;
  respondentEmail?: string;
  answers?: Record<string, GoogleFormRawAnswer>;
}

export interface QuoteReportField {
  label: string;
  value: string;
}

export interface QuoteReportData {
  protocol: string;
  source: 'montador' | 'google-forms';
  sourceLabel: string;
  createdAtIso: string;
  createdAtDisplay: string;
  companyName: string;
  cnpj: string;
  cep?: string;
  city: string;
  whatsapp: string;
  email: string;
  brands: string[];
  items: string[];
  notes: string;
  extraFields: QuoteReportField[];
  formTitle?: string;
  formUrl?: string;
  responseId?: string;
}

export const CLUIS_DEFAULT_FORM_TITLE =
  'Cluis Representações — Solicitação de Cotação B2B';

export function extractGoogleFormId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  const urlMatch = trimmed.match(/\/forms\/d\/(?:e\/)?([a-zA-Z0-9_-]{10,})/);
  if (urlMatch?.[1]) {
    return urlMatch[1];
  }

  if (/^[a-zA-Z0-9_-]{15,}$/.test(trimmed)) {
    return trimmed;
  }

  return null;
}

export function buildGoogleFormEmbedUrl(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  const publicEmbedMatch = trimmed.match(
    /https?:\/\/docs\.google\.com\/forms\/d\/e\/([a-zA-Z0-9_-]{10,})/,
  );
  if (publicEmbedMatch?.[1]) {
    return `https://docs.google.com/forms/d/e/${encodeURIComponent(publicEmbedMatch[1])}/viewform?embedded=true`;
  }

  const formId = extractGoogleFormId(trimmed);
  if (!formId) return null;
  return `https://docs.google.com/forms/d/${encodeURIComponent(formId)}/viewform?embedded=true`;
}

export function resolveRequestedBrandIds(brandLabels: string[]): BrandId[] {
  const result: BrandId[] = [];
  for (const raw of brandLabels) {
    const normalized = raw
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
    if (!normalized) continue;

    let matched: BrandId | null = null;
    if (normalized.includes('roma')) {
      matched = 'roma';
    } else if (normalized.includes('soprano')) {
      matched = 'soprano';
    } else if (normalized.includes('carbografite') || normalized.includes('carbo')) {
      matched = 'carbografite';
    }

    if (matched && !result.includes(matched)) {
      result.push(matched);
    }
  }
  return result;
}

export function buildCluisFormBatchUpdatePayload() {
  return {
    requests: [
      {
        updateFormInfo: {
          info: {
            description:
              'Formulário oficial de cotação comercial da Cluis Representações (Roma Pincéis, Soprano e Carbografite). Atendimento exclusivo para empresas com CNPJ e Inscrição Estadual na Baixada Santista e Vale do Ribeira.',
          },
          updateMask: 'description',
        },
      },
      {
        createItem: {
          item: {
            title: 'Razão Social ou Nome Fantasia da Empresa',
            questionItem: {
              question: {
                required: true,
                textQuestion: { paragraph: false },
              },
            },
          },
          location: { index: 0 },
        },
      },
      {
        createItem: {
          item: {
            title: 'CNPJ da Empresa',
            questionItem: {
              question: {
                required: true,
                textQuestion: { paragraph: false },
              },
            },
          },
          location: { index: 1 },
        },
      },
      {
        createItem: {
          item: {
            title: 'Cidade / Município',
            questionItem: {
              question: {
                required: true,
                textQuestion: { paragraph: false },
              },
            },
          },
          location: { index: 2 },
        },
      },
      {
        createItem: {
          item: {
            title: 'WhatsApp Comercial com DDD',
            questionItem: {
              question: {
                required: true,
                textQuestion: { paragraph: false },
              },
            },
          },
          location: { index: 3 },
        },
      },
      {
        createItem: {
          item: {
            title: 'E-mail Comercial',
            questionItem: {
              question: {
                required: true,
                textQuestion: { paragraph: false },
              },
            },
          },
          location: { index: 4 },
        },
      },
      {
        createItem: {
          item: {
            title: 'Fábricas de Interesse',
            questionItem: {
              question: {
                required: true,
                choiceQuestion: {
                  type: 'CHECKBOX',
                  options: [
                    { value: 'Roma Pincéis' },
                    { value: 'Soprano' },
                    { value: 'Carbografite' },
                  ],
                },
              },
            },
          },
          location: { index: 5 },
        },
      },
      {
        createItem: {
          item: {
            title: 'Linhas, Produtos ou Referências Solicitadas',
            questionItem: {
              question: {
                required: false,
                textQuestion: { paragraph: true },
              },
            },
          },
          location: { index: 6 },
        },
      },
      {
        createItem: {
          item: {
            title: 'Observações Adicionais ou Prazo Desejado',
            questionItem: {
              question: {
                required: false,
                textQuestion: { paragraph: true },
              },
            },
          },
          location: { index: 7 },
        },
      },
    ],
  };
}

export function formatPtBrDateTime(iso?: string): string {
  const date = iso ? new Date(iso) : new Date();
  if (Number.isNaN(date.getTime())) {
    return new Date().toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }
  return date.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function generateQuoteProtocol(seed?: string, nowDate = new Date()): string {
  const y = nowDate.getFullYear();
  const m = String(nowDate.getMonth() + 1).padStart(2, '0');
  const d = String(nowDate.getDate()).padStart(2, '0');
  if (seed) {
    const cleanSeed = seed.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
    const suffix = cleanSeed.slice(-4).padStart(4, '0');
    return `CLU-${y}${m}${d}-${suffix}`;
  }
  const randomDigits = String(
    ((nowDate.getHours() * 3600 + nowDate.getMinutes() * 60 + nowDate.getSeconds()) *
      17 +
      (nowDate.getMilliseconds() % 97)) %
      9000 +
      1000,
  );
  return `CLU-${y}${m}${d}-${randomDigits}`;
}

export function createQuoteReportFromDraft(
  draft: B2BQuoteDraft,
  linkedForm?: { title: string; responderUri: string } | null,
  nowDate = new Date(),
): QuoteReportData {
  const brandNames = draft.selectedBrands
    .map((id) => BRANDS.find((b) => b.id === id)?.name)
    .filter(Boolean) as string[];

  const items = (draft.quoteItems ?? []).map((item) => item.name);
  const createdAtIso = nowDate.toISOString();

  return {
    protocol: generateQuoteProtocol(undefined, nowDate),
    source: 'montador',
    sourceLabel: 'Montador de Cotação',
    createdAtIso,
    createdAtDisplay: formatPtBrDateTime(createdAtIso),
    companyName: draft.companyName.trim(),
    cnpj: draft.cnpj.trim(),
    cep: draft.cep.trim() || undefined,
    city: draft.city.trim(),
    whatsapp: draft.whatsapp.trim(),
    email: draft.email.trim(),
    brands: brandNames,
    items,
    notes: draft.itemsDescription.trim(),
    extraFields: [],
    formTitle: linkedForm?.title,
    formUrl: linkedForm?.responderUri,
  };
}

function normalizeTextKey(label: string): string {
  return label
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function normalizeFormResponseToReport(
  formMeta: GoogleFormMetadata,
  response: GoogleFormRawResponse,
): QuoteReportData {
  const questionTitleById = new Map<string, string>();
  for (const q of formMeta.questions) {
    questionTitleById.set(q.questionId, q.title);
  }

  let companyName = '';
  let cnpj = '';
  let cep = '';
  let city = '';
  let whatsapp = '';
  let email = response.respondentEmail?.trim() || '';
  const brands: string[] = [];
  const items: string[] = [];
  let notes = '';
  const extraFields: QuoteReportField[] = [];

  const orderedEntries: Array<{ label: string; values: string[] }> = [];
  const answersMap = response.answers ?? {};

  // Follow form question order first
  const visitedIds = new Set<string>();
  for (const q of formMeta.questions) {
    const raw = answersMap[q.questionId];
    if (!raw) continue;
    visitedIds.add(q.questionId);
    const values = (raw.textAnswers?.answers ?? [])
      .map((a) => (a.value ?? '').trim())
      .filter(Boolean);
    if (values.length > 0) {
      orderedEntries.push({ label: q.title, values });
    }
  }

  // Include any remaining answers whose questionId wasn't in metadata
  for (const [qId, raw] of Object.entries(answersMap)) {
    if (visitedIds.has(qId)) continue;
    const values = (raw.textAnswers?.answers ?? [])
      .map((a) => (a.value ?? '').trim())
      .filter(Boolean);
    if (values.length > 0) {
      orderedEntries.push({
        label: questionTitleById.get(qId) ?? `Campo ${qId}`,
        values,
      });
    }
  }

  for (const entry of orderedEntries) {
    const key = normalizeTextKey(entry.label);
    const joined = entry.values.join(', ');

    if (
      !companyName &&
      (key.includes('razao') ||
        key.includes('fantasia') ||
        key.includes('empresa') ||
        key.includes('loja') ||
        key.includes('cliente'))
    ) {
      companyName = joined;
    } else if (!cnpj && key.includes('cnpj')) {
      cnpj = joined;
    } else if (!cep && key.includes('cep')) {
      cep = joined;
    } else if (
      !city &&
      (key.includes('cidade') || key.includes('municipio'))
    ) {
      city = joined;
    } else if (
      !whatsapp &&
      (key.includes('whatsapp') ||
        key.includes('telefone') ||
        key.includes('celular') ||
        key.includes('fone'))
    ) {
      whatsapp = joined;
    } else if (!email && (key.includes('e-mail') || key.includes('email'))) {
      email = joined;
    } else if (
      key.includes('fabrica') ||
      key.includes('marca') ||
      key.includes('industria')
    ) {
      for (const v of entry.values) {
        if (!brands.includes(v)) brands.push(v);
      }
    } else if (
      key.includes('produto') ||
      key.includes('linha') ||
      key.includes('item') ||
      key.includes('itens') ||
      key.includes('referencia')
    ) {
      const splitItems = entry.values
        .flatMap((v) => v.split(/\n|;/))
        .map((s) => s.trim())
        .filter(Boolean);
      items.push(...splitItems);
    } else if (
      !notes &&
      (key.includes('observa') ||
        key.includes('prazo') ||
        key.includes('detalhe') ||
        key.includes('mensagem'))
    ) {
      notes = entry.values.join('\n');
    } else {
      extraFields.push({ label: entry.label, value: joined });
    }
  }

  const submittedIso =
    response.lastSubmittedTime || response.createTime || new Date().toISOString();
  const submittedDate = new Date(submittedIso);

  return {
    protocol: generateQuoteProtocol(
      response.responseId,
      Number.isNaN(submittedDate.getTime()) ? new Date() : submittedDate,
    ),
    source: 'google-forms',
    sourceLabel: 'Google Forms',
    createdAtIso: submittedIso,
    createdAtDisplay: formatPtBrDateTime(submittedIso),
    companyName,
    cnpj,
    cep: cep || undefined,
    city,
    whatsapp,
    email,
    brands,
    items,
    notes,
    extraFields,
    formTitle: formMeta.title,
    formUrl: formMeta.responderUri,
    responseId: response.responseId,
  };
}

export function buildQuoteReportWhatsAppMessage(
  report: QuoteReportData,
  pdfAccessUrl?: string,
): string {
  const lines: string[] = [
    '*RELATÓRIO COMERCIAL DE COTAÇÃO — CLUIS REPRESENTAÇÕES*',
    `Protocolo: ${report.protocol}`,
    `Data: ${report.createdAtDisplay}`,
    '',
    `Empresa: ${report.companyName || '(não informada)'}`,
    `CNPJ: ${report.cnpj || '(não informado)'}`,
    `Cidade: ${report.city || '(não informada)'}`,
  ];

  if (report.cep) {
    lines.push(`CEP: ${report.cep}`);
  }
  if (report.whatsapp) {
    lines.push(`WhatsApp: ${report.whatsapp}`);
  }
  if (report.email) {
    lines.push(`E-mail: ${report.email}`);
  }
  if (report.brands.length > 0) {
    lines.push(`Fábricas: ${report.brands.join(', ')}`);
  }

  if (report.items.length > 0) {
    lines.push('');
    lines.push('Produtos e linhas solicitadas:');
    for (const item of report.items) {
      lines.push(`- ${item}`);
    }
  }

  if (report.notes) {
    lines.push('');
    lines.push(`Observações: ${report.notes}`);
  }

  const trimmedPdfUrl = pdfAccessUrl?.trim();
  if (trimmedPdfUrl) {
    lines.push('');
    lines.push(`Relatório em PDF: ${trimmedPdfUrl}`);
  }

  return lines.join('\n');
}

export function buildConsolidatedWhatsAppDispatchUrl(
  report: QuoteReportData,
  pdfAccessUrl?: string,
): string {
  const message = buildQuoteReportWhatsAppMessage(report, pdfAccessUrl);
  return buildWhatsAppUrl(PRIMARY_CONTACT.phoneRaw, message);
}

export function buildFormShareWhatsAppUrl(
  formTitle: string,
  responderUri: string,
): string {
  const message = [
    `Olá! Segue o formulário oficial de cotação da Cluis Representações (${formTitle}):`,
    '',
    responderUri,
    '',
    `Qualquer dúvida, fico à disposição no WhatsApp ${PRIMARY_CONTACT.phoneDisplay}.`,
  ].join('\n');

  return `https://api.whatsapp.com/send?text=${encodeURIComponent(message)}`;
}

export function buildClientReplyWhatsAppUrl(
  report: QuoteReportData,
  pdfAccessUrl?: string,
): string | null {
  const digits = report.whatsapp.replace(/\D/g, '');
  if (digits.length < 10) return null;
  const fullNumber = digits.startsWith('55') ? digits : `55${digits}`;
  const greeting = [
    `Olá${report.companyName ? `, equipe ${report.companyName}` : ''}!`,
    `Recebemos sua solicitação de cotação (${report.protocol}) na Cluis Representações.`,
    '',
    buildQuoteReportWhatsAppMessage(report, pdfAccessUrl),
  ].join('\n');
  return buildWhatsAppUrl(fullNumber, greeting);
}
