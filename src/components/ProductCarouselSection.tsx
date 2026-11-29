import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
  BRANDS,
  PRODUCT_LINES,
  type BrandId,
  type ProductLine,
} from '../data/cluisData';
import { MagnifierSvg } from './CluisIcons';
import { BlurReveal, SectionReveal } from './FluidMotion';
import { FLUID_EASE, TACTILE_SPRING } from './MotionPrimitives';
import { SafeImage } from './SafeImage';

interface ProductCarouselSectionProps {
  activeBrand: BrandId;
  onSelectBrand: (brandId: BrandId) => void;
  onInspectLine: (line: ProductLine) => void;
}

const BRAND_ORDER: BrandId[] = ['roma', 'soprano', 'carbografite'];

/**
 * Dynamic subtitle tailored to whichever represented factory is currently active.
 */
const BRAND_SUBTITLES: Record<BrandId, string> = {
  roma: 'Roma Pincéis — trinchas, rolos antigota e acessórios de pintura de giro rápido no balcão.',
  soprano:
    'Soprano — fechaduras com opções em inox para o litoral, elétrica certificada INMETRO e ferragens.',
  carbografite:
    'Carbografite — EPIs com CA vigente, equipamentos de solda e corte e ferramentas profissionais.',
};

/**
 * Calibrated logo heights for roma-pinceis-clean (4.25:1), soprano (7.04:1),
 * and carbografite (6.02:1) so all 3 marks stay crisp with zero overlap on 360px+ phones.
 */
const TAB_LOGO_OPTICAL_CLASS: Record<BrandId, string> = {
  roma: 'h-[16px] max-w-full sm:h-[24px] lg:h-[26px]',
  soprano: 'h-[12px] max-w-full sm:h-[19px] lg:h-[21px]',
  carbografite: 'h-[13.5px] max-w-full sm:h-[21px] lg:h-[24px]',
};

const SLIDING_TAB_SPRING = {
  type: 'spring' as const,
  stiffness: 340,
  damping: 30,
  mass: 0.78,
};

interface ProductDeckTrackProps {
  brandName: string;
  brandLines: ProductLine[];
  slideDirection: 1 | -1;
  onInspectLine: (line: ProductLine) => void;
}

/**
 * Computes exact reachable scroll stops for the current viewport width so
 * every step dot corresponds to a real scroll destination (zero dead dots).
 */
function computeSnapOffsets(el: HTMLElement): number[] {
  const maxScroll = Math.max(0, Math.round(el.scrollWidth - el.clientWidth));
  if (maxScroll <= 12) return [0];

  const cards = Array.from(
    el.querySelectorAll<HTMLElement>('[data-testid="product-grid-card"]'),
  );
  if (cards.length <= 1) return [0];

  const isMobileSnap = window.innerWidth < 640;
  const rawOffsets = cards.map((card) => {
    const raw = isMobileSnap
      ? card.offsetLeft - (el.clientWidth - card.offsetWidth) / 2
      : card.offsetLeft;
    return Math.max(0, Math.min(maxScroll, Math.round(raw)));
  });

  const minGap = isMobileSnap ? 32 : 56;
  const uniqueStops: number[] = [];

  for (const offset of rawOffsets) {
    if (uniqueStops.length === 0) {
      uniqueStops.push(offset);
      continue;
    }
    const prev = uniqueStops[uniqueStops.length - 1];
    if (offset - prev >= minGap) {
      uniqueStops.push(offset);
    }
  }

  // Ensure the final stop always reaches maxScroll cleanly
  const last = uniqueStops[uniqueStops.length - 1];
  if (maxScroll - last >= minGap) {
    uniqueStops.push(maxScroll);
  } else if (uniqueStops.length > 1) {
    uniqueStops[uniqueStops.length - 1] = maxScroll;
  }

  return uniqueStops;
}

/**
 * Horizontal native scroll-snap deck with:
 * - Zero loading/progress bars and zero extra card action clutter
 * - Dynamic pagination stops matching actual viewport scroll positions
 * - Strict card-by-card mobile scroll-snap without rubber-band bounce
 * - Smooth scale(1.02) card hover and staggered entrance on scroll
 */
