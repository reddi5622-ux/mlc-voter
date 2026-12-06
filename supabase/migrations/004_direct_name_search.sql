-- ============================================================================
-- MLC VOTER INFORMATION PORTAL - TELANGANA
-- Migration 004: Direct Voter Name Search (Avoids Browsing Full Voter Lists)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.search_voters_by_name(
    _name_query TEXT,
    _district_id UUID DEFAULT NULL,
    _page INTEGER DEFAULT 1,
    _page_size INTEGER DEFAULT 25
  ) RETURNS TABLE (
    id UUID,
    serial_number INTEGER,
    voter_name TEXT,
    age INTEGER,
    gender TEXT,
    house_number TEXT,
    part_number TEXT,
    ps_number TEXT,
    ps_name TEXT,
    ps_location TEXT,
    district_name TEXT,
    mandal_name TEXT,
    source_document_ref TEXT,
    publication_date DATE,
    last_updated_at TIMESTAMPTZ,
    total_count BIGINT
  ) LANGUAGE plpgsql SECURITY INVOKER
SET search_path = public AS $$
DECLARE v_safe_limit INTEGER := LEAST(GREATEST(COALESCE(_page_size, 25), 1), 50);
v_safe_offset INTEGER := (GREATEST(COALESCE(_page, 1), 1) - 1) * v_safe_limit;
v_clean_query TEXT := trim(COALESCE(_name_query, ''));
BEGIN IF length(v_clean_query) < 2 THEN RAISE EXCEPTION 'Please enter at least 2 characters of the voter name.';
END IF;
IF auth.uid() IS NOT NULL
AND _district_id IS NOT NULL
AND NOT public.can_access_district(_district_id) THEN RAISE EXCEPTION 'Access denied for requested district';
END IF;
RETURN QUERY
SELECT r.id,
  r.serial_number,
  r.voter_name,
  r.age,
  r.gender,
  r.house_number,
  r.part_number,
  r.ps_number,
  ps.ps_name,
  ps.location_address AS ps_location,
  d.name AS district_name,
  m.name AS mandal_name,
  r.source_document_ref,
  r.publication_date,
  r.last_updated_at,
  COUNT(*) OVER() AS total_count
FROM public.electoral_roll_records r
  JOIN public.districts d ON d.id = r.district_id
  JOIN public.mandals m ON m.id = r.mandal_id
  JOIN public.polling_stations ps ON ps.id = r.polling_station_id
WHERE (
    _district_id IS NULL
    OR r.district_id = _district_id
  )
  AND r.voter_name ILIKE '%' || v_clean_query || '%'
ORDER BY r.voter_name ASC,
  r.serial_number ASC
LIMIT v_safe_limit OFFSET v_safe_offset;
END;
$$;