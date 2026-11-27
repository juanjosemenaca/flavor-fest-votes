-- Código de acceso a la preinscripción (no es público vía REST de editions)

CREATE TABLE public.edition_registration_secrets (
  edition_id UUID PRIMARY KEY REFERENCES public.editions(id) ON DELETE CASCADE,
  code TEXT NOT NULL CHECK (char_length(trim(code)) >= 4 AND char_length(code) <= 80),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.edition_registration_secrets ENABLE ROW LEVEL SECURITY;

-- Sin SELECT/INSERT/UPDATE/DELETE para anon: solo admins y la RPC
CREATE POLICY "Admins can read registration secrets"
  ON public.edition_registration_secrets
  FOR SELECT
  TO authenticated
  USING (public.is_admin(auth.uid()));

CREATE POLICY "Admins can insert registration secrets"
  ON public.edition_registration_secrets
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin(auth.uid()));

CREATE POLICY "Admins can update registration secrets"
  ON public.edition_registration_secrets
  FOR UPDATE
  TO authenticated
  USING (public.is_admin(auth.uid()));

CREATE POLICY "Admins can delete registration secrets"
  ON public.edition_registration_secrets
  FOR DELETE
  TO authenticated
  USING (public.is_admin(auth.uid()));

CREATE TRIGGER update_edition_registration_secrets_updated_at
  BEFORE UPDATE ON public.edition_registration_secrets
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE OR REPLACE FUNCTION public.verify_registration_access(p_edition_id uuid, p_code text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.edition_registration_secrets s
    WHERE s.edition_id = p_edition_id
      AND upper(trim(s.code)) = upper(trim(p_code))
  );
$$;

REVOKE ALL ON FUNCTION public.verify_registration_access(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.verify_registration_access(uuid, text) TO anon, authenticated;

COMMENT ON TABLE public.edition_registration_secrets IS
  'Código secreto para abrir el formulario de preinscripción; no legible por anon.';
COMMENT ON FUNCTION public.verify_registration_access(uuid, text) IS
  'Devuelve true si el código coincide con el de la edición.';

INSERT INTO public.edition_registration_secrets (edition_id, code)
SELECT id, 'BASURADELABUENA2027'
FROM public.editions
WHERE year = 2027
ON CONFLICT (edition_id) DO UPDATE SET code = EXCLUDED.code, updated_at = now();
