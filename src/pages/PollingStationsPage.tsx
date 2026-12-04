import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowRight, ChevronLeft, ChevronRight, ExternalLink, FolderTree, Plus, Search } from "lucide-react";
import { portalService } from "@/services/portalService";
import { CEO_TS_MLC_ROLLS_URL } from "@/data/officialMlc2026Catalog";
import { useAuth } from "@/hooks/useAuth";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export function PollingStationsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, hasRole } = useAuth();

  const districtId = searchParams.get("districtId") || "ALL";
  const mandalId = searchParams.get("mandalId") || "ALL";
  const [textFilter, setTextFilter] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 25;

  const [formDist, setFormDist] = useState("");
  const [formMandal, setFormMandal] = useState("");
  const [psNumber, setPsNumber] = useState("");
  const [psName, setPsName] = useState("");
  const [locationAddr, setLocationAddr] = useState("");
  const [formMsg, setFormMsg] = useState<string | null>(null);

  const { data: districts = [] } = useQuery({
    queryKey: ["districts"],
    queryFn: () => portalService.getDistricts(),
  });
  const { data: allMandals = [] } = useQuery({
    queryKey: ["mandals"],
    queryFn: () => portalService.getMandals(),
  });

  const filterMandals =
    districtId === "ALL" ? allMandals : allMandals.filter((m) => m.district_id === districtId);
  const formMandals = allMandals.filter((m) => m.district_id === formDist);

  const { data: stations = [], isLoading } = useQuery({
    queryKey: ["polling-stations", districtId, mandalId],
    queryFn: () =>
      portalService.getPollingStations(
        mandalId === "ALL" ? undefined : mandalId,
        districtId === "ALL" ? undefined : districtId
      ),
  });

  const filteredStations = stations.filter((ps) => {
    if (!textFilter.trim()) return true;
    const q = textFilter.trim().toLowerCase();
    return (
      ps.ps_number.toLowerCase().includes(q) ||
      ps.ps_name.toLowerCase().includes(q) ||
      (ps.location_address ?? "").toLowerCase().includes(q)
    );
  });

  const totalPages = Math.max(1, Math.ceil(filteredStations.length / pageSize));
  const pagedStations = filteredStations.slice((page - 1) * pageSize, page * pageSize);

  const createMutation = useMutation({
    mutationFn: () =>
      portalService.createPollingStation(
        {
          district_id: formDist,
          mandal_id: formMandal,
          ps_number: psNumber.trim(),
          ps_name: psName.trim(),
          location_address: locationAddr.trim(),
          is_verified_official: true,
          source_reference: CEO_TS_MLC_ROLLS_URL,
        },
        user
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["polling-stations"] });
      queryClient.invalidateQueries({ queryKey: ["districts"] });
      setPsNumber("");
      setPsName("");
      setLocationAddr("");
      setFormMsg("Verified polling station saved.");
    },
    onError: (err) => {
      setFormMsg(err instanceof Error ? err.message : "Failed to save polling station.");
    },
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    setFormMsg(null);
    if (!formDist || !formMandal || !psNumber.trim() || !psName.trim()) return;
    createMutation.mutate();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold">Official Polling Stations (2026 MLC)</h1>
          <p className="text-sm text-muted-foreground">
            Step 3 of Electoral Roll Navigation — All 894 official polling stations from CEO Telangana
          </p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input
              value={textFilter}
              onChange={(e) => {
                setTextFilter(e.target.value);
                setPage(1);
              }}
              placeholder="Search PS no, mandal, or building..."
              className="w-full pl-9 sm:w-60"
            />
          </div>

          <Select
            value={districtId}
            onValueChange={(val) => {
              const next = new URLSearchParams();
              if (val !== "ALL") next.set("districtId", val);
              setSearchParams(next);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-full sm:w-44">
              <SelectValue placeholder="All Districts" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Districts</SelectItem>
              {districts.map((d) => (
                <SelectItem key={d.id} value={d.id}>
                  {d.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={mandalId}
            onValueChange={(val) => {
              const next = new URLSearchParams(searchParams);
              if (val === "ALL") next.delete("mandalId");
              else next.set("mandalId", val);
              setSearchParams(next);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-full sm:w-52">
              <SelectValue placeholder="All Mandals" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Mandals ({filterMandals.length})</SelectItem>
              {filterMandals.map((m) => (
                <SelectItem key={m.id} value={m.id}>
                  {m.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {hasRole(["super_admin", "administrator"]) && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Plus className="h-4 w-4 text-accentPink" />
              Register Additional Official Polling Station
            </CardTitle>
            <CardDescription>
              Add polling station numbers and locations sourced strictly from official roll publications.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreate} className="grid grid-cols-1 gap-3 md:grid-cols-6">
              <div>
                <Label className="mb-1 block text-xs">District</Label>
                <Select
                  value={formDist}
                  onValueChange={(v) => {
                    setFormDist(v);
                    setFormMandal("");
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="District" />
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
              <div>
                <Label className="mb-1 block text-xs">Mandal</Label>
                <Select value={formMandal} onValueChange={setFormMandal} disabled={!formDist}>
                  <SelectTrigger>
                    <SelectValue placeholder="Mandal" />
                  </SelectTrigger>
                  <SelectContent>
                    {formMandals.map((m) => (
                      <SelectItem key={m.id} value={m.id}>
                        {m.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="mb-1 block text-xs">PS Number</Label>
                <Input
                  required
                  value={psNumber}
                  onChange={(e) => setPsNumber(e.target.value)}
                  placeholder="e.g. 895"
                />
              </div>
              <div>
                <Label className="mb-1 block text-xs">Polling Station Name</Label>
                <Input
                  required
                  value={psName}
                  onChange={(e) => setPsName(e.target.value)}
                  placeholder="Official Building Name"
                />
              </div>
              <div>
                <Label className="mb-1 block text-xs">Address</Label>
                <Input
                  value={locationAddr}
                  onChange={(e) => setLocationAddr(e.target.value)}
                  placeholder="Locality / Ward"
                />
              </div>
              <div className="flex items-end">
                <Button type="submit" variant="accent" className="w-full" disabled={createMutation.isPending}>
                  Add Station
                </Button>
              </div>
            </form>
            {formMsg && <p className="mt-2 text-xs text-muted-foreground">{formMsg}</p>}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="flex items-center gap-2 text-base">
            <FolderTree className="h-4 w-4 text-accentPink" />
            Polling Stations ({filteredStations.length})
          </CardTitle>
          <span className="text-xs text-muted-foreground">
            Click &quot;Official PDF&quot; to open the part on CEO Telangana (requires portal verification code)
          </span>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p className="text-sm text-muted-foreground">Loading polling stations...</p>
          ) : pagedStations.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No polling stations match the selected filters.
            </p>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>PS No.</TableHead>
                    <TableHead>Polling Station & Location</TableHead>
                    <TableHead>Mandal</TableHead>
                    <TableHead>Region / District</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pagedStations.map((ps) => {
                    const dist = districts.find((d) => d.id === ps.district_id);
                    const mdl = allMandals.find((m) => m.id === ps.mandal_id);
                    return (
                      <TableRow key={ps.id}>
                        <TableCell className="font-mono font-bold">PS {ps.ps_number}</TableCell>
                        <TableCell>
                          <p className="font-medium">{ps.ps_name}</p>
                          {ps.location_address && (
                            <p className="text-xs text-muted-foreground">{ps.location_address}</p>
                          )}
                        </TableCell>
                        <TableCell className="text-xs">{mdl?.name ?? "—"}</TableCell>
                        <TableCell className="text-xs">{dist?.name ?? "—"}</TableCell>
                        <TableCell>
                          <Badge variant="success">Verified Official</Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            {ps.official_pdf_url && (
                              <Button size="sm" variant="outline" asChild>
                                <a href={ps.official_pdf_url} target="_blank" rel="noreferrer">
                                  Official PDF <ExternalLink className="h-3 w-3" />
                                </a>
                              </Button>
                            )}
                            <Button
                              size="sm"
                              variant="default"
                              onClick={() =>
                                navigate(
                                  `/parts?districtId=${ps.district_id}&mandalId=${ps.mandal_id}&psId=${ps.id}`
                                )
                              }
                            >
                              Part <ArrowRight className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>

              <div className="mt-4 flex items-center justify-between border-t border-border pt-4 text-xs text-muted-foreground">
                <span>
                  Page <strong>{page}</strong> of <strong>{totalPages}</strong> ({filteredStations.length} stations)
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
    </div>
  );
}
