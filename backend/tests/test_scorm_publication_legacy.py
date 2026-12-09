"""Repete a matriz de publicacao/falhas com MLSD indisponivel e LIST Unix."""
import test_scorm_publication as primary
from ftp_legacy_fixtures import LegacyListFTP


class LegacyPublicationTests(primary.PublicationTests):
    def setUp(self):
        super().setUp()
        self.remote = LegacyListFTP()
