import React, { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Moon, Settings, Shield, Sun } from "lucide-react";
import { portalService } from "@/services/portalService";
import { useAuth } from "@/hooks/useAuth";
import { useTheme } from "@/hooks/useTheme";
import { DEFAULT_SETTINGS } from "@/data/portalDefaults";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

export function SettingsPage() {
  const { user, hasRole } = useAuth();
  const { theme, setTheme } = useTheme();
  const queryClient = useQueryClient();

  const { data: settings } = useQuery({
    queryKey: ["settings"],
    queryFn: () => portalService.getSettings(),
  });

  const [form, setForm] = useState(DEFAULT_SETTINGS);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (settings) setForm(settings);
  }, [settings]);

  const mutation = useMutation({
    mutationFn: () => portalService.updateSettings(form, user),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["settings"] });
      setSaved(true);
    },
  });

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSaved(false);
    mutation.mutate();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold">Application Settings</h1>
        <p className="text-sm text-muted-foreground">
          Configure appearance, privacy safeguards, outdated-data alerts, and official source references
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              {theme === "dark" ? <Moon className="h-4 w-4 text-accentPink" /> : <Sun className="h-4 w-4 text-accentPink" />}
              Theme & Display Preferences
            </CardTitle>
            <CardDescription>Switch between light administrative mode and dark mode</CardDescription>
          </CardHeader>
          <CardContent className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">Dark Mode</p>
              <p className="text-xs text-muted-foreground">Persists across sessions on this browser</p>
            </div>
            <Switch
              checked={theme === "dark"}
              onCheckedChange={(checked) => setTheme(checked ? "dark" : "light")}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Shield className="h-4 w-4 text-accentPink" />
              Security, Rate-Limit & Retention Policy
            </CardTitle>
            <CardDescription>
              Bulk extraction protection and data freshness parameters
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <Label className="mb-1 block text-xs">Outdated Warning Threshold (Days)</Label>
                  <Input
                    type="number"
                    min={7}
                    max={365}
                    value={form.outdated_warning_days}
                    onChange={(e) =>
                      setForm({ ...form, outdated_warning_days: Number(e.target.value) || 90 })
                    }
                    disabled={!hasRole(["super_admin"])}
                  />
                </div>
                <div>
                  <Label className="mb-1 block text-xs">Max Rows Per Search Page</Label>
                  <Input
                    type="number"
                    min={10}
                    max={50}
                    value={form.max_rows_per_page}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        max_rows_per_page: Math.min(50, Math.max(10, Number(e.target.value) || 25)),
                      })
                    }
                    disabled={!hasRole(["super_admin"])}
                  />
                </div>
                <div>
                  <Label className="mb-1 block text-xs">Search Rate Limit (Requests / Min)</Label>
                  <Input
                    type="number"
                    min={20}
                    max={200}
                    value={form.rate_limit_per_minute}
                    onChange={(e) =>
                      setForm({ ...form, rate_limit_per_minute: Number(e.target.value) || 120 })
                    }
                    disabled={!hasRole(["super_admin"])}
                  />
                </div>
                <div>
                  <Label className="mb-1 block text-xs">Audit Retention (Days)</Label>
                  <Input
                    type="number"
                    min={30}
                    max={1825}
                    value={form.data_retention_days}
                    onChange={(e) =>
                      setForm({ ...form, data_retention_days: Number(e.target.value) || 365 })
                    }
                    disabled={!hasRole(["super_admin"])}
                  />
                </div>
              </div>

              <div>
                <Label className="mb-1 block text-xs">Official Source Reference URL</Label>
                <Input
                  value={form.official_portal_url}
                  onChange={(e) => setForm({ ...form, official_portal_url: e.target.value })}
                  disabled={!hasRole(["super_admin"])}
                />
              </div>

              <div className="flex items-center justify-between rounded-lg border border-border p-3 text-xs">
                <span>Allow Unrestricted Bulk Export (Locked Off for Privacy)</span>
                <Switch checked={false} disabled />
              </div>

              {hasRole(["super_admin"]) ? (
                <Button type="submit" variant="accent" disabled={mutation.isPending}>
                  <Settings className="h-4 w-4" />
                  {mutation.isPending ? "Saving..." : "Save Security Policy"}
                </Button>
              ) : (
                <p className="text-xs text-muted-foreground">
                  Only Super Admins can modify system-wide security thresholds.
                </p>
              )}

              {saved && (
                <p className="flex items-center gap-1 text-xs text-emerald-600">
                  <Check className="h-3.5 w-3.5" /> Settings saved and audited.
                </p>
              )}
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

