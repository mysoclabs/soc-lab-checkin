import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { differenceInCalendarDays, parseISO } from "date-fns";
import { CheckCircle2, ChevronRight, ClipboardList, FileText, ShieldAlert, Star } from "lucide-react";
import { toast } from "sonner";
import { RoleGuard } from "@/components/role-guard";
import { PipComments } from "@/components/pip/pip-comments";
import { PipDocuments } from "@/components/pip/pip-documents";
import { GoalStatusBadge, PipProgress, PipStatusBadge, formatPipDate, formatPipStatus } from "@/components/pip/pip-ui";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { useUserRole } from "@/hooks/use-role";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { savePipResponse } from "@/lib/pip.functions";
import { pipProgress } from "@/lib/pip-permissions";

export const Route = createFileRoute("/_authenticated/my-pip")({
  head: () => ({
    meta: [
      { title: "My PIP · MySocLabs" },
      { name: "description", content: "Review your performance plan, goals, progress, and check-in schedule." },
      { property: "og:title", content: "My PIP · MySocLabs" },
      { property: "og:description", content: "Review your performance plan, goals, progress, and check-in schedule." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <RoleGuard allow={["employee"]}><MyPip /></RoleGuard>,
});

function MyPip() {
  const { userId, email } = useUserRole();
  const plansQuery = useQuery({
    queryKey: ["my-pip-records"],
    queryFn: async () => {
      // RLS returns only this employee's non-draft plans.
      const { data, error } = await supabase.from("pip_records").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });
  // The app treats an account with no saved role as an employee, but the database only shares PIPs with the
  // saved employee role, so without it this page would look empty with no explanation.
  const rolesQuery = useQuery({
    queryKey: ["my-saved-roles", userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase.from("user_roles").select("role").eq("user_id", userId!);
      if (error) throw error;
      return (data ?? []).map((row) => row.role);
    },
  });
  const missingEmployeeRole = !!rolesQuery.data && !rolesQuery.data.includes("employee");
  // RLS also returns plans this user manages for someone else; those belong on the PIP page, not here.
  const plans = (plansQuery.data ?? []).filter((pip) => pip.status !== "draft" && pip.manager_user_id !== userId);
  const current = plans.find((pip) => pip.status === "active" || pip.status === "extended");
  const history = plans.filter((pip) => pip !== current);

  return <div className="space-y-6">
    {plansQuery.isLoading ? <p className="py-10 text-center text-sm text-muted-foreground">Loading your plan…</p>
      : plansQuery.isError ? <p className="py-10 text-center text-sm text-destructive">{plansQuery.error instanceof Error ? plansQuery.error.message : "Unable to load your plan"}</p>
      : !current ? <>
        <div><h1 className="text-2xl font-semibold">My PIP</h1><p className="mt-1 text-sm text-muted-foreground">You have no active performance plan.</p></div>
        {missingEmployeeRole && <div className="rounded-lg border border-warning/40 bg-warning/10 p-4"><p className="text-sm font-semibold text-warning">Your account has no Employee role saved</p><p className="mt-1 text-sm text-muted-foreground">Performance plans can only be shown to accounts with the Employee role. Ask HR or a Super Admin to assign it to {email ?? "your account"}.</p></div>}
        {history.length === 0 && !missingEmployeeRole && <div className="border-y border-dashed border-border py-12 text-center"><ClipboardList className="mx-auto mb-3 h-7 w-7 text-muted-foreground" /><h2 className="font-semibold">No published PIPs</h2><p className="mt-1 text-sm text-muted-foreground">Published plans assigned to you will appear here.</p></div>}
      </>
      : <CurrentPlan pip={current} />}
    {history.length > 0 && <section className="space-y-3"><h2 className="text-lg font-semibold">PIP history</h2><Card><CardContent className="divide-y divide-border p-0">{history.map((pip) => <Link key={pip.id} to="/pip/$id" params={{ id: pip.id }} className="flex flex-wrap items-center justify-between gap-3 p-4 hover:bg-muted/50">
      <div className="min-w-0"><p className="text-sm font-medium">{formatPipDate(pip.start_date)} – {formatPipDate(pip.end_date)}</p><p className="text-xs text-muted-foreground">{pip.focus_areas.join(", ")}{pip.close_reason ? ` · ${pip.close_reason}` : ""}</p></div>
      <div className="flex items-center gap-2"><PipStatusBadge status={formatPipStatus(pip.status)} /><ChevronRight className="h-4 w-4 text-muted-foreground" aria-hidden="true" /></div>
    </Link>)}</CardContent></Card></section>}
  </div>;
}

function CurrentPlan({ pip }: { pip: Tables<"pip_records"> }) {
  const queryClient = useQueryClient();
  const responseFn = useServerFn(savePipResponse);
  const goalsQuery = useQuery({
    queryKey: ["my-pip-goals", pip.id],
    queryFn: async () => {
      const { data, error } = await supabase.from("pip_goals").select("*").eq("pip_id", pip.id).order("position");
      if (error) throw error;
      return data ?? [];
    },
  });
  const reviewsQuery = useQuery({
    queryKey: ["my-pip-feedback", pip.id],
    queryFn: async () => {
      const { data, error } = await supabase.from("pip_checkins").select("id, scheduled_date, completed_at, progress_percent, rating, shared_summary, hr_feedback").eq("pip_id", pip.id).order("scheduled_date", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });
  const responseQuery = useQuery({
    queryKey: ["my-pip-response", pip.id],
    queryFn: async () => {
      const { data, error } = await supabase.from("pip_employee_responses").select("*").eq("pip_id", pip.id).maybeSingle();
      if (error) throw error;
      return data;
    },
  });
  const response = responseQuery.data;
  const [responseText, setResponseText] = useState("");
  useEffect(() => setResponseText(response?.response ?? ""), [response]);

  const save = useMutation({
    mutationFn: (acknowledge: boolean) => responseFn({ data: { pipId: pip.id, response: responseText.trim() || null, acknowledge } }),
    onSuccess: async () => { toast.success("Saved"); await queryClient.invalidateQueries({ queryKey: ["my-pip-response", pip.id] }); },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Unable to save"),
  });

  const goals = goalsQuery.data ?? [];
  const reviews = reviewsQuery.data ?? [];
  const feedback = reviews.filter((review) => review.shared_summary?.trim() || review.hr_feedback?.trim());
  const today = new Date().toISOString().slice(0, 10);
  const nextReview = [...reviews].reverse().find((review) => !review.completed_at && review.scheduled_date >= today)?.scheduled_date;
  const daysLeft = Math.max(0, differenceInCalendarDays(parseISO(pip.end_date), new Date()));
  const acknowledgedAt = response?.acknowledged_at ?? null;

  return <>
    {!responseQuery.isLoading && !acknowledgedAt && <div className="flex flex-col gap-3 rounded-lg border border-warning/40 bg-warning/10 p-4 sm:flex-row sm:items-center sm:justify-between">
      <div><p className="text-sm font-semibold text-warning">Your Performance Improvement Plan is active</p><p className="text-sm text-muted-foreground">Please read the plan below and acknowledge to confirm you have seen it.</p></div>
      <Button onClick={() => save.mutate(true)} disabled={save.isPending}>I acknowledge this PIP</Button>
    </div>}
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div><h1 className="text-2xl font-semibold">My PIP</h1><p className="mt-1 text-sm text-muted-foreground">{formatPipDate(pip.start_date)} – {formatPipDate(pip.end_date)} · {daysLeft} days left</p></div>
      <div className="flex items-center gap-2">{acknowledgedAt && <span className="flex items-center gap-1 text-xs text-muted-foreground"><CheckCircle2 className="h-3.5 w-3.5 text-success" />Acknowledged {formatPipDate(acknowledgedAt)}</span>}<PipStatusBadge status={formatPipStatus(pip.status)} /></div>
    </div>

    <Card><CardContent className="space-y-4 p-4">
      <div className="grid gap-x-8 gap-y-3 sm:grid-cols-2 xl:grid-cols-4">
        <Info label="HR owner" value={pip.hr_owner_email} />
        <Info label="Reporting manager" value={pip.manager_email ?? "Not assigned"} />
        <Info label="Review frequency" value={`Every ${pip.review_frequency_days} days`} />
        <Info label="Next review" value={formatPipDate(nextReview)} />
      </div>
      <PipProgress value={goals.length ? pipProgress(goals) : pip.progress_percent} />
      {pip.focus_areas.length > 0 && <div><p className="text-xs text-muted-foreground">Focus areas</p><div className="mt-2 flex flex-wrap gap-2">{pip.focus_areas.map((focus) => <span key={focus} className="rounded-sm bg-muted px-2 py-1 text-xs">{focus}</span>)}</div></div>}
      <Text label="Reason" value={pip.performance_concerns} />
      <Text label="Support provided" value={pip.support_provided} />
      <Text label="If goals are not met" value={pip.consequences} />
      <Text label="Extension reason" value={pip.extension_reason} />
    </CardContent></Card>

    <div className="grid gap-4 lg:grid-cols-3">
      <Card className="lg:col-span-2"><CardContent className="p-4">
        <h2 className="mb-2 text-sm font-semibold">My goals</h2>
        {goalsQuery.isLoading ? <p className="py-6 text-sm text-muted-foreground">Loading goals…</p>
          : goals.length === 0 ? <p className="py-6 text-sm text-muted-foreground">No goals have been added yet.</p>
          : <div className="divide-y divide-border">{goals.map((goal) => <div key={goal.id} className="space-y-2 py-3">
            <div className="grid gap-2 sm:grid-cols-[1fr_auto_auto_8rem] sm:items-center sm:gap-4">
              <div className="min-w-0"><p className="text-sm font-medium">{goal.title}</p><p className="text-xs text-muted-foreground">{goal.kpi} · Target {goal.target} · Weight {goal.weight}%{goal.due_date ? ` · Due ${formatPipDate(goal.due_date)}` : ""}</p></div>
              <GoalStatusBadge progress={goal.progress_percent} />
              <span className="text-xs text-muted-foreground">Rating {goal.rating ?? "–"}/5</span>
              <PipProgress value={goal.progress_percent} compact />
            </div>
            {goal.description && <p className="whitespace-pre-wrap text-xs text-muted-foreground">{goal.description}</p>}
            {goal.shared_feedback && <p className="whitespace-pre-wrap text-xs"><span className="text-muted-foreground">HR feedback: </span>{goal.shared_feedback}</p>}
            {goal.supporting_evidence && <p className="flex items-start gap-1.5 break-words text-xs text-muted-foreground"><FileText className="mt-0.5 h-3.5 w-3.5 shrink-0" />{goal.supporting_evidence}</p>}
          </div>)}</div>}
      </CardContent></Card>
      <Card><CardContent className="p-4">
        <h2 className="mb-2 text-sm font-semibold">Review feedback</h2>
        {feedback.length === 0 ? <p className="py-6 text-sm text-muted-foreground">Feedback from your reviews will appear here.</p>
          : <ul className="space-y-4">{feedback.map((review) => <li key={review.id} className="flex gap-3"><span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${review.completed_at ? "bg-success" : "bg-warning"}`} aria-hidden="true" /><div className="min-w-0 space-y-1">
            <p className="flex flex-wrap items-center gap-2 text-xs font-medium">{formatPipDate(review.scheduled_date)}<span className="text-muted-foreground">{review.progress_percent}%</span>{review.rating && <span className="inline-flex items-center gap-1"><Star className="h-3 w-3 text-warning" />{review.rating}/5</span>}</p>
            {review.shared_summary && <p className="whitespace-pre-wrap text-sm text-muted-foreground">{review.shared_summary}</p>}
            {review.hr_feedback && <p className="whitespace-pre-wrap text-sm"><span className="text-muted-foreground">HR feedback: </span>{review.hr_feedback}</p>}
          </div></li>)}</ul>}
      </CardContent></Card>
    </div>
    <div className="grid gap-4 lg:grid-cols-2">
      <Card><CardContent className="space-y-3 p-4"><h2 className="text-sm font-semibold">Comments</h2><PipComments pipId={pip.id} /></CardContent></Card>
      <Card><CardContent className="space-y-3 p-4"><h2 className="text-sm font-semibold">Documents</h2><PipDocuments pipId={pip.id} canManage={false} /></CardContent></Card>
    </div>
    <Card><CardContent className="space-y-3 p-4">
      <h2 className="text-sm font-semibold">My response</h2>
      <Textarea aria-label="Your PIP response" rows={4} value={responseText} onChange={(event) => setResponseText(event.target.value)} placeholder="Add a comment for your manager and HR" />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="flex items-center gap-1 text-xs text-muted-foreground"><ShieldAlert className="h-3.5 w-3.5" />HR-only internal notes are never shown on this page.</p>
        <Button onClick={() => save.mutate(false)} disabled={save.isPending}>Save response</Button>
      </div>
    </CardContent></Card>
  </>;
}

function Info({ label, value }: { label: string; value: string }) {
  return <div className="min-w-0"><p className="text-xs text-muted-foreground">{label}</p><p className="mt-1 break-words text-sm font-medium">{value}</p></div>;
}

function Text({ label, value }: { label: string; value: string | null }) {
  if (!value?.trim()) return null;
  return <div><p className="text-xs text-muted-foreground">{label}</p><p className="mt-1 whitespace-pre-wrap text-sm">{value}</p></div>;
}
