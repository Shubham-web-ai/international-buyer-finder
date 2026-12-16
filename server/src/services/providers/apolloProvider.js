/**
 * Apollo.io provider (real external business-data API).
 *
 * Docs (official):
 * - Create API key: https://docs.apollo.io/docs/create-api-key
 * - Company Search (endpoint reference): https://docs.apollo.io/reference/organization-search
 * - API pricing/credits: https://docs.apollo.io/docs/api-pricing
 * - Rate limits: https://docs.apollo.io/reference/rate-limits
 *
 * Endpoint used (per Apollo docs):
 *   POST https://api.apollo.io/api/v1/mixed_companies/search
 * Auth (per Apollo docs): pass API key in the `x-api-key` header.
 *
 * IMPORTANT:
 * - Do NOT expose the API key to the frontend. It is read from process.env on the server.
 * - This code only uses documented query parameters.
 */

const APOLLO_ENDPOINT = 'https://api.apollo.io/api/v1/mixed_companies/search';

// A small, practical country list for the UI dropdown.
// Apollo's organization_locations[] filter accepts cities/states/countries (per docs).
export const APOLLO_COUNTRY_OPTIONS = [
  'United States',
  'Canada',
  'United Kingdom',
  'Germany',
  'France',
  'Netherlands',
  'Italy',
  'Spain',
  'Sweden',
  'United Arab Emirates',
  'Saudi Arabia',
  'India',
  'Singapore',
  'Australia',
  'Brazil',
  'Mexico',
  'South Africa',
  'Japan',
  'South Korea',
  'Poland',
];

// Helper to build a query string with repeated array params like organization_locations[]
function buildQuery(params) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue;
    if (Array.isArray(value)) {
      value.forEach((v) => {
        if (v !== undefined && v !== null && String(v).trim() !== '') {
          search.append(key, String(v));
        }
      });
    } else {
      search.append(key, String(value));
    }
  }
  return search.toString();
}

