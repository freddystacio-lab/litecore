import {
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  Image as ImageIcon,
  Loader2,
  Maximize2,
  Paperclip,
  RefreshCw,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react';
import {
  deleteAttachment,
  getAttachmentFileBlob,
  listAttachments,
  markAttachmentPrimary,
  uploadAttachment,
  type Attachment,
  type AttachmentCategory,
  type AttachmentEntityType,
} from '../api/vetlite-api';
import { useAuth } from '../auth/AuthContext';
import {
  EmptyState,
  ErrorState,
  FormAlert,
  LoadingState,
  formatDateTime,
  useRedirectOnUnauthorized,
} from '../pages/resource-utils';

type AttachmentGalleryProps = {
  categories?: AttachmentCategory[];
  entityId: string;
  entityType: AttachmentEntityType;
  onAttachmentsChanged?: () => Promise<void> | void;
  subject: string;
};

type AttachmentImageProps = {
  alt: string;
  attachment: Attachment | null;
  className?: string;
  fallback?: ReactNode;
};

type UploadInput = {
  category: AttachmentCategory;
  file: File;
};

const defaultCategories: AttachmentCategory[] = [
  'PHOTO',
  'DOCUMENT',
  'EXAM',
  'CONSENT',
  'PRESCRIPTION',
  'OTHER',
];

const categoryLabels: Record<AttachmentCategory, string> = {
  CONSENT: 'Consentimiento',
  DOCUMENT: 'Documento',
  EXAM: 'Examen',
  OTHER: 'Otro',
  PHOTO: 'Foto',
  PRESCRIPTION: 'Receta',
};

export function AttachmentGallery({
  categories = defaultCategories,
  entityId,
  entityType,
  onAttachmentsChanged,
  subject,
}: AttachmentGalleryProps) {
  const auth = useAuth();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const token = auth.session?.accessToken;
  const [uploadCategory, setUploadCategory] =
    useState<AttachmentCategory>('PHOTO');
  const [lightboxAttachmentId, setLightboxAttachmentId] = useState<
    string | null
  >(null);
  const [deleteTarget, setDeleteTarget] = useState<Attachment | null>(null);
  const queryKey = ['attachments', entityType, entityId] as const;

  const attachmentsQuery = useQuery({
    enabled: Boolean(token),
    queryFn: () => listAttachments(token!, entityType, entityId),
    queryKey,
    staleTime: 0,
  });

  const attachments = attachmentsQuery.data ?? [];
  const visualAttachments = useMemo(
    () => attachments.filter(isVisualAttachment),
    [attachments],
  );
  const documentAttachments = useMemo(
    () => attachments.filter((attachment) => !isVisualAttachment(attachment)),
    [attachments],
  );
  const featuredAttachment =
    visualAttachments.find(
      (attachment) => attachment.category === 'PHOTO' && attachment.isPrimary,
    ) ??
    visualAttachments[0] ??
    null;
  const thumbnailAttachments = visualAttachments.filter(
    (attachment) => attachment.id !== featuredAttachment?.id,
  );

  async function refreshGallery() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey }),
      queryClient.invalidateQueries({
        queryKey: ['activity', entityType, entityId],
      }),
      onAttachmentsChanged?.(),
    ]);
  }

  const uploadMutation = useMutation({
    mutationFn: async ({ category, file }: UploadInput) => {
      const attachment = await uploadAttachment(
        token!,
        entityType,
        entityId,
        category,
        file,
      );
      const hasPrimaryPhoto = attachments.some(
        (current) => current.category === 'PHOTO' && current.isPrimary,
      );

      if (
        category === 'PHOTO' &&
        isVisualAttachment(attachment) &&
        !hasPrimaryPhoto
      ) {
        return markAttachmentPrimary(token!, attachment.id);
      }

      return attachment;
    },
    onSuccess: refreshGallery,
  });

  const primaryMutation = useMutation({
    mutationFn: (attachment: Attachment) =>
      markAttachmentPrimary(token!, attachment.id),
    onSuccess: refreshGallery,
  });

  const deleteMutation = useMutation({
    mutationFn: (attachment: Attachment) =>
      deleteAttachment(token!, attachment.id),
    onSuccess: async (attachment) => {
      setDeleteTarget(null);
      queryClient.removeQueries({
        queryKey: ['attachment-file', attachment.id],
      });
      await refreshGallery();
    },
  });

  const downloadMutation = useMutation({
    mutationFn: async (attachment: Attachment) => ({
      attachment,
      blob: await getAttachmentFileBlob(token!, attachment.id),
    }),
    onSuccess: ({ attachment, blob }) => downloadBlob(blob, attachment.fileName),
  });

  const mutationError =
    uploadMutation.error ??
    primaryMutation.error ??
    deleteMutation.error ??
    downloadMutation.error;
  const isBusy =
    uploadMutation.isPending ||
    primaryMutation.isPending ||
    deleteMutation.isPending ||
    downloadMutation.isPending;

  useRedirectOnUnauthorized(attachmentsQuery.error);
  useRedirectOnUnauthorized(mutationError);

  useEffect(() => {
    if (!categories.includes(uploadCategory)) {
      setUploadCategory(categories[0] ?? 'PHOTO');
    }
  }, [categories, uploadCategory]);

  function handleFileChange(event: FormEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';

    if (!file || !token) {
      return;
    }

    resetMutations();
    uploadMutation.mutate({ category: uploadCategory, file });
  }

  function resetMutations() {
    uploadMutation.reset();
    primaryMutation.reset();
    deleteMutation.reset();
    downloadMutation.reset();
  }

  function requestDelete(attachment: Attachment) {
    resetMutations();
    setDeleteTarget(attachment);
  }

  return (
    <section className="attachment-gallery" aria-label={`Archivos de ${subject}`}>
      <header className="attachment-gallery__header">
        <div>
          <span className="attachment-gallery__eyebrow">Galeria multimedia</span>
          <h3>Fotos y archivos</h3>
          <p>Imagenes protegidas y documentos asociados a {subject}.</p>
        </div>
        <button
          className="icon-button"
          type="button"
          title="Actualizar galeria"
          aria-label="Actualizar galeria"
          disabled={attachmentsQuery.isFetching}
          onClick={() => void attachmentsQuery.refetch()}
        >
          {attachmentsQuery.isFetching ? (
            <Loader2 className="spin" size={17} aria-hidden="true" />
          ) : (
            <RefreshCw size={17} aria-hidden="true" />
          )}
        </button>
      </header>

      <div className="attachment-gallery__upload">
        <label>
          <span>Categoria</span>
          <select
            value={uploadCategory}
            disabled={isBusy}
            onChange={(event) =>
              setUploadCategory(event.target.value as AttachmentCategory)
            }
          >
            {categories.map((category) => (
              <option key={category} value={category}>
                {categoryLabels[category]}
              </option>
            ))}
          </select>
        </label>
        <input
          ref={fileInputRef}
          className="sr-only"
          accept={
            uploadCategory === 'PHOTO'
              ? 'image/jpeg,image/png,image/webp'
              : 'image/jpeg,image/png,image/webp,application/pdf'
          }
          type="file"
          onChange={handleFileChange}
        />
        <button
          className="button button--secondary"
          type="button"
          disabled={!token || isBusy}
          onClick={() => fileInputRef.current?.click()}
        >
          {uploadMutation.isPending ? (
            <Loader2 className="spin" size={17} aria-hidden="true" />
          ) : (
            <Upload size={17} aria-hidden="true" />
          )}
          Subir archivo
        </button>
        <small>JPEG, PNG, WebP o PDF, hasta 5 MB. Foto acepta solo imagenes.</small>
      </div>

      {mutationError ? (
        <FormAlert
          error={mutationError}
          fallback="No se pudo completar la operacion con el archivo."
        />
      ) : null}

      {attachmentsQuery.isLoading ? (
        <LoadingState label="Cargando galeria" />
      ) : attachmentsQuery.isError ? (
        <ErrorState
          error={attachmentsQuery.error}
          fallback="No se pudo cargar la galeria."
        />
      ) : attachments.length === 0 ? (
        <EmptyState title="Sin archivos adjuntos">
          Sube una foto o documento para comenzar esta galeria.
        </EmptyState>
      ) : (
        <div className="attachment-gallery__content">
          <section className="attachment-gallery__visuals">
            <div className="attachment-gallery__section-heading">
              <div>
                <h4>Imagenes</h4>
                <span>{visualAttachments.length} visuales</span>
              </div>
            </div>

            {featuredAttachment ? (
              <AttachmentVisualCard
                attachment={featuredAttachment}
                featured
                isBusy={isBusy}
                onDelete={requestDelete}
                onMarkPrimary={(attachment) => {
                  resetMutations();
                  primaryMutation.mutate(attachment);
                }}
                onOpen={(attachment) => setLightboxAttachmentId(attachment.id)}
                subject={subject}
              />
            ) : (
              <div className="attachment-gallery__visual-empty">
                <ImageIcon size={24} aria-hidden="true" />
                <span>No hay imagenes para mostrar.</span>
              </div>
            )}

            {thumbnailAttachments.length ? (
              <div className="attachment-gallery__thumbnails">
                {thumbnailAttachments.map((attachment) => (
                  <AttachmentVisualCard
                    key={attachment.id}
                    attachment={attachment}
                    isBusy={isBusy}
                    onDelete={requestDelete}
                    onMarkPrimary={(currentAttachment) => {
                      resetMutations();
                      primaryMutation.mutate(currentAttachment);
                    }}
                    onOpen={(currentAttachment) =>
                      setLightboxAttachmentId(currentAttachment.id)
                    }
                    subject={subject}
                  />
                ))}
              </div>
            ) : null}
          </section>

          {documentAttachments.length ? (
            <section className="attachment-gallery__documents">
              <div className="attachment-gallery__section-heading">
                <div>
                  <h4>Documentos</h4>
                  <span>{documentAttachments.length} archivos</span>
                </div>
              </div>
              <ul>
                {documentAttachments.map((attachment) => (
                  <li key={attachment.id}>
                    <div className="attachment-document__icon" aria-hidden="true">
                      <FileText size={20} />
                    </div>
                    <div className="attachment-document__body">
                      <strong>{attachment.fileName}</strong>
                      <span>
                        {categoryLabels[attachment.category]} -{' '}
                        {formatFileSize(attachment.sizeBytes)} -{' '}
                        {formatDateTime(attachment.createdAt)}
                      </span>
                    </div>
                    <div className="attachment-document__actions">
                      <button
                        className="icon-button"
                        type="button"
                        title={`Descargar ${attachment.fileName}`}
                        aria-label={`Descargar ${attachment.fileName}`}
                        disabled={isBusy}
                        onClick={() => {
                          resetMutations();
                          downloadMutation.mutate(attachment);
                        }}
                      >
                        {downloadMutation.isPending &&
                        downloadMutation.variables?.id === attachment.id ? (
                          <Loader2 className="spin" size={17} aria-hidden="true" />
                        ) : (
                          <Download size={17} aria-hidden="true" />
                        )}
                      </button>
                      <button
                        className="icon-button icon-button--danger"
                        type="button"
                        title={`Eliminar ${attachment.fileName}`}
                        aria-label={`Eliminar ${attachment.fileName}`}
                        disabled={isBusy}
                        onClick={() => requestDelete(attachment)}
                      >
                        <Trash2 size={17} aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      )}

      {lightboxAttachmentId ? (
        <AttachmentLightbox
          attachments={visualAttachments}
          initialAttachmentId={lightboxAttachmentId}
          subject={subject}
          onClose={() => setLightboxAttachmentId(null)}
        />
      ) : null}

      {deleteTarget ? (
        <AttachmentDeleteConfirmation
          attachment={deleteTarget}
          isDeleting={deleteMutation.isPending}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={() => deleteMutation.mutate(deleteTarget)}
        />
      ) : null}
    </section>
  );
}

export function AttachmentImage({
  alt,
  attachment,
  className = '',
  fallback,
}: AttachmentImageProps) {
  const auth = useAuth();
  const token = auth.session?.accessToken;
  const fileQuery = useQuery({
    enabled: Boolean(token && attachment && isVisualAttachment(attachment)),
    queryFn: () => getAttachmentFileBlob(token!, attachment!.id),
    queryKey: ['attachment-file', attachment?.id],
    staleTime: 5 * 60_000,
  });
  const objectUrl = useObjectUrl(fileQuery.data);

  useRedirectOnUnauthorized(fileQuery.error);

  return (
    <div className={`attachment-image ${className}`.trim()}>
      {objectUrl ? (
        <img src={objectUrl} alt={alt} />
      ) : fileQuery.isError ? (
        <div className="attachment-image__fallback" aria-hidden="true">
          <ImageIcon size={22} />
        </div>
      ) : (
        fallback ?? (
          <div className="attachment-image__fallback" aria-hidden="true">
            {fileQuery.isLoading && attachment ? (
              <Loader2 className="spin" size={20} />
            ) : (
              <ImageIcon size={22} />
            )}
          </div>
        )
      )}
    </div>
  );
}

function AttachmentVisualCard({
  attachment,
  featured = false,
  isBusy,
  onDelete,
  onMarkPrimary,
  onOpen,
  subject,
}: {
  attachment: Attachment;
  featured?: boolean;
  isBusy: boolean;
  onDelete: (attachment: Attachment) => void;
  onMarkPrimary: (attachment: Attachment) => void;
  onOpen: (attachment: Attachment) => void;
  subject: string;
}) {
  return (
    <article
      className={
        featured
          ? 'attachment-visual attachment-visual--featured'
          : 'attachment-visual'
      }
    >
      <button
        className="attachment-visual__preview"
        type="button"
        title={`Ampliar ${attachment.fileName}`}
        aria-label={`Ampliar ${attachment.fileName}`}
        onClick={() => onOpen(attachment)}
      >
        <AttachmentImage
          alt={`${attachment.fileName} de ${subject}`}
          attachment={attachment}
        />
        <span className="attachment-visual__expand" aria-hidden="true">
          <Maximize2 size={17} />
        </span>
        {attachment.isPrimary ? (
          <span className="attachment-visual__primary">
            <Star size={13} fill="currentColor" aria-hidden="true" />
            Principal
          </span>
        ) : null}
      </button>
      <footer>
        <div>
          <strong>{attachment.fileName}</strong>
          <span>
            {categoryLabels[attachment.category]} -{' '}
            {formatFileSize(attachment.sizeBytes)}
          </span>
        </div>
        <div className="attachment-visual__actions">
          {attachment.category === 'PHOTO' && !attachment.isPrimary ? (
            <button
              className="icon-button"
              type="button"
              title="Marcar como foto principal"
              aria-label="Marcar como foto principal"
              disabled={isBusy}
              onClick={() => onMarkPrimary(attachment)}
            >
              <Star size={17} aria-hidden="true" />
            </button>
          ) : null}
          <button
            className="icon-button icon-button--danger"
            type="button"
            title={`Eliminar ${attachment.fileName}`}
            aria-label={`Eliminar ${attachment.fileName}`}
            disabled={isBusy}
            onClick={() => onDelete(attachment)}
          >
            <Trash2 size={17} aria-hidden="true" />
          </button>
        </div>
      </footer>
    </article>
  );
}

function AttachmentLightbox({
  attachments,
  initialAttachmentId,
  onClose,
  subject,
}: {
  attachments: Attachment[];
  initialAttachmentId: string;
  onClose: () => void;
  subject: string;
}) {
  const initialIndex = Math.max(
    0,
    attachments.findIndex((attachment) => attachment.id === initialAttachmentId),
  );
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const currentAttachment = attachments[currentIndex];

  function showPrevious() {
    setCurrentIndex((index) => (index - 1 + attachments.length) % attachments.length);
  }

  function showNext() {
    setCurrentIndex((index) => (index + 1) % attachments.length);
  }

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (!['ArrowLeft', 'ArrowRight', 'Escape'].includes(event.key)) {
        return;
      }

      event.preventDefault();
      event.stopImmediatePropagation();

      if (event.key === 'Escape') {
        onClose();
      } else if (event.key === 'ArrowLeft' && attachments.length > 1) {
        showPrevious();
      } else if (event.key === 'ArrowRight' && attachments.length > 1) {
        showNext();
      }
    }

    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  });

  if (!currentAttachment) {
    return null;
  }

  return (
    <div
      className="attachment-lightbox"
      role="presentation"
      onMouseDown={(event) => {
        event.stopPropagation();
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <section
        aria-label={`Visor de imagenes de ${subject}`}
        aria-modal="true"
        className="attachment-lightbox__dialog"
        role="dialog"
      >
        <header>
          <div>
            <strong>{currentAttachment.fileName}</strong>
            <span>
              {currentIndex + 1} de {attachments.length}
            </span>
          </div>
          <button
            className="icon-button"
            type="button"
            title="Cerrar visor"
            aria-label="Cerrar visor"
            onClick={onClose}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </header>
        <div className="attachment-lightbox__stage">
          {attachments.length > 1 ? (
            <button
              className="attachment-lightbox__nav attachment-lightbox__nav--previous"
              type="button"
              title="Imagen anterior"
              aria-label="Imagen anterior"
              onClick={showPrevious}
            >
              <ChevronLeft size={24} aria-hidden="true" />
            </button>
          ) : null}
          <AttachmentImage
            alt={`${currentAttachment.fileName} de ${subject}`}
            attachment={currentAttachment}
          />
          {attachments.length > 1 ? (
            <button
              className="attachment-lightbox__nav attachment-lightbox__nav--next"
              type="button"
              title="Imagen siguiente"
              aria-label="Imagen siguiente"
              onClick={showNext}
            >
              <ChevronRight size={24} aria-hidden="true" />
            </button>
          ) : null}
        </div>
        <footer>
          <span>{categoryLabels[currentAttachment.category]}</span>
          <span>{formatFileSize(currentAttachment.sizeBytes)}</span>
          {currentAttachment.isPrimary ? (
            <span>
              <Star size={13} fill="currentColor" aria-hidden="true" />
              Foto principal
            </span>
          ) : null}
        </footer>
      </section>
    </div>
  );
}

function AttachmentDeleteConfirmation({
  attachment,
  isDeleting,
  onCancel,
  onConfirm,
}: {
  attachment: Attachment;
  isDeleting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape') {
        return;
      }

      event.preventDefault();
      event.stopImmediatePropagation();
      onCancel();
    }

    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [onCancel]);

  return (
    <div
      className="attachment-confirm"
      role="presentation"
      onMouseDown={(event) => {
        event.stopPropagation();
        if (event.target === event.currentTarget) {
          onCancel();
        }
      }}
    >
      <section
        aria-labelledby="attachment-delete-title"
        aria-modal="true"
        role="dialog"
      >
        <div className="attachment-confirm__icon" aria-hidden="true">
          <Paperclip size={22} />
        </div>
        <h3 id="attachment-delete-title">Eliminar archivo</h3>
        <p>
          Se eliminara <strong>{attachment.fileName}</strong> y su archivo local.
          Esta accion no se puede deshacer.
        </p>
        <div>
          <button
            className="button button--secondary"
            type="button"
            disabled={isDeleting}
            onClick={onCancel}
          >
            Cancelar
          </button>
          <button
            className="button button--danger"
            type="button"
            disabled={isDeleting}
            onClick={onConfirm}
          >
            {isDeleting ? (
              <Loader2 className="spin" size={17} aria-hidden="true" />
            ) : (
              <Trash2 size={17} aria-hidden="true" />
            )}
            Eliminar
          </button>
        </div>
      </section>
    </div>
  );
}

function useObjectUrl(blob: Blob | undefined) {
  const [objectUrl, setObjectUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!blob) {
      setObjectUrl(null);
      return undefined;
    }

    const nextObjectUrl = URL.createObjectURL(blob);
    setObjectUrl(nextObjectUrl);

    return () => URL.revokeObjectURL(nextObjectUrl);
  }, [blob]);

  return objectUrl;
}

function isVisualAttachment(attachment: Attachment) {
  return attachment.mimeType.startsWith('image/');
}

function formatFileSize(sizeBytes: number) {
  if (sizeBytes < 1024) {
    return `${sizeBytes} B`;
  }

  if (sizeBytes < 1024 * 1024) {
    return `${Math.round(sizeBytes / 1024)} KB`;
  }

  return `${(sizeBytes / (1024 * 1024)).toFixed(1)} MB`;
}

function downloadBlob(blob: Blob, fileName: string) {
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = fileName;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 0);
}
