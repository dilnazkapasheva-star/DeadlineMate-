/*
# Create assignments table for Deadline Mate

1. New Tables
- `assignments` stores the study assignments shown in the planner.
- `id` is the unique assignment identifier.
- `subject` stores the course or subject name.
- `title` stores the assignment name.
- `description` stores what the student needs to do.
- `due_date` stores the submission date.
- `due_time` stores the submission time.
- `created_at` stores when the assignment was added.

2. Security
- Row level security is enabled.
- This app does not have sign-in yet, so anon and authenticated roles can use the shared planner data.
- Separate read, insert, update, and delete policies are added.
- Data API access is granted only for the operations used by the planner.

3. Important notes
- No existing tables or records are modified.
- The table is intentionally single-tenant until accounts are added in a later phase.
*/

CREATE TABLE IF NOT EXISTS public.assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  subject text NOT NULL,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  due_date date NOT NULL,
  due_time time NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.assignments ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.assignments TO anon, authenticated;

DROP POLICY IF EXISTS "Anyone can view assignments" ON public.assignments;
CREATE POLICY "Anyone can view assignments"
ON public.assignments FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "Anyone can add assignments" ON public.assignments;
CREATE POLICY "Anyone can add assignments"
ON public.assignments FOR INSERT
TO anon, authenticated
WITH CHECK (true);

DROP POLICY IF EXISTS "Anyone can edit assignments" ON public.assignments;
CREATE POLICY "Anyone can edit assignments"
ON public.assignments FOR UPDATE
TO anon, authenticated
USING (true)
WITH CHECK (true);

DROP POLICY IF EXISTS "Anyone can remove assignments" ON public.assignments;
CREATE POLICY "Anyone can remove assignments"
ON public.assignments FOR DELETE
TO anon, authenticated
USING (true);
