import { useRef } from 'react';
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from 'framer-motion';
import { LayersGridSvg, QuoteDocSvg } from './CluisIcons';
import { BlurReveal, CountUpMetric, SectionReveal } from './FluidMotion';
import { TACTILE_SPRING } from './MotionPrimitives';
import { HeroShowcase } from './HeroShowcase';
import { HeroBackdrop } from './HeroBackdrop';
import { usePauseOffscreen } from '../hooks/usePauseOffscreen';

const HERO_STATS = [
  { target: 15, suffix: '+', label: 'Anos de estrada na região' },
  { target: 4, suffix: '', label: 'Fábricas representadas' },
  { target: 32, suffix: '', label: 'Municípios atendidos' },
  { target: 100, suffix: '%', label: 'Notas emitidas pela fábrica' },
];

export function HeroSection() {
  const reduceMotion = useReducedMotion() ?? false;
  const sectionRef = useRef<HTMLElement | null>(null);
  usePauseOffscreen(sectionRef);

  // Posição do mouse suavizada (só em mouse, não em toque)
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const mouseX = useSpring(pointerX, { stiffness: 55, damping: 16, mass: 0.7 });
  const mouseY = useSpring(pointerY, { stiffness: 55, damping: 16, mass: 0.7 });

  // Luz do fundo que segue o mouse (0 a 1), começa atrás da vitrine
  const lightTargetX = useMotionValue(0.72);
  const lightTargetY = useMotionValue(0.45);
  const lightX = useSpring(lightTargetX, { stiffness: 40, damping: 18 });
  const lightY = useSpring(lightTargetY, { stiffness: 40, damping: 18 });

  const handlePointerMove = (event: React.PointerEvent<HTMLElement>) => {
    if (reduceMotion || event.pointerType !== 'mouse') return;
    const rect = event.currentTarget.getBoundingClientRect();
    const nx = (event.clientX - rect.left) / rect.width;
    const ny = (event.clientY - rect.top) / rect.height;
    pointerX.set((nx - 0.5) * -20);
    pointerY.set((ny - 0.5) * -14);
    lightTargetX.set(nx);
    lightTargetY.set(ny);
  };

  const handlePointerLeave = () => {
    pointerX.set(0);
    pointerY.set(0);
    lightTargetX.set(0.72);
    lightTargetY.set(0.45);
  };

  return (
    <section
      ref={sectionRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      id="inicio"
      className="relative overflow-hidden bg-[#071722] text-white"
    >
      <HeroBackdrop lightX={lightX} lightY={lightY} reduceMotion={reduceMotion} />

      {/*
        Celular: texto → vitrine → números.
        Tablet e computador: texto e números à esquerda, vitrine à direita.
      */}
      <div className="relative z-10 mx-auto grid w-full max-w-[1376px] grid-cols-1 items-center gap-x-8 px-4 pt-9 pb-12 sm:px-6 sm:pt-12 md:min-h-[600px] md:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] md:grid-rows-[auto_auto] md:py-14 lg:min-h-[640px] lg:gap-x-14 lg:px-8 lg:py-16 xl:min-h-[680px]">
        <SectionReveal yOffset={18} className="md:col-start-1 md:row-start-1 md:self-end">
          <BlurReveal>
            <h1
              className="max-w-[16ch] text-balance font-display font-bold tracking-[-0.036em] text-white"
              style={{
                fontSize: 'clamp(2rem, 4.1vw, 3.65rem)',
                lineHeight: 1.05,
              }}
            >
              Parceria direta da fábrica{' '}
              <span className="text-[#A8D1E7]">para o balcão da sua loja.</span>
            </h1>
          </BlurReveal>

          <BlurReveal delay={0.06}>
            <p className="mt-4 max-w-[48ch] text-[14.5px] leading-[1.68] text-[#DFECF4] sm:mt-5 sm:text-[16px] lg:text-[17px]">
              Roma Pincéis, Soprano, Carbografite e Pabovi para lojas com CNPJ
              ativo. Visitamos o balcão na Baixada Santista e no Vale do Ribeira;
              nas outras cidades, o atendimento é pelo WhatsApp.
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
              className="inline-flex min-h-[46px] min-w-[122px] flex-[1_1_122px] items-center justify-center gap-2 rounded-full bg-white/[0.13] px-4 py-2.5 text-xs font-semibold text-white whitespace-nowrap backdrop-blur-sm transition-colors duration-150 hover:bg-white/22 sm:min-h-[48px] sm:flex-none sm:px-6 sm:text-sm"
            >
              <LayersGridSvg className="h-4 w-4 shrink-0 text-[#A8D1E7]" />
              <span>Ver linhas</span>
            </motion.a>
          </BlurReveal>
        </SectionReveal>

        {/* Vitrine giratória de produtos */}
        <div className="mt-8 md:col-start-2 md:row-span-2 md:row-start-1 md:mt-0">
          <HeroShowcase mouseX={mouseX} mouseY={mouseY} reduceMotion={reduceMotion} />
        </div>

        {/* Números, sem cartão flutuante */}
        <BlurReveal delay={0.18} className="mt-8 md:col-start-1 md:row-start-2 md:mt-9 md:self-start">
          <dl
            data-testid="hero-stats"
            className="grid grid-cols-2 gap-y-5 border-t border-white/15 pt-6 sm:grid-cols-4 md:grid-cols-2 xl:grid-cols-4"
          >
            {HERO_STATS.map((stat) => (
              <div key={stat.label} className="min-w-0 border-l border-white/15 pr-2 pl-4">
                <dt className="font-display text-[26px] font-bold leading-none tabular-nums text-white sm:text-[30px]">
                  <CountUpMetric target={stat.target} suffix={stat.suffix} />
                </dt>
                <dd className="mt-1.5 text-[12px] leading-snug text-[#C3D9E6]">
                  {stat.label}
                </dd>
              </div>
            ))}
          </dl>
        </BlurReveal>
      </div>
    </section>
  );
}
