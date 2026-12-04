"""ASGI entry point for staging. Never run main:app for this environment."""
import os
from staging_config import validate

settings = validate()  # Validate before importing database or any application route.

from main import app  # noqa: E402
from routes import events  # noqa: E402

# The original logo route has legacy production constants; replace all of its
# destinations before the application starts. The FTP account must be jailed.
events.FTP_HOST = settings["host"]
events.FTP_PORT = settings["port"]
events.FTP_TLS = settings["tls"]
events.FTP_USER = os.environ["SCORM_FTP_USER"]
events.FTP_PASS = os.environ["FTP_PASSWORD"]
events.FTP_LOGO_DIR = settings["logo_dir"]
events.PUBLIC_LOGO_URL = os.environ["LMS_LOGO_PUBLIC_BASE_URL"].rstrip("/")
