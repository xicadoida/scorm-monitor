"""Create a fresh staging SQLite database; never open an existing destination."""
import argparse
import os
from pathlib import Path
import sys


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", required=True, help="New absolute directory; must not exist")
    args = parser.parse_args()
    root = Path(args.root)
    repo = Path(__file__).resolve().parent.parent
    if not root.is_absolute() or root.exists() or root.is_symlink() or not root.parent.is_dir():
        parser.error("root must be a new absolute path under an existing directory")
    parent = root.parent.resolve()
    if parent == repo or repo in parent.parents or parent == repo.parent and root.name == repo.name:
        parser.error("root must be outside the source checkout")
    root.mkdir(mode=0o700)
    root = root.resolve()
    (root / ".lms-staging").write_text("IACLUBE isolated staging v1\n", encoding="utf-8")
    database = root / "database.sqlite"
    with database.open("xb"):
        pass
    os.environ["PYTHON_DOTENV_DISABLED"] = "1"
    os.environ["DATABASE_URL"] = "sqlite:///" + database.as_posix()
    sys.path.insert(0, str(repo / "backend"))
    from database import Base, engine
    import models  # noqa: F401
    Base.metadata.create_all(engine)
    engine.dispose()
    print("Created new isolated staging root and SQLite schema:", root)
    print("No courses, accounts, emails or production files were copied.")


if __name__ == "__main__":
    main()
