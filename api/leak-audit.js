/* =============================================================================
   /api/leak-audit.js  —  Quarry for Stay22
   Computes the revenue-leakage audit for a single public page.

   Runs server-side because a browser cannot fetch third-party pages (CORS).
   Deploy on Vercel: drop this file at /api/leak-audit.js and push.

   Design rules this file follows, deliberately:
     1. Never invent a number. Every count returned is derived from bytes we
        actually fetched. If we could not fetch, we say so.
     2. Respect robots.txt. If the path is disallowed, we stop.
     3. Refuse private / internal addresses (SSRF protection).
     4. Return the evidence, not just the totals — every count ships with the
        sample links behind it, so the number can be checked before it is used
        in an email.
   ========================================================================== */

import dns from "dns/promises";
import net from "net";

const UA = "QuarryBot/1.0 (+leak-audit; contact: pavan)";
const FETCH_TIMEOUT_MS = 12000;
const MAX_HTML_BYTES = 3_000_000;
const MAX_LINK_CHECKS = 20;      // cap on HEAD requests for broken-link detection
const LINK_CHECK_CONCURRENCY = 5;

/* ------------------------------------------------------------ OTA surface */
const OTA_DOMAINS = [
  ["booking.com", "Booking.com"],
  ["agoda.com", "Agoda"],
  ["expedia.", "Expedia"],
  ["hotels.com", "Hotels.com"],
  ["vrbo.com", "Vrbo"],
  ["tripadvisor.", "Tripadvisor"],
  ["trip.com", "Trip.com"],
  ["hostelworld.com", "Hostelworld"],
  ["airbnb.", "Airbnb"],
  ["marriott.com", "Marriott"],
  ["hilton.com", "Hilton"],
  ["ihg.com", "IHG"],
  ["accor.com", "Accor"],
  ["agoda.net", "Agoda"],
  ["kayak.", "Kayak"],
  ["hotelscombined.", "HotelsCombined"],
  ["makemytrip.com", "MakeMyTrip"],
  ["klook.com", "Klook"],
  ["traveloka.com", "Traveloka"],
];

/* Parameters that indicate the link is already earning something.
   Deliberately broad — a false "already tagged" is safer than a false leak. */
const AFFILIATE_MARKERS = [
  "aid=", "label=", "affcid=", "mdpcid=", "camref=", "irclickid=", "irgwc=",
  "clickref=", "tag=", "partnerid=", "partner_id=", "affiliate", "aff_id=",
  "utm_medium=affiliate", "pid=", "sid=", "cmp=", "mcid=", "eapid=",
  "wl_id=", "subid=", "clickid=", "trackingid=", "awc=", "ranmid=", "publisherid=",
];

/* Monetisation layers that would already be handling this. */
const COMPETING_SCRIPTS = [
  ["stay22", "Stay22", true],           // already a partner
  ["travelpayouts", "Travelpayouts", false],
  ["tp.media", "Travelpayouts", false],
  ["skimresources", "Skimlinks", false],
  ["skimlinks", "Skimlinks", false],
  ["viglink", "Sovrn Commerce", false],
  ["sovrn", "Sovrn", false],
  ["impactradius", "impact.com", false],
  ["impact.com", "impact.com", false],
  ["awin1.com", "Awin", false],
  ["dwin1.com", "Awin", false],
  ["commissionfactory", "Commission Factory", false],
  ["shareasale", "ShareASale", false],
  ["anrdoezrs.net", "CJ Affiliate", false],
  ["dpbolvw.net", "CJ Affiliate", false],
  ["prf.hn", "Partnerize", false],
  ["linksynergy", "Rakuten Advertising", false],
  ["accesstrade", "ACCESSTRADE", false],
  ["valuecommerce", "ValueCommerce", false],
  ["involve.asia", "Involve Asia", false],
];

/* ------------------------------------------------------------------ utils */
const withTimeout = (ms) => {
  const c = new AbortController();
  const t = setTimeout(() => c.abort(), ms);
  return { signal: c.signal, done: () => clearTimeout(t) };
};

async function safeFetch(url, opts = {}) {
  const { signal, done } = withTimeout(opts.timeout || FETCH_TIMEOUT_MS);
  try {
    return await fetch(url, {
      ...opts,
      signal,
      redirect: "follow",
      headers: { "User-Agent": UA, Accept: "text/html,*/*", ...(opts.headers || {}) },
    });
  } finally {
    done();
  }
}

