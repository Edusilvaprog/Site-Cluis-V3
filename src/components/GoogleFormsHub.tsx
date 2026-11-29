import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  Check,
  Copy,
  ExternalLink,
  FilePlus2,
  FileText,
  Link2,
  Loader2,
  LogOut,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { toast } from 'sonner';
import { PRIMARY_CONTACT } from '../data/cluisData';
import {
  clearCachedAccessToken,
  getAccessToken,
  googleSignIn,
  initAuth,
  logout,
} from '../services/googleAuth';
import {
  createCluisQuoteForm,
  fetchGoogleFormMetadata,
  fetchGoogleFormResponses,
  GoogleApiError,
  listDriveForms,
} from '../services/googleFormsApi';
import {
  buildFormShareWhatsAppUrl,
  buildGoogleFormEmbedUrl,
  buildQuoteReportWhatsAppMessage,
  CLUIS_DEFAULT_FORM_TITLE,
  extractGoogleFormId,
  formatPtBrDateTime,
  normalizeFormResponseToReport,
  type DriveFormSummary,
  type GoogleFormMetadata,
  type GoogleFormRawResponse,
  type QuoteReportData,
} from '../utils/googleFormsLogic';
import { buildWhatsAppUrl } from '../utils/quoteLogic';
import { QuoteDocSvg, WhatsAppBubbleSvg } from './CluisIcons';
import { FLUID_SPRING, TACTILE_SPRING } from './MotionPrimitives';

interface GoogleFormsHubProps {
  linkedForm: GoogleFormMetadata | null;
  onLinkedFormChange: (form: GoogleFormMetadata | null) => void;
  onOpenReport: (report: QuoteReportData) => void;
}

