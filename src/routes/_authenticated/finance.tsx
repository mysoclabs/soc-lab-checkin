import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { RoleGuard } from "@/components/role-guard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList,
} from "@/components/ui/command";
import { cn } from "@/lib/utils";
import { downloadInvoicePdf, type InvoicePdfData } from "@/lib/invoice-pdf";
import { toast } from "sonner";
import {
  Wallet, Plus, TrendingUp, TrendingDown, DollarSign, FileText, Receipt, Users as UsersIcon, Download, Pencil,
  Check, ChevronsUpDown, Loader2, FileDown,
} from "lucide-react";
import { format } from "date-fns";

export const Route = createFileRoute("/_authenticated/finance")({
  head: () => ({ meta: [{ title: "Finance · MySocLabs" }] }),
  component: () => (
    <RoleGuard allow={["super_admin", "founder", "finance"]}>
      <FinancePage />
    </RoleGuard>
  ),
});

// ---- shared helpers ----
const fmt = (n: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n || 0);

const EXPENSE_CATEGORIES = [
  { value: "office_rent", label: "Office Rent" },
  { value: "electricity", label: "Electricity" },
  { value: "internet", label: "Internet" },
  { value: "software", label: "Software Licenses" },
  { value: "misc", label: "Miscellaneous" },
  { value: "gst", label: "GST" },
];
const REVENUE_SOURCES = [
  { value: "client", label: "Client Payment" },
  { value: "blueteamers", label: "Blueteamers Revenue" },
  { value: "mysoc_labs", label: "MySocLabs Revenue" },
];

const db = supabase as any;

function exportCsv(name: string, rows: Record<string, unknown>[]) {
  if (!rows.length) return toast.info("No rows to export");
  const cols = Object.keys(rows[0]);
  const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const csv = [cols.join(","), ...rows.map((r) => cols.map((c) => esc(r[c])).join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = `${name}-${format(new Date(), "yyyyMMdd")}.csv`; a.click();
  URL.revokeObjectURL(url);
}

function FinancePage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
          <Wallet className="h-6 w-6 text-primary" /> Finance Panel
        </h1>
        <p className="text-sm text-muted-foreground">Payroll, expenses, revenue, invoices, and reports.</p>
      </div>

      <Tabs defaultValue="dashboard" className="space-y-4">
        <TabsList className="grid grid-cols-3 sm:grid-cols-6">
          <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
          <TabsTrigger value="payroll">Payroll</TabsTrigger>
          <TabsTrigger value="expenses">Expenses</TabsTrigger>
          <TabsTrigger value="revenue">Revenue</TabsTrigger>
          <TabsTrigger value="invoices">Invoices</TabsTrigger>
          <TabsTrigger value="reports">Reports</TabsTrigger>
        </TabsList>
        <TabsContent value="dashboard"><DashboardTab /></TabsContent>
        <TabsContent value="payroll"><PayrollTab /></TabsContent>
        <TabsContent value="expenses"><ExpensesTab /></TabsContent>
        <TabsContent value="revenue"><RevenueTab /></TabsContent>
        <TabsContent value="invoices"><InvoicesTab /></TabsContent>
        <TabsContent value="reports"><ReportsTab /></TabsContent>
      </Tabs>
    </div>
  );
}

