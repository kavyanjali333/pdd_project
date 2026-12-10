"""
AI Document Verification & OCR Engine for Hassle-Free Visa Assistance.

Performs image readability checks (resolution, blur/sharpness, brightness,
contrast, face detection for passport photos), extracts text via Tesseract OCR
when available (with a clearly labelled structural/demo fallback when the
Tesseract binary is not installed), and validates required fields per document type.

Disclaimer: Automated OCR pre-checks assess readability and visible field
completeness only. They never verify document authenticity or guarantee embassy
or consulate acceptance.
"""

from __future__ import annotations

import base64
import io
import os
import re
import shutil
from datetime import datetime, timezone
from typing import Any

import cv2
import numpy as np
from PIL import Image

try:
    import pytesseract
except ImportError:  # pragma: no cover - optional runtime dependency
    pytesseract = None

DISCLAIMER = (
    "Automated OCR verification checks image readability and visible field "
    "completeness only. It does not verify document authenticity or guarantee "
    "acceptance by any embassy or immigration authority."
)

DATE_PATTERNS = [
    r"\b(\d{4}[-/]\d{2}[-/]\d{2})\b",
    r"\b(\d{2}[-/]\d{2}[-/]\d{4})\b",
    r"\b(\d{1,2}\s+(?:JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|SEPT|OCT|NOV|DEC)[A-Z]*\s+\d{4})\b",
]


def _resolve_tesseract_cmd() -> str | None:
    """Locate the Tesseract executable if installed."""
    configured = os.environ.get("TESSERACT_CMD", "").strip()
    if configured and os.path.exists(configured):
        return configured

    in_path = shutil.which("tesseract")
    if in_path:
        return in_path

    common_windows_paths = [
        r"C:\Program Files\Tesseract-OCR\tesseract.exe",
        r"C:\Program Files (x86)\Tesseract-OCR\tesseract.exe",
    ]
    for candidate in common_windows_paths:
        if os.path.exists(candidate):
            return candidate
    return None


def _is_tesseract_available() -> bool:
    return pytesseract is not None and _resolve_tesseract_cmd() is not None


def _decode_image_bytes(raw_bytes: bytes) -> np.ndarray | None:
    """Decode raw image bytes into an OpenCV BGR array."""
    arr = np.frombuffer(raw_bytes, dtype=np.uint8)
    img = cv2.imdecode(arr, cv2.IMREAD_COLOR)
    if img is not None:
        return img
    try:
        pil_img = Image.open(io.BytesIO(raw_bytes)).convert("RGB")
        return cv2.cvtColor(np.array(pil_img), cv2.COLOR_RGB2BGR)
    except Exception:
        return None


def _extract_pdf_text_basic(raw_bytes: bytes) -> str:
    """Lightweight text extraction for uncompressed/simple PDFs when rasterizers are absent."""
    decoded = raw_bytes.decode("latin-1", errors="ignore")
    chunks = re.findall(r"\(([^()]{2,200})\)", decoded)
    cleaned = " ".join(
        re.sub(r"\\[nrt]", " ", c).strip()
        for c in chunks
        if re.search(r"[A-Za-z0-9]", c)
    )
    return cleaned.strip()


def _analyze_image_quality(img: np.ndarray) -> dict[str, Any]:
    """Compute resolution, sharpness (Laplacian variance), brightness, and contrast."""
    height, width = img.shape[:2]
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    blur_score = float(cv2.Laplacian(gray, cv2.CV_64F).var())
    brightness = float(np.mean(gray))
    contrast = float(np.std(gray))

    issues: list[str] = []
    if width < 400 or height < 300:
        issues.append(
            f"Low image resolution ({width}x{height}px). Upload at least 600x450px for clear inspection."
        )
    if blur_score < 45.0:
        issues.append(
            "Image appears blurry or out of focus. Re-scan or photograph in steady lighting."
        )
    if brightness < 55.0:
        issues.append("Image is too dark; important text or facial features may be obscured.")
    elif brightness > 238.0:
        issues.append("Image is overexposed/washed out; reduce glare or flash.")
    if contrast < 20.0:
        issues.append("Low contrast detected; ensure document text stands out clearly from background.")

    return {
        "width": int(width),
        "height": int(height),
        "blurScore": round(blur_score, 2),
        "brightness": round(brightness, 2),
        "contrast": round(contrast, 2),
        "isReadable": len(issues) == 0,
        "qualityIssues": issues,
    }