function ProductDeckTrack({
  brandName,
  brandLines,
  slideDirection,
  onInspectLine,
}: ProductDeckTrackProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const [snapOffsets, setSnapOffsets] = useState<number[]>([0]);
  const [activeStopIdx, setActiveStopIdx] = useState(0);

  const syncScrollControls = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;

    const stops = computeSnapOffsets(el);
    setSnapOffsets((prev) =>
      prev.length === stops.length && prev.every((v, i) => v === stops[i])
        ? prev
        : stops,
    );

    const currentScroll = Math.round(el.scrollLeft);
    let closestIdx = 0;
    let smallestDelta = Number.POSITIVE_INFINITY;

    stops.forEach((offset, idx) => {
      const delta = Math.abs(offset - currentScroll);
      if (delta < smallestDelta) {
        smallestDelta = delta;
        closestIdx = idx;
      }
    });

    setActiveStopIdx(closestIdx);
  }, []);

  const handleTrackScroll = useCallback(() => {
    if (rafRef.current !== null) return;
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = null;
      syncScrollControls();
    });
  }, [syncScrollControls]);

  useEffect(() => {
    const el = trackRef.current;
    if (el) {
      el.scrollTo({ left: 0, behavior: 'auto' });
    }
    setActiveStopIdx(0);
    const raf = window.requestAnimationFrame(syncScrollControls);
    window.addEventListener('resize', syncScrollControls);
    return () => {
      window.cancelAnimationFrame(raf);
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      window.removeEventListener('resize', syncScrollControls);
    };
  }, [syncScrollControls]);

  const scrollToStop = useCallback(
    (idx: number) => {
      const el = trackRef.current;
      if (!el || snapOffsets.length === 0) return;
      const clamped = Math.max(0, Math.min(snapOffsets.length - 1, idx));
      setActiveStopIdx(clamped);
      el.scrollTo({ left: snapOffsets[clamped], behavior: 'smooth' });
    },
    [snapOffsets],
  );

  const canScrollPrev = activeStopIdx > 0;
  const canScrollNext = activeStopIdx < snapOffsets.length - 1;

  return (
    <div>
      {/* Native Horizontal Scroll-Snap Deck — Strict Mandatory Card-by-Card Snap on Mobile */}
      <div className="relative">
        <motion.div
          ref={trackRef}
          onScroll={handleTrackScroll}
          data-testid="product-carousel-track"
          aria-label={`Carrossel de linhas ${brandName}`}
          initial={{ opacity: 0, x: slideDirection * 24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: slideDirection * -18 }}
          transition={{ duration: 0.24, ease: FLUID_EASE }}
          className="no-scrollbar product-snap-track flex flex-nowrap items-stretch gap-4 overflow-x-auto px-1 pt-2 pb-4 scroll-px-1 sm:gap-6 lg:gap-7"
        >
          {brandLines.map((line, idx) => (
            <motion.article
              key={line.id}
              data-testid="product-grid-card"
              initial={{ opacity: 0, x: 24, y: 14 }}
              whileInView={{ opacity: 1, x: 0, y: 0 }}
              viewport={{ once: true, amount: 0.14 }}
              transition={{
                duration: 0.45,
                delay: Math.min(idx, 3) * 0.08,
                ease: FLUID_EASE,
              }}
              className="flex min-h-[344px] w-[82vw] max-w-[320px] shrink-0 snap-center snap-always sm:min-h-[388px] sm:w-[344px] sm:max-w-none sm:snap-start md:w-[360px] lg:w-[388px]"
            >
              <motion.div
                whileHover={{ scale: 1.02, y: -4 }}
                whileTap={{ scale: 0.99 }}
                transition={{ duration: 0.24, ease: FLUID_EASE }}
                className="group relative flex h-full w-full flex-col overflow-hidden rounded-3xl bg-white shadow-[0_14px_34px_-10px_rgba(11,34,49,0.12),0_3px_10px_rgba(11,34,49,0.04)] transition-shadow duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] hover:shadow-[0_26px_52px_-12px_rgba(11,34,49,0.2),0_8px_20px_-6px_rgba(40,94,123,0.12)]"
              >
                <button
                  type="button"
                  onClick={() => onInspectLine(line)}
                  aria-label={`Ampliar detalhes de ${line.name} (${brandName})`}
                  className="relative z-10 flex flex-1 flex-col text-left focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#285E7B]"
                >
                  <div className="relative flex h-[186px] w-full items-center justify-center overflow-hidden bg-gradient-to-b from-[#F8FBFD] to-[#EEF5FA] p-4 sm:h-[220px] sm:p-5">
                    <SafeImage
                      src={line.thumbnail}
                      alt={line.name}
                      fallbackTitle={line.name}
                      className="max-h-[154px] w-auto max-w-[90%] object-contain mix-blend-multiply transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.05] sm:max-h-[184px]"
                    />
                  </div>

                  <div className="flex flex-1 flex-col justify-between px-5 pt-4 pb-3 sm:px-6 sm:pt-5">
                    <div>
                      <h3 className="font-display text-[17px] font-bold leading-snug tracking-tight text-[#0D2534] transition-colors duration-150 group-hover:text-[#285E7B] sm:text-[18px]">
                        {line.name}
                      </h3>
                      <p className="mt-2 line-clamp-2 text-[13.5px] leading-relaxed text-[#425663]">
                        {line.description}
                      </p>
                    </div>
                  </div>
                </button>

                {/* Clean Single-Action Card Footer */}
                <div className="relative z-10 flex items-center justify-between border-t border-[#EDF3F7] px-5 pt-2 pb-3 sm:px-6">
                  <button
                    type="button"
                    onClick={() => onInspectLine(line)}
                    className="inline-flex min-h-[42px] items-center gap-2 text-xs font-semibold text-[#16394E] transition-colors duration-150 hover:text-[#285E7B]"
                  >
                    <MagnifierSvg className="h-3.5 w-3.5 shrink-0 text-[#285E7B]" />
                    <span>Ver detalhes</span>
                  </button>
                </div>
              </motion.div>
            </motion.article>
          ))}
        </motion.div>

        {/* Subtle Edge Affordance Cue on sm+ When More Cards Exist to the Right */}
        {canScrollNext && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 hidden w-12 bg-gradient-to-l from-[#E0EBF3]/90 to-transparent sm:block sm:w-14"
          />
        )}
      </div>

      {/* Bottom Controls Bar: Exact Reachable Step Dots (Left) + Prev/Next Buttons (Right) */}
      {snapOffsets.length > 1 && (
        <div
          data-testid="product-deck-controls"
          className="mt-2.5 flex flex-wrap items-center justify-between gap-3 sm:mt-3"
        >
          <div
            className="flex flex-wrap items-center gap-1"
            role="group"
            aria-label="Selecionar posição do carrossel"
          >
            {snapOffsets.map((offset, idx) => {
              const isCurrent = activeStopIdx === idx;
              return (
                <button
                  key={`${idx}-${offset}`}
                  type="button"
                  onClick={() => scrollToStop(idx)}
                  aria-label={`Ir para página ${idx + 1} de ${snapOffsets.length}`}
                  aria-current={isCurrent ? 'step' : undefined}
                  data-testid="carousel-step-dot"
                  className="group relative flex h-8 items-center justify-center px-1"
                >
                  <motion.span
                    animate={{
                      width: isCurrent ? 24 : 8,
                      backgroundColor: isCurrent ? '#0B2231' : '#AFC5D5',
                    }}
                    transition={TACTILE_SPRING}
                    className="block h-2 rounded-full group-hover:bg-[#285E7B]"
                  />
                </button>
              );
            })}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <motion.button
              type="button"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.92 }}
              transition={TACTILE_SPRING}
              onClick={() => scrollToStop(activeStopIdx - 1)}
              disabled={!canScrollPrev}
              aria-label="Ver produtos anteriores"
              data-testid="carousel-prev-btn"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#C3D5E1] bg-white text-[#0B2231] shadow-xs transition-colors duration-150 hover:border-[#0B2231] hover:bg-[#0B2231] hover:text-white disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:border-[#C3D5E1] disabled:hover:bg-white disabled:hover:text-[#0B2231]"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </motion.button>
            <motion.button
              type="button"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.92 }}
              transition={TACTILE_SPRING}
              onClick={() => scrollToStop(activeStopIdx + 1)}
              disabled={!canScrollNext}
              aria-label="Ver próximos produtos"
              data-testid="carousel-next-btn"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#C3D5E1] bg-white text-[#0B2231] shadow-xs transition-colors duration-150 hover:border-[#0B2231] hover:bg-[#0B2231] hover:text-white disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:border-[#C3D5E1] disabled:hover:bg-white disabled:hover:text-[#0B2231]"
            >
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </motion.button>
          </div>
        </div>
      )}
    </div>
  );
}

