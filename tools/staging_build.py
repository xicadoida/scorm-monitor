"""Build a frontend for an explicit isolated API, in a new output directory."""
import argparse
import os
from pathlib import Path
import shutil
import subprocess
from urllib.parse import urlsplit


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--api-url", required=True)
    parser.add_argument("--output", required=True)
    args = parser.parse_args()
    api = urlsplit(args.api_url)
    if (api.scheme not in {"http", "https"} or not api.hostname or api.username or api.password or
            api.path not in {"", "/"} or api.query or api.fragment or
            api.hostname.lower() in {"api.iaclube.help", "lms.iaclube.help", "iaclube.help", "www.iaclube.help", "147.93.37.72"} or
            (api.scheme != "https" and api.hostname.lower() not in {"localhost", "127.0.0.1", "::1"})):
        parser.error("API URL must be an isolated HTTPS origin or local loopback")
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
    env["LMS_STAGING_BUILD"] = "1"
    env["LMS_STAGING_ENV_DIR"] = str(output)
    npm = "npm.cmd" if os.name == "nt" else "npm"
    subprocess.run([npm, "run", "build", "--", "--mode", "staging", "--outDir", str(output)], cwd=repo, env=env, check=True)
    # Whitelist only generic application branding, never published SCORM,
    # event logos, .htaccess or arbitrary files in public/.
    for name in ("favicon.svg", "footer-ccom.png", "footer-nmi.png", "footer-unb.png", "icons.svg", "logo-iaclube.png"):
        source = repo / "public" / name
        if source.is_symlink() or not source.is_file():
            raise RuntimeError("Expected generic public asset missing or unsafe: " + name)
        shutil.copyfile(source, output / name)
    print("Built isolated frontend in", output)


if __name__ == "__main__":
    main()
