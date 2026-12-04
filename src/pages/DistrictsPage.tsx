import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Compass, MapPin } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { portalService } from "@/services/portalService";
import { DISTRICT_HERITAGE } from "@/data/telanganaHeritage";
import { formatDateTime } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function DistrictsPage() {
  const navigate = useNavigate();
  const { data: districts = [], isLoading } = useQuery({
    queryKey: ["districts"],
    queryFn: () => portalService.getDistricts(),
  });
  const { data: mandals = [] } = useQuery({
    queryKey: ["mandals"],
    queryFn: () => portalService.getMandals(),
  });
  const { data: stations = [] } = useQuery({
    queryKey: ["polling-stations"],
    queryFn: () => portalService.getPollingStations(),
  });
  const { data: parts = [] } = useQuery({
    queryKey: ["parts"],
    queryFn: () => portalService.getParts(),
  });

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-gradient-to-r from-accentPink-deep via-accentPink to-royalBlue p-6 text-white shadow-lg">
        <h1 className="font-display text-2xl font-bold sm:text-3xl">
          Telangana Graduate MLC Districts
        </h1>
        <p className="mt-1 text-sm text-white/90">
          Select Warangal, Khammam, or Nalgonda to explore electoral rolls, polling stations, or regional heritage.
        </p>
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Loading districts...</p>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {districts.map((d) => {
            const mCount = mandals.filter((m) => m.district_id === d.id).length;
            const psCount = stations.filter((ps) => ps.district_id === d.id).length;
            const pCount = parts.filter((p) => p.district_id === d.id).length;
            const heritage = DISTRICT_HERITAGE.find((h) => h.districtId === d.id);

            return (
              <Card
                key={d.id}
                className="group flex flex-col justify-between overflow-hidden bg-white/95 shadow-md transition-all hover:-translate-y-1 hover:shadow-xl dark:bg-navy-900/90"
              >
                {heritage && (
                  <div className="relative h-44 overflow-hidden">
                    <img
                      src={heritage.coverImage}
                      alt={d.name}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-navy-950/85 via-navy-900/25 to-transparent" />
                    <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-white">
                      <span className="flex items-center gap-1.5 font-display text-lg font-bold">
                        <MapPin className="h-4 w-4 text-accentPink-light" />
                        {d.name}
                      </span>
                      <Badge className="bg-emerald-500/90 text-white">
                        {d.official_data_available ? "Official Catalog" : d.import_status}
                      </Badge>
                    </div>
                  </div>
                )}

                <CardHeader className="pb-2">
                  <CardTitle className="text-lg">{d.name} District</CardTitle>
                  <CardDescription className="text-xs">
                    {heritage?.description || d.constituency_name}
                  </CardDescription>
                </CardHeader>

                <CardContent className="space-y-4">
                  <div className="grid grid-cols-3 gap-2 rounded-xl bg-gradient-to-r from-pink-50 to-sky-50 p-3 text-center dark:from-navy-800 dark:to-navy-800/80">
                    <div>
                      <p className="text-lg font-bold text-accentPink-deep dark:text-accentPink-light">
                        {mCount}
                      </p>
                      <p className="text-[11px] text-muted-foreground">Mandals</p>
                    </div>
                    <div>
                      <p className="text-lg font-bold text-royalBlue dark:text-royalBlue-sky">
                        {psCount}
                      </p>
                      <p className="text-[11px] text-muted-foreground">Stations</p>
                    </div>
                    <div>
                      <p className="text-lg font-bold">{pCount}</p>
                      <p className="text-[11px] text-muted-foreground">Parts</p>
                    </div>
                  </div>

                  {heritage && (
                    <div className="text-xs text-muted-foreground">
                      <p className="font-semibold text-foreground">Key Landmarks:</p>
                      <p className="mt-0.5 line-clamp-2">
                        {heritage.landmarks.map((l) => l.name).join(" • ")}
                      </p>
                    </div>
                  )}

                  <p className="text-[11px] text-muted-foreground">
                    Last Sync: {formatDateTime(d.last_synced_at)}
                  </p>

                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      size="sm"
                      className="bg-gradient-to-r from-accentPink to-royalBlue text-white hover:opacity-95"
                      onClick={() => navigate(`/voter-search?districtId=${d.id}`)}
                    >
                      Search Voters <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                    {heritage && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => navigate(`/heritage/${heritage.slug}`)}
                      >
                        <Compass className="h-3.5 w-3.5 text-accentPink" />
                        Explore District
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
