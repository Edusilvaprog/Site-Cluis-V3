import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BRANDS, PDF_CATALOGS, type BrandId } from '../data/cluisData';
import {
  CatalogBookSvg,
  DisclosureSvg,
  FactoryGlobeSvg,
  LayersGridSvg,
  PdfBadgeSvg,
} from './CluisIcons';
import { BlurReveal, SectionReveal, SpotlightSurface } from './FluidMotion';
import { FLUID_EASE, FLUID_SPRING, TACTILE_SPRING } from './MotionPrimitives';
import { SafeImage } from './SafeImage';

interface BrandsSectionProps {
  onExploreBrandInCarousel: (brandId: BrandId) => void;
}

/**
 * Calibrated logo heights for roma-pinceis-clean (4.25:1), soprano (7.04:1),
 * and carbografite (6.02:1) so all 3 brand marks share identical optical weight.
 */
const LOGO_OPTICAL_CLASS: Record<BrandId, string> = {
  roma: 'h-[24px] max-w-[132px] sm:h-[32px] sm:max-w-[148px] lg:h-[34px] lg:max-w-[156px]',
  soprano: 'h-[18px] max-w-[144px] sm:h-[22px] sm:max-w-[164px] lg:h-[24px] lg:max-w-[180px]',
  carbografite: 'h-[20px] max-w-[146px] sm:h-[26px] sm:max-w-[168px] lg:h-[28px] lg:max-w-[184px]',
};

