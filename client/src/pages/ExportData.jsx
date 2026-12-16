import { useEffect, useMemo, useState } from 'react';
import { getBuyers } from '../services/api';
import { recordsToRows, downloadCSV, downloadExcel } from '../utils/exportUtils';

const STATUSES = ['All', 'New', 'Contacted', 'Qualified', 'Negotiation', 'Closed'];

/**
 * Export Data module.
 *
 * Exports MANUALLY ENTERED / SAVED buyer records (from MongoDB).
 * - Filter by status/country/search
 * - Select specific records or export all filtered records
 * - Download as CSV or Excel (.xls)
 * - Validation + error handling + success message
 *
 * Note: "Searched/discovered" (API-based) records are exported directly from
 * the Find Buyers page, because discovery results may come from an external API
 * and are not stored in MongoDB until you save them.
 */
export default function ExportData() {
  const [buyers, setBuyers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Filters
  const [status, setStatus] = useState('All');
  const [country, setCountry] = useState('');
  const [search, setSearch] = useState('');

  // Selection (by buyer _id)
  const [selectedIds, setSelectedIds] = useState({});

  const loadBuyers = async () => {
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      const params = {};
      if (status !== 'All') params.status = status;
      if (country.trim()) params.country = country.trim();
      if (search.trim()) params.search = search.trim();
      const res = await getBuyers(params);
      setBuyers(Array.isArray(res.data) ? res.data : []);
      setSelectedIds({}); // reset selection when filters change/reload
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load buyers. Is the backend running?');
      setBuyers([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBuyers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, country, search]);

  const selectedCount = Object.keys(selectedIds).length;
  const allSelected = buyers.length > 0 && buyers.every((b) => selectedIds[b._id]);

  const selectedBuyers = useMemo(
    () => buyers.filter((b) => selectedIds[b._id]),
    [buyers, selectedIds]
  );

  const toggleOne = (id) => {
    setSelectedIds((prev) => {
      const next = { ...prev };
      if (next[id]) delete next[id];
      else next[id] = true;
      return next;
    });
  };

  const toggleAll = () => {
    if (allSelected) {
      setSelectedIds({});
    } else {
      const next = {};
      buyers.forEach((b) => {
        next[b._id] = true;
      });
      setSelectedIds(next);
    }
  };

  const validateBeforeExport = (rows) => {
    if (!Array.isArray(rows) || rows.length === 0) {
      return 'No buyer records to export. Adjust filters or add/select buyers first.';
    }
    // Basic sanity check: ensure at least one row has a company name
    const hasName = rows.some((r) => r.companyName && String(r.companyName).trim());
    if (!hasName) {
      return 'Export aborted: selected records are missing company names.';
    }
    return '';
  };

  const handleExport = async (format, mode) => {
    setError('');
    setSuccess('');

    const records = mode === 'selected' ? selectedBuyers : buyers;

    if (mode === 'selected' && records.length === 0) {
      setError('No records selected. Tick the checkboxes to select buyers, or choose "Export all filtered".');
      return;
    }

    // For "all filtered" we re-fetch fresh data to make sure we export the latest DB state.
    setExporting(true);
    try {
      let finalRecords = records;
      if (mode === 'all') {
        const params = {};
        if (status !== 'All') params.status = status;
        if (country.trim()) params.country = country.trim();
        if (search.trim()) params.search = search.trim();
        const res = await getBuyers(params);
        finalRecords = Array.isArray(res.data) ? res.data : [];
      }

      const rows = recordsToRows(finalRecords, 'Manual Entry');
      const validationError = validateBeforeExport(rows);
      if (validationError) {
        setError(validationError);
        return;
      }

      const baseName = mode === 'selected' ? 'selected-buyers' : 'buyers-export';
      if (format === 'csv') {
        downloadCSV(rows, baseName);
      } else {
        downloadExcel(rows, baseName, 'Buyers');
      }

      setSuccess(
        `Successfully exported ${rows.length} buyer record${rows.length === 1 ? '' : 's'} as ${format.toUpperCase()}.`
      );
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Export failed. Please try again.');
    } finally {
      setExporting(false);
    }
  };

  const handleReset = () => {
    setStatus('All');
    setCountry('');
    setSearch('');
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-slate-500">Data tools</p>
        <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Export Data</h2>
        <p className="mt-1 text-sm text-slate-600">
          Export your saved buyer records (manual entries and saved discoveries) as CSV or Excel.
        </p>
      </div>

      {/* Explainer: API-based vs manual */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h3 className="text-base font-semibold text-slate-900">API-based retrieval vs. manual data entry/export</h3>
        <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-2 text-sm text-slate-600">
          <div className="rounded-lg bg-slate-50 p-4">
            <p className="font-medium text-slate-900">API-based data retrieval (Find Buyers)</p>
            <p className="mt-1">
              The app calls an external business-data provider through <span className="font-medium">your backend</span> (e.g. Apollo/OpenCorporates).
              Results are fetched live, can change over time, may be limited by credits/rate limits, and are <span className="font-medium">not saved</span> until you click
              "Save to Pipeline". You can export discovered results directly from the Find Buyers page.
            </p>
          </div>
          <div className="rounded-lg bg-slate-50 p-4">
            <p className="font-medium text-slate-900">Manual data entry (Add Buyer) &amp; export</p>
            <p className="mt-1">
              You type buyer details yourself and save them to <span className="font-medium">your MongoDB database</span>. These records are yours, editable,
              reliable offline (once saved), and can be filtered/selected and exported here as CSV or Excel for sharing or reporting.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-4">
          {/* Filters */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="text-base font-semibold text-slate-900">Filter records to export</h3>
            <p className="mt-1 text-sm text-slate-500">Narrow down which saved buyers to include. You can also select specific rows below.</p>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="label" htmlFor="exportSearch">Search</label>
                <input
                  id="exportSearch"
                  className="input"
                  placeholder="Company, contact, product..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <div>
                <label className="label" htmlFor="exportCountry">Country</label>
                <input
                  id="exportCountry"
                  className="input"
                  placeholder="e.g. Germany (empty = all)"
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                />
              </div>
              <div>
                <label className="label" htmlFor="exportStatus">Status</label>
                <select
                  id="exportStatus"
                  className="input"
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>{s === 'All' ? 'All statuses' : s}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button type="button" onClick={handleReset} className="btn-secondary">Reset filters</button>
              <span className="text-xs text-slate-500">
                {loading ? 'Loading records...' : `${buyers.length} record${buyers.length === 1 ? '' : 's'} match filters · ${selectedCount} selected`}
              </span>
            </div>

            {error && (
              <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </div>
            )}
            {success && (
              <div className="mt-4 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
                {success}
              </div>
            )}

            <div className="mt-5 flex flex-wrap gap-3">
              <button
                onClick={() => handleExport('csv', 'selected')}
                disabled={exporting || selectedCount === 0}
                className="btn-secondary"
              >
                {exporting ? 'Preparing...' : 'Export selected (CSV)'}
              </button>
              <button
                onClick={() => handleExport('excel', 'selected')}
                disabled={exporting || selectedCount === 0}
                className="btn-secondary"
              >
                {exporting ? 'Preparing...' : 'Export selected (Excel)'}
              </button>
              <button
                onClick={() => handleExport('csv', 'all')}
                disabled={exporting || loading}
                className="btn-primary"
              >
                <svg className="mr-2 h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                {exporting ? 'Preparing...' : 'Export all filtered (CSV)'}
              </button>
              <button
                onClick={() => handleExport('excel', 'all')}
                disabled={exporting || loading}
                className="btn-primary"
              >
                {exporting ? 'Preparing...' : 'Export all filtered (Excel)'}
              </button>
            </div>
          </div>

          {/* Selectable table */}
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Saved buyer records</h3>
                <p className="text-xs text-slate-500">Select rows to export a subset, or export all filtered records.</p>
              </div>
              <button onClick={loadBuyers} className="text-sm font-medium text-brand-600 hover:text-brand-700">
                Refresh
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-4 py-3">
                      <input
                        type="checkbox"
                        className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                        checked={allSelected}
                        onChange={toggleAll}
                        disabled={buyers.length === 0}
                        aria-label="Select all"
                      />
                    </th>
                    <th className="px-4 py-3">Company</th>
                    <th className="px-4 py-3">Country</th>
                    <th className="px-4 py-3">Industry / Product</th>
                    <th className="px-4 py-3">Email</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Source</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {loading && (
                    <tr>
                      <td colSpan="7" className="px-5 py-10 text-center text-slate-500">Loading buyers...</td>
                    </tr>
                  )}
                  {!loading && buyers.length === 0 && (
                    <tr>
                      <td colSpan="7" className="px-5 py-10 text-center">
                        <p className="text-sm font-medium text-slate-900">No buyers to export</p>
                        <p className="mt-1 text-sm text-slate-500">Add a buyer manually or save one from Find Buyers.</p>
                      </td>
                    </tr>
                  )}
                  {!loading && buyers.map((b) => (
                    <tr key={b._id} className={selectedIds[b._id] ? 'bg-brand-50/40' : 'hover:bg-slate-50'}>
                      <td className="px-4 py-3">
                        <input
                          type="checkbox"
                          className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                          checked={!!selectedIds[b._id]}
                          onChange={() => toggleOne(b._id)}
                          aria-label={`Select ${b.companyName}`}
                        />
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-900">{b.companyName}</div>
                        {b.city && <div className="text-xs text-slate-500">{b.city}</div>}
                      </td>
                      <td className="px-4 py-3 text-slate-700">{b.country || <span className="text-slate-400">—</span>}</td>
                      <td className="px-4 py-3 text-slate-700">
                        {b.industry || b.productInterest || <span className="text-slate-400">—</span>}
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        {b.email || <span className="text-slate-400">—</span>}
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                          {b.status || '—'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-700">{b.source || <span className="text-slate-400">—</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-base font-semibold text-slate-900">Export tips</h3>
            <ul className="mt-4 space-y-3 text-sm text-slate-600">
              <li className="flex gap-2"><span className="mt-0.5 text-brand-600">•</span><span><span className="font-medium text-slate-800">CSV</span> opens in Excel, Google Sheets, or Numbers.</span></li>
              <li className="flex gap-2"><span className="mt-0.5 text-brand-600">•</span><span><span className="font-medium text-slate-800">Excel (.xls)</span> downloads an Excel-friendly spreadsheet.</span></li>
              <li className="flex gap-2"><span className="mt-0.5 text-brand-600">•</span><span>Use <span className="font-medium">Export selected</span> for a hand-picked list, or <span className="font-medium">Export all filtered</span> for everything matching the filters.</span></li>
              <li className="flex gap-2"><span className="mt-0.5 text-brand-600">•</span><span>To export <span className="font-medium">searched (API) buyer results</span>, use the Export bar on the <span className="font-medium">Find Buyers</span> page.</span></li>
            </ul>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-base font-semibold text-slate-900">Fields included</h3>
            <p className="mt-2 text-sm text-slate-600">Each export includes: company name, contact person, email, phone, country, city/location, website, industry, business category, products/keywords, status, source, notes, and created date.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
