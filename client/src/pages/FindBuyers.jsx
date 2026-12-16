
import { useEffect, useState } from 'react';
import { discoverBuyers, getDiscoverFilters, createBuyer } from '../services/api';
import { AuthAction, SignInPrompt } from '../components/AuthAction';
import { useAuth } from '../context/AuthContext';
import { recordsToRows, downloadCSV, downloadExcel } from '../utils/exportUtils';

/**
 * Buyer Search / Discovery module.
 *
 * - Searches potential buyers by product/industry keyword (q)
 * - Filters by country, company name, location, industry
 * - Shows loading / empty / error states
 * - Supports pagination
 * - "Save to Pipeline" converts a discovered buyer into a saved buyer record
 *   using the existing POST /api/buyers endpoint.
 * - Export selected or all (filtered) discovered records as CSV/Excel.
 *
 * Data currently comes from sample data on the backend. The backend service
 * (server/src/services/buyerSearchService.js) is the single place to swap in
 * a legitimate external business-data API later.
 */
export default function FindBuyers() {
  const { isAuthenticated } = useAuth();

  // Filter inputs (what the user is typing/selecting)
  const [q, setQ] = useState('');
  const [country, setCountry] = useState('');
  const [company, setCompany] = useState('');
  const [location, setLocation] = useState('');
  const [industry, setIndustry] = useState('');

  // Filter options from backend (for dropdowns)
  const [filterOptions, setFilterOptions] = useState({ countries: [], industries: [] });

  // Results + pagination
  const [results, setResults] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(9);
  const [totalPages, setTotalPages] = useState(1);

  // UI state
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [hasSearched, setHasSearched] = useState(false);
  const [savingId, setSavingId] = useState(null);
  const [savedIds, setSavedIds] = useState({}); // track which cards were saved
  const [providerInfo, setProviderInfo] = useState({ provider: 'sample', note: '' });

  // Selection + export state
  const [selectedIds, setSelectedIds] = useState({});
  const [exporting, setExporting] = useState(false);
  const [exportMessage, setExportMessage] = useState('');
  const [exportError, setExportError] = useState('');

  // Load dropdown options once on mount
  useEffect(() => {
    const loadFilters = async () => {
      try {
        const res = await getDiscoverFilters();
        setFilterOptions(res.data);
        if (res.data?.provider) {
          setProviderInfo((p) => ({ ...p, provider: res.data.provider }));
        }
      } catch {
        // Non-fatal: dropdowns will just be empty, user can still type/search
      }
    };
    loadFilters();
  }, []);

  // Auto-load an initial set of results so the page isn't empty
  useEffect(() => {
    runSearch(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const buildParams = (pageNum = 1) => ({
    q: q.trim(),
    country: country.trim(),
    company: company.trim(),
    location: location.trim(),
    industry: industry.trim(),
    page: pageNum,
    pageSize,
  });

  const runSearch = async (pageNum = 1) => {
    setLoading(true);
    setError('');
    setExportMessage('');
    setExportError('');
    try {
      const params = buildParams(pageNum);
      // Remove empty params so the URL stays clean
      Object.keys(params).forEach((k) => {
        if (params[k] === '' || params[k] === null || params[k] === undefined) delete params[k];
      });
      params.page = pageNum;
      params.pageSize = pageSize;

      const res = await discoverBuyers(params);
      const data = res.data;
      setResults(data.results || []);
      setTotal(data.total || 0);
      setPage(data.page || 1);
      setTotalPages(data.totalPages || 1);
      setProviderInfo({ provider: data.provider || 'sample', note: data.note || '' });
      setHasSearched(true);
      setSelectedIds({}); // clear selection when results change
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to search buyers. Is the backend running?');
      setResults([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    runSearch(1);
  };

  const handleReset = () => {
    setQ('');
    setCountry('');
    setCompany('');
    setLocation('');
    setIndustry('');
    // Run a fresh search after state updates settle
    setTimeout(() => runSearch(1), 0);
  };

  const handleSave = async (buyer) => {
    setSavingId(buyer.id);
    try {
      const payload = {
        companyName: buyer.companyName,
        contactPerson: buyer.contact?.contactPerson || '',
        email: buyer.contact?.email || '',
        phone: buyer.contact?.phone || '',
        country: buyer.country || '',
        city: (buyer.location || '').split(',')[0].trim(),
        website: buyer.website || '',
        industry: buyer.industry || buyer.businessCategory || '',
        productInterest: (buyer.products || []).slice(0, 3).join(', '),
        status: 'New',
        source: 'Buyer Discovery',
        notes: `Imported from discovery module. Location: ${buyer.location || 'N/A'}. Category: ${buyer.businessCategory || 'N/A'}.`,
      };
      await createBuyer(payload);
      setSavedIds((prev) => ({ ...prev, [buyer.id]: true }));
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to save buyer to pipeline.');
    } finally {
      setSavingId(null);
    }
  };

  const selectedCount = Object.keys(selectedIds).length;
  const allOnPageSelected = results.length > 0 && results.every((b) => selectedIds[b.id]);

  const toggleSelect = (id) => {
    setSelectedIds((prev) => {
      const next = { ...prev };
      if (next[id]) delete next[id];
      else next[id] = true;
      return next;
    });
  };

  const toggleSelectAllOnPage = () => {
    if (allOnPageSelected) {
      setSelectedIds((prev) => {
        const next = { ...prev };
        results.forEach((b) => delete next[b.id]);
        return next;
      });
    } else {
      setSelectedIds((prev) => {
        const next = { ...prev };
        results.forEach((b) => {
          next[b.id] = true;
        });
        return next;
      });
    }
  };

  const getSelectedRecords = () => results.filter((b) => selectedIds[b.id]);

  // Fetch ALL filtered results (across pages) from the backend for export.
  // This respects the current filters but ignores pagination.
  const fetchAllFiltered = async () => {
    const MAX_PAGES = 50; // safety cap
    const pageSizeForExport = 100;
    let pageNum = 1;
    let all = [];
    let totalPagesLocal = 1;

    while (pageNum <= totalPagesLocal && pageNum <= MAX_PAGES) {
      const params = buildParams(pageNum);
      Object.keys(params).forEach((k) => {
        if (params[k] === '' || params[k] === null || params[k] === undefined) delete params[k];
      });
      params.page = pageNum;
      params.pageSize = pageSizeForExport;

      const res = await discoverBuyers(params);
      const data = res.data;
      const batch = data.results || [];
      all = all.concat(batch);
      totalPagesLocal = Number(data.totalPages || 1);
      if (batch.length === 0) break;
      pageNum += 1;
    }
    return all;
  };

  const doExport = async (format, mode) => {
    setExporting(true);
    setExportMessage('');
    setExportError('');
    try {
      let records = [];
      let baseName = 'discovered-buyers';

      if (mode === 'selected') {
        records = getSelectedRecords();
        baseName = 'selected-buyers';
        if (records.length === 0) {
          setExportError('No records selected. Select at least one buyer or use "Export all filtered".');
          return;
        }
      } else {
        // "all filtered" - fetch every page matching the current filters
        records = await fetchAllFiltered();
        baseName = 'filtered-buyers';
        if (records.length === 0) {
          setExportError('No buyers found to export with the current filters.');
          return;
        }
      }

      const rows = recordsToRows(records, 'Buyer Discovery');
      if (format === 'csv') {
        downloadCSV(rows, baseName);
      } else {
        downloadExcel(rows, baseName, 'Discovered Buyers');
      }
      setExportMessage(`Exported ${rows.length} buyer(s) to ${format.toUpperCase()} successfully.`);
    } catch (err) {
      setExportError(err.response?.data?.message || 'Export failed. Please try again.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Page header */}
      <div>
        <p className="text-sm text-slate-500">Discover new opportunities</p>
        <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Find Buyers</h2>
        <p className="mt-1 text-sm text-slate-600">
          Search potential international buyers by product/industry and filter by country, company, or location.
        </p>
      </div>

      {/* Search & filters */}
      <form onSubmit={handleSearch} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
          <div className="md:col-span-4">
            <label className="label" htmlFor="q">Product / Industry keyword</label>
            <div className="relative">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
              <input
                id="q"
                className="input pl-9"
                placeholder="e.g. textiles, spices, packaging..."
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </div>
          </div>

          <div className="md:col-span-2">
            <label className="label" htmlFor="country">Country</label>
            <select
              id="country"
              className="input"
              value={country}
              onChange={(e) => setCountry(e.target.value)}
            >
              <option value="">All countries</option>
              {filterOptions.countries.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="label" htmlFor="company">Company name</label>
            <input
              id="company"
              className="input"
              placeholder="e.g. Nordic"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
            />
          </div>

          <div className="md:col-span-2">
            <label className="label" htmlFor="location">Location / City</label>
            <input
              id="location"
              className="input"
              placeholder="e.g. Berlin"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />
          </div>

          <div className="md:col-span-2">
            <label className="label" htmlFor="industry">Industry</label>
            <select
              id="industry"
              className="input"
              value={industry}
              onChange={(e) => setIndustry(e.target.value)}
            >
              <option value="">All industries</option>
              {filterOptions.industries.map((i) => (
                <option key={i} value={i}>{i}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? 'Searching...' : 'Search Buyers'}
          </button>
          <button type="button" onClick={handleReset} className="btn-secondary" disabled={loading}>
            Reset
          </button>
          <span className="text-xs text-slate-500">
            {loading ? 'Searching...' : `${total} result${total === 1 ? '' : 's'} found`}
          </span>
        </div>
      </form>

      {/* Data source notice */}
      <div className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-xs text-slate-500">
        <p>
          <span className="font-medium text-slate-700">Data source:</span>{' '}
          <span className="uppercase tracking-wide">{providerInfo.provider}</span>
          {providerInfo.provider === 'sample' && ' (demo data).'}
          {providerInfo.provider === 'apollo' && ' (live Apollo.io company search via your backend).'}
          {providerInfo.provider === 'opencorporates' && ' (live OpenCorporates company registry search via your backend).'}
        </p>
        {providerInfo.note && <p className="mt-1 text-slate-500">{providerInfo.note}</p>}
        <p className="mt-1 text-slate-400">
          Provider is configured in <code className="rounded bg-slate-100 px-1">server/.env</code> (BUYER_DATA_PROVIDER). API keys stay on the server.
        </p>
      </div>

      {!isAuthenticated && (
        <SignInPrompt message="Discovery results are public. Please sign in to save buyers or export records." />
      )}

      {/* Export bar (for searched/discovered records) */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Export discovered buyers</h3>
            <p className="mt-1 text-xs text-slate-500">
              Export selected records, or export all records matching the current filters (across all pages).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-2 text-xs text-slate-700 mr-2">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                checked={allOnPageSelected}
                onChange={toggleSelectAllOnPage}
                disabled={results.length === 0}
              />
              Select page ({selectedCount} selected)
            </label>
            <AuthAction
              type="button"
              onClick={() => doExport('csv', 'selected')}
              disabled={isAuthenticated && (exporting || selectedCount === 0)}
              className="btn-secondary text-xs"
            >
              Export selected (CSV)
            </AuthAction>
            <AuthAction
              type="button"
              onClick={() => doExport('excel', 'selected')}
              disabled={isAuthenticated && (exporting || selectedCount === 0)}
              className="btn-secondary text-xs"
            >
              Export selected (Excel)
            </AuthAction>
            <AuthAction
              type="button"
              onClick={() => doExport('csv', 'all')}
              disabled={isAuthenticated && (exporting || (total === 0 && results.length === 0))}
              className="btn-primary text-xs"
            >
              {exporting ? 'Exporting...' : 'Export all filtered (CSV)'}
            </AuthAction>
            <AuthAction
              type="button"
              onClick={() => doExport('excel', 'all')}
              disabled={isAuthenticated && (exporting || (total === 0 && results.length === 0))}
              className="btn-primary text-xs"
            >
              {exporting ? 'Exporting...' : 'Export all filtered (Excel)'}
            </AuthAction>
          </div>
        </div>
        {exportError && (
          <div className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{exportError}</div>
        )}
        {exportMessage && (
          <div className="mt-3 rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-xs text-green-700">{exportMessage}</div>
        )}
      </div>

      {/* Error state */}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <div className="flex items-start justify-between gap-3">
            <span>{error}</span>
            <button onClick={() => runSearch(page)} className="text-sm font-medium underline">Retry</button>
          </div>
        </div>
      )}

      {/* Loading state (skeleton cards) */}
      {loading && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="animate-pulse rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="h-4 w-2/3 rounded bg-slate-200" />
              <div className="mt-2 h-3 w-1/3 rounded bg-slate-100" />
              <div className="mt-4 space-y-2">
                <div className="h-3 w-full rounded bg-slate-100" />
                <div className="h-3 w-5/6 rounded bg-slate-100" />
                <div className="h-3 w-2/3 rounded bg-slate-100" />
              </div>
              <div className="mt-5 h-9 w-full rounded bg-slate-100" />
            </div>
          ))}
        </div>
      )}

      {/* Empty state */}
      {!loading && hasSearched && results.length === 0 && !error && (
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-14 text-center shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-500">
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
          <h3 className="mt-4 text-base font-semibold text-slate-900">No buyers found</h3>
          <p className="mt-1 text-sm text-slate-500">
            Try a different product keyword, broaden the country filter, or clear the company/location filters.
          </p>
          <button onClick={handleReset} className="btn-secondary mt-4">Clear filters</button>
        </div>
      )}

      {/* Results */}
      {!loading && results.length > 0 && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {results.map((buyer) => {
            const saved = !!savedIds[buyer.id];
            const saving = savingId === buyer.id;
            const selected = !!selectedIds[buyer.id];
            return (
              <div key={buyer.id} className={`rounded-xl border bg-white p-5 shadow-sm transition hover:shadow ${selected ? 'border-brand-300 ring-1 ring-brand-200' : 'border-slate-200'}`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <input
                      type="checkbox"
                      className="mt-1 h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                      checked={selected}
                      onChange={() => toggleSelect(buyer.id)}
                      aria-label={`Select ${buyer.companyName}`}
                    />
                    <div className="min-w-0">
                      <h3 className="truncate text-base font-semibold text-slate-900" title={buyer.companyName}>
                        {buyer.companyName}
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-500">{buyer.location}</p>
                    </div>
                  </div>
                  <span className="inline-flex shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-700">
                    {buyer.country}
                  </span>
                </div>

                <div className="mt-4 space-y-2 text-sm">
                  <div className="flex gap-2">
                    <span className="w-20 shrink-0 text-slate-500">Category</span>
                    <span className="text-slate-800">{buyer.businessCategory}</span>
                  </div>
                  <div className="flex gap-2">
                    <span className="w-20 shrink-0 text-slate-500">Industry</span>
                    <span className="text-slate-800">{buyer.industry}</span>
                  </div>
                  <div className="flex gap-2">
                    <span className="w-20 shrink-0 text-slate-500">Website</span>
                    {buyer.website ? (
                      <a
                        href={buyer.website}
                        target="_blank"
                        rel="noreferrer"
                        className="truncate text-brand-600 hover:underline"
                        title={buyer.website}
                      >
                        {buyer.website.replace(/^https?:\/\//, '')}
                      </a>
                    ) : (
                      <span className="text-slate-400">Not available</span>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <span className="w-20 shrink-0 text-slate-500">Products</span>
                    <span className="text-slate-800 line-clamp-2">
                      {(buyer.products || []).join(', ')}
                    </span>
                  </div>
                </div>

                <div className="mt-4 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-slate-700">Contact</span>
                    <span className="text-slate-400">Public info</span>
                  </div>
                  <div className="mt-1 truncate">{buyer.contact?.contactPerson || 'Contact person not listed'}</div>
                  <div className="truncate text-slate-500">{buyer.contact?.email || 'Email not listed'}</div>
                  {buyer.contact?.phone && <div className="truncate text-slate-500">{buyer.contact.phone}</div>}
                </div>

                <div className="mt-4 flex items-center gap-2">
                  <AuthAction
                    type="button"
                    onClick={() => handleSave(buyer)}
                    disabled={saving || saved}
                    className={`inline-flex flex-1 items-center justify-center rounded-lg px-3 py-2 text-sm font-medium transition ${
                      saved
                        ? 'bg-green-50 text-green-700 ring-1 ring-green-600/20 cursor-default'
                        : 'bg-brand-600 text-white hover:bg-brand-700 disabled:opacity-60'
                    }`}
                  >
                    {saved ? (
                      <>
                        <svg className="mr-1.5 h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                        </svg>
                        Saved to Pipeline
                      </>
                    ) : saving ? (
                      'Saving...'
                    ) : (
                      'Save to Pipeline'
                    )}
                  </AuthAction>
                  {buyer.website && (
                    <a
                      href={buyer.website}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                      title="Visit website"
                    >
                      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                      </svg>
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {!loading && totalPages > 1 && (
        <div className="flex flex-col items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm sm:flex-row">
          <p className="text-sm text-slate-600">
            Page <span className="font-medium text-slate-900">{page}</span> of{' '}
            <span className="font-medium text-slate-900">{totalPages}</span>
            <span className="text-slate-400"> · </span>
            <span>{total} total</span>
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={() => runSearch(page - 1)}
              disabled={page <= 1 || loading}
              className="btn-secondary px-3 py-1.5 text-sm disabled:cursor-not-allowed disabled:opacity-50"
            >
              Previous
            </button>
            <button
              onClick={() => runSearch(page + 1)}
              disabled={page >= totalPages || loading}
              className="btn-secondary px-3 py-1.5 text-sm disabled:cursor-not-allowed disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
