import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Download, Loader2, Printer, X } from 'lucide-react';
import { toast } from 'sonner';
import {
  BRANDS,
  COMPANY_CONTACT,
  MEDIA_ASSETS,
  PRIMARY_CONTACT,
  type BrandId,
} from '../data/cluisData';
import {
  buildExecutiveClientGrid,
  buildPdfWhatsAppFooterLinks,
  getBrandGridColumnCount,
  getExecutiveBrandCardLayout,
  resolveSelectedBrandIds,
  type ExecutiveProposalData,
} from '../utils/pdfDocumentData';
import type { B2BQuoteDraft } from '../utils/quoteLogic';
import {
  dispatchQuotePdfViaWhatsApp,
  downloadQuotePdf,
  prewarmQuotePdfRuntime,
} from '../utils/quotePdfGenerator';
import { WhatsAppBubbleSvg } from './CluisIcons';
import { FLUID_SPRING, TACTILE_SPRING } from './MotionPrimitives';

/**
 * Standardized optical logo dimensions matching QuotePdfDocument so Roma (4.26:1),
 * Soprano (7.04:1), and Carbografite (6.02:1) share balanced visual mass inside
 * pure-white executive grid cells.
 */
const REPORT_LOGO_OPTICAL: Record<BrandId, string> = {
  roma: 'h-[24px] max-w-[108px] sm:h-[26px] sm:max-w-[120px]',
  soprano: 'h-[17px] max-w-[126px] sm:h-[19px] sm:max-w-[140px]',
  carbografite: 'h-[19px] max-w-[126px] sm:h-[21px] sm:max-w-[140px]',
};

