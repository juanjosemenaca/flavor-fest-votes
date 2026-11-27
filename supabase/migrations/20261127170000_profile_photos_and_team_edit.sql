-- Fotos de perfil (inscripción/asistentes) + campos editables de equipo

ALTER TABLE public.attendees
  ADD COLUMN IF NOT EXISTS photo_url TEXT;

ALTER TABLE public.event_registrations
  ADD COLUMN IF NOT EXISTS photo_url TEXT;

ALTER TABLE public.participant_teams
  ADD COLUMN IF NOT EXISTS notes TEXT,
  ADD COLUMN IF NOT EXISTS photo_url TEXT;

ALTER TABLE public.participant_teams
  DROP CONSTRAINT IF EXISTS participant_teams_notes_check;

ALTER TABLE public.participant_teams
  ADD CONSTRAINT participant_teams_notes_check
  CHECK (notes IS NULL OR char_length(notes) <= 2000);

COMMENT ON COLUMN public.attendees.photo_url IS 'URL pública de foto de perfil del asistente.';
COMMENT ON COLUMN public.event_registrations.photo_url IS 'Foto de perfil del firmante de la preinscripción.';
COMMENT ON COLUMN public.participant_teams.notes IS 'Comentarios / notas del equipo (editables en admin).';
COMMENT ON COLUMN public.participant_teams.photo_url IS 'Foto representativa del equipo (editable en admin).';

-- Bucket de fotos de perfil (lectura pública, subida anónima para el formulario)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'profile-photos',
  'profile-photos',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "Anyone can upload profile photos" ON storage.objects;
CREATE POLICY "Anyone can upload profile photos"
  ON storage.objects
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (bucket_id = 'profile-photos');

DROP POLICY IF EXISTS "Public can read profile photos" ON storage.objects;
CREATE POLICY "Public can read profile photos"
  ON storage.objects
  FOR SELECT
  TO public
  USING (bucket_id = 'profile-photos');

