import { Bug, BookOpen, CheckSquare, Crown } from "lucide-react";
import {
  PRIORITIES,
  SEVERITIES,
  WORK_ITEM_STATES,
  type LinkType,
  type Severity,
  type WorkItemState,
  type WorkItemType,
} from "@/modules/work-items/domain/work-item";

export const TYPE_LABEL: Record<WorkItemType, string> = { EPIC: "Epic", STORY: "Story", TASK: "Task", BUG: "Bug" };
export const STATE_LABEL: Record<WorkItemState, string> = {
  NEW: "New",
  ACTIVE: "Active",
  RESOLVED: "Resolved",
  CLOSED: "Closed",
};
export const SEVERITY_LABEL: Record<Severity, string> = { CRITICAL: "Critical", HIGH: "High", MEDIUM: "Medium", LOW: "Low" };
export const PRIORITY_LABEL: Record<number, string> = { 1: "P1 · Urgent", 2: "P2 · High", 3: "P3 · Normal", 4: "P4 · Low" };
export const LINK_LABEL: Record<LinkType, { out: string; in: string }> = {
  RELATED: { out: "Related to", in: "Related to" },
  BLOCKS: { out: "Blocks", in: "Blocked by" },
  DUPLICATES: { out: "Duplicates", in: "Duplicated by" },
};

export const priorityOptions = PRIORITIES.map((p) => ({ value: p, label: PRIORITY_LABEL[p] }));
export const severityOptions = SEVERITIES.map((s) => ({ value: s, label: SEVERITY_LABEL[s] }));
export const stateOptions = WORK_ITEM_STATES.map((s) => ({ value: s, label: STATE_LABEL[s] }));
export const linkTypeOptions = (["RELATED", "BLOCKS", "DUPLICATES"] as const).map((t) => ({
  value: t,
  label: LINK_LABEL[t].out,
}));

const TYPE_STYLE: Record<WorkItemType, { icon: typeof Bug; color: string }> = {
  EPIC: { icon: Crown, color: "text-orange-500" },
  STORY: { icon: BookOpen, color: "text-sky-500" },
  TASK: { icon: CheckSquare, color: "text-emerald-500" },
  BUG: { icon: Bug, color: "text-red-500" },
};

const STATE_STYLE: Record<WorkItemState, string> = {
  NEW: "bg-slate-500/15 text-slate-600 dark:text-slate-300",
  ACTIVE: "bg-blue-500/15 text-blue-600 dark:text-blue-300",
  RESOLVED: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  CLOSED: "bg-zinc-500/15 text-zinc-500",
};

export function TypeIcon({ type, size = 16 }: { type: WorkItemType; size?: number }) {
  const { icon: Icon, color } = TYPE_STYLE[type];
  return <Icon size={size} className={`shrink-0 ${color}`} aria-label={TYPE_LABEL[type]} />;
}

export function StateBadge({ state }: { state: WorkItemState }) {
  return (
    <span className={`rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap ${STATE_STYLE[state]}`}>
      {STATE_LABEL[state]}
    </span>
  );
}

export function ItemRef({ id }: { id: number }) {
  return <span className="font-mono text-xs text-muted">#{id}</span>;
}
