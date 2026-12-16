/**
 * OpenCorporates provider (real external company-data API).
 *
 * Docs (official):
 * - API reference: https://api.opencorporates.com/documentation/API-Reference
 * - API versions: https://api.opencorporates.com/documentation/Versions
 * - API accounts (to get a token): https://opencorporates.com/api_accounts/new
 *
 * Endpoint used (per docs):
 *   GET https://api.opencorporates.com/v0.4/companies/search?q=...&jurisdiction_code=...&country_code=...
 * Auth (per docs/examples): pass `api_token` as a query parameter.
 *
 * Notes / limitations (important):
 * - OpenCorporates is a company *registry* database, not a "buyer intent" database.
 * - It does NOT provide industry/category filters or contact emails in search results.
 * - Coverage and fields vary by jurisdiction.
 * - The docs mention usage limits depend on account type/plan; rate limits can apply.
 *
 * IMPORTANT:
 * - Do NOT expose the API token to the frontend. It is read from process.env on the server.
 */

const OC_ENDPOINT = 'https://api.opencorporates.com/v0.4/companies/search';

// Minimal country -> ISO alpha-2 mapping for the UI dropdown.
// OpenCorporates search supports `country_code` and `jurisdiction_code` (per docs).
const COUNTRY_TO_CODE = {
  'United States': 'us',
  'Canada': 'ca',
  'United Kingdom': 'gb',
  'Germany': 'de',
  'France': 'fr',
  'Netherlands': 'nl',
  'Italy': 'it',
  'Spain': 'es',
  'Sweden': 'se',
  'United Arab Emirates': 'ae',
  'Saudi Arabia': 'sa',
  'India': 'in',
  'Singapore': 'sg',
  'Australia': 'au',
  'Brazil': 'br',
  'Mexico': 'mx',
  'South Africa': 'za',
  'Japan': 'jp',
  'South Korea': 'kr',
  'Poland': 'pl',
  'Norway': 'no',
  'Switzerland': 'ch',
  'New Zealand': 'nz',
  'Ireland': 'ie',
  'Nigeria': 'ng',
};

export const OC_COUNTRY_OPTIONS = Object.keys(COUNTRY_TO_CODE);

function buildQuery(params) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue;
    search.append(key, String(value));
  }
  return search.toString();
}

function normalizeWebsite(url) {
  if (!url) return '';
  const s = String(url).trim();
  if (!s) return '';
  if (/^https?:\/\//i.test(s)) return s;
  return `https://${s}`;
}

function mapOpenCorporatesCompany(item) {
  const c = item?.company || {};
  const jurisdiction = (c.jurisdiction_code || '').toUpperCase();
  const countryCode = jurisdiction.split('_')[0] || '';
  // Best-effort country name: reverse-lookup from our map, else show the code.
  const countryName =
    Object.keys(COUNTRY_TO_CODE).find((k) => COUNTRY_TO_CODE[k] === countryCode.toLowerCase()) ||
    countryCode.toUpperCase();

  return {
    id: `oc-${c.jurisdiction_code || 'xx'}-${c.company_number || Math.random().toString(36).slice(2)}`,
    companyName: c.name || 'Unknown company',
    country: countryName,
    location: c.registered_address_in_full || '',
    website: normalizeWebsite(c.registry_url || c.opencorporates_url || ''),
    businessCategory: c.company_type || 'Registered company',
    industry: '', // not provided by OpenCorporates search
    products: [],
    contact: {
      contactPerson: '',
      email: '',
      phone: '',
    },
    source: 'opencorporates',
    ocUrl: c.opencorporates_url || '',
    companyNumber: c.company_number || '',
    jurisdictionCode: c.jurisdiction_code || '',
    currentStatus: c.current_status || '',
  };
}

function buildOCErrorMessage(status, body) {
  // OpenCorporates may return HTML or JSON; we try to be defensive.
  const msg = body?.error?.message || body?.message || `OpenCorporates request failed (HTTP ${status})`;
  if (status === 401 || status === 403) return `OpenCorporates access error: ${msg}`;
  if (status === 429) return `OpenCorporates rate limit reached: ${msg}. Please wait and try again.`;
  if (status >= 500) return `OpenCorporates service error: ${msg}`;
  return msg;
}

export async function searchOpenCorporatesBuyers({
  q = '',
  country = '',
  company = '',
  location = '',
  industry = '',
  page = 1,
  pageSize = 10,
}) {
  const apiToken = process.env.OPENCORPORATES_API_TOKEN;
  // OpenCorporates requires an API key/token for the REST API (see docs).
  if (!apiToken) {
    const err = new Error(
      'OPENCORPORATES_API_TOKEN is not configured on the server. Add it to server/.env and restart the backend.'
    );
    err.statusCode = 503;
    err.code = 'MISSING_API_KEY';
    throw err;
  }

  // OpenCorporates search is primarily name-based (q). We combine the user's inputs into q.
  const qParts = [q, company, industry, location].map((s) => String(s || '').trim()).filter(Boolean);
  const qParam = qParts.join(' ').trim() || 'company'; // must provide q-like term to get useful results

  const params = {
    q: qParam,
    page: Math.max(1, Number(page) || 1),
    per_page: Math.max(1, Math.min(Number(pageSize) || 10, 100)), // docs: up to 100
    api_token: apiToken,
  };

  // Country filter (documented): country_code
  if (country && country.trim()) {
    const code = COUNTRY_TO_CODE[country.trim()] || country.trim().toLowerCase();
    if (code) params.country_code = code;
  }

  const url = `${OC_ENDPOINT}?${buildQuery(params)}`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  let response;
  try {
    response = await fetch(url, {
      method: 'GET',
      headers: { accept: 'application/json' },
      signal: controller.signal,
    });
  } catch (err) {
    if (err.name === 'AbortError') {
      const e = new Error('OpenCorporates request timed out. Please try again.');
      e.statusCode = 504;
      throw e;
    }
    const e = new Error(`Could not reach OpenCorporates: ${err.message}`);
    e.statusCode = 502;
    throw e;
  } finally {
    clearTimeout(timeout);
  }

  let body;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    body = await response.json().catch(() => ({}));
  } else {
    const text = await response.text().catch(() => '');
    body = { message: text.slice(0, 200) };
  }

  if (!response.ok) {
    const e = new Error(buildOCErrorMessage(response.status, body));
    e.statusCode = response.status;
    throw e;
  }

  const results = body?.results || {};
  const companies = Array.isArray(results.companies) ? results.companies : [];
  const total = Number(results.total_count || companies.length || 0);
  const perPage = Number(results.per_page || params.per_page || pageSize);
  const currentPage = Number(results.page || params.page || 1);
  const totalPages = Number(results.total_pages || Math.max(1, Math.ceil(total / perPage)));

  return {
    results: companies.map(mapOpenCorporatesCompany),
    total,
    page: currentPage,
    pageSize: perPage,
    totalPages,
    provider: 'opencorporates',
    note: 'OpenCorporates is a company registry source (not a buyer-intent database). Some fields like industry and contact email may be unavailable.',
  };
}

export async function getOpenCorporatesFilterOptions() {
  return {
    countries: OC_COUNTRY_OPTIONS,
    industries: [], // not supported as a native search filter by OpenCorporates
    provider: 'opencorporates',
  };
}
