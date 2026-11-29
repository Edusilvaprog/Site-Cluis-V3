import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCluisFormBatchUpdatePayload,
  buildConsolidatedWhatsAppDispatchUrl,
  buildFormShareWhatsAppUrl,
  buildGoogleFormEmbedUrl,
  buildQuoteReportWhatsAppMessage,
  createQuoteReportFromDraft,
  extractGoogleFormId,
  normalizeFormResponseToReport,
  resolveRequestedBrandIds,
} from './googleFormsLogic.ts';
import { DEFAULT_QUOTE_DRAFT } from './quoteLogic.ts';

test('extractGoogleFormId parses full edit URLs, viewform URLs, and raw IDs', () => {
  assert.equal(
    extractGoogleFormId(
      'https://docs.google.com/forms/d/1FAIpQLSeAbCdEfGhIjKlMnOpQrStUvWxYz/edit',
    ),
    '1FAIpQLSeAbCdEfGhIjKlMnOpQrStUvWxYz',
  );
  assert.equal(
    extractGoogleFormId(
      'https://docs.google.com/forms/d/e/1FAIpQLSd9876543210abcdef/viewform?usp=sf_link',
    ),
    '1FAIpQLSd9876543210abcdef',
  );
  assert.equal(
    extractGoogleFormId('1AbCdEfGhIjKlMnOpQrSt'),
    '1AbCdEfGhIjKlMnOpQrSt',
  );
  assert.equal(extractGoogleFormId('short'), null);
});

test('buildGoogleFormEmbedUrl builds clean embedded iframe URLs', () => {
  assert.equal(
    buildGoogleFormEmbedUrl(
      'https://docs.google.com/forms/d/e/1FAIpQLSd9876543210abcdef/viewform?usp=sf_link',
    ),
    'https://docs.google.com/forms/d/e/1FAIpQLSd9876543210abcdef/viewform?embedded=true',
  );
  assert.equal(
    buildGoogleFormEmbedUrl(
      'https://docs.google.com/forms/d/1FAIpQLSeAbCdEfGhIjKlMnOpQrStUvWxYz/edit',
    ),
    'https://docs.google.com/forms/d/1FAIpQLSeAbCdEfGhIjKlMnOpQrStUvWxYz/viewform?embedded=true',
  );
});

test('resolveRequestedBrandIds returns only the factories requested without duplicates', () => {
  assert.deepEqual(resolveRequestedBrandIds(['Roma Pincéis', 'Soprano']), [
    'roma',
    'soprano',
  ]);
  assert.deepEqual(resolveRequestedBrandIds(['Carbografite']), [
    'carbografite',
  ]);
  assert.deepEqual(resolveRequestedBrandIds(['Outra Marca']), []);
});

test('buildCluisFormBatchUpdatePayload defines official Cluis B2B questions', () => {
  const payload = buildCluisFormBatchUpdatePayload();
  assert.equal(payload.requests.length, 9);
  const firstQuestion = payload.requests[1] as {
    createItem: { item: { title: string } };
  };
  assert.match(firstQuestion.createItem.item.title, /Razão Social/i);
});

