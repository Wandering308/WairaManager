import type { Metadata } from "next";
import { requireUser } from "@/modules/auth/infrastructure/dal";
import { ChangePasswordForm } from "./change-password-form";

export const metadata: Metadata = { title: "Account · WairaManager" };

export default async function AccountPage() {
  const user = await requireUser();
  return (
    <section className="mx-auto flex w-full max-w-md flex-col gap-4">
      <h1 className="text-2xl font-semibold">Account</h1>
      <dl className="card grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 p-4 text-sm">
        <dt className="text-muted">Name</dt>
        <dd>{user.name}</dd>
        <dt className="text-muted">Email</dt>
        <dd className="break-all">{user.email}</dd>
        <dt className="text-muted">Role</dt>
        <dd>{user.role === "ADMIN" ? "Admin" : "Member"}</dd>
      </dl>
      <ChangePasswordForm />
    </section>
  );
}