DROP POLICY IF EXISTS "Admins can update profile photos" ON storage.objects;
CREATE POLICY "Admins can update profile photos"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (bucket_id = 'profile-photos' AND public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Admins can delete profile photos" ON storage.objects;
CREATE POLICY "Admins can delete profile photos"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (bucket_id = 'profile-photos' AND public.is_admin(auth.uid()));

-- Actualizar submit RPC con photo_url del firmante (miembros llevan photo_url en JSON)
DROP FUNCTION IF EXISTS public.submit_event_registration(
  uuid, text, text, text, text, text, text, jsonb, int, text, text, text
);

CREATE OR REPLACE FUNCTION public.submit_event_registration(
  p_edition_id uuid,
  p_access_code text,
  p_first_name text,
  p_last_name text,
  p_email text,
  p_phone text,
  p_presentation_mode text,
  p_group_members jsonb,
  p_pintxos_count int,
  p_no_pintxo_reason text,
  p_dietary_notes text,
  p_notes text,
  p_photo_url text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_ok boolean;
  v_first text := trim(COALESCE(p_first_name, ''));
  v_last text := trim(COALESCE(p_last_name, ''));
  v_full text;
  v_email text := lower(trim(COALESCE(p_email, '')));
  v_phone text := NULLIF(trim(COALESCE(p_phone, '')), '');
  v_mode text := CASE WHEN p_presentation_mode = 'grupo' THEN 'grupo' ELSE 'solo' END;
  v_pintxos int := COALESCE(p_pintxos_count, 0);
  v_members jsonb := COALESCE(p_group_members, '[]'::jsonb);
  v_photo text := NULLIF(trim(COALESCE(p_photo_url, '')), '');
  v_id uuid;
BEGIN
  SELECT public.verify_registration_access(p_edition_id, p_access_code) INTO v_ok;
  IF NOT COALESCE(v_ok, false) THEN
    RAISE EXCEPTION 'Código de acceso incorrecto' USING ERRCODE = '42501';
  END IF;

  IF char_length(v_first) < 1 OR char_length(v_last) < 1 THEN
    RAISE EXCEPTION 'Nombre y apellidos obligatorios';
  END IF;

  v_full := left(trim(v_first || ' ' || v_last), 201);

  IF char_length(v_email) < 3 THEN
    RAISE EXCEPTION 'Email obligatorio';
  END IF;

  IF v_pintxos NOT IN (0, 1, 2, 3, 99) AND NOT (v_pintxos >= 0 AND v_pintxos <= 20) THEN
    RAISE EXCEPTION 'Número de pintxos no válido';
  END IF;

  IF v_pintxos = 0 AND NULLIF(trim(COALESCE(p_no_pintxo_reason, '')), '') IS NULL THEN
    RAISE EXCEPTION 'Indica a qué vienes si no traes pintxo';
  END IF;

  IF v_mode = 'grupo' THEN
    IF jsonb_typeof(v_members) <> 'array' OR jsonb_array_length(v_members) < 1 THEN
      RAISE EXCEPTION 'El grupo necesita al menos un acompañante';
    END IF;
  ELSE
    v_members := '[]'::jsonb;
  END IF;

  INSERT INTO public.event_registrations (
    edition_id,
    first_name,
    last_name,
    full_name,
    email,
    phone,
    presentation_mode,
    group_members,
    pintxos_count,
    brings_dish,
    no_pintxo_reason,
    attendance_status,
    guests_count,
    dietary_notes,
    notes,
    photo_url,
    status,
    attendee_id,
    team_id,
    review_notes,
    reviewed_at
  )
  VALUES (
    p_edition_id,
    left(v_first, 100),
    left(v_last, 100),
    v_full,
    left(v_email, 320),
    CASE WHEN v_phone IS NULL THEN NULL ELSE left(v_phone, 40) END,
    v_mode,
    v_members,
    v_pintxos,
    v_pintxos > 0,
    CASE WHEN v_pintxos = 0 THEN NULLIF(trim(p_no_pintxo_reason), '') ELSE NULL END,
    'yes',
    CASE WHEN v_mode = 'grupo' THEN GREATEST(jsonb_array_length(v_members), 0) ELSE 0 END,
    NULLIF(left(trim(COALESCE(p_dietary_notes, '')), 1000), ''),
    NULLIF(left(trim(COALESCE(p_notes, '')), 2000), ''),
    v_photo,
    'pending',
    NULL,
    NULL,
    NULL,
    NULL
  )
  RETURNING id INTO v_id;

  RETURN v_id;
END;
$$;

REVOKE ALL ON FUNCTION public.submit_event_registration(
  uuid, text, text, text, text, text, text, jsonb, int, text, text, text, text
) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_event_registration(
  uuid, text, text, text, text, text, text, jsonb, int, text, text, text, text
) TO anon, authenticated;

-- Accept: copiar fotos de firmante y miembros
CREATE OR REPLACE FUNCTION public.accept_event_registration(p_registration_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  r public.event_registrations%ROWTYPE;
  v_mode text;
  v_pintxos int;
  v_email text;
  v_phone text;
  v_people jsonb := '[]'::jsonb;
  v_member jsonb;
  v_first text;
  v_last text;
  v_full text;
  v_photo text;
  v_attendee_ids uuid[] := ARRAY[]::uuid[];
  v_primary_id uuid;
  v_team_id uuid;
  v_id uuid;
  v_missing text[] := ARRAY[]::text[];
  i int;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Solo admins' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO r
  FROM public.event_registrations
  WHERE id = p_registration_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Inscripción no encontrada';
  END IF;

  IF r.status = 'accepted' THEN
    RAISE EXCEPTION 'Esta inscripción ya estaba aceptada';
  END IF;

  v_mode := CASE WHEN r.presentation_mode = 'grupo' THEN 'grupo' ELSE 'solo' END;
  v_pintxos := COALESCE(r.pintxos_count, 0);
  v_email := NULLIF(trim(COALESCE(r.email, '')), '');
  v_phone := NULLIF(trim(COALESCE(r.phone, '')), '');

  IF v_email IS NULL THEN
    v_missing := array_append(v_missing, 'email');
  END IF;
  IF v_mode = 'grupo' AND (r.group_members IS NULL OR jsonb_array_length(COALESCE(r.group_members, '[]'::jsonb)) = 0) THEN
    v_missing := array_append(v_missing, 'miembros del grupo');
  END IF;
  IF v_pintxos = 0 AND NULLIF(trim(COALESCE(r.no_pintxo_reason, '')), '') IS NULL THEN
    v_missing := array_append(v_missing, 'a qué viene / qué trae');
  END IF;

  v_first := trim(COALESCE(NULLIF(r.first_name, ''), split_part(r.full_name, ' ', 1), r.full_name));
  v_last := trim(COALESCE(
    NULLIF(r.last_name, ''),
    NULLIF(substr(r.full_name, length(split_part(r.full_name, ' ', 1)) + 1), ''),
    ''
  ));

  v_people := jsonb_build_array(
    jsonb_build_object(
      'first_name', v_first,
      'last_name', v_last,
      'is_submitter', true,
      'photo_url', NULLIF(trim(COALESCE(r.photo_url, '')), '')
    )
  );

  IF v_mode = 'grupo' THEN
    FOR v_member IN
      SELECT value FROM jsonb_array_elements(COALESCE(r.group_members, '[]'::jsonb))
    LOOP
      v_first := trim(COALESCE(v_member->>'first_name', ''));
      v_last := trim(COALESCE(v_member->>'last_name', ''));
      IF v_first = '' AND v_last = '' THEN
        CONTINUE;
      END IF;
      v_people := v_people || jsonb_build_array(
        jsonb_build_object(
          'first_name', COALESCE(NULLIF(v_first, ''), 'Pendiente'),
          'last_name', COALESCE(NULLIF(v_last, ''), 'Pendiente'),
          'is_submitter', false,
          'photo_url', NULLIF(trim(COALESCE(v_member->>'photo_url', '')), '')
        )
      );
    END LOOP;
  END IF;

  FOR i IN 0 .. jsonb_array_length(v_people) - 1 LOOP
    v_member := v_people->i;
    v_first := left(trim(v_member->>'first_name'), 100);
    v_last := left(trim(v_member->>'last_name'), 100);
    v_full := left(trim(v_first || ' ' || v_last), 200);
    v_photo := NULLIF(trim(COALESCE(v_member->>'photo_url', '')), '');

    INSERT INTO public.attendees (
      edition_id,
      first_name,
      last_name,
      full_name,
      email,
      phone,
      dietary_notes,
      no_pintxo_reason,
      pintxos_count,
      presentation_mode,
      is_submitter,
      registration_id,
      photo_url,
      notes
    )
    VALUES (
      r.edition_id,
      v_first,
      v_last,
      v_full,
      v_email,
      v_phone,
      NULLIF(trim(COALESCE(r.dietary_notes, '')), ''),
      CASE WHEN v_pintxos = 0 THEN NULLIF(trim(COALESCE(r.no_pintxo_reason, '')), '') ELSE NULL END,
      CASE WHEN (v_member->>'is_submitter')::boolean THEN v_pintxos ELSE 0 END,
      v_mode,
      (v_member->>'is_submitter')::boolean,
      r.id,
      v_photo,
      trim(BOTH ' · ' FROM concat_ws(
        ' · ',
        CASE WHEN (v_member->>'is_submitter')::boolean THEN 'Contacto de la inscripción' ELSE 'Datos de contacto del firmante' END,
        NULLIF(trim(COALESCE(r.notes, '')), ''),
        'Preinscripción ' || left(r.id::text, 8)
      ))
    )
    RETURNING id INTO v_id;

    v_attendee_ids := array_append(v_attendee_ids, v_id);
    IF (v_member->>'is_submitter')::boolean THEN
      v_primary_id := v_id;
    END IF;
  END LOOP;

  IF v_primary_id IS NULL THEN
    v_primary_id := v_attendee_ids[1];
  END IF;

  IF v_primary_id IS NULL THEN
    RAISE EXCEPTION 'No se pudieron crear los asistentes';
  END IF;

  INSERT INTO public.participant_teams (edition_id, title, planned_pintxos_count)
  VALUES (r.edition_id, 'Pendiente', v_pintxos)
  RETURNING id INTO v_team_id;

  INSERT INTO public.participant_team_members (team_id, attendee_id)
  SELECT v_team_id, unnest(v_attendee_ids);

  UPDATE public.event_registrations
  SET
    status = 'accepted',
    attendee_id = v_primary_id,
    team_id = v_team_id,
    reviewed_at = now()
  WHERE id = r.id
    AND status <> 'accepted';

  RETURN jsonb_build_object(
    'attendee_id', v_primary_id,
    'team_id', v_team_id,
    'attendee_count', coalesce(array_length(v_attendee_ids, 1), 0),
    'missing', to_jsonb(v_missing)
  );
END;
$$;
