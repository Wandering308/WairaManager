"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { addCommentAction, deleteCommentAction, editCommentAction } from "../comment-actions";
import { FormMessage } from "@/components/ui/form";
import { MAX_COMMENT_LENGTH, splitItemRefs } from "@/modules/comments/domain/comment";

export type CommentView = {
  id: string;
  author: string;
  body: string;
  createdAt: string;
  edited: boolean;
  canEdit: boolean;
  canDelete: boolean;
};

export function Comments({ workItemId, comments }: { workItemId: number; comments: CommentView[] }) {
  return (
    <div className="flex flex-col gap-4">
      {comments.length === 0 && <p className="text-sm text-muted">No comments yet.</p>}
      <ol className="flex flex-col gap-4">
        {comments.map((comment) => (
          <CommentItem key={comment.id} comment={comment} />
        ))}
      </ol>
      <NewCommentForm workItemId={workItemId} />
    </div>
  );
}

function CommentItem({ comment }: { comment: CommentView }) {
  const [editing, setEditing] = useState(false);
  return (
    <li className="flex flex-col gap-1">
      <div className="flex items-center gap-2 text-sm">
        <span className="font-medium">{comment.author}</span>
        <span className="text-xs text-muted">
          {comment.createdAt}
          {comment.edited && " · edited"}
        </span>
        <span className="ml-auto flex">
          {comment.canEdit && !editing && (
            <button type="button" onClick={() => setEditing(true)} className="btn-ghost p-1" aria-label="Edit comment">
              <Pencil size={14} />
            </button>
          )}
          {comment.canDelete && (
            <form action={deleteCommentAction}>
              <input type="hidden" name="commentId" value={comment.id} />
              <button
                type="submit"
                className="btn-ghost p-1"
                aria-label="Delete comment"
                onClick={(e) => {
                  if (!confirm("Delete this comment?")) e.preventDefault();
                }}
              >
                <Trash2 size={14} />
              </button>
            </form>
          )}
        </span>
      </div>
      {editing ? (
        <EditCommentForm comment={comment} onDone={() => setEditing(false)} />
      ) : (
        <CommentBody body={comment.body} />
      )}
    </li>
  );
}

/** Plain text only: React escapes everything, and "#123" becomes a link to that work item. */
function CommentBody({ body }: { body: string }) {
  return (
    <p className="rounded-lg bg-background p-3 text-sm break-words whitespace-pre-wrap">
      {splitItemRefs(body).map((segment, i) =>
        "ref" in segment ? (
          <Link key={i} href={`/items/${segment.ref}`} className="font-mono text-accent hover:underline">
            #{segment.ref}
          </Link>
        ) : (
          <span key={i}>{segment.text}</span>
        ),
      )}
    </p>
  );
}

function NewCommentForm({ workItemId }: { workItemId: number }) {
  const [state, action, pending] = useActionState(addCommentAction.bind(null, workItemId), undefined);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.saved) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={action} className="flex flex-col gap-2">
      <textarea
        name="body"
        rows={3}
        required
        maxLength={MAX_COMMENT_LENGTH}
        placeholder="Add a comment… use #123 to reference another item"
        className="input"
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) e.currentTarget.form?.requestSubmit();
        }}
      />
      <FormMessage error={state?.error} />
      <button type="submit" disabled={pending} className="btn-primary self-end">
        {pending ? "Posting…" : "Comment"}
      </button>
    </form>
  );
}

function EditCommentForm({ comment, onDone }: { comment: CommentView; onDone: () => void }) {
  const [state, action, pending] = useActionState(editCommentAction.bind(null, comment.id), undefined);

  useEffect(() => {
    if (state?.saved) onDone();
  }, [state, onDone]);

  return (
    <form action={action} className="flex flex-col gap-2">
      <textarea name="body" defaultValue={comment.body} rows={3} required maxLength={MAX_COMMENT_LENGTH} className="input" autoFocus />
      <FormMessage error={state?.error} />
      <div className="flex justify-end gap-2">
        <button type="button" onClick={onDone} className="btn-ghost">
          Cancel
        </button>
        <button type="submit" disabled={pending} className="btn-primary">
          {pending ? "Saving…" : "Save"}
        </button>
      </div>
    </form>
  );
}