interface QuoteReportModalProps {
  report: ExecutiveProposalData | null;
  quoteDraft?: B2BQuoteDraft;
  onClose: () => void;
}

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
      toast.success(`Proposta executiva gerada: ${filename}`);
    } catch {
      toast.error('Não foi possível gerar o PDF automaticamente. Use Imprimir.');
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleSendWhatsAppWithPdf = async () => {
    if (!report || isSendingWhatsApp) return;
    setIsSendingWhatsApp(true);
    try {
      const result = await dispatchQuotePdfViaWhatsApp(report, {
        cachedPdfUrl: publishedPdfUrl,
        quoteDraft,
      });
      if (result.pdfUrl) {
        setPublishedPdfUrl(result.pdfUrl);
      }
      if (result.deliveryMode === 'native-file-share') {
        toast.success('Arquivo PDF compartilhado pelo menu nativo do celular.');
      } else if (result.deliveryMode === 'download-and-whatsapp') {
        toast.success(
          result.pdfUrl
            ? 'PDF baixado automaticamente e WhatsApp aberto com o link da proposta.'
            : 'PDF baixado automaticamente e WhatsApp aberto com o resumo.',
        );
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

  const brandLayout = getExecutiveBrandCardLayout(requestedBrands.length);
  const colCount = getBrandGridColumnCount(requestedBrands.length);
  const brandGridCols =
    colCount === 1
      ? 'sm:grid-cols-1'
      : colCount === 2
        ? 'sm:grid-cols-2'
        : 'sm:grid-cols-3';

  return (
    <AnimatePresence>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="quote-report-modal-title"
        data-testid="quote-report-modal"
        className="cluis-report-modal-root fixed inset-0 z-[100] flex items-center justify-center p-2.5 sm:p-6"
      >
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="no-print fixed inset-0 bg-[#071722]/74 backdrop-blur-xs"
        />

        {/* Executive Proposal Document Shell — Fixed Dark Header + Scrollable Body */}
        <motion.article
          initial={{ opacity: 0, y: 14, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 10, scale: 0.98 }}
          transition={FLUID_SPRING}
          data-testid="quote-report-sheet"
          className="cluis-print-sheet relative z-10 flex max-h-[92vh] w-full max-w-[820px] flex-col overflow-hidden rounded-[22px] border border-[#C6D5E0] bg-white shadow-[0_28px_72px_rgba(7,23,34,0.34)]"
        >
          {/* Fixed Dark Executive Header Band (#0B2231) with Standardized Cluis Logo Plate */}
          <header
            data-testid="quote-report-fixed-header"
            className="shrink-0 bg-[#0B2231] px-5 py-4 text-white sm:px-8 sm:py-5"
          >
            <div className="flex items-start justify-between gap-3 sm:items-center sm:gap-4">
              <div className="flex min-w-0 flex-1 flex-wrap items-center gap-3 sm:gap-4">
                <div className="inline-flex h-[48px] w-[132px] shrink-0 items-center justify-center rounded-xl border border-[#D6E4EE] bg-white px-3.5 py-2 shadow-[0_6px_18px_rgba(0,0,0,0.2)] sm:h-[52px] sm:w-[144px]">
                  <img
                    src={MEDIA_ASSETS.logoCluis}
                    alt="Cluis Representações"
                    data-testid="report-cluis-logo"
                    referrerPolicy="no-referrer"
                    className="h-7 w-auto max-w-[104px] object-contain sm:h-8 sm:max-w-[114px]"
                  />
                </div>

                <div className="min-w-0">
                  <p className="font-mono text-[10px] font-semibold tracking-[0.13em] uppercase text-[#9BCBE3]">
                    Proposta Executiva · B2B
                  </p>
                  <h2
                    id="quote-report-modal-title"
                    className="mt-0.5 font-display text-lg font-bold tracking-tight text-white sm:text-xl"
                  >
                    Proposta de Cotação Comercial
                  </h2>
                  <p className="mt-0.5 font-mono text-[11px] text-[#C7DCE8] tabular-nums">
                    Protocolo {report.protocol} · Emitida em{' '}
                    {report.createdAtDisplay}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Fechar proposta executiva"
                data-testid="quote-report-close"
                className="no-print inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/18 bg-white/[0.08] text-[#D7E8F3] transition-colors hover:border-white/40 hover:bg-white/[0.16] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </header>
          <div
            className="h-[3px] w-full shrink-0 bg-[#285E7B]"
            aria-hidden="true"
          />

          {/* Clean Executive Scrollable Document Body */}
          <div className="flex-1 overflow-y-auto bg-white px-5 py-6 sm:px-8 sm:py-7">
            <div className="space-y-6">
              {/* Executive Overview Strip */}
              <div className="flex flex-wrap gap-x-6 gap-y-2.5 border-y border-[#DCE7F0] bg-[#F7FAFD] px-4 py-3 sm:grid sm:grid-cols-3 sm:gap-0 sm:divide-x sm:divide-[#DCE7F0]">
                <div className="min-w-[120px] flex-[1_1_120px] sm:pr-4">
                  <p className="font-mono text-[9.5px] font-semibold tracking-[0.08em] uppercase text-[#647987]">
                    Fábricas no escopo
                  </p>
                  <p className="mt-0.5 text-xs font-bold text-[#0D2534]">
                    {requestedBrands.length > 0
                      ? `${requestedBrands.length} ${requestedBrands.length === 1 ? 'indústria selecionada' : 'indústrias selecionadas'}`
                      : 'Portfólio geral Cluis'}
                  </p>
                </div>
                <div className="min-w-[120px] flex-[1_1_120px] sm:px-4">
                  <p className="font-mono text-[9.5px] font-semibold tracking-[0.08em] uppercase text-[#647987]">
                    Linhas / Produtos
                  </p>
                  <p className="mt-0.5 text-xs font-bold text-[#0D2534]">
                    {report.items.length > 0
                      ? `${report.items.length} ${report.items.length === 1 ? 'item listado' : 'itens listados'}`
                      : 'Cotação geral'}
                  </p>
                </div>
                <div className="min-w-[140px] flex-[1_1_140px] sm:pl-4">
                  <p className="font-mono text-[9.5px] font-semibold tracking-[0.08em] uppercase text-[#647987]">
                    Atendimento comercial
                  </p>
                  <p className="mt-0.5 font-mono text-xs font-bold text-[#0D2534] tabular-nums">
                    {PRIMARY_CONTACT.name} · {PRIMARY_CONTACT.phoneDisplay}
                  </p>
                </div>
              </div>

              {/* 1. Minimalist Selected Brands Grid (Pure White Standardized Logo Stage) */}
              {requestedBrands.length > 0 && (
                <section
                  aria-label="Marcas selecionadas na proposta"
                  data-testid="report-requested-brand-logos"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="font-mono text-[10.5px] font-semibold tracking-[0.09em] uppercase text-[#285E7B]">
                      {requestedBrands.length === 1
                        ? 'Marca selecionada'
                        : 'Marcas selecionadas'}
                    </p>
                    <span className="font-mono text-[11px] text-[#586B78] tabular-nums">
                      {requestedBrands.length}{' '}
                      {requestedBrands.length === 1
                        ? 'indústria'
                        : 'indústrias'}
                    </span>
                  </div>

                  {brandLayout === 'horizontal' ? (
                    <div
                      data-testid={`report-brand-logo-${requestedBrands[0].id}`}
                      className="mt-3 flex flex-wrap overflow-hidden rounded-xl border border-[#DCE7F0] bg-white sm:flex-nowrap"
                    >
                      <div className="flex min-h-[72px] w-full items-center justify-center border-b border-[#E8F0F6] bg-white px-5 py-3 sm:w-[210px] sm:shrink-0 sm:border-r sm:border-b-0">
                        <img
                          src={requestedBrands[0].logo}
                          alt={requestedBrands[0].name}
                          referrerPolicy="no-referrer"
                          className={`${REPORT_LOGO_OPTICAL[requestedBrands[0].id]} w-auto object-contain`}
                        />
                      </div>
                      <div className="flex flex-1 flex-col justify-center bg-[#F9FCFE] px-4 py-3">
                        <p className="font-display text-sm font-bold text-[#0D2534]">
                          {requestedBrands[0].name}
                        </p>
                        <p className="mt-0.5 text-xs text-[#425663]">
                          {requestedBrands[0].specialty}
                        </p>
                        <p className="mt-1 font-mono text-[10.5px] text-[#6A808E]">
                          {requestedBrands[0].origin} · Desde{' '}
                          {requestedBrands[0].since}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div
                      className={`mt-3 flex flex-wrap gap-3 sm:grid ${brandGridCols}`}
                    >
                      {requestedBrands.map((brand) => (
                        <div
                          key={brand.id}
                          data-testid={`report-brand-logo-${brand.id}`}
                          className="flex min-w-[136px] flex-[1_1_136px] flex-col overflow-hidden rounded-xl border border-[#DCE7F0] bg-white sm:min-w-0 sm:flex-none"
                        >
                          <div className="flex h-[68px] items-center justify-center border-b border-[#E8F0F6] bg-white px-4">
                            <img
                              src={brand.logo}
                              alt={brand.name}
                              referrerPolicy="no-referrer"
                              className={`${REPORT_LOGO_OPTICAL[brand.id]} w-auto object-contain`}
                            />
                          </div>
                          <div className="flex-1 bg-[#F9FCFE] px-3.5 py-2.5">
                            <p className="font-display text-xs font-bold text-[#0D2534] sm:text-[13px]">
                              {brand.name}
                            </p>
                            <p className="mt-0.5 text-[11.5px] text-[#425663]">
                              {brand.specialty}
                            </p>
                            <p className="mt-0.5 font-mono text-[10.5px] text-[#6A808E]">
                              {brand.origin} · Desde {brand.since}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              )}

              {/* 2. Clean Dynamic Flex-Wrap Executive Client Grid (Zero Form Remnants) */}
              <section>
                <p className="font-mono text-[10.5px] font-semibold tracking-[0.09em] uppercase text-[#285E7B]">
                  Identificação do solicitante
                </p>
                <dl className="mt-2.5 flex flex-wrap gap-x-6 gap-y-3.5 border-y border-[#DCE7F0] py-4 sm:grid sm:grid-cols-2 sm:gap-x-8 sm:gap-y-4">
                  {clientGrid.map((field) => (
                    <div
                      key={field.id}
                      className="min-w-[130px] flex-[1_1_130px] sm:min-w-0"
                    >
                      <dt className="font-mono text-[10px] font-semibold tracking-[0.06em] uppercase text-[#647987]">
                        {field.label}
                      </dt>
                      <dd
                        className={`mt-0.5 break-words [overflow-wrap:anywhere] text-sm ${
                          field.monospace ? 'font-mono tabular-nums' : ''
                        } ${
                          field.isEmpty
                            ? 'font-normal text-[#889BA8]'
                            : 'font-semibold text-[#0D2534]'
                        }`}
                      >
                        {field.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>

              {/* 3. Minimalist Tabular Products & Lines Scope */}
              <section>
                <div className="flex items-center justify-between gap-2">
                  <p className="font-mono text-[10.5px] font-semibold tracking-[0.09em] uppercase text-[#285E7B]">
                    Produtos e linhas solicitadas
                  </p>
                  {report.items.length > 0 && (
                    <span className="font-mono text-xs text-[#586B78] tabular-nums">
                      {report.items.length}{' '}
                      {report.items.length === 1 ? 'item' : 'itens'}
                    </span>
                  )}
                </div>

                {report.items.length > 0 ? (
                  <div className="mt-2.5 overflow-hidden rounded-xl border border-[#DCE7F0]">
                    <div className="grid grid-cols-[44px_1fr] border-b border-[#DCE7F0] bg-[#F2F7FB] px-4 py-2 font-mono text-[10px] font-semibold tracking-[0.08em] uppercase text-[#285E7B]">
                      <span>Item</span>
                      <span>Linha ou produto solicitado</span>
                    </div>
                    <ul className="divide-y divide-[#EDF3F7]">
                      {report.items.map((item, idx) => (
                        <li
                          key={`${item}-${idx}`}
                          className={`grid grid-cols-[44px_1fr] items-baseline px-4 py-2.5 text-sm text-[#0D2534] ${
                            idx % 2 === 1 ? 'bg-[#FAFDFE]' : 'bg-white'
                          }`}
                        >
                          <span className="font-mono text-xs font-semibold text-[#285E7B] tabular-nums">
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          <span className="font-medium">{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <div className="mt-2.5 rounded-xl border border-[#DCE7F0] bg-[#F8FBFD] px-4 py-3 text-sm text-[#586B78]">
                    Cotação comercial geral para as indústrias selecionadas.
                  </div>
                )}
              </section>

              {/* 4. Optional Commercial Observations */}
              {report.notes && (
                <section>
                  <p className="font-mono text-[10.5px] font-semibold tracking-[0.09em] uppercase text-[#285E7B]">
                    Observações comerciais
                  </p>
                  <div className="mt-2 rounded-r-xl border border-[#DCE7F0] border-l-[3px] border-l-[#285E7B] bg-[#F8FBFD] px-4 py-3">
                    <p className="whitespace-pre-line text-sm leading-relaxed text-[#1C2E3A]">
                      {report.notes}
                    </p>
                  </div>
                </section>
              )}

              {/* 5. Executive Commercial Footer with Complete Direct Contacts */}
              <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[#C8DAE7] pt-4 text-xs text-[#586B78]">
                <div className="min-w-0">
                  <p className="font-display text-xs font-bold text-[#0B2231]">
                    Cluis Representações · {COMPANY_CONTACT.baseCity}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#586B78]">
                    Representação comercial B2B em todo o Brasil ·{' '}
                    {footerLinks.serviceHours}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px]">
                    <a
                      href={footerLinks.emailUrl}
                      className="break-words [overflow-wrap:anywhere] text-[#285E7B] underline underline-offset-2 hover:text-[#0D2534]"
                    >
                      {footerLinks.email}
                    </a>
                    <span className="text-[#8AA0AE]" aria-hidden="true">
                      ·
                    </span>
                    <a
                      href={footerLinks.instagramUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#285E7B] underline underline-offset-2 hover:text-[#0D2534]"
                    >
                      Instagram {footerLinks.instagramHandle}
                    </a>
                  </div>
                </div>

                <a
                  href={footerLinks.directWhatsAppUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="report-footer-whatsapp-link"
                  className="inline-flex min-h-[38px] items-center justify-center gap-2 rounded-lg bg-[#0B2231] px-3.5 py-2 text-xs font-bold text-white whitespace-nowrap transition-colors hover:bg-[#285E7B]"
                >
                  <WhatsAppBubbleSvg className="h-3.5 w-3.5 shrink-0 text-[#A8D1E7]" />
                  <span>WhatsApp: {PRIMARY_CONTACT.phoneDisplay}</span>
                </a>
              </footer>
            </div>
          </div>

          {/* Fixed Executive Bottom Action Bar — Dynamic Unified flex-wrap (Hidden on Print) */}
          <div className="no-print flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-[#E5EEF4] bg-[#F7FAFD] px-4 py-3.5 sm:gap-2.5 sm:px-6">
            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              transition={TACTILE_SPRING}
              onClick={handleDownloadPdf}
              disabled={isDownloadingPdf}
              data-testid="quote-report-download-pdf-btn"
              className="inline-flex min-h-[44px] min-w-[118px] flex-[1_1_118px] items-center justify-center gap-2 rounded-xl bg-[#0D2534] px-3.5 py-2 text-xs font-bold text-white whitespace-nowrap transition-colors hover:bg-[#285E7B] disabled:opacity-60 sm:flex-none sm:px-4 sm:text-sm"
            >
              {isDownloadingPdf ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Download className="h-4 w-4 text-[#9CC7DF]" />
              )}
              <span>{isDownloadingPdf ? 'Gerando PDF...' : 'Baixar PDF'}</span>
            </motion.button>

            <button
              type="button"
              onClick={handlePrint}
              data-testid="quote-report-print-btn"
              className="inline-flex min-h-[44px] min-w-[104px] flex-[1_1_104px] items-center justify-center gap-1.5 rounded-xl border border-[#C6D5E0] bg-white px-3.5 py-2 text-xs font-semibold text-[#334A57] whitespace-nowrap transition-colors hover:border-[#285E7B] hover:text-[#0D2534] sm:flex-none sm:text-sm"
            >
              <Printer className="h-4 w-4 text-[#285E7B]" />
              <span>Imprimir</span>
            </button>

            <motion.button
              type="button"
              onClick={() => void handleSendWhatsAppWithPdf()}
              disabled={isSendingWhatsApp}
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.97 }}
              transition={TACTILE_SPRING}
              data-testid="quote-report-whatsapp-btn"
              className="inline-flex min-h-[44px] min-w-[164px] flex-[1_1_164px] items-center justify-center gap-2 rounded-xl bg-[#16394E] px-4 py-2 text-xs font-bold text-white whitespace-nowrap shadow-[0_6px_16px_rgba(11,34,49,0.18)] transition-colors hover:bg-[#285E7B] disabled:opacity-65 sm:ml-auto sm:flex-none sm:text-sm"
            >
              {isSendingWhatsApp ? (
                <Loader2 className="h-4 w-4 animate-spin text-[#9CC7DF]" />
              ) : (
                <WhatsAppBubbleSvg className="h-4 w-4 text-[#9CC7DF]" />
              )}
              <span>
                {isSendingWhatsApp ? 'Enviando...' : 'Enviar no WhatsApp'}
              </span>
            </motion.button>
          </div>
        </motion.article>
      </div>
    </AnimatePresence>
  );
}
