#!/usr/bin/env python3
"""Start Call Scribe: serves this folder on http://127.0.0.1:8794 (this laptop only) and opens it in the browser.
  python run.py
Localhost is needed so the browser allows the microphone. Nothing is uploaded; the page only downloads the speech model once."""
import http.server, os, socketserver, threading, webbrowser

os.chdir(os.path.dirname(os.path.abspath(__file__)))
PORT = 8794


class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


socketserver.TCPServer.allow_reuse_address = True
with socketserver.TCPServer(("127.0.0.1", PORT), H) as s:
    threading.Timer(0.8, lambda: webbrowser.open("http://127.0.0.1:%d/" % PORT)).start()
    print("Call Scribe on http://127.0.0.1:%d/  (Ctrl+C to stop)" % PORT)
    try:
        s.serve_forever()
    except KeyboardInterrupt:
        pass
