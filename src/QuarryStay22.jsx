import React, { useState, useMemo } from "react";
import { Search, RotateCcw, AlertTriangle, CheckCircle2, HelpCircle, Layers, Radar, Ban, Handshake, FlaskConical, Grid3x3 } from "lucide-react";

/* ------------------------------------------------------------------ theme */
const T = {
  navy: "#0A1F5C", navy2: "#16307A", blue: "#2563EB", sky: "#5A8DF2",
  tint: "#EDF3FE", tint2: "#E7EDFB", soft: "#F4F7FD", ink: "#0F1B3D",
  muted: "#5A6785", line: "#DCE3F1", slate: "#F2F4F9", white: "#FFFFFF",
};

/* ------------------------------------------- the model: I x A x L x E x R */
const DIMS = [
  { k: "i", label: "Intent", w: 20, q: "How strongly does this audience demonstrate accommodation intent?" },
  { k: "a", label: "Audience", w: 15, q: "How much genuinely relevant traffic exists?" },
  { k: "l", label: "Leakage", w: 25, q: "How much monetisable intent is escaping today?" },
  { k: "e", label: "Ease", w: 15, q: "How easily can Stay22 actually be introduced?" },
  { k: "r", label: "Replication", w: 25, q: "If Stay22 wins this, how many others become easier?" },
];
const score = (a, w) => {
  const t = DIMS.reduce((s, d) => s + w[d.k], 0) || 1;
  return DIMS.reduce((s, d) => s + a.s[d.k] * w[d.k], 0) / t;
};
const band = (v) => (v >= 3.8 ? "HUNT" : v >= 3.0 ? "DEVELOP" : "PARK");

const GATE = [
  "Sells accommodation itself — competes for the booking Stay22 monetises",
  "Audience books where Stay22's OTA panel has thin share",
  "No addressable link surface (closed app ecosystem only)",
  "No identifiable owner of monetisation inside the company",
];

const SEGMENTS = {
  TP: "Travel publisher",
  LM: "Lifestyle & city media",
  MM: "Mass media travel vertical",
  ET: "Events & ticketing",
  EO: "Event organiser / festival",
  TR: "Transport & trip planning",
  CN: "Creator network",
  AD: "Adjacent intent platform",
  DM: "Destination / tourism body",
};

const MARKETS = {
  AU: "Australia", NZ: "New Zealand", JP: "Japan", IN: "India", SG: "Singapore",
  MY: "Malaysia", ID: "Indonesia", TH: "Thailand", PH: "Philippines",
  VN: "Vietnam", HK: "Hong Kong", TW: "Taiwan", KR: "South Korea",
};

const TEMPLATE = {
  TP: { leak: ["Evergreen destination library — accommodation intent on most pages", "Links likely untagged, or routed to a single OTA"], buyer: "Founder / head of commercial" },
  LM: { leak: ["City and travel content monetised through advertising", "Stay content typically has no booking surface"], buyer: "Commercial director" },
  MM: { leak: ["Travel vertical monetised as ad inventory, not commerce", "Nova monetises intent without touching existing ad slots"], buyer: "Commerce / affiliate revenue lead" },
  ET: { leak: ["Location + date + audience on every event page", "Out-of-town attendance unmonetised for accommodation"], buyer: "Head of digital / e-commerce" },
  EO: { leak: ["Attendees travel to a known place on a known date", "No accommodation revenue line today"], buyer: "Commercial / sponsorship lead" },
  TR: { leak: ["Route pages carry destination and date — the purest intent surface", "Accommodation booked entirely off-platform"], buyer: "Product / growth lead" },
  CN: { leak: ["Roster-wide affiliate admin overhead nobody wants to own", "Accommodation category unmanaged across creators"], buyer: "Creator ops / talent lead" },
  AD: { leak: ["Participants and spectators travel to a fixed place on a fixed date", "Nobody has ever pitched them accommodation revenue"], buyer: "Commercial / sponsorship lead" },
  DM: { leak: ["Very high intent, but public-sector economics may block affiliate revenue", "Feasibility must be tested before any playbook is written"], buyer: "Digital / commercial director" },
};

