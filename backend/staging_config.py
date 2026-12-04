"""Fail-closed configuration for the dedicated staging entry point."""
import ipaddress
import os
from pathlib import Path, PurePosixPath
from urllib.parse import urlsplit


MARKER = "IACLUBE isolated staging v1\n"
PRODUCTION_HOSTS = {"lms.iaclube.help", "api.iaclube.help", "iaclube.help", "www.iaclube.help", "147.93.37.72"}
validated = False


def required(name):
    value = os.environ.get(name, "").strip()
    if not value:
        raise RuntimeError(f"Homologacao: {name} deve ser informado.")
    return value


def loopback(host):
    try:
        return ipaddress.ip_address(host).is_loopback
    except ValueError:
        return host.lower() == "localhost"


def url(name, origin_only=False):
    raw = required(name)
    value = urlsplit(raw)
    if (value.scheme not in {"http", "https"} or not value.hostname or
            value.username or value.password or value.query or value.fragment or
            value.hostname.lower() in PRODUCTION_HOSTS or
            (value.scheme != "https" and not loopback(value.hostname)) or
            (origin_only and value.path not in {"", "/"})):
        raise RuntimeError(f"Homologacao: URL invalida em {name}.")
    return raw.rstrip("/")


def ftp_path(name):
    value = required(name)
    path = PurePosixPath(value)
    if (not value.startswith("/") or value == "/" or "\\" in value or
            any(part in {".", "..", ""} for part in value[1:].split("/")) or
            any(ord(char) < 32 for char in value)):
        raise RuntimeError(f"Homologacao: caminho FTP invalido em {name}.")
    return path


def validate():
    global validated
    validated = False
    if required("LMS_STAGING_MODE") != "1" or required("PYTHON_DOTENV_DISABLED") != "1":
        raise RuntimeError("Homologacao: modo e bloqueio de .env obrigatorios.")
    if os.getenv("EMAIL_PROVIDER", "").strip() or any(os.getenv(k, "").strip() for k in ("GMAIL_CLIENT_ID", "GMAIL_CLIENT_SECRET", "GMAIL_REFRESH_TOKEN")):
        raise RuntimeError("Homologacao: envio de email e credenciais Gmail devem estar desabilitados.")
    if os.getenv("AUTO_CREATE_SCHEMA", "").lower() in {"1", "true", "yes", "sim"}:
        raise RuntimeError("Homologacao: criacao automatica de schema desabilitada.")
    root = Path(required("LMS_STAGING_ROOT"))
    if not root.is_absolute() or root.is_symlink() or not root.is_dir():
        raise RuntimeError("Homologacao: raiz absoluta de homologacao inexistente ou invalida.")
    root = root.resolve()
    for item in (root / ".lms-staging", root / "database.sqlite"):
        if item.is_symlink() or not item.is_file():
            raise RuntimeError("Homologacao: marcador ou banco isolado ausente.")
    if (root / ".lms-staging").read_text(encoding="utf-8") != MARKER:
        raise RuntimeError("Homologacao: marcador invalido.")
    if required("DATABASE_URL") != "sqlite:///" + (root / "database.sqlite").as_posix():
        raise RuntimeError("Homologacao: DATABASE_URL nao corresponde ao banco isolado.")
    secret = required("AUTH_SECRET")
    ip_secret = required("IP_HASH_SECRET")
    if len(secret) < 32 or len(ip_secret) < 32 or secret == ip_secret:
        raise RuntimeError("Homologacao: segredos distintos com ao menos 32 caracteres sao obrigatorios.")
    required("ADMIN_EMAILS")
    frontend = url("LMS_STAGING_ORIGIN", origin_only=True)
    if url("PUBLIC_APP_URL", origin_only=True) != frontend:
        raise RuntimeError("Homologacao: URL publica deve ser a origem do frontend isolado.")
    if url("SCORM_PUBLIC_BASE_URL") != frontend + "/scorm" or url("LMS_LOGO_PUBLIC_BASE_URL") != frontend + "/event-logos":
        raise RuntimeError("Homologacao: URLs de arquivos devem pertencer ao frontend isolado.")
    host = required("SCORM_FTP_HOST").lower()
    if host in PRODUCTION_HOSTS or any(c in host for c in "/\\@ \r\n"):
        raise RuntimeError("Homologacao: host FTP invalido ou de producao.")
    try:
        port = int(required("SCORM_FTP_PORT"))
    except ValueError as exc:
        raise RuntimeError("Homologacao: porta FTP invalida.") from exc
    if not 1 <= port <= 65535:
        raise RuntimeError("Homologacao: porta FTP invalida.")
    required("SCORM_FTP_USER")
    required("FTP_PASSWORD")
    tls = required("SCORM_FTP_TLS").lower()
    if tls not in {"true", "false"} or (tls != "true" and not loopback(host)):
        raise RuntimeError("Homologacao: FTPS obrigatorio fora do loopback.")
    scorm = ftp_path("SCORM_FTP_BASE_DIR")
    logos = ftp_path("LMS_LOGO_FTP_BASE_DIR")
    if scorm == logos or scorm in logos.parents or logos in scorm.parents:
        raise RuntimeError("Homologacao: diretorios SCORM e logos devem ser distintos.")
    validated = True
    return {"host": host, "port": port, "tls": tls == "true", "logo_dir": str(logos)}
