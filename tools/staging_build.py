"""Build a frontend for an explicit isolated API, in a new output directory."""
import argparse
import json
import os
from pathlib import Path
import shutil
import subprocess
from urllib.parse import urlsplit


PRODUCTION_HOSTS = {"api.iaclube.help", "lms.iaclube.help", "iaclube.help", "www.iaclube.help", "147.93.37.72"}


def isolated_origin(raw, https_only=False):
    value = urlsplit(raw)
    if (value.scheme not in {"http", "https"} or not value.hostname or value.username or value.password or
            value.path not in {"", "/"} or value.query or value.fragment or
            value.hostname.lower().rstrip(".") in PRODUCTION_HOSTS or
            (value.scheme != "https" and (https_only or value.hostname.lower() not in {"localhost", "127.0.0.1", "::1"}))):
        raise ValueError("use an isolated HTTPS origin (loopback HTTP only for the legacy local build)")
    value.port  # Validate malformed ports before creating output or invoking npm.
    return value


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--api-url", required=True)
    parser.add_argument("--output", required=True)
    parser.add_argument("--lms-origin", help="Explicit isolated LMS HTTPS origin; required with --gateway-origin")
    parser.add_argument("--gateway-origin", help="Private gateway HTTPS base origin, without wildcard label")
    parser.add_argument("--direct-vite", action="store_true", help="Use local Node/Vite when npm is unavailable; only if build script is exactly vite build")
    args = parser.parse_args()
    private = bool(args.gateway_origin or args.lms_origin)
    try:
        api = isolated_origin(args.api_url, https_only=private)
        if private:
            if not args.gateway_origin or not args.lms_origin:
                raise ValueError("--lms-origin and --gateway-origin must be supplied together")
            lms = isolated_origin(args.lms_origin, https_only=True)
            gateway = isolated_origin(args.gateway_origin, https_only=True)
            hosts = [value.hostname.lower() for value in (api, lms, gateway)]
            if len(set(hosts)) != 3 or any(host.endswith("." + hosts[2]) for host in hosts[:2]):
                raise ValueError("API, LMS and gateway need exclusive hostnames")
    except ValueError as error:
        parser.error(str(error))
    output = Path(args.output)
    repo = Path(__file__).resolve().parent.parent
    if not output.is_absolute() or output.exists() or output.is_symlink() or not output.parent.is_dir():
        parser.error("output must be a new absolute path under an existing directory")
    parent = output.parent.resolve()
    if parent == repo or repo in parent.parents:
        parser.error("output must be outside the source checkout")
    output.mkdir(mode=0o700)
    env = {key: value for key, value in os.environ.items() if not key.upper().startswith("VITE_")}
    env["VITE_API_URL"] = args.api_url.rstrip("/")
    if private:
        env["VITE_SCORM_LMS_ORIGIN"] = args.lms_origin.rstrip("/")
        env["VITE_SCORM_GATEWAY_ORIGIN"] = args.gateway_origin.rstrip("/")
    env["LMS_STAGING_BUILD"] = "1"
    env["LMS_STAGING_ENV_DIR"] = str(output)
    if args.direct_vite:
        if json.loads((repo / 'package.json').read_text(encoding='utf-8')).get('scripts', {}).get('build') != 'vite build':
            parser.error("direct Vite cannot bypass a different build script")
        node = shutil.which('node')
        vite = repo / 'node_modules/vite/bin/vite.js'
        if not node or not vite.is_file():
            parser.error("local Node and installed Vite are required")
        command = [node, str(vite), 'build']
    else:
        command = ["npm.cmd" if os.name == "nt" else "npm", "run", "build", "--"]
    subprocess.run([*command, "--mode", "staging", "--outDir", str(output)], cwd=repo, env=env, check=True)
    # Whitelist only generic application branding, never published SCORM,
    # event logos, .htaccess or arbitrary files in public/.
    for name in ("favicon.png", "footer-ccom.png", "footer-nmi.png", "footer-unb.png", "icons.svg",
                 "icon-iaclube.svg", "logo-iaclube.svg", "logo-iaclube_menos.svg"):
        source = repo / "public" / name
        if source.is_symlink() or not source.is_file():
            raise RuntimeError("Expected generic public asset missing or unsafe: " + name)
        shutil.copyfile(source, output / name)
    print("Built isolated frontend in", output)


if __name__ == "__main__":
    main()
