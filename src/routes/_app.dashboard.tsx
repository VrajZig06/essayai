import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { FileText, TrendingUp, BookOpen, Plus, Loader2 } from "lucide-react";

import { essayApi, type DashboardData, type EssayEvaluation } from "@/lib/api";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_app/dashboard")({
  component: DashboardPage,
});

function StatCard({
  icon: Icon,
  label,
  value,
  hint,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string | number;
  hint?: string;
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-5 shadow-[var(--shadow-card)]">
      <div className="flex items-center justify-between">
        <div className="text-sm text-muted-foreground">{label}</div>
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/15 text-primary">
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <div className="mt-3 text-3xl font-bold tracking-tight">{value}</div>
      {hint && <div className="mt-1 text-xs text-muted-foreground">{hint}</div>}
    </div>
  );
}

function getStats(d: DashboardData | undefined) {
  if (!d) return undefined;
  const stats = (d as { stats?: Record<string, unknown> }).stats;
  return (stats ?? (d as unknown as Record<string, unknown>)) as Record<string, unknown>;
}

function getRecent(d: DashboardData | undefined): EssayEvaluation[] {
  if (!d) return [];
  const stats = getStats(d);
  if (stats && Array.isArray(stats.recent_essays)) return stats.recent_essays as EssayEvaluation[];
  if (Array.isArray(d.recent_essays)) return d.recent_essays;
  if (Array.isArray((d as { essays?: unknown }).essays)) return (d as { essays: EssayEvaluation[] }).essays;
  return [];
}

function getScore(e: EssayEvaluation): number | null {
  if (typeof e.overall_score === "number") return e.overall_score;
  if (typeof e.score === "number") return e.score;
  return null;
}

function DashboardPage() {
  const { data, isLoading, error } = useQuery({
    queryKey: ["dashboard"],
    queryFn: () => essayApi.dashboard(),
  });

  const stats = getStats(data);
  const total = (stats?.total_essays as number | undefined) ?? data?.total_essays ?? getRecent(data).length;
  const avg = (stats?.average_score as number | undefined) ?? data?.average_score;
  const recent = getRecent(data);

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
          <p className="mt-1 text-sm text-muted-foreground">Overview of your essay submissions and progress.</p>
        </div>
        <Link to="/submit">
          <Button className="gap-2">
            <Plus className="h-4 w-4" />
            Submit new essay
          </Button>
        </Link>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      ) : error ? (
        <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-6 text-sm text-destructive">
          Could not load dashboard: {(error as Error).message}
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard icon={FileText} label="Total essays" value={total ?? 0} />
            <StatCard
              icon={TrendingUp}
              label="Average score"
              value={typeof avg === "number" ? `${avg.toFixed(1)} / 30` : "—"}
              hint="Across all submissions"
            />
            <StatCard icon={BookOpen} label="Recent activity" value={recent.length} hint="Last submissions" />
          </div>

          <div className="rounded-2xl border border-border bg-card shadow-[var(--shadow-card)]">
            <div className="flex items-center justify-between border-b border-border px-6 py-4">
              <h2 className="text-lg font-semibold">Recent essays</h2>
              <Link to="/history" className="text-sm text-primary hover:underline">
                View all
              </Link>
            </div>
            {recent.length === 0 ? (
              <div className="px-6 py-12 text-center">
                <p className="text-sm text-muted-foreground">No essays yet. Submit your first one to get started.</p>
                <Link to="/submit" className="mt-4 inline-block">
                  <Button variant="outline" size="sm" className="gap-2">
                    <Plus className="h-4 w-4" />
                    Submit essay
                  </Button>
                </Link>
              </div>
            ) : (
              <ul className="divide-y divide-border">
                {recent.slice(0, 5).map((e, i) => {
                  const score = getScore(e);
                  return (
                    <li key={(e.id as string) ?? i} className="flex items-center justify-between px-6 py-4">
                      <div className="min-w-0">
                        <p className="truncate font-medium">{e.title ?? `Essay #${e.id ?? i + 1}`}</p>
                        {e.created_at && (
                          <p className="text-xs text-muted-foreground">{new Date(e.created_at).toLocaleString()}</p>
                        )}
                      </div>
                      {score !== null && (
                        <div className="text-right">
                          <div className="text-lg font-bold text-primary">{Math.round(score)}<span className="ml-1 text-xs font-normal text-muted-foreground">/ 30</span></div>
                          <div className="text-xs text-muted-foreground">score</div>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </>
      )}
    </div>
  );
}