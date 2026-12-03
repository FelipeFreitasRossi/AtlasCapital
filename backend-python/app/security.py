"""
Autenticação do backend Python.

O login acontece no backend Node, que assina um JWT (HS256). Aqui apenas
validamos esse token com o mesmo segredo (JWT_SECRET) para saber QUEM está
chamando. Antes desta refatoração os alertas não tinham dono: qualquer pessoa
listava ou apagava os alertas de todos os usuários.
"""

import re

import jwt

OBJECT_ID_RE = re.compile(r"^[a-f0-9]{24}$", re.IGNORECASE)
EXPECTED_ISSUER = "atlascapital-node-api"
EXPECTED_AUDIENCE = "atlascapital"


class InvalidTokenError(Exception):
    """Token ausente, expirado, adulterado ou sem usuário."""


def decode_user_id(token: str, secret: str, algorithm: str = "HS256") -> str:
    """Valida o token e devolve o id do usuário (ObjectId do MongoDB)."""
    try:
        payload = jwt.decode(
            token,
            secret,
            algorithms=[algorithm],
            options={"require": ["exp"], "verify_aud": False},
        )
    except jwt.PyJWTError as exc:
        raise InvalidTokenError(str(exc)) from exc

    # Tokens antigos não têm iss/aud; os novos precisam bater com o esperado.
    if "iss" in payload and payload["iss"] != EXPECTED_ISSUER:
        raise InvalidTokenError("Emissor inválido.")
    if "aud" in payload and payload["aud"] != EXPECTED_AUDIENCE:
        raise InvalidTokenError("Audiência inválida.")

    user_id = payload.get("userId") or payload.get("sub")
    if not isinstance(user_id, str) or not OBJECT_ID_RE.match(user_id):
        raise InvalidTokenError("Token sem usuário válido.")
    return user_id
