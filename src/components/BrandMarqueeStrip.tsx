import type { CSSProperties } from 'react';
import { BRANDS, type BrandId } from '../data/cluisData';
import { scrollToSectionId } from '../hooks/useSmoothScroll';

/** 4 full cycles per half-track (12 slots = ~4080px on desktop) ensures seamless coverage even on ultrawide 4K viewports. */
const MARQUEE_CYCLES_PER_GROUP = 4;

const MARQUEE_SEQUENCE = Array.from(
  { length: MARQUEE_CYCLES_PER_GROUP },
  () => BRANDS,
).flat();

const BRAND_LOGO_MODIFIER: Record<BrandId, string> = {
  roma: 'represented-logo--roma',
  soprano: 'represented-logo--soprano',
  carbografite: 'represented-logo--carbografite',
};

const FLOAT_PHASE_DELAYS = ['0s', '-1.6s', '-3.2s'] as const;

export function BrandMarqueeStrip() {
  const handleBrandClick = (
    event: React.MouseEvent<HTMLAnchorElement>,
    brandId: BrandId,
  ) => {
    event.preventDefault();
    scrollToSectionId(`marca-${brandId}`);
  };

  return (
    <section
      aria-label="Marcas do portfólio"
      data-testid="brand-marquee-strip"
      className="brand-carousel w-full"
    >
      <div className="brand-marquee-viewport">
        <div
          className="brand-marquee-track"
          data-testid="brand-marquee-track"
        >
          {/* Primary Accessible Group (4 cycles = 12 slots) */}
          <div className="brand-marquee-group">
            {MARQUEE_SEQUENCE.map((brand, idx) => {
              const isPrimaryOccurrence = idx < BRANDS.length;
              const floatStyle = {
                '--float-delay':
                  FLOAT_PHASE_DELAYS[idx % FLOAT_PHASE_DELAYS.length],
              } as CSSProperties;

              return (
                <a
                  key={`g1-${brand.id}-${idx}`}
                  href={`#marca-${brand.id}`}
                  onClick={(e) => handleBrandClick(e, brand.id)}
                  aria-label={
                    isPrimaryOccurrence
                      ? `Conhecer ${brand.name}`
                      : undefined
                  }
                  aria-hidden={isPrimaryOccurrence ? undefined : true}
                  tabIndex={isPrimaryOccurrence ? 0 : -1}
                  data-testid={
                    isPrimaryOccurrence
                      ? `marquee-brand-${brand.id}`
                      : undefined
                  }
                  className={`brand-marquee-item${isPrimaryOccurrence ? '' : ' marquee-repeat'}`}
                >
                  <span
                    className={`represented-logo ${BRAND_LOGO_MODIFIER[brand.id]}`}
                    style={floatStyle}
                  >
                    <img
                      src={brand.logo}
                      alt={isPrimaryOccurrence ? brand.name : ''}
                      loading="eager"
                      decoding="async"
                    />
                  </span>
                </a>
              );
            })}
          </div>

          {/* Seamless Mirror Group for -50% Infinite Linear Loop */}
          <div className="brand-marquee-group" aria-hidden="true">
            {MARQUEE_SEQUENCE.map((brand, idx) => {
              const floatStyle = {
                '--float-delay':
                  FLOAT_PHASE_DELAYS[idx % FLOAT_PHASE_DELAYS.length],
              } as CSSProperties;

              return (
                <a
                  key={`g2-${brand.id}-${idx}`}
                  href={`#marca-${brand.id}`}
                  onClick={(e) => handleBrandClick(e, brand.id)}
                  aria-hidden="true"
                  tabIndex={-1}
                  className="brand-marquee-item marquee-repeat"
                >
                  <span
                    className={`represented-logo ${BRAND_LOGO_MODIFIER[brand.id]}`}
                    style={floatStyle}
                  >
                    <img
                      src={brand.logo}
                      alt=""
                      loading="eager"
                      decoding="async"
                    />
                  </span>
                </a>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
