"""Run only the validated staging API, bound to the local interface."""
import argparse
from pathlib import Path
import sys


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, required=True)
    args = parser.parse_args()
    if not 1024 <= args.port <= 65535:
        parser.error("choose a non-privileged staging port")
    sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "backend"))
    from staging_main import app
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=args.port, reload=False)


if __name__ == "__main__":
    main()
