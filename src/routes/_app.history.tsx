import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ChevronDown, ChevronUp, Loader2, FileText } from "lucide-react";

import { essayApi, type EssayEvaluation } from "@/lib/api";
import { EssayResult } from "@/components/EssayResult";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_app/history")({
  component: HistoryPage,
});

const PAGE_SIZE = 10;

function normalize(d: unknown): EssayEvaluation[] {
  if (Array.isArray(d)) return d as EssayEvaluation[];
  if (d && typeof d === "object") {
    const o = d as {
      essays?: EssayEvaluation[];
      items?: EssayEvaluation[];
      results?: EssayEvaluation[];
      data?: EssayEvaluation[] | { essays?: EssayEvaluation[] };
    };
    if (o.essays) return o.essays;
    if (o.items) return o.items;
    if (o.results) return o.results;
    if (Array.isArray(o.data)) return o.data;
    if (o.data && typeof o.data === "object" && "essays" in o.data && Array.isArray((o.data as { essays?: EssayEvaluation[] }).essays)) {
      return (o.data as { essays: EssayEvaluation[] }).essays;
    }
  }
  return [];
}

function getScore(e: EssayEvaluation): number | null {
  if (typeof e.overall_score === "number") return e.overall_score;
  if (typeof e.score === "number") return e.score;
  return null;
}

function HistoryPage() {
  const [page, setPage] = useState(0);
  const [expanded, setExpanded] = useState<string | number | null>(null);

  const { data, isLoading, error } = useQuery({
    queryKey: ["history", page],
    queryFn: () => essayApi.history(PAGE_SIZE, page * PAGE_SIZE),
  });

  const items = normalize(data);
  const hasMore = items.length === PAGE_SIZE;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Essay history</h1>
        <p className="mt-1 text-sm text-muted-foreground">All your past submissions and evaluations.</p>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      ) : error ? (
        <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-6 text-sm text-destructive">
          Could not load history: {(error as Error).message}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card p-12 text-center">
          <FileText className="mx-auto h-10 w-10 text-muted-foreground" />
          <p className="mt-4 text-sm text-muted-foreground">No essays yet.</p>
        </div>
      ) : (
        <>
          <div className="rounded-2xl border border-border bg-card shadow-[var(--shadow-card)]">
            <ul className="divide-y divide-border">
              {items.map((e, i) => {
                const id = e.id ?? i;
                const score = getScore(e);
                const isOpen = expanded === id;
                return (
                  <li key={id}>
                    <button
                      type="button"
                      onClick={() => setExpanded(isOpen ? null : id)}
                      className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left transition-colors hover:bg-accent/30"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium">{e.title ?? `Essay #${e.id ?? i + 1}`}</p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {e.created_at ? new Date(e.created_at).toLocaleString() : "—"}
                        </p>
                      </div>
                      {score !== null && (
                        <div className="flex items-center gap-3">
                          <div className="text-right">
                            <div className={cn("text-xl font-bold", score >= 22 ? "text-success" : score >= 15 ? "text-warning" : "text-destructive")}>
                              {Math.round(score)}
                              <span className="ml-1 text-xs font-normal text-muted-foreground">/ 30</span>
                            </div>
                          </div>
                        </div>
                      )}
                      {isOpen ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
                    </button>
                    {isOpen && (
                      <div className="border-t border-border bg-background/50 p-6">
                        <EssayResult data={e} />
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">Page {page + 1}</p>
            <div className="flex gap-2">
              <Button variant="outline" disabled={page === 0} onClick={() => setPage((p) => Math.max(0, p - 1))}>
                Previous
              </Button>
              <Button variant="outline" disabled={!hasMore} onClick={() => setPage((p) => p + 1)}>
                Next
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}