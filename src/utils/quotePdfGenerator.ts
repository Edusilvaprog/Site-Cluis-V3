import { createElement } from 'react';
import { MEDIA_ASSETS, type BrandId } from '../data/cluisData';
import {
  buildExecutiveProposalFromDraft,
  buildExecutiveProposalWhatsAppMessage,
  buildExecutiveProposalWhatsAppUrl,
  resolveSelectedBrandIds,
  type ExecutiveProposalData,
  type PdfLoadedImageAsset,
} from './pdfDocumentData';
import type { B2BQuoteDraft } from './quoteLogic';
import {
  executeWhatsAppPdfDispatch,
  type ShareEnvironmentSnapshot,
  type WhatsAppPdfDeliveryMode,
  type WhatsAppPdfDispatchResult,
} from './whatsappPdfDispatch';

const BRAND_LOGO_MAP: Record<BrandId, string> = {
  roma: MEDIA_ASSETS.logoRoma,
  soprano: MEDIA_ASSETS.logoSoprano,
  carbografite: MEDIA_ASSETS.logoCarbografite,
};

const pngLogoCache = new Map<string, Promise<PdfLoadedImageAsset | null>>();
let pdfRuntimePromise: Promise<
  [
    typeof import('@react-pdf/renderer'),
    typeof import('../components/QuotePdfDocument'),
  ]
> | null = null;

function loadPdfRuntime() {
  if (!pdfRuntimePromise) {
    pdfRuntimePromise = Promise.all([
      import('@react-pdf/renderer'),
      import('../components/QuotePdfDocument'),
    ]).catch((err) => {
      pdfRuntimePromise = null;
      throw err;
    });
  }
  return pdfRuntimePromise;
}

/**
 * Converts local .webp brand logos to crisp high-DPI PNG data URLs capped at 720px width
 * and caches the rasterized asset in memory so mobile PDF generation completes
 * inside the browser's Web Share API user-activation window.
 */
function loadImageAsPngDataUrl(
  src: string,
): Promise<PdfLoadedImageAsset | null> {
  if (typeof window === 'undefined') return Promise.resolve(null);

  const cached = pngLogoCache.get(src);
  if (cached) return cached;

  const promise = new Promise<PdfLoadedImageAsset | null>((resolve) => {
    let settled = false;
    const finish = (value: PdfLoadedImageAsset | null) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      if (!value) {
        pngLogoCache.delete(src);
      }
      resolve(value);
    };

    const timer = window.setTimeout(() => finish(null), 4000);
    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    img.referrerPolicy = 'no-referrer';
    img.onload = () => {
      try {
        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;
        if (!w || !h) {
          finish(null);
          return;
        }
        const maxRasterWidth = 720;
        const scale = w > maxRasterWidth ? maxRasterWidth / w : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(w * scale));
        canvas.height = Math.max(1, Math.round(h * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          finish(null);
          return;
        }
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        finish({
          dataUrl: canvas.toDataURL('image/png'),
          width: w,
          height: h,
        });
      } catch {
        finish(null);
      }
    };
    img.onerror = () => finish(null);
    img.src = src;
  });

  pngLogoCache.set(src, promise);
  return promise;
}

/**
 * Silently pre-warms @react-pdf/renderer, QuotePdfDocument, and brand logos
 * when the proposal becomes ready so clicking "Enviar no WhatsApp" on mobile
 * generates the PDF fast enough to preserve Web Share API user activation.
 */
export function prewarmQuotePdfRuntime(brandIds: BrandId[] = []): void {
  if (typeof window === 'undefined') return;
  void loadPdfRuntime().catch(() => {});
  void loadImageAsPngDataUrl(MEDIA_ASSETS.logoCluis);
  brandIds.forEach((id) => {
    void loadImageAsPngDataUrl(BRAND_LOGO_MAP[id]);
  });
}

function triggerPdfBlobDownload(blob: Blob, filename: string): void {
  if (typeof document === 'undefined') return;
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.setAttribute('data-cluis-pdf-download', 'true');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 10000);
}

function triggerWhatsAppChatNavigation(whatsappUrl: string): void {
  if (typeof document === 'undefined') return;
  const anchor = document.createElement('a');
  anchor.href = whatsappUrl;
  anchor.target = '_blank';
  anchor.rel = 'noopener noreferrer';
  anchor.setAttribute('data-cluis-whatsapp-dispatch', 'true');
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
}

function captureBrowserShareEnvironment(): ShareEnvironmentSnapshot {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return {
      userAgent: '',
      maxTouchPoints: 0,
      isCoarsePointer: false,
      viewportWidth: 1440,
      hasShare: false,
      canShareFiles: () => false,
    };
  }

  const navWithUaData = navigator as Navigator & {
    userAgentData?: { mobile?: boolean };
  };
  const isCoarsePointer =
    typeof window.matchMedia === 'function'
      ? window.matchMedia('(pointer: coarse)').matches
      : false;

  return {
    userAgent: navigator.userAgent || '',
    userAgentDataMobile:
      typeof navWithUaData.userAgentData?.mobile === 'boolean'
        ? navWithUaData.userAgentData.mobile
        : undefined,
    maxTouchPoints: navigator.maxTouchPoints || 0,
    isCoarsePointer,
    viewportWidth: window.innerWidth || 1440,
    hasShare: typeof navigator.share === 'function',
    canShareFiles: (files: File[]) => {
      if (typeof navigator.canShare !== 'function') return false;
      try {
        return navigator.canShare({ files });
      } catch {
        return false;
      }
    },
    canShareData: (data) => {
      if (typeof navigator.canShare !== 'function') return false;
      try {
        return navigator.canShare(data);
      } catch {
        return false;
      }
    },
  };
}