def _detect_face_in_photo(img: np.ndarray) -> dict[str, Any]:
    """Check whether a frontal face is visible for passport-style photographs."""
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    cascade_path = os.path.join(cv2.data.haarcascades, "haarcascade_frontalface_default.xml")
    if not os.path.exists(cascade_path):
        return {"checked": False, "faceCount": None}
    classifier = cv2.CascadeClassifier(cascade_path)
    faces = classifier.detectMultiScale(gray, scaleFactor=1.1, minNeighbors=4, minSize=(40, 40))
    return {"checked": True, "faceCount": int(len(faces))}


def _preprocess_for_ocr(img: np.ndarray) -> np.ndarray:
    """Enhance document image contrast and reduce noise before OCR."""
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    h, w = gray.shape[:2]
    if max(h, w) < 1000:
        scale = 1000.0 / max(h, w)
        gray = cv2.resize(gray, None, fx=scale, fy=scale, interpolation=cv2.INTER_CUBIC)
    denoised = cv2.bilateralFilter(gray, 7, 50, 50)
    return cv2.adaptiveThreshold(
        denoised, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY, 31, 11
    )


def _run_ocr(img: np.ndarray) -> tuple[str, str]:
    """Run Tesseract OCR when installed; otherwise return empty text with demo fallback indicator."""
    cmd = _resolve_tesseract_cmd()
    if pytesseract is None or not cmd:
        return "", "demo_fallback"

    pytesseract.pytesseract.tesseract_cmd = cmd
    processed = _preprocess_for_ocr(img)
    text_processed = pytesseract.image_to_string(processed, config="--psm 6")
    if len(text_processed.strip()) >= 20:
        return text_processed.strip(), "tesseract"
    text_raw = pytesseract.image_to_string(img, config="--psm 3")
    return (text_raw.strip() or text_processed.strip()), "tesseract"


def _parse_dates(text: str) -> list[datetime]:
    """Parse candidate dates found in extracted OCR text."""
    found: list[datetime] = []
    formats = [
        "%Y-%m-%d",
        "%Y/%m/%d",
        "%d-%m-%Y",
        "%d/%m/%Y",
        "%d %b %Y",
        "%d %B %Y",
    ]
    upper_text = text.upper()
    for pattern in DATE_PATTERNS:
        for match in re.findall(pattern, upper_text):
            cleaned = re.sub(r"\s+", " ", match.strip()).replace("SEPT", "SEP")
            for fmt in formats:
                try:
                    dt = datetime.strptime(cleaned, fmt).replace(tzinfo=timezone.utc)
                    found.append(dt)
                    break
                except ValueError:
                    continue
    return found


def _mask_passport(number: str) -> str:
    """Mask sensitive passport digits before storing/returning summaries."""
    if len(number) <= 4:
        return "*" * len(number)
    return f"{number[:2]}{'*' * (len(number) - 4)}{number[-2:]}"


