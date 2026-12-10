import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { ClipboardList, Eye, Filter, GitBranch, Inbox, Search, Users } from "lucide-react";
import {
  BranchDeclarationBadge,
  WorkUpdateDetailsDialog,
  type WorkUpdateRow,
} from "@/components/work-updates/work-update-ui";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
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
import { supabase } from "@/integrations/supabase/client";
import {
  WORK_UPDATE_WEBSITES,
  formatWorkDate,
  formatWorkUpdateSubmitted,
  workUpdateToday,
} from "@/lib/work-updates";

export function AdminWorkUpdates() {
  const today = workUpdateToday();
  const [search, setSearch] = useState("");
  const [filterWebsite, setFilterWebsite] = useState("all");
  const [filterDate, setFilterDate] = useState("");
  const [filterBranch, setFilterBranch] = useState("all");
  const [detailRow, setDetailRow] = useState<WorkUpdateRow | null>(null);

  // RLS returns every submission to Super Admin and HR Admin; newest submissions first.
  const { data: updates, isLoading } = useQuery({
    queryKey: ["all-work-updates"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("work_updates")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as WorkUpdateRow[];
    },
  });

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return (updates ?? []).filter((row) => {
      if (filterWebsite !== "all" && row.website !== filterWebsite) return false;
      if (filterDate && row.work_date !== filterDate) return false;
      if (filterBranch !== "all" && row.branch_pushed !== (filterBranch === "yes")) return false;
      if (!query) return true;
      return (
        row.employee_name.toLowerCase().includes(query) ||
        (row.employee_code ?? "").toLowerCase().includes(query) ||
        row.employee_email.toLowerCase().includes(query)
      );
    });
  }, [updates, search, filterWebsite, filterDate, filterBranch]);

  const counts = {
    total: updates?.length ?? 0,
    employees: new Set((updates ?? []).map((row) => row.employee_user_id)).size,
    branchPushed: (updates ?? []).filter((row) => row.branch_pushed).length,
    today: (updates ?? []).filter((row) => row.work_date === today).length,
  };

  const hasFilters =
    !!search.trim() || filterWebsite !== "all" || !!filterDate || filterBranch !== "all";

  const clearFilters = () => {
    setSearch("");
    setFilterWebsite("all");
    setFilterDate("");
    setFilterBranch("all");
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
          <ClipboardList className="h-6 w-6 text-primary" /> Work Updates
        </h1>
        <p className="text-sm text-muted-foreground">
          Daily work submitted by employees, newest submissions first.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-6">
            <p className="text-sm text-muted-foreground">Total Updates</p>
            <p className="mt-2 text-3xl font-semibold tabular-nums">{counts.total}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <p className="text-sm text-muted-foreground">Employees Reporting</p>
            <p className="mt-2 text-3xl font-semibold tabular-nums">{counts.employees}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <p className="text-sm text-muted-foreground">Branch Pushed</p>
            <p className="mt-2 text-3xl font-semibold text-success tabular-nums">
              {counts.branchPushed}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <p className="text-sm text-muted-foreground">Submitted Today</p>
            <p className="mt-2 text-3xl font-semibold text-primary tabular-nums">{counts.today}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="flex flex-wrap items-end gap-3 p-4">
          <div className="relative w-full max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by employee name or ID…"
              className="pl-9"
              aria-label="Search work updates by employee name or ID"
            />
          </div>
          <Select value={filterWebsite} onValueChange={setFilterWebsite}>
            <SelectTrigger className="w-44" aria-label="Filter by website">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All websites</SelectItem>
              {WORK_UPDATE_WEBSITES.map((website) => (
                <SelectItem key={website} value={website}>
                  {website}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Input
            type="date"
            value={filterDate}
            onChange={(event) => setFilterDate(event.target.value)}
            className="w-auto"
            aria-label="Filter by work date"
          />
          <Select value={filterBranch} onValueChange={setFilterBranch}>
            <SelectTrigger className="w-40" aria-label="Filter by branch pushed">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Any branch</SelectItem>
              <SelectItem value="yes">Branch pushed: Yes</SelectItem>
              <SelectItem value="no">Branch pushed: No</SelectItem>
            </SelectContent>
          </Select>
          {hasFilters && (
            <Button type="button" variant="ghost" onClick={clearFilters}>
              <Filter className="mr-2 h-4 w-4" /> Clear
            </Button>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Users className="h-4 w-4 text-primary" /> Employee Submissions
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Showing {filtered.length} of {counts.total} update{counts.total === 1 ? "" : "s"}.
          </p>
        </CardHeader>
        <CardContent className="p-0">
          <Table className="min-w-[960px]">
            <TableHeader>
              <TableRow>
                <TableHead>Employee</TableHead>
                <TableHead>Work Date</TableHead>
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
                  <TableCell colSpan={8} className="text-center text-muted-foreground">
                    Loading…
                  </TableCell>
                </TableRow>
              ) : !filtered.length ? (
                <TableRow>
                  <TableCell colSpan={8} className="py-12">
                    <div className="flex flex-col items-center gap-2 text-center">
                      <Inbox className="h-8 w-8 text-muted-foreground" aria-hidden="true" />
                      <p className="font-medium">
                        {counts.total ? "No updates match these filters" : "No work updates yet"}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {counts.total
                          ? "Try a different employee, website, date or branch filter."
                          : "Employee submissions will appear here as soon as they are saved."}
                      </p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell>
                      <div className="font-medium">{row.employee_name}</div>
                      {row.employee_code && (
                        <div className="font-mono text-xs text-muted-foreground">
                          {row.employee_code}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      {formatWorkDate(row.work_date)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">{row.website}</TableCell>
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
                      {row.branch_pushed ? (
                        <span className="inline-flex items-center gap-1">
                          <GitBranch className="h-3 w-3" />
                          {row.branch_name ?? "—"}
                        </span>
                      ) : (
                        "—"
                      )}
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
        showEmployee
      />
    </div>
  );
}
