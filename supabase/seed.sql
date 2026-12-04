-- ============================================================================
-- MLC VOTER INFORMATION PORTAL - TELANGANA
-- Seed Data: Initial 3 Telangana Graduate MLC Districts & Default Settings
-- Note: No fictional mandal, polling station, or voter records are seeded as official data.
-- ============================================================================
INSERT INTO public.districts (
    name,
    code,
    constituency_name,
    total_mandals,
    total_polling_stations,
    total_parts,
    official_data_available,
    import_status,
    source_reference
  )
VALUES (
    'Warangal',
    'WGL',
    'Warangal-Khammam-Nalgonda Graduates MLC',
    0,
    0,
    0,
    FALSE,
    'not_started',
    'Awaiting Official CEO Telangana Roll Import'
  ),
  (
    'Khammam',
    'KHM',
    'Warangal-Khammam-Nalgonda Graduates MLC',
    0,
    0,
    0,
    FALSE,
    'not_started',
    'Awaiting Official CEO Telangana Roll Import'
  ),
  (
    'Nalgonda',
    'NLG',
    'Warangal-Khammam-Nalgonda Graduates MLC',
    0,
    0,
    0,
    FALSE,
    'not_started',
    'Awaiting Official CEO Telangana Roll Import'
  ) ON CONFLICT (code) DO NOTHING;
INSERT INTO public.data_sources (
    name,
    source_type,
    base_url,
    publication_cycle,
    is_active,
    requires_manual_download,
    compliance_notes
  )
VALUES (
    'CEO Telangana MLC 2026 Graduate Rolls (Warangal–Khammam–Nalgonda)',
    'ceo_telangana_portal',
    'https://ceotserms2.telangana.gov.in/MLC_ROLLS_2026/graduates/Rolls.aspx',
    '2026 Graduate MLC Electoral Rolls (CON_003)',
    TRUE,
    TRUE,
    'Download official PDF rolls manually from ceotserms2.telangana.gov.in after completing official portal verification code. Automated CAPTCHA bypass is strictly prohibited.'
  ),
  (
    'CEO Telangana Official MLC Voter Search Portal',
    'ceo_telangana_portal',
    'https://ceotserms2.telangana.gov.in/MLC_search/Search.aspx',
    '2026 Graduate MLC Search',
    TRUE,
    TRUE,
    'Official CEO Telangana graduate voter lookup portal.'
  ),
  (
    'ECI Official Voters Service Portal',
    'eci_official_roll',
    'https://voters.eci.gov.in/',
    'Special Summary Revision',
    TRUE,
    TRUE,
    'Official source reference for verified electoral roll publications only.'
  ) ON CONFLICT DO NOTHING;
INSERT INTO public.application_settings (setting_key, setting_value, description)
VALUES (
    'portal_identity',
    '{"name": "MLC VOTER INFORMATION PORTAL – TELANGANA", "developed_by": "TEAM DVR", "guidance": "Sri Depa Venkat Reddy", "independent_disclaimer": true}'::jsonb,
    'Portal branding and independence attribution'
  ),
  (
    'security_policy',
    '{"max_rows_per_page": 50, "rate_limit_per_minute": 120, "allow_bulk_export": false, "data_retention_days": 365, "outdated_warning_days": 90}'::jsonb,
    'Privacy, anti-bulk-extraction, and retention thresholds'
  ) ON CONFLICT (setting_key) DO NOTHING;