import type { Metadata } from "next";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in · WairaManager" };

export default function LoginPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center p-4">
      <div className="card w-full max-w-sm p-6">
        <h1 className="mb-1 text-xl font-semibold">WairaManager</h1>
        <p className="mb-6 text-sm text-muted">Traceability and bug tracking for the team.</p>
        <LoginForm />
      </div>
    </main>
  );
}