export function GoogleFormsHub({
  linkedForm,
  onLinkedFormChange,
  onOpenReport,
}: GoogleFormsHubProps) {
  const [needsAuth, setNeedsAuth] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const [driveForms, setDriveForms] = useState<DriveFormSummary[]>([]);
  const [isLoadingForms, setIsLoadingForms] = useState(false);
  const [isLoadingResponses, setIsLoadingResponses] = useState(false);
  const [isCreatingForm, setIsCreatingForm] = useState(false);

  const [responses, setResponses] = useState<GoogleFormRawResponse[]>([]);
  const [manualFormInput, setManualFormInput] = useState('');
  const [publicEmbedUrl, setPublicEmbedUrl] = useState<string | null>(null);
  const [activeSubView, setActiveSubView] = useState<'embed' | 'responses'>(
    'embed',
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  // Explicit confirmation dialog before creating a Google Form (mutating API call)
  const [showCreateConfirm, setShowCreateConfirm] = useState(false);
  const [newFormTitle, setNewFormTitle] = useState(CLUIS_DEFAULT_FORM_TITLE);

  const handleApiError = useCallback((err: unknown, fallback: string) => {
    if (err instanceof GoogleApiError && err.status === 401) {
      clearCachedAccessToken();
      setNeedsAuth(true);
      setErrorMsg(
        'Sua sessão do Google expirou. Entre novamente para continuar.',
      );
      return;
    }
    const message = err instanceof Error ? err.message : fallback;
    setErrorMsg(message);
  }, []);

  const loadDriveForms = useCallback(
    async (explicitToken?: string) => {
      const token = explicitToken ?? (await getAccessToken());
      if (!token) {
        setNeedsAuth(true);
        return;
      }
      setIsLoadingForms(true);
      setErrorMsg(null);
      try {
        const files = await listDriveForms(token);
        setDriveForms(files);
      } catch (err) {
        handleApiError(
          err,
          'Não foi possível listar seus formulários do Google Drive.',
        );
      } finally {
        setIsLoadingForms(false);
      }
    },
    [handleApiError],
  );

  const loadFormAndResponses = useCallback(
    async (formId: string, explicitToken?: string) => {
      const token = explicitToken ?? (await getAccessToken());
      if (!token) {
        setNeedsAuth(true);
        return;
      }
      setIsLoadingResponses(true);
      setErrorMsg(null);
      try {
        const [meta, rawResponses] = await Promise.all([
          fetchGoogleFormMetadata(token, formId),
          fetchGoogleFormResponses(token, formId),
        ]);
        onLinkedFormChange(meta);
        setPublicEmbedUrl(buildGoogleFormEmbedUrl(meta.responderUri));
        setResponses(rawResponses);
      } catch (err) {
        handleApiError(
          err,
          'Não foi possível carregar este formulário ou suas respostas.',
        );
      } finally {
        setIsLoadingResponses(false);
      }
    },
    [handleApiError, onLinkedFormChange],
  );

  useEffect(() => {
    const unsubscribe = initAuth(
      (authedUser, token) => {
        setUser(authedUser);
        setNeedsAuth(false);
        void loadDriveForms(token);
      },
      () => {
        setUser(null);
        setNeedsAuth(true);
      },
    );
    return unsubscribe;
  }, [loadDriveForms]);

  const handleGoogleSignIn = async () => {
    setIsLoggingIn(true);
    setErrorMsg(null);
    try {
      const result = await googleSignIn();
      setUser(result.user);
      setNeedsAuth(false);
      toast.success('Conta Google conectada.');
      await loadDriveForms(result.accessToken);
      if (linkedForm?.formId) {
        await loadFormAndResponses(linkedForm.formId, result.accessToken);
      }
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Não foi possível concluir o login com o Google.';
      setErrorMsg(msg);
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    setUser(null);
    setNeedsAuth(true);
    setDriveForms([]);
    setResponses([]);
    setErrorMsg(null);
    toast.success('Sessão Google encerrada.');
  };

  const handleConfirmCreateForm = async () => {
    const token = await getAccessToken();
    if (!token) {
      setShowCreateConfirm(false);
      setNeedsAuth(true);
      return;
    }

    setIsCreatingForm(true);
    setErrorMsg(null);
    try {
      const created = await createCluisQuoteForm(token, newFormTitle);
      setShowCreateConfirm(false);
      onLinkedFormChange(created);
      setPublicEmbedUrl(buildGoogleFormEmbedUrl(created.responderUri));
      setResponses([]);
      setActiveSubView('embed');
      toast.success('Formulário oficial Cluis criado no seu Google Forms.');
      await loadDriveForms(token);
    } catch (err) {
      setShowCreateConfirm(false);
      handleApiError(
        err,
        'Não foi possível criar o formulário na sua conta Google.',
      );
    } finally {
      setIsCreatingForm(false);
    }
  };

  const handleLinkOrEmbedForm = async () => {
    const embedUrl = buildGoogleFormEmbedUrl(manualFormInput);
    const parsedId = extractGoogleFormId(manualFormInput);
    if (!embedUrl || !parsedId) {
      setErrorMsg(
        'Cole o link completo do Google Forms ou um ID de formulário válido.',
      );
      return;
    }

    setErrorMsg(null);
    setPublicEmbedUrl(embedUrl);
    setActiveSubView('embed');

    if (!needsAuth) {
      setManualFormInput('');
      await loadFormAndResponses(parsedId);
      toast.success('Formulário Google vinculado e incorporado.');
    } else {
      onLinkedFormChange({
        formId: parsedId,
        title: 'Formulário Google de Cotação',
        description: '',
        responderUri: embedUrl.replace('?embedded=true', ''),
        questions: [],
      });
      setManualFormInput('');
      toast.success('Formulário Google incorporado na seção de cotação.');
    }
  };

  const handleCopyResponderUri = async () => {
    const uri = linkedForm?.responderUri;
    if (!uri) return;
    try {
      await navigator.clipboard.writeText(uri);
      setCopiedLink(true);
      toast.success('Link do Google Forms copiado.');
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      toast.error('Não foi possível copiar o link.');
    }
  };

  const normalizedReports = useMemo(() => {
    if (!linkedForm) return [];
    return responses.map((resp) =>
      normalizeFormResponseToReport(linkedForm, resp),
    );
  }, [linkedForm, responses]);

  const filteredReports = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return normalizedReports;
    return normalizedReports.filter((r) => {
      const haystack = [
        r.protocol,
        r.companyName,
        r.cnpj,
        r.city,
        r.email,
        r.brands.join(' '),
        r.items.join(' '),
        r.notes,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [normalizedReports, searchQuery]);

  const activeEmbedSrc =
    publicEmbedUrl ||
    (linkedForm?.responderUri
      ? buildGoogleFormEmbedUrl(linkedForm.responderUri)
      : null);

  return (
    <div data-testid="google-forms-hub" className="mt-6 space-y-5">
      {/* Clean, Simple Top Control Bar (Uncluttered — Zero Heavy Graphics) */}
      <div
        data-testid="google-forms-signin-card"
        className="cluis-block rounded-2xl bg-white p-5 sm:p-6"
      >
        <div className="flex flex-col justify-between gap-4 border-b border-[#E6EFF5] pb-5 lg:flex-row lg:items-center">
          <div className="min-w-0">
            <h3 className="font-display text-lg font-bold text-[#0D2534]">
              Google Forms de Cotação
            </h3>
            <p className="mt-1 text-sm text-[#425663]">
              {needsAuth
                ? 'Cole o link de um Google Forms para incorporar aqui ou entre com sua conta Google para criar e ler respostas.'
                : `Conectado como ${user?.displayName || 'Representação Cluis'}${user?.email ? ` · ${user.email}` : ''}`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {needsAuth ? (
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={isLoggingIn}
                data-testid="google-signin-btn"
                className="gsi-material-button"
              >
                <div className="gsi-material-button-state" />
                <div className="gsi-material-button-content-wrapper">
                  <div className="gsi-material-button-icon">
                    <svg
                      version="1.1"
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 48 48"
                      style={{ display: 'block' }}
                      aria-hidden="true"
                    >
                      <path
                        fill="#EA4335"
                        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                      />
                      <path
                        fill="#4285F4"
                        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                      />
                      <path
                        fill="#34A853"
                        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                      />
                      <path fill="none" d="M0 0h48v48H0z" />
                    </svg>
                  </div>
                  <span className="gsi-material-button-contents">
                    {isLoggingIn ? 'Conectando...' : 'Sign in with Google'}
                  </span>
                </div>
              </button>
            ) : (
              <>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  transition={TACTILE_SPRING}
                  onClick={() => setShowCreateConfirm(true)}
                  data-testid="google-create-form-btn"
                  className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-[#0D2534] px-4 py-2 text-xs font-bold text-white whitespace-nowrap transition-colors hover:bg-[#285E7B] sm:text-sm"
                >
                  <FilePlus2 className="h-4 w-4 text-[#9CC7DF]" />
                  <span>Criar formulário Cluis</span>
                </motion.button>

                <button
                  type="button"
                  onClick={() => void loadDriveForms()}
                  disabled={isLoadingForms}
                  className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-[#C6D5E0] bg-white px-3.5 py-2 text-xs font-semibold text-[#16394E] whitespace-nowrap transition-colors hover:border-[#285E7B] disabled:opacity-50"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${isLoadingForms ? 'animate-spin' : ''}`}
                  />
                  <span>Atualizar</span>
                </button>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-[#DCE7F0] bg-white px-3 py-2 text-xs font-semibold text-[#586B78] whitespace-nowrap transition-colors hover:border-[#B8CAD6] hover:text-[#0D2534]"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Sair</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Form Picker (when signed in) + Direct Embed URL Input (always available) */}
        <div
          className={`mt-4 grid grid-cols-1 gap-4 ${
            !needsAuth ? 'lg:grid-cols-12' : ''
          }`}
        >
          {!needsAuth && (
            <div className="lg:col-span-6">
              <label
                htmlFor="drive-forms-select"
                className="block text-xs font-semibold text-[#334A57]"
              >
                Seus formulários no Google Drive
              </label>
              <select
                id="drive-forms-select"
                value={linkedForm?.formId ?? ''}
                onChange={(e) => {
                  const id = e.target.value;
                  if (id) void loadFormAndResponses(id);
                }}
                disabled={isLoadingForms}
                className="mt-1.5 h-11 w-full rounded-xl border border-[#C3D4E0] bg-white px-3.5 text-[13px] text-[#0D2534] transition-all focus:border-[#285E7B] focus:ring-2 focus:ring-[#285E7B]/15 focus:outline-none"
              >
                <option value="">
                  {isLoadingForms
                    ? 'Carregando formulários do Drive...'
                    : driveForms.length === 0
                      ? 'Nenhum formulário encontrado — clique em Criar formulário Cluis'
                      : 'Selecione um Google Forms...'}
                </option>
                {driveForms.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className={!needsAuth ? 'lg:col-span-6' : ''}>
            <label
              htmlFor="manual-form-link"
              className="block text-xs font-semibold text-[#334A57]"
            >
              {needsAuth
                ? 'Incorporar formulário por link do Google Forms'
                : 'Ou vincular por link / ID do formulário'}
            </label>
            <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
              <input
                id="manual-form-link"
                type="text"
                value={manualFormInput}
                onChange={(e) => setManualFormInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    void handleLinkOrEmbedForm();
                  }
                }}
                placeholder="https://docs.google.com/forms/d/..."
                data-testid="google-forms-url-input"
                className="h-11 w-full rounded-xl border border-[#C3D4E0] bg-white px-3.5 text-[13px] text-[#0D2534] placeholder:text-[#6B7E8A] focus:border-[#285E7B] focus:ring-2 focus:ring-[#285E7B]/15 focus:outline-none sm:flex-1"
              />
              <button
                type="button"
                onClick={() => void handleLinkOrEmbedForm()}
                disabled={!manualFormInput.trim() || isLoadingResponses}
                data-testid="google-forms-embed-btn"
                className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[#C3D4E0] bg-[#F3F8FC] px-4 text-xs font-bold text-[#0D2534] whitespace-nowrap transition-colors hover:border-[#285E7B] hover:bg-white disabled:opacity-50"
              >
                <Link2 className="h-3.5 w-3.5 text-[#285E7B]" />
                <span>Incorporar formulário</span>
              </button>
            </div>
          </div>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-xl border border-[#F3B9B1] bg-[#FFF5F4] px-3.5 py-2.5 text-xs font-medium text-[#A3291A]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}
      </div>

      {/* Linked Form Card: Embedded Responsive Google Form + Responses */}
      {linkedForm && activeEmbedSrc ? (
        <div className="cluis-block overflow-hidden rounded-2xl bg-white">
          {/* Header & Sub-Tabs */}
          <div className="flex flex-col justify-between gap-3 border-b border-[#E6EFF5] bg-[#F7FAFC] px-5 py-4 sm:flex-row sm:items-center sm:px-6">
            <div className="min-w-0">
              <h4 className="truncate font-display text-base font-bold text-[#0D2534]">
                {linkedForm.title}
              </h4>
              <p className="mt-0.5 font-mono text-[11px] text-[#586B78] tabular-nums">
                {!needsAuth
                  ? `${linkedForm.questions.length} campos · ${responses.length} ${responses.length === 1 ? 'resposta' : 'respostas'}`
                  : 'Formulário incorporado'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {!needsAuth && (
                <div
                  role="tablist"
                  className="inline-flex rounded-xl border border-[#D4E2EC] bg-white p-0.5"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeSubView === 'embed'}
                    onClick={() => setActiveSubView('embed')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                      activeSubView === 'embed'
                        ? 'bg-[#0D2534] text-white'
                        : 'text-[#425663] hover:text-[#0D2534]'
                    }`}
                  >
                    Formulário incorporado
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeSubView === 'responses'}
                    onClick={() => setActiveSubView('responses')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                      activeSubView === 'responses'
                        ? 'bg-[#0D2534] text-white'
                        : 'text-[#425663] hover:text-[#0D2534]'
                    }`}
                  >
                    Respostas ({responses.length})
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={handleCopyResponderUri}
                className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-[#C6D5E0] bg-white px-3 py-1.5 text-xs font-semibold text-[#16394E] whitespace-nowrap transition-colors hover:border-[#285E7B]"
              >
                {copiedLink ? (
                  <Check className="h-3.5 w-3.5 text-[#176242]" />
                ) : (
                  <Copy className="h-3.5 w-3.5 text-[#285E7B]" />
                )}
                <span>{copiedLink ? 'Copiado' : 'Copiar link'}</span>
              </button>

              <a
                href={buildFormShareWhatsAppUrl(
                  linkedForm.title,
                  linkedForm.responderUri,
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl bg-[#0D2534] px-3.5 py-1.5 text-xs font-bold text-white whitespace-nowrap transition-colors hover:bg-[#285E7B]"
              >
                <WhatsAppBubbleSvg className="h-3.5 w-3.5 text-[#9CC7DF]" />
                <span>WhatsApp</span>
              </a>

              <a
                href={linkedForm.responderUri}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Abrir formulário em nova aba"
                className="inline-flex min-h-[38px] items-center justify-center rounded-xl border border-[#C6D5E0] bg-white px-2.5 py-1.5 text-[#285E7B] transition-colors hover:border-[#285E7B] hover:text-[#0D2534]"
              >
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>

          {/* Sub-View 1: Responsive Embedded Google Form Iframe */}
          {activeSubView === 'embed' || needsAuth ? (
            <div
              data-testid="google-forms-embed-container"
              className="bg-white p-2 sm:p-4"
            >
              <iframe
                title={`Formulário Google — ${linkedForm.title}`}
                src={activeEmbedSrc}
                data-testid="google-forms-iframe"
                className="h-[680px] w-full rounded-xl border border-[#E4EDF4] bg-white sm:h-[760px]"
                loading="lazy"
              >
                Carregando formulário Google...
              </iframe>
            </div>
          ) : (
            /* Sub-View 2: Real-Time Responses Reader -> Clean Branded PDF & WhatsApp */
            <div>
              <div className="flex flex-col justify-between gap-3 border-b border-[#EDF3F7] px-5 py-3.5 sm:flex-row sm:items-center sm:px-6">
                <div className="relative flex-1 sm:max-w-sm">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#6B7E8A]" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Buscar empresa, CNPJ, cidade ou produto..."
                    className="h-10 w-full rounded-xl border border-[#D4E2EC] bg-[#FAFDFE] pr-3 pl-9 text-xs text-[#0D2534] placeholder:text-[#6B7E8A] focus:border-[#285E7B] focus:bg-white focus:outline-none"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => void loadFormAndResponses(linkedForm.formId)}
                  disabled={isLoadingResponses}
                  className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-[#D4E2EC] bg-white px-3.5 py-2 text-xs font-semibold text-[#16394E] whitespace-nowrap transition-colors hover:border-[#285E7B] disabled:opacity-50"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${isLoadingResponses ? 'animate-spin' : ''}`}
                  />
                  <span>Atualizar respostas</span>
                </button>
              </div>

              {isLoadingResponses ? (
                <div className="space-y-3 p-6">
                  {[0, 1, 2].map((row) => (
                    <div
                      key={row}
                      className="h-14 animate-pulse rounded-xl bg-[#EEF4F8]"
                    />
                  ))}
                </div>
              ) : filteredReports.length === 0 ? (
                <div className="px-6 py-12 text-center">
                  <FileText className="mx-auto h-7 w-7 text-[#8BA3B4]" />
                  <p className="mt-3 font-display text-base font-bold text-[#0D2534]">
                    {responses.length === 0
                      ? 'Nenhuma resposta recebida ainda'
                      : 'Nenhuma resposta encontrada'}
                  </p>
                  <p className="mx-auto mt-1 max-w-md text-xs text-[#586B78]">
                    Assim que um cliente preencher o formulário incorporado ou
                    pelo link, a cotação aparecerá aqui pronta para gerar o PDF
                    e enviar no WhatsApp.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-[#EBF2F7]">
                  {filteredReports.map((report) => {
                    const whatsappUrl = buildWhatsAppUrl(
                      PRIMARY_CONTACT.phoneRaw,
                      buildQuoteReportWhatsAppMessage(report),
                    );
                    return (
                      <div
                        key={report.responseId || report.protocol}
                        className="flex flex-col justify-between gap-3 px-5 py-4 transition-colors hover:bg-[#F8FBFD] sm:flex-row sm:items-center sm:px-6"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#586B78]">
                            <span className="font-mono font-semibold text-[#285E7B] tabular-nums">
                              {report.protocol}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">
                              {formatPtBrDateTime(report.createdAtIso)}
                            </span>
                            {report.city && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span>{report.city}</span>
                              </>
                            )}
                          </div>
                          <p className="mt-1 truncate text-sm font-bold text-[#0D2534]">
                            {report.companyName ||
                              'Resposta sem nome da empresa'}
                          </p>
                          {report.brands.length > 0 && (
                            <p className="mt-0.5 truncate text-xs text-[#425663]">
                              {report.brands.join(' · ')}
                            </p>
                          )}
                        </div>

                        <div className="flex shrink-0 flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onOpenReport(report)}
                            className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-[#0D2534] px-3.5 py-2 text-xs font-bold text-white whitespace-nowrap transition-colors hover:bg-[#285E7B]"
                          >
                            <QuoteDocSvg className="h-3.5 w-3.5 text-[#9CC7DF]" />
                            <span>Gerar PDF</span>
                          </button>

                          <a
                            href={whatsappUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-[#C6D5E0] bg-white px-3 py-2 text-xs font-semibold text-[#16394E] whitespace-nowrap transition-colors hover:border-[#285E7B]"
                          >
                            <WhatsAppBubbleSvg className="h-3.5 w-3.5 text-[#285E7B]" />
                            <span>WhatsApp</span>
                          </a>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      ) : null}

      {/* Mandatory Explicit Confirmation Modal before Creating a Google Form */}
      <AnimatePresence>
        {showCreateConfirm && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-create-form-title"
            data-testid="google-create-confirm-dialog"
            className="fixed inset-0 z-[105] flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => !isCreatingForm && setShowCreateConfirm(false)}
              className="fixed inset-0 bg-[#071722]/70 backdrop-blur-xs"
            />
            <motion.div
              initial={{ opacity: 0, y: 12, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.97 }}
              transition={FLUID_SPRING}
              className="relative z-10 w-full max-w-md rounded-2xl border border-[#C6D5E0] bg-white p-6 shadow-[0_24px_60px_rgba(7,23,34,0.3)]"
            >
              <div className="flex items-start justify-between gap-3">
                <h4
                  id="confirm-create-form-title"
                  className="font-display text-lg font-bold text-[#0D2534]"
                >
                  Confirmar criação no Google Forms
                </h4>
                <button
                  type="button"
                  disabled={isCreatingForm}
                  onClick={() => setShowCreateConfirm(false)}
                  aria-label="Fechar confirmação"
                  className="rounded-lg p-1 text-[#586B78] hover:bg-[#EEF4F8] hover:text-[#0D2534]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <p className="mt-2 text-sm leading-relaxed text-[#425663]">
                Esta ação criará um novo arquivo no seu Google Forms com os 8
                campos comerciais B2B da Cluis (Empresa, CNPJ, Cidade, WhatsApp,
                E-mail, Fábricas, Produtos e Observações).
              </p>

              <div className="mt-4">
                <label
                  htmlFor="new-google-form-title"
                  className="block text-xs font-semibold text-[#334A57]"
                >
                  Título do novo formulário
                </label>
                <input
                  id="new-google-form-title"
                  type="text"
                  value={newFormTitle}
                  onChange={(e) => setNewFormTitle(e.target.value)}
                  className="mt-1.5 h-11 w-full rounded-xl border border-[#C3D4E0] bg-white px-3.5 text-sm text-[#0D2534] focus:border-[#285E7B] focus:ring-2 focus:ring-[#285E7B]/15 focus:outline-none"
                />
              </div>

              <div className="mt-6 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  disabled={isCreatingForm}
                  onClick={() => setShowCreateConfirm(false)}
                  className="inline-flex min-h-[42px] items-center justify-center rounded-xl border border-[#C6D5E0] bg-white px-4 py-2 text-xs font-semibold text-[#334A57] hover:bg-[#F5F9FC]"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={isCreatingForm}
                  onClick={handleConfirmCreateForm}
                  data-testid="google-create-confirm-submit"
                  className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-[#0D2534] px-4 py-2 text-xs font-bold text-white hover:bg-[#285E7B] disabled:opacity-60"
                >
                  {isCreatingForm && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  )}
                  <span>
                    {isCreatingForm ? 'Criando...' : 'Confirmar e criar'}
                  </span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
