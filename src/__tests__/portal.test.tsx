import { describe, expect, it, beforeEach } from "vitest";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { AppRoutes } from "@/App";
import { AuthProvider } from "@/hooks/useAuth";
import { LanguageProvider } from "@/hooks/useLanguage";
import { ThemeProvider } from "@/hooks/useTheme";
import { resetPortalStore, portalService } from "@/services/portalService";
import { parseElectoralFile } from "@/services/importParser";
import { parseInstagramUrl, buildWhatsAppShareUrl } from "@/config/socialFeed";

function renderApp(initialPath = "/") {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={qc}>
      <ThemeProvider>
        <LanguageProvider>
          <AuthProvider>
            <MemoryRouter initialEntries={[initialPath]}>
              <AppRoutes />
            </MemoryRouter>
          </AuthProvider>
        </LanguageProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

describe("MLC Voter Information Portal – Telangana (Official 2026 Catalog)", () => {
  beforeEach(() => {
    localStorage.clear();
    resetPortalStore();
  });

  it("renders the welcome screen with MLC Mitra logo, leadership portraits, and CTA", () => {
    renderApp("/");
    expect(screen.getByAltText("MLC Mitra App Logo")).toBeInTheDocument();
    expect(screen.getByText("MLC VOTER INFORMATION PORTAL")).toBeInTheDocument();
    expect(
      screen.getByText("TELANGANA GRADUATE MLC ELECTORAL INFORMATION MANAGEMENT SYSTEM")
    ).toBeInTheDocument();
    expect(screen.getByText("PROUDLY DEVELOPED BY TEAM DVR")).toBeInTheDocument();
    expect(screen.getByText("UNDER THE GUIDANCE OF SRI DEPA VENKAT REDDY")).toBeInTheDocument();
    expect(screen.getAllByText("WARANGAL | KHAMMAM | NALGONDA").length).toBeGreaterThan(0);
    expect(screen.getByText("Sri K. Chandrashekar Rao (KCR)")).toBeInTheDocument();
    expect(screen.getByText("Sri Kancharla Bhupal Reddy")).toBeInTheDocument();
    expect(screen.getAllByText("Sri Depa Venkat Reddy").length).toBeGreaterThan(0);
    expect(screen.getAllByRole("button", { name: /ENTER PORTAL/i }).length).toBeGreaterThan(0);
    expect(screen.getByText("DISCOVER THE HERITAGE OF TELANGANA")).toBeInTheDocument();
    expect(screen.getByText("Thousand Pillar Temple")).toBeInTheDocument();
    expect(screen.getAllByText(/Mulugu District/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Yadadri Bhuvanagiri District/i).length).toBeGreaterThan(0);
  });

  it("switches UI language between English and Telugu from the top header", () => {
    renderApp("/");
    const teluguBtn = screen.getByRole("button", { name: "తెలుగు" });
    fireEvent.click(teluguBtn);
    expect(screen.getByText("ఎంఎల్‌సీ ఓటర్ సమాచార పోర్టల్")).toBeInTheDocument();
    expect(screen.getByText("తెలంగాణ వారసత్వ సంపదను తెలుసుకోండి")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "English" }));
    expect(screen.getByText("MLC VOTER INFORMATION PORTAL")).toBeInTheDocument();
  });

  it("renders @rakeshreddy_anugula Instagram feed, plays added reel URL, and provides WhatsApp share link", async () => {
    const parsed = parseInstagramUrl("https://www.instagram.com/reel/C9xSampleReel123/?hl=en");
    expect(parsed?.embedUrl).toBe("https://www.instagram.com/reel/C9xSampleReel123/embed/");
    const waUrl = buildWhatsAppShareUrl(parsed!.permalink, "Community Update");
    expect(waUrl).toContain("https://wa.me/?text=");
    expect(waUrl).toContain(encodeURIComponent(parsed!.permalink));

    renderApp("/updates");
    expect((await screen.findAllByText("@rakeshreddy_anugula")).length).toBeGreaterThan(0);
    const profileIframe = screen.getByTitle("Instagram feed for @rakeshreddy_anugula");
    expect(profileIframe).toHaveAttribute(
      "src",
      "https://www.instagram.com/rakeshreddy_anugula/embed/"
    );

    const urlInput = screen.getByLabelText("Instagram Post or Reel URL");
    fireEvent.change(urlInput, {
      target: { value: "https://www.instagram.com/reel/C9xSampleReel123/" },
    });
    fireEvent.change(screen.getByLabelText("Optional Post Title"), {
      target: { value: "Speech Reel" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Load & Play Post \/ Reel/i }));

    expect(await screen.findByTitle("Speech Reel")).toHaveAttribute(
      "src",
      "https://www.instagram.com/reel/C9xSampleReel123/embed/"
    );
    const shareLinks = screen.getAllByRole("link", { name: /Share on WhatsApp/i });
    expect(shareLinks.length).toBeGreaterThanOrEqual(2);
    expect(shareLinks[1]).toHaveAttribute(
      "href",
      expect.stringContaining("https://wa.me/?text=")
    );
  });

  it("opens dedicated District Heritage page when clicking Explore District", async () => {
    renderApp("/");
    const exploreButtons = screen.getAllByRole("button", { name: /Explore District/i });
    fireEvent.click(exploreButtons[0]);
    expect(await screen.findByText(/1\. Famous Temples/i)).toBeInTheDocument();
    expect(screen.getByText(/2\. Historical Places/i)).toBeInTheDocument();
    expect(screen.getByText(/3\. Tourist Attractions/i)).toBeInTheDocument();
  });

  it("enters directly from welcome CTA into Voter Search with no sign-in or sign-up required", async () => {
    renderApp("/");
    const ctaButtons = screen.getAllByRole("button", { name: /ENTER PORTAL/i });
    fireEvent.click(ctaButtons[ctaButtons.length - 1]);
    expect(await screen.findByText(/Find Your Voter Details Instantly/i)).toBeInTheDocument();
    expect(screen.getByText("Free Public Access")).toBeInTheDocument();
    expect(screen.queryByText("Authorized Portal Login")).not.toBeInTheDocument();
    expect(screen.queryByText(/DEMO DATA/i)).not.toBeInTheDocument();
    expect(screen.getByText("Official 2026 Catalog")).toBeInTheDocument();
  });

  it("enforces role-based permissions for Authorized Viewer vs Super Admin", async () => {
    localStorage.setItem("team_dvr_portal_session_user_id", "user-viewer");
    renderApp("/users");
    expect(await screen.findByText("Restricted Access")).toBeInTheDocument();
  });

  it("provides all 894 official 2026 CEO Telangana stations across Warangal, Khammam, and Nalgonda", async () => {
    const districts = await portalService.getDistricts();
    expect(districts.map((d) => d.name)).toEqual(["Warangal", "Khammam", "Nalgonda"]);

    const allStations = await portalService.getPollingStations();
    expect(allStations).toHaveLength(894);
    expect(allStations[0].ps_number).toBe("1");
    expect(allStations[0].official_pdf_url).toContain("Popuppage.aspx?partNumber=1");
    expect(allStations[893].ps_number).toBe("894");

    const allMandals = await portalService.getMandals();
    expect(allMandals).toHaveLength(232);
  });

  it("imports official records with duplicate detection and retrieves them via dependent search", async () => {
    const districts = await portalService.getDistricts();
    const warangal = districts.find((d) => d.name === "Warangal")!;
    const mandals = await portalService.getMandals(warangal.id);
    const stations = await portalService.getPollingStations(mandals[0].id, warangal.id);
    const parts = await portalService.getParts(stations[0].id, warangal.id);

    const csvContent = [
      "serial_number,voter_name,age,gender,house_number",
      "1,Official Graduate Elector One,32,Male,1-2-34",
      "1,Official Graduate Elector One,32,Male,1-2-34",
      ",Invalid Missing Serial,25,Female,1-2-35",
    ].join("\n");

    const file = new File([csvContent], "official_con003_part1.csv", { type: "text/csv" });
    const existingHashes = await portalService.getExistingRecordHashes(warangal.id);

    const parsed = await parseElectoralFile(file, {
      districtId: warangal.id,
      mandalId: mandals[0].id,
      defaultPsNumber: stations[0].ps_number,
      defaultPartNumber: parts[0].part_number,
      existingHashes,
    });

    expect(parsed.rows.filter((r) => r.status === "valid")).toHaveLength(1);
    expect(parsed.rows.filter((r) => r.status === "duplicate")).toHaveLength(1);
    expect(parsed.rows.filter((r) => r.status === "invalid")).toHaveLength(1);

    const validRow = parsed.rows.find((r) => r.status === "valid")!;
    const job = await portalService.confirmImportBatch({
      fileName: file.name,
      fileFormat: "csv",
      fileSizeBytes: file.size,
      districtId: warangal.id,
      mandalId: mandals[0].id,
      pollingStationId: stations[0].id,
      partNumber: parts[0].part_number,
      sourceDocumentRef: "CEO-TS-MLC-2026-CON003-P1",
      publicationDate: "2026-12-04",
      usedOcr: false,
      validRows: [
        {
          serial_number: validRow.serial_number!,
          voter_name: validRow.voter_name,
          age: validRow.age,
          gender: validRow.gender,
          house_number: validRow.house_number,
          part_number: validRow.part_number,
          ps_number: validRow.ps_number,
          record_hash: validRow.record_hash,
        },
      ],
      totalRows: 3,
      duplicateRows: 1,
      invalidRows: 1,
      actor: null,
    });

    expect(job.imported_rows).toBe(1);

    const result = await portalService.searchVoters({
      districtId: warangal.id,
      mandalId: mandals[0].id,
      pollingStationId: stations[0].id,
      partId: parts[0].id,
      page: 1,
      pageSize: 10,
      actor: null,
    });

    expect(result.totalCount).toBe(1);
    expect(result.records[0].is_demo).toBe(false);
    expect(result.records[0].voter_name).toBe("Official Graduate Elector One");

    const logs = await portalService.getAuditLogs();
    await waitFor(() => expect(logs.some((l) => l.action === "VOTER_SEARCH")).toBe(true));

    // Direct search by voter name without browsing polling station lists
    renderApp("/voter-search");
    const nameInput = await screen.findByPlaceholderText(/Enter voter full or partial name/i);
    fireEvent.change(nameInput, { target: { value: "Graduate Elector" } });
    fireEvent.click(screen.getByRole("button", { name: /Get My Voter Details/i }));

    expect(await screen.findByText("Official Graduate Elector One")).toBeInTheDocument();
    expect(screen.getByText(/S\.No #1/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Share Details on WhatsApp/i })).toHaveAttribute(
      "href",
      expect.stringContaining("https://wa.me/?text=")
    );
  });
});