def _validate_passport(
    text: str, quality: dict[str, Any], ocr_mode: str, filename: str
) -> dict[str, Any]:
    issues = list(quality["qualityIssues"])
    suggestions: list[str] = []
    extracted: dict[str, Any] = {}

    upper = text.upper()
    passport_match = re.search(
        r"(?:PASSPORT\s*(?:NO|NUMBER|#)?[:\s]*)([A-Z0-9]{6,9})\b", upper
    ) or re.search(r"\b([A-Z]{1,2}[0-9]{6,8})\b", upper)
    mrz_match = re.search(r"(P<[A-Z<]{10,42})", upper.replace(" ", ""))

    if passport_match:
        extracted["passportNumberMasked"] = _mask_passport(passport_match.group(1))
    if mrz_match:
        extracted["mrzDetected"] = True

    dates = _parse_dates(text)
    now = datetime.now(timezone.utc)
    future_dates = sorted([d for d in dates if d > now])
    past_or_expired = sorted([d for d in dates if d <= now])

    if future_dates:
        latest_future = future_dates[-1]
        extracted["detectedExpiryDate"] = latest_future.strftime("%Y-%m-%d")
        days_remaining = (latest_future - now).days
        extracted["daysUntilExpiry"] = days_remaining
        if days_remaining < 180:
            issues.append(
                f"Passport validity is {days_remaining} days; most destinations require at least 6 months (180 days) remaining beyond travel dates."
            )
            suggestions.append("Renew your passport before submitting the embassy application.")
    elif past_or_expired and any(k in upper for k in ("EXP", "VALID", "PASSPORT")):
        extracted["detectedPastDates"] = [d.strftime("%Y-%m-%d") for d in past_or_expired[-2:]]
        issues.append("Detected expiry date appears to be expired (in the past). Verify passport validity.")
        suggestions.append("Upload a valid, unexpired passport bio-data page.")

    if ocr_mode in ("tesseract", "pdf_text"):
        if not passport_match and not mrz_match:
            issues.append("Could not detect a clear passport number or MRZ code.")
            suggestions.append(
                "Ensure both the photo page and the two-line machine-readable zone (MRZ) at the bottom are fully visible without glare."
            )
        if not dates:
            issues.append("Could not read issue or expiry dates clearly.")
            suggestions.append("Re-upload a sharper, flat scan of the passport bio page.")
    else:
        extracted["demoNote"] = (
            "Tesseract binary is not installed in this environment; image readability and structural checks ran locally."
        )
        if not quality["isReadable"]:
            suggestions.append("Provide a clearer, well-lit image of your passport bio-data page.")
        elif "passport" not in filename.lower() and not text:
            suggestions.append(
                "Install Tesseract OCR for full text extraction, or ensure the bio-data page and MRZ lines are sharp and uncropped."
            )

    if quality["qualityIssues"]:
        suggestions.append("Upload a high-resolution scan (300 DPI or >= 800px wide) on a dark, non-reflective surface.")

    if not quality["isReadable"]:
        status = "Needs Correction"
    elif ocr_mode in ("tesseract", "pdf_text") and (not passport_match and not mrz_match):
        status = "Missing Information"
    elif any("6 months" in i or "past" in i or "expired" in i.lower() for i in issues):
        status = "Needs Correction"
    elif ocr_mode == "demo_fallback" and not text:
        status = "Needs Correction" if issues else "Verified"
    else:
        status = "Verified" if not issues else "Needs Correction"

    return {
        "status": status,
        "extractedFields": extracted,
        "issues": issues,
        "suggestions": list(dict.fromkeys(suggestions)),
    }


def _validate_photograph(img: np.ndarray, quality: dict[str, Any]) -> dict[str, Any]:
    issues = list(quality["qualityIssues"])
    suggestions: list[str] = []
    face_info = _detect_face_in_photo(img)
    extracted: dict[str, Any] = {
        "dimensions": f"{quality['width']}x{quality['height']}",
        "faceDetection": face_info,
    }

    aspect = quality["width"] / max(quality["height"], 1)
    if aspect < 0.65 or aspect > 1.35:
        issues.append(
            "Photo aspect ratio does not match standard passport/visa portrait proportions (approx. 35x45mm or 2x2 in)."
        )
        suggestions.append("Crop the photo to a standard square (1:1) or 35x45mm portrait ratio.")

    if face_info.get("checked"):
        count = face_info.get("faceCount", 0)
        if count == 0:
            issues.append("No clear front-facing human face detected in the photograph.")
            suggestions.append(
                "Look directly at the camera against a plain light background with even lighting."
            )
        elif count > 1:
            issues.append("Multiple faces detected. Visa photographs must contain only the applicant.")
            suggestions.append("Upload a solo portrait photo.")

    status = "Verified" if not issues else "Needs Correction"
    return {
        "status": status,
        "extractedFields": extracted,
        "issues": issues,
        "suggestions": list(dict.fromkeys(suggestions)),
    }


