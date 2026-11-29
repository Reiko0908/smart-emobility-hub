#!/usr/bin/env python3
"""
local dev server cho thư mục dist
chạy: python3 server.py rồi mở http://localhost:8080
"""
import http.server
import socketserver
import os
import webbrowser

PORT = 8080
DIST_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "dist")

class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=DIST_DIR, **kwargs)

    def end_headers(self):
        # always revalidate, so the browser never runs an old index.html/bundle after `npm run build`
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()

if __name__ == "__main__":
    os.chdir(DIST_DIR)
    with socketserver.TCPServer(("", PORT), Handler) as httpd:
        url = f"http://localhost:{PORT}"
        print("==============================================================")
        print(" SMART E-MOBILITY HUB MVP (HCMUT CO3001)")
        print(f" Serving interactive application at: {url}")
        print(" Press Ctrl+C to stop the server.")
        print("==============================================================")
        try:
            webbrowser.open(url)
        except Exception:
            pass
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nServer stopped.")
