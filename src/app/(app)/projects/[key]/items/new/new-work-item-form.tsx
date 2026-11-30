"use client";

import { useActionState } from "react";
import { createWorkItemAction } from "@/app/(app)/items/actions";
import { Field, FormMessage, Select } from "@/components/ui/form";
import { priorityOptions, severityOptions, TYPE_LABEL } from "@/components/work-items/labels";
import type { WorkItemType } from "@/modules/work-items/domain/work-item";

export function NewWorkItemForm({
  projectKey,
  type,
  parents,
  users,
  defaultParentId,
}: {
  projectKey: string;
  type: WorkItemType;
  parents: { id: number; type: WorkItemType; title: string }[];
  users: { id: string; name: string }[];
  defaultParentId: string;
}) {
  const [state, action, pending] = useActionState(createWorkItemAction.bind(null, projectKey), undefined);

  return (
    <form action={action} className="card flex flex-col gap-3 p-4">
      <input type="hidden" name="type" value={type} />
      <Field label="Title">
        <input name="title" required minLength={3} maxLength={200} className="input" autoFocus />
      </Field>

      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Priority">
          <Select name="priority" defaultValue={2} options={priorityOptions} />
        </Field>
        <Field label="Assignee">
          <Select name="assigneeId" empty="Unassigned" options={users.map((u) => ({ value: u.id, label: u.name }))} />
        </Field>
        {type !== "EPIC" && (
          <Field label="Parent" className="sm:col-span-2">
            <Select
              name="parentId"
              empty="No parent"
              defaultValue={defaultParentId}
              options={parents.map((p) => ({ value: p.id, label: `#${p.id} ${TYPE_LABEL[p.type]} · ${p.title}` }))}
            />
          </Field>
        )}
      </div>

      {type === "BUG" && (
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Severity">
            <Select name="severity" defaultValue="MEDIUM" options={severityOptions} />
          </Field>
          <Field label="Environment">
            <input name="environment" placeholder="e.g. Android 15 · Chrome · v1.2.0" className="input" />
          </Field>
          <Field label="Steps to reproduce" className="sm:col-span-2">
            <textarea name="reproSteps" rows={4} placeholder={"1. …\n2. …\nExpected: …\nActual: …"} className="input" />
          </Field>
        </div>
      )}

      <Field label="Description">
        <textarea name="description" rows={4} className="input" />
      </Field>

      <FormMessage error={state?.error} />
      <button type="submit" disabled={pending} className="btn-primary">
        {pending ? "Creating…" : `Create ${TYPE_LABEL[type].toLowerCase()}`}
      </button>
    </form>
  );
}
