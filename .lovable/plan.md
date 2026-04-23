
# Essay AI Evaluation System

A dark-themed web app that wraps your existing essay evaluation API with full auth, dashboard, submission, and history.

## API integration
- Base URL via `VITE_API_BASE_URL` env var (you'll set it once your ngrok / hosted backend is ready)
- All requests through a typed `apiClient` helper that auto-attaches the JWT from localStorage
- 401 responses → auto-logout + redirect to login
- Toast notifications for success/error states

## Routes & pages

**Public (auth)**
- `/login` — email + password, "Forgot password?" link, link to register
- `/register` — first name, last name, email, password, type (defaults to "e"); on success → redirect to `/login` with a success toast
- `/forgot-password` — email field → calls forgot-password endpoint → "Check your email" confirmation
- `/reset-password?token=...` — new password + confirm password → calls reset-password → redirect to `/login`
- `/verify-email?token=...` — auto-fires verify-email on mount → redirect to `/login`

**Protected (requires JWT)**
- `/dashboard` — stats cards (total essays, average score, recent activity) + recent essays list, "Submit New Essay" CTA
- `/submit` — title input + large essay textarea with live word/character count, submit button, then shows full evaluation result inline
- `/history` — paginated list of past essays (limit/offset), click row to expand full evaluation
- `/settings` — change password form, logout

**Layout**
- Persistent dark sidebar nav (Dashboard, Submit Essay, History, Settings) on protected pages
- Top bar with user name + logout

## Essay result display
- Big circular overall score
- Category breakdown cards (grammar, structure, content, etc. — adapts to whatever fields the API returns)
- Written feedback section
- Submission metadata (title, date, word count)

## Design
- **Dark mode first** — deep slate background (`#0F172A`-ish), card surfaces one shade lighter, vibrant indigo/violet primary, emerald for positive scores, amber/red for low scores
- Inter font, generous spacing, subtle glass-effect cards
- Smooth route transitions, skeleton loaders during fetches

## Tech notes
- TanStack Router with `_authenticated` layout guard for protected routes
- JWT stored in localStorage, auth state in a lightweight context
- TanStack Query for caching dashboard/history data
- All forms validated with Zod + react-hook-form
