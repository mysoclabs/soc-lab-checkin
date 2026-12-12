import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { Database } from "@/integrations/supabase/types";
import {
  formatWorkDate,
  formatWorkUpdateSubmitted,
  workUpdateWebsiteLabel,
} from "@/lib/work-updates";
import { cn } from "@/lib/utils";

export type WorkUpdateRow = Database["public"]["Tables"]["work_updates"]["Row"];

/** The employee's own declaration, shown as recorded — the app never verifies GitHub itself. */
export function BranchDeclarationBadge({ pushed }: { pushed: boolean }) {
  return (
    <Badge
      variant="secondary"
      className={cn(pushed ? "bg-success/15 text-success" : "bg-muted text-muted-foreground")}
    >
      {pushed ? "Yes" : "No"}
    </Badge>
  );
}

function Detail({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs uppercase tracking-wide text-muted-foreground">{label}</dt>
      <dd className={cn("mt-1 break-words", mono && "font-mono text-xs sm:text-sm")}>{value}</dd>
    </div>
  );
}

export function WorkUpdateDetailsDialog({
  row,
  onOpenChange,
  showEmployee = false,
}: {
  row: WorkUpdateRow | null;
  onOpenChange: (open: boolean) => void;
  showEmployee?: boolean;
}) {
  return (
    <Dialog open={!!row} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Work update details</DialogTitle>
          <DialogDescription>
            {row
              ? `${showEmployee ? `${row.employee_name} · ` : ""}${formatWorkDate(row.work_date)} · ${workUpdateWebsiteLabel(row.website)}`
              : ""}
          </DialogDescription>
        </DialogHeader>
        {row && (
          <div className="space-y-4 text-sm">
            <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {showEmployee && <Detail label="Employee" value={row.employee_name} />}
              {showEmployee && row.employee_code && (
                <Detail label="Employee ID" value={row.employee_code} mono />
              )}
              <Detail label="Work date" value={formatWorkDate(row.work_date)} />
              <Detail label="Website / Project" value={workUpdateWebsiteLabel(row.website)} />
              <Detail label="Branch pushed" value={row.branch_pushed ? "Yes" : "No"} />
              {row.branch_pushed && (
                <Detail label="Branch name" value={row.branch_name ?? "—"} mono />
              )}
              <Detail label="Submitted" value={formatWorkUpdateSubmitted(row.created_at)} />
            </dl>
            <div className="space-y-1">
              <p className="text-xs uppercase tracking-wide text-muted-foreground">
                Work description
              </p>
              <p className="whitespace-pre-wrap break-words rounded-md border border-border bg-muted/30 p-3 leading-relaxed">
                {row.work_description}
              </p>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