def _validate_keyword_document(
    doc_type: str,
    text: str,
    quality: dict[str, Any],
    ocr_mode: str,
) -> dict[str, Any]:
    issues = list(quality["qualityIssues"])
    suggestions: list[str] = []
    upper = text.upper()
    extracted: dict[str, Any] = {"documentCategory": doc_type}

    rules = {
        "bank_statement": {
            "keywords": ["BANK", "STATEMENT", "BALANCE", "ACCOUNT"],
            "missingMsg": "Could not identify bank name, account holder, or closing balance keywords.",
            "suggestion": "Upload an official 3-6 month bank statement showing your name, bank letterhead, dates, and available balance.",
        },
        "invitation_letter": {
            "keywords": ["INVIT", "HOST", "PASSPORT", "ADDRESS", "SIGNATURE"],
            "missingMsg": "Key invitation details (host name, address, or purpose) were not detected in text.",
            "suggestion": "Ensure the signed invitation letter includes host contact details, relationship/purpose, and travel dates.",
        },
        "employment_letter": {
            "keywords": ["EMPLOY", "SALARY", "POSITION", "LEAVE", "COMPANY"],
            "missingMsg": "Employment verification fields (role, salary, or approved leave) were not clearly readable.",
            "suggestion": "Upload a company letterhead document stating your title, tenure, salary, and approved leave dates.",
        },
        "travel_itinerary": {
            "keywords": ["FLIGHT", "HOTEL", "BOOKING", "DEPART", "ARRIV"],
            "missingMsg": "Flight or accommodation booking details were not detected.",
            "suggestion": "Provide a clear itinerary showing entry/exit dates and accommodation reservation.",
        },
    }

    rule = rules.get(doc_type)
    matched_keywords: list[str] = []
    if rule and text:
        matched_keywords = [kw for kw in rule["keywords"] if kw in upper]
        extracted["matchedKeywords"] = matched_keywords
        if len(matched_keywords) < 2:
            issues.append(rule["missingMsg"])
            suggestions.append(rule["suggestion"])
    elif rule and ocr_mode == "tesseract" and not text:
        issues.append("No readable text could be extracted from the document.")
        suggestions.append(rule["suggestion"])

    dates = _parse_dates(text)
    if dates:
        extracted["detectedDates"] = [d.strftime("%Y-%m-%d") for d in sorted(dates)[:4]]

    if doc_type == "bank_statement":
        amounts = re.findall(r"(?:USD|EUR|GBP|INR|CAD|AUD|\$|€|£|₹)\s*[0-9,]+(?:\.\d{2})?", upper)
        if amounts:
            extracted["detectedAmountsCount"] = len(amounts)

    if not quality["isReadable"]:
        status = "Needs Correction"
    elif rule and text and len(matched_keywords) < 2:
        status = "Missing Information"
    elif ocr_mode == "tesseract" and not text:
        status = "Missing Information"
    elif issues:
        status = "Needs Correction"
    else:
        status = "Verified"

    return {
        "status": status,
        "extractedFields": extracted,
        "issues": issues,
        "suggestions": list(dict.fromkeys(suggestions)),
    }


