import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ChevronLeft, ChevronRight, ExternalLink, FileSpreadsheet, Search } from "lucide-react";
import { portalService } from "@/services/portalService";
import { formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export function PartsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const districtId = searchParams.get("districtId") || "ALL";
  const mandalId = searchParams.get("mandalId") || "ALL";
  const psId = searchParams.get("psId") || "ALL";
  const [page, setPage] = useState(1);
  const pageSize = 25;

  const { data: districts = [] } = useQuery({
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
  const { data: allParts = [], isLoading } = useQuery({
    queryKey: ["parts"],
    queryFn: () => portalService.getParts(),
  });

  const filteredMandals =
    districtId === "ALL" ? mandals : mandals.filter((m) => m.district_id === districtId);
  const filteredStations = stations.filter((s) => {
    if (districtId !== "ALL" && s.district_id !== districtId) return false;
    if (mandalId !== "ALL" && s.mandal_id !== mandalId) return false;
    return true;
  });

  const parts = allParts.filter((p) => {
    if (districtId !== "ALL" && p.district_id !== districtId) return false;
    if (mandalId !== "ALL" && p.mandal_id !== mandalId) return false;
    if (psId !== "ALL" && p.polling_station_id !== psId) return false;
    return true;
  });

  const totalPages = Math.max(1, Math.ceil(parts.length / pageSize));
  const pagedParts = parts.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold">Electoral Part Selection</h1>
          <p className="text-sm text-muted-foreground">
            Step 4 of Electoral Roll Navigation — Official 2026 Graduate MLC Parts (1–894)
          </p>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <Select
            value={districtId}
            onValueChange={(val) => {
              const next = new URLSearchParams();
              if (val !== "ALL") next.set("districtId", val);
              setSearchParams(next);
              setPage(1);
            }}
          >
            <SelectTrigger>
              <SelectValue placeholder="District" />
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
              next.delete("psId");
              setSearchParams(next);
              setPage(1);
            }}
          >
            <SelectTrigger>
              <SelectValue placeholder="Mandal" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Mandals</SelectItem>
              {filteredMandals.map((m) => (
                <SelectItem key={m.id} value={m.id}>
                  {m.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={psId}
            onValueChange={(val) => {
              const next = new URLSearchParams(searchParams);
              if (val === "ALL") next.delete("psId");
              else next.set("psId", val);
              setSearchParams(next);
              setPage(1);
            }}
          >
            <SelectTrigger>
              <SelectValue placeholder="Polling Station" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Polling Stations</SelectItem>
              {filteredStations.map((ps) => (
                <SelectItem key={ps.id} value={ps.id}>
                  PS {ps.ps_number} — {ps.ps_name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <FileSpreadsheet className="h-4 w-4 text-accentPink" />
            Available Electoral Parts ({parts.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p className="text-sm text-muted-foreground">Loading parts...</p>
          ) : pagedParts.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No electoral parts found for this filter combination.
            </p>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Part No.</TableHead>
                    <TableHead>Polling Station</TableHead>
                    <TableHead>District / Mandal</TableHead>
                    <TableHead>Imported Voters</TableHead>
                    <TableHead>Publication Date</TableHead>
                    <TableHead>Source Ref</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pagedParts.map((part) => {
                    const dist = districts.find((d) => d.id === part.district_id);
                    const mdl = mandals.find((m) => m.id === part.mandal_id);
                    const ps = stations.find((s) => s.id === part.polling_station_id);
                    return (
                      <TableRow key={part.id}>
                        <TableCell className="font-mono font-bold">Part {part.part_number}</TableCell>
                        <TableCell className="text-xs">
                          PS {ps?.ps_number} — {ps?.location_address || ps?.ps_name}
                        </TableCell>
                        <TableCell className="text-xs">
                          {dist?.name} / {mdl?.name}
                        </TableCell>
                        <TableCell>
                          <Badge variant={part.record_count > 0 ? "success" : "outline"}>
                            {part.record_count} imported
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs">{formatDate(part.publication_date)}</TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {part.source_document_ref || "—"}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            {part.official_pdf_url && (
                              <Button size="sm" variant="outline" asChild>
                                <a href={part.official_pdf_url} target="_blank" rel="noreferrer">
                                  Official PDF <ExternalLink className="h-3 w-3" />
                                </a>
                              </Button>
                            )}
                            <Button
                              size="sm"
                              variant="accent"
                              onClick={() =>
                                navigate(
                                  `/voter-search?districtId=${part.district_id}&mandalId=${part.mandal_id}&psId=${part.polling_station_id}&partId=${part.id}`
                                )
                              }
                            >
                              <Search className="h-3.5 w-3.5" />
                              Lookup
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
                  Page <strong>{page}</strong> of <strong>{totalPages}</strong> ({parts.length} parts)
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
