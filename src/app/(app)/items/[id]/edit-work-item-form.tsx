"use client";

import { useActionState } from "react";
import { updateWorkItemAction } from "../actions";
import { Field, FormMessage, Select } from "@/components/ui/form";
import { priorityOptions, severityOptions, stateOptions, TYPE_LABEL } from "@/components/work-items/labels";
import type { Severity, WorkItemState, WorkItemType } from "@/modules/work-items/domain/work-item";

export type EditableItem = {
  id: number;
  type: WorkItemType;
  title: string;
  description: string | null;
  state: WorkItemState;
  priority: number;
  severity: Severity | null;
  reproSteps: string | null;
  environment: string | null;
  parentId: number | null;
  assigneeId: string | null;
};

export function EditWorkItemForm({
  item,
  parents,
  users,
}: {
  item: EditableItem;
  parents: { id: number; type: WorkItemType; title: string }[];
  users: { id: string; name: string }[];
}) {
  const [state, action, pending] = useActionState(updateWorkItemAction.bind(null, item.id), undefined);

  return (
    <form action={action} className="card flex flex-col gap-3 p-4">
      <Field label="Title">
        <input name="title" defaultValue={item.title} required minLength={3} maxLength={200} className="input" />
      </Field>

      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="State">
          <Select name="state" defaultValue={item.state} options={stateOptions} />
        </Field>
        <Field label="Priority">
          <Select name="priority" defaultValue={item.priority} options={priorityOptions} />
        </Field>
        <Field label="Assignee">
          <Select
            name="assigneeId"
            empty="Unassigned"
            defaultValue={item.assigneeId ?? ""}
            options={users.map((u) => ({ value: u.id, label: u.name }))}
          />
        </Field>
      </div>

      {item.type !== "EPIC" && (
        <Field label="Parent">
          <Select
            name="parentId"
            empty="No parent"
            defaultValue={item.parentId ?? ""}
            options={parents.map((p) => ({ value: p.id, label: `#${p.id} ${TYPE_LABEL[p.type]} · ${p.title}` }))}
          />
        </Field>
      )}

      {item.type === "BUG" && (
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Severity">
            <Select name="severity" defaultValue={item.severity ?? "MEDIUM"} options={severityOptions} />
          </Field>
          <Field label="Environment">
            <input name="environment" defaultValue={item.environment ?? ""} className="input" />
          </Field>
          <Field label="Steps to reproduce" className="sm:col-span-2">
            <textarea name="reproSteps" defaultValue={item.reproSteps ?? ""} rows={4} className="input" />
          </Field>
        </div>
      )}

      <Field label="Description">
        <textarea name="description" defaultValue={item.description ?? ""} rows={5} className="input" />
      </Field>

      <FormMessage error={state?.error} success={state?.saved ? "Saved." : undefined} />
      <button type="submit" disabled={pending} className="btn-primary">
        {pending ? "Saving…" : "Save changes"}
      </button>
    </form>
  );
}
