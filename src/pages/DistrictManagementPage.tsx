import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Landmark } from "lucide-react";
import { portalService } from "@/services/portalService";
import { useAuth } from "@/hooks/useAuth";
import { formatDateTime } from "@/lib/utils";
import type { District, ImportStatusType } from "@/types/portal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";

function DistrictEditorCard({ district }: { district: District }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [status, setStatus] = useState<ImportStatusType>(district.import_status);
  const [available, setAvailable] = useState<boolean>(district.official_data_available);
  const [sourceRef, setSourceRef] = useState<string>(district.source_reference ?? "");
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: () =>
      portalService.updateDistrict(
        district.id,
        {
          import_status: status,
          official_data_available: available,
          source_reference: sourceRef.trim(),
          last_synced_at: new Date().toISOString(),
        },
        user
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["districts"] });
      setSavedMsg("District metadata updated & logged.");
    },
  });

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Landmark className="h-4 w-4 text-accentPink" />
            {district.name} ({district.code})
          </CardTitle>
          <Badge variant={available ? "success" : "warning"}>
            {available ? "Official Data Available" : "Pending Official Roll"}
          </Badge>
        </div>
        <CardDescription>
          Last Sync: {formatDateTime(district.last_synced_at)}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between rounded-lg border border-border p-3">
          <Label className="text-xs font-medium">Official Data Available</Label>
          <Switch checked={available} onCheckedChange={setAvailable} />
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs">Import Status</Label>
          <Select value={status} onValueChange={(v) => setStatus(v as ImportStatusType)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="not_started">Not Started</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="in_progress">In Progress</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
              <SelectItem value="verified">Verified</SelectItem>
              <SelectItem value="failed">Failed</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs">Official Source Reference</Label>
          <Input value={sourceRef} onChange={(e) => setSourceRef(e.target.value)} />
        </div>

        <Button
          variant="accent"
          size="sm"
          className="w-full"
          disabled={mutation.isPending}
          onClick={() => {
            setSavedMsg(null);
            mutation.mutate();
          }}
        >
          <Check className="h-4 w-4" />
          {mutation.isPending ? "Saving..." : "Save District Configuration"}
        </Button>

        {savedMsg && <p className="text-xs text-emerald-600 dark:text-emerald-400">{savedMsg}</p>}
      </CardContent>
    </Card>
  );
}

export function DistrictManagementPage() {
  const { data: districts = [], isLoading } = useQuery({
    queryKey: ["districts"],
    queryFn: () => portalService.getDistricts(),
  });

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-gradient-to-r from-accentPink-deep via-accentPink to-royalBlue p-6 text-white shadow-md">
        <h1 className="font-display text-2xl font-bold">District Management</h1>
        <p className="mt-1 text-sm text-white/90">
          Configure official data availability, import statuses, and source references for Warangal, Khammam, and Nalgonda
        </p>
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Loading district records...</p>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {districts.map((d) => (
            <DistrictEditorCard key={d.id} district={d} />
          ))}
        </div>
      )}
    </div>
  );
}

