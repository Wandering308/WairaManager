import type { ReactNode } from "react";

export function Field({ label, className = "", children }: { label: string; className?: string; children: ReactNode }) {
  return (
    <label className={`flex flex-col gap-1 text-sm ${className}`}>
      <span className="text-muted">{label}</span>
      {children}
    </label>
  );
}

export type SelectOption = { value: string | number; label: string };

export function Select({
  name,
  options,
  empty,
  defaultValue = "",
}: {
  name: string;
  options: SelectOption[];
  /** Label of an extra "none" option with an empty value */
  empty?: string;
  defaultValue?: string | number;
}) {
  return (
    <select name={name} defaultValue={defaultValue} className="input">
      {empty !== undefined && <option value="">{empty}</option>}
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

export function FormMessage({ error, success }: { error?: string; success?: string }) {
  if (error) {
    return (
      <p role="alert" className="text-sm text-red-500">
        {error}
      </p>
    );
  }
  return success ? <p className="text-sm text-green-600">{success}</p> : null;
}
