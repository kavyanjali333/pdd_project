"""
HTTP Microservice wrapper for the Python OCR & Document Verification Engine.
Uses Python standard library ThreadingHTTPServer so it starts cleanly with zero
web-framework setup overhead while serving JSON endpoints for the Node backend.
"""

from __future__ import annotations

import hmac
import json
import os
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from typing import Any

try:
    from dotenv import load_dotenv

    load_dotenv()
except ImportError:
    pass

from ocr_engine import _is_tesseract_available, analyze_document, decode_base64_payload

HOST = os.environ.get("OCR_HOST", "127.0.0.1")
PORT = int(os.environ.get("OCR_PORT", "8000"))
MAX_BYTES = int(os.environ.get("MAX_IMAGE_SIZE_MB", "10")) * 1024 * 1024


def get_configured_api_key() -> str:
    return os.environ.get("OCR_API_KEY", "").strip()


def is_authorized_request(provided_key: str | None, expected_key: str | None = None) -> bool:
    """Validate optional shared OCR_API_KEY using constant-time comparison."""
    expected = (expected_key if expected_key is not None else get_configured_api_key()).strip()
    if not expected:
        return True
    if not provided_key:
        return False
    return hmac.compare_digest(provided_key.strip(), expected)


class OCRHandler(BaseHTTPRequestHandler):
    """REST JSON handler for /health and /analyze."""

    def _send_json(self, status_code: int, payload: dict[str, Any]) -> None:
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status_code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, format: str, *args: Any) -> None:  # noqa: A002
        # Keep logs minimal and free of sensitive document payloads or keys
        print(f"[OCR-Service] {self.address_string()} - {format % args}")

    def do_GET(self) -> None:  # noqa: N802
        if self.path == "/health":
            self._send_json(
                200,
                {
                    "status": "ok",
                    "service": "hassle-free-visa-ocr",
                    "tesseractAvailable": _is_tesseract_available(),
                    "authProtected": bool(get_configured_api_key()),
                },
            )
            return
        self._send_json(404, {"error": "Not found"})

    def do_POST(self) -> None:  # noqa: N802
        if self.path != "/analyze":
            self._send_json(404, {"error": "Not found"})
            return

        provided_key = self.headers.get("X-OCR-API-Key")
        if not is_authorized_request(provided_key):
            self._send_json(401, {"error": "Unauthorized OCR request"})
            return

        content_length = int(self.headers.get("Content-Length", "0"))
        if content_length <= 0 or content_length > MAX_BYTES * 2:
            self._send_json(400, {"error": "Invalid or oversized request payload"})
            return

        try:
            raw = self.rfile.read(content_length)
            payload = json.loads(raw.decode("utf-8"))
        except Exception:
            self._send_json(400, {"error": "Malformed JSON body"})
            return

        document_type = payload.get("documentType", "other")
        filename = payload.get("filename", "document")
        mime_type = payload.get("mimeType", "")
        file_path = payload.get("filePath")
        file_b64 = payload.get("fileBase64")

        try:
            file_bytes = decode_base64_payload(file_b64) if file_b64 else None
            result = analyze_document(
                document_type=document_type,
                file_bytes=file_bytes,
                file_path=file_path,
                filename=filename,
                mime_type=mime_type,
            )
            self._send_json(200, result)
        except FileNotFoundError:
            self._send_json(404, {"error": "Target document file not found"})
        except Exception as exc:
            self._send_json(500, {"error": f"OCR analysis failed: {type(exc).__name__}"})


def run_server() -> None:
    server = ThreadingHTTPServer((HOST, PORT), OCRHandler)
    print(f"Hassle-Free Visa OCR service listening on http://{HOST}:{PORT}")
    print(f"Tesseract binary available: {_is_tesseract_available()}")
    print(f"OCR API key protection enabled: {bool(get_configured_api_key())}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        server.server_close()


if __name__ == "__main__":
    run_server()
