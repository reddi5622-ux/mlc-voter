import React, { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  Activity,
  Building2,
  ChevronLeft,
  ChevronRight,
  Database,
  FileSpreadsheet,
  FolderTree,
  Instagram,
  Landmark,
  Lock,
  LogOut,
  MapPin,
  Menu,
  Moon,
  Search,
  Settings,
  ShieldCheck,
  Sun,
  UserCircle,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useLanguage } from "@/hooks/useLanguage";
import { useTheme } from "@/hooks/useTheme";
import { cn } from "@/lib/utils";
import { PORTAL_BRANDING } from "@/config/leadership";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { LanguageToggle } from "@/components/LanguageToggle";
import { PortalFooter } from "@/components/PortalFooter";
import type { UserRole } from "@/types/portal";

interface NavItem {
  labelKey:
  | "navFindVoter"
  | "navUpdates"
  | "navPollingStations"
  | "navDistricts"
  | "navImport"
  | "navMandals"
  | "navParts"
  | "navDataMgmt"
  | "navDistrictSetup"
  | "navUsers"
  | "navLogs"
  | "navSettings";
  to: string;
  icon: React.ComponentType<{ className?: string }>;
  roles?: UserRole[];
}

const USER_NAV_ITEMS: NavItem[] = [
  { labelKey: "navFindVoter", to: "/voter-search", icon: Search },
  { labelKey: "navUpdates", to: "/updates", icon: Instagram },
  { labelKey: "navPollingStations", to: "/polling-stations", icon: FolderTree },
  { labelKey: "navDistricts", to: "/districts", icon: MapPin },
];

const ADMIN_NAV_ITEMS: NavItem[] = [
  { labelKey: "navImport", to: "/data-import", icon: Database, roles: ["super_admin", "administrator"] },
  { labelKey: "navMandals", to: "/mandals", icon: Building2, roles: ["super_admin", "administrator"] },
  { labelKey: "navParts", to: "/parts", icon: FileSpreadsheet, roles: ["super_admin", "administrator"] },
  { labelKey: "navDataMgmt", to: "/data-management", icon: ShieldCheck, roles: ["super_admin", "administrator"] },
  { labelKey: "navDistrictSetup", to: "/district-management", icon: Landmark, roles: ["super_admin", "administrator"] },
  { labelKey: "navUsers", to: "/users", icon: Users, roles: ["super_admin"] },
  { labelKey: "navLogs", to: "/activity-logs", icon: Activity, roles: ["super_admin", "administrator"] },
  { labelKey: "navSettings", to: "/settings", icon: Settings, roles: ["super_admin", "administrator"] },
];

