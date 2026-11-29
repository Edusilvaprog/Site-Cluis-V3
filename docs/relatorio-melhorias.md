# Relatório do site Cluis V2

29/11/2026. Testado em `http://localhost:3000` no computador, no celular (375 px) e no tablet (768 px).

## Resumo

O site funciona bem nos três tamanhos e não quebra no celular. Nesta rodada:

- corrigi os textos que estavam errados;
- deixei o orçamento só para empresas com CNPJ;
- troquei as imagens da Roma por versões oficiais em alta;
- tirei peças que não eram usadas.

O que ainda deixa o site abaixo do nível "Awwwards" são as **fotos** (Soprano e Carbografite em baixa resolução, produtos sem padrão) e o **texto** (vícios repetidos). Os dois estão listados abaixo.

---

## 1. O que já foi feito

| # | Mudança | Onde |
|---|---|---|
| 1 | **Orçamento só para CNPJ ativo.** O CNPJ deixou de ser opcional. Sem ele, o site não envia o pedido. Se a Receita informar que o CNPJ não está ativo, o envio também é bloqueado | Formulário de orçamento |
| 2 | **Mesma regra em todo lugar.** Banner, "Quem somos", mapa, dúvidas, rodapé e chat com IA agora dizem a mesma coisa: só empresas com CNPJ ativo | Site inteiro |
| 3 | **História da Roma corrigida.** A segunda fábrica fica em **Nazaré da Mata (PE)**, não em Paulista. O texto conta a origem: escovas para calçados em 1989, pincéis em 1994, fábrica em PE em 2012, mais de 600 produtos | Seção das fábricas e chat |
| 4 | **Soprano e Carbografite revisadas** com dados dos sites oficiais. Soprano: fundada em 1954 em Farroupilha, mais de 70 anos, cerca de 5 mil itens. Carbografite: fundada em 1967, oito fábricas em Petrópolis, ISO 9001 desde 2005 | Seção das fábricas |
| 5 | **Logo da Roma em vetor**, o arquivo oficial do site da Roma. Fica nítido em qualquer tela e no PDF | Site e PDF |
| 6 | **Foto da fábrica da Roma em alta**, também do site oficial. A foto antiga mostrava a fábrica de PE com a legenda de Nova Roma do Sul (RS); agora foto e legenda batem | Seção das fábricas |
| 7 | **Site mais leve.** Removi código e bibliotecas sem uso (Firebase, three.js, jsPDF e o módulo de Google Forms). O Google Maps só é baixado quando alguém clica em "Google Maps" | Código |
| 8 | **Botões maiores no celular:** os botões do mapa e os links do rodapé passaram a ter altura mínima de 40 px, mais fáceis de tocar com o dedo | Mapa e rodapé |
| 9 | **Aviso do Google Maps em português.** Antes estava em inglês e falava com o programador | Topo do site |

**Peso do site (código principal):** de 645 KB para 588 KB, ou de 197 KB para 178 KB comprimido (**-10%**).

**Testes:** os 36 testes automáticos passam, a checagem de tipos não acusa erro e o build de produção funciona.

---

## 2. Como o site está hoje

| Item | Situação | Nota |
|---|---|---|
| Estrutura do código | Boa. Textos e dados ficam num arquivo só (`src/data/cluisData.ts`), e cada seção é um arquivo | 8/10 |
| Celular | Funciona, sem rolagem para o lado. A página é longa: cerca de 12 telas de rolagem | 7/10 |
| Tablet | Funciona. As seções empilham bem | 8/10 |
| Velocidade | Boa. Ainda dá para cortar mais (item C2) | 7/10 |
| Fotos | Roma ok. Soprano, Carbografite e produtos precisam de padrão e de resolução maior | 5/10 |
| Textos | Os fatos agora estão certos. O estilo ainda tem vícios (item B1) | 6/10 |
| Relatório PDF | Funciona e chega pelo WhatsApp. Visual ainda não revisado página a página | 6/10 |

---

## 3. O que melhorar, por prioridade

