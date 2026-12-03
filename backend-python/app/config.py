"""
Configuração central do backend Python, lida das variáveis de ambiente.

Removido nesta refatoração: o "FAKE_DB" com um usuário admin e hash de senha
fixos no código (era usado só pelo router de auth simulado, que nem estava
registrado no app).
"""

import logging
import os
from pathlib import Path

from dotenv import load_dotenv

load_dotenv()

logger = logging.getLogger("atlascapital.config")

# Mesmo valor padrão de desenvolvimento usado pelo backend Node, para que os
# dois serviços aceitem os mesmos tokens localmente sem configuração extra.
DEV_ONLY_JWT_SECRET = "atlascapital-dev-only-secret-nao-use-em-producao"

DEFAULT_CORS_ORIGINS = [
    "https://atlascapitalbr.netlify.app",
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:4173",
]


def _is_production() -> bool:
    return os.getenv("APP_ENV") == "production" or os.getenv("RENDER") == "true"


def _read_jwt_secret() -> str | None:
    secret = (os.getenv("JWT_SECRET") or "").strip()
    if secret:
        return secret
    if _is_production():
        # Sem o segredo, só os alertas (que dependem de usuário) ficam
        # indisponíveis; previsão, simulação e diversificação seguem no ar.
        logger.error(
            "JWT_SECRET não configurado: os endpoints de alertas responderão 503. "
            "Configure o MESMO JWT_SECRET usado pelo backend Node."
        )
        return None
    logger.warning("JWT_SECRET não definido: usando segredo de DESENVOLVIMENTO.")
    return DEV_ONLY_JWT_SECRET


def _read_cors_origins() -> list[str]:
    raw = os.getenv("CORS_ORIGINS", "")
    origins = [origin.strip().rstrip("/") for origin in raw.split(",") if origin.strip()]
    return origins or DEFAULT_CORS_ORIGINS


class Settings:
    IS_PRODUCTION: bool = _is_production()
    JWT_SECRET: str | None = _read_jwt_secret()
    JWT_ALGORITHM = "HS256"
    CORS_ORIGINS: list[str] = _read_cors_origins()
    ALERTS_DATA_FILE: Path = Path(
        os.getenv("ALERTS_DATA_FILE") or Path(__file__).resolve().parent / "data" / "alerts.json"
    )


settings = Settings()
