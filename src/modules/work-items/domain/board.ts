import type { WorkItemState } from "./work-item";

export type BoardColumns<T extends { id: number }> = Record<WorkItemState, T[]>;

/** Gap between consecutive cards; the whole column is renumbered on every move. */
export const BOARD_ORDER_STEP = 1000;

/** Pure, immutable move used by the board for optimistic updates. */
export function moveCard<T extends { id: number }>(
  columns: BoardColumns<T>,
  cardId: number,
  toState: WorkItemState,
  toIndex: number,
): BoardColumns<T> {
  const fromState = (Object.keys(columns) as WorkItemState[]).find((s) => columns[s].some((c) => c.id === cardId));
  if (!fromState) return columns;

  const card = columns[fromState].find((c) => c.id === cardId)!;
  const next = { ...columns, [fromState]: columns[fromState].filter((c) => c.id !== cardId) };
  const target = [...next[toState]];
  target.splice(Math.min(Math.max(toIndex, 0), target.length), 0, card);
  return { ...next, [toState]: target };
}
