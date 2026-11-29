import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { FLUID_EASE } from './MotionPrimitives';

export interface EditorialNavItem {
  index: string;
  id: string;
  href: string;
  label: string;
}

interface EditorialNavDrawerProps {
  open: boolean;
  links: EditorialNavItem[];
  activeSection: string;
  onClose: () => void;
}

/**
 * Simple, clean dropdown navigation menu for mobile & tablet.
 * Tap any section to jump directly and close immediately.
 */
export function EditorialNavDrawer({
  open,
  links,
  activeSection,
  onClose,
}: EditorialNavDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div
          id="editorial-fullscreen-nav"
          data-testid="editorial-fullscreen-nav"
          role="dialog"
          aria-modal="true"
          aria-label="Menu de navegação"
          className="fixed inset-0 z-[45] lg:hidden"
        >
          {/* Click-Outside Soft Dim Veil */}
          <motion.div
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18, ease: FLUID_EASE }}
            onClick={onClose}
            className="fixed inset-0 top-[56px] bg-[#071722]/32 backdrop-blur-[2px] sm:top-[72px]"
          />

          {/* Simple Clean Dropdown Menu Panel */}
          <motion.nav
            data-testid="editorial-slide-panel"
            aria-label="Seções da página"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2, ease: FLUID_EASE }}
            className="fixed inset-x-3 top-[64px] mx-auto max-w-[440px] overflow-hidden rounded-2xl border border-[#C6D7E3] bg-white/98 p-2 shadow-[0_24px_56px_-12px_rgba(7,23,34,0.28)] backdrop-blur-xl sm:inset-x-6 sm:top-[80px] sm:mr-6 sm:ml-auto sm:max-w-[320px]"
          >
            <ul className="flex flex-col gap-0.5">
              {links.map((link) => {
                const isActive = activeSection === link.id;
                return (
                  <li key={link.href}>
                    <a
                      href={link.href}
                      onClick={onClose}
                      aria-current={isActive ? 'page' : undefined}
                      className={`flex min-h-[46px] items-center rounded-xl px-4 py-2.5 text-[14.5px] transition-colors ${
                        isActive
                          ? 'bg-[#EAF3F8] font-bold text-[#0B2231]'
                          : 'font-medium text-[#2A4251] hover:bg-[#F3F8FC] hover:text-[#0B2231]'
                      }`}
                    >
                      {link.label}
                    </a>
                  </li>
                );
              })}
              <li className="mt-1 border-t border-[#E6EFF5] pt-1.5">
                <a
                  href="#contato"
                  onClick={onClose}
                  className="flex min-h-[46px] items-center rounded-xl px-4 py-2.5 text-[14.5px] font-medium text-[#2A4251] transition-colors hover:bg-[#F3F8FC] hover:text-[#0B2231]"
                >
                  Contato
                </a>
              </li>
            </ul>
          </motion.nav>
        </div>
      )}
    </AnimatePresence>
  );
}
