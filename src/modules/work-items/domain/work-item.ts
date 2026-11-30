// Domain types are framework-free: they mirror the Prisma enums without importing Prisma.
export const WORK_ITEM_TYPES = ["EPIC", "STORY", "TASK", "BUG"] as const;
export type WorkItemType = (typeof WORK_ITEM_TYPES)[number];

export const WORK_ITEM_STATES = ["NEW", "ACTIVE", "RESOLVED", "CLOSED"] as const;
export type WorkItemState = (typeof WORK_ITEM_STATES)[number];

export const SEVERITIES = ["CRITICAL", "HIGH", "MEDIUM", "LOW"] as const;
export type Severity = (typeof SEVERITIES)[number];

export const LINK_TYPES = ["RELATED", "BLOCKS", "DUPLICATES"] as const;
export type LinkType = (typeof LINK_TYPES)[number];

export const PRIORITIES = [1, 2, 3, 4] as const;