const BULK = [
  /* ---------- AUSTRALIA & NEW ZEALAND ---------- */
  ["Time Out Australia", "AU", "LM", "MED", 4, 4, 4, 3, 4],
  ["Stuff Travel", "NZ", "MM", "LOW", 4, 4, 4, 3, 3],
  ["NZ Herald Travel", "NZ", "MM", "LOW", 4, 4, 4, 2, 3],
  ["Australian Geographic", "AU", "TP", "LOW", 4, 3, 4, 3, 3],
  ["Gourmet Traveller (Are Media)", "AU", "LM", "MED", 4, 4, 4, 2, 4],
  ["Man of Many", "AU", "LM", "LOW", 3, 3, 4, 4, 3],
  ["The Latch", "AU", "LM", "LOW", 3, 3, 4, 4, 3],
  ["Pedestrian.TV", "AU", "LM", "MED", 3, 4, 4, 3, 3],
  ["Junkee Media", "AU", "LM", "MED", 3, 3, 4, 3, 3],
  ["Karryon", "AU", "TP", "LOW", 3, 2, 3, 4, 2],
  ["Travel Weekly Australia", "AU", "TP", "LOW", 3, 2, 3, 4, 2],
  ["Vacations & Travel", "AU", "TP", "LOW", 5, 2, 4, 4, 2],
  ["Signature Luxury Travel & Style", "AU", "TP", "LOW", 5, 2, 4, 4, 2],
  ["Viva (NZ Herald)", "NZ", "LM", "LOW", 3, 2, 4, 3, 2],
  ["Metro Magazine NZ", "NZ", "LM", "LOW", 3, 2, 4, 3, 2],
  ["Oztix", "AU", "ET", "MED", 4, 3, 5, 4, 4],
  ["Ticketmaster Australia", "AU", "ET", "HIGH", 4, 5, 4, 2, 5],
  ["Eventbrite Australia", "AU", "ET", "HIGH", 3, 4, 4, 3, 4],
  ["TryBooking", "AU", "ET", "LOW", 3, 3, 4, 4, 3],
  ["Sticky Tickets", "AU", "ET", "LOW", 3, 2, 4, 4, 2],
  ["iTICKET", "NZ", "ET", "LOW", 4, 2, 4, 4, 3],
  ["Eventfinda", "NZ", "ET", "MED", 4, 3, 4, 4, 3],
  ["Megatix", "AU", "ET", "LOW", 3, 2, 4, 4, 2],
  ["Bluesfest Byron Bay", "AU", "EO", "LOW", 5, 2, 5, 3, 3],
  ["Splendour in the Grass", "AU", "EO", "MED", 5, 3, 5, 3, 3],
  ["WOMADelaide", "AU", "EO", "LOW", 5, 2, 5, 3, 2],
  ["Vivid Sydney", "AU", "EO", "MED", 4, 4, 5, 2, 3],
  ["Adelaide Fringe", "AU", "EO", "LOW", 4, 3, 5, 3, 3],
  ["Melbourne Fringe", "AU", "EO", "LOW", 4, 2, 5, 3, 2],
  ["Sydney Festival", "AU", "EO", "LOW", 4, 3, 5, 3, 2],
  ["Laneway Festival", "AU", "EO", "MED", 5, 3, 5, 3, 3],
  ["Gold Coast Marathon", "AU", "AD", "LOW", 5, 2, 5, 3, 3],
  ["Sydney Marathon", "AU", "AD", "MED", 5, 3, 5, 3, 3],
  ["Melbourne Marathon", "AU", "AD", "LOW", 5, 2, 5, 3, 2],
  ["Australian Open (Tennis Australia)", "AU", "AD", "MED", 5, 5, 5, 2, 4],
  ["Supercars", "AU", "AD", "MED", 5, 4, 5, 2, 3],
  ["SailGP", "AU", "AD", "MED", 5, 3, 5, 2, 3],
  ["Australian Grand Prix Corporation", "AU", "AD", "MED", 5, 4, 5, 2, 3],
  ["Journey Beyond", "AU", "TR", "LOW", 5, 2, 3, 3, 2],
  ["Greyhound Australia", "AU", "TR", "LOW", 4, 2, 4, 3, 3],
  ["InterCity NZ", "NZ", "TR", "LOW", 4, 2, 4, 3, 3],
  ["Vamp", "AU", "CN", "HIGH", 3, 3, 4, 3, 5],
  ["Tribe", "AU", "CN", "HIGH", 3, 3, 4, 3, 5],
  ["HYPETAP", "AU", "CN", "MED", 3, 2, 4, 3, 4],
  ["The Right Fit", "AU", "CN", "MED", 3, 2, 4, 3, 4],
  ["Born Bred Talent", "AU", "CN", "MED", 3, 2, 4, 3, 4],
  ["Tourism Australia", "AU", "DM", "MED", 5, 5, 4, 1, 3],
  ["Destination NSW", "AU", "DM", "MED", 5, 4, 4, 1, 3],
  ["Visit Victoria", "AU", "DM", "MED", 5, 4, 4, 1, 3],
  ["Tourism New Zealand", "NZ", "DM", "MED", 5, 4, 4, 1, 3],

  /* ---------- JAPAN ---------- */
  ["Time Out Tokyo", "JP", "LM", "MED", 4, 3, 4, 3, 4],
  ["Tsunagu Japan", "JP", "TP", "LOW", 5, 3, 4, 4, 3],
  ["GaijinPot Travel", "JP", "TP", "LOW", 5, 2, 4, 4, 3],
  ["Tokyo Weekender", "JP", "LM", "LOW", 4, 2, 4, 4, 2],
  ["Savvy Tokyo", "JP", "LM", "LOW", 3, 2, 4, 4, 2],
  ["Metropolis Japan", "JP", "LM", "LOW", 3, 2, 4, 4, 2],
  ["All About Japan", "JP", "TP", "LOW", 5, 3, 4, 3, 3],
  ["SoraNews24", "JP", "LM", "LOW", 3, 4, 4, 3, 2],
  ["Japan Today", "JP", "MM", "LOW", 3, 3, 4, 3, 2],
  ["The Japan Times", "JP", "MM", "MED", 3, 4, 4, 2, 3],
  ["Nikkei Asia", "JP", "MM", "MED", 3, 4, 3, 2, 3],
  ["Retrip", "JP", "TP", "MED", 5, 4, 4, 3, 3],
  ["Icotto", "JP", "TP", "LOW", 5, 3, 4, 3, 3],
  ["Zekkei Japan", "JP", "TP", "LOW", 5, 2, 4, 3, 2],
  ["Tabizine", "JP", "TP", "LOW", 5, 3, 4, 3, 3],
  ["eplus", "JP", "ET", "HIGH", 5, 5, 4, 2, 4],
  ["Lawson Ticket", "JP", "ET", "MED", 5, 5, 4, 2, 3],
  ["Sunrise Tickets", "JP", "ET", "LOW", 5, 3, 4, 3, 2],
  ["Zaiko", "JP", "ET", "MED", 4, 3, 4, 4, 3],
  ["Peatix", "JP", "ET", "HIGH", 4, 4, 4, 4, 4],
  ["Tokyo Marathon Foundation", "JP", "AD", "MED", 5, 4, 5, 2, 3],
  ["Osaka Marathon", "JP", "AD", "LOW", 5, 2, 5, 2, 2],
  ["Fuji Rock (Smash)", "JP", "EO", "MED", 5, 3, 5, 2, 3],
  ["Summer Sonic (Creativeman)", "JP", "EO", "MED", 5, 3, 5, 2, 3],
  ["Suzuka Circuit (Mobilityland)", "JP", "AD", "MED", 5, 3, 5, 2, 3],
  ["Navitime", "JP", "TR", "MED", 5, 5, 4, 2, 4],
  ["Jorudan", "JP", "TR", "MED", 5, 4, 4, 2, 3],
  ["Ekitan", "JP", "TR", "LOW", 5, 3, 4, 2, 3],
  ["Willer Express", "JP", "TR", "MED", 5, 3, 4, 3, 3],
  ["Japan Bus Online", "JP", "TR", "LOW", 5, 3, 4, 3, 3],
  ["Highway Bus Dot Com", "JP", "TR", "LOW", 5, 2, 4, 3, 2],
  ["UUUM", "JP", "CN", "HIGH", 3, 4, 4, 2, 5],
  ["Kiii", "JP", "CN", "MED", 3, 3, 4, 2, 4],
  ["VAZ", "JP", "CN", "MED", 3, 2, 4, 2, 4],
  ["Japan National Tourism Organization", "JP", "DM", "MED", 5, 5, 4, 1, 3],

  /* ---------- INDIA ---------- */
  ["LBB (Little Black Book)", "IN", "LM", "MED", 4, 4, 4, 4, 3],
  ["Condé Nast Traveller India", "IN", "TP", "MED", 5, 3, 4, 2, 3],
  ["Travel+Leisure India", "IN", "TP", "MED", 5, 3, 4, 2, 3],
  ["Outlook Traveller", "IN", "TP", "LOW", 5, 3, 4, 3, 3],
  ["India Today Travel Plus", "IN", "MM", "MED", 4, 4, 4, 2, 3],
  ["Times Travel (Times Internet)", "IN", "MM", "HIGH", 4, 5, 4, 2, 4],
  ["NDTV Travel", "IN", "MM", "MED", 4, 4, 4, 2, 3],
  ["TripXL", "IN", "TP", "LOW", 5, 3, 4, 4, 2],
  ["Insider.in", "IN", "ET", "MED", 4, 4, 4, 3, 3],
  ["Townscript", "IN", "ET", "LOW", 3, 2, 4, 4, 2],
  ["TicketGenie", "IN", "ET", "LOW", 4, 2, 4, 3, 2],
  ["Zingbus", "IN", "TR", "MED", 4, 3, 4, 3, 3],
  ["IntrCity SmartBus", "IN", "TR", "MED", 4, 3, 4, 3, 3],
  ["RailYatri", "IN", "TR", "MED", 4, 4, 4, 3, 3],
  ["ConfirmTkt", "IN", "TR", "MED", 4, 4, 4, 3, 3],
  ["Chalo", "IN", "TR", "LOW", 2, 4, 3, 3, 2],
  ["Kofluence", "IN", "CN", "HIGH", 3, 4, 4, 3, 5],
  ["One Impression", "IN", "CN", "HIGH", 3, 4, 4, 3, 5],
  ["Qoruz", "IN", "CN", "MED", 3, 3, 4, 3, 4],
  ["Chtrbox", "IN", "CN", "MED", 3, 3, 4, 3, 4],
  ["Winkl", "IN", "CN", "LOW", 3, 2, 4, 3, 3],
  ["Monk Entertainment", "IN", "CN", "MED", 3, 3, 4, 3, 4],
  ["Collective Artists Network", "IN", "CN", "HIGH", 3, 4, 4, 2, 5],
  ["Procam International", "IN", "AD", "MED", 5, 4, 5, 2, 3],
  ["Sunburn Festival", "IN", "EO", "MED", 5, 4, 5, 2, 3],
  ["NH7 Weekender", "IN", "EO", "LOW", 5, 3, 5, 3, 2],
  ["Lollapalooza India", "IN", "EO", "MED", 5, 3, 5, 2, 3],
  ["Incredible India (Ministry of Tourism)", "IN", "DM", "MED", 5, 5, 4, 1, 3],

  /* ---------- SINGAPORE ---------- */
  ["Time Out Singapore", "SG", "LM", "MED", 4, 3, 4, 3, 4],
  ["Honeycombers", "SG", "LM", "MED", 4, 3, 4, 4, 3],
  ["City Nomads", "SG", "LM", "LOW", 3, 2, 4, 4, 2],
  ["Expat Living Singapore", "SG", "LM", "LOW", 4, 2, 4, 4, 2],
  ["Little Day Out", "SG", "LM", "LOW", 4, 2, 4, 4, 2],
  ["Mothership", "SG", "MM", "MED", 3, 5, 4, 3, 3],
  ["AsiaOne", "SG", "MM", "MED", 3, 4, 4, 3, 3],
  ["Rice Media", "SG", "LM", "LOW", 3, 3, 4, 3, 2],
  ["Vulcan Post", "SG", "LM", "MED", 3, 3, 4, 3, 3],
  ["SETHLUI", "SG", "LM", "LOW", 3, 3, 4, 4, 2],
  ["SPH Media / The Straits Times", "SG", "MM", "HIGH", 3, 5, 4, 2, 4],
  ["Travel+Leisure Southeast Asia", "SG", "TP", "MED", 5, 3, 4, 3, 3],
  ["SISTIC", "SG", "ET", "HIGH", 5, 4, 5, 3, 5],
  ["Ticketmaster Singapore", "SG", "ET", "HIGH", 5, 4, 4, 2, 5],
  ["Eventbrite Singapore", "SG", "ET", "MED", 3, 3, 4, 3, 3],
  ["Singapore GP", "SG", "AD", "MED", 5, 4, 5, 2, 4],
  ["Standard Chartered Singapore Marathon", "SG", "AD", "MED", 5, 3, 5, 3, 3],
  ["Ironman Asia", "SG", "AD", "MED", 5, 3, 5, 3, 4],
  ["ONE Esports", "SG", "AD", "MED", 4, 4, 5, 3, 3],
  ["ESL Asia", "SG", "AD", "MED", 4, 3, 5, 3, 3],
  ["ZoukOut", "SG", "EO", "LOW", 5, 2, 5, 3, 2],
  ["Ultra Singapore", "SG", "EO", "MED", 5, 3, 5, 2, 3],
  ["Sentosa Development Corporation", "SG", "DM", "MED", 5, 4, 4, 2, 3],
  ["Singapore Tourism Board", "SG", "DM", "HIGH", 5, 5, 4, 1, 4],
  ["Nuffnang", "SG", "CN", "HIGH", 3, 3, 4, 3, 5],
  ["StarNgage", "SG", "CN", "MED", 3, 3, 4, 3, 4],
  ["Kobe Global Technologies", "SG", "CN", "LOW", 3, 2, 4, 3, 3],
  ["Easybook", "SG", "TR", "MED", 5, 3, 4, 4, 4],

  /* ---------- MALAYSIA ---------- */
  ["Zafigo", "MY", "TP", "MED", 5, 2, 4, 4, 3],
  ["Says.com / REV Media", "MY", "MM", "MED", 3, 4, 4, 3, 3],
  ["The Star Travel", "MY", "MM", "MED", 3, 4, 4, 2, 3],
  ["New Straits Times Travel", "MY", "MM", "LOW", 3, 3, 4, 2, 2],
  ["Time Out Kuala Lumpur", "MY", "LM", "MED", 4, 3, 4, 3, 3],
  ["WORLD OF BUZZ", "MY", "LM", "LOW", 3, 3, 4, 3, 2],
  ["JUICE Malaysia", "MY", "LM", "LOW", 3, 2, 4, 3, 2],
  ["TicketPro Malaysia", "MY", "ET", "MED", 4, 3, 4, 3, 3],
  ["BusOnlineTicket", "MY", "TR", "MED", 5, 3, 4, 4, 3],
  ["CW Group", "MY", "TR", "LOW", 4, 2, 4, 4, 2],
  ["Sepang International Circuit", "MY", "AD", "LOW", 5, 3, 5, 2, 3],
  ["Tourism Malaysia", "MY", "DM", "MED", 5, 4, 4, 1, 3],

  /* ---------- INDONESIA ---------- */
  ["Loket (GoTo)", "ID", "ET", "HIGH", 4, 4, 5, 3, 4],
  ["Kompas.com Travel", "ID", "MM", "HIGH", 4, 5, 4, 2, 4],
  ["Detik Travel", "ID", "MM", "HIGH", 4, 5, 4, 2, 4],
  ["IDN Times", "ID", "LM", "MED", 3, 4, 4, 3, 3],
  ["Liputan6 Lifestyle", "ID", "MM", "MED", 3, 4, 4, 2, 3],
  ["Ismaya Live", "ID", "EO", "MED", 5, 3, 5, 3, 3],
  ["Djakarta Warehouse Project", "ID", "EO", "MED", 5, 3, 5, 2, 3],
  ["Java Jazz Festival", "ID", "EO", "LOW", 5, 2, 5, 3, 2],
  ["Wonderful Indonesia", "ID", "DM", "MED", 5, 5, 4, 1, 3],

  /* ---------- THAILAND ---------- */
  ["TicketMelon", "TH", "ET", "MED", 5, 3, 5, 4, 4],
  ["ThaiTicketMajor", "TH", "ET", "MED", 5, 4, 4, 3, 3],
  ["BEC-Tero Entertainment", "TH", "EO", "MED", 5, 3, 5, 3, 3],
  ["Bangkok Post", "TH", "MM", "MED", 3, 4, 4, 2, 3],
  ["The Nation Thailand", "TH", "MM", "LOW", 3, 3, 4, 2, 2],
  ["Time Out Bangkok", "TH", "LM", "MED", 4, 3, 4, 3, 3],
  ["BK Magazine", "TH", "LM", "LOW", 4, 2, 4, 4, 2],
  ["Coconuts Media", "TH", "LM", "MED", 3, 3, 4, 3, 3],
  ["Wongnai", "TH", "LM", "MED", 3, 4, 3, 3, 3],
  ["Chang International Circuit", "TH", "AD", "MED", 5, 3, 5, 2, 3],
  ["Tourism Authority of Thailand", "TH", "DM", "HIGH", 5, 5, 4, 1, 4],

  /* ---------- PHILIPPINES ---------- */
  ["Rappler", "PH", "MM", "MED", 3, 4, 4, 3, 3],
  ["Spot.ph", "PH", "LM", "MED", 4, 4, 4, 3, 3],
  ["The Poor Traveler", "PH", "TP", "MED", 5, 4, 4, 4, 3],
  ["Pinoy Adventurista", "PH", "TP", "LOW", 5, 3, 4, 4, 3],
  ["Out of Town Blog", "PH", "TP", "LOW", 5, 2, 4, 4, 2],
  ["When In Manila", "PH", "LM", "LOW", 4, 3, 4, 4, 2],
  ["Nolisoli", "PH", "LM", "LOW", 3, 2, 4, 4, 2],
  ["Inquirer Lifestyle", "PH", "MM", "MED", 3, 4, 4, 2, 3],
  ["SM Tickets", "PH", "ET", "MED", 5, 4, 5, 2, 3],
  ["TicketNet", "PH", "ET", "MED", 5, 3, 5, 3, 3],
  ["Ticket2Me", "PH", "ET", "LOW", 4, 2, 4, 4, 2],
  ["Wanderland Music Festival", "PH", "EO", "LOW", 5, 2, 5, 3, 2],

  /* ---------- VIETNAM ---------- */
  ["VnExpress", "VN", "MM", "HIGH", 3, 5, 4, 2, 4],
  ["Vietcetera", "VN", "LM", "MED", 3, 3, 4, 3, 3],
  ["Saigoneer", "VN", "LM", "LOW", 4, 2, 4, 4, 2],
  ["Kenh14", "VN", "LM", "MED", 3, 5, 4, 3, 3],
  ["ZNews", "VN", "MM", "MED", 3, 4, 4, 2, 3],
  ["Baolau", "VN", "TR", "MED", 5, 3, 4, 4, 3],
  ["Vexere", "VN", "TR", "MED", 5, 4, 4, 3, 3],
  ["Futa Bus (Phuong Trang)", "VN", "TR", "LOW", 4, 3, 4, 2, 2],
  ["Ticketbox", "VN", "ET", "MED", 4, 3, 4, 3, 3],

  /* ---------- HONG KONG & TAIWAN ---------- */
  ["SCMP (Post Magazine)", "HK", "MM", "HIGH", 4, 5, 4, 2, 4],
  ["Time Out Hong Kong", "HK", "LM", "MED", 4, 3, 4, 3, 4],
  ["HK01", "HK", "MM", "MED", 3, 5, 4, 2, 3],
  ["Sassy Hong Kong", "HK", "LM", "LOW", 4, 2, 4, 4, 2],
  ["Localiiz", "HK", "LM", "LOW", 4, 2, 4, 4, 2],
  ["Cityline", "HK", "ET", "MED", 5, 4, 4, 3, 3],
  ["HK Ticketing", "HK", "ET", "MED", 5, 3, 4, 3, 3],
  ["Clockenflap", "HK", "EO", "MED", 5, 3, 5, 3, 3],
  ["Hong Kong Sevens (HKRU)", "HK", "AD", "MED", 5, 4, 5, 2, 3],
  ["Hong Kong Tourism Board", "HK", "DM", "MED", 5, 5, 4, 1, 3],
  ["KKTIX", "TW", "ET", "MED", 4, 3, 4, 4, 3],
  ["Tixcraft", "TW", "ET", "MED", 5, 4, 4, 3, 3],
  ["ibon ticketing", "TW", "ET", "MED", 5, 4, 4, 2, 3],
  ["ETtoday Travel", "TW", "MM", "MED", 4, 4, 4, 2, 3],
  ["Taiwan Tourism Administration", "TW", "DM", "MED", 5, 4, 4, 1, 3],

  /* ---------- SOUTH KOREA ---------- */
  ["Ticketlink", "KR", "ET", "MED", 5, 4, 4, 2, 3],
  ["Yes24 Ticket", "KR", "ET", "MED", 5, 4, 4, 2, 3],
  ["Melon Ticket", "KR", "ET", "MED", 5, 4, 4, 2, 3],
  ["Collab Asia", "KR", "CN", "HIGH", 3, 4, 4, 2, 5],
  ["Sandbox Network", "KR", "CN", "HIGH", 3, 4, 4, 2, 5],
  ["DIA TV (CJ ENM)", "KR", "CN", "HIGH", 3, 4, 4, 2, 5],
  ["Creatrip", "KR", "TP", "MED", 5, 3, 4, 3, 3],
  ["Korea JoongAng Daily", "KR", "MM", "LOW", 3, 3, 4, 2, 2],
  ["10 Magazine Korea", "KR", "LM", "LOW", 4, 2, 4, 4, 2],
  ["Seoul Marathon (Dong-A)", "KR", "AD", "LOW", 5, 2, 5, 2, 2],
  ["Korea Tourism Organization", "KR", "DM", "MED", 5, 5, 4, 1, 3],
];

