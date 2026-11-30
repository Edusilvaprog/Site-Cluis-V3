import assert from 'node:assert/strict';
import test from 'node:test';
import {
  STANDARDIZED_BRAND_LOGO_PDF_BOX,
  STANDARDIZED_CLUIS_LOGO_PDF_BOX,
  buildExecutiveClientGrid,
  buildExecutiveProposalFromDraft,
  buildExecutiveProposalWhatsAppMessage,
  buildPdfWhatsAppFooterLinks,
  extractSelectedBrandsFromDraft,
  extractSelectedBrandsFromReport,
  fitPdfImageDimensions,
  getBrandGridColumnCount,
  getExecutiveBrandCardLayout,
} from './pdfDocumentData';
import { DEFAULT_QUOTE_DRAFT } from './quoteLogic';

test('extractSelectedBrandsFromDraft returns strictly selected brands in order without duplicates', () => {
  const selected = extractSelectedBrandsFromDraft({
    selectedBrands: ['soprano', 'roma', 'soprano'],
  });

  assert.deepEqual(
    selected.map((b) => b.id),
    ['soprano', 'roma'],
  );
  assert.equal(
    selected.some((b) => b.id === 'carbografite'),
    false,
  );
});

test('extractSelectedBrandsFromDraft returns empty list when no brands are chosen', () => {
  const selected = extractSelectedBrandsFromDraft({ selectedBrands: [] });
  assert.deepEqual(selected, []);
});

test('extractSelectedBrandsFromReport resolves normalized brand labels cleanly', () => {
  const selected = extractSelectedBrandsFromReport({
    brands: ['Roma Pincéis', 'Carbografite'],
  });

  assert.deepEqual(
    selected.map((b) => b.id),
    ['roma', 'carbografite'],
  );
  assert.equal(
    selected.some((b) => b.id === 'soprano'),
    false,
  );
});

test('buildPdfWhatsAppFooterLinks generates clickable WhatsApp, email, and Instagram contact links with protocol context', () => {
  const links = buildPdfWhatsAppFooterLinks({
    protocol: 'CLU-20261128-4321',
    companyName: 'Casa das Tintas Santos',
    brands: ['Roma Pincéis', 'Soprano'],
  });

  assert.equal(links.attendantName, 'Carlos');
  assert.equal(links.phoneDisplay, '(13) 99804-5406');
  assert.equal(
    links.quickWhatsAppUrl,
    'https://api.whatsapp.com/send?phone=5513998045406',
  );
  assert.ok(
    links.directWhatsAppUrl.startsWith(
      'https://api.whatsapp.com/send?phone=5513998045406&text=',
    ),
  );
  const decoded = decodeURIComponent(links.directWhatsAppUrl);
  assert.ok(decoded.includes('CLU-20261128-4321'));
  assert.ok(decoded.includes('Casa das Tintas Santos'));
  assert.ok(decoded.includes('Roma Pincéis, Soprano'));
  assert.equal(links.emailUrl, 'mailto:contato@cluisrepresentacoes.com.br');
  assert.equal(links.instagramHandle, '@cluisrep');
  assert.equal(links.instagramUrl, 'https://www.instagram.com/cluisrep/');
});

test('fitPdfImageDimensions preserves natural aspect ratio inside standardized Cluis and brand bounding boxes', () => {
  // Cluis logo 680x407 inside STANDARDIZED_CLUIS_LOGO_PDF_BOX
  const cluisFit = fitPdfImageDimensions(
    680,
    407,
    STANDARDIZED_CLUIS_LOGO_PDF_BOX.maxW,
    STANDARDIZED_CLUIS_LOGO_PDF_BOX.maxH,
  );
  assert.ok(cluisFit.width <= STANDARDIZED_CLUIS_LOGO_PDF_BOX.maxW);
  assert.ok(cluisFit.height <= STANDARDIZED_CLUIS_LOGO_PDF_BOX.maxH);
  const naturalRatio = 680 / 407;
  const fittedRatio = cluisFit.width / cluisFit.height;
  assert.ok(Math.abs(naturalRatio - fittedRatio) < 0.02);

  // Soprano wide wordmark 352x50 inside standardized PDF box
  const sopranoFit = fitPdfImageDimensions(
    352,
    50,
    STANDARDIZED_BRAND_LOGO_PDF_BOX.soprano.maxW,
    STANDARDIZED_BRAND_LOGO_PDF_BOX.soprano.maxH,
  );
  assert.equal(sopranoFit.width, STANDARDIZED_BRAND_LOGO_PDF_BOX.soprano.maxW);
  assert.ok(sopranoFit.height <= STANDARDIZED_BRAND_LOGO_PDF_BOX.soprano.maxH);
});

