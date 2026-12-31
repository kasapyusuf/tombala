"""Offline checks. Run from any directory with Python 3.9+ and Node.js 20+."""
from html.parser import HTMLParser
import json
from pathlib import Path
import struct
import subprocess
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parents[1]


def local(path):
    file = (ROOT / unquote(urlsplit(path).path)).resolve()
    assert ROOT in file.parents and file.is_file(), f"Missing local file: {path}"
    return file


class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids = set()
        self.manifests = []
        self.script = None

    def handle_starttag(self, tag, attrs):
        data = dict(attrs)
        if data.get("id"):
            assert data["id"] not in self.ids, f"Duplicate id: {data['id']}"
            self.ids.add(data["id"])
        src = data.get("href" if tag == "link" else "src")
        if tag == "script" and not src and data.get("type", "") in ("", "module", "text/javascript"):
            self.script = []
        if not src or tag not in ("script", "img", "link"):
            return
        if urlsplit(src).scheme or src.startswith("//"):
            if tag == "script":
                assert src.startswith("https://") and data.get("integrity", "").startswith("sha")
                assert data.get("crossorigin") == "anonymous"
            return
        file = local(src)
        if data.get("rel") == "manifest":
            self.manifests.append(json.loads(file.read_text(encoding="utf-8-sig")))

    def handle_data(self, data):
        if self.script is not None:
            self.script.append(data)

    def handle_endtag(self, tag):
        if tag == "script" and self.script is not None:
            subprocess.run(["node", "--check"], input="".join(self.script), text=True, check=True)
            self.script = None


def main():
    for html in ROOT.glob("*.html"):
        page = Page()
        page.feed(html.read_text(encoding="utf-8-sig"))
        page.close()
        if html.name == "index.html":
            assert len(page.manifests) == 1
            manifest = page.manifests[0]
            assert local(manifest["start_url"]) == html
            sizes = set()
            for icon in manifest["icons"]:
                raw = local(icon["src"]).read_bytes()
                if icon["type"] == "image/png":
                    assert raw.startswith(b"\x89PNG\r\n\x1a\n")
                    width, height = struct.unpack(">II", raw[16:24])
                    assert icon["sizes"] == f"{width}x{height}"
                    sizes.add(width)
            assert {192, 512} <= sizes
            assert "lang=" in html.read_text() and page.ids
            check_page(page)
    for script in ROOT.rglob("*.js"):
        if not {"node_modules", ".git"}.intersection(script.relative_to(ROOT).parts):
            subprocess.run(["node", "--check", str(script)], check=True)
    print("Page, manifest, icons and JavaScript checks passed.")


def check_page(page):
    required = {"auto-draw-btn", "card-link-list", "draw-btn", "generated-cards-grid"}
    assert required <= page.ids, f"Missing controls: {required - page.ids}"


if __name__ == "__main__":
    main()