const EXCLUDED = [
  ["Klook", "Sells accommodation and experiences directly"],
  ["KKday", "Sells accommodation and experiences directly"],
  ["Agoda", "OTA — competes for the booking"],
  ["Traveloka", "OTA — competes for the booking"],
  ["Trip.com", "OTA — competes for the booking"],
  ["MakeMyTrip", "OTA — competes for the booking"],
  ["Goibibo", "OTA — competes for the booking"],
  ["Cleartrip", "OTA — competes for the booking"],
  ["Yatra", "OTA — competes for the booking"],
  ["EaseMyTrip", "OTA — competes for the booking"],
  ["ixigo", "Sells hotels alongside rail and air"],
  ["TravelTriangle", "Sells packages including accommodation"],
  ["Thrillophilia", "Sells tours and stays directly"],
  ["Webjet", "OTA — competes for the booking"],
  ["AirAsia MOVE", "OTA — competes for the booking"],
  ["tiket.com", "OTA — competes for the booking"],
  ["Pegipegi", "OTA — competes for the booking"],
  ["OYO", "Accommodation supply"],
  ["Treebo", "Accommodation supply"],
  ["Yanolja", "Accommodation supply — also owns Interpark ticketing"],
  ["Interpark Ticket", "Ticketing, but parent Yanolja sells accommodation — conflict"],
  ["Rakuten Travel", "Domestic JP accommodation incumbent"],
  ["Jalan (Recruit)", "Domestic JP accommodation incumbent"],
  ["Rurubu / JTB", "Sells travel and accommodation directly"],
  ["Voyagin", "Sells experiences and stays"],
  ["Coupang Travel", "Sells accommodation directly"],
  ["Airline direct sites", "Sell accommodation in bundles"],
];

