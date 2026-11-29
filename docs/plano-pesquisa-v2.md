# Plano de pesquisa e melhorias: Site Cluis V2

Atualizado em 29/11/2026.

Base de comparação: o V1 publicado em cluisrepresentacoes.com.br (o domínio cluisrepresentacao.com.br abre o mesmo site). O V2 é este repositório, rodando em `http://localhost:3000`.

Objetivo: chegar a um site de nível Awwwards sem perder a função principal, que é fazer o lojista pedir orçamento. Para isso: padronizar textos, fotos e relatório PDF e usar referências do segmento e de design.

---

## 1. V1 x V2: o que mudou e o que se perdeu

| Tema | V1 (no ar) | V2 (este repositório) | Decisão |
|---|---|---|---|
| Equipe | Carlos e Eduardo, com a história "Duas gerações no seu atendimento" | Só o Carlos. O Eduardo e o número (13) 99634-2118 sumiram | **Confirmar com você.** A história das duas gerações é o melhor diferencial humano do V1 |
| História das fábricas | Narrativa com datas (Roma 1994 pincéis, 2007, 2012; Soprano: acordeões, 1968, 1973, 1982) | Descrição curta, em tom de catálogo | Voltar a contar a história, em forma mais enxuta |
| Unidade da Roma em PE | "Nazaré da Mata, Pernambuco" | "Paulista (PE)" | **Divergência.** Não achei confirmação na busca; conferir em pinceisroma.com.br |
| Quem pode comprar | "Atendimento a empresas" | O FAQ diz "qualquer empresa ou comprador"; o hero diz "100% faturamento direto no CNPJ"; o chat com IA diz "exclusivo B2B com CNPJ e IE" | **Contradição.** Definir uma regra e usar igual nos três lugares |
| Regiões | "2 regiões de atuação" | "32 municípios" e "atendimento nacional" | Manter o número 32, mais concreto |
| Orçamento | Contato por WhatsApp | Montador com CNPJ/CEP automático, PDF e WhatsApp | Ponto forte do V2, manter |
| Tom do hero | "Os produtos que você procura. Vamos conversar?" (direto, humano) | "Parceria direta da fábrica para o balcão da sua loja." | Juntar a proposta de valor do V2 com a voz do V1 |

---

## 2. Pesquisa de referências do segmento

### 2.1 O que a pesquisa inicial mostrou

- **Os concorrentes diretos quase não aparecem na internet.** As buscas por representantes de materiais de construção, ferragens e tintas na Baixada Santista e no Vale do Ribeira só trouxeram diretórios (oHub, Telelistas, cnpj.biz) e lojas de varejo. Nenhum representante regional tinha site próprio com as marcas listadas. **Isso é uma oportunidade:** um site bem feito já coloca a Cluis à frente na região.
- **As melhores referências de experiência vêm das próprias fábricas e das plataformas B2B**, não de outros representantes:
  - Sites oficiais: pinceisroma.com.br, soprano.com.br, carbografite.com.br e Tramontina (ex-casa do Carlos). Servem como padrão de foto de produto, organização por linha e linguagem técnica.
  - Plataformas de pedido B2B: Mercos (catálogo com pedido mínimo e tabela por cliente) e Gopage (catálogo com pedido pelo WhatsApp). Mostram o que o lojista já está acostumado a usar.
- **Referências de design:** a categoria Business/Corporate do Awwwards. Para indústria, as tendências mais citadas são narrativa guiada pela rolagem, fotografia real de produto e de fábrica e chat de atendimento.

### 2.2 Roteiro da próxima rodada (pesquisa manual + navegador)

| # | Grupo | Como buscar | Meta |
|---|---|---|---|
| 1 | Representantes Roma, Soprano e Carbografite em outras regiões | Páginas "onde comprar" ou "representantes" dos sites das fábricas; Instagram com o nome da marca + "representações" | 5 empresas |
| 2 | Representantes de marcas concorrentes (Atlas, Tigre, Pial Legrand, Tramontina, Pado, Papaiz, Vonder, 3M) | Google Maps e Instagram: "representações" + cidade (Santos, Registro, Sorocaba, Campinas, Curitiba) | 5 empresas |
| 3 | Distribuidores e atacados que vendem para o mesmo lojista | Google Maps em Praia Grande, Santos e Registro | 3 empresas |
| 4 | Sites B2B e industriais premiados | Awwwards (Business/Corporate e Industrial), Behance "industrial website" | 6 referências visuais |
| 5 | Voz do cliente | Conversar com 3 lojistas atendidos: o que pesa na escolha do representante | 3 conversas |

