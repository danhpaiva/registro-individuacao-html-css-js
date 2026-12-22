# Registro — Diário Pessoal de Individuação

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white&color=1e3a2f)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat-square&logo=css3&logoColor=white&color=2f785d)
![Vanilla JS](https://img.shields.io/badge/JavaScript-Vanilla-1e3a2f?style=flat-square&logo=javascript&logoColor=white)
![Zero Dependencies](https://img.shields.io/badge/depend%C3%AAncias-zero-2f785d?style=flat-square)
![Privacidade](https://img.shields.io/badge/privacidade-100%25_local-1e3a2f?style=flat-square)
![Licença MIT](https://img.shields.io/badge/licen%C3%A7a-MIT-2f785d?style=flat-square)

Um caderno de campo pessoal em **HTML5, CSS3 e Vanilla JavaScript puros**, pensado para o registro diário honesto, sóbrio e privado — sequência prática do projeto [Individuação — Reflexões](https://danhpaiva.github.io/individuacao-reflexoes-html-css-js/).

Sem streaks, sem pontos, sem metas e sem clichês de produtividade tóxica. Apenas um espaço silencioso para anotar o que pesa, o que importa e o que se repete ao longo do tempo.

> **Não existe resposta certa ou errada.** Uma linha curta ou *"não sei"* também vale.

---

## O que vem no MVP

### Hoje (registro diário)
- **Seletor de data simples**: abre hoje por padrão e permite navegar/editar dias anteriores.
- **Check-in de estado em 1 clique** *(opcional)*: `Foco`, `Cansaço`, `Tensão`, `Clareza`.
- **Foco do dia**: campo de uma linha — *"O que realmente importa hoje?"*.
- **Pergunta de ancoragem diária**: catálogo curado com **27 prompts** alternando entre **persona**, **sombra** e **limites**, com botão *"Trocar pergunta"* e pista opcional recolhida.
- **Reflexão livre + revisão noturna opcional**: *"O que foi real hoje e o que foi só ruído?"*.
- **Bloco opcional "Decisão ou atrito"**: categoria (`Trabalho`, `Dinheiro`, `Limites`, `Relacionamentos`), escolha feita e motivo real por trás dela.
- **Auto-save discreto**: debounce de `250ms` + flush imediato em `blur` e `pagehide`, com status acessível (`aria-live="polite"`).

### Histórico
- **Lista cronológica** das entradas salvas, com clique para abrir e editar qualquer dia.
- **Filtros objetivos**: por **mês**, por **estado** e toggle **Apenas decisões / atritos**.
- **Busca por palavra-chave ao vivo**, ignorando acentos e maiúsculas/minúsculas.
- **Card "Neste dia no passado"**: exibido apenas quando existem registros no mesmo dia do mês em meses ou anos anteriores.

### Backup, portabilidade e privacidade
- **Exportar `.json`**: backup completo versionado (`registro-individuacao:v1`).
- **Importar `.json`**: validação rigorosa de schema, tipos, datas e chaves permitidas, com opção de **mesclar** (mantendo o registro mais recente em datas repetidas) ou **substituir tudo** — confirmação na própria interface.
- **Exportar `.md`**: Markdown limpo com cabeçalhos por data, pronto para Obsidian ou Notion.
- **Imprimir / Salvar PDF**: folha de estilos `@media print` dedicada.
- **Exclusão segura**: apagar o dia atual ou limpar todos os registros sempre exige confirmação em duas etapas na própria UI (com suporte a `Esc`).

---

## Estrutura de arquivos

```text
registro-individuacao-html-css-js/
├── index.html
├── LICENSE
├── README.md
├── .gitignore
├── .github/
│   └── workflows/
│       ├── ci.yml          # Valida arquivos, sintaxe JS, HTML, referências e segurança
│       └── deploy.yml      # Publica no GitHub Pages (apenas branch main + manual)
└── src/
    ├── css/
    │   ├── tokens.css      # Paleta claro/escuro (WCAG AA/AAA), tipografia e espaçamentos
    │   ├── base.css        # Reset, luz ambiente, foco acessível e reduced-motion
    │   ├── layout.css      # Header fixo, abas internas, footer e responsividade
    │   └── components.css  # Cartões, prompt, editor, histórico, backup e @media print
    └── js/
        ├── theme.js        # Tema claro/escuro persistido e sincronizado entre abas
        ├── prompts.js      # Catálogo curado de 27 prompts (persona, sombra, limites)
        ├── storage.js      # CRUD em localStorage versionado, fallback em memória e busca
        ├── export.js       # Exportação .json/.md e importação .json validada
        ├── app.js          # Interface reativa via DOM APIs seguras (createElement/textContent)
        └── main.js         # Inicialização limpa via DOMContentLoaded
```

---

## Arquitetura de privacidade e segurança

- **100% client-side**: nenhuma requisição de dados, telemetria, analytics ou envio para servidores externos. A única referência externa opcional é o carregamento não bloqueante das fontes `Inter` e `Lexend` (Google Fonts).
- **Armazenamento isolado (`src/js/storage.js`)**: chave versionada `registro-individuacao:v1` no `localStorage`, preparada para evolução futura para `IndexedDB`, com **fallback automático em memória** caso o armazenamento esteja bloqueado e aviso claro na interface.
- **Sincronização entre abas**: escuta eventos `storage` para atualizar tema e registros entre abas abertas do mesmo navegador.
- **Renderização segura**: todo conteúdo do usuário é inserido exclusivamente com `document.createElement` e `textContent` — zero uso de `innerHTML`, `outerHTML`, `insertAdjacentHTML` ou `document.write`.
- **Acessibilidade**: contraste WCAG AA/AAA nos modos claro e escuro (incluindo estados de confirmação `.is-confirming`), `skip-to-content`, `outline` em `:focus-visible` e `forced-colors`, navegação de abas por teclado, `aria-live="polite"` para feedbacks e suporte a `prefers-reduced-motion`.

---

## Como usar localmente

Como o projeto não usa frameworks, bundlers nem ES Modules (`type="module"`), você pode abri-lo de duas formas:

1. **Diretamente no navegador**: abra o arquivo `index.html` via `file://`.
2. **Com um servidor local simples** (opcional):
   ```bash
   python3 -m http.server 8000
   ```
   E acesse `http://localhost:8000`.

### Publicação no GitHub Pages

O workflow `.github/workflows/deploy.yml` publica o repositório automaticamente quando há push na branch `main` (ou via execução manual em `workflow_dispatch`). Basta habilitar **Settings → Pages → Build and deployment → Source: GitHub Actions**.

---

## CI/CD

- **CI (`.github/workflows/ci.yml`)**: roda em `push` e `pull_request` para `main` e `develop`, verificando presença dos arquivos obrigatórios, `node --check` em todos os arquivos JS, estrutura do `index.html`, integridade das referências relativas, IDs únicos e ausência de sinks inseguros.
- **Deploy (`.github/workflows/deploy.yml`)**: publica os arquivos estáticos diretamente no GitHub Pages.

---

## Nota de cuidado

Este projeto é um caderno de reflexão pessoal e **não substitui psicoterapia nem acompanhamento médico**. Se você estiver passando por um momento difícil, procure apoio profissional ou humano.

No Brasil, o **CVV (Centro de Valorização da Vida)** oferece atendimento gratuito e sigiloso 24h por dia:
- Telefone: **[188](tel:188)**
- Chat e informações: **[cvv.org.br](https://cvv.org.br/)**

---

## Projeto relacionado

- **[Individuação — Reflexões](https://danhpaiva.github.io/individuacao-reflexoes-html-css-js/)** — leitura e reflexões conceituais que originaram este caderno prático.

---

## Licença

Distribuído sob a licença **MIT**. Consulte [LICENSE](LICENSE) para mais detalhes.
