import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PdfShareStore,
  decodeAndValidatePdfBase64,
  isValidPdfShareId,
  sanitizePdfFilename,
} from './pdfShareStore';

const SAMPLE_PDF_BASE64 = Buffer.from(
  '%PDF-1.4\n1 0 obj << /Type /Catalog >> endobj\n%%EOF\n',
  'ascii',
).toString('base64');

test('sanitizePdfFilename strips path traversal and enforces .pdf extension', () => {
  assert.equal(
    sanitizePdfFilename('../../etc/passwd'),
    'passwd.pdf',
  );
  assert.equal(
    sanitizePdfFilename('Cotacao-Cluis-CLU-20261128-1234.pdf'),
    'Cotacao-Cluis-CLU-20261128-1234.pdf',
  );
  assert.equal(sanitizePdfFilename('   '), 'Cotacao-Cluis.pdf');
});

test('decodeAndValidatePdfBase64 accepts valid PDF payload and rejects non-PDF content', () => {
  const valid = decodeAndValidatePdfBase64(SAMPLE_PDF_BASE64);
  assert.equal(valid.ok, true);

  const htmlPayload = Buffer.from('<html><script>alert(1)</script></html>').toString('base64');
  const rejected = decodeAndValidatePdfBase64(htmlPayload);
  assert.equal(rejected.ok, false);

  const empty = decodeAndValidatePdfBase64('');
  assert.equal(empty.ok, false);
});

test('PdfShareStore issues 24-hex tokens, enforces eviction cap and TTL expiry', () => {
  const store = new PdfShareStore({ maxEntries: 2, ttlMs: 1000 });
  const buf = Buffer.from('%PDF-1.4\n1 0 obj <<>> endobj\n%%EOF', 'ascii');

  const first = store.save(buf, 'a.pdf', 100);
  const second = store.save(buf, 'b.pdf', 200);
  assert.equal(isValidPdfShareId(first.id), true);
  assert.equal(store.size(), 2);

  // Saving third evicts oldest (first)
  const third = store.save(buf, 'c.pdf', 300);
  assert.equal(store.get(first.id, 350), null);
  assert.ok(store.get(second.id, 350));
  assert.ok(store.get(third.id, 350));

  // Expired after TTL
  assert.equal(store.get(second.id, 1500), null);
  assert.equal(store.get('../../../invalid', 350), null);
});
