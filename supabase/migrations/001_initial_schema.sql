-- ============================================================================
-- MLC VOTER INFORMATION PORTAL - TELANGANA
-- Developed by TEAM DVR under the guidance of Sri Depa Venkat Reddy
-- Migration 001: Core Schema, Tables, Constraints, and Indexes
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Custom enums
DO $$ BEGIN
  CREATE TYPE public.app_role AS ENUM ('super_admin', 'administrator', 'authorized_viewer');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.import_status_type AS ENUM ('pending', 'not_started', 'in_progress', 'completed', 'verified', 'failed');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.import_job_status AS ENUM ('uploaded', 'parsing', 'preview_ready', 'importing', 'completed', 'failed', 'cancelled');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- 1. Profiles
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  designation TEXT DEFAULT 'Portal User',
  department TEXT DEFAULT 'Electoral Roll Administration',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  last_login_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. User Roles
CREATE TABLE IF NOT EXISTS public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role public.app_role NOT NULL DEFAULT 'authorized_viewer',
  assigned_districts UUID[] DEFAULT '{}',
  assigned_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id)
);

-- 3. Districts (Warangal, Khammam, Nalgonda Graduate MLC Districts)
CREATE TABLE IF NOT EXISTS public.districts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  code TEXT NOT NULL UNIQUE,
  constituency_name TEXT NOT NULL DEFAULT 'Warangal-Khammam-Nalgonda Graduates MLC',
  total_mandals INTEGER NOT NULL DEFAULT 0,
  total_polling_stations INTEGER NOT NULL DEFAULT 0,
  total_parts INTEGER NOT NULL DEFAULT 0,
  official_data_available BOOLEAN NOT NULL DEFAULT FALSE,
  import_status public.import_status_type NOT NULL DEFAULT 'not_started',
  last_synced_at TIMESTAMPTZ,
  source_reference TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Mandals
CREATE TABLE IF NOT EXISTS public.mandals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  district_id UUID NOT NULL REFERENCES public.districts(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  code TEXT NOT NULL,
  is_verified_official BOOLEAN NOT NULL DEFAULT FALSE,
  source_reference TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (district_id, name),
  UNIQUE (district_id, code)
);

-- 5. Polling Stations
CREATE TABLE IF NOT EXISTS public.polling_stations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  district_id UUID NOT NULL REFERENCES public.districts(id) ON DELETE CASCADE,
  mandal_id UUID NOT NULL REFERENCES public.mandals(id) ON DELETE CASCADE,
  ps_number TEXT NOT NULL,
  ps_name TEXT NOT NULL,
  location_address TEXT,
  is_verified_official BOOLEAN NOT NULL DEFAULT FALSE,
  source_reference TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (mandal_id, ps_number)
);

-- 6. Electoral Parts
CREATE TABLE IF NOT EXISTS public.electoral_parts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  district_id UUID NOT NULL REFERENCES public.districts(id) ON DELETE CASCADE,
  mandal_id UUID NOT NULL REFERENCES public.mandals(id) ON DELETE CASCADE,
  polling_station_id UUID NOT NULL REFERENCES public.polling_stations(id) ON DELETE CASCADE,
  part_number TEXT NOT NULL,
  part_name TEXT,
  publication_date DATE,
  source_document_ref TEXT,
  record_count INTEGER NOT NULL DEFAULT 0,
  last_updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (polling_station_id, part_number)
);

-- 7. Data Sources
CREATE TABLE IF NOT EXISTS public.data_sources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  source_type TEXT NOT NULL CHECK (source_type IN ('ceo_telangana_portal', 'eci_official_roll', 'district_collector_gazette', 'manual_official_upload')),
  base_url TEXT NOT NULL,
  district_id UUID REFERENCES public.districts(id) ON DELETE SET NULL,
  publication_cycle TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  requires_manual_download BOOLEAN NOT NULL DEFAULT TRUE,
  compliance_notes TEXT DEFAULT 'Official public source only. No CAPTCHA or authentication bypass permitted.',
  last_checked_at TIMESTAMPTZ,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Import Jobs
