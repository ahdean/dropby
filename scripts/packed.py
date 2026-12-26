"""The app's bigger data files, zipped: name.json.gz (src/lib/packed.ts unzips them in the browser).

Vercel keeps a whole copy of public/ for every deployment, so they're kept small.
The same data always makes the same file (no time stamp in it).
"""
import gzip, json


def write(path, data, **options):
    """Writes data as path + ".gz" (path is the plain name: "…/burden.json"), and gives the zipped size in bytes."""
    options.setdefault("separators", (",", ":"))
    body = gzip.compress(json.dumps(data, **options).encode("utf-8"), 9, mtime=0)
    with open(f"{path}.gz", "wb") as f:
        f.write(body)
    return len(body)


def read(path):
    """The data in path + ".gz"."""
    with gzip.open(f"{path}.gz", "rt", encoding="utf-8") as f:
        return json.load(f)
