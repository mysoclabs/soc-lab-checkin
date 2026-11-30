-- Employee PIP responses are now saved through the savePipResponse server function, which sets the
-- acknowledgement time itself and notifies HR. Browsers keep read access only, so the time cannot be backdated.
DROP POLICY IF EXISTS "Employees can submit their own PIP response" ON public.pip_employee_responses;
DROP POLICY IF EXISTS "Employees can update their own PIP response" ON public.pip_employee_responses;
REVOKE INSERT, UPDATE ON public.pip_employee_responses FROM authenticated;
