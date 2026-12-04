export type UserRole = "super_admin" | "administrator" | "authorized_viewer";

export type ImportStatusType =
  | "pending"
  | "not_started"
  | "in_progress"
  | "completed"
  | "verified"
  | "failed";

export type ImportJobStatus =
  | "uploaded"
  | "parsing"
  | "preview_ready"
  | "importing"
  | "completed"
  | "failed"
  | "cancelled";

export interface UserProfile {
  id: string;
  full_name: string;
  email: string;
  designation: string;
  department: string;
  role: UserRole;
  assigned_districts: string[];
  is_active: boolean;
  last_login_at: string | null;
  created_at: string;
}

export interface District {
  id: string;
  name: string;
  code: string;
  constituency_name: string;
  total_mandals: number;
  total_polling_stations: number;
  total_parts: number;
  official_data_available: boolean;
  import_status: ImportStatusType;
  last_synced_at: string | null;
  source_reference: string | null;
  is_demo?: boolean;
}

export interface Mandal {
  id: string;
  district_id: string;
  name: string;
  code: string;
  is_verified_official: boolean;
  source_reference: string | null;
  official_pdf_url?: string;
  is_demo?: boolean;
}

export interface PollingStation {
  id: string;
  district_id: string;
  mandal_id: string;
  ps_number: string;
  ps_name: string;
  location_address: string | null;
  is_verified_official: boolean;
  source_reference: string | null;
  official_pdf_url?: string;
  is_demo?: boolean;
}

export interface ElectoralPart {
  id: string;
  district_id: string;
  mandal_id: string;
  polling_station_id: string;
  part_number: string;
  part_name: string | null;
  publication_date: string | null;
  source_document_ref: string | null;
  official_pdf_url?: string;
  record_count: number;
  last_updated_at: string;
  is_demo?: boolean;
}

export interface VoterRecord {
  id: string;
  district_id: string;
  mandal_id: string;
  polling_station_id: string;
  part_id: string;
  serial_number: number;
  voter_name: string;
  age: number | null;
  gender: "Male" | "Female" | "Other" | "Third Gender" | null;
  house_number: string | null;
  part_number: string;
  ps_number: string;
  district_name: string;
  mandal_name: string;
  source_document_ref: string;
  publication_date: string;
  last_updated_at: string;
  record_hash: string;
  is_demo: boolean;
}

export interface DataSource {
  id: string;
  name: string;
  source_type:
    | "ceo_telangana_portal"
    | "eci_official_roll"
    | "district_collector_gazette"
    | "manual_official_upload";
  base_url: string;
  district_id: string | null;
  publication_cycle: string | null;
  is_active: boolean;
  requires_manual_download: boolean;
  compliance_notes: string;
  last_checked_at: string | null;
}

export interface ImportJob {
  id: string;
  file_name: string;
  file_format: "pdf" | "csv" | "xlsx" | "xls";
  file_size_bytes: number;
  district_id: string;
  mandal_id: string | null;
  polling_station_id: string | null;
  part_number: string | null;
  source_document_ref: string;
  publication_date: string;
  status: ImportJobStatus;
  total_rows: number;
  valid_rows: number;
  duplicate_rows: number;
  invalid_rows: number;
  imported_rows: number;
  used_ocr: boolean;
  error_summary: string | null;
  uploaded_by: string | null;
  uploaded_by_email?: string;
  created_at: string;
  completed_at: string | null;
}

export interface AuditLog {
  id: string;
  actor_id: string | null;
  actor_email: string | null;
  actor_role: string | null;
  action: string;
  resource_type: string;
  resource_id: string | null;
  district_id: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface PortalSettings {
  outdated_warning_days: number;
  max_rows_per_page: number;
  rate_limit_per_minute: number;
  data_retention_days: number;
  allow_bulk_export: boolean;
  official_portal_url: string;
}

export interface ParsedImportRow {
  rowNumber: number;
  serial_number: number | null;
  voter_name: string;
  age: number | null;
  gender: "Male" | "Female" | "Other" | "Third Gender" | null;
  house_number: string | null;
  part_number: string;
  ps_number: string;
  record_hash: string;
  status: "valid" | "duplicate" | "invalid";
  issues: string[];
}

