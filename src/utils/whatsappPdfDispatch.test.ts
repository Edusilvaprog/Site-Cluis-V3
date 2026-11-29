import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canUseNativeMobileFileShare,
  executeWhatsAppPdfDispatch,
  isMobileShareEnvironment,
  isShareAbortError,
  resolveNativeSharePayload,
  type ShareEnvironmentSnapshot,
} from './whatsappPdfDispatch';

const MOBILE_ANDROID_ENV: ShareEnvironmentSnapshot = {
  userAgent:
    'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36',
  userAgentDataMobile: true,
  maxTouchPoints: 5,
  isCoarsePointer: true,
  viewportWidth: 390,
  hasShare: true,
  canShareFiles: () => true,
};

const MOBILE_IOS_ENV: ShareEnvironmentSnapshot = {
  userAgent:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1',
  maxTouchPoints: 5,
  isCoarsePointer: true,
  viewportWidth: 390,
  hasShare: true,
  canShareFiles: () => true,
};

const DESKTOP_SAFARI_WITH_CANSHARE_ENV: ShareEnvironmentSnapshot = {
  userAgent:
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_5) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15',
  maxTouchPoints: 0,
  isCoarsePointer: false,
  viewportWidth: 1440,
  hasShare: true,
  canShareFiles: () => true,
};

const DESKTOP_WINDOWS_EDGE_ENV: ShareEnvironmentSnapshot = {
  userAgent:
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36 Edg/126.0.0.0',
  userAgentDataMobile: false,
  maxTouchPoints: 0,
  isCoarsePointer: false,
  viewportWidth: 1920,
  hasShare: true,
  canShareFiles: () => true,
};

const FAKE_BLOB = new Blob(['%PDF-1.7 test'], { type: 'application/pdf' });
const FAKE_FILE = new File([FAKE_BLOB], 'Cotacao-Cluis-CLU-01.pdf', {
  type: 'application/pdf',
});

test('isMobileShareEnvironment accurately separates mobile/tablet devices from desktop browsers', () => {
  assert.equal(isMobileShareEnvironment(MOBILE_ANDROID_ENV), true);
  assert.equal(isMobileShareEnvironment(MOBILE_IOS_ENV), true);
  assert.equal(isMobileShareEnvironment(DESKTOP_SAFARI_WITH_CANSHARE_ENV), false);
  assert.equal(isMobileShareEnvironment(DESKTOP_WINDOWS_EDGE_ENV), false);

  // iPadOS desktop-mode UA with coarse pointer & touch points <= 1024px
  assert.equal(
    isMobileShareEnvironment({
      userAgent:
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Safari/605.1.15',
      maxTouchPoints: 5,
      isCoarsePointer: true,
      viewportWidth: 820,
    }),
    true,
  );
});

test('canUseNativeMobileFileShare returns false on desktop even when navigator.canShare({ files }) is true', () => {
  assert.equal(canUseNativeMobileFileShare(MOBILE_ANDROID_ENV, FAKE_FILE), true);
  assert.equal(canUseNativeMobileFileShare(MOBILE_IOS_ENV, FAKE_FILE), true);
  assert.equal(
    canUseNativeMobileFileShare(DESKTOP_SAFARI_WITH_CANSHARE_ENV, FAKE_FILE),
    false,
  );
  assert.equal(
    canUseNativeMobileFileShare(DESKTOP_WINDOWS_EDGE_ENV, FAKE_FILE),
    false,
  );
});

test('mobile with Web Share API generates PDF and shares native File immediately without blocking on upload or downloading', async () => {
  const calls: string[] = [];
  let sharedFilename = '';
  let sharedMime = '';
  let sharedText = '';

  const result = await executeWhatsAppPdfDispatch({
    protocol: 'CLU-2026-0001',
    environment: MOBILE_ANDROID_ENV,
    generatePdf: async () => {
      calls.push('generatePdf');
      return { blob: FAKE_BLOB, filename: 'Cotacao-Cluis-CLU-2026-0001.pdf' };
    },
    publishPdf: async () => {
      calls.push('publishPdf');
      return 'https://cluis.example/api/quote-pdf/123';
    },
    buildMessage: (url) => `Resumo CLU-2026-0001${url ? ` ${url}` : ''}`,
    buildWhatsAppUrl: (url) =>
      `https://api.whatsapp.com/send?phone=5513998045406&text=${encodeURIComponent(url ?? 'msg')}`,
    shareNativeFile: async (payload) => {
      calls.push('shareNativeFile');
      sharedFilename = payload.files[0]?.name ?? '';
      sharedMime = payload.files[0]?.type ?? '';
      sharedText = payload.text ?? '';
    },
    downloadPdf: () => {
      calls.push('downloadPdf');
    },
    openWhatsAppChat: () => {
      calls.push('openWhatsAppChat');
    },
  });

  assert.deepEqual(calls, ['generatePdf', 'shareNativeFile']);
  assert.equal(result.deliveryMode, 'native-file-share');
  assert.equal(result.downloadedLocally, false);
  assert.equal(sharedFilename, 'Cotacao-Cluis-CLU-2026-0001.pdf');
  assert.equal(sharedMime, 'application/pdf');
  assert.match(sharedText, /CLU-2026-0001/);
});

