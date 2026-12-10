import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  UploadCloud,
  ScanLine,
  Trash2,
  Eye,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  ShieldAlert,
} from 'lucide-react';
import api, { getApiErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import StatusBadge from '../components/StatusBadge';

const OCR_MODE_LABELS = {
  tesseract: 'Tesseract OCR',
  pdf_text: 'PDF Text Extraction',
  opencv_vision: 'OpenCV Vision Check',
  demo_fallback: 'Demo / Readability Fallback (Tesseract Offline)',
  node_offline_fallback: 'Offline Node Fallback (OCR Service Unreachable)',
};

const DOC_TYPES = [
  { value: 'passport', label: 'Passport (Bio-Data Page)' },
  { value: 'photograph', label: 'Biometric Passport Photograph' },
  { value: 'bank_statement', label: 'Bank Statement (3-6 Months)' },
  { value: 'invitation_letter', label: 'Invitation Letter' },
  { value: 'employment_letter', label: 'Employment / Leave Letter' },
  { value: 'travel_itinerary', label: 'Flight & Hotel Itinerary' },
  { value: 'admission_letter', label: 'University Offer / Admission Letter' },
  { value: 'health_insurance', label: 'Travel / Health Insurance' },
  { value: 'other', label: 'Other Supporting Document' },
];

export default function DocumentsPage() {
  useDocumentTitle('AI Document Verification');
  const [searchParams] = useSearchParams();
  const { showToast } = useToast();

  const [documents, setDocuments] = useState([]);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);

  const [file, setFile] = useState(null);
  const [documentType, setDocumentType] = useState('passport');
  const [applicationId, setApplicationId] = useState(searchParams.get('applicationId') || '');
  const [uploading, setUploading] = useState(false);

  const loadAll = async () => {
    try {
      const [docsRes, appsRes] = await Promise.all([
        api.get('/documents/my'),
        api.get('/applications/my'),
      ]);
      setDocuments(docsRes.data.documents || []);
      setApplications(appsRes.data.applications || []);
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) {
      showToast('Select a PDF, JPG, or PNG file first.', 'error');
      return;
    }

    const formData = new FormData();
    formData.append('file', file);
    formData.append('documentType', documentType);
    if (applicationId) formData.append('applicationId', applicationId);

    setUploading(true);
    try {
      const { data } = await api.post('/documents/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      showToast(data.message, 'success');
      setFile(null);
      await loadAll();
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (docId) => {
    try {
      await api.delete(`/documents/${docId}`);
      showToast('Document deleted.', 'info');
      setDocuments((prev) => prev.filter((d) => d._id !== docId));
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  const handleOpenSecureFile = async (doc) => {
    try {
      const response = await api.get(`/documents/${doc._id}/file`, { responseType: 'blob' });
      const blobUrl = URL.createObjectURL(response.data);
      window.open(blobUrl, '_blank', 'noopener,noreferrer');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not open document file.'), 'error');
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-skybrand-600">
          Python OpenCV + Tesseract OCR
        </span>
        <h1 className="mt-1 text-3xl font-extrabold text-navy-900">
          AI Document Pre-Verification
        </h1>
        <p className="mt-2 max-w-3xl text-sm text-slate-600">
          Upload your passport bio page, photograph, bank statement, or invitation letter to check
          image readability, expiry dates, and visible required fields.
        </p>
      </div>

      {/* Explicit OCR Disclaimer */}
      <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
        <ShieldAlert className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong>Important Scope Notice:</strong> Automated OCR verification checks image sharpness,
          brightness, dimensions, and visible text completeness only. It does{' '}
          <strong>not</strong> verify document authenticity or guarantee acceptance by any embassy
          or consulate.
        </p>
      </div>

      {/* Upload Form */}
      <form onSubmit={handleUpload} className="card-surface p-6 space-y-5">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div>
            <label className="block text-xs font-bold text-navy-900 mb-1">Document Type</label>
            <select
              value={documentType}
              onChange={(e) => setDocumentType(e.target.value)}
              className="input-field"
            >
              {DOC_TYPES.map((dt) => (
                <option key={dt.value} value={dt.value}>
                  {dt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-navy-900 mb-1">
              Link to Application (Optional)
            </label>
            <select
              value={applicationId}
              onChange={(e) => setApplicationId(e.target.value)}
              className="input-field"
            >
              <option value="">General Document Vault</option>
              {applications.map((app) => (
                <option key={app._id} value={app._id}>
                  {app.referenceNumber} — {app.country?.name} ({app.visaCategory})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-navy-900 mb-1">
              Select File (PDF, JPG, PNG • Max 5MB)
            </label>
            <input
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="block w-full text-xs text-slate-600 file:mr-3 file:rounded-xl file:border-0 file:bg-skybrand-50 file:px-4 file:py-2.5 file:text-xs file:font-bold file:text-skybrand-700 hover:file:bg-skybrand-100"
            />
          </div>
        </div>

        <button type="submit" disabled={uploading || !file} className="btn-primary">
          {uploading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <UploadCloud className="h-4 w-4" />
          )}
          {uploading ? 'Running OCR Pre-Check...' : 'Upload & Run AI Verification'}
        </button>
      </form>

      {/* Results List */}
      <div className="space-y-4">
        <h2 className="text-xl font-extrabold text-navy-900">
          Verification Results ({documents.length})
        </h2>

        {loading ? (
          <LoadingSpinner label="Loading uploaded documents..." />
        ) : documents.length === 0 ? (
          <EmptyState
            icon={ScanLine}
            title="No documents verified yet"
            description="Upload a passport scan, photograph, or bank statement above to inspect OCR results."
          />
        ) : (
          <div className="space-y-4">
            {documents.map((doc) => (
              <div key={doc._id} className="card-surface p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h3 className="text-base font-bold text-navy-900">{doc.originalName}</h3>
                      <StatusBadge status={doc.verificationStatus} />
                    </div>
                    <p className="mt-1 text-xs text-slate-500 capitalize">
                      Type: {doc.documentType.replace(/_/g, ' ')} • Engine:{' '}
                      <span className="font-semibold text-navy-800 normal-case">
                        {OCR_MODE_LABELS[doc.ocrResult?.ocrMode] || doc.ocrResult?.ocrMode || 'standard'}
                      </span>{' '}
                      • Confidence: {Math.round((doc.ocrResult?.confidence || 0) * 100)}%
                      {doc.application?.referenceNumber
                        ? ` • Linked: ${doc.application.referenceNumber}`
                        : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleOpenSecureFile(doc)}
                      className="btn-secondary py-1.5 px-3 text-xs"
                    >
                      <Eye className="h-3.5 w-3.5" /> View File
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(doc._id)}
                      className="btn-secondary py-1.5 px-3 text-xs text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Extracted Fields & Readability */}
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 text-xs">
                  <div className="rounded-xl bg-slate-50 p-3.5">
                    <p className="font-bold text-navy-900 mb-1.5">Extracted Fields &amp; Quality</p>
                    {doc.ocrResult?.readability?.width > 0 && (
                      <p className="text-slate-600">
                        Resolution: {doc.ocrResult.readability.width}x
                        {doc.ocrResult.readability.height}px • Sharpness:{' '}
                        {doc.ocrResult.readability.blurScore}
                      </p>
                    )}
                    {doc.ocrResult?.extractedFields &&
                      Object.keys(doc.ocrResult.extractedFields).length > 0 && (
                        <pre className="mt-2 overflow-x-auto rounded-lg bg-white p-2 text-[11px] text-slate-700 border border-slate-200">
                          {JSON.stringify(doc.ocrResult.extractedFields, null, 2)}
                        </pre>
                      )}
                    {doc.ocrResult?.extractedTextPreview && (
                      <div className="mt-2 rounded-lg border border-slate-200 bg-white p-2.5">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          Extracted Text Preview
                        </p>
                        <p className="mt-1 font-mono text-[11px] text-slate-700 break-words">
                          {doc.ocrResult.extractedTextPreview}
                        </p>
                      </div>
                    )}
                    {doc.adminReviewNote && (
                      <div className="mt-2 rounded-lg border border-indigo-200 bg-indigo-50 p-2.5 text-[11px] text-indigo-900">
                        <strong>Coordinator Review:</strong> {doc.adminReviewNote}
                      </div>
                    )}
                  </div>

                  <div className="space-y-2.5">
                    {doc.ocrResult?.issues?.length > 0 ? (
                      <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-amber-900">
                        <p className="font-bold flex items-center gap-1.5">
                          <AlertTriangle className="h-3.5 w-3.5 text-amber-600" /> Findings &amp;
                          Issues
                        </p>
                        <ul className="mt-1 list-disc pl-4 space-y-0.5">
                          {doc.ocrResult.issues.map((issue, idx) => (
                            <li key={idx}>{issue}</li>
                          ))}
                        </ul>
                      </div>
                    ) : (
                      <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-emerald-900 flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                        <span className="font-semibold">
                          Image readability and visible structure checks passed.
                        </span>
                      </div>
                    )}

                    {doc.ocrResult?.suggestions?.length > 0 && (
                      <div className="rounded-xl border border-skybrand-200 bg-skybrand-50 p-3 text-navy-900">
                        <p className="font-bold">Suggestions:</p>
                        <ul className="mt-1 list-disc pl-4 space-y-0.5">
                          {doc.ocrResult.suggestions.map((s, idx) => (
                            <li key={idx}>{s}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
