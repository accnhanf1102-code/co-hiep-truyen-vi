#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Hãn Hải Quy Nghĩa Lục — Máy chủ tĩnh cục bộ không cache

Tự động thêm header no-store/no-cache cho mọi phản hồi để trình duyệt không lưu
bản CSS/JS cũ; chỉ cần nhấn F5 sau khi chỉnh sửa để thấy thay đổi ngay.

Cách dùng: python serve.py [cổng]
"""
import sys
import http.server
import socketserver

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8086
BIND = "127.0.0.1"


class NoCacheHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0")
        self.send_header("Pragma", "no-cache")
        self.send_header("Expires", "0")
        super().end_headers()

    def log_message(self, fmt, *args):
        sys.stderr.write("%s - %s\n" % (self.address_string(), fmt % args))


class ReusableServer(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True
    request_queue_size = 128

    def handle_error(self, request, client_address):
        _, err, _ = sys.exc_info()
        if isinstance(err, (ConnectionResetError, BrokenPipeError, ConnectionAbortedError)):
            return
        super().handle_error(request, client_address)


if __name__ == "__main__":
    with ReusableServer((BIND, PORT), NoCacheHandler) as httpd:
        print("May chu cuc bo Han Hai Quy Nghia Luc da khoi dong: http://%s:%d/start-screen-noST.html" % (BIND, PORT))
        print("Da tat cache trinh duyet. Nhan Ctrl+C de dung may chu.")
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nDa dung may chu.")
