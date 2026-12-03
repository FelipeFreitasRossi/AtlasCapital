# Relatório de refatoração — AtlasCapital

**Data:** 03/12/2026 · **Branch:** `refactor/auditoria-completa` · **Ponto de rollback:** commit `818f9de` (branch `main`, intacta)

## Resumo

A auditoria encontrou falhas funcionais graves além das visuais: editar ou apagar ações não funcionava (e a edição
criava duplicatas), usuários que já tinham visto as boas-vindas entravam em loop de recarregamento, a carteira
ficava vazia depois do login, os alertas de todos os usuários eram públicos e compartilhados, e a "previsão"
desenhava um histórico de preços inventado. Tudo isso foi corrigido na origem, junto com a reconstrução do design
system, dos gráficos, da autenticação e da camada de segurança.

**Limitação importante desta execução:** o ambiente não tinha acesso à internet para instalar dependências
(`npm install`/`pip install`). Por isso **não foi possível rodar `vite build`, subir os servidores, nem testar no
navegador**. A validação feita está detalhada na seção 8 — e a seção 10 lista exatamente o que precisa ser
conferido na sua máquina.

---

## 1. Problemas encontrados (por prioridade)

### Críticos (funcionalidade quebrada ou dados expostos)
| # | Problema | Onde |
|---|---|---|
| 1 | O Mongoose devolvia `_id`, mas o frontend usava `stock.id` → editar/apagar chamavam `/stocks/undefined`; **a edição criava uma ação duplicada** | `backend-node/models/Stock.ts`, `App.tsx` |
| 2 | **Loop infinito de recarregamento** para quem já tinha visto o onboarding (`hasSeenOnboarding` começava `false` → redireciona → `window.location.href = "/"` → repete) | `useOnboarding.ts`, `OnboardingPage.tsx` |
| 3 | Carteira buscada uma única vez ao abrir o app (antes do login) → **vazia após o login** até recarregar; e a carteira do usuário anterior permanecia na memória após trocar de conta | `useStocks.ts`, `App.tsx` |
| 4 | **Alertas sem dono e sem autenticação**: qualquer pessoa listava/apagava os alertas de todos; o agendador reavaliava o último retrato de *qualquer* usuário | `backend-python/routers/alerts.py`, `main.py` |
| 5 | **Previsão com dados inventados**: a API gerava 90 dias de "histórico" por passeio aleatório e o gráfico os exibia como preços reais (e mudavam a cada reinício do servidor por causa do `hash()` aleatório do Python) | `routers/forecast.py` |
| 6 | Mensagens de erro de login/cadastro nunca apareciam (o código checava uma classe `AuthError` que o serviço nunca lançava) | `LoginPage.tsx`, `RegisterPage.tsx`, `authService.ts` |
| 7 | Em desenvolvimento, `JWT_SECRET` do `.env` era ignorado (lido antes do `dotenv.config()`) e o segredo padrão público `supersecretkeychangeinprod` era usado; o mesmo padrão existia em produção se a variável faltasse | `backend-node/services/authService.ts`, `server.ts` |
| 8 | `/api/health` respondia 401: o `router.use(authenticate)` montado em `/api` interceptava tudo | `server.ts`, `stockRoutes.ts` |
| 9 | `yahoo-finance2` v4 exporta uma **classe**; o código chamava `.quote()` direto no export, então as cotações provavelmente nunca atualizavam | `marketService.ts` |

### Altos
- Diversificação atribuía **setor inventado** (por hash) a tickers desconhecidos, podendo apontar concentração falsa.
- Simulação: preço era um slider limitado a ±50% do preço atual (para ativo novo, R$ 25–75 fixos); campos zeravam a cada atualização da carteira; venda olhava só o primeiro lançamento do ticker.
- Datas da API Python sem fuso → exibidas 3 horas deslocadas.
- Sem limite de tentativas de login; e-mail sensível a maiúsculas; sem validação de entrada no cadastro e nas ações (IDs inválidos geravam 500).
- CORS `*` com credenciais (inválido) no Python; CORS totalmente aberto no Node.
- Código morto com credencial fixa: usuário `admin@atlascapital.com` com hash de senha no código (router de auth simulado, não registrado).
- `python-jose` (CVE-2024-33663/33664) e dependências pesadas sem uso (pandas, matplotlib, reportlab).
- Gráfico de barras com **ticker duplicado** quando havia mais de uma compra do mesmo ativo.
- Seções animadas com GSAP ScrollTrigger podiam **nunca aparecer** em páginas curtas/monitores grandes; animações JS ignoravam `prefers-reduced-motion`.
- Fonte **Sora** referenciada em todo o CSS mas nunca carregada.
- Tema do calendário só era importado por um componente que não era usado (calendário com cores padrão da biblioteca).

