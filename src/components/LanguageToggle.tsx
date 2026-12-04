import { Languages } from "lucide-react";
import { useLanguage } from "@/hooks/useLanguage";
import { cn } from "@/lib/utils";

export function LanguageToggle({ onDark = false }: { onDark?: boolean }) {
  const { language, setLanguage } = useLanguage();

  return (
    <div
      role="group"
      aria-label="Language selection"
      className={cn(
        "inline-flex items-center gap-0.5 rounded-full border p-0.5 text-xs font-semibold backdrop-blur-md",
        onDark
          ? "border-white/25 bg-white/10 text-white"
          : "border-border bg-card text-foreground shadow-sm"
      )}
    >
      <span className="hidden items-center pl-2 pr-1 opacity-75 sm:inline-flex">
        <Languages className="h-3.5 w-3.5" />
      </span>
      <button
        type="button"
        onClick={() => setLanguage("en")}
        aria-pressed={language === "en"}
        className={cn(
          "rounded-full px-2.5 py-1 transition-all",
          language === "en"
            ? "bg-gradient-to-r from-accentPink to-royalBlue text-white shadow-sm"
            : onDark
              ? "text-white/80 hover:text-white"
              : "text-muted-foreground hover:text-foreground"
        )}
      >
        English
      </button>
      <button
        type="button"
        onClick={() => setLanguage("te")}
        aria-pressed={language === "te"}
        className={cn(
          "rounded-full px-2.5 py-1 transition-all",
          language === "te"
            ? "bg-gradient-to-r from-accentPink to-royalBlue text-white shadow-sm"
            : onDark
              ? "text-white/80 hover:text-white"
              : "text-muted-foreground hover:text-foreground"
        )}
      >
        తెలుగు
      </button>
    </div>
  );
}

