import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, CheckCircle2, Database, RefreshCw } from "lucide-react";
import { portalService } from "@/services/portalService";
import { daysSince, formatDate, formatDateTime } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export function DataManagementPage() {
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
  const { data: parts = [] } = useQuery({
    queryKey: ["parts"],
    queryFn: () => portalService.getParts(),
  });
  const { data: records = [] } = useQuery({
    queryKey: ["records-summary"],
    queryFn: () => portalService.getAllRecordsSummary(),
  });
  const { data: importJobs = [] } = useQuery({
    queryKey: ["import-jobs"],
    queryFn: () => portalService.getImportJobs(),
  });
  const { data: settings } = useQuery({
    queryKey: ["settings"],
    queryFn: () => portalService.getSettings(),
  });

  const warningDays = settings?.outdated_warning_days ?? 90;

  // Duplicate hash validation scan
  const hashCounts = new Map<string, number>();
  for (const rec of records) {
    hashCounts.set(rec.record_hash, (hashCounts.get(rec.record_hash) ?? 0) + 1);
  }
  const duplicateHashes = Array.from(hashCounts.entries()).filter(([, count]) => count > 1);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold">Data Management Console</h1>
        <p className="text-sm text-muted-foreground">
          Master data integrity, part management, validation checks, duplicate detection, and sync health
        </p>
      </div>

      {/* Outdated Data Warnings */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {districts.map((d) => {
          const age = daysSince(d.last_synced_at);
          const isStale = age !== null && age > warningDays;
          return (
            <Card key={d.id} className={isStale ? "border-amber-500/50" : ""}>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">{d.name}</CardTitle>
                  {isStale ? (
                    <Badge variant="warning">
                      <AlertTriangle className="h-3 w-3" /> Outdated ({age}d)
                    </Badge>
                  ) : (
                    <Badge variant="success">
                      <CheckCircle2 className="h-3 w-3" /> Current
                    </Badge>
                  )}
                </div>
                <CardDescription className="text-xs">
                  Last Sync: {formatDateTime(d.last_synced_at)}
                </CardDescription>
              </CardHeader>
            </Card>
          );
        })}
      </div>

      <Tabs defaultValue="master">
        <TabsList className="flex h-auto flex-wrap justify-start gap-1">
          <TabsTrigger value="master">Master Hierarchy</TabsTrigger>
          <TabsTrigger value="parts">Part Management</TabsTrigger>
          <TabsTrigger value="records">Roll Records ({records.length})</TabsTrigger>
          <TabsTrigger value="validation">Validation & Duplicates</TabsTrigger>
          <TabsTrigger value="sync">Sync & Import Logs</TabsTrigger>
        </TabsList>

        <TabsContent value="master" className="space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Mandals ({mandals.length})</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Code</TableHead>
                      <TableHead>Type</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {mandals.slice(0, 100).map((m) => (
                      <TableRow key={m.id}>
                        <TableCell className="font-medium">{m.name}</TableCell>
                        <TableCell className="font-mono text-xs">{m.code}</TableCell>
                        <TableCell>
                          <Badge variant="success">Official</Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Polling Stations ({stations.length})</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>PS No</TableHead>
                      <TableHead>Name</TableHead>
                      <TableHead>Type</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {stations.slice(0, 100).map((s) => (
                      <TableRow key={s.id}>
                        <TableCell className="font-mono font-bold">PS {s.ps_number}</TableCell>
                        <TableCell>{s.ps_name}</TableCell>
                        <TableCell>
                          <Badge variant="success">Official</Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="parts">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Electoral Parts Registry ({parts.length})</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Part No.</TableHead>
                    <TableHead>Part Name</TableHead>
                    <TableHead>Records</TableHead>
                    <TableHead>Publication Date</TableHead>
                    <TableHead>Source Ref</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {parts.slice(0, 100).map((p) => (
                    <TableRow key={p.id}>
                      <TableCell className="font-mono font-bold">Part {p.part_number}</TableCell>
                      <TableCell>{p.part_name || "—"}</TableCell>
                      <TableCell>{p.record_count}</TableCell>
                      <TableCell>{formatDate(p.publication_date)}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {p.source_document_ref || "—"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="records">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Database className="h-4 w-4 text-accentPink" />
                Indexed Electoral Roll Records (Capped 100-Row Audit Preview)
              </CardTitle>
              <CardDescription>
                Unrestricted bulk downloads are disabled to comply with privacy & data protection rules.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>S.No</TableHead>
                    <TableHead>Voter Name</TableHead>
                    <TableHead>District / Mandal</TableHead>
                    <TableHead>PS / Part</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {records.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell className="font-mono">{r.serial_number}</TableCell>
                      <TableCell className="font-medium">{r.voter_name}</TableCell>
                      <TableCell className="text-xs">
                        {r.district_name} / {r.mandal_name}
                      </TableCell>
                      <TableCell className="text-xs">
                        PS {r.ps_number} / Part {r.part_number}
                      </TableCell>
                      <TableCell>
                        <Badge variant="success">Official</Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="validation">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Validation & Duplicate Integrity Report</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded-xl border border-border p-4">
                  <p className="text-xs text-muted-foreground">Records Inspected</p>
                  <p className="mt-1 text-2xl font-bold">{records.length}</p>
                </div>
                <div className="rounded-xl border border-border p-4">
                  <p className="text-xs text-muted-foreground">Duplicate Hash Collisions</p>
                  <p className="mt-1 text-2xl font-bold text-emerald-600">
                    {duplicateHashes.length}
                  </p>
                </div>
                <div className="rounded-xl border border-border p-4">
                  <p className="text-xs text-muted-foreground">Records Missing Source Ref</p>
                  <p className="mt-1 text-2xl font-bold">
                    {records.filter((r) => !r.source_document_ref).length}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="sync">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <RefreshCw className="h-4 w-4 text-accentPink" />
                Synchronization & Import Logs
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Document</TableHead>
                    <TableHead>Source Reference</TableHead>
                    <TableHead>Imported</TableHead>
                    <TableHead>Duplicates Skipped</TableHead>
                    <TableHead>Completed At</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {importJobs.map((j) => (
                    <TableRow key={j.id}>
                      <TableCell className="font-medium">{j.file_name}</TableCell>
                      <TableCell className="text-xs">{j.source_document_ref}</TableCell>
                      <TableCell className="font-semibold text-emerald-600">{j.imported_rows}</TableCell>
                      <TableCell>{j.duplicate_rows}</TableCell>
                      <TableCell className="text-xs">{formatDateTime(j.completed_at)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

