import type { BrandId } from '../data/cluisData';

/**
 * Padrão único de tamanho para os logos das fábricas (site e PDF).
 *
 * Os logos têm formatos diferentes (Roma é mais "quadrado", Soprano é
 * bem comprido). Cada logo recebe a mesma ÁREA visual, com um ajuste ótico
 * para traços finos, e assim todos ficam com o mesmo peso.
 */
export const LOGO_RATIO: Record<BrandId, number> = {
  roma: 241.5 / 57, // 4,24 : 1
  soprano: 352 / 50, // 7,04 : 1
  carbografite: 650 / 108, // 6,02 : 1
  pabovi: 388 / 79, // 4,91 : 1
};

/**
 * Ajuste ótico: a Roma tem letras grossas que ocupam a caixa toda e fica maior
 * à vista; a Carbografite e a Pabovi têm letras menores ao lado do símbolo e
 * precisam de mais área para parecerem do mesmo tamanho.
 */
const OPTICAL_WEIGHT: Record<BrandId, number> = {
  roma: 0.78,
  soprano: 1,
  carbografite: 1.3,
  pabovi: 1.2,
};

export function getBrandLogoBox(
  brandId: BrandId,
  area: number,
): { width: number; height: number } {
  const ratio = LOGO_RATIO[brandId];
  const height = Math.sqrt((area * OPTICAL_WEIGHT[brandId]) / ratio);
  return {
    width: Math.round(height * ratio * 10) / 10,
    height: Math.round(height * 10) / 10,
  };
}
