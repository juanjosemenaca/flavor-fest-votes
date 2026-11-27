-- Motivo si no traen pintxo: "y entonces a qué vienes? qué traes?"

ALTER TABLE public.event_registrations
  ADD COLUMN IF NOT EXISTS no_pintxo_reason TEXT
  CHECK (no_pintxo_reason IS NULL OR char_length(no_pintxo_reason) <= 2000);

COMMENT ON COLUMN public.event_registrations.no_pintxo_reason IS
  'Respuesta libre si pintxos_count = 0: a qué vienes / qué traes.';