test('mobile user dismissing native share sheet (AbortError) exits cleanly without downloading or opening chat', async () => {
  const calls: string[] = [];
  const abortError = new Error('Share canceled');
  abortError.name = 'AbortError';

  assert.equal(isShareAbortError(abortError), true);

  const result = await executeWhatsAppPdfDispatch({
    protocol: 'CLU-2026-0002',
    environment: MOBILE_IOS_ENV,
    generatePdf: async () => {
      calls.push('generatePdf');
      return { blob: FAKE_BLOB, filename: 'Cotacao-Cluis-CLU-2026-0002.pdf' };
    },
    publishPdf: async () => {
      calls.push('publishPdf');
      return 'https://cluis.example/api/quote-pdf/456';
    },
    buildMessage: () => 'Resumo',
    buildWhatsAppUrl: () => 'https://api.whatsapp.com/send?phone=5513998045406&text=Resumo',
    shareNativeFile: async () => {
      calls.push('shareNativeFile');
      throw abortError;
    },
    downloadPdf: () => {
      calls.push('downloadPdf');
    },
    openWhatsAppChat: () => {
      calls.push('openWhatsAppChat');
    },
  });

  assert.deepEqual(calls, ['generatePdf', 'shareNativeFile']);
  assert.equal(result.deliveryMode, 'cancelled');
  assert.equal(result.downloadedLocally, false);
});

test('mobile native share failure (non-AbortError) gracefully falls back to download + WhatsApp chat link', async () => {
  const calls: string[] = [];
  let openedUrl = '';
  const notAllowed = new Error('Gesture expired');
  notAllowed.name = 'NotAllowedError';

  const result = await executeWhatsAppPdfDispatch({
    protocol: 'CLU-2026-0003',
    environment: MOBILE_IOS_ENV,
    generatePdf: async () => {
      calls.push('generatePdf');
      return { blob: FAKE_BLOB, filename: 'Cotacao-Cluis-CLU-2026-0003.pdf' };
    },
    publishPdf: async () => {
      calls.push('publishPdf');
      return 'https://cluis.example/api/quote-pdf/789';
    },
    buildMessage: () => 'Resumo',
    buildWhatsAppUrl: (url) =>
      `https://api.whatsapp.com/send?phone=5513998045406&text=${encodeURIComponent(url ?? '')}`,
    shareNativeFile: async () => {
      calls.push('shareNativeFile');
      throw notAllowed;
    },
    downloadPdf: () => {
      calls.push('downloadPdf');
    },
    openWhatsAppChat: (url) => {
      calls.push('openWhatsAppChat');
      openedUrl = url;
    },
  });

  assert.deepEqual(calls, [
    'generatePdf',
    'shareNativeFile',
    'publishPdf',
    'downloadPdf',
    'openWhatsAppChat',
  ]);
  assert.equal(result.deliveryMode, 'download-and-whatsapp');
  assert.equal(result.downloadedLocally, true);
  assert.equal(result.pdfUrl, 'https://cluis.example/api/quote-pdf/789');
  assert.match(openedUrl, /api\.whatsapp\.com\/send\?phone=5513998045406/);
  assert.match(openedUrl, /quote-pdf%2F789/);
});

