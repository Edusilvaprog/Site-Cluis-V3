# Relatório: a skill "find-skills" da Vercel

29/11/2026. Vídeo analisado: @oreidosites no TikTok ("Essa é a melhor skill do Claude Code"). O texto que aparece na tela do vídeo é o arquivo da skill **find-skills**, do repositório oficial da Vercel (`vercel-labs/skills`).

## Resposta curta

**Sim, é útil, mas como "buscador", não como melhoria direta do site.** A find-skills não melhora o site sozinha. Ela ajuda a **encontrar** outras skills no diretório [skills.sh](https://skills.sh), que tem mais de 1,5 milhão de instalações registradas. É a skill mais instalada do diretório (4,6 milhões).

O valor real está nas skills que ela encontra. Testei a busca com os temas do site da Cluis e separei abaixo as que valem a pena.

---

## 1. Como a find-skills funciona

1. Você pede algo como "tem alguma skill para melhorar o SEO do site?".
2. O Claude usa a ferramenta `npx skills find seo`, que pesquisa no skills.sh.
3. Ele confere a qualidade antes de indicar. A própria skill manda:
   - preferir mais de 1 mil instalações;
   - preferir fontes oficiais (Vercel, Anthropic, Microsoft);
   - desconfiar de repositórios com menos de 100 estrelas.
4. Ele mostra as opções e, se você aprovar, instala com `npx skills add dono/repositorio@skill`.

**Ponto de atenção:** o vídeo e a skill sugerem instalar com `-g -y`. O `-g` instala para todos os projetos do computador e o `-y` instala **sem perguntar**. Para este projeto, é melhor instalar **sem** essas opções, para a skill ficar só na pasta do site (`.claude/skills`) e você ver o que entra.

---

## 2. Skills encontradas para o site da Cluis

Busquei por: SEO, copy, acessibilidade, desempenho, Tailwind, celular, imagens e landing page.

### Recomendo instalar

| Skill | De quem | Instalações | Para que serve no site da Cluis |
|---|---|---|---|
| **web-design-guidelines** | Vercel (oficial) | 920 mil | Revisa a interface item por item: botões, formulários, foco do teclado, contraste, textos alternativos de imagem e comportamento no celular. As regras vêm junto com a skill, sem baixar nada na hora. Combina com o que o relatório anterior apontou (botões pequenos, letras pequenas) |
| **vercel-react-best-practices** | Vercel (oficial) | 943 mil | 70 regras de desempenho para React. As de tamanho do código (carregar só quando precisa, evitar importações pesadas) servem direto para deixar o site mais leve. Parte das regras é só para Next.js, e este site não usa Next.js |
| **seo** | Addy Osmani (engenheiro do Google Chrome) | 59 mil | Revisa título, descrição, dados para o Google e compartilhamento no WhatsApp. O site é de página única e precisa ser achado por "representante Soprano Baixada Santista" |
| **accessibility** | Addy Osmani | 76 mil | Acessibilidade com base nas regras oficiais (WCAG). Dá para usar no lugar da web-design-guidelines ou junto com ela |
| **performance** ou **core-web-vitals** | Addy Osmani | — | Mede a velocidade de verdade (as notas que o Google usa) em vez de só olhar o código |

### Pode ser útil, com ressalvas

| Skill | Instalações | Ressalva |
|---|---|---|
| **copywriting** (coreyhaines31/marketingskills) | 271 mil | É em inglês e pensada para marketing de software. Para os textos em português, a `humanizar`, que já está instalada, serve melhor |
| **seo-audit** (coreyhaines31/marketingskills) | 270 mil | Parecida com a do Addy Osmani. Escolha uma das duas |
| **web-perf** (Cloudflare) | 141 mil | Boa, mas repete o que a `performance` do Addy Osmani já cobre |

### Não recomendo agora

| Skill | Por quê |
|---|---|
| **impeccable** (pbakaus, 445 mil) | É bem avaliada para design, mas na primeira vez **baixa e roda um programa** no computador. Só vale depois de conferir o programa com calma |
| **design-taste-frontend** (taste-skill, 842 mil) | Avaliada no relatório anterior. Roda um script ao fim de cada resposta e tem regras que não servem a um site comercial real |
| **deploy-to-vercel** / **vercel-optimize** | Só servem se o site for hospedado na Vercel. Hoje o site usa um servidor Express próprio (`server.ts`), que não roda na Vercel sem adaptação |
| **writing-guidelines** (Vercel) | É em inglês e busca as regras na internet a cada uso |

---

## 3. Como usar neste projeto

### Opção A: eu instalo (recomendado)

Eu baixo, leio o conteúdo de cada skill e copio só o que é texto para `.claude/skills/`, do mesmo jeito que fiz com humanizar, humanizer e frontend-design. Nada roda sozinho.

### Opção B: você instala pelo terminal

Rode na pasta do site, **sem** `-g -y`:

```powershell
npx skills add vercel-labs/agent-skills@web-design-guidelines
```

```powershell
npx skills add vercel-labs/agent-skills@vercel-react-best-practices
```

```powershell
npx skills add addyosmani/web-quality-skills@seo
```

```powershell
npx skills add addyosmani/web-quality-skills@accessibility
```

O `npx skills` é a ferramenta oficial da Vercel. Ela pergunta em qual programa instalar; escolha Claude Code.

### Depois de instaladas: o que pedir

| Pedido | Skill usada | O que acontece |
|---|---|---|
| "Revise a interface do site com as diretrizes da Vercel" | web-design-guidelines | Lista de problemas com arquivo e linha (ex.: `QuoteSection.tsx:720 botão sem nome acessível`) |
| "Deixe o site mais leve seguindo as boas práticas de React" | vercel-react-best-practices | Corta código pesado e faz partes carregarem só quando necessário |
| "Audite o SEO do site" | seo | Ajusta título, descrição, dados de empresa local para o Google e prévia no WhatsApp |
| "Revise a acessibilidade" | accessibility | Contraste, tamanho de toque, leitura por leitor de tela |
| "Ache uma skill para X" | find-skills | Pesquisa no skills.sh e mostra as opções com nota de confiança |

### Ordem sugerida

1. **web-design-guidelines + accessibility.** Corrige o que o relatório anterior já apontou: botões e letras pequenas no celular.
2. **vercel-react-best-practices.** Mais leveza.
3. **seo.** Para o site ser encontrado quando for publicado.
4. **humanizar.** Revisão final de todos os textos.

---

## 4. Vale instalar a própria find-skills?

**Opcional.** Eu já consigo pesquisar o skills.sh sem ela, como fiz neste relatório. A vantagem é que ela fica sempre disponível nas próximas sessões, então basta perguntar "tem skill para…?". É só um arquivo de texto e não roda nada sozinha.

## Fontes

- [skills.sh: ranking de skills](https://skills.sh)
- [vercel-labs/skills (find-skills)](https://github.com/vercel-labs/skills)
- [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills)
- [addyosmani/web-quality-skills](https://github.com/addyosmani/web-quality-skills)
- [pbakaus/impeccable](https://github.com/pbakaus/impeccable)
- [coreyhaines31/marketingskills](https://github.com/coreyhaines31/marketingskills)
