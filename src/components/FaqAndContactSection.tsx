import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  COMPANY_CONTACT,
  FAQS,
  PRIMARY_CONTACT,
} from '../data/cluisData';
import { buildWhatsAppUrl } from '../utils/quoteLogic';
import {
  ClockHoursSvg,
  InstagramMarkSvg,
  MailEnvelopeSvg,
  MapPinRouteSvg,
  PlusToggleSvg,
  TopReturnSvg,
  WhatsAppBubbleSvg,
} from './CluisIcons';
import { BlurReveal, SectionReveal, SpotlightSurface } from './FluidMotion';
import {
  FLUID_EASE,
  FLUID_SPRING,
  TACTILE_SPRING,
} from './MotionPrimitives';

const FOOTER_NAV_LINKS = [
  { href: '#produtos', label: 'Produtos' },
  { href: '#representacoes', label: 'Fábricas e Catálogos' },
  { href: '#atuacao', label: 'Área de atuação' },
  { href: '#cotacao', label: 'Orçamento' },
  { href: '#quem-somos', label: 'Quem somos' },
  { href: '#faq', label: 'Dúvidas frequentes' },
];

export function FaqAndContactSection() {
  const [openFaqId, setOpenFaqId] = useState<string>(FAQS[0].id);

  const primaryWhatsAppUrl = buildWhatsAppUrl(
    PRIMARY_CONTACT.phoneRaw,
    'Olá! Gostaria de conversar sobre pedidos e representação com a Cluis Representações.',
  );

  return (
    <>
      {/* Band 1: Centered Editorial FAQ — Centered Title + Single-Column Smooth Accordion */}
      <section id="faq" className="band-mist py-14 sm:py-18 lg:py-22">
        <SectionReveal className="mx-auto max-w-[1280px] px-4 sm:px-8 lg:px-10">
          <div className="mx-auto max-w-[660px] text-center">
            <BlurReveal>
              <p className="font-mono text-xs font-semibold tracking-[0.08em] uppercase text-[#285E7B]">
                Dúvidas frequentes
              </p>
              <h2 className="mt-2 font-display text-2xl font-bold tracking-[-0.03em] text-[#0D2534] sm:text-3xl lg:text-[36px]">
                Como funciona comprar com a Cluis.
              </h2>
              <div
                aria-hidden="true"
                className="mx-auto mt-4 h-[2px] w-12 rounded-full bg-gradient-to-r from-[#16394E] to-[#285E7B]"
              />
            </BlurReveal>
          </div>

          <div
            data-testid="faq-centered-list"
            className="mx-auto mt-8 max-w-[820px] space-y-3.5 sm:mt-10"
          >
            {FAQS.map((faq, index) => {
              const isOpen = openFaqId === faq.id;
              const numLabel = String(index + 1).padStart(2, '0');
              return (
                <motion.div
                  key={faq.id}
                  whileHover={{ y: -2 }}
                  transition={{ duration: 0.24, ease: FLUID_EASE }}
                  className={`cluis-block overflow-hidden rounded-2xl transition-shadow duration-200 ${
                    isOpen
                      ? 'border-[#285E7B]/42 shadow-[0_20px_42px_-10px_rgba(11,34,49,0.16)]'
                      : 'hover:border-[#285E7B]/35 hover:shadow-[0_16px_34px_-10px_rgba(11,34,49,0.13)]'
                  }`}
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={`faq-panel-${faq.id}`}
                    onClick={() => setOpenFaqId(isOpen ? '' : faq.id)}
                    className="group flex min-h-[66px] w-full items-center justify-between gap-4 px-5 py-4 text-left sm:px-7 sm:py-5"
                  >
                    <span className="flex items-baseline gap-3.5 sm:gap-4">
                      <span
                        className={`font-mono text-xs font-semibold tabular-nums transition-colors ${
                          isOpen ? 'text-[#285E7B]' : 'text-[#6A8394]'
                        }`}
                      >
                        {numLabel}
                      </span>
                      <span
                        className={`font-display text-[15px] font-bold leading-snug transition-colors sm:text-[16.5px] ${
                          isOpen
                            ? 'text-[#0D2534]'
                            : 'text-[#1C2E3A] group-hover:text-[#285E7B]'
                        }`}
                      >
                        {faq.question}
                      </span>
                    </span>

                    <motion.span
                      animate={{
                        rotate: isOpen ? 45 : 0,
                        backgroundColor: isOpen ? '#0D2534' : '#EAF3F8',
                        color: isOpen ? '#FFFFFF' : '#16394E',
                      }}
                      transition={FLUID_SPRING}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
                      aria-hidden="true"
                    >
                      <PlusToggleSvg className="h-4 w-4" />
                    </motion.span>
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        id={`faq-panel-${faq.id}`}
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.24, ease: FLUID_EASE }}
                        className="overflow-hidden"
                      >
                        <motion.p
                          initial={{ opacity: 0, y: -4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -4 }}
                          transition={{ duration: 0.2, ease: FLUID_EASE }}
                          className="border-t border-[#EDF3F7] px-5 pt-3.5 pb-5 text-sm leading-relaxed text-[#425663] sm:pr-14 sm:pl-[62px] sm:pb-6 sm:text-[15px]"
                        >
                          {faq.answer}
                        </motion.p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              );
            })}
          </div>
        </SectionReveal>
      </section>

      {/* Band 2: Compact & Uniform Commercial Contact — 3 Equal Cards with Standardized Dark SVG Medallions */}
      <section id="contato" className="band-slate py-14 sm:py-16 lg:py-18">
        <SectionReveal className="mx-auto max-w-[1280px] px-4 sm:px-8 lg:px-10">
          <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
            <BlurReveal className="min-w-0">
              <p className="font-mono text-xs font-semibold tracking-[0.08em] uppercase text-[#285E7B]">
                Atendimento comercial
              </p>
              <h2 className="mt-1.5 font-display text-2xl font-bold tracking-[-0.03em] text-[#0D2534] sm:text-3xl lg:text-[34px]">
                Fale direto com a Cluis Representações.
              </h2>
            </BlurReveal>

            <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4A6170]">
              <ClockHoursSvg className="h-3.5 w-3.5 shrink-0 text-[#285E7B]" />
              <span>{COMPANY_CONTACT.serviceHours}</span>
            </p>
          </div>

          {/* Dynamic Flex-Wrap Contact Cards on Mobile -> 3 Equal Side-by-Side Cards on md+ */}
          <div
            data-testid="contact-cards-grid"
            className="mt-6 flex flex-wrap gap-4 md:grid md:grid-cols-3 lg:gap-5"
          >
            {/* Card 1: WhatsApp Comercial */}
            <motion.article
              whileHover={{ scale: 1.015, y: -3 }}
              transition={{ duration: 0.24, ease: FLUID_EASE }}
              className="flex min-w-0 flex-[1_1_250px] md:flex-none"
            >
              <SpotlightSurface
                tone="light"
                className="cluis-block cluis-block-interactive flex w-full min-w-0 flex-col justify-between gap-4 rounded-2xl p-5 sm:p-6"
              >
                <div className="relative z-10 flex items-center gap-3.5">
                  <span
                    aria-hidden="true"
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0D2534] text-[#A8D1E7] shadow-[0_8px_18px_rgba(13,37,52,0.22)]"
                  >
                    <WhatsAppBubbleSvg className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="font-display text-base font-bold text-[#0D2534]">
                      WhatsApp Comercial
                    </h3>
                    <p className="mt-0.5 font-mono text-sm font-semibold text-[#285E7B] tabular-nums">
                      {PRIMARY_CONTACT.phoneDisplay}
                    </p>
                  </div>
                </div>

                <div className="relative z-10 flex items-center justify-between gap-2.5 border-t border-[#EAF1F6] pt-3.5">
                  <motion.a
                    href={primaryWhatsAppUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    whileTap={{ scale: 0.97 }}
                    transition={TACTILE_SPRING}
                    className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-full bg-[#0D2534] px-4 py-2 text-xs font-bold text-white whitespace-nowrap shadow-[0_8px_18px_rgba(13,37,52,0.18)] transition-colors hover:bg-[#285E7B]"
                  >
                    <WhatsAppBubbleSvg className="h-3.5 w-3.5 shrink-0 text-[#A8D1E7]" />
                    <span>Conversar no WhatsApp</span>
                  </motion.a>
                </div>
              </SpotlightSurface>
            </motion.article>

            {/* Card 2: E-mail Comercial (Standardized Dark Navy SVG Medallion) */}
            <motion.article
              whileHover={{ scale: 1.015, y: -3 }}
              transition={{ duration: 0.24, ease: FLUID_EASE }}
              className="flex min-w-0 flex-[1_1_250px] md:flex-none"
            >
              <SpotlightSurface
                tone="light"
                className="cluis-block cluis-block-interactive flex w-full min-w-0 flex-col justify-between gap-4 rounded-2xl p-5 sm:p-6"
              >
                <div className="relative z-10 flex items-center gap-3.5">
                  <span
                    aria-hidden="true"
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0D2534] text-[#A8D1E7] shadow-[0_8px_18px_rgba(13,37,52,0.22)]"
                  >
                    <MailEnvelopeSvg className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-display text-base font-bold text-[#0D2534]">
                      E-mail comercial
                    </h3>
                    <p className="mt-0.5 break-words [overflow-wrap:anywhere] text-xs font-medium text-[#425663]">
                      {COMPANY_CONTACT.email}
                    </p>
                  </div>
                </div>

                <div className="relative z-10 flex items-center justify-between gap-2.5 border-t border-[#EAF1F6] pt-3.5">
                  <motion.a
                    href={`mailto:${COMPANY_CONTACT.email}`}
                    whileTap={{ scale: 0.97 }}
                    transition={TACTILE_SPRING}
                    className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-full border border-[#C6D5E0] bg-[#F4F8FB] px-4 py-2 text-xs font-bold text-[#0D2534] whitespace-nowrap transition-colors hover:border-[#0D2534] hover:bg-[#0D2534] hover:text-white"
                  >
                    <MailEnvelopeSvg className="h-3.5 w-3.5 shrink-0" />
                    <span>Enviar e-mail</span>
                  </motion.a>
                </div>
              </SpotlightSurface>
            </motion.article>

            {/* Card 3: Instagram (Standardized Dark Navy SVG Medallion) */}
            <motion.article
              whileHover={{ scale: 1.015, y: -3 }}
              transition={{ duration: 0.24, ease: FLUID_EASE }}
              className="flex min-w-0 flex-[1_1_250px] md:flex-none"
            >
              <SpotlightSurface
                tone="light"
                className="cluis-block cluis-block-interactive flex w-full min-w-0 flex-col justify-between gap-4 rounded-2xl p-5 sm:p-6"
              >
                <div className="relative z-10 flex items-center gap-3.5">
                  <span
                    aria-hidden="true"
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0D2534] text-[#A8D1E7] shadow-[0_8px_18px_rgba(13,37,52,0.22)]"
                  >
                    <InstagramMarkSvg className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="font-display text-base font-bold text-[#0D2534]">
                      Instagram
                    </h3>
                    <p className="mt-0.5 text-sm font-semibold text-[#285E7B]">
                      {COMPANY_CONTACT.instagramHandle}
                    </p>
                  </div>
                </div>

                <div className="relative z-10 flex items-center justify-between gap-2.5 border-t border-[#EAF1F6] pt-3.5">
                  <motion.a
                    href={COMPANY_CONTACT.instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    whileTap={{ scale: 0.97 }}
                    transition={TACTILE_SPRING}
                    className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-full border border-[#C6D5E0] bg-[#F4F8FB] px-4 py-2 text-xs font-bold text-[#0D2534] whitespace-nowrap transition-colors hover:border-[#0D2534] hover:bg-[#0D2534] hover:text-white"
                  >
                    <InstagramMarkSvg className="h-3.5 w-3.5 shrink-0" />
                    <span>Acompanhar perfil</span>
                  </motion.a>
                </div>
              </SpotlightSurface>
            </motion.article>
          </div>
        </SectionReveal>
      </section>

      {/* Compact, Structured Obsidian Footer — Generous Bottom Clearance for Floating Dock */}
      <footer className="band-obsidian pt-12 pb-28 text-white sm:pt-14 sm:pb-24">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-10">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-12 md:items-start md:gap-x-8">
            {/* Column 1: Essential Commercial Information */}
            <div className="min-w-0 md:col-span-5">
              <h3 className="font-display text-lg font-bold tracking-tight text-white">
                Cluis Representações
              </h3>
              <p className="mt-2.5 max-w-md text-sm leading-relaxed text-[#BED4E1]">
                Representação comercial oficial da Roma Pincéis, Soprano e Carbografite
                para empresas com CNPJ ativo. Base em Praia Grande, com visitas na
                Baixada Santista e no Vale do Ribeira.
              </p>

              <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-[#9EC1D5]">
                <p className="flex min-w-0 items-center gap-2">
                  <MapPinRouteSvg className="h-3.5 w-3.5 shrink-0 text-[#8FC5E3]" />
                  <span>Visitas na Baixada Santista e no Vale do Ribeira. Orçamentos para todo o Brasil</span>
                </p>
                <p className="flex min-w-0 items-center gap-2">
                  <ClockHoursSvg className="h-3.5 w-3.5 shrink-0 text-[#8FC5E3]" />
                  <span>Atendimento comercial: {COMPANY_CONTACT.serviceHours}</span>
                </p>
              </div>
            </div>

            {/* Column 2: Clean Typographic Navigation — Dynamic Flex-Wrap on Mobile */}
            <div className="min-w-0 border-t border-white/10 pt-6 md:col-span-3 md:border-t-0 md:pt-0">
              <h3 className="font-display text-sm font-semibold tracking-tight text-white">
                Navegação
              </h3>
              <ul className="mt-2.5 flex flex-wrap gap-x-5 gap-y-0 text-sm text-[#C9DCE7] md:flex-col">
                {FOOTER_NAV_LINKS.map((link) => (
                  <li key={link.href}>
                    <a
                      href={link.href}
                      className="inline-flex min-h-[40px] items-center transition-colors duration-150 hover:text-white"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            {/* Column 3: Direct Channels — Dynamic Flex-Wrap + Safe Email Wrapping (Zero Overflow) */}
            <div className="min-w-0 border-t border-white/10 pt-6 md:col-span-4 md:border-t-0 md:pt-0">
              <h3 className="font-display text-sm font-semibold tracking-tight text-white">
                Canais diretos
              </h3>
              <ul
                data-testid="footer-direct-channels"
                className="mt-3.5 flex flex-wrap gap-x-5 gap-y-3 text-sm text-[#C9DCE7] md:flex-col md:gap-y-3"
              >
                <li className="min-w-0 max-w-full">
                  <a
                    href={primaryWhatsAppUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Conversar pelo WhatsApp ${PRIMARY_CONTACT.phoneDisplay}`}
                    className="group inline-flex max-w-full min-w-0 items-center gap-2.5 transition-colors hover:text-white"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/[0.08] text-[#A8D1E7] ring-1 ring-white/10 transition-colors group-hover:bg-[#285E7B] group-hover:text-white">
                      <WhatsAppBubbleSvg className="h-4 w-4" />
                    </span>
                    <span className="font-mono text-sm font-semibold text-white tabular-nums">
                      {PRIMARY_CONTACT.phoneDisplay}
                    </span>
                  </a>
                </li>
                <li className="min-w-0 max-w-full">
                  <a
                    href={COMPANY_CONTACT.instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group inline-flex max-w-full min-w-0 items-center gap-2.5 transition-colors hover:text-white"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/[0.08] text-[#A8D1E7] ring-1 ring-white/10 transition-colors group-hover:bg-[#285E7B] group-hover:text-white">
                      <InstagramMarkSvg className="h-4 w-4" />
                    </span>
                    <span className="truncate text-sm text-[#D7E8F2] group-hover:text-white">
                      {COMPANY_CONTACT.instagramHandle}
                    </span>
                  </a>
                </li>
                <li className="min-w-0 max-w-full flex-[1_1_100%] md:flex-none">
                  <a
                    href={`mailto:${COMPANY_CONTACT.email}`}
                    className="group flex max-w-full min-w-0 items-center gap-2.5 transition-colors hover:text-white"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/[0.08] text-[#A8D1E7] ring-1 ring-white/10 transition-colors group-hover:bg-[#285E7B] group-hover:text-white">
                      <MailEnvelopeSvg className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 break-words [overflow-wrap:anywhere] text-sm text-[#D7E8F2] group-hover:text-white">
                      {COMPANY_CONTACT.email}
                    </span>
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-9 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-white/12 pt-5 text-xs text-[#9EB9C8]">
            <p className="min-w-0">
              © 2026 Cluis Representações · Representação oficial Roma Pincéis, Soprano e
              Carbografite.
            </p>
            <a
              href="#inicio"
              className="group inline-flex shrink-0 items-center gap-2 font-semibold text-[#C9DCE7] transition-colors hover:text-white"
            >
              <span>Voltar ao topo</span>
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/[0.08] text-[#A8D1E7] ring-1 ring-white/10 transition-all group-hover:-translate-y-0.5 group-hover:bg-[#285E7B] group-hover:text-white">
                <TopReturnSvg className="h-3.5 w-3.5" />
              </span>
            </a>
          </div>
        </div>
      </footer>
    </>
  );
}
