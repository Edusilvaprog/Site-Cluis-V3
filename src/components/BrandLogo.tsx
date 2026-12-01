import type { BrandInfo } from '../data/cluisData';
import { getBrandLogoBox } from '../utils/brandLogoSizing';

export type BrandLogoSize = 'xs' | 'sm' | 'md' | 'lg';

/**
 * color = cores originais da fábrica
 * navy / white / muted = logo em uma cor só, nas cores do site, sem fundo
 */
export type BrandLogoTone = 'color' | 'navy' | 'white' | 'muted';

/** Área-base (largura x altura) de cada tamanho, em pixels. */
const SIZE_AREA: Record<BrandLogoSize, number> = {
  xs: 1500,
  sm: 2400,
  md: 3600,
  lg: 5200,
};

const TONE_COLOR: Record<Exclude<BrandLogoTone, 'color'>, string> = {
  navy: '#0D2534',
  white: '#FFFFFF',
  muted: '#7F95A4',
};

interface BrandLogoProps {
  brand: Pick<BrandInfo, 'id' | 'name' | 'logo'>;
  size?: BrandLogoSize;
  tone?: BrandLogoTone;
  decorative?: boolean;
  className?: string;
}

/** Logo de fábrica sempre com o mesmo peso visual (ver brandLogoSizing). */
export function BrandLogo({
  brand,
  size = 'md',
  tone = 'color',
  decorative = false,
  className = '',
}: BrandLogoProps) {
  const { width, height } = getBrandLogoBox(brand.id, SIZE_AREA[size]);

  if (tone !== 'color') {
    // O formato do logo vira uma máscara pintada com a cor do site.
    const mask = `url("${brand.logo}") center / contain no-repeat`;
    return (
      <span
        role={decorative ? undefined : 'img'}
        aria-label={decorative ? undefined : brand.name}
        aria-hidden={decorative ? true : undefined}
        style={{
          width,
          height,
          backgroundColor: TONE_COLOR[tone],
          WebkitMask: mask,
          mask,
        }}
        className={`block max-w-full shrink-0 transition-[background-color] duration-200 ${className}`}
      />
    );
  }

  return (
    <img
      src={brand.logo}
      alt={decorative ? '' : brand.name}
      width={Math.round(width)}
      height={Math.round(height)}
      loading="lazy"
      decoding="async"
      style={{ width, height }}
      className={`block max-w-full object-contain ${className}`}
    />
  );
}
