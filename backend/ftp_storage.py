"""Listagem tipada: MLSD preferencial; LIST Unix estrito para FTP legado.

Nao usa NLST+CWD/SIZE para adivinhar tipos nem interpreta erro 550 como ausencia.
O destino deve ser confinado, listar ocultos e excluir escritores externos.
"""
import ftplib
import re


class UnsafeListing(ValueError):
    pass


_UNSUPPORTED = re.compile(
    r"^(?:500 Unknown command[.!]?|(?:500|502) (?:MLSD[: ]+)?(?:command )?not (?:implemented|understood)[.!]?|"
    r"(?:500|502) ['\"]?MLSD['\"]?:? (?:command )?(?:not implemented|not understood|unknown command)[.!]?)$",
    re.IGNORECASE,
)
_UNIX = re.compile(
    r'^(?P<kind>[-d])(?P<mode>[r-][w-][xsS-][r-][w-][xsS-][r-][w-][xtT-])'
    r'\s+\d+\s+\S+\s+\S+\s+\d+\s+'
    r'(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+'
    r'(?:0?[1-9]|[12]\d|3[01])\s+(?:\d{4}|(?:[01]\d|2[0-3]):[0-5]\d) (?P<name>.+)$'
)


def _path(path):
    if (not isinstance(path, str) or not path.startswith('/') or '\\' in path or
            any(ord(c) < 32 or ord(c) == 127 for c in path) or
            any(p in {'', '.', '..'} for p in path[1:].split('/')) and path != '/'):
        raise UnsafeListing('Caminho de listagem FTP invalido.')
    return path


def _add(result, name, kind):
    if (not isinstance(name, str) or not name or name in {'.', '..'} or '/' in name or '\\' in name
            or any(ord(c) < 32 or ord(c) == 127 for c in name) or kind not in {'file', 'dir'} or name in result):
        raise UnsafeListing('Nome/tipo FTP ambiguo, duplicado ou inseguro.')
    result[name] = kind


def _unix_listing(ftp, path):
    # LIST nao e padronizado como MLSD; limitar ao perfil UNIX reconhecido.
    system = ftp.sendcmd('SYST')
    if not re.fullmatch(r'215 UNIX(?: Type: ?L8)?[.]?', system, re.IGNORECASE):
        raise UnsafeListing('Servidor sem MLSD exige perfil LIST Unix reconhecido.')
    original = _path(ftp.pwd())
    try:
        ftp.cwd(path)  # Falha de permissao/ausencia propaga: nunca vira lista vazia.
        if ftp.pwd() != path:
            raise UnsafeListing('CWD/PWD nao confirmou o diretorio solicitado.')
        lines = []
        ftp.retrlines('LIST -a', lines.append)
        result = {}
        for index, line in enumerate(lines):
            if index == 0 and re.fullmatch(r'total \d+', line):
                continue
            match = _UNIX.fullmatch(line)
            if not match:
                raise UnsafeListing('LIST nao reconhecido; links e tipos especiais nao sao aceitos.')
            name = match['name']
            kind = 'dir' if match['kind'] == 'd' else 'file'
            if name in {'.', '..'} and kind == 'dir':
                continue
            _add(result, name, kind)
    except BaseException:
        try:
            ftp.cwd(original)
        except Exception:
            ftp.close()  # Estado da conexao nao confiavel; nao reutilizar.
        raise
    else:
        ftp.cwd(original)  # Falha de restauracao tambem impede devolver a lista.
        return result


def list_directory(ftp, path):
    path = _path(path)
    entries = []
    try:
        # Materializar tudo antes de confiar no resultado: nao aceitar lista parcial.
        for entry in ftp.mlsd(path):
            entries.append(entry)
    except ftplib.error_perm as error:
        if entries or not _UNSUPPORTED.fullmatch(str(error)):
            raise
        return _unix_listing(ftp, path)
    result = {}
    for name, facts in entries:
        kind = facts.get('type')
        # cdir pode conter nome absoluto segundo RFC 3659; nao e um filho.
        if kind in {'cdir', 'pdir'}:
            continue
        _add(result, name, kind)
    return result