### A. Alta: afeta a imagem da empresa

1. **Fotos da Soprano e da Carbografite em baixa resolução.** Têm 600 px e ficam borradas no celular e no Mac. Os logos também (o da Soprano tem só 50 px de altura). *Como resolver:* pedir às fábricas o logo em vetor e fotos da fábrica, ou eu busco nos sites oficiais, como fiz com a Roma.
2. **Fotos de produto sem padrão.** As 11 linhas usam ângulos, luzes e fundos diferentes. *Como resolver:* refazer todas com o mesmo fundo neutro, o mesmo ângulo e a mesma sombra. Quando houver as fotos de expositores nos clientes, elas entram aqui.
3. **Botão "Gerar proposta (PDF)" não confere os dados.** Ele gera o PDF mesmo sem CNPJ, como uma prévia. O envio pelo WhatsApp já bloqueia. *Decidir:* bloquear também o PDF ou deixar como prévia.
4. **CNPJ com letras.** Desde julho/2026 a Receita emite CNPJ com letras e números. O formulário só aceita números, então uma empresa nova pode não conseguir pedir orçamento. *Como resolver:* adaptar o campo e a consulta.

### B. Média: deixa o site com cara de profissional

1. **Vícios de texto.** Travessões em quase todo parágrafo, títulos com selo em CAIXA ALTA, "giro no balcão" repetido e "proposta executiva" no lugar de "orçamento". *Como resolver:* passar todos os textos pela skill `humanizar`.
2. **Três tipos de letra** (Outfit, Plus Jakarta Sans e IBM Plex Mono). Sites premiados costumam usar uma ou duas. *Como resolver:* reduzir para duas.
3. **Animação em tudo.** Toda seção entra com o mesmo efeito de aparecer. É o padrão de site feito por IA. *Como resolver:* manter uma animação marcante (no banner) e tirar o resto. Isso também deixa o site mais leve.
4. **Página longa no celular** (cerca de 12 telas). *Como resolver:* encurtar o mapa e as fábricas no celular.
5. **Letras pequenas demais no celular.** São 23 textos com menos de 12 px. *Como resolver:* mínimo de 12 px.
6. **Botão flutuante do chat** cobre um pedaço do conteúdo no canto da tela do celular.

### C. Baixa: técnico

1. **Chat com IA e Google Maps precisam das chaves** (arquivo `.env`) para funcionar fora do AI Studio.
2. **O gerador de PDF pesa 1,2 MB.** Ele só carrega quando o formulário está pronto, então não atrasa a abertura do site, mas dá para trocar por um mais leve no futuro.
3. **Dois arquivos de instalação** (`bun.lock` e `package-lock.json`). O `bun.lock` ficou desatualizado. *Decidir:* usar só npm ou só Bun.

---

## 4. A conferir

- **Soprano:** o V1 conta que a empresa começou com acordeões e lista as datas 1968, 1973 e 1982. Não achei isso no site oficial, então tirei esse trecho. Se você tiver a fonte, eu recoloco.
- O texto do Carlos manteve "15 anos de estrada" e "atuação junto à Tramontina", como estava.

---

## 5. Ferramentas instaladas

Ficam em `.claude/skills/`. Só arquivos de texto, sem programas:

- **humanizar** (português): revisa os textos sem mudar fatos;
- **humanizer** (inglês): referência dos padrões de "texto de IA";
- **frontend-design** (Anthropic): orienta o visual para não parecer template.

Para a revisão de celular e velocidade não foi preciso instalar nada: os testes foram feitos no navegador embutido.

## Fontes conferidas

- [Pincéis Roma: Quem somos](https://www.pinceisroma.com.br/quem-somos)
- [Soprano: Quem somos](https://www.soprano.com.br/quem-somos)
- [Carbografite: Quem somos](https://carbografite.com.br/quem-somos.asp)
- [Jornal do Comércio: Soprano unifica unidades](https://www.jornaldocomercio.com/economia/2023/04/1102399-soprano-unifica-unidades-com-foco-na-construcao.html)
