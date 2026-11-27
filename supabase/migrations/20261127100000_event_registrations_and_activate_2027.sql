-- Preinscripciones públicas + activar edición 2027 / archivar 2026

CREATE TABLE public.event_registrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  edition_id UUID NOT NULL REFERENCES public.editions(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL CHECK (char_length(trim(full_name)) >= 2 AND char_length(full_name) <= 200),
  email TEXT NOT NULL CHECK (char_length(trim(email)) >= 3 AND char_length(email) <= 320),
  phone TEXT CHECK (phone IS NULL OR char_length(phone) <= 40),
  organization TEXT CHECK (organization IS NULL OR char_length(organization) <= 200),
  attendance_status TEXT NOT NULL DEFAULT 'yes'
    CHECK (attendance_status IN ('yes', 'maybe', 'no')),
  brings_dish BOOLEAN NOT NULL DEFAULT false,
  team_name TEXT CHECK (team_name IS NULL OR char_length(team_name) <= 120),
  guests_count INT NOT NULL DEFAULT 0 CHECK (guests_count >= 0 AND guests_count <= 20),
  dietary_notes TEXT CHECK (dietary_notes IS NULL OR char_length(dietary_notes) <= 1000),
  notes TEXT CHECK (notes IS NULL OR char_length(notes) <= 2000),
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'accepted', 'rejected')),
  attendee_id UUID REFERENCES public.attendees(id) ON DELETE SET NULL,
  review_notes TEXT CHECK (review_notes IS NULL OR char_length(review_notes) <= 1000),
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX event_registrations_edition_status_idx
  ON public.event_registrations (edition_id, status, created_at DESC);

CREATE INDEX event_registrations_email_idx
  ON public.event_registrations (edition_id, lower(email));

ALTER TABLE public.event_registrations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can submit event registrations"
  ON public.event_registrations
  FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Admins can read event registrations"
  ON public.event_registrations
  FOR SELECT
  TO authenticated
  USING (public.is_admin(auth.uid()));

CREATE POLICY "Admins can update event registrations"
  ON public.event_registrations
  FOR UPDATE
  TO authenticated
  USING (public.is_admin(auth.uid()));

CREATE POLICY "Admins can delete event registrations"
  ON public.event_registrations
  FOR DELETE
  TO authenticated
  USING (public.is_admin(auth.uid()));

CREATE TRIGGER update_event_registrations_updated_at
  BEFORE UPDATE ON public.event_registrations
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

COMMENT ON TABLE public.event_registrations IS
  'Preinscripciones públicas; el admin acepta/rechaza y, al aceptar, crea fila en attendees.';

-- Archivar 2026 (cerrar votos, publicar resultados) y activar 2027
UPDATE public.editions
SET
  is_active = false,
  voting_open = false,
  results_published = true,
  updated_at = now()
WHERE year = 2026;

UPDATE public.editions
SET
  is_active = false,
  updated_at = now()
WHERE year <> 2027 AND is_active = true;

UPDATE public.editions
SET
  is_active = true,
  voting_open = false,
  results_published = false,
  updated_at = now()
WHERE year = 2027;
