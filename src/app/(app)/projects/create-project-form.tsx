"use client";

import { useActionState } from "react";
import { createProjectAction } from "./actions";

export function CreateProjectForm() {
  const [state, action, pending] = useActionState(createProjectAction, undefined);

  return (
    <details className="card p-4">
      <summary className="cursor-pointer font-medium">New project</summary>
      <form action={action} className="mt-4 grid gap-3 sm:grid-cols-[8rem_1fr]">
        <input
          name="key"
          placeholder="Key (RES)"
          required
          maxLength={6}
          className="input font-mono uppercase"
          autoCapitalize="characters"
        />
        <input name="name" placeholder="Name" required className="input" />
        <textarea name="description" placeholder="Description (optional)" rows={2} className="input sm:col-span-2" />
        {state?.error && (
          <p role="alert" className="text-sm text-red-500 sm:col-span-2">
            {state.error}
          </p>
        )}
        <button type="submit" disabled={pending} className="btn-primary sm:col-span-2">
          {pending ? "Creating…" : "Create project"}
        </button>
      </form>
    </details>
  );
}