test('desktop browser downloads PDF immediately and opens WhatsApp chat link even when canShare({ files }) is true', async () => {
  const calls: string[] = [];
  let downloadedName = '';
  let openedUrl = '';

  const result = await executeWhatsAppPdfDispatch({
    protocol: 'CLU-2026-0004',
    environment: DESKTOP_SAFARI_WITH_CANSHARE_ENV,
    generatePdf: async () => {
      calls.push('generatePdf');
      return { blob: FAKE_BLOB, filename: 'Cotacao-Cluis-CLU-2026-0004.pdf' };
    },
    publishPdf: async () => {
      calls.push('publishPdf');
      return 'https://cluis.example/api/quote-pdf/desktop1';
    },
    buildMessage: () => 'Resumo desktop',
    buildWhatsAppUrl: (url) =>
      `https://api.whatsapp.com/send?phone=5513998045406&text=${encodeURIComponent(`Resumo ${url ?? ''}`)}`,
    shareNativeFile: async () => {
      calls.push('shareNativeFile');
    },
    downloadPdf: (_blob, filename) => {
      calls.push('downloadPdf');
      downloadedName = filename;
    },
    openWhatsAppChat: (url) => {
      calls.push('openWhatsAppChat');
      openedUrl = url;
    },
  });

  assert.deepEqual(calls, [
    'generatePdf',
    'publishPdf',
    'downloadPdf',
    'openWhatsAppChat',
  ]);
  assert.equal(result.deliveryMode, 'download-and-whatsapp');
  assert.equal(result.downloadedLocally, true);
  assert.equal(downloadedName, 'Cotacao-Cluis-CLU-2026-0004.pdf');
  assert.match(openedUrl, /api\.whatsapp\.com\/send\?phone=5513998045406/);
});

test('desktop flow still downloads PDF and opens WhatsApp chat when publishPdf fails', async () => {
  const calls: string[] = [];

  const result = await executeWhatsAppPdfDispatch({
    protocol: 'CLU-2026-0005',
    environment: DESKTOP_WINDOWS_EDGE_ENV,
    generatePdf: async () => {
      calls.push('generatePdf');
      return { blob: FAKE_BLOB, filename: 'Cotacao-Cluis-CLU-2026-0005.pdf' };
    },
    publishPdf: async () => {
      calls.push('publishPdf');
      throw new Error('Network error');
    },
    buildMessage: () => 'Resumo offline',
    buildWhatsAppUrl: () =>
      'https://api.whatsapp.com/send?phone=5513998045406&text=Resumo%20offline',
    shareNativeFile: async () => {
      calls.push('shareNativeFile');
    },
    downloadPdf: () => {
      calls.push('downloadPdf');
    },
    openWhatsAppChat: () => {
      calls.push('openWhatsAppChat');
    },
  });

  assert.deepEqual(calls, [
    'generatePdf',
    'publishPdf',
    'downloadPdf',
    'openWhatsAppChat',
  ]);
  assert.equal(result.deliveryMode, 'download-and-whatsapp');
  assert.equal(result.downloadedLocally, true);
  assert.equal(result.pdfUrl, null);
});

test('resolveNativeSharePayload falls back to files-only payload when iOS Safari rejects files + text together', () => {
  const iosStrictEnv: ShareEnvironmentSnapshot = {
    ...MOBILE_IOS_ENV,
    canShareData: (data) => Boolean(data.files.length > 0 && !data.text),
  };

  const payload = resolveNativeSharePayload(
    iosStrictEnv,
    FAKE_FILE,
    'Cotação Cluis CLU-IOS',
    'Mensagem longa',
  );

  assert.ok(payload);
  assert.equal(payload.files.length, 1);
  assert.equal(payload.title, 'Cotação Cluis CLU-IOS');
  assert.equal(payload.text, undefined);
});

test('desktop dispatch awaits afterDownloadDelay between forced PDF download and WhatsApp chat opening', async () => {
  const events: string[] = [];

  await executeWhatsAppPdfDispatch({
    protocol: 'CLU-2026-0006',
    environment: DESKTOP_WINDOWS_EDGE_ENV,
    generatePdf: async () => ({
      blob: FAKE_BLOB,
      filename: 'Cotacao-Cluis-CLU-2026-0006.pdf',
    }),
    publishPdf: async () => 'https://cluis.example/api/quote-pdf/seq',
    buildMessage: () => 'Resumo',
    buildWhatsAppUrl: () =>
      'https://api.whatsapp.com/send?phone=5513998045406&text=Resumo',
    shareNativeFile: async () => {
      events.push('shareNativeFile');
    },
    downloadPdf: () => {
      events.push('downloadPdf');
    },
    afterDownloadDelay: async () => {
      events.push('afterDownloadDelay');
    },
    openWhatsAppChat: () => {
      events.push('openWhatsAppChat');
    },
  });

  assert.deepEqual(events, [
    'downloadPdf',
    'afterDownloadDelay',
    'openWhatsAppChat',
  ]);
});
