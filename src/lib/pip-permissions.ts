export const PIP_STATUSES = [
  "draft",
  "active",
  "extended",
  "completed",
  "unsuccessful",
  "cancelled",
] as const;

export type PipStatus = (typeof PIP_STATUSES)[number];
export type PipRole = "super_admin" | "hr_admin" | "employee";

export type PipAccessRecord = {
  status: PipStatus;
  hr_owner_user_id: string;
  employee_email: string;
  manager_user_id?: string | null;
};

// The reporting manager is set per plan, so any signed-in user can be one, whatever their app role.
export function isPipManager(userId: string, pip: PipAccessRecord) {
  return !!userId && pip.manager_user_id === userId && pip.status !== "draft";
}

export function isPipOwner(role: PipRole, userId: string, pip: PipAccessRecord) {
  return role === "super_admin" || (role === "hr_admin" && pip.hr_owner_user_id === userId);
}

export function canViewPip(role: PipRole, userId: string, email: string, pip: PipAccessRecord) {
  if (role === "super_admin" || isPipManager(userId, pip)) return true;
  if (role === "hr_admin") return pip.hr_owner_user_id === userId;
  return pip.status !== "draft" && pip.employee_email.toLowerCase() === email.toLowerCase();
}

export function canEditPipBasics(role: PipRole, userId: string, pip: PipAccessRecord) {
  return role === "super_admin" || (role === "hr_admin" && pip.hr_owner_user_id === userId && pip.status === "draft");
}

export function canPublishPip(role: PipRole, userId: string, pip: PipAccessRecord) {
  return (role === "super_admin" || role === "hr_admin")
    && (role === "super_admin" || pip.hr_owner_user_id === userId)
    && pip.status === "draft";
}

export function canManagePipGoals(role: PipRole, userId: string, pip: PipAccessRecord) {
  if (role === "super_admin") return true;
  return role === "hr_admin"
    && pip.hr_owner_user_id === userId
    && ["draft", "active", "extended"].includes(pip.status);
}

// Check-ins and goal progress: the HR owner, or the manager while the plan is running.
export function canReviewPip(role: PipRole, userId: string, pip: PipAccessRecord) {
  return canManagePipGoals(role, userId, pip)
    || (isPipManager(userId, pip) && ["active", "extended"].includes(pip.status));
}

// HR owners may extend or close a running plan; cancel and reopen stay Super Admin only.
export function canChangePipStatus(role: PipRole, userId: string, pip: PipAccessRecord, next: PipStatus) {
  // A draft only goes live through Publish, which checks its goals.
  if (pip.status === "draft" && next === "active") return false;
  if (role === "super_admin") return true;
  return role === "hr_admin"
    && pip.hr_owner_user_id === userId
    && ["active", "extended"].includes(pip.status)
    && ["extended", "completed", "unsuccessful"].includes(next);
}

export function canDeletePip(role: PipRole) {
  return role === "super_admin";
}
// Plans without goals are allowed as drafts; once goals exist their weights must total 100%.
export function goalWeightsAddUp(weights: number[]) {
  return weights.length === 0 || Math.abs(weights.reduce((sum, weight) => sum + weight, 0) - 100) < 0.01;
}

// Overall progress weighted by goal weight; a plain average when every weight is 0.
export function pipProgress(goals: { progress_percent: number; weight: number }[]) {
  if (!goals.length) return 0;
  const totalWeight = goals.reduce((sum, goal) => sum + Number(goal.weight), 0);
  if (totalWeight <= 0) return Math.round(goals.reduce((sum, goal) => sum + goal.progress_percent, 0) / goals.length);
  return Math.round(goals.reduce((sum, goal) => sum + goal.progress_percent * Number(goal.weight), 0) / totalWeight);
}

// Inclusive end date: a 30-day plan starting on the 1st ends on the 30th. "" for invalid input.
export function pipEndDate(start: string, durationDays: number) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(start) || !Number.isInteger(durationDays) || durationDays < 1) return "";
  const date = new Date(`${start}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) return "";
  date.setUTCDate(date.getUTCDate() + durationDays - 1);
  return date.toISOString().slice(0, 10);
}

// Review dates every `frequencyDays` after the start, up to and including the end date.
export function pipReviewDates(start: string, end: string, frequencyDays: number) {
  if (!Number.isInteger(frequencyDays) || frequencyDays < 1) return [];
  const dates: string[] = [];
  for (let next = pipEndDate(start, frequencyDays + 1); next && next <= end; next = pipEndDate(next, frequencyDays + 1)) dates.push(next);
  return dates;
}
