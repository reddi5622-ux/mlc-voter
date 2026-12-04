import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileText,
  Filter,
  MapPin,
  RotateCcw,
  Search,
  Upload,
} from "lucide-react";
import { portalService } from "@/services/portalService";
import { useAuth } from "@/hooks/useAuth";
import { useLanguage } from "@/hooks/useLanguage";
import { formatDate, formatDateTime } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export function VoterSearchPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, hasRole } = useAuth();
  const { t } = useLanguage();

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

  // Auto-select the matching Part automatically when a Polling Station has 1 part (simplifies UX!)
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

      {/* Simple Step-by-Step Picker */}
      <Card className="glass-panel">
        <CardContent className="space-y-4 pt-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {/* Step 1: District */}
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

            {/* Step 2: Mandal */}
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

            {/* Step 3: Polling Station */}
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

            {/* Step 4: Part / Search */}
            <div className="flex items-end gap-2">
              {parts.length > 1 ? (
                <div className="flex-1 space-y-1.5">
                  <Label className="text-xs font-semibold text-muted-foreground">4. Part</Label>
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

          {/* Direct Official Roll Action Strip */}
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

          {/* Simple Inline Name / Serial Filter */}
          {searchSubmitted && (
            <div className="grid grid-cols-1 gap-3 border-t border-border pt-4 sm:grid-cols-3">
              <div>
                <Label className="mb-1 block text-xs">Search by Voter Name</Label>
                <Input
                  value={nameQuery}
                  onChange={(e) => setNameQuery(e.target.value)}
                  placeholder="Type voter name..."
                />
              </div>
              <div>
                <Label className="mb-1 block text-xs">Search by Serial Number</Label>
                <Input
                  value={serialInput}
                  onChange={(e) => setSerialInput(e.target.value)}
                  placeholder="e.g. 12"
                />
              </div>
              <div>
                <Label className="mb-1 block text-xs">Gender</Label>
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

      {/* Results Table (Crisp White Surface for High Readability) */}
      {searchSubmitted && (
        <Card className="bg-white dark:bg-navy-900 shadow-md">
          <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <FileText className="h-4 w-4 text-accentPink" />
                Voter List ({totalCount})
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
                        Open Official Roll PDF (Part {selectedPartObj?.part_number})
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
                      Search on CEO Telangana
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
    </div>
  );
}
