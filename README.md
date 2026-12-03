# AtlasCapital 📈

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Node.js](https://img.shields.io/badge/Node.js-20%2B-green)](https://nodejs.org/)
[![Python](https://img.shields.io/badge/Python-3.11%2B-blue)](https://www.python.org/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-brightgreen)](https://www.mongodb.com/atlas)

**AtlasCapital** é uma aplicação web para gestão de carteira de ações: cadastro de lançamentos com cotação real,
dashboard com indicadores e gráficos, projeção estatística sobre preços reais, simulação "e se", alertas e
relatórios em PDF/Excel/CSV.

> Relatório completo da última refatoração: [`RELATORIO_REFATORACAO.md`](./RELATORIO_REFATORACAO.md)

---

## ✨ Funcionalidades

- 📊 **Dashboard** — patrimônio, investido, resultado, variação do dia, resultado por ativo (R$/%), alocação e diversificação por setor.
- 📋 **Carteira** — cadastro com busca de cotação (Yahoo Finance), filtros, ordenação, edição e exclusão com confirmação.
- 📈 **Previsão** — regressão linear sobre fechamentos diários **reais**, com intervalo de predição (~95%) e R².
- 🔄 **Simulação "E se"** — impacto de compras/vendas hipotéticas, inclusive por setor.
- 🔔 **Alertas** — queda percentual, preço-alvo e meta de patrimônio, privados por usuário.
- 📄 **Relatórios** — PDF, Excel (.xlsx com números) e CSV (padrão Excel pt-BR).
- 🔐 **Autenticação JWT** — bcrypt, limite de tentativas, sessão com expiração e renovação.
- 📱 **Responsivo e acessível** — layout mobile dedicado, navegação por teclado, `prefers-reduced-motion`.

## 🧱 Arquitetura

```
Frontend (React + Vite, Netlify)
   │  Authorization: Bearer <JWT>
   ├──► API Node (Express + MongoDB, Render)   auth · carteira · cotações · histórico de preços
   └──► API Python (FastAPI, Render)          previsão · diversificação · simulação · alertas
                     ▲
                     └─ valida o MESMO JWT emitido pela API Node (JWT_SECRET compartilhado)
```

## 🛠️ Tecnologias

| Camada | Stack |
| --- | --- |
| Frontend | React 18, TypeScript, Vite, React Router 7, React Hook Form + Zod, Recharts, lucide-react, jsPDF, SheetJS |
| API Node | Express 5, Mongoose 9, bcryptjs, jsonwebtoken, yahoo-finance2, node-cron |
| API Python | FastAPI, NumPy, PyJWT |
| Banco | MongoDB Atlas (usuários e ações); arquivo JSON para alertas (ver limitações) |

## 🚀 Rodando localmente

Pré-requisitos: Node.js 20+, Python 3.11+, MongoDB (local ou Atlas).

### 1. API Node

```bash
cd backend-node
cp .env.example .env        # preencha MONGO_URI e JWT_SECRET
npm install
npm run dev                 # http://localhost:5000/api/health
```

### 2. API Python

```bash
cd backend-python
python -m venv venv && source venv/bin/activate   # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env        # JWT_SECRET = o MESMO valor da API Node
uvicorn app.main:app --reload --port 8000        # http://localhost:8000/docs
```

> Em desenvolvimento, se `JWT_SECRET` não for definido em nenhum dos dois serviços, ambos usam o mesmo segredo de
> desenvolvimento e funcionam juntos. Em produção o segredo é obrigatório.

### 3. Frontend

```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev                 # http://localhost:5173
```

## 🧪 Testes

```bash
cd backend-node   && npm test                       # node:test (validação, rate limit, dados de mercado)
cd backend-python && pip install -r requirements-dev.txt && pytest   # lógica + testes HTTP
cd frontend       && npm test && npm run typecheck  # utilitários + tipos
```

## 🌐 Deploy

### Variáveis de ambiente

| Serviço | Variável | Obrigatória | Observação |
| --- | --- | --- | --- |
| Node (Render) | `MONGO_URI` | sim | String do MongoDB Atlas |
| Node (Render) | `JWT_SECRET` | sim | Longo e aleatório (≥ 32 caracteres) |
| Node (Render) | `CORS_ORIGINS` | não | Padrão: Netlify de produção + localhost |
| Python (Render) | `JWT_SECRET` | sim (alertas) | **Igual** ao da API Node |
| Python (Render) | `CORS_ORIGINS` | não | Igual ao da API Node |
| Python (Render) | `ALERTS_DATA_FILE` | recomendado | Caminho em disco persistente |
| Netlify | `VITE_NODE_API_URL` / `VITE_PYTHON_API_URL` | não | Padrão: URLs de produção |

- **Netlify**: base `frontend`, build `npm run build`, publish `dist`. Cabeçalhos de segurança/CSP em `frontend/netlify.toml`.
- **Render (Node)**: root `backend-node`, build `npm install`, start `npm start`.
- **Render (Python)**: root `backend-python`, build `pip install -r requirements.txt`, start `uvicorn app.main:app --host 0.0.0.0 --port $PORT`.

🔗 Produção: [atlascapitalbr.netlify.app](https://atlascapitalbr.netlify.app) ·
[API Node](https://atlascapital-node-api.onrender.com/api/health) ·
[API Python](https://atlascapital-python-api.onrender.com/api/health)

## 📁 Estrutura

```
AtlasCapital/
├── frontend/          # React + Vite (ver frontend/README.md)
├── backend-node/      # Express + Mongoose
│   ├── src/config     # variáveis de ambiente
│   ├── src/lib        # validação, rate limit, dados de mercado (puros e testados)
│   ├── src/middleware # auth, segurança, erros
│   ├── src/models     # User, Stock
│   ├── src/routes     # /api/auth, /api/stocks, /api/market
│   ├── src/services   # autenticação e cotações
│   └── test/
├── backend-python/    # FastAPI
│   ├── app/routers    # forecast, diversification, simulate, alerts
│   ├── app/*_logic.py # regras de negócio puras
│   └── tests/
└── RELATORIO_REFATORACAO.md
```

## ⚠️ Aviso

As projeções e análises são estatísticas e ilustrativas. Não constituem recomendação de investimento.

## 📝 Licença

MIT — veja [LICENSE](./LICENSE).

## 💬 Contato

Felipe Freitas Rossi — [GitHub](https://github.com/FelipeFreitasRossi)
