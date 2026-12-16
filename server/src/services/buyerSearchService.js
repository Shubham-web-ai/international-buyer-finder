import { searchSampleBuyers, getSampleFilterOptions } from './providers/sampleProvider.js';
import { searchApolloBuyers, getApolloFilterOptions } from './providers/apolloProvider.js';
import {
  searchOpenCorporatesBuyers,
  getOpenCorporatesFilterOptions,
} from './providers/opencorporatesProvider.js';

/**
 * Buyer search service (single integration point).
 *
 * This module chooses which data provider to use based on the
 * BUYER_DATA_PROVIDER environment variable (set in server/.env).
 *
 * Supported providers:
 *   - sample         (default) local demo data, no API key needed
 *   - apollo         Apollo.io Company Search API (real external API)
 *   - opencorporates OpenCorporates company search API (real external API)
 *
 * To integrate another legitimate provider later:
 *   1. Create server/src/services/providers/<name>Provider.js
 *   2. Map the provider response to the same result shape used here
 *   3. Add a case in the switch below
 *
 * Return shape (kept stable so the frontend doesn't need to change):
 * {
 *   results: [...],
 *   total, page, pageSize, totalPages,
 *   provider: string,
 *   note?: string
 * }
 */

function getProviderName() {
  return (process.env.BUYER_DATA_PROVIDER || 'sample').trim().toLowerCase();
}

export async function searchPotentialBuyers({
  q = '',
  country = '',
  company = '',
  location = '',
  industry = '',
  page = 1,
  pageSize = 10,
}) {
  const provider = getProviderName();

  switch (provider) {
    case 'apollo':
      return searchApolloBuyers({ q, country, company, location, industry, page, pageSize });

    case 'opencorporates':
      return searchOpenCorporatesBuyers({ q, country, company, location, industry, page, pageSize });

    case 'sample':
    default:
      return searchSampleBuyers({ q, country, company, location, industry, page, pageSize });
  }
}

/**
 * Return filter options (countries/industries) for the current provider.
 * The frontend uses this to populate dropdowns.
 */
export async function getSearchFilterOptions() {
  const provider = getProviderName();

  switch (provider) {
    case 'apollo':
      return getApolloFilterOptions();
    case 'opencorporates':
      return getOpenCorporatesFilterOptions();
    case 'sample':
    default:
      return getSampleFilterOptions();
  }
}

export function getActiveProvider() {
  return getProviderName();
}
