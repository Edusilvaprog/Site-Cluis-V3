import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useTransform,
  type MotionValue,
} from 'framer-motion';

/**
 * Vitrine giratória do hero: um produto em destaque sobre um pedestal
 * iluminado e os vizinhos menores dos lados. Troca sozinha, pausa ao passar
 * o mouse, aceita clique nos indicadores, nos produtos laterais e arraste.
 */
interface ShowcaseProduct {
  src: string;
  name: string;
  brand: string;
  /** linha ou modelo, mostrado ao lado da marca */
  model: string;
  /** ajuste visual de tamanho (1 = ocupa a caixa toda) */
  fit: number;
}

const PRODUCTS: ShowcaseProduct[] = [
  {
    src: '/assets/cluis/recortes/carbografite-mascara-heat.webp',
    name: 'Máscara de Solda de Autoescurecimento',
    brand: 'Carbografite',
    model: 'HEAT BW122',
    fit: 0.84,
  },
  {
    src: '/assets/cluis/recortes/soprano-tomada-brava.webp',
    name: 'Interruptor Simples + Tomada 20A',
    brand: 'Soprano',
    model: 'Linha Brava! Up',
    fit: 0.78,
  },
  {
    src: '/assets/cluis/recortes/pabovi-mangueira-trancada.webp',
    name: 'Mangueira Trançada Ouro Antitorção',
    brand: 'Pabovi',
    model: 'Linha Jardim',
    fit: 1,
  },
  {
    src: '/assets/cluis/recortes/soprano-disjuntor-c40.webp',
    name: 'Minidisjuntor Bipolar C40',
    brand: 'Soprano',
    model: 'SHB LII',
    fit: 0.84,
  },
  {
    src: '/assets/cluis/recortes/roma-rolo-la-natural.webp',
    name: 'Rolo de Lã Natural com Poliéster 15 cm',
    brand: 'Roma Pincéis',
    model: 'Ref. 245',
    fit: 0.92,
  },
];

const INTERVAL = 3000;

interface HeroShowcaseProps {
  mouseX: MotionValue<number>;
  mouseY: MotionValue<number>;
  reduceMotion: boolean;
}

/** posição relativa ao produto ativo, de -2 a 2 */
function relativeOffset(index: number, active: number, total: number) {
  let o = (index - active + total) % total;
  if (o > total / 2) o -= total;
  return o;
}

// Sem filtro (blur/brilho) no slot ativo: filtro em elemento escalado faz o
// navegador rasterizar a imagem em baixa resolução e ela fica borrada.
const SLOT = {
  0: { x: '0%', scale: 1, opacity: 1, y: '0%' },
  1: { x: '74%', scale: 0.38, opacity: 0.45, y: '-16%' },
  2: { x: '110%', scale: 0.25, opacity: 0, y: '-20%' },
} as const;

/** versão menor para telas comuns, original em alta para telas de alta densidade */
const srcSetFor = (src: string) =>
  `${src.replace('.webp', '-800.webp')} 800w, ${src.replace('.webp', '-1400.webp')} 1400w, ${src} 2400w`;

function slotFor(o: number) {
  const s = SLOT[Math.min(2, Math.abs(o)) as 0 | 1 | 2];
  const sign = o < 0 ? '-' : '';
  return { ...s, x: s.x === '0%' ? '0%' : `${sign}${s.x}` };
}

