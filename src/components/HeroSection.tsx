import { motion } from 'framer-motion';
import { MEDIA_ASSETS } from '../data/cluisData';
import { LayersGridSvg, QuoteDocSvg } from './CluisIcons';
import { BlurReveal, CountUpMetric, SectionReveal } from './FluidMotion';
import { TACTILE_SPRING } from './MotionPrimitives';

const HERO_STATS = [
  { target: 15, suffix: '+', label: 'Anos de estrada na região' },
  { target: 3, suffix: '', label: 'Fábricas oficiais' },
  { target: 32, suffix: '', label: 'Municípios atendidos' },
  { target: 100, suffix: '%', label: 'Faturamento direto no CNPJ' },
];

export function HeroSection() {
  return (
    <div className="relative bg-[#DCE7F0]">
      <section
        id="inicio"
        className="relative flex min-h-[540px] flex-col justify-center overflow-hidden bg-[#071722] text-white sm:min-h-[580px] lg:min-h-[600px] lg:max-h-[760px]"
      >
        {/* Crisp Static Full-Bleed Background Photography */}
        <div
          className="pointer-events-none absolute inset-0 overflow-hidden"
          aria-hidden="true"
        >
          <img
            src={MEDIA_ASSETS.heroDesktop}
            alt=""
            fetchPriority="high"
            className="hidden h-full w-full object-cover object-[76%_44%] md:block"
          />

          <img
            src={MEDIA_ASSETS.heroMobile}
            alt=""
            fetchPriority="high"
            className="h-full w-full object-cover object-center md:hidden"
          />

          {/* Editorial Directional Scrim — High Contrast Left, Open Photography Right on Tablet & Desktop */}
          <div
            className="absolute inset-0 hidden md:block"
            style={{
              background:
                'linear-gradient(90deg, rgba(7,23,34,0.94) 0%, rgba(7,23,34,0.82) 48%, rgba(7,23,34,0.34) 70%, rgba(7,23,34,0.08) 100%), linear-gradient(0deg, rgba(7,23,34,0.68) 0%, rgba(7,23,34,0.06) 36%)',
            }}
          />
          <div
            className="absolute inset-0 md:hidden"
            style={{
              background:
                'linear-gradient(180deg, rgba(7,23,34,0.86) 0%, rgba(7,23,34,0.74) 54%, rgba(7,23,34,0.95) 100%)',
            }}
          />
        </div>

        {/* Main Responsive Asymmetric Grid */}
        <div className="relative z-10 mx-auto w-full max-w-[1376px] px-4 pt-12 pb-24 sm:px-6 sm:pt-16 sm:pb-28 lg:px-8 lg:pt-20 lg:pb-32">
          <SectionReveal
            yOffset={18}
            className="grid grid-cols-1 items-center gap-6 md:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] md:gap-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-12"
          >
            {/* Primary Editorial Column */}
            <div data-testid="hero-asymmetric-grid" className="flex flex-col justify-center">
              <BlurReveal>
                <h1
                  className="max-w-[16ch] text-balance font-display font-bold tracking-[-0.036em] text-white"
                  style={{
                    fontSize: 'clamp(2rem, 4.1vw, 3.65rem)',
                    lineHeight: 1.05,
                  }}
                >
                  Parceria direta da fábrica{' '}
                  <span className="text-[#A8D1E7]">
                    para o balcão da sua loja.
                  </span>
                </h1>
              </BlurReveal>

              <BlurReveal delay={0.06}>
                <p className="mt-4 max-w-[48ch] text-[14.5px] leading-[1.68] text-[#DFECF4] sm:mt-5 sm:text-[16px] lg:text-[17px]">
                  Representação oficial da Roma Pincéis, Soprano e Carbografite —
                  com base presencial na Baixada Santista e no Vale do Ribeira e
                  atendimento comercial aberto para clientes de todas as cidades.
                </p>
              </BlurReveal>

              <BlurReveal
                delay={0.12}
                className="mt-7 flex flex-wrap items-center gap-2.5 sm:mt-8 sm:gap-3.5"
              >
                <motion.a
                  href="#cotacao"
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.97 }}
                  transition={TACTILE_SPRING}
                  className="inline-flex min-h-[46px] min-w-[148px] flex-[1_1_148px] items-center justify-center gap-2 rounded-full bg-white px-4 py-2.5 text-xs font-bold text-[#0D2534] whitespace-nowrap shadow-[0_12px_30px_rgba(0,0,0,0.28)] transition-colors duration-150 hover:bg-[#DCEBF4] sm:min-h-[48px] sm:flex-none sm:px-6 sm:text-sm"
                >
                  <QuoteDocSvg className="h-4 w-4 shrink-0 text-[#285E7B]" />
                  <span>Montar orçamento</span>
                </motion.a>

                <motion.a
                  href="#produtos"
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.97 }}
                  transition={TACTILE_SPRING}
                  className="inline-flex min-h-[46px] min-w-[122px] flex-[1_1_122px] items-center justify-center gap-2 rounded-full bg-white/[0.13] px-4 py-2.5 text-xs font-semibold text-white whitespace-nowrap transition-colors duration-150 hover:bg-white/22 sm:min-h-[48px] sm:flex-none sm:px-6 sm:text-sm"
                >
                  <LayersGridSvg className="h-4 w-4 shrink-0 text-[#A8D1E7]" />
                  <span>Ver linhas</span>
                </motion.a>
              </BlurReveal>
            </div>

            {/* Right Open Visual Breathing Stage for Photography on Tablet & Desktop */}
            <div className="hidden md:block" aria-hidden="true" />
          </SectionReveal>
        </div>
      </section>

      {/* Overlapping Floating Metrics Strip Straddling the Hero-to-Products Boundary */}
      <div className="relative z-20 mx-auto -mt-12 w-full max-w-[1160px] px-4 sm:-mt-14 sm:px-6 lg:-mt-16 lg:px-8">
        <SectionReveal yOffset={16} delay={0.08}>
          <div
            data-testid="hero-floating-stats-bar"
            className="rounded-2xl border border-[#C6D7E3] bg-white/96 px-4 py-4 shadow-[0_24px_54px_-14px_rgba(7,23,34,0.24),0_4px_14px_rgba(11,34,49,0.06)] backdrop-blur-md sm:rounded-3xl sm:px-6 sm:py-5 lg:px-8 lg:py-6"
          >
            <dl className="grid grid-cols-2 gap-x-4 gap-y-4 text-center sm:grid-cols-4 sm:gap-0 sm:divide-x sm:divide-[#DCE7F0]">
              {HERO_STATS.map((stat) => (
                <div
                  key={stat.label}
                  className="flex flex-col items-center justify-center px-1 sm:px-4"
                >
                  <dt className="font-display text-2xl font-bold leading-none tracking-tight text-[#0B2231] tabular-nums sm:text-[28px] lg:text-[32px]">
                    <CountUpMetric target={stat.target} suffix={stat.suffix} />
                  </dt>
                  <dd className="mt-1.5 max-w-[18ch] text-[11.5px] font-medium leading-snug text-[#465F6E] sm:text-xs">
                    {stat.label}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </SectionReveal>
      </div>
    </div>
  );
}
