"""Run only the validated staging API, bound to the local interface."""
import argparse
from pathlib import Path
import sys


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, required=True)
    parser.add_argument("--gateway", action="store_true", help="Run the private SCORM service instead of the API")
    args = parser.parse_args()
    if not 1024 <= args.port <= 65535:
        parser.error("choose a non-privileged staging port")
    sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "backend"))
    if args.gateway:
        from staging_config import validate
        validate()
        import os
        if os.getenv("SCORM_CONTENT_ENABLED") != "1":
            parser.error("private SCORM gateway must be explicitly enabled")
        from scorm_content_app import app
    else:
        from staging_main import app
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=args.port, reload=False)


if __name__ == "__main__":
    main()
