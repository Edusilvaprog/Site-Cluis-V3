export const MOBILE_MOTION_MAX_WIDTH = 767;
export const DEFAULT_MOBILE_FADE_UP_OFFSET = 26;

export interface StaggeredScrollWindow {
  start: number;
  end: number;
  yOffset: number;
}

export interface StaggeredScrollSample {
  opacity: number;
  y: number;
}

/**
 * Mobile-only breakpoint check (< 768px) for scroll-linked staggered fade-up.
 */
export function isMobileMotionViewport(viewportWidth: number): boolean {
  return Number.isFinite(viewportWidth) && viewportWidth <= MOBILE_MOTION_MAX_WIDTH;
}

/**
 * Computes deterministic, non-overlapping scroll-progress windows [start, end]
 * inside [0, 1] for staggered fade-up cards driven by Framer Motion useScroll + useTransform.
 *
 * Invariant: for every item i < j and every scroll progress p in [0, 1],
 * `start[i] < start[j]` and `end[i] < end[j]`, ensuring `y(j, p) >= y(i, p)`.
 * Because item j is already below item i in layout flow, consecutive cards
 * can never collide or overlap during scroll transitions.
 */
export function computeStaggeredScrollWindow(
  index: number,
  totalItems: number,
  yOffset = DEFAULT_MOBILE_FADE_UP_OFFSET,
): StaggeredScrollWindow {
  const safeTotal = Math.max(1, Math.floor(totalItems));
  const safeIndex = Math.min(Math.max(0, Math.floor(index)), safeTotal - 1);
  const safeOffset = Math.max(0, Math.min(40, yOffset));

  if (safeTotal === 1) {
    return { start: 0, end: 0.45, yOffset: safeOffset };
  }

  // Spread item starts across [0, 0.34] and guarantee every item reaches 100%
  // opacity & y=0 by scroll progress <= 0.72 so no card lingers half-faded.
  const maxStartSpread = Math.min(0.34, 0.13 * (safeTotal - 1));
  const step = maxStartSpread / (safeTotal - 1);
  const span = 0.36;

  const start = Number((safeIndex * step).toFixed(4));
  const end = Number(Math.min(0.74, start + span).toFixed(4));

  return {
    start,
    end: end > start ? end : Number(Math.min(1, start + 0.1).toFixed(4)),
    yOffset: safeOffset,
  };
}

/**
 * Pure linear interpolation matching Framer Motion's clamped useTransform(progress, [start, end], ...).
 */
export function evaluateStaggeredScrollSample(
  progress: number,
  windowRange: StaggeredScrollWindow,
): StaggeredScrollSample {
  const clamped = Math.max(0, Math.min(1, progress));
  const denominator = Math.max(0.0001, windowRange.end - windowRange.start);
  const t = Math.max(0, Math.min(1, (clamped - windowRange.start) / denominator));

  return {
    opacity: Number(t.toFixed(4)),
    y: Number((windowRange.yOffset * (1 - t)).toFixed(4)),
  };
}
