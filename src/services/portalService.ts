import type {
  AuditLog,
  DataSource,
  District,
  ElectoralPart,
  ImportJob,
  Mandal,
  PollingStation,
  PortalSettings,
  UserProfile,
  UserRole,
  VoterRecord,
} from "@/types/portal";
import {
  DEFAULT_SETTINGS,
  INITIAL_AUDIT_LOGS,
  INITIAL_IMPORT_JOBS,
  OFFICIAL_DATA_SOURCES,
  PORTAL_USERS,
} from "@/data/portalDefaults";
import {
  OFFICIAL_DISTRICTS,
  OFFICIAL_MANDALS,
  OFFICIAL_PARTS,
  OFFICIAL_POLLING_STATIONS,
} from "@/data/officialMlc2026Catalog";
import { isSupabaseConfigured, supabase } from "@/integrations/supabase/client";

const STORAGE_KEY = "team_dvr_mlc_official_store_v2";

interface PortalStoreState {
  districts: District[];
  mandals: Mandal[];
  pollingStations: PollingStation[];
  parts: ElectoralPart[];
  voters: VoterRecord[];
  users: UserProfile[];
  dataSources: DataSource[];
  importJobs: ImportJob[];
  auditLogs: AuditLog[];
  settings: PortalSettings;
}

function getInitialStore(): PortalStoreState {
  return {
    districts: structuredClone(OFFICIAL_DISTRICTS),
    mandals: structuredClone(OFFICIAL_MANDALS),
    pollingStations: structuredClone(OFFICIAL_POLLING_STATIONS),
    parts: structuredClone(OFFICIAL_PARTS),
    voters: [],
    users: structuredClone(PORTAL_USERS),
    dataSources: structuredClone(OFFICIAL_DATA_SOURCES),
    importJobs: structuredClone(INITIAL_IMPORT_JOBS),
    auditLogs: structuredClone(INITIAL_AUDIT_LOGS),
    settings: structuredClone(DEFAULT_SETTINGS),
  };
}

function loadLocalStore(): PortalStoreState {
  try {
    // Clear legacy v1 demo storage if present
    localStorage.removeItem("team_dvr_mlc_demo_store_v1");
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const init = getInitialStore();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(init));
      return init;
    }
    return JSON.parse(raw) as PortalStoreState;
  } catch {
    return getInitialStore();
  }
}

function saveLocalStore(store: PortalStoreState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // ignore quota issues in restricted environments
  }
}

export function resetPortalStore(): void {
  const init = getInitialStore();
  saveLocalStore(init);
}

// Client-side sliding rate-limit guard (supplements PostgreSQL rate-limiting RPC)
const searchTimestamps: number[] = [];
function assertClientRateLimit(maxPerMinute: number): void {
  const now = Date.now();
  while (searchTimestamps.length > 0 && now - searchTimestamps[0] > 60_000) {
    searchTimestamps.shift();
  }
  if (searchTimestamps.length >= maxPerMinute) {
    throw new Error("Search rate limit reached. Please wait a few seconds before searching again.");
  }
  searchTimestamps.push(now);
}

export interface VoterDetailMatch extends VoterRecord {
  ps_name: string;
  ps_location: string | null;
  official_pdf_url?: string;
}

