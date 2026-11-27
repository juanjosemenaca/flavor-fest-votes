import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  fetchDishes,
  fetchCategories,
  fetchContestSettings,
  fetchAllVotes,
  fetchEditions,
  fetchEditionByYear,
  uploadDishPhoto,
  uploadProfilePhoto,
  generateAccessCode,
  getEventPhotoUrl,
  fetchEventRegistrations,
  acceptEventRegistration,
  rejectEventRegistration,
  deleteEventRegistration,
  fetchBasesContent,
  upsertBasesContent,
  fetchRegistrationAccessCode,
  upsertRegistrationAccessCode,
  getRegistrationDisplayName,
  formatPintxosLabel,
  type EventRegistration,
} from "@/lib/supabase-helpers";
import type { Locale } from "@/i18n";
import { DEFAULT_BASES_ES } from "@/content/defaultBasesEs";
import { getDefaultBasesForLocale } from "@/content/defaultBasesLocalized";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import GildaLogo from "@/components/GildaLogo";
import LanguageSelector from "@/components/LanguageSelector";
import { useI18n } from "@/i18n";
import { PHOTOS_UPLOAD_ENABLED } from "@/config/features";
import { QRCodeSVG } from "qrcode.react";
import {
  Plus,
  Minus,
  Trash2,
  LogOut,
  Trophy,
  Tag,
  KeyRound,
  Settings,
  Copy,
  Printer,
  Users,
  Pencil,
  Camera,
  Eye,
  EyeOff,
  MessageSquare,
  UserPlus,
  Check,
  X,
  FileText,
  Save,
  ChevronDown,
  ChevronRight,
} from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import type { Session } from "@supabase/supabase-js";