export function PortalLayout() {
  const { user, logout, isLocalMode } = useAuth();
  const { t } = useLanguage();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const visibleAdminItems = ADMIN_NAV_ITEMS.filter(
    (item) => !item.roles || (user && item.roles.includes(user.role))
  );

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const roleBadgeLabel =
    user?.role === "super_admin"
      ? "Super Admin"
      : user?.role === "administrator"
        ? "Administrator"
        : "Authorized Viewer";

  const renderNavItem = (item: NavItem) => {
    const Icon = item.icon;
    const label = t[item.labelKey];
    return (
      <NavLink
        key={item.to}
        to={item.to}
        onClick={() => setMobileOpen(false)}
        className={({ isActive }) =>
          cn(
            "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all",
            isActive
              ? "bg-accentPink text-white shadow-md shadow-accentPink/25"
              : "text-white/75 hover:bg-white/10 hover:text-white"
          )
        }
        title={collapsed ? label : undefined}
      >
        <Icon className="h-4 w-4 shrink-0" />
        {!collapsed && <span className="truncate">{label}</span>}
      </NavLink>
    );
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-gradient-to-b from-navy-950 via-navy-900 to-royalBlue-dark text-white">
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-3.5">
        {!collapsed && (
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="shrink-0 overflow-hidden rounded-lg bg-white px-2 py-1 shadow-sm">
              <img
                src={PORTAL_BRANDING.logoPath}
                alt="MLC Mitra"
                className="h-7 w-auto object-contain"
              />
            </div>
            <div className="min-w-0">
              <p className="truncate font-display text-xs font-bold tracking-wide text-white">
                MLC VOTER PORTAL
              </p>
              <p className="truncate text-[10px] font-medium text-accentPink-light">
                Telangana MLC
              </p>
            </div>
          </div>
        )}
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          className="hidden rounded-lg p-1.5 text-white/70 hover:bg-white/10 hover:text-white lg:inline-flex"
          aria-label="Toggle sidebar"
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="rounded-lg p-1.5 text-white/70 hover:bg-white/10 hover:text-white lg:hidden"
          aria-label="Close menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-2.5 py-4">
        {USER_NAV_ITEMS.map(renderNavItem)}

        {visibleAdminItems.length > 0 && (
          <div className="pt-4">
            {!collapsed && (
              <p className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-widest text-white/45">
                {t.navAdminGroup}
              </p>
            )}
            <div className="space-y-1">{visibleAdminItems.map(renderNavItem)}</div>
          </div>
        )}

        {user && (
          <div className="pt-3">
            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-red-300 transition-colors hover:bg-red-500/15 hover:text-red-200"
              title={collapsed ? t.logout : undefined}
            >
              <LogOut className="h-4 w-4 shrink-0" />
              {!collapsed && <span>{t.logout}</span>}
            </button>
          </div>
        )}
      </nav>

      <div className="border-t border-white/10 bg-navy-950/60 px-4 py-4">
        {collapsed ? (
          <p className="text-center font-display text-xs font-extrabold text-accentPink">DVR</p>
        ) : (
          <div>
            <p className="font-display text-xs font-extrabold tracking-widest text-accentPink">
              TEAM DVR
            </p>
            <p className="mt-0.5 text-[11px] leading-snug text-white/75">
              Developed under the guidance of Depa Venkat Reddy.
            </p>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "hidden shrink-0 transition-all duration-200 lg:block",
          collapsed ? "w-[72px]" : "w-64"
        )}
      >
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-navy-950/70 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw]">{sidebarContent}</aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col pink-blue-soft-bg">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-pink-200/50 bg-white/85 px-4 backdrop-blur-md dark:border-white/10 dark:bg-navy-950/80 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg border border-border p-2 text-foreground hover:bg-muted lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-display text-sm font-bold text-navy-900 dark:text-white sm:text-base">
                  {t.portalTitle}
                </span>
                <Badge variant="success" className="hidden md:inline-flex">
                  {isLocalMode ? "Official 2026 Catalog" : "Supabase Live"}
                </Badge>
              </div>
              <p className="text-[11px] text-muted-foreground">
                {t.coverage}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <LanguageToggle />
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </Button>

            {user ? (
              <button
                type="button"
                onClick={() => navigate("/profile")}
                className="flex items-center gap-2 rounded-lg border border-border bg-card px-2.5 py-1.5 text-left hover:bg-muted"
              >
                <UserCircle className="h-5 w-5 text-accentPink" />
                <div className="hidden sm:block">
                  <p className="text-xs font-semibold leading-none">{user.full_name}</p>
                  <p className="mt-0.5 text-[10px] text-muted-foreground">{roleBadgeLabel}</p>
                </div>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <Badge variant="success" className="hidden sm:inline-flex">
                  Free Public Access
                </Badge>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigate("/login")}
                  className="text-xs"
                >
                  <Lock className="h-3.5 w-3.5 text-accentPink" />
                  <span className="hidden sm:inline">Admin Login</span>
                </Button>
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6">
          <div className="mx-auto max-w-6xl animate-fade-up">
            <Outlet />
          </div>
        </main>

        <PortalFooter />
      </div>
    </div>
  );
}
