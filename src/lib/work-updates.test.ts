import { describe, expect, it } from "vitest";
import {
  WORK_DESCRIPTION_MAX,
  WORK_UPDATE_WEBSITES,
  firstWorkUpdateError,
  formatWorkDate,
  isFutureWorkDate,
  validateWorkUpdate,
  workUpdateToday,
  workUpdateWebsiteLabel,
  type WorkUpdateDraft,
} from "./work-updates";

const today = "2026-12-10";

const validDraft: WorkUpdateDraft = {
  workDate: today,
  website: "BlueTeamers",
  workDescription: "Built the work updates form and added the admin filters.",
  branchPushed: true,
  branchName: "feature/work-updates",
};

describe("work update validation", () => {
  it("accepts a complete update for today with a pushed branch", () => {
    expect(validateWorkUpdate(validDraft, today)).toEqual({});
  });

  it("accepts an update for an earlier working day", () => {
    expect(validateWorkUpdate({ ...validDraft, workDate: "2026-12-08" }, today)).toEqual({});
  });

  it("rejects a future work date", () => {
    expect(isFutureWorkDate("2026-12-11", today)).toBe(true);
    expect(validateWorkUpdate({ ...validDraft, workDate: "2026-12-11" }, today)).toEqual({
      workDate: "Work updates cannot be submitted for a future date.",
    });
  });

  it("rejects a malformed date", () => {
    expect(validateWorkUpdate({ ...validDraft, workDate: "10/12/2026" }, today)).toEqual({
      workDate: "Use a valid work date.",
    });
  });

  it("accepts each of the three websites and rejects anything else", () => {
    for (const website of ["BlueTeamers", "MySocLabs", "InfosecDairies"]) {
      expect(validateWorkUpdate({ ...validDraft, website }, today)).toEqual({});
    }
    expect(validateWorkUpdate({ ...validDraft, website: "SomethingElse" }, today)).toEqual({
      website: "Select the website you worked on.",
    });
  });

  it("rejects the old spelling so new submissions use the corrected name", () => {
    expect(validateWorkUpdate({ ...validDraft, website: "InfosecDiaries" }, today)).toEqual({
      website: "Select the website you worked on.",
    });
  });

  it("requires a work description", () => {
    expect(validateWorkUpdate({ ...validDraft, workDescription: "   " }, today)).toEqual({
      workDescription: "Describe the work you completed.",
    });
    expect(
      validateWorkUpdate(
        { ...validDraft, workDescription: "x".repeat(WORK_DESCRIPTION_MAX + 1) },
        today,
      ),
    ).toEqual({
      workDescription: `Keep the work description under ${WORK_DESCRIPTION_MAX} characters.`,
    });
  });

  it("requires a branch name only when a branch was pushed", () => {
    expect(
      validateWorkUpdate({ ...validDraft, branchPushed: true, branchName: "  " }, today),
    ).toEqual({
      branchName: "Enter the branch name you created and pushed.",
    });
    expect(
      validateWorkUpdate({ ...validDraft, branchPushed: false, branchName: "" }, today),
    ).toEqual({});
    // A name carried over from a previous "Yes" answer is not required once the answer is No.
    expect(
      validateWorkUpdate({ ...validDraft, branchPushed: false, branchName: "stale/branch" }, today),
    ).toEqual({});
  });

  it("requires an explicit Yes or No answer", () => {
    expect(validateWorkUpdate({ ...validDraft, branchPushed: null }, today)).toEqual({
      branchPushed: "Answer the Git branch question.",
    });
  });

  it("surfaces the first field error for a single toast message", () => {
    expect(firstWorkUpdateError(validateWorkUpdate({ ...validDraft, website: "" }, today))).toBe(
      "Select the website you worked on.",
    );
    expect(firstWorkUpdateError({})).toBeNull();
  });
});

describe("work update display helpers", () => {
  it("formats a stored date and timestamp without shifting the day", () => {
    expect(formatWorkDate("2026-12-10")).toBe("10 Dec 2026");
    expect(formatWorkDate(null)).toBe("—");
  });

  it("computes today in the org timezone", () => {
    // 2026-12-10T19:30:00Z is already 11 Dec in Asia/Kolkata.
    expect(workUpdateToday(new Date("2026-12-10T19:30:00.000Z"))).toBe("2026-12-11");
    expect(workUpdateToday(new Date("2026-12-10T10:00:00.000Z"))).toBe("2026-12-10");
  });

  it("shows stored rows with the corrected website name", () => {
    // Only the list is corrected; the label keeps any value it does not know about.
    expect(WORK_UPDATE_WEBSITES).toEqual(["BlueTeamers", "MySocLabs", "InfosecDairies"]);
    expect(workUpdateWebsiteLabel("InfosecDiaries")).toBe("InfosecDairies");
    expect(workUpdateWebsiteLabel("InfosecDairies")).toBe("InfosecDairies");
    expect(workUpdateWebsiteLabel("BlueTeamers")).toBe("BlueTeamers");
    expect(workUpdateWebsiteLabel("MySocLabs")).toBe("MySocLabs");
  });
});
