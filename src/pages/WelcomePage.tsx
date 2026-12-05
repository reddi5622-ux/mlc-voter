import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Award,
  Compass,
  ExternalLink,
  Landmark,
  MapPin,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  LEADERSHIP_PORTRAITS,
  PORTAL_BRANDING,
  type LeaderPortrait,
} from "@/config/leadership";
import {
  ALL_HERITAGE_GALLERY,
  DISTRICT_HERITAGE,
  type HeritageLandmark,
} from "@/data/telanganaHeritage";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { LanguageToggle } from "@/components/LanguageToggle";
import { InstagramShowcase } from "@/components/InstagramShowcase";
import { PortalFooter } from "@/components/PortalFooter";
import { useLanguage } from "@/hooks/useLanguage";
import { assetUrl } from "@/lib/utils";

function PortraitCard({
  leader,
  featured = false,
}: {
  leader: LeaderPortrait;
  featured?: boolean;
}) {
  const [imgError, setImgError] = useState(false);

  return (
    <div
      className={
        featured
          ? "group relative flex flex-col items-center rounded-2xl border border-accentPink/55 bg-gradient-to-b from-navy-800/90 via-navy-900/95 to-royalBlue-dark/60 p-5 shadow-2xl shadow-accentPink/20 backdrop-blur-xl transition-transform duration-300 hover:-translate-y-1 md:-mt-4 md:scale-[1.04]"
          : "group relative flex flex-col items-center rounded-2xl border border-white/20 bg-navy-900/65 p-4 shadow-xl backdrop-blur-lg transition-transform duration-300 hover:-translate-y-1"
      }
    >
      <div
        className={
          featured
            ? "pointer-events-none absolute -inset-px rounded-2xl bg-gradient-to-b from-accentPink/35 via-transparent to-royalBlue-sky/25 opacity-80"
            : "pointer-events-none absolute -inset-px rounded-2xl bg-gradient-to-b from-white/15 via-transparent to-accentPink/15 opacity-55"
        }
      />

      <div
        className={
          featured
            ? "relative mb-4 h-52 w-44 overflow-hidden rounded-xl border-2 border-accentPink/70 bg-navy-950 shadow-lg sm:h-60 sm:w-48"
            : "relative mb-3.5 h-44 w-36 overflow-hidden rounded-xl border border-white/25 bg-navy-950 shadow-md sm:h-48 sm:w-40"
        }
      >
        {!imgError ? (
          <img
            src={leader.imagePath}
            alt={leader.name}
            onError={() => setImgError(true)}
            className="h-full w-full object-cover object-top"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-b from-navy-800 to-navy-950 p-3 text-center">
            <div className="mb-2 flex h-16 w-16 items-center justify-center rounded-full border border-accentPink/60 bg-gradient-to-br from-accentPink/30 to-royalBlue/30 font-display text-lg font-extrabold text-white">
              {leader.fallbackInitials}
            </div>
            <p className="text-[11px] font-medium text-white/85">Authorized Portrait Slot</p>
            <p className="mt-0.5 text-[10px] text-white/55">{leader.imagePath}</p>
          </div>
        )}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-navy-950/75 to-transparent" />
      </div>

      <span className="relative rounded-full border border-accentPink/45 bg-accentPink/20 px-3 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-pink-200">
        {leader.roleTitle}
      </span>

      <h3
        className={
          featured
            ? "relative mt-2.5 text-center font-display text-lg font-bold text-white sm:text-xl"
            : "relative mt-2 text-center font-display text-base font-bold text-white sm:text-lg"
        }
      >
        {leader.name}
      </h3>
      <p className="relative mt-0.5 text-center text-xs font-medium text-white/85">
        {leader.honorific}
      </p>
      <p className="relative mt-1.5 text-center text-[10px] text-white/60">
        {leader.imageCredit}
      </p>
    </div>
  );
}

const GALLERY_FILTERS: Array<"All" | HeritageLandmark["category"]> = [
  "All",
  "Temple",
  "Historical Fort",
  "Buddhist Heritage",
  "Lake & Nature",
];

