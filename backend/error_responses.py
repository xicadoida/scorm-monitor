"""Formato único das respostas de erro da API.

Todo erro sai com ``{"success": false, "message": "<texto em português>"}``; o
``detail`` continua como o FastAPI o devolve, para quem já o lê. Não altera
respostas de erro que as próprias rotas montam com ``JSONResponse``.
"""
import logging
from http.client import responses as STANDARD_PHRASES

from fastapi import FastAPI, Request
from fastapi.encoders import jsonable_encoder
from fastapi.exceptions import RequestValidationError
from fastapi.utils import is_body_allowed_for_status_code
from starlette.exceptions import HTTPException
from starlette.responses import JSONResponse, Response
from starlette.types import ASGIApp, Message, Receive, Scope, Send

# Mesmo logger do servidor: aparece na saída do Uvicorn sem configuração extra.
logger = logging.getLogger("uvicorn.error")

INTERNAL_ERROR_MESSAGE = "Algo deu errado do nosso lado. Tente novamente em instantes."
VALIDATION_MESSAGE = "Confira os dados informados e tente de novo."
GENERIC_MESSAGE = "Não foi possível concluir o pedido."
STATUS_MESSAGES = {
    404: "Endereço não encontrado.",
    405: "Esta ação não é permitida neste endereço.",
}


def _message_for(status_code: int, detail: object) -> str:
    """Escolhe o ``message``: o texto próprio do erro ou o padrão do código."""
    # Sem texto próprio, o Starlette preenche ``detail`` com a frase em inglês do status.
    if isinstance(detail, str) and detail and detail != STANDARD_PHRASES.get(status_code):
        return detail
    return STATUS_MESSAGES.get(status_code, GENERIC_MESSAGE)


async def handle_http_exception(request: Request, exc: HTTPException) -> Response:
    """Responde a ``HTTPException`` (inclusive 404 e 405 do roteador), mantendo os cabeçalhos."""
    if not is_body_allowed_for_status_code(exc.status_code):
        return Response(status_code=exc.status_code, headers=exc.headers)
    return JSONResponse(
        {
            "success": False,
            "message": _message_for(exc.status_code, exc.detail),
            "detail": exc.detail,
        },
        status_code=exc.status_code,
        headers=exc.headers,
    )


async def handle_validation_error(request: Request, exc: RequestValidationError) -> JSONResponse:
    """Responde 422 com a lista original de problemas em ``detail``."""
    return JSONResponse(
        {
            "success": False,
            "message": VALIDATION_MESSAGE,
            "detail": jsonable_encoder(exc.errors()),
        },
        status_code=422,
    )


class UnhandledErrorMiddleware:
    """Responde 500 JSON a exceção não tratada, registra o rastreio e relança.

    É middleware, e não ``exception_handler``, porque o manipulador de ``Exception``
    do Starlette roda por fora do CORS e a resposta sairia sem
    ``Access-Control-Allow-Origin``. A exceção é relançada depois de respondida,
    como o Starlette faz, para o servidor e os testes continuarem a vê-la.
    """

    def __init__(self, app: ASGIApp) -> None:
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        response_started = False

        async def tracked_send(message: Message) -> None:
            nonlocal response_started
            if message["type"] == "http.response.start":
                response_started = True
            await send(message)

        try:
            await self.app(scope, receive, tracked_send)
        except Exception:
            logger.exception("Erro não tratado em %s %s", scope["method"], scope["path"])
            # Com a resposta já iniciada não há como trocar o status.
            if not response_started:
                response = JSONResponse(
                    {"success": False, "message": INTERNAL_ERROR_MESSAGE},
                    status_code=500,
                )
                await response(scope, receive, send)
            raise


def register_error_handlers(app: FastAPI) -> None:
    """Registra o formato de erro em ``app``.

    Chame **antes** de adicionar o ``CORSMiddleware``: o último middleware
    adicionado fica por fora, e o CORS precisa envolver a resposta 500.
    """
    app.add_exception_handler(HTTPException, handle_http_exception)
    app.add_exception_handler(RequestValidationError, handle_validation_error)
    app.add_middleware(UnhandledErrorMiddleware)
