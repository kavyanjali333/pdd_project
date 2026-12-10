import axios from 'axios';
import env from '../config/env.js';

const FALLBACK_DISCLAIMER =
  'Automated OCR verification checks image readability and visible field completeness only. It does not verify document authenticity or guarantee acceptance by any embassy or immigration authority.';

function isTransientColdStartError(err) {
  const status = err?.response?.status;
  return status === 502 || status === 503 || err?.code === 'ECONNRESET' || err?.code === 'ECONNABORTED';
}

/**
 * Send document buffer to the Python OCR microservice for readability & field extraction.
 * Includes shared X-OCR-API-Key auth (when configured) and a single retry on transient
 * cloud cold-start errors (502/503/timeout).
 */
export async function analyzeDocumentWithOCR({ buffer, documentType, filename, mimeType }) {
  const headers = env.ocrApiKey ? { 'X-OCR-API-Key': env.ocrApiKey } : {};
  const payload = {
    documentType,
    filename,
    mimeType,
    fileBase64: buffer.toString('base64'),
  };

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const response = await axios.post(`${env.ocrServiceUrl}/analyze`, payload, {
        headers,
        timeout: env.ocrTimeoutMs,
      });
      return response.data;
    } catch (err) {
      if (attempt === 0 && isTransientColdStartError(err)) {
        await new Promise((resolve) => setTimeout(resolve, 1500));
        continue;
      }

      const sizeKb = Math.round(buffer.length / 1024);
      const isUnauthorized = err?.response?.status === 401;
      const issues = [
        isUnauthorized
          ? 'Python OCR service rejected authentication (check OCR_API_KEY configuration).'
          : 'Python OCR microservice is currently unreachable; performed basic local file-integrity check only.',
      ];
      const suggestions = [
        isUnauthorized
          ? 'Ensure OCR_API_KEY matches between the backend and ocr-service environments.'
          : 'Start the Python OCR service (python ocr-service/server.py) for full OpenCV readability and Tesseract text extraction.',
      ];

      if (sizeKb < 5) {
        issues.push('Uploaded file is very small (< 5 KB) and may be incomplete or unreadable.');
      }

      return {
        status: 'Needs Correction',
        ocrMode: 'node_offline_fallback',
        confidence: 0.25,
        extractedTextPreview: '',
        extractedFields: {
          fileSizeKb: sizeKb,
          documentCategory: documentType,
        },
        readability: {
          isReadable: false,
          qualityIssues: issues,
        },
        issues,
        suggestions,
        disclaimer: FALLBACK_DISCLAIMER,
      };
    }
  }
}
