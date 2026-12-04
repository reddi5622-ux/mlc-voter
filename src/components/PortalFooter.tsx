import { useLanguage } from "@/hooks/useLanguage";

export function PortalFooter({ dark = false }: { dark?: boolean }) {
  const { t } = useLanguage();

  return (
    <footer
      className={
        dark
          ? "border-t border-white/10 bg-navy-950/70 px-6 py-5 text-white/80"
          : "border-t border-border bg-card/80 px-6 py-5 text-muted-foreground"
      }
    >
      <div className="mx-auto flex max-w-7xl flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <div>
          <p
            className={
              dark
                ? "font-display text-sm font-bold text-white"
                : "font-display text-sm font-bold text-foreground"
            }
          >
            {t.portalFullName}
          </p>
          <p className="text-xs">{t.footerDeveloped}</p>
        </div>
        <div className="text-xs md:text-right">
          <p className="font-semibold tracking-wide">{t.footerCoverage}</p>
          <p className="mt-0.5 text-[11px] opacity-80">{t.independenceNotice}</p>
        </div>
      </div>
    </footer>
  );
}
