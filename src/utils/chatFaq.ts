/**
 * Respostas padrão do assistente da Cluis (aprovadas em docs/assistente-respostas-padrao.md).
 *
 * O servidor tenta primeiro estas respostas (grátis e sem limite). Só quando
 * nenhuma combina é que a pergunta vai para a IA do Cloudflare.
 */
import { BAIXADA_POLYGONS, VALE_POLYGONS } from '../data/mapPolygons';

export interface FaqAnswer {
  id: string;
  answer: string;
  /** mostra o botão "Falar no WhatsApp" abaixo da resposta */
  whatsapp?: boolean;
}

interface FaqEntry extends FaqAnswer {
  /** palavras ou trechos que ativam a resposta (sem acento, minúsculos) */
  keywords: string[];
  /**
   * 3 = assunto que manda na resposta (preço, prazo, pessoa física...)
   * 2 = assunto geral (orçamento, cidades, catálogos...)
   * 1 = produto ou fábrica
   * 0 = saudação e agradecimento (só em mensagens curtas)
   */
  priority: 0 | 1 | 2 | 3;
}

const WHATSAPP = '(13) 99804-5406';

export const FAQ_FALLBACK: FaqAnswer = {
  id: 'nao-sei',
  answer: `Essa eu prefiro não arriscar. O Carlos responde certinho pelo WhatsApp ${WHATSAPP}, de segunda a sexta, das 8h às 18h.`,
  whatsapp: true,
};

