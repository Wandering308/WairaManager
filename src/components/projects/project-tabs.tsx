import Link from "next/link";
import { KanbanSquare, List } from "lucide-react";

export function ProjectTabs({ projectKey, active }: { projectKey: string; active: "list" | "board" }) {
  const tab = (href: string, isActive: boolean, icon: React.ReactNode, label: string) => (
    <Link
      href={href}
      aria-current={isActive ? "page" : undefined}
      className={`flex items-center gap-1.5 border-b-2 px-3 py-2 text-sm ${
        isActive ? "border-accent font-medium" : "border-transparent text-muted hover:text-foreground"
      }`}
    >
      {icon} {label}
    </Link>
  );
  return (
    <nav className="flex border-b border-border">
      {tab(`/projects/${projectKey}`, active === "list", <List size={16} />, "List")}
      {tab(`/projects/${projectKey}/board`, active === "board", <KanbanSquare size={16} />, "Board")}
    </nav>
  );
}
