import React, { useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, KeyRound, Lock, Mail, UserCheck } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useLanguage } from "@/hooks/useLanguage";
import { PORTAL_BRANDING } from "@/config/leadership";
import { assetUrl } from "@/lib/utils";
import { LanguageToggle } from "@/components/LanguageToggle";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { PortalFooter } from "@/components/PortalFooter";

export function LoginPage() {
  const { loginWithEmail, loginWithRoleProfile, requestPasswordReset, isLocalMode, user } =
    useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = (location.state as { from?: string } | null)?.from || "/voter-search";

  const [mode, setMode] = useState<"login" | "forgot">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (user) {
    return <Navigate to={redirectTo} replace />;
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setSubmitting(true);
    try {
      await loginWithEmail(email, password);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setSubmitting(true);
    try {
      await requestPasswordReset(email);
      setNotice(
        isLocalMode
          ? "Password reset request recorded. Connect Supabase Auth in .env to dispatch live email recovery links."
          : "If an authorized account exists for this email, a password reset link has been sent."
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send password reset email.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRoleSignIn = async (role: "super_admin" | "administrator" | "authorized_viewer") => {
    setError(null);
    setSubmitting(true);
    try {
      await loginWithRoleProfile(role);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign in failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-navy-950">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 grid grid-cols-2 opacity-20 md:grid-cols-3"
      >
        <img src={assetUrl("/images/heritage/thousand-pillar.jpg")} alt="" className="h-full w-full object-cover" />
        <img src={assetUrl("/images/heritage/bhadrachalam-temple.jpg")} alt="" className="h-full w-full object-cover" />
        <img src={assetUrl("/images/heritage/chaya-someswara.jpg")} alt="" className="hidden h-full w-full object-cover md:block" />
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-br from-navy-950/90 via-accentPink-deep/45 to-royalBlue/70"
      />
      <div className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-4">
        <Button
          variant="ghost"
          onClick={() => navigate("/")}
          className="text-white/80 hover:bg-white/10 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          {t.backToWelcome}
        </Button>
        <div className="flex items-center gap-2.5">
          <LanguageToggle onDark />
          <Badge variant="success" className="hidden sm:inline-flex">
            {isLocalMode ? "Official 2026 Catalog Ready" : "Supabase Auth Connected"}
          </Badge>
        </div>
      </div>

      <main className="relative z-10 mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-8">
        <Card className="border-white/15 bg-card/95 shadow-2xl backdrop-blur-xl">
          <CardHeader className="space-y-2 text-center">
            <div className="mx-auto overflow-hidden rounded-xl border border-border bg-white px-3 py-1.5 shadow-sm">
              <img
                src={PORTAL_BRANDING.logoPath}
                alt="MLC Mitra Logo"
                className="h-11 w-auto object-contain"
              />
            </div>
            <CardTitle className="font-display text-2xl">
              {mode === "login" ? t.loginTitle : t.recoveryTitle}
            </CardTitle>
            <CardDescription>{t.portalFullName}</CardDescription>
          </CardHeader>

          <CardContent className="space-y-5">
            {error && (
              <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-xs font-medium text-destructive">
                {error}
              </div>
            )}
            {notice && (
              <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                {notice}
              </div>
            )}

            {mode === "login" ? (
              <form onSubmit={handleLogin} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="email">{t.emailLabel}</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="user@teamdvr.org"
                      className="pl-9"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="password">{t.passwordLabel}</Label>
                    <button
                      type="button"
                      onClick={() => {
                        setMode("forgot");
                        setError(null);
                        setNotice(null);
                      }}
                      className="text-xs font-medium text-accentPink hover:underline"
                    >
                      {t.forgotPassword}
                    </button>
                  </div>
                  <div className="relative">
                    <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="password"
                      type="password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="pl-9"
                    />
                  </div>
                </div>

                <Button type="submit" variant="accent" className="w-full" disabled={submitting}>
                  {submitting ? t.signingIn : t.signIn}
                </Button>
              </form>
            ) : (
              <form onSubmit={handleForgot} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="reset-email">Registered Email</Label>
                  <div className="relative">
                    <KeyRound className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="reset-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="user@teamdvr.org"
                      className="pl-9"
                    />
                  </div>
                </div>
                <Button type="submit" variant="accent" className="w-full" disabled={submitting}>
                  {submitting ? "Sending..." : "Send Password Reset Link"}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  className="w-full"
                  onClick={() => setMode("login")}
                >
                  Back to Login
                </Button>
              </form>
            )}

            {isLocalMode && (
              <div className="space-y-2.5 rounded-xl border border-border bg-muted/50 p-3.5">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-foreground">
                    <UserCheck className="h-3.5 w-3.5 text-accentPink" />
                    {t.authorizedRoleAccess}
                  </span>
                  <Badge variant="outline">Local Mode</Badge>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Preloaded with all 894 official 2026 CEO Telangana Graduate MLC polling stations & mandals. Select your portal role:
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => handleRoleSignIn("super_admin")}
                    disabled={submitting}
                    className="text-xs"
                  >
                    Super Admin
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => handleRoleSignIn("administrator")}
                    disabled={submitting}
                    className="text-xs"
                  >
                    Administrator
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => handleRoleSignIn("authorized_viewer")}
                    disabled={submitting}
                    className="text-xs"
                  >
                    Viewer
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </main>

      <div className="relative z-10">
        <PortalFooter dark />
      </div>
    </div>
  );
}
