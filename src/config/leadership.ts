import { assetUrl } from "@/lib/utils";

export interface LeaderPortrait {
  id: "kcr" | "kancharla" | "depa";
  name: string;
  honorific: string;
  roleTitle: string;
  position: "center" | "left" | "right";
  imagePath: string;
  fallbackInitials: string;
  imageCredit: string;
  bioLine: string;
}

export const PORTAL_BRANDING = {
  appBrandName: "MLC MITRA",
  appTagline: "INTELLIGENT SUPPORT | COLLABORATIVE SOLUTIONS",
  logoPath: assetUrl("/images/mlc-mitra-logo.jpg"),
  portalName: "MLC VOTER INFORMATION PORTAL – TELANGANA",
  shortTitle: "MLC VOTER INFORMATION PORTAL",
  subtitle: "TELANGANA GRADUATE MLC ELECTORAL INFORMATION MANAGEMENT SYSTEM",
  developedBy: "PROUDLY DEVELOPED BY TEAM DVR",
  guidanceCredit: "UNDER THE GUIDANCE OF SRI DEPA VENKAT REDDY",
  coverage: "WARANGAL | KHAMMAM | NALGONDA",
  ctaLabel: "ENTER PORTAL →",
  independenceNotice:
    "Independently developed information-management platform by TEAM DVR for organizing publicly accessible official electoral-roll records. Not an official portal of the Government of Telangana or the Election Commission of India.",
} as const;

export const LEADERSHIP_PORTRAITS: LeaderPortrait[] = [
  {
    id: "kancharla",
    name: "Sri Kancharla Bhupal Reddy",
    honorific: "Former MLA, Nalgonda",
    roleTitle: "Leadership Patron",
    position: "left",
    imagePath: assetUrl("/images/leaders/kancharla-bhupal-reddy.jpg"),
    fallbackInitials: "KBR",
    imageCredit: "Authorized Portrait • Sri Kancharla Bhupal Reddy",
    bioLine: "Former Member of Legislative Assembly, Nalgonda Constituency",
  },
  {
    id: "kcr",
    name: "Sri K. Chandrashekar Rao (KCR)",
    honorific: "Former Chief Minister of Telangana",
    roleTitle: "Visionary Leadership",
    position: "center",
    imagePath: assetUrl("/images/leaders/kcr.jpg"),
    fallbackInitials: "KCR",
    imageCredit: "Authorized Portrait • Sri K. Chandrashekar Rao",
    bioLine: "First Chief Minister of Telangana State",
  },
  {
    id: "depa",
    name: "Sri Depa Venkat Reddy",
    honorific: "Project Guidance & Leadership",
    roleTitle: "Portal Mentor & Guide",
    position: "right",
    imagePath: assetUrl("/images/leaders/depa-venkat-reddy.jpg"),
    fallbackInitials: "DVR",
    imageCredit: "Authorized Portrait • Sri Depa Venkat Reddy",
    bioLine: "Guiding Leadership — TEAM DVR Electoral Information Initiative",
  },
];

