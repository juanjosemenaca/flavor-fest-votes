import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import GildaLogo from "@/components/GildaLogo";
import LanguageSelector from "@/components/LanguageSelector";
import BasesBody from "@/components/BasesBody";
import { fetchBasesContent } from "@/lib/supabase-helpers";
import { getDefaultBasesForLocale } from "@/content/defaultBasesLocalized";
import { useI18n } from "@/i18n";
import { ArrowLeft, FileText } from "lucide-react";

function GoogleMapsPreview({ mapQuery }: { mapQuery: string }) {
  const { t } = useI18n();
  const openUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery)}`;
  const embedUrl = `https://maps.google.com/maps?q=${encodeURIComponent(mapQuery)}&output=embed&z=16`;

  return (
    <div className="space-y-1.5 py-2">
      <div className="relative mx-auto max-w-[280px] overflow-hidden rounded-lg border border-border bg-muted shadow-sm sm:max-w-[320px]">
        <iframe
          title={t("bases.mapAriaLabel")}
          src={embedUrl}
          className="pointer-events-none h-[130px] w-full sm:h-[140px]"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
        />
        <a
          href={openUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="absolute inset-0 z-10 flex cursor-pointer items-center justify-center bg-black/0 transition-colors hover:bg-black/10 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 focus:ring-offset-background"
          aria-label={t("bases.mapAriaLabel")}
        >
          <span className="sr-only">{t("bases.mapAriaLabel")}</span>
        </a>
      </div>
      <p className="text-center text-xs text-muted-foreground">{t("bases.mapHintClick")}</p>
    </div>
  );
}

const Bases = () => {
  const { t, locale } = useI18n();

  const { data: content, isLoading } = useQuery({
    queryKey: ["bases-content", locale],
    queryFn: () => fetchBasesContent(locale),
  });

  // Prioridad: fila guardada en admin para ese idioma → traducción empaquetada
  // del castellano maestro (la versión editable correcta).
  const fallback = getDefaultBasesForLocale(locale);
  const title = content?.title?.trim() || fallback.title;
  const lead = content?.lead?.trim() || fallback.lead;
  const body = content?.body?.trim() || fallback.body;
  const mapQuery = content?.map_query?.trim() || fallback.map_query;

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-black sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link to="/">
              <Button variant="ghost" size="icon">
                <ArrowLeft className="h-5 w-5" />
              </Button>
            </Link>
            <FileText className="h-6 w-6 text-primary shrink-0" />
            <h1 className="text-lg sm:text-xl font-serif font-bold">{title}</h1>
          </div>
          <LanguageSelector />
        </div>
      </header>

      <main className="container mx-auto px-4 py-10 max-w-3xl">
        <div className="flex justify-center mb-8">
          <GildaLogo className="h-14 w-14 text-primary" />
        </div>
        <p className="text-center text-muted-foreground font-serif text-lg mb-10">{lead}</p>

        {isLoading ? (
          <p className="text-center text-sm text-muted-foreground">{t("admin.loading")}</p>
        ) : body ? (
          <BasesBody body={body} mapSlot={<GoogleMapsPreview mapQuery={mapQuery} />} />
        ) : (
          <p className="text-center text-sm text-muted-foreground">{t("bases.emptyAdminHint")}</p>
        )}

        <div className="mt-14 pt-8 border-t border-border text-center">
          <Link to="/">
            <Button variant="outline" className="gap-2">
              <ArrowLeft className="h-4 w-4" /> {t("nav.backHome")}
            </Button>
          </Link>
        </div>
      </main>
    </div>
  );
};

export default Bases;
