import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getBuyerStats } from '../services/api';
import { demoStats } from '../services/demoData';
import { AuthAction, SignInPrompt } from '../components/AuthAction';
import { useAuth } from '../context/AuthContext';
import StatCard from '../components/StatCard';

function StatusBadge({ status }) {
  const styles = {
    New: 'bg-blue-50 text-blue-700',
    Contacted: 'bg-amber-50 text-amber-700',
    Qualified: 'bg-violet-50 text-violet-700',
    Negotiation: 'bg-orange-50 text-orange-700',
    Closed: 'bg-green-50 text-green-700',
  };
  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${styles[status] || 'bg-slate-100 text-slate-700'}`}>
      {status}
    </span>
  );
}

export default function Dashboard() {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    // Visitors always see demo statistics; no protected API call is made for them.
    if (!isAuthenticated) {
      setStats(demoStats);
      setError('');
      setLoading(false);
      return;
    }

    const load = async () => {
      try {
        const res = await getBuyerStats();
        setStats(res.data);
      } catch (err) {
        setError(err.response?.data?.message || 'Could not load dashboard data. Make sure the backend is running.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [isAuthenticated]);

  const iconUsers = (
    <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
      <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  );
  const iconGlobe = (
    <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  );
  const iconPlus = (
    <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3m0 0v3m0-3h3m-3 0H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  );
  const iconCheck = (
    <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-slate-500">{isAuthenticated ? 'Welcome back' : 'Public demo view'}</p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Dashboard Overview</h2>
          <p className="mt-1 text-sm text-slate-600">
            {isAuthenticated
              ? 'Track your international buyer pipeline at a glance.'
              : 'Explore a sample buyer pipeline. Sign in to manage your own records.'}
          </p>
        </div>
        <AuthAction as={Link} to="/buyers/new" className="btn-primary self-start">
          <svg className="mr-2 h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
          </svg>
          Add Buyer
        </AuthAction>
      </div>

      {!isAuthenticated && !authLoading && (
        <SignInPrompt message="You are viewing demo data. Please sign in to add, edit, delete or export buyer records." />
      )}

      {loading && (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Loading dashboard...
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {stats && (
        <>
          {/* Stat cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Total Buyers" value={stats.total} icon={iconUsers} tone="blue" />
            <StatCard label="Countries Covered" value={stats.countriesCovered} icon={iconGlobe} tone="green" />
            <StatCard
              label="New Leads"
              value={stats.byStatus.find((s) => s._id === 'New')?.count || 0}
              icon={iconPlus}
              tone="amber"
            />
            <StatCard
              label="Closed Deals"
              value={stats.byStatus.find((s) => s._id === 'Closed')?.count || 0}
              icon={iconCheck}
              tone="violet"
            />
          </div>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
            {/* Recent buyers */}
            <div className="xl:col-span-2 rounded-xl border border-slate-200 bg-white shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
                <div>
                  <h3 className="text-base font-semibold text-slate-900">Recent Buyer Records</h3>
                  <p className="text-xs text-slate-500">Latest buyers added to your pipeline</p>
                </div>
                <AuthAction as={Link} to="/buyers" className="text-sm font-medium text-brand-600 hover:text-brand-700">
                  View all
                </AuthAction>
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-sm">
                  <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-5 py-3">Company</th>
                      <th className="px-5 py-3">Country</th>
                      <th className="px-5 py-3">Product</th>
                      <th className="px-5 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {stats.recentBuyers.length === 0 && (
                      <tr>
                        <td colSpan="4" className="px-5 py-10 text-center text-slate-500">
                          No buyers yet.{' '}
                          <AuthAction as={Link} to="/buyers/new" className="text-brand-600 underline">Add your first buyer</AuthAction>.
                        </td>
                      </tr>
                    )}
                    {stats.recentBuyers.map((b) => (
                      <tr key={b._id} className="hover:bg-slate-50">
                        <td className="px-5 py-3">
                          <p className="font-medium text-slate-900">{b.companyName}</p>
                          <p className="text-xs text-slate-500">{b.contactPerson || '—'}</p>
                        </td>
                        <td className="px-5 py-3 text-slate-700">{b.country}</td>
                        <td className="px-5 py-3 text-slate-700">{b.productInterest || <span className="text-slate-400">—</span>}</td>
                        <td className="px-5 py-3"><StatusBadge status={b.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Top countries */}
            <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
              <div className="border-b border-slate-200 px-5 py-4">
                <h3 className="text-base font-semibold text-slate-900">Top Countries</h3>
                <p className="text-xs text-slate-500">Where your buyers are located</p>
              </div>
              <div className="p-5 space-y-4">
                {stats.byCountry.length === 0 && (
                  <p className="text-sm text-slate-500">No data yet.</p>
                )}
                {stats.byCountry.map((c) => {
                  const pct = stats.total ? Math.round((c.count / stats.total) * 100) : 0;
                  return (
                    <div key={c._id}>
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-medium text-slate-700">{c._id || 'Unknown'}</span>
                        <span className="text-slate-500">{c.count} ({pct}%)</span>
                      </div>
                      <div className="mt-1.5 h-2 w-full rounded-full bg-slate-100">
                        <div className="h-2 rounded-full bg-brand-500" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="border-t border-slate-200 px-5 py-4">
                <AuthAction as={Link} to="/export" className="text-sm font-medium text-brand-600 hover:text-brand-700">
                  Export buyer data &rarr;
                </AuthAction>
              </div>
            </div>
          </div>

          {/* Status breakdown */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="text-base font-semibold text-slate-900">Pipeline by Status</h3>
            <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
              {['New', 'Contacted', 'Qualified', 'Negotiation', 'Closed'].map((s) => (
                <div key={s} className="rounded-lg bg-slate-50 px-4 py-3">
                  <p className="text-xs font-medium text-slate-500">{s}</p>
                  <p className="mt-1 text-2xl font-semibold text-slate-900">
                    {stats.byStatus.find((x) => x._id === s)?.count || 0}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
