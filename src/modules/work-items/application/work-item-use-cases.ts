import { canBeChildOf } from "../domain/hierarchy";
import { diffTrackedFields, type FieldChange } from "../domain/history";
import type { LinkType, Severity, WorkItemState, WorkItemType } from "../domain/work-item";
import { newLinkSchema, newWorkItemSchema, updateWorkItemSchema, type NewWorkItem } from "../domain/work-item-input";

export type WorkItemNode = { id: number; type: WorkItemType; projectId: string };

export type WorkItemSnapshot = WorkItemNode & {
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

export type WorkItemDeps = {
  findProject(id: string): Promise<{ id: string; archived: boolean } | null>;
  findNode(id: number): Promise<WorkItemNode | null>;
  isActiveUser(id: string): Promise<boolean>;
  findSnapshot(id: number): Promise<WorkItemSnapshot | null>;
  insertWorkItem(data: NewWorkItem & { projectId: string; createdById: string }): Promise<{ id: number }>;
  /** Persists the changed fields and their audit entries atomically. */
  saveChanges(id: number, data: Record<string, unknown>, changes: FieldChange[], actorId: string): Promise<void>;
  linkExists(sourceId: number, targetId: number, type: LinkType): Promise<boolean>;
  insertLink(sourceId: number, targetId: number, type: LinkType, actorId: string): Promise<void>;
};

type Failure<E extends string> = { ok: false; error: E };
type CommonError = "INVALID_INPUT" | "INVALID_PARENT" | "INVALID_ASSIGNEE";

async function parentIsValid(
  child: { type: WorkItemType; id?: number },
  parentId: number | null | undefined,
  projectId: string,
  deps: WorkItemDeps,
) {
  if (parentId == null) return true;
  if (parentId === child.id) return false;
  const parent = await deps.findNode(parentId);
  return !!parent && parent.projectId === projectId && canBeChildOf(child.type, parent.type);
}

async function assigneeIsValid(assigneeId: string | null | undefined, deps: WorkItemDeps) {
  return assigneeId == null || (await deps.isActiveUser(assigneeId));
}

export async function createWorkItem(
  input: unknown,
  projectId: string,
  actorId: string,
  deps: WorkItemDeps,
): Promise<{ ok: true; id: number } | Failure<CommonError | "PROJECT_UNAVAILABLE">> {
  const parsed = newWorkItemSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "INVALID_INPUT" };
  const item = parsed.data;

  const project = await deps.findProject(projectId);
  if (!project || project.archived) return { ok: false, error: "PROJECT_UNAVAILABLE" };
  if (!(await parentIsValid(item, item.parentId, projectId, deps))) return { ok: false, error: "INVALID_PARENT" };
  if (!(await assigneeIsValid(item.assigneeId, deps))) return { ok: false, error: "INVALID_ASSIGNEE" };

  const { id } = await deps.insertWorkItem({ ...item, projectId, createdById: actorId });
  return { ok: true, id };
}

export async function updateWorkItem(
  id: number,
  input: unknown,
  actorId: string,
  deps: WorkItemDeps,
): Promise<{ ok: true } | Failure<CommonError | "NOT_FOUND">> {
  const current = await deps.findSnapshot(id);
  if (!current) return { ok: false, error: "NOT_FOUND" };

  const parsed = updateWorkItemSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "INVALID_INPUT" };

  // Undefined means "not sent" (e.g. no severity picked): never treat it as a change.
  const next: Record<string, unknown> = Object.fromEntries(
    Object.entries(parsed.data).filter(([, value]) => value !== undefined),
  );
  if (current.type !== "BUG") for (const field of ["severity", "reproSteps", "environment"]) delete next[field];

  const changes = diffTrackedFields(current, next);
  if (changes.length === 0) return { ok: true };

  const changed = new Set(changes.map((c) => c.field));
  if (changed.has("parentId") && !(await parentIsValid(current, parsed.data.parentId, current.projectId, deps))) {
    return { ok: false, error: "INVALID_PARENT" };
  }
  if (changed.has("assigneeId") && !(await assigneeIsValid(parsed.data.assigneeId, deps))) {
    return { ok: false, error: "INVALID_ASSIGNEE" };
  }

  const data = Object.fromEntries(changes.map((c) => [c.field, next[c.field]]));
  await deps.saveChanges(id, data, changes, actorId);
  return { ok: true };
}

export async function addLink(
  input: unknown,
  actorId: string,
  deps: WorkItemDeps,
): Promise<{ ok: true } | Failure<"INVALID_INPUT" | "INVALID_LINK" | "LINK_EXISTS">> {
  const parsed = newLinkSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "INVALID_INPUT" };
  const { sourceId, targetId, type } = parsed.data;

  if (sourceId === targetId) return { ok: false, error: "INVALID_LINK" };
  const [source, target] = await Promise.all([deps.findNode(sourceId), deps.findNode(targetId)]);
  if (!source || !target) return { ok: false, error: "INVALID_LINK" };
  if (await deps.linkExists(sourceId, targetId, type)) return { ok: false, error: "LINK_EXISTS" };

  await deps.insertLink(sourceId, targetId, type, actorId);
  return { ok: true };
}
