import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  motion,
  useInView,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from 'framer-motion';
import {
  computeStaggeredScrollWindow,
  DEFAULT_MOBILE_FADE_UP_OFFSET,
  isMobileMotionViewport,
  MOBILE_MOTION_MAX_WIDTH,
} from '../utils/mobileScrollMotion';
import { FLUID_EASE } from './MotionPrimitives';

function useIsMobileViewport(): boolean {
  const [isMobile, setIsMobile] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return isMobileMotionViewport(window.innerWidth);
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia(`(max-width: ${MOBILE_MOTION_MAX_WIDTH}px)`);
    const update = () => setIsMobile(mq.matches);
    update();
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', update);
      return () => mq.removeEventListener('change', update);
    }
    mq.addListener(update);
    return () => mq.removeListener(update);
  }, []);

  return isMobile;
}

interface MobileScrollStaggerContextValue {
  progress: MotionValue<number>;
  mobileScrollActive: boolean;
  prefersReducedMotion: boolean;
  totalItems: number;
  yOffset: number;
}

const MobileScrollStaggerContext =
  createContext<MobileScrollStaggerContextValue | null>(null);

interface MobileScrollStaggerGroupProps {
  children: ReactNode;
  totalItems: number;
  className?: string;
  yOffset?: number;
  role?: string;
  'aria-label'?: string;
  'data-testid'?: string;
}

/**
 * Scroll-linked staggered fade-up orchestrator for mobile devices (< 768px)
 * powered by Framer Motion useScroll + useSpring + useTransform.
 * Non-overlapping monotonic stagger windows guarantee cards never collide
 * while transitioning into view.
 */
export function MobileScrollStaggerGroup({
  children,
  totalItems,
  className = '',
  yOffset = DEFAULT_MOBILE_FADE_UP_OFFSET,
  role,
  'aria-label': ariaLabel,
  'data-testid': dataTestId,
}: MobileScrollStaggerGroupProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const prefersReducedMotion = Boolean(useReducedMotion());
  const isMobile = useIsMobileViewport();

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start 96%', 'end 62%'],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    mass: 0.45,
  });

  const mobileScrollActive = isMobile && !prefersReducedMotion;

  const contextValue = useMemo<MobileScrollStaggerContextValue>(
    () => ({
      progress: smoothProgress,
      mobileScrollActive,
      prefersReducedMotion,
      totalItems,
      yOffset,
    }),
    [smoothProgress, mobileScrollActive, prefersReducedMotion, totalItems, yOffset],
  );

  return (
    <MobileScrollStaggerContext.Provider value={contextValue}>
      <div
        ref={containerRef}
        role={role}
        aria-label={ariaLabel}
        data-testid={dataTestId}
        data-mobile-scroll-stagger={mobileScrollActive ? 'active' : 'inactive'}
        className={`relative ${className}`}
      >
        {children}
      </div>
    </MobileScrollStaggerContext.Provider>
  );
}

interface MobileScrollStaggerItemProps {
  children: ReactNode;
  index: number;
  className?: string;
}

/**
 * Individual staggered fade-up item driven by its parent MobileScrollStaggerGroup's
 * useScroll progress on mobile (< 768px) and clean subtle viewport entrance on tablet/desktop.
 */
export function MobileScrollStaggerItem({
  children,
  index,
  className = '',
}: MobileScrollStaggerItemProps) {
  const ctx = useContext(MobileScrollStaggerContext);
  const fallbackRef = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress: fallbackProgress } = useScroll({
    target: fallbackRef,
    offset: ['start 96%', 'end 65%'],
  });

  const progress = ctx?.progress ?? fallbackProgress;
  const totalItems = ctx?.totalItems ?? 3;
  const yOffset = ctx?.yOffset ?? DEFAULT_MOBILE_FADE_UP_OFFSET;
  const mobileScrollActive = ctx?.mobileScrollActive ?? false;
  const prefersReducedMotion = ctx?.prefersReducedMotion ?? false;

  const windowRange = useMemo(
    () => computeStaggeredScrollWindow(index, totalItems, yOffset),
    [index, totalItems, yOffset],
  );

  const opacity = useTransform(
    progress,
    [windowRange.start, windowRange.end],
    [0, 1],
  );
  const y = useTransform(
    progress,
    [windowRange.start, windowRange.end],
    [windowRange.yOffset, 0],
  );

  if (prefersReducedMotion) {
    return <div className={`min-w-0 ${className}`}>{children}</div>;
  }

  if (mobileScrollActive) {
    return (
      <motion.div
        ref={fallbackRef}
        style={{ opacity, y }}
        data-stagger-index={index}
        className={`min-w-0 will-change-transform ${className}`}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      ref={fallbackRef}
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.42, delay: index * 0.06, ease: FLUID_EASE }}
      data-stagger-index={index}
      className={`min-w-0 ${className}`}
    >
      {children}
    </motion.div>
  );
}

interface SpotlightSurfaceProps {
  children: ReactNode;
  className?: string;
  tone?: 'dark' | 'light';
}

/**
 * Lightweight GPU-only container surface (zero layout-reading mousemove handlers).
 */
export function SpotlightSurface({
  children,
  className = '',
}: SpotlightSurfaceProps) {
  return <div className={className}>{children}</div>;
}

interface SectionRevealProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  yOffset?: number;
}

/**
 * Editorial bi-directional scroll reveal powered by Framer Motion + useInView.
 * Smoothly fades and lifts content as the user scrolls down OR back up the page.
 */
export function SectionReveal({
  children,
  className = '',
  delay = 0,
  yOffset = 22,
}: SectionRevealProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const isInView = useInView(ref, {
    once: false,
    amount: 0.12,
  });

  if (prefersReducedMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: yOffset }}
      animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: yOffset }}
      transition={{ duration: 0.46, delay, ease: FLUID_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface BlurRevealProps {
  children: ReactNode;
  className?: string;
  delay?: number;
}

/**
 * Bi-directional GPU-composited opacity + micro-translate reveal driven by useInView.
 */
export function BlurReveal({
  children,
  className = '',
  delay = 0,
}: BlurRevealProps) {
  return (
    <SectionReveal className={className} delay={delay} yOffset={16}>
      {children}
    </SectionReveal>
  );
}

interface CountUpMetricProps {
  target: number;
  suffix?: string;
  durationMs?: number;
}

/**
 * Crisp tabular number roll-up triggered when entering viewport.
 */
export function CountUpMetric({
  target,
  suffix = '',
  durationMs = 700,
}: CountUpMetricProps) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const isInView = useInView(ref, { once: true, amount: 0.4 });
  const [value, setValue] = useState<number>(target);

  useEffect(() => {
    if (!isInView) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      setValue(target);
      return;
    }

    let rafId = 0;
    const start = performance.now();

    const tick = (now: number) => {
      const elapsed = Math.max(0, now - start);
      const progress = Math.min(elapsed / durationMs, 1);
      const eased = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
      setValue(Math.round(target * eased));
      if (progress < 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    setValue(0);
    rafId = window.requestAnimationFrame(tick);

    return () => window.cancelAnimationFrame(rafId);
  }, [isInView, target, durationMs]);

  return (
    <span ref={ref} className="tabular-nums">
      {value}
      {suffix}
    </span>
  );
}
