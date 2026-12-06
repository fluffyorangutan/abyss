#!/usr/bin/env python3
"""serve flicks locally.

    python3 tools/serve.py          # port 8124, this mac only
    python3 tools/serve.py 9000     # some other port
    python3 tools/serve.py --lan    # also open to a phone on the same wifi
"""
import os, sys, socket, functools
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
ARGS = [a for a in sys.argv[1:] if a != "--lan"]
LAN = "--lan" in sys.argv[1:]
PORT = int(ARGS[0]) if ARGS else int(os.environ.get("PORT", 8124))


class Handler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def log_message(self, fmt, *args):
        sys.stderr.write("%s\n" % (fmt % args))


def lan_ip():
    # no packet is sent. the socket only reports which interface would carry one.
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        s.connect(("8.8.8.8", 80))
        return s.getsockname()[0]
    except OSError:
        return None
    finally:
        s.close()


class Server(ThreadingHTTPServer):
    # python's default queue holds 5 waiting connections. the browser asks for every
    # module of the app at once, and a connection past the fifth was reset, so a
    # page load could stop before the map's files arrived.
    request_queue_size = 128


os.chdir(ROOT)
httpd = Server(("0.0.0.0" if LAN else "127.0.0.1", PORT),
                            functools.partial(Handler, directory=ROOT))
lines = ["  flicks  http://localhost:%d" % PORT]
if LAN:
    ip = lan_ip()
    if ip:
        lines.append("  phone   http://%s:%d" % (ip, PORT))
    else:
        lines.append("  phone   lan ip owed · could not read one")
try:
    with open(os.path.join(ROOT, "VERSION"), encoding="utf-8") as f:
        STAMP = f.readline().strip()
except OSError:
    STAMP = "version owed"
print("\n" + "\n".join(lines) + "\n  ctrl-c to stop\n  " + STAMP + "\n")
try:
    httpd.serve_forever()
except KeyboardInterrupt:
    print("\nstopped\n")
