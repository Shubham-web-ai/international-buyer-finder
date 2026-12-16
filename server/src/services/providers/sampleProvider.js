import potentialBuyers from '../../data/potentialBuyers.js';

function normalize(str) {
  return String(str || '').toLowerCase().trim();
}

/**
 * Sample/local provider.
 * Uses the bundled demo data so the app works without any external API key.
 */
export async function searchSampleBuyers({
  q = '',
  country = '',
  company = '',
  location = '',
  industry = '',
  page = 1,
  pageSize = 10,
}) {
  // Small delay so loading states are visible during local development
  await new Promise((resolve) => setTimeout(resolve, 250));

  const qNorm = normalize(q);
  const countryNorm = normalize(country);
  const companyNorm = normalize(company);
  const locationNorm = normalize(location);
  const industryNorm = normalize(industry);

  const filtered = potentialBuyers.filter((b) => {
    if (qNorm) {
      const haystack = [b.companyName, b.industry, b.businessCategory, ...(b.products || [])]
        .map(normalize)
        .join(' ');
      if (!haystack.includes(qNorm)) return false;
    }
    if (countryNorm && !normalize(b.country).includes(countryNorm)) return false;
    if (companyNorm && !normalize(b.companyName).includes(companyNorm)) return false;
    if (locationNorm && !normalize(b.location).includes(locationNorm)) return false;
    if (industryNorm && !normalize(b.industry).includes(industryNorm)) return false;
    return true;
  });

  const total = filtered.length;
  const safePageSize = Math.max(1, Math.min(Number(pageSize) || 10, 50));
  const totalPages = Math.max(1, Math.ceil(total / safePageSize));
  const safePage = Math.min(Math.max(1, Number(page) || 1), totalPages);
  const start = (safePage - 1) * safePageSize;
  const results = filtered.slice(start, start + safePageSize);

  return {
    results,
    total,
    page: safePage,
    pageSize: safePageSize,
    totalPages,
    provider: 'sample',
  };
}

export async function getSampleFilterOptions() {
  const countries = Array.from(new Set(potentialBuyers.map((b) => b.country))).sort();
  const industries = Array.from(new Set(potentialBuyers.map((b) => b.industry))).sort();
  return { countries, industries, provider: 'sample' };
}
