export const INSTAGRAM_HANDLE = "rakeshreddy_anugula";
export const INSTAGRAM_PROFILE_URL = "https://www.instagram.com/rakeshreddy_anugula/?hl=en";
export const INSTAGRAM_PROFILE_EMBED_URL = "https://www.instagram.com/rakeshreddy_anugula/embed/";

export interface InstagramMediaItem {
  id: string;
  shortcode: string;
  mediaType: "reel" | "p";
  title: string;
  permalink: string;
  embedUrl: string;
  addedAt: string;
}

const STORAGE_KEY = "team_dvr_instagram_posts_v1";

export function parseInstagramUrl(rawUrl: string): {
  shortcode: string;
  mediaType: "reel" | "p";
  permalink: string;
  embedUrl: string;
} | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  const match = trimmed.match(
    /(?:https?:\/\/)?(?:www\.)?instagram\.com\/(?:[^/]+\/)?(p|reel|reels)\/([A-Za-z0-9_-]+)/i
  );
  if (!match) return null;

  const rawType = match[1].toLowerCase();
  const mediaType: "reel" | "p" = rawType === "p" ? "p" : "reel";
  const shortcode = match[2];
  const permalink = `https://www.instagram.com/${mediaType}/${shortcode}/`;
  const embedUrl = `https://www.instagram.com/${mediaType}/${shortcode}/embed/`;

  return { shortcode, mediaType, permalink, embedUrl };
}

export function buildWhatsAppShareUrl(targetUrl: string, caption?: string): string {
  const message = caption
    ? `${caption}\n\nWatch / View from @${INSTAGRAM_HANDLE}:\n${targetUrl}`
    : `Check out this update from @${INSTAGRAM_HANDLE} on Instagram:\n${targetUrl}`;
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}

export function loadSavedInstagramItems(): InstagramMediaItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as InstagramMediaItem[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveInstagramItems(items: InstagramMediaItem[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // ignore storage quota errors
  }
}

