import { describe, expect, it } from "vitest";
import {
  canChangePipStatus,
  canDeletePip,
  canEditPipBasics,
  canManagePipGoals,
  canPublishPip,
  canReviewPip,
  canViewPip,
  goalWeightsAddUp,
  isPipOwner,
  pipEndDate,
  pipProgress,
  pipReviewDates,
  type PipAccessRecord,
} from "./pip-permissions";

const ownedDraft: PipAccessRecord = {
  status: "draft",
  hr_owner_user_id: "hr-1",
  employee_email: "employee@example.com",
};

describe("PIP access rules", () => {
  it("allows Super Admin to edit plans, change outcomes, and delete records", () => {
    expect(canEditPipBasics("super_admin", "admin-1", ownedDraft)).toBe(true);
    expect(canChangePipStatus("super_admin", "admin-1", ownedDraft, "cancelled")).toBe(true);
    expect(canDeletePip("super_admin")).toBe(true);
  });

  it("limits HR Admin editing and publishing to their own draft plans", () => {
    expect(canEditPipBasics("hr_admin", "hr-1", ownedDraft)).toBe(true);
    expect(canPublishPip("hr_admin", "hr-1", ownedDraft)).toBe(true);
    expect(canEditPipBasics("hr_admin", "hr-2", ownedDraft)).toBe(false);
    expect(canPublishPip("hr_admin", "hr-2", ownedDraft)).toBe(false);
  });

  it("lets the owning HR Admin extend or close a running plan", () => {
    const active: PipAccessRecord = { ...ownedDraft, status: "active" };
    const extended: PipAccessRecord = { ...ownedDraft, status: "extended" };
    expect(canChangePipStatus("hr_admin", "hr-1", active, "extended")).toBe(true);
    expect(canChangePipStatus("hr_admin", "hr-1", active, "completed")).toBe(true);
    expect(canChangePipStatus("hr_admin", "hr-1", extended, "unsuccessful")).toBe(true);
  });

  it("prevents HR Admin from deleting, cancelling, reopening, or touching other owners' plans", () => {
    const active: PipAccessRecord = { ...ownedDraft, status: "active" };
    const completed: PipAccessRecord = { ...ownedDraft, status: "completed" };
    expect(canDeletePip("hr_admin")).toBe(false);
    expect(canChangePipStatus("hr_admin", "hr-1", active, "cancelled")).toBe(false);
    expect(canChangePipStatus("hr_admin", "hr-1", completed, "active")).toBe(false);
    expect(canChangePipStatus("hr_admin", "hr-1", ownedDraft, "completed")).toBe(false);
    expect(canChangePipStatus("hr_admin", "hr-2", active, "extended")).toBe(false);
  });

  it("shows employees only their own non-draft PIPs", () => {
    const published: PipAccessRecord = { ...ownedDraft, status: "active" };
    expect(canViewPip("employee", "employee-1", "EMPLOYEE@example.com", published)).toBe(true);
    expect(canViewPip("employee", "employee-1", "other@example.com", published)).toBe(false);
    expect(canViewPip("employee", "employee-1", "employee@example.com", ownedDraft)).toBe(false);
  });

  it("allows the assigned HR Admin to manage active goals but not closed-plan goals", () => {
    const active: PipAccessRecord = { ...ownedDraft, status: "active" };
    const completed: PipAccessRecord = { ...ownedDraft, status: "completed" };
    expect(canManagePipGoals("hr_admin", "hr-1", active)).toBe(true);
    expect(canManagePipGoals("hr_admin", "hr-1", completed)).toBe(false);
  });

  it("requires goal weights to total 100% once goals exist", () => {
    expect(goalWeightsAddUp([])).toBe(true);
    expect(goalWeightsAddUp([30, 30, 20, 20])).toBe(true);
    expect(goalWeightsAddUp([33.33, 33.33, 33.34])).toBe(true);
    expect(goalWeightsAddUp([25])).toBe(false);
    expect(goalWeightsAddUp([60, 60])).toBe(false);
  });
});

describe("PIP v2 manager permissions", () => {
  const managed = { status: "active" as const, hr_owner_user_id: "hr-1", employee_email: "emp@x.com", manager_user_id: "mgr-1" };

  it("manager can view and review a running plan they manage", () => {
    expect(canViewPip("employee", "mgr-1", "mgr@x.com", managed)).toBe(true);
    expect(canReviewPip("employee", "mgr-1", managed)).toBe(true);
  });

  it("manager cannot see drafts, other plans, or change structure and status", () => {
    expect(canViewPip("employee", "mgr-1", "mgr@x.com", { ...managed, status: "draft" })).toBe(false);
    expect(canViewPip("employee", "mgr-2", "mgr2@x.com", managed)).toBe(false);
    expect(canManagePipGoals("employee", "mgr-1", managed)).toBe(false);
    expect(canChangePipStatus("employee", "mgr-1", managed, "completed")).toBe(false);
    expect(isPipOwner("employee", "mgr-1", managed)).toBe(false);
  });

  it("manager cannot review a closed plan", () => {
    expect(canReviewPip("employee", "mgr-1", { ...managed, status: "completed" })).toBe(false);
  });

  it("an HR Admin who is only the manager is not the owner", () => {
    expect(canViewPip("hr_admin", "mgr-1", "mgr@x.com", managed)).toBe(true);
    expect(isPipOwner("hr_admin", "mgr-1", managed)).toBe(false);
  });
});

describe("PIP v2 fixes", () => {
  it("a draft only goes live through Publish", () => {
    expect(canChangePipStatus("super_admin", "admin-1", ownedDraft, "active")).toBe(false);
    expect(canChangePipStatus("super_admin", "admin-1", { ...ownedDraft, status: "completed" }, "active")).toBe(true);
  });

  it("weights progress by goal weight", () => {
    expect(pipProgress([{ progress_percent: 100, weight: 80 }, { progress_percent: 0, weight: 20 }])).toBe(80);
    expect(pipProgress([{ progress_percent: 50, weight: 0 }, { progress_percent: 100, weight: 0 }])).toBe(75);
    expect(pipProgress([])).toBe(0);
  });

  it("computes an inclusive end date", () => {
    expect(pipEndDate("2026-01-01", 30)).toBe("2026-01-30");
    expect(pipEndDate("2026-02-20", 10)).toBe("2026-03-01");
    expect(pipEndDate("2026-01-01", 0)).toBe("");
    expect(pipEndDate("bad", 5)).toBe("");
  });
});

describe("PIP review schedule", () => {
  it("schedules a review every N days up to the end date", () => {
    expect(pipReviewDates("2026-01-01", "2026-01-30", 14)).toEqual(["2026-01-15", "2026-01-29"]);
    expect(pipReviewDates("2026-01-01", "2026-01-29", 14)).toEqual(["2026-01-15", "2026-01-29"]);
    expect(pipReviewDates("2026-01-01", "2026-01-10", 14)).toEqual([]);
    expect(pipReviewDates("2026-01-01", "2026-01-30", 0)).toEqual([]);
  });
});
