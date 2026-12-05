import { useEffect, useRef, useState } from 'react';
import { motion, useMotionValue, useScroll, useSpring } from 'framer-motion';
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

  // Destaque do menu ligado à rolagem: entre uma seção e a próxima, a pílula
  // desliza de um item para o outro na mesma proporção em que a página anda.
  const navRef = useRef<HTMLElement | null>(null);
  const linkRefs = useRef<Record<string, HTMLAnchorElement | null>>({});
  const pillX = useMotionValue(0);
  const pillW = useMotionValue(0);
  const pillOpacity = useMotionValue(0);
  const PILL_SPRING = { stiffness: 420, damping: 42, mass: 0.6 };
  const smoothX = useSpring(pillX, PILL_SPRING);
  const smoothW = useSpring(pillW, PILL_SPRING);
  const smoothOpacity = useSpring(pillOpacity, { stiffness: 300, damping: 40 });

  useEffect(() => {
    let frame = 0;
    const ids = NAV_LINKS.map((l) => l.id);

    // Posições medidas só quando o layout muda (não a cada quadro da rolagem):
    // ler o layout durante o scroll força o navegador a recalcular a página.
    let tops: number[] = [];
    let links: { left: number; width: number }[] = [];
    let viewH = window.innerHeight;
    let pageH = document.documentElement.scrollHeight;
    const measure = () => {
      const y = window.scrollY;
      tops = ids.map((id) => {
        const el = document.getElementById(id);
        return el ? el.getBoundingClientRect().top + y : Number.POSITIVE_INFINITY;
      });
      links = ids.map((id) => {
        const el = linkRefs.current[id];
        return { left: el?.offsetLeft ?? 0, width: el?.offsetWidth ?? 0 };
      });
      viewH = window.innerHeight;
      pageH = document.documentElement.scrollHeight;
    };

    const update = () => {
      frame = 0;
      const y = window.scrollY;
      setScrolled(y > 20);

      const line = y + viewH * 0.38;
      const atBottom = y + viewH >= pageH - 4;

      let progress = 0;
      let visible = 1;
      if (atBottom) {
        progress = ids.length - 1;
      } else if (line < tops[0]) {
        progress = 0;
        visible = Math.max(0, 1 - (tops[0] - line) / 260);
      } else {
        let i = 0;
        while (i < ids.length - 1 && tops[i + 1] <= line) i += 1;
        progress = i;
        if (i < ids.length - 1) {
          // a viagem até o próximo item acontece no trecho final da seção
          const span = tops[i + 1] - tops[i];
          const travel = Math.min(420, span * 0.6);
          const start = tops[i + 1] - travel;
          const f = Math.min(1, Math.max(0, (line - start) / travel));
          progress = i + f * f * (3 - 2 * f);
        }
      }

      const a = Math.floor(progress);
      const b = Math.min(ids.length - 1, a + 1);
      const f = progress - a;
      const la = links[a];
      const lb = links[b];
      if (la && lb && la.width > 0) {
        pillX.set(la.left + (lb.left - la.left) * f);
        pillW.set(la.width + (lb.width - la.width) * f);
      }
      pillOpacity.set(visible);
      setActiveSection(visible > 0.5 ? ids[Math.round(progress)] : '');
    };

    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    const onLayout = () => {
      measure();
      onScroll();
    };
    measure();
    update();
    // primeira posição sem animar a pílula vindo da esquerda
    smoothX.jump(pillX.get());
    smoothW.jump(pillW.get());
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onLayout);
    document.fonts?.ready.then(onLayout).catch(() => undefined);
    // seções que mudam de altura (imagens carregando, abas, catálogos abertos)
    const ro =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onLayout) : null;
    ro?.observe(document.body);
    return () => {
      ro?.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onLayout);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [pillX, pillW, pillOpacity, smoothX, smoothW]);

  return (
    <>
      <header
        data-testid="site-topbar"
        className={`sticky top-0 z-40 w-full border-b transition-[background-color,box-shadow,border-color] duration-200 ${
          scrolled
            ? 'border-[#0D2534]/12 bg-white shadow-[0_14px_34px_-12px_rgba(7,23,34,0.16)]'
            : 'border-[#0D2534]/[0.09] bg-[#F3F8FC] shadow-[0_1px_0_rgba(7,23,34,0.03)]'
        }`}
      >
        <div className="mx-auto flex h-[60px] max-w-[1376px] items-center justify-between gap-4 px-4 sm:h-[72px] sm:gap-6 sm:px-6 lg:grid lg:h-[80px] lg:grid-cols-[1fr_auto_1fr] lg:px-8">
          {/* Logo à esquerda, menu centralizado, botão de orçamento à direita */}
          <a
            href="#inicio"
            aria-label="Cluis Representações, voltar ao início"
            className="group -ml-1 inline-flex shrink-0 items-center justify-self-start self-center transition-opacity duration-150 hover:opacity-90 focus-visible:rounded"
          >
            <img
              src={MEDIA_ASSETS.logoCluis}
              alt="Cluis Representações Comerciais"
              width={100}
              height={60}
              className="h-11 w-auto object-contain sm:h-[52px] lg:h-[60px]"
            />
          </a>

          <nav
            ref={navRef}
            aria-label="Navegação principal"
            className="relative hidden items-center rounded-full border border-[#0D2534]/[0.08] bg-white/70 p-1 shadow-[0_1px_2px_rgba(7,23,34,0.04),inset_0_1px_0_rgba(255,255,255,0.8)] lg:flex lg:gap-0.5"
          >
            <motion.span
              aria-hidden="true"
              style={{ x: smoothX, width: smoothW, opacity: smoothOpacity }}
              className="pointer-events-none absolute top-1 bottom-1 left-0 rounded-full bg-gradient-to-b from-[#1E4F6C] to-[#0D2534] shadow-[0_4px_12px_-4px_rgba(11,34,49,0.5)]"
            />
            {NAV_LINKS.map((link) => {
              const isActive = activeSection === link.id;
              return (
                <a
                  key={link.href}
                  ref={(el) => {
                    linkRefs.current[link.id] = el;
                  }}
                  href={link.href}
                  aria-current={isActive ? 'page' : undefined}
                  className={`group relative rounded-full px-3.5 py-2 text-[13.5px] tracking-[-0.01em] whitespace-nowrap shrink-0 transition-colors duration-300 xl:px-4 xl:text-[14px] ${
                    isActive
                      ? 'font-semibold text-white'
                      : 'font-medium text-[#324A59] hover:text-[#0B2231]'
                  }`}
                >
                  <span className="relative z-10">{link.label}</span>
                </a>
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-2 justify-self-end sm:gap-2.5">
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
