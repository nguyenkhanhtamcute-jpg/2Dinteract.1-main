/*
# Add conversation_mode to practice_sessions

Optional text column. Existing rows stay NULL so older sessions keep loading
with no required value. New inserts may store turn, step, or part2.
The app treats a missing value as turn-based when it needs a label.
*/

ALTER TABLE practice_sessions
  ADD COLUMN IF NOT EXISTS conversation_mode text;
