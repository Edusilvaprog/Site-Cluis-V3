import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Loader2,
  Plus,
  Search,
  X,
} from 'lucide-react';
import {
  BRANDS,
  PRODUCT_LINES,
  type BrandId,
} from '../data/cluisData';
import { BAIXADA_POLYGONS, VALE_POLYGONS } from '../data/mapPolygons';
import {
  addQuoteLineItem,
  formatCepInput,
  formatCityWithUf,
  formatCnpjInput,
  formatCompanyDisplayName,
  formatPhoneInput,
  getQuoteProgress,
  hasValidationErrors,
  removeQuoteLineItem,
  toggleArrayValue,
  validateQuoteRequest,
  type B2BQuoteDraft,
  type QuoteValidationErrors,
} from '../utils/quoteLogic';
import {
  buildExecutiveProposalFromDraft,
  getBrandGridColumnCount,
  type ExecutiveProposalData,
} from '../utils/pdfDocumentData';
import {
  dispatchQuotePdfViaWhatsApp,
  prewarmQuotePdfRuntime,
} from '../utils/quotePdfGenerator';
import {
  CheckDrawSvg,
  IndustryBadgeSvg,
  QuoteDocSvg,
  ResetSvg,
  WhatsAppBubbleSvg,
} from './CluisIcons';
import {
  BlurReveal,
  MobileScrollStaggerGroup,
  MobileScrollStaggerItem,
  SectionReveal,
  SpotlightSurface,
} from './FluidMotion';
import { FLUID_SPRING, TACTILE_SPRING } from './MotionPrimitives';
import { QuoteReportModal } from './QuoteReportModal';

interface QuoteSectionProps {
  draft: B2BQuoteDraft;
  onDraftChange: (patch: Partial<B2BQuoteDraft>) => void;
  onResetDraft: () => void;
}

const BAIXADA_CITY_NAMES = BAIXADA_POLYGONS.map((c) => c.name);
const VALE_CITY_NAMES = VALE_POLYGONS.map((c) => c.name);
const ALL_REGIONAL_CITIES = [...BAIXADA_CITY_NAMES, ...VALE_CITY_NAMES];

const QUOTE_LOGO_SIZE: Record<BrandId, string> = {
  roma: 'h-[18px] max-w-full sm:h-[22px] sm:max-w-[126px]',
  soprano: 'h-[13px] max-w-full sm:h-[16px] sm:max-w-[132px]',
  carbografite: 'h-[15px] max-w-full sm:h-[19px] sm:max-w-[136px]',
};

const SUMMARY_LOGO_SIZE: Record<BrandId, string> = {
  roma: 'h-[18px] max-w-full sm:max-w-[88px]',
  soprano: 'h-[13px] max-w-full sm:max-w-[100px]',
  carbografite: 'h-[15px] max-w-full sm:max-w-[100px]',
};

const QUICK_LINE_DEFAULT_IDS = [
  'roma-rolos',
  'roma-trinchas',
  'soprano-fechaduras',
  'soprano-eletricos',
  'carbografite-epis',
  'carbografite-ferramentas',
];

interface LookupFeedback {
  tone: 'idle' | 'loading' | 'success' | 'error';
  message: string;
}

