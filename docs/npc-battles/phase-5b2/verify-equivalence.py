"""Compare the current ordinary engine with a local Git revision, without changing either checkout."""
import io
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import zipfile

root = Path(__file__).resolve().parents[3]
out = root / "artifacts/phase-5b2"
out.mkdir(parents=True, exist_ok=True)
revision = sys.argv[1] if len(sys.argv) > 1 else "efd5ae4"
measure = "--measure" in sys.argv[2:]
entry = Path("docs/npc-battles/phase-5b2") / ("measure.ts" if measure else "compare.ts")
build = """
const [entry, outfile] = process.argv.slice(1);
require('esbuild').buildSync({entryPoints:[entry], bundle:true, platform:'node', format:'esm', outfile});
"""


def run(label, worktree):
    bundle = out / (label + ".mjs")
    subprocess.run(["node", "-e", build, worktree / entry, bundle], cwd=root, check=True)
    result = subprocess.check_output(["node", bundle], cwd=root, text=True)
    (out / (label + ".txt")).write_text(result, encoding="utf-8")
    return result


with tempfile.TemporaryDirectory(dir=out) as temp:
    before = Path(temp)
    archive = subprocess.check_output(["git", "archive", "--format=zip", revision, "src"], cwd=root)
    with zipfile.ZipFile(io.BytesIO(archive)) as sources:
        sources.extractall(before)
    (before / entry).parent.mkdir(parents=True)
    shutil.copyfile(root / entry, before / entry)
    reference = run("reference-timing" if measure else "reference-engine", before)
current = run("current-timing" if measure else "current-engine", root)
if measure:
    print("Reference", reference, sep="\n")
elif current != reference:
    sys.exit("Mismatch. Compare current-engine.txt and reference-engine.txt.")
print(current, end="")
