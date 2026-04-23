import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Loader2, CheckCircle2, XCircle } from "lucide-react";

import { AuthShell } from "@/components/AuthShell";
import { authApi, ApiError } from "@/lib/api";

export const Route = createFileRoute("/verify-email")({
  validateSearch: (search: Record<string, unknown>) => {
    const pick = (...keys: string[]) => {
      for (const k of keys) {
        const v = search[k];
        if (typeof v === "string" && v.length > 0) return v;
      }
      return "";
    };
    return {
      token: pick("token", "verification_token", "verify_token", "code", "t"),
    };
  },
  component: VerifyPage,
});

function VerifyPage() {
  const { token } = Route.useSearch();
  const navigate = useNavigate();
  const [status, setStatus] = useState<"pending" | "ok" | "error">("pending");
  const [error, setError] = useState<string>("");

  useEffect(() => {
    if (!token) {
      setStatus("error");
      setError("No verification token provided");
      return;
    }
    authApi
      .verifyEmail(token)
      .then(() => {
        setStatus("ok");
        setTimeout(() => navigate({ to: "/login" }), 1500);
      })
      .catch((e) => {
        setStatus("error");
        setError(e instanceof ApiError ? e.message : "Verification failed");
      });
  }, [token, navigate]);

  return (
    <AuthShell title="Verifying your email">
      <div className="flex flex-col items-center text-center">
        {status === "pending" && (
          <>
            <Loader2 className="h-10 w-10 animate-spin text-primary" />
            <p className="mt-4 text-sm text-muted-foreground">Hang tight, verifying your email…</p>
          </>
        )}
        {status === "ok" && (
          <>
            <CheckCircle2 className="h-10 w-10 text-success" />
            <p className="mt-4 text-sm text-muted-foreground">Email verified! Redirecting to login…</p>
          </>
        )}
        {status === "error" && (
          <>
            <XCircle className="h-10 w-10 text-destructive" />
            <p className="mt-4 text-sm text-muted-foreground">{error}</p>
            <Link to="/login" className="mt-4 text-sm text-primary hover:underline">
              Back to login
            </Link>
          </>
        )}
      </div>
    </AuthShell>
  );
}