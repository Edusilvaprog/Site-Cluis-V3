import { useRef } from 'react';
import { BRANDS, type BrandId } from '../data/cluisData';
import { usePauseOffscreen } from '../hooks/usePauseOffscreen';
import { scrollToSectionId } from '../hooks/useSmoothScroll';
import { BrandLogo } from './BrandLogo';

/** 4 voltas por metade da faixa garantem cobertura contínua até em telas largas. */
const MARQUEE_CYCLES_PER_GROUP = 4;

const MARQUEE_SEQUENCE = Array.from(
  { length: MARQUEE_CYCLES_PER_GROUP },
  () => BRANDS,
).flat();

/**
 * Faixa escura com os logos das fábricas em branco correndo devagar,
 * separados por divisórias finas.
 */
export function BrandMarqueeStrip() {
  const sectionRef = useRef<HTMLElement | null>(null);
  usePauseOffscreen(sectionRef);
  const handleBrandClick = (
    event: React.MouseEvent<HTMLAnchorElement>,
    brandId: BrandId,
  ) => {
    event.preventDefault();
    scrollToSectionId(`marca-${brandId}`);
  };

  const renderGroup = (group: 'a' | 'b') => (
    <div className="brand-marquee-group" aria-hidden={group === 'b' ? true : undefined}>
      {MARQUEE_SEQUENCE.map((brand, idx) => {
        const isPrimary = group === 'a' && idx < BRANDS.length;
        return (
          <a
            key={`${group}-${brand.id}-${idx}`}
            href={`#marca-${brand.id}`}
            onClick={(e) => handleBrandClick(e, brand.id)}
            aria-label={isPrimary ? `Conhecer ${brand.name}` : undefined}
            aria-hidden={isPrimary ? undefined : true}
            tabIndex={isPrimary ? 0 : -1}
            data-testid={isPrimary ? `marquee-brand-${brand.id}` : undefined}
            className="brand-marquee-item"
          >
            <BrandLogo brand={brand} size="md" decorative />
          </a>
        );
      })}
    </div>
  );

  return (
    <section
      ref={sectionRef}
      aria-label="Fábricas representadas"
      data-testid="brand-marquee-strip"
      className="brand-carousel w-full"
    >
      <div className="brand-carousel-inner">
        <div className="brand-marquee-viewport">
          <div className="brand-marquee-track" data-testid="brand-marquee-track">
            {renderGroup('a')}
            {renderGroup('b')}
          </div>
        </div>
      </div>
    </section>
  );
}