### Médios
- Três seletores diferentes para a mesma função; dois date pickers e um modal de calendário (dois sem uso); outros componentes mortos (Header, PrivateRoute, ScrollToTop, OnboardingScreen, useScrollRestoration); assets do template Vite.
- `window.confirm` para exclusão; modais sem foco preso, sem retorno de foco e com trava de scroll que se desfazia com modais empilhados.
- Sem página 404 (tela em branco); sem estados de erro com "tentar novamente"; tabela larga espremida no celular.
- CSV sem escape (nome com `;` deslocava colunas) e vulnerável a injeção de fórmula; jsPDF/xlsx carregados no bundle inicial.
- 18 `console.log` de depuração, incluindo token e sessão no console.

---

## 2. Problemas corrigidos

Todos os itens da seção 1 foram corrigidos. Destaques por área:

**Autenticação**
- Backend: validação de cadastro (nome, e-mail, senha ≥ 8 com letras e números, limite de 72 bytes do bcrypt) e login; e-mail normalizado com busca sem diferenciar caixa para **contas antigas**; bcrypt custo 12 (hashes antigos de custo 10 continuam válidos); comparação com hash fictício quando o e-mail não existe (sem vazar quais e-mails existem); limite de 10 tentativas/15 min por IP+e-mail e 5 cadastros/h por IP; `issuer`/`audience`/`subject` nos tokens novos (tokens antigos seguem válidos até expirar); `POST /api/auth/refresh`.
- Frontend: sessão aparece na hora e é confirmada em segundo plano; 401 encerra a sessão com aviso; expiração cronometrada; renovação automática perto do vencimento; logout sincronizado entre abas; mostrar/ocultar senha, aviso de Caps Lock, medidor de força, erros por campo vindos do servidor, proteção contra envio duplo; redirecionamento para a página originalmente pedida (com proteção contra open redirect).
- Recuperação de senha **não existia** e não foi simulada (ver seção 9).

**Carteira e dados**
- `id` serializado corretamente; validação completa (ticker, quantidade, preços, data real e não futura); preço digitado respeitado quando não há cotação (`priceSource: "manual"`); limite de 500 lançamentos; cotações com cache, símbolo `.SA` priorizado para tickers da B3 e deduplicação por ticker; cron sem execuções sobrepostas; reconexão ao MongoDB com backoff.

**Alertas**
- Exigem o JWT da API Node (mesmo `JWT_SECRET`) e são isolados por usuário; alertas legados sem dono são preservados no arquivo; duplicatas ativas bloqueadas; reativação de alerta disparado; escrita atômica do arquivo; agendador cruzado removido; verificação a cada minuto pelo app com as cotações mais recentes; uma falha de configuração no Python **não desloga** o usuário.

---

## 3. Arquivos modificados

Totais desde o commit original: **82 adicionados, 101 modificados, 48 removidos** (o primeiro commit da branch só normaliza finais de linha CRLF→LF, sem mudar conteúdo).

**backend-node** — reescritos: `server.ts`, `models/Stock.ts`, `models/User.ts`, `services/authService.ts`, `services/marketService.ts`, `routes/authRoutes.ts`, `routes/stockRoutes.ts`, `middleware/auth.ts`, `types/express.d.ts`, `package.json`. Novos: `config/env.ts`, `lib/validation.ts`, `lib/rateLimiter.ts`, `lib/marketData.ts`, `lib/httpError.ts`, `middleware/security.ts`, `middleware/errorHandler.ts`, `routes/marketRoutes.ts`, `.env.example`, `test/*.test.ts`.

**backend-python** — reescritos: `main.py`, `config.py`, `models/schemas.py`, `models/__init__.py`, `alerts_store.py`, `portfolio_logic.py`, `sectors.py`, `routers/{alerts,forecast,diversification,simulation}.py`, `requirements.txt`, `Dockerfile`. Novos: `security.py`, `dependencies.py`, `forecast_logic.py`, `simulation_logic.py`, `alerts_logic.py`, `requirements-dev.txt`, `.env.example`, `.dockerignore`, `pytest.ini`, `tests/*`. Removidos: `routers/auth.py`, `routers/reports.py`, `services/*` (código morto/duplicado), `data/alerts.json` (cópia vazia não usada), `package-lock.json` (vazio).

