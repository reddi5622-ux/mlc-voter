import React, { useState } from "react";
import { KeyRound, ShieldCheck, UserCircle } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { formatDateTime } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function ProfilePage() {
  const { user, updatePassword, isLocalMode } = useAuth();
  const [newPassword, setNewPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setError(null);
    if (newPassword.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (newPassword !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    try {
      await updatePassword(newPassword);
      setNewPassword("");
      setConfirm("");
      setMessage("Password updated and logged.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update password.");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold">My Profile & Session</h1>
        <p className="text-sm text-muted-foreground">
          Authorized account details, role permissions, and credential management
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-navy-900 text-accentPink">
                <UserCircle className="h-7 w-7" />
              </div>
              <div>
                <CardTitle>{user?.full_name}</CardTitle>
                <CardDescription>{user?.email}</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex justify-between border-b border-border py-2">
              <span className="text-muted-foreground">Role</span>
              <Badge variant="accent">{user?.role.replace("_", " ").toUpperCase()}</Badge>
            </div>
            <div className="flex justify-between border-b border-border py-2">
              <span className="text-muted-foreground">Designation</span>
              <span className="font-medium">{user?.designation}</span>
            </div>
            <div className="flex justify-between border-b border-border py-2">
              <span className="text-muted-foreground">Department</span>
              <span className="font-medium">{user?.department}</span>
            </div>
            <div className="flex justify-between border-b border-border py-2">
              <span className="text-muted-foreground">Session Mode</span>
              <Badge variant="success">
                {isLocalMode ? "Official 2026 Catalog (Local)" : "Supabase Auth Session"}
              </Badge>
            </div>
            <div className="flex justify-between py-2">
              <span className="text-muted-foreground">Last Login</span>
              <span>{formatDateTime(user?.last_login_at)}</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <KeyRound className="h-4 w-4 text-accentPink" />
              Update Account Password
            </CardTitle>
            <CardDescription>
              Keep your authorized portal credentials secure
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handlePasswordChange} className="space-y-4">
              {error && (
                <div className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive">
                  {error}
                </div>
              )}
              {message && (
                <div className="flex items-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs text-emerald-700 dark:text-emerald-300">
                  <ShieldCheck className="h-4 w-4" />
                  {message}
                </div>
              )}
              <div className="space-y-1.5">
                <Label htmlFor="profile-pw">New Password</Label>
                <Input
                  id="profile-pw"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="profile-pw-confirm">Confirm New Password</Label>
                <Input
                  id="profile-pw-confirm"
                  type="password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                />
              </div>
              <Button type="submit" variant="accent">
                Change Password
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