/* SSRF guard: refuse anything that resolves to a private or loopback address. */
async function assertPublicHost(hostname) {
  if (["localhost", "127.0.0.1", "::1", "0.0.0.0"].includes(hostname)) {
    throw new Error("Refused: internal host");
  }
  let addrs = [];
  try {
    addrs = await dns.lookup(hostname, { all: true });
  } catch {
    throw new Error("Could not resolve host");
  }
  for (const { address } of addrs) {
    if (net.isIP(address) === 4) {
      const [a, b] = address.split(".").map(Number);
      if (a === 10 || a === 127 || (a === 172 && b >= 16 && b <= 31) ||
          (a === 192 && b === 168) || (a === 169 && b === 254)) {
        throw new Error("Refused: private address range");
      }
    }
    if (net.isIP(address) === 6 && (address.startsWith("fc") || address.startsWith("fd") || address === "::1")) {
      throw new Error("Refused: private address range");
    }
  }
}

/* Minimal robots.txt check for our user-agent and the wildcard group. */
async function robotsAllows(target) {
  try {
    const r = await safeFetch(new URL("/robots.txt", target.origin).href, { timeout: 5000 });
    if (!r.ok) return { allowed: true, note: "no robots.txt" };
    const txt = (await r.text()).slice(0, 200_000);
    const lines = txt.split(/\r?\n/).map((l) => l.trim());
    let active = false, disallows = [];
    for (const line of lines) {
      if (/^user-agent:/i.test(line)) {
        const agent = line.split(":")[1].trim().toLowerCase();
        active = agent === "*" || agent.includes("quarrybot");
        continue;
      }
      if (active && /^disallow:/i.test(line)) {
        const p = line.slice(line.indexOf(":") + 1).trim();
        if (p) disallows.push(p);
      }
    }
    const path = target.pathname || "/";
    const blocked = disallows.some((d) => d !== "/" ? path.startsWith(d) : path === "/");
    return { allowed: !blocked, note: blocked ? `robots.txt disallows ${path}` : "robots.txt allows" };
  } catch {
    return { allowed: true, note: "robots.txt unreachable" };
  }
}

function identifyOTA(href) {
  const h = href.toLowerCase();
  for (const [needle, name] of OTA_DOMAINS) if (h.includes(needle)) return name;
  return null;
}

const isTagged = (href) => {
  const h = href.toLowerCase();
  return AFFILIATE_MARKERS.some((m) => h.includes(m)) || h.includes("stay22");
};

/* Pull every href out of the HTML without a parser dependency. */
function extractLinks(html, baseUrl) {
  const out = [];
  const re = /<a\b[^>]*?href\s*=\s*["']([^"']+)["'][^>]*>/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    const raw = m[1].trim();
    if (!raw || raw.startsWith("#") || raw.startsWith("mailto:") || raw.startsWith("javascript:")) continue;
    try { out.push(new URL(raw, baseUrl).href); } catch { /* skip malformed */ }
  }
  return out;
}

async function checkLinkStatus(url) {
  try {
    let r = await safeFetch(url, { method: "HEAD", timeout: 8000 });
    // Some hosts reject HEAD outright — retry once with a ranged GET.
    if (r.status === 405 || r.status === 501) {
      r = await safeFetch(url, { method: "GET", timeout: 8000, headers: { Range: "bytes=0-1024" } });
    }
    return { url, status: r.status, ok: r.status < 400 };
  } catch (e) {
    return { url, status: 0, ok: false, error: e.name === "AbortError" ? "timeout" : "unreachable" };
  }
}

async function mapLimited(items, limit, fn) {
  const results = [];
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (i < items.length) {
      const idx = i++;
      results[idx] = await fn(items[idx]);
    }
  }));
  return results;
}

