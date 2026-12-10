-- Work Updates: an employee records the work completed on one website for one day.
--
-- Access model:
--   * Employees insert and read only rows where employee_user_id is their own auth.uid().
--   * Super Admin and HR Admin can read every submission; they never write these rows.
--   * The employee identity (user id, name, employee ID, email) is resolved server-side from the
--     signed-in account, so a browser cannot submit on behalf of somebody else.
--   * Rows are immutable once submitted: no UPDATE or DELETE grant is issued to authenticated.
--
-- "Today" is evaluated in Asia/Kolkata, the same timezone the attendance module uses, so an
-- evening submission from IST is not treated as a future date by the UTC database clock.

CREATE TABLE IF NOT EXISTS public.work_updates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  employee_id uuid REFERENCES public.students(id) ON DELETE SET NULL,
  employee_name text NOT NULL,
  employee_code text,
  employee_email text NOT NULL,
  work_date date NOT NULL DEFAULT CURRENT_DATE,
  website text NOT NULL CHECK (website IN ('BlueTeamers', 'MySocLabs', 'InfosecDiaries')),
  work_description text NOT NULL CHECK (char_length(btrim(work_description)) BETWEEN 1 AND 5000),
  branch_pushed boolean NOT NULL DEFAULT false,
  branch_name text CHECK (branch_name IS NULL OR char_length(btrim(branch_name)) BETWEEN 1 AND 200),
  created_at timestamptz NOT NULL DEFAULT now(),
  -- The declaration is recorded as given: "Yes" needs a branch name, "No" never carries one.
  CONSTRAINT work_updates_branch_declaration CHECK (
    (branch_pushed AND branch_name IS NOT NULL AND btrim(branch_name) <> '')
    OR (NOT branch_pushed AND branch_name IS NULL)
  )
);

CREATE INDEX IF NOT EXISTS work_updates_employee_idx
  ON public.work_updates (employee_user_id, work_date DESC);
CREATE INDEX IF NOT EXISTS work_updates_submitted_idx
  ON public.work_updates (created_at DESC);
CREATE INDEX IF NOT EXISTS work_updates_work_date_idx
  ON public.work_updates (work_date DESC);

GRANT SELECT, INSERT ON public.work_updates TO authenticated;
GRANT ALL ON public.work_updates TO service_role;
ALTER TABLE public.work_updates ENABLE ROW LEVEL SECURITY;

-- Employees see their own submissions; Super Admin and HR Admin see all of them.
DROP POLICY IF EXISTS "work_updates_select_own_or_admin" ON public.work_updates;
CREATE POLICY "work_updates_select_own_or_admin"
ON public.work_updates FOR SELECT TO authenticated
USING (
  employee_user_id = auth.uid()
  OR public.has_role(auth.uid(), 'super_admin'::public.app_role)
  OR public.has_role(auth.uid(), 'hr_admin'::public.app_role)
);

-- A row can only ever be created for the signed-in account, on a real past/today date, and linked
-- to that account's own employee record.
DROP POLICY IF EXISTS "work_updates_insert_own" ON public.work_updates;
CREATE POLICY "work_updates_insert_own"
ON public.work_updates FOR INSERT TO authenticated
WITH CHECK (
  employee_user_id = auth.uid()
  AND lower(employee_email) = lower(public.current_user_email())
  AND work_date <= ((now() AT TIME ZONE 'Asia/Kolkata')::date)
  AND (
    employee_id IS NULL
    OR employee_id IN (
      SELECT s.id FROM public.students s
      WHERE lower(s.email) = lower(public.current_user_email())
    )
  )
);

-- verify:
-- SELECT tablename, policyname, cmd, qual, with_check
-- FROM pg_policies WHERE schemaname = 'public' AND tablename = 'work_updates'
-- ORDER BY cmd;
