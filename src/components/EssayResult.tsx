import { CheckCircle2 } from "lucide-react";
import type { EssayEvaluation } from "@/lib/api";
import { cn } from "@/lib/utils";

function getScore(e: EssayEvaluation): number | null {
  const candidates = [e.overall_score, e.score, (e.evaluation as { overall_score?: number })?.overall_score];
  for (const c of candidates) if (typeof c === "number") return c;
  return null;
}

function scoreColor(score: number, max = 100) {
  const pct = (score / max) * 100;
  if (pct >= 75) return "text-success";
  if (pct >= 50) return "text-warning";
  return "text-destructive";
}

function scoreBg(score: number, max = 100) {
  const pct = (score / max) * 100;
  if (pct >= 75) return "bg-success/10 border-success/30";
  if (pct >= 50) return "bg-warning/10 border-warning/30";
  return "bg-destructive/10 border-destructive/30";
}

function CircularScore({ value, max = 100 }: { value: number; max?: number }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  const r = 52;
  const c = 2 * Math.PI * r;
  const offset = c - (pct / 100) * c;
  return (
    <div className="relative flex h-32 w-32 items-center justify-center">
      <svg className="absolute inset-0 -rotate-90" viewBox="0 0 120 120">
        <circle cx="60" cy="60" r={r} className="fill-none stroke-muted" strokeWidth="10" />
        <circle
          cx="60"
          cy="60"
          r={r}
          className={cn("fill-none transition-all", scoreColor(value, max))}
          stroke="currentColor"
          strokeWidth="10"
          strokeDasharray={c}
          strokeDashoffset={offset}
          strokeLinecap="round"
        />
      </svg>
      <div className="text-center">
        <div className={cn("text-3xl font-bold", scoreColor(value, max))}>{Math.round(value)}</div>
        <div className="text-xs text-muted-foreground">/ {max}</div>
      </div>
    </div>
  );
}

type CategoryRow = { name: string; score: number; max: number; feedback?: string };

const FLAT_CATEGORIES: Array<{ key: string; feedbackKey: string; label: string }> = [
  { key: "clarity_of_thoughts_score", feedbackKey: "clarity_of_thoughts_feedback", label: "Clarity of Thoughts" },
  { key: "language_quality_score", feedbackKey: "language_quality_feedback", label: "Language Quality" },
  { key: "depth_analysis_score", feedbackKey: "depth_analysis_feedback", label: "Depth of Analysis" },
];

function extractCategoryScores(e: EssayEvaluation): CategoryRow[] {
  const rec = e as unknown as Record<string, unknown>;
  const flat: CategoryRow[] = [];
  for (const c of FLAT_CATEGORIES) {
    const v = rec[c.key];
    if (typeof v === "number") {
      flat.push({
        name: c.label,
        score: v,
        max: v <= 10 ? 10 : 100,
        feedback: typeof rec[c.feedbackKey] === "string" ? (rec[c.feedbackKey] as string) : undefined,
      });
    }
  }
  if (flat.length) return flat;

  const out: CategoryRow[] = [];
  const sources: Array<Record<string, unknown> | undefined> = [
    e.scores,
    e.categories as Record<string, unknown> | undefined,
    e.evaluation as Record<string, unknown> | undefined,
  ];
  for (const src of sources) {
    if (!src) continue;
    for (const [k, v] of Object.entries(src)) {
      if (k === "overall_score" || k === "feedback" || k === "score") continue;
      if (typeof v === "number") {
        out.push({ name: humanize(k), score: v, max: v <= 10 ? 10 : 100 });
      } else if (v && typeof v === "object" && "score" in (v as Record<string, unknown>)) {
        const sc = (v as { score: number }).score;
        if (typeof sc === "number") out.push({ name: humanize(k), score: sc, max: sc <= 10 ? 10 : 100 });
      }
    }
    if (out.length) break;
  }
  return out;
}

function humanize(s: string) {
  return s.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function extractFeedback(e: EssayEvaluation): string | null {
  const rec = e as unknown as Record<string, unknown>;
  if (typeof rec.overall_feedback === "string") return rec.overall_feedback as string;
  if (typeof e.feedback === "string") return e.feedback;
  const ev = e.evaluation as { feedback?: string } | undefined;
  if (ev && typeof ev.feedback === "string") return ev.feedback;
  return null;
}

export function EssayResult({ data }: { data: EssayEvaluation }) {
  const score = getScore(data);
  const categories = extractCategoryScores(data);
  // Overall score is sum of 3 category scores (each /10) → /30
  const max = score !== null ? (score <= 10 ? 10 : score <= 30 ? 30 : 100) : 100;
  const feedback = extractFeedback(data);
  const wordCount =
    data.word_count ?? (typeof data.essay_text === "string" ? data.essay_text.trim().split(/\s+/).length : undefined);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-card)]">
        <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-sm text-success">
              <CheckCircle2 className="h-4 w-4" />
              Evaluation complete
            </div>
            <h2 className="mt-2 text-2xl font-bold">{data.title ?? "Your essay"}</h2>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
              {wordCount !== undefined && <span>{wordCount} words</span>}
              {data.created_at && <span>{new Date(data.created_at).toLocaleString()}</span>}
            </div>
          </div>
          {score !== null && <CircularScore value={score} max={max} />}
        </div>
      </div>

      {categories.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((c) => (
            <div key={c.name} className={cn("rounded-xl border p-5", scoreBg(c.score, c.max))}>
              <div className="text-sm text-muted-foreground">{c.name}</div>
              <div className={cn("mt-1 text-2xl font-bold", scoreColor(c.score, c.max))}>
                {c.score}
                <span className="ml-1 text-sm font-normal text-muted-foreground">/ {c.max}</span>
              </div>
              {c.feedback && (
                <p className="mt-3 whitespace-pre-wrap text-xs leading-relaxed text-muted-foreground/90">
                  {c.feedback}
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      {feedback && (
        <div className="rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-card)]">
          <h3 className="text-lg font-semibold">Detailed feedback</h3>
          <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">{feedback}</p>
        </div>
      )}

      {!feedback && categories.length === 0 && score === null && (
        <div className="rounded-2xl border border-border bg-card p-6">
          <h3 className="text-lg font-semibold">Raw response</h3>
          <pre className="mt-3 max-h-96 overflow-auto rounded-md bg-muted p-4 text-xs">
            {JSON.stringify(data, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
}