const EXPANSION = [
  { name: "TEG / Ticketek", since: "Partner since 2019", what: "Ticketek, Eventopia and Softix. Described at signing as Asia Pacific's leading ticketing platform, 20m+ tickets a year across AU and NZ.", q: "Does the existing agreement cover TEG's Asian entities, and if not, why not?", src: "stay22.com/case-studies · INTIX release, 19 Nov 2019" },
  { name: "Time Out", since: "Named partner, Feb 2026", what: "Global city and lifestyle publisher, named alongside Lonely Planet as a large-scale Stay22 publisher partner.", q: "Editions run in Tokyo, Hong Kong, Singapore, Sydney and Melbourne. Are the Asian editions live, or is the deal scoped elsewhere?", src: "Stay22 / Summit Partners announcement, 26 Feb 2026" },
  { name: "Travelier Group", since: "Named partner, Feb 2026", what: "Owns 12Go (Singapore HQ, SEA's leading transport platform), Bookaway, SeatOS and Traveling.com.", q: "12Go route pages are the highest-intent accommodation surface in SEA. Is the group deal fully deployed on them?", src: "Summit Partners announcement · travelier.com/brands" },
  { name: "Lonely Planet", since: "Named partner, Feb 2026", what: "Global travel publisher with deep destination coverage across every Asian market on the beachhead list.", q: "Are APAC destination pages monetised to the same standard as the rest of the estate?", src: "Stay22 / Summit Partners announcement, 26 Feb 2026" },
];
/* ------------------------------------- 25 fully profiled pursuit accounts -- */
const CORE = [
  { n: "Urban List", m: "AU", g: "LM", nd: "MED", s: { i: 5, a: 4, l: 5, e: 4, r: 5 },
    leak: ["Heavy travel and stay content monetised through advertising", "Accommodation links appear untagged across guide content", "No visible multi-OTA routing"],
    sig: [{ t: "MONETISATION", x: "Display and search-referral compression is the sector-wide 2026 pressure", d: "2026", st: "H" }, { t: "CONTENT", x: "Large evergreen 'where to stay' and city-guide library", d: "ongoing", st: "H" }],
    buyer: "Commercial / revenue director — not the travel editor",
    open: "Leakage audit across the travel and stay content, quantified before the first call.",
    rep: "Time Out precedent applied locally. Opens Broadsheet and Concrete Playground." },
  { n: "MATCHA", m: "JP", g: "TP", nd: "MED", s: { i: 5, a: 3, l: 5, e: 4, r: 5 },
    leak: ["Dense multilingual destination content", "Likely single-OTA dependency across language editions", "Roam routing by reader geography is the direct fix"],
    sig: [{ t: "CONTENT", x: "Multilingual inbound editions — check for new language or prefecture coverage", d: "watch", st: "H" }, { t: "GROWTH", x: "Japan inbound tourism at record strength", d: "2025–26", st: "H" }],
    buyer: "Commercial / BD lead, plus whoever owns the CMS",
    open: "Does supplier choice change conversion across your language editions?",
    rep: "Proves the model outside English. Produces the localisation memo for Product." },
  { n: "Rome2Rio (Omio Group)", m: "AU", g: "TR", nd: "MED", s: { i: 5, a: 5, l: 4, e: 3, r: 5 },
    leak: ["Already shows accommodation via an Expedia partnership — this is NOT an absence case", "Single-supplier routing across a global, geographically diverse audience", "Route search = destination + date, the purest intent surface there is"],
    sig: [{ t: "MONETISATION", x: "Publicly expanded its advertising business, moving away from programmatic toward native and sponsored formats", d: "Mar 2025", st: "V", src: "omio.com corporate newsroom" }, { t: "AUDIENCE", x: "Reports over 600 million annual visitors", d: "Mar 2025", st: "V", src: "omio.com corporate newsroom" }],
    buyer: "Commercial and partnerships leadership, Melbourne — with Omio group visibility",
    open: "Does supplier choice measurably change conversion on their non-US traffic?",
    rep: "Defines the transport / trip-planning play. Complements the Travelier relationship." },
  { n: "BookMyShow", m: "IN", g: "ET", nd: "HIGH", s: { i: 5, a: 5, l: 5, e: 3, r: 4 },
    leak: ["Location + date + audience on every event page", "Out-of-city attendance almost entirely unmonetised for accommodation"],
    sig: [{ t: "GROWTH", x: "International touring into India and SEA has expanded sharply", d: "2025–26", st: "H" }, { t: "TRAVEL", x: "Watch large international tour announcements and new city launches", d: "watch", st: "H" }],
    buyer: "VP Product / head of new revenue, with the India commercial team",
    open: "MAP on out-of-city event pages only, where accommodation intent is unambiguous.",
    rep: "Ticketek and TicketOne are the precedent. This makes three, across three continents." },
  { n: "japan-guide.com", m: "JP", g: "TP", nd: "LOW", s: { i: 5, a: 4, l: 4, e: 4, r: 4 },
    leak: ["Deep destination and itinerary library", "Accommodation intent concentrated on prefecture and city pages"],
    sig: [{ t: "CONTENT", x: "Long-standing evergreen destination archive", d: "ongoing", st: "H" }],
    buyer: "Commercial lead / owner",
    open: "Count untagged and broken accommodation links across the prefecture pages first.",
    rep: "Second Japanese proof point after MATCHA. Confirms the play, not just the account." },
  { n: "Moshtix", m: "AU", g: "ET", nd: "MED", s: { i: 4, a: 3, l: 5, e: 4, r: 5 },
    leak: ["Event pages with no accommodation surface", "Festival and regional gigs = high out-of-town attendance"],
    sig: [{ t: "TRAVEL", x: "Festival and tour line-up announcements are the trigger", d: "watch", st: "H" }],
    buyer: "Head of digital / e-commerce",
    open: "Lead with Ticketek — a local name, same category, already a Stay22 partner.",
    rep: "Warm reference sale. Fastest ticketing win outside the existing TEG relationship." },
  { n: "TripZilla / Travelogy", m: "SG", g: "TP", nd: "HIGH", s: { i: 5, a: 5, l: 4, e: 4, r: 4 },
    leak: ["Multi-edition SEA footprint — SG, MY, ID, IN, PH", "One script, five markets"],
    sig: [{ t: "CONTENT", x: "Watch for new country editions and expanded destination coverage", d: "watch", st: "H" }],
    buyer: "Head of commercial / revenue, plus editorial ops owner",
    open: "One relationship, five markets. Audit the archive before the call.",
    rep: "Hub economics. Delivers partners in markets other than Singapore." },
  { n: "AnyMind Group", m: "SG", g: "CN", nd: "HIGH", s: { i: 4, a: 5, l: 4, e: 3, r: 5 },
    leak: ["Roster-wide affiliate admin overhead", "Accommodation category likely unmanaged across creators"],
    sig: [{ t: "GROWTH", x: "Roster growth and new market launches", d: "watch", st: "H" }],
    buyer: "Creator ops / talent lead",
    open: "Pilot with ten travel creators, then a roster-wide agreement.",
    rep: "Network density HIGH — one contract, dozens of partners. This is how 50+ happens." },
  { n: "Escape (News Corp AU)", m: "AU", g: "MM", nd: "MED", s: { i: 5, a: 5, l: 4, e: 2, r: 4 },
    leak: ["Travel vertical monetised as ad inventory, not commerce", "Nova monetises intent without touching existing ad slots"],
    sig: [{ t: "PEOPLE", x: "Watch commerce and affiliate hires inside the group", d: "watch", st: "H" }],
    buyer: "Commerce / affiliate revenue lead at News Corp Australia",
    open: "Nova on evergreen destination content, one section, measured on incremental RPM.",
    rep: "Highest-RPM publisher reference in the region." },
  { n: "LIVE JAPAN (Gurunavi)", m: "JP", g: "TP", nd: "LOW", s: { i: 5, a: 4, l: 4, e: 3, r: 4 },
    leak: ["Inbound-visitor content with strong stay intent", "Multilingual audience, likely single-supplier routing"],
    sig: [{ t: "GROWTH", x: "Record inbound tourism to Japan", d: "2025–26", st: "H" }],
    buyer: "Digital commercial lead",
    open: "Same wedge as MATCHA. Run both in parallel to test the segment, not the champion.",
    rep: "Second Japanese account — required before any Japan playbook is written." },
  { n: "District", m: "IN", g: "ET", nd: "MED", s: { i: 4, a: 4, l: 5, e: 3, r: 4 },
    leak: ["Newer events platform, monetisation stack still forming", "No accommodation surface on event pages"],
    sig: [{ t: "GROWTH", x: "Platform build-out and category expansion", d: "watch", st: "H" }],
    buyer: "Product / new revenue lead",
    open: "Early-stage platforms buy ancillary revenue faster. Small integration, clear metric.",
    rep: "Pairs with BookMyShow to prove the India events play twice." },
  { n: "Broadsheet", m: "AU", g: "LM", nd: "LOW", s: { i: 4, a: 3, l: 5, e: 4, r: 4 },
    leak: ["City and travel guides monetised through advertising and partnerships", "Stay content with no booking surface"],
    sig: [{ t: "CONTENT", x: "Expanding city and travel coverage", d: "watch", st: "H" }],
    buyer: "Commercial director",
    open: "Follows Urban List. Same play, second account, confirms the segment.",
    rep: "Third AU publisher — the point at which the play becomes a playbook." },
  { n: "TheSmartLocal", m: "SG", g: "TP", nd: "MED", s: { i: 4, a: 4, l: 4, e: 4, r: 4 },
    leak: ["Multi-market editions", "Travel content sits alongside lifestyle — mixed intent density"],
    sig: [{ t: "CONTENT", x: "New market editions", d: "watch", st: "H" }],
    buyer: "Head of commercial",
    open: "Segment the travel vertical first — do not pitch the whole network.",
    rep: "Regional multiplier via the Singapore hub." },
  { n: "Traveller (Nine)", m: "AU", g: "MM", nd: "MED", s: { i: 5, a: 4, l: 4, e: 2, r: 4 },
    leak: ["Dedicated travel vertical inside a mass publisher", "Display-led monetisation"],
    sig: [{ t: "PEOPLE", x: "Watch commerce leadership changes at Nine", d: "watch", st: "H" }],
    buyer: "Commerce lead, Nine",
    open: "Same argument as Escape. Run both — mass publishers move slowly, so start two.",
    rep: "Confirms the mass-media play in the strongest market." },
  { n: "Humanitix", m: "AU", g: "ET", nd: "MED", s: { i: 4, a: 2, l: 4, e: 5, r: 4 },
    leak: ["Event pages with no accommodation layer", "Small, technically capable team — fast integration"],
    sig: [{ t: "GROWTH", x: "Event volume growth across AU/NZ", d: "watch", st: "H" }],
    buyer: "Product / commercial lead",
    open: "Highest Ease score in the set. Good first pilot to generate data fast.",
    rep: "Cheap, fast proof for the events play. Low revenue, high learning." },
  { n: "Partipost", m: "SG", g: "CN", nd: "HIGH", s: { i: 3, a: 4, l: 4, e: 3, r: 5 },
    leak: ["Large micro-creator base with fragmented affiliate links"],
    sig: [{ t: "GROWTH", x: "Market expansion and roster growth", d: "watch", st: "H" }],
    buyer: "Creator ops lead",
    open: "Ten travel creators first. Show per-creator uplift before a roster deal.",
    rep: "Second creator-network agreement. Two is what proves the motion." },
  { n: "Tripoto", m: "IN", g: "TP", nd: "HIGH", s: { i: 5, a: 4, l: 4, e: 3, r: 3 },
    leak: ["Community-generated itineraries with high stay intent", "Monetisation likely thin per session"],
    sig: [{ t: "CONTENT", x: "User-generated itinerary volume", d: "ongoing", st: "H" }],
    buyer: "Head of monetisation / commercial",
    open: "Tests both the India publisher play and the creator-network hypothesis at once.",
    rep: "Network density asserted publicly but NOT evidenced. Test, do not bet." },
  { n: "Concrete Playground", m: "AU", g: "LM", nd: "LOW", s: { i: 4, a: 3, l: 4, e: 4, r: 4 },
    leak: ["City and escape content, advertising-led"],
    sig: [{ t: "CONTENT", x: "Travel and 'weekend escape' content growth", d: "watch", st: "H" }],
    buyer: "Commercial director",
    open: "Third in the AU city-media sequence. Reference-led by then.",
    rep: "Completes the AU city-guide cohort." },
  { n: "Curly Tales", m: "IN", g: "TP", nd: "MED", s: { i: 4, a: 4, l: 4, e: 4, r: 3 },
    leak: ["Creator-led travel media, strong social distribution", "Site-side monetisation likely underbuilt"],
    sig: [{ t: "GROWTH", x: "Audience and format expansion", d: "watch", st: "H" }],
    buyer: "Founder / head of revenue",
    open: "Creator-media hybrid — sell the script, not the enterprise contract.",
    rep: "Tests whether India creator-media economics clear the acquisition cost." },
  { n: "Ticket PIA", m: "JP", g: "ET", nd: "MED", s: { i: 5, a: 5, l: 4, e: 2, r: 3 },
    leak: ["Very large event volume", "No accommodation surface on event pages"],
    sig: [{ t: "TRAVEL", x: "Major tour and venue announcements", d: "watch", st: "H" }],
    buyer: "Digital / e-commerce lead",
    open: "Japanese-language sale. Sequence after a Japanese publisher reference exists.",
    rep: "Combines the Japan and events plays. High value, slowest cycle." },
  { n: "redBus", m: "IN", g: "TR", nd: "MED", s: { i: 4, a: 5, l: 4, e: 2, r: 3 },
    leak: ["Route pages = destination + date", "Accommodation booked entirely off-platform"],
    sig: [{ t: "TRAVEL", x: "New route and city launches", d: "watch", st: "H" }],
    buyer: "Product / growth lead",
    open: "Rome2Rio play, Indian economics. Check parent-group conflicts before outreach.",
    rep: "Extends the transport play into India.",
    warn: "Ownership sits inside a group with accommodation interests — confirm conflict status before any outreach." },
  { n: "Australian Traveller", m: "AU", g: "TP", nd: "LOW", s: { i: 5, a: 2, l: 4, e: 4, r: 3 },
    leak: ["Pure travel intent, smaller audience", "Accommodation content central to the proposition"],
    sig: [{ t: "CONTENT", x: "Evergreen destination and stay content", d: "ongoing", st: "H" }],
    buyer: "Publisher / commercial lead",
    open: "Highest intent density in the AU set. Small but fast.",
    rep: "Quick AU proof point while the mass publishers move slowly." },
  { n: "Gushcloud International", m: "SG", g: "CN", nd: "HIGH", s: { i: 3, a: 3, l: 4, e: 3, r: 5 },
    leak: ["Multi-market creator roster", "No accommodation monetisation layer"],
    sig: [{ t: "GROWTH", x: "Market and roster expansion", d: "watch", st: "H" }],
    buyer: "Talent / creator ops lead",
    open: "Third network conversation. Run all three in parallel — cheap discovery.",
    rep: "Network density HIGH. Korea access as a by-product." },
  { n: "Holidify", m: "IN", g: "TP", nd: "LOW", s: { i: 5, a: 3, l: 4, e: 4, r: 2 },
    leak: ["Destination-guide SEO model", "Accommodation intent high, monetisation likely thin"],
    sig: [{ t: "CONTENT", x: "Destination page footprint", d: "ongoing", st: "H" }],
    buyer: "Founder / growth lead",
    open: "Self-serve first. Pull up to managed only if revenue per session justifies it.",
    rep: "Data point on whether Indian publisher economics work at all." },
  { n: "Ironman Oceania", m: "AU", g: "AD", nd: "MED", s: { i: 5, a: 2, l: 5, e: 3, r: 2 },
    leak: ["Every entrant needs a hotel near the start line on a known date", "Nobody has ever pitched them accommodation revenue"],
    sig: [{ t: "TRAVEL", x: "Race calendar publication is the trigger", d: "watch", st: "H" }],
    buyer: "Commercial / sponsorship lead",
    open: "One event, one map, revenue share, no fee. Smallest possible test.",
    rep: "If it works it defines a category nobody else is looking at." },
];

