import { useEffect, useState } from 'react';
import { motion, useScroll, useSpring } from 'framer-motion';
import { Menu, X } from 'lucide-react';
import { MEDIA_ASSETS } from '../data/cluisData';
import { QuoteDocSvg } from './CluisIcons';
import {
  EditorialNavDrawer,
  type EditorialNavItem,
} from './EditorialNavDrawer';
import { TACTILE_SPRING } from './MotionPrimitives';

const NAV_LINKS: EditorialNavItem[] = [
  { index: '01', id: 'produtos', href: '#produtos', label: 'Produtos' },
  {
    index: '02',
    id: 'representacoes',
    href: '#representacoes',
    label: 'Fábricas e Catálogos',
  },
  { index: '03', id: 'atuacao', href: '#atuacao', label: 'Onde Atendemos' },
  { index: '04', id: 'quem-somos', href: '#quem-somos', label: 'Quem Somos' },
  { index: '05', id: 'faq', href: '#faq', label: 'Dúvidas' },
];

export function TopBar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState<string>('');

  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 260,
    damping: 32,
    restDelta: 0.001,
  });

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 20);
      if (y < 240) {
        setActiveSection('');
      }
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const observedIds = [...NAV_LINKS.map((l) => l.id), 'cotacao'];
    const elements = observedIds
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el));

    if (elements.length === 0 || typeof IntersectionObserver === 'undefined') {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);

        if (visible.length > 0) {
          const topId = visible[0].target.id;
          setActiveSection(topId === 'cotacao' ? '' : topId);
        }
      },
      {
        rootMargin: '-22% 0px -58% 0px',
        threshold: [0.05, 0.25, 0.5],
      },
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <header
        data-testid="site-topbar"
        className={`sticky top-0 z-40 w-full border-b backdrop-blur-xl transition-[background-color,box-shadow,border-color] duration-200 ${
          scrolled
            ? 'border-[#0D2534]/12 bg-white/92 shadow-[0_14px_34px_-12px_rgba(7,23,34,0.16)]'
            : 'border-[#0D2534]/[0.09] bg-[#F3F8FC]/94 shadow-[0_1px_0_rgba(7,23,34,0.03)]'
        }`}
      >
        <div className="mx-auto flex h-[56px] max-w-[1376px] items-center justify-between gap-4 px-4 sm:h-[72px] sm:gap-6 sm:px-6 lg:grid lg:h-[76px] lg:grid-cols-[minmax(140px,1fr)_auto_minmax(160px,1fr)] lg:items-center lg:gap-6 lg:px-8 xl:gap-8">
          {/* Zone 1: Official Transparent Cluis Brand Mark */}
          <a
            href="#inicio"
            aria-label="Cluis Representações — Voltar ao início"
            className="group inline-flex shrink-0 items-center justify-self-start py-1 transition-transform duration-150 hover:opacity-90 active:scale-[0.98] focus-visible:rounded"
          >
            <img
              src={MEDIA_ASSETS.logoCluis}
              alt="Cluis Representações Comerciais"
              className="h-9 w-auto object-contain drop-shadow-[0_1px_1px_rgba(11,34,49,0.06)] sm:h-11 lg:h-[52px]"
            />
          </a>

          {/* Zone 2: Mathematically Centered 5-Link Editorial Navigation */}
          <nav
            aria-label="Navegação principal"
            className="hidden items-center justify-self-center lg:flex lg:gap-6 xl:gap-8"
          >
            {NAV_LINKS.map((link) => {
              const isActive = activeSection === link.id;
              return (
                <a
                  key={link.href}
                  href={link.href}
                  aria-current={isActive ? 'page' : undefined}
                  className={`group relative py-2.5 text-[13.5px] tracking-[-0.01em] whitespace-nowrap shrink-0 transition-colors duration-150 xl:text-[14px] ${
                    isActive
                      ? 'font-semibold text-[#0B2231]'
                      : 'font-medium text-[#324A59] hover:text-[#0B2231]'
                  }`}
                >
                  <span>{link.label}</span>

                  {isActive ? (
                    <motion.span
                      layoutId="topbar-active-underline"
                      transition={TACTILE_SPRING}
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0.5 h-[2px] rounded-full bg-gradient-to-r from-[#16394E] to-[#285E7B]"
                    />
                  ) : (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0.5 h-[2px] origin-left scale-x-0 rounded-full bg-[#285E7B]/70 transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-x-100"
                    />
                  )}
                </a>
              );
            })}
          </nav>

          {/* Zone 3: Signature Rounded-Full Primary Action + Editorial Drawer Trigger */}
          <div className="flex shrink-0 items-center justify-self-end gap-2 sm:gap-2.5">
            <a
              href="#cotacao"
              className="group inline-flex min-h-[42px] items-center gap-2 rounded-full bg-gradient-to-b from-[#173E56] to-[#0D2534] px-4 py-2 text-xs font-semibold tracking-[0.005em] text-white whitespace-nowrap shrink-0 ring-1 ring-inset ring-white/12 shadow-[0_8px_20px_-6px_rgba(11,34,49,0.44)] transition-all duration-150 hover:-translate-y-[1px] hover:from-[#1E4F6C] hover:to-[#133347] hover:shadow-[0_12px_24px_-6px_rgba(11,34,49,0.5)] active:translate-y-0 active:scale-[0.98] sm:px-5 sm:text-[13.5px]"
            >
              <QuoteDocSvg className="h-4 w-4 shrink-0 text-[#A8D1E7] transition-transform duration-150 group-hover:-translate-y-0.5" />
              <span className="hidden sm:inline">Pedir orçamento</span>
              <span className="sm:hidden">Orçamento</span>
            </a>

            <motion.button
              type="button"
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.93 }}
              transition={TACTILE_SPRING}
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-controls="editorial-fullscreen-nav"
              aria-label={
                mobileMenuOpen
                  ? 'Fechar menu de navegação'
                  : 'Abrir menu de navegação'
              }
              data-testid="mobile-menu-trigger"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#0D2534]/15 bg-white/85 text-[#0D2534] shadow-[0_4px_12px_rgba(11,34,49,0.06)] transition-colors duration-150 hover:border-[#285E7B] hover:bg-white lg:hidden"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </motion.button>
          </div>
        </div>

        {/* Architectural Scroll Progress Hairline (GPU scaleX only) */}
        <motion.div
          aria-hidden="true"
          style={{ scaleX: smoothProgress }}
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] origin-left bg-gradient-to-r from-[#0B2231] via-[#285E7B] to-[#63A8CC]"
        />
      </header>

      <EditorialNavDrawer
        open={mobileMenuOpen}
        links={NAV_LINKS}
        activeSection={activeSection}
        onClose={() => setMobileMenuOpen(false)}
      />
    </>
  );
}
