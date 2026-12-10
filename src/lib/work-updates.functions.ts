import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  BRANCH_NAME_MAX,
  WORK_DESCRIPTION_MAX,
  WORK_UPDATE_WEBSITES,
  firstWorkUpdateError,
  isWorkUpdateDate,
  validateWorkUpdate,
  workUpdateToday,
} from "@/lib/work-updates";

type WorkUpdatesDb = SupabaseClient<Database>;
type AuthContext = { supabase: WorkUpdatesDb; userId: string; claims: unknown };

const workUpdateSchema = z.object({
  workDate: z.string().trim().min(1).max(10),
  website: z.enum(WORK_UPDATE_WEBSITES),
  workDescription: z.string().trim().min(1).max(WORK_DESCRIPTION_MAX),
  branchPushed: z.boolean(),
  branchName: z.string().trim().max(BRANCH_NAME_MAX).nullable().optional(),
});

function contextEmail(context: AuthContext): string {
  return ((context.claims as { email?: string } | undefined)?.email ?? "").trim();
}

// Best effort: a failed audit write must not lose a submission the employee already made.
async function writeWorkUpdateAudit(
  context: AuthContext,
  workUpdateId: string,
  details: Record<string, string | number | boolean | null>,
) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { getClientIp } = await import("@/lib/request.server");
  const { error } = await supabaseAdmin.from("audit_logs").insert({
    user_id: context.userId,
    user_name: contextEmail(context) || null,
    action: "work_update_submitted",
    entity: "work_update",
    entity_id: workUpdateId,
    details,
    ip_address: getClientIp(),
  });
  if (error) console.error("Work update audit entry failed", error.message);
}

/**
 * Saves one work update for the signed-in employee.
 *
 * The employee is identified from the verified auth claims and their own `students` row; nothing
 * about the employee is accepted from the browser. The insert runs on the caller's Supabase client,
 * so the `work_updates_insert_own` RLS policy is enforced by the database as well.
 */
export const createWorkUpdate = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => workUpdateSchema.parse(data))
  .handler(async ({ data, context }) => {
    const email = contextEmail(context);
    if (!email) throw new Error("Your account has no email address. Ask an admin to fix it.");
    if (!isWorkUpdateDate(data.workDate)) throw new Error("Use a valid work date.");

    const branchName = data.branchPushed ? (data.branchName ?? "").trim() : "";
    const declaredName = data.branchPushed ? branchName : "";
    const errors = validateWorkUpdate(
      {
        workDate: data.workDate,
        website: data.website,
        workDescription: data.workDescription,
        branchPushed: data.branchPushed,
        branchName: declaredName,
      },
      workUpdateToday(),
    );
    const firstError = firstWorkUpdateError(errors);
    if (firstError) throw new Error(firstError);

    const { data: employee, error: employeeError } = await context.supabase
      .from("students")
      .select("id, name, student_id, email")
      .eq("email", email)
      .maybeSingle();
    if (employeeError) throw new Error(employeeError.message);

    const { data: created, error } = await context.supabase
      .from("work_updates")
      .insert({
        employee_user_id: context.userId,
        employee_id: employee?.id ?? null,
        employee_name: employee?.name ?? email,
        employee_code: employee?.student_id ?? null,
        employee_email: employee?.email ?? email,
        work_date: data.workDate,
        website: data.website,
        work_description: data.workDescription,
        // The declaration is stored exactly as given; nothing claims GitHub was checked.
        branch_pushed: data.branchPushed,
        branch_name: data.branchPushed ? branchName : null,
      })
      .select("id, created_at")
      .single();
    if (error || !created) throw new Error(error?.message ?? "Unable to save the work update.");

    await writeWorkUpdateAudit(context, created.id, {
      work_date: data.workDate,
      website: data.website,
      branch_pushed: data.branchPushed,
      employee_linked: !!employee,
    });

    return { id: created.id, createdAt: created.created_at };
  });
