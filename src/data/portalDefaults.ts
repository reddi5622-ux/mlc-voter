import type {
  AuditLog,
  DataSource,
  ImportJob,
  PortalSettings,
  UserProfile,
} from "@/types/portal";
import { CEO_TS_MLC_ROLLS_URL } from "@/data/officialMlc2026Catalog";

export const PORTAL_USERS: UserProfile[] = [
  {
    id: "user-super-admin",
    full_name: "Team DVR Lead Admin",
    email: "superadmin@teamdvr.org",
    designation: "Portal Super Administrator",
    department: "TEAM DVR Administration",
    role: "super_admin",
    assigned_districts: [],
    is_active: true,
    last_login_at: "2026-12-04T09:30:00.000Z",
    created_at: "2026-10-01T08:00:00.000Z",
  },
  {
    id: "user-admin",
    full_name: "District Roll Coordinator",
    email: "admin.nalgonda@teamdvr.org",
    designation: "District Electoral Roll Administrator",
    department: "District Coordination Unit",
    role: "administrator",
    assigned_districts: ["dist-wgl", "dist-khm", "dist-nlg"],
    is_active: true,
    last_login_at: "2026-12-03T16:45:00.000Z",
    created_at: "2026-10-15T10:00:00.000Z",
  },
  {
    id: "user-viewer",
    full_name: "Authorized Roll Viewer",
    email: "viewer@teamdvr.org",
    designation: "Authorized Information Viewer",
    department: "Verification Desk",
    role: "authorized_viewer",
    assigned_districts: ["dist-wgl", "dist-khm", "dist-nlg"],
    is_active: true,
    last_login_at: "2026-12-02T11:20:00.000Z",
    created_at: "2026-11-01T09:00:00.000Z",
  },
];

export const OFFICIAL_DATA_SOURCES: DataSource[] = [
  {
    id: "src-ceo-ts-mlc-2026",
    name: "CEO Telangana MLC 2026 Graduate Rolls (Warangal–Khammam–Nalgonda)",
    source_type: "ceo_telangana_portal",
    base_url: CEO_TS_MLC_ROLLS_URL,
    district_id: null,
    publication_cycle: "2026 Graduate MLC Electoral Rolls (CON_003)",
    is_active: true,
    requires_manual_download: true,
    compliance_notes:
      "894 official polling stations & mandals synced from CEO Telangana Rolls.aspx. Individual PDF downloads require entering the official Verification Code directly on ceotserms2.telangana.gov.in before uploading into this portal.",
    last_checked_at: "2026-12-04T00:00:00.000Z",
  },
  {
    id: "src-ceo-ts-mlc-search",
    name: "CEO Telangana Official MLC Voter Search Portal",
    source_type: "ceo_telangana_portal",
    base_url: "https://ceotserms2.telangana.gov.in/MLC_search/Search.aspx",
    district_id: null,
    publication_cycle: "2026 Graduate MLC Search",
    is_active: true,
    requires_manual_download: true,
    compliance_notes:
      "Official CEO Telangana graduate voter lookup portal. Always complete official site verification directly.",
    last_checked_at: "2026-12-04T00:00:00.000Z",
  },
  {
    id: "src-eci",
    name: "Election Commission of India Voters Service Portal",
    source_type: "eci_official_roll",
    base_url: "https://voters.eci.gov.in/",
    district_id: null,
    publication_cycle: "Official Summary Revision",
    is_active: true,
    requires_manual_download: true,
    compliance_notes: "Authorized reference portal for public official electoral roll publications.",
    last_checked_at: "2026-12-04T00:00:00.000Z",
  },
];

export const INITIAL_IMPORT_JOBS: ImportJob[] = [];

export const INITIAL_AUDIT_LOGS: AuditLog[] = [
  {
    id: "log-init-1",
    actor_id: "user-super-admin",
    actor_email: "superadmin@teamdvr.org",
    actor_role: "super_admin",
    action: "OFFICIAL_CATALOG_SYNCED",
    resource_type: "polling_stations",
    resource_id: "CON_003",
    district_id: null,
    metadata: {
      source: CEO_TS_MLC_ROLLS_URL,
      districts: 3,
      mandals: 232,
      polling_stations: 894,
    },
    created_at: "2026-12-04T00:00:00.000Z",
  },
];

export const DEFAULT_SETTINGS: PortalSettings = {
  outdated_warning_days: 90,
  max_rows_per_page: 50,
  rate_limit_per_minute: 120,
  data_retention_days: 365,
  allow_bulk_export: false,
  official_portal_url: CEO_TS_MLC_ROLLS_URL,
};

