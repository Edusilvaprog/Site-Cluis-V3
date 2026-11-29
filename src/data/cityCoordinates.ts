// Coordenadas aproximadas (centro do município) das 32 cidades atendidas.
// Fonte: OpenStreetMap / Nominatim, consultado uma vez em 29/11/2026.
// Ficam fixas no código para o site não depender de nenhuma API em tempo real.
export const CITY_COORDINATES: Record<string, { lat: number; lon: number }> = {
  // Baixada Santista
  Bertioga: { lat: -23.8486, lon: -46.1396 },
  Cubatão: { lat: -23.8842, lon: -46.4213 },
  Guarujá: { lat: -23.9509, lon: -46.2386 },
  Itanhaém: { lat: -24.1833, lon: -46.7896 },
  Mongaguá: { lat: -24.0959, lon: -46.6234 },
  Peruíbe: { lat: -24.3218, lon: -46.9977 },
  'Praia Grande': { lat: -24.009, lon: -46.4145 },
  Santos: { lat: -23.9609, lon: -46.3166 },
  'São Vicente': { lat: -23.9664, lon: -46.3861 },
  // Vale do Ribeira
  Apiaí: { lat: -24.5077, lon: -48.8462 },
  'Barra do Chapéu': { lat: -24.4722, lon: -49.0238 },
  'Barra do Turvo': { lat: -24.7564, lon: -48.5057 },
  Cajati: { lat: -24.7272, lon: -48.1078 },
  Cananéia: { lat: -25.0105, lon: -47.9316 },
  Eldorado: { lat: -24.5226, lon: -48.1093 },
  Iguape: { lat: -24.5918, lon: -47.4849 },
  'Ilha Comprida': { lat: -24.8637, lon: -47.7378 },
  Iporanga: { lat: -24.5843, lon: -48.594 },
  Itaoca: { lat: -24.641, lon: -48.841 },
  'Itapirapuã Paulista': { lat: -24.5735, lon: -49.1704 },
  Itariri: { lat: -24.2901, lon: -47.1762 },
  Jacupiranga: { lat: -24.7785, lon: -48.0202 },
  Juquiá: { lat: -24.2135, lon: -47.663 },
  Juquitiba: { lat: -23.9496, lon: -47.0136 },
  Miracatu: { lat: -24.2839, lon: -47.4535 },
  'Pariquera-Açu': { lat: -24.686, lon: -47.8526 },
  'Pedro de Toledo': { lat: -24.1776, lon: -47.1635 },
  Registro: { lat: -24.4945, lon: -47.7971 },
  Ribeira: { lat: -24.6577, lon: -49.0086 },
  'São Lourenço da Serra': { lat: -23.8536, lon: -46.9441 },
  'Sete Barras': { lat: -24.3878, lon: -47.9266 },
  Tapiraí: { lat: -23.9979, lon: -47.5477 },
};

const FALLBACK_CITY = 'Praia Grande';

/** Monta a URL do mapa embutido do OpenStreetMap (gratuito, sem chave de API). */
export function buildOpenStreetMapEmbedUrl(city: string): string {
  const { lat, lon } = CITY_COORDINATES[city] ?? CITY_COORDINATES[FALLBACK_CITY];
  const dLat = 0.07;
  const dLon = 0.1;
  const bbox = [lon - dLon, lat - dLat, lon + dLon, lat + dLat]
    .map((n) => n.toFixed(4))
    .join(',');
  return `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat},${lon}`;
}

/** Link para abrir a cidade no Google Maps (link comum, não precisa de chave). */
export function buildGoogleMapsSearchUrl(city: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${city}, SP`)}`;
}
