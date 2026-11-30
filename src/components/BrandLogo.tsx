import type { BrandInfo } from '../data/cluisData';
import { getBrandLogoBox } from '../utils/brandLogoSizing';

export type BrandLogoSize = 'xs' | 'sm' | 'md' | 'lg';

/** Área-base (largura x altura) de cada tamanho, em pixels. */
const SIZE_AREA: Record<BrandLogoSize, number> = {
  xs: 1500,
  sm: 2400,
  md: 3600,
  lg: 5200,
};

interface BrandLogoProps {
  brand: Pick<BrandInfo, 'id' | 'name' | 'logo'>;
  size?: BrandLogoSize;
  decorative?: boolean;
  className?: string;
}

/** Logo de fábrica sempre com o mesmo peso visual (ver brandLogoSizing). */
export function BrandLogo({
  brand,
  size = 'md',
  decorative = false,
  className = '',
}: BrandLogoProps) {
  const { width, height } = getBrandLogoBox(brand.id, SIZE_AREA[size]);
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