export function BrandsSection({ onExploreBrandInCarousel }: BrandsSectionProps) {
  const [openCatalogBrand, setOpenCatalogBrand] = useState<BrandId | null>(null);

  useEffect(() => {
    if (!openCatalogBrand) return;
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target?.closest('[data-catalog-dropdown]')) {
        setOpenCatalogBrand(null);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenCatalogBrand(null);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [openCatalogBrand]);

  return (
    <section
      id="representacoes"
      className="band-slate py-14 sm:py-16 lg:py-20"
    >
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-10">
        <BlurReveal>
          <p className="font-mono text-xs font-semibold tracking-[0.08em] uppercase text-[#285E7B]">
            Representação oficial
          </p>
          <h2 className="mt-1.5 font-display text-2xl font-bold tracking-[-0.03em] text-[#0D2534] sm:text-3xl lg:text-[34px]">
            As fábricas que levamos para a sua loja.
          </h2>
          <p className="mt-2 max-w-[60ch] text-sm leading-relaxed text-[#425663] sm:text-[15.5px]">
            Consulte os catálogos atualizados de cada indústria e monte seu pedido
            com faturamento direto no CNPJ.
          </p>
        </BlurReveal>

        {/* Vertical Editorial Factory Stack Across All Viewports — Smooth Scroll Reveal + Expandable Catalogs */}
        <div
          data-testid="brands-stacked-list"
          className="mt-7 space-y-5 sm:mt-8 sm:space-y-6"
        >
          {BRANDS.map((brand, idx) => {
            const brandCatalogs = PDF_CATALOGS.filter(
              (cat) => cat.brandId === brand.id,
            );
            const hasMultipleCatalogs = brandCatalogs.length > 1;
            const isCatalogOpen = openCatalogBrand === brand.id;

            return (
              <SectionReveal
                key={brand.id}
                delay={idx * 0.05}
                yOffset={24}
                className={`relative ${isCatalogOpen ? 'z-30' : 'z-10'}`}
              >
                <article id={`marca-${brand.id}`}>
                  <SpotlightSurface
                    tone="light"
                    className="cluis-block cluis-block-interactive group grid grid-cols-1 overflow-visible rounded-2xl lg:grid-cols-12"
                  >
                    {/* Factory Photography */}
                    <div className="relative h-[200px] overflow-hidden rounded-t-2xl bg-[#0B2231] sm:h-[240px] lg:col-span-5 lg:h-auto lg:min-h-[276px] lg:rounded-t-none lg:rounded-l-2xl">
                      <SafeImage
                        src={brand.factoryImage}
                        alt={brand.factoryImageAlt}
                        fallbackTitle={`Fábrica ${brand.name}`}
                        className="h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
                      />
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#071722]/75 via-[#071722]/15 to-transparent"
                      />
                      <span className="absolute bottom-3.5 left-4 font-mono text-[11px] font-medium tracking-[0.02em] text-[#E6F1F8]">
                        {brand.origin} · Desde {brand.since}
                      </span>
                    </div>

                    {/* Brand Story & Expandable Catalog Controls */}
                    <div className="relative z-10 flex min-w-0 flex-col justify-between p-5 sm:p-6 lg:col-span-7 lg:p-8">
                      <div className="min-w-0">
                        <div
                          data-testid={`factory-header-${brand.id}`}
                          className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-[#E5EEF4] pb-4"
                        >
                          <div
                            data-testid={`factory-logo-stage-${brand.id}`}
                            className="flex min-h-[38px] min-w-0 max-w-full shrink-0 items-center sm:min-h-[44px]"
                          >
                            <img
                              src={brand.logo}
                              alt={brand.name}
                              data-testid={`factory-logo-${brand.id}`}
                              className={`w-auto object-contain ${LOGO_OPTICAL_CLASS[brand.id]}`}
                            />
                          </div>
                          <span className="max-w-full text-xs font-semibold leading-snug text-[#285E7B]">
                            {brand.specialty}
                          </span>
                        </div>

                        <p className="mt-4 text-sm leading-[1.7] text-[#354B58] sm:text-[15px]">
                          {brand.description}
                        </p>

                        <p className="mt-3 text-xs font-medium text-[#586B78]">
                          {brand.highlight}
                        </p>
                      </div>

                      {/* Action Bar — Dynamic flex-wrap for <480px & Desktop */}
                      <div className="mt-5 border-t border-[#E5EEF4] pt-4 sm:mt-6 sm:pt-5">
                        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                          <div
                            data-testid={`factory-catalogs-${brand.id}`}
                            data-catalog-dropdown
                            className="relative min-w-[124px] flex-[1_1_124px] sm:min-w-0 sm:flex-none"
                          >
                            {hasMultipleCatalogs ? (
                              <>
                                <motion.button
                                  type="button"
                                  aria-expanded={isCatalogOpen}
                                  aria-controls={`catalogs-panel-${brand.id}`}
                                  whileTap={{ scale: 0.98 }}
                                  transition={TACTILE_SPRING}
                                  onClick={() =>
                                    setOpenCatalogBrand((prev) =>
                                      prev === brand.id ? null : brand.id,
                                    )
                                  }
                                  className={`inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold whitespace-nowrap transition-colors duration-150 sm:w-auto sm:gap-2.5 sm:px-4 sm:text-sm ${
                                    isCatalogOpen
                                      ? 'bg-[#0D2534] text-white'
                                      : 'bg-[#16394E] text-white hover:bg-[#285E7B]'
                                  }`}
                                >
                                  <span className="inline-flex items-center gap-1.5 sm:gap-2">
                                    <CatalogBookSvg className="h-4 w-4 shrink-0" />
                                    <span>Catálogos ({brandCatalogs.length})</span>
                                  </span>
                                  <DisclosureSvg
                                    className={`h-4 w-4 shrink-0 transition-transform duration-200 ${
                                      isCatalogOpen ? 'rotate-180' : ''
                                    }`}
                                  />
                                </motion.button>

                                {/* Desktop Floating Overlay Dropdown (lg+) */}
                                <AnimatePresence>
                                  {isCatalogOpen && (
                                    <motion.ul
                                      id={`catalogs-panel-${brand.id}`}
                                      initial={{ opacity: 0, y: 6, scale: 0.96 }}
                                      animate={{ opacity: 1, y: 0, scale: 1 }}
                                      exit={{ opacity: 0, y: 4, scale: 0.96 }}
                                      transition={FLUID_SPRING}
                                      style={{ transformOrigin: 'top left' }}
                                      className="absolute left-0 top-[calc(100%+8px)] z-50 hidden w-[270px] divide-y divide-[#EDF3F7] overflow-hidden rounded-xl border border-[#B8CAD6] bg-white p-1.5 shadow-[0_24px_52px_rgba(7,23,34,0.24)] lg:block"
                                    >
                                      {brandCatalogs.map((cat) => (
                                        <li key={cat.id}>
                                          <a
                                            href={cat.url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            onClick={() => setOpenCatalogBrand(null)}
                                            className="flex items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-xs font-medium text-[#1C2E3A] transition-colors hover:bg-[#EEF4F8] hover:text-[#0D2534]"
                                          >
                                            <span className="flex items-center gap-2 truncate">
                                              <PdfBadgeSvg className="h-3.5 w-3.5 shrink-0 text-[#285E7B]" />
                                              <span className="truncate">{cat.label}</span>
                                            </span>
                                          </a>
                                        </li>
                                      ))}
                                    </motion.ul>
                                  )}
                                </AnimatePresence>
                              </>
                            ) : (
                              <motion.a
                                href={brandCatalogs[0].url}
                                target="_blank"
                                rel="noopener noreferrer"
                                whileHover={{ y: -1 }}
                                whileTap={{ scale: 0.98 }}
                                transition={TACTILE_SPRING}
                                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#16394E] px-3 py-2 text-xs font-semibold text-white whitespace-nowrap transition-colors duration-150 hover:bg-[#285E7B] sm:w-auto sm:gap-2.5 sm:px-4 sm:text-sm"
                              >
                                <CatalogBookSvg className="h-4 w-4 shrink-0" />
                                <span>Abrir catálogo</span>
                              </motion.a>
                            )}
                          </div>

                          <motion.button
                            type="button"
                            whileTap={{ scale: 0.97 }}
                            transition={TACTILE_SPRING}
                            onClick={() => onExploreBrandInCarousel(brand.id)}
                            className="inline-flex min-h-[44px] min-w-[124px] flex-[1_1_124px] items-center justify-center gap-2 rounded-xl border border-[#C6D5E0] bg-[#F5F9FC] px-3 py-2 text-xs font-semibold text-[#16394E] whitespace-nowrap transition-colors hover:border-[#285E7B] hover:bg-white hover:text-[#0D2534] sm:min-w-0 sm:flex-none sm:px-4 sm:text-sm"
                          >
                            <LayersGridSvg className="h-4 w-4 shrink-0 text-[#285E7B]" />
                            <span>Ver produtos</span>
                          </motion.button>

                          <a
                            href={brand.officialSite}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-semibold text-[#586B78] whitespace-nowrap transition-colors hover:text-[#0D2534] sm:ml-auto"
                          >
                            <FactoryGlobeSvg className="h-3.5 w-3.5 shrink-0" />
                            <span>Site oficial</span>
                          </a>
                        </div>

                        {/* Mobile & Tablet (< lg): Dynamic flex-wrap Inline Catalog Accordion */}
                        <AnimatePresence initial={false}>
                          {hasMultipleCatalogs && isCatalogOpen && (
                            <motion.ul
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={{ opacity: 0, height: 0 }}
                              transition={{ duration: 0.24, ease: FLUID_EASE }}
                              className="mt-3 flex flex-wrap gap-1.5 overflow-hidden rounded-2xl border border-[#D4E2EC] bg-[#F3F8FC] p-2 lg:hidden"
                            >
                              {brandCatalogs.map((cat) => (
                                <li key={cat.id} className="min-w-[132px] flex-[1_1_132px]">
                                  <a
                                    href={cat.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex min-h-[42px] items-center gap-2 rounded-xl bg-white px-3 py-2 text-xs font-semibold text-[#16394E] shadow-2xs transition-colors hover:bg-[#E7F1F8]"
                                  >
                                    <PdfBadgeSvg className="h-3.5 w-3.5 shrink-0 text-[#285E7B]" />
                                    <span className="truncate">{cat.label}</span>
                                  </a>
                                </li>
                              ))}
                            </motion.ul>
                          )}
                        </AnimatePresence>
                      </div>
                    </div>
                  </SpotlightSurface>
                </article>
              </SectionReveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
