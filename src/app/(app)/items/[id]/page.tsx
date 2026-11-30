import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Plus, X } from "lucide-react";
import {
  ItemRef,
  LINK_LABEL,
  PRIORITY_LABEL,
  SEVERITY_LABEL,
  StateBadge,
  STATE_LABEL,
  TYPE_LABEL,
  TypeIcon,
} from "@/components/work-items/labels";
import { requireUser } from "@/modules/auth/infrastructure/dal";
import { canBeChildOf } from "@/modules/work-items/domain/hierarchy";
import { WORK_ITEM_TYPES, type Severity, type WorkItemState, type WorkItemType } from "@/modules/work-items/domain/work-item";
import {
  getItemDetail,
  listActiveUsers,
  listParentCandidates,
} from "@/modules/work-items/infrastructure/work-item-repository";
import { removeLinkAction } from "../actions";
import { AddLinkForm } from "./add-link-form";
import { AttachmentsPanel } from "./attachments-panel";
import { Comments } from "./comments";
import { listComments } from "@/modules/comments/infrastructure/comment-repository";
import { EditWorkItemForm } from "./edit-work-item-form";

type Peer = { id: number; type: WorkItemType; title: string; state: WorkItemState };

export default async function WorkItemPage({ params }: PageProps<"/items/[id]">) {
  const user = await requireUser();
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();

  const item = await getItemDetail(id);
  if (!item) notFound();

  const [parents, users, comments] = await Promise.all([
    listParentCandidates(item.project.id, item.type).then((list) => {
      const candidates = list.filter((p) => p.id !== item.id);
      // Keep the current parent selectable even if it is closed, or saving would silently clear it.
      if (item.parent && !candidates.some((p) => p.id === item.parent!.id)) candidates.unshift(item.parent);
      return candidates;
    }),
    listActiveUsers(),
    listComments(item.id),
  ]);
  const childTypes = WORK_ITEM_TYPES.filter((t) => canBeChildOf(t, item.type));
  const userNames = new Map(users.map((u) => [u.id, u.name]));
  const links = [
    ...item.outLinks.map((l) => ({ id: l.id, label: LINK_LABEL[l.type].out, peer: l.target })),
    ...item.inLinks.map((l) => ({ id: l.id, label: LINK_LABEL[l.type].in, peer: l.source })),
  ];

  return (
    <article className="flex flex-col gap-4">
      <Link href={`/projects/${item.project.key}`} className="btn-ghost -ml-3 flex w-fit items-center gap-1">
        <ArrowLeft size={16} /> {item.project.name}
      </Link>

      <header className="flex flex-col gap-1">
        <p className="flex items-center gap-2 text-sm text-muted">
          <TypeIcon type={item.type} /> {TYPE_LABEL[item.type]} <ItemRef id={item.id} />
          <StateBadge state={item.state} />
        </p>
        <h1 className="text-2xl font-semibold break-words">{item.title}</h1>
        <p className="text-xs text-muted">
          Created by {item.createdBy.name} · {item.createdAt.toLocaleDateString("es-CO")}
        </p>
      </header>

      <div className="grid gap-4 lg:grid-cols-[1fr_20rem]">
        <div className="flex flex-col gap-4">
          <EditWorkItemForm item={item} parents={parents} users={users} />
          <Panel title={`Comments (${comments.length})`}>
            <Comments
              workItemId={item.id}
              comments={comments.map((c) => ({
                id: c.id,
                author: c.author.name,
                body: c.body,
                // Formatted on the server so the client renders the exact same text
                createdAt: c.createdAt.toLocaleString("es-CO"),
                edited: c.editedAt !== null,
                canEdit: c.authorId === user.id,
                canDelete: c.authorId === user.id || user.role === "ADMIN",
              }))}
            />
          </Panel>
        </div>

        <aside className="flex flex-col gap-4">
          <Panel title={`Attachments (${item.attachments.length})`}>
            <AttachmentsPanel
              workItemId={item.id}
              attachments={item.attachments.map((a) => ({
                id: a.id,
                fileName: a.fileName,
                mimeType: a.mimeType,
                size: a.size,
                uploadedBy: a.uploadedBy.name,
                canDelete: a.uploadedById === user.id || user.role === "ADMIN",
              }))}
            />
          </Panel>

          <Panel title="Hierarchy">
            {item.parent ? (
              <PeerRow peer={item.parent} prefix="Parent" />
            ) : (
              <p className="text-sm text-muted">No parent.</p>
            )}
            {item.children.map((child) => (
              <PeerRow key={child.id} peer={child} />
            ))}
            {childTypes.length > 0 && !item.project.archived && (
              <div className="flex flex-wrap gap-1 pt-1">
                {childTypes.map((t) => (
                  <Link
                    key={t}
                    href={`/projects/${item.project.key}/items/new?type=${t}&parent=${item.id}`}
                    className="btn-ghost flex items-center gap-1 border border-border"
                  >
                    <Plus size={14} /> {TYPE_LABEL[t]}
                  </Link>
                ))}
              </div>
            )}
          </Panel>

          <Panel title="Links">
            {links.length === 0 && <p className="text-sm text-muted">No links yet.</p>}
            {links.map((link) => (
              <div key={link.id} className="flex items-center gap-1">
                <PeerRow peer={link.peer} prefix={link.label} />
                <form action={removeLinkAction}>
                  <input type="hidden" name="linkId" value={link.id} />
                  <button type="submit" className="btn-ghost p-1" aria-label="Remove link">
                    <X size={14} />
                  </button>
                </form>
              </div>
            ))}
            <AddLinkForm sourceId={item.id} />
          </Panel>

          <Panel title="History">
            <ol className="flex flex-col gap-2 text-sm">
              {item.history.map((entry) => (
                <li key={entry.id}>
                  <span className="font-medium">{entry.actor.name}</span>{" "}
                  <span className="text-muted">{describeChange(entry, userNames)}</span>
                  <p className="text-xs text-muted">{entry.createdAt.toLocaleString("es-CO")}</p>
                </li>
              ))}
            </ol>
          </Panel>
        </aside>
      </div>
    </article>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="card flex flex-col gap-2 p-4">
      <h2 className="text-sm font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function PeerRow({ peer, prefix }: { peer: Peer; prefix?: string }) {
  return (
    <Link href={`/items/${peer.id}`} className="flex min-w-0 flex-1 items-center gap-2 rounded p-1 text-sm hover:bg-background">
      {prefix && <span className="shrink-0 text-xs text-muted">{prefix}</span>}
      <TypeIcon type={peer.type} size={14} />
      <ItemRef id={peer.id} />
      <span className={`truncate ${peer.state === "CLOSED" ? "text-muted line-through" : ""}`}>{peer.title}</span>
    </Link>
  );
}

const FIELD_LABEL: Record<string, string> = {
  title: "title",
  description: "description",
  state: "state",
  priority: "priority",
  severity: "severity",
  reproSteps: "repro steps",
  environment: "environment",
  parentId: "parent",
  assigneeId: "assignee",
};

function formatValue(field: string, value: string | null, users: Map<string, string>) {
  if (value === null) return "none";
  switch (field) {
    case "state":
      return STATE_LABEL[value as WorkItemState] ?? value;
    case "priority":
      return PRIORITY_LABEL[Number(value)] ?? value;
    case "severity":
      return SEVERITY_LABEL[value as Severity] ?? value;
    case "parentId":
      return `#${value}`;
    case "assigneeId":
      return users.get(value) ?? "a former member";
    default:
      return value.length > 40 ? `${value.slice(0, 40)}…` : value;
  }
}

function describeChange(
  entry: { field: string; oldValue: string | null; newValue: string | null },
  users: Map<string, string>,
) {
  if (entry.field === "created") return "created this item";
  if (entry.field === "link") return entry.newValue ? `added link ${entry.newValue}` : `removed link ${entry.oldValue}`;
  if (entry.field === "attachment") {
    return entry.newValue ? `attached ${entry.newValue}` : `deleted attachment ${entry.oldValue}`;
  }
  if (entry.field === "description" || entry.field === "reproSteps") return `edited the ${FIELD_LABEL[entry.field]}`;
  const label = FIELD_LABEL[entry.field] ?? entry.field;
  return `changed ${label}: ${formatValue(entry.field, entry.oldValue, users)} → ${formatValue(entry.field, entry.newValue, users)}`;
}
