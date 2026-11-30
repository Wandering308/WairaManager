"use client";

import { useActionState, useEffect, useRef } from "react";
import { createUserAction } from "./actions";

export function CreateUserForm() {
  const [state, action, pending] = useActionState(createUserAction, undefined);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.success) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={action} className="card grid gap-3 p-4 sm:grid-cols-2">
      <input name="name" placeholder="Name" required className="input" />
      <input name="email" type="email" placeholder="Email" required className="input" />
      <input name="password" type="password" placeholder="Initial password (8+)" required minLength={8} className="input" />
      <select name="role" defaultValue="MEMBER" className="input">
        <option value="MEMBER">Member</option>
        <option value="ADMIN">Admin</option>
      </select>
      {state?.error && (
        <p role="alert" className="text-sm text-red-500 sm:col-span-2">
          {state.error}
        </p>
      )}
      {state?.success && <p className="text-sm text-green-600 sm:col-span-2">User created.</p>}
      <button type="submit" disabled={pending} className="btn-primary sm:col-span-2">
        {pending ? "Creating…" : "Add team member"}
      </button>
    </form>
  );
}