O que anotar de cada empresa: marcas, região, canal de pedido, prova social (clientes, anos, fotos reais), o que fazem melhor que a Cluis e o que dá para adaptar.

| Empresa | Cidade/Região | Marcas | Canal de pedido | Site / Instagram | Destaques | Fraquezas |
|---|---|---|---|---|---|---|
|  |  |  |  |  |  |  |

---

## 3. Ferramentas instaladas no projeto

Ficam em `.claude/skills/`. Revisei o conteúdo antes de instalar e copiei só os arquivos de texto, sem scripts.

| Skill | Origem | Para que serve aqui |
|---|---|---|
| `humanizar` | fabriciotelles/skills (Apache 2.0), adaptação PT-BR do Humanizer | Revisar todos os textos do site, do PDF e do chat para tirar a "cara de IA". Tem trava factual: não muda nomes, números nem promessas |
| `humanizer` | blader/humanizer (MIT), o original em inglês, 4.0.0 | Referência dos padrões (contraste "não é X, é Y", tríades, travessões, exagero) |
| `frontend-design` | anthropics/skills (oficial) | Direção visual: tipografia, paleta e o que evitar para o site não parecer template |

Avaliadas e **não instaladas**:
- `taste-skill` (leonxlnx). Roda um script Node automático ao fim de cada resposta e tem regras que não servem a um site comercial real, como proibir telefone em formato real. Vale ler como referência.
- `claude-skill-awwwards` (tponscr-debug). Projeto pequeno e com pouco uso.

---

## 4. Auditoria do V2

### 4.1 Textos

1. **Contradição sobre quem pode comprar** (ver item 1). É o problema mais sério, porque muda a decisão do cliente.
2. **Mesmas "muletas" em todo o site:**
   - travessões (—) em quase todo parágrafo;
   - " · " separando informações;
   - selos em CAIXA ALTA acima de cada título ("LINHAS REPRESENTADAS", "REPRESENTAÇÃO OFICIAL"...);
   - expressões repetidas: "giro rápido no balcão" e "alto giro no balcão" aparecem várias vezes;
   - "proposta executiva" é jargão: o lojista pede "orçamento".
3. **Três nomes para a mesma coisa:** fábrica, indústria e marca. Fixar "fábrica" para a empresa e "marca" para o logo e o produto.
4. **Aviso do Google Maps em inglês** em [src/App.tsx](../src/App.tsx), e ele fala com o dono do site, não com o cliente. Traduzir ou esconder do público.
5. **O chat com IA** ([server.ts](../server.ts)) tem regras próprias que precisam seguir os mesmos fatos do site. Hoje ele diz "exclusivo B2B", e o FAQ diz o contrário.

**Como corrigir:** criar um guia de voz curto (seção 5) e passar todos os textos de [src/data/cluisData.ts](../src/data/cluisData.ts) e dos componentes pela skill `humanizar`.

### 4.2 Fotos

| Imagem | Tamanho do arquivo | Tamanho na tela | Problema |
|---|---|---|---|
| Fotos das fábricas | 600 px de largura | 386 px | Ficam borradas em telas de alta definição (celular, Mac). Precisam de pelo menos 1200 px |
| Proporção das fotos das fábricas | 600×338, 600×449, 600×387 | Todas cortadas no mesmo quadro | Cada foto é cortada de um jeito. Padronizar em 4:3 |
| Logos Roma, Soprano e Carbografite | Soprano com só 50 px de altura | Até 31 px | Serrilham. Trocar por SVG oficial ou PNG 3x |
| Hero desktop | 1672 px | 1009 px | Pede 2400 px para telas retina |
| Produtos (miniaturas) | 480×320 | 276 px | Ok. Só falta padronizar fundo, sombra e ângulo entre as 11 linhas |

**Padrão proposto:**
- produto em recorte sobre fundo neutro igual para todos, mesma luz e mesmo ângulo de 3/4;
- fábrica em foto real em 4:3;
- formato WebP em 1x e 2x;
- tudo nomeado como `marca-linha-v3.webp`.

### 4.3 Relatório PDF (orçamento)

