/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { Toaster, toast } from 'sonner';
import { type BrandId, type ProductLine } from './data/cluisData';
import {
  addQuoteLineItem,
  clearLegacySavedQuoteData,
  DEFAULT_QUOTE_DRAFT,
  type B2BQuoteDraft,
} from './utils/quoteLogic';
import { TopBar } from './components/TopBar';
import { HeroSection } from './components/HeroSection';
import { ProductCarouselSection } from './components/ProductCarouselSection';
import { BrandsSection } from './components/BrandsSection';
import { BrandMarqueeStrip } from './components/BrandMarqueeStrip';
import { RegionMapSection } from './components/RegionMapSection';
import { QuoteSection } from './components/QuoteSection';
import { AboutSection } from './components/AboutSection';
import { FaqAndContactSection } from './components/FaqAndContactSection';
import { LineDetailModal } from './components/LineDetailModal';
import { CommercialChatWidget } from './components/CommercialChatWidget';
import { scrollToSectionId, useSmoothScroll } from './hooks/useSmoothScroll';

export default function App() {
  useSmoothScroll();

  const [activeCarouselBrand, setActiveCarouselBrand] = useState<BrandId>('roma');
  const [inspectedLine, setInspectedLine] = useState<ProductLine | null>(null);
  const [quoteDraft, setQuoteDraft] = useState<B2BQuoteDraft>(DEFAULT_QUOTE_DRAFT);

  // Ensure no legacy company data remains stored in the browser
  useEffect(() => {
    clearLegacySavedQuoteData();
  }, []);

  const scrollToSection = (sectionId: string) => {
    scrollToSectionId(sectionId);
  };

  const handleUpdateDraft = (patch: Partial<B2BQuoteDraft>) => {
    setQuoteDraft((prev) => ({ ...prev, ...patch }));
  };

  const handleResetDraft = () => {
    setQuoteDraft(DEFAULT_QUOTE_DRAFT);
    toast('Proposta de cotação limpa.');
  };

  const handleExploreBrandInCarousel = (brandId: BrandId) => {
    setActiveCarouselBrand(brandId);
    scrollToSection('produtos');
  };

  const handleRequestQuoteForLine = (line: ProductLine) => {
    setInspectedLine(null);
    setQuoteDraft((prev) => {
      const nextBrands = prev.selectedBrands.includes(line.brandId)
        ? prev.selectedBrands
        : [...prev.selectedBrands, line.brandId];
      const nextItems = addQuoteLineItem(prev.quoteItems, line.name);

      return {
        ...prev,
        selectedBrands: nextBrands,
        quoteItems: nextItems,
      };
    });
    toast.success(`${line.name} adicionada à cotação.`);
    window.setTimeout(() => scrollToSection('cotacao'), 120);
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen w-full overflow-x-clip bg-white text-[#1C2E3A]">
        <a
          href="#conteudo-principal"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-sm focus:bg-[#0D2534] focus:px-4 py-2 text-sm font-semibold text-white"
        >
          Pular para o conteúdo principal
        </a>

        <Toaster
          position="bottom-left"
          toastOptions={{
            style: {
              fontFamily: '"Plus Jakarta Sans", sans-serif',
              borderColor: '#CFD9E1',
              color: '#0D2534',
            },
          }}
        />

        <TopBar />

        <main id="conteudo-principal" className="w-full min-w-0">
          <HeroSection />

          <ProductCarouselSection
            activeBrand={activeCarouselBrand}
            onSelectBrand={setActiveCarouselBrand}
            onInspectLine={setInspectedLine}
          />

          <BrandsSection
            onExploreBrandInCarousel={handleExploreBrandInCarousel}
          />

          <RegionMapSection />

          <BrandMarqueeStrip />

          <QuoteSection
            draft={quoteDraft}
            onDraftChange={handleUpdateDraft}
            onResetDraft={handleResetDraft}
          />

          <AboutSection />

          <FaqAndContactSection />
        </main>

        <LineDetailModal
          line={inspectedLine}
          onClose={() => setInspectedLine(null)}
          onRequestQuoteForLine={handleRequestQuoteForLine}
        />

        <CommercialChatWidget />
      </div>
    </MotionConfig>
  );
}
