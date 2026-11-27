-- Un asistente puede pertenecer a varios equipos a la vez.
-- Solo se evita duplicar la misma pareja (equipo, asistente).

DO $$
DECLARE
  r record;
BEGIN
  -- Quitar UNIQUE solo sobre attendee_id si existiera
  FOR r IN
    SELECT c.conname
    FROM pg_constraint c
    JOIN pg_class t ON t.oid = c.conrelid
    JOIN pg_namespace n ON n.oid = t.relnamespace
    WHERE n.nspname = 'public'
      AND t.relname = 'participant_team_members'
      AND c.contype = 'u'
      AND pg_get_constraintdef(c.oid) ILIKE '%(attendee_id)%'
      AND pg_get_constraintdef(c.oid) NOT ILIKE '%team_id%'
  LOOP
    EXECUTE format('ALTER TABLE public.participant_team_members DROP CONSTRAINT IF EXISTS %I', r.conname);
  END LOOP;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS participant_team_members_team_attendee_uidx
  ON public.participant_team_members (team_id, attendee_id);

COMMENT ON TABLE public.participant_team_members IS
  'Miembros de equipo. Un asistente puede estar en varios equipos; no se duplica en el mismo.';
