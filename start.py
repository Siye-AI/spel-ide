"""Startar spelet: kör  python start.py  så öppnas det i webbläsaren."""
import atexit
import functools
import http.server
import pathlib
import shutil
import subprocess
import sys
import webbrowser

ROOT = pathlib.Path(__file__).resolve().parent


class Handler(http.server.SimpleHTTPRequestHandler):
    # Windows kan ha fel filtyp för .js i registret, och då vägrar webbläsaren ladda koden.
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        ".js": "text/javascript",
    }

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")  # ändringar i koden syns direkt
        super().end_headers()

    def log_message(self, *args):
        pass


class Server(http.server.ThreadingHTTPServer):
    allow_reuse_address = False  # annars kan två spel råka dela port på Windows


def make_server(handler, port):
    """Samma port varje gång, annars glömmer webbläsaren rekord och inställningar."""
    try:
        return Server(("127.0.0.1", port), handler)
    except OSError:
        return Server(("127.0.0.1", 0), handler)  # upptagen: låt datorn välja en ledig


def start_online_server():
    """Startar servern för spel över nätet på den här datorn, om Node finns. Stängs när spelet stängs."""
    node = shutil.which("node")
    if not node:
        print("Node is not installed, so Play online only works with a server on the internet.")
        return
    proc = subprocess.Popen([node, str(ROOT / "server" / "server.mjs")], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    atexit.register(proc.terminate)


def main():
    handler = functools.partial(Handler, directory=str(ROOT))
    if len(sys.argv) == 1:
        start_online_server()  # tester med eget portnummer startar sin egen
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8737
    with make_server(handler, port) as server:
        url = f"http://127.0.0.1:{server.server_address[1]}/"
        print(f"Game running at {url}\nPress Ctrl+C to quit.", flush=True)
        if len(sys.argv) == 1:
            webbrowser.open(url)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            print("Stopped.")


if __name__ == "__main__":
    main()
