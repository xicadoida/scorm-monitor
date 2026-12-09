import ftplib
import posixpath
from publication_fixtures import FakeFTP


class LegacyListFTP(FakeFTP):
    def __init__(self):
        super().__init__()
        self.current = '/'

    def mlsd(self, path):
        raise ftplib.error_perm('500 Unknown command.')

    def sendcmd(self, command):
        assert command == 'SYST'
        return '215 UNIX Type: L8'

    def pwd(self):
        return self.current

    def cwd(self, path):
        if path != '/' and (path not in self.nodes or self.nodes[path] is not None):
            raise ftplib.error_perm('550 Directory inaccessible')
        self.current = path

    def retrlines(self, command, callback):
        assert command == 'LIST -a'
        self.hook('list', self.current, '', False)
        for path, value in list(self.nodes.items()):
            if path != self.current and posixpath.dirname(path) == self.current:
                mode = 'drwxr-xr-x' if value is None else '-rw-r--r--'
                callback(f'{mode} 1 ftp ftp 32 Dec 08 12:01 {posixpath.basename(path)}')

    def close(self):
        pass
