import { assetUrl } from "@/lib/utils";

export interface HeritageLandmark {
  id: string;
  name: string;
  category: "Temple" | "Historical Fort" | "Buddhist Heritage" | "Lake & Nature";
  presentDistrict: string;
  mlcRegion: "Warangal" | "Khammam" | "Nalgonda";
  shortDescription: string;
  imagePath: string | null;
  imageCredit: string;
  officialTourismUrl: string;
}

export interface DistrictHeritageProfile {
  districtId: "dist-wgl" | "dist-khm" | "dist-nlg";
  slug: "warangal" | "khammam" | "nalgonda";
  name: "Warangal" | "Khammam" | "Nalgonda";
  tagline: string;
  description: string;
  coverImage: string;
  officialTourismUrl: string;
  famousTemples: string[];
  historicalPlaces: string[];
  touristAttractions: string[];
  landmarks: HeritageLandmark[];
}

export const TELANGANA_TOURISM_PORTAL = "https://tourism.telangana.gov.in/";

export const DISTRICT_HERITAGE: DistrictHeritageProfile[] = [
  {
    districtId: "dist-wgl",
    slug: "warangal",
    name: "Warangal",
    tagline: "Glorious Kakatiya Heritage & Stone Architecture",
    description:
      "Discover the glorious Kakatiya heritage, magnificent temple architecture and historical beauty of the Warangal region.",
    coverImage: assetUrl("/images/heritage/thousand-pillar.jpg"),
    officialTourismUrl: "https://warangal.telangana.gov.in/tourism/",
    famousTemples: [
      "Thousand Pillar Temple (Hanamkonda)",
      "Bhadrakali Temple (Warangal)",
      "Ramappa Temple (Present-day Mulugu district — UNESCO World Heritage Site)",
    ],
    historicalPlaces: [
      "Warangal Fort & Kakatiya Kala Thoranam",
      "Swayambhu Temple Complex",
    ],
    touristAttractions: [
      "Pakhal Lake & Wildlife Sanctuary",
      "Bhadrakali Bund & Musical Garden",
    ],
    landmarks: [
      {
        id: "wgl-thousand-pillar",
        name: "Thousand Pillar Temple",
        category: "Temple",
        presentDistrict: "Hanamkonda District (Warangal Tri-City Region)",
        mlcRegion: "Warangal",
        shortDescription:
          "12th-century star-shaped Kakatiya Trikutalayam dedicated to Lord Shiva, Vishnu, and Surya, famed for intricately carved stone pillars and monolithic Nandi.",
        imagePath: assetUrl("/images/heritage/thousand-pillar.jpg"),
        imageCredit: "Wikimedia Commons • Thousand Pillar Temple, Hanamkonda",
        officialTourismUrl: "https://hanumakonda.telangana.gov.in/tourist-place/thousand-pillar-temple/",
      },
      {
        id: "wgl-bhadrakali",
        name: "Bhadrakali Temple",
        category: "Temple",
        presentDistrict: "Hanamkonda / Warangal Urban Region",
        mlcRegion: "Warangal",
        shortDescription:
          "One of the oldest temples in Telangana situated on a scenic hilltop overlooking the serene Bhadrakali Lake.",
        imagePath: assetUrl("/images/heritage/bhadrakali-temple.jpg"),
        imageCredit: "Wikimedia Commons • Bhadrakali Temple, Warangal",
        officialTourismUrl: "https://warangal.telangana.gov.in/tourism/",
      },
      {
        id: "wgl-fort",
        name: "Warangal Fort & Kakatiya Kala Thoranam",
        category: "Historical Fort",
        presentDistrict: "Warangal District",
        mlcRegion: "Warangal",
        shortDescription:
          "12th–13th century royal capital of the Kakatiya dynasty featuring four towering stone gateways (Kala Thoranam) and temple ruins.",
        imagePath: assetUrl("/images/heritage/warangal-fort.jpg"),
        imageCredit: "Wikimedia Commons • Warangal Fort Park & Museum",
        officialTourismUrl: "https://warangal.telangana.gov.in/tourist-place/warangal-fort/",
      },
      {
        id: "wgl-pakhal",
        name: "Pakhal Lake",
        category: "Lake & Nature",
        presentDistrict: "Warangal District",
        mlcRegion: "Warangal",
        shortDescription:
          "Historic man-made reservoir constructed in 1213 CE during Kakatiya King Ganapati Deva's reign, surrounded by lush forest.",
        imagePath: assetUrl("/images/heritage/pakhal-lake.jpg"),
        imageCredit: "Wikimedia Commons • Pakhal Lake, Telangana",
        officialTourismUrl: "https://warangal.telangana.gov.in/tourist-place/pakhal-lake/",
      },
      {
        id: "wgl-ramappa",
        name: "Ramappa Temple (UNESCO World Heritage Site)",
        category: "Temple",
        presentDistrict: "Mulugu District (formerly Warangal region)",
        mlcRegion: "Warangal",
        shortDescription:
          "1213 CE Kakatiya architectural marvel at Palampet, renowned for floating bricks, sandbox foundations, and exquisite basalt sculptures.",
        imagePath: assetUrl("/images/heritage/ramappa-temple.jpg"),
        imageCredit: "Wikimedia Commons • Ramappa Temple, Palampet, Mulugu District",
        officialTourismUrl: "https://mulugu.telangana.gov.in/tourist-place/ramappa-temple/",
      },
    ],
  },
  {
    districtId: "dist-khm",
    slug: "khammam",
    name: "Khammam",
    tagline: "Sacred Godavari Temples, Hill Forts & Wildlife",
    description:
      "Explore the spiritual significance, ancient architecture, historical monuments and natural beauty of Khammam district.",
    coverImage: assetUrl("/images/heritage/khammam-fort.jpg"),
    officialTourismUrl: "https://khammam.telangana.gov.in/tourism/",
    famousTemples: [
      "Bhadrachalam Sri Sita Ramachandra Swamy Temple (Present-day Bhadradri Kothagudem district)",
      "Kusumanchi Ramalingeswara (Ganapeswara) Temple (Khammam district)",
    ],
    historicalPlaces: [
      "Khammam Fort (Stambhadri)",
      "Nelakondapalli Buddhist Heritage Site (Erradibba Stupa)",
    ],
    touristAttractions: [
      "Kinnerasani Dam & Wildlife Sanctuary (Present-day Bhadradri Kothagudem district)",
      "Palair Reservoir",
    ],
    landmarks: [
      {
        id: "khm-fort",
        name: "Khammam Fort",
        category: "Historical Fort",
        presentDistrict: "Khammam District",
        mlcRegion: "Khammam",
        shortDescription:
          "10th-century granite hill fort atop Stambhadri Hill built under the Kakatiya rulers and later fortified by the Qutb Shahis.",
        imagePath: assetUrl("/images/heritage/khammam-fort.jpg"),
        imageCredit: "Wikimedia Commons • Khammam Fort Panorama",
        officialTourismUrl: "https://khammam.telangana.gov.in/tourist-place/khammam-fort/",
      },
      {
        id: "khm-bhadrachalam",
        name: "Bhadrachalam Sri Sita Ramachandra Swamy Temple",
        category: "Temple",
        presentDistrict: "Bhadradri Kothagudem District (Khammam MLC Region)",
        mlcRegion: "Khammam",
        shortDescription:
          "Revered 17th-century pilgrimage shrine on the banks of the Godavari River, closely associated with saint-composer Bhakta Ramadasu.",
        imagePath: assetUrl("/images/heritage/bhadrachalam-temple.jpg"),
        imageCredit: "Wikimedia Commons • Sri Sita Ramachandra Swamy Temple, Bhadrachalam",
        officialTourismUrl: "https://kothagudem.telangana.gov.in/tourist-place/bhadrachalam/",
      },
      {
        id: "khm-kusumanchi",
        name: "Kusumanchi Ramalingeswara (Ganapeswara) Temple",
        category: "Temple",
        presentDistrict: "Khammam District",
        mlcRegion: "Khammam",
        shortDescription:
          "Ancient Kakatiya-era Shiva temple at Kusumanchi featuring a monumental 14-foot granite Shivalinga and traditional stone mandapam.",
        imagePath: null,
        imageCredit: "Official Heritage Listing • Kusumanchi, Khammam District",
        officialTourismUrl: "https://khammam.telangana.gov.in/tourism/",
      },
      {
        id: "khm-kinnerasani",
        name: "Kinnerasani Dam & Wildlife Sanctuary",
        category: "Lake & Nature",
        presentDistrict: "Bhadradri Kothagudem District (Khammam MLC Region)",
        mlcRegion: "Khammam",
        shortDescription:
          "Scenic reservoir and lush 635 sq. km wildlife sanctuary nestled beside verdant hills near Paloncha.",
        imagePath: assetUrl("/images/heritage/kinnerasani.jpg"),
        imageCredit: "Wikimedia Commons • Kinnerasani Dam & Sanctuary",
        officialTourismUrl: "https://kothagudem.telangana.gov.in/tourist-place/kinnerasani/",
      },
      {
        id: "khm-nelakondapalli",
        name: "Nelakondapalli Buddhist Heritage Site",
        category: "Buddhist Heritage",
        presentDistrict: "Khammam District",
        mlcRegion: "Khammam",
        shortDescription:
          "Important 1st–3rd century CE Buddhist archaeological complex featuring the massive brick Mahastupa (Viratrajgadde) and viharas.",
        imagePath: assetUrl("/images/heritage/nelakondapalli.jpg"),
        imageCredit: "Wikimedia Commons • Nelakondapalli Buddhist Stupa, Khammam",
        officialTourismUrl: "https://khammam.telangana.gov.in/tourist-place/nelakondapalli/",
      },
    ],
  },
  {
    districtId: "dist-nlg",
    slug: "nalgonda",
    name: "Nalgonda",
    tagline: "Ancient Chaya Temples, Nagarjuna Sagar & Hill Forts",
    description:
      "Experience the ancient temple traditions, Buddhist heritage, magnificent Nagarjuna Sagar and historical treasures of Nalgonda.",
    coverImage: assetUrl("/images/heritage/chaya-someswara.jpg"),
    officialTourismUrl: "https://nalgonda.telangana.gov.in/tourism/",
    famousTemples: [
      "Sri Chaya Someswara Swamy Temple, Panagal",
      "Sri Pachala Someswara Temple, Panagal",
      "Kolanupaka Jain Temple (Present-day Yadadri Bhuvanagiri district — nearby regional attraction)",
    ],
    historicalPlaces: [
      "Devarakonda Fort",
      "Nagarjunakonda Buddhist Excavations & Island Museum",
    ],
    touristAttractions: [
      "Nagarjuna Sagar Dam & Reservoir",
      "Panagal Archaeological Museum",
    ],
    landmarks: [
      {
        id: "nlg-chaya",
        name: "Sri Chaya Someswara Swamy Temple, Panagal",
        category: "Temple",
        presentDistrict: "Nalgonda District",
        mlcRegion: "Nalgonda",
        shortDescription:
          "11th–12th century Kunduru Chola trikutalayam famous for the constant mystical shadow (Chaya) cast on the sanctum Shivalingam throughout the day.",
        imagePath: assetUrl("/images/heritage/chaya-someswara.jpg"),
        imageCredit: "Wikimedia Commons • Chaya Someswara Temple, Panagal, Nalgonda",
        officialTourismUrl: "https://nalgonda.telangana.gov.in/tourist-place/chaya-someshwara-temple-panagal/",
      },
      {
        id: "nlg-pachala",
        name: "Sri Pachala Someswara Temple, Panagal",
        category: "Temple",
        presentDistrict: "Nalgonda District",
        mlcRegion: "Nalgonda",
        shortDescription:
          "Exquisite 11th–12th century stone temple in Panagal adorned with finely sculpted pillars depicting Ramayana and Mahabharata scenes.",
        imagePath: assetUrl("/images/heritage/pachala-someswara.jpg"),
        imageCredit: "Wikimedia Commons • Pachala Someswara Temple, Panagal, Nalgonda",
        officialTourismUrl: "https://nalgonda.telangana.gov.in/tourist-place/pachala-someshwara-temple-panagal/",
      },
      {
        id: "nlg-sagar",
        name: "Nagarjuna Sagar Dam",
        category: "Lake & Nature",
        presentDistrict: "Nalgonda District (Telangana) / Palnadu Border",
        mlcRegion: "Nalgonda",
        shortDescription:
          "One of the world's largest masonry dams built across the Krishna River, offering panoramic reservoir views and boating.",
        imagePath: assetUrl("/images/heritage/nagarjuna-sagar.jpg"),
        imageCredit: "Wikimedia Commons • Nagarjuna Sagar Dam",
        officialTourismUrl: "https://nalgonda.telangana.gov.in/tourist-place/nagarjunasagar-dam/",
      },
      {
        id: "nlg-nagarjunakonda",
        name: "Nagarjunakonda",
        category: "Buddhist Heritage",
        presentDistrict: "Nagarjuna Sagar Reservoir (Accessible via Nalgonda Region)",
        mlcRegion: "Nalgonda",
        shortDescription:
          "Ancient 3rd-century CE Ikshvaku Buddhist learning center associated with Acharya Nagarjuna, preserved as an island museum.",
        imagePath: assetUrl("/images/heritage/nagarjunakonda.jpg"),
        imageCredit: "Wikimedia Commons • Nagarjunakonda Buddhist Site",
        officialTourismUrl: "https://nalgonda.telangana.gov.in/tourism/",
      },
      {
        id: "nlg-devarakonda",
        name: "Devarakonda Fort",
        category: "Historical Fort",
        presentDistrict: "Nalgonda District",
        mlcRegion: "Nalgonda",
        shortDescription:
          "14th-century hill fort built by the Recherla Velama kings, encircled by seven rocky hillocks and historic water tanks.",
        imagePath: assetUrl("/images/heritage/devarakonda-fort.jpg"),
        imageCredit: "Wikimedia Commons • Devarakonda Hill Fort, Nalgonda",
        officialTourismUrl: "https://nalgonda.telangana.gov.in/tourist-place/devarakonda-fort/",
      },
      {
        id: "nlg-kolanupaka",
        name: "Kolanupaka (Kulpakji) Jain Temple",
        category: "Temple",
        presentDistrict: "Yadadri Bhuvanagiri District (Nearby Regional Attraction, formerly Nalgonda)",
        mlcRegion: "Nalgonda",
        shortDescription:
          "2,000-year-old Svetambara Jain tirtha housing a sacred 5-foot jade idol of Lord Mahavira alongside historic Someshwara shrines.",
        imagePath: assetUrl("/images/heritage/kolanupaka-jain.jpg"),
        imageCredit: "Wikimedia Commons • Kolanupaka Jain Temple, Yadadri Bhuvanagiri",
        officialTourismUrl: "https://yadadri.telangana.gov.in/tourist-place/kolanupaka-jain-temple/",
      },
    ],
  },
];

export const ALL_HERITAGE_GALLERY: HeritageLandmark[] = DISTRICT_HERITAGE.flatMap(
  (d) => d.landmarks
).filter((l) => Boolean(l.imagePath));

