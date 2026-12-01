import {
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
} from 'react';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useSpring,
} from 'framer-motion';
import {
  BadgeCheck,
  ClipboardList,
  Factory,
  MapPin,
  MessageCircleQuestion,
  RotateCcw,
  Send,
  X,
} from 'lucide-react';
import { MEDIA_ASSETS, PRIMARY_CONTACT } from '../data/cluisData';
import { type ChatMessageItem } from '../utils/chatLogic';
import { buildWhatsAppUrl } from '../utils/quoteLogic';
import { WhatsAppBubbleSvg } from './CluisIcons';
import { FLUID_EASE, FLUID_SPRING, TACTILE_SPRING } from './MotionPrimitives';

const INITIAL_ASSISTANT_MESSAGE: ChatMessageItem = {
  id: 'welcome',
  role: 'model',
  text: 'Olá! Sou o assistente da Cluis. Tiro dúvidas sobre as fábricas, as cidades que atendemos e como pedir orçamento. Escolha uma pergunta abaixo ou escreva a sua.',
};

const QUICK_PROMPTS = [
  { text: 'Quem pode comprar?', icon: BadgeCheck },
  { text: 'Quais fábricas vocês representam?', icon: Factory },
  { text: 'Vocês atendem minha cidade?', icon: MapPin },
  { text: 'Como peço um orçamento?', icon: ClipboardList },
];

const MAGNETIC_SPRING = { stiffness: 360, damping: 24, mass: 0.45 };

interface MagneticDockControlProps {
  icon: ReactNode;
  label: string;
  active?: boolean;
  alwaysShowLabelOnTouch?: boolean;
  controlsId?: string;
  ariaLabel: string;
  variant: 'secondary' | 'whatsapp';
  href?: string;
  onClick?: () => void;
}

function MagneticDockControl({
  icon,
  label,
  active = false,
  alwaysShowLabelOnTouch = false,
  controlsId,
  ariaLabel,
  variant,
  href,
  onClick,
}: MagneticDockControlProps) {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [isTouchPrimary, setIsTouchPrimary] = useState(false);

  const elRef = useRef<HTMLElement | null>(null);
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const springX = useSpring(rawX, MAGNETIC_SPRING);
  const springY = useSpring(rawY, MAGNETIC_SPRING);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    const sync = () => setIsTouchPrimary(!finePointer.matches);
    sync();
    finePointer.addEventListener('change', sync);
    return () => finePointer.removeEventListener('change', sync);
  }, []);

  const handleMouseMove = (e: ReactMouseEvent<HTMLElement>) => {
    if (isTouchPrimary) return;
    const rect = elRef.current?.getBoundingClientRect();
    if (!rect) return;
    const relX = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
    const relY = (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
    rawX.set(Math.max(-1, Math.min(1, relX)) * 3.5);
    rawY.set(Math.max(-1, Math.min(1, relY)) * 3.5);
  };

  const handleMouseLeave = () => {
    setHovered(false);
    rawX.set(0);
    rawY.set(0);
  };

  // O nome do botão só aparece ao passar o mouse ou navegar pelo teclado.
  // No toque não fica "preso" aberto nem preenchido.
  const showLabel =
    (!isTouchPrimary && hovered) ||
    focused ||
    (isTouchPrimary && alwaysShowLabelOnTouch);

  // Cor única em repouso; ao passar o mouse cada botão ganha a própria cor.
  const toneClasses = active
    ? 'bg-white/12 text-white'
    : variant === 'whatsapp'
      ? 'text-[#DCEBF4] hover:bg-[#25D366] hover:text-white hover:shadow-[0_6px_18px_rgba(37,211,102,0.35)] focus-visible:bg-[#25D366] focus-visible:text-white'
      : 'text-[#DCEBF4] hover:bg-[#285E7B] hover:text-white hover:shadow-[0_6px_18px_rgba(40,94,123,0.4)] focus-visible:bg-[#285E7B] focus-visible:text-white';

  const sharedClassName = `inline-flex h-11 min-w-[44px] items-center justify-center rounded-full px-3.5 text-xs font-bold whitespace-nowrap transition-colors duration-150 ${toneClasses}`;

  const innerContent = (
    <>
      <span className="inline-flex shrink-0 items-center justify-center">
        {icon}
      </span>
      <motion.span
        initial={false}
        animate={{
          maxWidth: showLabel ? 140 : 0,
          opacity: showLabel ? 1 : 0,
          marginLeft: showLabel ? 8 : 0,
        }}
        transition={{ duration: 0.22, ease: FLUID_EASE }}
        className="overflow-hidden whitespace-nowrap"
      >
        {label}
      </motion.span>
    </>
  );

  if (href) {
    return (
      <motion.a
        ref={(node) => {
          elRef.current = node;
        }}
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        style={{ x: springX, y: springY }}
        whileHover={{ scale: 1.04 }}
        whileTap={{ scale: 0.95 }}
        transition={TACTILE_SPRING}
        onMouseEnter={() => setHovered(true)}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        onFocus={(e) => setFocused(e.currentTarget.matches(':focus-visible'))}
        onBlur={() => setFocused(false)}
        aria-label={ariaLabel}
        className={sharedClassName}
      >
        {innerContent}
      </motion.a>
    );
  }

  return (
    <motion.button
      ref={(node) => {
        elRef.current = node;
      }}
      type="button"
      style={{ x: springX, y: springY }}
      whileHover={{ scale: 1.04 }}
      whileTap={{ scale: 0.95 }}
      transition={TACTILE_SPRING}
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onFocus={(e) => setFocused(e.currentTarget.matches(':focus-visible'))}
      onBlur={() => setFocused(false)}
      aria-expanded={active}
      aria-controls={controlsId}
      aria-label={ariaLabel}
      className={sharedClassName}
    >
      {innerContent}
    </motion.button>
  );
}

