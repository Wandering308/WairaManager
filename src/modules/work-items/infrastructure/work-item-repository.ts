import "server-only";
import { prisma } from "@/shared/infrastructure/prisma";
import type { MoveDeps } from "../application/move-work-item";
import type { WorkItemDeps } from "../application/work-item-use-cases";
import { canBeChildOf } from "../domain/hierarchy";
import { WORK_ITEM_TYPES, type WorkItemState, type WorkItemType } from "../domain/work-item";

const nodeSelect = { id: true, type: true, projectId: true } as const;

/** Adapter that fulfils the use-case port with Prisma. */
export const workItemDeps: WorkItemDeps = {
  findProject: (id) => prisma.project.findUnique({ where: { id }, select: { id: true, archived: true } }),

  findNode: (id) => prisma.workItem.findUnique({ where: { id }, select: nodeSelect }),

  isActiveUser: async (id) => (await prisma.user.count({ where: { id, active: true } })) > 0,

  findSnapshot: (id) =>
    prisma.workItem.findUnique({
      where: { id },
      select: {
        ...nodeSelect,
        title: true,
        description: true,
        state: true,
        priority: true,
        severity: true,
        reproSteps: true,
        environment: true,
        parentId: true,
        assigneeId: true,
      },
    }),

  insertWorkItem: (data) =>
    prisma.$transaction(async (tx) => {
      const item = await tx.workItem.create({ data, select: { id: true } });
      await tx.historyEntry.create({
        data: { workItemId: item.id, actorId: data.createdById, field: "created", newValue: data.type },
      });
      return item;
    }),

  saveChanges: async (id, data, changes, actorId) => {
    await prisma.$transaction([
      prisma.workItem.update({ where: { id }, data }),
      prisma.historyEntry.createMany({ data: changes.map((change) => ({ ...change, workItemId: id, actorId })) }),
    ]);
  },

  linkExists: async (sourceId, targetId, type) =>
    (await prisma.workItemLink.count({ where: { sourceId, targetId, type } })) > 0,

  insertLink: async (sourceId, targetId, type, actorId) => {
    await prisma.$transaction([
      prisma.workItemLink.create({ data: { sourceId, targetId, type } }),
      prisma.historyEntry.create({
        data: { workItemId: sourceId, actorId, field: "link", newValue: `${type} #${targetId}` },
      }),
    ]);
  },
};

export async function removeLink(linkId: string, actorId: string) {
  const link = await prisma.workItemLink.findUnique({ where: { id: linkId } });
  if (!link) return null;
  await prisma.$transaction([
    prisma.workItemLink.delete({ where: { id: linkId } }),
    prisma.historyEntry.create({
      data: { workItemId: link.sourceId, actorId, field: "link", oldValue: `${link.type} #${link.targetId}` },
    }),
  ]);
  return link;
}

export const moveDeps: MoveDeps = {
  findItems: (ids) =>
    prisma.workItem.findMany({ where: { id: { in: ids } }, select: { id: true, projectId: true, state: true } }),

  applyMove: async ({ id, toState, stateChange, order, actorId }) => {
    await prisma.$transaction([
      ...(stateChange
        ? [
            prisma.workItem.update({ where: { id }, data: { state: toState } }),
            prisma.historyEntry.create({ data: { ...stateChange, workItemId: id, actorId } }),
          ]
        : []),
      ...order.map(({ id: cardId, boardOrder }) =>
        prisma.workItem.update({ where: { id: cardId }, data: { boardOrder } }),
      ),
    ]);
  },
};

/** Cards for the board: everything except Epics, which are tracked through their children. */
export function listBoardItems(projectId: string, filters: { type?: WorkItemType; assigneeId?: string } = {}) {
  return prisma.workItem.findMany({
    where: { projectId, type: filters.type ?? { not: "EPIC" }, assigneeId: filters.assigneeId },
    orderBy: [{ boardOrder: "asc" }, { id: "asc" }],
    select: {
      id: true,
      type: true,
      title: true,
      state: true,
      priority: true,
      severity: true,
      assignee: { select: { name: true } },
    },
  });
}

export type ItemFilters = { type?: WorkItemType; state?: WorkItemState };

export function listProjectItems(projectId: string, filters: ItemFilters = {}) {
  return prisma.workItem.findMany({
    where: { projectId, ...filters },
    orderBy: [{ state: "asc" }, { priority: "asc" }, { id: "desc" }],
    select: {
      id: true,
      type: true,
      title: true,
      state: true,
      priority: true,
      severity: true,
      parentId: true,
      assignee: { select: { name: true } },
      _count: { select: { children: true } },
    },
  });
}

const peerSelect = { id: true, type: true, title: true, state: true } as const;

export function getItemDetail(id: number) {
  return prisma.workItem.findUnique({
    where: { id },
    include: {
      project: { select: { id: true, key: true, name: true, archived: true } },
      parent: { select: peerSelect },
      children: { select: peerSelect, orderBy: { id: "asc" } },
      assignee: { select: { id: true, name: true } },
      createdBy: { select: { name: true } },
      outLinks: { select: { id: true, type: true, target: { select: peerSelect } } },
      inLinks: { select: { id: true, type: true, source: { select: peerSelect } } },
      attachments: {
        orderBy: { createdAt: "asc" },
        select: { id: true, fileName: true, mimeType: true, size: true, uploadedById: true, uploadedBy: { select: { name: true } } },
      },
      history: {
        orderBy: { createdAt: "desc" },
        take: 50,
        select: { id: true, field: true, oldValue: true, newValue: true, createdAt: true, actor: { select: { name: true } } },
      },
    },
  });
}

export function listActiveUsers() {
  return prisma.user.findMany({ where: { active: true }, orderBy: { name: "asc" }, select: { id: true, name: true } });
}

/** Items of the project that may be the parent of an item of the given type. */
export function listParentCandidates(projectId: string, childType: WorkItemType) {
  const types = WORK_ITEM_TYPES.filter((parentType) => canBeChildOf(childType, parentType));
  if (types.length === 0) return Promise.resolve([]);
  return prisma.workItem.findMany({
    where: { projectId, type: { in: types }, state: { not: "CLOSED" } },
    orderBy: { id: "desc" },
    select: { id: true, type: true, title: true },
  });
}
