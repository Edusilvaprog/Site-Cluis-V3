export type WhatsAppPdfDeliveryMode =
  | 'native-file-share'
  | 'download-and-whatsapp'
  | 'cancelled';

export interface ShareEnvironmentSnapshot {
  userAgent: string;
  userAgentDataMobile?: boolean;
  maxTouchPoints: number;
  isCoarsePointer: boolean;
  viewportWidth: number;
  hasShare: boolean;
  canShareFiles: (files: File[]) => boolean;
  canShareData?: (data: NativeSharePayload) => boolean;
}

export interface NativeSharePayload {
  files: File[];
  title: string;
  text?: string;
}

export interface WhatsAppPdfDispatchResult {
  whatsappUrl: string;
  pdfUrl: string | null;
  filename: string;
  deliveryMode: WhatsAppPdfDeliveryMode;
  downloadedLocally: boolean;
}

export interface ExecuteWhatsAppPdfDispatchDeps {
  protocol: string;
  cachedPdfUrl?: string | null;
  skipNavigation?: boolean;
  environment: ShareEnvironmentSnapshot;
  generatePdf: () => Promise<{ blob: Blob; filename: string }>;
  publishPdf: (blob: Blob, filename: string) => Promise<string | null>;
  buildMessage: (pdfUrl?: string) => string;
  buildWhatsAppUrl: (pdfUrl?: string) => string;
  createPdfFile?: (blob: Blob, filename: string) => File | null;
  shareNativeFile: (payload: NativeSharePayload) => Promise<void>;
  downloadPdf: (blob: Blob, filename: string) => void;
  openWhatsAppChat: (url: string) => void;
  afterDownloadDelay?: () => Promise<void>;
}

const MOBILE_UA_REGEX =
  /android|iphone|ipad|ipod|iemobile|blackberry|opera mini|webos|mobile/i;

/**
 * Distinguishes mobile/tablet touch devices from desktop browsers.
 * Desktop macOS Safari, Windows Edge, and ChromeOS can report
 * `navigator.canShare({ files }) === true`, so checking mobile context
 * ensures desktop users always receive immediate PDF download + WhatsApp chat.
 */
export function isMobileShareEnvironment(
  env: Pick<
    ShareEnvironmentSnapshot,
    'userAgent' | 'userAgentDataMobile' | 'maxTouchPoints' | 'isCoarsePointer' | 'viewportWidth'
  >,
): boolean {
  if (typeof env.userAgentDataMobile === 'boolean') {
    return env.userAgentDataMobile;
  }

  if (MOBILE_UA_REGEX.test(env.userAgent)) {
    return true;
  }

  // Fallback for iPadOS 13+ (desktop UA string) or touch-first compact tablets
  return env.maxTouchPoints > 0 && env.isCoarsePointer && env.viewportWidth <= 1024;
}

export function canUseNativeMobileFileShare(
  env: ShareEnvironmentSnapshot,
  file: File | null,
): boolean {
  if (!file) return false;
  if (!isMobileShareEnvironment(env)) return false;
  if (!env.hasShare) return false;
  try {
    return env.canShareFiles([file]);
  } catch {
    return false;
  }
}

/**
 * Negotiates the safest Web Share API payload for mobile browsers.
 * Android Chrome supports `{ files, title, text }`, while some iOS Safari
 * builds reject `files + text` together and require `{ files, title }`.
 */
export function resolveNativeSharePayload(
  env: ShareEnvironmentSnapshot,
  file: File,
  title: string,
  text: string,
): NativeSharePayload | null {
  if (!canUseNativeMobileFileShare(env, file)) return null;

  const fullPayload: NativeSharePayload = { files: [file], title, text };
  const fileOnlyPayload: NativeSharePayload = { files: [file], title };

  if (typeof env.canShareData === 'function') {
    try {
      if (env.canShareData(fullPayload)) return fullPayload;
    } catch {
      // Try file-only payload next
    }
    try {
      if (env.canShareData(fileOnlyPayload)) return fileOnlyPayload;
    } catch {
      return null;
    }
    return null;
  }

  return fullPayload;
}

export function isShareAbortError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  return 'name' in error && (error as { name?: unknown }).name === 'AbortError';
}

function defaultCreatePdfFile(blob: Blob, filename: string): File | null {
  if (typeof File === 'undefined') return null;
  try {
    return new File([blob], filename, { type: 'application/pdf' });
  } catch {
    return null;
  }
}

/**
 * Orchestrates automatic PDF generation + adaptive delivery:
 * 1. Mobile with Web Share API (files): invokes `navigator.share({ files })`
 *    immediately after PDF generation — without blocking on network upload —
 *    so iOS Safari / Android Chrome transient user activation is preserved.
 *    If the user dismisses the native sheet (`AbortError`), exits cleanly.
 *    If native sharing fails for any other reason, falls back to download + chat.
 * 2. Desktop (or browsers without mobile file share): publishes shareable link
 *    when available, forces immediate PDF download, waits briefly for download
 *    registration if configured, and opens the WhatsApp chat link automatically.
 */
export async function executeWhatsAppPdfDispatch(
  deps: ExecuteWhatsAppPdfDispatchDeps,
): Promise<WhatsAppPdfDispatchResult> {
  const { blob, filename } = await deps.generatePdf();
  const createFile = deps.createPdfFile ?? defaultCreatePdfFile;
  const pdfFile = createFile(blob, filename);

  // Path A: Mobile native file share via Web Share API
  if (!deps.skipNavigation && pdfFile) {
    const shareText = deps.buildMessage(deps.cachedPdfUrl ?? undefined);
    const sharePayload = resolveNativeSharePayload(
      deps.environment,
      pdfFile,
      `Cotação Cluis ${deps.protocol}`,
      shareText,
    );

    if (sharePayload) {
      const fallbackWhatsAppUrl = deps.buildWhatsAppUrl(
        deps.cachedPdfUrl ?? undefined,
      );

      try {
        await deps.shareNativeFile(sharePayload);

        return {
          whatsappUrl: fallbackWhatsAppUrl,
          pdfUrl: deps.cachedPdfUrl ?? null,
          filename,
          deliveryMode: 'native-file-share',
          downloadedLocally: false,
        };
      } catch (error: unknown) {
        if (isShareAbortError(error)) {
          return {
            whatsappUrl: fallbackWhatsAppUrl,
            pdfUrl: deps.cachedPdfUrl ?? null,
            filename,
            deliveryMode: 'cancelled',
            downloadedLocally: false,
          };
        }
        // Non-abort share error (e.g. NotAllowedError): gracefully fall through to desktop flow
      }
    }
  }

  // Path B: Desktop immediate download followed by automatic WhatsApp chat opening
  let pdfUrl = deps.cachedPdfUrl ?? null;
  if (!pdfUrl) {
    try {
      pdfUrl = await deps.publishPdf(blob, filename);
    } catch {
      pdfUrl = null;
    }
  }

  const whatsappUrl = deps.buildWhatsAppUrl(pdfUrl ?? undefined);
  let downloadedLocally = false;

  if (!deps.skipNavigation) {
    deps.downloadPdf(blob, filename);
    downloadedLocally = true;
    if (deps.afterDownloadDelay) {
      await deps.afterDownloadDelay();
    }
    deps.openWhatsAppChat(whatsappUrl);
  }

  return {
    whatsappUrl,
    pdfUrl,
    filename,
    deliveryMode: 'download-and-whatsapp',
    downloadedLocally,
  };
}
