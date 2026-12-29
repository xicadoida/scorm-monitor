"""Cores dos e-mails das regras: lista única no servidor. Não monta o e-mail."""
import re
from dataclasses import dataclass

# Copiadas de ``src/styles/theme.js`` (``colors.navy`` e ``colors.orange``).
IACLUBE_NAVY = "#0F3B6F"
IACLUBE_ORANGE = "#E63616"
# Reserva do evento sem cor válida; são as mesmas que o painel usa.
EVENT_FALLBACK_PRIMARY = "#152A47"
EVENT_FALLBACK_SECONDARY = "#EF4923"
WHITE = "#FFFFFF"
# Neutros do corpo do e-mail.
PAGE_BACKGROUND = "#F2F2F2"
BODY_TEXT = "#1F2937"
MUTED_TEXT = "#6B7280"

_HEX_COLOR = re.compile(r"#[0-9A-Fa-f]{6}")


@dataclass(frozen=True)
class Palette:
    """Cores de um e-mail; ``band`` nulo = topo branco com a logo (IAClube)."""

    title: str
    button: str
    button_text: str
    band: str | None = None
    band_border: str | None = None
    band_text: str | None = None


def valid_color(value: str | None, fallback: str) -> str:
    """Devolve ``value`` se for ``#RRGGBB``; senão, ``fallback``."""
    return value if value and _HEX_COLOR.fullmatch(value) else fallback


def _channels(color: str) -> tuple[int, int, int]:
    return tuple(int(color[index:index + 2], 16) for index in (1, 3, 5))


def text_on(background: str) -> str:
    """Escolhe o texto sobre um fundo colorido: azul escuro no fundo claro, senão branco."""
    red, green, blue = _channels(background)
    return IACLUBE_NAVY if (red * 299 + green * 587 + blue * 114) / 1000 > 150 else WHITE


def contrast_on_white(color: str) -> float:
    """Razão de contraste (WCAG, de 1 a 21) da cor sobre o branco."""
    linear = [
        value / 12.92 if value <= 0.04045 else ((value + 0.055) / 1.055) ** 2.4
        for value in (channel / 255 for channel in _channels(color))
    ]
    luminance = 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2]
    return 1.05 / (luminance + 0.05)


def palette(event=None) -> Palette:
    """Monta as cores do e-mail do IAClube (``event`` nulo) ou de um evento."""
    if event is None:
        return Palette(title=IACLUBE_NAVY, button=IACLUBE_ORANGE, button_text=WHITE)
    primary = valid_color(event.color_primary, EVENT_FALLBACK_PRIMARY)
    secondary = valid_color(event.color_secondary, EVENT_FALLBACK_SECONDARY)
    return Palette(
        title=primary if contrast_on_white(primary) >= 4.5 else IACLUBE_NAVY,
        button=secondary,
        button_text=text_on(secondary),
        band=primary,
        band_border=secondary,
        band_text=text_on(primary),
    )