test('getBrandGridColumnCount and getExecutiveBrandCardLayout map selected counts cleanly', () => {
  assert.equal(getBrandGridColumnCount(0), 1);
  assert.equal(getBrandGridColumnCount(1), 1);
  assert.equal(getBrandGridColumnCount(2), 2);
  assert.equal(getBrandGridColumnCount(3), 3);
  assert.equal(getBrandGridColumnCount(5), 3);

  assert.equal(getExecutiveBrandCardLayout(1), 'horizontal');
  assert.equal(getExecutiveBrandCardLayout(2), 'two-col');
  assert.equal(getExecutiveBrandCardLayout(3), 'three-col');
});

test('buildExecutiveProposalFromDraft and WhatsApp message contain zero form remnants or empty CNPJ placeholders', () => {
  const proposal = buildExecutiveProposalFromDraft(
    {
      ...DEFAULT_QUOTE_DRAFT,
      selectedBrands: ['roma', 'carbografite'],
      quoteItems: [{ id: '1', name: 'Rolos de Pintura' }],
      companyName: 'Constrular Litoral Ltda',
      cnpj: '',
      city: 'Santos - SP',
      cep: '11015-000',
      whatsapp: '(13) 99123-4567',
      email: 'compras@constrular.com.br',
      itemsDescription: 'Retorno com tabela para reposição.',
    },
    new Date('2026-11-28T15:40:00Z'),
  );

  assert.match(proposal.protocol, /^CLU-20261128-\d{4}$/);
  assert.deepEqual(proposal.brands, ['Roma Pincéis', 'Carbografite']);
  assert.deepEqual(proposal.items, ['Rolos de Pintura']);

  const msg = buildExecutiveProposalWhatsAppMessage(
    proposal,
    'https://cluis.example/api/quote-pdf/abcdef1234',
  );
  assert.match(msg, /Pedido de orçamento CLU-/);
  assert.match(msg, /PDF do pedido: https:\/\/cluis\.example/);
  assert.match(msg, /Constrular Litoral Ltda/);
  assert.match(msg, /Roma Pincéis, Carbografite/);
  assert.doesNotMatch(msg, /não informad|formulário|Google Forms|CNPJ:/i);
});

test('buildExecutiveClientGrid omits empty optional CNPJ and avoids form placeholder copy', () => {
  const withoutCnpj = buildExecutiveClientGrid({
    companyName: 'Constrular Litoral Ltda',
    cnpj: '',
    city: 'Santos - SP',
    cep: '11015-000',
    whatsapp: '(13) 99123-4567',
    email: 'compras@constrular.com.br',
  });

  assert.equal(
    withoutCnpj.some((item) => item.id === 'cnpj'),
    false,
  );
  assert.equal(
    withoutCnpj.find((item) => item.id === 'location')?.value,
    'Santos - SP, CEP 11015-000',
  );
  assert.equal(
    withoutCnpj.some((item) => item.value.includes('Não informad')),
    false,
  );

  const withCnpj = buildExecutiveClientGrid({
    companyName: '',
    cnpj: '12.345.678/0001-99',
    city: '',
    cep: '',
    whatsapp: '',
    email: '',
  });

  assert.equal(
    withCnpj.find((item) => item.id === 'cnpj')?.value,
    '12.345.678/0001-99',
  );
  assert.equal(withCnpj.find((item) => item.id === 'company')?.value, '—');
  assert.equal(
    withCnpj.some((item) => item.value.includes('Não informad')),
    false,
  );
});
