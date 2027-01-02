import { useCallback, useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  BookOpen,
  FolderGit2,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  MessagesSquare,
  Moon,
  Network,
  Settings,
  Sun,
  Swords,
} from "lucide-react";
import { api, ApiError, type Me } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert } from "@/components/ui/alert";

export const Route = createFileRoute("/")({ component: Shell });

// Sidebar: few grouped items, no module-letter tags. Items unlock on their
// plan day; until then they are honestly disabled, not dead links.
const NAV = [
  {
    group: "Learn",
    items: [
      { label: "Dashboard", icon: LayoutDashboard, active: true },
      { label: "Repositories", icon: FolderGit2, active: false },
      { label: "Ask the code", icon: MessagesSquare, active: false },
    ],
  },
  {
    group: "Practice",
    items: [
      { label: "Visualizer", icon: Network, active: false },
      { label: "Interviewer", icon: Swords, active: false },
      { label: "Learning", icon: GraduationCap, active: false },
    ],
  },
  {
    group: "Account",
    items: [{ label: "Settings", icon: Settings, active: false }],
  },
];

function Shell() {
  const navigate = useNavigate();
  const [me, setMe] = useState<Me | null>(null);
  const [error, setError] = useState("");
  const [light, setLight] = useState(false);

  const load = useCallback(async () => {
    setError("");
    try {
      setMe(await api.me());
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) navigate({ to: "/login" });
      else setError(err instanceof Error ? err.message : "Could not load your account.");
    }
  }, [navigate]);

  useEffect(() => {
    load();
  }, [load]);

  function toggleTheme() {
    const next = !light;
    setLight(next);
    document.documentElement.dataset.theme = next ? "light" : "";
  }

  async function logout() {
    await api.logout().catch(() => undefined);
    navigate({ to: "/login" });
  }

  const initial = (me?.user.display_name || me?.user.email || "?").charAt(0).toUpperCase();

  return (
    <div className="flex min-h-dvh">
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-line bg-surface px-3 py-4 md:flex">
        <div className="mb-6 flex items-center gap-2.5 px-2">
          <div
            aria-hidden="true"
            className="grid size-9 place-items-center rounded-[9px] bg-primary text-[13px] font-extrabold text-primary-foreground"
          >
            CM
          </div>
          <span className="text-[15px] font-bold tracking-tight">CodeMentor AI</span>
        </div>
        <nav aria-label="Primary" className="grid gap-5">
          {NAV.map((section) => (
            <div key={section.group}>
              <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-faint">
                {section.group}
              </p>
              <ul className="grid gap-0.5">
                {section.items.map((item) => (
                  <li key={item.label}>
                    {item.active ? (
                      <a
                        href="/"
                        aria-current="page"
                        data-active="true"
                        className="nav-link flex h-9 items-center gap-2.5 rounded-lg bg-raised px-3 text-sm font-semibold text-foreground"
                      >
                        <item.icon className="size-4 text-primary" aria-hidden="true" />
                        {item.label}
                      </a>
                    ) : (
                      <span
                        aria-disabled="true"
                        title="Opens in a later build slice"
                        className="flex h-9 cursor-not-allowed items-center gap-2.5 rounded-lg px-3 text-sm text-faint"
                      >
                        <item.icon className="size-4" aria-hidden="true" />
                        {item.label}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
        <div className="mt-auto border-t border-line pt-3">
          {me ? (
            <div className="flex items-center gap-2.5 px-2">
              <div
                aria-hidden="true"
                className="grid size-8 shrink-0 place-items-center rounded-full bg-primary-soft text-[13px] font-bold text-primary"
              >
                {initial}
              </div>
              <div className="min-w-0">
                <p className="truncate text-[13px] font-semibold leading-tight">
                  {me.user.display_name || me.user.email}
                </p>
                <p className="truncate text-xs text-muted-foreground">{me.user.email}</p>
              </div>
            </div>
          ) : (
            <Skeleton className="h-8 w-full" />
          )}
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex h-14 items-center gap-3 border-b border-line bg-background/90 px-4 backdrop-blur sm:px-6">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm">
            <span className="text-muted-foreground">CodeMentor</span>
            <span aria-hidden="true" className="text-faint">/</span>
            <span aria-current="page" className="font-semibold">Dashboard</span>
          </nav>
          <div className="ml-auto flex items-center gap-2">
            {me && <Badge tone="amber">{me.user.plan} plan</Badge>}
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              aria-label={light ? "Switch to dark theme" : "Switch to light theme"}
            >
              {light ? <Moon /> : <Sun />}
            </Button>
            <Button variant="outline" size="sm" onClick={logout}>
              <LogOut aria-hidden="true" /> Sign out
            </Button>
          </div>
        </header>

        <main className="slide-in mx-auto w-full max-w-3xl px-4 py-8 pb-24 sm:px-6 md:pb-8">
          {error ? (
            <div className="grid gap-4">
              <Alert>{error}</Alert>
              <div>
                <Button variant="outline" onClick={load}>Try again</Button>
              </div>
            </div>
          ) : !me ? (
            <div aria-label="Loading your account" className="grid gap-4">
              <Skeleton className="h-8 w-64" />
              <Skeleton className="h-4 w-96 max-w-full" />
              <Skeleton className="h-36 w-full" />
              <Skeleton className="h-28 w-full" />
            </div>
          ) : (
            <>
              <h1 className="text-2xl font-bold tracking-tight">
                {me.user.display_name ? `Welcome, ${me.user.display_name.split(" ")[0]}` : "Welcome"}
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Your account works on web and mobile. Repositories and cited chat open as their
                build slices land.
              </p>

              <Card className="mt-6 grid place-items-center px-6 py-10 text-center">
                <div className="mb-3 grid size-11 place-items-center rounded-full bg-primary-soft text-primary">
                  <BookOpen className="size-5" aria-hidden="true" />
                </div>
                <h2 className="text-base font-bold">No repositories yet</h2>
                <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                  Paste a public GitHub repository and CodeMentor will index it at a pinned commit,
                  then answer with file and line citations.
                </p>
                <Button className="mt-4" disabled title="Opens in the next build slice">
                  <FolderGit2 aria-hidden="true" /> Add repository
                </Button>
              </Card>

              <section aria-labelledby="allowance-heading" className="mt-6">
                <h2 id="allowance-heading" className="mb-3 text-sm font-bold">
                  Allowance
                </h2>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {[
                    ["Questions used", me.allowance.questions_used],
                    ["Diagrams used", me.allowance.diagrams_used],
                    ["Sandbox runs", me.allowance.sandbox_runs_used],
                    ["Credits", me.allowance.credit_balance + me.allowance.rolled_credit_balance],
                  ].map(([label, value]) => (
                    <Card key={label} className="px-4 py-3.5">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-faint">
                        {label}
                      </p>
                      <p className="mt-1 font-mono text-xl font-semibold">{value}</p>
                    </Card>
                  ))}
                </div>
                <p className="mt-2 text-xs text-faint">
                  Free plan caps apply server-side before any model call.
                </p>
              </section>
            </>
          )}
        </main>
      </div>

      <nav
        aria-label="Primary"
        className="fixed inset-x-0 bottom-0 z-10 flex justify-around border-t border-line bg-surface px-2 py-2 md:hidden"
      >
        {NAV.flatMap((s) => s.items)
          .slice(0, 4)
          .map((item) => (
            <span
              key={item.label}
              aria-current={item.active ? "page" : undefined}
              aria-disabled={!item.active || undefined}
              className={
                item.active
                  ? "flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-lg px-3 text-[11px] font-semibold text-primary"
                  : "flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-lg px-3 text-[11px] text-faint"
              }
            >
              <item.icon className="size-5" aria-hidden="true" />
              {item.label.split(" ")[0]}
            </span>
          ))}
      </nav>
    </div>
  );
}