/* --------------------------------------------------- merge the universe --- */
const ACCOUNTS = [
  ...CORE.map((c, i) => ({ ...c, id: "c" + i, status: "PROFILED" })),
  ...BULK.map(([n, m, g, nd, i, a, l, e, r], k) => ({
    id: "b" + k, n, m, g, nd, status: "MAPPED",
    s: { i, a, l, e, r },
    leak: TEMPLATE[g].leak, buyer: TEMPLATE[g].buyer, sig: [], rep: "", open: "",
  })),
];

/* ------------------------------------------------------------------ bits --- */
const Pill = ({ children, bg, fg, bold }) => (
  <span style={{ background: bg, color: fg, fontWeight: bold ? 700 : 600, fontSize: 10, padding: "3px 8px", borderRadius: 999, whiteSpace: "nowrap" }}>{children}</span>
);
const bandStyle = (b) => (b === "HUNT" ? { bg: T.navy, fg: "#fff" } : b === "DEVELOP" ? { bg: T.tint2, fg: T.navy2 } : { bg: T.slate, fg: T.muted });
const Tab = ({ active, onClick, icon: Icon, children }) => (
  <button onClick={onClick} style={{ display: "flex", alignItems: "center", gap: 7, padding: "9px 15px", borderRadius: 8, border: "none", cursor: "pointer", background: active ? T.navy : "transparent", color: active ? "#fff" : T.muted, fontWeight: 700, fontSize: 13 }}>
    <Icon size={15} /> {children}
  </button>
);
const Sel = ({ value, onChange, children }) => (
  <select value={value} onChange={onChange} style={{ padding: "6px 8px", border: `1px solid ${T.line}`, borderRadius: 7, fontSize: 12, background: "#fff", color: T.ink }}>{children}</select>
);

