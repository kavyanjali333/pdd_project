"""Unit tests for the Python OCR & document verification engine."""

import io
import unittest

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

from ocr_engine import DISCLAIMER, analyze_document
from server import is_authorized_request


def _make_png_bytes(width: int = 900, height: int = 600, color=(240, 244, 248), blur: bool = False) -> bytes:
    img = Image.new("RGB", (width, height), color)
    draw = ImageDraw.Draw(img)
    # Draw crisp dark geometric lines/text-like blocks for Laplacian sharpness
    for y in range(60, height - 60, 45):
        draw.rectangle([80, y, width - 80, y + 14], fill=(15, 41, 74))
    if blur:
        img = img.filter(ImageFilter.GaussianBlur(radius=9))
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


class TestOCREngine(unittest.TestCase):
    def test_empty_file_returns_missing_information(self) -> None:
        result = analyze_document(document_type="passport", file_bytes=b"", filename="empty.png")
        self.assertEqual(result["status"], "Missing Information")
        self.assertEqual(result["disclaimer"], DISCLAIMER)

    def test_low_resolution_passport_needs_correction(self) -> None:
        small = _make_png_bytes(width=200, height=150)
        result = analyze_document(document_type="passport", file_bytes=small, filename="passport.png")
        self.assertEqual(result["status"], "Needs Correction")
        self.assertFalse(result["readability"]["isReadable"])
        self.assertTrue(any("Low image resolution" in issue for issue in result["issues"]))

    def test_blurry_document_detected(self) -> None:
        blurry = _make_png_bytes(width=900, height=600, blur=True)
        result = analyze_document(document_type="bank_statement", file_bytes=blurry, filename="bank.png")
        self.assertEqual(result["status"], "Needs Correction")
        self.assertTrue(any("blurry" in issue.lower() for issue in result["issues"]))

    def test_photograph_rejects_pdf(self) -> None:
        pdf_bytes = b"%PDF-1.4\n(Sample photo pdf)\n%%EOF"
        result = analyze_document(
            document_type="photograph",
            file_bytes=pdf_bytes,
            filename="photo.pdf",
            mime_type="application/pdf",
        )
        self.assertEqual(result["status"], "Needs Correction")
        self.assertTrue(any("JPG or PNG" in issue for issue in result["issues"]))

    def test_bank_statement_pdf_with_keywords_verified(self) -> None:
        body = (
            b"%PDF-1.4\n"
            b"(NATIONAL BANK OFFICIAL STATEMENT)\n"
            b"(ACCOUNT HOLDER: JANE DOE  CLOSING BALANCE: USD 12,500.00)\n"
            b"(STATEMENT DATE: 2026-10-15)\n"
            + b" " * 1200
            + b"\n%%EOF"
        )
        result = analyze_document(
            document_type="bank_statement",
            file_bytes=body,
            filename="statement.pdf",
            mime_type="application/pdf",
        )
        self.assertEqual(result["status"], "Verified")
        self.assertEqual(result["ocrMode"], "pdf_text")
        self.assertIn("BANK", result["extractedFields"]["matchedKeywords"])

    def test_passport_pdf_detects_near_expiry(self) -> None:
        body = (
            b"%PDF-1.4\n"
            b"(PASSPORT NO: AB1234567)\n"
            b"(EXPIRY DATE: 2027-01-15)\n"
            + b" " * 1200
            + b"\n%%EOF"
        )
        result = analyze_document(
            document_type="passport",
            file_bytes=body,
            filename="passport.pdf",
            mime_type="application/pdf",
        )
        self.assertEqual(result["status"], "Needs Correction")
        self.assertEqual(result["extractedFields"]["passportNumberMasked"], "AB*****67")
        self.assertTrue(any("180 days" in issue for issue in result["issues"]))

    def test_passport_pdf_detects_expired_date(self) -> None:
        body = (
            b"%PDF-1.4\n"
            b"(PASSPORT NO: XY9876543)\n"
            b"(EXPIRY DATE: 2023-05-01)\n"
            + b" " * 1200
            + b"\n%%EOF"
        )
        result = analyze_document(
            document_type="passport",
            file_bytes=body,
            filename="expired_passport.pdf",
            mime_type="application/pdf",
        )
        self.assertEqual(result["status"], "Needs Correction")
        self.assertTrue(any("expired" in issue.lower() for issue in result["issues"]))

    def test_passport_pdf_missing_number_flagged(self) -> None:
        body = (
            b"%PDF-1.4\n"
            b"(TRAVEL DOCUMENT HOLDER JOHN DOE)\n"
            + b" " * 1200
            + b"\n%%EOF"
        )
        result = analyze_document(
            document_type="passport",
            file_bytes=body,
            filename="incomplete_passport.pdf",
            mime_type="application/pdf",
        )
        self.assertEqual(result["status"], "Missing Information")

    def test_ocr_api_key_authorization(self) -> None:
        self.assertTrue(is_authorized_request(None, expected_key=""))
        self.assertFalse(is_authorized_request(None, expected_key="secret-ocr-key"))
        self.assertFalse(is_authorized_request("wrong-key", expected_key="secret-ocr-key"))
        self.assertTrue(is_authorized_request("secret-ocr-key", expected_key="secret-ocr-key"))


if __name__ == "__main__":
    unittest.main()