export const portalService = {
  isLiveBackend(): boolean {
    return isSupabaseConfigured && supabase !== null;
  },

  async logAudit(params: {
    actor: UserProfile | null;
    action: string;
    resource_type: string;
    resource_id?: string | null;
    district_id?: string | null;
    metadata?: Record<string, unknown>;
  }): Promise<void> {
    if (supabase) {
      await supabase.rpc("log_audit_event", {
        _action: params.action,
        _resource_type: params.resource_type,
        _resource_id: params.resource_id ?? null,
        _district_id: params.district_id ?? null,
        _metadata: params.metadata ?? {},
      });
      return;
    }

    const store = loadLocalStore();
    store.auditLogs.unshift({
      id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      actor_id: params.actor?.id ?? null,
      actor_email: params.actor?.email ?? "system",
      actor_role: params.actor?.role ?? "system",
      action: params.action,
      resource_type: params.resource_type,
      resource_id: params.resource_id ?? null,
      district_id: params.district_id ?? null,
      metadata: params.metadata ?? {},
      created_at: new Date().toISOString(),
    });
    saveLocalStore(store);
  },

  async getDistricts(): Promise<District[]> {
    if (supabase) {
      const { data, error } = await supabase
        .from("districts")
        .select("*")
        .order("name", { ascending: true });
      if (error) throw error;
      return (data ?? []) as District[];
    }
    return loadLocalStore().districts;
  },

  async updateDistrict(
    districtId: string,
    updates: Partial<
      Pick<
        District,
        "official_data_available" | "import_status" | "source_reference" | "last_synced_at"
      >
    >,
    actor: UserProfile | null
  ): Promise<void> {
    if (supabase) {
      const { error } = await supabase.from("districts").update(updates).eq("id", districtId);
      if (error) throw error;
    } else {
      const store = loadLocalStore();
      store.districts = store.districts.map((d) =>
        d.id === districtId ? { ...d, ...updates } : d
      );
      saveLocalStore(store);
    }
    await this.logAudit({
      actor,
      action: "DISTRICT_UPDATED",
      resource_type: "districts",
      resource_id: districtId,
      district_id: districtId,
      metadata: updates,
    });
  },

  async getMandals(districtId?: string): Promise<Mandal[]> {
    if (supabase) {
      let query = supabase.from("mandals").select("*").order("name", { ascending: true });
      if (districtId) query = query.eq("district_id", districtId);
      const { data, error } = await query;
      if (error) throw error;
      return (data ?? []) as Mandal[];
    }
    const all = loadLocalStore().mandals;
    return districtId ? all.filter((m) => m.district_id === districtId) : all;
  },

  async createMandal(
    input: {
      district_id: string;
      name: string;
      code: string;
      source_reference: string;
      is_verified_official: boolean;
    },
    actor: UserProfile | null
  ): Promise<Mandal> {
    if (supabase) {
      const { data, error } = await supabase.from("mandals").insert(input).select().single();
      if (error) throw error;
      await this.logAudit({
        actor,
        action: "MANDAL_CREATED",
        resource_type: "mandals",
        resource_id: data.id,
        district_id: input.district_id,
        metadata: input,
      });
      return data as Mandal;
    }
    const store = loadLocalStore();
    const created: Mandal = {
      id: `mdl-${Date.now()}`,
      ...input,
    };
    store.mandals.push(created);
    const dist = store.districts.find((d) => d.id === input.district_id);
    if (dist) dist.total_mandals = store.mandals.filter((m) => m.district_id === dist.id).length;
    saveLocalStore(store);
    await this.logAudit({
      actor,
      action: "MANDAL_CREATED",
      resource_type: "mandals",
      resource_id: created.id,
      district_id: input.district_id,
      metadata: input,
    });
    return created;
  },

  async getPollingStations(mandalId?: string, districtId?: string): Promise<PollingStation[]> {
    if (supabase) {
      let query = supabase
        .from("polling_stations")
        .select("*")
        .order("ps_number", { ascending: true });
      if (mandalId) query = query.eq("mandal_id", mandalId);
      if (districtId) query = query.eq("district_id", districtId);
      const { data, error } = await query;
      if (error) throw error;
      return (data ?? []) as PollingStation[];
    }
    return loadLocalStore().pollingStations.filter((ps) => {
      if (mandalId && ps.mandal_id !== mandalId) return false;
      if (districtId && ps.district_id !== districtId) return false;
      return true;
    });
  },

  async createPollingStation(
    input: {
      district_id: string;
      mandal_id: string;
      ps_number: string;
      ps_name: string;
      location_address: string;
      is_verified_official: boolean;
      source_reference: string;
    },
    actor: UserProfile | null
  ): Promise<PollingStation> {
    if (supabase) {
      const { data, error } = await supabase.from("polling_stations").insert(input).select().single();
      if (error) throw error;
      await this.logAudit({
        actor,
        action: "POLLING_STATION_CREATED",
        resource_type: "polling_stations",
        resource_id: data.id,
        district_id: input.district_id,
        metadata: input,
      });
      return data as PollingStation;
    }
    const store = loadLocalStore();
    const created: PollingStation = {
      id: `ps-${Date.now()}`,
      ...input,
      official_pdf_url: `https://ceotserms2.telangana.gov.in/MLC_ROLLS_2026/graduates/Popuppage.aspx?partNumber=${encodeURIComponent(input.ps_number)}&roll=EnglishMotherRoll&acname=CON_003&acnameeng=C003`,
    };
    store.pollingStations.push(created);
    const dist = store.districts.find((d) => d.id === input.district_id);
    if (dist) dist.total_polling_stations = store.pollingStations.filter((p) => p.district_id === dist.id).length;
    saveLocalStore(store);
    await this.logAudit({
      actor,
      action: "POLLING_STATION_CREATED",
      resource_type: "polling_stations",
      resource_id: created.id,
      district_id: input.district_id,
      metadata: input,
    });
    return created;
  },

  async getParts(pollingStationId?: string, districtId?: string): Promise<ElectoralPart[]> {
    if (supabase) {
      let query = supabase
        .from("electoral_parts")
        .select("*")
        .order("part_number", { ascending: true });
      if (pollingStationId) query = query.eq("polling_station_id", pollingStationId);
      if (districtId) query = query.eq("district_id", districtId);
      const { data, error } = await query;
      if (error) throw error;
      return (data ?? []) as ElectoralPart[];
    }
    return loadLocalStore().parts.filter((part) => {
      if (pollingStationId && part.polling_station_id !== pollingStationId) return false;
      if (districtId && part.district_id !== districtId) return false;
      return true;
    });
  },

  async searchVoters(params: {
    districtId: string;
    mandalId: string;
    pollingStationId: string;
    partId: string;
    nameQuery?: string;
    serialNumber?: number | null;
    gender?: string;
    sortBy?: "serial_number" | "voter_name" | "age";
    sortDir?: "asc" | "desc";
    page: number;
    pageSize: number;
    actor: UserProfile | null;
  }): Promise<{ records: VoterRecord[]; totalCount: number }> {
    const settings = await this.getSettings();
    assertClientRateLimit(settings.rate_limit_per_minute);
    const safePageSize = Math.min(Math.max(params.pageSize, 1), settings.max_rows_per_page);

    if (supabase) {
      const { data, error } = await supabase.rpc("search_electoral_records", {
        _district_id: params.districtId,
        _mandal_id: params.mandalId,
        _polling_station_id: params.pollingStationId,
        _part_id: params.partId,
        _name_query: params.nameQuery || null,
        _serial_number: params.serialNumber ?? null,
        _gender: params.gender && params.gender !== "ALL" ? params.gender : null,
        _page: params.page,
        _page_size: safePageSize,
      });
      if (error) throw error;
      const rows = (data ?? []) as (VoterRecord & { total_count?: number })[];
      const totalCount = rows.length > 0 ? Number(rows[0].total_count ?? rows.length) : 0;
      return { records: rows, totalCount };
    }

    const store = loadLocalStore();
    let filtered = store.voters.filter(
      (v) =>
        v.district_id === params.districtId &&
        v.mandal_id === params.mandalId &&
        v.polling_station_id === params.pollingStationId &&
        v.part_id === params.partId
    );

    if (params.nameQuery && params.nameQuery.trim()) {
      const q = params.nameQuery.trim().toLowerCase();
      filtered = filtered.filter((v) => v.voter_name.toLowerCase().includes(q));
    }
    if (params.serialNumber !== undefined && params.serialNumber !== null) {
      filtered = filtered.filter((v) => v.serial_number === params.serialNumber);
    }
    if (params.gender && params.gender !== "ALL") {
      filtered = filtered.filter((v) => v.gender === params.gender);
    }

    const sortBy = params.sortBy ?? "serial_number";
    const sortDir = params.sortDir ?? "asc";
    filtered.sort((a, b) => {
      let cmp = 0;
      if (sortBy === "serial_number") cmp = a.serial_number - b.serial_number;
      else if (sortBy === "age") cmp = (a.age ?? 0) - (b.age ?? 0);
      else cmp = a.voter_name.localeCompare(b.voter_name);
      return sortDir === "asc" ? cmp : -cmp;
    });

    const totalCount = filtered.length;
    const start = (Math.max(params.page, 1) - 1) * safePageSize;
    const records = filtered.slice(start, start + safePageSize);

    await this.logAudit({
      actor: params.actor,
      action: "VOTER_SEARCH",
      resource_type: "electoral_roll_records",
      resource_id: params.partId,
      district_id: params.districtId,
      metadata: {
        mandal_id: params.mandalId,
        polling_station_id: params.pollingStationId,
        page: params.page,
        result_count: records.length,
      },
    });

    return { records, totalCount };
  },

  async searchVotersByName(params: {
    nameQuery: string;
    districtId?: string;
    page: number;
    pageSize: number;
    actor: UserProfile | null;
  }): Promise<{ records: VoterDetailMatch[]; totalCount: number }> {
    const cleanQuery = params.nameQuery.trim();
    if (cleanQuery.length < 2) {
      throw new Error("Please enter at least 2 characters of the voter name.");
    }

    const settings = await this.getSettings();
    assertClientRateLimit(settings.rate_limit_per_minute);
    const safePageSize = Math.min(Math.max(params.pageSize, 1), settings.max_rows_per_page);

    if (supabase) {
      const { data, error } = await supabase.rpc("search_voters_by_name", {
        _name_query: cleanQuery,
        _district_id: params.districtId || null,
        _page: params.page,
        _page_size: safePageSize,
      });
      if (error) throw error;
      const rows = (data ?? []) as (VoterDetailMatch & { total_count?: number })[];
      const totalCount = rows.length > 0 ? Number(rows[0].total_count ?? rows.length) : 0;
      const enriched = rows.map((row) => ({
        ...row,
        official_pdf_url: `https://ceotserms2.telangana.gov.in/MLC_ROLLS_2026/graduates/Popuppage.aspx?partNumber=${encodeURIComponent(row.part_number)}&roll=EnglishMotherRoll&acname=CON_003&acnameeng=C003`,
      }));
      return { records: enriched, totalCount };
    }

    const store = loadLocalStore();
    const q = cleanQuery.toLowerCase();
    const matched = store.voters
      .filter((v) => {
        if (params.districtId && v.district_id !== params.districtId) return false;
        return v.voter_name.toLowerCase().includes(q);
      })
      .sort((a, b) => a.voter_name.localeCompare(b.voter_name) || a.serial_number - b.serial_number);

    const totalCount = matched.length;
    const start = (Math.max(params.page, 1) - 1) * safePageSize;
    const pageRows: VoterDetailMatch[] = matched.slice(start, start + safePageSize).map((v) => {
      const ps = store.pollingStations.find((s) => s.id === v.polling_station_id);
      return {
        ...v,
        ps_name: ps?.ps_name ?? `PS ${v.ps_number}`,
        ps_location: ps?.location_address ?? null,
        official_pdf_url:
          ps?.official_pdf_url ??
          `https://ceotserms2.telangana.gov.in/MLC_ROLLS_2026/graduates/Popuppage.aspx?partNumber=${encodeURIComponent(v.part_number)}&roll=EnglishMotherRoll&acname=CON_003&acnameeng=C003`,
      };
    });

    await this.logAudit({
      actor: params.actor,
      action: "VOTER_DIRECT_NAME_SEARCH",
      resource_type: "electoral_roll_records",
      district_id: params.districtId || null,
      metadata: {
        name_query_length: cleanQuery.length,
        page: params.page,
        result_count: pageRows.length,
      },
    });

    return { records: pageRows, totalCount };
  },

  async getAllRecordsSummary(): Promise<VoterRecord[]> {
    if (supabase) {
      const { data, error } = await supabase
        .from("electoral_roll_records")
        .select("*, districts(name), mandals(name)")
        .order("last_updated_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      return ((data ?? []) as Record<string, unknown>[]).map((r) => ({
        ...(r as unknown as VoterRecord),
        district_name: (r.districts as { name?: string } | null)?.name ?? "",
        mandal_name: (r.mandals as { name?: string } | null)?.name ?? "",
      }));
    }
    return loadLocalStore().voters.slice(0, 100);
  },

  async getExistingRecordHashes(districtId: string): Promise<Set<string>> {
    if (supabase) {
      const { data, error } = await supabase
        .from("electoral_roll_records")
        .select("record_hash")
        .eq("district_id", districtId);
      if (error) throw error;
      return new Set((data ?? []).map((r: { record_hash: string }) => r.record_hash));
    }
    const store = loadLocalStore();
    return new Set(
      store.voters.filter((v) => v.district_id === districtId).map((v) => v.record_hash)
    );
  },

  async confirmImportBatch(params: {
    fileName: string;
    fileFormat: "pdf" | "csv" | "xlsx" | "xls";
    fileSizeBytes: number;
    districtId: string;
    mandalId: string;
    pollingStationId: string;
    partNumber: string;
    sourceDocumentRef: string;
    publicationDate: string;
    usedOcr: boolean;
    validRows: {
      serial_number: number;
      voter_name: string;
      age: number | null;
      gender: "Male" | "Female" | "Other" | "Third Gender" | null;
      house_number: string | null;
      part_number: string;
      ps_number: string;
      record_hash: string;
    }[];
    totalRows: number;
    duplicateRows: number;
    invalidRows: number;
    actor: UserProfile | null;
  }): Promise<ImportJob> {
    if (supabase) {
      let { data: existingPart } = await supabase
        .from("electoral_parts")
        .select("id")
        .eq("polling_station_id", params.pollingStationId)
        .eq("part_number", params.partNumber)
        .maybeSingle();

      if (!existingPart) {
        const { data: newPart, error: partErr } = await supabase
          .from("electoral_parts")
          .insert({
            district_id: params.districtId,
            mandal_id: params.mandalId,
            polling_station_id: params.pollingStationId,
            part_number: params.partNumber,
            part_name: `Part ${params.partNumber}`,
            publication_date: params.publicationDate,
            source_document_ref: params.sourceDocumentRef,
            record_count: params.validRows.length,
          })
          .select("id")
          .single();
        if (partErr) throw partErr;
        existingPart = newPart;
      }

      const { data: job, error: jobErr } = await supabase
        .from("import_jobs")
        .insert({
          file_name: params.fileName,
          file_format: params.fileFormat,
          file_size_bytes: params.fileSizeBytes,
          district_id: params.districtId,
          mandal_id: params.mandalId,
          polling_station_id: params.pollingStationId,
          part_number: params.partNumber,
          source_document_ref: params.sourceDocumentRef,
          publication_date: params.publicationDate,
          status: "completed",
          total_rows: params.totalRows,
          valid_rows: params.validRows.length,
          duplicate_rows: params.duplicateRows,
          invalid_rows: params.invalidRows,
          imported_rows: params.validRows.length,
          used_ocr: params.usedOcr,
          uploaded_by: params.actor?.id ?? null,
          confirmed_by: params.actor?.id ?? null,
          completed_at: new Date().toISOString(),
        })
        .select()
        .single();
      if (jobErr) throw jobErr;

      if (params.validRows.length > 0) {
        const recordsPayload = params.validRows.map((row) => ({
          district_id: params.districtId,
          mandal_id: params.mandalId,
          polling_station_id: params.pollingStationId,
          part_id: existingPart!.id,
          serial_number: row.serial_number,
          voter_name: row.voter_name,
          age: row.age,
          gender: row.gender,
          house_number: row.house_number,
          part_number: row.part_number,
          ps_number: row.ps_number,
          source_document_ref: params.sourceDocumentRef,
          publication_date: params.publicationDate,
          import_job_id: job.id,
          record_hash: row.record_hash,
          is_demo: false,
        }));
        const { error: recErr } = await supabase
          .from("electoral_roll_records")
          .insert(recordsPayload);
        if (recErr) throw recErr;
      }

      await supabase
        .from("districts")
        .update({
          official_data_available: true,
          import_status: "verified",
          last_synced_at: new Date().toISOString(),
          source_reference: params.sourceDocumentRef,
        })
        .eq("id", params.districtId);

      await this.logAudit({
        actor: params.actor,
        action: "IMPORT_CONFIRMED",
        resource_type: "import_jobs",
        resource_id: job.id,
        district_id: params.districtId,
        metadata: {
          file_name: params.fileName,
          imported_rows: params.validRows.length,
          duplicate_rows: params.duplicateRows,
          used_ocr: params.usedOcr,
        },
      });

      return job as ImportJob;
    }

    const store = loadLocalStore();
    const district = store.districts.find((d) => d.id === params.districtId);
    const mandal = store.mandals.find((m) => m.id === params.mandalId);
    let part = store.parts.find(
      (p) => p.polling_station_id === params.pollingStationId && p.part_number === params.partNumber
    );

    if (!part) {
      part = {
        id: `part-${Date.now()}`,
        district_id: params.districtId,
        mandal_id: params.mandalId,
        polling_station_id: params.pollingStationId,
        part_number: params.partNumber,
        part_name: `Part ${params.partNumber}`,
        publication_date: params.publicationDate,
        source_document_ref: params.sourceDocumentRef,
        record_count: 0,
        last_updated_at: new Date().toISOString(),
      };
      store.parts.push(part);
    }

    const now = new Date().toISOString();
    const newRecords: VoterRecord[] = params.validRows.map((row, idx) => ({
      id: `imp-${Date.now()}-${idx}`,
      district_id: params.districtId,
      mandal_id: params.mandalId,
      polling_station_id: params.pollingStationId,
      part_id: part!.id,
      serial_number: row.serial_number,
      voter_name: row.voter_name,
      age: row.age,
      gender: row.gender,
      house_number: row.house_number,
      part_number: row.part_number,
      ps_number: row.ps_number,
      district_name: district?.name ?? "",
      mandal_name: mandal?.name ?? "",
      source_document_ref: params.sourceDocumentRef,
      publication_date: params.publicationDate,
      last_updated_at: now,
      record_hash: row.record_hash,
      is_demo: false,
    }));

    store.voters.push(...newRecords);
    part.record_count += newRecords.length;
    part.last_updated_at = now;

    if (district) {
      district.official_data_available = true;
      district.import_status = "verified";
      district.last_synced_at = now;
      district.source_reference = params.sourceDocumentRef;
      district.total_parts = store.parts.filter((p) => p.district_id === district.id).length;
    }

    const job: ImportJob = {
      id: `job-${Date.now()}`,
      file_name: params.fileName,
      file_format: params.fileFormat,
      file_size_bytes: params.fileSizeBytes,
      district_id: params.districtId,
      mandal_id: params.mandalId,
      polling_station_id: params.pollingStationId,
      part_number: params.partNumber,
      source_document_ref: params.sourceDocumentRef,
      publication_date: params.publicationDate,
      status: "completed",
      total_rows: params.totalRows,
      valid_rows: params.validRows.length,
      duplicate_rows: params.duplicateRows,
      invalid_rows: params.invalidRows,
      imported_rows: params.validRows.length,
      used_ocr: params.usedOcr,
      error_summary: null,
      uploaded_by: params.actor?.id ?? null,
      uploaded_by_email: params.actor?.email,
      created_at: now,
      completed_at: now,
    };
    store.importJobs.unshift(job);
    saveLocalStore(store);

    await this.logAudit({
      actor: params.actor,
      action: "IMPORT_CONFIRMED",
      resource_type: "import_jobs",
      resource_id: job.id,
      district_id: params.districtId,
      metadata: {
        file_name: params.fileName,
        imported_rows: params.validRows.length,
        duplicate_rows: params.duplicateRows,
      },
    });

    return job;
  },

  async getImportJobs(): Promise<ImportJob[]> {
    if (supabase) {
      const { data, error } = await supabase
        .from("import_jobs")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as ImportJob[];
    }
    return loadLocalStore().importJobs;
  },

  async getDataSources(): Promise<DataSource[]> {
    if (supabase) {
      const { data, error } = await supabase
        .from("data_sources")
        .select("*")
        .order("name", { ascending: true });
      if (error) throw error;
      return (data ?? []) as DataSource[];
    }
    return loadLocalStore().dataSources;
  },

  async addDataSource(
    source: Omit<DataSource, "id" | "last_checked_at">,
    actor: UserProfile | null
  ): Promise<DataSource> {
    if (supabase) {
      const { data, error } = await supabase
        .from("data_sources")
        .insert({ ...source, created_by: actor?.id ?? null })
        .select()
        .single();
      if (error) throw error;
      await this.logAudit({
        actor,
        action: "DATA_SOURCE_ADDED",
        resource_type: "data_sources",
        resource_id: data.id,
        metadata: { name: source.name, base_url: source.base_url },
      });
      return data as DataSource;
    }
    const store = loadLocalStore();
    const created: DataSource = {
      id: `src-${Date.now()}`,
      ...source,
      last_checked_at: new Date().toISOString(),
    };
    store.dataSources.push(created);
    saveLocalStore(store);
    await this.logAudit({
      actor,
      action: "DATA_SOURCE_ADDED",
      resource_type: "data_sources",
      resource_id: created.id,
      metadata: { name: source.name },
    });
    return created;
  },

  async getUsers(): Promise<UserProfile[]> {
    if (supabase) {
      const { data, error } = await supabase
        .from("profiles")
        .select("*, user_roles(role, assigned_districts)")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return ((data ?? []) as Record<string, unknown>[]).map((row) => {
        const roles = row.user_roles as { role?: UserRole; assigned_districts?: string[] }[] | null;
        return {
          id: String(row.id),
          full_name: String(row.full_name),
          email: String(row.email),
          designation: String(row.designation ?? "Portal User"),
          department: String(row.department ?? ""),
          role: roles?.[0]?.role ?? "authorized_viewer",
          assigned_districts: roles?.[0]?.assigned_districts ?? [],
          is_active: Boolean(row.is_active),
          last_login_at: (row.last_login_at as string | null) ?? null,
          created_at: String(row.created_at),
        };
      });
    }
    return loadLocalStore().users;
  },

  async updateUserRole(
    userId: string,
    role: UserRole,
    isActive: boolean,
    actor: UserProfile | null
  ): Promise<void> {
    if (supabase) {
      const { error: roleErr } = await supabase
        .from("user_roles")
        .update({ role, assigned_by: actor?.id ?? null })
        .eq("user_id", userId);
      if (roleErr) throw roleErr;
      const { error: profErr } = await supabase
        .from("profiles")
        .update({ is_active: isActive })
        .eq("id", userId);
      if (profErr) throw profErr;
    } else {
      const store = loadLocalStore();
      store.users = store.users.map((u) =>
        u.id === userId ? { ...u, role, is_active: isActive } : u
      );
      saveLocalStore(store);
    }
    await this.logAudit({
      actor,
      action: "USER_ROLE_UPDATED",
      resource_type: "user_roles",
      resource_id: userId,
      metadata: { role, is_active: isActive },
    });
  },

  async getAuditLogs(): Promise<AuditLog[]> {
    if (supabase) {
      const { data, error } = await supabase
        .from("audit_logs")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(200);
      if (error) throw error;
      return (data ?? []) as AuditLog[];
    }
    return loadLocalStore().auditLogs;
  },

  async getSettings(): Promise<PortalSettings> {
    if (supabase) {
      const { data, error } = await supabase
        .from("application_settings")
        .select("setting_key, setting_value");
      if (!error && data) {
        const sec = data.find((d) => d.setting_key === "security_policy")?.setting_value as
          | Partial<PortalSettings>
          | undefined;
        return { ...DEFAULT_SETTINGS, ...(sec ?? {}) };
      }
      return DEFAULT_SETTINGS;
    }
    return loadLocalStore().settings;
  },

  async updateSettings(next: PortalSettings, actor: UserProfile | null): Promise<void> {
    if (supabase) {
      const { error } = await supabase
        .from("application_settings")
        .upsert({
          setting_key: "security_policy",
          setting_value: next,
          updated_by: actor?.id ?? null,
          updated_at: new Date().toISOString(),
        });
      if (error) throw error;
    } else {
      const store = loadLocalStore();
      store.settings = next;
      saveLocalStore(store);
    }
    await this.logAudit({
      actor,
      action: "SETTINGS_UPDATED",
      resource_type: "application_settings",
      metadata: next as unknown as Record<string, unknown>,
    });
  },
};