**frontend** — praticamente todos os arquivos de `src/` foram reescritos. Novos: `lib/` (http, format, portfolio, csv, jwt, storage + testes), `components/ui/` (design system), `components/charts/`, `components/Brand/`, `context/PortfolioContext.tsx`, hooks (`useInView`, `useReducedMotion`, `useMediaQuery`, `useBodyScrollLock`, `useDocumentTitle`), `PublicOnlyRoute`, `PrivateLayout`, `NotFoundPage`, `WalletPage.module.css`, `ReportsPage.module.css`, `ContentPage.module.css`, `.env.example`, `netlify.toml` (cabeçalhos). Removidos: `CalendarContext`, `CalendarModal`, `DatePicker`, `DatePickerModal`, `StockSelector`, `StockSelectorModal`, `ModalSelector`, `Onboarding/OnboardingScreen` (fundido na página), `Header`, `PrivateRoute`, `ScrollToTop`, `useStocks`, `useScrollRestoration`, `Dashboard` (substituído por `charts/`), `App.css`, `App.module.css`, assets do template.

**Raiz** — `README.md` reescrito, `.gitignore`, `.gitattributes`, este relatório.

---

## 4. Funcionalidades reconstruídas

- **Previsão**: agora busca fechamentos reais (`GET /api/market/history/:ticker`) e a API Python ajusta uma regressão linear sobre os últimos 60 pregões, com intervalo de **predição** estatístico, datas só em dias úteis, R² e estatísticas. Sem histórico suficiente → mensagem clara (nenhum valor é inventado).
- **Alertas**: privados, com reativação e verificação periódica real.
- **Simulação**: campos livres com atalho para a cotação real, consolidação por ticker, comparação por setor antes/depois.
- **Formulário de ação**: botão "Buscar cotação" com dados reais.
- **Onboarding**, **sessão**, **carteira por usuário**, **relatórios** (PDF com resumo/totais/rodapé, Excel com números formatados, CSV seguro).
- **Diversificação** sem setores inventados ("Não classificado" + base ampliada para 86 tickers).

## 5. Melhorias visuais

- Design system em `index.css`: escala de espaçamento (4px), tipografia, raios, sombras, tempos/curvas de animação, camadas e paleta de gráficos — **identidade preservada** (azul profundo + dourado, Sora + Inter, logo original).
- Componentes padronizados: botões (4 variantes, 3 tamanhos, carregamento), cards, campos com rótulo/dica/erro, modal único (bottom sheet no celular), seletor com busca, controle segmentado, estados de vazio/erro/carregamento (skeletons).
- Sidebar com grupos (Carteira, Análises, Ajuda), indicador ativo dourado, bloco do usuário; TopBar mobile com atalho "Nova ação".
- Dashboard com 4 indicadores, barras por ativo (R$/%), rosca de alocação com legenda interativa, diversificação animada, boas-vindas para carteira vazia.
- Tabela da carteira com ordenação acessível, variação do dia, resultado em R$ e %, e **cartões no celular**.
- Animações: revelação ao rolar (IntersectionObserver), parallax discreto no título, transição entre páginas, count-up do valor anterior ao novo, microinterações em botões/cards, modais e toasts animados — tudo desativado com "reduzir movimento".
- Acessibilidade: `h1` por página, link "pular para o conteúdo", foco visível, foco preso em modais, `aria-live` em toasts e resultados, `aria-sort` na tabela, contraste do texto secundário corrigido.

## 6. Melhorias de segurança

- Segredo JWT obrigatório em produção (Node falha ao subir sem ele; Python desativa só os alertas e informa no `/api/health`).
- Alertas autenticados e isolados por usuário; algoritmo JWT fixado em HS256 (rejeita `alg: none`).
- Rate limiting de login/cadastro/mercado; proteção contra enumeração de e-mails por tempo de resposta.
- Validação de entrada em todos os endpoints; IDs inválidos → 404; limites de tamanho (corpo 100 kB, listas, valores).
- CORS por lista nos dois backends; cabeçalhos de segurança nas APIs; **CSP** e cabeçalhos no Netlify.
- `/docs` do FastAPI desligado em produção; Dockerfile sem `--reload` e sem root.
- Remoção do usuário admin com hash fixo no código e do `python-jose` vulnerável.
- CSV protegido contra injeção de fórmula; erros internos não vazam detalhes ao cliente; tokens/sessão não são mais impressos no console.
- **Token continua em `localStorage`** (exposto a XSS). Migrar para cookie `httpOnly` exige domínio compartilhado entre Netlify e Render — ver seção 10. A CSP reduz esse risco.

## 7. Melhorias de performance

- Code splitting por página (`React.lazy`); Recharts só nas páginas com gráfico; **jsPDF e SheetJS (~700 kB) só ao exportar**.
- GSAP e `react-transition-group` removidos do bundle (dependências e lockfile atualizados).
- Scroll handlers com `requestAnimationFrame` e `transform` (sem recálculo de layout).
- Diversificação só é recalculada quando a composição muda; requisições canceladas ao trocar de tela (`AbortController`); respostas antigas descartadas.
- Backend: cache de cotações (60 s) e histórico (30 min), cotações buscadas uma vez por ticker, índice `{userId, createdAt}`, `requirements.txt` do Python enxuto (deploy mais rápido).

