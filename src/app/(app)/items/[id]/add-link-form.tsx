"use client";

import { useActionState, useEffect, useRef } from "react";
import { addLinkAction } from "../actions";
import { FormMessage, Select } from "@/components/ui/form";
import { linkTypeOptions } from "@/components/work-items/labels";

export function AddLinkForm({ sourceId }: { sourceId: number }) {
  const [state, action, pending] = useActionState(addLinkAction.bind(null, sourceId), undefined);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.saved) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={action} className="flex flex-col gap-2">
      <div className="flex gap-2">
        <Select name="type" defaultValue="RELATED" options={linkTypeOptions} />
        <input name="targetId" placeholder="#123" required inputMode="numeric" className="input w-24 min-w-0 flex-1" />
        <button type="submit" disabled={pending} className="btn-primary">
          Link
        </button>
      </div>
      <FormMessage error={state?.error} />
    </form>
  );
}
