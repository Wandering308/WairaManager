"use client";

import { startTransition, useActionState, useEffect, useRef, useState, type ChangeEvent } from "react";
import { FileText, Film, Paperclip, Trash2 } from "lucide-react";
import { deleteAttachmentAction, uploadAttachmentsAction } from "../attachment-actions";
import { compressImages } from "@/modules/attachments/infrastructure/browser-image-compressor";
import { FormMessage } from "@/components/ui/form";

export type AttachmentView = {
  id: string;
  fileName: string;
  mimeType: string;
  size: number;
  canDelete: boolean;
  uploadedBy: string;
};

const ACCEPT = "image/*,application/pdf,video/mp4,.txt,.log";

const formatSize = (bytes: number) =>
  bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

export function AttachmentsPanel({ workItemId, attachments }: { workItemId: number; attachments: AttachmentView[] }) {
  const [state, action, pending] = useActionState(uploadAttachmentsAction.bind(null, workItemId), undefined);
  const formRef = useRef<HTMLFormElement>(null);
  const [compressing, setCompressing] = useState(false);
  const busy = compressing || pending;

  useEffect(() => {
    if (state?.uploaded) formRef.current?.reset();
  }, [state]);

  // Photos are shrunk in the browser before upload, so the server only stores them.
  // Without JavaScript the plain form still submits the original files.
  async function uploadCompressed(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    if (!input.files?.length) return;
    setCompressing(true);
    let files: File[];
    try {
      files = await compressImages(input.files);
    } finally {
      setCompressing(false);
    }
    input.value = "";

    const formData = new FormData();
    for (const file of files) formData.append("files", file);
    startTransition(() => action(formData));
  }

  const images = attachments.filter((a) => a.mimeType.startsWith("image/") && a.mimeType !== "image/heic");
  const others = attachments.filter((a) => !images.includes(a));

  return (
    <div className="flex flex-col gap-3">
      {images.length > 0 && (
        <ul className="grid grid-cols-3 gap-2">
          {images.map((a) => (
            <li key={a.id} className="relative">
              <a href={`/api/attachments/${a.id}`} target="_blank" rel="noopener">
                {/* eslint-disable-next-line @next/next/no-img-element -- private, auth-protected files */}
                <img
                  src={`/api/attachments/${a.id}`}
                  alt={a.fileName}
                  loading="lazy"
                  className="aspect-square w-full rounded-lg border border-border object-cover"
                />
              </a>
              {a.canDelete && <DeleteButton id={a.id} className="absolute top-1 right-1 bg-surface/90" />}
            </li>
          ))}
        </ul>
      )}

      {others.map((a) => (
        <div key={a.id} className="flex items-center gap-2 text-sm">
          {a.mimeType === "video/mp4" ? <Film size={16} /> : <FileText size={16} />}
          <a href={`/api/attachments/${a.id}`} target="_blank" rel="noopener" className="min-w-0 flex-1 truncate hover:underline">
            {a.fileName}
          </a>
          <span className="text-xs text-muted">{formatSize(a.size)}</span>
          {a.canDelete && <DeleteButton id={a.id} />}
        </div>
      ))}

      {attachments.length === 0 && <p className="text-sm text-muted">No attachments.</p>}

      <form ref={formRef} action={action} className="flex flex-col gap-2">
        <label className="btn-ghost flex cursor-pointer items-center justify-center gap-2 border border-dashed border-border py-3">
          <Paperclip size={16} />
          <span>{compressing ? "Optimizing photos…" : pending ? "Uploading…" : "Add photos or files"}</span>
          <input
            type="file"
            name="files"
            multiple
            accept={ACCEPT}
            className="sr-only"
            disabled={busy}
            onChange={uploadCompressed}
          />
        </label>
        <p className="text-xs text-muted">
          Up to 10 MB each, 25 MB per upload. Photos are resized before upload. On a phone you can take a photo directly.
        </p>
        <FormMessage error={state?.error} success={state?.uploaded ? `${state.uploaded} file(s) uploaded.` : undefined} />
      </form>
    </div>
  );
}

function DeleteButton({ id, className = "" }: { id: string; className?: string }) {
  return (
    <form action={deleteAttachmentAction} className={className}>
      <input type="hidden" name="attachmentId" value={id} />
      <button
        type="submit"
        className="btn-ghost p-1"
        aria-label="Delete attachment"
        onClick={(e) => {
          if (!confirm("Delete this attachment?")) e.preventDefault();
        }}
      >
        <Trash2 size={14} />
      </button>
    </form>
  );
}
