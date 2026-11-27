-- Permitir idioma italiano en bases_content

ALTER TABLE public.bases_content
  DROP CONSTRAINT IF EXISTS bases_content_locale_check;

ALTER TABLE public.bases_content
  ADD CONSTRAINT bases_content_locale_check
  CHECK (locale IN ('es', 'ca', 'en', 'eu', 'it'));
