"""Read-only repository size inventory. Run with python scripts/repo-size.py."""
from collections import Counter, defaultdict
from hashlib import sha256
import json
import os
from pathlib import Path
import subprocess


def git(*args, data=None):
    return subprocess.check_output(["git", *args], input=data)


def paths(*args):
    return set(os.fsdecode(path) for path in git("ls-files", "-z", *args).split(b"\0") if path)


def category(path):
    if path.startswith("docs/"):
        if path.endswith(".md"):
            return "documentation"
        if Path(path).suffix.lower() in {".mp4", ".png", ".gif", ".webm", ".zip"}:
            return "documentation media"
        return "documentation scripts and data"
    return path.split("/")[0] if "/" in path else "root files"


def main():
    os.chdir(os.fsdecode(git("rev-parse", "--show-toplevel")).strip())
    tracked = paths("--cached")
    untracked = paths("--others", "--exclude-standard")
    staged = set(os.fsdecode(p) for p in git("diff", "--cached", "--name-only", "-z").split(b"\0") if p)
    categories, directories, working_tree = Counter(), Counter(), Counter()
    duplicates = defaultdict(list)
    large = []
    for name in sorted(tracked | untracked):
        path = Path(name)
        if not path.is_file():
            continue
        size = path.stat().st_size
        categories[category(name)] += size
        directories["/".join(path.parts[:2]) if len(path.parts)>2 else category(name)] += size
        if size > 5_000_000:
            large.append([size, name, "tracked" if name in tracked else "untracked", name in staged])
        if path.suffix.lower() in {".riv", ".png", ".jpg", ".jpeg", ".webp", ".gif", ".ico",
                                   ".wasm", ".woff", ".woff2", ".ttf", ".otf", ".mp4", ".webm", ".zip"}:
            duplicates[sha256(path.read_bytes()).hexdigest()].append(name)
    # The staged version can differ in size from both HEAD and the working copy.
    indexed = {}
    for entry in git("ls-files", "--stage", "-z").split(b"\0"):
        if entry:
            meta, name = entry.split(b"\t", 1)
            _, oid, stage = meta.split()
            if stage == b"0":
                indexed[os.fsdecode(name)] = oid
    object_sizes = {}
    if indexed:
        for line in git("cat-file", "--batch-check=%(objectname) %(objectsize)",
                        data=b"\n".join(set(indexed.values())) + b"\n").splitlines():
            oid, size = line.split()
            object_sizes[oid] = int(size)
    staged_large = sorted(([object_sizes[indexed[name]], name] for name in staged & indexed.keys()
                           if object_sizes[indexed[name]] > 5_000_000), reverse=True)
    for directory, children, files in os.walk(".", followlinks=False):
        children[:] = [child for child in children if child != ".git" and not os.path.islink(os.path.join(directory, child))
                       and not getattr(os.path, "isjunction", lambda _: False)(os.path.join(directory, child))]
        for filename in files:
            path = Path(directory, filename)
            if path.is_file() and not path.is_symlink():
                working_tree[path.parts[0] if len(path.parts)>1 else "root files"] += path.stat().st_size
    # Match objects by ID. Paths can contain spaces.
    objects = dict(line.partition(b" ")[::2] for line in git("rev-list", "--objects", "--all").splitlines())
    sizes = git("cat-file", "--batch-check=%(objectname) %(objecttype) %(objectsize) %(objectsize:disk)",
                data=b"\n".join(objects)+b"\n")
    historical, logical, disk = [], 0, 0
    for line in sizes.splitlines():
        oid, typ, size, packed = line.split()
        if typ == b"blob":
            logical += int(size)
            disk += int(packed)
            if int(size)>5_000_000:
                historical.append([int(size), os.fsdecode(objects[oid]), oid.decode()])
    print(json.dumps(dict(categories_bytes=categories, largest_directories=directories.most_common(20),
                          working_tree_bytes=working_tree, current_large_files=sorted(large,reverse=True),
                          projected_worktree_bytes=sum(categories.values()), staged_paths=len(staged),
                          index_tree_bytes=sum(object_sizes[oid] for oid in indexed.values()), staged_large_files=staged_large, historical_large_blobs=sorted(historical,reverse=True),
                          reachable_blob_bytes=logical, reachable_blob_disk_bytes=disk,
                          duplicate_binaries=[group for group in duplicates.values() if len(group)>1]),indent=2))


if __name__ == "__main__":
    main()