// ============ DASHBOARD ============
function DashboardTab() {
  const { data: revenues = [] } = useQuery({
    queryKey: ["fin-revenues"],
    queryFn: async () => (await db.from("revenues").select("*")).data ?? [],
  });
  const { data: expenses = [] } = useQuery({
    queryKey: ["fin-expenses"],
    queryFn: async () => (await db.from("expenses").select("*")).data ?? [],
  });
  const { data: payroll = [] } = useQuery({
    queryKey: ["fin-payroll"],
    queryFn: async () => (await db.from("payroll").select("*")).data ?? [],
  });
  const { data: invoices = [] } = useQuery({
    queryKey: ["fin-invoices"],
    queryFn: async () => (await db.from("invoices").select("*")).data ?? [],
  });

  const totalRevenue = revenues.reduce((s: number, r: any) => s + Number(r.amount), 0);
  const totalExpenses = expenses.reduce((s: number, r: any) => s + Number(r.amount), 0)
    + payroll.filter((p: any) => p.status === "paid").reduce((s: number, r: any) => s + Number(r.amount), 0);
  const profit = totalRevenue - totalExpenses;
  const pendingInvoices = invoices.filter((i: any) => i.status === "unpaid").reduce((s: number, r: any) => s + Number(r.amount), 0);
  const pendingPayroll = payroll.filter((p: any) => p.status === "pending");

  const stats = [
    { label: "Total Revenue", value: fmt(totalRevenue), icon: TrendingUp, color: "text-success" },
    { label: "Total Expenses", value: fmt(totalExpenses), icon: TrendingDown, color: "text-destructive" },
    { label: profit >= 0 ? "Profit" : "Loss", value: fmt(Math.abs(profit)), icon: DollarSign, color: profit >= 0 ? "text-success" : "text-destructive" },
    { label: "Pending Payments", value: fmt(pendingInvoices), icon: Receipt, color: "text-warning" },
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label}>
            <CardContent className="flex items-center justify-between p-4">
              <div>
                <p className="text-xs text-muted-foreground">{s.label}</p>
                <p className="text-2xl font-semibold mt-1">{s.value}</p>
              </div>
              <s.icon className={`h-8 w-8 ${s.color}`} />
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base flex items-center gap-2"><UsersIcon className="h-4 w-4" /> Upcoming Salary Payments</CardTitle></CardHeader>
        <CardContent>
          {pendingPayroll.length === 0 ? (
            <p className="text-sm text-muted-foreground">No pending salaries.</p>
          ) : (
            <Table>
              <TableHeader><TableRow><TableHead>Employee</TableHead><TableHead>Period</TableHead><TableHead className="text-right">Amount</TableHead></TableRow></TableHeader>
              <TableBody>
                {pendingPayroll.slice(0, 10).map((p: any) => (
                  <TableRow key={p.id}>
                    <TableCell>{p.employee_name}</TableCell>
                    <TableCell>{format(new Date(p.period_year, p.period_month - 1), "MMM yyyy")}</TableCell>
                    <TableCell className="text-right">{fmt(Number(p.amount))}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

// ============ PAYROLL ============
type EmployeeOption = {
  id: string;
  name: string;
  email: string;
};

type PayrollRecord = {
  id: string;
  employee_id: string | null;
  employee_name: string;
  employee_type: string;
  amount: number;
  period_month: number;
  period_year: number;
  status: string;
  paid_at: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

type PayrollEditForm = {
  id: string;
  employee_name: string;
  employee_type: string;
  amount: string;
  period_month: number;
  period_year: number;
  status: string;
  notes: string;
  paid_at: string | null;
};

const PAYROLL_STATUSES = [
  { value: "pending", label: "Pending" },
  { value: "paid", label: "Paid" },
];

function PayrollTab() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const now = new Date();
  const [form, setForm] = useState({
    employee_id: "", employee_name: "", employee_type: "employee", amount: "",
    period_month: now.getMonth() + 1, period_year: now.getFullYear(), notes: "",
  });
  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState<PayrollEditForm | null>(null);
  const [employeeOpen, setEmployeeOpen] = useState(false);

  const { data: rows = [], isLoading } = useQuery({
    queryKey: ["fin-payroll"],
    queryFn: async () =>
      ((await db.from("payroll").select("*").order("created_at", { ascending: false })).data ?? []) as PayrollRecord[],
  });

  const {
    data: employees = [],
    isLoading: employeesLoading,
    isError: employeesError,
    refetch: refetchEmployees,
  } = useQuery({
    queryKey: ["fin-employees"],
    enabled: open,
    queryFn: async () => {
      const { data, error } = await db.from("students").select("id, name, email").order("name");
      if (error) throw error;
      // students.id is unique; keep a guard so an employee can never appear twice.
      const seen = new Set<string>();
      return ((data ?? []) as EmployeeOption[]).filter((e) => {
        if (!e.id || seen.has(e.id)) return false;
        seen.add(e.id);
        return true;
      });
    },
  });

  const addM = useMutation({
    mutationFn: async () => {
      if (!form.employee_id) throw new Error("Select an employee before saving");
      if (!form.employee_name.trim()) throw new Error("Select a valid employee before saving");
      const { error } = await db.from("payroll").insert({
        employee_id: form.employee_id,
        employee_name: form.employee_name,
        employee_type: form.employee_type,
        amount: Number(form.amount),
        period_month: Number(form.period_month),
        period_year: Number(form.period_year),
        notes: form.notes || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Salary record added");
      setOpen(false);
      setEmployeeOpen(false);
      setForm((f) => ({ ...f, employee_id: "", employee_name: "", amount: "", notes: "" }));
      qc.invalidateQueries({ queryKey: ["fin-payroll"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const markPaid = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await db.from("payroll").update({ status: "paid", paid_at: new Date().toISOString() }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Marked as paid");
      qc.invalidateQueries({ queryKey: ["fin-payroll"] });
    },
  });

  const openEdit = (p: PayrollRecord) => {
    setEditForm({
      id: p.id,
      employee_name: p.employee_name ?? "",
      employee_type: p.employee_type ?? "employee",
      amount: p.amount != null ? String(p.amount) : "",
      period_month: Number(p.period_month),
      period_year: Number(p.period_year),
      status: p.status ?? "pending",
      notes: p.notes ?? "",
      paid_at: p.paid_at ?? null,
    });
    setEditOpen(true);
  };

  const updateM = useMutation({
    mutationFn: async (data: PayrollEditForm) => {
      const employeeName = data.employee_name.trim();
      const amount = Number(data.amount);
      if (!employeeName) throw new Error("Employee name is required");
      if (!Number.isFinite(amount) || amount <= 0) throw new Error("Enter a salary amount greater than 0");
      if (!Number.isInteger(data.period_month) || data.period_month < 1 || data.period_month > 12)
        throw new Error("Month must be between 1 and 12");
      if (!Number.isInteger(data.period_year) || data.period_year < 2000 || data.period_year > 2100)
        throw new Error("Enter a valid year");
      if (data.status !== "paid" && data.status !== "pending") throw new Error("Choose a valid payment status");

      // Update the existing row by its id - never insert a new one.
      const { data: updated, error } = await db
        .from("payroll")
        .update({
          employee_name: employeeName,
          employee_type: data.employee_type,
          amount,
          period_month: data.period_month,
          period_year: data.period_year,
          status: data.status,
          paid_at: data.status === "paid" ? data.paid_at ?? new Date().toISOString() : null,
          notes: data.notes.trim() || null,
        })
        .eq("id", data.id)
        .select("id");
      if (error) throw error;
      // RLS silently matches zero rows when the user is not allowed to edit.
      if (!updated || updated.length === 0)
        throw new Error("Could not update this payroll record. It may have been deleted or you may not have permission.");
    },
    onSuccess: () => {
      toast.success("Payroll record updated");
      setEditOpen(false);
      setEditForm(null);
      qc.invalidateQueries({ queryKey: ["fin-payroll"] });
    },
    onError: (e: Error) => toast.error(e.message || "Failed to update payroll record"),
  });

  const closeEdit = (next: boolean) => {
    if (!next && updateM.isPending) return;
    setEditOpen(next);
    if (!next) setEditForm(null);
  };

  const selectedEmployee = employees.find((e) => e.id === form.employee_id);

  const onAddDialogChange = (next: boolean) => {
    setOpen(next);
    if (!next) setEmployeeOpen(false);
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-base">Payroll Records</CardTitle>
        <Dialog open={open} onOpenChange={onAddDialogChange}>
          <DialogTrigger asChild><Button size="sm"><Plus className="mr-1 h-4 w-4" /> Add Salary</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Add Salary / Stipend</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div className="space-y-1">
                <Label htmlFor="add-employee">Employee Name</Label>
                <Popover open={employeeOpen} onOpenChange={setEmployeeOpen} modal>
                  <PopoverTrigger asChild>
                    <Button id="add-employee" type="button" variant="outline" role="combobox"
                      aria-expanded={employeeOpen} className="w-full justify-between font-normal">
                      <span className="min-w-0 text-left">
                        {form.employee_id && selectedEmployee ? (
                          <>
                            <span className="block truncate">{selectedEmployee.name}</span>
                            <span className="block truncate text-xs text-muted-foreground">{selectedEmployee.email}</span>
                          </>
                        ) : (
                          <span className="text-muted-foreground">Select employee…</span>
                        )}
                      </span>
                      <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent align="start" className="w-(--radix-popover-trigger-width) p-0">
                    <Command>
                      <CommandInput placeholder="Search by name or email…" />
                      <CommandList>
                        {employeesLoading ? (
                          <div className="flex items-center justify-center gap-2 py-6 text-sm text-muted-foreground">
                            <Loader2 className="h-4 w-4 animate-spin" /> Loading employees…
                          </div>
                        ) : employeesError ? (
                          <div className="space-y-2 px-3 py-4 text-center text-sm">
                            <p className="text-destructive">Could not load employees.</p>
                            <Button type="button" size="sm" variant="outline" onClick={() => refetchEmployees()}>Retry</Button>
                          </div>
                        ) : (
                          <>
                            <CommandEmpty>No employees found.</CommandEmpty>
                            <CommandGroup>
                              {employees.map((e) => (
                                <CommandItem
                                  key={e.id}
                                  value={`${e.name} ${e.email} ${e.id}`}
                                  onSelect={() => {
                                    setForm((f) => ({ ...f, employee_id: e.id, employee_name: e.name }));
                                    setEmployeeOpen(false);
                                  }}
                                >
                                  <Check className={cn("mr-2 h-4 w-4 text-primary", form.employee_id === e.id ? "opacity-100" : "opacity-0")} />
                                  <span className="min-w-0">
                                    <span className="block truncate">{e.name}</span>
                                    <span className="block truncate text-xs text-muted-foreground">{e.email}</span>
                                  </span>
                                </CommandItem>
                              ))}
                            </CommandGroup>
                          </>
                        )}
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1"><Label>Type</Label>
                  <Select value={form.employee_type} onValueChange={(v) => setForm({ ...form, employee_type: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="employee">Employee Salary</SelectItem>
                      <SelectItem value="intern">Intern Stipend</SelectItem>
                    </SelectContent>
                  </Select></div>
                <div className="space-y-1"><Label>Amount</Label>
                  <Input type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} /></div>
                <div className="space-y-1"><Label>Month</Label>
                  <Input type="number" min={1} max={12} value={form.period_month}
                    onChange={(e) => setForm({ ...form, period_month: Number(e.target.value) })} /></div>
                <div className="space-y-1"><Label>Year</Label>
                  <Input type="number" value={form.period_year}
                    onChange={(e) => setForm({ ...form, period_year: Number(e.target.value) })} /></div>
              </div>
              <div className="space-y-1"><Label>Notes</Label>
                <Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
            </div>
            <DialogFooter><Button onClick={() => addM.mutate()} disabled={addM.isPending || !form.employee_id}>Save</Button></DialogFooter>
          </DialogContent>
        </Dialog>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader><TableRow>
            <TableHead>Name</TableHead><TableHead>Type</TableHead><TableHead>Period</TableHead>
            <TableHead className="text-right">Amount</TableHead><TableHead>Status</TableHead>
            <TableHead>Edit</TableHead><TableHead></TableHead>
          </TableRow></TableHeader>
          <TableBody>
            {isLoading ? <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground">Loading…</TableCell></TableRow>
              : rows.length === 0 ? <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground">No records.</TableCell></TableRow>
              : rows.map((p: PayrollRecord) => (
                <TableRow key={p.id}>
                  <TableCell className="font-medium">{p.employee_name}</TableCell>
                  <TableCell className="capitalize">{p.employee_type}</TableCell>
                  <TableCell>{format(new Date(p.period_year, p.period_month - 1), "MMM yyyy")}</TableCell>
                  <TableCell className="text-right">{fmt(Number(p.amount))}</TableCell>
                  <TableCell>
                    <Badge variant="secondary" className={p.status === "paid" ? "bg-success/15 text-success" : "bg-warning/15 text-warning"}>
                      {p.status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Button size="sm" variant="outline" onClick={() => openEdit(p)}>
                      <Pencil className="mr-1 h-4 w-4" /> Edit
                    </Button>
                  </TableCell>
                  <TableCell>
                    {p.status === "pending" && <Button size="sm" variant="outline" onClick={() => markPaid.mutate(p.id)}>Mark Paid</Button>}
                  </TableCell>
                </TableRow>
              ))}
          </TableBody>
        </Table>
      </CardContent>

      <Dialog open={editOpen} onOpenChange={closeEdit}>
        <DialogContent>
          <DialogHeader><DialogTitle>Edit Payroll Record</DialogTitle></DialogHeader>
          {editForm && (
            <div className="space-y-3">
              <div className="space-y-1"><Label htmlFor="edit-employee-name">Employee Name</Label>
                <Input id="edit-employee-name" value={editForm.employee_name}
                  onChange={(e) => setEditForm({ ...editForm, employee_name: e.target.value })} /></div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1"><Label>Type</Label>
                  <Select value={editForm.employee_type} onValueChange={(v) => setEditForm({ ...editForm, employee_type: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="employee">Employee Salary</SelectItem>
                      <SelectItem value="intern">Intern Stipend</SelectItem>
                    </SelectContent>
                  </Select></div>
                <div className="space-y-1"><Label htmlFor="edit-amount">Amount</Label>
                  <Input id="edit-amount" type="number" min={0} step="0.01" value={editForm.amount}
                    onChange={(e) => setEditForm({ ...editForm, amount: e.target.value })} /></div>
                <div className="space-y-1"><Label htmlFor="edit-month">Month</Label>
                  <Input id="edit-month" type="number" min={1} max={12} value={editForm.period_month}
                    onChange={(e) => setEditForm({ ...editForm, period_month: Number(e.target.value) })} /></div>
                <div className="space-y-1"><Label htmlFor="edit-year">Year</Label>
                  <Input id="edit-year" type="number" min={2000} max={2100} value={editForm.period_year}
                    onChange={(e) => setEditForm({ ...editForm, period_year: Number(e.target.value) })} /></div>
                <div className="space-y-1"><Label>Payment Status</Label>
                  <Select value={editForm.status} onValueChange={(v) => setEditForm({ ...editForm, status: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {PAYROLL_STATUSES.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                    </SelectContent>
                  </Select></div>
              </div>
              <div className="space-y-1"><Label htmlFor="edit-notes">Notes</Label>
                <Textarea id="edit-notes" value={editForm.notes}
                  onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })} /></div>
            </div>
          )}
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => closeEdit(false)} disabled={updateM.isPending}>Cancel</Button>
            <Button onClick={() => editForm && updateM.mutate(editForm)} disabled={updateM.isPending || !editForm}>
              {updateM.isPending ? "Saving…" : "Save Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

// ============ EXPENSES ============
function ExpensesTab() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    category: "office_rent", amount: "", expense_date: format(new Date(), "yyyy-MM-dd"), notes: "",
  });

  const { data: rows = [] } = useQuery({
    queryKey: ["fin-expenses"],
    queryFn: async () => (await db.from("expenses").select("*").order("expense_date", { ascending: false })).data ?? [],
  });

  const addM = useMutation({
    mutationFn: async () => {
      const { error } = await db.from("expenses").insert({
        category: form.category, amount: Number(form.amount),
        expense_date: form.expense_date, notes: form.notes || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Expense added");
      setOpen(false);
      setForm({ ...form, amount: "", notes: "" });
      qc.invalidateQueries({ queryKey: ["fin-expenses"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const labelOf = (v: string) => EXPENSE_CATEGORIES.find((c) => c.value === v)?.label ?? v;

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-base">Expenses</CardTitle>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button size="sm"><Plus className="mr-1 h-4 w-4" /> Add Expense</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Add Expense</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div className="space-y-1"><Label>Category</Label>
                <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {EXPENSE_CATEGORIES.map((c) => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
                  </SelectContent>
                </Select></div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1"><Label>Amount</Label>
                  <Input type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} /></div>
                <div className="space-y-1"><Label>Date</Label>
                  <Input type="date" value={form.expense_date} onChange={(e) => setForm({ ...form, expense_date: e.target.value })} /></div>
              </div>
              <div className="space-y-1"><Label>Notes</Label>
                <Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
            </div>
            <DialogFooter><Button onClick={() => addM.mutate()} disabled={addM.isPending}>Save</Button></DialogFooter>
          </DialogContent>
        </Dialog>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader><TableRow>
            <TableHead>Date</TableHead><TableHead>Category</TableHead><TableHead>Notes</TableHead><TableHead className="text-right">Amount</TableHead>
          </TableRow></TableHeader>
          <TableBody>
            {rows.length === 0 ? <TableRow><TableCell colSpan={4} className="text-center text-muted-foreground">No expenses.</TableCell></TableRow>
              : rows.map((e: any) => (
                <TableRow key={e.id}>
                  <TableCell>{format(new Date(e.expense_date), "MMM d, yyyy")}</TableCell>
                  <TableCell>{labelOf(e.category)}</TableCell>
                  <TableCell className="text-muted-foreground text-sm">{e.notes ?? "—"}</TableCell>
                  <TableCell className="text-right">{fmt(Number(e.amount))}</TableCell>
                </TableRow>
              ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

// ============ REVENUE ============
function RevenueTab() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    source: "client", client_name: "", description: "", amount: "",
    revenue_date: format(new Date(), "yyyy-MM-dd"), status: "pending",
  });

  const { data: rows = [] } = useQuery({
    queryKey: ["fin-revenues"],
    queryFn: async () => (await db.from("revenues").select("*").order("revenue_date", { ascending: false })).data ?? [],
  });

  const addM = useMutation({
    mutationFn: async () => {
      const { error } = await db.from("revenues").insert({
        source: form.source, client_name: form.client_name || null, description: form.description || null,
        amount: Number(form.amount), revenue_date: form.revenue_date, status: form.status,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Revenue recorded");
      setOpen(false);
      setForm({ ...form, client_name: "", description: "", amount: "" });
      qc.invalidateQueries({ queryKey: ["fin-revenues"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const toggleStatus = useMutation({
    mutationFn: async (r: any) => {
      const { error } = await db.from("revenues").update({ status: r.status === "received" ? "pending" : "received" }).eq("id", r.id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["fin-revenues"] }),
  });

  const sourceLabel = (v: string) => REVENUE_SOURCES.find((s) => s.value === v)?.label ?? v;

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-base">Revenue</CardTitle>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button size="sm"><Plus className="mr-1 h-4 w-4" /> Add Revenue</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Add Revenue</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div className="space-y-1"><Label>Source</Label>
                <Select value={form.source} onValueChange={(v) => setForm({ ...form, source: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {REVENUE_SOURCES.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                  </SelectContent>
                </Select></div>
              <div className="space-y-1"><Label>Client / Description</Label>
                <Input value={form.client_name} onChange={(e) => setForm({ ...form, client_name: e.target.value })} /></div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1"><Label>Amount</Label>
                  <Input type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} /></div>
                <div className="space-y-1"><Label>Date</Label>
                  <Input type="date" value={form.revenue_date} onChange={(e) => setForm({ ...form, revenue_date: e.target.value })} /></div>
              </div>
              <div className="space-y-1"><Label>Status</Label>
                <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="received">Received</SelectItem>
                  </SelectContent>
                </Select></div>
            </div>
            <DialogFooter><Button onClick={() => addM.mutate()} disabled={addM.isPending}>Save</Button></DialogFooter>
          </DialogContent>
        </Dialog>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader><TableRow>
            <TableHead>Date</TableHead><TableHead>Source</TableHead><TableHead>Client</TableHead>
            <TableHead className="text-right">Amount</TableHead><TableHead>Status</TableHead>
          </TableRow></TableHeader>
          <TableBody>
            {rows.length === 0 ? <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground">No revenue records.</TableCell></TableRow>
              : rows.map((r: any) => (
                <TableRow key={r.id}>
                  <TableCell>{format(new Date(r.revenue_date), "MMM d, yyyy")}</TableCell>
                  <TableCell>{sourceLabel(r.source)}</TableCell>
                  <TableCell>{r.client_name ?? "—"}</TableCell>
                  <TableCell className="text-right">{fmt(Number(r.amount))}</TableCell>
                  <TableCell>
                    <Badge variant="secondary"
                      className={`cursor-pointer ${r.status === "received" ? "bg-success/15 text-success" : "bg-warning/15 text-warning"}`}
                      onClick={() => toggleStatus.mutate(r)}>
                      {r.status}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

// ============ INVOICES ============
function InvoicesTab() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const today = format(new Date(), "yyyy-MM-dd");
  const [form, setForm] = useState({
    invoice_number: `INV-${Date.now()}`, client_name: "", amount: "",
    issue_date: today, due_date: today, notes: "",
  });

  const { data: rows = [] } = useQuery({
    queryKey: ["fin-invoices"],
    queryFn: async () => (await db.from("invoices").select("*").order("issue_date", { ascending: false })).data ?? [],
  });

  const addM = useMutation({
    mutationFn: async () => {
      const amount = Number(String(form.amount).replace(/,/g, ""));
      if (!form.invoice_number.trim()) throw new Error("Enter an invoice number.");
      if (!Number.isFinite(amount) || amount < 0) throw new Error("Enter a valid invoice amount (0 or more).");
      if (!form.issue_date || !form.due_date) throw new Error("Select both the issue date and due date.");
      const { data, error } = await db
        .from("invoices")
        .insert({
          invoice_number: form.invoice_number.trim(), client_name: form.client_name.trim(),
          amount, issue_date: form.issue_date, due_date: form.due_date,
          notes: form.notes || null,
        })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: (created: InvoicePdfData) => {
      toast.success("Invoice created");
      setOpen(false);
      setForm({ ...form, invoice_number: `INV-${Date.now()}`, client_name: "", amount: "", notes: "" });
      qc.invalidateQueries({ queryKey: ["fin-invoices"] });
      if (created) {
        void downloadInvoicePdf(created).catch((e: Error) =>
          toast.error(`Invoice saved, but the PDF could not be generated: ${e.message}`),
        );
      }
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const downloadM = useMutation({
    mutationFn: (inv: InvoicePdfData) => downloadInvoicePdf(inv),
    onError: (e: Error) => toast.error(e.message || "Could not generate the invoice PDF"),
  });

  const toggle = useMutation({
    mutationFn: async (inv: any) => {
      const { error } = await db.from("invoices").update({ status: inv.status === "paid" ? "unpaid" : "paid" }).eq("id", inv.id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["fin-invoices"] }),
  });

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-base flex items-center gap-2"><FileText className="h-4 w-4" /> Invoices</CardTitle>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button size="sm"><Plus className="mr-1 h-4 w-4" /> Create Invoice</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Create Invoice</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1"><Label>Invoice #</Label>
                  <Input value={form.invoice_number} onChange={(e) => setForm({ ...form, invoice_number: e.target.value })} /></div>
                <div className="space-y-1"><Label>Amount</Label>
                  <Input type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} /></div>
              </div>
              <div className="space-y-1"><Label>Client Name</Label>
                <Input value={form.client_name} onChange={(e) => setForm({ ...form, client_name: e.target.value })} /></div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1"><Label>Issue Date</Label>
                  <Input type="date" value={form.issue_date} onChange={(e) => setForm({ ...form, issue_date: e.target.value })} /></div>
                <div className="space-y-1"><Label>Due Date</Label>
                  <Input type="date" value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} /></div>
              </div>
              <div className="space-y-1"><Label>Notes</Label>
                <Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
            </div>
            <DialogFooter><Button onClick={() => addM.mutate()} disabled={addM.isPending}>Create</Button></DialogFooter>
          </DialogContent>
        </Dialog>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader><TableRow>
            <TableHead>Invoice #</TableHead><TableHead>Client</TableHead><TableHead>Issued</TableHead>
            <TableHead>Due</TableHead><TableHead className="text-right">Amount</TableHead><TableHead>Status</TableHead>
            <TableHead className="text-right">PDF</TableHead>
          </TableRow></TableHeader>
          <TableBody>
            {rows.length === 0 ? <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground">No invoices.</TableCell></TableRow>
              : rows.map((i: any) => (
                <TableRow key={i.id}>
                  <TableCell className="font-mono text-sm">{i.invoice_number}</TableCell>
                  <TableCell>{i.client_name}</TableCell>
                  <TableCell>{format(new Date(i.issue_date), "MMM d, yyyy")}</TableCell>
                  <TableCell>{format(new Date(i.due_date), "MMM d, yyyy")}</TableCell>
                  <TableCell className="text-right">{fmt(Number(i.amount))}</TableCell>
                  <TableCell>
                    <Badge variant="secondary"
                      className={`cursor-pointer ${i.status === "paid" ? "bg-success/15 text-success" : "bg-warning/15 text-warning"}`}
                      onClick={() => toggle.mutate(i)}>
                      {i.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button size="sm" variant="outline" title="Download Invoice PDF"
                      onClick={() => downloadM.mutate(i)} disabled={downloadM.isPending}>
                      <FileDown className="mr-1 h-4 w-4" /> PDF
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

// ============ REPORTS ============
function ReportsTab() {
  const { data: revenues = [] } = useQuery({
    queryKey: ["fin-revenues"], queryFn: async () => (await db.from("revenues").select("*")).data ?? [],
  });
  const { data: expenses = [] } = useQuery({
    queryKey: ["fin-expenses"], queryFn: async () => (await db.from("expenses").select("*")).data ?? [],
  });
  const { data: payroll = [] } = useQuery({
    queryKey: ["fin-payroll"], queryFn: async () => (await db.from("payroll").select("*")).data ?? [],
  });

  const monthly = useMemo(() => {
    const map = new Map<string, { revenue: number; expense: number }>();
    for (const r of revenues as any[]) {
      const k = format(new Date(r.revenue_date), "yyyy-MM");
      const cur = map.get(k) ?? { revenue: 0, expense: 0 };
      cur.revenue += Number(r.amount);
      map.set(k, cur);
    }
    for (const e of expenses as any[]) {
      const k = format(new Date(e.expense_date), "yyyy-MM");
      const cur = map.get(k) ?? { revenue: 0, expense: 0 };
      cur.expense += Number(e.amount);
      map.set(k, cur);
    }
    for (const p of payroll as any[]) {
      if (p.status !== "paid") continue;
      const k = `${p.period_year}-${String(p.period_month).padStart(2, "0")}`;
      const cur = map.get(k) ?? { revenue: 0, expense: 0 };
      cur.expense += Number(p.amount);
      map.set(k, cur);
    }
    return [...map.entries()].sort(([a], [b]) => b.localeCompare(a))
      .map(([month, v]) => ({ month, ...v, profit: v.revenue - v.expense }));
  }, [revenues, expenses, payroll]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="outline" onClick={() => exportCsv("revenue", revenues as any[])}>
          <Download className="mr-1 h-4 w-4" /> Revenue CSV
        </Button>
        <Button size="sm" variant="outline" onClick={() => exportCsv("expenses", expenses as any[])}>
          <Download className="mr-1 h-4 w-4" /> Expenses CSV
        </Button>
        <Button size="sm" variant="outline" onClick={() => exportCsv("payroll", payroll as any[])}>
          <Download className="mr-1 h-4 w-4" /> Payroll CSV
        </Button>
        <Button size="sm" variant="outline" onClick={() => exportCsv("profit-loss", monthly)}>
          <Download className="mr-1 h-4 w-4" /> P&amp;L CSV
        </Button>
        <Button size="sm" variant="outline" onClick={() => window.print()}>
          <FileText className="mr-1 h-4 w-4" /> Print / PDF
        </Button>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Monthly Profit &amp; Loss</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader><TableRow>
              <TableHead>Month</TableHead>
              <TableHead className="text-right">Revenue</TableHead>
              <TableHead className="text-right">Expenses</TableHead>
              <TableHead className="text-right">Profit / Loss</TableHead>
            </TableRow></TableHeader>
            <TableBody>
              {monthly.length === 0 ? <TableRow><TableCell colSpan={4} className="text-center text-muted-foreground">No data yet.</TableCell></TableRow>
                : monthly.map((m) => (
                  <TableRow key={m.month}>
                    <TableCell>{format(new Date(`${m.month}-01`), "MMM yyyy")}</TableCell>
                    <TableCell className="text-right text-success">{fmt(m.revenue)}</TableCell>
                    <TableCell className="text-right text-destructive">{fmt(m.expense)}</TableCell>
                    <TableCell className={`text-right font-medium ${m.profit >= 0 ? "text-success" : "text-destructive"}`}>
                      {fmt(m.profit)}
                    </TableCell>
                  </TableRow>
                ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
