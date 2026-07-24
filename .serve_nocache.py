import http.server, socketserver, sys

PORT = 8000

class NoCacheHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0')
        self.send_header('Pragma', 'no-cache')
        self.send_header('Expires', '0')
        super().end_headers()

# ThreadingHTTPServer — обслуживает параллельные запросы в отдельных потоках.
# Без этого браузер открывает 6+ TCP-соединений, но сервер обрабатывает их
# по одному — весь параллелизм браузера уходит в идлу.
class ThreadedServer(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True   # потоки не мешают Ctrl+C-shutdown

with ThreadedServer(('0.0.0.0', PORT), NoCacheHandler) as httpd:
    print(f'serving on 0.0.0.0:{PORT} (no-cache, threaded)', flush=True)
    httpd.serve_forever()
