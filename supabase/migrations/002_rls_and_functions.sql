-- ============================================================================
-- MLC VOTER INFORMATION PORTAL - TELANGANA
-- Migration 002: Triggers, Helper Functions, Rate-Limited Search RPC & RLS
-- ============================================================================

-- Updated-at trigger helper
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_profiles_updated_at BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
CREATE TRIGGER trg_user_roles_updated_at BEFORE UPDATE ON public.user_roles
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
CREATE TRIGGER trg_districts_updated_at BEFORE UPDATE ON public.districts
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
CREATE TRIGGER trg_mandals_updated_at BEFORE UPDATE ON public.mandals
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
CREATE TRIGGER trg_ps_updated_at BEFORE UPDATE ON public.polling_stations
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
CREATE TRIGGER trg_data_sources_updated_at BEFORE UPDATE ON public.data_sources
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- Automatically provision profile & default authorized_viewer role on auth signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', split_part(NEW.email, '@', 1)),
    NEW.email
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'authorized_viewer')
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Role & District permission helpers (SECURITY DEFINER to avoid recursive RLS)
CREATE OR REPLACE FUNCTION public.get_current_user_role()
RETURNS public.app_role
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT ur.role
  FROM public.user_roles ur
  JOIN public.profiles p ON p.id = ur.user_id
  WHERE ur.user_id = auth.uid() AND p.is_active = TRUE
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.has_role(_role public.app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(public.get_current_user_role() = _role, FALSE);
$$;

CREATE OR REPLACE FUNCTION public.is_admin_or_above()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(public.get_current_user_role() IN ('super_admin', 'administrator'), FALSE);
$$;

CREATE OR REPLACE FUNCTION public.can_access_district(_district_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT CASE
    WHEN public.get_current_user_role() = 'super_admin' THEN TRUE
    WHEN public.get_current_user_role() IS NULL THEN FALSE
    ELSE EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid()
        AND (
          ur.assigned_districts IS NULL
          OR array_length(ur.assigned_districts, 1) IS NULL
          OR _district_id = ANY(ur.assigned_districts)
        )
    )
  END;
$$;

-- Audit logging RPC
CREATE OR REPLACE FUNCTION public.log_audit_event(
  _action TEXT,
  _resource_type TEXT,
  _resource_id TEXT DEFAULT NULL,
  _district_id UUID DEFAULT NULL,
  _metadata JSONB DEFAULT '{}'::jsonb
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_id UUID;
  v_email TEXT;
  v_role TEXT;
BEGIN
  SELECT p.email, ur.role::text
  INTO v_email, v_role
  FROM public.profiles p
  LEFT JOIN public.user_roles ur ON ur.user_id = p.id
  WHERE p.id = auth.uid();

  INSERT INTO public.audit_logs (
    actor_id, actor_email, actor_role, action, resource_type, resource_id, district_id, metadata
  ) VALUES (
    auth.uid(), v_email, v_role, _action, _resource_type, _resource_id, _district_id, COALESCE(_metadata, '{}'::jsonb)
  )
  RETURNING id INTO v_id;

  RETURN v_id;
END;
$$;

-- Rate-limited, paginated electoral record lookup RPC (prevents unrestricted bulk extraction)
CREATE OR REPLACE FUNCTION public.search_electoral_records(
  _district_id UUID,
  _mandal_id UUID,
  _polling_station_id UUID,
  _part_id UUID,
  _name_query TEXT DEFAULT NULL,
  _serial_number INTEGER DEFAULT NULL,
  _gender TEXT DEFAULT NULL,
  _page INTEGER DEFAULT 1,
  _page_size INTEGER DEFAULT 25
)
RETURNS TABLE (
  id UUID,
  serial_number INTEGER,
  voter_name TEXT,
  age INTEGER,
  gender TEXT,
  house_number TEXT,
  part_number TEXT,
  ps_number TEXT,
  district_name TEXT,
  mandal_name TEXT,
  source_document_ref TEXT,
  publication_date DATE,
  last_updated_at TIMESTAMPTZ,
  is_demo BOOLEAN,
  total_count BIGINT
)
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_safe_limit INTEGER := LEAST(GREATEST(COALESCE(_page_size, 25), 1), 50);
  v_safe_offset INTEGER := (GREATEST(COALESCE(_page, 1), 1) - 1) * v_safe_limit;
  v_recent_queries INTEGER;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF NOT public.can_access_district(_district_id) THEN
    RAISE EXCEPTION 'Access denied for requested district';
  END IF;

  -- Simple per-user sliding window rate limit (max 120 searches per minute)
  SELECT COUNT(*) INTO v_recent_queries
  FROM public.audit_logs
  WHERE actor_id = auth.uid()
    AND action = 'VOTER_SEARCH'
    AND created_at > NOW() - INTERVAL '1 minute';

  IF v_recent_queries > 120 THEN
    RAISE EXCEPTION 'Rate limit exceeded. Please wait before performing additional searches.';
  END IF;

  PERFORM public.log_audit_event(
    'VOTER_SEARCH',
    'electoral_roll_records',
    _part_id::text,
    _district_id,
    jsonb_build_object('mandal_id', _mandal_id, 'polling_station_id', _polling_station_id, 'page', _page)
  );

  RETURN QUERY
  SELECT
    r.id,
    r.serial_number,
    r.voter_name,
    r.age,
    r.gender,
    r.house_number,
    r.part_number,
    r.ps_number,
    d.name AS district_name,
    m.name AS mandal_name,
    r.source_document_ref,
    r.publication_date,
    r.last_updated_at,
    r.is_demo,
    COUNT(*) OVER() AS total_count
  FROM public.electoral_roll_records r
  JOIN public.districts d ON d.id = r.district_id
  JOIN public.mandals m ON m.id = r.mandal_id
  WHERE r.district_id = _district_id
    AND r.mandal_id = _mandal_id
    AND r.polling_station_id = _polling_station_id
    AND r.part_id = _part_id
    AND (_serial_number IS NULL OR r.serial_number = _serial_number)
    AND (_gender IS NULL OR _gender = 'ALL' OR r.gender = _gender)
    AND (
      _name_query IS NULL
      OR length(trim(_name_query)) = 0
      OR r.voter_name ILIKE '%' || trim(_name_query) || '%'
    )
  ORDER BY r.serial_number ASC
  LIMIT v_safe_limit
  OFFSET v_safe_offset;
END;
$$;

-- Enable Row Level Security on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.districts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mandals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.polling_stations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.electoral_parts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.electoral_roll_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.data_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.import_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.import_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.application_settings ENABLE ROW LEVEL SECURITY;

-- Profiles Policies
CREATE POLICY profiles_select_own_or_admin ON public.profiles
  FOR SELECT TO authenticated
  USING (id = auth.uid() OR public.has_role('super_admin'));

CREATE POLICY profiles_update_own_or_admin ON public.profiles
  FOR UPDATE TO authenticated
  USING (id = auth.uid() OR public.has_role('super_admin'))
  WITH CHECK (id = auth.uid() OR public.has_role('super_admin'));

-- User Roles Policies
CREATE POLICY user_roles_select_own_or_admin ON public.user_roles
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.has_role('super_admin'));

CREATE POLICY user_roles_manage_super_admin ON public.user_roles
  FOR ALL TO authenticated
  USING (public.has_role('super_admin'))
  WITH CHECK (public.has_role('super_admin'));

-- Districts Policies
CREATE POLICY districts_select_permitted ON public.districts
  FOR SELECT TO authenticated
  USING (public.can_access_district(id));

CREATE POLICY districts_modify_admin ON public.districts
  FOR ALL TO authenticated
  USING (public.is_admin_or_above() AND public.can_access_district(id))
  WITH CHECK (public.is_admin_or_above());

-- Mandals Policies
CREATE POLICY mandals_select_permitted ON public.mandals
  FOR SELECT TO authenticated
  USING (public.can_access_district(district_id));

CREATE POLICY mandals_modify_admin ON public.mandals
  FOR ALL TO authenticated
  USING (public.is_admin_or_above() AND public.can_access_district(district_id))
  WITH CHECK (public.is_admin_or_above() AND public.can_access_district(district_id));

-- Polling Stations Policies
CREATE POLICY ps_select_permitted ON public.polling_stations
  FOR SELECT TO authenticated
  USING (public.can_access_district(district_id));

CREATE POLICY ps_modify_admin ON public.polling_stations
  FOR ALL TO authenticated
  USING (public.is_admin_or_above() AND public.can_access_district(district_id))
  WITH CHECK (public.is_admin_or_above() AND public.can_access_district(district_id));

-- Electoral Parts Policies
CREATE POLICY parts_select_permitted ON public.electoral_parts
  FOR SELECT TO authenticated
  USING (public.can_access_district(district_id));

CREATE POLICY parts_modify_admin ON public.electoral_parts
  FOR ALL TO authenticated
  USING (public.is_admin_or_above() AND public.can_access_district(district_id))
  WITH CHECK (public.is_admin_or_above() AND public.can_access_district(district_id));

-- Electoral Roll Records Policies
CREATE POLICY records_select_permitted ON public.electoral_roll_records
  FOR SELECT TO authenticated
  USING (public.can_access_district(district_id));

CREATE POLICY records_insert_admin ON public.electoral_roll_records
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin_or_above() AND public.can_access_district(district_id));