function renderInlineBold(line: string, keyPrefix: string) {
  const parts = line.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={`${keyPrefix}-b-${idx}`} className="font-semibold text-[#0D2534]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <span key={`${keyPrefix}-t-${idx}`}>{part}</span>;
  });
}

function renderFormattedReply(text: string) {
  const lines = text.split('\n');
  return (
    <div className="space-y-1.5">
      {lines.map((rawLine, idx) => {
        const trimmed = rawLine.trim();
        if (!trimmed) return null;
        if (/^[-*•]\s+/.test(trimmed)) {
          const itemText = trimmed.replace(/^[-*•]\s+/, '');
          return (
            <div key={`line-${idx}`} className="flex items-start gap-1.5">
              <span
                className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#285E7B]"
                aria-hidden="true"
              />
              <span>{renderInlineBold(itemText, `li-${idx}`)}</span>
            </div>
          );
        }
        return (
          <p key={`line-${idx}`}>{renderInlineBold(trimmed, `p-${idx}`)}</p>
        );
      })}
    </div>
  );
}

export function CommercialChatWidget() {
  const [chatOpen, setChatOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessageItem[]>([
    INITIAL_ASSISTANT_MESSAGE,
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  // pulso no botão até a primeira abertura
  const [hasOpened, setHasOpened] = useState(false);
  // no celular o chat abre como painel inferior, ocupando a largura toda
  const [isPhone, setIsPhone] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(max-width: 639px)');
    const sync = () => setIsPhone(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  // trava a rolagem da página atrás do painel no celular
  useEffect(() => {
    if (!chatOpen || !isPhone) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [chatOpen, isPhone]);

  const dockRef = useRef<HTMLDivElement | null>(null);
  const threadRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const directWhatsAppUrl = buildWhatsAppUrl(
    PRIMARY_CONTACT.phoneRaw,
    'Olá! Gostaria de conversar sobre pedidos e produtos com a Cluis Representações.',
  );

  useEffect(() => {
    if (!chatOpen) return;
    setHasOpened(true);
    const handleOutside = (e: MouseEvent) => {
      if (dockRef.current && !dockRef.current.contains(e.target as Node)) {
        setChatOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setChatOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [chatOpen]);

  useEffect(() => {
    if (!chatOpen) return;
    const el = threadRef.current;
    if (el) {
      el.scrollTo({
        top: messages.length <= 1 ? 0 : el.scrollHeight,
        behavior: 'smooth',
      });
    }
  }, [messages, sending, chatOpen]);

  useEffect(() => {
    if (chatOpen) {
      window.setTimeout(() => inputRef.current?.focus(), 160);
    }
  }, [chatOpen]);

  const sendMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || sending) return;

    const userMsg: ChatMessageItem = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    const nextThread = [...messages, userMsg];
    setMessages(nextThread);
    setInput('');
    setErrorMsg(null);
    setSending(true);

    try {
      const apiMessages = nextThread
        .filter((m) => m.id !== 'welcome')
        .map((m) => ({ role: m.role, text: m.text }));

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: apiMessages }),
      });

      const data = (await response.json()) as {
        reply?: string;
        whatsapp?: boolean;
        error?: string;
      };

      if (!response.ok || !data.reply) {
        throw new Error(
          data.error ||
            'Não foi possível responder agora. Tente de novo ou fale no WhatsApp.',
        );
      }

      // pequena pausa para a animação de "digitando" não piscar
      await new Promise((r) => window.setTimeout(r, 350));

      setMessages((prev) => [
        ...prev,
        {
          id: `model-${Date.now()}`,
          role: 'model',
          text: data.reply as string,
          whatsapp: Boolean(data.whatsapp),
        },
      ]);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Erro de comunicação com o atendimento.',
      );
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const handleReset = () => {
    setMessages([INITIAL_ASSISTANT_MESSAGE]);
    setErrorMsg(null);
  };

  return (
    <div
      ref={dockRef}
      className="pointer-events-none fixed inset-x-0 bottom-[max(0.85rem,env(safe-area-inset-bottom))] z-50 sm:bottom-5"
    >
      <div className="mx-auto flex max-w-[1376px] justify-end px-3 sm:px-6 lg:px-8">
        <div
          data-testid="floating-contact-dock"
          className="pointer-events-auto flex flex-col items-end gap-3"
        >
          {/* Fundo escuro atrás do painel (só no celular) */}
          <AnimatePresence>
            {chatOpen && isPhone && (
              <motion.div
                key="chat-backdrop"
                aria-hidden="true"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
                onClick={() => setChatOpen(false)}
                className="fixed inset-0 z-[60] bg-[#071722]/55 backdrop-blur-[2px]"
              />
            )}
          </AnimatePresence>

          <AnimatePresence>
            {chatOpen && (
              <motion.section
                key="chat-panel"
                id="cluis-commercial-chat"
                data-testid="commercial-chat-drawer"
                role="dialog"
                aria-label="Assistente Cluis"
                initial={isPhone ? { y: '100%' } : { opacity: 0, y: 16, scale: 0.96 }}
                animate={isPhone ? { y: 0 } : { opacity: 1, y: 0, scale: 1 }}
                exit={isPhone ? { y: '100%' } : { opacity: 0, y: 12, scale: 0.97 }}
                transition={isPhone ? { type: 'spring', stiffness: 320, damping: 34 } : FLUID_SPRING}
                drag={isPhone ? 'y' : false}
                dragConstraints={{ top: 0, bottom: 0 }}
                dragElastic={{ top: 0, bottom: 0.6 }}
                onDragEnd={(_, info) => {
                  if (info.offset.y > 120 || info.velocity.y > 600) setChatOpen(false);
                }}
                style={{ transformOrigin: 'bottom right' }}
                className="fixed inset-x-0 bottom-0 z-[61] flex h-[88dvh] w-full flex-col overflow-hidden rounded-t-[24px] bg-[#F3F8FC] shadow-[0_-20px_60px_rgba(7,23,34,0.35)] sm:static sm:z-auto sm:h-[560px] sm:max-h-[calc(100dvh-7rem)] sm:w-[380px] sm:rounded-[24px] sm:shadow-[0_28px_70px_-12px_rgba(7,23,34,0.45),0_0_0_1px_rgba(13,37,52,0.08)]"
              >
                {/* Cabeçalho */}
                <div className="relative bg-[#0B2231] px-4 pt-3 pb-3.5 text-white sm:pt-3.5">
                  {/* alça para arrastar e fechar (celular) */}
                  <div aria-hidden="true" className="mx-auto mb-2.5 h-1 w-10 rounded-full bg-white/25 sm:hidden" />
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white p-1">
                        <img
                          src={MEDIA_ASSETS.logoCluis}
                          alt=""
                          className="h-full w-full object-contain"
                        />
                      </span>
                      <div className="min-w-0">
                        <h2 className="truncate font-display text-[15.5px] font-semibold leading-tight tracking-tight">
                          Assistente Cluis
                        </h2>
                        <p className="mt-0.5 text-[11.5px] font-medium text-[#9FC3D8]">
                          Online · responde na hora
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-0.5">
                      <button
                        type="button"
                        onClick={handleReset}
                        title="Recomeçar conversa"
                        aria-label="Recomeçar conversa"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[#9FB8C8] transition-colors hover:bg-white/10 hover:text-white"
                      >
                        <RotateCcw className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setChatOpen(false)}
                        aria-label="Fechar assistente"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[#9FB8C8] transition-colors hover:bg-white/10 hover:text-white"
                      >
                        <X className="h-4.5 w-4.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Conversa */}
                <div
                  ref={threadRef}
                  data-testid="chat-thread"
                  className="flex-1 space-y-3 overflow-y-auto overscroll-contain bg-[#F3F8FC] px-4 pt-4 pb-4"
                >
                  {messages.map((msg) => {
                    const isUser = msg.role === 'user';
                    return (
                      <motion.div
                        key={msg.id}
                        initial={{ opacity: 0, y: 10, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        transition={{ duration: 0.28, ease: FLUID_EASE }}
                        className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                      >
                        <div
                          className={`max-w-[86%] px-4 py-2.5 text-[13.5px] leading-relaxed ${
                            isUser
                              ? 'whitespace-pre-wrap rounded-[20px] rounded-br-md bg-gradient-to-b from-[#1E4F6C] to-[#0D2534] text-white shadow-[0_8px_20px_-6px_rgba(11,34,49,0.45)]'
                              : 'rounded-[20px] rounded-bl-md border border-[#0D2534]/[0.06] bg-white text-[#1C2E3A] shadow-[0_4px_14px_-6px_rgba(11,34,49,0.16)]'
                          }`}
                        >
                          {isUser ? msg.text : renderFormattedReply(msg.text)}
                        </div>

                        {!isUser && msg.whatsapp && (
                          <a
                            href={directWhatsAppUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-2 inline-flex items-center gap-2 rounded-full bg-[#0D2534] px-3.5 py-2 text-xs font-semibold text-white shadow-[0_6px_16px_-4px_rgba(11,34,49,0.4)] transition-colors hover:bg-[#285E7B]"
                          >
                            <WhatsAppBubbleSvg className="h-3.5 w-3.5 shrink-0 text-[#A8D1E7]" />
                            Chamar no WhatsApp
                          </a>
                        )}
                      </motion.div>
                    );
                  })}

                  {sending && (
                    <motion.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="inline-flex items-center gap-1 rounded-[20px] rounded-bl-md border border-[#0D2534]/[0.06] bg-white px-4 py-3.5 shadow-[0_4px_14px_-6px_rgba(11,34,49,0.16)]"
                      aria-label="Digitando"
                    >
                      {[0, 1, 2].map((i) => (
                        <motion.span
                          key={i}
                          className="h-1.5 w-1.5 rounded-full bg-[#285E7B]"
                          animate={{ y: [0, -4, 0], opacity: [0.4, 1, 0.4] }}
                          transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.15 }}
                        />
                      ))}
                    </motion.div>
                  )}

                  {errorMsg && (
                    <div
                      role="alert"
                      className="rounded-2xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-950"
                    >
                      {errorMsg}
                    </div>
                  )}

                  {messages.length === 1 && !sending && (
                    <div className="pt-2">
                      <p className="mb-2.5 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#285E7B]">
                        Perguntas rápidas
                      </p>
                      <div className="grid grid-cols-2 gap-2">
                        {QUICK_PROMPTS.map((item, idx) => {
                          const Icon = item.icon;
                          return (
                            <motion.button
                              key={item.text}
                              type="button"
                              initial={{ opacity: 0, y: 8 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ delay: 0.08 + idx * 0.05, duration: 0.3, ease: FLUID_EASE }}
                              whileHover={{ y: -2 }}
                              whileTap={{ scale: 0.97 }}
                              onClick={() => void sendMessage(item.text)}
                              className="group flex flex-col items-start gap-2 rounded-2xl border border-[#0D2534]/[0.08] bg-white p-3 text-left text-[12px] font-semibold leading-snug text-[#0D2534] shadow-[0_2px_8px_-4px_rgba(11,34,49,0.15)] transition-colors hover:border-[#285E7B]/40"
                            >
                              <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-[#EAF3F8] text-[#285E7B] transition-colors group-hover:bg-[#0D2534] group-hover:text-white">
                                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                              </span>
                              {item.text}
                            </motion.button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                {/* Campo de mensagem */}
                <form
                  onSubmit={handleSubmit}
                  className="border-t border-[#0D2534]/[0.07] bg-white px-3.5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
                >
                  <div className="flex items-center gap-2 rounded-full border border-[#C6D5E0] bg-[#F4F8FB] p-1 pl-4 transition-colors focus-within:border-[#285E7B] focus-within:bg-white">
                    <input
                      ref={inputRef}
                      type="text"
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      placeholder="Escreva sua dúvida..."
                      aria-label="Mensagem para o assistente Cluis"
                      disabled={sending}
                      className="min-h-[38px] min-w-0 flex-1 bg-transparent text-sm text-[#0D2534] placeholder:text-[#6B7E8A] focus:outline-none disabled:opacity-60"
                    />
                    <motion.button
                      type="submit"
                      whileHover={{ scale: 1.06 }}
                      whileTap={{ scale: 0.92 }}
                      transition={TACTILE_SPRING}
                      disabled={sending || !input.trim()}
                      aria-label="Enviar mensagem"
                      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-b from-[#1E4F6C] to-[#0D2534] text-white shadow-[0_6px_14px_-4px_rgba(11,34,49,0.5)] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Send className="h-4 w-4" aria-hidden="true" />
                    </motion.button>
                  </div>
                  <p className="mt-2 text-center text-[10.5px] text-[#6B7E8A]">
                    Respostas automáticas. Preço e prazo, pelo orçamento ou WhatsApp.
                  </p>
                </form>
              </motion.section>
            )}
          </AnimatePresence>

          {/* Barra flutuante: assistente + WhatsApp */}
          <motion.div
            role="group"
            aria-label="Atalhos de contato Cluis"
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            whileHover={{ y: -2 }}
            transition={{ duration: 0.4, ease: FLUID_EASE, delay: 0.6 }}
            className={`${chatOpen && isPhone ? 'hidden' : 'flex'} max-w-[calc(100vw-1.5rem)] items-center gap-1.5 rounded-full border border-white/22 bg-[#071722]/95 p-1.5 shadow-[0_18px_44px_rgba(7,23,34,0.48),inset_0_1px_0_rgba(255,255,255,0.12)] backdrop-blur-xl`}
          >
            <span className="relative inline-flex">
              {!hasOpened && !chatOpen && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 animate-ping rounded-full bg-[#63A8CC]/40 [animation-duration:2.2s]"
                />
              )}
              <MagneticDockControl
                icon={
                  chatOpen ? (
                    <X className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />
                  ) : (
                    <MessageCircleQuestion
                      className="h-4.5 w-4.5 shrink-0 text-[#A8D1E7]"
                      aria-hidden="true"
                    />
                  )
                }
                label="Tirar dúvidas"
                active={chatOpen}
                controlsId="cluis-commercial-chat"
                ariaLabel={chatOpen ? 'Fechar assistente Cluis' : 'Abrir assistente Cluis'}
                variant="secondary"
                onClick={() => setChatOpen((prev) => !prev)}
              />
            </span>

            <span aria-hidden="true" className="h-5 w-px bg-white/16" />

            <MagneticDockControl
              icon={<WhatsAppBubbleSvg className="h-4.5 w-4.5 shrink-0" />}
              label="WhatsApp"
              ariaLabel={`Abrir WhatsApp comercial ${PRIMARY_CONTACT.phoneDisplay}`}
              variant="whatsapp"
              href={directWhatsAppUrl}
            />
          </motion.div>
        </div>
      </div>
    </div>
  );
}