def analyze_document(
    *,
    document_type: str,
    file_bytes: bytes | None = None,
    file_path: str | None = None,
    filename: str = "document",
    mime_type: str = "",
) -> dict[str, Any]:
    """
    Analyze an uploaded visa document using image readability checks and OCR.
    Returns structured verification results without exposing sensitive raw text
    or raw passport digits in logs.
    """
    if file_bytes is None and file_path:
        with open(file_path, "rb") as fh:
            file_bytes = fh.read()

    if not file_bytes:
        return {
            "status": "Missing Information",
            "ocrMode": "error",
            "confidence": 0.0,
            "extractedTextPreview": "",
            "extractedFields": {},
            "readability": {"isReadable": False, "qualityIssues": ["Empty file provided."]},
            "issues": ["The uploaded file is empty or unreadable."],
            "suggestions": ["Please re-upload a valid JPG, PNG, or PDF document."],
            "disclaimer": DISCLAIMER,
        }

    doc_type = (document_type or "other").strip().lower()
    is_pdf = mime_type == "application/pdf" or filename.lower().endswith(".pdf") or file_bytes[:4] == b"%PDF"

    if is_pdf:
        pdf_text = _extract_pdf_text_basic(file_bytes)
        quality = {
            "width": 0,
            "height": 0,
            "blurScore": None,
            "brightness": None,
            "contrast": None,
            "isReadable": len(pdf_text) > 0 or len(file_bytes) > 1024,
            "qualityIssues": [] if len(file_bytes) > 1024 else ["PDF file size is unusually small."],
        }
        ocr_mode = "pdf_text" if pdf_text else "demo_fallback"
        if doc_type == "passport":
            validation = _validate_passport(pdf_text, quality, ocr_mode, filename)
        elif doc_type == "photograph":
            validation = {
                "status": "Needs Correction",
                "extractedFields": {"format": "PDF"},
                "issues": ["Photographs must be uploaded as JPG or PNG image files, not PDF."],
                "suggestions": ["Export or capture your passport photo as a JPG or PNG image."],
            }
        else:
            validation = _validate_keyword_document(doc_type, pdf_text, quality, ocr_mode)

        confidence = 0.82 if validation["status"] == "Verified" and pdf_text else 0.58
        return {
            "status": validation["status"],
            "ocrMode": ocr_mode,
            "confidence": confidence,
            "extractedTextPreview": pdf_text[:280],
            "extractedFields": validation["extractedFields"],
            "readability": quality,
            "issues": validation["issues"],
            "suggestions": validation["suggestions"],
            "disclaimer": DISCLAIMER,
        }

    img = _decode_image_bytes(file_bytes)
    if img is None:
        return {
            "status": "Needs Correction",
            "ocrMode": "error",
            "confidence": 0.0,
            "extractedTextPreview": "",
            "extractedFields": {},
            "readability": {"isReadable": False, "qualityIssues": ["Unsupported or corrupted image file."]},
            "issues": ["Could not decode image file. Upload a valid PNG, JPG, or PDF."],
            "suggestions": ["Convert the file to JPG or PNG and try uploading again."],
            "disclaimer": DISCLAIMER,
        }

    quality = _analyze_image_quality(img)
    if doc_type == "photograph":
        validation = _validate_photograph(img, quality)
        ocr_mode = "opencv_vision"
        extracted_text = ""
    else:
        extracted_text, ocr_mode = _run_ocr(img)
        if doc_type == "passport":
            validation = _validate_passport(extracted_text, quality, ocr_mode, filename)
        else:
            validation = _validate_keyword_document(doc_type, extracted_text, quality, ocr_mode)

    confidence = 0.88 if validation["status"] == "Verified" and ocr_mode != "demo_fallback" else (
        0.68 if validation["status"] == "Verified" else 0.42
    )

    preview = re.sub(r"\b[A-Z]{1,2}[0-9]{6,8}\b", "[REDACTED_ID]", extracted_text[:280])

    return {
        "status": validation["status"],
        "ocrMode": ocr_mode,
        "confidence": confidence,
        "tesseractAvailable": _is_tesseract_available(),
        "extractedTextPreview": preview,
        "extractedFields": validation["extractedFields"],
        "readability": quality,
        "issues": validation["issues"],
        "suggestions": validation["suggestions"],
        "disclaimer": DISCLAIMER,
    }


def decode_base64_payload(b64_data: str) -> bytes:
    """Decode base64 string (supporting optional data URI prefix)."""
    if "," in b64_data and b64_data.startswith("data:"):
        b64_data = b64_data.split(",", 1)[1]
    return base64.b64decode(b64_data)
