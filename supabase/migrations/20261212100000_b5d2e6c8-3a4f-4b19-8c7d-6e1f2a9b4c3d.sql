-- Work Updates: correct the website spelling from "InfosecDiaries" to "InfosecDairies".
--
-- Every submitted row is kept as it is (no row is deleted, and no other column changes); only the
-- website label of existing rows is rewritten so reports, filters and exports read the same name.
-- The check constraint accepts the legacy value as well, so a submission already in flight from a
-- previously deployed build is never rejected while the corrected build rolls out.

-- The original column check is unnamed in SQL, so drop whatever check currently guards "website".
DO $$
DECLARE
  existing_constraint text;
BEGIN
  FOR existing_constraint IN
    SELECT con.conname
    FROM pg_constraint con
    WHERE con.conrelid = 'public.work_updates'::regclass
      AND con.contype = 'c'
      AND pg_get_constraintdef(con.oid) ILIKE '%website%'
  LOOP
    EXECUTE format('ALTER TABLE public.work_updates DROP CONSTRAINT %I', existing_constraint);
  END LOOP;
END $$;

UPDATE public.work_updates
SET website = 'InfosecDairies'
WHERE website = 'InfosecDiaries';

ALTER TABLE public.work_updates
  ADD CONSTRAINT work_updates_website_check
  CHECK (website IN ('BlueTeamers', 'MySocLabs', 'InfosecDairies', 'InfosecDiaries'));

-- verify:
-- SELECT website, count(*) FROM public.work_updates GROUP BY website ORDER BY website;
-- SELECT pg_get_constraintdef(oid) FROM pg_constraint
-- WHERE conrelid = 'public.work_updates'::regclass AND conname = 'work_updates_website_check';