const FAQ_ENTRIES: FaqEntry[] = [
  // ---- quem pode comprar ----
  {
    id: 'pessoa-fisica',
    priority: 3,
    keywords: ['pessoa fisica', 'cpf', 'cliente final', 'consumidor final', 'para minha casa', 'uso proprio', 'comprar uma unidade', 'sem cnpj', 'nao tenho cnpj'],
    answer:
      'Trabalhamos só com empresas com CNPJ ativo, então não vendemos para pessoa física. Os produtos das nossas fábricas estão nas lojas de material de construção da sua cidade.',
  },
  {
    id: 'quem-pode-comprar',
    priority: 2,
    keywords: ['quem pode comprar', 'posso comprar', 'vendem para', 'vende para', 'atendem quem', 'atende quem', 'revenda', 'revendedor', 'cnpj', 'lojista'],
    answer:
      'Atendemos somente empresas com CNPJ ativo, como depósitos de material de construção, casas de tintas, ferragens, elétricas, serralherias e lojas agropecuárias. Para pedir orçamento, basta preencher a seção Orçamento aqui no site.',
  },

  // ---- fábricas e produtos ----
  {
    id: 'fabricas',
    priority: 2,
    keywords: ['fabricas', 'fabrica', 'marcas', 'quais empresas', 'representam', 'representa', 'industrias'],
    answer:
      'Representamos 4 fábricas: Roma Pincéis (pintura e acabamento), Soprano (fechaduras, elétrica e ferragens), Carbografite (EPIs, solda e ferramentas) e Pabovi (mangueiras, eletrodutos e conexões). Na seção Fábricas e Catálogos você vê a história e o catálogo de cada uma.',
  },
  {
    id: 'roma',
    priority: 1,
    keywords: ['roma', 'pincel', 'pinceis', 'trincha', 'trinchas', 'rolo', 'rolos', 'desempenadeira', 'espatula', 'bandeja', 'pintura', 'tinta'],
    answer:
      'A Roma Pincéis fabrica trinchas, pincéis, rolos de pintura (lã, microfibra, espuma e textura), desempenadeiras, espátulas e acessórios como bandejas e cabos extensores. O catálogo completo está na seção Fábricas e Catálogos.',
  },
  {
    id: 'soprano',
    priority: 1,
    keywords: ['soprano', 'fechadura', 'fechaduras', 'tomada', 'tomadas', 'interruptor', 'disjuntor', 'disjuntores', 'dobradica', 'cadeado', 'eletrica', 'eletrico', 'puxador', 'corredica'],
    answer:
      'A Soprano fabrica fechaduras mecânicas e digitais, materiais elétricos (disjuntores, DR, DPS e quadros), interruptores e tomadas (linha Brava! Up) e componentes para móveis. Os catálogos de cada linha estão na seção Fábricas e Catálogos.',
  },
  {
    id: 'carbografite',
    priority: 1,
    keywords: ['carbografite', 'epi', 'epis', 'luva', 'luvas', 'oculos', 'capacete', 'solda', 'mascara', 'alicate', 'ferramenta', 'ferramentas', 'trena', 'macarico'],
    answer:
      'A Carbografite fabrica EPIs com Certificado de Aprovação (CA), equipamentos de solda e corte (máscaras automáticas, maçaricos, reguladores) e ferramentas manuais como alicates, trenas e níveis.',
  },
  {
    id: 'pabovi',
    priority: 1,
    keywords: ['pabovi', 'mangueira', 'mangueiras', 'jardim', 'eletroduto', 'eletrodutos', 'cristal', 'trancada', 'pead', 'irrigacao', 'conexao', 'conexoes'],
    answer:
      'A Pabovi fabrica mangueiras de jardim (como a Ouro Antitorção), mangueiras cristal e trançadas, eletrodutos corrugados, tubos PEAD, mangueiras industriais e agrícolas, além de conexões.',
  },
  {
    id: 'maresia',
    priority: 3,
    keywords: ['maresia', 'litoral', 'praia', 'ferrugem', 'enferruja', 'oxidacao', 'oxida', 'inox'],
    answer:
      'Para o litoral, a Soprano tem fechaduras e ferragens com acabamento em inox, que resistem melhor à maresia. O Carlos indica os modelos certos para a sua loja pelo WhatsApp.',
    whatsapp: true,
  },
  {
    id: 'catalogos',
    priority: 2,
    keywords: ['catalogo', 'catalogos', 'pdf', 'lista de produtos', 'ver produtos', 'linha completa'],
    answer:
      'Os catálogos em PDF de cada fábrica estão na seção Fábricas e Catálogos, no botão "Catálogos" ou "Abrir catálogo" de cada uma.',
  },

  // ---- onde atendemos ----
  {
    id: 'cidade-fora',
    priority: 3,
    keywords: ['outra cidade', 'fora da regiao', 'sao paulo capital', 'capital', 'interior', 'outro estado', 'todo o brasil', 'entregam em'],
    answer:
      'Visitamos lojas na Baixada Santista e no Vale do Ribeira, mas empresas com CNPJ ativo de outras cidades também podem pedir orçamento pelo site ou pelo WhatsApp.',
  },
  {
    id: 'cidades',
    priority: 2,
    keywords: ['cidade', 'cidades', 'regiao', 'municipio', 'municipios', 'onde atendem', 'atendem onde', 'atendem minha', 'atende minha', 'baixada', 'vale do ribeira'],
    answer:
      'Visitamos lojas em 32 cidades: as 9 da Baixada Santista (Bertioga, Cubatão, Guarujá, Itanhaém, Mongaguá, Peruíbe, Praia Grande, Santos e São Vicente) e 23 do Vale do Ribeira, como Registro, Cajati, Jacupiranga, Iguape, Juquiá e Miracatu. No mapa da seção Onde Atendemos você confere todas.',
  },
  {
    id: 'visita',
    priority: 3,
    keywords: ['visita', 'visitar', 'visitam', 'ir na loja', 'vir na loja', 'presencial', 'passar na loja'],
    answer: `Sim, o Carlos visita as lojas da Baixada Santista e do Vale do Ribeira para apresentar as linhas, conferir códigos e ajudar na reposição. Para agendar, chame no WhatsApp ${WHATSAPP}.`,
    whatsapp: true,
  },

  // ---- orçamento e pedido ----
  {
    id: 'preco',
    priority: 3,
    keywords: ['preco', 'precos', 'valor', 'valores', 'quanto custa', 'quanto e', 'quanto sai', 'tabela', 'desconto', 'barato'],
    answer:
      'Os preços mudam conforme a fábrica, a quantidade e as condições do pedido, por isso enviamos sempre por orçamento. Monte o seu na seção Orçamento ou chame o Carlos no WhatsApp.',
    whatsapp: true,
  },
  {
    id: 'pedido-minimo',
    priority: 3,
    keywords: ['pedido minimo', 'valor minimo', 'quantidade minima', 'minimo'],
    answer:
      'Cada fábrica tem seu próprio pedido mínimo. Quando o seu orçamento chega, separamos a cotação por fábrica, já dentro dessas regras.',
  },
  {
    id: 'prazo',
    priority: 3,
    keywords: ['prazo', 'entrega', 'quando chega', 'frete', 'demora', 'dias para chegar'],
    answer: 'O prazo depende da fábrica e da sua cidade. O Carlos informa o prazo certo junto com o orçamento.',
  },
  {
    id: 'garantia',
    priority: 3,
    keywords: ['garantia', 'defeito', 'troca', 'trocar', 'assistencia', 'devolucao', 'devolver'],
    answer: `A garantia e as trocas seguem as regras de cada fábrica e de cada produto. O Carlos confirma os detalhes pelo WhatsApp ${WHATSAPP}.`,
    whatsapp: true,
  },
  {
    id: 'estoque',
    priority: 3,
    keywords: ['estoque', 'disponivel', 'disponibilidade', 'tem pronta entrega', 'pronta entrega', 'em falta'],
    answer: `A disponibilidade muda conforme a fábrica e o momento. O Carlos confirma junto com o orçamento ou pelo WhatsApp ${WHATSAPP}.`,
    whatsapp: true,
  },
  {
    id: 'nota-fiscal',
    priority: 3,
    keywords: ['nota fiscal', 'nf', 'nfe', 'boleto', 'boletos', 'faturamento', 'fatura', 'quem fatura', 'faturado'],
    answer:
      'A nota fiscal e os boletos saem direto da fábrica, no CNPJ da sua empresa, sem intermediário. A Cluis acompanha o pedido do orçamento até a entrega.',
  },
  {
    id: 'orcamento',
    priority: 2,
    keywords: ['orcamento', 'cotacao', 'como compro', 'como comprar', 'fazer pedido', 'fazer um pedido', 'comprar', 'pedido'],
    answer:
      'É simples: na seção Orçamento, marque as fábricas e os produtos, preencha os dados da empresa e envie pelo WhatsApp. O Carlos responde com preço e condições de cada fábrica.',
  },

  // ---- contato ----
  {
    id: 'contato',
    priority: 2,
    keywords: ['contato', 'telefone', 'whatsapp', 'zap', 'falar com', 'atendente', 'vendedor', 'representante', 'email', 'e-mail', 'instagram', 'horario', 'carlos'],
    answer: `Fale com o Carlos pelo WhatsApp ${WHATSAPP}, de segunda a sexta, das 8h às 18h. Também atendemos pelo e-mail contato@cluisrepresentacoes.com.br e no Instagram @cluisrep.`,
    whatsapp: true,
  },
  {
    id: 'saudacao',
    priority: 0,
    keywords: ['oi', 'ola', 'bom dia', 'boa tarde', 'boa noite', 'e ai', 'opa', 'tudo bem'],
    answer:
      'Olá! Sou o assistente da Cluis Representações. Posso ajudar com as fábricas, as cidades que atendemos ou como pedir orçamento. O que você precisa?',
  },
  {
    id: 'agradecimento',
    priority: 0,
    keywords: ['obrigado', 'obrigada', 'valeu', 'agradeco', 'brigado', 'show', 'perfeito'],
    answer: `Por nada! Se precisar, é só chamar. Para orçamento, o Carlos atende no WhatsApp ${WHATSAPP}.`,
  },
];