export function HeroShowcase({ mouseX, mouseY, reduceMotion }: HeroShowcaseProps) {
  const total = PRODUCTS.length;
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const dragStart = useRef<number | null>(null);

  const go = useCallback(
    (dir: number) => setActive((a) => (a + dir + total) % total),
    [total],
  );

  useEffect(() => {
    if (paused || reduceMotion) return;
    const id = window.setTimeout(() => go(1), INTERVAL);
    return () => window.clearTimeout(id);
  }, [active, paused, reduceMotion, go]);

  // leve giro 3D do produto em destaque seguindo o mouse
  const rotateY = useTransform(mouseX, (v) => v * -0.9);
  const rotateX = useTransform(mouseY, (v) => v * 0.9);

  const current = PRODUCTS[active];

  return (
    <div
      className="relative mx-auto w-full max-w-[560px] select-none"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onPointerDown={(e) => {
        dragStart.current = e.clientX;
      }}
      onPointerUp={(e) => {
        if (dragStart.current === null) return;
        const dx = e.clientX - dragStart.current;
        dragStart.current = null;
        if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
      }}
      role="region"
      aria-roledescription="vitrine"
      aria-label="Produtos das fábricas representadas"
    >
      {/* Palco */}
      <div className="relative aspect-[5/4] w-full [perspective:1200px] sm:aspect-[4/3] md:aspect-square">
        {/* Pedestal iluminado */}
        <div className="pointer-events-none absolute inset-x-[14%] bottom-[9%] h-[18%]" aria-hidden="true">
          <div className="absolute inset-0 rounded-[50%] bg-[radial-gradient(closest-side,rgba(120,190,230,0.38),rgba(40,94,123,0.18)_60%,transparent)] blur-md" />
          <div className="absolute inset-x-[8%] inset-y-[18%] rounded-[50%] border border-[#A8D1E7]/35 shadow-[0_0_40px_rgba(120,190,230,0.25),inset_0_0_30px_rgba(120,190,230,0.18)]" />
          <div className="hero-pedestal-ring absolute inset-x-[20%] inset-y-[32%] rounded-[50%] border border-[#A8D1E7]/25" />
        </div>

        {PRODUCTS.map((product, index) => {
          const o = relativeOffset(index, active, total);
          const slot = slotFor(o);
          const isActive = o === 0;
          return (
            <motion.button
              key={product.src}
              type="button"
              tabIndex={Math.abs(o) === 1 ? 0 : -1}
              aria-label={isActive ? product.name : `Ver ${product.name}`}
              aria-hidden={Math.abs(o) > 1}
              onClick={() => !isActive && go(o)}
              className={`absolute inset-x-[16%] top-[4%] bottom-[18%] flex items-end justify-center outline-none ${isActive ? 'cursor-default' : 'cursor-pointer'} focus-visible:ring-2 focus-visible:ring-[#A8D1E7]/60 rounded-3xl`}
              initial={false}
              animate={slot}
              transition={
                reduceMotion
                  ? { duration: 0 }
                  : { type: 'spring', stiffness: 90, damping: 18, mass: 0.9 }
              }
              style={{ zIndex: 30 - Math.abs(o) * 10, pointerEvents: Math.abs(o) > 1 ? 'none' : 'auto' }}
            >
              <motion.div
                className="flex h-full w-full items-end justify-center"
                style={isActive && !reduceMotion ? { rotateY, rotateX } : undefined}
              >
                <div
                  className={`flex h-full w-full items-end justify-center ${isActive ? 'hero-float' : ''}`}
                  style={{ animationDuration: '6s' }}
                >
                  <img
                    src={product.src.replace('.webp', '-800.webp')}
                    srcSet={srcSetFor(product.src)}
                    sizes="(min-width: 768px) 480px, 85vw"
                    alt=""
                    decoding="async"
                    draggable={false}
                    fetchPriority={index === 0 ? 'high' : 'auto'}
                    loading="eager"
                    className="h-auto w-auto object-contain [filter:drop-shadow(0_26px_28px_rgba(2,10,18,0.55))_drop-shadow(0_4px_8px_rgba(2,10,18,0.35))]"
                    style={{ maxWidth: `${product.fit * 100}%`, maxHeight: `${product.fit * 100}%` }}
                  />
                </div>
              </motion.div>
            </motion.button>
          );
        })}
      </div>

      {/* Nome do produto + indicadores */}
      <div className="relative -mt-[4%] flex flex-col items-center gap-3 text-center">
        <div className="flex min-h-[52px] w-full items-start justify-center px-4" aria-live="polite">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={current.src}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.28 }}
            >
              <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[#A8D1E7]">
                {current.brand}
                <span className="mx-2 text-white/30" aria-hidden="true">·</span>
                <span className="text-[#C3D9E6]/80">{current.model}</span>
              </p>
              <p className="mt-1.5 text-balance font-display text-[15px] font-semibold leading-snug text-white sm:text-[17px]">
                {current.name}
              </p>
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="flex items-center gap-1.5" role="tablist" aria-label="Escolher produto">
          {PRODUCTS.map((product, index) => (
            <button
              key={product.src}
              type="button"
              role="tab"
              aria-selected={index === active}
              aria-label={product.name}
              onClick={() => setActive(index)}
              className="group relative h-6 w-7 sm:w-9"
            >
              <span className="absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 overflow-hidden rounded-full bg-white/15 transition-colors group-hover:bg-white/30">
                {index === active && (
                  <motion.span
                    key={`${active}-${paused}`}
                    className="absolute inset-y-0 left-0 rounded-full bg-[#A8D1E7]"
                    initial={{ width: paused || reduceMotion ? '100%' : '0%' }}
                    animate={{ width: '100%' }}
                    transition={{ duration: paused || reduceMotion ? 0 : INTERVAL / 1000, ease: 'linear' }}
                  />
                )}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
