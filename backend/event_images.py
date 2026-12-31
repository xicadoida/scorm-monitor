"""Validação e gravação das imagens de um evento (logo, ícone, logos de apoio) e da capa de trilha.

Concentra as regras de link e de arquivo para todas serem iguais.
Não conhece rotas nem banco; a configuração do FTP vem de quem chama.
"""

import ftplib
import re
import ssl
import uuid
from io import BytesIO
from urllib.parse import urlsplit

# Os tipos aceitos mapeiam para a extensão gravada. A extensão vem do tipo e
# não do nome enviado, para um ".php" renomeado como PNG não ser hospedado.
IMAGE_EXTENSIONS = {
    "image/png": ".png",
    "image/jpeg": ".jpg",
    "image/webp": ".webp",
    "image/svg+xml": ".svg",
    "image/x-icon": ".ico",
}
MAX_IMAGE_BYTES = 2 * 1024 * 1024
MAX_IMAGE_URL_LENGTH = 500

_WHITESPACE_OR_CONTROL = re.compile(r"[\s\x00-\x1f\x7f]")


class ImageValidationError(ValueError):
    """Imagem ou link recusado; a mensagem é própria para o usuário."""


def validate_image_url(value: str | None) -> str:
    """Valida o link de uma imagem já hospedada e devolve o link sem espaços nas pontas.

    Aceita só ``http`` e ``https`` com host, sem usuário/senha e com até 500
    caracteres. Recusar o resto impede que o link vire script (``javascript:``,
    ``data:``) ou vaze credencial para a página.

    Levanta ``ImageValidationError`` quando recusa.
    """

    url = (value or "").strip()
    if not url:
        raise ImageValidationError("Informe o link da imagem.")
    if len(url) > MAX_IMAGE_URL_LENGTH:
        raise ImageValidationError(
            f"O link da imagem deve ter até {MAX_IMAGE_URL_LENGTH} caracteres."
        )
    if _WHITESPACE_OR_CONTROL.search(url):
        raise ImageValidationError("O link da imagem não pode ter espaços.")
    try:
        parts = urlsplit(url)
        parts.port  # noqa: B018 - acessar já levanta ValueError para porta inválida
    except ValueError:
        raise ImageValidationError("O link da imagem é inválido.") from None
    if parts.scheme.lower() not in {"http", "https"}:
        raise ImageValidationError("O link da imagem deve começar com http:// ou https://.")
    if not parts.hostname:
        raise ImageValidationError("O link da imagem precisa de um endereço (host).")
    if "@" in parts.netloc:
        raise ImageValidationError("O link da imagem não pode ter usuário ou senha.")
    return url


def validate_image_type(content_type: str | None) -> str:
    """Confere o tipo do arquivo e devolve a extensão a gravar (com ponto)."""

    extension = IMAGE_EXTENSIONS.get(content_type or "")
    if extension is None:
        raise ImageValidationError("Envie uma imagem PNG, JPG, WEBP, SVG ou ICO.")
    return extension


def validate_image_size(data: bytes) -> None:
    """Recusa arquivo vazio ou acima de ``MAX_IMAGE_BYTES``."""

    if not data:
        raise ImageValidationError("O arquivo enviado está vazio.")
    if len(data) > MAX_IMAGE_BYTES:
        raise ImageValidationError(
            f"A imagem deve ter no máximo {MAX_IMAGE_BYTES // (1024 * 1024)} MiB."
        )


def build_image_filename(owner_id: int, kind: str, extension: str, owner: str = "evento") -> str:
    """Monta ``{dono}-{id}-{tipo}-{aleatório}{ext}`` (ex.: ``evento-3-icone-a1b2c3d4e5f6.png``).

    ``owner`` é ``evento`` ou ``trilha`` e ``owner_id`` é o id desse registro.
    """

    return f"{owner}-{owner_id}-{kind}-{uuid.uuid4().hex[:12]}{extension}"


def ftp_upload(*, host, port, tls, user, password, directory, filename, data: bytes) -> None:
    """Grava ``data`` em ``directory/filename`` por FTP, criando a pasta se faltar.

    Levanta a exceção do FTP em qualquer falha; quem chama decide a mensagem.
    """

    ftp = ftplib.FTP_TLS(context=ssl.create_default_context()) if tls else ftplib.FTP()
    try:
        ftp.connect(host, port, timeout=15)
        ftp.login(user, password)
        if tls:
            ftp.prot_p()
        try:
            ftp.mkd(directory)
        except ftplib.error_perm:
            pass
        ftp.storbinary(f"STOR {directory}/{filename}", BytesIO(data))
        ftp.quit()
    finally:
        # Numa falha no meio não há ``quit``: sem isto a conexão ficaria aberta.
        ftp.close()
