"""Build a self-contained GitHub Pages edition of Trending Paper."""

import argparse
import json
import os
import shutil
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import app


def write_json(path, data):
    path.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")


def build(directory):
    directory.mkdir(parents=True, exist_ok=True)
    feeds_directory = directory / "data" / "feeds"
    paper_directory = directory / "data" / "papers"
    feeds_directory.mkdir(parents=True, exist_ok=True)
    paper_directory.mkdir(parents=True, exist_ok=True)

    papers = {}
    for period in sorted(app.PERIODS):
        feed = app.cached(("feed", period), 600, lambda: app.read_feed(period))
        write_json(feeds_directory / f"{period}.json", feed)
        papers.update((paper["id"], paper) for paper in feed["papers"])
        print(f"{period}: {len(feed['papers'])} papers", flush=True)
    if not papers:
        raise RuntimeError("The sources returned no papers. Keeping the previous edition.")

    def publish_paper(paper):
        identifier = paper["id"]
        summary = app.summarize(identifier)
        write_json(
            paper_directory / (identifier.replace("/", "~") + ".json"),
            {"paper": paper, "summary": summary},
        )
        return summary["kind"]

    with ThreadPoolExecutor(max_workers=3) as pool:
        kinds = list(pool.map(publish_paper, papers.values()))
    print(f"Built {len(kinds)} paper pages, including {kinds.count('abstract')} abstract fallbacks.", flush=True)

    source = app.ROOT / "static"
    for asset in ("app.js", "style.css", "icon.svg"):
        shutil.copyfile(source / asset, directory / asset)
    html = (source / "index.html").read_text(encoding="utf-8")
    html = html.replace('<html lang="en">', '<html lang="en" data-mode="static">')
    html = html.replace('href="/', 'href="./').replace('src="/', 'src="./')
    (directory / "index.html").write_text(html, encoding="utf-8")
    (directory / ".nojekyll").touch()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("directory", type=Path, nargs="?", default=Path("dist"))
    config = parser.parse_args()
    # A Pages build creates the public, keyless edition from the paper's full text.
    os.environ.pop("OPENAI_API_KEY", None)
    build(config.directory)
