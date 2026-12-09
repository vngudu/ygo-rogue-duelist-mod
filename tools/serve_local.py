"""Serve a local web build with correct MIME types.

Python's http.server takes MIME types from the Windows registry, which can
map .mjs to text/plain; browsers then refuse to load it as a module.

Usage: python -B tools/serve_local.py [--port 8000] [--directory releases/web-local]
"""
import argparse
import functools
import http.server

TYPES = {
    ".js": "text/javascript",
    ".mjs": "text/javascript",
    ".wasm": "application/wasm",
    ".json": "application/json",
    ".webmanifest": "application/manifest+json",
    ".svg": "image/svg+xml",
    ".webp": "image/webp",
}


class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, **TYPES}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--port", type=int, default=8000)
    parser.add_argument("--directory", default="releases/web-local")
    args = parser.parse_args()
    handler = functools.partial(Handler, directory=args.directory)
    with http.server.ThreadingHTTPServer(("127.0.0.1", args.port), handler) as server:
        print(f"Serving {args.directory} at http://localhost:{args.port}")
        server.serve_forever()


if __name__ == "__main__":
    main()
