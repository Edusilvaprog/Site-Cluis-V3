import {
  BRANDS,
  COMPANY_CONTACT,
  PRIMARY_CONTACT,
  type BrandId,
  type BrandInfo,
} from '../data/cluisData';
import { buildWhatsAppUrl, type B2BQuoteDraft } from './quoteLogic';

export interface PdfLoadedImageAsset {
  dataUrl: string;
  width: number;
  height: number;
}

/**
 * Clean, form-free executive proposal payload shared across QuoteSection,
 * QuoteReportModal, QuotePdfDocument (@react-pdf/renderer), and quotePdfGenerator.
 */
export interface ExecutiveProposalData {
  protocol: string;
  createdAtIso: string;
  createdAtDisplay: string;
  companyName: string;
  cnpj: string;
  city: string;
  cep?: string;
  whatsapp: string;
  email: string;
  brands: string[];
  items: string[];
  notes: string;
}

export interface PdfFooterWhatsAppLinks {
  attendantName: string;
  phoneDisplay: string;
  directWhatsAppUrl: string;
  quickWhatsAppUrl: string;
  email: string;
  emailUrl: string;
  instagramHandle: string;
  instagramUrl: string;
  baseCity: string;
  serviceHours: string;
}

export interface ExecutiveClientGridItem {
  id: 'company' | 'cnpj' | 'location' | 'whatsapp' | 'email' | 'representative';
  label: string;
  value: string;
  monospace?: boolean;
  isEmpty?: boolean;
}

export type ExecutiveBrandCardLayout = 'horizontal' | 'two-col' | 'three-col';

/**
 * Standardized optical bounding box (in PDF points) for the Cluis Representações
 * primary logomark inside the dark executive header plate.
 */
export const STANDARDIZED_CLUIS_LOGO_PDF_BOX = {
  maxW: 96,
  maxH: 36,
} as const;

/**
 * Standardized optical bounding boxes (in PDF points) inside pure-white brand cells
 * so Roma (4.26:1), Soprano (7.04:1), and Carbografite (6.02:1) share balanced visual mass.
 */
export const STANDARDIZED_BRAND_LOGO_PDF_BOX: Record<
  BrandId,
  { maxW: number; maxH: number }
> = {
  roma: { maxW: 88, maxH: 21 },
  soprano: { maxW: 110, maxH: 16 },
  carbografite: { maxW: 108, maxH: 18.5 },
};

