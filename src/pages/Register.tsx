import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  fetchCurrentEdition,
  submitEventRegistration,
  verifyRegistrationAccess,
  registrationUnlockStorageKey,
  formatEditionEventDate,
  uploadProfilePhoto,
} from "@/lib/supabase-helpers";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import GildaLogo from "@/components/GildaLogo";
import LanguageSelector from "@/components/LanguageSelector";
import { useI18n } from "@/i18n";
import { ArrowLeft, Camera, KeyRound, Loader2, Plus, Send, Trash2, UserPlus } from "lucide-react";
import { toast } from "@/hooks/use-toast";

type MemberRow = { firstName: string; lastName: string; photoFile: File | null; photoPreview: string | null };

const emptyMember = (): MemberRow => ({
  firstName: "",
  lastName: "",
  photoFile: null,
  photoPreview: null,
});

const Register = () => {
  const { t, locale } = useI18n();
  const navigate = useNavigate();
  const [sending, setSending] = useState(false);
  const [unlocking, setUnlocking] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [accessCode, setAccessCode] = useState("");
  const [privacy, setPrivacy] = useState(false);
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    presentationMode: "solo" as "solo" | "grupo",
    pintxosCount: "1",
    noPintxoReason: "",
    dietaryNotes: "",
    notes: "",
  });
  const [groupMembers, setGroupMembers] = useState<MemberRow[]>([emptyMember()]);
  const [submitterPhotoFile, setSubmitterPhotoFile] = useState<File | null>(null);
  const [submitterPhotoPreview, setSubmitterPhotoPreview] = useState<string | null>(null);

  const { data: edition, isLoading } = useQuery({
    queryKey: ["edition-current"],
    queryFn: fetchCurrentEdition,
  });

  const pickPhotoFile = (file: File | undefined | null): File | null => {
    if (!file) return null;
    const ext = file.name.split(".").pop()?.toLowerCase() || "";
    if (!["jpg", "jpeg", "png", "gif", "webp"].includes(ext)) {
      toast({
        title: t("common.error"),
        description: t("register.photoFormatError"),
        variant: "destructive",
      });
      return null;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: t("common.error"),
        description: t("register.photoSizeError"),
        variant: "destructive",
      });
      return null;
    }
    return file;
  };

  useEffect(() => {
    if (!edition?.id) {
      setUnlocked(false);
      return;
    }
    setUnlocked(sessionStorage.getItem(registrationUnlockStorageKey(edition.id)) === "1");
  }, [edition?.id]);

  const setField = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!edition?.id) {
      toast({ title: t("common.error"), description: t("register.noEdition"), variant: "destructive" });
      return;
    }
    if (!accessCode.trim()) {
      toast({ title: t("common.error"), description: t("register.codeRequired"), variant: "destructive" });
      return;
    }
    setUnlocking(true);
    try {
      const ok = await verifyRegistrationAccess(edition.id, accessCode);
      if (!ok) {
        toast({ title: t("common.error"), description: t("register.codeInvalid"), variant: "destructive" });
        return;
      }
      sessionStorage.setItem(registrationUnlockStorageKey(edition.id), "1");
      sessionStorage.setItem(`${registrationUnlockStorageKey(edition.id)}.code`, accessCode.trim());
      setUnlocked(true);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      toast({ title: t("common.error"), description: message, variant: "destructive" });
    } finally {
      setUnlocking(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!edition?.id) {
      toast({ title: t("common.error"), description: t("register.noEdition"), variant: "destructive" });
      return;
    }
    const storedCode =
      accessCode.trim() ||
      sessionStorage.getItem(`${registrationUnlockStorageKey(edition.id)}.code`) ||
      "";
    if (!storedCode) {
      setUnlocked(false);
      toast({ title: t("common.error"), description: t("register.codeRequired"), variant: "destructive" });
      return;
    }
    if (!form.firstName.trim() || !form.lastName.trim()) {
      toast({ title: t("common.error"), description: t("register.nameError"), variant: "destructive" });
      return;
    }
    if (!form.email.trim() || !form.email.includes("@")) {
      toast({ title: t("common.error"), description: t("register.emailError"), variant: "destructive" });
      return;
    }
    if (form.presentationMode === "grupo") {
      const validMembers = groupMembers.filter((m) => m.firstName.trim() && m.lastName.trim());
      if (validMembers.length === 0) {
        toast({ title: t("common.error"), description: t("register.groupError"), variant: "destructive" });
        return;
      }
    }
    if (!privacy) {
      toast({ title: t("common.error"), description: t("register.privacyError"), variant: "destructive" });
      return;
    }

    const pintxosRaw = Number.parseInt(form.pintxosCount || "0", 10);
    const pintxos = [0, 1, 2, 3, 99].includes(pintxosRaw) ? pintxosRaw : 0;
    if (pintxos === 0 && !form.noPintxoReason.trim()) {
      toast({ title: t("common.error"), description: t("register.noPintxoReasonError"), variant: "destructive" });
      return;
    }

    setSending(true);
    try {
      let submitterPhotoUrl: string | null = null;
      if (submitterPhotoFile) {
        submitterPhotoUrl = await uploadProfilePhoto(submitterPhotoFile);
      }

      const groupPayload =
        form.presentationMode === "grupo"
          ? await Promise.all(
              groupMembers
                .filter((m) => m.firstName.trim() && m.lastName.trim())
                .map(async (m) => ({
                  first_name: m.firstName,
                  last_name: m.lastName,
                  photo_url: m.photoFile ? await uploadProfilePhoto(m.photoFile) : null,
                }))
            )
          : [];

      await submitEventRegistration({
        edition_id: edition.id,
        access_code: storedCode,
        first_name: form.firstName,
        last_name: form.lastName,
        email: form.email,
        phone: form.phone || null,
        presentation_mode: form.presentationMode,
        group_members: groupPayload,
        pintxos_count: pintxos,
        no_pintxo_reason: pintxos === 0 ? form.noPintxoReason : null,
        dietary_notes: form.dietaryNotes || null,
        notes: form.notes || null,
        photo_url: submitterPhotoUrl,
      });
      toast({ title: t("register.successTitle"), description: t("register.successDescription") });
      navigate("/", { replace: true });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      if (message.toLowerCase().includes("código") || message.toLowerCase().includes("codigo")) {
        sessionStorage.removeItem(registrationUnlockStorageKey(edition.id));
        sessionStorage.removeItem(`${registrationUnlockStorageKey(edition.id)}.code`);
        setUnlocked(false);
      }
      toast({ title: t("common.error"), description: message, variant: "destructive" });
    } finally {
      setSending(false);
    }
  };

  const editionDate =
    formatEditionEventDate(edition?.event_date, locale)?.toUpperCase() ||
    (edition ? t("register.editionLabel", { year: String(edition.year) }) : null);

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-black sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link to="/">
              <Button variant="ghost" size="icon" aria-label={t("nav.backHome")}>
                <ArrowLeft className="h-5 w-5" />
              </Button>
            </Link>
            <GildaLogo decorative className="h-9 w-9 text-primary shrink-0" />
            <h1 className="text-lg font-serif font-bold sm:text-xl">{t("register.title")}</h1>
          </div>
          <LanguageSelector />
        </div>
      </header>

      <main className="container mx-auto max-w-lg px-4 py-10">
        {isLoading ? (
          <p className="text-sm text-muted-foreground">{t("admin.loading")}</p>
        ) : !edition ? (
          <p className="text-sm text-muted-foreground">{t("register.noEdition")}</p>
        ) : !unlocked ? (
          <div className="space-y-6">
            <div className="flex items-start gap-3">
              <KeyRound className="h-6 w-6 text-primary shrink-0 mt-0.5" />
              <div>
                <p className="text-muted-foreground text-sm leading-relaxed">{t("register.codeLead")}</p>
                {editionDate && (
                  <p className="font-vasca mt-2 text-sm uppercase tracking-wide text-foreground">{editionDate}</p>
                )}
              </div>
            </div>

            <form onSubmit={handleUnlock} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="accessCode">{t("register.codeLabel")}</Label>
                <Input
                  id="accessCode"
                  value={accessCode}
                  onChange={(e) => setAccessCode(e.target.value)}
                  disabled={unlocking}
                  autoComplete="off"
                  autoFocus
                  placeholder={t("register.codePlaceholder")}
                />
              </div>
              <Button type="submit" className="w-full gap-2" disabled={unlocking || !accessCode.trim()}>
                {unlocking ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {t("register.codeChecking")}
                  </>
                ) : (
                  <>
                    <KeyRound className="h-4 w-4" />
                    {t("register.codeSubmit")}
                  </>
                )}
              </Button>
            </form>
          </div>
        ) : (
          <>
            <div className="mb-6 flex items-start gap-3">
              <UserPlus className="h-6 w-6 text-primary shrink-0 mt-0.5" />
              <div>
                <p className="text-muted-foreground text-sm leading-relaxed">{t("register.lead")}</p>
                {editionDate && (
                  <p className="font-vasca mt-2 text-sm uppercase tracking-wide text-foreground">{editionDate}</p>
                )}
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="firstName">{t("register.firstName")} *</Label>
                  <Input
                    id="firstName"
                    value={form.firstName}
                    onChange={(e) => setField("firstName", e.target.value)}
                    disabled={sending}
                    required
                    maxLength={100}
                    autoComplete="given-name"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="lastName">{t("register.lastName")} *</Label>
                  <Input
                    id="lastName"
                    value={form.lastName}
                    onChange={(e) => setField("lastName", e.target.value)}
                    disabled={sending}
                    required
                    maxLength={100}
                    autoComplete="family-name"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">{t("register.email")} *</Label>
                <Input
                  id="email"
                  type="email"
                  value={form.email}
                  onChange={(e) => setField("email", e.target.value)}
                  disabled={sending}
                  required
                  autoComplete="email"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="phone">{t("register.phone")}</Label>
                <Input
                  id="phone"
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setField("phone", e.target.value)}
                  disabled={sending}
                  autoComplete="tel"
                  maxLength={40}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="submitterPhoto">{t("register.photo")}</Label>
                <p className="text-xs text-muted-foreground">{t("register.photoHint")}</p>
                <div className="flex items-center gap-3">
                  {submitterPhotoPreview ? (
                    <img
                      src={submitterPhotoPreview}
                      alt=""
                      className="h-16 w-16 rounded-full object-cover border"
                    />
                  ) : (
                    <div className="h-16 w-16 rounded-full border border-dashed flex items-center justify-center text-muted-foreground">
                      <Camera className="h-5 w-5" />
                    </div>
                  )}
                  <div className="flex flex-col gap-2">
                    <Input
                      id="submitterPhoto"
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      disabled={sending}
                      onChange={(e) => {
                        const file = pickPhotoFile(e.target.files?.[0] ?? null);
                        setSubmitterPhotoFile(file);
                        setSubmitterPhotoPreview(file ? URL.createObjectURL(file) : null);
                      }}
                    />
                    {submitterPhotoFile && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={sending}
                        onClick={() => {
                          setSubmitterPhotoFile(null);
                          setSubmitterPhotoPreview(null);
                        }}
                      >
                        {t("register.photoRemove")}
                      </Button>
                    )}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="presentation">{t("register.presentation")} *</Label>
                <select
                  id="presentation"
                  className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm"
                  value={form.presentationMode}
                  onChange={(e) => setField("presentationMode", e.target.value as "solo" | "grupo")}
                  disabled={sending}
                >
                  <option value="solo">{t("register.presentationSolo")}</option>
                  <option value="grupo">{t("register.presentationGroup")}</option>
                </select>
              </div>

              {form.presentationMode === "grupo" && (
                <div className="space-y-3 rounded-lg border border-border p-3">
                  <p className="text-sm font-medium text-foreground">{t("register.groupMembers")}</p>
                  <p className="text-xs text-muted-foreground">{t("register.groupMembersHint")}</p>
                  {groupMembers.map((member, index) => (
                    <div key={index} className="space-y-2 rounded-md border border-border/70 p-2">
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1fr_auto]">
                        <Input
                          placeholder={t("register.firstName")}
                          value={member.firstName}
                          onChange={(e) =>
                            setGroupMembers((prev) =>
                              prev.map((m, i) => (i === index ? { ...m, firstName: e.target.value } : m))
                            )
                          }
                          disabled={sending}
                          maxLength={100}
                        />
                        <Input
                          placeholder={t("register.lastName")}
                          value={member.lastName}
                          onChange={(e) =>
                            setGroupMembers((prev) =>
                              prev.map((m, i) => (i === index ? { ...m, lastName: e.target.value } : m))
                            )
                          }
                          disabled={sending}
                          maxLength={100}
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          className="shrink-0"
                          disabled={sending || groupMembers.length === 1}
                          onClick={() => setGroupMembers((prev) => prev.filter((_, i) => i !== index))}
                          aria-label={t("common.delete")}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                      <div className="flex items-center gap-3">
                        {member.photoPreview ? (
                          <img
                            src={member.photoPreview}
                            alt=""
                            className="h-12 w-12 rounded-full object-cover border"
                          />
                        ) : (
                          <div className="h-12 w-12 rounded-full border border-dashed flex items-center justify-center text-muted-foreground">
                            <Camera className="h-4 w-4" />
                          </div>
                        )}
                        <Input
                          type="file"
                          accept="image/jpeg,image/png,image/webp,image/gif"
                          disabled={sending}
                          className="text-xs"
                          onChange={(e) => {
                            const file = pickPhotoFile(e.target.files?.[0] ?? null);
                            setGroupMembers((prev) =>
                              prev.map((m, i) =>
                                i === index
                                  ? {
                                      ...m,
                                      photoFile: file,
                                      photoPreview: file ? URL.createObjectURL(file) : null,
                                    }
                                  : m
                              )
                            );
                          }}
                        />
                      </div>
                    </div>
                  ))}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="gap-1"
                    disabled={sending || groupMembers.length >= 12}
                    onClick={() => setGroupMembers((prev) => [...prev, emptyMember()])}
                  >
                    <Plus className="h-4 w-4" />
                    {t("register.addMember")}
                  </Button>
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="pintxos">{t("register.pintxos")} *</Label>
                <select
                  id="pintxos"
                  className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm"
                  value={form.pintxosCount}
                  onChange={(e) => setField("pintxosCount", e.target.value)}
                  disabled={sending}
                >
                  <option value="0">{t("register.pintxosNone")}</option>
                  <option value="1">{t("register.pintxosOne")}</option>
                  <option value="2">{t("register.pintxosTwo")}</option>
                  <option value="3">{t("register.pintxosThree")}</option>
                  <option value="99">{t("register.pintxosGracia")}</option>
                </select>
              </div>

              {form.pintxosCount === "0" && (
                <div className="space-y-2">
                  <Label htmlFor="noPintxoReason">{t("register.noPintxoReason")} *</Label>
                  <Textarea
                    id="noPintxoReason"
                    value={form.noPintxoReason}
                    onChange={(e) => setField("noPintxoReason", e.target.value)}
                    disabled={sending}
                    className="min-h-[80px] resize-y text-sm"
                    maxLength={2000}
                    required
                    placeholder={t("register.noPintxoReasonPlaceholder")}
                  />
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="dietary">{t("register.dietary")}</Label>
                <Textarea
                  id="dietary"
                  value={form.dietaryNotes}
                  onChange={(e) => setField("dietaryNotes", e.target.value)}
                  disabled={sending}
                  className="min-h-[80px] resize-y text-sm"
                  maxLength={1000}
                  placeholder={t("register.dietaryPlaceholder")}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="notes">{t("register.notes")}</Label>
                <Textarea
                  id="notes"
                  value={form.notes}
                  onChange={(e) => setField("notes", e.target.value)}
                  disabled={sending}
                  className="min-h-[100px] resize-y text-sm"
                  maxLength={2000}
                />
              </div>

              <div className="flex items-start gap-3">
                <Checkbox
                  id="privacy"
                  checked={privacy}
                  onCheckedChange={(v) => setPrivacy(v === true)}
                  disabled={sending}
                />
                <Label htmlFor="privacy" className="cursor-pointer text-sm font-normal leading-snug text-muted-foreground">
                  {t("register.privacy")} *
                </Label>
              </div>

              <Button type="submit" className="w-full gap-2" disabled={sending}>
                {sending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {t("register.sending")}
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" />
                    {t("register.submit")}
                  </>
                )}
              </Button>
            </form>
          </>
        )}

        <p className="mt-8 text-center text-xs text-muted-foreground">{t("register.privacyNote")}</p>
      </main>
    </div>
  );
};

export default Register;
