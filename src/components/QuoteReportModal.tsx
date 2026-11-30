import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Download, Loader2, Printer, X } from 'lucide-react';
import { toast } from 'sonner';
import {
  BRANDS,
  COMPANY_CONTACT,
  MEDIA_ASSETS,
  PRIMARY_CONTACT,
} from '../data/cluisData';
import {
  buildExecutiveClientGrid,
  buildPdfWhatsAppFooterLinks,
  resolveSelectedBrandIds,
  type ExecutiveProposalData,
} from '../utils/pdfDocumentData';
import type { B2BQuoteDraft } from '../utils/quoteLogic';
import {
  dispatchQuotePdfViaWhatsApp,
  downloadQuotePdf,
  prewarmQuotePdfRuntime,
} from '../utils/quotePdfGenerator';
import { BrandLogo } from './BrandLogo';
import { WhatsAppBubbleSvg } from './CluisIcons';
import { FLUID_SPRING, TACTILE_SPRING } from './MotionPrimitives';

interface QuoteReportModalProps {
  report: ExecutiveProposalData | null;
  quoteDraft?: B2BQuoteDraft;
  onClose: () => void;
}

/** Prévia na tela do mesmo PDF que é baixado/enviado (mesma estrutura). */
export function QuoteReportModal({
  report,
  quoteDraft,
  onClose,
}: QuoteReportModalProps) {
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const [isSendingWhatsApp, setIsSendingWhatsApp] = useState(false);
  const [publishedPdfUrl, setPublishedPdfUrl] = useState<string | null>(null);

  useEffect(() => {
    setPublishedPdfUrl(null);
    if (report) {
      const ids = quoteDraft
        ? quoteDraft.selectedBrands
        : resolveSelectedBrandIds(report.brands);
      prewarmQuotePdfRuntime(ids);
    }
  }, [report?.protocol, report, quoteDraft]);

  useEffect(() => {
    if (!report) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [report, onClose]);

  const requestedBrands = useMemo(() => {
    if (!report) return [];
    const ids = quoteDraft
      ? Array.from(new Set(quoteDraft.selectedBrands))
      : resolveSelectedBrandIds(report.brands);
    return ids
      .map((id) => BRANDS.find((b) => b.id === id))
      .filter((b): b is (typeof BRANDS)[number] => Boolean(b));
  }, [report, quoteDraft]);

  const clientGrid = useMemo(
    () => (report ? buildExecutiveClientGrid(report) : []),
    [report],
  );

  const handleDownloadPdf = async () => {
    if (!report || isDownloadingPdf) return;
    setIsDownloadingPdf(true);
    try {
      const { filename } = await downloadQuotePdf(report, quoteDraft);
      toast.success(`PDF baixado: ${filename}`);
    } catch {
      toast.error('Não foi possível gerar o PDF. Tente o botão Imprimir.');
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const handleSendWhatsAppWithPdf = async () => {
    if (!report || isSendingWhatsApp) return;
    setIsSendingWhatsApp(true);
    try {
      const result = await dispatchQuotePdfViaWhatsApp(report, {
        cachedPdfUrl: publishedPdfUrl,
        quoteDraft,
      });
      if (result.pdfUrl) setPublishedPdfUrl(result.pdfUrl);
      if (result.deliveryMode === 'native-file-share') {
        toast.success('PDF compartilhado.');
      } else if (result.deliveryMode === 'download-and-whatsapp') {
        toast.success('PDF baixado e WhatsApp aberto.');
      }
    } catch {
      toast.error('Não foi possível abrir o WhatsApp agora.');
    } finally {
      setIsSendingWhatsApp(false);
    }
  };

  if (!report) return null;

  const footerLinks = buildPdfWhatsAppFooterLinks({
    protocol: report.protocol,
    companyName: report.companyName,
    brands: requestedBrands.map((b) => b.name),
  });

  return (
    <AnimatePresence>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="quote-report-modal-title"
        data-testid="quote-report-modal"
        className="cluis-report-modal-root fixed inset-0 z-[100] flex items-center justify-center p-2.5 sm:p-6"
      >
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="no-print fixed inset-0 bg-[#071722]/74 backdrop-blur-xs"
        />

        <motion.article
          initial={{ opacity: 0, y: 14, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 10, scale: 0.98 }}
          transition={FLUID_SPRING}
          data-testid="quote-report-sheet"
          className="cluis-print-sheet relative z-10 flex max-h-[92vh] w-full max-w-[780px] flex-col overflow-hidden rounded-[22px] bg-white shadow-[0_28px_72px_rgba(7,23,34,0.34)]"
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            data-testid="quote-report-close"
            className="no-print absolute top-3 right-3 z-10 inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#D5DFE6] bg-white text-[#1C2E3A] transition-colors hover:border-[#0D2534] hover:bg-[#0D2534] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="flex-1 overflow-y-auto px-5 py-6 sm:px-10 sm:py-9">
            {/* Cabeçalho: logo direto no papel, sem placa */}
            <header className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-[#0B2231] pb-4 pr-10">
              <img
                src={MEDIA_ASSETS.logoCluis}
                alt="Cluis Representações"
                data-testid="report-cluis-logo"
                width={80}
                height={48}
                className="h-12 w-auto object-contain"
              />
              <div className="text-right">
                <h2
                  id="quote-report-modal-title"
                  className="font-display text-xl font-bold text-[#0B2231] sm:text-2xl"
                >
                  Pedido de orçamento
                </h2>
                <p className="mt-0.5 text-[13px] text-[#5E7382] tabular-nums">
                  Nº {report.protocol}, {report.createdAtDisplay}
                </p>
              </div>
            </header>

            {/* Empresa */}
            <section className="mt-6">
              <h3 className="font-display text-[15px] font-bold text-[#0B2231]">
                Empresa
              </h3>
              <dl className="mt-3 grid grid-cols-1 gap-x-8 gap-y-3 sm:grid-cols-2">
                {clientGrid.map((field) => (
                  <div key={field.id} className="min-w-0">
                    <dt className="text-[12px] text-[#5E7382]">{field.label}</dt>
                    <dd
                      className={`mt-0.5 break-words [overflow-wrap:anywhere] text-[15px] ${
                        field.isEmpty
                          ? 'text-[#9AABB7]'
                          : 'font-semibold text-[#1C2E3A]'
                      }`}
                    >
                      {field.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>

            {/* Fábricas */}
            {requestedBrands.length > 0 && (
              <section
                className="mt-7"
                aria-label="Fábricas do pedido"
                data-testid="report-requested-brand-logos"
              >
                <h3 className="font-display text-[15px] font-bold text-[#0B2231]">
                  Fábricas
                </h3>
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {requestedBrands.map((brand) => (
                    <div
                      key={brand.id}
                      data-testid={`report-brand-logo-${brand.id}`}
                      className="flex flex-col items-center gap-2 rounded-xl border border-[#DCE7F0] px-3 py-4 text-center"
                    >
                      <div className="flex h-10 items-center justify-center">
                        <BrandLogo brand={brand} size="sm" />
                      </div>
                      <p className="text-[12.5px] text-[#5E7382]">
                        {brand.specialty}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Produtos */}
            <section className="mt-7">
              <h3 className="font-display text-[15px] font-bold text-[#0B2231]">
                Produtos
              </h3>
              {report.items.length > 0 ? (
                <ol className="mt-3 border-t border-[#DCE7F0]">
                  {report.items.map((item, idx) => (
                    <li
                      key={`${item}-${idx}`}
                      className="grid grid-cols-[32px_1fr] border-b border-[#DCE7F0] py-2.5 text-[15px] text-[#1C2E3A]"
                    >
                      <span className="font-semibold text-[#285E7B] tabular-nums">
                        {idx + 1}
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="mt-2 text-sm text-[#5E7382]">
                  Nenhum produto listado. O pedido vale para as fábricas marcadas.
                </p>
              )}
            </section>

            {report.notes && (
              <section className="mt-7">
                <h3 className="font-display text-[15px] font-bold text-[#0B2231]">
                  Observações
                </h3>
                <p className="mt-2 whitespace-pre-line border-l-[3px] border-[#285E7B] pl-3 text-[15px] leading-relaxed text-[#1C2E3A]">
                  {report.notes}
                </p>
              </section>
            )}

            {/* Rodapé: um único contato */}
            <footer className="mt-9 flex flex-wrap items-start justify-between gap-3 border-t border-[#DCE7F0] pt-4 text-[13px] text-[#5E7382]">
              <div>
                <p className="font-semibold text-[#0B2231]">Cluis Representações</p>
                <p>
                  {COMPANY_CONTACT.baseCity}. {COMPANY_CONTACT.serviceHours}.
                </p>
              </div>
              <div className="text-right">
                <a
                  href={footerLinks.directWhatsAppUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="report-footer-whatsapp-link"
                  className="block text-[#285E7B] hover:text-[#0D2534]"
                >
                  {PRIMARY_CONTACT.name}, WhatsApp {PRIMARY_CONTACT.phoneDisplay}
                </a>
                <a
                  href={footerLinks.emailUrl}
                  className="block break-words text-[#285E7B] hover:text-[#0D2534]"
                >
                  {footerLinks.email}
                </a>
              </div>
            </footer>
          </div>

          {/* Ações */}
          <div className="no-print flex shrink-0 flex-wrap items-center gap-2 border-t border-[#E5EEF4] bg-[#F7FAFD] px-4 py-3.5 sm:gap-2.5 sm:px-6">
            <motion.button
              type="button"
              onClick={() => void handleSendWhatsAppWithPdf()}
              disabled={isSendingWhatsApp}
              whileTap={{ scale: 0.97 }}
              transition={TACTILE_SPRING}
              data-testid="quote-report-whatsapp-btn"
              className="inline-flex min-h-[44px] flex-[1_1_180px] items-center justify-center gap-2 rounded-full bg-[#0D2534] px-5 py-2 text-sm font-bold text-white transition-colors hover:bg-[#285E7B] disabled:opacity-65 sm:flex-none"
            >
              {isSendingWhatsApp ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <WhatsAppBubbleSvg className="h-4 w-4 text-[#A8D1E7]" />
              )}
              <span>{isSendingWhatsApp ? 'Enviando…' : 'Enviar pelo WhatsApp'}</span>
            </motion.button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              transition={TACTILE_SPRING}
              onClick={() => void handleDownloadPdf()}
              disabled={isDownloadingPdf}
              data-testid="quote-report-download-pdf-btn"
              className="inline-flex min-h-[44px] flex-[1_1_130px] items-center justify-center gap-2 rounded-full border border-[#BFD1DE] bg-white px-4 py-2 text-sm font-semibold text-[#0D2534] transition-colors hover:border-[#0D2534] disabled:opacity-60 sm:flex-none"
            >
              {isDownloadingPdf ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Download className="h-4 w-4 text-[#285E7B]" />
              )}
              <span>{isDownloadingPdf ? 'Gerando…' : 'Baixar PDF'}</span>
            </motion.button>

            <button
              type="button"
              onClick={() => window.print()}
              data-testid="quote-report-print-btn"
              className="inline-flex min-h-[44px] flex-[1_1_110px] items-center justify-center gap-1.5 rounded-full border border-[#BFD1DE] bg-white px-4 py-2 text-sm font-semibold text-[#0D2534] transition-colors hover:border-[#0D2534] sm:flex-none"
            >
              <Printer className="h-4 w-4 text-[#285E7B]" />
              <span>Imprimir</span>
            </button>
          </div>
        </motion.article>
      </div>
    </AnimatePresence>
  );
}
