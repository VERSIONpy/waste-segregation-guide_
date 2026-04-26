from __future__ import annotations

import argparse
import http.server
import socketserver
from pathlib import Path


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Serve the Air Pollution Awareness Dashboard locally."
    )
    parser.add_argument("--port", type=int, default=8000, help="Port to serve on.")
    args = parser.parse_args()

    root = Path(__file__).resolve().parent
    handler = lambda *handler_args, **handler_kwargs: http.server.SimpleHTTPRequestHandler(  # noqa: E731
        *handler_args,
        directory=str(root),
        **handler_kwargs,
    )

    with socketserver.TCPServer(("127.0.0.1", args.port), handler) as server:
        print(f"Serving Air Pollution Awareness Dashboard at http://127.0.0.1:{args.port}")
        server.serve_forever()


if __name__ == "__main__":
    main()