export function QuoteSection({
  draft,
  onDraftChange,
  onResetDraft,
}: QuoteSectionProps) {
  const [errors, setErrors] = useState<QuoteValidationErrors>({});
  const [newItemName, setNewItemName] = useState('');
  const [activeReport, setActiveReport] =
    useState<ExecutiveProposalData | null>(null);
  const [isDispatchingWhatsApp, setIsDispatchingWhatsApp] = useState(false);
  const [lastDispatchedPdfUrl, setLastDispatchedPdfUrl] = useState<
    string | null
  >(null);
  const [lastDispatchedWhatsAppUrl, setLastDispatchedWhatsAppUrl] = useState<
    string | null
  >(null);
  const [mobileTab, setMobileTab] = useState<'builder' | 'summary'>('builder');
  const [cnpjLookup, setCnpjLookup] = useState<LookupFeedback>({
    tone: 'idle',
    message: '',
  });
  const [cepLookup, setCepLookup] = useState<LookupFeedback>({
    tone: 'idle',
    message: '',
  });
  const lastFetchedCnpjRef = useRef<string>('');
  // Mensagem de bloqueio quando a Receita informa CNPJ não ativo.
  const [inactiveCnpjMessage, setInactiveCnpjMessage] = useState<string | null>(null);
  const lastFetchedCepRef = useRef<string>('');

  const quoteItems = draft.quoteItems ?? [];

  const progress = useMemo(() => getQuoteProgress(draft), [draft]);

  useEffect(() => {
    if (progress.isReady || mobileTab === 'summary') {
      prewarmQuotePdfRuntime(draft.selectedBrands);
    }
  }, [progress.isReady, mobileTab, draft.selectedBrands]);

  const selectedBrandObjects = useMemo(
    () =>
      draft.selectedBrands
        .map((id) => BRANDS.find((b) => b.id === id))
        .filter((b): b is (typeof BRANDS)[number] => Boolean(b)),
    [draft.selectedBrands],
  );

  const suggestedLines = useMemo(() => {
    if (draft.selectedBrands.length === 0) {
      return PRODUCT_LINES.filter((line) =>
        QUICK_LINE_DEFAULT_IDS.includes(line.id),
      );
    }
    return PRODUCT_LINES.filter((line) =>
      draft.selectedBrands.includes(line.brandId),
    );
  }, [draft.selectedBrands]);

  const handleFieldChange = (patch: Partial<B2BQuoteDraft>) => {
    onDraftChange(patch);
    if (Object.keys(errors).length > 0) {
      setErrors((prev) => ({
        ...prev,
        ...(patch.cnpj !== undefined ? { cnpj: undefined } : {}),
        ...(patch.companyName !== undefined ? { companyName: undefined } : {}),
        ...(patch.city !== undefined ? { city: undefined } : {}),
        ...(patch.whatsapp !== undefined ? { whatsapp: undefined } : {}),
        ...(patch.email !== undefined ? { email: undefined } : {}),
        ...(patch.selectedBrands !== undefined ||
        patch.quoteItems !== undefined ||
        patch.itemsDescription !== undefined
          ? { scope: undefined }
          : {}),
      }));
    }
  };

  const fetchCnpjDetails = async (rawCnpj: string) => {
    const digits = rawCnpj.replace(/\D/g, '');
    if (digits.length !== 14) {
      setCnpjLookup({
        tone: 'error',
        message: 'Digite os 14 números do CNPJ para buscar.',
      });
      return;
    }

    lastFetchedCnpjRef.current = digits;
    setCnpjLookup({ tone: 'loading', message: 'Consultando CNPJ...' });

    try {
      const response = await fetch(`/api/cnpj/${digits}`);
      const data = (await response.json()) as {
        razaoSocial?: string;
        nomeFantasia?: string;
        municipio?: string;
        uf?: string;
        cep?: string;
        email?: string;
        telefone?: string;
        situacao?: string;
        error?: string;
      };

      if (!response.ok) {
        setCnpjLookup({
          tone: 'error',
          message:
            data.error ||
            'CNPJ não localizado. Preencha os dados manualmente.',
        });
        return;
      }

      const displayName = formatCompanyDisplayName(
        data.nomeFantasia || '',
        data.razaoSocial || '',
      );
      const formattedCity = data.municipio
        ? formatCityWithUf(data.municipio, data.uf)
        : '';

      const patch: Partial<B2BQuoteDraft> = {};
      if (displayName) patch.companyName = displayName;
      if (formattedCity) patch.city = formattedCity;
      if (data.cep) patch.cep = formatCepInput(data.cep);
      if (data.email && !draft.email.trim()) patch.email = data.email;
      if (data.telefone && !draft.whatsapp.trim()) {
        patch.whatsapp = formatPhoneInput(data.telefone);
      }

      handleFieldChange(patch);

      const situacao = (data.situacao || '').trim();
      if (situacao && situacao.toUpperCase() !== 'ATIVA') {
        const message = `Este CNPJ consta como ${situacao.toLowerCase()} na Receita Federal. Atendemos somente empresas com CNPJ ativo.`;
        setInactiveCnpjMessage(message);
        setCnpjLookup({ tone: 'error', message });
        return;
      }
      setInactiveCnpjMessage(null);

      const statusText = situacao ? ` (${situacao})` : '';
      const cityHint = data.municipio
        ? ` (${data.municipio}${data.uf ? `/${data.uf}` : ''})`
        : '';
      setCnpjLookup({
        tone: 'success',
        message: `Dados preenchidos automaticamente${cityHint}${statusText}`,
      });
    } catch {
      setCnpjLookup({
        tone: 'error',
        message: 'Falha ao consultar CNPJ. Preencha manualmente.',
      });
    }
  };

  const fetchCepDetails = async (rawCep: string) => {
    const digits = rawCep.replace(/\D/g, '');
    if (digits.length !== 8) {
      setCepLookup({
        tone: 'error',
        message: 'Digite os 8 números do CEP.',
      });
      return;
    }

    lastFetchedCepRef.current = digits;
    setCepLookup({ tone: 'loading', message: 'Consultando CEP...' });

    try {
      const response = await fetch(`/api/cep/${digits}`);
      const data = (await response.json()) as {
        localidade?: string;
        bairro?: string;
        uf?: string;
        error?: string;
      };

      if (!response.ok) {
        setCepLookup({
          tone: 'error',
          message: data.error || 'CEP não encontrado.',
        });
        return;
      }

      if (data.localidade) {
        const formattedCity = formatCityWithUf(data.localidade, data.uf);
        handleFieldChange({ city: formattedCity });
      }

      const locationLabel = [data.bairro, data.localidade, data.uf]
        .filter(Boolean)
        .join(' · ');
      setCepLookup({
        tone: 'success',
        message: locationLabel || 'Cidade preenchida pelo CEP.',
      });
    } catch {
      setCepLookup({
        tone: 'error',
        message: 'Não foi possível consultar o CEP agora.',
      });
    }
  };

  const handleCnpjChange = (value: string) => {
    const formatted = formatCnpjInput(value);
    handleFieldChange({ cnpj: formatted });
    const digits = formatted.replace(/\D/g, '');
    if (digits !== lastFetchedCnpjRef.current) {
      setInactiveCnpjMessage(null);
    }
    if (digits.length < 14 && cnpjLookup.tone !== 'idle') {
      setCnpjLookup({ tone: 'idle', message: '' });
      lastFetchedCnpjRef.current = '';
    }
    if (digits.length === 14 && digits !== lastFetchedCnpjRef.current) {
      void fetchCnpjDetails(digits);
    }
  };

  const handleCepChange = (value: string) => {
    const formatted = formatCepInput(value);
    handleFieldChange({ cep: formatted });
    const digits = formatted.replace(/\D/g, '');
    if (digits.length < 8 && cepLookup.tone !== 'idle') {
      setCepLookup({ tone: 'idle', message: '' });
      lastFetchedCepRef.current = '';
    }
    if (digits.length === 8 && digits !== lastFetchedCepRef.current) {
      void fetchCepDetails(digits);
    }
  };

  const handleToggleBrand = (brandId: BrandId) => {
    handleFieldChange({
      selectedBrands: toggleArrayValue(draft.selectedBrands, brandId),
    });
  };

  const handleQuickAddLine = (lineName: string, brandId: BrandId) => {
    const existing = quoteItems.find(
      (item) => item.name.toLowerCase() === lineName.toLowerCase(),
    );
    const nextBrands = draft.selectedBrands.includes(brandId)
      ? draft.selectedBrands
      : [...draft.selectedBrands, brandId];

    if (existing) {
      handleFieldChange({
        quoteItems: removeQuoteLineItem(quoteItems, existing.id),
      });
    } else {
      handleFieldChange({
        selectedBrands: nextBrands,
        quoteItems: addQuoteLineItem(quoteItems, lineName),
      });
    }
  };

  const handleAddCustomItem = (e?: FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = newItemName.trim();
    if (!trimmed) return;
    handleFieldChange({
      quoteItems: addQuoteLineItem(quoteItems, trimmed),
    });
    setNewItemName('');
  };

  const handleRemoveItem = (id: string) => {
    handleFieldChange({
      quoteItems: removeQuoteLineItem(quoteItems, id),
    });
  };

  const runValidation = () => {
    const nextErrors = validateQuoteRequest(draft);
    if (!nextErrors.cnpj && inactiveCnpjMessage) {
      nextErrors.cnpj = inactiveCnpjMessage;
    }
    setErrors(nextErrors);
    if (hasValidationErrors(nextErrors)) {
      setMobileTab('builder');
      const firstErrorField = nextErrors.scope
        ? 'quote-step-scope'
        : nextErrors.cnpj
          ? 'quote-cnpj'
          : nextErrors.companyName
            ? 'quote-company-name'
            : nextErrors.city
              ? 'quote-city'
              : nextErrors.whatsapp
                ? 'quote-whatsapp'
                : 'quote-email';
      window.setTimeout(() => {
        const el = document.getElementById(firstErrorField);
        el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 60);
      return false;
    }
    return true;
  };

  const handleDirectWhatsAppDispatch = async () => {
    if (isDispatchingWhatsApp) return;
    if (!runValidation()) return;

    setIsDispatchingWhatsApp(true);
    try {
      const proposal = buildExecutiveProposalFromDraft(draft);
      const result = await dispatchQuotePdfViaWhatsApp(proposal, {
        quoteDraft: draft,
      });
      if (result.pdfUrl) {
        setLastDispatchedPdfUrl(result.pdfUrl);
      }
      if (result.deliveryMode === 'download-and-whatsapp') {
        setLastDispatchedWhatsAppUrl(result.whatsappUrl);
      }
      if (result.deliveryMode === 'native-file-share') {
        toast.success('Arquivo PDF compartilhado pelo menu nativo do celular.');
      } else if (result.deliveryMode === 'download-and-whatsapp') {
        toast.success(
          result.pdfUrl
            ? 'Proposta em PDF baixada automaticamente e WhatsApp aberto com o link.'
            : 'Proposta em PDF baixada automaticamente e WhatsApp aberto com o resumo.',
        );
      }
    } catch {
      toast.error(
        'Não foi possível preparar o envio agora. Tente novamente em instantes.',
      );
    } finally {
      setIsDispatchingWhatsApp(false);
    }
  };

  const hasAnyFilledField =
    draft.companyName.trim() !== '' ||
    draft.cnpj.trim() !== '' ||
    draft.cep.trim() !== '' ||
    draft.whatsapp.trim() !== '' ||
    draft.email.trim() !== '' ||
    draft.city.trim() !== '' ||
    draft.itemsDescription.trim() !== '' ||
    draft.selectedBrands.length > 0 ||
    quoteItems.length > 0;

  const handleOpenDraftReport = () => {
    const proposal = buildExecutiveProposalFromDraft(draft);
    setActiveReport(proposal);
  };

  return (
    <section id="cotacao" className="band-mist py-14 sm:py-16 lg:py-20">
      <SectionReveal className="mx-auto max-w-[1280px] px-4 sm:px-8 lg:px-10">
        {/* Clean Editorial Section Header */}
        <BlurReveal>
          <div>
            <p className="font-mono text-xs font-semibold tracking-[0.08em] uppercase text-[#285E7B]">
              Proposta comercial B2B
            </p>
            <h2 className="mt-1.5 font-display text-2xl font-bold tracking-[-0.03em] text-[#0D2534] sm:text-3xl lg:text-[34px]">
              Solicite sua cotação direto com as fábricas.
            </h2>
            <p className="mt-2 max-w-[60ch] text-sm leading-relaxed text-[#425663] sm:text-[15.5px]">
              Escolha as fábricas, selecione os produtos e gere sua proposta
              executiva em PDF ou envie direto pelo WhatsApp.
            </p>
          </div>
        </BlurReveal>

        {/* Mobile & Tablet (< lg) Aligned Segmented Switcher */}
        <div
          role="tablist"
          aria-label="Alternar entre montagem da proposta e resumo"
          data-testid="quote-mobile-tabs"
          className="mt-6 grid w-full grid-cols-2 gap-1.5 rounded-2xl bg-[#CBDCE9] p-1.5 shadow-[inset_0_1px_4px_rgba(11,34,49,0.09)] lg:hidden"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mobileTab === 'builder'}
            onClick={() => setMobileTab('builder')}
            className={`relative flex min-h-[44px] min-w-0 items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-bold transition-colors sm:text-sm ${
              mobileTab === 'builder'
                ? 'text-[#0D2534]'
                : 'text-[#314A5A] hover:text-[#0D2534]'
            }`}
          >
            {mobileTab === 'builder' && (
              <motion.span
                layoutId="quote-mobile-tab-pill"
                transition={FLUID_SPRING}
                className="absolute inset-0 rounded-xl bg-white shadow-xs"
              />
            )}
            <span className="relative z-10 truncate">1. Montar pedido</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={mobileTab === 'summary'}
            onClick={() => setMobileTab('summary')}
            className={`relative flex min-h-[44px] min-w-0 items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-bold transition-colors sm:text-sm ${
              mobileTab === 'summary'
                ? 'text-[#0D2534]'
                : 'text-[#314A5A] hover:text-[#0D2534]'
            }`}
          >
            {mobileTab === 'summary' && (
              <motion.span
                layoutId="quote-mobile-tab-pill"
                transition={FLUID_SPRING}
                className="absolute inset-0 rounded-xl bg-white shadow-xs"
              />
            )}
            <span className="relative z-10 truncate">2. Resumo</span>
            <span
              className={`relative z-10 shrink-0 rounded-md px-1.5 py-0.5 font-mono text-[11px] font-bold tabular-nums ${
                progress.isReady
                  ? 'bg-[#DFF5EA] text-[#176242]'
                  : 'bg-[#E3EEF6] text-[#285E7B]'
              }`}
            >
              {progress.percent}%
            </span>
          </button>
        </div>

        {/* 2-Column Quotation Desk (Tabbed on < lg, Side-by-Side on lg+) */}
        <div className="mt-5 grid grid-cols-1 gap-6 lg:mt-8 lg:grid-cols-12 lg:items-stretch">
          {/* LEFT: Interactive Proposal Builder Surface (7 Cols) */}
          <div
            className={`cluis-block min-w-0 flex-col gap-6 rounded-2xl p-5 sm:p-7 lg:col-span-7 lg:flex ${
              mobileTab === 'builder' ? 'flex' : 'hidden'
            }`}
          >
            {/* Step 1: High-Contrast Filled Factory Selection Blocks (3-Col Across All Viewports) */}
            <div id="quote-step-scope">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <h3 className="font-display text-sm font-bold text-[#0D2534] sm:text-[15px]">
                  1. Escolha as fábricas
                </h3>
                <span className="text-xs font-medium text-[#546875]">
                  Uma ou mais opções
                </span>
              </div>

              {errors.scope && (
                <p
                  role="alert"
                  className="mt-2.5 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800"
                >
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{errors.scope}</span>
                </p>
              )}

              <MobileScrollStaggerGroup
                totalItems={BRANDS.length}
                role="group"
                aria-label="Seleção de fábricas para orçamento"
                data-testid="quote-factory-checklist"
                className="mt-3.5 flex flex-wrap gap-3 sm:gap-4 md:grid md:grid-cols-2 lg:grid-cols-3 lg:gap-5"
              >
                {BRANDS.map((brand, idx) => {
                  const active = draft.selectedBrands.includes(brand.id);
                  return (
                    <MobileScrollStaggerItem
                      key={brand.id}
                      index={idx}
                      className="flex min-w-0 flex-[1_1_132px] md:flex-none"
                    >
                      <motion.button
                        type="button"
                        role="checkbox"
                        aria-checked={active}
                        aria-label={brand.name}
                        whileHover={{ y: -2 }}
                        whileTap={{ scale: 0.98 }}
                        transition={TACTILE_SPRING}
                        onClick={() => handleToggleBrand(brand.id)}
                        className={`group relative flex min-h-[104px] w-full min-w-0 flex-col items-center justify-center gap-2 rounded-2xl border-2 px-3 pt-8 pb-3.5 text-center transition-all duration-150 sm:min-h-[96px] sm:px-3.5 sm:py-3.5 ${
                          active
                            ? 'border-[#0D2534] bg-[#EBF4FA] text-[#0D2534] ring-2 ring-[#0D2534]/12 shadow-[0_12px_26px_-8px_rgba(13,37,52,0.18)]'
                            : 'border-[#CFDDE7] bg-white text-[#102A3A] shadow-[0_2px_8px_rgba(13,37,52,0.04)] hover:border-[#285E7B] hover:bg-[#F5FAFD]'
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className={`absolute top-2.5 right-2.5 flex h-5 w-5 items-center justify-center rounded-full border transition-colors ${
                            active
                              ? 'border-[#0D2534] bg-[#0D2534] text-white'
                              : 'border-[#B6C9D6] bg-[#F4F8FB] group-hover:border-[#285E7B]'
                          }`}
                        >
                          {active && <CheckDrawSvg className="h-3 w-3" />}
                        </span>

                        <div className="flex h-7 w-full min-w-0 items-center justify-center px-1 sm:h-9 sm:px-2">
                          <img
                            src={brand.logo}
                            alt={brand.name}
                            className={`${QUOTE_LOGO_SIZE[brand.id]} w-auto object-contain transition-transform duration-150 ${
                              active ? 'scale-[1.03]' : 'opacity-85 group-hover:opacity-100'
                            }`}
                          />
                        </div>

                        <span
                          className={`max-w-full text-[11.5px] font-semibold leading-snug ${
                            active ? 'text-[#16394E]' : 'text-[#546B7A]'
                          }`}
                        >
                          {brand.specialty}
                        </span>
                      </motion.button>
                    </MobileScrollStaggerItem>
                  );
                })}
              </MobileScrollStaggerGroup>
            </div>

            {/* Step 2: Clean Product & Line Selection — Sends Items Straight to Right Summary */}
            <div className="border-t border-[#E4EDF3] pt-5">
              <h3 className="font-display text-sm font-bold text-[#0D2534] sm:text-[15px]">
                2. Produtos de interesse
              </h3>

              {/* High-Contrast Filled Quick-Select Line Buttons — Safe flex-wrap on < 480px */}
              <div className="mt-3 flex flex-wrap gap-2">
                {suggestedLines.map((line) => {
                  const isAdded = quoteItems.some(
                    (item) =>
                      item.name.toLowerCase() === line.name.toLowerCase(),
                  );
                  return (
                    <motion.button
                      key={line.id}
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      transition={TACTILE_SPRING}
                      onClick={() => handleQuickAddLine(line.name, line.brandId)}
                      className={`inline-flex min-h-[38px] max-w-full items-center gap-1.5 rounded-xl border-2 px-3 py-1.5 text-left text-xs font-semibold transition-all duration-150 ${
                        isAdded
                          ? 'border-[#0D2534] bg-[#0D2534] text-white shadow-[0_6px_16px_rgba(13,37,52,0.2)]'
                          : 'border-[#BDD0DD] bg-white text-[#102A3A] shadow-[0_2px_6px_rgba(13,37,52,0.04)] hover:border-[#285E7B] hover:bg-[#EFF6FB]'
                      }`}
                    >
                      {isAdded ? (
                        <CheckDrawSvg className="h-3.5 w-3.5 shrink-0 text-[#8FD0F0]" />
                      ) : (
                        <Plus
                          className="h-3.5 w-3.5 shrink-0 text-[#285E7B]"
                          aria-hidden="true"
                        />
                      )}
                      <span className="truncate">{line.name}</span>
                    </motion.button>
                  );
                })}
              </div>

              {/* Single Clean Product Adder — Dynamic flex-wrap on < 480px */}
              <div className="mt-3.5 flex flex-wrap items-stretch gap-2">
                <input
                  id="quote-item-input"
                  type="text"
                  value={newItemName}
                  onChange={(e) => setNewItemName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddCustomItem();
                    }
                  }}
                  placeholder="Adicionar produto ou referência específica..."
                  aria-label="Adicionar produto ou referência à cotação"
                  className="h-11 min-w-[172px] flex-[1_1_172px] rounded-xl border border-[#C3D4E0] bg-white px-3.5 text-[13px] text-[#0D2534] placeholder:text-[#6B7E8A] transition-all focus:border-[#285E7B] focus:ring-2 focus:ring-[#285E7B]/15 focus:outline-none"
                />
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  transition={TACTILE_SPRING}
                  onClick={() => handleAddCustomItem()}
                  disabled={!newItemName.trim()}
                  data-testid="quote-add-item-btn"
                  className="inline-flex h-11 flex-[1_0_auto] items-center justify-center gap-1.5 rounded-xl bg-[#0D2534] px-4 text-xs font-bold text-white whitespace-nowrap transition-colors hover:bg-[#285E7B] disabled:cursor-not-allowed disabled:opacity-45 sm:flex-none sm:px-5"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Adicionar</span>
                </motion.button>
              </div>

              {/* Optional Compact Notes */}
              <div className="mt-3.5">
                <label
                  htmlFor="quote-items-description"
                  className="block text-xs font-semibold text-[#334A57]"
                >
                  Observações adicionais (opcional)
                </label>
                <textarea
                  id="quote-items-description"
                  rows={2}
                  value={draft.itemsDescription}
                  onChange={(e) =>
                    handleFieldChange({ itemsDescription: e.target.value })
                  }
                  placeholder="Prazo desejado, acabamentos ou detalhes extras..."
                  className="mt-1.5 w-full resize-none rounded-xl border border-[#C3D4E0] bg-white px-3.5 py-2.5 text-[13px] text-[#0D2534] placeholder:text-[#6B7E8A] transition-all focus:border-[#285E7B] focus:ring-2 focus:ring-[#285E7B]/15 focus:outline-none"
                />
              </div>
            </div>

            {/* Step 3: Open Contact & Optional CNPJ Identification (Nationwide Support) */}
            <div className="border-t border-[#E4EDF3] pt-5">
              <h3 className="font-display text-sm font-bold text-[#0D2534] sm:text-[15px]">
                3. Dados de identificação e contato
              </h3>

              <div className="mt-3.5 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                {/* 1. CNPJ (Visible & Optional, Auto-fills Receita Federal Fields When Informed) */}
                <div className="min-w-0">
                  <label
                    htmlFor="quote-cnpj"
                    className="block text-xs font-semibold text-[#0D2534]"
                  >
                    CNPJ <span className="text-[#285E7B]">*</span>
                  </label>
                  <div className="mt-1.5 flex gap-2">
                    <input
                      id="quote-cnpj"
                      type="text"
                      inputMode="numeric"
                      value={draft.cnpj}
                      onChange={(e) => handleCnpjChange(e.target.value)}
                      placeholder="00.000.000/0001-00"
                      aria-invalid={Boolean(errors.cnpj)}
                      className={`h-11 min-w-0 flex-1 rounded-xl border px-3.5 font-mono text-[13px] text-[#0D2534] placeholder:font-sans placeholder:text-[#6B7E8A] transition-all focus:bg-white focus:ring-2 focus:outline-none ${
                        errors.cnpj
                          ? 'border-red-400 bg-red-50/40 focus:border-red-500 focus:ring-red-500/15'
                          : 'border-[#C3D4E0] bg-white focus:border-[#285E7B] focus:ring-[#285E7B]/15'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => void fetchCnpjDetails(draft.cnpj)}
                      disabled={cnpjLookup.tone === 'loading'}
                      aria-label="Consultar dados pelo CNPJ"
                      data-testid="cnpj-lookup-btn"
                      className="inline-flex h-11 w-11 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[#BDD0DD] bg-[#EAF3F8] text-xs font-semibold text-[#0D2534] transition-colors hover:border-[#285E7B] hover:bg-[#D8E9F4] disabled:opacity-50 sm:w-auto sm:px-3.5"
                    >
                      {cnpjLookup.tone === 'loading' ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <Search className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span className="hidden sm:inline">Buscar</span>
                    </button>
                  </div>
                  {errors.cnpj && (
                    <p role="alert" className="mt-1 text-[11px] font-medium text-red-700">
                      {errors.cnpj}
                    </p>
                  )}
                  {cnpjLookup.tone !== 'idle' && (
                    <p
                      data-testid="cnpj-lookup-status"
                      className={`mt-1 flex items-center gap-1 text-[11px] font-medium ${
                        cnpjLookup.tone === 'error'
                          ? 'text-red-700'
                          : cnpjLookup.tone === 'success'
                            ? 'text-[#1F6A4A]'
                            : 'text-[#285E7B]'
                      }`}
                    >
                      {cnpjLookup.tone === 'success' && (
                        <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                      )}
                      <span className="truncate">{cnpjLookup.message}</span>
                    </p>
                  )}
                </div>

                {/* 2. CEP (Optional, ViaCEP Auto-fill) */}
                <div className="min-w-0">
                  <label
                    htmlFor="quote-cep"
                    className="block text-xs font-semibold text-[#0D2534]"
                  >
                    CEP
                  </label>
                  <div className="mt-1.5 flex gap-2">
                    <input
                      id="quote-cep"
                      type="text"
                      inputMode="numeric"
                      value={draft.cep}
                      onChange={(e) => handleCepChange(e.target.value)}
                      placeholder="11700-000"
                      className="h-11 min-w-0 flex-1 rounded-xl border border-[#C3D4E0] bg-white px-3.5 font-mono text-[13px] text-[#0D2534] placeholder:font-sans placeholder:text-[#6B7E8A] transition-all focus:border-[#285E7B] focus:ring-2 focus:ring-[#285E7B]/15 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => void fetchCepDetails(draft.cep)}
                      disabled={cepLookup.tone === 'loading'}
                      aria-label="Consultar cidade pelo CEP"
                      data-testid="cep-lookup-btn"
                      className="inline-flex h-11 w-11 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[#BDD0DD] bg-[#EAF3F8] text-xs font-semibold text-[#0D2534] transition-colors hover:border-[#285E7B] hover:bg-[#D8E9F4] disabled:opacity-50 sm:w-auto sm:px-3.5"
                    >
                      {cepLookup.tone === 'loading' ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <Search className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span className="hidden sm:inline">Buscar</span>
                    </button>
                  </div>
                  {cepLookup.tone !== 'idle' && (
                    <p
                      data-testid="cep-lookup-status"
                      className={`mt-1 flex items-center gap-1 text-[11px] font-medium ${
                        cepLookup.tone === 'error'
                          ? 'text-red-700'
                          : cepLookup.tone === 'success'
                            ? 'text-[#1F6A4A]'
                            : 'text-[#285E7B]'
                      }`}
                    >
                      {cepLookup.tone === 'success' && (
                        <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                      )}
                      <span className="truncate">{cepLookup.message}</span>
                    </p>
                  )}
                </div>

                {/* 3. Company or Contact Name (Mandatory) */}
                <div className="min-w-0">
                  <label
                    htmlFor="quote-company-name"
                    className="block text-xs font-semibold text-[#0D2534]"
                  >
                    Nome da empresa <span className="text-[#285E7B]">*</span>
                  </label>
                  <input
                    id="quote-company-name"
                    type="text"
                    value={draft.companyName}
                    onChange={(e) =>
                      handleFieldChange({ companyName: e.target.value })
                    }
                    placeholder="Razão social, nome da loja ou seu nome"
                    aria-invalid={Boolean(errors.companyName)}
                    className={`mt-1.5 h-11 w-full rounded-xl border px-3.5 text-[13px] text-[#0D2534] placeholder:text-[#6B7E8A] transition-all focus:bg-white focus:ring-2 focus:outline-none ${
                      errors.companyName
                        ? 'border-red-400 bg-red-50/40 focus:border-red-500 focus:ring-red-500/15'
                        : 'border-[#C3D4E0] bg-white focus:border-[#285E7B] focus:ring-[#285E7B]/15'
                    }`}
                  />
                  {errors.companyName && (
                    <p role="alert" className="mt-1 text-[11px] font-medium text-red-700">
                      {errors.companyName}
                    </p>
                  )}
                </div>

                {/* 4. Free-Text City / UF Input (Open to All Localities in Brazil + CEP Auto-Fill) */}
                <div className="min-w-0">
                  <label
                    htmlFor="quote-city"
                    className="block text-xs font-semibold text-[#0D2534]"
                  >
                    Cidade / UF <span className="text-[#285E7B]">*</span>
                  </label>
                  <input
                    id="quote-city"
                    type="text"
                    list="cluis-city-suggestions"
                    value={draft.city}
                    onChange={(e) => handleFieldChange({ city: e.target.value })}
                    placeholder="Ex.: Santos - SP, São Paulo - SP, Curitiba - PR"
                    aria-invalid={Boolean(errors.city)}
                    className={`mt-1.5 h-11 w-full rounded-xl border px-3.5 text-[13px] text-[#0D2534] placeholder:text-[#6B7E8A] transition-all focus:bg-white focus:ring-2 focus:outline-none ${
                      errors.city
                        ? 'border-red-400 bg-red-50/40 focus:border-red-500 focus:ring-red-500/15'
                        : 'border-[#C3D4E0] bg-white focus:border-[#285E7B] focus:ring-[#285E7B]/15'
                    }`}
                  />
                  <datalist id="cluis-city-suggestions">
                    {ALL_REGIONAL_CITIES.map((city) => (
                      <option key={city} value={`${city} - SP`} />
                    ))}
                  </datalist>
                  {errors.city && (
                    <p role="alert" className="mt-1 text-[11px] font-medium text-red-700">
                      {errors.city}
                    </p>
                  )}
                </div>

                {/* 5. WhatsApp Contact (Mandatory) */}
                <div className="min-w-0">
                  <label
                    htmlFor="quote-whatsapp"
                    className="block text-xs font-semibold text-[#0D2534]"
                  >
                    WhatsApp <span className="text-[#285E7B]">*</span>
                  </label>
                  <input
                    id="quote-whatsapp"
                    type="tel"
                    inputMode="tel"
                    value={draft.whatsapp}
                    onChange={(e) =>
                      handleFieldChange({
                        whatsapp: formatPhoneInput(e.target.value),
                      })
                    }
                    placeholder="(13) 99999-0000"
                    aria-invalid={Boolean(errors.whatsapp)}
                    className={`mt-1.5 h-11 w-full rounded-xl border px-3.5 font-mono text-[13px] text-[#0D2534] placeholder:font-sans placeholder:text-[#6B7E8A] transition-all focus:bg-white focus:ring-2 focus:outline-none ${
                      errors.whatsapp
                        ? 'border-red-400 bg-red-50/40 focus:border-red-500 focus:ring-red-500/15'
                        : 'border-[#C3D4E0] bg-white focus:border-[#285E7B] focus:ring-[#285E7B]/15'
                    }`}
                  />
                  {errors.whatsapp && (
                    <p role="alert" className="mt-1 text-[11px] font-medium text-red-700">
                      {errors.whatsapp}
                    </p>
                  )}
                </div>

                {/* 6. Email Contact (Mandatory) */}
                <div className="min-w-0">
                  <label
                    htmlFor="quote-email"
                    className="block text-xs font-semibold text-[#0D2534]"
                  >
                    E-mail <span className="text-[#285E7B]">*</span>
                  </label>
                  <input
                    id="quote-email"
                    type="email"
                    value={draft.email}
                    onChange={(e) => handleFieldChange({ email: e.target.value })}
                    placeholder="compras@suaempresa.com.br"
                    aria-invalid={Boolean(errors.email)}
                    className={`mt-1.5 h-11 w-full rounded-xl border px-3.5 text-[13px] text-[#0D2534] placeholder:text-[#6B7E8A] transition-all focus:bg-white focus:ring-2 focus:outline-none ${
                      errors.email
                        ? 'border-red-400 bg-red-50/40 focus:border-red-500 focus:ring-red-500/15'
                        : 'border-[#C3D4E0] bg-white focus:border-[#285E7B] focus:ring-[#285E7B]/15'
                    }`}
                  />
                  {errors.email && (
                    <p role="alert" className="mt-1 text-[11px] font-medium text-red-700">
                      {errors.email}
                    </p>
                  )}
                </div>
              </div>

              {/* Mobile & Tablet Quick Jump to Summary Tab */}
              <div className="mt-5 border-t border-[#E4EDF3] pt-4 lg:hidden">
                <button
                  type="button"
                  onClick={() => setMobileTab('summary')}
                  className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#0D2534] px-4 py-3 text-sm font-bold text-white shadow-[0_10px_24px_rgba(13,37,52,0.18)] transition-colors hover:bg-[#285E7B]"
                >
                  <QuoteDocSvg className="h-4 w-4 shrink-0 text-[#A8D1E7]" />
                  <span>Revisar resumo e enviar ({progress.percent}%)</span>
                </button>
              </div>
            </div>
          </div>

          {/* RIGHT: Executive Live Summary Panel (Fixed Header + Standardized Brand Grid + Clean Alignment) */}
          <SpotlightSurface
            className={`flex-col justify-between overflow-hidden rounded-2xl border border-[#193A4F] bg-[#0D2534] text-white shadow-[0_18px_46px_rgba(7,23,34,0.18)] lg:col-span-5 lg:flex ${
              mobileTab === 'summary' ? 'flex' : 'hidden'
            }`}
          >
            {/* Fixed Executive Summary Top Band */}
            <div className="relative z-10 shrink-0 border-b border-white/10 bg-[#081A26] px-5 py-4 sm:px-7 sm:py-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-mono text-[10.5px] font-semibold tracking-[0.1em] uppercase text-[#9ECBE2]">
                    Proposta executiva
                  </p>
                  <h3 className="mt-1 font-display text-lg font-bold tracking-tight text-white sm:text-xl">
                    Proposta pronta para envio
                  </h3>
                </div>
                {hasAnyFilledField && (
                  <button
                    type="button"
                    onClick={() => {
                      onResetDraft();
                      setErrors({});
                      setNewItemName('');
                      setCnpjLookup({ tone: 'idle', message: '' });
                      setCepLookup({ tone: 'idle', message: '' });
                      setLastDispatchedPdfUrl(null);
                      setLastDispatchedWhatsAppUrl(null);
                      lastFetchedCnpjRef.current = '';
                      lastFetchedCepRef.current = '';
                    }}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.05] px-2.5 py-1.5 text-xs font-medium text-[#A8D1E7] transition-colors hover:bg-white/12 hover:text-white"
                  >
                    <ResetSvg className="h-3.5 w-3.5" />
                    <span>Limpar</span>
                  </button>
                )}
              </div>

              <div className="mt-3.5 flex items-baseline justify-between gap-2 text-xs">
                <span
                  data-testid="quote-progress-headline"
                  className="font-medium text-[#C8DFEC]"
                >
                  {progress.statusHeadline}
                </span>
                <span
                  data-testid="quote-progress-percent"
                  className="font-mono font-bold text-[#A8D1E7] tabular-nums"
                >
                  {progress.percent}%
                </span>
              </div>
              <div
                role="progressbar"
                aria-label="Andamento da cotação"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={progress.percent}
                className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/12"
              >
                <motion.div
                  initial={false}
                  animate={{ width: `${progress.percent}%` }}
                  transition={FLUID_SPRING}
                  className={`h-full rounded-full ${
                    progress.isReady
                      ? 'bg-[#6ED4A8]'
                      : 'bg-gradient-to-r from-[#5EA6CA] to-[#A8D1E7]'
                  }`}
                />
              </div>
            </div>

            {/* Clean Modern Structured Preview Body */}
            <div className="relative z-10 flex flex-1 flex-col space-y-5 p-5 sm:p-7">
              {/* 1. Standardized Selected Brands Grid (Pure White Logo Plates) */}
              <div>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.09em] text-[#9ECBE2]">
                    Fábricas selecionadas
                  </span>
                  <span className="font-mono text-[11px] text-[#8FB4C9] tabular-nums">
                    {selectedBrandObjects.length > 0
                      ? `${selectedBrandObjects.length} ${selectedBrandObjects.length === 1 ? 'indústria' : 'indústrias'}`
                      : 'Aguardando seleção'}
                  </span>
                </div>

                {selectedBrandObjects.length > 0 ? (
                  <div
                    data-testid="quote-summary-brand-logos"
                    className={`mt-2.5 flex flex-wrap gap-2.5 sm:grid ${
                      getBrandGridColumnCount(selectedBrandObjects.length) === 1
                        ? 'sm:grid-cols-1'
                        : getBrandGridColumnCount(
                              selectedBrandObjects.length,
                            ) === 2
                          ? 'sm:grid-cols-2'
                          : 'sm:grid-cols-3'
                    }`}
                  >
                    {selectedBrandObjects.map((brand) => (
                      <div
                        key={brand.id}
                        className="flex h-12 min-w-[116px] flex-[1_1_116px] items-center justify-center overflow-hidden rounded-xl bg-white px-3 shadow-[0_4px_14px_rgba(0,0,0,0.16)] sm:min-w-0 sm:flex-none"
                      >
                        <img
                          src={brand.logo}
                          alt={brand.name}
                          referrerPolicy="no-referrer"
                          className={`${SUMMARY_LOGO_SIZE[brand.id]} w-auto object-contain`}
                        />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="mt-2.5 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-3 text-xs text-[#9EB9C8]">
                    As fábricas escolhidas aparecem padronizadas aqui e no PDF.
                  </div>
                )}
              </div>

              {/* 2. Clean Numbered Products Scope */}
              <div className="border-t border-white/10 pt-4">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.09em] text-[#9ECBE2]">
                    Produtos e linhas
                  </span>
                  <span className="font-mono text-[11px] text-[#8FB4C9] tabular-nums">
                    {quoteItems.length}{' '}
                    {quoteItems.length === 1 ? 'item' : 'itens'}
                  </span>
                </div>

                {quoteItems.length > 0 ? (
                  <ul
                    data-testid="quote-summary-items"
                    className="mt-2.5 divide-y divide-white/8 overflow-hidden rounded-xl border border-white/12 bg-white/[0.04] text-xs text-[#E4EFF5]"
                  >
                    {quoteItems.map((item, idx) => (
                      <li
                        key={item.id}
                        className="flex items-center justify-between gap-2.5 px-3 py-2"
                      >
                        <div className="flex min-w-0 items-baseline gap-2.5">
                          <span className="font-mono text-[10.5px] font-semibold text-[#8FC5E3] tabular-nums">
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          <span className="truncate font-medium text-white">
                            {item.name}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveItem(item.id)}
                          aria-label={`Remover ${item.name}`}
                          className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-[#9EB9C8] transition-colors hover:bg-white/15 hover:text-white"
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-2 text-xs text-[#9EB9C8]">
                    Nenhuma linha específica adicionada até o momento.
                  </p>
                )}

                {draft.itemsDescription.trim() && (
                  <p className="mt-2.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs leading-relaxed text-[#C7DBE6]">
                    {draft.itemsDescription.trim()}
                  </p>
                )}
              </div>

              {/* 3. Clean Dynamic Flex-Wrap Executive Identification Grid */}
              <div className="border-t border-white/10 pt-4">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.09em] text-[#9ECBE2]">
                  Identificação do solicitante
                </span>
                <dl className="mt-2.5 flex flex-wrap gap-x-5 gap-y-3 rounded-xl border border-white/12 bg-white/[0.04] p-3.5 sm:grid sm:grid-cols-2">
                  <div className="min-w-[122px] flex-[1_1_122px] sm:min-w-0">
                    <dt className="font-mono text-[9.5px] uppercase tracking-[0.07em] text-[#8FB4C9]">
                      Empresa
                    </dt>
                    <dd
                      className={`mt-0.5 truncate text-xs ${
                        draft.companyName.trim()
                          ? 'font-semibold text-white'
                          : 'text-[#7396AA]'
                      }`}
                    >
                      {draft.companyName.trim() || '—'}
                    </dd>
                  </div>

                  {draft.cnpj.trim() && (
                    <div className="min-w-[122px] flex-[1_1_122px] sm:min-w-0">
                      <dt className="font-mono text-[9.5px] uppercase tracking-[0.07em] text-[#8FB4C9]">
                        CNPJ
                      </dt>
                      <dd className="mt-0.5 truncate font-mono text-xs font-semibold text-white tabular-nums">
                        {draft.cnpj.trim()}
                      </dd>
                    </div>
                  )}

                  <div className="min-w-[122px] flex-[1_1_122px] sm:min-w-0">
                    <dt className="font-mono text-[9.5px] uppercase tracking-[0.07em] text-[#8FB4C9]">
                      Cidade / UF
                    </dt>
                    <dd
                      className={`mt-0.5 truncate text-xs ${
                        draft.city.trim()
                          ? 'font-semibold text-white'
                          : 'text-[#7396AA]'
                      }`}
                    >
                      {draft.city.trim()
                        ? draft.cep.trim()
                          ? `${draft.city.trim()} · ${draft.cep.trim()}`
                          : draft.city.trim()
                        : '—'}
                    </dd>
                  </div>

                  <div className="min-w-[122px] flex-[1_1_122px] sm:min-w-0">
                    <dt className="font-mono text-[9.5px] uppercase tracking-[0.07em] text-[#8FB4C9]">
                      WhatsApp
                    </dt>
                    <dd
                      className={`mt-0.5 truncate font-mono text-xs tabular-nums ${
                        draft.whatsapp.trim()
                          ? 'font-semibold text-white'
                          : 'text-[#7396AA]'
                      }`}
                    >
                      {draft.whatsapp.trim() || '—'}
                    </dd>
                  </div>

                  <div className="min-w-[180px] flex-[1_1_100%] sm:col-span-2 sm:min-w-0">
                    <dt className="font-mono text-[9.5px] uppercase tracking-[0.07em] text-[#8FB4C9]">
                      E-mail
                    </dt>
                    <dd
                      className={`mt-0.5 break-words [overflow-wrap:anywhere] text-xs ${
                        draft.email.trim()
                          ? 'font-medium text-[#E4EFF5]'
                          : 'text-[#7396AA]'
                      }`}
                    >
                      {draft.email.trim() || '—'}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>

            {/* Bottom Direct Dispatch Actions + Executive PDF Report Button */}
            <div className="relative z-10 shrink-0 space-y-3 border-t border-white/10 bg-[#081A26] p-5 sm:p-6">
              <div className="flex flex-wrap gap-2.5 lg:flex-col">
                <motion.button
                  type="button"
                  onClick={() => void handleDirectWhatsAppDispatch()}
                  disabled={isDispatchingWhatsApp}
                  whileHover={{ y: -1.5, scale: 1.01 }}
                  whileTap={{ scale: 0.98 }}
                  transition={TACTILE_SPRING}
                  data-testid="quote-submit-button"
                  className="inline-flex min-h-[48px] min-w-[168px] flex-[1_1_168px] items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-[#0D2534] shadow-[0_10px_24px_rgba(0,0,0,0.22)] transition-colors duration-150 hover:bg-[#DCEBF4] disabled:cursor-wait disabled:opacity-75 lg:w-full lg:flex-none lg:px-5"
                >
                  {isDispatchingWhatsApp ? (
                    <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[#285E7B]" />
                  ) : (
                    <WhatsAppBubbleSvg className="h-4 w-4 shrink-0 text-[#285E7B]" />
                  )}
                  <span>
                    {isDispatchingWhatsApp
                      ? 'Gerando PDF e enviando...'
                      : 'Enviar no WhatsApp'}
                  </span>
                </motion.button>

                <motion.button
                  type="button"
                  onClick={handleOpenDraftReport}
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.98 }}
                  transition={TACTILE_SPRING}
                  data-testid="quote-generate-report-btn"
                  className="inline-flex min-h-[44px] min-w-[168px] flex-[1_1_168px] items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/[0.08] px-4 py-2 text-xs font-bold text-white transition-colors duration-150 hover:border-[#8FC5E3] hover:bg-white/[0.14] sm:text-sm lg:w-full lg:flex-none lg:px-5"
                >
                  <QuoteDocSvg className="h-4 w-4 shrink-0 text-[#8FC5E3]" />
                  <span>Gerar proposta executiva (PDF)</span>
                </motion.button>
              </div>

              {(lastDispatchedPdfUrl || lastDispatchedWhatsAppUrl) && (
                <div className="flex flex-wrap gap-2">
                  {lastDispatchedPdfUrl && (
                    <a
                      href={lastDispatchedPdfUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-testid="quote-dispatched-pdf-link"
                      className="flex min-h-[38px] min-w-[126px] flex-[1_1_126px] items-center justify-center gap-1.5 rounded-xl border border-[#6ED4A8]/35 bg-[#123042]/70 px-3 py-2 text-xs font-semibold text-[#C8F0DF] transition-colors hover:border-[#6ED4A8]/70 hover:text-white"
                    >
                      <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[#6ED4A8]" />
                      <span>Abrir último PDF</span>
                    </a>
                  )}
                  {lastDispatchedWhatsAppUrl && (
                    <a
                      href={lastDispatchedWhatsAppUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-testid="quote-dispatched-whatsapp-link"
                      className="flex min-h-[38px] min-w-[126px] flex-[1_1_126px] items-center justify-center gap-1.5 rounded-xl border border-[#8FC5E3]/35 bg-[#123042]/70 px-3 py-2 text-xs font-semibold text-[#D6ECF7] transition-colors hover:border-[#8FC5E3]/70 hover:text-white"
                    >
                      <WhatsAppBubbleSvg className="h-3.5 w-3.5 shrink-0 text-[#8FC5E3]" />
                      <span>Abrir WhatsApp</span>
                    </a>
                  )}
                </div>
              )}

              <div className="flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-center">
                <IndustryBadgeSvg className="h-4 w-4 shrink-0 text-[#8FC5E3]" />
                <span className="text-[11.5px] font-medium text-[#C9DFEC]">
                  Somente empresas com CNPJ ativo. O orçamento segue em PDF
                  automático
                </span>
              </div>
            </div>
          </SpotlightSurface>
        </div>
      </SectionReveal>

      <QuoteReportModal
        report={activeReport}
        quoteDraft={draft}
        onClose={() => setActiveReport(null)}
      />
    </section>
  );
}