export function ProductCarouselSection({
  activeBrand,
  onSelectBrand,
  onInspectLine,
}: ProductCarouselSectionProps) {
  const prevIndexRef = useRef<number>(BRAND_ORDER.indexOf(activeBrand));

  const currentIndex = BRAND_ORDER.indexOf(activeBrand);
  const slideDirection: 1 | -1 = currentIndex >= prevIndexRef.current ? 1 : -1;

  const brandLines = PRODUCT_LINES.filter(
    (line) => line.brandId === activeBrand,
  );
  const currentBrand = BRANDS.find((b) => b.id === activeBrand) ?? BRANDS[0];

  const handleSelectBrand = (nextBrand: BrandId) => {
    prevIndexRef.current = currentIndex;
    onSelectBrand(nextBrand);
  };

  return (
    <section
      id="produtos"
      className="band-mist pt-14 pb-14 sm:pt-18 sm:pb-16 lg:pt-20 lg:pb-20"
    >
      <SectionReveal className="mx-auto max-w-[1376px] px-4 sm:px-6 lg:px-8">
        {/* Clean Header: Title + Dynamic Brand Subtitle + Non-Overlapping Logo Switcher */}
        <div className="flex flex-wrap items-end justify-between gap-4 lg:flex-nowrap lg:gap-6">
          <div className="min-w-0 max-w-[560px] flex-1">
            <BlurReveal>
              <p className="font-mono text-xs font-semibold tracking-[0.08em] uppercase text-[#285E7B]">
                Linhas representadas
              </p>
              <h2 className="mt-1.5 text-balance font-display text-2xl font-bold tracking-[-0.03em] text-[#0D2534] sm:text-3xl lg:text-[35px]">
                Conheça os produtos de cada fábrica.
              </h2>
            </BlurReveal>

            <AnimatePresence mode="wait" initial={false}>
              <motion.p
                key={activeBrand}
                data-testid="brand-dynamic-subtitle"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.2, ease: FLUID_EASE }}
                className="mt-2.5 text-sm leading-relaxed text-[#425663] sm:text-[15.5px]"
              >
                {BRAND_SUBTITLES[activeBrand]}
              </motion.p>
            </AnimatePresence>
          </div>

          {/* Sliding Factory Logo Switcher — Calibrated for Zero Logo Overlap on Small Phones */}
          <div
            role="tablist"
            aria-label="Selecionar marca para ver as linhas de produtos"
            data-testid="product-brand-switcher"
            className="grid w-full grid-cols-3 items-center gap-1.5 rounded-2xl bg-[#CBDCE9] p-1.5 shadow-[inset_0_1px_4px_rgba(11,34,49,0.09)] lg:w-auto lg:min-w-[500px]"
          >
            {BRANDS.map((brand) => {
              const active = activeBrand === brand.id;
              return (
                <button
                  key={brand.id}
                  type="button"
                  role="tab"
                  id={`tab-${brand.id}`}
                  aria-selected={active}
                  aria-controls={`panel-${brand.id}`}
                  aria-label={brand.name}
                  onClick={() => handleSelectBrand(brand.id)}
                  className={`relative flex h-12 min-w-0 items-center justify-center overflow-hidden rounded-xl px-2.5 transition-opacity duration-200 sm:h-14 sm:px-4 lg:h-[58px] lg:px-5 ${
                    active
                      ? 'opacity-100'
                      : 'opacity-55 grayscale-[35%] hover:opacity-88 hover:grayscale-0'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="product-grid-brand-indicator"
                      transition={SLIDING_TAB_SPRING}
                      className="absolute inset-0 rounded-xl bg-white shadow-[0_8px_22px_-4px_rgba(11,34,49,0.16),0_2px_6px_rgba(40,94,123,0.08)] ring-1 ring-[#285E7B]/14"
                    />
                  )}
                  <motion.img
                    src={brand.logo}
                    alt={brand.name}
                    animate={{ scale: active ? 1.02 : 0.95 }}
                    transition={TACTILE_SPRING}
                    className={`relative z-10 w-auto object-contain ${TAB_LOGO_OPTICAL_CLASS[brand.id]}`}
                  />
                </button>
              );
            })}
          </div>
        </div>

        {/* Keyed Horizontal Snap Deck */}
        <div
          id={`panel-${activeBrand}`}
          role="tabpanel"
          aria-labelledby={`tab-${activeBrand}`}
          className="relative mt-5 sm:mt-6"
        >
          <AnimatePresence mode="wait" initial={false}>
            <ProductDeckTrack
              key={activeBrand}
              brandName={currentBrand.name}
              brandLines={brandLines}
              slideDirection={slideDirection}
              onInspectLine={onInspectLine}
            />
          </AnimatePresence>
        </div>
      </SectionReveal>
    </section>
  );
}
