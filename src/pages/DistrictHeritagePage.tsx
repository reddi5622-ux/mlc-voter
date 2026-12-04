import { useMemo } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Building2,
  Compass,
  ExternalLink,
  Landmark,
  MapPin,
  Search,
  Sparkles,
  Trees,
} from "lucide-react";
import { DISTRICT_HERITAGE, TELANGANA_TOURISM_PORTAL } from "@/data/telanganaHeritage";
import { PORTAL_BRANDING } from "@/config/leadership";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PortalFooter } from "@/components/PortalFooter";
import { LanguageToggle } from "@/components/LanguageToggle";
import { useLanguage } from "@/hooks/useLanguage";

export function DistrictHeritagePage() {
  const { districtSlug } = useParams<{ districtSlug: string }>();
  const navigate = useNavigate();
  const { t } = useLanguage();

  const district = useMemo(
    () =>
      DISTRICT_HERITAGE.find((d) => d.slug === districtSlug?.toLowerCase()) ??
      DISTRICT_HERITAGE[0],
    [districtSlug]
  );

  const otherDistricts = DISTRICT_HERITAGE.filter((d) => d.slug !== district.slug);

  return (
    <div className="flex min-h-screen flex-col pink-blue-soft-bg text-foreground">
      {/* Top Pink-to-Blue Heritage Header */}
      <header className="sticky top-0 z-30 border-b border-white/20 bg-gradient-to-r from-navy-950 via-navy-900 to-royalBlue-dark text-white backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate("/")}
              className="text-white/90 hover:bg-white/10 hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" />
              {t.portalHome}
            </Button>
            <div className="hidden h-5 w-px bg-white/20 sm:block" />
            <div className="hidden items-center gap-2 sm:flex">
              <div className="rounded-lg bg-white px-2 py-0.5">
                <img
                  src={PORTAL_BRANDING.logoPath}
                  alt="MLC Mitra"
                  className="h-6 w-auto object-contain"
                />
              </div>
              <span className="font-display text-xs font-bold tracking-wider">
                {district.name.toUpperCase()} HERITAGE
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <LanguageToggle onDark />
            {otherDistricts.map((od) => (
              <Button
                key={od.slug}
                variant="ghost"
                size="sm"
                onClick={() => navigate(`/heritage/${od.slug}`)}
                className="text-xs text-white/85 hover:bg-white/15 hover:text-white"
              >
                {od.name}
              </Button>
            ))}
            <Button
              size="sm"
              className="bg-accentPink text-white hover:bg-accentPink-deep"
              onClick={() => navigate(`/voter-search?districtId=${district.districtId}`)}
            >
              <Search className="h-3.5 w-3.5" />
              Search {district.name} Rolls
            </Button>
          </div>
        </div>
      </header>

      {/* District Hero Banner */}
      <section className="relative overflow-hidden bg-navy-950 text-white">
        <img
          src={district.coverImage}
          alt={district.name}
          className="absolute inset-0 h-full w-full object-cover opacity-45"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-navy-950/90 via-accentPink-deep/45 to-royalBlue/70" />

        <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:py-20">
          <div className="max-w-3xl space-y-4">
            <Badge className="border-white/25 bg-white/15 text-white backdrop-blur-md">
              <Sparkles className="h-3.5 w-3.5 text-accentPink-light" />
              Telangana Graduate MLC Heritage Region
            </Badge>
            <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-5xl">
              {district.name} — {district.tagline}
            </h1>
            <p className="text-sm leading-relaxed text-white/90 sm:text-base">
              {district.description}
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Button
                className="bg-accentPink text-white hover:bg-accentPink-deep"
                onClick={() => navigate(`/voter-search?districtId=${district.districtId}`)}
              >
                <Search className="h-4 w-4" />
                Lookup {district.name} Voter Rolls
              </Button>
              <Button
                variant="outline"
                className="border-white/30 bg-white/10 text-white hover:bg-white/20"
                asChild
              >
                <a href={district.officialTourismUrl} target="_blank" rel="noreferrer">
                  Official District Tourism <ExternalLink className="h-4 w-4" />
                </a>
              </Button>
              <Button
                variant="outline"
                className="border-white/30 bg-white/10 text-white hover:bg-white/20"
                asChild
              >
                <a href={TELANGANA_TOURISM_PORTAL} target="_blank" rel="noreferrer">
                  Telangana Tourism <ExternalLink className="h-4 w-4" />
                </a>
              </Button>
            </div>
          </div>
        </div>
      </section>

      <main className="mx-auto w-full max-w-7xl flex-1 space-y-10 px-4 py-10 sm:px-6">
        {/* 3 Overview Category Cards: Famous Temples, Historical Places, Tourist Attractions */}
        <section className="grid grid-cols-1 gap-5 md:grid-cols-3">
          <Card className="glass-panel border-t-4 border-t-accentPink">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Landmark className="h-5 w-5 text-accentPink" />
                1. Famous Temples
              </CardTitle>
              <CardDescription>Sacred architectural shrines of the {district.name} region</CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2 text-sm">
                {district.famousTemples.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-accentPink" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <Card className="glass-panel border-t-4 border-t-royalBlue">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Building2 className="h-5 w-5 text-royalBlue" />
                2. Historical Places
              </CardTitle>
              <CardDescription>Forts, dynasties, and archaeological heritage</CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2 text-sm">
                {district.historicalPlaces.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-royalBlue" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <Card className="glass-panel border-t-4 border-t-royalBlue-sky">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Trees className="h-5 w-5 text-royalBlue-sky" />
                3. Tourist Attractions
              </CardTitle>
              <CardDescription>Reservoirs, lakes, sanctuaries, and cultural sites</CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2 text-sm">
                {district.touristAttractions.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-royalBlue-sky" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </section>

        {/* Detailed Landmarks & Gallery */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl font-bold">
                {district.name} Heritage Landmarks &amp; Image Gallery
              </h2>
              <p className="text-sm text-muted-foreground">
                Verified locations with accurate present-day Telangana administrative districts and official tourism links.
              </p>
            </div>
            <Badge variant="outline" className="border-royalBlue/30 text-royalBlue">
              <Compass className="h-3.5 w-3.5" />
              {district.landmarks.length} Featured Sites
            </Badge>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {district.landmarks.map((place) => (
              <Card
                key={place.id}
                className="group flex flex-col overflow-hidden bg-white/95 dark:bg-navy-900/90 shadow-md transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
              >
                <div className="relative h-52 overflow-hidden bg-gradient-to-br from-accentPink/20 to-royalBlue/25">
                  {place.imagePath ? (
                    <img
                      src={place.imagePath}
                      alt={place.name}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center p-6 text-center">
                      <Landmark className="mb-2 h-10 w-10 text-royalBlue" />
                      <p className="font-display text-sm font-bold">{place.name}</p>
                      <p className="mt-1 text-xs text-muted-foreground">{place.presentDistrict}</p>
                    </div>
                  )}
                  <div className="absolute left-3 top-3">
                    <Badge className="bg-navy-950/80 text-white backdrop-blur-md">
                      {place.category}
                    </Badge>
                  </div>
                </div>

                <CardHeader className="pb-2">
                  <CardTitle className="text-lg">{place.name}</CardTitle>
                  <CardDescription className="flex items-center gap-1 text-xs font-medium text-royalBlue dark:text-royalBlue-sky">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-accentPink" />
                    {place.presentDistrict}
                  </CardDescription>
                </CardHeader>

                <CardContent className="flex flex-1 flex-col justify-between space-y-4">
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {place.shortDescription}
                  </p>
                  <div className="flex items-center justify-between border-t border-border pt-3 text-[11px]">
                    <span className="truncate pr-2 text-muted-foreground">{place.imageCredit}</span>
                    <a
                      href={place.officialTourismUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex shrink-0 items-center gap-1 font-semibold text-accentPink hover:underline"
                    >
                      Official Info <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      </main>

      <PortalFooter />
    </div>
  );
}

