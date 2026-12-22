"""Build or verify the four-file CyberGuard distribution without extra packages."""
from pathlib import Path
import sys
from zipfile import ZipFile, ZipInfo

docs = Path(__file__).resolve().parents[1] / "docs"
files = {f"cyberguard/{name}": (docs / "skills/cyberguard" / name).read_bytes()
         for name in ("SKILL.md", "cli.mjs", "review.mjs", "example.json")}
archive = docs / "cyberguard.zip"
if "--check" not in sys.argv:
    with ZipFile(archive, "w") as output:
        for name, data in files.items():
            output.writestr(ZipInfo(name), data)
with ZipFile(archive) as package:
    if package.namelist() != list(files) or any(
        package.read(name) != data for name, data in files.items()
    ):
        raise SystemExit("Rebuild with python scripts/package_skill.py")
