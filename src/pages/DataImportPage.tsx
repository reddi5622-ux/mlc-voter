import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  FileSpreadsheet,
  Globe,
  Loader2,
  ScanText,
  ShieldCheck,
  Upload,
} from "lucide-react";
import { portalService } from "@/services/portalService";
import { parseElectoralFile, type ParseResult } from "@/services/importParser";
import { useAuth } from "@/hooks/useAuth";
import { formatDateTime } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export function DataImportPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [districtId, setDistrictId] = useState("");
  const [mandalId, setMandalId] = useState("");
  const [pollingStationId, setPollingStationId] = useState("");
  const [partNumber, setPartNumber] = useState("1");
  const [sourceRef, setSourceRef] = useState("");
  const [pubDate, setPubDate] = useState(new Date().toISOString().slice(0, 10));
  const [enableOcr, setEnableOcr] = useState(true);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [parseStatus, setParseStatus] = useState<string | null>(null);
  const [parsing, setParsing] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [parsedResult, setParsedResult] = useState<ParseResult | null>(null);
  const [importSuccess, setImportSuccess] = useState<string | null>(null);

  const { data: districts = [] } = useQuery({
    queryKey: ["districts"],
    queryFn: () => portalService.getDistricts(),
  });
  const { data: mandals = [] } = useQuery({
    queryKey: ["mandals", districtId],
    queryFn: () => portalService.getMandals(districtId),
    enabled: Boolean(districtId),
  });
  const { data: stations = [] } = useQuery({
    queryKey: ["polling-stations", mandalId],
    queryFn: () => portalService.getPollingStations(mandalId, districtId),
    enabled: Boolean(districtId && mandalId),
  });
  const { data: dataSources = [] } = useQuery({
    queryKey: ["data-sources"],
    queryFn: () => portalService.getDataSources(),
  });
  const { data: importJobs = [] } = useQuery({
    queryKey: ["import-jobs"],
    queryFn: () => portalService.getImportJobs(),
  });

  const selectedStation = stations.find((s) => s.id === pollingStationId);

  const handleParseFile = async () => {
    if (!selectedFile || !districtId || !mandalId || !pollingStationId || !partNumber.trim()) {
      setParseError("Please select District, Mandal, Polling Station, Part Number, and an official file.");
      return;
    }

    setParsing(true);
    setParseError(null);
    setImportSuccess(null);
    setParsedResult(null);

    try {
      const existingHashes = await portalService.getExistingRecordHashes(districtId);
      const result = await parseElectoralFile(selectedFile, {
        districtId,
        mandalId,
        defaultPsNumber: selectedStation?.ps_number || "1",
        defaultPartNumber: partNumber.trim(),
        existingHashes,
        enableOcr,
        onProgress: (msg) => setParseStatus(msg),
      });
      setParsedResult(result);
      setParseStatus(null);
    } catch (err) {
      setParseError(err instanceof Error ? err.message : "Failed to parse uploaded file.");
      setParseStatus(null);
    } finally {
      setParsing(false);
    }
  };

  const confirmMutation = useMutation({
    mutationFn: async () => {
      if (!parsedResult || !selectedFile) throw new Error("No parsed records to import.");
      const validRows = parsedResult.rows
        .filter((r) => r.status === "valid" && r.serial_number !== null)
        .map((r) => ({
          serial_number: r.serial_number!,
          voter_name: r.voter_name,
          age: r.age,
          gender: r.gender,
          house_number: r.house_number,
          part_number: r.part_number,
          ps_number: r.ps_number,
          record_hash: r.record_hash,
        }));

      const duplicateRows = parsedResult.rows.filter((r) => r.status === "duplicate").length;
      const invalidRows = parsedResult.rows.filter((r) => r.status === "invalid").length;

      return portalService.confirmImportBatch({
        fileName: selectedFile.name,
        fileFormat: parsedResult.format,
        fileSizeBytes: selectedFile.size,
        districtId,
        mandalId,
        pollingStationId,
        partNumber: partNumber.trim(),
        sourceDocumentRef: sourceRef.trim() || `OFFICIAL-${selectedFile.name}`,
        publicationDate: pubDate,
        usedOcr: parsedResult.usedOcr,
        validRows,
        totalRows: parsedResult.rows.length,
        duplicateRows,
        invalidRows,
        actor: user,
      });
    },
    onSuccess: (job) => {
      queryClient.invalidateQueries({ queryKey: ["import-jobs"] });
      queryClient.invalidateQueries({ queryKey: ["districts"] });
      queryClient.invalidateQueries({ queryKey: ["parts"] });
      queryClient.invalidateQueries({ queryKey: ["voter-search"] });
      setImportSuccess(
        `Import confirmed! ${job.imported_rows} valid records saved, ${job.duplicate_rows} duplicates skipped, ${job.invalid_rows} invalid rows excluded.`
      );
      setParsedResult(null);
      setSelectedFile(null);
    },
    onError: (err) => {
      setParseError(err instanceof Error ? err.message : "Import confirmation failed.");
    },
  });

  const validCount = parsedResult?.rows.filter((r) => r.status === "valid").length ?? 0;
  const dupCount = parsedResult?.rows.filter((r) => r.status === "duplicate").length ?? 0;
  const invCount = parsedResult?.rows.filter((r) => r.status === "invalid").length ?? 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold">Official Electoral Data Import</h1>
        <p className="text-sm text-muted-foreground">
          Upload verified PDF, CSV, or Excel (XLSX/XLS) official electoral rolls with validation, OCR, and duplicate detection
        </p>
      </div>

      {/* Authorized Government Sources Reference */}
      <Card className="border-accentPink/30 bg-gradient-to-r from-navy-900 to-navy-800 text-white">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base text-white">
            <Globe className="h-4 w-4 text-accentPink" />
            Configured Official Government Data Sources
          </CardTitle>
          <CardDescription className="text-white/75">
            Download official documents lawfully from verified portals. Never bypass CAPTCHAs, authentication, or access restrictions.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {dataSources.map((src) => (
            <div
              key={src.id}
              className="flex flex-col justify-between rounded-xl border border-white/15 bg-white/5 p-3.5"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold text-sm">{src.name}</p>
                  <Badge variant="accent">{src.is_active ? "Active" : "Inactive"}</Badge>
                </div>
                <p className="mt-1 text-xs text-white/75">{src.compliance_notes}</p>
              </div>
              <a
                href={src.base_url}
                target="_blank"
                rel="noreferrer"
                className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-accentPink-light hover:underline"
              >
                {src.base_url} <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Upload & Mapping Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Upload className="h-4 w-4 text-accentPink" />
            Step 1: Map Official Document & Parse Records
          </CardTitle>
          <CardDescription>
            Supported formats: PDF (searchable or scanned with OCR), CSV, XLSX, XLS. Expected columns: serial_number, voter_name, age, gender, house_number.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <Label className="mb-1.5 block text-xs">Target District</Label>
              <Select
                value={districtId}
                onValueChange={(v) => {
                  setDistrictId(v);
                  setMandalId("");
                  setPollingStationId("");
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select District" />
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
              <Label className="mb-1.5 block text-xs">Target Mandal</Label>
              <Select
                value={mandalId}
                onValueChange={(v) => {
                  setMandalId(v);
                  setPollingStationId("");
                }}
                disabled={!districtId}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select Mandal" />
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

            <div>
              <Label className="mb-1.5 block text-xs">Target Polling Station</Label>
              <Select
                value={pollingStationId}
                onValueChange={setPollingStationId}
                disabled={!mandalId}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select Polling Station" />
                </SelectTrigger>
                <SelectContent>
                  {stations.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      PS {s.ps_number} — {s.ps_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="mb-1.5 block text-xs">Part Number</Label>
              <Input
                value={partNumber}
                onChange={(e) => setPartNumber(e.target.value)}
                placeholder="e.g. 1"
              />
            </div>

            <div>
              <Label className="mb-1.5 block text-xs">Official Source Document Reference</Label>
              <Input
                value={sourceRef}
                onChange={(e) => setSourceRef(e.target.value)}
                placeholder="e.g. CEO-TS-MLC-2026-WGL-P1"
              />
            </div>

            <div>
              <Label className="mb-1.5 block text-xs">Official Publication Date</Label>
              <Input
                type="date"
                value={pubDate}
                onChange={(e) => setPubDate(e.target.value)}
              />
            </div>
          </div>

          <div className="flex flex-col gap-4 rounded-xl border border-dashed border-border bg-muted/30 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <Label htmlFor="roll-file" className="text-sm font-semibold">
                Select Official Electoral Roll File (PDF / CSV / XLSX / XLS)
              </Label>
              <Input
                id="roll-file"
                type="file"
                accept=".pdf,.csv,.xlsx,.xls"
                onChange={(e) => {
                  setSelectedFile(e.target.files?.[0] ?? null);
                  setParsedResult(null);
                  setImportSuccess(null);
                  setParseError(null);
                }}
              />
              {selectedStation?.official_pdf_url && (
                <a
                  href={selectedStation.official_pdf_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 pt-1 text-xs font-medium text-accentPink hover:underline"
                >
                  Download Official PDF for PS {selectedStation.ps_number} from CEO Telangana
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>

            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <Switch id="ocr-switch" checked={enableOcr} onCheckedChange={setEnableOcr} />
                <Label htmlFor="ocr-switch" className="flex items-center gap-1 text-xs">
                  <ScanText className="h-3.5 w-3.5 text-accentPink" />
                  OCR for Scanned PDFs
                </Label>
              </div>

              <Button
                type="button"
                variant="accent"
                disabled={parsing || !selectedFile}
                onClick={handleParseFile}
              >
                {parsing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Processing...
                  </>
                ) : (
                  <>
                    <FileSpreadsheet className="h-4 w-4" />
                    Parse & Validate
                  </>
                )}
              </Button>
            </div>
          </div>

          {parseStatus && (
            <p className="text-xs font-medium text-accentPink">{parseStatus}</p>
          )}
          {parseError && (
            <div className="flex items-center gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {parseError}
            </div>
          )}
          {importSuccess && (
            <div className="flex items-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              {importSuccess}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Preview Before Importing */}
      {parsedResult && (
        <Card>
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="text-base">
                Step 2: Preview & Duplicate Check ({parsedResult.rows.length} rows parsed)
              </CardTitle>
              <CardDescription>
                Format: {parsedResult.format.toUpperCase()} • OCR Used:{" "}
                {parsedResult.usedOcr ? "Yes" : "No"}
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="success">Valid: {validCount}</Badge>
              <Badge variant="warning">Duplicates: {dupCount}</Badge>
              <Badge variant="destructive">Invalid: {invCount}</Badge>
              <Button
                variant="accent"
                disabled={validCount === 0 || confirmMutation.isPending}
                onClick={() => confirmMutation.mutate()}
              >
                <ShieldCheck className="h-4 w-4" />
                {confirmMutation.isPending ? "Importing..." : `Confirm Import (${validCount})`}
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {parsedResult.rows.length === 0 ? (
              <div className="space-y-2 text-xs text-muted-foreground">
                <p>No structured rows matched expected columns/lines.</p>
                {parsedResult.rawTextPreview && (
                  <pre className="max-h-40 overflow-auto rounded-lg bg-muted p-3 font-mono text-[11px]">
                    {parsedResult.rawTextPreview}
                  </pre>
                )}
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Row</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>S.No</TableHead>
                    <TableHead>Voter Name</TableHead>
                    <TableHead>Age / Gender</TableHead>
                    <TableHead>House No.</TableHead>
                    <TableHead>Validation Notes</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {parsedResult.rows.slice(0, 50).map((row) => (
                    <TableRow key={row.rowNumber}>
                      <TableCell className="font-mono text-xs">{row.rowNumber}</TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            row.status === "valid"
                              ? "success"
                              : row.status === "duplicate"
                                ? "warning"
                                : "destructive"
                          }
                        >
                          {row.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-mono">{row.serial_number ?? "—"}</TableCell>
                      <TableCell className="font-medium">{row.voter_name || "—"}</TableCell>
                      <TableCell className="text-xs">
                        {row.age ?? "—"} / {row.gender ?? "—"}
                      </TableCell>
                      <TableCell className="font-mono text-xs">{row.house_number || "—"}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {row.issues.length > 0 ? row.issues.join("; ") : "Ready to import"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      )}

      {/* Import History */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Recent Official Import History</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>File Name</TableHead>
                <TableHead>Format</TableHead>
                <TableHead>Source Reference</TableHead>
                <TableHead>Imported / Dup / Invalid</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Timestamp</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {importJobs.map((job) => (
                <TableRow key={job.id}>
                  <TableCell className="font-medium">{job.file_name}</TableCell>
                  <TableCell className="uppercase font-mono text-xs">
                    {job.file_format} {job.used_ocr ? "(OCR)" : ""}
                  </TableCell>
                  <TableCell className="text-xs">{job.source_document_ref}</TableCell>
                  <TableCell className="text-xs">
                    <span className="font-semibold text-emerald-600">{job.imported_rows}</span> /{" "}
                    <span className="text-amber-600">{job.duplicate_rows}</span> /{" "}
                    <span className="text-red-600">{job.invalid_rows}</span>
                  </TableCell>
                  <TableCell>
                    <Badge variant={job.status === "completed" ? "success" : "warning"}>
                      {job.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {formatDateTime(job.created_at)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
