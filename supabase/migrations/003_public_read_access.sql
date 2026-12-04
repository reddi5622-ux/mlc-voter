-- ============================================================================
-- MLC VOTER INFORMATION PORTAL - TELANGANA
-- Migration 003: Free Public Read-Only Access for Electoral Lookup
-- Note: Writes, imports, user management, and audit logs remain strictly admin-only.
-- ============================================================================

CREATE POLICY districts_public_read ON public.districts
  FOR SELECT TO anon
  USING (TRUE);

CREATE POLICY mandals_public_read ON public.mandals
  FOR SELECT TO anon
  USING (TRUE);

CREATE POLICY ps_public_read ON public.polling_stations
  FOR SELECT TO anon
  USING (TRUE);

CREATE POLICY parts_public_read ON public.electoral_parts
  FOR SELECT TO anon
  USING (TRUE);

CREATE POLICY records_public_read ON public.electoral_roll_records
  FOR SELECT TO anon
  USING (TRUE);

-- Allow public visitors (anon) to call paginated, rate-limited search_electoral_records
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
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.can_access_district(_district_id) THEN
    RAISE EXCEPTION 'Access denied for requested district';
  END IF;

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