test('createQuoteReportFromDraft builds a complete report and WhatsApp summary', () => {
  const report = createQuoteReportFromDraft(
    {
      ...DEFAULT_QUOTE_DRAFT,
      selectedBrands: ['roma', 'soprano'],
      quoteItems: [{ id: '1', name: 'Rolos de Pintura' }],
      companyName: 'Casa Central Materiais Ltda',
      cnpj: '12.345.678/0001-99',
      city: 'Praia Grande',
      whatsapp: '(13) 99123-4567',
      email: 'compras@casacentral.com.br',
      itemsDescription: 'Entrega preferencial até sexta.',
    },
    null,
    new Date('2026-11-27T14:30:00Z'),
  );

  assert.match(report.protocol, /^CLU-20261127-\d{4}$/);
  assert.deepEqual(report.brands, ['Roma Pincéis', 'Soprano']);
  assert.deepEqual(report.items, ['Rolos de Pintura']);

  const pdfUrl = 'https://cluis.example/api/quote-pdf/0123456789abcdef01234567';
  const msg = buildQuoteReportWhatsAppMessage(report, pdfUrl);
  assert.match(msg, /RELATÓRIO COMERCIAL DE COTAÇÃO/);
  assert.match(msg, /Casa Central Materiais Ltda/);
  assert.match(msg, /Roma Pincéis, Soprano/);
  assert.match(msg, /Rolos de Pintura/);
  assert.match(msg, /Relatório em PDF: https:\/\/cluis\.example\/api\/quote-pdf\/0123456789abcdef01234567/);
  assert.doesNotMatch(msg, /Google Forms|Informações do formulário/i);

  const dispatchUrl = buildConsolidatedWhatsAppDispatchUrl(report, pdfUrl);
  assert.ok(dispatchUrl.startsWith('https://api.whatsapp.com/send?phone=5513998045406&text='));
  assert.match(decodeURIComponent(dispatchUrl), /api\/quote-pdf\/0123456789abcdef01234567/);
});

test('normalizeFormResponseToReport maps standard Cluis questions and preserves custom fields', () => {
  const report = normalizeFormResponseToReport(
    {
      formId: 'form-123',
      title: 'Cotação Cluis B2B',
      description: '',
      responderUri: 'https://docs.google.com/forms/d/form-123/viewform',
      questions: [
        { questionId: 'q1', title: 'Razão Social ou Nome Fantasia da Empresa' },
        { questionId: 'q2', title: 'CNPJ da Empresa' },
        { questionId: 'q3', title: 'Cidade / Município' },
        { questionId: 'q4', title: 'WhatsApp Comercial com DDD' },
        { questionId: 'q5', title: 'Fábricas de Interesse' },
        { questionId: 'q6', title: 'Linhas, Produtos ou Referências Solicitadas' },
        { questionId: 'q7', title: 'Setor da Loja' },
      ],
    },
    {
      responseId: 'RESP9988',
      lastSubmittedTime: '2026-11-27T15:00:00Z',
      answers: {
        q1: { textAnswers: { answers: [{ value: 'Depósito Litoral Sul' }] } },
        q2: { textAnswers: { answers: [{ value: '45.678.901/0001-22' }] } },
        q3: { textAnswers: { answers: [{ value: 'Santos' }] } },
        q4: { textAnswers: { answers: [{ value: '(13) 99777-8888' }] } },
        q5: {
          textAnswers: {
            answers: [{ value: 'Soprano' }, { value: 'Carbografite' }],
          },
        },
        q6: {
          textAnswers: {
            answers: [{ value: 'Fechaduras Inox\nÓculos de Proteção' }],
          },
        },
        q7: { textAnswers: { answers: [{ value: 'Ferragens e Tintas' }] } },
      },
    },
  );

  assert.equal(report.companyName, 'Depósito Litoral Sul');
  assert.equal(report.city, 'Santos');
  assert.deepEqual(report.brands, ['Soprano', 'Carbografite']);
  assert.deepEqual(report.items, ['Fechaduras Inox', 'Óculos de Proteção']);
  assert.deepEqual(report.extraFields, [
    { label: 'Setor da Loja', value: 'Ferragens e Tintas' },
  ]);
  assert.match(report.protocol, /^CLU-20261127-9988$/);
});

test('buildFormShareWhatsAppUrl encodes form link cleanly', () => {
  const url = buildFormShareWhatsAppUrl(
    'Cotação B2B',
    'https://docs.google.com/forms/d/abc/viewform',
  );
  assert.ok(url.startsWith('https://api.whatsapp.com/send?text='));
  assert.match(decodeURIComponent(url), /docs\.google\.com\/forms\/d\/abc\/viewform/);
});