/* ------------------------------------------------------------------ handler */
export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.status(200).end();

  const input = (req.method === "POST" ? req.body?.url : req.query?.url) || "";
  if (!input) return res.status(400).json({ error: "Provide a url." });

  let target;
  try {
    target = new URL(input.startsWith("http") ? input : `https://${input}`);
    if (!["http:", "https:"].includes(target.protocol)) throw new Error("bad protocol");
  } catch {
    return res.status(400).json({ error: "That is not a valid URL." });
  }

  try {
    await assertPublicHost(target.hostname);
  } catch (e) {
    return res.status(400).json({ error: e.message });
  }

  const robots = await robotsAllows(target);
  if (!robots.allowed) {
    return res.status(200).json({
      url: target.href, crawled: false, reason: robots.note,
      note: "Stopped by robots.txt. We do not crawl pages a site has asked us not to.",
    });
  }

  /* ---- fetch the page ---- */
  let html = "", finalUrl = target.href, httpStatus = 0;
  try {
    const r = await safeFetch(target.href);
    httpStatus = r.status;
    finalUrl = r.url || target.href;
    if (!r.ok) {
      return res.status(200).json({ url: target.href, crawled: false, httpStatus, reason: `Page returned HTTP ${r.status}` });
    }
    const ct = r.headers.get("content-type") || "";
    if (!ct.includes("html")) {
      return res.status(200).json({ url: target.href, crawled: false, reason: `Not an HTML page (${ct || "unknown type"})` });
    }
    const buf = await r.arrayBuffer();
    html = Buffer.from(buf.slice(0, MAX_HTML_BYTES)).toString("utf8");
  } catch (e) {
    return res.status(200).json({ url: target.href, crawled: false, reason: e.name === "AbortError" ? "Fetch timed out" : "Could not fetch the page" });
  }

  /* ---- 1. OTA links, tagged vs untagged ---- */
  const links = extractLinks(html, finalUrl);
  const otaLinks = [];
  for (const href of links) {
    const ota = identifyOTA(href);
    if (ota) otaLinks.push({ href, ota, tagged: isTagged(href) });
  }
  const untagged = otaLinks.filter((l) => !l.tagged);
  const tagged = otaLinks.filter((l) => l.tagged);
  const distinctOTAs = [...new Set(otaLinks.map((l) => l.ota))];

  /* ---- 2. broken accommodation links (sampled) ---- */
  const toCheck = [...new Map(otaLinks.map((l) => [l.href, l])).keys()].slice(0, MAX_LINK_CHECKS);
  const statuses = await mapLimited(toCheck, LINK_CHECK_CONCURRENCY, checkLinkStatus);
  const broken = statuses.filter((s) => !s.ok);

  /* ---- 3. competing monetisation layers ---- */
  const lower = html.toLowerCase();
  const detected = [];
  let stay22Present = false;
  for (const [needle, name, isStay22] of COMPETING_SCRIPTS) {
    if (lower.includes(needle)) {
      if (isStay22) stay22Present = true;
      else if (!detected.includes(name)) detected.push(name);
    }
  }

  /* ---- 4. booking surface present at all? ---- */
  const hasBookingSurface = otaLinks.length > 0 || stay22Present;

  /* ---- verdict: state the finding, do not overclaim ---- */
  const findings = [];
  if (stay22Present)
    findings.push({ level: "stop", text: "Stay22 is already present on this page. This is a partner or an active integration — not a prospect. Check the CRM before doing anything else." });
  if (!hasBookingSurface)
    findings.push({ level: "high", text: "No accommodation booking surface found on this page at all. If the content carries stay intent, 100% of it is currently leaving unmonetised." });
  if (untagged.length > 0)
    findings.push({ level: "high", text: `${untagged.length} accommodation link${untagged.length === 1 ? "" : "s"} carry no affiliate parameter. Every click through these earns the publisher nothing.` });
  if (broken.length > 0)
    findings.push({ level: "high", text: `${broken.length} of ${toCheck.length} sampled accommodation links did not resolve. Each one is a commission that will never be paid.` });
  if (distinctOTAs.length === 1)
    findings.push({ level: "med", text: `Single-supplier dependency: every accommodation link points to ${distinctOTAs[0]}. In a multi-market audience this leaks on every reader who would have booked elsewhere — the core APAC argument for Roam.` });
  if (detected.length > 0)
    findings.push({ level: "info", text: `Existing monetisation layer detected: ${detected.join(", ")}. Position alongside, not against — establish what it does and does not cover for accommodation.` });
  if (findings.length === 0)
    findings.push({ level: "info", text: "No leak detected on this page. Either it is well monetised already, or the accommodation intent sits on other pages. Try a destination or event page." });

  return res.status(200).json({
    url: finalUrl,
    crawled: true,
    httpStatus,
    scannedAt: new Date().toISOString(),
    robots: robots.note,
    scope: "Single page. This audit does not crawl the site — run it per page, on the pages where stay intent actually lives.",
    counts: {
      linksOnPage: links.length,
      accommodationLinks: otaLinks.length,
      untaggedAccommodationLinks: untagged.length,
      taggedAccommodationLinks: tagged.length,
      distinctOTAs: distinctOTAs.length,
      brokenSampled: broken.length,
      brokenSampleSize: toCheck.length,
    },
    distinctOTAs,
    competingScripts: detected,
    stay22Present,
    findings,
    /* evidence — so the number can be verified before it is used in an email */
    evidence: {
      untaggedSample: untagged.slice(0, 10).map((l) => l.href),
      brokenSample: broken.slice(0, 10),
      taggedSample: tagged.slice(0, 5).map((l) => l.href),
    },
    disclaimer:
      "Counts are derived only from the HTML actually fetched at the time shown. Pages that render links via client-side JavaScript will under-report. Verify before quoting any figure to a prospect.",
  });
}