/**
 * Generates an executive proposal PDF via @react-pdf/renderer containing:
 * - Dark executive header with standardized Cluis Representações logomark
 * - Minimalist grid of strictly ONLY the brands selected by the customer
 * - Executive client details (without form remnants), products table, and notes
 * - Fixed footer with clickable WhatsApp, email, and Instagram commercial contacts
 */
export async function generateQuotePdf(
  report: ExecutiveProposalData,
  quoteDraft?: B2BQuoteDraft,
): Promise<{ blob: Blob; filename: string }> {
  const requestedBrandIds: BrandId[] = quoteDraft
    ? Array.from(new Set(quoteDraft.selectedBrands))
    : resolveSelectedBrandIds(report.brands);

  // Dynamically load @react-pdf/renderer + QuotePdfDocument and rasterize ONLY needed logos in parallel
  const [[{ pdf }, { QuotePdfDocument }], cluisLogo, ...loadedBrandLogos] =
    await Promise.all([
      loadPdfRuntime(),
      loadImageAsPngDataUrl(MEDIA_ASSETS.logoCluis),
      ...requestedBrandIds.map((id) =>
        loadImageAsPngDataUrl(BRAND_LOGO_MAP[id]),
      ),
    ]);

  const brandLogos: Partial<Record<BrandId, PdfLoadedImageAsset | null>> = {};
  requestedBrandIds.forEach((id, idx) => {
    brandLogos[id] = loadedBrandLogos[idx] ?? null;
  });

  const documentElement = createElement(QuotePdfDocument, {
    report,
    quoteDraft,
    cluisLogo,
    brandLogos,
  }) as unknown as Parameters<typeof pdf>[0];

  const blob = await pdf(documentElement).toBlob();
  const filename = `Proposta-Executiva-Cluis-${report.protocol}.pdf`;
  return { blob, filename };
}

/**
 * Convenience helper that builds and renders the executive PDF directly from quoteDraft.
 */
export async function generateQuotePdfFromDraft(
  quoteDraft: B2BQuoteDraft,
): Promise<{ blob: Blob; filename: string; report: ExecutiveProposalData }> {
  const report = buildExecutiveProposalFromDraft(quoteDraft);
  const result = await generateQuotePdf(report, quoteDraft);
  return { ...result, report };
}

export async function downloadQuotePdf(
  report: ExecutiveProposalData,
  quoteDraft?: B2BQuoteDraft,
): Promise<{ blob: Blob; filename: string }> {
  const result = await generateQuotePdf(report, quoteDraft);
  triggerPdfBlobDownload(result.blob, result.filename);
  return result;
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Falha ao converter PDF.'));
    reader.readAsDataURL(blob);
  });
}

export async function publishQuotePdfForShare(
  blob: Blob,
  filename: string,
): Promise<string | null> {
  if (typeof window === 'undefined') return null;

  try {
    const pdfBase64 = await blobToBase64(blob);
    const response = await fetch('/api/quote-pdf', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pdfBase64, filename }),
    });
    if (!response.ok) return null;
    const data = (await response.json()) as { url?: string };
    if (!data.url || !data.url.startsWith('/api/quote-pdf/')) return null;
    return `${window.location.origin}${data.url}`;
  } catch {
    return null;
  }
}

export type { WhatsAppPdfDeliveryMode };
export type ConsolidatedWhatsAppDispatchResult = WhatsAppPdfDispatchResult;

/**
 * Generates the executive @react-pdf/renderer PDF automatically and delivers it
 * adaptively per platform:
 * - Mobile with Web Share API (files): shares the native PDF File directly.
 * - Desktop (or browsers without mobile file share): triggers immediate PDF
 *   download AND opens the WhatsApp chat link with consolidated summary + PDF URL.
 */
export async function dispatchQuotePdfViaWhatsApp(
  report: ExecutiveProposalData,
  options?: {
    cachedPdfUrl?: string | null;
    skipNavigation?: boolean;
    quoteDraft?: B2BQuoteDraft;
  },
): Promise<ConsolidatedWhatsAppDispatchResult> {
  return executeWhatsAppPdfDispatch({
    protocol: report.protocol,
    cachedPdfUrl: options?.cachedPdfUrl ?? null,
    skipNavigation: options?.skipNavigation,
    environment: captureBrowserShareEnvironment(),
    generatePdf: () => generateQuotePdf(report, options?.quoteDraft),
    publishPdf: (blob, filename) => publishQuotePdfForShare(blob, filename),
    buildMessage: (pdfUrl) =>
      buildExecutiveProposalWhatsAppMessage(report, pdfUrl),
    buildWhatsAppUrl: (pdfUrl) =>
      buildExecutiveProposalWhatsAppUrl(report, pdfUrl),
    shareNativeFile: async (payload) => {
      if (
        typeof navigator === 'undefined' ||
        typeof navigator.share !== 'function'
      ) {
        throw new Error('Web Share API unavailable');
      }
      await navigator.share(payload);
    },
    downloadPdf: (blob, filename) => triggerPdfBlobDownload(blob, filename),
    afterDownloadDelay: () =>
      new Promise<void>((resolve) => {
        if (typeof window === 'undefined') {
          resolve();
          return;
        }
        window.setTimeout(resolve, 140);
      }),
    openWhatsAppChat: (url) => triggerWhatsAppChatNavigation(url),
  });
}