CREATE POLICY records_update_admin ON public.electoral_roll_records
  FOR UPDATE TO authenticated
  USING (public.is_admin_or_above() AND public.can_access_district(district_id))
  WITH CHECK (public.is_admin_or_above() AND public.can_access_district(district_id));

CREATE POLICY records_delete_super_admin ON public.electoral_roll_records
  FOR DELETE TO authenticated
  USING (public.has_role('super_admin'));

-- Data Sources Policies
CREATE POLICY data_sources_select_auth ON public.data_sources
  FOR SELECT TO authenticated
  USING (TRUE);

CREATE POLICY data_sources_manage_super_admin ON public.data_sources
  FOR ALL TO authenticated
  USING (public.has_role('super_admin'))
  WITH CHECK (public.has_role('super_admin'));

-- Import Jobs & Logs Policies
CREATE POLICY import_jobs_admin ON public.import_jobs
  FOR ALL TO authenticated
  USING (public.is_admin_or_above() AND public.can_access_district(district_id))
  WITH CHECK (public.is_admin_or_above() AND public.can_access_district(district_id));

CREATE POLICY import_logs_admin ON public.import_logs
  FOR ALL TO authenticated
  USING (public.is_admin_or_above())
  WITH CHECK (public.is_admin_or_above());

-- Audit Logs Policies (Append via RPC, read by Admin/Super Admin)
CREATE POLICY audit_logs_select_admin ON public.audit_logs
  FOR SELECT TO authenticated
  USING (public.is_admin_or_above());

-- Application Settings Policies
CREATE POLICY settings_select_auth ON public.application_settings
  FOR SELECT TO authenticated
  USING (TRUE);

CREATE POLICY settings_manage_super_admin ON public.application_settings
  FOR ALL TO authenticated
  USING (public.has_role('super_admin'))
  WITH CHECK (public.has_role('super_admin'));

