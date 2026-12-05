"""Stage only the static public sources and the separate scenario worker."""
from pathlib import Path
from urllib.request import urlopen
from hashlib import sha256
import shutil
import sys

SCRIPT = "https://raw.githubusercontent.com/jorgescu/drum-interlock-lab/53e2d66fb874676bb97002716068ceca3875f8e4/console/scenarios.mjs"
DIGEST = "61384477b20f817c6a7db29db86c4a7b19331f956563602c432afe88a33d3cdd"
def runner(dest):
    data = dest.read_bytes() if dest.exists() else urlopen(SCRIPT,timeout=60).read()
    if sha256(data).hexdigest()!=DIGEST:
        raise ValueError("Worker digest mismatch")
    dest.write_bytes(data)

if __name__ == "__main__":
    dest=Path(sys.argv[1])
    source=Path(__file__).resolve().parents[1]
    dest.mkdir(parents=True, exist_ok=False)
    for path in (source/"web").iterdir():
        if path.is_dir() and path.name=="local":
            continue
        if path.is_symlink() or path.suffix not in {".mjs",".json",".css",".html",".svg"}:
            raise ValueError(path)
        shutil.copy(path,dest)
    shutil.copy(source/"LICENSE",dest)
    runner(dest/"scenarios.mjs")
