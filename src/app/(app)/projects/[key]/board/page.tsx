import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { ProjectTabs } from "@/components/projects/project-tabs";
import { TYPE_LABEL } from "@/components/work-items/labels";
import { requireUser } from "@/modules/auth/infrastructure/dal";
import { findProjectByKey } from "@/modules/projects/infrastructure/project-repository";
import type { BoardColumns } from "@/modules/work-items/domain/board";
import { WORK_ITEM_STATES, type WorkItemType } from "@/modules/work-items/domain/work-item";
import { listBoardItems } from "@/modules/work-items/infrastructure/work-item-repository";
import { KanbanBoard, type BoardCard } from "./kanban-board";

const BOARD_TYPES: WorkItemType[] = ["STORY", "TASK", "BUG"];

export default async function BoardPage({ params, searchParams }: PageProps<"/projects/[key]/board">) {
  const user = await requireUser();
  const { key } = await params;
  const query = await searchParams;
  const project = await findProjectByKey(key);
  if (!project) notFound();

  const type = BOARD_TYPES.includes(query.type as WorkItemType) ? (query.type as WorkItemType) : undefined;
  const mine = query.mine === "1";
  const items = await listBoardItems(project.id, { type, assigneeId: mine ? user.id : undefined });

  const columns = Object.fromEntries(WORK_ITEM_STATES.map((s) => [s, [] as BoardCard[]])) as BoardColumns<BoardCard>;
  for (const item of items) {
    columns[item.state].push({
      id: item.id,
      type: item.type,
      title: item.title,
      priority: item.priority,
      severity: item.severity,
      assignee: item.assignee?.name ?? null,
    });
  }
  // Remount the board whenever the server data changes, so local drag state never goes stale.
  const signature = items.map((i) => `${i.id}:${i.state}`).join(",");

  const href = (next: { type?: string; mine?: boolean }) => {
    const qs = new URLSearchParams();
    const t = next.type ?? type;
    if (t) qs.set("type", t);
    if (next.mine ?? mine) qs.set("mine", "1");
    return `/projects/${project.key}/board${qs.size ? `?${qs}` : ""}`;
  };

  return (
    <section className="flex flex-col gap-4">
      <Link href="/" className="btn-ghost -ml-3 flex w-fit items-center gap-1">
        <ArrowLeft size={16} /> Projects
      </Link>
      <header>
        <p className="font-mono text-sm text-muted">{project.key}</p>
        <h1 className="text-2xl font-semibold">{project.name}</h1>
      </header>
      <ProjectTabs projectKey={project.key} active="board" />

      <nav className="flex flex-wrap gap-1 text-sm" aria-label="Filters">
        <Chip href={href({ type: "" })} active={!type} label="All" />
        {BOARD_TYPES.map((t) => (
          <Chip key={t} href={href({ type: t })} active={type === t} label={TYPE_LABEL[t]} />
        ))}
        <span className="mx-1 w-px bg-border" />
        <Chip href={href({ mine: !mine })} active={mine} label="Assigned to me" />
      </nav>

      <p className="text-xs text-muted sm:hidden">Long-press a card to drag it. Swipe sideways to see all columns.</p>
      <KanbanBoard key={signature} initialColumns={columns} />
    </section>
  );
}

function Chip({ href, active, label }: { href: string; active: boolean; label: string }) {
  return (
    <Link
      href={href}
      className={`rounded-full border px-3 py-1 ${active ? "border-accent bg-accent text-white" : "border-border text-muted"}`}
    >
      {label}
    </Link>
  );
}
