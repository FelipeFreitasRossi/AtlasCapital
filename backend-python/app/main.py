import logging

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.routers import alerts, diversification, forecast, simulation

logging.basicConfig(level=logging.INFO)

app = FastAPI(
    title="AtlasCapital – API de Análises (Python)",
    description="Previsão de preço, diversificação, simulação e alertas do AtlasCapital.",
    version="2.0.0",
    # A documentação interativa fica disponível só fora de produção.
    docs_url=None if settings.IS_PRODUCTION else "/docs",
    redoc_url=None,
    openapi_url=None if settings.IS_PRODUCTION else "/openapi.json",
)

# Antes: allow_origins=["*"] com allow_credentials=True (combinação inválida
# pela especificação de CORS). Agora: lista explícita, sem credenciais
# (a autenticação é por cabeçalho Authorization, não por cookie).
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=False,
    allow_methods=["GET", "POST", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization"],
    max_age=600,
)


@app.middleware("http")
async def security_headers(request, call_next):
    response = await call_next(request)
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("X-Frame-Options", "DENY")
    response.headers.setdefault("Referrer-Policy", "no-referrer")
    return response


app.include_router(forecast.router)
app.include_router(diversification.router)
app.include_router(simulation.router)
app.include_router(alerts.router)


@app.get("/api/health", tags=["health"])
def health_check() -> dict:
    return {
        "status": "ok",
        "service": "atlascapital-python-api",
        "alerts": "ok" if settings.JWT_SECRET else "indisponível (JWT_SECRET não configurado)",
    }


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=not settings.IS_PRODUCTION)
