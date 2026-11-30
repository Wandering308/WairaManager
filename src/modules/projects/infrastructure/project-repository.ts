import "server-only";
import { prisma } from "@/shared/infrastructure/prisma";
import type { NewProject } from "../domain/project";

export async function listProjects({ includeArchived = false } = {}) {
  const projects = await prisma.project.findMany({
    where: includeArchived ? {} : { archived: false },
    orderBy: [{ archived: "asc" }, { name: "asc" }],
    select: {
      id: true,
      key: true,
      name: true,
      description: true,
      archived: true,
      _count: { select: { workItems: { where: { state: { in: ["NEW", "ACTIVE"] } } } } },
    },
  });
  return projects.map(({ _count, ...project }) => ({ ...project, openItems: _count.workItems }));
}

export async function findProjectByKey(key: string) {
  return prisma.project.findUnique({
    where: { key: key.toUpperCase() },
    select: { id: true, key: true, name: true, description: true, archived: true, createdAt: true },
  });
}

export async function keyExists(key: string) {
  return (await prisma.project.count({ where: { key } })) > 0;
}

export async function insertProject(project: NewProject) {
  return prisma.project.create({ data: project, select: { id: true } });
}

export async function setProjectArchived(key: string, archived: boolean) {
  await prisma.project.update({ where: { key }, data: { archived } });
}
