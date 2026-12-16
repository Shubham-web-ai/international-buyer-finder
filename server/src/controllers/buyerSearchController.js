import {
  searchPotentialBuyers,
  getSearchFilterOptions,
  getActiveProvider,
} from '../services/buyerSearchService.js';

/**
 * GET /api/discover-buyers
 * Search potential buyers.
 *
 * Data source is controlled by BUYER_DATA_PROVIDER in server/.env:
 *   - sample (default)
 *   - apollo (real Apollo.io Company Search API)
 *   - opencorporates (real OpenCorporates API)
 *
 * Query params:
 *   q         - product/industry keyword (e.g. "textiles", "spices")
 *   country   - country filter
 *   company   - company name filter
 *   location  - location/city filter
 *   industry  - industry filter (supported by sample/apollo; limited for opencorporates)
 *   page      - page number (1-based)
 *   pageSize  - results per page
 */
export const discoverBuyers = async (req, res) => {
  try {
    const { q, country, company, location, industry, page, pageSize } = req.query;

    const data = await searchPotentialBuyers({
      q,
      country,
      company,
      location,
      industry,
      page: Number(page) || 1,
      pageSize: Number(pageSize) || 9,
    });

    res.json(data);
  } catch (error) {
    // Log full error on the server for debugging; return a safe message to the client.
    console.error('discoverBuyers error:', {
      provider: getActiveProvider(),
      message: error.message,
      statusCode: error.statusCode,
      code: error.code,
    });

    const status = Number(error.statusCode) || 500;

    // Friendly, actionable messages for common cases
    let message = error.message || 'Failed to search potential buyers';
    if (error.code === 'MISSING_API_KEY') {
      message = error.message;
    } else if (status === 429) {
      message = error.message || 'Rate limit reached for the data provider. Please wait and try again.';
    } else if (status === 401 || status === 403) {
      message = error.message || 'The data provider rejected the request. Check your API key/permissions.';
    } else if (status === 502 || status === 504) {
      message = error.message || 'The data provider could not be reached. Please try again.';
    }

    res.status(status).json({
      message,
      provider: getActiveProvider(),
      // Include a hint for config issues (never include secrets)
      ...(error.code ? { code: error.code } : {}),
    });
  }
};

/**
 * GET /api/discover-buyers/filters
 * Returns available countries/industries for dropdowns for the active provider.
 */
export const discoverBuyerFilters = async (req, res) => {
  try {
    const data = await getSearchFilterOptions();
    res.json(data);
  } catch (error) {
    console.error('discoverBuyerFilters error:', error);
    res.status(500).json({
      message: 'Failed to load filter options',
      provider: getActiveProvider(),
    });
  }
};

/**
 * GET /api/discover-buyers/status
 * Small helper endpoint so the frontend (or you) can see which provider is active.
 * Does NOT expose any secrets.
 */
export const discoverBuyerStatus = async (req, res) => {
  const provider = getActiveProvider();
  res.json({
    provider,
    configured: {
      apollo: Boolean(process.env.APOLLO_API_KEY),
      opencorporates: Boolean(process.env.OPENCORPORATES_API_TOKEN),
    },
  });
};
