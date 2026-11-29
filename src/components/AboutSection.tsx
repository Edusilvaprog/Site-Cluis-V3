import { motion } from 'framer-motion';
import { Factory, Handshake, MapPinned } from 'lucide-react';
import { MEDIA_ASSETS } from '../data/cluisData';
import { BlurReveal, SectionReveal, SpotlightSurface } from './FluidMotion';
import { TACTILE_SPRING } from './MotionPrimitives';

const ABOUT_PILLARS = [
  {
    icon: Handshake,
    title: 'Atendimento próximo no balcão',
    body: 'Visitas presenciais nas lojas e suporte ágil pelo WhatsApp para conferir códigos, indicar linhas de maior giro e acompanhar cada pedido.',
  },
  {
    icon: MapPinned,
    title: 'Cobertura em 32 municípios',
    body: 'Atuação dedicada em toda a Baixada Santista e no Vale do Ribeira, conhecendo o perfil e a demanda real de cada praça.',
  },
  {
    icon: Factory,
    title: 'Faturamento direto da fábrica',
    body: 'Nota fiscal e boletos emitidos diretamente pela Roma Pincéis, Soprano ou Carbografite no CNPJ da sua loja, sem intermediários.',
  },
];

export function AboutSection() {
  return (
    <section id="quem-somos" className="band-ice py-14 sm:py-16 lg:py-20">
      <SectionReveal className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-10">
        {/* Top Row: Aligned Cluis Logo + Authentic Story */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-12 md:items-center md:gap-8 lg:gap-12">
          <div className="flex items-center justify-center py-2 md:col-span-4 md:py-4">
            <img
              src={MEDIA_ASSETS.logoCluis}
              alt="Cluis Representações Comerciais"
              data-testid="about-cluis-logo"
              className="h-24 w-auto object-contain sm:h-28 md:h-32 lg:h-[144px]"
            />
          </div>

          <div className="md:col-span-8">
            <BlurReveal>
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.08em] text-[#285E7B]">
                Quem somos
              </p>
              <h2 className="mt-1.5 font-display text-2xl font-bold tracking-[-0.03em] text-[#0D2534] sm:text-3xl lg:text-[34px]">
                Parceria comercial na região, com negócio direto na fábrica.
              </h2>
            </BlurReveal>

            <div className="mt-4 max-w-3xl space-y-3 text-sm leading-[1.7] text-[#3B505E] sm:text-[15.5px]">
              <p>
                À frente da Cluis Representações, Carlos soma mais de 15 anos de estrada
                no mercado de materiais de construção, tintas, ferragens e elétrica —
                incluindo anos de atuação junto à Tramontina Materiais Elétricos — levando
                atendimento próximo e consultivo para o dia a dia do lojista.
              </p>
              <p>
                Representamos oficialmente a Roma Pincéis, a Soprano e a Carbografite —
                com base presencial na Baixada Santista e no Vale do Ribeira e
                atendimento comercial aberto para clientes e empresas de todo o Brasil,
                da cotação até a chegada da mercadoria.
              </p>
            </div>
          </div>
        </div>

        {/* Bottom Row: Dynamic Flex-Wrap Pillars on Mobile -> 3-Col Grid on Tablet & Desktop */}
        <div
          data-testid="about-pillars-deck"
          className="mt-8 flex flex-wrap gap-4 md:mt-10 md:grid md:grid-cols-3 md:gap-5"
        >
          {ABOUT_PILLARS.map((pillar, idx) => {
            const Icon = pillar.icon;
            return (
              <SectionReveal
                key={pillar.title}
                delay={idx * 0.06}
                yOffset={18}
                className="flex min-w-0 flex-[1_1_240px] md:flex-none"
              >
                <motion.article
                  whileHover={{ scale: 1.015, y: -3 }}
                  whileTap={{ scale: 0.99 }}
                  transition={TACTILE_SPRING}
                  className="flex w-full min-w-0"
                >
                  <SpotlightSurface
                    tone="light"
                    className="cluis-block cluis-block-interactive group flex w-full min-w-0 flex-col justify-between rounded-2xl p-5 sm:p-6"
                  >
                    <div className="relative z-10 min-w-0">
                      <div className="flex items-center gap-3 md:block">
                        <motion.span
                          whileHover={{ scale: 1.08 }}
                          transition={TACTILE_SPRING}
                          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0D2534] text-[#A8D1E7] shadow-[0_8px_18px_rgba(13,37,52,0.22)] transition-colors duration-200 group-hover:bg-[#285E7B] group-hover:text-white md:h-11 md:w-11"
                        >
                          <Icon className="h-5 w-5" aria-hidden="true" />
                        </motion.span>
                        <h3 className="font-display text-base font-bold text-[#0D2534] sm:text-[17px] md:mt-4">
                          {pillar.title}
                        </h3>
                      </div>
                      <p className="mt-2.5 text-sm leading-relaxed text-[#425663] md:mt-2">
                        {pillar.body}
                      </p>
                    </div>
                  </SpotlightSurface>
                </motion.article>
              </SectionReveal>
            );
          })}
        </div>
      </SectionReveal>
    </section>
  );
}
