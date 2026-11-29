"""Serve the static prototype and its local-only capture route."""

import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit


class CampusHandler(SimpleHTTPRequestHandler):
    def send_head(self):
        path = urlsplit(self.path).path
        if path == "/figma-sheet/":
            self.send_response(308)
            self.send_header("Location", "/figma-sheet")
            self.send_header("Content-Length", "0")
            self.end_headers()
            return None
        if path == "/figma-sheet":
            self.path = "/index.html"
        return super().send_head()

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


if __name__ == "__main__":
    arguments = argparse.ArgumentParser(description=__doc__)
    arguments.add_argument("--port", type=int, default=8765)
    port = arguments.parse_args().port
    public = Path(__file__).resolve().parent / "dist"
    handler = partial(CampusHandler, directory=str(public))
    with ThreadingHTTPServer(("127.0.0.1", port), handler) as server:
        print(f"Lost and Found Campus at http://127.0.0.1:{port}", flush=True)
        server.serve_forever()