function normalizeWebsite(url) {
  if (!url) return '';
  const s = String(url).trim();
  if (!s) return '';
  // Apollo often returns domain or full URL; make sure we return a clickable URL
  if (/^https?:\/\//i.test(s)) return s;
  return `https://${s}`;
}

function mapApolloOrganization(org) {
  // We map Apollo's organization fields to the UI shape used by FindBuyers.jsx.
  // We ONLY read fields that are present in the response; missing data becomes '' / [].
  const locationParts = [org.city, org.state, org.country].filter(Boolean);

  // Apollo may return phone numbers in different shapes depending on the record/plan.
  const phone =
    org.primary_phone?.sanitized_number ||
    org.primary_phone?.number ||
    org.sanitized_phone ||
    org.phone ||
    org.organization_phone ||
    '';

  return {
    id: org.id || `apollo-${org.primary_domain || org.name || Math.random().toString(36).slice(2)}`,
    companyName: org.name || 'Unknown company',
    country: org.country || '',
    location: locationParts.join(', ') || org.raw_address || '',
    website: normalizeWebsite(org.website_url || org.primary_domain || ''),
    businessCategory: org.industry || 'Company',
    industry: org.industry || '',
    products: Array.isArray(org.keywords) ? org.keywords.slice(0, 5) : [],
    contact: {
      // Apollo Company Search returns organizations, not specific people/contact emails.
      // We surface the public phone when available; other contact fields remain empty.
      contactPerson: '',
      email: '',
      phone: phone || '',
    },
    // Extra fields (optional, harmless for the UI)
    employeeCount: org.estimated_num_employees || null,
    linkedinUrl: org.linkedin_url || '',
    source: 'apollo',
  };
}

function buildApolloErrorMessage(status, body) {
  // Apollo may return either { error_details: { message, code } } or legacy { message } / { error }.
  const detailMsg = body?.error_details?.message;
  const legacyMsg = body?.message || body?.error;
  const base = detailMsg || legacyMsg || `Apollo API request failed (HTTP ${status})`;

  if (status === 401) return `Apollo authentication failed: ${base}`;
  if (status === 403) return `Apollo access denied: ${base}`;
  if (status === 429) return `Apollo rate limit reached: ${base}. Please wait and try again.`;
  if (status >= 500) return `Apollo service error: ${base}`;
  return base;
}

/**
 * Search companies via Apollo Company Search.
 */
export async function searchApolloBuyers({
  q = '',
  country = '',
  company = '',
  location = '',
  industry = '',
  page = 1,
  pageSize = 10,
}) {
  const apiKey = process.env.APOLLO_API_KEY;
  if (!apiKey) {
    const err = new Error(
      'APOLLO_API_KEY is not configured on the server. Add it to server/.env and restart the backend.'
    );
    err.statusCode = 503;
    err.code = 'MISSING_API_KEY';
    throw err;
  }

  // Map our UI filters to Apollo's documented query params.
  // - q (product/industry keyword) -> q_organization_keyword_tags[]
  // - company -> q_organization_name
  // - country/location -> organization_locations[] (Apollo accepts cities/states/countries)
  // - industry -> organization_industries[] (must match Apollo industry name values; see docs)
  const params = {
    page: Math.max(1, Number(page) || 1),
    per_page: Math.max(1, Math.min(Number(pageSize) || 10, 100)), // Apollo allows up to 100 per page
  };

  if (q && q.trim()) params['q_organization_keyword_tags[]'] = [q.trim()];
  if (industry && industry.trim()) params['organization_industries[]'] = [industry.trim()];
  if (company && company.trim()) params['q_organization_name'] = company.trim();

  const locations = [];
  if (country && country.trim()) locations.push(country.trim());
  // If the user typed a city/location, also pass it as a location filter.
  if (location && location.trim()) locations.push(location.trim());
  if (locations.length > 0) params['organization_locations[]'] = locations;

  const url = `${APOLLO_ENDPOINT}?${buildQuery(params)}`;

  // Node 18+ provides global fetch (your server is on Node v20).
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000); // 15s timeout

  let response;
  try {
    response = await fetch(url, {
      method: 'POST', // per Apollo docs for organization-search
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-cache',
        'x-api-key': apiKey, // per Apollo docs
        accept: 'application/json',
      },
      // Body not required for these filters; params are passed in the query string.
      signal: controller.signal,
    });
  } catch (err) {
    if (err.name === 'AbortError') {
      const e = new Error('Apollo API request timed out. Please try again.');
      e.statusCode = 504;
      throw e;
    }
    const e = new Error(`Could not reach Apollo API: ${err.message}`);
    e.statusCode = 502;
    throw e;
  } finally {
    clearTimeout(timeout);
  }

  let body;
  try {
    body = await response.json();
  } catch {
    body = {};
  }

  if (!response.ok) {
    const e = new Error(buildApolloErrorMessage(response.status, body));
    e.statusCode = response.status;
    e.details = body?.error_details || undefined;
    throw e;
  }

  // Apollo response shape (per docs): { organizations: [...], pagination: { page, per_page, total_entries, total_pages }, ... }
  const orgs = Array.isArray(body.organizations) ? body.organizations : [];
  const pagination = body.pagination || {};

  return {
    results: orgs.map(mapApolloOrganization),
    total: Number(pagination.total_entries || orgs.length || 0),
    page: Number(pagination.page || params.page || 1),
    pageSize: Number(pagination.per_page || params.per_page || pageSize),
    totalPages: Number(pagination.total_pages || 1),
    provider: 'apollo',
    // Apollo note: this endpoint may return obfuscated data depending on plan/access.
    partialResultsOnly: Boolean(body.partial_results_only),
  };
}

export async function getApolloFilterOptions() {
  // Apollo has a large taxonomy of industries/locations; for this app we provide
  // a sensible static list for the UI. Users can still type company/location manually.
  return {
    countries: APOLLO_COUNTRY_OPTIONS,
    industries: [], // free-text / keyword search via "q" is the most reliable cross-plan option
    provider: 'apollo',
  };
}
