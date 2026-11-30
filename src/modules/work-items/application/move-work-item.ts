import { z } from "zod";
import { BOARD_ORDER_STEP } from "../domain/board";
import type { FieldChange } from "../domain/history";
import { WORK_ITEM_STATES, type WorkItemState } from "../domain/work-item";

export type MoveDeps = {
  findItems(ids: number[]): Promise<{ id: number; projectId: string; state: WorkItemState }[]>;
  /** Updates state (with its audit entry) and the column order atomically. */
  applyMove(move: {
    id: number;
    toState: WorkItemState;
    stateChange: FieldChange | null;
    order: { id: number; boardOrder: number }[];
    actorId: string;
  }): Promise<void>;
};

const moveSchema = z
  .object({
    id: z.number().int().positive(),
    toState: z.enum(WORK_ITEM_STATES),
    /** Every card of the target column, in its new order (including the moved one) */
    orderedIds: z.array(z.number().int().positive()).min(1).max(500),
  })
  .refine((m) => m.orderedIds.includes(m.id), "The moved card must be in the new order")
  .refine((m) => new Set(m.orderedIds).size === m.orderedIds.length, "Duplicated ids");

export async function moveWorkItem(
  input: unknown,
  actorId: string,
  deps: MoveDeps,
): Promise<{ ok: true } | { ok: false; error: "INVALID_MOVE" }> {
  const parsed = moveSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "INVALID_MOVE" };
  const { id, toState, orderedIds } = parsed.data;

  const items = await deps.findItems(orderedIds);
  const moved = items.find((i) => i.id === id);
  // All cards must exist and belong to the moved card's project: no cross-board tampering.
  if (!moved || items.length !== orderedIds.length || items.some((i) => i.projectId !== moved.projectId)) {
    return { ok: false, error: "INVALID_MOVE" };
  }

  await deps.applyMove({
    id,
    toState,
    stateChange: moved.state === toState ? null : { field: "state", oldValue: moved.state, newValue: toState },
    order: orderedIds.map((cardId, index) => ({ id: cardId, boardOrder: index * BOARD_ORDER_STEP })),
    actorId,
  });
  return { ok: true };
}