CREATE TABLE IF NOT EXISTS public.import_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  file_name TEXT NOT NULL,
  file_format TEXT NOT NULL CHECK (file_format IN ('pdf', 'csv', 'xlsx', 'xls')),
  file_size_bytes BIGINT NOT NULL DEFAULT 0,
  district_id UUID NOT NULL REFERENCES public.districts(id) ON DELETE RESTRICT,
  mandal_id UUID REFERENCES public.mandals(id) ON DELETE SET NULL,
  polling_station_id UUID REFERENCES public.polling_stations(id) ON DELETE SET NULL,
  part_number TEXT,
  source_document_ref TEXT NOT NULL,
  publication_date DATE NOT NULL,
  data_source_id UUID REFERENCES public.data_sources(id) ON DELETE SET NULL,
  status public.import_job_status NOT NULL DEFAULT 'uploaded',
  total_rows INTEGER NOT NULL DEFAULT 0,
  valid_rows INTEGER NOT NULL DEFAULT 0,
  duplicate_rows INTEGER NOT NULL DEFAULT 0,
  invalid_rows INTEGER NOT NULL DEFAULT 0,
  imported_rows INTEGER NOT NULL DEFAULT 0,
  used_ocr BOOLEAN NOT NULL DEFAULT FALSE,
  error_summary TEXT,
  uploaded_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  confirmed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

-- 9. Electoral Roll Records (Strict official fields only; no targeting/persuasion data)
CREATE TABLE IF NOT EXISTS public.electoral_roll_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  district_id UUID NOT NULL REFERENCES public.districts(id) ON DELETE CASCADE,
  mandal_id UUID NOT NULL REFERENCES public.mandals(id) ON DELETE CASCADE,
  polling_station_id UUID NOT NULL REFERENCES public.polling_stations(id) ON DELETE CASCADE,
  part_id UUID NOT NULL REFERENCES public.electoral_parts(id) ON DELETE CASCADE,
  serial_number INTEGER NOT NULL CHECK (serial_number > 0),
  voter_name TEXT NOT NULL,
  age INTEGER CHECK (age IS NULL OR (age >= 18 AND age <= 125)),
  gender TEXT CHECK (gender IS NULL OR gender IN ('Male', 'Female', 'Other', 'Third Gender')),
  house_number TEXT,
  part_number TEXT NOT NULL,
  ps_number TEXT NOT NULL,
  source_document_ref TEXT NOT NULL,
  publication_date DATE NOT NULL,
  import_job_id UUID REFERENCES public.import_jobs(id) ON DELETE SET NULL,
  record_hash TEXT NOT NULL,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  last_updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (part_id, serial_number),
  UNIQUE (record_hash)
);

-- 10. Import Logs
CREATE TABLE IF NOT EXISTS public.import_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  import_job_id UUID NOT NULL REFERENCES public.import_jobs(id) ON DELETE CASCADE,
  level TEXT NOT NULL CHECK (level IN ('info', 'warning', 'error')),
  row_number INTEGER,
  message TEXT NOT NULL,
  details JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. Audit Logs
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  actor_email TEXT,
  actor_role TEXT,
  action TEXT NOT NULL,
  resource_type TEXT NOT NULL,
  resource_id TEXT,
  district_id UUID REFERENCES public.districts(id) ON DELETE SET NULL,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. Application Settings
CREATE TABLE IF NOT EXISTS public.application_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  setting_key TEXT NOT NULL UNIQUE,
  setting_value JSONB NOT NULL,
  description TEXT,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Performance & Lookup Indexes
CREATE INDEX IF NOT EXISTS idx_mandals_district ON public.mandals(district_id);
CREATE INDEX IF NOT EXISTS idx_ps_mandal ON public.polling_stations(mandal_id);
CREATE INDEX IF NOT EXISTS idx_ps_district ON public.polling_stations(district_id);
CREATE INDEX IF NOT EXISTS idx_parts_ps ON public.electoral_parts(polling_station_id);
CREATE INDEX IF NOT EXISTS idx_parts_district ON public.electoral_parts(district_id);
CREATE INDEX IF NOT EXISTS idx_records_hierarchy ON public.electoral_roll_records(district_id, mandal_id, polling_station_id, part_id);
CREATE INDEX IF NOT EXISTS idx_records_serial ON public.electoral_roll_records(part_id, serial_number);
CREATE INDEX IF NOT EXISTS idx_records_name ON public.electoral_roll_records USING gin (to_tsvector('simple', voter_name));
CREATE INDEX IF NOT EXISTS idx_import_jobs_district ON public.import_jobs(district_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON public.audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_actor ON public.audit_logs(actor_id, created_at DESC);

