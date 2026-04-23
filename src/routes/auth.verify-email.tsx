import { createFileRoute, redirect } from "@tanstack/react-router";

function pickToken(search: Record<string, unknown>): string {
  for (const k of ["token", "verification_token", "verify_token", "code", "t"]) {
    const v = search[k];
    if (typeof v === "string" && v.length > 0) return v;
  }
  return "";
}

export const Route = createFileRoute("/auth/verify-email")({
  validateSearch: (search: Record<string, unknown>) => search,
  beforeLoad: ({ search }) => {
    throw redirect({ to: "/verify-email", search: { token: pickToken(search) } });
  },
});