/** minúsculas, sem acento e sem pontuação, com espaços simples nas pontas */
export function normalizeQuestion(text: string): string {
  return ` ${text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9@.\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()} `;
}

const SERVED_CITIES = [...BAIXADA_POLYGONS, ...VALE_POLYGONS].map((c) => ({
  name: c.name,
  region: BAIXADA_POLYGONS.includes(c) ? 'Baixada Santista' : 'Vale do Ribeira',
  key: normalizeQuestion(c.name),
}));

/**
 * Procura a resposta padrão para a última pergunta do cliente.
 * Retorna null quando nenhuma combina (aí a pergunta vai para a IA).
 */
export function matchFaq(question: string): FaqAnswer | null {
  const text = normalizeQuestion(question);
  if (text.trim().length === 0) return null;

  // Cidade atendida citada pelo nome: resposta direta.
  const city = SERVED_CITIES.find((c) => text.includes(c.key));
  const asksPrice = FAQ_ENTRIES.find((e) => e.id === 'preco')!.keywords.some((k) =>
    text.includes(` ${k} `),
  );
  if (city && !asksPrice) {
    return {
      id: 'cidade-atendida',
      answer: `Sim! ${city.name} está na nossa área de visitas, no ${city.region}. O Carlos atende as lojas da cidade e você também pode pedir orçamento pelo site ou pelo WhatsApp ${WHATSAPP}.`,
      whatsapp: true,
    };
  }

  const wordCount = text.trim().split(' ').length;
  let best: { entry: FaqEntry; score: number } | null = null;
  for (const entry of FAQ_ENTRIES) {
    if (entry.priority === 0 && wordCount > 5) continue;
    let hits = 0;
    for (const keyword of entry.keywords) {
      if (text.includes(` ${keyword} `)) hits += keyword.length;
    }
    if (hits === 0) continue;
    const score = entry.priority * 1000 + hits;
    if (!best || score > best.score) best = { entry, score };
  }

  if (!best) return null;
  const { id, answer, whatsapp } = best.entry;
  return { id, answer, whatsapp };
}

/** Texto com as respostas oficiais, para a IA seguir as mesmas informações. */
export const FAQ_KNOWLEDGE = FAQ_ENTRIES.filter((e) => e.priority > 0)
  .map((e) => `- ${e.answer}`)
  .join('\n');
