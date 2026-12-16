import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { getBuyers, deleteBuyer } from '../services/api';

const STATUSES = ['All', 'New', 'Contacted', 'Qualified', 'Negotiation', 'Closed'];

function StatusBadge({ status }) {
  const styles = {
    New: 'bg-blue-50 text-blue-700 ring-1 ring-blue-600/10',
    Contacted: 'bg-amber-50 text-amber-700 ring-1 ring-amber-600/10',
    Qualified: 'bg-violet-50 text-violet-700 ring-1 ring-violet-600/10',
    Negotiation: 'bg-orange-50 text-orange-700 ring-1 ring-orange-600/10',
    Closed: 'bg-green-50 text-green-700 ring-1 ring-green-600/10',
  };
  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${styles[status] || 'bg-slate-100 text-slate-700'}`}>
      {status}
    </span>
  );
}

export default function BuyersList() {
  const [buyers, setBuyers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [countryFilter, setCountryFilter] = useState('');

  const loadBuyers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (search.trim()) params.search = search.trim();
      if (statusFilter !== 'All') params.status = statusFilter;
      if (countryFilter.trim()) params.country = countryFilter.trim();
      const res = await getBuyers(params);
      setBuyers(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load buyers. Is the backend running?');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, countryFilter]);

  useEffect(() => {
    loadBuyers();
  }, [loadBuyers]);

  const handleDelete = async (id, name) => {
    const ok = window.confirm(`Delete buyer "${name}"? This cannot be undone.`);
    if (!ok) return;
    try {
      await deleteBuyer(id);
      setBuyers((prev) => prev.filter((b) => b._id !== id));
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete buyer.');
    }
  };

  const handleReset = () => {
    setSearch('');
    setStatusFilter('All');
    setCountryFilter('');
  };

  return (
    <div className="space-y-5">
      {/* Page header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-slate-500">Manage your pipeline</p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Buyer Management</h2>
          <p className="mt-1 text-sm text-slate-600">View, search, and manage international buyer records.</p>
        </div>
        <Link to="/buyers/new" className="btn-primary self-start">
          <svg className="mr-2 h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
          </svg>
          Add Buyer
        </Link>
      </div>

      {/* Filters / Search */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
          <div className="md:col-span-5">
            <label className="label" htmlFor="search">Search buyers</label>
            <div className="relative">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
              <input
                id="search"
                className="input pl-9"
                placeholder="Search by company, contact, or product..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
          <div className="md:col-span-3">
            <label className="label" htmlFor="countryFilter">Country filter</label>
            <input
              id="countryFilter"
              className="input"
              placeholder="e.g. Germany"
              value={countryFilter}
              onChange={(e) => setCountryFilter(e.target.value)}
            />
          </div>
          <div className="md:col-span-2">
            <label className="label" htmlFor="statusFilter">Status</label>
            <select
              id="statusFilter"
              className="input"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>{s === 'All' ? 'All statuses' : s}</option>
              ))}
            </select>
          </div>
          <div className="flex items-end md:col-span-2">
            <button onClick={handleReset} className="btn-secondary w-full">
              Reset
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Buyer Records</h3>
            <p className="text-xs text-slate-500">{loading ? 'Loading...' : `${buyers.length} record${buyers.length === 1 ? '' : 's'} found`}</p>
          </div>
          <Link to="/export" className="text-sm font-medium text-brand-600 hover:text-brand-700">
            Export data
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3">Company</th>
                <th className="px-5 py-3">Contact</th>
                <th className="px-5 py-3">Country</th>
                <th className="px-5 py-3">Product Interest</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Source</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {loading && (
                <tr>
                  <td colSpan="7" className="px-5 py-10 text-center text-slate-500">
                    Loading buyers...
                  </td>
                </tr>
              )}
              {!loading && buyers.length === 0 && (
                <tr>
                  <td colSpan="7" className="px-5 py-12 text-center">
                    <p className="text-sm font-medium text-slate-900">No buyers found</p>
                    <p className="mt-1 text-sm text-slate-500">Try adjusting your filters or add a new buyer.</p>
                    <Link to="/buyers/new" className="btn-primary mt-4 inline-flex">
                      Add Buyer
                    </Link>
                  </td>
                </tr>
              )}
              {!loading && buyers.map((buyer) => (
                <tr key={buyer._id} className="hover:bg-slate-50">
                  <td className="px-5 py-3">
                    <Link to={`/buyers/${buyer._id}`} className="font-medium text-slate-900 hover:text-brand-700 hover:underline">
                      {buyer.companyName}
                    </Link>
                    {buyer.email && <div className="text-xs text-slate-500">{buyer.email}</div>}
                  </td>
                  <td className="px-5 py-3 text-slate-700">
                    <div>{buyer.contactPerson || <span className="text-slate-400">—</span>}</div>
                    {buyer.phone && <div className="text-xs text-slate-500">{buyer.phone}</div>}
                  </td>
                  <td className="px-5 py-3 text-slate-700">
                    <div>{buyer.country}</div>
                    {buyer.city && <div className="text-xs text-slate-500">{buyer.city}</div>}
                  </td>
                  <td className="px-5 py-3 text-slate-700">
                    {buyer.productInterest || buyer.industry || <span className="text-slate-400">—</span>}
                  </td>
                  <td className="px-5 py-3"><StatusBadge status={buyer.status} /></td>
                  <td className="px-5 py-3 text-slate-700">
                    {buyer.source || <span className="text-slate-400">—</span>}
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex justify-end gap-2">
                      <Link
                        to={`/buyers/${buyer._id}`}
                        className="inline-flex items-center rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        View
                      </Link>
                      <Link
                        to={`/buyers/${buyer._id}/edit`}
                        className="inline-flex items-center rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        Edit
                      </Link>
                      <button
                        onClick={() => handleDelete(buyer._id, buyer.companyName)}
                        className="inline-flex items-center rounded-md border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