export function WelcomePage() {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [galleryFilter, setGalleryFilter] = useState<"All" | HeritageLandmark["category"]>("All");

  const leftLeader = LEADERSHIP_PORTRAITS.find((l) => l.position === "left")!;
  const centerLeader = LEADERSHIP_PORTRAITS.find((l) => l.position === "center")!;
  const rightLeader = LEADERSHIP_PORTRAITS.find((l) => l.position === "right")!;

  const visibleGallery =
    galleryFilter === "All"
      ? ALL_HERITAGE_GALLERY
      : ALL_HERITAGE_GALLERY.filter((g) => g.category === galleryFilter);

  return (
    <div className="flex min-h-screen flex-col scroll-smooth bg-portalBg text-foreground">
      {/* SECTION 1: LEADERSHIP HERO + PINK & ROYAL BLUE HERITAGE COLLAGE */}
      <div className="relative flex min-h-screen flex-col overflow-hidden bg-navy-950 text-white">
        {/* Authentic Telangana Heritage Photographic Collage Background */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 grid grid-cols-2 opacity-25 md:grid-cols-3"
        >
          <img src={assetUrl("/images/heritage/thousand-pillar.jpg")} alt="" className="h-full w-full object-cover" />
          <img src={assetUrl("/images/heritage/ramappa-temple.jpg")} alt="" className="h-full w-full object-cover" />
          <img src={assetUrl("/images/heritage/bhadrachalam-temple.jpg")} alt="" className="h-full w-full object-cover" />
          <img src={assetUrl("/images/heritage/chaya-someswara.jpg")} alt="" className="h-full w-full object-cover" />
          <img src={assetUrl("/images/heritage/nagarjuna-sagar.jpg")} alt="" className="hidden h-full w-full object-cover md:block" />
          <img src={assetUrl("/images/heritage/warangal-fort.jpg")} alt="" className="hidden h-full w-full object-cover md:block" />
        </div>

        {/* Pink + Royal Blue Gradient Overlay */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-br from-navy-950/90 via-accentPink-deep/45 to-royalBlue/75"
        />

        {/* Subtle Animated Floating Particles */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute left-[10%] top-[18%] h-40 w-40 rounded-full bg-accentPink/25 blur-3xl animate-float" />
          <div className="absolute right-[12%] top-[24%] h-52 w-52 rounded-full bg-royalBlue-sky/25 blur-3xl animate-float" />
          <div className="absolute bottom-[12%] left-[45%] h-44 w-44 rounded-full bg-royalBlue/25 blur-3xl animate-pulse-glow" />
        </div>

        {/* Top Ribbon */}
        <header className="relative z-10 border-b border-white/15 bg-navy-950/55 backdrop-blur-md">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-6 py-3.5">
            <div className="flex items-center gap-3">
              <div className="overflow-hidden rounded-xl bg-white px-2.5 py-1 shadow-md">
                <img
                  src={PORTAL_BRANDING.logoPath}
                  alt="MLC Mitra App Logo"
                  className="h-9 w-auto object-contain sm:h-10"
                />
              </div>
              <div className="hidden sm:block">
                <p className="font-display text-xs font-bold tracking-wider text-white sm:text-sm">
                  TEAM DVR • TELANGANA
                </p>
                <p className="text-[10px] text-white/75">
                  {t.independentPlatform}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
              <LanguageToggle onDark />
              <a
                href="#heritage-showcase"
                className="hidden rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-white/20 md:inline-flex"
              >
                {t.exploreHeritage}
              </a>
              <a
                href="#social-feed"
                className="hidden rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-white/20 md:inline-flex"
              >
                {t.navUpdates}
              </a>
              <span className="hidden items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs text-white/90 lg:inline-flex">
                <MapPin className="h-3.5 w-3.5 text-accentPink-light" />
                {t.coverage}
              </span>
              <Button
                size="sm"
                onClick={() => navigate("/voter-search")}
                className="bg-gradient-to-r from-accentPink to-royalBlue font-semibold text-white shadow-lg hover:opacity-95"
              >
                {t.enterPortal}
              </Button>
            </div>
          </div>
        </header>

        {/* Main Hero Content */}
        <main className="relative z-10 mx-auto flex w-full max-w-7xl flex-1 flex-col items-center justify-center px-4 py-10 sm:px-6 lg:py-12">
          <div className="max-w-4xl text-center animate-fade-up">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-accentPink/50 bg-accentPink/20 px-4 py-1 text-xs font-semibold tracking-wider text-pink-100 backdrop-blur-md">
              <Award className="h-3.5 w-3.5 text-accentPink-light" />
              {t.developedBy}
            </div>

            <h1 className="font-display text-3xl font-extrabold tracking-tight text-white drop-shadow-sm sm:text-5xl lg:text-6xl">
              {t.portalTitle}
            </h1>

            <p className="mt-3 font-display text-xs font-semibold tracking-[0.2em] text-sky-200 sm:text-sm">
              {t.portalSubtitle}
            </p>

            <p className="mt-2 text-xs font-semibold tracking-[0.16em] text-white/90 sm:text-sm">
              {t.guidanceCredit}
            </p>
          </div>

          {/* Three Leadership Portraits */}
          <section
            aria-label="Leadership Attribution"
            className="mt-8 grid w-full max-w-5xl grid-cols-1 items-center gap-6 md:mt-10 md:grid-cols-3 md:gap-5"
          >
            <div className="order-2 md:order-1">
              <PortraitCard leader={leftLeader} />
            </div>
            <div className="order-1 md:order-2">
              <PortraitCard leader={centerLeader} featured />
            </div>
            <div className="order-3 md:order-3">
              <PortraitCard leader={rightLeader} />
            </div>
          </section>

          {/* Coverage & Primary CTA */}
          <div className="mt-9 flex flex-col items-center gap-4 text-center">
            <div className="inline-flex flex-wrap items-center justify-center gap-3 rounded-full border border-white/25 bg-navy-900/65 px-5 py-2 text-xs font-bold tracking-[0.2em] text-white backdrop-blur-md sm:text-sm">
              <span className="h-2 w-2 rounded-full bg-accentPink" />
              {t.coverage}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <Button
                size="lg"
                onClick={() => navigate("/voter-search")}
                className="h-12 rounded-xl bg-gradient-to-r from-accentPink via-accentPink-deep to-royalBlue px-9 font-display text-base font-bold tracking-wider text-white shadow-xl shadow-accentPink/30 transition-transform hover:scale-[1.02]"
              >
                {t.enterPortal}
                <ArrowRight className="ml-1 h-5 w-5" />
              </Button>

              <Button
                size="lg"
                variant="outline"
                asChild
                className="h-12 rounded-xl border-white/30 bg-white/10 px-6 font-display text-sm font-semibold text-white backdrop-blur-md hover:bg-white/20"
              >
                <a href="#heritage-showcase">
                  <Compass className="mr-1.5 h-4 w-4 text-royalBlue-sky" />
                  {t.telanganaHeritage}
                </a>
              </Button>
            </div>

            <div className="mt-2 flex max-w-2xl items-start gap-2 rounded-xl border border-white/15 bg-navy-950/60 px-4 py-2.5 text-left text-[11px] leading-relaxed text-white/80 backdrop-blur-md">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-royalBlue-sky" />
              <p>{t.independenceNotice}</p>
            </div>
          </div>
        </main>
      </div>

      {/* SECTION 2 & 3 & 4: TELANGANA HERITAGE HERO + INTERACTIVE DISTRICT CARDS */}
      <section
        id="heritage-showcase"
        className="relative overflow-hidden pink-blue-soft-bg py-14 sm:py-20"
      >
        <div className="mx-auto max-w-7xl space-y-14 px-4 sm:px-6">
          {/* Heritage Heading Banner */}
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-accentPink-deep via-accentPink to-royalBlue p-8 text-center text-white shadow-xl sm:p-12">
            <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-white/15 blur-2xl" />
            <div className="pointer-events-none absolute -bottom-12 -left-12 h-48 w-48 rounded-full bg-royalBlue-sky/25 blur-2xl" />

            <div className="relative mx-auto max-w-3xl space-y-3">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-white/15 px-4 py-1 text-xs font-semibold uppercase tracking-widest backdrop-blur-md">
                <Sparkles className="h-3.5 w-3.5" />
                {t.heritageTag}
              </span>
              <h2 className="font-display text-2xl font-extrabold tracking-tight sm:text-4xl">
                {t.heritageHeading}
              </h2>
              <p className="text-sm text-white/90 sm:text-base">
                {t.heritageSubtitle}
              </p>
            </div>
          </div>

          {/* 3 Interactive District Heritage Cards */}
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {DISTRICT_HERITAGE.map((district) => (
              <Card
                key={district.slug}
                className="group flex flex-col overflow-hidden border-pink-200/60 bg-white/90 shadow-lg backdrop-blur-md transition-all duration-300 hover:-translate-y-1.5 hover:shadow-2xl dark:border-white/10 dark:bg-navy-900/90"
              >
                <div className="relative h-56 overflow-hidden">
                  <img
                    src={district.coverImage}
                    alt={`${district.name} Heritage`}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-navy-950/90 via-navy-900/35 to-transparent" />
                  <div className="absolute bottom-4 left-4 right-4 text-white">
                    <Badge className="mb-1.5 bg-accentPink/90 text-white">
                      MLC Region
                    </Badge>
                    <h3 className="font-display text-2xl font-extrabold">{district.name}</h3>
                    <p className="text-xs text-sky-200">{district.tagline}</p>
                  </div>
                </div>

                <CardContent className="flex flex-1 flex-col justify-between space-y-4 pt-5">
                  <div className="space-y-3">
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {district.description}
                    </p>

                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-accentPink-deep dark:text-accentPink-light">
                        {t.famousTemples}
                      </p>
                      <ul className="mt-1 space-y-1 text-xs text-foreground/85">
                        {district.famousTemples.map((t) => (
                          <li key={t} className="flex items-start gap-1.5">
                            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accentPink" />
                            <span>{t}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-royalBlue dark:text-royalBlue-sky">
                        {t.historicalAndAttractions}
                      </p>
                      <ul className="mt-1 space-y-1 text-xs text-foreground/85">
                        {[...district.historicalPlaces, ...district.touristAttractions]
                          .slice(0, 3)
                          .map((h) => (
                            <li key={h} className="flex items-start gap-1.5">
                              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-royalBlue" />
                              <span>{h}</span>
                            </li>
                          ))}
                      </ul>
                    </div>
                  </div>

                  <Button
                    onClick={() => navigate(`/heritage/${district.slug}`)}
                    className="w-full bg-gradient-to-r from-accentPink to-royalBlue font-semibold text-white hover:opacity-95"
                  >
                    {t.exploreDistrict} <ArrowRight className="h-4 w-4" />
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* SECTION 5: TEMPLE & HERITAGE IMAGE GALLERY */}
          <div className="space-y-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="font-display text-2xl font-bold sm:text-3xl">
                  {t.galleryHeading}
                </h2>
                <p className="text-sm text-muted-foreground">
                  {t.gallerySubheading}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {GALLERY_FILTERS.map((cat) => (
                  <Button
                    key={cat}
                    size="sm"
                    variant={galleryFilter === cat ? "default" : "outline"}
                    onClick={() => setGalleryFilter(cat)}
                    className={
                      galleryFilter === cat
                        ? "bg-gradient-to-r from-accentPink to-royalBlue text-white"
                        : ""
                    }
                  >
                    {cat}
                  </Button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {visibleGallery.map((item) => (
                <Card
                  key={item.id}
                  className="group overflow-hidden border-pink-200/50 bg-white/95 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl dark:border-white/10 dark:bg-navy-900/90"
                >
                  <div className="relative h-52 overflow-hidden">
                    <img
                      src={item.imagePath!}
                      alt={item.name}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-navy-950/80 via-transparent to-transparent" />
                    <div className="absolute left-3 top-3 flex gap-1.5">
                      <Badge className="bg-accentPink text-white">{item.mlcRegion}</Badge>
                      <Badge className="bg-royalBlue/90 text-white">{item.category}</Badge>
                    </div>
                  </div>
                  <CardHeader className="pb-2">
                    <CardTitle className="flex items-center gap-1.5 text-base">
                      <Landmark className="h-4 w-4 shrink-0 text-accentPink" />
                      {item.name}
                    </CardTitle>
                    <CardDescription className="text-xs font-medium text-royalBlue dark:text-royalBlue-sky">
                      {item.presentDistrict}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {item.shortDescription}
                    </p>
                    <div className="flex items-center justify-between border-t border-border pt-2.5 text-[11px]">
                      <span className="truncate pr-2 text-muted-foreground">{item.imageCredit}</span>
                      <a
                        href={item.officialTourismUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex shrink-0 items-center gap-1 font-semibold text-royalBlue hover:underline dark:text-royalBlue-sky"
                      >
                        Tourism <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

          {/* SECTION 6: INSTAGRAM FEED & REELS (@rakeshreddy_anugula) + WHATSAPP SHARE */}
          <div id="social-feed" className="pt-4">
            <InstagramShowcase compact />
          </div>
        </div>
      </section>

      <PortalFooter dark />
    </div>
  );
}