---

## 8. Testes executados e resultados

| Verificação | Resultado |
|---|---|
| Backend Node — testes unitários (`npm test`): validação, rate limit, dados de mercado | ✅ 14/14 |
| Backend Node — checagem de tipos de `src/lib` com `@types/node` | ✅ sem erros |
| Backend Node — checagem de tipos de todo `src/` com stubs das bibliotecas | ✅ sem erros reais (encontrou e corrigiu o uso de `jwt.JwtPayload`) |
| Backend Python — `pytest` (previsão, carteira, simulação, alertas, JWT) | ✅ 28 passaram |
| Backend Python — testes HTTP com `TestClient` (`tests/test_api.py`) | ⏭️ 5 pulados: FastAPI não instalado aqui (rodam com `requirements-dev.txt`) |
| Backend Python — `mypy` | ✅ sem erros |
| Frontend — testes de utilitários (`npm test`): formatação, CSV, carteira, JWT | ✅ 16/16 |
| Frontend — checagem de tipos de todo `src/` com stubs de React e bibliotecas | ✅ sem erros |
| Frontend — classes CSS Module referenciadas x existentes | ✅ todas existem |
| `vite build`, servidores rodando, navegador, responsividade real, console | ❌ **não executados** (sem acesso para instalar dependências) |

Os stubs de tipos verificam a coerência do próprio código (props dos componentes, imports, variáveis não usadas,
contratos entre módulos), mas não os tipos exatos das bibliotecas externas.

## 9. Dependências de configuração externa

1. **`JWT_SECRET` idêntico nos dois serviços do Render.** Hoje o Python usa `SECRET_KEY`; sem `JWT_SECRET` igual ao do Node, a página de Alertas mostra "serviço não configurado" (o resto funciona).
2. **`JWT_SECRET` no Node** precisa existir em produção (já é exigido pelo README antigo) — sem ele a API não sobe.
3. **`CORS_ORIGINS`** se o frontend usar outro domínio (ex.: previews do Netlify `deploy-preview-*`).
4. **Disco persistente para alertas** (`ALERTS_DATA_FILE`): no plano gratuito do Render o arquivo é apagado a cada deploy/reinício.
5. **Recuperação de senha**: exige um provedor de e-mail (SendGrid, Resend, SES…) e credenciais. Não foi implementada para não simular a funcionalidade.
6. **Logo** hospedada no `i.postimg.cc` (externo): recomendo colocar o arquivo em `frontend/public/` e atualizar `BRAND_LOGO_URL` e a CSP. Não consegui baixá-lo daqui.

## 10. Pendências

- **Validar na sua máquina** (por ordem): `npm install && npm run typecheck && npm test && npm run build` no frontend; `npm install && npm test && npm run typecheck` no Node; `pip install -r requirements-dev.txt && pytest` no Python; depois testar o fluxo completo no navegador (cadastro → onboarding → nova ação com "Buscar cotação" → dashboard → previsão → simulação → alertas → relatórios → logout), em celular e desktop.
- Pontos de maior risco a conferir no build: props de `react-day-picker` 10 (`captionLayout`, `startMonth/endMonth`, `disabled`, `autoFocus`), área de faixa do Recharts (`Area` com `[min, max]`) e a chamada `yahooFinance.chart(...)`. Depois do deploy no Netlify, abra o console do navegador e exporte um PDF e um Excel: se a nova CSP (`frontend/netlify.toml`) bloquear algo, o console mostra exatamente a diretiva a ajustar.
- Rodar `npm audit`: `jspdf@2.5.2` tem avisos de DoS corrigidos na 3.x (as funções afetadas não recebem dados do usuário aqui) e `xlsx@0.18.5` (última no npm) tem falhas que afetam apenas a *leitura* de planilhas, que o app não faz.
- Mover alertas para o MongoDB (resolve a persistência e permite verificação em segundo plano junto com o cron de cotações).
- Considerar cookie `httpOnly` para o token com domínio próprio para frontend e APIs.
- Evolução sugerida: gráfico de evolução do patrimônio no tempo (exige guardar histórico diário da carteira — não foi criado para não estimar valores passados).

## Rollback

A branch `main` está intacta. Para voltar: `git checkout main`. Cada etapa tem um commit próprio
(`backend-node`, `backend-python`, `frontend`), permitindo reverter só uma parte com `git revert <commit>`.
Nenhuma migração de banco foi necessária: usuários e ações existentes continuam compatíveis (campos novos são opcionais).
