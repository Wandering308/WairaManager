import Link from "next/link";
import { FolderKanban } from "lucide-react";
import { requireUser } from "@/modules/auth/infrastructure/dal";
import { listProjects } from "@/modules/projects/infrastructure/project-repository";
import { CreateProjectForm } from "./projects/create-project-form";

export default async function ProjectsPage() {
  const user = await requireUser();
  const isAdmin = user.role === "ADMIN";
  const projects = await listProjects({ includeArchived: isAdmin });

  return (
    <section className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Projects</h1>

      {isAdmin && <CreateProjectForm />}

      {projects.length === 0 ? (
        <p className="text-muted">No projects yet.{isAdmin ? " Create the first one above." : ""}</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((project) => (
            <li key={project.id}>
              <Link
                href={`/projects/${project.key}`}
                className={`card flex h-full flex-col gap-2 p-4 hover:border-accent ${project.archived ? "opacity-60" : ""}`}
              >
                <div className="flex items-center gap-2">
                  <FolderKanban size={18} className="text-accent" />
                  <span className="font-mono text-xs text-muted">{project.key}</span>
                  {project.archived && <span className="text-xs text-muted">· archived</span>}
                </div>
                <p className="font-medium">{project.name}</p>
                {project.description && <p className="line-clamp-2 text-sm text-muted">{project.description}</p>}
                <p className="mt-auto text-sm text-muted">{project.openItems} open items</p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