function normalizeLabel(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/**
 * Resolves strictly the official Cluis factory IDs from display labels,
 * preserving order and excluding duplicates or unknown labels.
 */
export function resolveSelectedBrandIds(brandLabels: string[]): BrandId[] {
  const seen = new Set<BrandId>();
  const resolved: BrandId[] = [];

  for (const raw of brandLabels) {
    const normalized = normalizeLabel(raw);
    let matched: BrandId | null = null;

    if (normalized.includes('roma')) {
      matched = 'roma';
    } else if (normalized.includes('soprano')) {
      matched = 'soprano';
    } else if (normalized.includes('carbografite')) {
      matched = 'carbografite';
    }

    if (matched && !seen.has(matched)) {
      seen.add(matched);
      resolved.push(matched);
    }
  }

  return resolved;
}

function formatProtocolTimestamp(date: Date): {
  protocol: string;
  createdAtIso: string;
  createdAtDisplay: string;
} {
  const pad = (n: number) => String(n).padStart(2, '0');
  const y = date.getFullYear();
  const m = pad(date.getMonth() + 1);
  const d = pad(date.getDate());
  const hh = pad(date.getHours());
  const mm = pad(date.getMinutes());
  const suffix = String((date.getTime() % 9000) + 1000);

  return {
    protocol: `CLU-${y}${m}${d}-${suffix}`,
    createdAtIso: date.toISOString(),
    createdAtDisplay: `${d}/${m}/${y} ${hh}:${mm}`,
  };
}

/**
 * Builds a clean, form-free ExecutiveProposalData object directly from the B2B quote draft.
 */
export function buildExecutiveProposalFromDraft(
  draft: B2BQuoteDraft,
  now = new Date(),
): ExecutiveProposalData {
  const { protocol, createdAtIso, createdAtDisplay } =
    formatProtocolTimestamp(now);

  const selectedBrands = extractSelectedBrandsFromDraft(draft).map(
    (b) => b.name,
  );

  return {
    protocol,
    createdAtIso,
    createdAtDisplay,
    companyName: draft.companyName.trim(),
    cnpj: draft.cnpj.trim(),
    city: draft.city.trim(),
    cep: draft.cep.trim(),
    whatsapp: draft.whatsapp.trim(),
    email: draft.email.trim(),
    brands: selectedBrands,
    items: (draft.quoteItems ?? [])
      .map((item) => item.name.trim())
      .filter(Boolean),
    notes: draft.itemsDescription.trim(),
  };
}

/**
 * Builds a clean executive WhatsApp message without form placeholders or empty CNPJ labels.
 */
export function buildExecutiveProposalWhatsAppMessage(
  proposal: ExecutiveProposalData,
  pdfUrl?: string | null,
): string {
  const lines: string[] = [
    '*PROPOSTA EXECUTIVA DE COTAÇÃO — CLUIS REPRESENTAÇÕES*',
    `Protocolo: ${proposal.protocol}`,
    `Emitida em: ${proposal.createdAtDisplay}`,
    '',
    '*IDENTIFICAÇÃO DO SOLICITANTE*',
  ];

  if (proposal.companyName) {
    lines.push(`Empresa / Solicitante: ${proposal.companyName}`);
  }
  if (proposal.cnpj) {
    lines.push(`CNPJ: ${proposal.cnpj}`);
  }
  if (proposal.city || proposal.cep) {
    const location = proposal.city
      ? proposal.cep
        ? `${proposal.city} (CEP ${proposal.cep})`
        : proposal.city
      : `CEP ${proposal.cep}`;
    lines.push(`Localidade: ${location}`);
  }
  if (proposal.whatsapp) {
    lines.push(`WhatsApp: ${proposal.whatsapp}`);
  }
  if (proposal.email) {
    lines.push(`E-mail: ${proposal.email}`);
  }

  lines.push('');
  lines.push('*ESCOPO DA PROPOSTA*');
  lines.push(
    `Fábricas selecionadas: ${proposal.brands.length > 0 ? proposal.brands.join(', ') : 'Portfólio Cluis'}`,
  );

  if (proposal.items.length > 0) {
    lines.push('Linhas / Produtos solicitados:');
    proposal.items.forEach((item, index) => {
      lines.push(`  ${String(index + 1).padStart(2, '0')}. ${item}`);
    });
  }

  if (proposal.notes) {
    lines.push(`Observações: ${proposal.notes}`);
  }

  if (pdfUrl) {
    lines.push('');
    lines.push(`Proposta em PDF: ${pdfUrl}`);
  }

  lines.push('');
  lines.push(
    'Aguardando retorno com tabela e condições comerciais direto das fábricas.',
  );

  return lines.join('\n');
}

export function buildExecutiveProposalWhatsAppUrl(
  proposal: ExecutiveProposalData,
  pdfUrl?: string | null,
): string {
  return buildWhatsAppUrl(
    PRIMARY_CONTACT.phoneRaw,
    buildExecutiveProposalWhatsAppMessage(proposal, pdfUrl),
  );
}

/**
 * Returns the clean executive column count (1, 2, or 3) for the selected brands grid.
 */
export function getBrandGridColumnCount(brandCount: number): 1 | 2 | 3 {
  if (brandCount <= 1) return 1;
  if (brandCount === 2) return 2;
  return 3;
}

/**
 * Maps selected brand count to the appropriate executive card layout:
 * - 1 brand -> horizontal executive card (avoids an overly stretched vertical card)
 * - 2 brands -> 2 balanced columns
 * - 3+ brands -> 3 balanced columns
 */
export function getExecutiveBrandCardLayout(
  brandCount: number,
): ExecutiveBrandCardLayout {
  if (brandCount <= 1) return 'horizontal';
  if (brandCount === 2) return 'two-col';
  return 'three-col';
}

/**
 * Builds the clean, form-free 2-column executive client identification grid
 * shared between QuoteReportModal and QuotePdfDocument.
 * Optional CNPJ is omitted when empty; unfilled fields display an executive em-dash (—)
 * instead of form placeholders ("Não informado").
 */
export function buildExecutiveClientGrid(
  report: Pick<
    ExecutiveProposalData,
    'companyName' | 'cnpj' | 'city' | 'cep' | 'whatsapp' | 'email'
  >,
): ExecutiveClientGridItem[] {
  const company = report.companyName.trim();
  const cnpj = report.cnpj.trim();
  const city = report.city.trim();
  const cep = (report.cep ?? '').trim();
  const whatsapp = report.whatsapp.trim();
  const email = report.email.trim();

  const locationValue = city
    ? cep
      ? `${city} · CEP ${cep}`
      : city
    : cep
      ? `CEP ${cep}`
      : '—';

  const items: ExecutiveClientGridItem[] = [
    {
      id: 'company',
      label: 'Empresa / Solicitante',
      value: company || '—',
      isEmpty: !company,
    },
  ];

  if (cnpj) {
    items.push({
      id: 'cnpj',
      label: 'CNPJ',
      value: cnpj,
      monospace: true,
    });
  }

  items.push(
    {
      id: 'location',
      label: 'Cidade / Localidade',
      value: locationValue,
      isEmpty: locationValue === '—',
    },
    {
      id: 'whatsapp',
      label: 'WhatsApp',
      value: whatsapp || '—',
      monospace: Boolean(whatsapp),
      isEmpty: !whatsapp,
    },
    {
      id: 'email',
      label: 'E-mail',
      value: email || '—',
      isEmpty: !email,
    },
    {
      id: 'representative',
      label: 'Representante Comercial',
      value: `${PRIMARY_CONTACT.name} · ${PRIMARY_CONTACT.phoneDisplay}`,
    },
  );

  return items;
}

/**
 * Extracts strictly the brands selected by the customer from quoteDraft,
 * preserving selection order and excluding unselected brands.
 */
export function extractSelectedBrandsFromDraft(
  quoteDraft: Pick<B2BQuoteDraft, 'selectedBrands'>,
): BrandInfo[] {
  const seen = new Set<BrandId>();
  const result: BrandInfo[] = [];

  for (const id of quoteDraft.selectedBrands) {
    if (seen.has(id)) continue;
    const found = BRANDS.find((brand) => brand.id === id);
    if (found) {
      seen.add(id);
      result.push(found);
    }
  }

  return result;
}

/**
 * Resolves strictly the selected BrandInfo entries from ExecutiveProposalData.
 */
export function extractSelectedBrandsFromReport(
  report: Pick<ExecutiveProposalData, 'brands'>,
): BrandInfo[] {
  const ids = resolveSelectedBrandIds(report.brands);
  return ids
    .map((id) => BRANDS.find((brand) => brand.id === id))
    .filter((brand): brand is BrandInfo => Boolean(brand));
}

/**
 * Computes aspect-ratio-preserving dimensions (in PDF points) bounded by maxW x maxH.
 */
export function fitPdfImageDimensions(
  naturalW: number,
  naturalH: number,
  maxW: number,
  maxH: number,
): { width: number; height: number } {
  if (naturalW <= 0 || naturalH <= 0 || maxW <= 0 || maxH <= 0) {
    return { width: Math.max(1, maxW), height: Math.max(1, maxH) };
  }
  const ratio = Math.min(maxW / naturalW, maxH / naturalH);
  return {
    width: Math.round(naturalW * ratio * 100) / 100,
    height: Math.round(naturalH * ratio * 100) / 100,
  };
}

/**
 * Builds clickable commercial WhatsApp, email, and Instagram links for the PDF footer.
 */
export function buildPdfWhatsAppFooterLinks(
  report: Pick<ExecutiveProposalData, 'protocol' | 'companyName' | 'brands'>,
): PdfFooterWhatsAppLinks {
  const companySnippet = report.companyName
    ? ` da empresa ${report.companyName}`
    : '';
  const brandsSnippet =
    report.brands.length > 0 ? ` (${report.brands.join(', ')})` : '';

  const message = `Olá, ${PRIMARY_CONTACT.name}! Gostaria de acompanhar a proposta executiva ${report.protocol}${companySnippet}${brandsSnippet}.`;

  return {
    attendantName: PRIMARY_CONTACT.name,
    phoneDisplay: PRIMARY_CONTACT.phoneDisplay,
    directWhatsAppUrl: buildWhatsAppUrl(PRIMARY_CONTACT.phoneRaw, message),
    quickWhatsAppUrl: `https://api.whatsapp.com/send?phone=${PRIMARY_CONTACT.phoneRaw}`,
    email: COMPANY_CONTACT.email,
    emailUrl: `mailto:${COMPANY_CONTACT.email}`,
    instagramHandle: COMPANY_CONTACT.instagramHandle,
    instagramUrl: COMPANY_CONTACT.instagramUrl,
    baseCity: COMPANY_CONTACT.baseCity,
    serviceHours: COMPANY_CONTACT.serviceHours,
  };
}
