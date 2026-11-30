import { requireAdmin } from "@/modules/auth/infrastructure/dal";
import { listUsers } from "@/modules/users/infrastructure/user-repository";
import { toggleUserActiveAction } from "./actions";
import { CreateUserForm } from "./create-user-form";

export default async function UsersPage() {
  const admin = await requireAdmin();
  const users = await listUsers();

  return (
    <section className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Team</h1>
      <CreateUserForm />
      <ul className="card divide-y divide-border">
        {users.map((user) => (
          <li key={user.id} className="flex items-center justify-between gap-3 p-4">
            <div className="min-w-0">
              <p className={`truncate font-medium ${user.active ? "" : "text-muted line-through"}`}>{user.name}</p>
              <p className="truncate text-sm text-muted">
                {user.email} · {user.role === "ADMIN" ? "Admin" : "Member"}
              </p>
            </div>
            {user.id !== admin.id && (
              <form action={toggleUserActiveAction}>
                <input type="hidden" name="id" value={user.id} />
                <input type="hidden" name="active" value={String(user.active)} />
                <button type="submit" className="btn-ghost">
                  {user.active ? "Deactivate" : "Activate"}
                </button>
              </form>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
