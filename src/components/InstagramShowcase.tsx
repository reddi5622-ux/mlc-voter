import React, { useState } from "react";
import {
  ExternalLink,
  Film,
  Instagram,
  MessageCircle,
  Plus,
  Trash2,
} from "lucide-react";
import {
  buildWhatsAppShareUrl,
  INSTAGRAM_HANDLE,
  INSTAGRAM_PROFILE_EMBED_URL,
  INSTAGRAM_PROFILE_URL,
  loadSavedInstagramItems,
  parseInstagramUrl,
  saveInstagramItems,
  type InstagramMediaItem,
} from "@/config/socialFeed";
import { useLanguage } from "@/hooks/useLanguage";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export function InstagramShowcase({ compact = false }: { compact?: boolean }) {
  const { t } = useLanguage();
  const [items, setItems] = useState<InstagramMediaItem[]>(() => loadSavedInstagramItems());
  const [urlInput, setUrlInput] = useState("");
  const [titleInput, setTitleInput] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const handleAddMedia = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const parsed = parseInstagramUrl(urlInput);
    if (!parsed) {
      setFormError(t.instaUrlInvalid);
      return;
    }

    if (items.some((it) => it.shortcode === parsed.shortcode)) {
      setFormError(t.instaDuplicate);
      return;
    }

    const nextItem: InstagramMediaItem = {
      id: `ig-${parsed.shortcode}-${Date.now()}`,
      shortcode: parsed.shortcode,
      mediaType: parsed.mediaType,
      title:
        titleInput.trim() ||
        (parsed.mediaType === "reel"
          ? `@${INSTAGRAM_HANDLE} Reel`
          : `@${INSTAGRAM_HANDLE} Post`),
      permalink: parsed.permalink,
      embedUrl: parsed.embedUrl,
      addedAt: new Date().toISOString(),
    };

    const next = [nextItem, ...items];
    setItems(next);
    saveInstagramItems(next);
    setUrlInput("");
    setTitleInput("");
  };

  const handleRemove = (id: string) => {
    const next = items.filter((it) => it.id !== id);
    setItems(next);
    saveInstagramItems(next);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col gap-3 rounded-2xl bg-gradient-to-r from-[#833AB4] via-[#E1306C] to-royalBlue p-6 text-white shadow-lg sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/15 backdrop-blur-md">
            <Instagram className="h-7 w-7 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-display text-xl font-bold sm:text-2xl">
                @{INSTAGRAM_HANDLE}
              </h2>
              <Badge className="border-white/30 bg-white/20 text-white">
                {t.instaOfficialBadge}
              </Badge>
            </div>
            <p className="mt-0.5 text-xs text-white/90 sm:text-sm">
              {t.instaSubtitle}
            </p>
          </div>
        </div>

        <Button
          variant="outline"
          size="sm"
          className="border-white/35 bg-white/15 text-white hover:bg-white/25"
          asChild
        >
          <a href={INSTAGRAM_PROFILE_URL} target="_blank" rel="noopener noreferrer">
            {t.instaOpenProfile} <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Official Instagram Profile Feed Embed */}
        <Card className="overflow-hidden bg-white/95 shadow-md dark:bg-navy-900/90 lg:col-span-5">
          <CardHeader className="border-b border-border pb-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-tr from-amber-400 via-[#E1306C] to-[#833AB4] p-[2px]">
                  <div className="flex h-full w-full items-center justify-center rounded-full bg-white dark:bg-navy-950">
                    <Instagram className="h-4 w-4 text-[#E1306C]" />
                  </div>
                </div>
                <div>
                  <CardTitle className="text-sm font-bold">@{INSTAGRAM_HANDLE}</CardTitle>
                  <CardDescription className="text-[11px]">
                    {t.instaLiveFeedLabel}
                  </CardDescription>
                </div>
              </div>
              <Badge variant="accent">Instagram</Badge>
            </div>
          </CardHeader>

          <CardContent className="space-y-4 p-4">
            <div className="overflow-hidden rounded-xl border border-border bg-white">
              <iframe
                title={`Instagram feed for @${INSTAGRAM_HANDLE}`}
                src={INSTAGRAM_PROFILE_EMBED_URL}
                className={compact ? "h-[440px] w-full" : "h-[520px] w-full"}
                loading="lazy"
                allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
                allowFullScreen
              />
            </div>

            {/* WhatsApp Share Button directly below the Instagram Profile Embed */}
            <div className="flex flex-col gap-2 sm:flex-row">
              <a
                href={buildWhatsAppShareUrl(
                  INSTAGRAM_PROFILE_URL,
                  `Follow @${INSTAGRAM_HANDLE} on Instagram`
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#25D366] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#1ebe5d]"
              >
                <MessageCircle className="h-4 w-4" />
                {t.shareOnWhatsApp}
              </a>
              <Button variant="outline" asChild>
                <a href={INSTAGRAM_PROFILE_URL} target="_blank" rel="noopener noreferrer">
                  Instagram <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Right Column: Play Individual Reels & Posts + Share on WhatsApp */}
        <div className="space-y-5 lg:col-span-7">
          <Card className="glass-panel">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Film className="h-4 w-4 text-accentPink" />
                {t.instaAddTitle}
              </CardTitle>
              <CardDescription>{t.instaAddDescription}</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleAddMedia} className="space-y-3">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="sm:col-span-2">
                    <Input
                      value={urlInput}
                      onChange={(e) => setUrlInput(e.target.value)}
                      placeholder="https://www.instagram.com/reel/... or /p/..."
                      aria-label="Instagram Post or Reel URL"
                    />
                  </div>
                  <Input
                    value={titleInput}
                    onChange={(e) => setTitleInput(e.target.value)}
                    placeholder={t.instaCaptionPlaceholder}
                    aria-label="Optional Post Title"
                  />
                </div>
                {formError && <p className="text-xs text-destructive">{formError}</p>}
                <Button
                  type="submit"
                  className="bg-gradient-to-r from-accentPink to-royalBlue text-white hover:opacity-95"
                >
                  <Plus className="h-4 w-4" />
                  {t.instaAddButton}
                </Button>
              </form>
            </CardContent>
          </Card>

          {items.length === 0 ? (
            <Card className="border-dashed bg-white/80 dark:bg-navy-900/75">
              <CardContent className="flex flex-col items-center justify-center gap-2 py-10 text-center">
                <Instagram className="h-9 w-9 text-[#E1306C]" />
                <p className="text-sm font-semibold">{t.instaEmptyTitle}</p>
                <p className="max-w-md text-xs text-muted-foreground">
                  {t.instaEmptyHint}
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {items.map((item) => (
                <Card
                  key={item.id}
                  className="overflow-hidden bg-white shadow-md dark:bg-navy-900"
                >
                  <CardHeader className="flex flex-row items-center justify-between border-b border-border py-3">
                    <div className="min-w-0">
                      <CardTitle className="truncate text-sm">{item.title}</CardTitle>
                      <CardDescription className="text-[11px]">
                        @{INSTAGRAM_HANDLE} • {item.mediaType === "reel" ? "Reel Video" : "Post"}
                      </CardDescription>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleRemove(item.id)}
                      aria-label="Remove post"
                      className="text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </CardHeader>

                  <CardContent className="space-y-3 p-3.5">
                    <div className="overflow-hidden rounded-xl border border-border bg-black/5">
                      <iframe
                        title={item.title}
                        src={item.embedUrl}
                        className="h-[460px] w-full"
                        loading="lazy"
                        allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
                        allowFullScreen
                      />
                    </div>

                    {/* WhatsApp Share Button directly below every Post or Reel */}
                    <div className="flex gap-2">
                      <a
                        href={buildWhatsAppShareUrl(item.permalink, item.title)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#25D366] px-3 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[#1ebe5d]"
                      >
                        <MessageCircle className="h-4 w-4" />
                        {t.shareOnWhatsApp}
                      </a>
                      <Button size="sm" variant="outline" asChild>
                        <a href={item.permalink} target="_blank" rel="noopener noreferrer">
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

