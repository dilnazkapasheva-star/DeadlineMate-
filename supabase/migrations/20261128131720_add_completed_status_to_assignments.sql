/*
# Add completion status to assignments

1. Modified Tables
- `assignments.completed` records whether a study assignment is finished.
- Existing assignments receive `false` so they remain active.

2. Security
- Existing row-level security policies and anon/authenticated grants remain in place.
- The existing update policy allows the planner to change editable assignment details and completion status.

3. Important notes
- No existing assignment data is deleted or renamed.
- The default keeps future assignments active unless the student marks them complete.
*/

ALTER TABLE public.assignments
ADD COLUMN IF NOT EXISTS completed boolean NOT NULL DEFAULT false;
