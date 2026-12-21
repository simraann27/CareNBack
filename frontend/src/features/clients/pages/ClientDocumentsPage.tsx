import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  FileLock2,
  FileText,
  Image as ImageIcon,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/features/auth/hooks/useAuth';
import {
  createDocumentSignedUrl,
  deleteClientDocument,
  fetchClientDocuments,
  uploadClientDocument,
  validateDocumentFile,
} from '@/features/clients/api/clientPortal';
import { PortalPageHeader } from '@/features/clients/components/PortalPageHeader';
import {
  PortalEmptyState,
  PortalErrorState,
  PortalLoadingState,
} from '@/features/clients/components/PortalStateCard';
import {
  ALL_DOCUMENT_CATEGORIES,
  DOCUMENT_CATEGORY_GROUPS,
  type ClientDocumentRecord,
  type DocumentCategoryGroup,
} from '@/features/clients/types';

const INPUT_CLASS =
  'mt-1.5 w-full rounded-xl border border-[#D5CBB8] bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#10222E] placeholder:text-[#7B8790] transition-colors focus:border-[#1F5E5B] focus:outline-none disabled:cursor-not-allowed disabled:opacity-60 dark:border-white/15 dark:bg-[#0D1924] dark:text-[#F4EFE6] dark:placeholder:text-[#748796] dark:focus:border-[#4CA9A3]';

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatUploadDate(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return 'Recently uploaded';
  return date.toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function formatFileTypeLabel(mimeType: string, fileName: string): string {
  if (mimeType === 'application/pdf') return 'PDF';
  if (mimeType === 'image/png') return 'PNG';
  if (mimeType === 'image/jpeg') {
    return fileName.toLowerCase().endsWith('.jpeg') ? 'JPEG' : 'JPG';
  }
  return 'FILE';
}

export function ClientDocumentsPage() {
  const { session } = useAuth();
  const userId = session?.user.id ?? null;

  const [documents, setDocuments] = useState<ClientDocumentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [showUploadForm, setShowUploadForm] = useState(false);
  const [selectedCategorySlug, setSelectedCategorySlug] = useState<string>(
    ALL_DOCUMENT_CATEGORIES[0].slug,
  );
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [description, setDescription] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  const [activeGroupFilter, setActiveGroupFilter] = useState<
    'all' | DocumentCategoryGroup
  >('all');
  const [busyDocId, setBusyDocId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const loadDocuments = useCallback(async () => {
    if (!userId) {
      setDocuments([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setLoadError(null);
    try {
      const records = await fetchClientDocuments(userId);
      setDocuments(records);
    } catch (error) {
      setLoadError(
        error instanceof Error
          ? error.message
          : 'We could not load your documents right now.',
      );
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    void loadDocuments();
  }, [loadDocuments]);

  const categoryLookup = useMemo(() => {
    const map = new Map<string, { groupLabel: string; label: string }>();
    for (const option of ALL_DOCUMENT_CATEGORIES) {
      map.set(option.slug, {
        groupLabel: option.groupLabel,
        label: option.label,
      });
    }
    return map;
  }, []);

  const visibleDocuments = useMemo(() => {
    if (activeGroupFilter === 'all') return documents;
    return documents.filter((doc) => doc.category_group === activeGroupFilter);
  }, [documents, activeGroupFilter]);

  const resetUploadForm = () => {
    setSelectedFile(null);
    setDescription('');
    setUploadProgress(0);
    setUploadError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    setUploadError(null);
    const file = event.target.files?.[0] ?? null;
    if (!file) {
      setSelectedFile(null);
      return;
    }
    const validationIssue = validateDocumentFile(file);
    if (validationIssue) {
      setSelectedFile(null);
      setUploadError(validationIssue);
      event.target.value = '';
      return;
    }
    setSelectedFile(file);
  };

  const handleUploadSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setActionSuccess(null);
    setActionError(null);

    if (!userId) {
      setUploadError('Please sign in again to upload documents.');
      return;
    }

    if (!selectedFile) {
      setUploadError('Please choose a PDF, JPG, JPEG, or PNG file to upload.');
      return;
    }

    const fileIssue = validateDocumentFile(selectedFile);
    if (fileIssue) {
      setUploadError(fileIssue);
      return;
    }

    const categoryMeta = ALL_DOCUMENT_CATEGORIES.find(
      (opt) => opt.slug === selectedCategorySlug,
    );
    if (!categoryMeta) {
      setUploadError('Please select a document category.');
      return;
    }

    const trimmedDesc = description.trim();
    if (trimmedDesc.length > 500) {
      setUploadError('Description must be 500 characters or fewer.');
      return;
    }

    setUploadError(null);
    setUploading(true);
    setUploadProgress(10);

    try {
      const created = await uploadClientDocument({
        userId,
        file: selectedFile,
        categoryGroup: categoryMeta.group,
        categorySlug: categoryMeta.slug,
        description: trimmedDesc || null,
        onProgress: setUploadProgress,
      });

      setDocuments((prev) => [created, ...prev]);
      resetUploadForm();
      setShowUploadForm(false);
      setActionSuccess(`"${created.file_name}" has been uploaded securely.`);
    } catch (error) {
      setUploadProgress(0);
      setUploadError(
        error instanceof Error
          ? error.message
          : 'Unable to upload this document right now.',
      );
    } finally {
      setUploading(false);
    }
  };

  const handleViewDocument = async (doc: ClientDocumentRecord) => {
    setActionError(null);
    setBusyDocId(doc.id);
    try {
      const signedUrl = await createDocumentSignedUrl(doc.storage_path);
      window.open(signedUrl, '_blank', 'noopener,noreferrer');
    } catch (error) {
      setActionError(
        error instanceof Error
          ? error.message
          : 'Could not open this document.',
      );
    } finally {
      setBusyDocId(null);
    }
  };

  const handleDownloadDocument = async (doc: ClientDocumentRecord) => {
    setActionError(null);
    setBusyDocId(doc.id);
    try {
      const signedUrl = await createDocumentSignedUrl(
        doc.storage_path,
        doc.file_name,
      );
      const link = document.createElement('a');
      link.href = signedUrl;
      link.download = doc.file_name;
      link.rel = 'noopener noreferrer';
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      setActionError(
        error instanceof Error
          ? error.message
          : 'Could not download this document.',
      );
    } finally {
      setBusyDocId(null);
    }
  };

  const handleDeleteDocument = async (doc: ClientDocumentRecord) => {
    if (!userId) return;
    setActionError(null);
    setActionSuccess(null);
    setBusyDocId(doc.id);
    try {
      await deleteClientDocument(userId, doc);
      setDocuments((prev) => prev.filter((item) => item.id !== doc.id));
      setConfirmDeleteId(null);
      setActionSuccess(`"${doc.file_name}" has been deleted.`);
    } catch (error) {
      setActionError(
        error instanceof Error
          ? error.message
          : 'Could not delete this document.',
      );
    } finally {
      setBusyDocId(null);
    }
  };

  return (
    <div className="space-y-8">
      <PortalPageHeader
        eyebrow="Private Document Vault"
        title="Documents"
        description="Upload and manage your medical reports, travel documents, treatment summaries, and supporting files securely."
        action={
          <Button
            variant="primary"
            size="md"
            onClick={() => {
              setActionSuccess(null);
              setActionError(null);
              setShowUploadForm((prev) => !prev);
            }}
          >
            {showUploadForm ? (
              <>
                <X className="h-4 w-4" aria-hidden="true" />
                <span>Close Upload</span>
              </>
            ) : (
              <>
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Upload document</span>
              </>
            )}
          </Button>
        }
      />

      {actionSuccess ? (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-2xl border border-[#1F5E5B]/35 bg-[#DCE7E4]/75 px-4 py-3.5 text-sm font-medium text-[#164644] dark:border-[#4CA9A3]/35 dark:bg-[#1F5E5B]/25 dark:text-[#96DDD8]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{actionSuccess}</span>
        </div>
      ) : null}

      {actionError ? <PortalErrorState message={actionError} /> : null}

      {/* Upload Document Form */}
      {showUploadForm ? (
        <section
          aria-labelledby="upload-document-heading"
          className="rounded-2xl border border-[#E4DCCE] bg-[#FDFBF7] p-6 shadow-xs sm:p-8 dark:border-white/10 dark:bg-[#13222F]"
        >
          <div className="border-b border-[#E4DCCE] pb-4 dark:border-white/10">
            <h2
              id="upload-document-heading"
              className="font-serif text-2xl font-medium text-[#10222E] dark:text-[#F4EFE6]"
            >
              Upload a document
            </h2>
            <p className="mt-1 text-xs text-[#4A5A65] dark:text-[#A9B7C2]">
              Accepted formats: PDF, JPG, JPEG, and PNG (maximum 10 MB per
              file). Documents remain private to your account and assigned care
              team.
            </p>
          </div>

          <form
            onSubmit={handleUploadSubmit}
            noValidate
            className="mt-6 space-y-5"
          >
            {uploadError ? <PortalErrorState message={uploadError} /> : null}

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="document-category"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#10222E] dark:text-[#E7E0D4]"
                >
                  Document category{' '}
                  <span className="text-[#1F5E5B] dark:text-[#4CA9A3]">*</span>
                </label>
                <select
                  id="document-category"
                  value={selectedCategorySlug}
                  onChange={(e) => setSelectedCategorySlug(e.target.value)}
                  disabled={uploading}
                  className={INPUT_CLASS}
                >
                  {DOCUMENT_CATEGORY_GROUPS.map((group) => (
                    <optgroup key={group.group} label={group.label}>
                      {group.options.map((opt) => (
                        <option key={opt.slug} value={opt.slug}>
                          {opt.label}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="document-file"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#10222E] dark:text-[#E7E0D4]"
                >
                  Select file{' '}
                  <span className="text-[#1F5E5B] dark:text-[#4CA9A3]">*</span>
                </label>
                <input
                  ref={fileInputRef}
                  id="document-file"
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                  onChange={handleFileChange}
                  disabled={uploading}
                  className="mt-1.5 block w-full cursor-pointer rounded-xl border border-[#D5CBB8] bg-[#FAF7F2] px-3 py-2 text-sm text-[#10222E] file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-[#10222E] file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-[#FAF7F2] hover:file:bg-[#1B384B] disabled:cursor-not-allowed disabled:opacity-60 dark:border-white/15 dark:bg-[#0D1924] dark:text-[#F4EFE6] dark:file:bg-[#E7DEC9] dark:file:text-[#0B151D]"
                />
                {selectedFile ? (
                  <p className="mt-1.5 text-xs text-[#1F5E5B] dark:text-[#4CA9A3]">
                    Selected: {selectedFile.name} (
                    {formatFileSize(selectedFile.size)})
                  </p>
                ) : null}
              </div>
            </div>

            <div>
              <label
                htmlFor="document-description"
                className="block text-xs font-semibold uppercase tracking-wider text-[#10222E] dark:text-[#E7E0D4]"
              >
                Description (optional)
              </label>
              <textarea
                id="document-description"
                rows={2}
                maxLength={500}
                placeholder="Add helpful context such as report date, clinic name, or traveler name"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                disabled={uploading}
                className={INPUT_CLASS}
              />
            </div>

            {uploading ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-medium text-[#1F5E5B] dark:text-[#4CA9A3]">
                  <span>Uploading document securely…</span>
                  <span>{uploadProgress}%</span>
                </div>
                <div
                  role="progressbar"
                  aria-label="Document upload progress"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={uploadProgress}
                  className="h-2 overflow-hidden rounded-full bg-[#EAE4D9] dark:bg-white/10"
                >
                  <div
                    className="h-full rounded-full bg-[#1F5E5B] transition-all duration-300 dark:bg-[#4CA9A3]"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            ) : null}

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button
                type="submit"
                variant="primary"
                size="md"
                disabled={uploading}
              >
                <Upload className="h-4 w-4" aria-hidden="true" />
                <span>{uploading ? 'Uploading…' : 'Upload Document'}</span>
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="md"
                disabled={uploading}
                onClick={() => {
                  resetUploadForm();
                  setShowUploadForm(false);
                }}
              >
                Cancel
              </Button>
            </div>
          </form>
        </section>
      ) : null}

      {/* Document List / States */}
      {loading ? (
        <PortalLoadingState label="Loading your documents…" />
      ) : null}

      {loadError ? (
        <PortalErrorState
          message={loadError}
          onRetry={() => void loadDocuments()}
        />
      ) : null}

      {!loading && !loadError && documents.length === 0 ? (
        <PortalEmptyState
          icon={FileLock2}
          title="No documents uploaded yet"
          description="Upload medical records, passport or visa copies, treatment plans, or other supporting files when you are ready to share them with your Care & Back coordinator."
          action={
            !showUploadForm ? (
              <Button
                variant="primary"
                size="md"
                onClick={() => setShowUploadForm(true)}
              >
                <Upload className="h-4 w-4" aria-hidden="true" />
                <span>Upload your first document</span>
              </Button>
            ) : undefined
          }
        />
      ) : null}

      {!loading && !loadError && documents.length > 0 ? (
        <section aria-labelledby="uploaded-documents-heading" className="space-y-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <h2
              id="uploaded-documents-heading"
              className="font-serif text-2xl font-medium text-[#10222E] dark:text-[#F4EFE6]"
            >
              Your uploaded documents ({visibleDocuments.length})
            </h2>

            {/* Filter by group */}
            <div
              role="tablist"
              aria-label="Filter documents by category group"
              className="flex flex-wrap gap-2"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeGroupFilter === 'all'}
                onClick={() => setActiveGroupFilter('all')}
                className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  activeGroupFilter === 'all'
                    ? 'border-[#10222E] bg-[#10222E] text-[#FAF7F2] dark:border-[#E7DEC9] dark:bg-[#E7DEC9] dark:text-[#0B151D]'
                    : 'border-[#D5CBB8] bg-[#FDFBF7] text-[#4A5A65] hover:border-[#10222E] dark:border-white/15 dark:bg-[#13222F] dark:text-[#A9B7C2]'
                }`}
              >
                All ({documents.length})
              </button>
              {DOCUMENT_CATEGORY_GROUPS.map((grp) => {
                const count = documents.filter(
                  (d) => d.category_group === grp.group,
                ).length;
                if (count === 0) return null;
                return (
                  <button
                    key={grp.group}
                    type="button"
                    role="tab"
                    aria-selected={activeGroupFilter === grp.group}
                    onClick={() => setActiveGroupFilter(grp.group)}
                    className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                      activeGroupFilter === grp.group
                        ? 'border-[#10222E] bg-[#10222E] text-[#FAF7F2] dark:border-[#E7DEC9] dark:bg-[#E7DEC9] dark:text-[#0B151D]'
                        : 'border-[#D5CBB8] bg-[#FDFBF7] text-[#4A5A65] hover:border-[#10222E] dark:border-white/15 dark:bg-[#13222F] dark:text-[#A9B7C2]'
                    }`}
                  >
                    {grp.label} ({count})
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-3">
            {visibleDocuments.map((doc) => {
              const catInfo = categoryLookup.get(doc.category_slug);
              const isImage = doc.mime_type.startsWith('image/');
              const isBusy = busyDocId === doc.id;
              const isConfirmingDelete = confirmDeleteId === doc.id;

              return (
                <article
                  key={doc.id}
                  className="rounded-2xl border border-[#E4DCCE] bg-[#FDFBF7] p-5 shadow-xs transition-shadow hover:shadow-sm dark:border-white/10 dark:bg-[#13222F]"
                >
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div className="flex min-w-0 items-start gap-3.5">
                      <span className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#DCE7E4]/75 text-[#1F5E5B] dark:bg-[#1F5E5B]/25 dark:text-[#96DDD8]">
                        {isImage ? (
                          <ImageIcon className="h-5 w-5" aria-hidden="true" />
                        ) : (
                          <FileText className="h-5 w-5" aria-hidden="true" />
                        )}
                      </span>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="truncate text-base font-semibold text-[#10222E] dark:text-[#F4EFE6]">
                            {doc.file_name}
                          </h3>
                          <span className="rounded-full border border-[#E4DCCE] bg-[#F3EDE3] px-2.5 py-0.5 text-[11px] font-medium text-[#10222E] dark:border-white/12 dark:bg-white/5 dark:text-[#E7E0D4]">
                            {formatFileTypeLabel(doc.mime_type, doc.file_name)}
                          </span>
                        </div>

                        <p className="mt-1 text-xs text-[#4A5A65] dark:text-[#A9B7C2]">
                          <span>
                            {catInfo
                              ? `${catInfo.groupLabel} · ${catInfo.label}`
                              : doc.category_slug}
                          </span>
                          <span aria-hidden="true"> · </span>
                          <span>Uploaded {formatUploadDate(doc.created_at)}</span>
                          <span aria-hidden="true"> · </span>
                          <span>{formatFileSize(doc.file_size_bytes)}</span>
                        </p>

                        {doc.description ? (
                          <p className="mt-2 text-xs leading-relaxed text-[#4A5A65] dark:text-[#A9B7C2]">
                            {doc.description}
                          </p>
                        ) : null}
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex flex-wrap items-center gap-2 lg:shrink-0">
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={isBusy}
                        onClick={() => void handleViewDocument(doc)}
                      >
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>View</span>
                      </Button>

                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={isBusy}
                        onClick={() => void handleDownloadDocument(doc)}
                      >
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Download</span>
                      </Button>

                      {isConfirmingDelete ? (
                        <div className="flex items-center gap-2 rounded-xl border border-[#9E3B33]/35 bg-[#9E3B33]/10 px-2.5 py-1 dark:border-red-400/35 dark:bg-red-950/35">
                          <span className="text-xs font-medium text-[#7D2922] dark:text-red-200">
                            Delete?
                          </span>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleDeleteDocument(doc)}
                            className="cursor-pointer rounded-lg bg-[#9E3B33] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#7D2922] disabled:opacity-50"
                          >
                            {isBusy ? 'Deleting…' : 'Confirm'}
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setConfirmDeleteId(null)}
                            className="cursor-pointer px-1.5 py-1 text-xs font-medium text-[#4A5A65] hover:text-[#10222E] dark:text-[#A9B7C2]"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={isBusy}
                          onClick={() => setConfirmDeleteId(doc.id)}
                          aria-label={`Delete ${doc.file_name}`}
                        >
                          <Trash2 className="h-3.5 w-3.5 text-[#9E3B33] dark:text-red-300" aria-hidden="true" />
                          <span className="text-[#9E3B33] dark:text-red-300">
                            Delete
                          </span>
                        </Button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      ) : null}
    </div>
  );
}
