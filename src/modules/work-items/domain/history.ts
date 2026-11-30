export const TRACKED_FIELDS = [
  "title",
  "description",
  "state",
  "priority",
  "severity",
  "reproSteps",
  "environment",
  "parentId",
  "assigneeId",
] as const;

export type FieldChange = {
  field: string;
  oldValue: string | null;
  newValue: string | null;
};

type Snapshot = Partial<Record<string, unknown>>;

const toText = (value: unknown): string | null =>
  value === null || value === undefined ? null : String(value);

/** Builds the audit entries for every tracked field that changed. */
export function diffTrackedFields(before: Snapshot, after: Snapshot): FieldChange[] {
  return TRACKED_FIELDS.filter((field) => field in after)
    .map((field) => ({
      field,
      oldValue: toText(before[field]),
      newValue: toText(after[field]),
    }))
    .filter((change) => change.oldValue !== change.newValue);
}
