import React, { createContext, useContext, useEffect, useState } from "react";
import { PORTAL_USERS } from "@/data/portalDefaults";
import { isSupabaseConfigured, supabase } from "@/integrations/supabase/client";
import { portalService } from "@/services/portalService";
import type { UserProfile, UserRole } from "@/types/portal";

const SESSION_USER_KEY = "team_dvr_portal_session_user_id";

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  isLocalMode: boolean;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  loginWithRoleProfile: (role: UserRole) => Promise<void>;
  logout: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<void>;
  updatePassword: (newPassword: string) => Promise<void>;
  hasRole: (roles: UserRole[]) => boolean;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const isLocalMode = !isSupabaseConfigured;

  useEffect(() => {
    let mounted = true;

    async function hydrateSupabaseSession(userId: string, email: string) {
      if (!supabase) return;
      const { data: profile } = await supabase
        .from("profiles")
        .select("*, user_roles(role, assigned_districts)")
        .eq("id", userId)
        .maybeSingle();

      if (!mounted) return;
      if (profile) {
        const roles = profile.user_roles as
          | { role?: UserRole; assigned_districts?: string[] }[]
          | null;
        setUser({
          id: profile.id,
          full_name: profile.full_name,
          email: profile.email,
          designation: profile.designation ?? "Portal User",
          department: profile.department ?? "Electoral Roll Administration",
          role: roles?.[0]?.role ?? "authorized_viewer",
          assigned_districts: roles?.[0]?.assigned_districts ?? [],
          is_active: profile.is_active,
          last_login_at: profile.last_login_at,
          created_at: profile.created_at,
        });
      } else {
        setUser({
          id: userId,
          full_name: email.split("@")[0],
          email,
          designation: "Authorized Viewer",
          department: "Electoral Roll Portal",
          role: "authorized_viewer",
          assigned_districts: [],
          is_active: true,
          last_login_at: new Date().toISOString(),
          created_at: new Date().toISOString(),
        });
      }
    }

    if (supabase) {
      supabase.auth.getSession().then(async ({ data }) => {
        if (!mounted) return;
        if (data.session?.user) {
          await hydrateSupabaseSession(
            data.session.user.id,
            data.session.user.email ?? ""
          );
        }
        setLoading(false);
      });

      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange(async (_event, session) => {
        if (!mounted) return;
        if (session?.user) {
          await hydrateSupabaseSession(session.user.id, session.user.email ?? "");
        } else {
          setUser(null);
        }
      });

      return () => {
        mounted = false;
        subscription.unsubscribe();
      };
    }

    // Clear legacy demo session key and restore active local session if present
    localStorage.removeItem("team_dvr_demo_session_user_id");
    const savedId = localStorage.getItem(SESSION_USER_KEY);
    if (savedId) {
      const found = PORTAL_USERS.find((u) => u.id === savedId) ?? null;
      setUser(found);
    }
    setLoading(false);
    return () => {
      mounted = false;
    };
  }, []);

  const loginWithEmail = async (email: string, password: string) => {
    if (supabase) {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) throw error;
      if (data.user) {
        await supabase
          .from("profiles")
          .update({ last_login_at: new Date().toISOString() })
          .eq("id", data.user.id);
      }
      return;
    }

    const matched = PORTAL_USERS.find(
      (u) => u.email.toLowerCase() === email.trim().toLowerCase()
    );
    if (!matched || password.length < 6) {
      throw new Error(
        "Invalid credentials. Use a registered portal email with a 6+ character password or choose an authorized role below."
      );
    }
    localStorage.setItem(SESSION_USER_KEY, matched.id);
    setUser(matched);
    await portalService.logAudit({
      actor: matched,
      action: "USER_LOGIN",
      resource_type: "auth",
      metadata: { mode: "local_workspace" },
    });
  };

  const loginWithRoleProfile = async (role: UserRole) => {
    if (!isLocalMode) {
      throw new Error("Quick role access is disabled when live Supabase Auth is connected.");
    }
    const target = PORTAL_USERS.find((u) => u.role === role);
    if (!target) throw new Error("Role profile not configured.");
    localStorage.setItem(SESSION_USER_KEY, target.id);
    setUser(target);
    await portalService.logAudit({
      actor: target,
      action: "USER_LOGIN",
      resource_type: "auth",
      metadata: { role },
    });
  };

  const logout = async () => {
    const current = user;
    await portalService.logAudit({
      actor: current,
      action: "USER_LOGOUT",
      resource_type: "auth",
    });
    if (supabase) {
      await supabase.auth.signOut();
    }
    localStorage.removeItem(SESSION_USER_KEY);
    setUser(null);
  };

  const requestPasswordReset = async (email: string) => {
    if (supabase) {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) throw error;
      return;
    }
    await portalService.logAudit({
      actor: user,
      action: "PASSWORD_RESET_REQUESTED",
      resource_type: "auth",
      metadata: { email },
    });
  };

  const updatePassword = async (newPassword: string) => {
    if (supabase) {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
    }
    await portalService.logAudit({
      actor: user,
      action: "PASSWORD_UPDATED",
      resource_type: "auth",
    });
  };

  const hasRole = (roles: UserRole[]) => {
    if (!user) return false;
    return roles.includes(user.role);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isLocalMode,
        loginWithEmail,
        loginWithRoleProfile,
        logout,
        requestPasswordReset,
        updatePassword,
        hasRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
