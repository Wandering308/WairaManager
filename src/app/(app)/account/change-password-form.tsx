"use client";

import { useActionState, useEffect, useRef } from "react";
import { changePasswordAction } from "./actions";
import { Field, FormMessage } from "@/components/ui/form";

export function ChangePasswordForm() {
  const [state, action, pending] = useActionState(changePasswordAction, undefined);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.success) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={action} className="card flex flex-col gap-3 p-4">
      <h2 className="font-semibold">Change password</h2>
      <Field label="Current password">
        <input name="currentPassword" type="password" autoComplete="current-password" required className="input" />
      </Field>
      <Field label="New password (8+ characters)">
        <input name="newPassword" type="password" autoComplete="new-password" required minLength={8} maxLength={128} className="input" />
      </Field>
      <Field label="Repeat the new password">
        <input name="confirmPassword" type="password" autoComplete="new-password" required minLength={8} maxLength={128} className="input" />
      </Field>
      <FormMessage
        error={state?.error}
        success={state?.success ? "Password changed. Your other devices have been signed out." : undefined}
      />
      <button type="submit" disabled={pending} className="btn-primary">
        {pending ? "Saving…" : "Change password"}
      </button>
    </form>
  );
}
