# Streak Hardening Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Prevent duplicate routine items, add streak observability so user-reported regressions ("my streak shows 0") can be diagnosed in seconds, and capture historical streak values for regression detection.

**Architecture:**
- Track A (#6): A partial unique index on `routine_items (user_id, lower(name), tab) WHERE deleted_at IS NULL`. Cheap, scoped, prevents the "two Sal-C Toners in the AM tab" footgun.
- Track B (#4): A nightly cron edge function snapshots every user's computed streak into `streak_snapshots`. An admin-only Next.js route renders day-by-day evaluation for any user looked up by email. Admin auth is by email allowlist via `ADMIN_EMAILS` env var (no role table needed).

**Tech Stack:** PostgreSQL (Supabase), Supabase Edge Functions (Deno), Next.js App Router, TypeScript, Vitest.

**Discovery during planning:** Original concern #2 ("AM/PM as a column instead of duplicates") is already implemented — `routine_items.tab` has values `am | pm | supp-am | supp-pm`. Niccum's "duplicates" are correctly-modeled distinct entries (e.g. Sal-C Toner AM + Sal-C Toner PM). #2 is therefore dropped from scope. #6 still adds value because nothing prevents a user from adding "Sal-C Toner" twice **within the same tab**.

---

## File Structure

```
supabase/migrations/
  20260425120000_routine_items_unique_active_name_tab.sql   # Track A
  20260425130000_streak_snapshots.sql                       # Track B

supabase/functions/
  streak-snapshot/
    index.ts                                                # nightly cron handler

src/app/admin/
  page.tsx                                                  # admin auth gate + email lookup form
  streak-debug/
    [userId]/
      page.tsx                                              # day-by-day evaluation render

src/lib/admin/
  is-admin.ts                                               # email allowlist check
  streak-debug.ts                                           # build per-day evaluation rows

__tests__/lib/
  is-admin.test.ts
  streak-debug.test.ts
```

---

## Track A — Prevent duplicate routine items

### Task A1: Migration adding partial unique index

**Files:**
- Create: `supabase/migrations/20260425120000_routine_items_unique_active_name_tab.sql`

- [ ] **Step 1: Audit existing data for collisions**

Before adding the constraint, check there are no current `(user_id, lower(name), tab)` collisions among non-deleted rows. Run via Supabase MCP:

```sql
select user_id, lower(name) as name_l, tab, count(*)
from public.routine_items
where deleted_at is null
group by user_id, lower(name), tab
having count(*) > 1;
```

Expected: zero rows. If any rows come back, soft-delete the dupes manually (set `deleted_at = now()` on the higher `step_order` row) and document the affected user IDs in a comment in the migration before continuing.

- [ ] **Step 2: Write the migration**

```sql
-- Prevent two active routine items with the same case-insensitive name in
-- the same tab for one user. Soft-deleted rows are exempt so a user can
-- re-add an item they previously removed.
create unique index routine_items_user_name_tab_active_uniq
  on public.routine_items (user_id, lower(name), tab)
  where deleted_at is null;
```

- [ ] **Step 3: Apply migration to a Supabase branch**

Use the Supabase MCP `create_branch` then `apply_migration` tools to test on a branch before merging to main. Confirm no errors.

- [ ] **Step 4: Verify the constraint rejects a duplicate**

On the branch, run:

```sql
insert into public.routine_items (user_id, name, category, tab)
values ('<test-user-uuid>', 'Test Item', 'serum', 'am'),
       ('<test-user-uuid>', 'test item', 'serum', 'am');
```

Expected: second insert fails with `duplicate key value violates unique constraint "routine_items_user_name_tab_active_uniq"`.

- [ ] **Step 5: Apply to main and commit**

```bash
git add supabase/migrations/20260425120000_routine_items_unique_active_name_tab.sql
git commit -m "feat(routine_items): unique partial index on (user_id, lower(name), tab) for active rows"
```

### Task A2: Surface friendly error in routine-add UI

**Files:**
- Modify: `src/lib/db/routines.ts` (or wherever `addRoutineItem` lives — confirm by Grep)
- Test: `__tests__/lib/routines.test.ts` (create if absent)

- [ ] **Step 1: Locate the insert call**

Run `Grep` for `from("routine_items").insert` to find the add path.

- [ ] **Step 2: Write failing test for duplicate-name handling**

```ts
import { describe, it, expect } from "vitest";
import { mapInsertError } from "@/lib/db/routines";

describe("mapInsertError", () => {
  it("returns a friendly message for unique-violation 23505", () => {
    const err = { code: "23505", message: "duplicate key value violates unique constraint" };
    expect(mapInsertError(err)).toMatch(/already in your/i);
  });
  it("passes other errors through", () => {
    const err = { code: "42703", message: "column does not exist" };
    expect(mapInsertError(err)).toBe("column does not exist");
  });
});
```

- [ ] **Step 3: Run test to verify it fails**

Run: `npx vitest run __tests__/lib/routines.test.ts`
Expected: FAIL — `mapInsertError` not exported.

- [ ] **Step 4: Add the helper**

```ts
// src/lib/db/routines.ts (append)
export function mapInsertError(err: { code?: string; message?: string }): string {
  if (err?.code === "23505") {
    return "That item is already in your routine for this tab.";
  }
  return err?.message ?? "Something went wrong.";
}
```

Wire it into the existing add path: replace any `throw error` after the insert with `throw new Error(mapInsertError(error))`.

- [ ] **Step 5: Run test to verify it passes**

Run: `npx vitest run __tests__/lib/routines.test.ts`
Expected: PASS, 2 tests.

- [ ] **Step 6: Commit**

```bash
git add src/lib/db/routines.ts __tests__/lib/routines.test.ts
git commit -m "feat(routines): friendly error when duplicate item is added"
```

---

## Track B — Streak observability

### Task B1: `streak_snapshots` table

**Files:**
- Create: `supabase/migrations/20260425130000_streak_snapshots.sql`

- [ ] **Step 1: Write the migration**

```sql
create table public.streak_snapshots (
  user_id     uuid not null references public.profiles (id) on delete cascade,
  computed_on date not null,
  streak      int  not null,
  expected_total int not null,    -- sum of expected items across the lookback
  active_days int not null,       -- count of days that evaluated as 'active'
  created_at  timestamptz not null default now(),
  primary key (user_id, computed_on)
);

comment on table public.streak_snapshots is
  'Nightly snapshot of each user''s computed streak. Used to detect regressions.';

-- RLS: only service role reads/writes; users do not see this table.
alter table public.streak_snapshots enable row level security;

create policy "service role full access"
  on public.streak_snapshots for all
  using (auth.role() = 'service_role')
  with check (auth.role() = 'service_role');
```

- [ ] **Step 2: Apply via Supabase MCP `apply_migration`**

- [ ] **Step 3: Verify table exists with `list_tables`**

- [ ] **Step 4: Commit**

```bash
git add supabase/migrations/20260425130000_streak_snapshots.sql
git commit -m "feat(streaks): add streak_snapshots table for nightly regression tracking"
```

### Task B2: Nightly cron edge function

**Files:**
- Create: `supabase/functions/streak-snapshot/index.ts`

- [ ] **Step 1: Write the function**

```ts
// supabase/functions/streak-snapshot/index.ts
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

interface Item {
  id: string;
  user_id: string;
  frequency: string | null;
  created_at: string;
  deleted_at: string | null;
}
interface CheckIn {
  user_id: string;
  routine_item_id: string;
  date: string;
  completed: boolean;
}

const ACTIVE_DAY_THRESHOLD = 0.25;
const LOOKBACK_DAYS = 90;

function dateKey(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function prevDay(s: string): string {
  const d = new Date(s + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() - 1);
  return dateKey(d);
}

function evaluate(items: Item[], completedByDate: Map<string, Set<string>>, date: string): "active" | "rest" | "broken" {
  const expected = items.filter((i) => {
    const created = i.created_at.slice(0, 10);
    if (created > date) return false;
    if (i.deleted_at && i.deleted_at.slice(0, 10) < date) return false;
    return true;
  });
  if (expected.length === 0) return "rest";
  const done = completedByDate.get(date) ?? new Set();
  let n = 0;
  for (const it of expected) if (done.has(it.id)) n++;
  if (n === 0) return "broken";
  return n / expected.length >= ACTIVE_DAY_THRESHOLD ? "active" : "broken";
}

function computeStreak(items: Item[], checkIns: CheckIn[], today: string): number {
  const byDate = new Map<string, Set<string>>();
  for (const c of checkIns) {
    if (!c.completed) continue;
    if (!byDate.has(c.date)) byDate.set(c.date, new Set());
    byDate.get(c.date)!.add(c.routine_item_id);
  }
  let cursor = today;
  if (evaluate(items, byDate, today) === "broken") cursor = prevDay(today);
  let streak = 0;
  for (let i = 0; i < LOOKBACK_DAYS; i++) {
    const r = evaluate(items, byDate, cursor);
    if (r === "active") streak++;
    else if (r === "broken") break;
    cursor = prevDay(cursor);
  }
  return streak;
}

Deno.serve(async () => {
  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );
  const today = dateKey(new Date());
  const since = new Date();
  since.setUTCDate(since.getUTCDate() - LOOKBACK_DAYS);
  const sinceKey = dateKey(since);

  const { data: profiles, error: profilesErr } = await supabase
    .from("profiles").select("id");
  if (profilesErr) return new Response(JSON.stringify({ error: profilesErr }), { status: 500 });

  const rows: Array<{ user_id: string; computed_on: string; streak: number; expected_total: number; active_days: number }> = [];

  for (const p of profiles ?? []) {
    const [{ data: items }, { data: checkIns }] = await Promise.all([
      supabase.from("routine_items").select("id, frequency, created_at, deleted_at").eq("user_id", p.id),
      supabase.from("check_ins").select("routine_item_id, date, completed").eq("user_id", p.id).gte("date", sinceKey),
    ]);
    const itemList = (items ?? []) as Item[];
    const ciList = (checkIns ?? []).map((c) => ({ ...c, user_id: p.id })) as CheckIn[];
    const streak = computeStreak(itemList, ciList, today);
    rows.push({
      user_id: p.id,
      computed_on: today,
      streak,
      expected_total: itemList.filter((i) => !i.deleted_at).length,
      active_days: ciList.filter((c) => c.completed).length,
    });
  }

  if (rows.length > 0) {
    const { error } = await supabase.from("streak_snapshots").upsert(rows);
    if (error) return new Response(JSON.stringify({ error }), { status: 500 });
  }
  return new Response(JSON.stringify({ inserted: rows.length }), { headers: { "content-type": "application/json" } });
});
```

- [ ] **Step 2: Deploy via `deploy_edge_function` MCP tool**

Confirm function name `streak-snapshot` exists via `list_edge_functions`.

- [ ] **Step 3: Schedule a nightly cron**

In Supabase dashboard → Edge Functions → Cron, schedule `streak-snapshot` to run at `0 7 * * *` UTC (midnight Pacific). Document this in the migration comment block.

- [ ] **Step 4: Manually trigger and verify rows**

Trigger the function once, then query:

```sql
select count(*), min(streak), max(streak) from streak_snapshots where computed_on = current_date;
```

Expected: count > 0, sane streak range.

- [ ] **Step 5: Commit**

```bash
git add supabase/functions/streak-snapshot/index.ts
git commit -m "feat(streaks): nightly snapshot edge function"
```

### Task B3: `is-admin` helper

**Files:**
- Create: `src/lib/admin/is-admin.ts`
- Test: `__tests__/lib/is-admin.test.ts`

- [ ] **Step 1: Write failing test**

```ts
import { describe, it, expect, vi, beforeEach } from "vitest";

describe("isAdminEmail", () => {
  beforeEach(() => { vi.unstubAllEnvs(); });
  it("returns true for an allowlisted email (case-insensitive)", async () => {
    vi.stubEnv("ADMIN_EMAILS", "afanasyev27@live.com,other@example.com");
    const { isAdminEmail } = await import("@/lib/admin/is-admin");
    expect(isAdminEmail("AFANASYEV27@live.com")).toBe(true);
  });
  it("returns false for a non-allowlisted email", async () => {
    vi.stubEnv("ADMIN_EMAILS", "afanasyev27@live.com");
    const { isAdminEmail } = await import("@/lib/admin/is-admin");
    expect(isAdminEmail("someone@else.com")).toBe(false);
  });
  it("returns false when ADMIN_EMAILS is unset", async () => {
    const { isAdminEmail } = await import("@/lib/admin/is-admin");
    expect(isAdminEmail("afanasyev27@live.com")).toBe(false);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run __tests__/lib/is-admin.test.ts`
Expected: FAIL — module not found.

- [ ] **Step 3: Implement**

```ts
// src/lib/admin/is-admin.ts
export function isAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  const raw = process.env.ADMIN_EMAILS ?? "";
  if (!raw) return false;
  const allow = raw.split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
  return allow.includes(email.toLowerCase());
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run __tests__/lib/is-admin.test.ts`
Expected: PASS, 3 tests.

- [ ] **Step 5: Commit**

```bash
git add src/lib/admin/is-admin.ts __tests__/lib/is-admin.test.ts
git commit -m "feat(admin): email-allowlist isAdminEmail helper"
```

### Task B4: `streak-debug` library — per-day evaluation rows

**Files:**
- Create: `src/lib/admin/streak-debug.ts`
- Test: `__tests__/lib/streak-debug.test.ts`

- [ ] **Step 1: Write failing test**

```ts
import { describe, it, expect } from "vitest";
import { buildStreakDebugRows } from "@/lib/admin/streak-debug";
import type { StreakItem, StreakCheckIn } from "@/lib/streak";

describe("buildStreakDebugRows", () => {
  it("emits one row per day with expected/completed/result", () => {
    const items: StreakItem[] = [
      { id: "a", frequency: "daily", created_at: "2026-04-01T00:00:00Z", deleted_at: null },
      { id: "b", frequency: "daily", created_at: "2026-04-01T00:00:00Z", deleted_at: null },
      { id: "c", frequency: "daily", created_at: "2026-04-01T00:00:00Z", deleted_at: null },
      { id: "d", frequency: "daily", created_at: "2026-04-01T00:00:00Z", deleted_at: null },
    ];
    const checkIns: StreakCheckIn[] = [
      { routine_item_id: "a", date: "2026-04-24", completed: true },
    ];
    const rows = buildStreakDebugRows(items, checkIns, "2026-04-25", 3);
    expect(rows.map((r) => ({ date: r.date, expected: r.expected, completed: r.completed, result: r.result }))).toEqual([
      { date: "2026-04-25", expected: 4, completed: 0, result: "broken" },
      { date: "2026-04-24", expected: 4, completed: 1, result: "active" }, // 25%
      { date: "2026-04-23", expected: 4, completed: 0, result: "broken" },
    ]);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run __tests__/lib/streak-debug.test.ts`
Expected: FAIL — module not found.

- [ ] **Step 3: Implement**

```ts
// src/lib/admin/streak-debug.ts
import type { StreakItem, StreakCheckIn } from "@/lib/streak";
import { isEveryOtherDayActiveForDate } from "@/lib/date";

const ACTIVE_DAY_THRESHOLD = 0.25;

export interface StreakDebugRow {
  date: string;
  expected: number;
  completed: number;
  pct: number;
  result: "active" | "rest" | "broken";
  missingItemIds: string[];
}

function isExpectedOn(item: StreakItem, dateStr: string): boolean {
  const createdKey = item.created_at.slice(0, 10);
  if (createdKey > dateStr) return false;
  if (item.deleted_at && item.deleted_at.slice(0, 10) < dateStr) return false;
  if (item.frequency !== "every_other_day") return true;
  return isEveryOtherDayActiveForDate(new Date(dateStr + "T12:00:00"));
}

function prevDay(s: string): string {
  const d = new Date(s + "T12:00:00");
  d.setDate(d.getDate() - 1);
  return d.toISOString().slice(0, 10);
}

export function buildStreakDebugRows(
  items: StreakItem[],
  checkIns: StreakCheckIn[],
  today: string,
  days: number,
): StreakDebugRow[] {
  const byDate = new Map<string, Set<string>>();
  for (const c of checkIns) {
    if (!c.completed) continue;
    if (!byDate.has(c.date)) byDate.set(c.date, new Set());
    byDate.get(c.date)!.add(c.routine_item_id);
  }
  const rows: StreakDebugRow[] = [];
  let cursor = today;
  for (let i = 0; i < days; i++) {
    const expected = items.filter((it) => isExpectedOn(it, cursor));
    const done = byDate.get(cursor) ?? new Set<string>();
    const completed = expected.filter((it) => done.has(it.id)).length;
    const total = expected.length;
    const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
    let result: "active" | "rest" | "broken";
    if (total === 0) result = "rest";
    else if (completed === 0) result = "broken";
    else result = completed / total >= ACTIVE_DAY_THRESHOLD ? "active" : "broken";
    rows.push({
      date: cursor,
      expected: total,
      completed,
      pct,
      result,
      missingItemIds: expected.filter((it) => !done.has(it.id)).map((it) => it.id),
    });
    cursor = prevDay(cursor);
  }
  return rows;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run __tests__/lib/streak-debug.test.ts`
Expected: PASS, 1 test.

- [ ] **Step 5: Commit**

```bash
git add src/lib/admin/streak-debug.ts __tests__/lib/streak-debug.test.ts
git commit -m "feat(admin): buildStreakDebugRows for per-day evaluation"
```

### Task B5: Admin lookup page

**Files:**
- Create: `src/app/admin/page.tsx`

- [ ] **Step 1: Implement**

```tsx
// src/app/admin/page.tsx
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isAdminEmail } from "@/lib/admin/is-admin";

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ email?: string }> }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || !isAdminEmail(user.email)) redirect("/");

  const params = await searchParams;
  const lookup = params.email?.trim().toLowerCase();
  let target: { id: string; email: string } | null = null;
  let lookupError: string | null = null;
  if (lookup) {
    // Service-role call to auth.users — must be done via an admin RPC,
    // OR via the supabase admin client. Use the service role key on the server.
    const { data, error } = await supabase.rpc("admin_lookup_user_by_email", { p_email: lookup });
    if (error) lookupError = error.message;
    else if (data?.[0]) target = { id: data[0].id, email: data[0].email };
    else lookupError = "No user with that email.";
  }

  return (
    <div style={{ padding: 24, fontFamily: "system-ui" }}>
      <h1>Admin · Streak Debug</h1>
      <form>
        <label>User email <input name="email" defaultValue={lookup ?? ""} style={{ marginLeft: 8, padding: 4 }} /></label>
        <button type="submit" style={{ marginLeft: 8 }}>Look up</button>
      </form>
      {lookupError && <p style={{ color: "crimson" }}>{lookupError}</p>}
      {target && (
        <p>
          <a href={`/admin/streak-debug/${target.id}`}>View streak evaluation for {target.email}</a>
        </p>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Add the lookup RPC**

Migration `20260425140000_admin_lookup_user_by_email.sql`:

```sql
create or replace function public.admin_lookup_user_by_email(p_email text)
returns table (id uuid, email text)
language sql security definer set search_path = public, auth
as $$
  select u.id, u.email::text
  from auth.users u
  where lower(u.email) = lower(p_email)
$$;

revoke execute on function public.admin_lookup_user_by_email(text) from public, anon, authenticated;
grant execute on function public.admin_lookup_user_by_email(text) to service_role;
```

The page already runs as the logged-in user, so we need a separate path: have the page call this RPC via an authenticated admin client, OR (simpler) gate inside the function body:

```sql
create or replace function public.admin_lookup_user_by_email(p_email text)
returns table (id uuid, email text)
language plpgsql security definer set search_path = public, auth
as $$
declare
  caller_email text;
  allowed text[];
begin
  select email into caller_email from auth.users where id = auth.uid();
  allowed := string_to_array(coalesce(current_setting('app.admin_emails', true), ''), ',');
  if caller_email is null or not (lower(caller_email) = any (select lower(trim(unnest(allowed))))) then
    raise exception 'forbidden';
  end if;
  return query select u.id, u.email::text from auth.users u where lower(u.email) = lower(p_email);
end
$$;

grant execute on function public.admin_lookup_user_by_email(text) to authenticated;
```

Then set `app.admin_emails` as a Supabase database setting:

```sql
alter database postgres set app.admin_emails = 'afanasyev27@live.com';
```

- [ ] **Step 3: Apply migration via `apply_migration` MCP tool**

- [ ] **Step 4: Manually visit `/admin?email=niccum8@gmail.com`**

Expected: shows "View streak evaluation for niccum8@gmail.com" link.

- [ ] **Step 5: Commit**

```bash
git add src/app/admin/page.tsx supabase/migrations/20260425140000_admin_lookup_user_by_email.sql
git commit -m "feat(admin): email lookup page gated by ADMIN_EMAILS allowlist"
```

### Task B6: Streak debug detail page

**Files:**
- Create: `src/app/admin/streak-debug/[userId]/page.tsx`

- [ ] **Step 1: Implement**

```tsx
// src/app/admin/streak-debug/[userId]/page.tsx
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isAdminEmail } from "@/lib/admin/is-admin";
import { buildStreakDebugRows } from "@/lib/admin/streak-debug";
import { calculateStreakFromRaw, type StreakItem, type StreakCheckIn } from "@/lib/streak";

export default async function StreakDebugPage({ params }: { params: Promise<{ userId: string }> }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || !isAdminEmail(user.email)) redirect("/");
  const { userId } = await params;

  const today = new Date().toISOString().slice(0, 10);
  const since = new Date();
  since.setDate(since.getDate() - 90);
  const sinceKey = since.toISOString().slice(0, 10);

  const [{ data: items }, { data: checkIns }] = await Promise.all([
    supabase.from("routine_items").select("id, name, tab, frequency, created_at, deleted_at").eq("user_id", userId),
    supabase.from("check_ins").select("routine_item_id, date, completed").eq("user_id", userId).gte("date", sinceKey),
  ]);
  const itemList = (items ?? []) as (StreakItem & { name: string; tab: string })[];
  const ciList = (checkIns ?? []) as StreakCheckIn[];
  const streak = calculateStreakFromRaw(itemList, ciList, today);
  const rows = buildStreakDebugRows(itemList, ciList, today, 30);
  const itemsById = new Map(itemList.map((it) => [it.id, it]));

  return (
    <div style={{ padding: 24, fontFamily: "system-ui" }}>
      <h1>Streak debug: {userId}</h1>
      <p><strong>Computed streak:</strong> {streak} days</p>
      <table cellPadding={6} style={{ borderCollapse: "collapse" }}>
        <thead>
          <tr><th align="left">Date</th><th>Expected</th><th>Completed</th><th>%</th><th>Result</th><th align="left">Missing items</th></tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.date} style={{ borderTop: "1px solid #eee" }}>
              <td>{r.date}</td>
              <td align="center">{r.expected}</td>
              <td align="center">{r.completed}</td>
              <td align="center">{r.pct}%</td>
              <td align="center" style={{ color: r.result === "broken" ? "crimson" : r.result === "active" ? "green" : "#888" }}>{r.result}</td>
              <td>{r.missingItemIds.map((id) => itemsById.get(id)?.name + ` (${itemsById.get(id)?.tab})`).join(", ")}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
```

- [ ] **Step 2: Visit `/admin/streak-debug/76bc4634-a8b5-4db5-a9ad-79f817de98de`**

Expected: shows table with 30 rows, streak number matches what Niccum sees in the app (~15 with current data).

- [ ] **Step 3: Commit**

```bash
git add src/app/admin/streak-debug/[userId]/page.tsx
git commit -m "feat(admin): per-user day-by-day streak evaluation page"
```

### Task B7: Add `ADMIN_EMAILS` to env example and Vercel

**Files:**
- Modify: `.env.local.example` (add `ADMIN_EMAILS=`)

- [ ] **Step 1: Update example**

Append to `.env.local.example`:

```
# Comma-separated email allowlist for /admin routes
ADMIN_EMAILS=
```

- [ ] **Step 2: Set in Vercel**

Run: `vercel env add ADMIN_EMAILS production` and paste `afanasyev27@live.com`. Repeat for `preview` and `development`.

- [ ] **Step 3: Commit**

```bash
git add .env.local.example
git commit -m "chore(env): document ADMIN_EMAILS allowlist"
```

---

## Self-Review Checklist

- ✅ Spec coverage: #4 covered by Track B; #6 covered by Track A; #2 dropped with documented reason.
- ✅ Placeholder scan: every step has concrete code or a concrete command.
- ✅ Type consistency: `StreakItem` / `StreakCheckIn` reused from `@/lib/streak`. `buildStreakDebugRows` signature matches its test and its caller in B6.
- ✅ Existing data check (A1 step 1) prevents the migration from failing on real data.

## Open questions for the user before execution

1. **Cron schedule** — `0 7 * * *` UTC = midnight Pacific. Different timezone preferred?
2. **Admin allowlist** — only `afanasyev27@live.com`, or others?
3. **The dedupe heuristic in A1 step 1** — if collisions are found, soft-delete the higher `step_order` row. Acceptable?
