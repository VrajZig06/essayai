import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Loader2, Send, RotateCcw } from "lucide-react";

import { essayApi, ApiError, type EssayEvaluation } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { EssayResult } from "@/components/EssayResult";

export const Route = createFileRoute("/_app/submit")({
  component: SubmitPage,
});

function SubmitPage() {
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [result, setResult] = useState<EssayEvaluation | null>(null);
  const qc = useQueryClient();

  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;
  const charCount = text.length;

  const mutation = useMutation({
    mutationFn: () => essayApi.submit(text, title || undefined),
    onSuccess: (data) => {
      setResult({
        ...data,
        title: data.title ?? title,
        essay_text: data.essay_text ?? text,
        word_count: data.word_count ?? wordCount,
      });
      toast.success("Essay evaluated!");
      qc.invalidateQueries({ queryKey: ["dashboard"] });
      qc.invalidateQueries({ queryKey: ["history"] });
    },
    onError: (e) => {
      toast.error(e instanceof ApiError ? e.message : "Submission failed");
    },
  });

  const errorMessage =
    mutation.error instanceof ApiError ? mutation.error.message : mutation.isError ? "Submission failed" : null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    mutation.reset();
    console.log("[submit] handleSubmit fired", { textLength: text.length, wordCount });
    if (text.trim().length < 50) {
      toast.error("Essay must be at least 50 characters");
      return;
    }
    console.log("[submit] calling mutation.mutate()");
    mutation.mutate();
  };

  const reset = () => {
    setResult(null);
    setTitle("");
    setText("");
  };

  if (result) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold tracking-tight">Evaluation</h1>
          <Button variant="outline" onClick={reset} className="gap-2">
            <RotateCcw className="h-4 w-4" />
            New essay
          </Button>
        </div>
        <EssayResult data={result} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Submit an essay</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Paste your essay below and get instant AI evaluation with detailed feedback.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="title">Title (optional)</Label>
          <Input
            id="title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. The Impact of AI on Modern Education"
            maxLength={200}
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="essay">Essay</Label>
            <div className="text-xs text-muted-foreground">
              <span className="font-medium text-foreground">{wordCount}</span> words ·{" "}
              <span className="font-medium text-foreground">{charCount}</span> chars
            </div>
          </div>
          <textarea
            id="essay"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Start writing or paste your essay here…"
            className="min-h-[400px] w-full rounded-lg border border-input bg-card px-4 py-3 text-sm leading-relaxed shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            required
          />
        </div>

        <div className="flex justify-end">
          <Button type="submit" size="lg" disabled={mutation.isPending} className="gap-2">
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            {mutation.isPending ? "Evaluating…" : "Evaluate essay"}
          </Button>
        </div>

        {errorMessage && (
          <div className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {errorMessage}
          </div>
        )}
      </form>
    </div>
  );
}