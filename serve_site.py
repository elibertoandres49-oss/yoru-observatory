#!/usr/bin/env python3
"""Tiny local server for QISHの窝 · 个人博客.

Serves only the site folder on the loopback interface, then opens the default
browser. Python's standard library is the only dependency.
"""
from __future__ import annotations

import argparse
import functools
import http.server
import threading
import webbrowser
from pathlib import Path


ROOT = Path(__file__).resolve().parent


class SiteHandler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        ".webp": "image/webp",
        ".woff2": "font/woff2",
        ".json": "application/json; charset=utf-8",
    }

    def end_headers(self) -> None:
        self.send_header("Cache-Control", "no-cache")
        self.send_header("X-Content-Type-Options", "nosniff")
        super().end_headers()

    def log_message(self, format: str, *args) -> None:  # noqa: A002
        if getattr(self.server, "quiet", False):
            return
        super().log_message(format, *args)


class SiteServer(http.server.ThreadingHTTPServer):
    allow_reuse_address = True
    daemon_threads = True


def make_server(port: int, quiet: bool = False) -> SiteServer:
    handler = functools.partial(SiteHandler, directory=str(ROOT))
    server = SiteServer(("127.0.0.1", port), handler)
    server.quiet = quiet  # type: ignore[attr-defined]
    return server


def main() -> None:
    parser = argparse.ArgumentParser(description="Serve the QISHの窝 blog locally.")
    parser.add_argument("--port", type=int, default=8765, help="Loopback port (default: 8765, 0 picks a free one)")
    parser.add_argument("--no-browser", action="store_true", help="Do not open a browser window")
    parser.add_argument("--quiet", action="store_true", help="Do not print request logs")
    args = parser.parse_args()

    try:
        server = make_server(args.port, quiet=args.quiet)
    except OSError:
        server = make_server(0, quiet=args.quiet)

    port = server.server_address[1]
    url = f"http://127.0.0.1:{port}/"
    print()
    print("  QISHの窝 · 个人博客")
    print(f"  {url}")
    print("  只会监听本机 127.0.0.1；关闭这个窗口或按 Ctrl+C 即可停止。")
    print()
    if not args.no_browser:
        threading.Timer(0.65, lambda: webbrowser.open(url)).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
