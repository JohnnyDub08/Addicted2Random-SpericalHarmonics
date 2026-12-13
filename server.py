#!/usr/bin/env python3
"""Lokaler Server für Addicted2Random.

Start:   python3 server.py
Beenden: Strg+C – schließt auch alte Python-Server, die beim Start einen Port belegt hatten.

Öffnet den Browser auf http://localhost:<Port>/. Die Adresse muss "localhost"
heißen: nur dort (und über https) erlaubt der Browser die Audio-Bausteine von
p5.sound. Unter http://0.0.0.0, http://[::] oder einer IP-Adresse bleibt die
Seite bei "Loading..." stehen und es kommt kein Ton.
"""
import http.server
import os
import signal
import socket
import socketserver
import subprocess
import webbrowser

FIRST_PORT = 8000
old_python_servers = {}   # PID -> Port: alte Python-Server, die beim Beenden mit geschlossen werden

os.chdir(os.path.dirname(os.path.abspath(__file__)))


class Handler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        # Nichts zwischenspeichern: nach einer Änderung reicht Neu-Laden im Browser.
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def log_message(self, *args):
        pass


class Server(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True


def port_in_use(port):
    """True, wenn auf dem Port schon ein Server antwortet – über IPv4 oder IPv6."""
    for family, address in ((socket.AF_INET, "127.0.0.1"), (socket.AF_INET6, "::1")):
        try:
            with socket.socket(family, socket.SOCK_STREAM) as probe:
                probe.settimeout(0.3)
                if probe.connect_ex((address, port)) == 0:
                    return True
        except OSError:
            pass
    return False


def python_listeners(port):
    """Nummern der Python-Prozesse, die auf dem Port lauschen (über lsof)."""
    try:
        found = subprocess.run(["lsof", "-nP", "-t", "-iTCP:%d" % port, "-sTCP:LISTEN"],
                               capture_output=True, text=True).stdout.split()
    except OSError:   # lsof nicht vorhanden
        return []
    pids = []
    for pid in sorted({int(p) for p in found}):
        name = subprocess.run(["ps", "-p", str(pid), "-o", "comm="], capture_output=True, text=True).stdout
        if pid != os.getpid() and "python" in os.path.basename(name.strip()).lower():
            pids.append(pid)
    return pids


def report_busy(port):
    pids = python_listeners(port)
    for pid in pids:
        old_python_servers[pid] = port
    if pids:
        print("Port %d ist belegt: alter Python-Server (PID %s) – wird beim Beenden mit Strg+C mit geschlossen."
              % (port, ", ".join(map(str, pids))))
    else:
        print("Port %d ist belegt: dort läuft schon ein anderer Server." % port)
        print("  Anzeigen: lsof -nP -iTCP:%d -sTCP:LISTEN   (beenden: kill <PID>)" % port)


def start():
    for port in range(FIRST_PORT, FIRST_PORT + 20):   # ist ein Port belegt, den nächsten nehmen
        if port_in_use(port):
            report_busy(port)
            continue
        try:
            return Server(("localhost", port), Handler)
        except OSError:
            report_busy(port)
            continue
    raise SystemExit("Kein freier Port zwischen %d und %d." % (FIRST_PORT, FIRST_PORT + 19))


def close_old_servers():
    for pid, port in old_python_servers.items():
        try:
            os.kill(pid, signal.SIGTERM)
            print("Alten Python-Server auf Port %d geschlossen (PID %d)." % (port, pid))
        except ProcessLookupError:
            pass   # schon beendet
        except PermissionError:
            print("Python-Server auf Port %d (PID %d) gehört einem anderen Benutzer – nicht geschlossen." % (port, pid))


stopped = False
with start() as server:
    url = "http://localhost:%d/" % server.server_address[1]
    print("Addicted2Random läuft auf " + url + "  (beenden mit Strg+C)")
    webbrowser.open(url)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        stopped = True
if stopped:
    close_old_servers()
