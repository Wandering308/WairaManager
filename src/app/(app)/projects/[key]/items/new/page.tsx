import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { TYPE_LABEL, TypeIcon } from "@/components/work-items/labels";
import { requireUser } from "@/modules/auth/infrastructure/dal";
import { findProjectByKey } from "@/modules/projects/infrastructure/project-repository";
import { WORK_ITEM_TYPES, type WorkItemType } from "@/modules/work-items/domain/work-item";
import { listActiveUsers, listParentCandidates } from "@/modules/work-items/infrastructure/work-item-repository";
import { NewWorkItemForm } from "./new-work-item-form";

export default async function NewWorkItemPage({ params, searchParams }: PageProps<"/projects/[key]/items/new">) {
  await requireUser();
  const { key } = await params;
  const query = await searchParams;
  const project = await findProjectByKey(key);
  if (!project || project.archived) notFound();

  const type: WorkItemType = WORK_ITEM_TYPES.includes(query.type as WorkItemType) ? (query.type as WorkItemType) : "STORY";
  const [parents, users] = await Promise.all([listParentCandidates(project.id, type), listActiveUsers()]);
  const parentId = typeof query.parent === "string" ? query.parent : "";

  return (
    <section className="mx-auto flex max-w-2xl flex-col gap-4">
      <Link href={`/projects/${project.key}`} className="btn-ghost -ml-3 flex w-fit items-center gap-1">
        <ArrowLeft size={16} /> {project.name}
      </Link>
      <h1 className="text-2xl font-semibold">New work item</h1>

      <nav className="flex gap-1" aria-label="Type">
        {WORK_ITEM_TYPES.map((t) => (
          <Link
            key={t}
            href={`/projects/${project.key}/items/new?type=${t}${parentId ? `&parent=${parentId}` : ""}`}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg border py-2 text-sm ${
              t === type ? "border-accent bg-accent/10" : "border-border text-muted"
            }`}
          >
            <TypeIcon type={t} size={14} /> {TYPE_LABEL[t]}
          </Link>
        ))}
      </nav>

      <NewWorkItemForm
        key={type}
        projectKey={project.key}
        type={type}
        parents={parents}
        users={users}
        defaultParentId={parents.some((p) => String(p.id) === parentId) ? parentId : ""}
      />
    </section>
  );
}