O PDF é gerado em [src/components/QuotePdfDocument.tsx](../src/components/QuotePdfDocument.tsx) a partir de [src/utils/pdfDocumentData.ts](../src/utils/pdfDocumentData.ts). Ainda falta gerar um PDF de teste e revisar página por página. Itens a padronizar:
- mesma tipografia e cores do site;
- logos em alta resolução;
- dados do solicitante e da Cluis no cabeçalho;
- validade do orçamento;
- texto sem jargão;
- nome do arquivo com a data.

### 4.4 Código sem uso

`GoogleFormsHub.tsx`, `services/googleAuth.ts` e `services/googleFormsApi.ts` não são usados por nenhuma página. Remover para deixar o projeto mais limpo.

---

## 5. Guia de padronização (rascunho)

**Voz.** Carlos falando com o dono da loja: direto, cordial, sem exagero. Frases curtas. Nada de "solução completa", "excelência" ou "parceria de sucesso".

**Glossário:**
- **fábrica** = Roma, Soprano, Carbografite;
- **linha** = grupo de produtos (ex.: Rolos de Pintura);
- **orçamento** = o pedido de preço;
- **lojista** = cliente.

**Números oficiais:**
- 15+ anos;
- 3 fábricas;
- 32 municípios (9 na Baixada Santista e 23 no Vale do Ribeira);
- base em Praia Grande/SP.

**Pontuação:** sem travessão decorativo, sem " · " como separador e sem CAIXA ALTA em selos.

**Tipografia:** hoje são três famílias (Outfit, Plus Jakarta Sans e IBM Plex Mono). Reduzir para no máximo duas.

---

## 6. Etapas

| Fase | O que entra | Resultado |
|---|---|---|
| 1. Decisões | Respostas às perguntas da seção 7 | Fatos e regra comercial fechados |
| 2. Pesquisa | Roteiro 2.2, tabela preenchida e 6 referências visuais | Painel de referências |
| 3. Textos | Guia de voz, revisão com `humanizar`, FAQ e chat alinhados | Todos os textos novos em `cluisData.ts` |
| 4. Fotos | Novas fotos das fábricas, logos vetoriais, fundo padrão nos produtos | Pasta `public/assets/cluis` padronizada |
| 5. Design | Direção visual com `frontend-design`: hero, ritmo das seções, menos cartões iguais e um momento de animação marcante | Nova versão visual em localhost |
| 6. PDF | Novo layout do orçamento seguindo o site | PDF revisado |
| 7. Publicação | Testes, celular, velocidade, SEO | Deploy |

---

## 7. Perguntas para fechar antes de editar

1. O Eduardo volta para o site, com a história das duas gerações e o WhatsApp dele?
2. A unidade da Roma em Pernambuco fica em Nazaré da Mata ou em Paulista?
3. Quem pode comprar: só empresa com CNPJ (e IE?) ou qualquer comprador?
4. Existem fotos reais do Carlos e do Eduardo, das visitas às lojas ou do carro na estrada? São o que mais diferencia a Cluis de um site genérico.
5. As fábricas fornecem logos em vetor (SVG ou PDF) e fotos oficiais em alta?

---

### Fontes consultadas

- [oHub: representação de ferragens e ferramentas](https://www.ohub.com.br/empresas/representacao-de-ferragens-e-ferramentas)
- [Telelistas: material de construção em Santos](https://www.telelistas.net/sp/santos/material+de+construcao)
- [Nação Digital: plataformas de e-commerce B2B 2026](https://nacao.digital/blog/plataforma-de-e-commerce/)
- [Catálogo B2B (Gopage)](https://www.catalogob2b.com.br/)
- [Awwwards: Business/Corporate](https://www.awwwards.com/inspiration_search/business-corporate/)
- [DBS: tendências de site para indústria](https://dbswebsite.com/blog/manufacturing-website-design-trends)
- [blader/humanizer](https://github.com/blader/humanizer)
- [fabriciotelles/skills (humanizar PT-BR)](https://github.com/fabricioctelles/skills)
- [anthropics/skills (frontend-design)](https://github.com/anthropics/skills)
- [leonxlnx/taste-skill](https://github.com/leonxlnx/taste-skill)
- [tponscr-debug/claude-skill-awwwards](https://github.com/tponscr-debug/claude-skill-awwwards)
