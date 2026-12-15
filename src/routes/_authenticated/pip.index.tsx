import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useMemo, useState } from "react";
import { CalendarClock, Check, CheckCircle2, ChevronsUpDown, ClipboardList, Download, Plus, Search, Star, Target, X } from "lucide-react";
import { toast } from "sonner";
import { RoleGuard } from "@/components/role-guard";
import { PipMetric, PipProgress, PipStatusBadge, formatPipDate, formatPipStatus } from "@/components/pip/pip-ui";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { useUserRole } from "@/hooks/use-role";
import { supabase } from "@/integrations/supabase/client";
import { createPip, listPipManagerOptions } from "@/lib/pip.functions";
import { goalWeightsAddUp, pipEndDate, PIP_STATUSES, type PipStatus } from "@/lib/pip-permissions";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/pip/")({
  head: () => ({
    meta: [
      { title: "PIP Management · MySocLabs" },
      { name: "description", content: "Manage employee performance improvement plans, goals, and reviews at MySocLabs." },
      { property: "og:title", content: "PIP Management · MySocLabs" },
      { property: "og:description", content: "Manage employee performance improvement plans, goals, and reviews at MySocLabs." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  // Reporting managers can hold any app role; non-admins only see the plans they manage.
  component: () => <RoleGuard allow={["super_admin", "hr_admin", "employee", "founder", "finance"]}><PipDashboard /></RoleGuard>,
});

type GoalDraft = { titleOption: string; title: string; kpiOption: string; kpi: string; description: string; target: string; weight: number; dueDate: string; evidence: string };
type EmployeeOption = { id: string; name: string; email: string; department: string | null; designation: string | null };
const blankGoal = (weight = 100): GoalDraft => ({ titleOption: "", title: "", kpiOption: "", kpi: "", description: "", target: "", weight, dueDate: "", evidence: "" });
const STEPS = ["Employee and dates", "Reason and support", "Goals and review"] as const;

const OTHER_OPTION = "Other";
// createPip validates focusAreas with .max(10), so the picker stops at ten.
const FOCUS_AREA_LIMIT = 10;
// support_provided is a single text column, so multi-select answers are joined into one string.
const SUPPORT_SEPARATOR = ", ";
// A focus area is capped at 80 characters by the createPip schema.
const FOCUS_AREA_MAX_LENGTH = 80;

const FOCUS_AREA_OPTIONS = [
  "Task Completion & Timely Delivery",
  "Quality of Work & Accuracy",
  "Technical Knowledge & Skill Development",
  "Analytical & Problem-Solving Skills",
  "Professional Communication",
  "Teamwork & Collaboration",
  "Technical Documentation",
  "Task Ownership & Accountability",
  "Work Efficiency & Productivity",
  "Learning & Adaptability",
  "Coding Standards & Best Practices",
  "Testing & Quality Assurance",
  "Security Awareness & Best Practices",
  "Planning & Prioritization",
  "Attendance & Professional Discipline",
  OTHER_OPTION,
] as const;

const REASON_OPTIONS = [
  "Repeatedly failing to complete assigned tasks within deadlines.",
  "Delivering work with frequent errors or quality issues.",
  "Lacking the technical skills required for assigned responsibilities.",
  "Difficulty identifying issues and developing effective solutions.",
  "Ineffective communication with team members or stakeholders.",
  "Difficulty collaborating and coordinating with team members.",
  "Incomplete or inaccurate technical documentation.",
  "Lack of ownership and accountability for assigned tasks.",
  "Consistently lower productivity than expected.",
  "Slow adaptation to new tools, technologies or processes.",
  "Not following established coding standards and development practices.",
  "Insufficient testing or repeated failure to identify defects.",
  "Not following required security practices and guidelines.",
  "Difficulty managing workload and prioritizing tasks.",
  "Repeated attendance or punctuality issues.",
  "Consistent underperformance against role expectations.",
  "Failure to meet agreed performance objectives.",
  "Lack of improvement despite previous feedback.",
  OTHER_OPTION,
] as const;

const SUPPORT_OPTIONS = [
  "Regular manager guidance",
  "Weekly one-to-one meetings",
  "Technical training",
  "Mentoring support",
  "Additional learning resources",
  "Code reviews and feedback",
  "Task prioritization assistance",
  "Performance review meetings",
  "Additional technical assistance",
  OTHER_OPTION,
] as const;

const CONSEQUENCE_OPTIONS = [
  "Extend the PIP period, subject to HR approval.",
  "Conduct an additional performance review.",
  "Reassignment, subject to company policy.",
  "Further action as per company policy.",
  OTHER_OPTION,
] as const;

const GOAL_TITLE_OPTIONS = [
  "Improve Task Completion and Delivery",
  "Improve Code Quality",
  "Enhance Technical Skills",
  "Improve Problem-Solving Ability",
  "Improve Documentation Quality",
  "Improve Communication and Collaboration",
  "Strengthen Security Practices",
  "Improve Testing and Defect Identification",
  "Improve Incident Analysis and Resolution",
  "Improve Work Efficiency and Productivity",
  "Follow Development Standards and Best Practices",
  "Improve Task Ownership and Accountability",
  OTHER_OPTION,
] as const;

// Each goal offers only the KPIs that measure it; Other is available everywhere.
const GOAL_KPI_OPTIONS: Record<string, readonly string[]> = {
  "Improve Task Completion and Delivery": ["On-time task completion rate", "Number of overdue tasks", "Percentage of assigned tasks completed", OTHER_OPTION],
  "Improve Code Quality": ["Number of defects identified during code review", "Code review compliance", "Reduction in repeated coding issues", OTHER_OPTION],
  "Enhance Technical Skills": ["Completion of assigned technical training", "Practical technical assessment score", "Successful completion of assigned technical tasks", OTHER_OPTION],
  "Improve Problem-Solving Ability": ["Time taken to resolve assigned issues", "Number of issues resolved successfully", "Quality of proposed solutions", OTHER_OPTION],
  "Improve Documentation Quality": ["Documentation completion rate", "Documentation accuracy", "Timely updating of technical documentation", OTHER_OPTION],
  "Improve Communication and Collaboration": ["Timely status updates", "Participation in team discussions", "Completion of assigned collaborative tasks", OTHER_OPTION],
  "Strengthen Security Practices": ["Security checklist compliance", "Number of security issues identified and resolved", "Compliance with security guidelines", OTHER_OPTION],
  "Improve Testing and Defect Identification": ["Test case execution rate", "Test coverage", "Defect detection rate", OTHER_OPTION],
  "Improve Incident Analysis and Resolution": ["Average incident resolution time", "Incident analysis accuracy", "Successful incident resolution rate", OTHER_OPTION],
  "Improve Work Efficiency and Productivity": ["Tasks completed within agreed timelines", "Work completion efficiency", "Reduction in repeated rework", OTHER_OPTION],
  "Follow Development Standards and Best Practices": ["Coding standards compliance", "Code review feedback compliance", "Reduction in maintainability issues", OTHER_OPTION],
  "Improve Task Ownership and Accountability": ["Timely task status updates", "Completion of assigned responsibilities", "Follow-through on assigned tasks", OTHER_OPTION],
};

// A goal titled Other takes a free-text KPI, so it has no fixed option list.
function kpiOptionsFor(goalOption: string): readonly string[] {
  if (!goalOption || goalOption === OTHER_OPTION) return [];
  return GOAL_KPI_OPTIONS[goalOption] ?? [OTHER_OPTION];
}

function PipDashboard() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [focusFilter, setFocusFilter] = useState("all");
  const [ownerFilter, setOwnerFilter] = useState("all");
  const [createOpen, setCreateOpen] = useState(false);
  const [employeeId, setEmployeeId] = useState("");
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [durationDays, setDurationDays] = useState(30);
  const [reviewFrequencyDays, setReviewFrequencyDays] = useState(14);
  const [focusAreas, setFocusAreas] = useState<string[]>([]);
  const [focusOther, setFocusOther] = useState("");
  const [reason, setReason] = useState("");
  const [reasonOther, setReasonOther] = useState("");
  const [supportProvided, setSupportProvided] = useState<string[]>([]);
  const [supportOther, setSupportOther] = useState("");
  const [consequences, setConsequences] = useState("");
  const [consequencesOther, setConsequencesOther] = useState("");
  const [goals, setGoals] = useState<GoalDraft[]>([blankGoal()]);
  const [managerUserId, setManagerUserId] = useState("none");
  const [step, setStep] = useState(0);
  const { email, userId, role } = useUserRole();
  // Selections are serialised into the exact shapes createPip expects: an array for focus areas,
  // and one plain string for reason, support and consequences. Existing records use the same shapes.
  const focusAreaValues = [
    ...focusAreas.filter((value) => value !== OTHER_OPTION),
    ...(focusAreas.includes(OTHER_OPTION) && focusOther.trim() ? [focusOther.trim()] : []),
  ];
  const reasonValue = reason === OTHER_OPTION ? reasonOther.trim() : reason;
  const supportValue = [
    ...supportProvided.filter((value) => value !== OTHER_OPTION),
    ...(supportProvided.includes(OTHER_OPTION) && supportOther.trim() ? [supportOther.trim()] : []),
  ].join(SUPPORT_SEPARATOR);
  const consequencesValue = consequences === OTHER_OPTION ? consequencesOther.trim() : consequences;
  const isAdmin = role === "super_admin" || role === "hr_admin";
  const navigate = useNavigate();
  const createFn = useServerFn(createPip);
  const managerOptionsFn = useServerFn(listPipManagerOptions);

  const plansQuery = useQuery({
    queryKey: ["pip-records", isAdmin ? "all" : userId],
    enabled: !!role,
    queryFn: async () => {
      let query = supabase.from("pip_records").select("*").order("created_at", { ascending: false });
      // An employee who manages plans would otherwise also see their own PIP here.
      if (!isAdmin) query = query.eq("manager_user_id", userId ?? "");
      const { data, error } = await query;
      if (error) throw error;
      return data ?? [];
    },
  });
  const goalsQuery = useQuery({
    queryKey: ["pip-goals"],
    queryFn: async () => {
      const { data, error } = await supabase.from("pip_goals").select("pip_id, rating");
      if (error) throw error;
      return data ?? [];
    },
  });
  const checkinsQuery = useQuery({
    queryKey: ["pip-checkins"],
    queryFn: async () => {
      const { data, error } = await supabase.from("pip_checkins").select("pip_id, scheduled_date, completed_at, rating");
      if (error) throw error;
      return data ?? [];
    },
  });
  const employeesQuery = useQuery({
    queryKey: ["pip-employee-options"],
    enabled: createOpen,
    queryFn: async () => {
      const { data, error } = await supabase.from("students")
        .select("id, name, email, department, designation").order("name");
      if (error) throw error;
      return (data ?? []) as EmployeeOption[];
    },
  });
  const managerOptionsQuery = useQuery({ queryKey: ["pip-manager-options"], enabled: createOpen, queryFn: () => managerOptionsFn() });

  const plans = plansQuery.data ?? [];
  const planIds = new Set(plans.map((pip) => pip.id));
  const pipGoals = (goalsQuery.data ?? []).filter((goal) => planIds.has(goal.pip_id));
  const checkins = (checkinsQuery.data ?? []).filter((checkin) => planIds.has(checkin.pip_id));
  const today = new Date().toISOString().slice(0, 10);
  const weekEnd = new Date();
  weekEnd.setDate(weekEnd.getDate() + 7);
  const weekEndString = weekEnd.toISOString().slice(0, 10);
  const ratings = [
    ...pipGoals.map((goal) => goal.rating),
    ...checkins.map((checkin) => checkin.rating),
  ].filter((rating): rating is number => rating !== null);
  const averageRating = ratings.length ? (ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length).toFixed(1) : "—";
  const reviewDueThisWeek = checkins.filter((checkin) => !checkin.completed_at && checkin.scheduled_date >= today && checkin.scheduled_date <= weekEndString).length;
  const nextReviewByPip = useMemo(() => {
    const next = new Map<string, string>();
    for (const item of checkins) {
      if (item.completed_at || item.scheduled_date < today) continue;
      const current = next.get(item.pip_id);
      if (!current || item.scheduled_date < current) next.set(item.pip_id, item.scheduled_date);
    }
    return next;
  }, [checkins, today]);
  const focusOptions = [...new Set(plans.flatMap((pip) => pip.focus_areas))]
    .filter((focus) => typeof focus === "string" && focus.trim())
    .sort((a, b) => a.localeCompare(b));
  const ownerOptions = [...new Set(plans.map((pip) => pip.hr_owner_email))]
    .filter((owner) => typeof owner === "string" && owner.trim())
    .sort((a, b) => a.localeCompare(b));
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return plans.filter((pip) => {
      const matchesSearch = !q || [pip.employee_name, pip.employee_email, pip.hr_owner_email, ...pip.focus_areas]
        .some((value) => typeof value === "string" && value.toLowerCase().includes(q));
      return matchesSearch
        && (statusFilter === "all" || pip.status === statusFilter)
        && (focusFilter === "all" || pip.focus_areas.includes(focusFilter))
        && (ownerFilter === "all" || pip.hr_owner_email === ownerFilter);
    });
  }, [plans, search, statusFilter, focusFilter, ownerFilter]);

  const createMutation = useMutation({
    // One server call creates and publishes, so a failed publish never leaves a draft behind.
    mutationFn: (input: Parameters<typeof createFn>[0]["data"]) => createFn({ data: input }),
    onSuccess: async ({ id, published }) => {
      await queryClient.invalidateQueries({ queryKey: ["pip-records"] });
      toast.success(published ? "PIP published" : "PIP draft created");
      setCreateOpen(false);
      resetForm();
      navigate({ to: "/pip/$id", params: { id } });
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Unable to create PIP"),
  });

  function resetForm() {
    setEmployeeId("");
    setStartDate(new Date().toISOString().slice(0, 10));
    setDurationDays(30);
    setReviewFrequencyDays(14);
    setFocusAreas([]);
    setFocusOther("");
    setReason("");
    setReasonOther("");
    setSupportProvided([]);
    setSupportOther("");
    setConsequences("");
    setConsequencesOther("");
    setGoals([blankGoal()]);
    setManagerUserId("none");
    setStep(0);
  }

  function submitCreate(publish: boolean) {
    const endDate = pipEndDate(startDate, durationDays);
    createMutation.mutate({
      publish,
      employeeId,
      startDate,
      durationDays,
      endDate,
      reviewFrequencyDays,
      focusAreas: focusAreaValues,
      performanceConcerns: reasonValue,
      supportProvided: supportValue || null,
      consequences: consequencesValue || null,
      managerUserId: managerUserId === "none" ? null : managerUserId,
      goals: filledGoals.map((goal) => ({
        title: goal.title,
        description: goal.description || null,
        kpi: goal.kpi,
        target: goal.target,
        weight: goal.weight,
        due_date: goal.dueDate || null,
        supporting_evidence: goal.evidence || null,
      })),
    });
  }

  function exportCsv() {
    if (!filtered.length) return toast.info("No PIP records to export");
    const rows = filtered.map((pip) => ({
      employee: pip.employee_name,
      email: pip.employee_email,
      department: pip.department ?? "",
      focus_areas: pip.focus_areas.join("; "),
      hr_owner: pip.hr_owner_email,
      start_date: pip.start_date,
      end_date: pip.end_date,
      progress_percent: pip.progress_percent,
      status: pip.status,
      next_review: nextReviewByPip.get(pip.id) ?? "",
    }));
    const columns = Object.keys(rows[0] ?? {});
    const escape = (value: unknown) => `"${String(value ?? "").replaceAll('"', '""')}"`;
    const csv = [columns.join(","), ...rows.map((row) => columns.map((column) => escape(row[column as keyof typeof row])).join(","))].join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `mysoclabs-pip-${today}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  // A goal counts once any field is filled, so a half-filled goal is flagged instead of silently dropped.
  const filledGoals = goals.filter((goal) => [goal.title, goal.kpi, goal.target, goal.description, goal.evidence, goal.dueDate].some((value) => value.trim()));
  const goalsComplete = filledGoals.every((goal) => goal.title.trim() && goal.kpi.trim() && goal.target.trim());
  const weightTotal = filledGoals.reduce((sum, goal) => sum + goal.weight, 0);
  const weightsOk = goalWeightsAddUp(filledGoals.map((goal) => goal.weight));
  const selectedEmployee = (employeesQuery.data ?? []).find((employee) => employee.id === employeeId);
  const stepValid = [!!employeeId && !!pipEndDate(startDate, durationDays) && reviewFrequencyDays >= 1, !!reasonValue, weightsOk && goalsComplete];
  const activeCount = plans.filter((pip) => pip.status === "active" || pip.status === "extended").length;
  const completedCount = plans.filter((pip) => pip.status === "completed").length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase text-primary">People operations</p>
          <h1 className="mt-1 text-2xl font-semibold">{isAdmin ? "PIP Management" : "PIPs I manage"}</h1>
          <p className="mt-1 text-sm text-muted-foreground">Performance plans, milestones, and review dates.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={exportCsv}><Download className="mr-2 h-4 w-4" />Export CSV</Button>
          {isAdmin && <Button onClick={() => setCreateOpen(true)}><Plus className="mr-2 h-4 w-4" />Create PIP</Button>}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <PipMetric label="Active PIPs" value={activeCount} icon={Target} caption={`${plans.filter((pip) => pip.status === "draft").length} drafts in progress`} />
        <PipMetric label="Reviews due this week" value={reviewDueThisWeek} icon={CalendarClock} caption="Scheduled check-ins" />
        <PipMetric label="Completed successfully" value={completedCount} icon={CheckCircle2} caption="Closed as completed" />
        <PipMetric label="Average rating" value={averageRating} icon={Star} caption={ratings.length ? "Across goal and review ratings" : "Ratings appear after reviews"} />
      </div>

      <section className="space-y-4">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <div>
            <h2 className="text-lg font-semibold">PIP records</h2>
            <p className="text-sm text-muted-foreground">{filtered.length} of {plans.length} plans</p>
          </div>
          <div className="grid gap-2 sm:grid-cols-2 xl:flex xl:flex-wrap">
            <div className="relative sm:col-span-2 xl:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input aria-label="Search PIP records" className="pl-9" placeholder="Search employee or focus area" value={search} onChange={(event) => setSearch(event.target.value)} />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger aria-label="Filter by status" className="sm:w-40"><SelectValue placeholder="All statuses" /></SelectTrigger>
              <SelectContent><SelectItem value="all">All statuses</SelectItem>{PIP_STATUSES.map((status) => <SelectItem key={status} value={status}>{statusLabel(status)}</SelectItem>)}</SelectContent>
            </Select>
            <Select value={focusFilter} onValueChange={setFocusFilter}>
              <SelectTrigger aria-label="Filter by focus area" className="sm:w-44"><SelectValue placeholder="All focus areas" /></SelectTrigger>
              <SelectContent><SelectItem value="all">All focus areas</SelectItem>{focusOptions.map((focus) => <SelectItem key={focus} value={focus}>{focus}</SelectItem>)}</SelectContent>
            </Select>
            <Select value={ownerFilter} onValueChange={setOwnerFilter}>
              <SelectTrigger aria-label="Filter by HR owner" className="sm:w-48"><SelectValue placeholder="All HR owners" /></SelectTrigger>
              <SelectContent><SelectItem value="all">All HR owners</SelectItem>{ownerOptions.map((owner) => <SelectItem key={owner} value={owner}>{owner}</SelectItem>)}</SelectContent>
            </Select>
          </div>
        </div>

        {(goalsQuery.isError || checkinsQuery.isError) && (
          <p role="status" className="text-sm text-destructive">
            Some goal or review data could not be loaded. Ratings and review dates may be incomplete.
          </p>
        )}
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader><TableRow>
                  <TableHead>Employee</TableHead><TableHead>Focus areas</TableHead><TableHead>HR owner</TableHead>
                  <TableHead>Start</TableHead><TableHead>End</TableHead><TableHead>Progress</TableHead><TableHead>Status</TableHead><TableHead>Next review</TableHead>
                </TableRow></TableHeader>
                <TableBody>
                  {plansQuery.isLoading ? <TableRow><TableCell colSpan={8} className="h-28 text-center text-muted-foreground">Loading PIP records…</TableCell></TableRow>
                    : plansQuery.error ? <TableRow><TableCell colSpan={8} className="h-28 text-center text-destructive">{plansQuery.error instanceof Error ? plansQuery.error.message : "Unable to load PIP records"}</TableCell></TableRow>
                    : filtered.length === 0 ? <TableRow><TableCell colSpan={8} className="h-36 text-center"><ClipboardList className="mx-auto mb-2 h-6 w-6 text-muted-foreground" /><p className="font-medium">No PIP records found</p><p className="mt-1 text-sm text-muted-foreground">Create a plan or adjust your filters.</p></TableCell></TableRow>
                    : filtered.map((pip) => (
                      <TableRow key={pip.id} tabIndex={0} className="cursor-pointer" onClick={() => navigate({ to: "/pip/$id", params: { id: pip.id } })} onKeyDown={(event) => { if (event.key === "Enter") navigate({ to: "/pip/$id", params: { id: pip.id } }); }}>
                        <TableCell><Link className="font-medium hover:text-primary" to="/pip/$id" params={{ id: pip.id }} onClick={(event) => event.stopPropagation()}>{pip.employee_name}</Link><p className="text-xs text-muted-foreground">{pip.department ?? pip.employee_email}</p></TableCell>
                        <TableCell><div className="flex max-w-48 flex-wrap gap-1">{pip.focus_areas.length ? pip.focus_areas.slice(0, 2).map((focus) => <span key={focus} className="rounded-sm bg-muted px-2 py-1 text-xs">{focus}</span>) : <span className="text-xs text-muted-foreground">Not set</span>}{pip.focus_areas.length > 2 && <span className="text-xs text-muted-foreground">+{pip.focus_areas.length - 2}</span>}</div></TableCell>
                        <TableCell className="max-w-40 truncate">{pip.hr_owner_email}</TableCell>
                        <TableCell className="whitespace-nowrap text-xs">{formatPipDate(pip.start_date)}</TableCell>
                        <TableCell className="whitespace-nowrap text-xs">{formatPipDate(pip.end_date)}</TableCell>
                        <TableCell><PipProgress value={pip.progress_percent} compact /></TableCell>
                        <TableCell><PipStatusBadge status={formatPipStatus(pip.status)} /></TableCell>
                        <TableCell className="whitespace-nowrap text-sm">{formatPipDate(nextReviewByPip.get(pip.id))}</TableCell>
                      </TableRow>
                    ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </section>

      <Dialog open={createOpen} onOpenChange={(open) => { setCreateOpen(open); if (!open) resetForm(); }}>
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>Create a performance plan</DialogTitle>
            <DialogDescription>Save as a draft, add measurable goals, then publish when ready.</DialogDescription>
          </DialogHeader>
          <ol className="flex flex-wrap gap-2 text-xs" aria-label="Steps">{STEPS.map((label, index) => <li key={label} className={`rounded-full border px-3 py-1 ${index === step ? "border-primary bg-primary/10 text-primary" : index < step ? "border-success/40 text-success" : "border-border text-muted-foreground"}`} aria-current={index === step ? "step" : undefined}>{index + 1}. {label}</li>)}</ol>
          <div className="py-2">
            {step === 0 && <section className="space-y-3">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid gap-2 sm:col-span-2"><Label>Employee</Label>
                  <Select value={employeeId} onValueChange={setEmployeeId}><SelectTrigger><SelectValue placeholder="Select an employee" /></SelectTrigger><SelectContent>{(employeesQuery.data ?? []).map((employee) => <SelectItem key={employee.id} value={employee.id}>{employee.name} · {employee.email}</SelectItem>)}</SelectContent></Select>
                  {employeesQuery.isError && <p className="text-xs text-destructive">Unable to load employees.</p>}
                </div>
                <div className="grid gap-2"><Label>Reporting manager</Label><Select value={managerUserId} onValueChange={setManagerUserId}><SelectTrigger aria-label="Reporting manager"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="none">No manager</SelectItem>{(managerOptionsQuery.data ?? []).filter((user) => user.email.toLowerCase() !== selectedEmployee?.email.toLowerCase()).map((user) => <SelectItem key={user.id} value={user.id}>{user.email}</SelectItem>)}</SelectContent></Select></div>
                <div className="grid gap-2"><Label>HR owner</Label><Input value={email ?? "Signed-in HR Admin"} readOnly /></div>
                <div className="grid gap-2"><Label htmlFor="pip-start">Start date</Label><Input id="pip-start" type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} /></div>
                <div className="grid gap-2"><Label htmlFor="pip-duration">Duration (days)</Label><div className="flex gap-2"><Input id="pip-duration" type="number" min={1} max={365} value={durationDays} onChange={(event) => setDurationDays(Number(event.target.value))} />{[30, 60, 90].map((days) => <Button key={days} type="button" size="sm" variant={durationDays === days ? "default" : "outline"} onClick={() => setDurationDays(days)}>{days}</Button>)}</div></div>
                <div className="grid gap-2"><Label htmlFor="pip-end">End date</Label><Input id="pip-end" type="date" value={pipEndDate(startDate, durationDays)} readOnly /></div>
                <div className="grid gap-2"><Label htmlFor="pip-frequency">Review frequency (days)</Label><Input id="pip-frequency" type="number" min={1} max={365} value={reviewFrequencyDays} onChange={(event) => setReviewFrequencyDays(Number(event.target.value))} /></div>
              </div>
            </section>}
            {step === 1 && <section className="space-y-3">
              <div className="grid gap-4">
                <div className="space-y-2">
                  <MultiSelect id="pip-focus" label="Focus areas" placeholder="Select focus areas" options={FOCUS_AREA_OPTIONS} value={focusAreas} onChange={setFocusAreas} limit={FOCUS_AREA_LIMIT} hint={`Select up to ${FOCUS_AREA_LIMIT} focus areas.`} />
                  {focusAreas.includes(OTHER_OPTION) && <div className="grid gap-2"><Label htmlFor="pip-focus-other">Custom focus area</Label><Input id="pip-focus-other" maxLength={FOCUS_AREA_MAX_LENGTH} value={focusOther} onChange={(event) => setFocusOther(event.target.value)} placeholder="Describe the focus area" /></div>}
                </div>
                <div className="space-y-2">
                  <SearchableSelect id="pip-concerns" label="Reason" placeholder="Select a reason" options={REASON_OPTIONS} value={reason} onChange={setReason} />
                  {reason === OTHER_OPTION && <div className="grid gap-2"><Label htmlFor="pip-concerns-other">Custom reason</Label><Textarea id="pip-concerns-other" rows={3} value={reasonOther} onChange={(event) => setReasonOther(event.target.value)} placeholder="Describe the reason for this plan" /></div>}
                </div>
                <div className="space-y-2">
                  <MultiSelect id="pip-support" label="Support provided" placeholder="Select support provided" options={SUPPORT_OPTIONS} value={supportProvided} onChange={setSupportProvided} />
                  {supportProvided.includes(OTHER_OPTION) && <div className="grid gap-2"><Label htmlFor="pip-support-other">Custom support</Label><Input id="pip-support-other" value={supportOther} onChange={(event) => setSupportOther(event.target.value)} placeholder="Describe the support provided" /></div>}
                </div>
                <div className="space-y-2">
                  <SearchableSelect id="pip-consequences" label="If goals are not met" placeholder="Select an outcome" options={CONSEQUENCE_OPTIONS} value={consequences} onChange={setConsequences} />
                  {consequences === OTHER_OPTION && <div className="grid gap-2"><Label htmlFor="pip-consequences-other">Custom outcome</Label><Textarea id="pip-consequences-other" rows={2} value={consequencesOther} onChange={(event) => setConsequencesOther(event.target.value)} placeholder="Describe the outcome if goals are not met" /></div>}
                </div>
              </div>
            </section>}
            {step === 2 && <section className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="text-sm font-semibold">Goals and success measures</h3><p className="text-xs text-muted-foreground">At least one complete goal is required before publishing.</p></div><div className="flex flex-wrap items-center gap-3"><span className={cn("text-xs font-medium tabular-nums", weightsOk ? "text-success" : "text-destructive")}>Total weight: {weightTotal}%</span><Button type="button" size="sm" variant="outline" onClick={() => setGoals((current) => [...current, blankGoal(Math.max(0, 100 - current.reduce((sum, goal) => sum + goal.weight, 0)))])}><Plus className="mr-1 h-4 w-4" />Add goal</Button></div></div>
              {goals.map((goal, index) => <div key={index} className="grid gap-3 rounded-md border border-border p-3 sm:grid-cols-2">
                <div className="grid gap-2">
                  <SearchableSelect id={`goal-${index}-title`} label={`Goal ${index + 1}`} placeholder="Select a goal" options={GOAL_TITLE_OPTIONS} value={goal.titleOption} onChange={(value) => applyGoalTitle(setGoals, index, value)} />
                  {goal.titleOption === OTHER_OPTION && <Input aria-label={`Goal ${index + 1} custom title`} value={goal.title} onChange={(event) => patchGoal(setGoals, index, "title", event.target.value)} placeholder="Enter a custom goal title" />}
                </div>
                <div className="grid gap-2">
                  {goal.titleOption === OTHER_OPTION
                    ? <><Label htmlFor={`goal-${index}-kpi`}>KPI</Label><Input id={`goal-${index}-kpi`} value={goal.kpi} onChange={(event) => patchGoal(setGoals, index, "kpi", event.target.value)} placeholder="Enter a custom KPI" /></>
                    : <>
                      <SearchableSelect id={`goal-${index}-kpi`} label="KPI" placeholder={goal.titleOption ? "Select a KPI" : "Select a goal first"} options={kpiOptionsFor(goal.titleOption)} value={goal.kpiOption} onChange={(value) => applyGoalKpi(setGoals, index, value)} disabled={!goal.titleOption} />
                      {goal.kpiOption === OTHER_OPTION && <Input aria-label={`Goal ${index + 1} custom KPI`} value={goal.kpi} onChange={(event) => patchGoal(setGoals, index, "kpi", event.target.value)} placeholder="Enter a custom KPI" />}
                    </>}
                </div>
                <div className="grid gap-2"><Label>Target</Label><Input value={goal.target} onChange={(event) => patchGoal(setGoals, index, "target", event.target.value)} placeholder="Enter a measurable expected result, e.g. Complete at least 90% of assigned tasks on time." /></div>
                <div className="grid gap-2"><Label>Weight (%)</Label><Input type="number" min={0} max={100} value={goal.weight} onChange={(event) => patchGoal(setGoals, index, "weight", Number(event.target.value))} /></div>
                <div className="grid gap-2"><Label>Due date</Label><Input type="date" value={goal.dueDate} onChange={(event) => patchGoal(setGoals, index, "dueDate", event.target.value)} /></div>
                <div className="grid gap-2"><Label>Supporting evidence</Label><Input value={goal.evidence} onChange={(event) => patchGoal(setGoals, index, "evidence", event.target.value)} placeholder="Add a document reference, report link or evidence description." /></div>
                <div className="grid gap-2 sm:col-span-2"><Label>Description</Label><Textarea rows={2} value={goal.description} onChange={(event) => patchGoal(setGoals, index, "description", event.target.value)} placeholder="Provide additional details about the expected improvement." /></div>
                {goals.length > 1 && <div className="sm:col-span-2"><Button type="button" variant="ghost" size="sm" onClick={() => setGoals((current) => current.filter((_, goalIndex) => goalIndex !== index))}>Remove goal</Button></div>}
              </div>)}
            </section>}
          </div>
          <DialogFooter className="items-center gap-2 sm:justify-between">
            <p className={`text-xs ${step < 2 ? "text-muted-foreground" : weightsOk && goalsComplete ? "text-success" : "text-destructive"}`}>{step < 2 ? `Step ${step + 1} of ${STEPS.length}` : !goalsComplete ? "Each goal needs a title, KPI and target" : filledGoals.length ? `Weights total ${weightTotal}%${weightsOk ? "" : " (must be 100%)"}` : "Add a goal to publish"}</p>
            <div className="flex flex-wrap gap-2">
              {step === 0 ? <Button variant="ghost" onClick={() => setCreateOpen(false)}>Cancel</Button> : <Button variant="ghost" onClick={() => setStep(step - 1)}>Back</Button>}
              {step < 2 ? <Button onClick={() => setStep(step + 1)} disabled={!stepValid[step]}>Next</Button> : <>
                <Button variant="outline" onClick={() => submitCreate(false)} disabled={createMutation.isPending || !stepValid.every(Boolean)}>{createMutation.isPending ? "Saving…" : "Save as draft"}</Button>
                <Button onClick={() => submitCreate(true)} disabled={createMutation.isPending || !stepValid.every(Boolean) || filledGoals.length === 0}>Publish PIP</Button>
              </>}
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function patchGoal<T extends GoalDraft, K extends keyof GoalDraft>(setGoals: React.Dispatch<React.SetStateAction<T[]>>, index: number, key: K, value: GoalDraft[K]) {
  setGoals((current) => current.map((goal, goalIndex) => goalIndex === index ? { ...goal, [key]: value } : goal));
}

// Choosing a goal resets a KPI that no longer measures it, so the two can never disagree.
function applyGoalTitle(setGoals: React.Dispatch<React.SetStateAction<GoalDraft[]>>, index: number, option: string) {
  setGoals((current) => current.map((goal, goalIndex) => {
    if (goalIndex !== index || option === goal.titleOption) return goal;
    if (option === OTHER_OPTION) return { ...goal, titleOption: OTHER_OPTION, title: "", kpiOption: OTHER_OPTION, kpi: "" };
    const keepKpi = goal.kpiOption !== "" && kpiOptionsFor(option).includes(goal.kpiOption);
    return { ...goal, titleOption: option, title: option, ...(keepKpi ? {} : { kpiOption: "", kpi: "" }) };
  }));
}

function applyGoalKpi(setGoals: React.Dispatch<React.SetStateAction<GoalDraft[]>>, index: number, option: string) {
  setGoals((current) => current.map((goal, goalIndex) => {
    if (goalIndex !== index || option === goal.kpiOption) return goal;
    return { ...goal, kpiOption: option, kpi: option === OTHER_OPTION ? "" : option };
  }));
}

function statusLabel(status: PipStatus) {
  return status.charAt(0).toUpperCase() + status.slice(1);
}

// Searchable multi-select built from the existing Popover + Command primitives.
function MultiSelect({ id, label, placeholder, options, value, onChange, limit, hint }: {
  id: string;
  label: string;
  placeholder: string;
  options: readonly string[];
  value: string[];
  onChange: (next: string[]) => void;
  limit?: number;
  hint?: string;
}) {
  const [open, setOpen] = useState(false);
  const atLimit = limit !== undefined && value.length >= limit;
  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      <Popover open={open} onOpenChange={setOpen} modal>
        <PopoverTrigger asChild>
          <Button id={id} type="button" variant="outline" role="combobox" aria-expanded={open} className="w-full justify-between font-normal">
            <span className={cn("truncate", !value.length && "text-muted-foreground")}>{value.length ? `${value.length} selected` : placeholder}</span>
            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-(--radix-popover-trigger-width) p-0">
          <Command>
            <CommandInput placeholder="Search…" />
            <CommandList>
              <CommandEmpty>No match found.</CommandEmpty>
              <CommandGroup>
                {options.map((option) => {
                  const selected = value.includes(option);
                  return (
                    <CommandItem key={option} value={option} disabled={!selected && atLimit} onSelect={() => onChange(selected ? value.filter((item) => item !== option) : [...value, option])}>
                      <Check className={cn("mr-2 h-4 w-4 text-primary", selected ? "opacity-100" : "opacity-0")} />
                      <span className="truncate">{option}</span>
                    </CommandItem>
                  );
                })}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      {value.length > 0 && <div className="flex flex-wrap gap-1">
        {value.map((item) => <Badge key={item} variant="secondary" className="gap-1 bg-primary/10 text-primary">
          <span className="max-w-64 truncate">{item}</span>
          <button type="button" aria-label={`Remove ${item}`} className="rounded-sm transition-colors hover:text-destructive" onClick={() => onChange(value.filter((entry) => entry !== item))}><X className="h-3 w-3" /></button>
        </Badge>)}
      </div>}
      {(hint || atLimit) && <p className="text-xs text-muted-foreground">{atLimit && limit !== undefined ? `Maximum ${limit} selected.` : hint}</p>}
    </div>
  );
}

// Searchable single-select built from the same primitives.
function SearchableSelect({ id, label, placeholder, options, value, onChange, disabled = false }: {
  id: string;
  label: string;
  placeholder: string;
  options: readonly string[];
  value: string;
  onChange: (next: string) => void;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      <Popover open={open} onOpenChange={setOpen} modal>
        <PopoverTrigger asChild>
          <Button id={id} type="button" variant="outline" role="combobox" aria-expanded={open} disabled={disabled} className="w-full justify-between font-normal">
            <span className={cn("truncate text-left", !value && "text-muted-foreground")}>{value || placeholder}</span>
            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-(--radix-popover-trigger-width) p-0">
          <Command>
            <CommandInput placeholder="Search…" />
            <CommandList>
              <CommandEmpty>No match found.</CommandEmpty>
              <CommandGroup>
                {options.map((option) => <CommandItem key={option} value={option} onSelect={() => { onChange(option); setOpen(false); }}>
                  <Check className={cn("mr-2 h-4 w-4 text-primary", value === option ? "opacity-100" : "opacity-0")} />
                  <span className="truncate">{option}</span>
                </CommandItem>)}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </div>
  );
}
