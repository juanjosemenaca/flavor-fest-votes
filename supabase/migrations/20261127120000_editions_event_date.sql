-- Fecha del evento por edición (landing / publicación)

ALTER TABLE public.editions
  ADD COLUMN IF NOT EXISTS event_date DATE;

UPDATE public.editions
SET event_date = DATE '2027-02-20'
WHERE year = 2027 AND event_date IS NULL;

COMMENT ON COLUMN public.editions.event_date IS
  'Fecha del concurso; se muestra en la landing (p. ej. sábado 20 de febrero de 2027).';
