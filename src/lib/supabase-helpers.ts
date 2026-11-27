import { supabase } from "@/integrations/supabase/client";

export type Edition = {
  id: string;
  year: number;
  contest_name: string;
  voting_open: boolean;
  results_published: boolean;
  is_active?: boolean;
  /** ISO date YYYY-MM-DD */
  event_date?: string | null;
  created_at: string;
  updated_at: string;
};

const EVENT_DATE_LOCALES: Record<string, string> = {
  es: "es-ES",
  ca: "ca-ES",
  en: "en-GB",
  eu: "eu-ES",
  it: "it-IT",
};

/** Format edition event_date for hero (locale-aware). */
export function formatEditionEventDate(isoDate: string | null | undefined, locale = "es"): string | null {
  if (!isoDate) return null;
  const d = new Date(`${isoDate.slice(0, 10)}T12:00:00`);
  if (Number.isNaN(d.getTime())) return null;
  const formatted = d.toLocaleDateString(EVENT_DATE_LOCALES[locale] ?? "es-ES", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  return formatted.replace(/,/g, "");
}

type AccessCodeValidationResult =
  | { ok: true; data: { id: string; code: string; used: boolean; edition_id: string } }
  | { ok: false; reason: "invalid" | "used" };

/** Fetch all editions (years). Returns [] if table does not exist (migrations not applied). */
export async function fetchEditions(): Promise<Edition[]> {
  const { data, error } = await supabase
    .from("editions")
    .select("*")
    .order("year", { ascending: false });
  if (error) {
    const msg = (error as { message?: string }).message ?? "";
    if (msg.includes("does not exist") || (error as { code?: string }).code === "42P01") return [];
    throw error;
  }
  return data ?? [];
}

/** Fetch edition by year (2026, 2027, ...). Returns null if table does not exist. */
export async function fetchEditionByYear(year: number): Promise<Edition | null> {
  const { data, error } = await supabase
    .from("editions")
    .select("*")
    .eq("year", year)
    .maybeSingle();
  if (error) {
    const msg = (error as { message?: string }).message ?? "";
    if (msg.includes("does not exist") || (error as { code?: string }).code === "42P01") return null;
    throw error;
  }
  return data;
}

/** Fetch current edition (active one, or most recent). Falls back to contest_settings if editions not yet migrated. */
export async function fetchCurrentEdition(): Promise<Edition | null> {
  const editions = await fetchEditions();
  if (editions.length > 0) {
    const active = editions.find((e) => e.is_active);
    return active ?? editions[0];
  }
  // Fallback: contest_settings (pre-migration)
  const { data, error } = await supabase
    .from("contest_settings")
    .select("*")
    .limit(1)
    .maybeSingle();
  if (error || !data) return null;
  return {
    id: data.id,
    year: new Date().getFullYear(),
    contest_name: data.contest_name,
    voting_open: data.voting_open,
    results_published: data.results_published,
    created_at: data.created_at,
    updated_at: data.updated_at,
  };
}

/** @deprecated Use fetchCurrentEdition or fetchEditionByYear. Kept for backward compat. */
export async function fetchContestSettings() {
  const edition = await fetchCurrentEdition();
  if (edition)
    return {
      contest_name: edition.contest_name,
      voting_open: edition.voting_open,
      results_published: edition.results_published,
    };
  const { data, error } = await supabase
    .from("contest_settings")
    .select("*")
    .limit(1)
    .single();
  if (error) throw error;
  return data;
}

/** Validate access code for the given edition. Uses current edition if editionId not provided. */
export async function validateAccessCode(
  code: string,
  editionId?: string
): Promise<AccessCodeValidationResult> {
  let q = supabase
    .from("access_codes")
    .select("id, code, used, edition_id")
    .eq("code", code.toUpperCase().trim());

  if (editionId) q = q.eq("edition_id", editionId);
  else {
    const edition = await fetchCurrentEdition();
    if (edition) q = q.eq("edition_id", edition.id);
  }

  const { data, error } = await q.maybeSingle();
  if (error) throw error;
  if (!data) return { ok: false, reason: "invalid" } as AccessCodeValidationResult;
  if (data.used) return { ok: false, reason: "used" } as AccessCodeValidationResult;
  return { ok: true, data } as AccessCodeValidationResult;
}

/** Fetch dishes for an edition. Uses current edition if editionId not provided. Fallback: si la edición activa no tiene pintxos, muestra todos. */
export async function fetchDishes(editionId?: string) {
  let q = supabase.from("dishes").select("*").order("created_at", { ascending: true });
  if (editionId) {
    q = q.eq("edition_id", editionId);
  } else {
    const edition = await fetchCurrentEdition();
    if (edition) q = q.eq("edition_id", edition.id);
  }
  const { data, error } = await q;
  if (error) throw error;
  const dishes = data ?? [];
  if (dishes.length > 0) return dishes;
  if (!editionId) {
    const { data: allData, error: allError } = await supabase
      .from("dishes")
      .select("*")
      .order("created_at", { ascending: true });
    if (!allError && (allData?.length ?? 0) > 0) return allData ?? [];
  }
  return dishes;
}

/** Fetch categories for an edition. Uses current edition if editionId not provided. */
export async function fetchCategories(editionId?: string) {
  let q = supabase.from("categories").select("*").order("display_order", { ascending: true });
  if (editionId) q = q.eq("edition_id", editionId);
  else {
    const edition = await fetchCurrentEdition();
    if (edition) q = q.eq("edition_id", edition.id);
  }
  const { data, error } = await q;
  if (error) throw error;
  return data ?? [];
}

export async function fetchVotesForCode(accessCodeId: string) {
  const { data, error } = await supabase
    .from("votes")
    .select("*")
    .eq("access_code_id", accessCodeId);
  if (error) throw error;
  return data ?? [];
}

export async function submitVote(
  accessCodeId: string,
  dishId: string,
  categoryId: string,
  editionId: string
) {
  const { error } = await supabase.from("votes").upsert(
    {
      access_code_id: accessCodeId,
      dish_id: dishId,
      category_id: categoryId,
      edition_id: editionId,
      liked: true,
    },
    { onConflict: "access_code_id,category_id" }
  );
  if (error) throw error;
}

/** Fetch all votes for an edition. Uses current edition if editionId not provided. */
export async function fetchAllVotes(editionId?: string) {
  let q = supabase.from("votes").select("*, dishes(name, author), categories(name)");
  if (editionId) q = q.eq("edition_id", editionId);
  else {
    const edition = await fetchCurrentEdition();
    if (edition) q = q.eq("edition_id", edition.id);
  }
  const { data, error } = await q;
  if (error) throw error;
  return data ?? [];
}

export function getDishPhotoUrl(path: string) {
  const { data } = supabase.storage.from("dish-photos").getPublicUrl(path);
  return data.publicUrl;
}

export async function uploadDishPhoto(file: File) {
  const ext = file.name.split(".").pop();
  const fileName = `${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage
    .from("dish-photos")
    .upload(fileName, file);
  if (error) throw error;
  return getDishPhotoUrl(fileName);
}

export function getProfilePhotoUrl(path: string) {
  const { data } = supabase.storage.from("profile-photos").getPublicUrl(path);
  return data.publicUrl;
}

/** Upload profile photo for registration / attendees / teams. Returns public URL. */
export async function uploadProfilePhoto(file: File) {
  const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
  if (!["jpg", "jpeg", "png", "gif", "webp"].includes(ext)) {
    throw new Error("Formato no válido. Usa JPG, PNG, GIF o WebP.");
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error("La foto no puede superar 5 MB.");
  }
  const fileName = `${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from("profile-photos").upload(fileName, file, {
    cacheControl: "3600",
    upsert: false,
  });
  if (error) throw error;
  return getProfilePhotoUrl(fileName);
}

/** Get public URL for event photo */
export function getEventPhotoUrl(path: string) {
  const { data } = supabase.storage.from("event-photos").getPublicUrl(path);
  return data.publicUrl;
}

/** Upload event photo (public, no auth required). Returns URL. */
export async function uploadEventPhoto(file: File, editionId?: string) {
  const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
  if (!["jpg", "jpeg", "png", "gif", "webp"].includes(ext)) {
    throw new Error("Formato no válido. Usa JPG, PNG, GIF o WebP.");
  }
  const fileName = `${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from("event-photos").upload(fileName, file, {
    cacheControl: "3600",
    upsert: false,
  });
  if (error) throw error;
  const url = getEventPhotoUrl(fileName);
  const { error: insertError } = await supabase.from("event_photos").insert({
    storage_path: fileName,
    ...(editionId && { edition_id: editionId }),
  });
  if (insertError) throw insertError;
  return url;
}

/** Fetch random event photos for carousel. Excludes hidden. Muestra fotos de la edición activa + fotos sin edición. Fallback: si no hay con filtro, devuelve todas. */
export async function fetchRandomEventPhotos(count = 4, editionId?: string) {
  const edition = editionId ? null : await fetchCurrentEdition();
  const targetEditionId = editionId ?? edition?.id;

  let q = supabase.from("event_photos").select("storage_path").eq("is_hidden", false);
  if (targetEditionId) {
    q = q.or(`edition_id.eq.${targetEditionId},edition_id.is.null`);
  }
  const { data, error } = await q;
  if (error) throw error;
  let all = data ?? [];

  // Fallback: si no hay fotos con filtro de edición, intentar sin filtro (todas)
  if (all.length === 0 && targetEditionId) {
    const { data: fallback } = await supabase
      .from("event_photos")
      .select("storage_path")
      .eq("is_hidden", false);
    all = fallback ?? [];
  }

  const shuffled = [...all].sort(() => Math.random() - 0.5);
  const selected = shuffled.slice(0, Math.min(count, shuffled.length));
  return selected.map((p) => getEventPhotoUrl(p.storage_path));
}

export function generateAccessCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

/** Edition immediately before the current/active one (by year). */
export async function fetchPreviousEdition(current?: Edition | null): Promise<Edition | null> {
  const edition = current ?? (await fetchCurrentEdition());
  if (!edition) return null;
  const editions = await fetchEditions();
  const previous = editions
    .filter((e) => e.year < edition.year)
    .sort((a, b) => b.year - a.year)[0];
  return previous ?? null;
}

export type PreviousEditionDish = {
  id: string;
  name: string;
  author: string;
  image_url: string | null;
  description: string | null;
};

/** Dishes from a past edition (no winner labels). */
export async function fetchPreviousEditionShowcase(editionId: string): Promise<PreviousEditionDish[]> {
  const dishes = await fetchDishes(editionId);
  return dishes.map((dish) => ({
    id: dish.id,
    name: dish.name,
    author: dish.author,
    image_url: dish.image_url,
    description: dish.description,
  }));
}

export type GroupMemberInput = {
  first_name: string;
  last_name: string;
  photo_url?: string | null;
};

export type EventRegistrationInput = {
  edition_id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone?: string | null;
  presentation_mode: "solo" | "grupo";
  group_members: GroupMemberInput[];
  pintxos_count: number;
  no_pintxo_reason?: string | null;
  dietary_notes?: string | null;
  notes?: string | null;
  photo_url?: string | null;
};

export async function verifyRegistrationAccess(editionId: string, code: string): Promise<boolean> {
  const { data, error } = await supabase.rpc("verify_registration_access", {
    p_edition_id: editionId,
    p_code: code.trim(),
  });
  if (error) throw error;
  return data === true;
}

export function registrationUnlockStorageKey(editionId: string) {
  return `aitortilla.reg.unlock.${editionId}`;
}

export async function submitEventRegistration(
  input: EventRegistrationInput & { access_code: string }
) {
  const firstName = input.first_name.trim().slice(0, 100);
  const lastName = input.last_name.trim().slice(0, 100);
  const members =
    input.presentation_mode === "grupo"
      ? input.group_members
          .map((m) => ({
            first_name: m.first_name.trim().slice(0, 100),
            last_name: m.last_name.trim().slice(0, 100),
            photo_url: m.photo_url?.trim() || null,
          }))
          .filter((m) => m.first_name && m.last_name)
      : [];

  const photoUrl = input.photo_url?.trim() || null;

  const { error: rpcError } = await supabase.rpc("submit_event_registration", {
    p_edition_id: input.edition_id,
    p_access_code: input.access_code,
    p_first_name: firstName,
    p_last_name: lastName,
    p_email: input.email.trim().toLowerCase(),
    p_phone: input.phone?.trim().slice(0, 40) || null,
    p_presentation_mode: input.presentation_mode,
    p_group_members: members,
    p_pintxos_count: input.pintxos_count,
    p_no_pintxo_reason:
      input.pintxos_count === 0 ? input.no_pintxo_reason?.trim() || null : null,
    p_dietary_notes: input.dietary_notes?.trim() || null,
    p_notes: input.notes?.trim() || null,
    p_photo_url: photoUrl,
  });

  if (!rpcError) return;

  // Fallback si la RPC aún no está desplegada
  const rpcMissing =
    (rpcError as { code?: string }).code === "PGRST202" ||
    /function .*submit_event_registration/i.test(rpcError.message || "");
  if (!rpcMissing) throw rpcError;

  const ok = await verifyRegistrationAccess(input.edition_id, input.access_code);
  if (!ok) throw new Error("Código de acceso incorrecto");

  const fullName = `${firstName} ${lastName}`.trim().slice(0, 201);
  const { error } = await supabase.from("event_registrations").insert({
    edition_id: input.edition_id,
    first_name: firstName,
    last_name: lastName,
    full_name: fullName,
    email: input.email.trim().toLowerCase(),
    phone: input.phone?.trim().slice(0, 40) || null,
    presentation_mode: input.presentation_mode,
    group_members: members,
    pintxos_count: input.pintxos_count,
    brings_dish: input.pintxos_count > 0,
    no_pintxo_reason:
      input.pintxos_count === 0 ? input.no_pintxo_reason?.trim() || null : null,
    attendance_status: "yes",
    guests_count: members.length,
    dietary_notes: input.dietary_notes?.trim() || null,
    notes: input.notes?.trim() || null,
    photo_url: photoUrl,
    status: "pending",
    attendee_id: null,
    team_id: null,
    review_notes: null,
    reviewed_at: null,
  });
  if (error) throw error;
}

export async function fetchRegistrationAccessCode(editionId: string): Promise<string | null> {
  const { data, error } = await supabase
    .from("edition_registration_secrets")
    .select("code")
    .eq("edition_id", editionId)
    .maybeSingle();
  if (error) {
    const code = (error as { code?: string }).code;
    if (code === "PGRST205" || code === "42P01" || code === "42501") return null;
    throw error;
  }
  return data?.code ?? null;
}

export async function upsertRegistrationAccessCode(editionId: string, code: string) {
  const trimmed = code.trim();
  if (trimmed.length < 4) throw new Error("El código debe tener al menos 4 caracteres");
  const { error } = await supabase.from("edition_registration_secrets").upsert(
    { edition_id: editionId, code: trimmed },
    { onConflict: "edition_id" }
  );
  if (error) throw error;
}

export type EventRegistration = {
  id: string;
  edition_id: string;
  first_name?: string | null;
  last_name?: string | null;
  full_name: string;
  email: string;
  phone: string | null;
  presentation_mode?: "solo" | "grupo" | null;
  group_members?: GroupMemberInput[] | null;
  pintxos_count?: number | null;
  no_pintxo_reason?: string | null;
  organization?: string | null;
  attendance_status?: "yes" | "maybe" | "no" | null;
  brings_dish?: boolean | null;
  team_name?: string | null;
  guests_count?: number | null;
  dietary_notes: string | null;
  notes: string | null;
  photo_url?: string | null;
  status: "pending" | "accepted" | "rejected";
  attendee_id: string | null;
  team_id?: string | null;
  review_notes: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
};

export async function fetchEventRegistrations(editionId?: string): Promise<EventRegistration[]> {
  let q = supabase.from("event_registrations").select("*").order("created_at", { ascending: false });
  if (editionId) q = q.eq("edition_id", editionId);
  const { data, error } = await q;
  if (error) throw error;
  return (data ?? []) as EventRegistration[];
}

export function getRegistrationDisplayName(reg: EventRegistration): string {
  const composed = `${reg.first_name ?? ""} ${reg.last_name ?? ""}`.trim();
  return composed || reg.full_name;
}

/** 99 = opción humorística "dar de comer a todo Gràcia" */
export function formatPintxosLabel(count: number | null | undefined): string {
  const n = count ?? 0;
  if (n === 99) return "Voy a dar de comer a todo Gràcia";
  if (n <= 0) return "Sin pintxo";
  return `${n} pintxo${n === 1 ? "" : "s"}`;
}

export function getRegistrationMissingFields(reg: EventRegistration): string[] {
  const missing: string[] = [];
  if (!reg.email?.trim()) missing.push("email");
  if (reg.presentation_mode === "grupo" && !(reg.group_members?.length)) {
    missing.push("miembros del grupo");
  }
  if ((reg.pintxos_count ?? 0) === 0 && !reg.no_pintxo_reason?.trim()) {
    missing.push("a qué viene / qué trae");
  }
  return missing;
}

type AcceptAttendeeSeed = {
  first_name: string;
  last_name: string;
  is_submitter: boolean;
  photo_url?: string | null;
};

async function cleanupAcceptArtifacts(attendeeIds: string[], teamId?: string | null) {
  if (teamId) {
    await supabase.from("participant_team_members").delete().eq("team_id", teamId);
    await supabase.from("participant_teams").delete().eq("id", teamId);
  }
  if (attendeeIds.length) {
    await supabase.from("attendees").delete().in("id", attendeeIds);
  }
}

/** Accept a pre-registration: alta de asistente(s) + equipo Pendiente + pintxos previstos. */
export async function acceptEventRegistration(reg: EventRegistration): Promise<{ missing: string[] }> {
  if (reg.status === "accepted") throw new Error("Esta inscripción ya estaba aceptada");

  const { data: rpcData, error: rpcError } = await supabase.rpc("accept_event_registration", {
    p_registration_id: reg.id,
  });

  if (!rpcError) {
    const payload = (rpcData ?? {}) as { missing?: string[] | unknown };
    const missing = Array.isArray(payload.missing)
      ? payload.missing.map(String)
      : getRegistrationMissingFields(reg);
    return { missing };
  }

  const rpcMissing =
    (rpcError as { code?: string }).code === "PGRST202" ||
    /function .*accept_event_registration/i.test(rpcError.message || "");
  if (!rpcMissing) throw rpcError;

  // Fallback cliente (con rollback) si la RPC aún no está desplegada
  const missing = getRegistrationMissingFields(reg);
  const email = reg.email?.trim() || null;
  const phone = reg.phone?.trim()?.slice(0, 40) || null;
  const mode = reg.presentation_mode === "grupo" ? "grupo" : "solo";
  const pintxos = reg.pintxos_count ?? 0;

  const people: AcceptAttendeeSeed[] = [
    {
      first_name: (reg.first_name ?? getRegistrationDisplayName(reg).split(" ")[0] ?? "")
        .trim()
        .slice(0, 100),
      last_name: (reg.last_name ?? getRegistrationDisplayName(reg).split(" ").slice(1).join(" ") ?? "")
        .trim()
        .slice(0, 100),
      is_submitter: true,
      photo_url: reg.photo_url?.trim() || null,
    },
  ];

  if (mode === "grupo") {
    for (const m of reg.group_members ?? []) {
      const first = m.first_name?.trim() ?? "";
      const last = m.last_name?.trim() ?? "";
      if (!first && !last) continue;
      people.push({
        first_name: (first || "Pendiente").slice(0, 100),
        last_name: (last || "Pendiente").slice(0, 100),
        is_submitter: false,
        photo_url: m.photo_url?.trim() || null,
      });
    }
  }

  const attendeeRows = people.map((p) => {
    const fullName = `${p.first_name} ${p.last_name}`.trim().slice(0, 200);
    return {
      edition_id: reg.edition_id,
      first_name: p.first_name,
      last_name: p.last_name,
      full_name: fullName,
      email,
      phone,
      dietary_notes: reg.dietary_notes?.trim() || null,
      no_pintxo_reason: pintxos === 0 ? reg.no_pintxo_reason?.trim() || null : null,
      pintxos_count: p.is_submitter ? pintxos : 0,
      presentation_mode: mode,
      is_submitter: p.is_submitter,
      registration_id: reg.id,
      photo_url: p.photo_url || null,
      notes: [
        p.is_submitter ? "Contacto de la inscripción" : "Datos de contacto del firmante",
        reg.notes?.trim() || null,
        `Preinscripción ${reg.id.slice(0, 8)}`,
      ]
        .filter(Boolean)
        .join(" · "),
    };
  });

  const { data: createdAttendees, error: attendeeError } = await supabase
    .from("attendees")
    .insert(attendeeRows)
    .select("id, is_submitter");
  if (attendeeError) throw attendeeError;
  if (!createdAttendees?.length) throw new Error("No se pudieron crear los asistentes");

  const attendeeIds = createdAttendees.map((a) => a.id);
  const primary = createdAttendees.find((a) => a.is_submitter) ?? createdAttendees[0];

  const { data: team, error: teamError } = await supabase
    .from("participant_teams")
    .insert({
      edition_id: reg.edition_id,
      title: "Pendiente",
      planned_pintxos_count: pintxos,
    })
    .select("id")
    .single();
  if (teamError) {
    await cleanupAcceptArtifacts(attendeeIds);
    throw teamError;
  }

  const { error: membersError } = await supabase.from("participant_team_members").insert(
    createdAttendees.map((a) => ({
      team_id: team.id,
      attendee_id: a.id,
    }))
  );
  if (membersError) {
    await cleanupAcceptArtifacts(attendeeIds, team.id);
    throw membersError;
  }

  const { data: updated, error: updateError } = await supabase
    .from("event_registrations")
    .update({
      status: "accepted",
      attendee_id: primary.id,
      team_id: team.id,
      reviewed_at: new Date().toISOString(),
    })
    .eq("id", reg.id)
    .neq("status", "accepted")
    .select("id")
    .maybeSingle();

  if (updateError || !updated) {
    await cleanupAcceptArtifacts(attendeeIds, team.id);
    throw updateError ?? new Error("Esta inscripción ya estaba aceptada o no se pudo actualizar");
  }

  return { missing };
}

export async function rejectEventRegistration(regId: string, reviewNotes?: string) {
  const { error } = await supabase
    .from("event_registrations")
    .update({
      status: "rejected",
      review_notes: reviewNotes?.trim() || null,
      reviewed_at: new Date().toISOString(),
    })
    .eq("id", regId);
  if (error) throw error;
}

/** Delete a pre-registration only. Does not remove attendees/teams created on accept. */
export async function deleteEventRegistration(regId: string) {
  const { error } = await supabase.from("event_registrations").delete().eq("id", regId);
  if (error) throw error;
}

export type BasesContent = {
  locale: string;
  title: string;
  lead: string;
  body: string;
  map_query: string;
  updated_at?: string;
};

export async function fetchBasesContent(locale: string): Promise<BasesContent | null> {
  const { data, error } = await supabase
    .from("bases_content")
    .select("locale, title, lead, body, map_query, updated_at")
    .eq("locale", locale)
    .maybeSingle();
  if (error) {
    const code = (error as { code?: string }).code;
    if (code === "PGRST205" || code === "42P01") return null;
    throw error;
  }
  if (data) return data as BasesContent;

  if (locale !== "es") {
    const { data: fallback, error: fallbackError } = await supabase
      .from("bases_content")
      .select("locale, title, lead, body, map_query, updated_at")
      .eq("locale", "es")
      .maybeSingle();
    if (fallbackError) {
      const code = (fallbackError as { code?: string }).code;
      if (code === "PGRST205" || code === "42P01") return null;
      throw fallbackError;
    }
    return (fallback as BasesContent) ?? null;
  }
  return null;
}

export async function upsertBasesContent(content: Omit<BasesContent, "updated_at">) {
  const { error } = await supabase.from("bases_content").upsert(
    {
      locale: content.locale,
      title: content.title.trim(),
      lead: content.lead,
      body: content.body,
      map_query: content.map_query.trim() || "Carrer de Martí 136, 08024 Barcelona, Spain",
    },
    { onConflict: "locale" }
  );
  if (error) throw error;
}
