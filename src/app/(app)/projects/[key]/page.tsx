import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Plus } from "lucide-react";
import { ProjectTabs } from "@/components/projects/project-tabs";
import { ItemRef, StateBadge, STATE_LABEL, TYPE_LABEL, TypeIcon } from "@/components/work-items/labels";
import { requireUser } from "@/modules/auth/infrastructure/dal";
import { findProjectByKey } from "@/modules/projects/infrastructure/project-repository";
import { WORK_ITEM_STATES, WORK_ITEM_TYPES, type WorkItemState, type WorkItemType } from "@/modules/work-items/domain/work-item";
import { listProjectItems } from "@/modules/work-items/infrastructure/work-item-repository";
import { setProjectArchivedAction } from "../actions";

const pick = <T extends string>(value: unknown, allowed: readonly T[]) =>
  allowed.includes(value as T) ? (value as T) : undefined;

export default async function ProjectPage({ params, searchParams }: PageProps<"/projects/[key]">) {
  const user = await requireUser();
  const { key } = await params;
  const query = await searchParams;
  const project = await findProjectByKey(key);
  if (!project) notFound();

  const type = pick<WorkItemType>(query.type, WORK_ITEM_TYPES);
  const state = pick<WorkItemState>(query.state, WORK_ITEM_STATES);
  const items = await listProjectItems(project.id, { type, state });

  const filterHref = (next: { type?: string; state?: string }) => {
    const merged = { type, state, ...next };
    const qs = new URLSearchParams(Object.entries(merged).filter(([, v]) => v) as [string, string][]);
    return `/projects/${project.key}${qs.size ? `?${qs}` : ""}`;
  };

  return (
    <section className="flex flex-col gap-4">
      <Link href="/" className="btn-ghost -ml-3 flex w-fit items-center gap-1">
        <ArrowLeft size={16} /> Projects
      </Link>

      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono text-sm text-muted">{project.key}</p>
          <h1 className="text-2xl font-semibold">{project.name}</h1>
          {project.description && <p className="mt-1 text-muted">{project.description}</p>}
        </div>
        {user.role === "ADMIN" && (
          <form action={setProjectArchivedAction}>
            <input type="hidden" name="key" value={project.key} />
            <input type="hidden" name="archived" value={String(!project.archived)} />
            <button type="submit" className="btn-ghost border border-border">
              {project.archived ? "Restore" : "Archive"}
            </button>
          </form>
        )}
      </header>

      <ProjectTabs projectKey={project.key} active="list" />

      {project.archived ? (
        <p className="card p-3 text-sm text-muted">This project is archived: no new items can be added.</p>
      ) : (
        <div className="flex flex-wrap gap-2">
          {WORK_ITEM_TYPES.map((t) => (
            <Link
              key={t}
              href={`/projects/${project.key}/items/new?type=${t}`}
              className="card flex items-center gap-1.5 px-3 py-2 text-sm hover:border-accent"
            >
              <Plus size={14} /> <TypeIcon type={t} size={14} /> {TYPE_LABEL[t]}
            </Link>
          ))}
        </div>
      )}

      <nav className="flex flex-wrap gap-1 text-sm" aria-label="Filters">
        <FilterChip href={filterHref({ type: "" })} active={!type} label="All types" />
        {WORK_ITEM_TYPES.map((t) => (
          <FilterChip key={t} href={filterHref({ type: t })} active={type === t} label={TYPE_LABEL[t]} />
        ))}
        <span className="mx-1 w-px bg-border" />
        <FilterChip href={filterHref({ state: "" })} active={!state} label="All states" />
        {WORK_ITEM_STATES.map((s) => (
          <FilterChip key={s} href={filterHref({ state: s })} active={state === s} label={STATE_LABEL[s]} />
        ))}
      </nav>

      {items.length === 0 ? (
        <p className="card p-6 text-center text-muted">No work items match.</p>
      ) : (
        <ul className="card divide-y divide-border">
          {items.map((item) => (
            <li key={item.id}>
              <Link href={`/items/${item.id}`} className="flex items-center gap-3 p-3 hover:bg-background">
                <TypeIcon type={item.type} />
                <div className="min-w-0 flex-1">
                  <p className="truncate">{item.title}</p>
                  <p className="flex flex-wrap gap-x-2 text-xs text-muted">
                    <ItemRef id={item.id} />
                    <span>P{item.priority}</span>
                    {item.parentId && <span>in #{item.parentId}</span>}
                    {item._count.children > 0 && <span>{item._count.children} children</span>}
                    {item.assignee && <span>· {item.assignee.name}</span>}
                  </p>
                </div>
                <StateBadge state={item.state} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function FilterChip({ href, active, label }: { href: string; active: boolean; label: string }) {
  return (
    <Link
      href={href}
      className={`rounded-full border px-3 py-1 ${active ? "border-accent bg-accent text-white" : "border-border text-muted"}`}
    >
      {label}
    </Link>
  );
}
