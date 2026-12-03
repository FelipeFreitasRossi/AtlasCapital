# AtlasCapital — Frontend

React 18 + TypeScript + Vite. Veja o README da raiz para a visão geral e o deploy.

## Scripts

```bash
npm install
npm run dev        # http://localhost:5173
npm run typecheck  # checagem de tipos
npm test           # testes dos utilitários (node:test, sem dependências extras)
npm run build      # build de produção em dist/
```

## Variáveis de ambiente

Copie `.env.example` para `.env.local`:

| Variável | Padrão em dev | Padrão em produção |
| --- | --- | --- |
| `VITE_NODE_API_URL` | `http://localhost:5000/api` | `https://atlascapital-node-api.onrender.com/api` |
| `VITE_PYTHON_API_URL` | `http://localhost:8000/api` | `https://atlascapital-python-api.onrender.com/api` |

## Estrutura

```
src/
├── components/
│   ├── ui/            # Design system: Button, Card, Modal, Field, SelectModal, estados...
│   ├── charts/        # Gráficos (Recharts) com tema, tooltips e estados vazios
│   ├── Layout/        # AppShell, Sidebar, TopBar, layouts público/privado
│   └── ...            # Formulário de ação, tabela, cards de indicadores etc.
├── context/           # AuthContext (sessão) e PortfolioContext (carteira)
├── hooks/             # useInView, useCountUp, useReducedMotion, useBodyScrollLock...
├── lib/               # http, formatação pt-BR, cálculos da carteira, CSV, JWT (+ testes)
├── pages/             # Páginas (carregadas sob demanda)
├── services/          # Chamadas às APIs Node e Python e geração de relatórios
└── types/             # Contratos das APIs
```

## Design system

Os tokens (cores, espaçamentos, tipografia, raios, sombras, tempos de animação) ficam em
`src/index.css`. Animações respeitam `prefers-reduced-motion`.
