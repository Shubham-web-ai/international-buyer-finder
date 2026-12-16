import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { getBuyerById, deleteBuyer } from '../services/api';

function DetailRow({ label, value, isLink = false }) {
  const display = value && String(value).trim() ? String(value).trim() : '';
  return (
    <div className="py-3 sm:grid sm:grid-cols-3 sm:gap-4">
      <dt className="text-sm font-medium text-slate-500">{label}</dt>
      <dd className="mt-1 text-sm text-slate-900 sm:col-span-2 sm:mt-0">
        {display ? (
          isLink ? (
            <a
              href={display}
              target="_blank"
              rel="noreferrer"
              className="text-brand-600 hover:underline break-words"
            >
              {display}
            </a>
          ) : (
            <span className="whitespace-pre-wrap break-words">{display}</span>
          )
        ) : (
          <span className="text-slate-400">—</span>
        )}
      </dd>
    </div>
  );
}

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
      {status || '—'}
    </span>
  );
}

export default function BuyerDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [buyer, setBuyer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await getBuyerById(id);
        setBuyer(res.data);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load buyer details.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  const handleDelete = async () => {
    if (!buyer) return;
    const ok = window.confirm(`Delete buyer "${buyer.companyName}"? This cannot be undone.`);
    if (!ok) return;
    setDeleting(true);
    try {
      await deleteBuyer(buyer._id);
      navigate('/buyers');
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete buyer.');
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
        Loading buyer details...
      </div>
    );
  }

  if (error || !buyer) {
    return (
      <div className="space-y-4">
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error || 'Buyer not found.'}
        </div>
        <Link to="/buyers" className="text-sm text-brand-600 hover:underline">&larr; Back to buyers</Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <Link to="/buyers" className="inline-flex items-center text-sm text-brand-600 hover:text-brand-700">
            <svg className="mr-1 h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
            Back to buyers
          </Link>
          <div className="mt-2 flex items-center gap-3">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">{buyer.companyName}</h2>
            <StatusBadge status={buyer.status} />
          </div>
          <p className="mt-1 text-sm text-slate-600">
            Buyer details and contact information.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link to={`/buyers/${buyer._id}/edit`} className="btn-secondary">
            Edit
          </Link>
          <button onClick={handleDelete} disabled={deleting} className="btn-danger">
            {deleting ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 px-6 py-4">
            <h3 className="text-base font-semibold text-slate-900">Company Information</h3>
          </div>
          <div className="px-6 py-2 divide-y divide-slate-100">
            <DetailRow label="Company name" value={buyer.companyName} />
            <DetailRow label="Contact person" value={buyer.contactPerson} />
            <DetailRow label="Email" value={buyer.email} />
            <DetailRow label="Phone" value={buyer.phone} />
            <DetailRow label="Country" value={buyer.country} />
            <DetailRow label="City" value={buyer.city} />
            <DetailRow label="Website" value={buyer.website} isLink />
            <DetailRow label="Industry" value={buyer.industry} />
            <DetailRow label="Product interest" value={buyer.productInterest} />
            <DetailRow label="Source" value={buyer.source} />
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-200 px-6 py-4">
              <h3 className="text-base font-semibold text-slate-900">Notes</h3>
            </div>
            <div className="px-6 py-4">
              {buyer.notes && buyer.notes.trim() ? (
                <p className="text-sm text-slate-700 whitespace-pre-wrap">{buyer.notes}</p>
              ) : (
                <p className="text-sm text-slate-400">No notes added.</p>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-200 px-6 py-4">
              <h3 className="text-base font-semibold text-slate-900">Record Info</h3>
            </div>
            <div className="px-6 py-4 space-y-3 text-sm">
              <div className="flex justify-between gap-4">
                <span className="text-slate-500">Status</span>
                <StatusBadge status={buyer.status} />
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-500">Created</span>
                <span className="text-slate-800">
                  {buyer.createdAt ? new Date(buyer.createdAt).toLocaleString() : '—'}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-500">Last updated</span>
                <span className="text-slate-800">
                  {buyer.updatedAt ? new Date(buyer.updatedAt).toLocaleString() : '—'}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-500">Record ID</span>
                <span className="text-slate-600 font-mono text-xs break-all">{buyer._id}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
