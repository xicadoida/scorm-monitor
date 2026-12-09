"""Serve apenas os fixtures compilados em loopback, com headers fictícios.

As políticas locais demonstram requisitos de hospedagem. Não configuram IIS,
Apache, Hostinger ou o VPS e não equivalem a uma homologação operacional.
"""
import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlsplit


class FixtureHandler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("X-Content-Type-Options", "nosniff")
        if self.server.role == "lms":
            query = parse_qs(urlsplit(self.path).query)
            frames = self.server.content_origin if query.get("playerOrigin") else "'self'"
            if query.get('gatewayOrigin'):
                gateway = urlsplit(query['gatewayOrigin'][0])
                frames = f'http://*.{gateway.netloc}' if gateway.hostname == 'scorm.localhost' and gateway.scheme == 'http' else "'none'"
            self.send_header("Content-Security-Policy", f"frame-ancestors 'self'; frame-src {frames}; object-src 'none'")
        else:
            self.send_header("Content-Security-Policy", f"frame-ancestors {self.server.lms_origin} {self.server.content_origin}; frame-src 'self'; object-src 'none'")
        super().end_headers()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", required=True, type=int)
    parser.add_argument("--directory", required=True)
    parser.add_argument("--role", required=True, choices=("lms", "content"))
    parser.add_argument("--lms-origin", required=True)
    parser.add_argument("--content-origin", required=True)
    args = parser.parse_args()
    server = ThreadingHTTPServer(("127.0.0.1", args.port), partial(FixtureHandler, directory=args.directory))
    server.role = args.role
    server.lms_origin = args.lms_origin
    server.content_origin = args.content_origin
    server.serve_forever()


if __name__ == "__main__":
    main()
