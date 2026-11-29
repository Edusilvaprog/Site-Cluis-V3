import crypto from 'node:crypto';

export const MAX_PDF_BYTES = 2.5 * 1024 * 1024; // 2.5 MB
export const MAX_STORED_PDFS = 100;
export const PDF_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

const PDF_MAGIC = '%PDF-';
const VALID_ID_REGEX = /^[a-f0-9]{24}$/;
const SAFE_FILENAME_REGEX = /[^a-zA-Z0-9._-]/g;

export interface StoredPdfEntry {
  id: string;
  buffer: Buffer;
  filename: string;
  createdAt: number;
  expiresAt: number;
}

export function sanitizePdfFilename(rawFilename?: string): string {
  const base = String(rawFilename || '')
    .trim()
    .replace(/^.*[\\/]/, '')
    .replace(SAFE_FILENAME_REGEX, '')
    .replace(/^\.+/, '');

  if (!base) return 'Cotacao-Cluis.pdf';
  const withExt = base.toLowerCase().endsWith('.pdf') ? base : `${base}.pdf`;
  return withExt.slice(0, 84);
}

export function isValidPdfShareId(id: string): boolean {
  return VALID_ID_REGEX.test(id);
}

export function decodeAndValidatePdfBase64(
  pdfBase64: unknown,
): { ok: true; buffer: Buffer } | { ok: false; error: string } {
  if (typeof pdfBase64 !== 'string' || pdfBase64.trim().length === 0) {
    return { ok: false, error: 'Conteúdo do PDF ausente.' };
  }

  const cleaned = pdfBase64
    .trim()
    .replace(/^data:application\/pdf;base64,/i, '')
    .replace(/\s+/g, '');

  if (cleaned.length === 0 || cleaned.length > Math.ceil((MAX_PDF_BYTES * 4) / 3) + 16) {
    return { ok: false, error: 'O arquivo PDF excede o limite permitido.' };
  }

  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(cleaned)) {
    return { ok: false, error: 'Formato Base64 inválido para o PDF.' };
  }

  const buffer = Buffer.from(cleaned, 'base64');
  if (buffer.length < 16 || buffer.length > MAX_PDF_BYTES) {
    return { ok: false, error: 'Tamanho de arquivo PDF inválido.' };
  }

  const header = buffer.subarray(0, PDF_MAGIC.length).toString('ascii');
  if (header !== PDF_MAGIC) {
    return { ok: false, error: 'Arquivo inválido: cabeçalho PDF ausente.' };
  }

  return { ok: true, buffer };
}

export class PdfShareStore {
  private readonly entries = new Map<string, StoredPdfEntry>();
  private readonly maxEntries: number;
  private readonly ttlMs: number;

  constructor(options?: { maxEntries?: number; ttlMs?: number }) {
    this.maxEntries = options?.maxEntries ?? MAX_STORED_PDFS;
    this.ttlMs = options?.ttlMs ?? PDF_TTL_MS;
  }

  prune(now = Date.now()): void {
    for (const [id, entry] of this.entries.entries()) {
      if (entry.expiresAt <= now) {
        this.entries.delete(id);
      }
    }
  }

  save(
    buffer: Buffer,
    rawFilename?: string,
    now = Date.now(),
  ): StoredPdfEntry {
    this.prune(now);

    while (this.entries.size >= this.maxEntries) {
      const oldestKey = this.entries.keys().next().value;
      if (!oldestKey) break;
      this.entries.delete(oldestKey);
    }

    const id = crypto.randomBytes(12).toString('hex');
    const entry: StoredPdfEntry = {
      id,
      buffer,
      filename: sanitizePdfFilename(rawFilename),
      createdAt: now,
      expiresAt: now + this.ttlMs,
    };

    this.entries.set(id, entry);
    return entry;
  }

  get(id: string, now = Date.now()): StoredPdfEntry | null {
    if (!isValidPdfShareId(id)) return null;
    const entry = this.entries.get(id);
    if (!entry) return null;
    if (entry.expiresAt <= now) {
      this.entries.delete(id);
      return null;
    }
    return entry;
  }

  size(): number {
    return this.entries.size;
  }
}
