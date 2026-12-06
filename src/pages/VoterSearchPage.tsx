import React, { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowUpDown,
  Building2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileText,
  Filter,
  Home,
  MapPin,
  MessageCircle,
  RotateCcw,
  Search,
  Upload,
  UserCheck,
} from "lucide-react";
import { portalService, type VoterDetailMatch } from "@/services/portalService";
import { useAuth } from "@/hooks/useAuth";
import { useLanguage } from "@/hooks/useLanguage";
import { formatDate, formatDateTime } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

function buildVoterSlipWhatsAppUrl(v: VoterDetailMatch): string {
  const lines = [
    "MLC Voter Information Slip (Telangana Graduate MLC):",
    `Name: ${v.voter_name}`,
    `Serial No: ${v.serial_number}`,
    `Age / Gender: ${v.age ?? "—"} / ${v.gender ?? "—"}`,
    `House No: ${v.house_number || "N/A"}`,
    `Polling Station: PS ${v.ps_number}${v.ps_location ? ` — ${v.ps_location}` : ""}`,
    `Part No: ${v.part_number}`,
    `Mandal / District: ${v.mandal_name} / ${v.district_name}`,
  ];
  return `https://wa.me/?text=${encodeURIComponent(lines.join("\n"))}`;
}

export function VoterSearchPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, hasRole } = useAuth();
  const { t } = useLanguage();

  const hasDeepLinkParams = Boolean(
    searchParams.get("districtId") ||
    searchParams.get("mandalId") ||
    searchParams.get("psId") ||
    searchParams.get("partId")
  );

  const [activeTab, setActiveTab] = useState<"direct" | "browse">(
    hasDeepLinkParams ? "browse" : "direct"
  );

  // Direct Name Search state (avoiding manual list browsing!)
  const [directNameInput, setDirectNameInput] = useState("");
  const [directDistrictId, setDirectDistrictId] = useState("ALL");
  const [directQuerySubmitted, setDirectQuerySubmitted] = useState("");
  const [directPage, setDirectPage] = useState(1);
  const directPageSize = 12;

  // Step-by-step Polling Station Browse state
  const [districtId, setDistrictId] = useState(searchParams.get("districtId") || "");
  const [mandalId, setMandalId] = useState(searchParams.get("mandalId") || "");
  const [pollingStationId, setPollingStationId] = useState(searchParams.get("psId") || "");
  const [partId, setPartId] = useState(searchParams.get("partId") || "");

  const [nameQuery, setNameQuery] = useState("");
  const [serialInput, setSerialInput] = useState("");
  const [genderFilter, setGenderFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState<"serial_number" | "voter_name" | "age">("serial_number");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [page, setPage] = useState(1);
  const pageSize = 15;

  const [searchSubmitted, setSearchSubmitted] = useState(
    Boolean(
      searchParams.get("districtId") &&
      searchParams.get("mandalId") &&
      searchParams.get("psId") &&
      searchParams.get("partId")
    )
  );

  // 1. Districts
  const { data: districts = [] } = useQuery({
    queryKey: ["districts"],
    queryFn: () => portalService.getDistricts(),
  });
  const { data: partsSummary = [] } = useQuery({
    queryKey: ["parts"],
    queryFn: () => portalService.getParts(),
  });
  const importedVoterCount = partsSummary.reduce((sum, p) => sum + p.record_count, 0);
  const [copiedName, setCopiedName] = useState(false);

  const handleOpenCeoWithCopy = async () => {
    if (directNameInput.trim()) {
      try {
        await navigator.clipboard?.writeText(directNameInput.trim());
        setCopiedName(true);
        setTimeout(() => setCopiedName(false), 3000);
      } catch {
        // clipboard may be blocked in restricted contexts
      }
    }
    window.open(
      "https://ceotserms2.telangana.gov.in/MLC_search/Search.aspx",
      "_blank",
      "noopener,noreferrer"
    );
  };

  // Direct Name Lookup Query
  const {
    data: directResult,
    isFetching: directSearching,
    error: directError,
  } = useQuery({
    queryKey: ["voter-direct-search", directQuerySubmitted, directDistrictId, directPage],
    queryFn: () =>
      portalService.searchVotersByName({
        nameQuery: directQuerySubmitted,
        districtId: directDistrictId === "ALL" ? undefined : directDistrictId,
        page: directPage,
        pageSize: directPageSize,
        actor: user,
      }),
    enabled: directQuerySubmitted.trim().length >= 2,
  });

  const handleDirectSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (directNameInput.trim().length < 2) return;
    setDirectPage(1);
    setDirectQuerySubmitted(directNameInput.trim());
  };

  // 2. Mandals (depends on District)
  const { data: mandals = [], isFetching: loadingMandals } = useQuery({
    queryKey: ["mandals", districtId],
    queryFn: () => portalService.getMandals(districtId),
    enabled: Boolean(districtId),
  });

  // 3. Polling Stations (depends on Mandal)
  const { data: stations = [], isFetching: loadingStations } = useQuery({
    queryKey: ["polling-stations", mandalId],
    queryFn: () => portalService.getPollingStations(mandalId, districtId),
    enabled: Boolean(districtId && mandalId),
  });

  // 4. Parts (depends on Polling Station)
  const { data: parts = [], isFetching: loadingParts } = useQuery({
    queryKey: ["parts", pollingStationId],
    queryFn: () => portalService.getParts(pollingStationId, districtId),
    enabled: Boolean(districtId && mandalId && pollingStationId),
  });

  useEffect(() => {
    if (pollingStationId && parts.length === 1 && !partId) {
      setPartId(parts[0].id);
    }
  }, [pollingStationId, parts, partId]);

  const handleDistrictChange = (nextDistrictId: string) => {
    setDistrictId(nextDistrictId);
    setMandalId("");
    setPollingStationId("");
    setPartId("");
    setPage(1);
    setSearchSubmitted(false);
  };

  const handleMandalChange = (nextMandalId: string) => {
    setMandalId(nextMandalId);
    setPollingStationId("");
    setPartId("");
    setPage(1);
    setSearchSubmitted(false);
  };

  const handleStationChange = (nextPsId: string) => {
    setPollingStationId(nextPsId);
    setPartId("");
    setPage(1);
    setSearchSubmitted(false);
  };

  const handleResetAll = () => {
    setDistrictId("");
    setMandalId("");
    setPollingStationId("");
    setPartId("");
    setNameQuery("");
    setSerialInput("");
    setGenderFilter("ALL");
    setPage(1);
    setSearchSubmitted(false);
  };

  useEffect(() => {
    setPage(1);
  }, [nameQuery, serialInput, genderFilter, sortBy, sortDir]);

  const parsedSerial =
    serialInput.trim() && /^\d+$/.test(serialInput.trim())
      ? Number.parseInt(serialInput.trim(), 10)
      : null;

  const readyToQuery = Boolean(
    searchSubmitted && districtId && mandalId && pollingStationId && partId
  );

  const {
    data: searchResult,
    isLoading: searching,
    error: searchError,
  } = useQuery({
    queryKey: [
      "voter-search",
      districtId,
      mandalId,
      pollingStationId,
      partId,
      nameQuery,
      parsedSerial,
      genderFilter,
      sortBy,
      sortDir,
      page,
    ],
    queryFn: () =>
      portalService.searchVoters({
        districtId,
        mandalId,
        pollingStationId,
        partId,
        nameQuery,
        serialNumber: parsedSerial,
        gender: genderFilter,
        sortBy,
        sortDir,
        page,
        pageSize,
        actor: user,
      }),
    enabled: readyToQuery,
  });

  const directRecords = directResult?.records ?? [];
  const directTotalCount = directResult?.totalCount ?? 0;
  const directTotalPages = Math.max(1, Math.ceil(directTotalCount / directPageSize));

  const records = searchResult?.records ?? [];
  const totalCount = searchResult?.totalCount ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const selectedPartObj = parts.find((p) => p.id === partId);
  const selectedStationObj = stations.find((s) => s.id === pollingStationId);
  const officialPdfUrl = selectedPartObj?.official_pdf_url || selectedStationObj?.official_pdf_url;

  const toggleSort = (col: "serial_number" | "voter_name" | "age") => {
    if (sortBy === col) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(col);
      setSortDir("asc");
    }
  };

  return (
    <div className="space-y-6">
      {/* Clean Pink + Blue Banner Header */}
      <div className="flex flex-col gap-3 rounded-2xl bg-gradient-to-r from-accentPink-deep via-accentPink to-royalBlue p-6 text-white shadow-md sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold sm:text-3xl">
            {t.voterSearchHeading}
          </h1>
          <p className="mt-1 text-sm text-white/90">
            {t.voterSearchSubheading}
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          className="border-white/30 bg-white/15 text-white hover:bg-white/25"
          asChild
        >
          <a
            href="https://ceotserms2.telangana.gov.in/MLC_search/Search.aspx"
            target="_blank"
            rel="noreferrer"
          >
            {t.ceoNameSearch} <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </Button>
      </div>

      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as "direct" | "browse")}>
        <TabsList className="grid w-full max-w-lg grid-cols-2">
          <TabsTrigger value="direct" className="gap-1.5">
            <UserCheck className="h-4 w-4 text-accentPink" />
            {t.quickNameTab}
          </TabsTrigger>
          <TabsTrigger value="browse" className="gap-1.5">
            <MapPin className="h-4 w-4 text-royalBlue" />
            {t.browseRollTab}
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: DIRECT VOTER NAME SEARCH -> FULL VOTER DETAILS SLIPS */}
        <TabsContent value="direct" className="space-y-6">
          {importedVoterCount === 0 && (
            <div className="flex flex-col gap-3 rounded-xl border border-amber-400/50 bg-amber-50/90 px-4 py-3 text-xs text-amber-950 dark:border-amber-500/30 dark:bg-amber-950/30 dark:text-amber-200 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-semibold">
                  0 voter records imported into this portal yet (894 official 2026 polling stations &amp; PDF links are ready).
                </p>
                <p className="mt-0.5 opacity-85">
                  To enable instant name lookup inside this portal, an Admin must upload official CEO Telangana roll PDFs/CSVs via Official Data Import—or click &ldquo;Search on CEO Telangana&rdquo; below.
                </p>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => navigate(hasRole(["super_admin", "administrator"]) ? "/data-import" : "/login")}
                className="shrink-0 border-amber-500/40 bg-white/80 text-amber-950 hover:bg-white dark:bg-navy-900 dark:text-amber-100"
              >
                <Upload className="h-3.5 w-3.5 text-accentPink" />
                {hasRole(["super_admin", "administrator"]) ? "Import Official Rolls" : "Admin Import Login"}
              </Button>
            </div>
          )}

          <Card className="glass-panel">
            <CardContent className="pt-5">
              <form onSubmit={handleDirectSubmit} className="grid grid-cols-1 gap-3 md:grid-cols-12">
                <div className="md:col-span-6">
                  <Label htmlFor="direct-voter-name" className="mb-1.5 block text-xs font-semibold">
                    {t.searchByName}
                  </Label>
                  <div className="relative">
                    <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="direct-voter-name"
                      value={directNameInput}
                      onChange={(e) => setDirectNameInput(e.target.value)}
                      placeholder={t.quickNamePlaceholder}
                      minLength={2}
                      required
                      className="pl-9"
                    />
                  </div>
                </div>

                <div className="md:col-span-3">
                  <Label className="mb-1.5 block text-xs font-semibold">
                    {t.stepDistrict}
                  </Label>
                  <Select value={directDistrictId} onValueChange={setDirectDistrictId}>
                    <SelectTrigger aria-label="Filter District">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">{t.allDistrictsOption}</SelectItem>
                      {districts.map((d) => (
                        <SelectItem key={d.id} value={d.id}>
                          {d.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex items-end md:col-span-3">
                  <Button
                    type="submit"
                    disabled={directNameInput.trim().length < 2 || directSearching}
                    className="w-full bg-gradient-to-r from-accentPink to-royalBlue font-semibold text-white hover:opacity-95"
                  >
                    <Search className="h-4 w-4" />
                    {directSearching ? "Searching..." : t.findMyDetails}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          {directError && (
            <div className="rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-xs text-destructive">
              {directError instanceof Error ? directError.message : "Could not search voters."}
            </div>
          )}

          {directQuerySubmitted && !directSearching && directRecords.length === 0 && (
            <Card className="bg-white/95 dark:bg-navy-900/90">
              <CardContent className="space-y-4 py-8 text-center">
                <p className="text-base font-semibold">{t.noDirectMatchesTitle}</p>
                <p className="mx-auto max-w-xl text-xs text-muted-foreground">
                  {t.noDirectMatchesHint}
                </p>
                <div className="flex flex-wrap justify-center gap-3">
                  <Button
                    type="button"
                    onClick={handleOpenCeoWithCopy}
                    className="bg-gradient-to-r from-accentPink to-royalBlue text-white"
                  >
                    {copiedName ? "Name Copied! Opening CEO Search..." : `${t.ceoNameSearch} (Copy Name & Open)`}
                    <ExternalLink className="h-4 w-4" />
                  </Button>
                  <Button variant="outline" onClick={() => setActiveTab("browse")}>
                    {t.browseRollTab}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() =>
                      navigate(hasRole(["super_admin", "administrator"]) ? "/data-import" : "/login")
                    }
                  >
                    <Upload className="h-4 w-4 text-accentPink" />
                    {hasRole(["super_admin", "administrator"]) ? t.importPdf : "Admin Import Login"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {directRecords.length > 0 && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold">
                  Found <strong>{directTotalCount}</strong> matching voter record(s) for &ldquo;{directQuerySubmitted}&rdquo;
                </p>
                <Badge variant="success">{t.voterSlipTitle}</Badge>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {directRecords.map((v) => (
                  <Card
                    key={v.id}
                    className="overflow-hidden border-t-4 border-t-accentPink bg-white shadow-md dark:bg-navy-900"
                  >
                    <CardHeader className="pb-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <CardTitle className="text-lg">{v.voter_name}</CardTitle>
                          <CardDescription className="text-xs">
                            {v.district_name} • {v.mandal_name}
                          </CardDescription>
                        </div>
                        <Badge className="bg-royalBlue text-white font-mono">
                          S.No #{v.serial_number}
                        </Badge>
                      </div>
                    </CardHeader>

                    <CardContent className="space-y-3 text-xs">
                      <div className="grid grid-cols-2 gap-2 rounded-xl bg-muted/50 p-3">
                        <div>
                          <p className="text-[11px] text-muted-foreground">Age / Gender</p>
                          <p className="font-semibold">
                            {v.age ?? "—"} yrs • {v.gender ?? "—"}
                          </p>
                        </div>
                        <div>
                          <p className="text-[11px] text-muted-foreground">House Number</p>
                          <p className="flex items-center gap-1 font-mono font-semibold">
                            <Home className="h-3 w-3 text-accentPink" />
                            {v.house_number || "N/A"}
                          </p>
                        </div>
                        <div>
                          <p className="text-[11px] text-muted-foreground">Polling Station</p>
                          <p className="flex items-center gap-1 font-semibold">
                            <Building2 className="h-3 w-3 text-royalBlue" />
                            PS {v.ps_number} (Part {v.part_number})
                          </p>
                        </div>
                        <div>
                          <p className="text-[11px] text-muted-foreground">Published</p>
                          <p className="font-semibold">{formatDate(v.publication_date)}</p>
                        </div>
                      </div>

                      {v.ps_location && (
                        <p className="text-xs text-muted-foreground">
                          <strong>Booth Location:</strong> {v.ps_location}
                        </p>
                      )}

                      <p className="text-[11px] text-muted-foreground">
                        Source Ref: <span className="font-mono">{v.source_document_ref}</span>
                      </p>

                      <div className="flex flex-wrap gap-2 pt-1">
                        <a
                          href={buildVoterSlipWhatsAppUrl(v)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#25D366] px-3 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#1ebe5d]"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          {t.shareSlipWhatsApp}
                        </a>
                        {v.official_pdf_url && (
                          <Button size="sm" variant="outline" asChild>
                            <a href={v.official_pdf_url} target="_blank" rel="noreferrer">
                              {t.openOfficialPdf} <ExternalLink className="h-3 w-3" />
                            </a>
                          </Button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {directTotalPages > 1 && (
                <div className="flex items-center justify-between pt-2 text-xs text-muted-foreground">
                  <span>
                    Page <strong>{directPage}</strong> of <strong>{directTotalPages}</strong>
                  </span>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={directPage <= 1}
                      onClick={() => setDirectPage((p) => Math.max(1, p - 1))}
                    >
                      <ChevronLeft className="h-4 w-4" /> Prev
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={directPage >= directTotalPages}
                      onClick={() => setDirectPage((p) => Math.min(directTotalPages, p + 1))}
                    >
                      Next <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </TabsContent>

        {/* TAB 2: STEP-BY-STEP POLLING STATION ROLL BROWSER */}
        <TabsContent value="browse" className="space-y-6">
          {/* Quick 3-District Selector Pills */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {districts.map((d) => {
              const active = districtId === d.id;
              return (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => handleDistrictChange(d.id)}
                  className={
                    active
                      ? "flex items-center justify-between rounded-xl border-2 border-accentPink bg-navy-900 px-4 py-3.5 text-left text-white shadow-md transition-all"
                      : "flex items-center justify-between rounded-xl border border-border bg-card px-4 py-3.5 text-left transition-all hover:border-accentPink/50 hover:bg-muted/40"
                  }
                >
                  <div>
                    <p className="font-display text-base font-bold">{d.name}</p>
                    <p className={active ? "text-xs text-white/75" : "text-xs text-muted-foreground"}>
                      {d.total_mandals} Mandals • {d.total_polling_stations} Stations
                    </p>
                  </div>
                  <MapPin className={active ? "h-5 w-5 text-accentPink" : "h-5 w-5 text-muted-foreground"} />
                </button>
              );
            })}
          </div>

          {/* Step-by-Step Picker */}
          <Card className="glass-panel">
            <CardContent className="space-y-4 pt-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-muted-foreground">
                    {t.stepDistrict}
                  </Label>
                  <Select value={districtId} onValueChange={handleDistrictChange}>
                    <SelectTrigger aria-label="Select District">
                      <SelectValue placeholder={t.chooseDistrict} />
                    </SelectTrigger>
                    <SelectContent>
                      {districts.map((d) => (
                        <SelectItem key={d.id} value={d.id}>
                          {d.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-muted-foreground">
                    {t.stepMandal}
                  </Label>
                  <Select
                    value={mandalId}
                    onValueChange={handleMandalChange}
                    disabled={!districtId || loadingMandals}
                  >
                    <SelectTrigger aria-label="Select Mandal">
                      <SelectValue
                        placeholder={
                          !districtId
                            ? t.chooseDistrict
                            : loadingMandals
                              ? "Loading..."
                              : t.chooseMandal
                        }
                      />
                    </SelectTrigger>
                    <SelectContent>
                      {mandals.map((m) => (
                        <SelectItem key={m.id} value={m.id}>
                          {m.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-muted-foreground">
                    {t.stepStation}
                  </Label>
                  <Select
                    value={pollingStationId}
                    onValueChange={handleStationChange}
                    disabled={!mandalId || loadingStations}
                  >
                    <SelectTrigger aria-label="Select Polling Station">
                      <SelectValue
                        placeholder={
                          !mandalId
                            ? t.chooseMandal
                            : loadingStations
                              ? "Loading..."
                              : t.chooseStation
                        }
                      />
                    </SelectTrigger>
                    <SelectContent>
                      {stations.map((ps) => (
                        <SelectItem key={ps.id} value={ps.id}>
                          PS {ps.ps_number} — {ps.location_address || ps.ps_name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex items-end gap-2">
                  {parts.length > 1 ? (
                    <div className="flex-1 space-y-1.5">
                      <Label className="text-xs font-semibold text-muted-foreground">{t.stepPart}</Label>
                      <Select
                        value={partId}
                        onValueChange={(v) => {
                          setPartId(v);
                          setSearchSubmitted(false);
                        }}
                        disabled={loadingParts}
                      >
                        <SelectTrigger aria-label="Select Part Number">
                          <SelectValue placeholder="Choose Part" />
                        </SelectTrigger>
                        <SelectContent>
                          {parts.map((p) => (
                            <SelectItem key={p.id} value={p.id}>
                              Part {p.part_number}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  ) : null}

                  <Button
                    type="button"
                    variant="accent"
                    className="flex-1"
                    disabled={!districtId || !mandalId || !pollingStationId || !partId}
                    onClick={() => {
                      setPage(1);
                      setSearchSubmitted(true);
                    }}
                  >
                    <Search className="h-4 w-4" />
                    {t.findVoters}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={handleResetAll}
                    title="Reset filters"
                  >
                    <RotateCcw className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              {selectedStationObj && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-muted/40 px-4 py-3">
                  <div className="text-xs">
                    <p className="font-semibold text-foreground">
                      PS {selectedStationObj.ps_number} — {selectedStationObj.ps_name}
                    </p>
                    <p className="text-muted-foreground">{selectedStationObj.location_address}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {officialPdfUrl && (
                      <Button size="sm" variant="default" asChild>
                        <a href={officialPdfUrl} target="_blank" rel="noreferrer">
                          {t.openOfficialPdf} <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </Button>
                    )}
                    {hasRole(["super_admin", "administrator"]) && (
                      <Button size="sm" variant="outline" onClick={() => navigate("/data-import")}>
                        <Upload className="h-3.5 w-3.5 text-accentPink" />
                        {t.importPdf}
                      </Button>
                    )}
                  </div>
                </div>
              )}

              {searchSubmitted && (
                <div className="grid grid-cols-1 gap-3 border-t border-border pt-4 sm:grid-cols-3">
                  <div>
                    <Label className="mb-1 block text-xs">{t.searchByName}</Label>
                    <Input
                      value={nameQuery}
                      onChange={(e) => setNameQuery(e.target.value)}
                      placeholder="Type voter name..."
                    />
                  </div>
                  <div>
                    <Label className="mb-1 block text-xs">{t.searchBySerial}</Label>
                    <Input
                      value={serialInput}
                      onChange={(e) => setSerialInput(e.target.value)}
                      placeholder="e.g. 12"
                    />
                  </div>
                  <div>
                    <Label className="mb-1 block text-xs">{t.genderLabel}</Label>
                    <Select value={genderFilter} onValueChange={setGenderFilter}>
                      <SelectTrigger>
                        <Filter className="mr-2 h-3.5 w-3.5 text-muted-foreground" />
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ALL">All</SelectItem>
                        <SelectItem value="Male">Male</SelectItem>
                        <SelectItem value="Female">Female</SelectItem>
                        <SelectItem value="Other">Other</SelectItem>
                        <SelectItem value="Third Gender">Third Gender</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {searchSubmitted && (
            <Card className="bg-white dark:bg-navy-900 shadow-md">
              <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <FileText className="h-4 w-4 text-accentPink" />
                    {t.voterList} ({totalCount})
                  </CardTitle>
                  {selectedPartObj && (
                    <CardDescription className="mt-1">
                      Source: <strong>{selectedPartObj.source_document_ref || "—"}</strong> •
                      Published: <strong>{formatDate(selectedPartObj.publication_date)}</strong> •
                      Updated: <strong>{formatDateTime(selectedPartObj.last_updated_at)}</strong>
                    </CardDescription>
                  )}
                </div>
                <Badge variant="success">Official Roll</Badge>
              </CardHeader>

              <CardContent>
                {searchError && (
                  <div className="mb-4 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive">
                    {searchError instanceof Error ? searchError.message : "Failed to fetch voter records."}
                  </div>
                )}

                {searching ? (
                  <p className="py-8 text-center text-sm text-muted-foreground">Searching...</p>
                ) : records.length === 0 ? (
                  <div className="space-y-4 rounded-xl border border-dashed border-border p-8 text-center">
                    <p className="text-sm font-medium">
                      No voter records imported for Part {selectedPartObj?.part_number} yet.
                    </p>
                    <p className="mx-auto max-w-lg text-xs text-muted-foreground">
                      Open the official CEO Telangana PDF for this polling station to view it directly (after entering the portal&apos;s verification code), or import the downloaded PDF into this portal.
                    </p>
                    <div className="flex flex-wrap justify-center gap-3">
                      {officialPdfUrl && (
                        <Button variant="accent" asChild>
                          <a href={officialPdfUrl} target="_blank" rel="noreferrer">
                            {t.openOfficialPdf} (Part {selectedPartObj?.part_number})
                            <ExternalLink className="h-4 w-4" />
                          </a>
                        </Button>
                      )}
                      <Button variant="outline" asChild>
                        <a
                          href="https://ceotserms2.telangana.gov.in/MLC_search/Search.aspx"
                          target="_blank"
                          rel="noreferrer"
                        >
                          {t.ceoNameSearch}
                          <ExternalLink className="h-4 w-4" />
                        </a>
                      </Button>
                    </div>
                  </div>
                ) : (
                  <>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>
                            <button
                              type="button"
                              onClick={() => toggleSort("serial_number")}
                              className="inline-flex items-center gap-1 hover:text-foreground"
                            >
                              S.No <ArrowUpDown className="h-3 w-3" />
                            </button>
                          </TableHead>
                          <TableHead>
                            <button
                              type="button"
                              onClick={() => toggleSort("voter_name")}
                              className="inline-flex items-center gap-1 hover:text-foreground"
                            >
                              Voter Name <ArrowUpDown className="h-3 w-3" />
                            </button>
                          </TableHead>
                          <TableHead>
                            <button
                              type="button"
                              onClick={() => toggleSort("age")}
                              className="inline-flex items-center gap-1 hover:text-foreground"
                            >
                              Age <ArrowUpDown className="h-3 w-3" />
                            </button>
                          </TableHead>
                          <TableHead>Gender</TableHead>
                          <TableHead>House No.</TableHead>
                          <TableHead>Part / PS</TableHead>
                          <TableHead>District / Mandal</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {records.map((r) => (
                          <TableRow key={r.id}>
                            <TableCell className="font-mono font-bold">{r.serial_number}</TableCell>
                            <TableCell className="font-medium">{r.voter_name}</TableCell>
                            <TableCell>{r.age ?? "—"}</TableCell>
                            <TableCell>{r.gender ?? "—"}</TableCell>
                            <TableCell className="font-mono text-xs">{r.house_number || "N/A"}</TableCell>
                            <TableCell className="text-xs">
                              Part {r.part_number} / PS {r.ps_number}
                            </TableCell>
                            <TableCell className="text-xs">
                              {r.district_name} / {r.mandal_name}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4 text-xs text-muted-foreground">
                      <span>
                        Page <strong>{page}</strong> of <strong>{totalPages}</strong> ({totalCount} voters)
                      </span>
                      <div className="flex items-center gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={page <= 1}
                          onClick={() => setPage((p) => Math.max(1, p - 1))}
                        >
                          <ChevronLeft className="h-4 w-4" /> Prev
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={page >= totalPages}
                          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                        >
                          Next <ChevronRight className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
