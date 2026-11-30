import Link from "next/link";
import { Suspense } from "react";
import { LogOut } from "lucide-react";
import { logoutAction } from "@/app/login/actions";
import { getCurrentUser } from "@/modules/auth/infrastructure/dal";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-10 border-b border-border bg-surface/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
          <Link href="/" className="font-semibold">
            WairaManager
          </Link>
          {/* Reads the session, so it streams in behind its own boundary */}
          <Suspense fallback={null}>
            <UserMenu />
          </Suspense>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 p-4">
        <Suspense fallback={<p className="text-muted">Loading…</p>}>{children}</Suspense>
      </main>
    </div>
  );
}

async function UserMenu() {
  const user = await getCurrentUser();
  if (!user) return null;
  return (
    <nav className="flex items-center gap-1">
      {user.role === "ADMIN" && (
        <Link href="/admin/users" className="btn-ghost">
          Team
        </Link>
      )}
      <span className="hidden px-2 text-sm text-muted sm:inline">{user.name}</span>
      <form action={logoutAction}>
        <button type="submit" className="btn-ghost" aria-label="Sign out">
          <LogOut size={18} />
        </button>
      </form>
    </nav>
  );
}
