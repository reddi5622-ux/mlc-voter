import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "@/hooks/useAuth";
import { LanguageProvider } from "@/hooks/useLanguage";
import { ThemeProvider } from "@/hooks/useTheme";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { PortalLayout } from "@/layouts/PortalLayout";
import { WelcomePage } from "@/pages/WelcomePage";
import { LoginPage } from "@/pages/LoginPage";
import { ResetPasswordPage } from "@/pages/ResetPasswordPage";
import { DistrictsPage } from "@/pages/DistrictsPage";
import { DistrictHeritagePage } from "@/pages/DistrictHeritagePage";
import { SocialFeedPage } from "@/pages/SocialFeedPage";
import { MandalsPage } from "@/pages/MandalsPage";
import { PollingStationsPage } from "@/pages/PollingStationsPage";
import { PartsPage } from "@/pages/PartsPage";
import { VoterSearchPage } from "@/pages/VoterSearchPage";
import { DataImportPage } from "@/pages/DataImportPage";
import { DataManagementPage } from "@/pages/DataManagementPage";
import { DistrictManagementPage } from "@/pages/DistrictManagementPage";
import { UsersPage } from "@/pages/UsersPage";
import { ActivityLogsPage } from "@/pages/ActivityLogsPage";
import { SettingsPage } from "@/pages/SettingsPage";
import { ProfilePage } from "@/pages/ProfilePage";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
    },
  },
});

export function AppRoutes() {
  return (
    <Routes>
      {/* 1. Premium Welcome / Leadership & Heritage Showcase */}
      <Route path="/" element={<WelcomePage />} />

      {/* Public District Heritage Showcase Pages */}
      <Route path="/heritage/:districtSlug" element={<DistrictHeritagePage />} />

      {/* 2. Authentication */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />

      {/* Public Free Access Portal Routes (No Sign-In Required) */}
      <Route element={<PortalLayout />}>
        {/* Redirect legacy /dashboard route directly to simple Voter Search */}
        <Route path="/dashboard" element={<Navigate to="/voter-search" replace />} />

        {/* Public Electoral Lookup & Catalog */}
        <Route path="/voter-search" element={<VoterSearchPage />} />
        <Route path="/updates" element={<SocialFeedPage />} />
        <Route path="/districts" element={<DistrictsPage />} />
        <Route path="/mandals" element={<MandalsPage />} />
        <Route path="/polling-stations" element={<PollingStationsPage />} />
        <Route path="/parts" element={<PartsPage />} />

        {/* Admin-Only Protected Routes */}
        <Route
          path="/data-import"
          element={
            <ProtectedRoute allowedRoles={["super_admin", "administrator"]}>
              <DataImportPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/data-management"
          element={
            <ProtectedRoute allowedRoles={["super_admin", "administrator"]}>
              <DataManagementPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/district-management"
          element={
            <ProtectedRoute allowedRoles={["super_admin", "administrator"]}>
              <DistrictManagementPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/users"
          element={
            <ProtectedRoute allowedRoles={["super_admin"]}>
              <UsersPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/activity-logs"
          element={
            <ProtectedRoute allowedRoles={["super_admin", "administrator"]}>
              <ActivityLogsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/settings"
          element={
            <ProtectedRoute allowedRoles={["super_admin", "administrator"]}>
              <SettingsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <ProfilePage />
            </ProtectedRoute>
          }
        />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <LanguageProvider>
          <AuthProvider>
            <BrowserRouter basename={import.meta.env.BASE_URL}>
              <AppRoutes />
            </BrowserRouter>
          </AuthProvider>
        </LanguageProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

