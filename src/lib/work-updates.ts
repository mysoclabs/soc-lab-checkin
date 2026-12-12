import { format, parseISO } from "date-fns";
import { formatInTimeZone } from "date-fns-tz";

// One submission represents one website's work for one day, so the list is a single choice.
export const WORK_UPDATE_WEBSITES = ["BlueTeamers", "MySocLabs", "InfosecDairies"] as const;
export type WorkUpdateWebsite = (typeof WORK_UPDATE_WEBSITES)[number];

/**
 * Rows submitted before the "InfosecDairies" spelling was corrected still store the old label.
 * They are kept as they are in the database and only displayed with the current name.
 */
const LEGACY_WORK_UPDATE_WEBSITE_NAMES: Record<string, WorkUpdateWebsite> = {
  InfosecDiaries: "InfosecDairies",
};

/** The current label for a stored website value; anything already current is returned unchanged. */
export function workUpdateWebsiteLabel(website: string): string {
  return LEGACY_WORK_UPDATE_WEBSITE_NAMES[website] ?? website;
}

/** The org's single timezone, the same one the attendance module uses for calendar days. */
export const WORK_UPDATE_TIMEZONE = "Asia/Kolkata";

export const WORK_DESCRIPTION_MAX = 5000;
export const BRANCH_NAME_MAX = 200;

export type WorkUpdateDraft = {
  workDate: string;
  website: string;
  workDescription: string;
  branchPushed: boolean | null;
  branchName: string;
};

export type WorkUpdateField = keyof WorkUpdateDraft;
export type WorkUpdateErrors = Partial<Record<WorkUpdateField, string>>;

/** The org's calendar day, so "today" is the same date for the browser, the server and the database. */
export function workUpdateToday(now: Date = new Date()): string {
  return formatInTimeZone(now, WORK_UPDATE_TIMEZONE, "yyyy-MM-dd");
}

export function isWorkUpdateDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(parseISO(value).getTime());
}

export function isFutureWorkDate(value: string, today: string = workUpdateToday()): boolean {
  return isWorkUpdateDate(value) && value > today;
}

/**
 * The form and the server function share these rules, so a submission that reaches the server
 * without passing the form is rejected with the same message the form would show.
 */
export function validateWorkUpdate(
  draft: WorkUpdateDraft,
  today: string = workUpdateToday(),
): WorkUpdateErrors {
  const errors: WorkUpdateErrors = {};
  if (!draft.workDate) {
    errors.workDate = "Choose the date you are reporting.";
  } else if (!isWorkUpdateDate(draft.workDate)) {
    errors.workDate = "Use a valid work date.";
  } else if (isFutureWorkDate(draft.workDate, today)) {
    errors.workDate = "Work updates cannot be submitted for a future date.";
  }

  if (!WORK_UPDATE_WEBSITES.includes(draft.website as WorkUpdateWebsite)) {
    errors.website = "Select the website you worked on.";
  }

  const description = draft.workDescription.trim();
  if (!description) {
    errors.workDescription = "Describe the work you completed.";
  } else if (description.length > WORK_DESCRIPTION_MAX) {
    errors.workDescription = `Keep the work description under ${WORK_DESCRIPTION_MAX} characters.`;
  }

  const branchName = draft.branchName.trim();
  if (draft.branchPushed === null) {
    errors.branchPushed = "Answer the Git branch question.";
  } else if (draft.branchPushed && !branchName) {
    errors.branchName = "Enter the branch name you created and pushed.";
  } else if (draft.branchPushed && branchName.length > BRANCH_NAME_MAX) {
    errors.branchName = `Keep the branch name under ${BRANCH_NAME_MAX} characters.`;
  }

  return errors;
}

export function firstWorkUpdateError(errors: WorkUpdateErrors): string | null {
  const first = (Object.keys(errors) as WorkUpdateField[]).find((field) => errors[field]);
  return first ? (errors[first] ?? null) : null;
}

export function formatWorkDate(value: string | null | undefined): string {
  if (!value) return "—";
  const date = parseISO(value);
  return Number.isNaN(date.getTime()) ? "—" : format(date, "dd MMM yyyy");
}

export function formatWorkUpdateSubmitted(value: string | null | undefined): string {
  if (!value) return "—";
  const date = parseISO(value);
  return Number.isNaN(date.getTime()) ? "—" : format(date, "dd MMM yyyy, HH:mm");
}