const AdminDashboard = () => {
  const { t } = useI18n();
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedYear, setSelectedYear] = useState<number | null>(null);
  const [newEditionYear, setNewEditionYear] = useState<string>("");
  const [newEditionEventDate, setNewEditionEventDate] = useState<string>("");
  const [editionEventDateDraft, setEditionEventDateDraft] = useState<string>("");
  const [registrationCodeDraft, setRegistrationCodeDraft] = useState<string>("");
  const [showOriginalByCategory, setShowOriginalByCategory] = useState<Record<string, boolean>>({});
  const [expandedAcceptedRegIds, setExpandedAcceptedRegIds] = useState<Record<string, boolean>>({});
  const [basesLocale, setBasesLocale] = useState<Locale>("es");
  const [basesDraft, setBasesDraft] = useState({
    title: "",
    lead: "",
    body: "",
    map_query: "Carrer de Martí 136, 08024 Barcelona, Spain",
  });
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
      if (!s) navigate("/");
      setLoading(false);
    });
    supabase.auth.getSession().then(({ data: { session: s } }) => {
      setSession(s);
      if (!s) navigate("/");
      setLoading(false);
    });
    return () => subscription.unsubscribe();
  }, [navigate]);

  const { data: editions = [] } = useQuery({
    queryKey: ["editions"],
    queryFn: fetchEditions,
    enabled: !!session,
  });

  const effectiveYear = selectedYear ?? editions[0]?.year ?? new Date().getFullYear();
  const editionId = editions.find((e) => e.year === effectiveYear)?.id ?? null;
  const isLegacyMode = editions.length === 0;

  const { data: dishes = [] } = useQuery({
    queryKey: ["dishes", editionId ?? "legacy"],
    queryFn: () => fetchDishes(editionId ?? undefined),
    enabled: !!session && (!!editionId || isLegacyMode),
  });
  const { data: categories = [] } = useQuery({
    queryKey: ["categories", editionId ?? "legacy"],
    queryFn: () => fetchCategories(editionId ?? undefined),
    enabled: !!session && (!!editionId || isLegacyMode),
  });
  const { data: settings } = useQuery({
    queryKey: ["contest-settings", effectiveYear],
    queryFn: async () => {
      try {
        const edition = await fetchEditionByYear(effectiveYear);
        if (edition) return { contest_name: edition.contest_name, voting_open: edition.voting_open, results_published: edition.results_published, id: edition.id };
      } catch {
        /* editions table may not exist */
      }
      return fetchContestSettings();
    },
    enabled: !!session,
  });
  const { data: votes = [] } = useQuery({
    queryKey: ["all-votes", editionId ?? "legacy"],
    queryFn: () => fetchAllVotes(editionId ?? undefined),
    enabled: !!session && (!!editionId || isLegacyMode),
  });
  const { data: voteAdjustments = [] } = useQuery({
    queryKey: ["vote-adjustments", editionId ?? "legacy"],
    queryFn: async () => {
      const { data, error } = editionId
        ? await supabase.from("vote_adjustments").select("*").eq("edition_id", editionId)
        : await supabase.from("vote_adjustments").select("*");
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!session && (!!editionId || isLegacyMode),
  });

  const { data: accessCodes = [] } = useQuery({
    queryKey: ["access-codes", editionId ?? "legacy"],
    queryFn: async () => {
      const q = supabase.from("access_codes").select("*").order("created_at", { ascending: false });
      const { data, error } = editionId ? await q.eq("edition_id", editionId) : await q;
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!session && (!!editionId || isLegacyMode),
  });

  const { data: attendees = [] } = useQuery({
    queryKey: ["attendees", editionId ?? "legacy"],
    queryFn: async () => {
      const q = supabase.from("attendees").select("*").order("created_at", { ascending: false });
      const { data, error } = editionId ? await q.eq("edition_id", editionId) : await q;
      if (error) {
        if ((error as { code?: string }).code === "PGRST205") return [];
        throw error;
      }
      return data ?? [];
    },
    enabled: !!session && (!!editionId || isLegacyMode),
  });

  const { data: participantTeams = [] } = useQuery({
    queryKey: ["participant-teams", editionId ?? "legacy"],
    queryFn: async () => {
      const q = supabase.from("participant_teams").select("*").order("team_number", { ascending: true });
      const { data, error } = editionId ? await q.eq("edition_id", editionId) : await q;
      if (error) {
        if ((error as { code?: string }).code === "PGRST205") return [];
        throw error;
      }
      return data ?? [];
    },
    enabled: !!session && (!!editionId || isLegacyMode),
  });

  const { data: eventPhotos = [] } = useQuery({
    queryKey: ["event-photos"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("event_photos")
        .select("id, storage_path, is_hidden, created_at")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!session,
  });

  const { data: registrations = [] } = useQuery({
    queryKey: ["event-registrations", editionId ?? "legacy"],
    queryFn: () => fetchEventRegistrations(editionId ?? undefined),
    enabled: !!session && (!!editionId || isLegacyMode),
  });
  const pendingRegistrations = registrations.filter((r) => r.status === "pending");

  const { data: basesContent } = useQuery({
    queryKey: ["bases-content-admin", basesLocale],
    queryFn: () => fetchBasesContent(basesLocale),
    enabled: !!session,
  });

  /** Castellano = versión maestra editable; sirve para pegar y traducir otros idiomas. */
  const { data: basesSpanishMaster } = useQuery({
    queryKey: ["bases-content-admin", "es"],
    queryFn: () => fetchBasesContent("es"),
    enabled: !!session,
  });

  useEffect(() => {
    if (basesContent) {
      setBasesDraft({
        title: basesContent.title,
        lead: basesContent.lead,
        body: basesContent.body,
        map_query: basesContent.map_query,
      });
      return;
    }
    // Sin fila guardada: traducción empaquetada del castellano maestro (default).
    const fallback = getDefaultBasesForLocale(basesLocale);
    setBasesDraft({
      title: fallback.title,
      lead: fallback.lead,
      body: fallback.body,
      map_query: fallback.map_query,
    });
  }, [basesContent, basesLocale]);

  useEffect(() => {
    const edition = editions.find((e) => e.year === effectiveYear) as { event_date?: string | null } | undefined;
    setEditionEventDateDraft(edition?.event_date?.slice(0, 10) ?? "");
  }, [editions, effectiveYear]);

  const { data: registrationAccessCode } = useQuery({
    queryKey: ["registration-access-code", editionId ?? "none"],
    queryFn: () => fetchRegistrationAccessCode(editionId!),
    enabled: !!session && !!editionId,
  });

  useEffect(() => {
    setRegistrationCodeDraft(registrationAccessCode ?? "");
  }, [registrationAccessCode]);

  const { data: suggestions = [] } = useQuery({
    queryKey: ["suggestions"],
    queryFn: async () => {
      const { data, error } = await supabase.from("suggestions").select("*").order("created_at", { ascending: false });
      if (error) {
        if ((error as { code?: string }).code === "PGRST205") return [];
        throw error;
      }
      return data ?? [];
    },
    enabled: !!session,
  });

  const { data: participantTeamMembers = [] } = useQuery({
    queryKey: ["participant-team-members"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("participant_team_members")
        .select("*");
      if (error) {
        if ((error as { code?: string }).code === "PGRST205") return [];
        throw error;
      }
      return data ?? [];
    },
    enabled: !!session,
  });

  // --- Dish Management ---
  const [newDish, setNewDish] = useState({ name: "", teamId: "", description: "" });
  const [dishPhoto, setDishPhoto] = useState<File | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);

  const addDishMutation = useMutation({
    mutationFn: async () => {
      if (!editionId && !isLegacyMode) throw new Error("Selecciona una edición");
      const team = participantTeams.find((t) => t.id === newDish.teamId);
      if (!team) throw new Error("Selecciona un equipo");
      let imageUrl: string | null = null;
      if (dishPhoto) imageUrl = await uploadDishPhoto(dishPhoto);
      const authorLabel = `Equipo ${team.team_number}: ${team.title}`;
      const { error } = await supabase.from("dishes").insert({
        name: newDish.name,
        author: authorLabel,
        team_id: team.id,
        ...(editionId && { edition_id: editionId }),
        description: newDish.description || null,
        image_url: imageUrl,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["dishes"] });
      setNewDish({ name: "", teamId: "", description: "" });
      setDishPhoto(null);
      toast({ title: t("admin.dishes.added") });
    },
    onError: (e: Error) => toast({ title: t("common.error"), description: e.message, variant: "destructive" }),
  });

  const deleteDishMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("dishes").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["dishes"] });
      toast({ title: t("admin.dishes.deleted") });
    },
  });

  // --- Category Management ---
  const [newCategory, setNewCategory] = useState({ name: "", description: "" });

  const addCategoryMutation = useMutation({
    mutationFn: async () => {
      if (!editionId && !isLegacyMode) throw new Error("Selecciona una edición");
      const { error } = await supabase.from("categories").insert({
        name: newCategory.name,
        description: newCategory.description || null,
        display_order: categories.length,
        ...(editionId && { edition_id: editionId }),
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["categories"] });
      setNewCategory({ name: "", description: "" });
      toast({ title: t("admin.categories.added") });
    },
    onError: (e: Error) => toast({ title: t("common.error"), description: e.message, variant: "destructive" }),
  });

  const deleteCategoryMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("categories").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["categories"] }),
  });

  // --- Access Code Management ---
  const [numCodes, setNumCodes] = useState(10);
  const [newAttendee, setNewAttendee] = useState({
    fullName: "",
    email: "",
    phone: "",
    notes: "",
  });
  const [editingAttendeeId, setEditingAttendeeId] = useState<string | null>(null);
  const [editingAttendee, setEditingAttendee] = useState({
    fullName: "",
    email: "",
    phone: "",
    notes: "",
    photoUrl: "" as string | null,
  });
  const [editingAttendeePhotoFile, setEditingAttendeePhotoFile] = useState<File | null>(null);
  const [newTeamTitle, setNewTeamTitle] = useState("");
  const [newTeamMemberIds, setNewTeamMemberIds] = useState<string[]>([]);
  const [newTeamMemberSearch, setNewTeamMemberSearch] = useState("");
  const [newTeamMemberPick, setNewTeamMemberPick] = useState("");
  const [editingTeamId, setEditingTeamId] = useState<string | null>(null);
  const [editingTeamMemberSearch, setEditingTeamMemberSearch] = useState("");
  const [editingTeamMemberPick, setEditingTeamMemberPick] = useState("");
  const [editingTeam, setEditingTeam] = useState({
    title: "",
    originalTitle: "",
    teamNumber: 0,
    notes: "",
    plannedPintxos: "0",
    photoUrl: "" as string | null,
    memberIds: [] as string[],
  });
  const [editingTeamPhotoFile, setEditingTeamPhotoFile] = useState<File | null>(null);
  const [attendeeDeletePrompt, setAttendeeDeletePrompt] = useState<{
    attendeeId: string;
    attendeeName: string;
    team: {
      id: string;
      title: string;
      team_number: number;
      memberIds: string[];
      memberNames: string[];
    } | null;
  } | null>(null);
  const getAttendeeTeamLabels = (attendeeId: string, excludeTeamId?: string | null) => {
    const teamIds = participantTeamMembers
      .filter((m) => m.attendee_id === attendeeId && m.team_id !== excludeTeamId)
      .map((m) => m.team_id);
    return teamIds
      .map((id) => {
        const team = participantTeams.find((t) => t.id === id);
        return team ? `Equipo ${team.team_number}: ${team.title}` : null;
      })
      .filter(Boolean) as string[];
  };

  const getAttendeeTeamContext = (attendeeId: string) => {
    const memberships = participantTeamMembers.filter((m) => m.attendee_id === attendeeId);
    if (memberships.length === 0) return null;
    // Para bajas: usamos el primer equipo (y listamos todos en UI)
    const team = participantTeams.find((t) => t.id === memberships[0].team_id);
    if (!team) return null;
    const memberIds = participantTeamMembers
      .filter((m) => m.team_id === team.id)
      .map((m) => m.attendee_id);
    const memberNames = attendees
      .filter((a) => memberIds.includes(a.id))
      .map((a) => a.full_name);
    const allTeamLabels = getAttendeeTeamLabels(attendeeId);
    return {
      id: team.id,
      title: team.title,
      team_number: team.team_number,
      memberIds,
      memberNames,
      allTeamLabels,
    };
  };

  const openAttendeeDeletePrompt = (attendee: { id: string; full_name: string }) => {
    setAttendeeDeletePrompt({
      attendeeId: attendee.id,
      attendeeName: attendee.full_name,
      team: getAttendeeTeamContext(attendee.id),
    });
  };

  const generateCodesMutation = useMutation({
    mutationFn: async () => {
      if (!editionId && !isLegacyMode) throw new Error("Selecciona una edición");
      const codes = Array.from({ length: numCodes }, () => ({
        code: generateAccessCode(),
        ...(editionId && { edition_id: editionId }),
      }));
      const { error } = await supabase.from("access_codes").insert(codes);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["access-codes"] });
      toast({ title: t("admin.codes.generated", { count: numCodes }) });
    },
    onError: (e: Error) => toast({ title: t("common.error"), description: e.message, variant: "destructive" }),
  });

  const reopenCodeMutation = useMutation({
    mutationFn: async (accessCodeId: string) => {
      const { error: deleteVotesError } = await supabase
        .from("votes")
        .delete()
        .eq("access_code_id", accessCodeId);
      if (deleteVotesError) throw deleteVotesError;

      const { error: reopenError } = await supabase
        .from("access_codes")
        .update({ used: false })
        .eq("id", accessCodeId);
      if (reopenError) throw reopenError;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["access-codes"] });
      queryClient.invalidateQueries({ queryKey: ["all-votes"] });
      toast({ title: t("admin.codes.reopenedTitle"), description: t("admin.codes.reopenedDescription") });
    },
    onError: (e: Error) => toast({ title: t("common.error"), description: e.message, variant: "destructive" }),
  });

  const deleteSuggestionMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("suggestions").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["suggestions"] });
      toast({ title: t("admin.suggestions.deleted") });
    },
    onError: (e: Error) => toast({ title: t("common.error"), description: e.message, variant: "destructive" }),
  });

  const acceptRegistrationMutation = useMutation({
    mutationFn: async (reg: EventRegistration) => acceptEventRegistration(reg),
    onSuccess: ({ missing }) => {
      queryClient.invalidateQueries({ queryKey: ["event-registrations"] });
      queryClient.invalidateQueries({ queryKey: ["attendees"] });
      queryClient.invalidateQueries({ queryKey: ["participant-teams"] });
      queryClient.invalidateQueries({ queryKey: ["participant-team-members"] });
      if (missing.length > 0) {
        toast({
          title: t("admin.registrations.accepted"),
          description: `${t("admin.registrations.acceptedDetail")} ${t("admin.registrations.missingWarn", { fields: missing.join(", ") })}`,
        });
      } else {
        toast({
          title: t("admin.registrations.accepted"),
          description: t("admin.registrations.acceptedDetail"),
        });
      }
    },
    onError: (e: Error) => toast({ title: t("common.error"), description: e.message, variant: "destructive" }),
  });

  const rejectRegistrationMutation = useMutation({
    mutationFn: async (reg: EventRegistration) => rejectEventRegistration(reg.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["event-registrations"] });
      toast({ title: t("admin.registrations.rejected") });
    },
    onError: (e: Error) => toast({ title: t("common.error"), description: e.message, variant: "destructive" }),
  });

  const deleteRegistrationMutation = useMutation({
    mutationFn: async (reg: EventRegistration) => deleteEventRegistration(reg.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["event-registrations"] });
      toast({ title: t("admin.registrations.deleted") });
    },
    onError: (e: Error) => toast({ title: t("common.error"), description: e.message, variant: "destructive" }),
  });

  const saveBasesMutation = useMutation({
    mutationFn: async () => {
      if (!basesDraft.title.trim()) throw new Error("El título es obligatorio");
      await upsertBasesContent({
        locale: basesLocale,
        title: basesDraft.title,
        lead: basesDraft.lead,
        body: basesDraft.body,
        map_query: basesDraft.map_query,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bases-content"] });
      queryClient.invalidateQueries({ queryKey: ["bases-content-admin"] });
      toast({ title: t("admin.bases.saved") });
    },
    onError: (e: Error) => toast({ title: t("common.error"), description: e.message, variant: "destructive" }),
  });

  const addAttendeeMutation = useMutation({
    mutationFn: async () => {
      if (!editionId && !isLegacyMode) throw new Error("Selecciona una edición");
      const fullName = newAttendee.fullName.trim();
      if (!fullName) return;

      const { error } = await supabase.from("attendees").insert({
        full_name: fullName,
        email: newAttendee.email.trim() || null,
        phone: newAttendee.phone.trim() || null,
        notes: newAttendee.notes.trim() || null,
        ...(editionId && { edition_id: editionId }),
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["attendees"] });
      setNewAttendee({ fullName: "", email: "", phone: "", notes: "" });
      toast({ title: "Asistente anadido" });
    },
    onError: (e: Error) => toast({ title: t("common.error"), description: e.message, variant: "destructive" }),
  });

  const deleteAttendeeMutation = useMutation({
    mutationFn: async (opts: {
      mode: "solo" | "team";
      attendeeId: string;
      teamId?: string | null;
    }) => {
      if (opts.mode === "solo") {
        const { error: membershipError } = await supabase
          .from("participant_team_members")
          .delete()
          .eq("attendee_id", opts.attendeeId);
        if (membershipError && (membershipError as { code?: string }).code !== "PGRST205") {
          throw membershipError;
        }

        const { error } = await supabase.from("attendees").delete().eq("id", opts.attendeeId);
        if (error) throw error;

        if (opts.teamId) {
          const { data: remaining, error: remainingError } = await supabase
            .from("participant_team_members")
            .select("id")
            .eq("team_id", opts.teamId)
            .limit(1);
          if (remainingError) throw remainingError;
          if (!remaining?.length) {
            await supabase.from("dishes").update({ team_id: null }).eq("team_id", opts.teamId);
            const { error: teamError } = await supabase
              .from("participant_teams")
              .delete()
              .eq("id", opts.teamId);
            if (teamError) throw teamError;
          }
        }
        return { mode: "solo" as const };
      }

      const teamId = opts.teamId;
      if (!teamId) throw new Error("No hay equipo asociado");

      const { data: members, error: membersError } = await supabase
        .from("participant_team_members")
        .select("attendee_id")
        .eq("team_id", teamId);
      if (membersError) throw membersError;

      const attendeeIds = Array.from(
        new Set([...(members?.map((m) => m.attendee_id) ?? []), opts.attendeeId])
      );

      await supabase.from("dishes").update({ team_id: null }).eq("team_id", teamId);

      const { error: clearMembersError } = await supabase
        .from("participant_team_members")
        .delete()
        .eq("team_id", teamId);
      if (clearMembersError) throw clearMembersError;

      const { error: teamError } = await supabase.from("participant_teams").delete().eq("id", teamId);
      if (teamError) throw teamError;

      const { error: attendeesError } = await supabase.from("attendees").delete().in("id", attendeeIds);
      if (attendeesError) throw attendeesError;

      return { mode: "team" as const, count: attendeeIds.length };
    },
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ["attendees"] });
      queryClient.invalidateQueries({ queryKey: ["participant-teams"] });
      queryClient.invalidateQueries({ queryKey: ["participant-team-members"] });
      queryClient.invalidateQueries({ queryKey: ["dishes"] });
      setAttendeeDeletePrompt(null);
      toast({
        title:
          result.mode === "team"
            ? `Equipo dado de baja (${result.count} asistentes)`
            : "Asistente eliminado",
      });
    },
    onError: (e: Error) => toast({ title: t("common.error"), description: e.message, variant: "destructive" }),
  });

  const updateAttendeeMutation = useMutation({
    mutationFn: async () => {
      if (!editingAttendeeId) return;
      const fullName = editingAttendee.fullName.trim();
      if (!fullName) return;

      let photoUrl = editingAttendee.photoUrl || null;
      if (editingAttendeePhotoFile) {
        photoUrl = await uploadProfilePhoto(editingAttendeePhotoFile);
      }

      const { error } = await supabase
        .from("attendees")
        .update({
          full_name: fullName,
          email: editingAttendee.email.trim() || null,
          phone: editingAttendee.phone.trim() || null,
          notes: editingAttendee.notes.trim() || null,
          photo_url: photoUrl,
        })
        .eq("id", editingAttendeeId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["attendees"] });
      setEditingAttendeeId(null);
      setEditingAttendee({ fullName: "", email: "", phone: "", notes: "", photoUrl: null });
      setEditingAttendeePhotoFile(null);
      toast({ title: "Asistente actualizado" });
    },
    onError: (e: Error) => toast({ title: t("common.error"), description: e.message, variant: "destructive" }),
  });

  const updateTeamMutation = useMutation({
    mutationFn: async () => {
      if (!editingTeamId) return;
      const title = editingTeam.title.trim();
      if (!title) throw new Error("El equipo necesita un título");
      if (editingTeam.memberIds.length === 0) {
        throw new Error("El equipo necesita al menos un asistente");
      }

      let photoUrl = editingTeam.photoUrl || null;
      if (editingTeamPhotoFile) {
        photoUrl = await uploadProfilePhoto(editingTeamPhotoFile);
      }

      const plannedRaw = Number.parseInt(editingTeam.plannedPintxos || "0", 10);
      const planned = [0, 1, 2, 3, 99].includes(plannedRaw) ? plannedRaw : Math.max(0, plannedRaw || 0);

      const { error } = await supabase
        .from("participant_teams")
        .update({
          title,
          notes: editingTeam.notes.trim() || null,
          planned_pintxos_count: planned,
          photo_url: photoUrl,
        })
        .eq("id", editingTeamId);
      if (error) throw error;

      const currentMemberIds = participantTeamMembers
        .filter((m) => m.team_id === editingTeamId)
        .map((m) => m.attendee_id);
      const nextMemberIds = Array.from(new Set(editingTeam.memberIds));
      const toRemove = currentMemberIds.filter((id) => !nextMemberIds.includes(id));
      const toAdd = nextMemberIds.filter((id) => !currentMemberIds.includes(id));

      if (toRemove.length > 0) {
        const { error: removeError } = await supabase
          .from("participant_team_members")
          .delete()
          .eq("team_id", editingTeamId)
          .in("attendee_id", toRemove);
        if (removeError) throw removeError;
      }

      if (toAdd.length > 0) {
        const { error: addError } = await supabase.from("participant_team_members").insert(
          toAdd.map((attendeeId) => ({
            team_id: editingTeamId,
            attendee_id: attendeeId,
          }))
        );
        if (addError) throw addError;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["participant-teams"] });
      queryClient.invalidateQueries({ queryKey: ["participant-team-members"] });
      setEditingTeamId(null);
      setEditingTeam({
        title: "",
        originalTitle: "",
        teamNumber: 0,
        notes: "",
        plannedPintxos: "0",
        photoUrl: null,
        memberIds: [],
      });
      setEditingTeamPhotoFile(null);
      setEditingTeamMemberSearch("");
      setEditingTeamMemberPick("");
      toast({ title: "Equipo actualizado" });
    },
    onError: (e: Error) => toast({ title: t("common.error"), description: e.message, variant: "destructive" }),
  });

  const addParticipantTeamMutation = useMutation({
    mutationFn: async () => {
      if (!editionId && !isLegacyMode) throw new Error("Selecciona una edición");
      const title = newTeamTitle.trim();
      if (!title) throw new Error("El equipo necesita un titulo");
      const selectedMemberIds = Array.from(new Set(newTeamMemberIds));
      if (selectedMemberIds.length === 0) throw new Error("Selecciona al menos un asistente");

      const { data: teamData, error: teamError } = await supabase
        .from("participant_teams")
        .insert({ title, ...(editionId && { edition_id: editionId }) })
        .select("id")
        .single();
      if (teamError) throw teamError;

      const { error: membersError } = await supabase.from("participant_team_members").insert(
        selectedMemberIds.map((attendeeId) => ({
          team_id: teamData.id,
          attendee_id: attendeeId,
        })),
      );
      if (membersError) {
        await supabase.from("participant_teams").delete().eq("id", teamData.id);
        throw membersError;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["participant-teams"] });
      queryClient.invalidateQueries({ queryKey: ["participant-team-members"] });
      setNewTeamTitle("");
      setNewTeamMemberIds([]);
      setNewTeamMemberSearch("");
      setNewTeamMemberPick("");
      toast({ title: "Equipo participante creado" });
    },
    onError: (e: Error) => toast({ title: t("common.error"), description: e.message, variant: "destructive" }),
  });

  const deleteParticipantTeamMutation = useMutation({
    mutationFn: async (opts: { teamId: string; deleteMembers: boolean }) => {
      const { teamId, deleteMembers } = opts;

      const { data: members, error: membersError } = await supabase
        .from("participant_team_members")
        .select("attendee_id")
        .eq("team_id", teamId);
      if (membersError && (membersError as { code?: string }).code !== "PGRST205") throw membersError;

      const attendeeIds = members?.map((m) => m.attendee_id) ?? [];

      await supabase.from("dishes").update({ team_id: null }).eq("team_id", teamId);

      const { error: clearMembersError } = await supabase
        .from("participant_team_members")
        .delete()
        .eq("team_id", teamId);
      if (clearMembersError && (clearMembersError as { code?: string }).code !== "PGRST205") {
        throw clearMembersError;
      }

      const { error: teamError } = await supabase.from("participant_teams").delete().eq("id", teamId);
      if (teamError) throw teamError;

      if (deleteMembers && attendeeIds.length > 0) {
        const { error: attendeesError } = await supabase.from("attendees").delete().in("id", attendeeIds);
        if (attendeesError) throw attendeesError;
      }

      return { deleteMembers, count: attendeeIds.length };
    },
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ["participant-teams"] });
      queryClient.invalidateQueries({ queryKey: ["participant-team-members"] });
      queryClient.invalidateQueries({ queryKey: ["attendees"] });
      queryClient.invalidateQueries({ queryKey: ["dishes"] });
      toast({
        title: result.deleteMembers
          ? `Equipo y ${result.count} asistente(s) eliminados`
          : "Equipo eliminado (asistentes conservados)",
      });
    },
    onError: (e: Error) => toast({ title: t("common.error"), description: e.message, variant: "destructive" }),
  });

  const beginEditAttendee = (attendee: {
    id: string;
    full_name: string;
    email: string | null;
    phone: string | null;
    notes: string | null;
    photo_url?: string | null;
  }) => {
    setEditingAttendeeId(attendee.id);
    setEditingAttendeePhotoFile(null);
    setEditingAttendee({
      fullName: attendee.full_name,
      email: attendee.email ?? "",
      phone: attendee.phone ?? "",
      notes: attendee.notes ?? "",
      photoUrl: attendee.photo_url ?? null,
    });
  };

  const beginEditTeam = (team: {
    id: string;
    title: string;
    team_number: number;
    notes?: string | null;
    planned_pintxos_count?: number | null;
    photo_url?: string | null;
  }) => {
    const memberIds = participantTeamMembers
      .filter((m) => m.team_id === team.id)
      .map((m) => m.attendee_id);
    setEditingTeamId(team.id);
    setEditingTeamPhotoFile(null);
    setEditingTeamMemberSearch("");
    setEditingTeamMemberPick("");
    setEditingTeam({
      title: team.title,
      originalTitle: team.title,
      teamNumber: team.team_number,
      notes: team.notes ?? "",
      plannedPintxos: String(team.planned_pintxos_count ?? 0),
      photoUrl: team.photo_url ?? null,
      memberIds,
    });
  };

  const removeEditingTeamMember = (attendeeId: string) => {
    setEditingTeam((prev) => ({
      ...prev,
      memberIds: prev.memberIds.filter((id) => id !== attendeeId),
    }));
  };

  const addEditingTeamMember = (attendeeId: string) => {
    if (!attendeeId) return;
    setEditingTeam((prev) =>
      prev.memberIds.includes(attendeeId)
        ? prev
        : { ...prev, memberIds: [...prev.memberIds, attendeeId] }
    );
    setEditingTeamMemberPick("");
    setEditingTeamMemberSearch("");
  };

  const resetEditingTeam = () => {
    setEditingTeamId(null);
    setEditingTeamPhotoFile(null);
    setEditingTeamMemberSearch("");
    setEditingTeamMemberPick("");
    setEditingTeam({
      title: "",
      originalTitle: "",
      teamNumber: 0,
      notes: "",
      plannedPintxos: "0",
      photoUrl: null,
      memberIds: [],
    });
  };

  const removeNewTeamMember = (attendeeId: string) => {
    setNewTeamMemberIds((prev) => prev.filter((id) => id !== attendeeId));
  };

  const addNewTeamMember = (attendeeId: string) => {
    if (!attendeeId) return;
    setNewTeamMemberIds((prev) => (prev.includes(attendeeId) ? prev : [...prev, attendeeId]));
    setNewTeamMemberPick("");
    setNewTeamMemberSearch("");
  };

  const filterAttendeesForPicker = (
    excludeIds: string[],
    search: string,
    excludeTeamId?: string | null
  ) => {
    const q = search.trim().toLowerCase();
    return attendees
      .filter((a) => !excludeIds.includes(a.id))
      .filter((a) => {
        if (!q) return true;
        const hay = `${a.full_name} ${a.email ?? ""} ${a.phone ?? ""}`.toLowerCase();
        return hay.includes(q);
      })
      .slice(0, 40)
      .map((a) => ({
        ...a,
        otherTeams: getAttendeeTeamLabels(a.id, excludeTeamId),
      }));
  };

  const adjustVoteMutation = useMutation({
    mutationFn: async ({
      dishId,
      categoryId,
      delta,
    }: {
      dishId: string;
      categoryId: string;
      delta: 1 | -1;
    }) => {
      const { error } = await supabase.rpc("adjust_vote_delta", {
        _dish_id: dishId,
        _category_id: categoryId,
        _delta: delta,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vote-adjustments"] });
    },
    onError: (e: Error) => toast({ title: t("common.error"), description: e.message, variant: "destructive" }),
  });

  // --- Settings --- (editions or contest_settings)
  const toggleResultsMutation = useMutation({
    mutationFn: async (published: boolean) => {
      if (!settings?.id) return;
      const table = editionId ? "editions" : "contest_settings";
      const { error } = await supabase.from(table).update({ results_published: published }).eq("id", settings.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["contest-settings"] });
      queryClient.invalidateQueries({ queryKey: ["editions"] });
    },
  });

  const toggleVotingMutation = useMutation({
    mutationFn: async (open: boolean) => {
      if (!settings?.id) return;
      const table = editionId ? "editions" : "contest_settings";
      const { error } = await supabase.from(table).update({ voting_open: open }).eq("id", settings.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["contest-settings"] });
      queryClient.invalidateQueries({ queryKey: ["editions"] });
    },
  });

  const deleteEventPhotoMutation = useMutation({
    mutationFn: async ({ id, storagePath }: { id: string; storagePath: string }) => {
      const { error: delDb } = await supabase.from("event_photos").delete().eq("id", id);
      if (delDb) throw delDb;
      await supabase.storage.from("event-photos").remove([storagePath]);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["event-photos"] });
      queryClient.invalidateQueries({ queryKey: ["event-photos-carousel"] });
      toast({ title: "Foto eliminada" });
    },
    onError: (e: Error) => toast({ title: t("common.error"), description: e.message, variant: "destructive" }),
  });

  const toggleEventPhotoVisibilityMutation = useMutation({
    mutationFn: async ({ id, isHidden }: { id: string; isHidden: boolean }) => {
      const { error } = await supabase.from("event_photos").update({ is_hidden: !isHidden }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["event-photos"] });
      queryClient.invalidateQueries({ queryKey: ["event-photos-carousel"] });
      toast({ title: "Visibilidad actualizada" });
    },
    onError: (e: Error) => toast({ title: t("common.error"), description: e.message, variant: "destructive" }),
  });

  const setActiveEditionMutation = useMutation({
    mutationFn: async (editionIdToActivate: string) => {
      const { error: deactivate } = await supabase
        .from("editions")
        .update({ is_active: false })
        .eq("is_active", true);
      if (deactivate) throw deactivate;
      const { error: activate } = await supabase.from("editions").update({ is_active: true }).eq("id", editionIdToActivate);
      if (activate) throw activate;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["editions"] });
      queryClient.invalidateQueries({ queryKey: ["edition-current"] });
      queryClient.invalidateQueries({ queryKey: ["dishes"] });
      queryClient.invalidateQueries({ queryKey: ["event-photos-carousel"] });
      toast({ title: "Edición activa en la landing" });
    },
    onError: (e: Error) => toast({ title: t("common.error"), description: e.message, variant: "destructive" }),
  });

  const createEditionMutation = useMutation({
    mutationFn: async ({ year, eventDate }: { year: number; eventDate: string }) => {
      const { error } = await supabase.from("editions").insert({
        year,
        contest_name: "AITORTILLA",
        voting_open: false,
        results_published: false,
        event_date: eventDate,
      });
      if (error) throw error;
    },
    onSuccess: (_, { year }) => {
      queryClient.invalidateQueries({ queryKey: ["editions"] });
      queryClient.invalidateQueries({ queryKey: ["edition-current"] });
      setNewEditionYear("");
      setNewEditionEventDate("");
      setSelectedYear(year);
      toast({ title: `Edición ${year} creada` });
    },
    onError: (e: Error) => toast({ title: t("common.error"), description: e.message, variant: "destructive" }),
  });

  const saveEditionEventDateMutation = useMutation({
    mutationFn: async ({ editionId: id, eventDate }: { editionId: string; eventDate: string }) => {
      const { error } = await supabase
        .from("editions")
        .update({ event_date: eventDate || null })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["editions"] });
      queryClient.invalidateQueries({ queryKey: ["edition-current"] });
      queryClient.invalidateQueries({ queryKey: ["contest-settings"] });
      toast({ title: "Fecha del evento guardada" });
    },
    onError: (e: Error) => toast({ title: t("common.error"), description: e.message, variant: "destructive" }),
  });

  const saveRegistrationCodeMutation = useMutation({
    mutationFn: async ({ editionId: id, code }: { editionId: string; code: string }) => {
      await upsertRegistrationAccessCode(id, code);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["registration-access-code"] });
      toast({ title: "Código de inscripción guardado" });
    },
    onError: (e: Error) => toast({ title: t("common.error"), description: e.message, variant: "destructive" }),
  });

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate("/");
  };

  const copyAllCodes = () => {
    const text = accessCodes.map((c) => c.code).join("\n");
    navigator.clipboard.writeText(text);
    toast({ title: t("admin.codes.copied") });
  };

  // Results summary (real votes from users only)
  const getRawVoteSummary = () => {
    const summary: Record<string, Record<string, number>> = {};
    votes.forEach((v) => {
      if (!v.liked) return;
      if (!summary[v.category_id]) summary[v.category_id] = {};
      summary[v.category_id][v.dish_id] = (summary[v.category_id][v.dish_id] || 0) + 1;
    });
    return summary;
  };

  // Results summary including admin manual adjustments
  const getAdjustedVoteSummary = (baseSummary: Record<string, Record<string, number>>) => {
    const summary = structuredClone(baseSummary) as Record<string, Record<string, number>>;
    voteAdjustments.forEach((adj) => {
      if (!summary[adj.category_id]) summary[adj.category_id] = {};
      const next = (summary[adj.category_id][adj.dish_id] || 0) + adj.delta;
      summary[adj.category_id][adj.dish_id] = Math.max(0, next);
    });
    return summary;
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center">{t("admin.loading")}</div>;
  if (!session) return null;

  const rawVoteSummary = getRawVoteSummary();
  const voteSummary = getAdjustedVoteSummary(rawVoteSummary);

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card/60 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3 flex-wrap">
            <GildaLogo className="h-7 w-7 text-primary" />
            <h1 className="text-xl font-serif font-bold">{t("admin.title")}</h1>
            <div className="flex items-center gap-2">
              {editions.length > 0 && (
                <>
                  <select
                    className="h-9 rounded-md border border-input bg-background px-3 text-sm font-medium"
                    value={effectiveYear}
                    onChange={(e) => setSelectedYear(Number(e.target.value))}
                  >
                    {editions.map((e) => (
                      <option key={e.id} value={e.year}>
                        {e.year}
                        {(e as { is_active?: boolean }).is_active ? " ✓" : ""}
                      </option>
                    ))}
                  </select>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => editionId && setActiveEditionMutation.mutate(editionId)}
                    disabled={setActiveEditionMutation.isPending || !editionId || (editions.find((e) => e.id === editionId) as { is_active?: boolean })?.is_active}
                  >
                    Mostrar en landing
                  </Button>
                </>
              )}
              <div className="flex flex-wrap items-center gap-1">
                <Input
                  type="number"
                  placeholder="Año"
                  className="h-9 w-20 text-center"
                  value={newEditionYear}
                  onChange={(e) => setNewEditionYear(e.target.value.replace(/\D/g, "").slice(0, 4))}
                  min={2000}
                  max={2100}
                  aria-label="Año de la edición"
                />
                <Input
                  type="date"
                  className="h-9 w-[10.5rem]"
                  value={newEditionEventDate}
                  onChange={(e) => setNewEditionEventDate(e.target.value)}
                  aria-label="Fecha del evento"
                />
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const year = parseInt(newEditionYear, 10);
                    if (isNaN(year) || year < 2000 || year > 2100) {
                      toast({ title: "Introduce un año válido (2000-2100)", variant: "destructive" });
                      return;
                    }
                    if (!newEditionEventDate) {
                      toast({ title: "Indica la fecha del evento", variant: "destructive" });
                      return;
                    }
                    if (editions.some((e) => e.year === year)) {
                      toast({ title: `La edición ${year} ya existe`, variant: "destructive" });
                      return;
                    }
                    createEditionMutation.mutate({ year, eventDate: newEditionEventDate });
                  }}
                  disabled={createEditionMutation.isPending || !newEditionYear || !newEditionEventDate}
                >
                  Crear edición
                </Button>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <LanguageSelector />
            <Button variant="ghost" onClick={handleLogout} className="gap-2">
              <LogOut className="h-4 w-4" /> {t("admin.logout")}
            </Button>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-6">
        <Tabs defaultValue="dishes">
          <TabsList className="mb-6">
            <TabsTrigger value="dishes" className="gap-1"><GildaLogo className="h-4 w-4" /> {t("admin.tab.dishes")}</TabsTrigger>
            <TabsTrigger value="categories" className="gap-1"><Tag className="h-4 w-4" /> {t("admin.tab.categories")}</TabsTrigger>
            <TabsTrigger value="codes" className="gap-1"><KeyRound className="h-4 w-4" /> {t("admin.tab.codes")}</TabsTrigger>
            <TabsTrigger value="registrations" className="gap-1">
              <UserPlus className="h-4 w-4" />
              {t("admin.tab.registrations")}
              {pendingRegistrations.length > 0 ? ` (${pendingRegistrations.length})` : ""}
            </TabsTrigger>
            <TabsTrigger value="attendees" className="gap-1"><Users className="h-4 w-4" /> Asistentes</TabsTrigger>
            <TabsTrigger value="teams" className="gap-1"><Users className="h-4 w-4" /> Equipos</TabsTrigger>
            <TabsTrigger value="results" className="gap-1"><Trophy className="h-4 w-4" /> {t("admin.tab.results")}</TabsTrigger>
            <TabsTrigger value="photos" className="gap-1"><Camera className="h-4 w-4" /> Fotos</TabsTrigger>
            <TabsTrigger value="suggestions" className="gap-1"><MessageSquare className="h-4 w-4" /> {t("admin.tab.suggestions")}</TabsTrigger>
            <TabsTrigger value="bases" className="gap-1"><FileText className="h-4 w-4" /> {t("admin.tab.bases")}</TabsTrigger>
            <TabsTrigger value="settings" className="gap-1"><Settings className="h-4 w-4" /> {t("admin.tab.settings")}</TabsTrigger>
          </TabsList>

          {/* DISHES TAB */}
          <TabsContent value="dishes" className="space-y-6">
            <Card>
              <CardHeader><CardTitle className="font-serif">{t("admin.dishes.addTitle")}</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label>{t("admin.dishes.name")}</Label>
                    <Input value={newDish.name} onChange={(e) => setNewDish({ ...newDish, name: e.target.value })} />
                  </div>
                  <div>
                    <Label>{t("admin.dishes.author")}</Label>
                    <select
                      className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm"
                      value={newDish.teamId}
                      onChange={(e) => setNewDish({ ...newDish, teamId: e.target.value })}
                    >
                      <option value="">Selecciona equipo</option>
                      {participantTeams.map((team) => (
                        <option key={team.id} value={team.id}>
                          Equipo {team.team_number}: {team.title}
                        </option>
                      ))}
                    </select>
                    {participantTeams.length === 0 && (
                      <p className="text-xs text-muted-foreground mt-1">Crea equipos en la pestaña Equipos primero.</p>
                    )}
                  </div>
                </div>
                <div>
                  <Label>{t("admin.dishes.description")}</Label>
                  <Textarea value={newDish.description} onChange={(e) => setNewDish({ ...newDish, description: e.target.value })} />
                </div>
                <div>
                  <Label>{t("admin.dishes.photo")}</Label>
                  <div className="space-y-2">
                    <Input type="file" accept="image/*" onChange={(e) => setDishPhoto(e.target.files?.[0] || null)} />
                    <input
                      ref={cameraInputRef}
                      type="file"
                      accept="image/*"
                      capture="environment"
                      className="hidden"
                      onChange={(e) => setDishPhoto(e.target.files?.[0] || null)}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      className="w-full"
                      onClick={() => cameraInputRef.current?.click()}
                    >
                      {t("admin.dishes.useCamera")}
                    </Button>
                    {dishPhoto && (
                      <p className="text-xs text-muted-foreground">
                        {t("admin.dishes.photoSelected", { name: dishPhoto.name })}
                      </p>
                    )}
                  </div>
                </div>
                <Button onClick={() => addDishMutation.mutate()} disabled={!newDish.name || !newDish.teamId || addDishMutation.isPending} className="gap-2">
                  <Plus className="h-4 w-4" /> {t("admin.dishes.addButton")}
                </Button>
              </CardContent>
            </Card>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {dishes.map((dish) => (
                <Card key={dish.id} className="overflow-hidden">
                  {dish.image_url && (
                    <div className="aspect-video bg-muted">
                      <img src={dish.image_url} alt={dish.name} className="w-full h-full object-cover" />
                    </div>
                  )}
                  <CardContent className="p-4">
                    <h3 className="font-serif font-bold">{dish.name}</h3>
                    <p className="text-sm text-muted-foreground">{t("common.by", { author: dish.author })}</p>
                    <Button variant="destructive" size="sm" className="mt-2 gap-1" onClick={() => deleteDishMutation.mutate(dish.id)}>
                      <Trash2 className="h-3 w-3" /> {t("common.delete")}
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          {/* CATEGORIES TAB */}
          <TabsContent value="categories" className="space-y-6">
            <Card>
              <CardHeader><CardTitle className="font-serif">{t("admin.categories.addTitle")}</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label>{t("admin.categories.name")}</Label>
                  <Input value={newCategory.name} onChange={(e) => setNewCategory({ ...newCategory, name: e.target.value })} placeholder={t("admin.categories.placeholder")} />
                </div>
                <div>
                  <Label>{t("admin.categories.description")}</Label>
                  <Input value={newCategory.description} onChange={(e) => setNewCategory({ ...newCategory, description: e.target.value })} />
                </div>
                <Button onClick={() => addCategoryMutation.mutate()} disabled={!newCategory.name || addCategoryMutation.isPending} className="gap-2">
                  <Plus className="h-4 w-4" /> {t("admin.categories.addButton")}
                </Button>
              </CardContent>
            </Card>

            <div className="space-y-2">
              {categories.map((cat) => (
                <div key={cat.id} className="flex items-center justify-between p-3 rounded-lg bg-card border">
                  <div>
                    <p className="font-medium">{cat.name}</p>
                    {cat.description && <p className="text-sm text-muted-foreground">{cat.description}</p>}
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => deleteCategoryMutation.mutate(cat.id)}>
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              ))}
            </div>
          </TabsContent>

          {/* CODES TAB */}
          <TabsContent value="codes" className="space-y-6">
            <Card>
              <CardHeader><CardTitle className="font-serif">{t("admin.codes.generateTitle")}</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-end gap-4">
                  <div>
                    <Label>{t("admin.codes.quantity")}</Label>
                    <Input type="number" min={1} max={100} value={numCodes} onChange={(e) => setNumCodes(Number(e.target.value))} className="w-24" />
                  </div>
                  <Button onClick={() => generateCodesMutation.mutate()} disabled={generateCodesMutation.isPending} className="gap-2">
                    <Plus className="h-4 w-4" /> {t("admin.codes.generateButton")}
                  </Button>
                  {accessCodes.length > 0 && (
                    <>
                      <Button variant="outline" asChild className="gap-2">
                        <Link to={`/admin/print-codes?year=${effectiveYear}`}>
                          <Printer className="h-4 w-4" /> {t("admin.codes.printButton")}
                        </Link>
                      </Button>
                      <Button variant="outline" onClick={copyAllCodes} className="gap-2">
                        <Copy className="h-4 w-4" /> {t("admin.codes.copyAll")}
                      </Button>
                    </>
                  )}
                </div>
              </CardContent>
            </Card>

            {accessCodes.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                {accessCodes.map((c) => {
                  const voteUrl = `${window.location.origin}/votar?code=${c.code}`;
                  return (
                  <div
                    key={c.id}
                    className={cn(
                      "text-center p-3 rounded-lg border font-mono text-sm space-y-2 flex flex-col items-center transition-colors",
                      c.used
                        ? "border-dashed border-muted-foreground/45 bg-muted/40 text-muted-foreground"
                        : "border-border bg-card text-foreground",
                    )}
                  >
                    <div
                      className={cn(
                        "relative rounded-md p-1",
                        c.used && "bg-muted/60 ring-1 ring-inset ring-muted-foreground/25",
                      )}
                    >
                      <QRCodeSVG
                        value={voteUrl}
                        size={80}
                        level="M"
                        className={cn("mx-auto block", c.used && "opacity-[0.45] grayscale")}
                      />
                    </div>
                    {c.used && (
                      <p className="font-sans text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                        {t("admin.codes.codeVoided")}
                      </p>
                    )}
                    <div className={cn("font-semibold", c.used && "text-muted-foreground")}>{c.code}</div>
                    {c.used && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="w-full border-muted-foreground/40 text-xs text-muted-foreground hover:bg-muted/80 hover:text-foreground"
                        onClick={() => reopenCodeMutation.mutate(c.id)}
                        disabled={reopenCodeMutation.isPending}
                      >
                        {reopenCodeMutation.isPending ? t("admin.codes.reopening") : t("admin.codes.reopen")}
                      </Button>
                    )}
                  </div>
                  );
                })}
              </div>
            )}
          </TabsContent>

          {/* PRE-REGISTRATIONS TAB */}
          <TabsContent value="registrations" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="font-serif">{t("admin.registrations.title")}</CardTitle>
                <p className="text-sm text-muted-foreground">{t("admin.registrations.subtitle")}</p>
                {pendingRegistrations.length > 0 && (
                  <p className="text-sm font-medium text-primary">
                    {t("admin.registrations.pending")}: {pendingRegistrations.length}
                  </p>
                )}
              </CardHeader>
              <CardContent>
                {registrations.length === 0 ? (
                  <p className="text-sm text-muted-foreground">{t("admin.registrations.empty")}</p>
                ) : (
                  <div className="space-y-3">
                    {registrations.map((reg) => {
                      const isAccepted = reg.status === "accepted";
                      const isExpanded = !isAccepted || !!expandedAcceptedRegIds[reg.id];
                      const toggleExpanded = () => {
                        if (!isAccepted) return;
                        setExpandedAcceptedRegIds((prev) => ({
                          ...prev,
                          [reg.id]: !prev[reg.id],
                        }));
                      };

                      return (
                      <div
                        key={reg.id}
                        className={cn(
                          "rounded-lg border bg-card",
                          isAccepted && !isExpanded ? "p-2.5" : "p-4 space-y-3"
                        )}
                      >
                        {isAccepted && !isExpanded ? (
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={toggleExpanded}
                              className="flex min-w-0 flex-1 items-center gap-2 text-left hover:opacity-90"
                            >
                              <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                              {reg.photo_url ? (
                                <img
                                  src={reg.photo_url}
                                  alt=""
                                  className="h-8 w-8 rounded-full object-cover border shrink-0"
                                />
                              ) : null}
                              <span className="min-w-0 truncate font-medium text-sm">
                                {getRegistrationDisplayName(reg)}
                              </span>
                              <span className="hidden sm:inline truncate text-xs text-muted-foreground">
                                {reg.email}
                              </span>
                              <span className="rounded-md bg-emerald-500/20 px-2 py-0.5 text-[11px] font-medium text-emerald-200 shrink-0">
                                accepted
                              </span>
                              <span className="rounded-md bg-muted px-2 py-0.5 text-[11px] shrink-0">
                                {reg.presentation_mode === "grupo" ? "Grupo" : "Solo"}
                              </span>
                              <span className="rounded-md bg-primary/15 px-2 py-0.5 text-[11px] text-primary shrink-0">
                                {formatPintxosLabel(reg.pintxos_count)}
                              </span>
                            </button>
                            <div className="flex shrink-0 items-center gap-1.5">
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-8 gap-1 px-2 text-xs"
                                onClick={toggleExpanded}
                              >
                                <ChevronDown className="h-3.5 w-3.5" />
                                Detalles
                              </Button>
                              <Button
                                size="sm"
                                variant="destructive"
                                className="h-8 gap-1 px-2"
                                disabled={deleteRegistrationMutation.isPending}
                                onClick={() => {
                                  if (!window.confirm(t("admin.registrations.deleteConfirmAccepted"))) {
                                    return;
                                  }
                                  deleteRegistrationMutation.mutate(reg);
                                }}
                              >
                                <Trash2 className="h-3 w-3" />
                              </Button>
                            </div>
                          </div>
                        ) : (
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="min-w-0 space-y-1 flex-1">
                            {isAccepted && (
                              <button
                                type="button"
                                onClick={toggleExpanded}
                                className="mb-1 flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
                              >
                                <ChevronDown className="h-3.5 w-3.5" />
                                Ocultar detalles
                              </button>
                            )}
                            <div className="flex items-start gap-3">
                              {reg.photo_url ? (
                                <img
                                  src={reg.photo_url}
                                  alt=""
                                  className="h-12 w-12 rounded-full object-cover border shrink-0"
                                />
                              ) : null}
                              <div className="min-w-0">
                            <p className="font-serif font-bold text-foreground">
                              {getRegistrationDisplayName(reg)}
                            </p>
                            <p className="text-sm text-muted-foreground">
                              {reg.email}
                              {reg.phone ? ` · ${reg.phone}` : ""}
                            </p>
                              </div>
                            </div>
                            <div className="flex flex-wrap gap-2 pt-1">
                              <span className="rounded-md bg-muted px-2 py-0.5 text-xs">
                                {reg.presentation_mode === "grupo" ? "En grupo" : "Solo"}
                              </span>
                              <span className="rounded-md bg-primary/15 px-2 py-0.5 text-xs text-primary">
                                {formatPintxosLabel(reg.pintxos_count)}
                              </span>
                              <span
                                className={cn(
                                  "rounded-md px-2 py-0.5 text-xs font-medium",
                                  reg.status === "pending" && "bg-amber-500/20 text-amber-200",
                                  reg.status === "accepted" && "bg-emerald-500/20 text-emerald-200",
                                  reg.status === "rejected" && "bg-red-500/20 text-red-200"
                                )}
                              >
                                {reg.status}
                              </span>
                            </div>
                            {reg.presentation_mode === "grupo" && (reg.group_members?.length ?? 0) > 0 && (
                              <div className="pt-2 space-y-1.5">
                                <p className="text-xs text-muted-foreground">Grupo:</p>
                                <div className="flex flex-wrap gap-2">
                                  {(reg.group_members ?? []).map((m, idx) => {
                                    const name = `${m.first_name} ${m.last_name}`.trim();
                                    if (!name) return null;
                                    return (
                                      <div
                                        key={`${reg.id}-m-${idx}`}
                                        className="flex items-center gap-2 rounded-md border px-2 py-1"
                                      >
                                        {m.photo_url ? (
                                          <img
                                            src={m.photo_url}
                                            alt=""
                                            className="h-8 w-8 rounded-full object-cover"
                                          />
                                        ) : null}
                                        <span className="text-xs">{name}</span>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            )}
                            {(reg.pintxos_count ?? 0) === 0 && reg.no_pintxo_reason && (
                              <p className="text-xs text-muted-foreground pt-1">
                                ¿A qué viene?: {reg.no_pintxo_reason}
                              </p>
                            )}
                            {reg.dietary_notes && (
                              <p className="text-xs text-muted-foreground pt-1">
                                Alergias: {reg.dietary_notes}
                              </p>
                            )}
                            {reg.notes && (
                              <p className="text-xs text-muted-foreground">Comentarios: {reg.notes}</p>
                            )}
                            {reg.status === "accepted" && (
                              <p className="text-xs text-emerald-300/90 pt-1">
                                Aceptada → asistente(s) + equipo «Pendiente»
                                {reg.team_id ? " creados" : ""}
                              </p>
                            )}
                          </div>
                          <div className="flex shrink-0 flex-wrap gap-2">
                            {reg.status === "pending" && (
                              <>
                                <Button
                                  size="sm"
                                  className="gap-1"
                                  disabled={acceptRegistrationMutation.isPending || deleteRegistrationMutation.isPending}
                                  onClick={() => acceptRegistrationMutation.mutate(reg)}
                                >
                                  <Check className="h-4 w-4" />
                                  {t("admin.registrations.accept")}
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="gap-1"
                                  disabled={rejectRegistrationMutation.isPending || deleteRegistrationMutation.isPending}
                                  onClick={() => rejectRegistrationMutation.mutate(reg)}
                                >
                                  <X className="h-4 w-4" />
                                  {t("admin.registrations.reject")}
                                </Button>
                              </>
                            )}
                            <Button
                              size="sm"
                              variant="destructive"
                              className="gap-1"
                              disabled={deleteRegistrationMutation.isPending}
                              onClick={() => {
                                if (
                                  !window.confirm(
                                    reg.status === "accepted"
                                      ? t("admin.registrations.deleteConfirmAccepted")
                                      : t("admin.registrations.deleteConfirm")
                                  )
                                ) {
                                  return;
                                }
                                deleteRegistrationMutation.mutate(reg);
                              }}
                            >
                              <Trash2 className="h-3 w-3" />
                              {t("admin.registrations.delete")}
                            </Button>
                          </div>
                        </div>
                        )}
                      </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* ATTENDEES TAB */}
          <TabsContent value="attendees" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="font-serif">Alta de asistentes</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label>Nombre completo</Label>
                    <Input
                      value={newAttendee.fullName}
                      onChange={(e) => setNewAttendee((prev) => ({ ...prev, fullName: e.target.value }))}
                    />
                  </div>
                  <div>
                    <Label>Email (opcional)</Label>
                    <Input
                      type="email"
                      value={newAttendee.email}
                      onChange={(e) => setNewAttendee((prev) => ({ ...prev, email: e.target.value }))}
                    />
                  </div>
                  <div>
                    <Label>Telefono (opcional)</Label>
                    <Input
                      value={newAttendee.phone}
                      onChange={(e) => setNewAttendee((prev) => ({ ...prev, phone: e.target.value }))}
                    />
                  </div>
                  <div>
                    <Label>Notas (opcional)</Label>
                    <Input
                      value={newAttendee.notes}
                      onChange={(e) => setNewAttendee((prev) => ({ ...prev, notes: e.target.value }))}
                    />
                  </div>
                </div>
                <Button
                  onClick={() => addAttendeeMutation.mutate()}
                  disabled={!newAttendee.fullName.trim() || addAttendeeMutation.isPending}
                  className="gap-2"
                >
                  <Plus className="h-4 w-4" /> Anadir asistente
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="font-serif">Asistentes registrados: {attendees.length}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {attendeeDeletePrompt && (
                  <div className="rounded-lg border border-destructive/40 bg-destructive/5 p-4 space-y-3">
                    <p className="font-medium">
                      Dar de baja a {attendeeDeletePrompt.attendeeName}
                    </p>
                    {!attendeeDeletePrompt.team ? (
                      <p className="text-sm text-muted-foreground">
                        No forma parte de ningún equipo. ¿Eliminar solo a esta persona?
                      </p>
                    ) : attendeeDeletePrompt.team.memberIds.length <= 1 ? (
                      <p className="text-sm text-muted-foreground">
                        Es la única persona del equipo {attendeeDeletePrompt.team.team_number}:{" "}
                        «{attendeeDeletePrompt.team.title}». Se eliminará el asistente y el equipo vacío.
                      </p>
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        Forma parte del equipo {attendeeDeletePrompt.team.team_number}: «
                        {attendeeDeletePrompt.team.title}» (
                        {attendeeDeletePrompt.team.memberNames.join(", ")}). ¿Das de baja solo a esta
                        persona o al equipo entero?
                      </p>
                    )}
                    <div className="flex flex-wrap gap-2">
                      {(!attendeeDeletePrompt.team ||
                        attendeeDeletePrompt.team.memberIds.length <= 1) && (
                        <Button
                          size="sm"
                          variant="destructive"
                          disabled={deleteAttendeeMutation.isPending}
                          onClick={() =>
                            deleteAttendeeMutation.mutate({
                              mode: "solo",
                              attendeeId: attendeeDeletePrompt.attendeeId,
                              teamId: attendeeDeletePrompt.team?.id ?? null,
                            })
                          }
                        >
                          Confirmar baja
                        </Button>
                      )}
                      {attendeeDeletePrompt.team &&
                        attendeeDeletePrompt.team.memberIds.length > 1 && (
                          <>
                            <Button
                              size="sm"
                              variant="destructive"
                              disabled={deleteAttendeeMutation.isPending}
                              onClick={() =>
                                deleteAttendeeMutation.mutate({
                                  mode: "solo",
                                  attendeeId: attendeeDeletePrompt.attendeeId,
                                  teamId: attendeeDeletePrompt.team?.id ?? null,
                                })
                              }
                            >
                              Solo esta persona
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              disabled={deleteAttendeeMutation.isPending}
                              onClick={() =>
                                deleteAttendeeMutation.mutate({
                                  mode: "team",
                                  attendeeId: attendeeDeletePrompt.attendeeId,
                                  teamId: attendeeDeletePrompt.team?.id,
                                })
                              }
                            >
                              Equipo entero ({attendeeDeletePrompt.team.memberIds.length})
                            </Button>
                          </>
                        )}
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={deleteAttendeeMutation.isPending}
                        onClick={() => setAttendeeDeletePrompt(null)}
                      >
                        Cancelar
                      </Button>
                    </div>
                  </div>
                )}
                {attendees.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No hay asistentes todavia. Si acabas de desplegar esto, aplica la nueva migracion de Supabase.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {attendees.map((attendee) => (
                      <div key={attendee.id} className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-lg border bg-card">
                        {editingAttendeeId === attendee.id ? (
                          <div className="w-full space-y-3">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                              <Input
                                placeholder="Nombre completo"
                                value={editingAttendee.fullName}
                                onChange={(e) => setEditingAttendee((prev) => ({ ...prev, fullName: e.target.value }))}
                              />
                              <Input
                                placeholder="Email (opcional)"
                                type="email"
                                value={editingAttendee.email}
                                onChange={(e) => setEditingAttendee((prev) => ({ ...prev, email: e.target.value }))}
                              />
                              <Input
                                placeholder="Telefono (opcional)"
                                value={editingAttendee.phone}
                                onChange={(e) => setEditingAttendee((prev) => ({ ...prev, phone: e.target.value }))}
                              />
                              <Input
                                placeholder="Notas (opcional)"
                                value={editingAttendee.notes}
                                onChange={(e) => setEditingAttendee((prev) => ({ ...prev, notes: e.target.value }))}
                              />
                            </div>
                            <div className="flex items-center gap-3">
                              {(editingAttendeePhotoFile || editingAttendee.photoUrl) && (
                                <img
                                  src={
                                    editingAttendeePhotoFile
                                      ? URL.createObjectURL(editingAttendeePhotoFile)
                                      : editingAttendee.photoUrl || ""
                                  }
                                  alt=""
                                  className="h-14 w-14 rounded-full object-cover border"
                                />
                              )}
                              <Input
                                type="file"
                                accept="image/jpeg,image/png,image/webp,image/gif"
                                onChange={(e) => setEditingAttendeePhotoFile(e.target.files?.[0] ?? null)}
                              />
                            </div>
                            <div className="flex items-center gap-2">
                              <Button
                                size="sm"
                                onClick={() => updateAttendeeMutation.mutate()}
                                disabled={!editingAttendee.fullName.trim() || updateAttendeeMutation.isPending}
                              >
                                Guardar cambios
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setEditingAttendeeId(null);
                                  setEditingAttendeePhotoFile(null);
                                  setEditingAttendee({ fullName: "", email: "", phone: "", notes: "", photoUrl: null });
                                }}
                                disabled={updateAttendeeMutation.isPending}
                              >
                                Cancelar
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <div className="flex items-start gap-3 min-w-0">
                              {attendee.photo_url ? (
                                <img
                                  src={attendee.photo_url}
                                  alt=""
                                  className="h-12 w-12 rounded-full object-cover border shrink-0"
                                />
                              ) : null}
                              <div className="min-w-0">
                              <p className="font-medium">{attendee.full_name}</p>
                              <p className="text-xs text-muted-foreground">
                                {attendee.email || "-"} | {attendee.phone || "-"}
                              </p>
                              <div className="mt-1 flex flex-wrap gap-1.5">
                                {attendee.is_submitter && (
                                  <span className="rounded-md bg-muted px-2 py-0.5 text-[11px]">Firmante</span>
                                )}
                                {typeof attendee.pintxos_count === "number" &&
                                  (attendee.pintxos_count > 0 || attendee.pintxos_count === 99) && (
                                  <span className="rounded-md bg-primary/15 px-2 py-0.5 text-[11px] text-primary">
                                    {formatPintxosLabel(attendee.pintxos_count)}
                                  </span>
                                )}
                                {getAttendeeTeamLabels(attendee.id).map((label) => (
                                  <span
                                    key={`${attendee.id}-${label}`}
                                    className="rounded-md bg-muted px-2 py-0.5 text-[11px]"
                                  >
                                    {label}
                                  </span>
                                ))}
                              </div>
                              {attendee.dietary_notes && (
                                <p className="text-xs text-muted-foreground mt-1">
                                  Alergias: {attendee.dietary_notes}
                                </p>
                              )}
                              {attendee.no_pintxo_reason && (
                                <p className="text-xs text-muted-foreground mt-1">
                                  ¿A qué viene?: {attendee.no_pintxo_reason}
                                </p>
                              )}
                              {attendee.notes && (
                                <p className="text-xs text-muted-foreground mt-1">{attendee.notes}</p>
                              )}
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                className="gap-1"
                                onClick={() => beginEditAttendee(attendee)}
                                disabled={deleteAttendeeMutation.isPending || updateAttendeeMutation.isPending}
                              >
                                <Pencil className="h-3 w-3" /> Editar
                              </Button>
                              <Button
                                variant="destructive"
                                size="sm"
                                className="gap-1"
                                onClick={() => openAttendeeDeletePrompt(attendee)}
                                disabled={deleteAttendeeMutation.isPending || updateAttendeeMutation.isPending}
                              >
                                <Trash2 className="h-3 w-3" /> {t("common.delete")}
                              </Button>
                            </div>
                          </>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* TEAMS TAB */}
          <TabsContent value="teams" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="font-serif">Alta de equipos participantes</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label>Titulo de equipo / nombre del pintxo</Label>
                  <Input value={newTeamTitle} onChange={(e) => setNewTeamTitle(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label>Miembros del equipo</Label>
                  <p className="text-xs text-muted-foreground">
                    Puede ir solo o con más gente. Un asistente puede estar en varios equipos a la vez.
                  </p>
                  {newTeamMemberIds.length === 0 ? (
                    <p className="text-sm text-muted-foreground rounded-lg border border-dashed p-3">
                      Todavía no hay miembros. Añade al menos uno abajo.
                    </p>
                  ) : (
                    <div className="space-y-2 rounded-lg border p-3">
                      {newTeamMemberIds.map((id) => {
                        const attendee = attendees.find((a) => a.id === id);
                        if (!attendee) return null;
                        return (
                          <div key={id} className="flex items-center justify-between gap-2 text-sm">
                            <span className="truncate">{attendee.full_name}</span>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              className="shrink-0 gap-1"
                              onClick={() => removeNewTeamMember(id)}
                            >
                              <Trash2 className="h-3 w-3" /> Quitar
                            </Button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                  <div className="space-y-2 rounded-lg border p-3">
                    <Label>Añadir asistente al equipo</Label>
                    <Input
                      placeholder="Buscar por nombre, email o teléfono…"
                      value={newTeamMemberSearch}
                      onChange={(e) => {
                        setNewTeamMemberSearch(e.target.value);
                        setNewTeamMemberPick("");
                      }}
                      disabled={attendees.length === 0}
                    />
                    <div className="flex flex-col sm:flex-row gap-2">
                      <select
                        className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm"
                        value={newTeamMemberPick}
                        onChange={(e) => setNewTeamMemberPick(e.target.value)}
                        disabled={attendees.length === 0}
                      >
                        <option value="">
                          {attendees.length === 0
                            ? "No hay asistentes"
                            : "Selecciona un asistente…"}
                        </option>
                        {filterAttendeesForPicker(newTeamMemberIds, newTeamMemberSearch).map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.full_name}
                            {a.otherTeams.length > 0 ? ` (ya en: ${a.otherTeams.join(", ")})` : ""}
                          </option>
                        ))}
                      </select>
                      <Button
                        type="button"
                        className="gap-1 shrink-0"
                        disabled={!newTeamMemberPick}
                        onClick={() => addNewTeamMember(newTeamMemberPick)}
                      >
                        <Plus className="h-4 w-4" /> Añadir
                      </Button>
                    </div>
                  </div>
                </div>
                <Button
                  onClick={() => addParticipantTeamMutation.mutate()}
                  disabled={
                    attendees.length === 0 ||
                    !newTeamTitle.trim() ||
                    newTeamMemberIds.length === 0 ||
                    addParticipantTeamMutation.isPending
                  }
                  className="gap-2"
                >
                  <Plus className="h-4 w-4" /> Crear equipo
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="font-serif">Equipos registrados: {participantTeams.length}</CardTitle>
              </CardHeader>
              <CardContent>
                {participantTeams.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No hay equipos todavia. Si acabas de desplegar esto, aplica la nueva migracion de Supabase.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {participantTeams.map((team) => {
                      const memberIds = participantTeamMembers
                        .filter((m) => m.team_id === team.id)
                        .map((m) => m.attendee_id);
                      const memberNames = attendees
                        .filter((a) => memberIds.includes(a.id))
                        .map((a) => a.full_name);

                      return (
                        <div key={team.id} className="p-3 rounded-lg border bg-card space-y-2">
                          {editingTeamId === team.id ? (
                            <div className="space-y-3">
                              <div className="rounded-md border border-primary/30 bg-primary/5 px-3 py-2">
                                <p className="text-sm font-semibold text-foreground">
                                  Editando equipo {editingTeam.teamNumber}: «{editingTeam.originalTitle}»
                                </p>
                                <p className="text-xs text-muted-foreground mt-0.5">
                                  Nombre temporal actual. Cámbialo abajo si quieres.
                                </p>
                              </div>
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                <div className="space-y-1">
                                  <Label>Título del equipo</Label>
                                  <Input
                                    value={editingTeam.title}
                                    onChange={(e) =>
                                      setEditingTeam((prev) => ({ ...prev, title: e.target.value }))
                                    }
                                    placeholder={editingTeam.originalTitle || "Pendiente"}
                                  />
                                </div>
                                <div className="space-y-1">
                                  <Label>Pintxos previstos</Label>
                                  <select
                                    className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm"
                                    value={editingTeam.plannedPintxos}
                                    onChange={(e) =>
                                      setEditingTeam((prev) => ({
                                        ...prev,
                                        plannedPintxos: e.target.value,
                                      }))
                                    }
                                  >
                                    <option value="0">Sin pintxo</option>
                                    <option value="1">1</option>
                                    <option value="2">2</option>
                                    <option value="3">3</option>
                                    <option value="99">Todo Gràcia</option>
                                  </select>
                                </div>
                              </div>
                              <div className="space-y-2">
                                <Label>Asistentes del equipo</Label>
                                <p className="text-xs text-muted-foreground">
                                  Solo ves quienes forman parte ahora. Puedes quitarlos o añadir más con el buscador.
                                </p>
                                {editingTeam.memberIds.length === 0 ? (
                                  <p className="text-sm text-muted-foreground rounded-lg border border-dashed p-3">
                                    Sin miembros. Añade al menos uno abajo.
                                  </p>
                                ) : (
                                  <div className="space-y-2 rounded-lg border p-3">
                                    {editingTeam.memberIds.map((id) => {
                                      const attendee = attendees.find((a) => a.id === id);
                                      if (!attendee) return null;
                                      const otherTeams = getAttendeeTeamLabels(attendee.id, team.id);
                                      return (
                                        <div
                                          key={id}
                                          className="flex items-center justify-between gap-2 text-sm"
                                        >
                                          <span className="min-w-0">
                                            <span className="block truncate">{attendee.full_name}</span>
                                            {otherTeams.length > 0 && (
                                              <span className="block text-[11px] text-muted-foreground">
                                                También en: {otherTeams.join(" · ")}
                                              </span>
                                            )}
                                          </span>
                                          <Button
                                            type="button"
                                            size="sm"
                                            variant="outline"
                                            className="shrink-0 gap-1"
                                            onClick={() => removeEditingTeamMember(id)}
                                          >
                                            <Trash2 className="h-3 w-3" /> Quitar
                                          </Button>
                                        </div>
                                      );
                                    })}
                                  </div>
                                )}
                                <div className="space-y-2 rounded-lg border p-3">
                                  <Label>Añadir asistente al equipo</Label>
                                  <Input
                                    placeholder="Buscar por nombre, email o teléfono…"
                                    value={editingTeamMemberSearch}
                                    onChange={(e) => {
                                      setEditingTeamMemberSearch(e.target.value);
                                      setEditingTeamMemberPick("");
                                    }}
                                  />
                                  <div className="flex flex-col sm:flex-row gap-2">
                                    <select
                                      className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm"
                                      value={editingTeamMemberPick}
                                      onChange={(e) => setEditingTeamMemberPick(e.target.value)}
                                    >
                                      <option value="">Selecciona un asistente…</option>
                                      {filterAttendeesForPicker(
                                        editingTeam.memberIds,
                                        editingTeamMemberSearch,
                                        team.id
                                      ).map((a) => (
                                        <option key={a.id} value={a.id}>
                                          {a.full_name}
                                          {a.otherTeams.length > 0
                                            ? ` (también en: ${a.otherTeams.join(", ")})`
                                            : ""}
                                        </option>
                                      ))}
                                    </select>
                                    <Button
                                      type="button"
                                      className="gap-1 shrink-0"
                                      disabled={!editingTeamMemberPick}
                                      onClick={() => addEditingTeamMember(editingTeamMemberPick)}
                                    >
                                      <Plus className="h-4 w-4" /> Añadir
                                    </Button>
                                  </div>
                                </div>
                              </div>
                              <div className="space-y-1">
                                <Label>Comentarios</Label>
                                <Textarea
                                  value={editingTeam.notes}
                                  onChange={(e) =>
                                    setEditingTeam((prev) => ({ ...prev, notes: e.target.value }))
                                  }
                                  className="min-h-[80px]"
                                  maxLength={2000}
                                />
                              </div>
                              <div className="flex items-center gap-3">
                                {(editingTeamPhotoFile || editingTeam.photoUrl) && (
                                  <img
                                    src={
                                      editingTeamPhotoFile
                                        ? URL.createObjectURL(editingTeamPhotoFile)
                                        : editingTeam.photoUrl || ""
                                    }
                                    alt=""
                                    className="h-16 w-16 rounded-lg object-cover border"
                                  />
                                )}
                                <div className="space-y-1 flex-1">
                                  <Label>Foto del equipo</Label>
                                  <Input
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp,image/gif"
                                    onChange={(e) => setEditingTeamPhotoFile(e.target.files?.[0] ?? null)}
                                  />
                                </div>
                              </div>
                              <div className="flex gap-2">
                                <Button
                                  size="sm"
                                  onClick={() => updateTeamMutation.mutate()}
                                  disabled={
                                    !editingTeam.title.trim() ||
                                    editingTeam.memberIds.length === 0 ||
                                    updateTeamMutation.isPending
                                  }
                                >
                                  Guardar cambios
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  disabled={updateTeamMutation.isPending}
                                  onClick={resetEditingTeam}
                                >
                                  Cancelar
                                </Button>
                              </div>
                            </div>
                          ) : (
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-start gap-3 min-w-0">
                              {team.photo_url ? (
                                <img
                                  src={team.photo_url}
                                  alt=""
                                  className="h-14 w-14 rounded-lg object-cover border shrink-0"
                                />
                              ) : null}
                              <div className="min-w-0">
                              <p className="font-semibold">
                                Equipo {team.team_number}: {team.title}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {memberNames.length > 0 ? memberNames.join(", ") : "Sin miembros"}
                              </p>
                              {(team.planned_pintxos_count > 0 || team.planned_pintxos_count === 99) && (
                                <p className="text-xs text-primary mt-1">
                                  Pintxos previstos: {formatPintxosLabel(team.planned_pintxos_count)}
                                </p>
                              )}
                              {team.notes && (
                                <p className="text-xs text-muted-foreground mt-1">{team.notes}</p>
                              )}
                              </div>
                            </div>
                            <div className="flex shrink-0 gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                className="gap-1"
                                onClick={() => beginEditTeam(team)}
                                disabled={updateTeamMutation.isPending || deleteParticipantTeamMutation.isPending}
                              >
                                <Pencil className="h-3 w-3" /> Editar
                              </Button>
                            <Button
                              variant="destructive"
                              size="sm"
                              className="gap-1"
                              onClick={() => {
                                const memberCount = participantTeamMembers.filter(
                                  (m) => m.team_id === team.id
                                ).length;
                                const deleteMembers =
                                  memberCount > 0 &&
                                  window.confirm(
                                    `Equipo ${team.team_number}: «${team.title}» tiene ${memberCount} asistente(s).\n\nOK = eliminar equipo Y asistentes\nCancelar = solo el equipo (los asistentes se quedan)`
                                  );
                                if (!deleteMembers) {
                                  if (
                                    !window.confirm(
                                      `¿Eliminar solo el equipo ${team.team_number}: «${team.title}»? Los asistentes se conservan.`
                                    )
                                  ) {
                                    return;
                                  }
                                }
                                deleteParticipantTeamMutation.mutate({
                                  teamId: team.id,
                                  deleteMembers,
                                });
                              }}
                              disabled={deleteParticipantTeamMutation.isPending}
                            >
                              <Trash2 className="h-3 w-3" /> {t("common.delete")}
                            </Button>
                            </div>
                          </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* RESULTS TAB */}
          <TabsContent value="results" className="space-y-6">
            <div className="text-sm text-muted-foreground mb-4">
              {t("admin.results.summary", { total: votes.length, likes: votes.filter((v) => v.liked).length })}
            </div>
            {categories.map((cat) => {
              const showingOriginal = !!showOriginalByCategory[cat.id];
              const catVotes = showingOriginal
                ? (rawVoteSummary[cat.id] || {})
                : (voteSummary[cat.id] || {});
              const ranked = dishes
                .map((dish) => ({
                  dish,
                  likes: catVotes[dish.id] || 0,
                }))
                .sort((a, b) => b.likes - a.likes);

              return (
                <Card key={cat.id}>
                  <CardHeader>
                    <div className="flex items-center justify-between gap-3">
                      <CardTitle className="font-serif text-lg">{cat.name}</CardTitle>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          setShowOriginalByCategory((prev) => ({
                            ...prev,
                            [cat.id]: !prev[cat.id],
                          }))
                        }
                      >
                        {showingOriginal ? t("admin.results.showAdjusted") : t("admin.results.showLegal")}
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent>
                    {showingOriginal && (
                      <p className="text-xs text-muted-foreground mb-3">
                        {t("admin.results.showingLegalHint")}
                      </p>
                    )}
                    {dishes.length === 0 ? (
                      <p className="text-sm text-muted-foreground">{t("admin.results.noVotes")}</p>
                    ) : (
                      <div className="space-y-2">
                        {ranked.map((r, i) => (
                          <div key={r.dish!.id} className="flex items-center gap-3 p-2 rounded bg-muted/50">
                            <span className="font-bold w-8 text-center">{i + 1}.</span>
                            <span className="flex-1 font-medium">{r.dish!.name}</span>
                            <div className="flex items-center gap-2">
                              <Button
                                type="button"
                                size="icon"
                                variant="outline"
                                className="h-7 w-7"
                                onClick={() => {
                                  if (showingOriginal) {
                                    setShowOriginalByCategory((prev) => ({ ...prev, [cat.id]: false }));
                                  }
                                  adjustVoteMutation.mutate({
                                    dishId: r.dish!.id,
                                    categoryId: cat.id,
                                    delta: -1,
                                  });
                                }}
                                disabled={adjustVoteMutation.isPending || r.likes <= 0}
                              >
                                <Minus className="h-3 w-3" />
                              </Button>
                              <span className="text-primary font-bold min-w-10 text-center">{r.likes} ❤️</span>
                              <Button
                                type="button"
                                size="icon"
                                variant="outline"
                                className="h-7 w-7"
                                onClick={() => {
                                  if (showingOriginal) {
                                    setShowOriginalByCategory((prev) => ({ ...prev, [cat.id]: false }));
                                  }
                                  adjustVoteMutation.mutate({
                                    dishId: r.dish!.id,
                                    categoryId: cat.id,
                                    delta: 1,
                                  });
                                }}
                                disabled={adjustVoteMutation.isPending}
                              >
                                <Plus className="h-3 w-3" />
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </TabsContent>

          {/* PHOTOS TAB */}
          <TabsContent value="photos" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="font-serif">Fotos del evento ({eventPhotos.length})</CardTitle>
                <p className="text-sm text-muted-foreground">
                  Las fotos ocultas no se muestran en el carrusel de la landing.
                </p>
              </CardHeader>
              <CardContent>
                {eventPhotos.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    {PHOTOS_UPLOAD_ENABLED ? (
                      <>
                        {t("admin.photosEmptyHelpPrefix")}
                        <Link to="/fotos" className="text-primary underline">
                          /fotos
                        </Link>
                        {t("admin.photosEmptyHelpSuffix")}
                      </>
                    ) : (
                      t("admin.photosEmptyUploadDisabled")
                    )}
                  </p>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                    {eventPhotos.map((photo) => (
                      <div key={photo.id} className={`group relative rounded-lg overflow-hidden border ${photo.is_hidden ? "opacity-50" : ""}`}>
                        <img
                          src={getEventPhotoUrl(photo.storage_path)}
                          alt=""
                          className="aspect-square w-full object-cover"
                        />
                        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition flex items-center justify-center gap-2">
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => toggleEventPhotoVisibilityMutation.mutate({
                              id: photo.id,
                              isHidden: photo.is_hidden,
                            })}
                            disabled={toggleEventPhotoVisibilityMutation.isPending}
                          >
                            {photo.is_hidden ? (
                              <><Eye className="h-4 w-4" /> Mostrar</>
                            ) : (
                              <><EyeOff className="h-4 w-4" /> Ocultar</>
                            )}
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => deleteEventPhotoMutation.mutate({
                              id: photo.id,
                              storagePath: photo.storage_path,
                            })}
                            disabled={deleteEventPhotoMutation.isPending}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                        {photo.is_hidden && (
                          <span className="absolute top-1 left-1 text-xs bg-muted px-2 py-0.5 rounded">Oculta</span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* SUGGESTIONS TAB */}
          <TabsContent value="suggestions" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="font-serif">{t("admin.suggestions.title")}</CardTitle>
                <p className="text-sm text-muted-foreground">{t("admin.suggestions.subtitle")}</p>
              </CardHeader>
              <CardContent>
                {suggestions.length === 0 ? (
                  <p className="text-sm text-muted-foreground">{t("admin.suggestions.empty")}</p>
                ) : (
                  <ul className="space-y-4">
                    {suggestions.map((s) => (
                      <li
                        key={s.id}
                        className="rounded-lg border border-border bg-card p-4"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <time className="text-xs text-muted-foreground" dateTime={s.created_at}>
                            {new Date(s.created_at).toLocaleString()}
                          </time>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 shrink-0 text-destructive hover:text-destructive"
                            onClick={() => deleteSuggestionMutation.mutate(s.id)}
                            disabled={deleteSuggestionMutation.isPending}
                            aria-label={t("admin.suggestions.delete")}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                        <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed">{s.body}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* BASES TAB */}
          <TabsContent value="bases" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="font-serif">{t("admin.bases.title")}</CardTitle>
                <p className="text-sm text-muted-foreground">{t("admin.bases.subtitle")}</p>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex flex-wrap items-end gap-3">
                  <div className="max-w-xs flex-1 space-y-2 min-w-[12rem]">
                    <Label>{t("admin.bases.locale")}</Label>
                    <select
                      className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm"
                      value={basesLocale}
                      onChange={(e) => setBasesLocale(e.target.value as Locale)}
                    >
                      <option value="es">Castellano (maestro)</option>
                      <option value="ca">Català</option>
                      <option value="en">English</option>
                      <option value="eu">Euskara</option>
                      <option value="it">Italiano</option>
                    </select>
                  </div>
                  {basesLocale !== "es" && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        const master = basesSpanishMaster ?? DEFAULT_BASES_ES;
                        setBasesDraft({
                          title: master.title,
                          lead: master.lead,
                          body: master.body,
                          map_query: master.map_query,
                        });
                        toast({ title: t("admin.bases.pastedFromSpanish") });
                      }}
                    >
                      {t("admin.bases.pasteFromSpanish")}
                    </Button>
                  )}
                </div>
                <div className="space-y-2">
                  <Label>{t("admin.bases.pageTitle")}</Label>
                  <Input
                    value={basesDraft.title}
                    onChange={(e) => setBasesDraft((prev) => ({ ...prev, title: e.target.value }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label>{t("admin.bases.lead")}</Label>
                  <Textarea
                    value={basesDraft.lead}
                    onChange={(e) => setBasesDraft((prev) => ({ ...prev, lead: e.target.value }))}
                    className="min-h-[80px]"
                  />
                </div>
                <div className="space-y-2">
                  <Label>{t("admin.bases.body")}</Label>
                  <Textarea
                    value={basesDraft.body}
                    onChange={(e) => setBasesDraft((prev) => ({ ...prev, body: e.target.value }))}
                    className="min-h-[420px] font-mono text-xs sm:text-sm"
                  />
                </div>
                <div className="space-y-2">
                  <Label>{t("admin.bases.mapQuery")}</Label>
                  <Input
                    value={basesDraft.map_query}
                    onChange={(e) => setBasesDraft((prev) => ({ ...prev, map_query: e.target.value }))}
                  />
                </div>
                <Button
                  className="gap-2"
                  onClick={() => saveBasesMutation.mutate()}
                  disabled={saveBasesMutation.isPending || !basesDraft.title.trim()}
                >
                  <Save className="h-4 w-4" />
                  {t("admin.bases.save")}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* SETTINGS TAB */}
          <TabsContent value="settings" className="space-y-6">
            <Card>
              <CardContent className="p-6 space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">{t("admin.settings.votingOpenTitle")}</p>
                    <p className="text-sm text-muted-foreground">{t("admin.settings.votingOpenDescription")}</p>
                  </div>
                  <Switch checked={settings?.voting_open ?? true} onCheckedChange={(v) => toggleVotingMutation.mutate(v)} />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">{t("admin.settings.publishResultsTitle")}</p>
                    <p className="text-sm text-muted-foreground">{t("admin.settings.publishResultsDescription")}</p>
                  </div>
                  <Switch checked={settings?.results_published ?? false} onCheckedChange={(v) => toggleResultsMutation.mutate(v)} />
                </div>
                {editionId && (
                  <>
                    <div className="space-y-2 border-t border-border pt-6">
                      <p className="font-medium">Fecha del evento</p>
                      <p className="text-sm text-muted-foreground">
                        Se muestra en grande en la landing (p. ej. sábado 20 de febrero de 2027).
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        <Input
                          type="date"
                          className="h-10 w-[12rem]"
                          value={editionEventDateDraft}
                          onChange={(e) => setEditionEventDateDraft(e.target.value)}
                        />
                        <Button
                          size="sm"
                          className="gap-2"
                          disabled={saveEditionEventDateMutation.isPending || !editionEventDateDraft}
                          onClick={() =>
                            saveEditionEventDateMutation.mutate({
                              editionId,
                              eventDate: editionEventDateDraft,
                            })
                          }
                        >
                          <Save className="h-4 w-4" />
                          Guardar fecha
                        </Button>
                      </div>
                    </div>
                    <div className="space-y-2 border-t border-border pt-6">
                      <p className="font-medium">Código de inscripción</p>
                      <p className="text-sm text-muted-foreground">
                        Sin este código no se puede abrir el formulario público de preinscripción.
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        <Input
                          className="h-10 min-w-[14rem] flex-1 font-mono text-sm"
                          value={registrationCodeDraft}
                          onChange={(e) => setRegistrationCodeDraft(e.target.value)}
                          placeholder="BASURADELABUENA2027"
                          autoComplete="off"
                        />
                        <Button
                          size="sm"
                          className="gap-2"
                          disabled={saveRegistrationCodeMutation.isPending || registrationCodeDraft.trim().length < 4}
                          onClick={() =>
                            saveRegistrationCodeMutation.mutate({
                              editionId,
                              code: registrationCodeDraft,
                            })
                          }
                        >
                          <Save className="h-4 w-4" />
                          Guardar código
                        </Button>
                      </div>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default AdminDashboard;
