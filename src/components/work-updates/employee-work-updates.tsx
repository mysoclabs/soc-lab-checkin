import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useRef, useState } from "react";
import { format, parseISO } from "date-fns";
import { CalendarIcon, ClipboardList, Eye, GitBranch, Loader2, Send } from "lucide-react";
import { toast } from "sonner";
import {
  BranchDeclarationBadge,
  WorkUpdateDetailsDialog,
  type WorkUpdateRow,
} from "@/components/work-updates/work-update-ui";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { useUserRole } from "@/hooks/use-role";
import { supabase } from "@/integrations/supabase/client";
import { createWorkUpdate } from "@/lib/work-updates.functions";
import {
  WORK_DESCRIPTION_MAX,
  WORK_UPDATE_WEBSITES,
  firstWorkUpdateError,
  formatWorkDate,
  formatWorkUpdateSubmitted,
  validateWorkUpdate,
  workUpdateToday,
  workUpdateWebsiteLabel,
  type WorkUpdateErrors,
  type WorkUpdateWebsite,
} from "@/lib/work-updates";
import { cn } from "@/lib/utils";

const DESCRIPTION_PLACEHOLDER =
  "Describe the tasks you completed, features you implemented, issues you fixed, testing performed, or anything else you worked on today...";

export function EmployeeWorkUpdates() {
  const { email, userId } = useUserRole();
  const queryClient = useQueryClient();
  const createWorkUpdateFn = useServerFn(createWorkUpdate);
  const today = workUpdateToday();
  const todayDate = parseISO(today);

  const [workDate, setWorkDate] = useState<Date>(() => new Date());
  const [website, setWebsite] = useState("");
  const [description, setDescription] = useState("");
  const [branchPushed, setBranchPushed] = useState<"" | "yes" | "no">("");
  const [branchName, setBranchName] = useState("");
  const [errors, setErrors] = useState<WorkUpdateErrors>({});
  const [detailRow, setDetailRow] = useState<WorkUpdateRow | null>(null);
  // Guards against a second submit while the first one is still in flight (double click / Enter).
  const submittingRef = useRef(false);

  const { data: employee } = useQuery({
    queryKey: ["work-updates-employee", email],
    enabled: !!email,
    queryFn: async () => {
      const { data } = await supabase
        .from("students")
        .select("id, name, student_id")
        .eq("email", email!)
        .maybeSingle();
      return data;
    },
  });

  const { data: updates, isLoading } = useQuery({
    queryKey: ["my-work-updates", userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("work_updates")
        .select("*")
        .eq("employee_user_id", userId!)
        .order("work_date", { ascending: false })
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as WorkUpdateRow[];
    },
  });

  const resetForm = () => {
    setWorkDate(new Date());
    setWebsite("");
    setDescription("");
    setBranchPushed("");
    setBranchName("");
    setErrors({});
  };

  const submitMutation = useMutation({
    mutationFn: async () => {
      const draft = {
        workDate: format(workDate, "yyyy-MM-dd"),
        website,
        workDescription: description,
        branchPushed: branchPushed === "" ? null : branchPushed === "yes",
        branchName,
      };
      const fieldErrors = validateWorkUpdate(draft, today);
      setErrors(fieldErrors);
      const firstError = firstWorkUpdateError(fieldErrors);
      if (firstError) throw new Error(firstError);
      return createWorkUpdateFn({
        data: {
          workDate: draft.workDate,
          website: website as WorkUpdateWebsite,
          workDescription: description.trim(),
          branchPushed: branchPushed === "yes",
          branchName: branchPushed === "yes" ? branchName.trim() : null,
        },
      });
    },
    onSuccess: () => {
      toast.success("Work update submitted");
      resetForm();
      queryClient.invalidateQueries({ queryKey: ["my-work-updates"] });
    },
    onError: (error: Error) => toast.error(error.message),
    onSettled: () => {
      submittingRef.current = false;
    },
  });

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submittingRef.current || submitMutation.isPending) return;
    submittingRef.current = true;
    submitMutation.mutate();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
          <ClipboardList className="h-6 w-6 text-primary" /> Work Updates
        </h1>
        <p className="text-sm text-muted-foreground">
          Record the work you completed each day and review your submissions.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Send className="h-4 w-4 text-primary" /> Submit Work Update
          </CardTitle>
          <CardDescription>One submission covers one website for one day.</CardDescription>
        </CardHeader>
        <CardContent>
          {!employee && (
            <div className="mb-4 rounded-md border border-border bg-muted/40 p-3 text-sm text-muted-foreground">
              Your email isn't linked to an employee record yet. Ask an admin to add you before
              submitting work updates.
            </div>
          )}
          <form className="space-y-5" onSubmit={handleSubmit} noValidate>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="work-update-date">Date</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      id="work-update-date"
                      type="button"
                      variant="outline"
                      className={cn(
                        "w-full justify-start text-left font-normal",
                        !workDate && "text-muted-foreground",
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {workDate ? format(workDate, "PP") : "Pick a date"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={workDate}
                      onSelect={(date) => date && setWorkDate(date)}
                      disabled={{ after: todayDate }}
                      initialFocus
                      className="pointer-events-auto p-3"
                    />
                  </PopoverContent>
                </Popover>
                {errors.workDate && <p className="text-xs text-destructive">{errors.workDate}</p>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="work-update-website">Website / Project</Label>
                <Select
                  value={website}
                  onValueChange={(value) => {
                    setWebsite(value);
                    setErrors((previous) => ({ ...previous, website: undefined }));
                  }}
                >
                  <SelectTrigger id="work-update-website">
                    <SelectValue placeholder="Select website" />
                  </SelectTrigger>
                  <SelectContent>
                    {WORK_UPDATE_WEBSITES.map((option) => (
                      <SelectItem key={option} value={option}>
                        {option}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.website && <p className="text-xs text-destructive">{errors.website}</p>}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="work-update-description">Work Description / Today's Updates</Label>
              <Textarea
                id="work-update-description"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                rows={6}
                maxLength={WORK_DESCRIPTION_MAX}
                placeholder={DESCRIPTION_PLACEHOLDER}
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                {errors.workDescription ? (
                  <p className="text-xs text-destructive">{errors.workDescription}</p>
                ) : (
                  <span />
                )}
                <p className="text-xs text-muted-foreground">
                  {description.length}/{WORK_DESCRIPTION_MAX}
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Did you create a new Git branch and push your changes?</Label>
              <RadioGroup
                value={branchPushed}
                onValueChange={(value) => {
                  const next = value as "yes" | "no";
                  setBranchPushed(next);
                  if (next === "no") setBranchName("");
                  setErrors((previous) => ({
                    ...previous,
                    branchPushed: undefined,
                    branchName: undefined,
                  }));
                }}
                className="flex flex-wrap gap-6 pt-1"
              >
                <div className="flex items-center gap-2">
                  <RadioGroupItem value="yes" id="work-update-branch-yes" />
                  <Label htmlFor="work-update-branch-yes" className="font-normal">
                    Yes
                  </Label>
                </div>
                <div className="flex items-center gap-2">
                  <RadioGroupItem value="no" id="work-update-branch-no" />
                  <Label htmlFor="work-update-branch-no" className="font-normal">
                    No
                  </Label>
                </div>
              </RadioGroup>
              {errors.branchPushed && (
                <p className="text-xs text-destructive">{errors.branchPushed}</p>
              )}
            </div>

            {branchPushed === "yes" && (
              <div className="space-y-2">
                <Label htmlFor="work-update-branch-name">Branch Name</Label>
                <Input
                  id="work-update-branch-name"
                  value={branchName}
                  onChange={(event) => setBranchName(event.target.value)}
                  placeholder="feature/work-updates"
                  autoComplete="off"
                  className="font-mono"
                />
                {errors.branchName && (
                  <p className="text-xs text-destructive">{errors.branchName}</p>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <Button type="submit" disabled={submitMutation.isPending || !employee}>
                {submitMutation.isPending ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Send className="mr-2 h-4 w-4" />
                )}
                Submit Work Update
              </Button>
              <p className="text-xs text-muted-foreground">
                Your update is saved against your signed-in account.
              </p>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <GitBranch className="h-4 w-4 text-primary" /> My Submitted Updates
          </CardTitle>
          <CardDescription>
            {updates?.length ?? 0} submission{(updates?.length ?? 0) === 1 ? "" : "s"} so far.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Table className="min-w-[820px]">
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Website</TableHead>
                <TableHead>Work Description</TableHead>
                <TableHead>Branch Pushed</TableHead>
                <TableHead>Branch Name</TableHead>
                <TableHead>Submitted</TableHead>
                <TableHead className="text-right">Details</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-muted-foreground">
                    Loading…
                  </TableCell>
                </TableRow>
              ) : !updates?.length ? (
                <TableRow>
                  <TableCell colSpan={7} className="py-10 text-center text-muted-foreground">
                    No work updates yet. Your first submission will appear here.
                  </TableCell>
                </TableRow>
              ) : (
                updates.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="whitespace-nowrap">
                      {formatWorkDate(row.work_date)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      {workUpdateWebsiteLabel(row.website)}
                    </TableCell>
                    <TableCell className="max-w-xs">
                      <span className="line-clamp-2 text-muted-foreground">
                        {row.work_description}
                      </span>
                    </TableCell>
                    <TableCell>
                      <BranchDeclarationBadge pushed={row.branch_pushed} />
                    </TableCell>
                    <TableCell
                      className="max-w-[14rem] truncate font-mono text-xs"
                      title={row.branch_name ?? undefined}
                    >
                      {row.branch_pushed ? (row.branch_name ?? "—") : "—"}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-muted-foreground">
                      {formatWorkUpdateSubmitted(row.created_at)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => setDetailRow(row)}
                      >
                        <Eye className="mr-2 h-4 w-4" /> View
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <WorkUpdateDetailsDialog
        row={detailRow}
        onOpenChange={(open) => !open && setDetailRow(null)}
      />
    </div>
  );
}
