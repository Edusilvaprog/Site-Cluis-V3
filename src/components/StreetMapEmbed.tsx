import { ExternalLink } from 'lucide-react';
import {
  buildGoogleMapsSearchUrl,
  buildOpenStreetMapEmbedUrl,
} from '../data/cityCoordinates';

interface StreetMapEmbedProps {
  selectedCity: string;
}

/**
 * Mapa de ruas gratuito (OpenStreetMap). Não usa chave de API nem biblioteca
 * extra: é um iframe carregado só quando o visitante abre esta aba.
 */
export function StreetMapEmbed({ selectedCity }: StreetMapEmbedProps) {
  return (
    <div className="relative flex w-full flex-1 flex-col">
      <iframe
        key={selectedCity}
        title={`Mapa de ${selectedCity}`}
        src={buildOpenStreetMapEmbedUrl(selectedCity)}
        loading="lazy"
        referrerPolicy="strict-origin-when-cross-origin"
        className="h-[380px] w-full flex-1 border-0 sm:h-[440px]"
      />
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-[#091D2B] px-3.5 py-2 text-[12px] text-[#B6D0DF] sm:px-5">
        <span>
          Mapa ©{' '}
          <a
            href="https://www.openstreetmap.org/copyright"
            target="_blank"
            rel="noopener noreferrer"
            className="underline hover:text-white"
          >
            colaboradores do OpenStreetMap
          </a>
        </span>
        <a
          href={buildGoogleMapsSearchUrl(selectedCity)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[40px] items-center gap-1.5 font-semibold text-white hover:text-[#A8D1E7]"
        >
          Abrir {selectedCity} no Google Maps
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      </div>
    </div>
  );
}
