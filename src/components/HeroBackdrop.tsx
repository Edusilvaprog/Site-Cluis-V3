import { motion, useTransform, type MotionValue } from 'framer-motion';

interface HeroBackdropProps {
  /** posição do mouse no hero, de 0 a 1 */
  lightX: MotionValue<number>;
  lightY: MotionValue<number>;
  reduceMotion: boolean;
}

/**
 * Fundo do hero em camadas, como um estúdio:
 * azul profundo, feixe de luz vindo de cima, piso em perspectiva com grade
 * técnica, curvas de nível da marca, luz que segue o mouse e grão de filme.
 */
export function HeroBackdrop({ lightX, lightY, reduceMotion }: HeroBackdropProps) {
  const left = useTransform(lightX, (v) => `${v * 100}%`);
  const top = useTransform(lightY, (v) => `${v * 100}%`);

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {/* Base: azul profundo com luz suave atrás dos produtos */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_70%_80%_at_76%_46%,#1D4F6C_0%,#0E2E43_38%,#071722_72%)]" />

      {/* Curvas de nível da marca, bem discretas */}
      <div className="hero-contours absolute inset-0" />

      {/* Feixe de luz de estúdio vindo de cima, à direita */}
      <div className="hero-beam absolute -top-[30%] right-[8%] h-[150%] w-[46%]" />

      {/* Piso em perspectiva com grade técnica, andando devagar */}
      <div className="hero-floor-wrap absolute inset-x-0 bottom-0 h-[48%]">
        <div className="hero-floor absolute -inset-x-1/2 bottom-0 h-[200%]" />
      </div>

      {/* Linha do horizonte iluminada */}
      <div className="absolute inset-x-0 bottom-[44%] h-px bg-[linear-gradient(90deg,transparent,rgba(168,209,231,0.35)_55%,rgba(168,209,231,0.5)_76%,transparent)] lg:bottom-[36%]" />

      {/* Luz que segue o mouse */}
      {!reduceMotion && (
        <motion.div
          className="absolute h-[560px] w-[560px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(120,190,230,0.16),transparent)]"
          style={{ left, top }}
        />
      )}

      {/* Escurece a esquerda para o texto ler bem */}
      <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(7,23,34,0.92)_0%,rgba(7,23,34,0.6)_34%,rgba(7,23,34,0)_58%)] max-lg:bg-[linear-gradient(180deg,rgba(7,23,34,0.85)_0%,rgba(7,23,34,0.4)_45%,rgba(7,23,34,0)_70%)]" />

      {/* Vinheta e grão de filme */}
      <div className="absolute inset-0 shadow-[inset_0_0_160px_rgba(0,0,0,0.55)]" />
      <div className="hero-grain absolute inset-0" />
    </div>
  );
}
