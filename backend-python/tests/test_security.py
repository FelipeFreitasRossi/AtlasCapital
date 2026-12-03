import time

import jwt
import pytest

from app.security import InvalidTokenError, decode_user_id

SECRET = "segredo-de-teste-com-mais-de-32-caracteres"
USER_ID = "65a1b2c3d4e5f6a7b8c9d0e1"


def make_token(payload, secret=SECRET):
    return jwt.encode(payload, secret, algorithm="HS256")


def test_aceita_token_novo_do_backend_node():
    token = make_token({"userId": USER_ID, "sub": USER_ID, "iss": "atlascapital-node-api",
                        "aud": "atlascapital", "exp": int(time.time()) + 60})
    assert decode_user_id(token, SECRET) == USER_ID


def test_aceita_token_antigo_sem_iss_aud():
    token = make_token({"userId": USER_ID, "email": "a@b.com", "exp": int(time.time()) + 60})
    assert decode_user_id(token, SECRET) == USER_ID


@pytest.mark.parametrize(
    "payload,secret",
    [
        ({"userId": USER_ID, "exp": int(time.time()) - 10}, SECRET),  # expirado
        ({"userId": USER_ID, "exp": int(time.time()) + 60}, "outro-segredo-qualquer-com-32-chars!!"),
        ({"userId": USER_ID}, SECRET),  # sem exp
        ({"userId": "nao-e-objectid", "exp": int(time.time()) + 60}, SECRET),
        ({"userId": USER_ID, "iss": "outro", "exp": int(time.time()) + 60}, SECRET),
    ],
)
def test_rejeita_tokens_invalidos(payload, secret):
    with pytest.raises(InvalidTokenError):
        decode_user_id(make_token(payload, secret), SECRET)


def test_rejeita_algoritmo_none():
    token = jwt.encode({"userId": USER_ID, "exp": int(time.time()) + 60}, key=None, algorithm="none")
    with pytest.raises(InvalidTokenError):
        decode_user_id(token, SECRET)
