import type { WorkItemType } from "./work-item";

const ALLOWED_PARENTS: Record<WorkItemType, readonly WorkItemType[]> = {
  EPIC: [],
  STORY: ["EPIC"],
  TASK: ["STORY"],
  BUG: ["STORY", "EPIC"],
};

/** Traceability rule: Epic > Story > Task, and Bugs hang from a Story or an Epic. */
export function canBeChildOf(child: WorkItemType, parent: WorkItemType): boolean {
  return ALLOWED_PARENTS[child].includes(parent);
}
