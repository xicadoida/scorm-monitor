"""Atualizacao atomica de arquivos explicitamente autorizados; sem acesso remoto."""
import hashlib
import os
from pathlib import Path, PurePosixPath
import stat
import tempfile


def sha(data):
    return hashlib.sha256(data).hexdigest()


def safe_path(root, relative):
    name = PurePosixPath(relative)
    if (name.is_absolute() or not name.parts or '\\' in relative or
            any(p in {'', '.', '..'} for p in relative.split('/'))):
        raise ValueError('Caminho de atualizacao invalido')
    path = root.joinpath(*name.parts)
    for item in (path, *path.parents):
        if item.is_symlink():
            raise ValueError('Link em destino de atualizacao')
    return path


def atomic(path, data, mode, uid=None, gid=None):
    # Nunca cria pais implicitamente: todos foram conferidos na pre-validacao.
    fd, name = tempfile.mkstemp(prefix='.hml-update-', dir=path.parent)
    temporary = Path(name)
    try:
        with os.fdopen(fd, 'wb') as out:
            out.write(data)
            out.flush()
            os.fsync(out.fileno())
            if os.name == 'posix':
                os.fchmod(out.fileno(), mode)
            else:
                os.chmod(temporary, mode)
            if uid is not None:
                os.fchown(out.fileno(), uid, gid)
        os.replace(temporary, path)
        if os.name == 'posix':
            directory = os.open(path.parent, os.O_RDONLY | os.O_DIRECTORY)
            try:
                os.fsync(directory)
            finally:
                os.close(directory)
    finally:
        if temporary.exists():
            temporary.unlink()


class FileUpdate:
    def __init__(self, path, data, before, mode=0o644):
        self.path, self.data, self.before, self.mode = path, data, before, mode
        self.after = sha(data)
        self.original = self.metadata = None
        self.written = False

    def inspect(self):
        safe_path(self.path.parent, self.path.name)
        if self.path.exists():
            info = self.path.stat()
            if not stat.S_ISREG(info.st_mode) or info.st_nlink != 1:
                raise ValueError('Destino nao e arquivo regular de link unico')
            data = self.path.read_bytes()
            if sha(data) not in {self.before, self.after}:
                raise ValueError('Arquivo difere da base e da atualizacao: ' + str(self.path))
            self.original, self.metadata = data, info
        elif self.before is not None:
            raise ValueError('Arquivo original ausente: ' + str(self.path))

    def install(self, backup):
        expected = None if self.original is None else sha(self.original)
        current = sha(self.path.read_bytes()) if self.path.exists() else None
        if current != expected or self.path.is_symlink():
            raise ValueError('Destino mudou depois da verificacao')
        if current == self.after:
            return
        if self.original is not None:
            with backup.open('xb') as out:
                out.write(self.original)
        info = self.metadata
        mode = stat.S_IMODE(info.st_mode) if info else self.mode
        uid = (info.st_uid if info else 0) if os.name == 'posix' else None
        gid = info.st_gid if info else 0
        atomic(self.path, self.data, mode, uid, gid)
        self.written = True
        if sha(self.path.read_bytes()) != self.after:
            raise ValueError('Integridade apos gravar falhou')

    def rollback(self):
        if not self.written:
            return
        if self.path.is_symlink() or not self.path.is_file() or sha(self.path.read_bytes()) != self.after:
            raise ValueError('Rollback recusado: arquivo alterado por terceiro')
        if self.original is None:
            self.path.unlink()
        else:
            info = self.metadata
            atomic(self.path, self.original, stat.S_IMODE(info.st_mode),
                   info.st_uid if os.name == 'posix' else None, info.st_gid)
