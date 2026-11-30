import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { BRANDS, type BrandId, type ProductLine } from '../data/cluisData';
import { CheckDrawSvg, QuoteDocSvg } from './CluisIcons';
import { FLUID_EASE, FLUID_SPRING, TACTILE_SPRING } from './MotionPrimitives';
import { SafeImage } from './SafeImage';
import { BrandLogo } from './BrandLogo';

interface LineDetailModalProps {
  line: ProductLine | null;
  onClose: () => void;
  onRequestQuoteForLine: (line: ProductLine) => void;
}

export function LineDetailModal({
  line,
  onClose,
  onRequestQuoteForLine,
}: LineDetailModalProps) {
  useEffect(() => {
    if (!line) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [line, onClose]);

  const brand = line ? BRANDS.find((b) => b.id === line.brandId) : null;

  return (
    <AnimatePresence>
      {line && brand ? (
        <div
          className="fixed inset-0 z-[60] flex items-end justify-center p-0 sm:items-center sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="line-detail-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18, ease: FLUID_EASE }}
            onClick={onClose}
            className="fixed inset-0 bg-[#071722]/78"
          />

          {/* Mobile Touch Bottom-Sheet -> Tablet/Desktop Centered 2-Column Lightbox */}
          <motion.div
            initial={{ opacity: 0, scale: 0.98, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: 20 }}
            transition={FLUID_SPRING}
            className="relative z-10 grid max-h-[94dvh] w-full max-w-5xl grid-cols-1 overflow-y-auto rounded-t-3xl border-t border-[#C2D2DE] bg-white shadow-[0_28px_72px_rgba(7,23,34,0.38)] sm:max-h-[90dvh] sm:rounded-3xl sm:border lg:grid-cols-12 lg:overflow-hidden"
          >
            {/* Subtle Bottom-Sheet Drag Handle Cue on Mobile (< sm) */}
            <div
              aria-hidden="true"
              className="flex justify-center bg-white pt-2.5 pb-1 sm:hidden"
            >
              <span className="h-1.5 w-10 rounded-full bg-[#C6D5E0]" />
            </div>

            {/* Close button pinned top-right (44px touch target) */}
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar detalhes do produto"
              className="absolute top-3 right-3 z-20 inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#D5DFE6] bg-white text-[#1C2E3A] transition-colors hover:border-[#16394E] hover:bg-[#16394E] hover:text-white sm:top-3.5 sm:right-3.5 sm:h-9 sm:w-9"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>

            {/* Left Column: High-Resolution Studio Product Photography */}
            <div className="relative flex min-h-[250px] items-center justify-center border-b border-[#E1EBF2] bg-gradient-to-b from-[#FFFFFF] to-[#F4F8FB] p-6 sm:min-h-[340px] sm:p-8 lg:col-span-6 lg:min-h-[460px] lg:border-r lg:border-b-0">
              <SafeImage
                src={line.image}
                alt={line.name}
                fallbackTitle={line.name}
                className="max-h-[230px] w-full object-contain sm:max-h-[340px] lg:max-h-[410px]"
              />
            </div>

            {/* Right Column: Standardized Brand Mark, Highlights & Quote CTA */}
            <div className="flex min-w-0 flex-col justify-between p-5 sm:p-7 lg:col-span-6">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-[#E6EDF2] pb-4 pr-12">
                  <BrandLogo brand={brand} size="md" />
                  <span className="text-xs font-semibold text-[#285E7B]">
                    {brand.specialty}
                  </span>
                </div>

                <h3
                  id="line-detail-title"
                  className="mt-5 font-display text-2xl font-bold leading-tight tracking-[-0.025em] text-[#0D2534] sm:text-[26px]"
                >
                  {line.name}
                </h3>

                <p className="mt-2.5 text-sm leading-relaxed text-[#425663] sm:text-[15px]">
                  {line.description}
                </p>

                <div className="mt-5 border-t border-[#E6EDF2] pt-4">
                  <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[#285E7B]">
                    Destaques da linha
                  </p>
                  <ul className="mt-3 space-y-2.5">
                    {line.highlights.map((item) => (
                      <li
                        key={item}
                        className="flex items-start gap-2.5 text-sm font-medium text-[#1C2E3A]"
                      >
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[#EAF3F8] text-[#16394E]">
                          <CheckDrawSvg className="h-3 w-3" />
                        </span>
                        <span className="min-w-0 break-words">{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-5 border-t border-[#E6EDF2] pt-4">
                  <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[#285E7B]">
                    Sobre a {brand.shortName}
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-[#425663]">
                    {brand.origin}, desde {brand.since}. {brand.highlight}.
                  </p>
                </div>
              </div>

              <div className="mt-6 border-t border-[#E6EDF2] pt-5">
                <motion.button
                  type="button"
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.98 }}
                  transition={TACTILE_SPRING}
                  onClick={() => onRequestQuoteForLine(line)}
                  className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#0D2534] px-4 py-2.5 text-center text-sm font-bold text-white shadow-[0_10px_24px_rgba(13,37,52,0.16)] transition-colors duration-150 hover:bg-[#285E7B] sm:px-5"
                >
                  <QuoteDocSvg className="h-4 w-4 shrink-0" />
                  <span>Adicionar ao meu orçamento</span>
                </motion.button>
              </div>
            </div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
