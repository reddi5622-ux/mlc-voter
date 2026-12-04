import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowRight, Building2, Plus } from "lucide-react";
import { portalService } from "@/services/portalService";
import { useAuth } from "@/hooks/useAuth";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export function MandalsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, hasRole } = useAuth();

  const selectedDistrict = searchParams.get("districtId") || "ALL";
  const [newName, setNewName] = useState("");
  const [newCode, setNewCode] = useState("");
  const [newDistId, setNewDistId] = useState("");
  const [sourceRef, setSourceRef] = useState("CEO Telangana Official Gazette");
  const [formMsg, setFormMsg] = useState<string | null>(null);

  const { data: districts = [] } = useQuery({
    queryKey: ["districts"],
    queryFn: () => portalService.getDistricts(),
  });

  const { data: mandals = [], isLoading } = useQuery({
    queryKey: ["mandals", selectedDistrict],
    queryFn: () =>
      portalService.getMandals(selectedDistrict === "ALL" ? undefined : selectedDistrict),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      portalService.createMandal(
        {
          district_id: newDistId,
          name: newName.trim(),
          code: newCode.trim().toUpperCase(),
          source_reference: sourceRef.trim(),
          is_verified_official: true,
        },
        user
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["mandals"] });
      queryClient.invalidateQueries({ queryKey: ["districts"] });
      setNewName("");
      setNewCode("");
      setFormMsg("Verified mandal added successfully.");
    },
    onError: (err) => {
      setFormMsg(err instanceof Error ? err.message : "Could not add mandal.");
    },
  });

  const canManage = hasRole(["super_admin", "administrator"]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    setFormMsg(null);
    if (!newDistId || !newName.trim() || !newCode.trim()) return;
    createMutation.mutate();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold">Mandal Selection & Management</h1>
          <p className="text-sm text-muted-foreground">
            Step 2 of Electoral Roll Navigation — Browse verified mandals by district
          </p>
        </div>

        <div className="w-full sm:w-64">
          <Select
            value={selectedDistrict}
            onValueChange={(val) => {
              if (val === "ALL") searchParams.delete("districtId");
              else searchParams.set("districtId", val);
              setSearchParams(searchParams);
            }}
          >
            <SelectTrigger>
              <SelectValue placeholder="Filter by District" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All MLC Districts</SelectItem>
              {districts.map((d) => (
                <SelectItem key={d.id} value={d.id}>
                  {d.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {canManage && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Plus className="h-4 w-4 text-accentPink" />
              Add Verified Official Mandal
            </CardTitle>
            <CardDescription>
              Only add mandals directly matching official Telangana Government / CEO Telangana lists.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreate} className="grid grid-cols-1 gap-3 md:grid-cols-5">
              <div>
                <Label className="mb-1 block text-xs">District</Label>
                <Select value={newDistId} onValueChange={setNewDistId}>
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
                <Label className="mb-1 block text-xs">Official Mandal Name</Label>
                <Input
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Hanamkonda"
                />
              </div>
              <div>
                <Label className="mb-1 block text-xs">Mandal Code</Label>
                <Input
                  required
                  value={newCode}
                  onChange={(e) => setNewCode(e.target.value)}
                  placeholder="e.g. WGL-HNK"
                />
              </div>
              <div>
                <Label className="mb-1 block text-xs">Official Source Reference</Label>
                <Input
                  required
                  value={sourceRef}
                  onChange={(e) => setSourceRef(e.target.value)}
                />
              </div>
              <div className="flex items-end">
                <Button type="submit" variant="accent" className="w-full" disabled={createMutation.isPending}>
                  {createMutation.isPending ? "Saving..." : "Add Mandal"}
                </Button>
              </div>
            </form>
            {formMsg && <p className="mt-2 text-xs text-muted-foreground">{formMsg}</p>}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Building2 className="h-4 w-4 text-accentPink" />
            Mandals ({mandals.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p className="text-sm text-muted-foreground">Loading mandals...</p>
          ) : mandals.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No mandals available for this selection.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Mandal Name</TableHead>
                  <TableHead>Code</TableHead>
                  <TableHead>District</TableHead>
                  <TableHead>Verification Status</TableHead>
                  <TableHead>Source Reference</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {mandals.map((m) => {
                  const dist = districts.find((d) => d.id === m.district_id);
                  return (
                    <TableRow key={m.id}>
                      <TableCell className="font-semibold">{m.name}</TableCell>
                      <TableCell className="font-mono text-xs">{m.code}</TableCell>
                      <TableCell>{dist?.name ?? "—"}</TableCell>
                      <TableCell>
                        <Badge variant="success">Verified Official</Badge>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {m.source_reference || "—"}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            navigate(`/polling-stations?districtId=${m.district_id}&mandalId=${m.id}`)
                          }
                        >
                          Polling Stations <ArrowRight className="h-3.5 w-3.5" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

