import { useEffect, type RefObject } from 'react';

/**
 * Coloca a classe "is-offscreen" no elemento enquanto ele está fora da tela.
 * O CSS usa essa classe para pausar animações contínuas (hero e faixa de
 * marcas), economizando processamento enquanto o visitante lê outras seções.
 */
export function usePauseOffscreen(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        el.classList.toggle('is-offscreen', !entry.isIntersecting);
      },
      { rootMargin: '120px 0px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);
}