/* -------------------------------------------------------------------- app -- */
export default function QuarryStay22() {
  const [view, setView] = useState("queue");
  const [w, setW] = useState(() => Object.fromEntries(DIMS.map((d) => [d.k, d.w])));
  const [q, setQ] = useState("");
  const [mkt, setMkt] = useState("All");
  const [seg, setSeg] = useState("All");
  const [st, setSt] = useState("All");
  const [ndOnly, setNdOnly] = useState(false);
  const [sel, setSel] = useState(null);
  const [auditUrl, setAuditUrl] = useState("");
  const [auditing, setAuditing] = useState(false);
  const [audit, setAudit] = useState(null);
  const [auditErr, setAuditErr] = useState("");
  const API = "/api/leak-audit";

  const runAudit = async () => {
    if (!auditUrl.trim()) return;
    setAuditing(true); setAudit(null); setAuditErr("");
    try {
      const r = await fetch(`${API}?url=${encodeURIComponent(auditUrl.trim())}`);
      const j = await r.json();
      if (j.error) setAuditErr(j.error); else setAudit(j);
    } catch {
      setAuditErr("Could not reach the audit endpoint. It runs as a serverless function at /api/leak-audit — in local preview without that route, this call will fail.");
    } finally { setAuditing(false); }
  };

  const ranked = useMemo(() => ACCOUNTS
    .map((a) => ({ ...a, v: score(a, w) }))
    .filter((a) => mkt === "All" || a.m === mkt)
    .filter((a) => seg === "All" || a.g === seg)
    .filter((a) => st === "All" || a.status === st)
    .filter((a) => !ndOnly || a.nd === "HIGH")
    .filter((a) => (a.n + SEGMENTS[a.g] + MARKETS[a.m]).toLowerCase().includes(q.toLowerCase()))
    .sort((x, y) => y.v - x.v), [w, q, mkt, seg, st, ndOnly]);

  const cur = sel ? ranked.find((a) => a.id === sel) || ACCOUNTS.map((a) => ({ ...a, v: score(a, w) })).find((a) => a.id === sel) : ranked[0];
  const totalW = DIMS.reduce((s, d) => s + w[d.k], 0);
  const allScored = ACCOUNTS.map((a) => ({ ...a, v: score(a, w) }));
  const hunts = allScored.filter((a) => band(a.v) === "HUNT").length;

  const matrix = useMemo(() => {
    const rows = {};
    Object.keys(MARKETS).forEach((m) => { rows[m] = {}; Object.keys(SEGMENTS).forEach((g) => (rows[m][g] = 0)); });
    ACCOUNTS.forEach((a) => rows[a.m][a.g]++);
    return rows;
  }, []);

  return (
    <div style={{ fontFamily: "Calibri, Arial, sans-serif", background: T.white, color: T.ink, minHeight: "100vh" }}>
      {/* header */}
      <div style={{ background: T.navy, padding: "16px 26px", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
        <div>
          <div style={{ color: "#fff", fontSize: 21, fontWeight: 800, letterSpacing: -0.3, fontFamily: "Arial" }}>
            Quarry <span style={{ color: T.sky, fontWeight: 600 }}>for Stay22</span>
          </div>
          <div style={{ color: T.sky, fontSize: 12, marginTop: 2 }}>APAC account universe · Intent × Audience × Leakage × Ease × Replication</div>
        </div>
        <div style={{ display: "flex", gap: 20, flexWrap: "wrap" }}>
          {[["Accounts scored", ACCOUNTS.length], ["Fully profiled", CORE.length], ["In HUNT band", hunts], ["Already partners", EXPANSION.length], ["Gated out", EXCLUDED.length]].map(([l, n]) => (
            <div key={l} style={{ textAlign: "right" }}>
              <div style={{ color: "#fff", fontSize: 20, fontWeight: 800, fontFamily: "Arial" }}>{n}</div>
              <div style={{ color: T.sky, fontSize: 10.5 }}>{l}</div>
            </div>
          ))}
        </div>
      </div>

      <div style={{ borderBottom: `1px solid ${T.line}`, padding: "8px 20px", display: "flex", gap: 4, flexWrap: "wrap" }}>
        <Tab active={view === "queue"} onClick={() => setView("queue")} icon={Radar}>Pursuit queue</Tab>
        <Tab active={view === "coverage"} onClick={() => setView("coverage")} icon={Grid3x3}>Coverage</Tab>
        <Tab active={view === "expansion"} onClick={() => setView("expansion")} icon={Handshake}>Expansion</Tab>
        <Tab active={view === "excluded"} onClick={() => setView("excluded")} icon={Ban}>Gated out</Tab>
        <Tab active={view === "audit"} onClick={() => setView("audit")} icon={FlaskConical}>Leak audit</Tab>
        <Tab active={view === "method"} onClick={() => setView("method")} icon={Layers}>Method</Tab>
      </div>

      {/* ------------------------------------------------------------ QUEUE */}
      {view === "queue" && (
        <div style={{ display: "flex", gap: 16, padding: 20, alignItems: "flex-start", flexWrap: "wrap" }}>
          <div style={{ width: 250, flexShrink: 0 }}>
            <div style={{ border: `1px solid ${T.line}`, borderRadius: 10, padding: 14, background: T.soft }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                <div style={{ fontWeight: 800, fontSize: 12.5, color: T.navy }}>MODEL WEIGHTS</div>
                <button onClick={() => setW(Object.fromEntries(DIMS.map((d) => [d.k, d.w])))} style={{ border: "none", background: "none", cursor: "pointer", color: T.blue, display: "flex", alignItems: "center", gap: 3, fontSize: 11, fontWeight: 700 }}>
                  <RotateCcw size={12} /> reset
                </button>
              </div>
              <div style={{ fontSize: 10.5, color: T.muted, marginBottom: 10, lineHeight: 1.4 }}>Move a slider and all {ACCOUNTS.length} accounts re-rank. This is a model, not a list.</div>
              {DIMS.map((d) => (
                <div key={d.k} style={{ marginBottom: 9 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11.5, fontWeight: 700 }}>
                    <span>{d.label}</span><span style={{ color: T.blue }}>{Math.round((w[d.k] / totalW) * 100)}%</span>
                  </div>
                  <input type="range" min="0" max="40" value={w[d.k]} onChange={(e) => setW({ ...w, [d.k]: Number(e.target.value) })} style={{ width: "100%", accentColor: T.blue }} />
                </div>
              ))}
            </div>

            <div style={{ border: `1px solid ${T.line}`, borderRadius: 10, padding: 14, marginTop: 12 }}>
              <div style={{ fontWeight: 800, fontSize: 12.5, color: T.navy, marginBottom: 8 }}>FILTERS</div>
              <div style={{ position: "relative", marginBottom: 8 }}>
                <Search size={13} style={{ position: "absolute", left: 8, top: 8, color: T.muted }} />
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search 245 accounts" style={{ width: "100%", padding: "6px 8px 6px 26px", border: `1px solid ${T.line}`, borderRadius: 7, fontSize: 12, boxSizing: "border-box" }} />
              </div>
              <div style={{ display: "grid", gap: 7 }}>
                <Sel value={mkt} onChange={(e) => setMkt(e.target.value)}>
                  <option value="All">All markets</option>
                  {Object.entries(MARKETS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </Sel>
                <Sel value={seg} onChange={(e) => setSeg(e.target.value)}>
                  <option value="All">All segments</option>
                  {Object.entries(SEGMENTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </Sel>
                <Sel value={st} onChange={(e) => setSt(e.target.value)}>
                  <option value="All">Profiled and mapped</option>
                  <option value="PROFILED">Fully profiled only</option>
                  <option value="MAPPED">Mapped, not yet profiled</option>
                </Sel>
              </div>
              <label style={{ display: "flex", alignItems: "center", gap: 7, fontSize: 11.5, cursor: "pointer", marginTop: 9 }}>
                <input type="checkbox" checked={ndOnly} onChange={(e) => setNdOnly(e.target.checked)} style={{ accentColor: T.blue }} />
                Network density HIGH only
              </label>
              <div style={{ marginTop: 10, fontSize: 11, color: T.muted }}>
                <b style={{ color: T.navy }}>{ranked.length}</b> of {ACCOUNTS.length} accounts shown
              </div>
            </div>
          </div>

          {/* ranked list */}
          <div style={{ flex: 1, minWidth: 340 }}>
            <div style={{ border: `1px solid ${T.line}`, borderRadius: 10, overflow: "hidden" }}>
              <div style={{ background: T.navy, color: "#fff", display: "flex", padding: "8px 12px", fontSize: 10.5, fontWeight: 700 }}>
                <div style={{ width: 30 }}>#</div>
                <div style={{ flex: 1 }}>ACCOUNT</div>
                <div style={{ width: 78 }}>MARKET</div>
                <div style={{ width: 30, textAlign: "center" }}>ND</div>
                <div style={{ width: 86, textAlign: "right" }}>SCORE</div>
              </div>
              <div style={{ maxHeight: 620, overflowY: "auto" }}>
                {ranked.map((a, i) => {
                  const b = band(a.v), bs = bandStyle(b), active = cur && cur.id === a.id;
                  return (
                    <div key={a.id} onClick={() => setSel(a.id)} style={{ display: "flex", alignItems: "center", padding: "8px 12px", cursor: "pointer", borderTop: `1px solid ${T.line}`, background: active ? T.tint : "#fff" }}>
                      <div style={{ width: 30, color: T.muted, fontSize: 11 }}>{i + 1}</div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                          <span style={{ fontWeight: 700, fontSize: 12.5 }}>{a.n}</span>
                          {a.status === "PROFILED" && <Pill bg={T.tint2} fg={T.blue} bold>PROFILED</Pill>}
                        </div>
                        <div style={{ color: T.muted, fontSize: 10.5 }}>{SEGMENTS[a.g]}</div>
                      </div>
                      <div style={{ width: 78, color: T.muted, fontSize: 11 }}>{MARKETS[a.m]}</div>
                      <div style={{ width: 30, textAlign: "center", color: T.blue, fontWeight: 800, fontSize: 10 }}>{a.nd === "HIGH" ? "ND" : ""}</div>
                      <div style={{ width: 86, textAlign: "right", display: "flex", justifyContent: "flex-end", gap: 6, alignItems: "center" }}>
                        <Pill bg={bs.bg} fg={bs.fg} bold>{b}</Pill>
                        <span style={{ fontWeight: 800, fontSize: 12.5, fontFamily: "Arial" }}>{a.v.toFixed(2)}</span>
                      </div>
                    </div>
                  );
                })}
                {ranked.length === 0 && <div style={{ padding: 20, color: T.muted, fontSize: 12 }}>No accounts match those filters.</div>}
              </div>
            </div>
          </div>

          {/* detail */}
          {cur && (
            <div style={{ width: 320, flexShrink: 0 }}>
              <div style={{ border: `1px solid ${T.line}`, borderRadius: 10, overflow: "hidden" }}>
                <div style={{ background: T.navy, padding: "12px 14px" }}>
                  <div style={{ color: "#fff", fontWeight: 800, fontSize: 15, fontFamily: "Arial" }}>{cur.n}</div>
                  <div style={{ color: T.sky, fontSize: 11 }}>{MARKETS[cur.m]} · {SEGMENTS[cur.g]}</div>
                </div>
                <div style={{ padding: 14 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                    <Pill bg={cur.status === "PROFILED" ? T.tint2 : T.slate} fg={cur.status === "PROFILED" ? T.blue : T.muted} bold>{cur.status}</Pill>
                    <Pill bg={T.slate} fg={T.muted}>ND {cur.nd}</Pill>
                  </div>

                  <div style={{ fontWeight: 800, fontSize: 11, color: T.navy, marginBottom: 6 }}>SCORE BREAKDOWN</div>
                  {DIMS.map((d) => (
                    <div key={d.k} style={{ marginBottom: 5 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10.5 }}>
                        <span>{d.label}</span><span style={{ color: T.muted }}>{cur.s[d.k]}/5</span>
                      </div>
                      <div style={{ height: 5, background: T.slate, borderRadius: 3 }}>
                        <div style={{ height: 5, width: `${(cur.s[d.k] / 5) * 100}%`, background: d.k === "l" || d.k === "r" ? T.blue : T.sky, borderRadius: 3 }} />
                      </div>
                    </div>
                  ))}

                  {cur.warn && (
                    <div style={{ marginTop: 12, background: "#FFF8E6", border: "1px solid #E8D5A3", borderRadius: 7, padding: 9, display: "flex", gap: 7 }}>
                      <AlertTriangle size={13} color="#8A6A1F" style={{ flexShrink: 0, marginTop: 1 }} />
                      <div style={{ fontSize: 10.5, color: "#6B5416", lineHeight: 1.4 }}>{cur.warn}</div>
                    </div>
                  )}

                  <div style={{ fontWeight: 800, fontSize: 11, color: T.navy, margin: "14px 0 6px" }}>
                    LEAK HYPOTHESIS {cur.status === "MAPPED" && <span style={{ color: T.muted, fontWeight: 600 }}>· segment default</span>}
                  </div>
                  {cur.leak.map((l, i) => (
                    <div key={i} style={{ display: "flex", gap: 6, marginBottom: 4 }}>
                      <div style={{ width: 5, height: 5, borderRadius: 3, background: T.blue, marginTop: 5, flexShrink: 0 }} />
                      <div style={{ fontSize: 11, lineHeight: 1.4 }}>{l}</div>
                    </div>
                  ))}

                  <div style={{ fontWeight: 800, fontSize: 11, color: T.navy, margin: "14px 0 6px" }}>SIGNALS</div>
                  {cur.sig.length === 0 ? (
                    <div style={{ background: T.slate, borderRadius: 7, padding: 10, fontSize: 10.5, color: T.muted, lineHeight: 1.45 }}>
                      Not yet profiled. Mapped accounts carry a segment-default hypothesis and no account-specific signals.
                      Profiling adds: a live leak count, a named buyer, a dated trigger and an opening test.
                    </div>
                  ) : cur.sig.map((s, i) => (
                    <div key={i} style={{ background: T.soft, borderRadius: 7, padding: 9, marginBottom: 6 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 3 }}>
                        <Pill bg={T.tint2} fg={T.navy2} bold>{s.t}</Pill>
                        {s.st === "V"
                          ? <span style={{ display: "flex", alignItems: "center", gap: 3, fontSize: 9.5, fontWeight: 700, color: T.blue }}><CheckCircle2 size={11} />VERIFIED</span>
                          : <span style={{ display: "flex", alignItems: "center", gap: 3, fontSize: 9.5, fontWeight: 700, color: T.muted }}><HelpCircle size={11} />TO VERIFY</span>}
                      </div>
                      <div style={{ fontSize: 10.5, lineHeight: 1.4 }}>{s.x}</div>
                      <div style={{ fontSize: 9.5, color: T.muted, marginTop: 3 }}>{s.d}{s.src ? ` · ${s.src}` : ""}</div>
                    </div>
                  ))}

                  <div style={{ fontWeight: 800, fontSize: 11, color: T.navy, margin: "12px 0 4px" }}>FIRST BUYER</div>
                  <div style={{ fontSize: 11, lineHeight: 1.4 }}>{cur.buyer}</div>

                  {cur.open && (<>
                    <div style={{ fontWeight: 800, fontSize: 11, color: T.navy, margin: "12px 0 4px" }}>OPENING TEST</div>
                    <div style={{ fontSize: 11, lineHeight: 1.4, fontStyle: "italic" }}>{cur.open}</div>
                  </>)}

                  {cur.rep && (
                    <div style={{ background: T.tint, borderRadius: 7, padding: 10, marginTop: 12 }}>
                      <div style={{ fontWeight: 800, fontSize: 10, color: T.blue, marginBottom: 3 }}>REPLICATION VALUE</div>
                      <div style={{ fontSize: 10.5, color: T.navy, lineHeight: 1.4 }}>{cur.rep}</div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* --------------------------------------------------------- COVERAGE */}
      {view === "coverage" && (
        <div style={{ padding: 22 }}>
          <div style={{ fontSize: 17, fontWeight: 800, color: T.navy, fontFamily: "Arial" }}>Where the universe is thin, and where it is deep.</div>
          <div style={{ fontSize: 12.5, color: T.muted, marginTop: 3, marginBottom: 16, maxWidth: 900 }}>
            {ACCOUNTS.length} named accounts across 13 markets and 9 segments. Thin cells are not necessarily gaps — they are either markets that were deliberately deprioritised, or genuine research debt. Both are worth knowing before a quarterly review.
          </div>
          <div style={{ overflowX: "auto", border: `1px solid ${T.line}`, borderRadius: 10 }}>
            <table style={{ borderCollapse: "collapse", width: "100%", fontSize: 11.5 }}>
              <thead>
                <tr style={{ background: T.navy, color: "#fff" }}>
                  <th style={{ padding: "9px 12px", textAlign: "left", fontSize: 10.5 }}>MARKET</th>
                  {Object.entries(SEGMENTS).map(([k, v]) => <th key={k} style={{ padding: "9px 6px", fontSize: 9.5, minWidth: 62 }}>{v.split(" ")[0].toUpperCase()}</th>)}
                  <th style={{ padding: "9px 12px", fontSize: 10.5 }}>TOTAL</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(MARKETS).map(([mk, mv]) => {
                  const tot = Object.values(matrix[mk]).reduce((a, b) => a + b, 0);
                  return (
                    <tr key={mk} style={{ borderTop: `1px solid ${T.line}` }}>
                      <td style={{ padding: "7px 12px", fontWeight: 700 }}>{mv}</td>
                      {Object.keys(SEGMENTS).map((g) => {
                        const n = matrix[mk][g];
                        const bgc = n >= 6 ? "#A9C3F8" : n >= 3 ? "#D2E0FB" : n >= 1 ? "#EDF2FE" : "#fff";
                        return <td key={g} style={{ padding: "7px 6px", textAlign: "center", background: bgc, color: n ? T.navy : "#C9D2E4", fontWeight: n >= 3 ? 700 : 500 }}>{n || "·"}</td>;
                      })}
                      <td style={{ padding: "7px 12px", textAlign: "center", fontWeight: 800, color: T.blue }}>{tot}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px,1fr))", gap: 12, marginTop: 16 }}>
            {[["Depth follows the beachheads", "Australia, Japan, India and Singapore carry the bulk of the universe. That is deliberate — it matches the three-market call plus the hub."],
              ["Thin by design, not by accident", "Vietnam, Taiwan and Indonesia are lightly mapped because they are watchlist markets. Mapping them properly is a wave-two task, not a year-one one."],
              ["Destination bodies are a live question", "14 tourism boards are in the universe and every one is flagged uncertain. High intent, but public-sector economics may block affiliate revenue entirely."]].map(([t, b]) => (
              <div key={t} style={{ border: `1px solid ${T.line}`, borderRadius: 10, padding: 13 }}>
                <div style={{ fontWeight: 800, fontSize: 12.5, color: T.navy, marginBottom: 4 }}>{t}</div>
                <div style={{ fontSize: 11.5, color: T.muted, lineHeight: 1.5 }}>{b}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* -------------------------------------------------------- EXPANSION */}
      {view === "expansion" && (
        <div style={{ padding: 22 }}>
          <div style={{ fontSize: 17, fontWeight: 800, color: T.navy, fontFamily: "Arial" }}>Already partners. Not prospects.</div>
          <div style={{ fontSize: 12.5, color: T.muted, marginTop: 3, marginBottom: 16, maxWidth: 900 }}>
            Stay22 has been in Asia Pacific since 2019. These four have significant APAC surface area. Expansion beats acquisition on cycle time, integration risk and win rate — so these are the first four questions, before any cold pursuit.
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 14 }}>
            {EXPANSION.map((e) => (
              <div key={e.name} style={{ border: `1px solid ${T.line}`, borderRadius: 10, overflow: "hidden" }}>
                <div style={{ background: T.navy, padding: "11px 14px" }}>
                  <div style={{ color: "#fff", fontWeight: 800, fontSize: 14, fontFamily: "Arial" }}>{e.name}</div>
                  <div style={{ color: T.sky, fontSize: 10.5 }}>{e.since}</div>
                </div>
                <div style={{ padding: 14 }}>
                  <div style={{ fontSize: 11.5, lineHeight: 1.45 }}>{e.what}</div>
                  <div style={{ background: T.tint, borderRadius: 7, padding: 10, marginTop: 10 }}>
                    <div style={{ fontWeight: 800, fontSize: 9.5, color: T.blue, marginBottom: 3 }}>THE QUESTION I WOULD ASK</div>
                    <div style={{ fontSize: 11, color: T.navy, lineHeight: 1.45 }}>{e.q}</div>
                  </div>
                  <div style={{ fontSize: 9.5, color: T.muted, marginTop: 8, fontStyle: "italic" }}>Source: {e.src}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* --------------------------------------------------------- EXCLUDED */}
      {view === "excluded" && (
        <div style={{ padding: 22 }}>
          <div style={{ fontSize: 17, fontWeight: 800, color: T.navy, fontFamily: "Arial" }}>The gate runs before the model.</div>
          <div style={{ fontSize: 12.5, color: T.muted, marginTop: 3, marginBottom: 16, maxWidth: 900 }}>
            These {EXCLUDED.length} companies have enormous travel-intent audiences and are structurally incapable of being demand partners. They compete for the booking Stay22 monetises. Applying this filter first removes roughly a third of a generic APAC target list.
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: 10, marginBottom: 20 }}>
            {EXCLUDED.map(([n, why]) => (
              <div key={n} style={{ border: `1px solid ${T.line}`, background: T.slate, borderRadius: 9, padding: 11 }}>
                <div style={{ fontWeight: 700, fontSize: 12.5, color: T.navy, textDecoration: "line-through", textDecorationColor: "#B9C2D6" }}>{n}</div>
                <div style={{ fontSize: 10.5, color: T.muted, marginTop: 2 }}>{why}</div>
              </div>
            ))}
          </div>
          <div style={{ border: `1px solid ${T.line}`, borderRadius: 10, padding: 16, maxWidth: 780 }}>
            <div style={{ fontWeight: 800, fontSize: 12, color: T.navy, marginBottom: 8 }}>DISQUALIFY FAST ON ANY OF THESE</div>
            {GATE.map((g, i) => (
              <div key={i} style={{ display: "flex", gap: 8, marginBottom: 6 }}>
                <Ban size={13} color={T.muted} style={{ flexShrink: 0, marginTop: 1 }} />
                <div style={{ fontSize: 11.5, lineHeight: 1.45 }}>{g}</div>
              </div>
            ))}
            <div style={{ background: T.tint, borderRadius: 7, padding: 10, marginTop: 10, fontSize: 11, color: T.navy, lineHeight: 1.45 }}>
              These are supply-side conversations, owned by a different team. Handing them over on day one is a better use of the relationship than a demand-side pitch that cannot work.
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------- LEAK AUDIT */}
      {view === "audit" && (
        <div style={{ padding: 22, maxWidth: 1000 }}>
          <div style={{ fontSize: 17, fontWeight: 800, color: T.navy, fontFamily: "Arial" }}>The leak audit</div>
          <div style={{ fontSize: 12.5, color: T.muted, marginTop: 3, marginBottom: 16 }}>
            For most B2B products you cannot see the customer's problem from outside the company. Here you can. Paste any public page — a destination guide, an event page, a route page.
          </div>

          <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
            <input value={auditUrl} onChange={(e) => setAuditUrl(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && runAudit()}
              placeholder="https://example.com/tokyo-travel-guide"
              style={{ flex: 1, padding: "10px 12px", border: `1px solid ${T.line}`, borderRadius: 8, fontSize: 13 }} />
            <button onClick={runAudit} disabled={auditing}
              style={{ background: auditing ? T.sky : T.blue, color: "#fff", border: "none", borderRadius: 8, padding: "10px 22px", fontWeight: 700, fontSize: 13, cursor: auditing ? "default" : "pointer" }}>
              {auditing ? "Crawling…" : "Run audit"}
            </button>
          </div>
          <div style={{ fontSize: 10.5, color: T.muted, marginBottom: 16 }}>
            Single page, server-side, robots.txt respected. Run it on your own site first.
          </div>

          {auditErr && (
            <div style={{ border: "1px solid #E8D5A3", background: "#FFF8E6", borderRadius: 9, padding: 13, display: "flex", gap: 9, marginBottom: 16 }}>
              <AlertTriangle size={15} color="#8A6A1F" style={{ flexShrink: 0, marginTop: 1 }} />
              <div style={{ fontSize: 11.5, color: "#6B5416", lineHeight: 1.5 }}>{auditErr}</div>
            </div>
          )}

          {audit && !audit.crawled && (
            <div style={{ border: `1px solid ${T.line}`, background: T.slate, borderRadius: 9, padding: 14, marginBottom: 16 }}>
              <div style={{ fontWeight: 800, fontSize: 12.5, color: T.navy }}>Not crawled</div>
              <div style={{ fontSize: 11.5, color: T.muted, marginTop: 4 }}>{audit.reason}{audit.note ? ` — ${audit.note}` : ""}</div>
            </div>
          )}

          {audit && audit.crawled && (
            <div style={{ marginBottom: 18 }}>
              {/* counts */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px,1fr))", gap: 10, marginBottom: 14 }}>
                {[["Accommodation links", audit.counts.accommodationLinks, false],
                  ["Untagged — earning nothing", audit.counts.untaggedAccommodationLinks, audit.counts.untaggedAccommodationLinks > 0],
                  ["Broken (of " + audit.counts.brokenSampleSize + " sampled)", audit.counts.brokenSampled, audit.counts.brokenSampled > 0],
                  ["Distinct OTAs routed to", audit.counts.distinctOTAs, audit.counts.distinctOTAs === 1],
                  ["Total links on page", audit.counts.linksOnPage, false]].map(([l, n, hot]) => (
                  <div key={l} style={{ border: `1px solid ${hot ? T.blue : T.line}`, background: hot ? T.tint : "#fff", borderRadius: 10, padding: 12 }}>
                    <div style={{ fontSize: 26, fontWeight: 800, color: hot ? T.blue : T.navy, fontFamily: "Arial", lineHeight: 1.1 }}>{n}</div>
                    <div style={{ fontSize: 10.5, color: T.muted, marginTop: 3, lineHeight: 1.35 }}>{l}</div>
                  </div>
                ))}
              </div>

              {/* findings */}
              <div style={{ border: `1px solid ${T.line}`, borderRadius: 10, overflow: "hidden", marginBottom: 14 }}>
                <div style={{ background: T.navy, color: "#fff", padding: "9px 14px", fontWeight: 800, fontSize: 11.5 }}>WHAT THIS MEANS</div>
                {audit.findings.map((f, i) => {
                  const col = f.level === "stop" ? "#8A6A1F" : f.level === "high" ? T.blue : f.level === "med" ? T.navy2 : T.muted;
                  const bgc = f.level === "stop" ? "#FFF8E6" : f.level === "high" ? T.tint : "#fff";
                  return (
                    <div key={i} style={{ borderTop: `1px solid ${T.line}`, padding: "10px 14px", background: bgc, display: "flex", gap: 9 }}>
                      <div style={{ width: 6, height: 6, borderRadius: 3, background: col, marginTop: 6, flexShrink: 0 }} />
                      <div style={{ fontSize: 11.8, color: T.ink, lineHeight: 1.5 }}>{f.text}</div>
                    </div>
                  );
                })}
              </div>

              {/* evidence */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px,1fr))", gap: 12 }}>
                {[["Untagged sample", audit.evidence.untaggedSample],
                  ["Broken sample", audit.evidence.brokenSample.map((b) => `${b.status || b.error} · ${b.url}`)],
                  ["Already tagged sample", audit.evidence.taggedSample]].map(([t, arr]) => (
                  <div key={t} style={{ border: `1px solid ${T.line}`, borderRadius: 10, padding: 12 }}>
                    <div style={{ fontWeight: 800, fontSize: 11, color: T.navy, marginBottom: 6 }}>{t.toUpperCase()}</div>
                    {arr.length === 0 ? <div style={{ fontSize: 10.5, color: T.muted }}>None found.</div> :
                      arr.map((u, i) => <div key={i} style={{ fontSize: 9.8, color: T.muted, wordBreak: "break-all", marginBottom: 4, fontFamily: "monospace" }}>{u}</div>)}
                  </div>
                ))}
              </div>

              {audit.competingScripts.length > 0 && (
                <div style={{ marginTop: 12, border: `1px solid ${T.line}`, borderRadius: 10, padding: 12 }}>
                  <div style={{ fontWeight: 800, fontSize: 11, color: T.navy, marginBottom: 5 }}>EXISTING MONETISATION LAYER</div>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    {audit.competingScripts.map((c) => <Pill key={c} bg={T.tint2} fg={T.navy2} bold>{c}</Pill>)}
                  </div>
                </div>
              )}

              <div style={{ marginTop: 12, fontSize: 10, color: T.muted, fontStyle: "italic", lineHeight: 1.5 }}>
                {audit.scope} {audit.disclaimer} Scanned {new Date(audit.scannedAt).toLocaleString()} · {audit.robots}
              </div>
            </div>
          )}

          {/* what it counts */}
          <div style={{ border: `1px solid ${T.line}`, borderRadius: 10, overflow: "hidden" }}>
            <div style={{ background: T.navy, color: "#fff", padding: "10px 14px", fontWeight: 800, fontSize: 12 }}>WHAT THE CRAWLER COUNTS</div>
            {[["Untagged OTA links", "Outbound links to Booking, Agoda, Expedia, Hotels.com, Vrbo, Tripadvisor with no affiliate parameter present", 1],
              ["Broken / 404 accommodation links", "Sampled with HEAD requests — every dead link is a commission that will never be paid", 1],
              ["Distinct OTAs detected", "How many suppliers the page routes to. One = structural leak in a multi-market audience", 1],
              ["Competing monetisation scripts", "Travelpayouts, Skimlinks, Sovrn, impact.com, Awin, Commission Factory, ValueCommerce, ACCESSTRADE", 1],
              ["Stay22 already present", "If the script is on the page, this is a partner — stop and check the CRM", 1],
              ["Exit-intent revenue", "Readers who leave to search elsewhere — Nova's territory, invisible until measured", 0]].map(([n, d, ok], i) => (
              <div key={i} style={{ borderTop: `1px solid ${T.line}`, padding: "11px 14px", display: "flex", gap: 12, alignItems: "flex-start" }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700, fontSize: 12.5, color: T.navy }}>{n}</div>
                  <div style={{ fontSize: 11, color: T.muted, marginTop: 2, lineHeight: 1.45 }}>{d}</div>
                </div>
                <div style={{ width: 130, textAlign: "right", flexShrink: 0 }}>
                  {ok ? <Pill bg={T.tint2} fg={T.blue} bold>COMPUTED</Pill> : <Pill bg={T.slate} fg={T.muted}>NEEDS A PILOT</Pill>}
                </div>
              </div>
            ))}
          </div>

          <div style={{ marginTop: 14, background: T.navy, borderRadius: 10, padding: 16 }}>
            <div style={{ color: T.sky, fontWeight: 800, fontSize: 11, marginBottom: 6 }}>WHY THIS IS THE WHOLE GTM</div>
            <div style={{ color: "#fff", fontSize: 13, lineHeight: 1.55 }}>
              Five of the six rows above are computed from a public page before a single email is sent. Every outbound message can open with a number about their business
              that they did not know — rather than a sentence about Stay22. Never send a number the crawler has not actually returned.
            </div>
          </div>
        </div>
      )}

      {/* ----------------------------------------------------------- METHOD */}
      {view === "method" && (
        <div style={{ padding: 22, maxWidth: 980 }}>
          <div style={{ fontSize: 17, fontWeight: 800, color: T.navy, fontFamily: "Arial" }}>How the model works</div>
          <div style={{ fontSize: 12.5, color: T.muted, marginTop: 3, marginBottom: 16 }}>Fit tells you who. Signal tells you when. The queue is ranked by readiness, not by size.</div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12, marginBottom: 18 }}>
            {DIMS.map((d) => (
              <div key={d.k} style={{ border: `1px solid ${T.line}`, borderRadius: 10, padding: 13, background: d.k === "l" || d.k === "r" ? T.tint : "#fff" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                  <div style={{ fontWeight: 800, fontSize: 13.5, color: T.navy, fontFamily: "Arial" }}>{d.label}</div>
                  <div style={{ fontWeight: 800, fontSize: 12, color: T.blue }}>{d.w}%</div>
                </div>
                <div style={{ fontSize: 11, color: T.muted, marginTop: 5, lineHeight: 1.45 }}>{d.q}</div>
              </div>
            ))}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))", gap: 14 }}>
            {[["Profiled vs mapped", `${CORE.length} accounts are fully profiled: account-specific leak hypothesis, named buyer, dated signals, opening test. The other ${BULK.length} are mapped and scored but carry segment defaults. Mapping is cheap. Profiling is the work, and it happens in priority order.`],
              ["Why leakage and replication carry 25% each", "Leakage is the most predictive variable and the only one measurable from outside before contact. Replication matters because the job is building a motion — a win that gives a repeatable segment play is worth more in year two than a larger win that teaches nothing."],
              ["Why network density sits outside the score", "If it were folded in, every creator network would outrank everything and the model would stop being a priority order. It is a pursuit-priority multiplier — it decides how much time a deal deserves, not how good the fit is."],
              ["Signals decay", "A trigger older than 90 days stops counting. Without that rule the model quietly turns back into a static list ranked by size."],
              ["Verified vs to-verify", "Most signals here are hypotheses and they are labelled as such. A prospecting tool that presents guesses as facts is worse than no tool. Only two signals in this build are source-backed, both Rome2Rio."],
              ["What replaces this on day 30", "Stay22's own revenue-per-partner data by segment and geography. My weights are a starting hypothesis; the model should converge on the company's actuals, not compete with them."]].map(([t, b]) => (
              <div key={t} style={{ border: `1px solid ${T.line}`, borderRadius: 10, padding: 14 }}>
                <div style={{ fontWeight: 800, fontSize: 12.5, color: T.navy, marginBottom: 5 }}>{t}</div>
                <div style={{ fontSize: 11.5, color: T.muted, lineHeight: 1.5 }}>{b}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div style={{ borderTop: `1px solid ${T.line}`, padding: "12px 22px", fontSize: 10, color: T.muted, fontStyle: "italic" }}>
        Quarry for Stay22 · built by Pavan Rajput as a working artefact for the APAC Commercial Lead pursuit. Companies identified from public sources and matched to segment by business model.
        Scores are model estimates for prioritising work, not verified vendor facts. No traffic, revenue or partner-status claims are made. Partner status must be reconciled against the Stay22 CRM before outreach.
      </div>
    </div>
  );
}
